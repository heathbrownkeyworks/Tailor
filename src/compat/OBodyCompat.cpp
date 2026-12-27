#include "compat/OBodyCompat.h"
#include "DelayedTask.h"
#include "api/ModOverrides.h"
#include "api/SituationRules.h"
#include "compat/SceneCompat.h"
#include "outfit/OutfitAssignments.h"

#include <Windows.h>

#include <algorithm>
#include <array>
#include <chrono>
#include <cstring>
#include <exception>
#include <string_view>
#include <tuple>
#include <unordered_set>
#include <utility>
#include <vector>

namespace
{
    class OBodyReadinessListener final : public OBody::API::IOBodyReadinessEventListener
    {
    public:
        void OBodyIsReady() override
        {
            try {
                OBodyCompat::GetSingleton().OnOBodyReady();
            } catch (const std::exception& e) {
                logger::error("OBodyCompat: uncaught exception in OBodyIsReady: {}", e.what());
            } catch (...) {
                logger::error("OBodyCompat: unknown exception in OBodyIsReady");
            }
        }

        void OBodyIsNoLongerReady() override
        {
            try {
                OBodyCompat::GetSingleton().OnOBodyNoLongerReady();
            } catch (const std::exception& e) {
                logger::error("OBodyCompat: uncaught exception in OBodyIsNoLongerReady: {}", e.what());
            } catch (...) {
                logger::error("OBodyCompat: unknown exception in OBodyIsNoLongerReady");
            }
        }
    };

    class OBodyActorChangeListener final : public OBody::API::IActorChangeEventListener
    {
    public:
        OnActorGenerated::Response OnActorGenerated(
            RE::Actor* actor,
            OnActorGenerated::Flags,
            OnActorGenerated::Payload& payload) override
        {
            try {
                OBodyCompat::GetSingleton().OnActorPresetEvent(
                    actor,
                    payload.presetName,
                    payload.responsiblePluginInterface,
                    false);
            } catch (const std::exception& e) {
                logger::error("OBodyCompat: uncaught exception in OnActorGenerated: {}", e.what());
            } catch (...) {
                logger::error("OBodyCompat: unknown exception in OnActorGenerated");
            }
            return OnActorGenerated::Response::None;
        }

        OnActorPresetChangedWithoutGeneration::Response OnActorPresetChangedWithoutGeneration(
            RE::Actor* actor,
            OnActorPresetChangedWithoutGeneration::Flags flags,
            OnActorPresetChangedWithoutGeneration::Payload& payload) override
        {
            try {
                const bool unassigned =
                    (static_cast<std::uint64_t>(flags) &
                        static_cast<std::uint64_t>(
                            OnActorPresetChangedWithoutGeneration::PresetWasUnassigned)) != 0;
                OBodyCompat::GetSingleton().OnActorPresetEvent(
                    actor,
                    payload.presetName,
                    payload.responsiblePluginInterface,
                    unassigned);
            } catch (const std::exception& e) {
                logger::error(
                    "OBodyCompat: uncaught exception in OnActorPresetChangedWithoutGeneration: {}",
                    e.what());
            } catch (...) {
                logger::error("OBodyCompat: unknown exception in OnActorPresetChangedWithoutGeneration");
            }
            return OnActorPresetChangedWithoutGeneration::Response::None;
        }

        OnActorMorphsCleared::Response OnActorMorphsCleared(
            RE::Actor* actor,
            OnActorMorphsCleared::Flags,
            OnActorMorphsCleared::Payload& payload) override
        {
            try {
                OBodyCompat::GetSingleton().OnActorPresetEvent(
                    actor,
                    {},
                    payload.responsiblePluginInterface,
                    true);
            } catch (const std::exception& e) {
                logger::error("OBodyCompat: uncaught exception in OnActorMorphsCleared: {}", e.what());
            } catch (...) {
                logger::error("OBodyCompat: unknown exception in OnActorMorphsCleared");
            }
            return OnActorMorphsCleared::Response::None;
        }
    };

    OBodyReadinessListener g_readinessListener;
    OBodyActorChangeListener g_actorChangeListener;

    constexpr auto kAPISettleTime = std::chrono::seconds(8);
    constexpr auto kLegacySettleTime = std::chrono::seconds(8);
    constexpr auto kUBEUnprocessedGraceTime = std::chrono::seconds(2);
    constexpr auto kUnprocessedGraceTime = std::chrono::seconds(5);
    constexpr auto kNotReadyRetryDelay = std::chrono::milliseconds(500);
    constexpr auto kVRRestoreInFlightRetryDelay = std::chrono::milliseconds(100);

    constexpr std::size_t kMaxNifHeaderBytes = 65536;
    constexpr std::size_t kTriChunkBytes = 65536;
    constexpr std::size_t kMaxTriScanBytes = 64u * 1024u * 1024u;
    constexpr std::size_t kTriOverlapBytes = 16;
    constexpr std::uint16_t kMaxPirtShapes = 4096;
    constexpr std::uint16_t kMaxPirtMorphs = 8192;

    enum class ReadStatus
    {
        Found,
        NotFound,
        IoError
    };

    enum class PirtScanResult
    {
        FoundUBE,
        NotUBE,
        FallbackRaw,
        IoError
    };

    bool IsLoadingMenuOpen()
    {
        auto* ui = RE::UI::GetSingleton();
        return ui && ui->IsMenuOpen(RE::LoadingMenu::MENU_NAME);
    }

    bool IsUnsafeRestoreMenuOpen()
    {
        auto* ui = RE::UI::GetSingleton();
        return ui && (
            ui->IsMenuOpen(RE::LoadingMenu::MENU_NAME) ||
            ui->IsMenuOpen(RE::MainMenu::MENU_NAME) ||
            ui->IsMenuOpen(RE::RaceSexMenu::MENU_NAME));
    }

    const RE::NiAVObject* GetActorBody3D(RE::Actor* actor)
    {
        if (!actor || !actor->Is3DLoaded()) {
            return nullptr;
        }
        const auto* body3D = actor->Get3D(false);
        return body3D ? body3D : actor->Get3D();
    }

    char ToLowerAscii(char c)
    {
        if (c >= 'A' && c <= 'Z') {
            return static_cast<char>(c + ('a' - 'A'));
        }
        return c;
    }

    bool EqualsAsciiCaseInsensitive(std::string_view a, std::string_view b)
    {
        if (a.size() != b.size()) {
            return false;
        }
        for (std::size_t i = 0; i < a.size(); ++i) {
            if (ToLowerAscii(a[i]) != ToLowerAscii(b[i])) {
                return false;
            }
        }
        return true;
    }

    std::size_t FindAsciiCaseInsensitive(std::string_view haystack, std::string_view needle, std::size_t startPos)
    {
        if (needle.empty() || startPos >= haystack.size() || haystack.size() - startPos < needle.size()) {
            return std::string_view::npos;
        }
        const std::size_t lastStart = haystack.size() - needle.size();
        for (std::size_t i = startPos; i <= lastStart; ++i) {
            bool match = true;
            for (std::size_t j = 0; j < needle.size(); ++j) {
                if (ToLowerAscii(haystack[i + j]) != ToLowerAscii(needle[j])) {
                    match = false;
                    break;
                }
            }
            if (match) {
                return i;
            }
        }
        return std::string_view::npos;
    }

    std::string NormalizeMeshPath(std::string_view raw)
    {
        std::string path;
        path.reserve(raw.size());
        for (char c : raw) {
            if (c == '\0') {
                break;
            }
            if (c == '/') {
                c = '\\';
            } else {
                c = ToLowerAscii(c);
            }
            path.push_back(c);
        }

        while (!path.empty() && path.front() == '\\') {
            path.erase(0, 1);
        }
        if (path.starts_with("meshes\\")) {
            path.erase(0, 7);
            while (!path.empty() && path.front() == '\\') {
                path.erase(0, 1);
            }
        }
        return path;
    }

    bool IsUBEPath(std::string_view path)
    {
        return path.starts_with("!ube");
    }

    bool ContainsUBEMarker(std::string_view text)
    {
        return text.find("Necoco_") != std::string_view::npos ||
               text.find(" n|p") != std::string_view::npos ||
               text.find(" p|n") != std::string_view::npos;
    }

    bool IsDefinitiveMissingStream(const RE::BSResourceNiBinaryStream& stream)
    {
        return stream.lastError == RE::BSResource::ErrorCode::kNotExist ||
               stream.lastError == RE::BSResource::ErrorCode::kInvalidPath;
    }

    ReadStatus ReadExact(RE::BSResource::Stream* stream, void* dst, std::size_t count)
    {
        if (!stream) {
            return ReadStatus::IoError;
        }
        auto* out = static_cast<char*>(dst);
        std::size_t total = 0;
        while (total < count) {
            const auto toRead = static_cast<std::uint64_t>(count - total);
            std::uint64_t read = 0;
            const auto err = stream->DoRead(out + total, toRead, read);
            if (err != RE::BSResource::ErrorCode::kNone || read > toRead) {
                return ReadStatus::IoError;
            }
            if (read == 0) {
                return ReadStatus::NotFound;
            }
            total += static_cast<std::size_t>(read);
        }
        return ReadStatus::Found;
    }

    ReadStatus SkipExact(RE::BSResource::Stream* stream, std::uint64_t count)
    {
        if (!stream) {
            return ReadStatus::IoError;
        }
        if (count == 0) {
            return ReadStatus::Found;
        }
        if (count > 1) {
            std::uint64_t sought = 0;
            const auto err = stream->DoSeek(count - 1, RE::BSResource::SeekMode::kCur, sought);
            if (err == RE::BSResource::ErrorCode::kInvalidParam ||
                err == RE::BSResource::ErrorCode::kUnsupported) {
                return ReadStatus::NotFound;
            }
            if (err != RE::BSResource::ErrorCode::kNone) {
                return ReadStatus::IoError;
            }
        }
        char probe = 0;
        return ReadExact(stream, &probe, 1);
    }

    enum class NifTriParseResult
    {
        Found,
        NotFound,
        FallbackRaw,
        IoError
    };

