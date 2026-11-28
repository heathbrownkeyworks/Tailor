// Outfit categories: create one, see the situation pools (read-only) and the
// custom categories, rename or delete the selected one. Ported from
// Categories() in TailorScreen.cpp.
(function () {
    'use strict';
    const T = window.Tailor, ui = T.ui, app = T.app;
    const t = (key, values) => T.strings.t(key, values);
    const readOnly = B => !!(B.get('tailorSetLibraryState') || {}).readOnly;
    const collator = () => new Intl.Collator(document.documentElement.lang || 'en', { sensitivity: 'base', numeric: true });
    let list = null, editName = null, createButton = null, createNote = null, saveButton = null, renameNote = null;

    function render(s, B, zones) {
        const left = zones.left;
        const all = B.get('tailorSetAllCategories') || { categories: [], situationPools: [] };
        const custom = (all.categories || []).slice().sort((a, b) => collator().compare(a.name || '', b.name || ''));
        const pools = all.situationPools || [];
        const locked = readOnly(B);
        if (s.category >= 0 && !custom.some(c => c.id === s.category)) { s.category = -1; T.router.forgetName(s); }

        left.replaceChildren(app.header(t('title.categories'), { back: true, help: 'help.categories' }));
        const create = () => { if (createButton.disabled) return; app.emit('tailorAddCategory', { name: T.text.trim(s.newCategoryName) }); s.newCategoryName = ''; app.render(); };
        const newField = ui.field({ placeholder: t('placeholder.newCategory'), value: s.newCategoryName, cls: 'f-new', oninput: v => { s.newCategoryName = v; refreshCreate(); } });
        newField.input.addEventListener('keydown', e => { if (e.key === 'Enter') { create(); e.preventDefault(); } });
        createNote = ui.h('p', { class: 'note danger', hidden: true });
        createButton = ui.button({ label: t('button.create'), tone: 'fill', icon: 'plus', onClick: create });
        left.append(ui.h('div', { class: 'create-row' }, newField, createButton));
        left.append(createNote);
        function refreshCreate() {
            const taken = !T.text.blank(s.newCategoryName) && T.text.categoryNameTaken(all, s.newCategoryName, 0);
            createNote.hidden = !taken; createNote.textContent = taken ? t('error.categoryNameTaken', { name: T.text.trim(s.newCategoryName) }) : '';
            createButton.enable(!locked && !T.text.blank(s.newCategoryName) && !taken);
        }
        left.append(ui.eyebrow(t(custom.length === 1 ? 'label.customCategory' : 'label.customCategories', { count: custom.length })));

        const box = ui.h('div', { class: 'category-rows' });
        left.append(box);
        const sentence = text => text.charAt(0).toUpperCase() + text.slice(1);   // the count taken off leaves "custom categories": a section label starts with a capital
        const countText = n => t(n === 1 ? 'label.outfit' : 'label.outfits', { count: n });
        const items = [{ section: t('label.situationPools') + ' — ' + t('label.readOnly') },
            ...pools.map(c => Object.assign({ id: 'pool-' + c.id, name: c.name, cls: 'pool', disabled: true }, ui.tile.category(c), { trail: ui.h('span', { class: 'count', text: countText(c.outfitCount || 0) }) })),
            { section: sentence(t('label.customCategories', { count: custom.length }).replace(/^\d+\s*/, '')) },
            ...custom.map(c => Object.assign({ id: c.id, name: c.name, category: c }, ui.tile.category(c), { trail: ui.h('span', { class: 'count', text: countText(c.outfitCount || 0) }) }))];
        list = ui.list(box, items, { selectedId: s.category >= 0 ? s.category : null, emptyText: custom.length ? '' : t('empty.noCustomCategories'),
            onSelect: item => { if (!item.category) return; s.category = item.category.id; s.name = item.category.name; if (editName) editName.setName(s.name); refreshRename(); } });
        if (!custom.length) box.append(ui.empty(t('empty.noCustomCategories')));

        const selected = custom.find(c => c.id === s.category) || null;
        left.append(ui.eyebrow(t('label.editCategory'), selected ? '' : t('label.selectCategoryAbove')));
        editName = ui.nameField({ placeholder: t('placeholder.categoryName'), value: selected ? s.name : '', cls: 'f-edit', oninput: v => { s.name = v; refreshRename(); } });
        editName.input.disabled = !selected;
        left.append(editName);
        renameNote = ui.h('p', { class: 'note danger', hidden: true });
        left.append(renameNote);
        saveButton = ui.button({ label: t('button.saveName'), tone: 'primary', onClick: () => { if (!saveButton.disabled) app.emit('tailorRenameCategory', { categoryId: s.category, name: T.text.trim(editName.effectiveName()) }); } });
        const deleteButton = ui.button({ label: t('button.deleteCategory'), tone: 'danger', disabled: !selected || locked, onClick: () => app.confirm('deleteCategory', {}, ['tailorDeleteCategory', { categoryId: s.category }]) });
        left.append(ui.actions(saveButton, deleteButton));
        function refreshRename() {
            const sel = s.category >= 0;
            const name = editName.effectiveName();
            const taken = sel && !T.text.blank(name) && T.text.categoryNameTaken(all, name, s.category);
            renameNote.hidden = !taken; renameNote.textContent = taken ? t('error.categoryNameTaken', { name: T.text.trim(name) }) : '';
            saveButton.enable(sel && !locked && !T.text.blank(name) && !taken);
            editName.input.disabled = !sel;
        }
        refreshCreate(); refreshRename();
    }

    app.registerPage('categories', {
        layout: 'wide',
        render(s, B, zones) { zones.right.replaceChildren(); render(s, B, zones); },
        prompts(s) {
            return [
                { action: 'accept', label: t('prompt.select'), onClick: () => { if (list && list.selected() !== undefined) list.select(list.selected()); } },
                { action: 'secondary', icon: 'plus', label: t('button.create'), onClick: () => { if (createButton && !createButton.disabled) createButton.click(); } },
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
