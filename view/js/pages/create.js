// Create and Edit outfit: the armor browser on the left (name, the source
// tabs, a mod or the player's pack, search, pieces with Add or Take; a row
// click tries a piece on), the outfit on the right (categories, sex, slot
// filter, the pieces in it with remove), Save and Cancel. Ported from
// Create() in TailorScreen.cpp; the pack is the 2026-11-11 design.
(function () {
    'use strict';
    const T = window.Tailor, ui = T.ui, app = T.app;
    const t = (key, values) => T.strings.t(key, values);
    const readOnly = B => !!(B.get('tailorSetLibraryState') || {}).readOnly;
    const same = (a, b) => a && b && a.formId === b.formId && a.plugin === b.plugin;
    // A pack row is one copy, crafted data and all: two enchanted copies of one armor are two rows.
    const sameCopy = (a, b) => same(a, b) && JSON.stringify(a.crafted || null) === JSON.stringify(b.crafted || null);
    const pieceKey = item => item.plugin + '|' + item.formId;
    const meta = item => item.quality
        ? t('label.itemMetaQuality', { type: item.type || '', armor: item.armorRating || 0, quality: item.quality })
        : t('label.itemMeta', { type: item.type || '', armor: item.armorRating || 0 });
    const SOURCES = [['mods', 'tab.mods'], ['pack', 'tab.pack']];
    const packRows = B => { const data = B.get('tailorSetPackArmor'); return data && Array.isArray(data.armors) ? data.armors : null; };
    const effects = item => Array.isArray(item.enchantments) && item.enchantments.length ? item.enchantments.join('\n') : null;
    let nameField = null, saveButton = null, takenNote = null;

    function save(s, B) {
        const name = T.text.trim(nameField ? nameField.effectiveName() : s.name);
        const ids = [...s.categoryIds];
        const payload = { name, categoryIds: ids, categoryId: ids[0], sex: s.outfitSex, items: s.items };
        if (s.editId) payload.outfitId = s.editId;
        app.emit(s.editId ? 'tailorUpdateOutfit' : 'tailorSaveOutfit', payload);
        T.router.saved(s);
        s.outfitPreview = false; s.createPreview = null; s.page = 'library';
        s.search = ''; s.category = -1;
        if (s.libraryStashed && !s.libraryWigs) T.router.restoreLibrary(s);
        B.changed('tailorSetOutfits');
        s.libraryRevealOnRefresh = true;
        app.emit('tailorRequestOutfits');
        app.render();
    }
    function canSave(s, B, outfits) {
        const name = nameField ? nameField.effectiveName() : s.name;
        return !readOnly(B) && !T.text.blank(name) && !T.text.outfitNameTaken(outfits, name, s.editId) && s.categoryIds.size > 0 && s.items.length > 0;
    }
    function refresh(s, B) {
        const outfits = B.get('tailorSetOutfits') || [];
        const name = nameField ? nameField.effectiveName() : s.name;
        const taken = !T.text.blank(name) && T.text.outfitNameTaken(outfits, name, s.editId);
        if (takenNote) { takenNote.hidden = !taken; takenNote.textContent = taken ? t('error.outfitNameTaken', { name: T.text.trim(name) }) : ''; }
        if (saveButton) saveButton.enable(canSave(s, B, outfits));
    }

    function renderBrowser(s, B, left) {
        const plugins = B.get('tailorSetArmorPlugins') || [];
        const armorData = B.get('tailorSetArmorForPlugin') || {};
        left.replaceChildren(app.header(t(s.editId ? 'title.editOutfit' : 'title.createOutfit'), { back: true, help: 'help.create' }));
        nameField = ui.nameField({ placeholder: t('placeholder.outfitName'), value: s.name, cls: 'f-name', oninput: v => { s.name = v; refresh(s, B); } });
        left.append(nameField);
        takenNote = ui.h('p', { class: 'note danger', hidden: true });
        left.append(takenNote);
        const pack = s.source === 'pack', packed = packRows(B);
        // Mods or Your pack, in the wig tabs' style. The pack's tab counts what the list offers with no filter set: the
        // plugin's rows less those whose armor is already in the outfit, once the plugin has sent them.
        const offered = packed ? packed.filter(a => !s.items.some(i => same(i, a))).length : null;
        const tabs = ui.h('div', { class: 'source-tabs', role: 'tablist' });
        for (const [key, label] of SOURCES) {
            const on = s.source === key;
            const b = ui.h('button', { type: 'button', class: 'tab' + (on ? ' is-active' : ''), role: 'tab', 'aria-selected': on ? 'true' : 'false', 'data-ml-id': 'source:' + key },
                ui.h('span', { class: 'tab-name', text: t(label) }), key === 'pack' && offered !== null ? ui.h('span', { class: 'tab-n', text: String(offered) }) : null);
            b.addEventListener('click', () => {
                ui.sound('click');
                if (s.source === key) return;
                if (s.createPreview) { app.emit('tailorUnequipArmorItem', s.createPreview); s.createPreview = null; }
                s.source = key; s.search = '';
                if (key === 'pack') app.emit('tailorRequestPackArmor');
                app.forgetScroll();
                app.render();
            });
            tabs.append(b);
        }
        left.append(tabs);
        // The pack's note stands where the mod chooser stands, at its height, so the rows below do not move.
        const chooser = pack ? null : ui.select({ label: s.selectedPlugin || t('placeholder.chooseMod'), cls: s.selectedPlugin ? 'f-plugin' : 'f-plugin is-placeholder', search: t('placeholder.searchMods'),
            options: () => plugins.filter(p => typeof p === 'string').map(p => ({ value: p, label: p, selected: p === s.selectedPlugin })),
            onChange: plugin => {
                if (plugin !== s.selectedPlugin && s.createPreview) { app.emit('tailorUnequipArmorItem', s.createPreview); s.createPreview = null; }
                s.selectedPlugin = plugin; s.search = '';
                app.emit('tailorRequestArmorForPlugin', { plugin });
                app.forgetScroll();
                app.render();
            } });
        left.append(chooser || ui.h('p', { class: 'note source-note', text: t('note.packTake') }));
        left.append(ui.eyebrow(t(pack ? 'label.inYourPack' : 'label.availableArmor')));
        const search = ui.field({ placeholder: t(pack ? 'placeholder.searchPack' : 'placeholder.searchItems'), icon: 'search', value: s.search, cls: 'f-search', oninput: v => { s.search = v; renderRows(); } });
        left.append(search);
        // The half-width tabs sit off the column's centre line, where the pad's ring, moving between the full-width
        // controls, passes them by (or leaves for the strip): the name above and the control below point at the active
        // tab, the tabs point back at them, and left and right go from one tab to the other.
        const below = chooser || search.input, belowId = pack ? 'create:search' : 'create:mod';
        nameField.input.setAttribute('data-ml-id', 'create:name');
        below.setAttribute('data-ml-id', belowId);
        nameField.input.setAttribute('data-ml-down', 'source:' + s.source);
        below.setAttribute('data-ml-up', 'source:' + s.source);
        for (const b of tabs.children) { b.setAttribute('data-ml-up', 'create:name'); b.setAttribute('data-ml-down', belowId); }
        tabs.children[0].setAttribute('data-ml-right', 'source:pack');
        tabs.children[1].setAttribute('data-ml-left', 'source:mods');
        const box = ui.h('div', { class: 'armor-rows' });
        left.append(box);
        // One click listener for the box's life; renderRows only swaps the rows it reads.
        let items = [];
        box.addEventListener('click', e => { const r = e.target.closest('.row'); if (r && !e.target.closest('.row-actions')) { const item = items.find(i => i.id === r.dataset.id); if (item) tryOn(item.armor); } });
        const renderRows = () => {
            const armors = pack ? (packed || []) : armorData.plugin === s.selectedPlugin && s.selectedPlugin ? (armorData.armors || []) : [];
            const shown = armors.filter(a => (!s.search || T.text.fold(a.name).includes(T.text.fold(s.search))) && (!s.slotFilter || a.slot === s.slotFilter) && !s.items.some(i => same(i, a)));
            // A pack row is a copy, so its id carries its place; a mod row is its record.
            const rowId = (a, k) => pack ? pieceKey(a) + '|' + k : pieceKey(a);
            items = shown.map((a, k) => ({
                id: rowId(a, k), name: a.name, armor: a, magic: !!a.enchanted, title: effects(a), cls: 'piece',
                icon: T.icons.art(T.icons.slotKey(a.slot), 36), badge: a.enchanted ? T.icons.art('enchanted', 20) : null,
                meta: ui.h('span', { text: meta(a) }),
                count: pack && a.count > 1 ? t('label.stack', { count: a.count }) : undefined,
                actions: [pack
                    // The piece leaves the pack at the click; it comes back on any exit but Save (the plugin holds it).
                    ? ui.button({ label: t('button.take'), tone: 'primary', icon: 'plus', cls: 'sm', disabled: readOnly(B), onClick: () => {
                        const previewed = s.createPreview && sameCopy(s.createPreview, a);
                        // Another copy of this armor on try-on comes off first, as a tab switch ends a try-on.
                        if (!previewed && s.createPreview && same(s.createPreview, a)) { app.emit('tailorUnequipArmorItem', s.createPreview); s.createPreview = null; }
                        s.items.push(a);
                        s.taken.add(pieceKey(a));
                        if (previewed) s.createPreview = null;
                        app.emit('tailorTakePackItem', a);
                        // A refusal can come back at once and drop the piece again; only a piece still in the outfit is put on.
                        if (!previewed && s.items.includes(a)) app.emit('tailorEquipArmorItem', a);
                        app.render();
                    } })
                    : ui.button({ label: t('button.add'), tone: 'primary', icon: 'plus', cls: 'sm', onClick: () => {
                        const previewed = s.createPreview && same(s.createPreview, a);
                        s.items.push(a);
                        if (previewed) s.createPreview = null; else app.emit('tailorEquipArmorItem', a);
                        app.render();
                    } })]
            }));
            const at = s.createPreview ? shown.findIndex(a => (pack ? sameCopy : same)(a, s.createPreview)) : -1;
            return ui.list(box, items, { selectedId: at >= 0 ? items[at].id : null, emptyText: pack ? t('empty.packNothing') : !s.selectedPlugin ? t('empty.chooseMod') : t('empty.nothingLeft'),
                onOpen: item => tryOn(item.armor) });
        };
        const tryOn = armor => {
            const previewed = s.createPreview && sameCopy(s.createPreview, armor);
            if (s.createPreview) app.emit('tailorUnequipArmorItem', s.createPreview);
            if (previewed) s.createPreview = null;
            else { s.createPreview = armor; app.emit('tailorEquipArmorItem', armor); }
            app.render();
        };
        renderRows();
        const outfits = B.get('tailorSetOutfits') || [];
        saveButton = ui.button({ label: t(s.editId ? 'button.saveChanges' : 'button.saveOutfit'), tone: 'gradient', icon: 'check', disabled: !canSave(s, B, outfits), onClick: () => save(s, B) });
        left.append(ui.actions(saveButton));
        refresh(s, B);
    }

    function renderOutfit(s, B, right) {
        const categories = B.get('tailorSetCategories') || [];
        const armorData = B.get('tailorSetArmorForPlugin') || {};
        right.replaceChildren(app.header(t('title.outfitItems')));
        const names = categories.filter(c => s.categoryIds.has(c.id)).map(c => c.displayName || c.name);
        const label = s.categoryIds.size ? (names.length ? names.join(', ') : t('placeholder.selectedCount', { count: s.categoryIds.size })) : t('placeholder.chooseCategories');
        right.append(ui.select({ label, cls: s.categoryIds.size ? 'f-cats' : 'f-cats is-placeholder', multi: true,
            options: () => categories.map(c => ({ value: c.id, label: c.displayName || c.name, selected: s.categoryIds.has(c.id) })),
            onChange: (id, on) => { if (on) s.categoryIds.add(id); else s.categoryIds.delete(id); app.render(); } }));
        const sexLabel = sex => sex === 1 ? t('option.femaleOnly') : sex === 0 ? t('option.maleOnly') : t('option.unisexFits');
        const sexTint = sex => sex === 1 ? 'rose' : sex === 0 ? 'steel' : undefined;
        right.append(ui.select({ label: sexLabel(s.outfitSex), cls: 'f-sex', tint: sexTint(s.outfitSex),
            options: () => [-1, 1, 0].map(sex => ({ value: sex, label: sexLabel(sex), tint: sexTint(sex), selected: s.outfitSex === sex })),
            onChange: sex => { s.outfitSex = sex; app.render(); } }));
        const slots = new Set();
        for (const a of (s.source === 'pack' ? packRows(B) : armorData.armors) || []) if (a.slot) slots.add(a.slot);
        for (const i of s.items) if (i.slot) slots.add(i.slot);
        right.append(ui.select({ label: s.slotFilter || t('option.allSlots'), cls: 'f-slot',
            options: () => [{ value: '', label: t('option.allSlots'), selected: !s.slotFilter }, ...[...slots].sort().map(slot => ({ value: slot, label: slot, selected: slot === s.slotFilter }))],
            onChange: slot => { s.slotFilter = slot; app.forgetScroll(); app.render(); } }));
        right.append(ui.eyebrow(t('label.inThisOutfit'), t(s.items.length === 1 ? 'label.piece' : 'label.pieces', { count: s.items.length })));
        const box = ui.h('div', { class: 'chosen-rows' });
        right.append(box);
        const shown = s.items.filter(i => !s.slotFilter || i.slot === s.slotFilter);
        // Remove's pad id is its place in the list, so after a remove the ring goes to the piece that took that place.
        ui.list(box, shown.map((item, k) => ({
            id: item.plugin + '|' + item.formId + '|' + k, name: item.name, magic: !!item.enchanted, title: effects(item), cls: 'piece',
            icon: T.icons.art(T.icons.slotKey(item.slot), 36), badge: item.enchanted ? T.icons.art('enchanted', 20) : null,
            meta: item.fromPack ? [ui.h('span', { text: meta(item) }), ui.chip(t('label.fromPack'))] : ui.h('span', { text: meta(item) }),
            // Taken in this edit: Remove puts it back in the pack. Saved with the outfit: it is gone for good.
            actions: [ui.button({ label: '', icon: 'x', cls: 'round sm', tone: 'danger', title: t(s.taken.has(pieceKey(item)) ? 'button.putBack' : item.fromPack ? 'button.removeForGood' : 'button.remove'), mlId: 'piece:' + k + ':remove', onClick: () => {
                T.router.removePiece(s, item, app.emit);
                app.render();
            } })]
        })), { emptyText: t('empty.addPieces') });
        right.append(ui.actions(ui.button({ label: t('button.cancel'), onClick: () => app.navigate('library', false) })));
    }

    app.registerPage('create', {
        layout: 'split',
        // The pack's tab shows how many pieces it offers from the start, so the editor asks for the pack as it opens.
        enter() { app.emit('tailorRequestPackArmor'); },
        render(s, B, zones) { renderBrowser(s, B, zones.left); renderOutfit(s, B, zones.right); },
        prompts(s) {
            const B = T.bridge;
            // A (Enter) presses the focused control, so its prompt is the legend for that; Save is Y's, which the pad runs
            // as this prompt's click (a keyboard has no key for it: the prompt and the Save button are its way).
            return [
                { action: 'accept', label: t('prompt.select') },
                { action: 'tertiary', icon: 'check', label: t(s.editId ? 'button.saveChanges' : 'button.saveOutfit'), disabled: !canSave(s, B, B.get('tailorSetOutfits') || []), onClick: () => save(s, B) },
                { action: 'cancel', label: t('prompt.cancel'), onClick: () => app.navigate('library', false) }
            ];
        }
    });
})();