    NifTriParseResult ReadSkyrimNifBodyTri(RE::BSResource::Stream* stream, std::string& outTriPath)
    {
        constexpr std::uint32_t kNifVersion20_2_0_7 = 0x14020007u;
        constexpr std::uint32_t kMaxNifBlocks = 65536;
        constexpr std::uint16_t kMaxNifBlockTypes = 4096;
        constexpr std::uint32_t kMaxNifStrings = 65536;
        constexpr std::uint32_t kMaxNifStringLen = 4096;
        constexpr std::uint32_t kMaxNifGroups = 65536;

        // Read newline-terminated header line (e.g., "Gamebryo File Format, Version 20.2.0.7\n").
        bool foundNewline = false;
        for (std::size_t i = 0; i < 128; ++i) {
            char c = 0;
            const auto st = ReadExact(stream, &c, 1);
            if (st == ReadStatus::IoError) return NifTriParseResult::IoError;
            if (st != ReadStatus::Found) return NifTriParseResult::FallbackRaw;
            if (c == '\n') {
                foundNewline = true;
                break;
            }
        }
        if (!foundNewline) {
            return NifTriParseResult::FallbackRaw;
        }

        std::uint32_t version = 0;
        std::uint8_t endian = 0;
        std::uint32_t userVersion = 0;
        std::uint32_t numBlocks = 0;
        std::uint32_t userVersion2 = 0;

        auto st = ReadExact(stream, &version, sizeof(version));
        if (st == ReadStatus::IoError) return NifTriParseResult::IoError;
        if (st != ReadStatus::Found || version != kNifVersion20_2_0_7) return NifTriParseResult::FallbackRaw;

        st = ReadExact(stream, &endian, sizeof(endian));
        if (st == ReadStatus::IoError) return NifTriParseResult::IoError;
        if (st != ReadStatus::Found || endian != 1) return NifTriParseResult::FallbackRaw;

        st = ReadExact(stream, &userVersion, sizeof(userVersion));
        if (st == ReadStatus::IoError) return NifTriParseResult::IoError;
        if (st != ReadStatus::Found || userVersion != 12) return NifTriParseResult::FallbackRaw;

        st = ReadExact(stream, &numBlocks, sizeof(numBlocks));
        if (st == ReadStatus::IoError) return NifTriParseResult::IoError;
        if (st != ReadStatus::Found || numBlocks == 0 || numBlocks > kMaxNifBlocks) return NifTriParseResult::FallbackRaw;

        st = ReadExact(stream, &userVersion2, sizeof(userVersion2));
        if (st == ReadStatus::IoError) return NifTriParseResult::IoError;
        // Skyrim SE/AE/VR uses stream 100; Skyrim LE uses stream 83.
        if (st != ReadStatus::Found || (userVersion2 != 100 && userVersion2 != 83)) {
            return NifTriParseResult::FallbackRaw;
        }

        // ExportInfo: 3 ShortStrings (author, processScript, exportScript).
        for (int i = 0; i < 3; ++i) {
            std::uint8_t len = 0;
            st = ReadExact(stream, &len, sizeof(len));
            if (st == ReadStatus::IoError) return NifTriParseResult::IoError;
            if (st != ReadStatus::Found) return NifTriParseResult::FallbackRaw;
            if (len > 0) {
                st = SkipExact(stream, len);
                if (st == ReadStatus::IoError) return NifTriParseResult::IoError;
                if (st != ReadStatus::Found) return NifTriParseResult::FallbackRaw;
            }
        }

        std::uint16_t numBlockTypes = 0;
        st = ReadExact(stream, &numBlockTypes, sizeof(numBlockTypes));
        if (st == ReadStatus::IoError) return NifTriParseResult::IoError;
        if (st != ReadStatus::Found || numBlockTypes == 0 || numBlockTypes > kMaxNifBlockTypes) {
            return NifTriParseResult::FallbackRaw;
        }

        std::int32_t stringExtraDataType = -1;
        std::string typeBuf;
        for (std::uint16_t i = 0; i < numBlockTypes; ++i) {
            std::uint32_t len = 0;
            st = ReadExact(stream, &len, sizeof(len));
            if (st == ReadStatus::IoError) return NifTriParseResult::IoError;
            if (st != ReadStatus::Found || len > kMaxNifStringLen) return NifTriParseResult::FallbackRaw;
            typeBuf.resize(len);
            if (len > 0) {
                st = ReadExact(stream, typeBuf.data(), len);
                if (st == ReadStatus::IoError) return NifTriParseResult::IoError;
                if (st != ReadStatus::Found) return NifTriParseResult::FallbackRaw;
            }
            if (typeBuf == "NiStringExtraData") {
                stringExtraDataType = static_cast<std::int32_t>(i);
            }
        }

        if (stringExtraDataType < 0) {
            return NifTriParseResult::NotFound;
        }

        std::vector<std::uint16_t> blockTypeIndices(numBlocks);
        st = ReadExact(stream, blockTypeIndices.data(), blockTypeIndices.size() * sizeof(std::uint16_t));
        if (st == ReadStatus::IoError) return NifTriParseResult::IoError;
        if (st != ReadStatus::Found) return NifTriParseResult::FallbackRaw;

        std::vector<std::uint32_t> blockSizes(numBlocks);
        st = ReadExact(stream, blockSizes.data(), blockSizes.size() * sizeof(std::uint32_t));
        if (st == ReadStatus::IoError) return NifTriParseResult::IoError;
        if (st != ReadStatus::Found) return NifTriParseResult::FallbackRaw;

        std::uint32_t numStrings = 0;
        std::uint32_t maxStringLen = 0;
        st = ReadExact(stream, &numStrings, sizeof(numStrings));
        if (st == ReadStatus::IoError) return NifTriParseResult::IoError;
        if (st != ReadStatus::Found || numStrings > kMaxNifStrings) return NifTriParseResult::FallbackRaw;

        st = ReadExact(stream, &maxStringLen, sizeof(maxStringLen));
        if (st == ReadStatus::IoError) return NifTriParseResult::IoError;
        if (st != ReadStatus::Found) return NifTriParseResult::FallbackRaw;
        (void)maxStringLen;

        std::vector<std::string> strings(numStrings);
        for (std::uint32_t i = 0; i < numStrings; ++i) {
            std::uint32_t len = 0;
            st = ReadExact(stream, &len, sizeof(len));
            if (st == ReadStatus::IoError) return NifTriParseResult::IoError;
            if (st != ReadStatus::Found || len > kMaxNifStringLen) return NifTriParseResult::FallbackRaw;
            if (len > 0) {
                strings[i].resize(len);
                st = ReadExact(stream, strings[i].data(), len);
                if (st == ReadStatus::IoError) return NifTriParseResult::IoError;
                if (st != ReadStatus::Found) return NifTriParseResult::FallbackRaw;
            }
        }

        std::uint32_t numGroups = 0;
        st = ReadExact(stream, &numGroups, sizeof(numGroups));
        if (st == ReadStatus::IoError) return NifTriParseResult::IoError;
        if (st != ReadStatus::Found || numGroups > kMaxNifGroups) return NifTriParseResult::FallbackRaw;
        if (numGroups > 0) {
            st = SkipExact(stream, static_cast<std::uint64_t>(numGroups) * 4u);
            if (st == ReadStatus::IoError) return NifTriParseResult::IoError;
            if (st != ReadStatus::Found) return NifTriParseResult::FallbackRaw;
        }

        for (std::uint32_t i = 0; i < numBlocks; ++i) {
            if (static_cast<std::int32_t>(blockTypeIndices[i]) == stringExtraDataType &&
                blockSizes[i] == 8) {
                std::int32_t nameIdx = -1;
                std::int32_t valueIdx = -1;
                st = ReadExact(stream, &nameIdx, sizeof(nameIdx));
                if (st == ReadStatus::IoError) return NifTriParseResult::IoError;
                if (st != ReadStatus::Found) return NifTriParseResult::FallbackRaw;
                st = ReadExact(stream, &valueIdx, sizeof(valueIdx));
                if (st == ReadStatus::IoError) return NifTriParseResult::IoError;
                if (st != ReadStatus::Found) return NifTriParseResult::FallbackRaw;

                if (nameIdx >= 0 && valueIdx >= 0 &&
                    static_cast<std::size_t>(nameIdx) < strings.size() &&
                    static_cast<std::size_t>(valueIdx) < strings.size() &&
                    EqualsAsciiCaseInsensitive(strings[static_cast<std::size_t>(nameIdx)], "BODYTRI")) {
                    auto tri = NormalizeMeshPath(strings[static_cast<std::size_t>(valueIdx)]);
                    if (tri.ends_with(".tri")) {
                        outTriPath = std::move(tri);
                        return NifTriParseResult::Found;
                    }
                }
            } else if (blockSizes[i] > 0) {
                st = SkipExact(stream, blockSizes[i]);
                if (st == ReadStatus::IoError) return NifTriParseResult::IoError;
                if (st != ReadStatus::Found) return NifTriParseResult::FallbackRaw;
            }
        }

        return NifTriParseResult::NotFound;
    }

    ReadStatus ReadMeshTriPath(const std::string& meshRelPath, std::string& outTriPath)
    {
        outTriPath.clear();
        try {
            {
                RE::BSResourceNiBinaryStream stream("meshes\\" + meshRelPath);
                if (!stream.good() || !stream.stream) {
                    return IsDefinitiveMissingStream(stream) ? ReadStatus::NotFound : ReadStatus::IoError;
                }

                const auto parsed = ReadSkyrimNifBodyTri(stream.stream.get(), outTriPath);
                if (parsed == NifTriParseResult::Found) {
                    return ReadStatus::Found;
                }
                if (parsed == NifTriParseResult::NotFound) {
                    return ReadStatus::NotFound;
                }
                if (parsed == NifTriParseResult::IoError) {
                    return ReadStatus::IoError;
                }
            }

            RE::BSResourceNiBinaryStream stream("meshes\\" + meshRelPath);
            if (!stream.good() || !stream.stream) {
                return IsDefinitiveMissingStream(stream) ? ReadStatus::NotFound : ReadStatus::IoError;
            }

            std::string head(kMaxNifHeaderBytes, '\0');
            std::size_t totalRead = 0;
            while (totalRead < head.size()) {
                const auto toRead = static_cast<std::uint64_t>(head.size() - totalRead);
                std::uint64_t read = 0;
                const auto err = stream.stream->DoRead(head.data() + totalRead, toRead, read);
                if (err != RE::BSResource::ErrorCode::kNone || read > toRead) {
                    return ReadStatus::IoError;
                }
                if (read == 0) {
                    break;
                }
                totalRead += static_cast<std::size_t>(read);
            }
            head.resize(totalRead);

            std::size_t pos = 0;
            while ((pos = FindAsciiCaseInsensitive(head, "BODYTRI", pos)) != std::string_view::npos) {
                if (pos + 11 > head.size()) {
                    break;
                }
                std::uint32_t length = 0;
                std::memcpy(&length, head.data() + pos + 7, sizeof(length));
                if (length >= 5 && length <= 260 && pos + 11 + length <= head.size()) {
                    auto tri = NormalizeMeshPath(std::string_view(head.data() + pos + 11, length));
                    if (tri.ends_with(".tri")) {
                        outTriPath = std::move(tri);
                        return ReadStatus::Found;
                    }
                }
                pos += 7;
            }
            return ReadStatus::NotFound;
        } catch (...) {
            return ReadStatus::IoError;
        }
    }

