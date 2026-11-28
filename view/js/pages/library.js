// Manage outfits and Manage wigs: the library. Outfits: filters, rows with
// sex tag, category chips, rating and Edit / Copy / Delete; a row click
// previews the outfit on the target; Set N outfits to... retags what the
// filters show. Wigs: category tabs, rows with Move to and remove, a row
// click previews the wig.
(function () {
    'use strict';
    const T = window.Tailor, ui = T.ui, app = T.app;
    const t = (key, values) => T.strings.t(key, values);
    let list = null;
    // An outfit deleted from its row's Delete with the pad: where it stood, so the ring goes to the row that takes its place
    // (or the last row) once the plugin's new list arrives, not back to the first. Kept while the usage check and the
    // dialog are open; forgotten when the outfit is still there after them (the dialog was cancelled).
    let deleteAt = null;

    const collator = () => new Intl.Collator(document.documentElement.lang || 'en', { sensitivity: 'base', numeric: true });
    const byName = (a, b) => collator().compare(a.name || '', b.name || '');
    const sexOf = o => typeof o.sex === 'number' ? o.sex : -1;
    const targetSex = target => target.sex === 'male' ? 0 : target.sex === 'female' ? 1 : -1;
    const fits = (outfitSex, target) => outfitSex === -1 || targetSex(target) === -1 || outfitSex === targetSex(target);
    const sexLabel = sex => sex === 1 ? t('option.female') : sex === 0 ? t('option.male') : t('option.unisex');
    const sexTint = sex => sex === 1 ? 'rose' : sex === 0 ? 'steel' : undefined;
    const readOnly = B => !!(B.get('tailorSetLibraryState') || {}).readOnly;

    function previewOutfit(s, B, outfit) {
        const target = B.get('tailorSetTarget') || {};
        if (!fits(sexOf(outfit), target)) { app.toast(t('toast.previewSex')); return; }
        if (!s.outfitPreview) app.emit('tailorBeginCreateOutfit');
        s.outfitPreview = true;
        s.previewId = outfit.id;
        s.libraryFocusId = 0;
        app.emit('tailorPreviewOutfit', { outfitId: outfit.id });
        app.render();
    }
    function copyOutfit(outfits, outfit) {
        return ui.prompt({ eyebrow: t('prompt.copy.eyebrow'), title: t('prompt.copy.title'), value: T.text.copyName(outfits, outfit.name), accept: t('prompt.copy.accept'),
            validate: value => T.text.outfitNameTaken(outfits, value) ? t('error.outfitNameTaken', { name: T.text.trim(value) }) : '' })
            .then(name => { if (name) app.emit('tailorCopyOutfit', { outfitId: outfit.id, name: T.text.trim(name) }); });
    }
    function deleteOutfit(s, outfit) {
        s.deleteId = outfit.id;
        app.emit('tailorCheckOutfitUsage', { outfitId: outfit.id });
    }

    // ── Outfits ──────────────────────────────────────────────────────────
    function renderOutfits(s, B, zones) {
        const left = zones.left;
        const outfits = (B.get('tailorSetOutfits') || []).slice().sort(byName);
        const categories = B.get('tailorSetCategories') || [];
        const armorTypeNames = new Set(categories.filter(c => c.armorType && c.armorType !== 'any').flatMap(c => [c.name, c.displayName]).filter(Boolean));
        const target = B.get('tailorSetTarget') || {};
        const locked = readOnly(B);
        if (s.libraryRevealOnRefresh && B.changed('tailorSetOutfits')) { s.libraryReveal = true; s.libraryRevealOnRefresh = false; }
        const visible = o => {
            if (s.search && !T.text.fold(o.name).includes(T.text.fold(s.search))) return false;
            if (s.librarySex !== null && s.librarySex !== undefined && sexOf(o) !== s.librarySex) return false;
            if (s.category >= 0) {
                const ids = Array.isArray(o.categoryIds) ? o.categoryIds : [], names = Array.isArray(o.categories) ? o.categories : [];
                if (!ids.includes(s.category) && !names.includes(s.categoryName)) return false;
            }
            return true;
        };
        let shownIds = outfits.filter(visible).map(o => o.id);   // renderRows keeps it current as the search changes

        const setSexLabel = () => t(shownIds.length === 1 ? 'placeholder.setOutfitTo' : 'placeholder.setOutfitsTo', { count: shownIds.length });
        const setSex = ui.select({ label: setSexLabel(), cls: 'is-placeholder set-sex', disabled: !outfits.length || locked,
            options: [-1, 1, 0].map(sex => ({ value: sex, label: sexLabel(sex), tint: sexTint(sex) })),
            onChange: sex => { if (shownIds.length) app.confirm('setSex', { count: shownIds.length, sex: sexLabel(sex), outfitIds: shownIds, value: sex }); } });
        left.replaceChildren(app.header(t('title.manageOutfits'), { back: true, help: 'help.library', right: [ui.h('span', { class: 'eyebrow', text: t('label.gender') }), setSex] }));
        const note = (B.get('tailorSetLibraryState') || {}).note;
        if (note) left.append(ui.h('p', { class: 'note danger', text: note }));

        const filters = ui.h('div', { class: 'filters' });
        filters.append(ui.select({ label: s.category < 0 ? t('option.allCategories') : s.categoryName, cls: 'f-category',
            options: () => [{ value: -1, label: t('option.allCategories'), selected: s.category < 0 }, ...categories.map(c => ({ value: c.id, label: c.displayName || c.name, selected: s.category === c.id }))],
            onChange: value => { s.category = value; s.categoryName = value < 0 ? '' : (categories.find(c => c.id === value) || {}).displayName || (categories.find(c => c.id === value) || {}).name || ''; app.forgetScroll(); app.render(); } }));
        filters.append(ui.select({ label: s.librarySex === null || s.librarySex === undefined ? t('option.allSexes') : sexLabel(s.librarySex), cls: 'f-sex', tint: s.librarySex === null || s.librarySex === undefined ? undefined : sexTint(s.librarySex),
            options: () => [{ value: null, label: t('option.allSexes'), selected: s.librarySex === null || s.librarySex === undefined }, ...[-1, 1, 0].map(sex => ({ value: sex, label: sexLabel(sex), tint: sexTint(sex), selected: s.librarySex === sex }))],
            onChange: value => { s.librarySex = value; app.forgetScroll(); app.render(); } }));
        // Typing only swaps the rows, so the field keeps its focus and caret (and an IME its composition).
        const search = ui.field({ placeholder: t('placeholder.searchOutfits'), icon: 'search', value: s.search, cls: 'f-search', oninput: v => { s.search = v; renderRows(); } });
        filters.append(search);
        left.append(filters);

        const box = ui.h('div', { class: 'outfit-rows' });
        left.append(box);
        let items = [];
        box.addEventListener('click', e => { const r = e.target.closest('.row'); if (r && !e.target.closest('.row-actions')) { const item = items.find(i => String(i.id) === r.dataset.id); if (item) previewOutfit(s, B, item.outfit); } });
        const renderRows = () => {
            const shown = outfits.filter(visible);
            shownIds = shown.map(o => o.id);
            setSex.setLabel(setSexLabel());
            items = shown.map(o => Object.assign(ui.tile.outfit(o, categories), {
                id: o.id, name: o.name, outfit: o, magic: !!o.hasEnchanted, badge: o.hasEnchanted ? T.icons.art('enchanted', 20) : null, cls: 'outfit',
                meta: [ui.sexTag(sexOf(o)), ...(Array.isArray(o.categories) ? o.categories : []).map(c => ui.chip(c, armorTypeNames.has(c) ? 'lemon' : undefined))].filter(Boolean),
                trail: ui.rating(o.armorRating),
                actions: [
                    ui.button({ label: t('button.edit'), tone: 'primary', icon: 'pencil', cls: 'sm', onClick: () => app.edit(o.id) }),
                    ui.button({ label: t('button.copy'), tone: 'primary', icon: 'copy', cls: 'sm', disabled: locked, onClick: () => copyOutfit(outfits, o) }),
                    ui.button({ label: t('button.delete'), tone: 'danger', icon: 'trash', cls: 'sm', disabled: locked, onClick: () => { deleteAt = app.input() === 'gamepad' ? { id: o.id, index: shownIds.indexOf(o.id) } : null; deleteOutfit(s, o); } })
                ]
            }));
            const selected = s.previewId || (s.libraryFocusId && shownIds.includes(s.libraryFocusId) ? s.libraryFocusId : null);
            list = ui.list(box, items, { selectedId: selected, emptyText: outfits.length ? t('empty.noOutfitMatch') : t('empty.noOutfits'),
                onOpen: item => previewOutfit(s, B, item.outfit) });
            if (deleteAt && !shownIds.includes(deleteAt.id)) { const rows = [...list.rows.values()], r = rows[Math.min(deleteAt.index, rows.length - 1)]; deleteAt = null; if (r) r.focus({ preventScroll: true }); }
            else if (deleteAt && s.deleteId !== deleteAt.id && !ui.modalOpen()) deleteAt = null;
        };
        renderRows();
        // The outfit the player left for Edit, shown where the list was (the shell scrolls it into view only as far as it takes).
        if (s.libraryReveal && s.libraryFocusId) { const r = list.rows.get(String(s.libraryFocusId)); if (r) app.reveal(r); }
        s.libraryReveal = false;

        left.append(ui.actions(
            ui.button({ label: t('button.createOutfit'), tone: 'fill', icon: 'plus', disabled: locked, onClick: () => app.edit(0) }),
            ui.button({ label: t('button.categories'), onClick: () => app.navigate('categories', false) }),
            ui.button({ label: t('button.blacklistPlugins'), icon: 'ban', onClick: () => app.navigate('blacklist', false) })));
    }

    // ── Wigs ─────────────────────────────────────────────────────────────
    function renderWigs(s, B, zones) {
        const left = zones.left;
        const cats = B.get('wiggySetCategories') || [];
        const bare = name => String(name || '').replace(/^(Female|Male) - /, '');
        left.replaceChildren(app.header(t('title.manageWigs'), { back: true, help: 'help.wigLibrary' }));
        const tabs = ui.h('div', { class: 'wig-tabs', role: 'tablist' });
        for (const c of cats) {
            const b = ui.h('button', { type: 'button', class: 'tab' + (s.category === c.index ? ' is-active' : ''), role: 'tab', 'aria-selected': s.category === c.index ? 'true' : 'false', 'data-ml-id': 'wigtab:' + c.index },
                ui.h('span', { class: 'tab-sex', text: c.index >= 4 ? t('label.maleShort') : t('label.femaleShort') }), ui.h('span', { class: 'tab-name', text: bare(c.name) }), ui.h('span', { class: 'tab-n', text: String(c.count || 0) }));
            b.addEventListener('click', () => { ui.sound('click'); if (s.wigPreview) app.emit('wiggyEndPreview'); s.wigPreview = false; s.category = c.index; s.categoryName = c.name; app.forgetScroll(); app.render(); });
            tabs.append(b);
        }
        left.append(tabs);
        // Typing only swaps the rows, so the field keeps its focus and caret (and an IME its composition).
        left.append(ui.field({ placeholder: t('placeholder.filterWigs'), icon: 'search', value: s.search, cls: 'f-search', oninput: v => { s.search = v; renderRows(); } }));
        const box = ui.h('div', { class: 'wig-rows' });
        left.append(box);
        const cat = cats.find(c => c.index === s.category);
        const key = w => w.plugin + '|' + w.formId;
        const preview = item => { app.emit('wiggyPreviewWig', item.wig); s.wigPreview = true; s.previewId = item.id; app.render(); };
        let items = [];
        box.addEventListener('click', e => { const r = e.target.closest('.row'); if (r && !e.target.closest('.row-actions')) { const item = items.find(i => i.id === r.dataset.id); if (item) preview(item); } });
        const renderRows = () => {
            if (!cat) { box.replaceChildren(ui.empty(t('empty.chooseWigCategory'))); list = null; return; }
            const wigs = (cat.wigs || []).filter(w => !s.search || T.text.fold(w.name).includes(T.text.fold(s.search)));
            items = wigs.map(w => ({
                id: key(w), name: w.name, wig: w, cls: 'wig',
                actions: [
                    ui.select({ label: t('placeholder.moveTo'), cls: 'is-placeholder move-to', width: 180,
                        options: () => cats.filter(d => d.index !== cat.index).map(d => ({ value: d.index, label: d.name })),
                        onChange: to => app.emit('wiggyMoveWig', Object.assign({}, w, { fromCategory: cat.index, toCategory: to })) }),
                    ui.button({ label: '', icon: 'x', cls: 'round sm', tone: 'danger', title: t('button.remove'), onClick: () => app.emit('wiggyRemoveWig', Object.assign({}, w, { category: cat.index })) })
                ]
            }));
            list = ui.list(box, items, { selectedId: s.previewId, emptyText: t('empty.noWigs'), onOpen: preview });
        };
        renderRows();
        left.append(ui.actions(
            ui.button({ label: t('button.addFromMods'), tone: 'fill', icon: 'plus', onClick: () => app.navigate('addwigs', true) }),
            ui.button({ label: t('button.blacklistMods'), icon: 'ban', onClick: () => app.navigate('blacklist', true) })));
    }

    function prompt(kind, values) {
        if (kind !== 'copy') return Promise.resolve(null);
        const outfits = app.model('tailorSetOutfits') || [];
        const outfit = outfits.find(o => o.id === values.outfitId);
        return outfit ? copyOutfit(outfits, outfit) : Promise.resolve(null);
    }

    app.registerPage('library', {
        layout: 'wide',
        render(s, B, zones) { zones.right.replaceChildren(); if (s.wigs) renderWigs(s, B, zones); else renderOutfits(s, B, zones); },
        prompt,
        prompts(s) {
            return s.wigs ? [
                { action: 'accept', label: t('prompt.select'), onClick: () => { if (list) list.open(list.selected()); } },
                { action: 'secondary', icon: 'plus', label: t('button.addFromMods'), onClick: () => app.navigate('addwigs', true) },
                { action: 'cancel', label: t('prompt.back'), onClick: () => app.back() }
            ] : [
                { action: 'accept', label: t('prompt.select'), onClick: () => { if (list) list.open(list.selected()); } },
                { action: 'secondary', icon: 'pencil', label: t('button.edit'), onClick: () => { if (list && list.selected()) app.edit(Number(list.selected())); } },
                { action: 'tertiary', icon: 'plus', label: t('button.createOutfit'), disabled: readOnly(T.bridge), onClick: () => app.edit(0) },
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
})();
