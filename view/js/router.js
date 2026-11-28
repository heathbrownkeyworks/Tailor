// The page's navigation state and rules, ported from TailorScreen.cpp
// (ScreenState, Navigate, Leave, StartCycle, Edit, ConfirmCycle, the back
// chain at the end of Shell, and Events). Pure: it mutates the state it is
// given and emits through the function it is given, so Node can test it.
(function () {
    'use strict';
    const SUBPAGES = ['create', 'categories', 'blacklist', 'addwigs'];

    function initialState() {
        return {
            page: 'main', wigs: false, generation: 0,
            search: '', name: '', nameCut: '', nameFull: '', pluginSearch: '', newCategoryName: '',
            selectedPlugin: '', categoryName: '', selectedFile: '', slotFilter: '',
            exportArmorFilter: '', exportCategoryFilter: '', transferError: '', hotkeyArmed: false, hotkeyError: null,
            librarySearch: '', libraryCategoryName: '', libraryCategory: -1, libraryStashed: false, libraryWigs: false,
            libraryFocusId: 0, libraryReveal: false, libraryRevealOnRefresh: false,
            wigRowCategories: {}, selectedColor: -1,
            category: -1, lastCategory: null, rackId: null, situation: 0, pickerSituation: 0,
            editId: 0, editBaseline: null, previewId: 0, deleteId: 0, outfitSex: -1, librarySex: null, exportSex: null,
            categoryIds: new Set(), exportIds: new Set(), items: [], createPreview: null, source: 'mods', taken: new Set(),
            outfitPreview: false, wigPreview: false, hairEditor: false,
            exportSucceeded: false, defaultHairPending: false, transferPending: false, transferLoading: false,
            settingsReturn: 'main', settingsReturnWigs: false,
            rotating: false, jumpOpen: false,
            rgb: [0.5, 0.5, 0.5], colorHue: 0, colorSaturation: 0, yaw: 0
        };
    }
    const librarySubpage = page => SUBPAGES.includes(page);
    function forgetName(s) { s.name = ''; s.nameCut = ''; s.nameFull = ''; }

    // Create and Edit: the outfit as it was when the page was entered (a new outfit's empty state, or the outfit as it
    // loaded), and whether it differs now: name, categories, sex or pieces. A piece only tried on is no change, nor are
    // the same pieces or categories in another order.
    function outfitDraft(s) {
        return JSON.stringify([String(s.name || '').trim(), [...s.categoryIds].map(String).sort(), String(s.outfitSex),
            s.items.map(i => i.plugin + '|' + i.formId).sort()]);
    }
    function editUnsaved(s) { return s.page === 'create' && s.editBaseline !== null && outfitDraft(s) !== s.editBaseline; }
    function leave(s, emit) {
        s.rotating = false;
        s.jumpOpen = false;
        s.hotkeyArmed = false;
        s.hotkeyError = null;
        if (s.page === 'cycle') emit(s.wigs ? 'wiggyCancelCycle' : 'tailorCancelCycle');
        if (s.outfitPreview) emit('tailorCancelCreateOutfit');
        if (s.wigPreview) emit('wiggyEndPreview');
        if (s.hairEditor) emit('wiggyCloseHairColor', {});
        s.outfitPreview = s.wigPreview = s.hairEditor = false;
        s.previewId = 0;
        s.createPreview = null;
        s.pickerSituation = s.situation = 0;
        s.rackId = null;
        s.search = '';
    }
    function restoreLibrary(s) {
        s.search = s.librarySearch;
        s.category = s.libraryCategory;
        s.categoryName = s.libraryCategoryName;
        s.libraryReveal = true;
    }
    function navigate(s, page, wigs, emit) {
        if (page === 'settings' && s.page !== 'settings') {
            s.settingsReturn = s.page === 'create' ? 'library' : s.page;
            s.settingsReturnWigs = s.wigs;
        }
        const returning = page === 'library' && librarySubpage(s.page) && s.libraryStashed && s.libraryWigs === wigs;
        if (s.page === 'library' && librarySubpage(page) && s.wigs === wigs) {
            s.librarySearch = s.search;
            s.libraryCategory = s.category;
            s.libraryCategoryName = s.categoryName;
            s.libraryWigs = wigs;
            s.libraryStashed = true;
        }
        leave(s, emit);
        s.page = page;
        s.wigs = wigs;
        s.category = -1;
        if (returning) restoreLibrary(s);
        else if (page === 'library') { s.libraryStashed = false; s.libraryFocusId = 0; s.librarySex = null; }
        switch (page) {
            case 'main': if (!wigs) emit('tailorRequestSituations'); break;   // the card's situations; the plugin sends none on open
            case 'library': if (!wigs) emit('tailorRequestOutfits'); break;
            case 'categories': emit('tailorRequestAllCategories'); break;
            case 'blacklist': emit(wigs ? 'wiggyRequestBlacklist' : 'tailorRequestBlacklist'); break;
            case 'situations': emit(wigs ? 'wiggyRequestWigSituations' : 'tailorRequestSituations'); break;
            case 'export': case 'import': s.transferLoading = true; emit('tailorRequestTransferData'); break;
            case 'addwigs': s.wigRowCategories = {}; emit('wiggyRequestMods'); break;
            case 'haircolor': case 'customcolors': emit('wiggyOpenHairColor', {}); s.hairEditor = true; break;
            default: break;
        }
    }
    // Outfits is the dressing room: a rack opened from inside a rack cancels the first, so the
    // target goes back as they were before the plugin captures them for the second; the open category is the
    // list's last one and rides in rackId while the rack is open.
    function startCycle(s, category, situation, wigs, emit) {
        if (s.page === 'cycle') emit(s.wigs ? 'wiggyCancelCycle' : 'tailorCancelCycle');
        s.rackId = wigs ? category.index : category.id;
        s.lastCategory = category;
        s.categoryName = category.displayName || category.name || '';
        s.situation = situation || 0;
        s.pickerSituation = 0;
        s.page = 'cycle';
        s.wigs = !!wigs;
        s.jumpOpen = false;
        if (wigs) emit('wiggySelectCategory', { category: category.index });
        else {
            const payload = { id: category.id };
            if (situation) payload.situation = situation;
            emit('tailorSelectCategory', payload);
        }
    }
    function confirmCycle(s, data, emit) {
        if (!data || !(data.total > 0)) return;
        const situation = s.situation;
        if (situation) emit(s.wigs ? 'wiggyConfirmSituationCycle' : 'tailorConfirmSituationCycle', { situation });
        else emit(s.wigs ? 'wiggyConfirmCycle' : 'tailorConfirmCycle');
        s.page = situation ? 'situations' : 'main';
        s.situation = 0;
        s.rackId = null;
        s.jumpOpen = false;
        if (situation) emit(s.wigs ? 'wiggyRequestWigSituations' : 'tailorRequestSituations');
    }
    function edit(s, id, emit) {
        navigate(s, 'create', false, emit);
        s.libraryFocusId = id;
        s.editId = id;
        forgetName(s);
        s.items = [];
        s.taken = new Set();   // plugin|formId of the pieces taken from the pack in this edit
        s.source = 'mods';
        s.categoryIds = new Set();
        s.outfitSex = -1;
        s.selectedPlugin = '';
        s.slotFilter = '';
        s.pluginSearch = '';
        s.outfitPreview = true;
        s.editBaseline = outfitDraft(s);
        emit('tailorBeginCreateOutfit');
        emit('tailorRequestArmorPlugins');
        if (id) emit('tailorRequestOutfitData', { outfitId: id });
    }
    // Remove on a piece in the outfit: off the preview and out of the outfit; one taken from the pack in this edit
    // goes back to it.
    function removePiece(s, item, emit) {
        emit('tailorUnequipArmorItem', item);
        const at = s.items.indexOf(item); if (at >= 0) s.items.splice(at, 1);
        if (s.taken.delete(item.plugin + '|' + item.formId)) emit('tailorReturnPackItem', item);
    }
    // After Save: the pieces taken are the outfit's now, and never go back.
    function saved(s) { s.taken = new Set(); }
    // Returns 'close' when Back leaves the page altogether.
    function back(s, emit) {
        if (s.page === 'main') { leave(s, emit); emit('tailorClose'); return 'close'; }
        if (s.page === 'cycle') {
            // Closing a rack on Outfits keeps the list as it was, its filter included; a rack from a Dress picker
            // returns to Situations clean.
            const search = s.search, situation = s.situation;
            navigate(s, situation ? 'situations' : 'main', s.wigs, emit);
            if (!situation) s.search = search;
        }
        else if (s.page === 'settings') navigate(s, s.settingsReturn, s.settingsReturnWigs, emit);
        // Back to Hair color ends the wheel's live preview (close) and stays in the editor (open again).
        else if (s.page === 'customcolors') { emit('wiggyCloseHairColor', {}); emit('wiggyOpenHairColor', {}); s.page = 'haircolor'; }
        else if (s.page === 'create' || s.page === 'categories' || s.page === 'blacklist' || s.page === 'addwigs') navigate(s, 'library', s.wigs, emit);
        else navigate(s, 'main', s.wigs, emit);
        return undefined;
    }

    // Events(): the topics that move state. Returns { toast, values, literal, danger, lines } or null.
    function onTopic(s, topic, value, emit, ctx) {
        ctx = ctx || {};
        const data = value && typeof value === 'object' ? value : {};
        switch (topic) {
            case 'wiggyDefaultHairResult': {
                s.defaultHairPending = false;
                if (value === true) { navigate(s, 'main', true, emit); return { toast: 'toast.defaultHairRestored', danger: false }; }
                return { toast: 'toast.defaultHairFailed', danger: true };
            }
            case 'tailorCycleUnavailable': {
                if (s.page !== 'cycle') return null;
                s.page = s.situation ? 'situations' : 'main';
                s.situation = 0;
                s.rackId = null;
                return { toast: 'toast.noMatching', danger: false };
            }
            case 'tailorSetOutfitData': {
                if (s.page !== 'create') return null;
                s.editId = data.outfitId || 0;
                s.name = data.name || ''; s.nameCut = ''; s.nameFull = '';
                s.items = Array.isArray(data.items) ? data.items.slice() : [];
                s.createPreview = null;
                s.outfitSex = typeof data.sex === 'number' ? data.sex : -1;
                const ids = Array.isArray(data.categoryIds) ? data.categoryIds.filter(Number.isInteger) : [];
                if (!ids.length && data.categoryId > 0) ids.push(data.categoryId);
                s.categoryIds = new Set(ids);
                s.editBaseline = outfitDraft(s);
                return null;
            }
            case 'tailorSetPackArmor': {
                // The plugin refused a take (the piece left the pack meanwhile; it says so in its own toast): the
                // piece leaves the outfit and the preview, and the page gives it back, a no-op where nothing was held.
                const refused = data.refused;
                if (!refused || typeof refused !== 'object') return null;
                const key = refused.plugin + '|' + refused.formId;
                if (!s.taken.has(key)) return null;
                s.taken.delete(key);
                const at = s.items.findIndex(i => i && i.plugin === refused.plugin && i.formId === refused.formId);
                if (at >= 0) {
                    const piece = s.items.splice(at, 1)[0];
                    emit('tailorUnequipArmorItem', piece);
                    emit('tailorReturnPackItem', piece);
                }
                return null;
            }
            case 'tailorSetOutfitUsage': {
                if (!s.deleteId || data.outfitId !== s.deleteId) return null;
                const names = (Array.isArray(data.actors) ? data.actors : []).map(a => a && a.name).filter(Boolean).join('; ');
                const id = s.deleteId;
                s.deleteId = 0;
                if (ctx.confirm) ctx.confirm('deleteOutfit', { names }, ['tailorDeleteOutfit', { outfitId: id }]);
                return null;
            }
            case 'tailorTransferResult': {
                s.transferPending = false;
                const ok = !!data.ok;
                const exporting = data.operation === 'export' || 'exported' in data;
                s.transferError = ok ? '' : (data.error || '');
                s.exportSucceeded = ok && exporting;
                if (!ok) return data.error ? { toast: data.error, literal: true, danger: true } : { toast: 'toast.transferFailed', danger: true };
                if (exporting) return { toast: 'toast.savedExport', values: { count: data.exported || 0, file: data.file || '' }, danger: false };
                const lines = (Array.isArray(data.skipped) ? data.skipped : []).map(item => `${item.name}: ${item.reason}`);
                return { toast: 'toast.imported', values: { added: data.added || 0, duplicates: data.duplicates || 0 }, lines, danger: false };
            }
            case 'tailorSetHotkeyResult': {
                if (s.page !== 'settings') return null;
                s.hotkeyError = data.ok ? null : { reason: data.reason || 'notAllowed', key: data.key || '', usedBy: data.usedBy || '' };
                return data.ok && data.saved === false ? { toast: 'toast.hotkeyUnsaved', danger: true } : null;
            }
            case 'tailorSetTransferData': {
                s.transferLoading = false;
                const valid = new Set((Array.isArray(data.outfits) ? data.outfits : []).map(o => o.id));
                for (const id of [...s.exportIds]) if (!valid.has(id)) s.exportIds.delete(id);
                return null;
            }
            case 'tailorSetTarget': {
                // A new target (open or switch) brings only the target; the card's situations are its own.
                if (s.page === 'main' && !s.wigs && data.name) emit('tailorRequestSituations');
                return null;
            }
            case 'wiggySetHairColor': {
                if (!data.isDefault && typeof data.r === 'number') s.rgb = [data.r / 255, data.g / 255, data.b / 255];
                return null;
            }
            case 'toast': {
                if (typeof value === 'string') return { toast: value, literal: true, danger: false };
                if (Array.isArray(value) && typeof value[0] === 'string') return { toast: value[0], literal: true, danger: false };
                if (value && typeof value === 'object') return { toast: value.message || '', literal: true, danger: value.kind === 'danger' };
                return null;
            }
            default: return null;
        }
    }

    const api = { initialState, navigate, leave, startCycle, confirmCycle, edit, removePiece, saved, back, restoreLibrary, librarySubpage, forgetName, editUnsaved, onTopic, SUBPAGES };
    if (typeof module === 'object' && module.exports) module.exports = api;
    else (window.Tailor = window.Tailor || {}).router = api;
})();