    PirtScanResult ScanPirtTri(RE::BSResource::Stream* stream)
    {
        char magic[4]{};
        const auto magicStatus = ReadExact(stream, magic, sizeof(magic));
        if (magicStatus == ReadStatus::IoError) {
            return PirtScanResult::IoError;
        }
        if (magicStatus != ReadStatus::Found || std::memcmp(magic, "PIRT", 4) != 0) {
            return PirtScanResult::FallbackRaw;
        }

        std::uint16_t shapeCount = 0;
        const auto shapeStatus = ReadExact(stream, &shapeCount, sizeof(shapeCount));
        if (shapeStatus == ReadStatus::IoError) {
            return PirtScanResult::IoError;
        }
        if (shapeStatus != ReadStatus::Found || shapeCount > kMaxPirtShapes) {
            return PirtScanResult::FallbackRaw;
        }

        std::string nameBuf;
        nameBuf.reserve(256);
        for (std::uint16_t s = 0; s < shapeCount; ++s) {
            std::uint8_t shapeNameLen = 0;
            auto st = ReadExact(stream, &shapeNameLen, sizeof(shapeNameLen));
            if (st == ReadStatus::IoError) return PirtScanResult::IoError;
            if (st != ReadStatus::Found) return PirtScanResult::FallbackRaw;

            if (shapeNameLen > 0) {
                nameBuf.resize(shapeNameLen);
                st = ReadExact(stream, nameBuf.data(), shapeNameLen);
                if (st == ReadStatus::IoError) return PirtScanResult::IoError;
                if (st != ReadStatus::Found) return PirtScanResult::FallbackRaw;
            }

            std::uint16_t morphCount = 0;
            st = ReadExact(stream, &morphCount, sizeof(morphCount));
            if (st == ReadStatus::IoError) return PirtScanResult::IoError;
            if (st != ReadStatus::Found || morphCount > kMaxPirtMorphs) return PirtScanResult::FallbackRaw;

            for (std::uint16_t m = 0; m < morphCount; ++m) {
                std::uint8_t morphNameLen = 0;
                st = ReadExact(stream, &morphNameLen, sizeof(morphNameLen));
                if (st == ReadStatus::IoError) return PirtScanResult::IoError;
                if (st != ReadStatus::Found) return PirtScanResult::FallbackRaw;

                nameBuf.resize(morphNameLen);
                if (morphNameLen > 0) {
                    st = ReadExact(stream, nameBuf.data(), morphNameLen);
                    if (st == ReadStatus::IoError) return PirtScanResult::IoError;
                    if (st != ReadStatus::Found) return PirtScanResult::FallbackRaw;
                    if (ContainsUBEMarker(nameBuf)) {
                        return PirtScanResult::FoundUBE;
                    }
                }

                float mult = 0.0f;
                st = ReadExact(stream, &mult, sizeof(mult));
                if (st == ReadStatus::IoError) return PirtScanResult::IoError;
                if (st != ReadStatus::Found) return PirtScanResult::FallbackRaw;

                std::uint16_t vertCount = 0;
                st = ReadExact(stream, &vertCount, sizeof(vertCount));
                if (st == ReadStatus::IoError) return PirtScanResult::IoError;
                if (st != ReadStatus::Found) return PirtScanResult::FallbackRaw;

                const auto skipBytes = static_cast<std::uint64_t>(vertCount) * 8u;
                st = SkipExact(stream, skipBytes);
                if (st == ReadStatus::IoError) return PirtScanResult::IoError;
                if (st != ReadStatus::Found) return PirtScanResult::FallbackRaw;
            }
        }

        return PirtScanResult::NotUBE;
    }

    ReadStatus TriHasUBEMarkers(const std::string& triRelPath)
    {
        try {
            {
                RE::BSResourceNiBinaryStream stream("meshes\\" + triRelPath);
                if (!stream.good() || !stream.stream) {
                    return IsDefinitiveMissingStream(stream) ? ReadStatus::NotFound : ReadStatus::IoError;
                }

                const auto pirt = ScanPirtTri(stream.stream.get());
                if (pirt == PirtScanResult::FoundUBE) {
                    return ReadStatus::Found;
                }
                if (pirt == PirtScanResult::NotUBE) {
                    return ReadStatus::NotFound;
                }
                if (pirt == PirtScanResult::IoError) {
                    return ReadStatus::IoError;
                }
            }

            RE::BSResourceNiBinaryStream stream("meshes\\" + triRelPath);
            if (!stream.good() || !stream.stream) {
                return IsDefinitiveMissingStream(stream) ? ReadStatus::NotFound : ReadStatus::IoError;
            }

            std::string window;
            window.reserve(kTriChunkBytes + kTriOverlapBytes);
            std::array<char, kTriChunkBytes> chunk{};
            std::size_t totalRead = 0;

            while (totalRead < kMaxTriScanBytes) {
                const auto remaining = kMaxTriScanBytes - totalRead;
                const auto toRead = static_cast<std::uint64_t>((std::min)(chunk.size(), remaining));
                std::uint64_t read = 0;
                const auto err = stream.stream->DoRead(chunk.data(), toRead, read);
                if (err != RE::BSResource::ErrorCode::kNone || read > toRead) {
                    return ReadStatus::IoError;
                }
                if (read == 0) {
                    break;
                }

                const auto count = static_cast<std::size_t>(read);
                totalRead += count;
                window.append(chunk.data(), count);

                if (ContainsUBEMarker(window)) {
                    return ReadStatus::Found;
                }

                if (window.size() > kTriOverlapBytes) {
                    window.erase(0, window.size() - kTriOverlapBytes);
                }
            }
            return ReadStatus::NotFound;
        } catch (...) {
            return ReadStatus::IoError;
        }
    }

    struct OBodyActorQuery
    {
        std::string currentPreset;
        bool processed{false};
        bool blacklisted{false};
    };

    OBodyActorQuery QueryActorOBodyState(OBody::API::IPluginInterface* api, RE::Actor* actor)
    {
        OBodyActorQuery out{};
        if (!api || !actor || !actor->GetActorBase()) {
            return out;
        }
        OBody::API::PresetAssignmentInformation info{};
        api->GetPresetAssignedToActor(actor, info);
        out.currentPreset.assign(info.presetName.data(), info.presetName.size());
        out.processed = api->ActorIsProcessed(actor);
        out.blacklisted = api->ActorIsBlacklisted(actor);
        return out;
    }

    std::unordered_set<RE::FormID> CollectTrackedActorIds()
    {
        std::unordered_set<RE::FormID> trackedIds;
        const auto assignments = OutfitAssignments::GetSingleton().GetAll();
        trackedIds.reserve(assignments.size() + 16);
        for (const auto& [actorId, assignment] : assignments) {
            (void)assignment;
            trackedIds.insert(actorId);
        }
        for (const auto actorId : ModOverrides::GetSingleton().Actors()) {
            trackedIds.insert(actorId);
        }
        auto& rules = SituationRules::GetSingleton();
        for (const auto actorId : rules.RuleActors()) {
            trackedIds.insert(actorId);
        }
        for (const auto actorId : rules.DressedActors()) {
            trackedIds.insert(actorId);
        }
        if (auto* player = RE::PlayerCharacter::GetSingleton()) {
            trackedIds.insert(player->GetFormID());
        }
        return trackedIds;
    }

    bool IsActorManagedByTailor(RE::FormID actorId)
    {
        auto& assignments = OutfitAssignments::GetSingleton();
        if (assignments.HasAssignment(actorId) ||
            assignments.HasAnySituation(actorId) ||
            assignments.IsRestoreDefaultPending(actorId)) {
            return true;
        }
        if (ModOverrides::GetSingleton().Contains(actorId)) {
            return true;
        }
        auto& rules = SituationRules::GetSingleton();
        return rules.HasActorRules(actorId) || rules.IsDressed(actorId);
    }

    std::chrono::milliseconds ClampPositiveMs(std::chrono::steady_clock::duration remaining)
    {
        if (remaining.count() <= 0) {
            return std::chrono::milliseconds(1);
        }
        const auto ms = std::chrono::duration_cast<std::chrono::milliseconds>(remaining);
        return ms.count() > 0 ? ms : std::chrono::milliseconds(1);
    }
}

OBodyCompat& OBodyCompat::GetSingleton()
{
    static OBodyCompat singleton;
    return singleton;
}

void OBodyCompat::ClearSessionStateLocked()
{
    _capturedPresets.clear();
    _actorEventVersions.clear();
    _legacyWaitStarted.clear();
    _unprocessedWaitStarted.clear();
    _unprocessedFallbackActors.clear();
    _preparedActors.clear();
    _intentionallyUnassignedActors.clear();
    _waitingLogged.clear();
    _vrRestoreInFlight.clear();
    _unavailablePresets.clear();
    _awaitingPostLoadMenuClose = false;
    _expectingNewGameLoadingMenu = false;
    _newGameLoadingExpectUntil = {};
    _readyAt = {};
    _legacySessionStart = {};
}

bool OBodyCompat::ResolveStillLoadingLocked(
    bool sampledOpen,
    std::uint64_t sampledEventSeq) const
{
    return (_loadingMenuEventSeq.load(std::memory_order_acquire) != sampledEventSeq)
        ? _loadingMenuEventOpen
        : sampledOpen;
}

void OBodyCompat::RefreshPostLoadSettleLocked(
    std::chrono::steady_clock::time_point now,
    bool loadingMenuOpen)
{
    if (!_awaitingPostLoadMenuClose) {
        if (_expectingNewGameLoadingMenu && now >= _newGameLoadingExpectUntil) {
            _expectingNewGameLoadingMenu = false;
            _newGamePending = false;
            _newGameLoadingExpectUntil = {};
        }
        return;
    }
    _legacyWaitStarted.clear();
    if (_readyAt.time_since_epoch().count() != 0) {
        _readyAt = now;
    }
    if (_legacySessionStart.time_since_epoch().count() != 0) {
        _legacySessionStart = now;
    }
    if (!loadingMenuOpen) {
        _awaitingPostLoadMenuClose = false;
        _expectingNewGameLoadingMenu = false;
        _newGamePending = false;
        _newGameLoadingExpectUntil = {};
    }
}

void OBodyCompat::OnLoadingMenuOpened()
{
    std::lock_guard lock(_stateMutex);
    const auto now = std::chrono::steady_clock::now();
    _loadingMenuEventOpen = true;
    _loadingMenuEventSeq.fetch_add(1, std::memory_order_release);

    const bool expectingNewGame =
        _expectingNewGameLoadingMenu && now < _newGameLoadingExpectUntil;
    _expectingNewGameLoadingMenu = false;
    _newGamePending = false;
    _newGameLoadingExpectUntil = {};

    const bool settlingApi = _readyAt.time_since_epoch().count() != 0 &&
        (now - _readyAt < kAPISettleTime);
    const bool settlingLegacy = _legacySessionStart.time_since_epoch().count() != 0 &&
        (now - _legacySessionStart < kLegacySettleTime);
    if (!expectingNewGame && !settlingApi && !settlingLegacy) {
        return;
    }
    _awaitingPostLoadMenuClose = true;
    _legacyWaitStarted.clear();
    if (_readyAt.time_since_epoch().count() != 0) {
        _readyAt = now;
    }
    if (_legacySessionStart.time_since_epoch().count() != 0) {
        _legacySessionStart = now;
    }
}

void OBodyCompat::OnLoadingMenuClosed()
{
    std::lock_guard lock(_stateMutex);
    const auto now = std::chrono::steady_clock::now();
    _loadingMenuEventOpen = false;
    _loadingMenuCloseSeq.fetch_add(1, std::memory_order_release);
    _loadingMenuEventSeq.fetch_add(1, std::memory_order_release);
    _expectingNewGameLoadingMenu = false;
    _newGamePending = false;
    _newGameLoadingExpectUntil = {};
    RefreshPostLoadSettleLocked(now, false);
}

std::uint64_t OBodyCompat::ActorEventVersionLocked(RE::FormID actorId) const
{
    const auto it = _actorEventVersions.find(actorId);
    return it != _actorEventVersions.end() ? it->second : 0;
}

void OBodyCompat::DetectInstalled(const SKSE::LoadInterface* loadInterface)
{
    constexpr std::uint32_t kMinSKSEForGetPluginInfo = 0x02000120u;  // SKSE64 2.0.18
    const SKSE::PluginInfo* pluginInfo = nullptr;
    if (loadInterface && !REL::Module::IsVR() &&
        loadInterface->SKSEVersion() >= kMinSKSEForGetPluginInfo) {
        pluginInfo = loadInterface->GetPluginInfo("OBody");
    }
    const bool detected = pluginInfo != nullptr || GetModuleHandleA("OBody.dll") != nullptr;
    _installed.store(detected);

    if (pluginInfo) {
        logger::info(
            "OBodyCompat: detected SKSE plugin '{}' version 0x{:08X}",
            pluginInfo->name ? pluginInfo->name : "OBody",
            pluginInfo->version);
    } else if (detected) {
        logger::info("OBodyCompat: detected loaded OBody.dll");
    } else {
        logger::info("OBodyCompat: OBody SKSE plugin not detected");
    }
}

