// Export outfits and Import outfits. Export: filters, a search, Select all /
// Clear selection with the tally, rows with a diamond checkbox, and Export,
// which asks for a filename under the rules ExportNameError applies before
// Tailor writes <name>.json. Import: Refresh files, the file rows, the footer
// note. Ported from Transfer() in TailorScreen.cpp. Dual-use: exportNameError
// is exported to Node for tests/view/Transfer.mjs.
(function () {
    'use strict';
    const inNode = typeof module === 'object' && module.exports;
    const strings = inNode ? require('../strings.js') : window.Tailor.strings;
    const t = (key, values) => strings.t(key, values);
    const RESERVED = ['assignments', 'library', 'outfits', 'blacklist', 'con', 'prn', 'aux', 'nul', 'conin$', 'conout$'];
    const bytes = s => new TextEncoder().encode(s).length;

    // The message for a filename Tailor refuses, or '' for one it will write; files are the folder's names.
    function exportNameError(name, files) {
        if (!name) return t('export.error.empty');
        if (bytes(name) > 120) return t('export.error.long');
        if (name.includes('.')) return t('export.error.dots');
        if (/[<>:"/\\|?*]/.test(name) || /[\u0000-\u001f\u007f]/.test(name)) return t('export.error.chars');
        const lower = name.toLowerCase();
        if (RESERVED.includes(lower)) return t('export.error.reserved');
        if (/^(com|lpt)[0-9]$/.test(lower)) return t('export.error.windows');
        for (const file of files || []) if (typeof file === 'string' && file.toLowerCase() === lower + '.json') return t('export.error.exists');
        return '';
    }

    if (inNode) { module.exports = { exportNameError }; return; }

    const T = window.Tailor, ui = T.ui, app = T.app;
    const ARMOR = [['', 'option.allArmorTypes'], ['heavy', 'option.heavy'], ['light', 'option.light'], ['clothing', 'option.clothing']];
    const CATEGORIES = [['', 'option.allBuiltIn'], ['adventuring', 'situation.adventuring'], ['town', 'situation.town'], ['home', 'situation.home'], ['sleep', 'situation.sleep'], ['swimming', 'situation.swimming'], ['warm', 'situation.warm']];
    const SEXES = [[null, 'option.allSexesLower'], [-1, 'option.unisex'], [1, 'option.female'], [0, 'option.male']];
    const sexTint = sex => sex === 1 ? 'rose' : sex === 0 ? 'steel' : undefined;
    const collator = () => new Intl.Collator(document.documentElement.lang || 'en', { sensitivity: 'base', numeric: true });
    const isArmorType = key => key === 'heavy' || key === 'light' || key === 'clothing';
    const chipLabel = key => isArmorType(key) ? t('option.' + key)
        : CATEGORIES.some(([k]) => k === key) ? t('situation.' + key) : key ? key[0].toUpperCase() + key.slice(1) : '';
    let list = null, focusId = 0;

    function data() { return app.model('tailorSetTransferData') || {}; }
    function busy(s) { return s.transferPending || s.transferLoading; }
    function intro(left, s, text) {
        left.append(ui.h('p', { class: 'intro', text }));
        const error = data().error;
        if (error) left.append(ui.h('p', { class: 'note danger', text: error }));
    }

    // ── Export ────────────────────────────────────────────────────────────
    function visible(s, outfit) {
        const categories = Array.isArray(outfit.categories) ? outfit.categories : [];
        const sex = typeof outfit.sex === 'number' ? outfit.sex : -1;
        return (!s.search || T.text.fold(outfit.name || '').includes(T.text.fold(s.search))) &&
            (s.exportSex === null || s.exportSex === undefined || sex === s.exportSex) &&
            (!s.exportArmorFilter || categories.includes(s.exportArmorFilter)) &&
            (!s.exportCategoryFilter || categories.includes(s.exportCategoryFilter));
    }
    function exportPrompt(values) {
        const s = app.state;
        const files = Array.isArray(data().files) ? data().files : [];
        const ids = Array.isArray(values.outfitIds) ? values.outfitIds : [...s.exportIds];
        return ui.prompt({ eyebrow: t('prompt.export.eyebrow'), title: t('prompt.export.title'), message: t('hint.exportSaved'), placeholder: t('placeholder.exportFile'), accept: t('prompt.export.accept'),
            validate: value => exportNameError(T.text.trim(value), files) })
            .then(name => {
                if (name === null) return;
                s.transferPending = true; s.transferError = ''; s.exportSucceeded = false;
                app.emit('tailorExportOutfits', { outfitIds: ids, name: T.text.trim(name) });
                app.render();
            });
    }
    function renderExport(s, B, zones) {
        const left = zones.left;
        const outfits = (Array.isArray(data().outfits) ? data().outfits : []).slice().sort((a, b) => collator().compare(a.name || '', b.name || ''));
        const locked = busy(s);
        left.replaceChildren(app.header(t('title.export'), { back: true, help: 'help.export' }));
        intro(left, s, t('hint.exportIntro'));

        const filter = (cls, label, select) => ui.h('div', { class: 'filter ' + cls }, ui.h('span', { class: 'eyebrow', text: label }), select);
        const armor = ARMOR.find(([k]) => k === s.exportArmorFilter) || ARMOR[0];
        const category = CATEGORIES.find(([k]) => k === s.exportCategoryFilter) || CATEGORIES[0];
        const sex = SEXES.find(([k]) => k === s.exportSex) || SEXES[0];
        left.append(ui.h('div', { class: 'filter-row' },
            filter('f-armor', t('label.armorType'), ui.select({ label: t(armor[1]), disabled: locked, options: () => ARMOR.map(([k, l]) => ({ value: k, label: t(l), selected: k === s.exportArmorFilter })),
                onChange: v => { s.exportArmorFilter = v; app.forgetScroll(); app.render(); } })),
            filter('f-cat', t('label.category'), ui.select({ label: t(category[1]), disabled: locked, options: () => CATEGORIES.map(([k, l]) => ({ value: k, label: t(l), selected: k === s.exportCategoryFilter })),
                onChange: v => { s.exportCategoryFilter = v; app.forgetScroll(); app.render(); } })),
            filter('f-sex', t('label.sex'), ui.select({ label: t(sex[1]), tint: sexTint(s.exportSex), disabled: locked, options: () => SEXES.map(([k, l]) => ({ value: k, label: t(l), tint: sexTint(k), selected: k === s.exportSex })),
                onChange: v => { s.exportSex = v; app.forgetScroll(); app.render(); } }))));
        // Typing only swaps the rows, so the field keeps its focus and caret (and an IME its composition).
        const search = ui.field({ placeholder: t('placeholder.searchByName'), icon: 'search', value: s.search, cls: 'f-search', oninput: v => { s.search = v; renderRows(); } });
        search.input.disabled = locked;
        left.append(search);

        let shown = [];
        const tally = ui.h('span', { class: 'tally' });
        const selectAll = ui.button({ label: t('button.selectAll'), cls: 'sm', disabled: locked, onClick: () => { for (const o of shown) s.exportIds.add(o.id); refresh(); } });
        const clear = ui.button({ label: t('button.clearSelection'), cls: 'sm', onClick: () => { s.exportIds.clear(); refresh(); } });
        left.append(ui.h('div', { class: 'toolbar' }, selectAll, clear, tally));

        const box = ui.h('div', { class: 'export-rows' });
        left.append(box);
        box.addEventListener('click', e => { const r = e.target.closest('.row'); if (r && !r.disabled && list && list.rows.has(r.dataset.id)) toggle(r._item.id); });
        const renderRows = () => {
            shown = outfits.filter(o => visible(s, o));
            const items = shown.map(o => {
                const categories = Array.isArray(o.categories) ? o.categories : [];
                const meta = [ui.sexTag(typeof o.sex === 'number' ? o.sex : -1), ...categories.filter(c => typeof c === 'string').map(c => ui.chip(chipLabel(c), isArmorType(c) ? 'lemon' : undefined))].filter(Boolean);
                return Object.assign(ui.tile.outfit(o, B.get('tailorSetCategories') || [], true), { id: o.id, name: o.name || '', outfit: o, cls: 'export', check: s.exportIds.has(o.id), disabled: locked, magic: !!o.hasEnchanted, badge: o.hasEnchanted ? T.icons.art('enchanted', 20) : null, meta, trail: ui.h('span', { class: 'items', text: t('label.items', { count: o.itemCount || 0 }) }) });
            });
            list = ui.list(box, items, { selectedId: focusId || null, emptyText: s.transferLoading ? t('empty.readingLibrary') : t('empty.noTransferMatch'), onSelect: item => { focusId = item.id; }, onOpen: item => toggle(item.id) });
            for (const r of list.rows.values()) r.setAttribute('role', 'checkbox');
            refresh();
        };

        const exportButton = ui.button({ label: t('button.export'), tone: 'gradient', icon: 'upload', onClick: () => { if (!exportButton.disabled) exportPrompt({}); } });
        const actions = ui.actions(exportButton);
        actions.classList.add('end');
        left.append(actions);

        function toggle(id) {
            if (locked) return;
            if (s.exportIds.has(id)) s.exportIds.delete(id); else s.exportIds.add(id);
            ui.sound('click');
            refresh();
        }
        function refresh() {
            for (const r of list.rows.values()) {
                const on = s.exportIds.has(r._item.id);
                r.classList.toggle('is-checked', on);
                r.querySelector('.check').classList.toggle('on', on);
                r.setAttribute('aria-checked', on ? 'true' : 'false');
            }
            tally.textContent = t('label.selectedShown', { selected: s.exportIds.size, shown: shown.length });
            clear.enable(!locked && s.exportIds.size > 0);
            exportButton.enable(!locked && s.exportIds.size > 0);
        }
        renderRows();
    }

    app.registerPage('export', {
        layout: 'wide',
        render(s, B, zones) { zones.right.replaceChildren(); renderExport(s, B, zones); },
        leave() { list = null; focusId = 0; },
        prompt(kind, values) { return kind === 'export' ? exportPrompt(values) : Promise.resolve(null); },
        prompts(s) {
            return [
                { action: 'accept', label: t('prompt.select'), onClick: () => { if (list && list.selected()) list.open(list.selected()); } },
                { action: 'secondary', icon: 'upload', label: t('button.export'), disabled: busy(s) || !s.exportIds.size, onClick: () => { if (!busy(s) && s.exportIds.size) exportPrompt({}); } },
                { action: 'cancel', label: t('prompt.back'), onClick: () => app.back() }
            ];
        },
        keys(e) {
            if (!list) return false;
            const inField = document.activeElement && document.activeElement.tagName === 'INPUT';
            if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !inField && !document.activeElement.closest('.row')) { list.move(e.key === 'ArrowDown' ? 1 : -1, true); return true; }
            return false;
        }
    });

    // ── Import ────────────────────────────────────────────────────────────
    function importFile(s, file) {
        if (busy(s)) return;
        s.selectedFile = file; s.transferPending = true;
        app.emit('tailorImportOutfits', { file });
        app.render();
    }
    function renderImport(s, B, zones) {
        const left = zones.left;
        const files = (Array.isArray(data().files) ? data().files : []).filter(f => typeof f === 'string');
        const libraryState = B.get('tailorSetLibraryState') || {};
        const readOnly = !!libraryState.readOnly;
        const locked = busy(s);
        left.replaceChildren(app.header(t('title.import'), { back: true, help: 'help.import' }));
        intro(left, s, t('hint.importIntro'));
        left.append(ui.h('div', { class: 'import-bar' },
            ui.button({ label: t('button.refreshFiles'), cls: 'sm', icon: 'rotateR', disabled: locked, onClick: () => { s.transferLoading = true; app.emit('tailorRequestTransferData'); app.render(); } }),
            ui.h('span', { class: 'folder', text: t('label.folder') })));
        const box = ui.h('div', { class: 'file-rows' });
        left.append(box);
        const items = files.map(file => ({ id: file, name: file, cls: 'file' + (s.transferPending && s.selectedFile === file ? ' is-pending' : ''), disabled: readOnly || locked,
            trail: ui.h('span', { class: 'go' }, t('button.importRow'), ui.icon('chevron')) }));
        list = ui.list(box, items, { selectedId: s.selectedFile || null, emptyText: s.transferLoading ? t('empty.readingLibrary') : t('empty.noImportFiles'),
            onSelect: item => { s.selectedFile = item.id; }, onOpen: item => importFile(s, item.id) });
        box.addEventListener('click', e => { const r = e.target.closest('.row'); if (r && !r.disabled && list.rows.has(r.dataset.id)) importFile(s, r._item.id); });
        const note = readOnly && libraryState.note ? libraryState.note : t('hint.importFooter');
        left.append(ui.h('p', { class: 'foot-note' + (readOnly && libraryState.note ? ' danger' : ''), text: note }));
    }

    app.registerPage('import', {
        layout: 'wide',
        render(s, B, zones) { zones.right.replaceChildren(); renderImport(s, B, zones); },
        leave() { list = null; },
        prompts(s) {
            return [
                { action: 'accept', label: t('button.importRow'), disabled: busy(s) || !!(app.model('tailorSetLibraryState') || {}).readOnly, onClick: () => { if (list && list.selected()) list.open(list.selected()); } },
                { action: 'secondary', icon: 'rotateR', label: t('button.refreshFiles'), disabled: busy(s), onClick: () => { if (!busy(s)) { s.transferLoading = true; app.emit('tailorRequestTransferData'); app.render(); } } },
                { action: 'cancel', label: t('prompt.back'), onClick: () => app.back() }
            ];
        },
        keys(e) {
            if (!list) return false;
            if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !document.activeElement.closest('.row')) { list.move(e.key === 'ArrowDown' ? 1 : -1, true); return true; }
            return false;
        }
    });
})();
