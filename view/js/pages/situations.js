// Situations, for outfits and for wigs: one card per situation with its
// assignment, the Random switch, Dress (which opens a category picker under
// the card) and clear; Adventuring's armor type; Clear all. Ported from
// Situations() in TailorScreen.cpp. Situations are 1-based in every payload.
(function () {
    'use strict';
    const T = window.Tailor, ui = T.ui, app = T.app;
    const t = (key, values) => T.strings.t(key, values);
    const KEYS = ['adventuring', 'town', 'home', 'sleep', 'swimming', 'warm'];
    const TYPES = [['any', 'option.anyArmor'], ['heavy', 'option.heavy'], ['light', 'option.light'], ['clothing', 'option.clothing']];
    let focus = null, refocus = 0;
    // The picker closes (B, Escape, Cancel selection) under the control that had focus, a chip: that card's Dress
    // takes it, so the pad's ring stays on the card rather than starting again at the first.
    function closePicker(s) {
        if (document.activeElement && document.activeElement.closest('.sit-picker')) refocus = s.pickerSituation;
        s.pickerSituation = 0;
    }

    function render(s, B, zones) {
        const left = zones.left;
        const data = B.get(s.wigs ? 'wiggySetWigSituationData' : 'tailorSetSituationData') || {};
        const target = B.get('tailorSetTarget') || {};
        const categories = B.get(s.wigs ? 'wiggySetCategories' : 'tailorSetCategories') || [];
        const sideSwitch = ui.h('div', { class: 'seg', role: 'tablist' },
            ui.h('button', { type: 'button', class: 'seg-btn' + (s.wigs ? '' : ' is-active'), role: 'tab', 'aria-selected': s.wigs ? 'false' : 'true', 'data-ml-id': 'seg:outfits', text: t('page.outfits'), onclick: () => app.navigate('situations', false) }),
            ui.h('button', { type: 'button', class: 'seg-btn' + (s.wigs ? ' is-active' : ''), role: 'tab', 'aria-selected': s.wigs ? 'true' : 'false', 'data-ml-id': 'seg:wigs', text: t('page.wigs'), onclick: () => app.navigate('situations', true) }));
        left.replaceChildren(app.header(t(s.wigs ? 'title.wigSituations' : 'title.situations'), { back: true, help: s.wigs ? 'help.wigSituations' : 'help.situations', right: sideSwitch }));
        const scroll = ui.h('div', { class: 'sit-cards list' });
        left.append(scroll);
        const keys = s.wigs ? KEYS.slice(0, 4) : KEYS;
        keys.forEach((key, i) => {
            const n = i + 1;
            const name = data[key + 'Name'] || '', random = !!data[key + 'Random'], pool = data[key + 'CatCount'] || 0, rating = data[key + 'AR'] || 0;
            const armor = i === 0 && !s.wigs;
            const armorType = data.adventuringArmorType || 'any';
            const unfit = !s.wigs && !random && name && (key + 'Fits') in data && !data[key + 'Fits'];
            const mismatch = armor && !unfit && name && armorType !== 'any' && 'adventuringAssignedCompatible' in data && !data.adventuringAssignedCompatible;
            const card = ui.h('div', { class: 'sit-card' + (focus === n ? ' is-selected' : ''), 'data-situation': n, tabindex: '0' });
            const assigned = random ? t(pool === 1 ? 'label.randomPoolOne' : 'label.randomPool', { count: pool }) : (name || t('label.notAssigned'));
            const head = ui.h('div', { class: 'sit-head' },
                ui.h('span', { class: 'sit-icon' }, T.icons.art(key, 56)),
                ui.h('div', { class: 'sit-text' }, ui.h('b', { text: t('situation.' + key) }), ui.h('span', { class: 'sit-value' + (random || !name ? ' muted' : ''), title: assigned }, random ? T.icons.art('random', 20) : null, assigned, !random && name && rating ? ui.rating(rating) : null)));
            const controls = ui.h('div', { class: 'sit-controls' });
            if (!s.wigs) {
                const usable = random || pool > 0;
                controls.append(ui.switchDiamond({ on: random, label: t('button.random'), disabled: !usable, mlId: 'sit:' + key + ':random', title: usable ? null : t('hint.randomDisabled', { situation: t('situation.' + key) }),
                    onToggle: on => app.emit('tailorToggleSituationRandom', { situation: n, random: on }) }));
            }
            const compatible = !armor || !('adventuringHasDressOptions' in data) || !!data.adventuringHasDressOptions;
            controls.append(ui.button({ label: t('button.dress'), tone: 'primary', cls: 'sm', disabled: random || !compatible, mlId: 'sit:' + key + ':dress', onClick: () => { s.pickerSituation = s.pickerSituation === n ? 0 : n; focus = n; app.render(); } }));
            controls.append(ui.button({ label: '', icon: 'x', cls: 'round sm', tone: 'danger', title: t('button.clear'), mlId: 'sit:' + key + ':clear', onClick: () => app.emit(s.wigs ? 'wiggyClearWigSituation' : 'tailorClearSituation', { situation: n }) }));
            head.append(controls);
            card.append(head);
            if (armor) {
                const current = TYPES.find(([value]) => value === armorType) || TYPES[0];
                const matching = data.adventuringCatCount || 0;
                const matches = data.adventuringTypeFallback ? t('label.matchingFallback', { type: t(current[1]), count: matching }) : t(matching === 1 ? 'label.matchingOne' : 'label.matching', { count: matching });
                card.append(ui.h('div', { class: 'sit-armor' },
                    ui.h('span', { class: 'eyebrow', text: t('label.armorType') }),
                    armorType !== 'any' ? T.icons.art(armorType, 36) : null,
                    ui.select({ label: t(current[1]), cls: 'f-armor', width: 200, mlId: 'sit:' + key + ':armor', options: () => TYPES.map(([value, label]) => ({ value, label: t(label), selected: value === armorType })),
                        onChange: value => app.emit('tailorSetAdventuringArmorType', { armorType: value }) }),
                    ui.h('span', { class: 'sit-matches', text: matches })));
                if (mismatch) card.append(ui.h('p', { class: 'sit-note', text: t('hint.mismatch') }));
            }
            if (unfit) card.append(ui.h('p', { class: 'sit-note', text: t('hint.unfit', { sex: target.sex === 'male' ? t('label.female') : t('label.male') }) }));
            card.addEventListener('focusin', () => { focus = n; });
            scroll.append(card);
            if (s.pickerSituation === n) {
                const picker = ui.h('div', { class: 'sit-picker' }, ui.h('span', { class: 'eyebrow', text: t('label.dressFrom') }));
                const chips = ui.h('div', { class: 'picker-chips' });
                const counts = !s.wigs && i === 0 && data.adventuringCategoryCounts && typeof data.adventuringCategoryCounts === 'object' ? data.adventuringCategoryCounts : null;
                for (const c of categories) {
                    let count = s.wigs ? (c.count || 0) : (typeof c.fitCount === 'number' ? c.fitCount : c.outfitCount || 0);
                    if (counts) count = counts[String(c.id)] || 0;
                    const label = (c.displayName || c.name) + ' (' + count + ')';
                    chips.append(ui.button({ label, tone: 'primary', cls: 'sm chip-btn', disabled: count === 0, mlId: 'pick:' + (s.wigs ? c.index : c.id), onClick: () => app.startCycle(c, n) }));
                }
                chips.append(ui.button({ label: t('button.cancelSelection'), cls: 'sm chip-btn', mlId: 'pick:cancel', onClick: () => { closePicker(s); app.render(); } }));
                picker.append(chips);
                scroll.append(picker);
            }
        });
        const clearAll = ui.actions(ui.button({ label: t(s.wigs ? 'button.clearAllWigs' : 'button.clearAll'), tone: 'danger', icon: 'reset', mlId: 'sit:clearAll',
            onClick: () => app.confirm('clearSituations', {}, [s.wigs ? 'wiggyClearAllWigSituations' : 'tailorClearAllSituations']) }));
        clearAll.classList.add('end');
        left.append(clearAll);
        if (refocus) { const dress = left.querySelector('[data-ml-id="sit:' + KEYS[refocus - 1] + ':dress"]'); refocus = 0; if (dress) dress.focus({ preventScroll: true }); }
    }

    app.registerPage('situations', {
        layout: 'wide',
        render(s, B, zones) { zones.right.replaceChildren(); render(s, B, zones); },
        leave() { focus = null; },
        prompts(s) {
            return [
                { action: 'accept', label: t('button.dress'), onClick: () => { const card = document.querySelector('.sit-card.is-selected, .sit-card:focus-within'); const b = card && card.querySelector('.btn.tone-primary'); if (b && !b.disabled) b.click(); } },
                { action: 'secondary', icon: 'reset', label: t(s.wigs ? 'button.clearAllWigs' : 'button.clearAll'), danger: true, onClick: () => app.confirm('clearSituations', {}, [s.wigs ? 'wiggyClearAllWigSituations' : 'tailorClearAllSituations']) },
                { action: 'cancel', label: t('prompt.back'), onClick: () => { if (s.pickerSituation) { s.pickerSituation = 0; app.render(); } else app.back(); } }
            ];
        },
        back(s) { if (s.pickerSituation) { closePicker(s); return true; } return false; }
    });
})();