void OBodyCompat::RequestAPI()
{
    if (!_installed.load()) {
        if (GetModuleHandleA("OBody.dll")) {
            _installed.store(true);
            logger::info("OBodyCompat: detected loaded OBody.dll at kPostPostLoad");
        } else {
            return;
        }
    }

    if (_apiRequested.exchange(true)) {
        return;
    }

    auto* messaging = SKSE::GetMessagingInterface();
    if (!messaging) {
        logger::warn("OBodyCompat: messaging interface unavailable; suppressing generic morph refresh");
        return;
    }

    OBody::API::SKSEMessages::RequestPluginInterface request{};
    request.version = OBody::API::PluginAPIVersion::Latest;
    request.pluginInterface = &_api;
    request.readinessEventListener = std::addressof(g_readinessListener);

    const bool dispatched = messaging->Dispatch(
        OBody::API::SKSEMessages::RequestPluginInterface::type,
        std::addressof(request),
        sizeof(request),
        "OBody");

    if (!dispatched || !_api) {
        logger::warn(
            "OBodyCompat: OBody is installed, but its plugin API did not respond. "
            "Tailor will suppress the generic NiNode morph refresh for OBody compatibility.");
        return;
    }

    logger::info("OBodyCompat: OBody plugin API acquired; waiting for readiness");
}

void OBodyCompat::OnOBodyReady()
{
    auto* api = _api;
    if (!api) {
        return;
    }

    std::uint64_t generation = 0;
    {
        std::lock_guard lock(_stateMutex);
        _apiReady.store(false);
        ++_sessionGeneration;
        ClearSessionStateLocked();
        generation = _sessionGeneration;
    }

    api->SetOwner("Tailor");
    if (!api->HasRegisteredEventListener(g_actorChangeListener)) {
        if (!api->RegisterEventListener(g_actorChangeListener)) {
            logger::warn("OBodyCompat: could not register OBody actor-change listener");
        }
    }

    // OBody has just loaded its cosave registry. Copy exact assignments outside
    // _stateMutex before actor initialization can replace missing live markers.
    const auto trackedIds = CollectTrackedActorIds();
    std::unordered_map<RE::FormID, std::string> snapshot;
    for (const auto actorId : trackedIds) {
        auto* actor = RE::TESForm::LookupByID<RE::Actor>(actorId);
        if (!actor || !actor->GetActorBase()) {
            continue;
        }

        OBody::API::PresetAssignmentInformation preset{};
        api->GetPresetAssignedToActor(actor, preset);
        if (!preset.presetName.empty()) {
            snapshot.emplace(actorId, std::string(preset.presetName));
        }
    }

    const auto eventSeq = _loadingMenuEventSeq.load(std::memory_order_acquire);
    const bool loadingOpen = IsLoadingMenuOpen();
    std::size_t capturedCount = 0;
    {
        std::lock_guard lock(_stateMutex);
        if (generation != _sessionGeneration) {
            return;
        }
        for (auto& [actorId, presetName] : snapshot) {
            if (_intentionallyUnassignedActors.contains(actorId) ||
                _actorEventVersions.contains(actorId)) {
                continue;
            }
            _capturedPresets.try_emplace(actorId, std::move(presetName));
        }
        capturedCount = _capturedPresets.size();
        const auto now = std::chrono::steady_clock::now();
        const bool stillLoading = ResolveStillLoadingLocked(loadingOpen, eventSeq);
        _readyAt = now;
        _awaitingPostLoadMenuClose = stillLoading;
        const bool expectLoading = !stillLoading && _newGamePending &&
            (_loadingMenuCloseSeq.load(std::memory_order_acquire) == _preNewGameLoadingCloseSeq);
        _expectingNewGameLoadingMenu = expectLoading;
        _newGameLoadingExpectUntil = expectLoading
            ? (now + std::chrono::seconds(60))
            : std::chrono::steady_clock::time_point{};
        _apiReady.store(true);
    }

    logger::info(
        "OBodyCompat: OBody API is ready; captured {} Tailor-managed preset assignment(s)",
        capturedCount);
}

void OBodyCompat::RebuildReadySnapshotIfStillReady(bool forNewGame)
{
    auto* api = _api;
    if (!api) {
        return;
    }

    std::uint64_t generation = 0;
    {
        std::lock_guard lock(_stateMutex);
        if (!_apiReady.load() || _readyAt.time_since_epoch().count() != 0) {
            return;
        }
        ++_sessionGeneration;
        ClearSessionStateLocked();
        generation = _sessionGeneration;
    }

    api->SetOwner("Tailor");
    if (!api->HasRegisteredEventListener(g_actorChangeListener)) {
        if (!api->RegisterEventListener(g_actorChangeListener)) {
            logger::warn("OBodyCompat: could not register OBody actor-change listener");
        }
    }

    const auto trackedIds = CollectTrackedActorIds();
    std::unordered_map<RE::FormID, std::string> snapshot;
    for (const auto actorId : trackedIds) {
        auto* actor = RE::TESForm::LookupByID<RE::Actor>(actorId);
        if (!actor || !actor->GetActorBase()) {
            continue;
        }

        OBody::API::PresetAssignmentInformation preset{};
        api->GetPresetAssignedToActor(actor, preset);
        if (!preset.presetName.empty()) {
            snapshot.emplace(actorId, std::string(preset.presetName));
        }
    }

    const auto eventSeq = _loadingMenuEventSeq.load(std::memory_order_acquire);
    const bool loadingOpen = IsLoadingMenuOpen();
    std::size_t capturedCount = 0;
    {
        std::lock_guard lock(_stateMutex);
        if (generation != _sessionGeneration || !_apiReady.load() || _api != api) {
            return;
        }
        for (auto& [actorId, presetName] : snapshot) {
            if (_intentionallyUnassignedActors.contains(actorId) ||
                _actorEventVersions.contains(actorId)) {
                continue;
            }
            _capturedPresets.try_emplace(actorId, std::move(presetName));
        }
        capturedCount = _capturedPresets.size();
        const auto now = std::chrono::steady_clock::now();
        const bool stillLoading = ResolveStillLoadingLocked(loadingOpen, eventSeq);
        _readyAt = now;
        _awaitingPostLoadMenuClose = stillLoading;
        const bool expectLoading = forNewGame && !stillLoading && _newGamePending &&
            (_loadingMenuCloseSeq.load(std::memory_order_acquire) == _preNewGameLoadingCloseSeq);
        _expectingNewGameLoadingMenu = expectLoading;
        _newGameLoadingExpectUntil = expectLoading
            ? (now + std::chrono::seconds(60))
            : std::chrono::steady_clock::time_point{};
    }

    logger::info(
        "OBodyCompat: rebuilt OBody snapshot for {} Tailor-managed preset assignment(s)",
        capturedCount);
}

void OBodyCompat::CaptureTrackedPresets()
{
    auto* api = _api;
    if (!api) {
        return;
    }

    std::uint64_t generation = 0;
    {
        std::lock_guard lock(_stateMutex);
        if (!_apiReady.load() || _readyAt.time_since_epoch().count() == 0) {
            return;
        }
        generation = _sessionGeneration;
    }

    const auto trackedIds = CollectTrackedActorIds();
    std::vector<std::pair<RE::FormID, std::uint64_t>> candidates;
    candidates.reserve(trackedIds.size());
    {
        std::lock_guard lock(_stateMutex);
        if (generation != _sessionGeneration || !_apiReady.load() || _api != api) {
            return;
        }
        for (const auto actorId : trackedIds) {
            if (_capturedPresets.contains(actorId) ||
                _intentionallyUnassignedActors.contains(actorId) ||
                _actorEventVersions.contains(actorId)) {
                continue;
            }
            candidates.emplace_back(actorId, ActorEventVersionLocked(actorId));
        }
    }

    if (candidates.empty()) {
        return;
    }

    std::vector<std::tuple<RE::FormID, std::uint64_t, std::string>> snapshot;
    snapshot.reserve(candidates.size());
    for (const auto& [actorId, ver] : candidates) {
        auto* actor = RE::TESForm::LookupByID<RE::Actor>(actorId);
        if (!actor || !actor->GetActorBase()) {
            continue;
        }
        OBody::API::PresetAssignmentInformation preset{};
        api->GetPresetAssignedToActor(actor, preset);
        if (!preset.presetName.empty()) {
            snapshot.emplace_back(actorId, ver, std::string(preset.presetName));
        }
    }

    if (snapshot.empty()) {
        return;
    }

    std::lock_guard lock(_stateMutex);
    if (generation != _sessionGeneration || !_apiReady.load() || _api != api) {
        return;
    }
    for (auto& [actorId, ver, presetName] : snapshot) {
        if (_intentionallyUnassignedActors.contains(actorId) ||
            ActorEventVersionLocked(actorId) != ver) {
            continue;
        }
        _capturedPresets.try_emplace(actorId, std::move(presetName));
    }
}

void OBodyCompat::OnOBodyNoLongerReady()
{
    {
        std::lock_guard lock(_stateMutex);
        _apiReady.store(false);
        ++_sessionGeneration;
        ClearSessionStateLocked();
    }
    logger::info("OBodyCompat: OBody API is no longer ready");
}

void OBodyCompat::OnPreLoadGame()
{
    // Invalidate current-session state and in-flight VR tasks without forcing
    // _apiReady false: if the user cancels a missing-content load prompt, OBody
    // never reverts or re-emits OBodyIsReady(). Real loads clear _apiReady in
    // OnOBodyNoLongerReady().
    std::lock_guard lock(_stateMutex);
    _newGamePending = false;
    ++_sessionGeneration;
    ClearSessionStateLocked();
}

void OBodyCompat::OnPostLoadGame()
{
    const auto eventSeq = _loadingMenuEventSeq.load(std::memory_order_acquire);
    const bool loadingOpen = IsLoadingMenuOpen();
    bool needsRebuild = false;
    {
        std::lock_guard lock(_stateMutex);
        const auto now = std::chrono::steady_clock::now();
        const bool stillLoading = ResolveStillLoadingLocked(loadingOpen, eventSeq);
        _legacySessionStart = now;
        _legacyWaitStarted.clear();
        _newGamePending = false;
        _expectingNewGameLoadingMenu = false;
        _newGameLoadingExpectUntil = {};
        needsRebuild = (_api != nullptr && _apiReady.load() && _readyAt.time_since_epoch().count() == 0);
        if (!needsRebuild) {
            if (_api != nullptr && _apiReady.load() && _readyAt.time_since_epoch().count() != 0) {
                _readyAt = now;
            }
            _awaitingPostLoadMenuClose = stillLoading;
        }
    }

    if (needsRebuild) {
        RebuildReadySnapshotIfStillReady(false);
        return;
    }
    CaptureTrackedPresets();
}

void OBodyCompat::OnPreNewGame()
{
    // Invalidate prior-save state and in-flight VR tasks immediately without
    // clearing _apiReady, since OBody may remain ready across kNewGame.
    std::lock_guard lock(_stateMutex);
    _newGamePending = true;
    _preNewGameLoadingCloseSeq = _loadingMenuCloseSeq.load(std::memory_order_acquire);
    ++_sessionGeneration;
    ClearSessionStateLocked();
}

