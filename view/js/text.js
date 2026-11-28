// Name rules the page shares with the plugin (OutfitNamePolicy.h as
// TailorScreen.cpp applies them): a name too long for a 255-byte field is cut
// between characters and the full name is kept while the field still holds the
// cut text; names are the same ignoring capitals in any alphabet and the spaces
// around them; a copy is "<name> Copy", numbered once that is taken.
// Dual-use: exported to Node for tests/view/Text.mjs.
(function () {
    'use strict';
    const LIMIT = 255;
    const encoder = typeof TextEncoder === 'function' ? new TextEncoder() : null;
    const bytes = s => encoder ? encoder.encode(s).length : Buffer.byteLength(s, 'utf8');

    function cutName(full) {
        if (bytes(full) <= LIMIT) return full;
        let cut = '';
        for (const ch of full) {
            if (bytes(cut + ch) > LIMIT) break;
            cut += ch;
        }
        return cut;
    }
    function effectiveName(fieldValue, full, cut) {
        return cut && full && fieldValue === cut ? full : fieldValue;
    }
    const trim = s => String(s || '').trim();
    const fold = s => trim(s).toLowerCase();
    const blank = s => trim(s) === '';
    const sameName = (a, b) => fold(a) === fold(b);

    function outfitNameTaken(outfits, name, exceptId) {
        return (outfits || []).some(o => o.id !== (exceptId || 0) && sameName(o.name, name));
    }
    // all = the tailorSetAllCategories shape: the defaults and the pools count as taken too.
    function categoryNameTaken(all, name, exceptId) {
        const lists = [(all && all.categories) || [], (all && all.situationPools) || []];
        return lists.some(list => list.some(c => c.id !== (exceptId || 0) && sameName(c.name, name)));
    }
    function numberedName(base, taken) {
        for (let n = 2; ; n++) {
            const candidate = `${base} (${n})`;
            if (!taken(candidate)) return candidate;
        }
    }
    function copyName(outfits, name) {
        const base = `${name} Copy`;
        if (!outfitNameTaken(outfits, base)) return base;
        return numberedName(base, key => outfitNameTaken(outfits, key));
    }

    // The chord the plugin sends in tailorSetSettings.hotkey (the INI's keys as keyCode, shift, ctrl, alt, enabled), as
    // the brand line names it: "Shift+X". Letters, digits and F-keys have a name; null for a hotkey turned off through
    // the API or a key with no short name, and the brand line says Escape closes instead.
    function hotkeyLabel(hotkey) {
        if (!hotkey || hotkey.enabled === false || !hotkey.keyCode) return null;
        const code = hotkey.keyCode;
        let key = null;
        if ((code >= 65 && code <= 90) || (code >= 48 && code <= 57)) key = String.fromCharCode(code);
        else if (code >= 112 && code <= 123) key = 'F' + (code - 111);
        if (!key) return null;
        return (hotkey.ctrl ? 'Ctrl+' : '') + (hotkey.alt ? 'Alt+' : '') + (hotkey.shift ? 'Shift+' : '') + key;
    }

    // A category row's tile letter: the first character of the trimmed name with the combining marks that follow it,
    // upper-cased; '' for a blank name. The first code point, never half a surrogate pair (no Intl.Segmenter here).
    function initial(name) {
        const m = trim(name).match(/^\P{M}\p{M}*/u);
        return m ? m[0].toUpperCase() : '';
    }

    const api = { LIMIT, cutName, effectiveName, blank, sameName, outfitNameTaken, categoryNameTaken, numberedName, copyName, trim, fold, hotkeyLabel, initial };
    if (typeof module === 'object' && module.exports) module.exports = api;
    else (window.Tailor = window.Tailor || {}).text = api;
})();
