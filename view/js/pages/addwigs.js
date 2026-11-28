// Add wigs from mods: a wig mod select with search, a filter, Set all
// categories, one row per wig (click previews it) with the same-sex category
// pills and Add or Remove, and the footer with the ready count, Cancel and
// Add All, which adds every unadded wig in one action so the library saves
// once. Ported from AddWigs() in TailorScreen.cpp.
(function () {
    'use strict';
    const T = window.Tailor, ui = T.ui, app = T.app;
    const t = (key, values) => T.strings.t(key, values);
    const key = wig => wig.plugin + '|' + wig.formId;
    const bare = name => String(name || '').replace(/^(Female|Male) - /, '');
    let list = null;

    function render(s, B, zones) {
        const left = zones.left;
        const mods = (B.get('wiggySetModWigs') || []).filter(m => m && typeof m.name === 'string');
        const categories = B.get('wiggySetCategories') || [];
        const sex = (B.get('tailorSetTarget') || {}).sex;
        const same = categories.filter(c => sex === 'male' ? c.index >= 4 : c.index < 4);
        const existing = new Map();
        for (const c of categories) for (const w of (Array.isArray(c.wigs) ? c.wigs : [])) existing.set(key(w), c.index);
        if (s.category < 0) s.category = sex === 'male' ? 4 : 0;
        const selected = mods.find(m => m.name === s.selectedPlugin) || null;
        const wigs = selected && Array.isArray(selected.wigs) ? selected.wigs : [];
        const unadded = wigs.filter(w => !existing.has(key(w)));
        const rowCategory = w => existing.has(key(w)) ? existing.get(key(w)) : key(w) in s.wigRowCategories ? s.wigRowCategories[key(w)] : s.category;
        const preview = w => { if (existing.has(key(w))) return; app.emit('wiggyPreviewWig', w); s.wigPreview = true; };

        left.replaceChildren(app.header(t('title.addWigs'), { back: true, help: 'help.addWigs' }));
        const modSelect = ui.select({ label: s.selectedPlugin || t('placeholder.chooseWigMod'), cls: s.selectedPlugin ? 'f-plugin' : 'f-plugin is-placeholder', search: t('placeholder.searchMods'),
            options: () => mods.map(m => ({ value: m.name, label: m.name, selected: m.name === s.selectedPlugin })),
            onChange: name => {
                if (name === s.selectedPlugin) return;
                if (s.wigPreview) { app.emit('wiggyEndPreview'); s.wigPreview = false; }
                s.selectedPlugin = name; s.wigRowCategories = {}; s.search = '';
                app.forgetScroll();
                app.render();
            } });
        // Typing only swaps the rows, so the field keeps its focus and caret (and an IME its composition).
        const filter = ui.field({ placeholder: t('placeholder.filterWigs'), icon: 'search', value: s.search, cls: 'f-filter', oninput: v => { s.search = v; renderRows(); } });
        left.append(ui.h('div', { class: 'mod-row' }, modSelect, filter));

        const setAll = ui.select({ label: t('placeholder.setAllCategories'), cls: 'f-setall is-placeholder', width: 220, disabled: !selected || !unadded.length,
            options: () => same.map(c => ({ value: c.index, label: bare(c.name), selected: false })),
            onChange: index => { s.category = index; for (const w of unadded) s.wigRowCategories[key(w)] = index; app.render(); } });
        left.append(ui.h('div', { class: 'toolbar wig-toolbar' }, ui.h('span', { class: 'eyebrow', text: t('label.wigName') }), setAll));

        const box = ui.h('div', { class: 'modwig-rows' });
        left.append(box);
        box.addEventListener('click', e => { const r = e.target.closest('.row'); if (r && list && list.rows.has(r.dataset.id)) preview(r._item.wig); });
        const renderRows = () => {
            const shown = wigs.filter(w => !s.search || T.text.fold(w.name || '').includes(T.text.fold(s.search)));
            const items = shown.map(w => {
                const id = key(w), added = existing.has(id);
                const pills = same.map(c => ui.button({ label: bare(c.name), cls: 'pill' + (rowCategory(w) === c.index ? ' is-on' : ''), disabled: added,
                    onClick: () => { s.wigRowCategories[id] = c.index; for (const p of pills) p.classList.toggle('is-on', p === pills[same.indexOf(c)]); } }));
                const action = ui.button({ label: t(added ? 'button.remove' : 'button.add'), tone: added ? 'danger' : 'primary', cls: 'sm', icon: added ? undefined : 'plus',
                    onClick: () => app.emit(added ? 'wiggyRemoveWig' : 'wiggyAddWig', Object.assign({}, w, { category: rowCategory(w) })) });
                return { id, name: w.name || '', wig: w, cls: 'modwig' + (added ? ' is-added' : ''), actions: [...pills, action] };
            });
            list = ui.list(box, items, { emptyText: selected ? (wigs.length ? '' : t('empty.noWigs')) : t(mods.length ? 'empty.chooseWigMod' : 'empty.scanningMods'), onOpen: item => preview(item.wig) });
        };
        renderRows();

        const status = !selected ? '' : unadded.length ? t(unadded.length === 1 ? 'label.readyToAddOne' : 'label.readyToAdd', { count: unadded.length }) : t('label.allAdded');
        const cancel = ui.button({ label: t('button.cancel'), onClick: () => app.navigate('library', true) });
        const addAll = ui.button({ label: t('button.addAll'), tone: 'gradient', icon: 'plus', disabled: !selected || !unadded.length,
            onClick: () => app.emit('wiggyAddWig', { wigs: unadded.map(w => Object.assign({}, w, { category: rowCategory(w) })) }) });
        left.append(ui.h('div', { class: 'foot' }, ui.h('span', { class: 'foot-status', text: status }), ui.actions(cancel, addAll)));
    }

    app.registerPage('addwigs', {
        layout: 'wide',
        render(s, B, zones) { zones.right.replaceChildren(); render(s, B, zones); },
        leave() { list = null; },
        prompts() {
            return [
                { action: 'accept', label: t('prompt.preview'), onClick: () => { if (list && list.selected()) list.open(list.selected()); } },
                // Add only: an added wig's last button is Remove. The bar is not redrawn when the selection moves, so the
                // prompt stays drawn enabled and does nothing there.
                { action: 'secondary', icon: 'plus', label: t('button.add'), onClick: () => { const r = list && list.rows.get(String(list.selected())); const b = r && !r.classList.contains('is-added') && r.querySelector('.row-actions .btn:last-child'); if (b && !b.disabled) b.click(); } },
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