void OBodyCompat::OnNewGame()
{
    const auto eventSeq = _loadingMenuEventSeq.load(std::memory_order_acquire);
    const bool loadingOpen = IsLoadingMenuOpen();
    bool alreadyReadyWithTimestamp = false;
    bool needsRebuild = false;
    {
        std::lock_guard lock(_stateMutex);
        const auto now = std::chrono::steady_clock::now();
        const bool stillLoading = ResolveStillLoadingLocked(loadingOpen, eventSeq);
        const bool expectLoading = !stillLoading && _newGamePending &&
            (_loadingMenuCloseSeq.load(std::memory_order_acquire) == _preNewGameLoadingCloseSeq);
        const auto expectUntil = expectLoading
            ? (now + std::chrono::seconds(60))
            : std::chrono::steady_clock::time_point{};
        if (!_api || !_apiReady.load()) {
            // Do not bump _sessionGeneration here: OnPreNewGame already cleared
            // prior-session state, and bumping would abort an in-flight OnOBodyReady.
            _legacySessionStart = now;
            _legacyWaitStarted.clear();
            _awaitingPostLoadMenuClose = stillLoading;
            _expectingNewGameLoadingMenu = expectLoading;
            _newGameLoadingExpectUntil = expectUntil;
            return;
        }
        if (_readyAt.time_since_epoch().count() != 0) {
            _readyAt = now;
            _awaitingPostLoadMenuClose = stillLoading;
            _expectingNewGameLoadingMenu = expectLoading;
            _newGameLoadingExpectUntil = expectUntil;
            alreadyReadyWithTimestamp = true;
        } else {
            needsRebuild = true;
        }
    }

    if (alreadyReadyWithTimestamp) {
        CaptureTrackedPresets();
        return;
    }
    if (needsRebuild) {
        RebuildReadySnapshotIfStillReady(true);
    }
}

void OBodyCompat::OnActorPresetEvent(
    RE::Actor* actor,
    std::string_view presetName,
    OBody::API::IPluginInterfaceVersionIndependent* responsibleInterface,
    bool unassigned)
{
    if (!actor) return;
    if (responsibleInterface == _api) return;

    const auto actorId = actor->GetFormID();
    const bool managed = IsActorManagedByTailor(actorId);
    const char* ownerName = nullptr;
    bool logIntentional = false;

    {
        std::lock_guard lock(_stateMutex);
        ++_actorEventVersions[actorId];
        _unprocessedWaitStarted.erase(actorId);
        _unprocessedFallbackActors.erase(actorId);
        _unavailablePresets.erase(actorId);
        _preparedActors.erase(actorId);

        // Events caused by Tailor's own exact restoration return early above.
        // A null responsible interface is OBody's automatic distribution, re-roll,
        // or blacklisting. Unassignment clears the saved baseline so OBody 5.x
        // re-rolls and newly blacklisted NPCs are not reverted by Tailor.
        if (!responsibleInterface) {
            if (unassigned) {
                _capturedPresets.erase(actorId);
            } else if (!presetName.empty()) {
                _intentionallyUnassignedActors.erase(actorId);
                if (managed && !_capturedPresets.contains(actorId)) {
                    _capturedPresets.emplace(actorId, std::string(presetName));
                }
            }
            return;
        }

        if (unassigned || presetName.empty()) {
            _capturedPresets.erase(actorId);
            _intentionallyUnassignedActors.insert(actorId);
        } else {
            _capturedPresets[actorId] = std::string(presetName);
            _intentionallyUnassignedActors.erase(actorId);
        }
        ownerName = responsibleInterface->owner ? responsibleInterface->owner : "unknown";
        logIntentional = true;
    }

    if (logIntentional) {
        logger::info(
            "OBodyCompat: recorded intentional OBody preset change for {} from '{}'",
            actor->GetDisplayFullName(),
            ownerName);
    }
}

bool OBodyCompat::IsUBEBody(RE::Actor* actor)
{
    if (!actor) {
        return false;
    }

    const auto* base = actor->GetActorBase();
    auto* race = actor->GetRace();
    if (!base || !race) {
        return false;
    }

    const auto* skin = base->skin ? base->skin : race->skin;
    if (!skin) {
        return false;
    }

    const bool female = base->GetSex() == RE::SEX::kFemale;
    const std::size_t sexIdx = female ? 0u : 1u;
    const bool cacheSkinKey =
        skin->GetFormID() != 0 &&
        race->GetFormID() != 0 &&
        !skin->IsDynamicForm() &&
        !race->IsDynamicForm();
    const std::uint64_t skinKey =
        (static_cast<std::uint64_t>(skin->GetFormID()) << 32) | race->GetFormID();

    if (cacheSkinKey) {
        std::lock_guard cacheLock(_meshCacheMutex);
        if (const auto it = _skinIsUBE[sexIdx].find(skinKey); it != _skinIsUBE[sexIdx].end()) {
            return it->second;
        }
    }

    const char* rawModel = nullptr;
    int bestPriority = -1;
    const auto reSex = female ? RE::SEXES::kFemale : RE::SEXES::kMale;
    for (const auto* addon : skin->armorAddons) {
        if (addon &&
            addon->HasPartOf(RE::BGSBipedObjectForm::BipedObjectSlot::kBody) &&
            addon->IsValidRace(race)) {
            const char* candidate = addon->bipedModels[reSex].GetModel();
            const int priority = static_cast<int>(static_cast<std::uint8_t>(addon->data.priorities[reSex]));
            if (candidate && *candidate && priority > bestPriority) {
                rawModel = candidate;
                bestPriority = priority;
            }
        }
    }

    const std::string meshPath = rawModel ? NormalizeMeshPath(rawModel) : std::string{};
    if (meshPath.empty()) {
        if (cacheSkinKey) {
            std::lock_guard cacheLock(_meshCacheMutex);
            _skinIsUBE[sexIdx].emplace(skinKey, false);
        }
        return false;
    }

    if (IsUBEPath(meshPath)) {
        std::lock_guard cacheLock(_meshCacheMutex);
        _meshIsUBE.emplace(meshPath, true);
        if (cacheSkinKey) {
            _skinIsUBE[sexIdx].emplace(skinKey, true);
        }
        return true;
    }

    {
        std::lock_guard cacheLock(_meshCacheMutex);
        if (const auto it = _meshIsUBE.find(meshPath); it != _meshIsUBE.end()) {
            if (cacheSkinKey) {
                _skinIsUBE[sexIdx].emplace(skinKey, it->second);
            }
            return it->second;
        }
    }

    bool isUbe = false;
    bool ioError = false;
    std::string triPath;
    const auto nifStatus = ReadMeshTriPath(meshPath, triPath);
    if (nifStatus == ReadStatus::IoError) {
        ioError = true;
    } else if (nifStatus == ReadStatus::Found && !triPath.empty()) {
        if (IsUBEPath(triPath)) {
            isUbe = true;
            std::lock_guard cacheLock(_meshCacheMutex);
            _triIsUBE.emplace(triPath, true);
        } else {
            bool triCached = false;
            {
                std::lock_guard cacheLock(_meshCacheMutex);
                if (const auto it = _triIsUBE.find(triPath); it != _triIsUBE.end()) {
                    isUbe = it->second;
                    triCached = true;
                }
            }
            if (!triCached) {
                const auto triStatus = TriHasUBEMarkers(triPath);
                if (triStatus == ReadStatus::IoError) {
                    ioError = true;
                } else {
                    isUbe = (triStatus == ReadStatus::Found);
                    std::lock_guard cacheLock(_meshCacheMutex);
                    _triIsUBE.emplace(triPath, isUbe);
                }
            }
        }
    }

    if (!ioError) {
        std::lock_guard cacheLock(_meshCacheMutex);
        _meshIsUBE.emplace(meshPath, isUbe);
        if (cacheSkinKey) {
            _skinIsUBE[sexIdx].emplace(skinKey, isUbe);
        }
    }
    return isUbe;
}

bool OBodyCompat::TryCompleteUnprocessedGrace(
    RE::Actor* actor,
    RE::FormID actorId,
    std::uint64_t generation,
    std::uint64_t actorVersion,
    OBody::API::IPluginInterface* api)
{
    if (!actor || !api) {
        return false;
    }

    const auto* initial3D = GetActorBody3D(actor);
    if (!initial3D) {
        std::lock_guard lock(_stateMutex);
        if (generation == _sessionGeneration) {
            _unprocessedWaitStarted.erase(actorId);
        }
        return false;
    }

    const bool isUbe = IsUBEBody(actor);
    const auto* current3D = GetActorBody3D(actor);
    if (!current3D) {
        std::lock_guard lock(_stateMutex);
        if (generation == _sessionGeneration) {
            _unprocessedWaitStarted.erase(actorId);
        }
        return false;
    }

    std::uint64_t preQueryVer = actorVersion;
    {
        std::lock_guard lock(_stateMutex);
        if (generation != _sessionGeneration || !_apiReady.load() || _api != api) {
            return false;
        }
        preQueryVer = ActorEventVersionLocked(actorId);
    }

    const auto fresh = QueryActorOBodyState(api, actor);
    const auto checkNow = std::chrono::steady_clock::now();

    bool completed = false;
    {
        std::lock_guard lock(_stateMutex);
        if (generation != _sessionGeneration ||
            !_apiReady.load() ||
            _api != api ||
            ActorEventVersionLocked(actorId) != preQueryVer) {
            return false;
        }
        if (_intentionallyUnassignedActors.contains(actorId)) {
            _unprocessedWaitStarted.erase(actorId);
            _waitingLogged.erase(actorId);
            _preparedActors.insert(actorId);
            return true;
        }

        const auto unavailIt = _unavailablePresets.find(actorId);
        const bool currentIsUnavailable =
            unavailIt != _unavailablePresets.end() && unavailIt->second == fresh.currentPreset;
        if (_capturedPresets.contains(actorId) ||
            fresh.processed ||
            fresh.blacklisted ||
            (!fresh.currentPreset.empty() && !currentIsUnavailable)) {
            _unprocessedWaitStarted.erase(actorId);
            _unprocessedFallbackActors.erase(actorId);
            return false;
        }
        if (_unprocessedFallbackActors.contains(actorId)) {
            _unprocessedWaitStarted.erase(actorId);
            _waitingLogged.erase(actorId);
            _preparedActors.insert(actorId);
            return true;
        }

        const auto graceTime = isUbe ? kUBEUnprocessedGraceTime : kUnprocessedGraceTime;
        auto [it, inserted] = _unprocessedWaitStarted.try_emplace(
            actorId, UnprocessedWait{ checkNow, current3D });
        if (!inserted && it->second.loaded3D != current3D) {
            it->second = UnprocessedWait{ checkNow, current3D };
        }
        if (checkNow - it->second.startedAt < graceTime) {
            return false;
        }

        _unprocessedWaitStarted.erase(it);
        _waitingLogged.erase(actorId);
        _unprocessedFallbackActors.insert(actorId);
        _preparedActors.insert(actorId);
        completed = true;
    }

    if (completed) {
        if (isUbe) {
            logger::info(
                "OBodyCompat: {} has a UBE/Necoco body and remained unprocessed by OBody after settling; "
                "proceeding without an OBody preset",
                actor->GetDisplayFullName());
        } else {
            logger::info(
                "OBodyCompat: {} remained unprocessed by OBody after settling; "
                "proceeding without an OBody preset",
                actor->GetDisplayFullName());
        }
    }
    return completed;
}

