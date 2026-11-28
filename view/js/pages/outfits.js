// The main pages: Outfits (categories left, the target's card right) and Wigs
// (wig categories left, the wig card right). Both sides live in the one page
// module 'main'; state.wigs picks the side. Outfits is the dressing room:
// one click on a category opens its rack (cycle.js draws
// it over the card), the list stays live with the open category marked, and a
// click on another category swaps the rack.
(function () {
    'use strict';
    const T = window.Tailor, ui = T.ui, app = T.app;
    const t = (key, values) => T.strings.t(key, values);
    const SITUATIONS = ['adventuring', 'town', 'home', 'sleep', 'swimming', 'warm'];
    let list = null;

    const collator = () => new Intl.Collator(document.documentElement.lang || 'en', { sensitivity: 'base', numeric: true });
    const byName = (a, b) => collator().compare(a.name || '', b.name || '');
    // The target's sex is the card's first fact: the chip left the header so the name has the row, and the target
    // switch stands in the strip.
    const sexFact = target => target.sex === 'male' || target.sex === 'female' ? fact(t('label.sex'), t('label.' + target.sex)) : null;
    // The card's six situation rows; unfitSex names the sex of a saved outfit that doesn't fit this NPC.
    function situationRows(target, data) {
        const rows = ui.h('ul', { class: 'sits' });
        let unfitSex = null;
        for (const key of SITUATIONS) {
            const name = data[key + 'Name'] || '', random = !!data[key + 'Random'], pool = data[key + 'CatCount'] || 0, rating = data[key + 'AR'] || 0;
            const unfit = !random && name && (key + 'Fits') in data && !data[key + 'Fits'];
            if (unfit && !unfitSex) unfitSex = target.sex === 'male' ? t('label.female') : t('label.male');
            const value = random ? t('label.randomFrom', { count: pool }) : name || t('label.notAssigned');
            const art = T.icons.art(key, 24);
            art.classList.add('sit-art');
            if (!(name || random)) art.classList.add('is-dim');
            rows.append(ui.h('li', null,
                art,
                ui.h('span', { class: 'k', text: t('situation.' + key) }),
                ui.h('span', { class: 'v' + (name || random ? '' : ' none') + (unfit ? ' warn' : ''), title: value }, random ? T.icons.art('random', 20) : null, value),
                ui.h('span', { class: 'a', text: !random && name && rating ? String(rating) : '' })));
        }
        return { rows, unfitSex };
    }
    // The card rises once as it takes the zone back from the rack (design 6: Escape, Cancel or Set outfit), read from
    // what the zone held before it is cleared; never on an arrival from another tab, which drew its own zone. The
    // renders inside the rise (the situations asked for on the way back) carry it on (ui.hold).
    let riseAt = -Infinity;
    // With the rack open, the pad's Right from a category goes to the rack's Set outfit (Cancel while the rack is empty),
    // not to the filter field, the nearest control to the right.
    const rackRight = (s, B) => s.page !== 'cycle' ? undefined : ((B.get(s.wigs ? 'wiggySetCycleState' : 'tailorSetCycleState') || {}).total > 0 ? 'rack:set' : 'rack:cancel');
    function noteRise(s, zone) { if (s.page !== 'cycle' && zone.querySelector('.card.rack')) riseAt = performance.now(); }
    // The clear area carries the no-target text (preview.js); the panels stay empty.
    function noTarget(zones, target) {
        zones.left.replaceChildren();
        zones.right.replaceChildren();
    }

    // ── Outfits ──────────────────────────────────────────────────────────
    function renderOutfits(s, B, zones) {
        const target = B.get('tailorSetTarget') || {};
        if (!target.name) return noTarget(zones, target);
        const all = B.get('tailorSetCategories') || [];
        const custom = all.filter(c => !c.situationType).sort(byName);
        const pools = all.filter(c => c.situationType);
        const match = c => !s.search || T.text.fold(c.displayName || c.name).includes(T.text.fold(s.search));
        const rowOf = c => {
            const count = typeof c.fitCount === 'number' ? c.fitCount : c.outfitCount || 0;
            return Object.assign({ id: c.id, name: c.displayName || c.name, count, countOf: c.outfitCount, empty: count === 0, category: c, right: rackRight(s, B) }, ui.tile.category(c));
        };

        const left = zones.left;
        // A render that lands while the player types in the filter (a topic arriving) gives the new field the focus
        // back; one from a row click (the rack opening) does not, so Escape then closes the rack, not the field.
        const typing = !!document.activeElement && document.activeElement.tagName === 'INPUT' && left.contains(document.activeElement);
        left.replaceChildren();
        left.append(ui.eyebrow(t('label.categories'), t('label.categoriesCount', { count: custom.length })));
        // Typing only swaps the rows, so the field keeps its focus and caret (and an IME its composition).
        const filter = ui.field({ placeholder: t('placeholder.filterCategories'), icon: 'search', value: s.search, oninput: v => { s.search = v; renderRows(); } });
        left.append(filter);
        const box = ui.h('div');
        left.append(box);
        const emptyText = all.length ? t('empty.noCategoryMatch') : t('empty.noCategories');
        const renderRows = () => {
            const items = [];
            for (const c of custom) if (match(c)) items.push(rowOf(c));
            const poolRows = pools.filter(match).map(rowOf);
            if (poolRows.length) items.push({ section: t('label.situationPools') }, ...poolRows);
            const selected = s.lastCategory && items.some(i => i.id === s.lastCategory.id) ? s.lastCategory.id : (items.find(i => i.id !== undefined && !i.empty) || items.find(i => i.id !== undefined) || {}).id;
            list = ui.list(box, items, { selectedId: selected, openId: s.page === 'cycle' ? s.rackId : undefined, openOnClick: true, emptyText, emptyArt: all.length ? null : 'empty-outfits',
                onSelect: item => { s.lastCategory = item.category; },
                onOpen: item => { if (!item.empty) app.startCycle(item.category, s.situation || 0); } });   // a rack from a Dress picker keeps its situation
        };
        renderRows();
        if (typing && filter.input.value) filter.input.focus();

        const right = zones.right;
        noteRise(s, right);
        right.replaceChildren();
        const card = ui.h('div', { class: 'card' });
        ui.hold(card, 'enter', riseAt, ui.RISE_MS);
        card.append(ui.nameplate({ name: target.name, art: T.icons.art(target.isPlayer ? 'player' : 'npc', 28) }));
        const wearing = target.currentOutfit || (target.isPlayer ? t('label.ownGear') : t('label.defaultOutfit'));
        const outfit = (B.get('tailorSetOutfits') || []).find(o => o.name === target.currentOutfit);
        const wig = (B.get('wiggySetTarget') || {}).currentWig || t('label.defaultHair');
        const worn = outfit && outfit.hasEnchanted ? ui.h('span', { class: 'with-mark', title: wearing }, T.icons.art('enchanted', 20), ui.h('span', { class: 'magic', text: wearing })) : wearing;
        const facts = ui.h('dl', { class: 'facts' }, sexFact(target), fact(t('label.wearing'), worn));
        if (outfit && outfit.armorRating > 0) facts.append(fact(t('label.armor'), ui.rating(outfit.armorRating)));
        facts.append(fact(t('label.hair'), wig));
        card.append(facts);
        // The plugin sends no situation data on open; the page asks for it on entering Outfits and on
        // each target, and the block waits for the answer rather than claim nothing is assigned.
        if (B.has('tailorSetSituationData')) {
            const { rows, unfitSex } = situationRows(target, B.get('tailorSetSituationData') || {});
            card.append(ui.sub(t('label.situations')), rows);
            if (unfitSex) card.append(ui.h('p', { class: 'card-note', text: t('hint.unfit', { sex: unfitSex }) }));
        }
        right.append(card);
        // assignments.json has saves off (a row Tailor couldn't read at startup): what is set here is kept only
        // until the game is quit, and the plugin's note says so.
        const assignmentsNote = (B.get('tailorSetLibraryState') || {}).assignmentsNote;
        if (assignmentsNote) right.append(ui.h('p', { class: 'note danger', text: assignmentsNote }));
    }

    // ── Wigs ─────────────────────────────────────────────────────────────
    function renderWigs(s, B, zones) {
        const target = B.get('wiggySetTarget') || {};
        if (!target.name) return noTarget(zones, target);
        const cats = B.get('wiggySetCategories') || [];
        const male = target.sex === 'male';
        const bare = name => String(name || '').replace(/^(Female|Male) - /, '');
        const rowOf = c => ({ id: c.index, name: bare(c.name), count: c.count || 0, empty: !(c.count > 0), category: c, letter: T.text.initial(bare(c.name)), right: rackRight(s, B) });
        const mine = cats.filter(c => (c.index >= 4) === male).map(rowOf), theirs = cats.filter(c => (c.index >= 4) !== male).map(rowOf);
        const match = i => !s.search || T.text.fold(i.name).includes(T.text.fold(s.search));

        const left = zones.left;
        left.replaceChildren();
        left.append(ui.eyebrow(t('label.categories'), t('label.categoriesCount', { count: mine.length })));
        // Typing only swaps the rows, so the field keeps its focus and caret (and an IME its composition).
        left.append(ui.field({ placeholder: t('placeholder.filterWigs'), icon: 'search', value: s.search, oninput: v => { s.search = v; renderRows(); } }));
        const box = ui.h('div');
        left.append(box);
        const renderRows = () => {
            const items = [{ section: male ? t('label.male') : t('label.female') }, ...mine.filter(match), { section: male ? t('label.female') : t('label.male') }, ...theirs.filter(match)];
            const selected = s.lastCategory && items.some(i => i.id === s.lastCategory.index) ? s.lastCategory.index : (items.find(i => i.id !== undefined && !i.empty) || items.find(i => i.id !== undefined) || {}).id;
            list = ui.list(box, items, { selectedId: selected, openId: s.page === 'cycle' ? s.rackId : undefined, openOnClick: true, emptyText: t('empty.noWigs'), emptyArt: cats.length ? null : 'empty-wigs',
                onSelect: item => { s.lastCategory = item.category; },
                onOpen: item => { if (!item.empty) app.startCycle(item.category, s.situation || 0); } });   // a rack from a Dress picker keeps its situation
        };
        renderRows();

        const right = zones.right;
        noteRise(s, right);
        right.replaceChildren();
        const card = ui.h('div', { class: 'card' });
        ui.hold(card, 'enter', riseAt, ui.RISE_MS);
        const outfitTarget = B.get('tailorSetTarget') || {};
        card.append(ui.nameplate({ name: target.name, art: T.icons.art(outfitTarget.isPlayer ? 'player' : 'npc', 28) }));
        const color = B.get('wiggySetHairColor') || { isDefault: true };
        card.append(ui.h('dl', { class: 'facts' }, sexFact(target),
            fact(t('label.wig'), target.currentWig || t('label.defaultHair')),
            fact(t('label.hairColor'), color.isDefault ? t('label.default') : t('label.rgb', { r: color.r, g: color.g, b: color.b }))));
        if (target.isNFFManaged) card.append(ui.h('p', { class: 'card-note warn', text: t('label.nffManaged') }));
        card.append(ui.h('div', { class: 'card-actions' },
            ui.button({ label: t('button.defaultHair'), tone: 'danger', icon: 'reset', disabled: s.defaultHairPending, onClick: () => askDefaultHair(s) }),
            ui.button({ label: t('button.hairColor'), icon: 'palette', onClick: () => app.navigate('haircolor', true) }),
            ui.button({ label: t('button.situations'), icon: 'layers', onClick: () => app.navigate('situations', true) }),
            ui.button({ label: t('button.manageWigs'), icon: 'grid', onClick: () => app.navigate('library', true) })));
        right.append(card);
    }
    // Reset outfit and Default hair wipe every situation assignment, so they ask first (the owner's fixes of 2026-11-12);
    // the rack's Reset to default and Default hair ask through these too, with what they do on the accept.
    const targetName = s => (app.model(s.wigs ? 'wiggySetTarget' : 'tailorSetTarget') || {}).name || '';
    function askResetOutfit(s, then) { return app.confirm('resetOutfit', { name: targetName(s) }, then || (() => app.emit('tailorResetOutfit'))); }
    function askDefaultHair(s) { return app.confirm('defaultHair', { name: targetName(s) }, () => { s.defaultHairPending = true; app.emit('wiggyResetWig'); app.render(); }); }
    const fact = (k, v) => ui.h('div', null, ui.h('dt', { text: k }), ui.h('dd', null, v && v.nodeType ? v : ui.h('span', { text: v, title: v })));

    function openSelected() { if (list) list.open(list.selected()); }
    app.registerPage('main', {
        layout: 'card',
        askResetOutfit, askDefaultHair,
        render(s, B, zones) { if (s.wigs) renderWigs(s, B, zones); else renderOutfits(s, B, zones); },
        prompts(s) {
            const target = app.model('tailorSetTarget') || {};
            if (!target.name) return [{ action: 'cancel', label: t('prompt.close'), onClick: () => app.back() }];
            const page = [app.glyph('prevTab'), app.glyph('nextTab')].filter(Boolean);
            return [
                { action: 'accept', label: t('prompt.openCategory'), onClick: openSelected },
                s.wigs ? { action: 'secondary', icon: 'reset', label: t('prompt.defaultHair'), danger: true, disabled: s.defaultHairPending, onClick: () => askDefaultHair(s) }
                       : { action: 'secondary', icon: 'reset', label: t('prompt.resetOutfit'), danger: true, onClick: () => askResetOutfit(s) },
                s.wigs ? { action: 'tertiary', icon: 'palette', label: t('prompt.hairColor'), onClick: () => app.navigate('haircolor', true) }
                       : { action: 'tertiary', icon: 'layers', label: t('prompt.situations'), onClick: () => app.navigate('situations', false) },
                page.length ? { glyph: page, label: t('prompt.page') } : null,
                app.input() === 'gamepad' && T.preview.framed(s) ? { action: 'rightStick', label: t('prompt.rotate') } : null,
                { action: 'cancel', label: t('prompt.close'), onClick: () => app.back() },
                target.switchTo ? { action: 'rightTrigger', icon: 'swap', label: t('prompt.switchTo', { name: target.switchTo }), disabled: app.switchBusy(s), onClick: () => app.emit('tailorSwitchTarget') } : null
            ];
        },
        keys(e, s) {
            if (!list) return false;
            const inField = document.activeElement && document.activeElement.tagName === 'INPUT';
            if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !inField && !document.activeElement.closest('.row')) { list.move(e.key === 'ArrowDown' ? 1 : -1, true); return true; }
            if (e.key === 'Enter' && (document.activeElement === document.body || inField)) { openSelected(); return true; }
            return false;
        }
    });
})();