bool OBodyCompat::PrepareActorForAutomaticOutfitChange(RE::Actor* actor)
{
    if (!_installed.load()) {
        return true;
    }
    if (!actor) {
        return false;
    }

    // Match OBody's own TESInit/equip-event eligibility filter. These actors
    // never receive an OBody processed marker, so waiting for one would block
    // their Tailor assignments forever.
    if (!actor->HasKeywordString("ActorTypeNPC") || actor->IsChild()) {
        return true;
    }

    const auto* npc = actor->GetActorBase();
    if (!npc) {
        return false;
    }

    const auto actorId = actor->GetFormID();
    const auto eventSeq = _loadingMenuEventSeq.load(std::memory_order_acquire);
    const bool loadingOpen = IsLoadingMenuOpen();
    const auto now = std::chrono::steady_clock::now();
    auto* api = _api;

    // OBody 4.3.7 and earlier have no native API. Their performance path delays
    // setting the processed morph marker by 3-7 seconds, so wait beyond that
    // window. This is necessarily best-effort because those versions expose no
    // deterministic preset-restoration call.
    if (!api) {
        bool logLegacy = false;
        bool ready = false;
        {
            std::lock_guard lock(_stateMutex);
            const bool stillLoading = ResolveStillLoadingLocked(loadingOpen, eventSeq);
            RefreshPostLoadSettleLocked(now, stillLoading);
            if (_awaitingPostLoadMenuClose || stillLoading ||
                _legacySessionStart.time_since_epoch().count() == 0) {
                return false;
            }
            if (_preparedActors.contains(actorId)) {
                return true;
            }

            auto [it, inserted] = _legacyWaitStarted.try_emplace(actorId, now);
            logLegacy = inserted;
            if (now - it->second >= kLegacySettleTime) {
                _preparedActors.insert(actorId);
                _legacyWaitStarted.erase(it);
                ready = true;
            }
        }
        if (logLegacy) {
            logger::warn(
                "OBodyCompat: legacy OBody detected for {}; delaying automatic outfit changes for 8 seconds. "
                "Deterministic preset preservation requires OBody 4.4+",
                actor->GetDisplayFullName());
        }
        return ready;
    }

    std::uint64_t generation = 0;
    std::uint64_t actorVersion = 0;
    {
        bool logWaiting = false;
        bool waiting = false;
        {
            std::lock_guard lock(_stateMutex);
            const bool stillLoading = ResolveStillLoadingLocked(loadingOpen, eventSeq);
            RefreshPostLoadSettleLocked(now, stillLoading);
            if (_awaitingPostLoadMenuClose || !_apiReady.load() ||
                _readyAt.time_since_epoch().count() == 0 ||
                now - _readyAt < kAPISettleTime) {
                logWaiting = _waitingLogged.insert(actorId).second;
                waiting = true;
            } else {
                if (_vrRestoreInFlight.contains(actorId)) {
                    return false;
                }
                generation = _sessionGeneration;
                actorVersion = ActorEventVersionLocked(actorId);
            }
        }
        if (waiting) {
            if (logWaiting) {
                logger::info(
                    "OBodyCompat: holding automatic outfit change for {} until OBody and its Papyrus settings settle",
                    actor->GetDisplayFullName());
            }
            return false;
        }
    }

    // Query OBody outside _stateMutex so Tailor never nests _stateMutex -> OBody lock.
    const auto query = QueryActorOBodyState(api, actor);
    OBody::API::PresetCounts counts{};
    api->GetPresetCounts(counts);

    const bool female = npc->GetSex() == RE::SEX::kFemale;
    const bool hasAllowedPresetForSex = female ? counts.female > 0 : counts.male > 0;
    const bool hasAnyPresetForSex = female
        ? (counts.female + counts.femaleBlacklisted) > 0
        : (counts.male + counts.maleBlacklisted) > 0;

    std::string presetToRestore;
    bool needGraceCheck = false;
    bool needRestore = false;
    bool logNoPresets = false;
    bool logProcessedNoPreset = false;

    {
        std::lock_guard lock(_stateMutex);
        if (generation != _sessionGeneration ||
            !_apiReady.load() ||
            _api != api ||
            ActorEventVersionLocked(actorId) != actorVersion ||
            _vrRestoreInFlight.contains(actorId)) {
            return false;
        }

        // Respect an explicit API/Papyrus unassignment. OBody intentionally has no
        // processed marker in this state, but its armor event path is safe to skip.
        if (_intentionallyUnassignedActors.contains(actorId)) {
            _preparedActors.insert(actorId);
            _waitingLogged.erase(actorId);
            _unprocessedWaitStarted.erase(actorId);
            _unavailablePresets.erase(actorId);
            return true;
        }

        const auto unavailIt = _unavailablePresets.find(actorId);
        const bool currentIsUnavailable =
            unavailIt != _unavailablePresets.end() && unavailIt->second == query.currentPreset;
        const std::string effectiveCurrent = currentIsUnavailable ? std::string{} : query.currentPreset;
        if (unavailIt != _unavailablePresets.end() &&
            !query.currentPreset.empty() &&
            !currentIsUnavailable) {
            _unavailablePresets.erase(unavailIt);
        }

        if (query.processed || query.blacklisted || !effectiveCurrent.empty() ||
            _capturedPresets.contains(actorId)) {
            _unprocessedWaitStarted.erase(actorId);
            _unprocessedFallbackActors.erase(actorId);
        } else if (_unprocessedFallbackActors.contains(actorId)) {
            _preparedActors.insert(actorId);
            _waitingLogged.erase(actorId);
            return true;
        }

        const bool wasPrepared = _preparedActors.contains(actorId);
        if (wasPrepared && (query.processed || query.blacklisted)) {
            const auto captured = _capturedPresets.find(actorId);
            if (captured == _capturedPresets.end()) {
                if (!effectiveCurrent.empty()) {
                    _capturedPresets.emplace(actorId, effectiveCurrent);
                }
                _waitingLogged.erase(actorId);
                return true;
            }
            if (captured->second == effectiveCurrent) {
                _waitingLogged.erase(actorId);
                return true;
            }
        }

        if (wasPrepared) {
            // Distribution-key resets and marker loss do not emit another API-ready
            // event. Preserve the last known preset and wait for OBody to rebuild
            // the marker before Tailor emits armor events.
            _preparedActors.erase(actorId);
        }

        if (!effectiveCurrent.empty() && !_capturedPresets.contains(actorId)) {
            _capturedPresets.emplace(actorId, effectiveCurrent);
        }

        if (const auto captured = _capturedPresets.find(actorId); captured != _capturedPresets.end()) {
            presetToRestore = captured->second;
        } else if (!effectiveCurrent.empty()) {
            presetToRestore = effectiveCurrent;
        }

        if (!hasAnyPresetForSex || (presetToRestore.empty() && !hasAllowedPresetForSex)) {
            _preparedActors.insert(actorId);
            _waitingLogged.erase(actorId);
            _unprocessedWaitStarted.erase(actorId);
            logNoPresets = true;
        } else if (query.blacklisted &&
                   (presetToRestore.empty() || effectiveCurrent == presetToRestore)) {
            // OBody ignores armor changes for blacklisted actors regardless of their
            // marker. Preserve a manually assigned captured preset when one exists,
            // but never wait on a marker that OBody itself does not require here.
            _preparedActors.insert(actorId);
            _waitingLogged.erase(actorId);
            return true;
        } else if (!query.processed && !query.blacklisted && presetToRestore.empty()) {
            needGraceCheck = true;
        } else if (presetToRestore.empty()) {
            _preparedActors.insert(actorId);
            _waitingLogged.erase(actorId);
            logProcessedNoPreset = true;
        } else if (effectiveCurrent != presetToRestore || (!query.processed && !query.blacklisted)) {
            needRestore = true;
        } else {
            _preparedActors.insert(actorId);
            _waitingLogged.erase(actorId);
            return true;
        }
    }

    if (logNoPresets) {
        logger::info(
            "OBodyCompat: no OBody presets are available for {}; Tailor outfit change may proceed",
            actor->GetDisplayFullName());
        return true;
    }

    if (logProcessedNoPreset) {
        logger::info(
            "OBodyCompat: {} is processed with no saved preset name; automatic outfit change may proceed",
            actor->GetDisplayFullName());
        return true;
    }

    if (needGraceCheck) {
        if (TryCompleteUnprocessedGrace(actor, actorId, generation, actorVersion, api)) {
            return true;
        }

        // Check if OBody processed or blacklisted the actor while IsUBEBody ran.
        std::uint64_t postGraceVer = 0;
        {
            std::lock_guard lock(_stateMutex);
            if (generation != _sessionGeneration || !_apiReady.load() || _api != api) {
                return false;
            }
            postGraceVer = ActorEventVersionLocked(actorId);
        }

        const auto afterGrace = QueryActorOBodyState(api, actor);
        bool logWaiting = false;
        {
            std::lock_guard lock(_stateMutex);
            if (generation != _sessionGeneration ||
                !_apiReady.load() ||
                _api != api ||
                ActorEventVersionLocked(actorId) != postGraceVer ||
                _vrRestoreInFlight.contains(actorId)) {
                return false;
            }
            if (afterGrace.processed || afterGrace.blacklisted) {
                _unprocessedWaitStarted.erase(actorId);
                _unprocessedFallbackActors.erase(actorId);
                if (!afterGrace.currentPreset.empty()) {
                    if (const auto unavailIt = _unavailablePresets.find(actorId);
                        unavailIt != _unavailablePresets.end() &&
                        unavailIt->second != afterGrace.currentPreset) {
                        _unavailablePresets.erase(unavailIt);
                    }
                }
                const auto cap = _capturedPresets.find(actorId);
                if (cap == _capturedPresets.end() || cap->second == afterGrace.currentPreset) {
                    if (!afterGrace.currentPreset.empty() && cap == _capturedPresets.end()) {
                        const auto unavailIt = _unavailablePresets.find(actorId);
                        if (unavailIt == _unavailablePresets.end() ||
                            unavailIt->second != afterGrace.currentPreset) {
                            _capturedPresets.emplace(actorId, afterGrace.currentPreset);
                        }
                    }
                    _preparedActors.insert(actorId);
                    _waitingLogged.erase(actorId);
                    return true;
                }
                return false;
            }

            logWaiting = _waitingLogged.insert(actorId).second;
        }
        if (logWaiting) {
            logger::info(
                "OBodyCompat: holding automatic outfit change for {} until OBody's processed marker is present",
                actor->GetDisplayFullName());
        }
        return false;
    }

    if (!needRestore) {
        return true;
    }

    // Both SE/AE and VR skip synchronous/queued morph restoration during unsafe
    // menus, unloaded 3D, or active non-override scenes on living actors.
    if (IsUnsafeRestoreMenuOpen() || !actor->Is3DLoaded()) {
        return false;
    }
    if (!actor->IsDead() &&
        !ModOverrides::GetSingleton().Contains(actorId) &&
        SceneCompat::GetSingleton().ShouldSuppressAutoDress(actor)) {
        return false;
    }

    auto handleUnavailablePreset = [&](const std::string& missingPreset) -> bool {
        std::uint64_t preFreshVer = 0;
        {
            std::lock_guard lock(_stateMutex);
            if (generation != _sessionGeneration || !_apiReady.load() || _api != api) {
                return false;
            }
            preFreshVer = ActorEventVersionLocked(actorId);
        }

        const auto fresh = QueryActorOBodyState(api, actor);
        bool acceptedFresh = false;
        bool acceptedWithoutName = false;
        std::string acceptedName;

        {
            std::lock_guard lock(_stateMutex);
            if (generation != _sessionGeneration ||
                !_apiReady.load() ||
                _api != api ||
                ActorEventVersionLocked(actorId) != preFreshVer) {
                return false;
            }
            if (_intentionallyUnassignedActors.contains(actorId)) {
                _preparedActors.insert(actorId);
                _waitingLogged.erase(actorId);
                return true;
            }
            const auto cap = _capturedPresets.find(actorId);
            if (cap == _capturedPresets.end() || cap->second != missingPreset) {
                // Baseline was cleared or changed concurrently; retry with updated state.
                return false;
            }
            _capturedPresets.erase(cap);

            _unavailablePresets[actorId] = missingPreset;
            if (!fresh.currentPreset.empty() &&
                fresh.currentPreset != missingPreset &&
                (fresh.processed || fresh.blacklisted)) {
                _capturedPresets[actorId] = fresh.currentPreset;
                _unavailablePresets.erase(actorId);
                _preparedActors.insert(actorId);
                _waitingLogged.erase(actorId);
                acceptedFresh = true;
                acceptedName = fresh.currentPreset;
            } else if (fresh.processed || fresh.blacklisted) {
                _preparedActors.insert(actorId);
                _waitingLogged.erase(actorId);
                acceptedWithoutName = true;
            }
        }

        if (acceptedFresh) {
            logger::warn(
                "OBodyCompat: saved preset '{}' is unavailable for {}; accepting OBody's current preset '{}'",
                missingPreset,
                actor->GetDisplayFullName(),
                acceptedName);
            return true;
        }
        if (acceptedWithoutName) {
            logger::warn(
                "OBodyCompat: saved preset '{}' is unavailable for {}; actor is already handled by OBody",
                missingPreset,
                actor->GetDisplayFullName());
            return true;
        }
        return false;
    };

    if (REL::Module::IsVR()) {
        struct InFlightGuard
        {
            OBodyCompat* self;
            RE::FormID id;
            std::uint64_t gen;
            bool active{true};

            ~InFlightGuard()
            {
                if (!active) return;
                try {
                    std::lock_guard guardLock(self->_stateMutex);
                    if (gen == self->_sessionGeneration) {
                        self->_vrRestoreInFlight.erase(id);
                    }
                } catch (...) {
                }
            }
        };

        bool alreadyUnavailable = false;
        bool shouldQueue = false;
        {
            std::lock_guard lock(_stateMutex);
            if (generation != _sessionGeneration ||
                !_apiReady.load() ||
                _api != api ||
                ActorEventVersionLocked(actorId) != actorVersion) {
                return false;
            }
            if (_intentionallyUnassignedActors.contains(actorId)) {
                _preparedActors.insert(actorId);
                _waitingLogged.erase(actorId);
                return true;
            }
            const auto cap = _capturedPresets.find(actorId);
            if (cap == _capturedPresets.end() || cap->second != presetToRestore) {
                return false;
            }
            if (const auto unavailIt = _unavailablePresets.find(actorId);
                unavailIt != _unavailablePresets.end() && unavailIt->second == presetToRestore) {
                alreadyUnavailable = true;
            } else {
                shouldQueue = _vrRestoreInFlight.insert(actorId).second;
            }
        }

        if (alreadyUnavailable) {
            return handleUnavailablePreset(presetToRestore);
        }

        if (shouldQueue) {
            InFlightGuard queueGuard{ this, actorId, generation };
            const auto handle = actor->GetHandle();

            const bool queued = Tailor::Delayed::QueueMorphTask(
                [this, api, handle, actorId, expectedPreset = std::move(presetToRestore), generation]() {
                    InFlightGuard taskGuard{ this, actorId, generation };

                    if (IsUnsafeRestoreMenuOpen()) {
                        return;
                    }

                    auto actorPtr = handle.get();
                    auto* target = actorPtr.get();
                    if (!target || !target->GetActorBase() || !target->Is3DLoaded()) {
                        return;
                    }
                    if (!target->IsDead() &&
                        !ModOverrides::GetSingleton().Contains(actorId) &&
                        SceneCompat::GetSingleton().ShouldSuppressAutoDress(target)) {
                        return;
                    }

                    {
                        std::lock_guard taskLock(_stateMutex);
                        if (generation != _sessionGeneration || !_apiReady.load() || _api != api) {
                            return;
                        }
                        if (_intentionallyUnassignedActors.contains(actorId)) {
                            return;
                        }
                        const auto cap = _capturedPresets.find(actorId);
                        if (cap == _capturedPresets.end() || cap->second != expectedPreset) {
                            return;
                        }
                    }

                    OBody::API::AssignPresetPayload payload{};
                    payload.flags = OBody::API::AssignPresetPayload::ForceImmediateApplicationOfMorphs;
                    payload.presetName = expectedPreset;
                    const bool assigned = api->AssignPresetToActor(target, payload);

                    bool logFailure = false;
                    bool logSuccess = false;
                    {
                        std::lock_guard taskLock(_stateMutex);
                        if (generation != _sessionGeneration) {
                            taskGuard.active = false;
                            return;
                        }
                        _vrRestoreInFlight.erase(actorId);
                        taskGuard.active = false;

                        if (_intentionallyUnassignedActors.contains(actorId)) {
                            return;
                        }
                        const auto cap = _capturedPresets.find(actorId);
                        if (cap == _capturedPresets.end() || cap->second != expectedPreset) {
                            return;
                        }

                        if (!assigned) {
                            _unavailablePresets[actorId] = expectedPreset;
                            _capturedPresets.erase(cap);
                            logFailure = true;
                        } else {
                            _unavailablePresets.erase(actorId);
                            logSuccess = true;
                        }
                    }

                    if (logFailure) {
                        logger::warn(
                            "OBodyCompat: saved preset '{}' is unavailable for {} on VR; will allow fallback",
                            expectedPreset,
                            target->GetDisplayFullName());
                    } else if (logSuccess) {
                        logger::info(
                            "OBodyCompat: restored exact preset '{}' for {} on VR before Tailor outfit change",
                            expectedPreset,
                            target->GetDisplayFullName());
                    }
                });

            if (queued) {
                queueGuard.active = false;
            }
        }
        return false;
    }

    // Re-verify baseline right before calling AssignPresetToActor on SE/AE.
    {
        std::lock_guard lock(_stateMutex);
        if (generation != _sessionGeneration ||
            !_apiReady.load() ||
            _api != api ||
            ActorEventVersionLocked(actorId) != actorVersion ||
            _vrRestoreInFlight.contains(actorId)) {
            return false;
        }
        if (_intentionallyUnassignedActors.contains(actorId)) {
            _preparedActors.insert(actorId);
            _waitingLogged.erase(actorId);
            return true;
        }
        const auto cap = _capturedPresets.find(actorId);
        if (cap == _capturedPresets.end() || cap->second != presetToRestore) {
            return false;
        }
    }

    OBody::API::AssignPresetPayload payload{};
    payload.flags = OBody::API::AssignPresetPayload::ForceImmediateApplicationOfMorphs;
    payload.presetName = presetToRestore;
    const bool assigned = api->AssignPresetToActor(actor, payload);

    if (!assigned) {
        if (handleUnavailablePreset(presetToRestore)) {
            return true;
        }
        logger::warn(
            "OBodyCompat: saved preset '{}' is unavailable for {}; retrying with OBody fallback",
            presetToRestore,
            actor->GetDisplayFullName());
        return false;
    }

    // OBody's return value only means that the preset name was found.
    // Verify the registry name and current-key marker after the exact
    // assignment before allowing Tailor's armor events to proceed.
    std::uint64_t postAssignVer = 0;
    {
        std::lock_guard lock(_stateMutex);
        if (generation != _sessionGeneration || !_apiReady.load() || _api != api) {
            return false;
        }
        postAssignVer = ActorEventVersionLocked(actorId);
    }

    const auto restored = QueryActorOBodyState(api, actor);
    bool logNotProcessedYet = false;
    {
        std::lock_guard lock(_stateMutex);
        if (generation != _sessionGeneration ||
            !_apiReady.load() ||
            _api != api ||
            ActorEventVersionLocked(actorId) != postAssignVer) {
            return false;
        }
        if (_intentionallyUnassignedActors.contains(actorId)) {
            if (!restored.currentPreset.empty()) {
                return false;
            }
            _preparedActors.insert(actorId);
            _waitingLogged.erase(actorId);
            return true;
        }
        const auto cap = _capturedPresets.find(actorId);
        if (cap == _capturedPresets.end() || cap->second != presetToRestore) {
            return false;
        }
        if ((!restored.blacklisted && !restored.processed) ||
            restored.currentPreset != presetToRestore) {
            logNotProcessedYet = true;
        } else {
            _unavailablePresets.erase(actorId);
            _preparedActors.insert(actorId);
            _waitingLogged.erase(actorId);
        }
    }

    if (logNotProcessedYet) {
        logger::info(
            "OBodyCompat: exact preset '{}' was accepted for {}, but OBody is not processed yet; retaining retry",
            presetToRestore,
            actor->GetDisplayFullName());
        return false;
    }

    logger::info(
        "OBodyCompat: restored exact preset '{}' for {} before Tailor outfit change",
        presetToRestore,
        actor->GetDisplayFullName());
    return true;
}

bool OBodyCompat::TryRefreshMorphs(RE::Actor*)
{
    if (!_installed.load()) {
        return false;
    }

    if (!_passiveModeLogged.exchange(true)) {
        logger::info(
            "OBodyCompat: leaving morph and ORefit updates to OBody's armor equip events; "
            "Tailor will not request a full preset reapplication");
    }

    return true;
}

bool OBodyCompat::IsSafeToApplyMorphs(RE::Actor* actor)
{
    if (!_installed.load()) {
        return true;
    }
    if (!actor) {
        return false;
    }
    if (!actor->HasKeywordString("ActorTypeNPC") || actor->IsChild()) {
        return true;
    }

    const auto actorId = actor->GetFormID();
    const auto eventSeq = _loadingMenuEventSeq.load(std::memory_order_acquire);
    const bool loadingOpen = IsLoadingMenuOpen();
    const auto now = std::chrono::steady_clock::now();
    auto* api = _api;

    if (!api) {
        std::lock_guard lock(_stateMutex);
        const bool stillLoading = ResolveStillLoadingLocked(loadingOpen, eventSeq);
        RefreshPostLoadSettleLocked(now, stillLoading);
        if (_awaitingPostLoadMenuClose || stillLoading) {
            return false;
        }
        if (_preparedActors.contains(actorId)) {
            return true;
        }
        if (auto it = _legacyWaitStarted.find(actorId); it != _legacyWaitStarted.end()) {
            if (now - it->second < kLegacySettleTime) {
                return false;
            }
            _preparedActors.insert(actorId);
            _legacyWaitStarted.erase(it);
            return true;
        }
        if (_legacySessionStart.time_since_epoch().count() == 0) {
            return false;
        }
        return now - _legacySessionStart >= kLegacySettleTime;
    }

    const auto* npc = actor->GetActorBase();
    if (!npc) {
        return false;
    }

    for (int attempt = 0; attempt < 3; ++attempt) {
        const auto attemptEventSeq = attempt == 0
            ? eventSeq
            : _loadingMenuEventSeq.load(std::memory_order_acquire);
        const bool attemptLoadingOpen = attempt == 0 ? loadingOpen : IsLoadingMenuOpen();
        const auto attemptNow = attempt == 0 ? now : std::chrono::steady_clock::now();
        std::uint64_t generation = 0;
        std::uint64_t actorVersion = 0;
        bool settled = false;
        {
            std::lock_guard lock(_stateMutex);
            const bool stillLoading = ResolveStillLoadingLocked(attemptLoadingOpen, attemptEventSeq);
            RefreshPostLoadSettleLocked(attemptNow, stillLoading);
            if (_awaitingPostLoadMenuClose || !_apiReady.load() ||
                _readyAt.time_since_epoch().count() == 0) {
                return false;
            }
            if (_intentionallyUnassignedActors.contains(actorId)) {
                return true;
            }
            if (_vrRestoreInFlight.contains(actorId)) {
                return false;
            }
            generation = _sessionGeneration;
            actorVersion = ActorEventVersionLocked(actorId);
            settled = (attemptNow - _readyAt >= kAPISettleTime);
        }

        const auto query = QueryActorOBodyState(api, actor);
        if (query.processed || query.blacklisted) {
            std::lock_guard lock(_stateMutex);
            if (generation != _sessionGeneration || !_apiReady.load() || _api != api) {
                return false;
            }
            if (_intentionallyUnassignedActors.contains(actorId)) {
                return true;
            }
            if (_vrRestoreInFlight.contains(actorId)) {
                return false;
            }
            if (ActorEventVersionLocked(actorId) != actorVersion) {
                continue;
            }
            _unprocessedWaitStarted.erase(actorId);
            _unprocessedFallbackActors.erase(actorId);
            return true;
        }

        OBody::API::PresetCounts counts{};
        api->GetPresetCounts(counts);
        const bool female = npc->GetSex() == RE::SEX::kFemale;
        const bool hasAllowedPresetForSex = female ? counts.female > 0 : counts.male > 0;
        const bool hasAnyPresetForSex = female
            ? (counts.female + counts.femaleBlacklisted) > 0
            : (counts.male + counts.maleBlacklisted) > 0;

        bool retryOnVersion = false;
        {
            std::lock_guard lock(_stateMutex);
            if (generation != _sessionGeneration || !_apiReady.load() || _api != api) {
                return false;
            }
            if (_intentionallyUnassignedActors.contains(actorId)) {
                return true;
            }
            if (ActorEventVersionLocked(actorId) != actorVersion) {
                retryOnVersion = true;
            } else if (!hasAnyPresetForSex) {
                return true;
            } else {
                const auto unavailIt = _unavailablePresets.find(actorId);
                const bool currentIsUnavailable =
                    unavailIt != _unavailablePresets.end() && unavailIt->second == query.currentPreset;
                const bool hasValidPreset =
                    (!query.currentPreset.empty() && !currentIsUnavailable) || _capturedPresets.contains(actorId);
                if (hasValidPreset) {
                    _unprocessedWaitStarted.erase(actorId);
                    _unprocessedFallbackActors.erase(actorId);
                    return false;
                }
                if (_unprocessedFallbackActors.contains(actorId) || !hasAllowedPresetForSex) {
                    return true;
                }
                if (!settled) {
                    return false;
                }
            }
        }
        if (retryOnVersion) {
            continue;
        }

        if (TryCompleteUnprocessedGrace(actor, actorId, generation, actorVersion, api)) {
            return true;
        }

        std::uint64_t postGraceVer = 0;
        {
            std::lock_guard lock(_stateMutex);
            if (generation != _sessionGeneration || !_apiReady.load() || _api != api) {
                return false;
            }
            if (_intentionallyUnassignedActors.contains(actorId)) {
                return true;
            }
            if (_vrRestoreInFlight.contains(actorId)) {
                return false;
            }
            postGraceVer = ActorEventVersionLocked(actorId);
            if (postGraceVer != actorVersion) {
                continue;
            }
        }

        const auto afterGrace = QueryActorOBodyState(api, actor);
        {
            std::lock_guard lock(_stateMutex);
            if (generation != _sessionGeneration || !_apiReady.load() || _api != api) {
                return false;
            }
            if (_intentionallyUnassignedActors.contains(actorId)) {
                return true;
            }
            if (ActorEventVersionLocked(actorId) != postGraceVer) {
                continue;
            }
            if (afterGrace.processed || afterGrace.blacklisted) {
                if (_vrRestoreInFlight.contains(actorId)) {
                    return false;
                }
                _unprocessedWaitStarted.erase(actorId);
                _unprocessedFallbackActors.erase(actorId);
                return true;
            }
        }
        return false;
    }

    return false;
}

std::chrono::milliseconds OBodyCompat::GetMorphRetryDelay(RE::Actor* actor)
{
    if (!_installed.load() || !actor) {
        return std::chrono::milliseconds(0);
    }
    if (!actor->HasKeywordString("ActorTypeNPC") || actor->IsChild()) {
        return std::chrono::milliseconds(0);
    }

    const auto actorId = actor->GetFormID();
    const auto eventSeq = _loadingMenuEventSeq.load(std::memory_order_acquire);
    const bool loadingOpen = IsLoadingMenuOpen();
    const auto now = std::chrono::steady_clock::now();
    auto* api = _api;

    if (!api) {
        std::lock_guard lock(_stateMutex);
        const bool stillLoading = ResolveStillLoadingLocked(loadingOpen, eventSeq);
        RefreshPostLoadSettleLocked(now, stillLoading);
        if (_awaitingPostLoadMenuClose || stillLoading) {
            return kNotReadyRetryDelay;
        }
        if (_preparedActors.contains(actorId)) {
            return std::chrono::milliseconds(1);
        }
        if (const auto it = _legacyWaitStarted.find(actorId); it != _legacyWaitStarted.end()) {
            return now - it->second < kLegacySettleTime
                ? ClampPositiveMs(kLegacySettleTime - (now - it->second))
                : std::chrono::milliseconds(1);
        }
        if (_legacySessionStart.time_since_epoch().count() == 0) {
            return kNotReadyRetryDelay;
        }
        return now - _legacySessionStart < kLegacySettleTime
            ? ClampPositiveMs(kLegacySettleTime - (now - _legacySessionStart))
            : std::chrono::milliseconds(1);
    }

    const auto* npc = actor->GetActorBase();
    if (!npc) {
        return std::chrono::milliseconds(0);
    }

    const auto* current3D = GetActorBody3D(actor);
    if (!current3D) {
        std::lock_guard lock(_stateMutex);
        _unprocessedWaitStarted.erase(actorId);
        return std::chrono::milliseconds(0);
    }

    std::uint64_t generation = 0;
    std::uint64_t actorVersion = 0;
    {
        std::lock_guard lock(_stateMutex);
        const bool stillLoading = ResolveStillLoadingLocked(loadingOpen, eventSeq);
        RefreshPostLoadSettleLocked(now, stillLoading);
        if (_awaitingPostLoadMenuClose || !_apiReady.load() ||
            _readyAt.time_since_epoch().count() == 0) {
            return kNotReadyRetryDelay;
        }
        if (_intentionallyUnassignedActors.contains(actorId)) {
            return std::chrono::milliseconds(1);
        }
        if (_vrRestoreInFlight.contains(actorId)) {
            return kVRRestoreInFlightRetryDelay;
        }
        if (_unprocessedFallbackActors.contains(actorId)) {
            return std::chrono::milliseconds(1);
        }
        if (now - _readyAt < kAPISettleTime) {
            return ClampPositiveMs(kAPISettleTime - (now - _readyAt));
        }
        generation = _sessionGeneration;
        actorVersion = ActorEventVersionLocked(actorId);
    }

    const auto query = QueryActorOBodyState(api, actor);
    if (query.processed || query.blacklisted) {
        std::lock_guard lock(_stateMutex);
        if (generation == _sessionGeneration && _apiReady.load() && _api == api) {
            if (_vrRestoreInFlight.contains(actorId)) {
                return kVRRestoreInFlightRetryDelay;
            }
            if (ActorEventVersionLocked(actorId) == actorVersion) {
                _unprocessedWaitStarted.erase(actorId);
                _unprocessedFallbackActors.erase(actorId);
            }
            return std::chrono::milliseconds(1);
        }
        return std::chrono::milliseconds(0);
    }

    OBody::API::PresetCounts counts{};
    api->GetPresetCounts(counts);
    const bool female = npc->GetSex() == RE::SEX::kFemale;
    const bool hasAllowedPresetForSex = female ? counts.female > 0 : counts.male > 0;
    const bool hasAnyPresetForSex = female
        ? (counts.female + counts.femaleBlacklisted) > 0
        : (counts.male + counts.maleBlacklisted) > 0;

    {
        std::lock_guard lock(_stateMutex);
        if (generation != _sessionGeneration || !_apiReady.load() || _api != api) {
            return std::chrono::milliseconds(0);
        }
        if (ActorEventVersionLocked(actorId) != actorVersion) {
            return std::chrono::milliseconds(1);
        }
        if (_intentionallyUnassignedActors.contains(actorId)) {
            return std::chrono::milliseconds(1);
        }
        if (_vrRestoreInFlight.contains(actorId)) {
            return kVRRestoreInFlightRetryDelay;
        }
        if (!hasAnyPresetForSex) {
            return std::chrono::milliseconds(1);
        }
        const auto unavailIt = _unavailablePresets.find(actorId);
        const bool currentIsUnavailable =
            unavailIt != _unavailablePresets.end() && unavailIt->second == query.currentPreset;
        const bool hasValidPreset =
            (!query.currentPreset.empty() && !currentIsUnavailable) || _capturedPresets.contains(actorId);
        if (hasValidPreset) {
            _unprocessedWaitStarted.erase(actorId);
            _unprocessedFallbackActors.erase(actorId);
            return kNotReadyRetryDelay;
        }
        if (_unprocessedFallbackActors.contains(actorId) || !hasAllowedPresetForSex) {
            return std::chrono::milliseconds(1);
        }
        if (!_unprocessedWaitStarted.contains(actorId)) {
            return std::chrono::milliseconds(1);
        }
    }

    const bool isUbe = IsUBEBody(actor);
    const auto* post3D = GetActorBody3D(actor);
    if (!post3D) {
        std::lock_guard lock(_stateMutex);
        if (generation == _sessionGeneration) {
            _unprocessedWaitStarted.erase(actorId);
        }
        return std::chrono::milliseconds(0);
    }

    std::lock_guard lock(_stateMutex);
    if (generation != _sessionGeneration || !_apiReady.load() || _api != api) {
        return std::chrono::milliseconds(0);
    }
    if (ActorEventVersionLocked(actorId) != actorVersion) {
        return std::chrono::milliseconds(1);
    }
    if (_intentionallyUnassignedActors.contains(actorId) ||
        _unprocessedFallbackActors.contains(actorId)) {
        return std::chrono::milliseconds(1);
    }
    if (_vrRestoreInFlight.contains(actorId)) {
        return kVRRestoreInFlightRetryDelay;
    }
    const auto it = _unprocessedWaitStarted.find(actorId);
    if (it == _unprocessedWaitStarted.end() || it->second.loaded3D != post3D) {
        return std::chrono::milliseconds(1);
    }

    const auto graceTime = isUbe ? kUBEUnprocessedGraceTime : kUnprocessedGraceTime;
    const auto elapsed = std::chrono::steady_clock::now() - it->second.startedAt;
    if (elapsed >= graceTime) {
        return std::chrono::milliseconds(1);
    }
    return ClampPositiveMs(graceTime - elapsed);
}
