// The Dressing Room (outfits) and the Hair Dresser (wigs): the rack of a
// category, one garment on the stand at a time, drawn over the card of
// Outfits or Wigs. The list stays live beside it with the open category marked
// (a click on another swaps the rack; outfits.js); the card shows the
// garment's name, its place on the rack and a jump list; arrows flank the
// preview; the prompts set, step, reset and cancel.
(function () {
    'use strict';
    const T = window.Tailor, ui = T.ui, app = T.app;
    const t = (key, values) => T.strings.t(key, values);
    let jump = null;
    // What the last render drew ({ wigs, rackId, index, card, riseAt, slide }), so motion plays on a change and never
    // on a repeat: the plugin publishes the rack in answer to the page's own actions (and when a mod's API call changes
    // something; automatic situation changes wait for Tailor to close), and the page redraws the card each time
    // (design 6). A render inside a motion's own time (the plugin's answer to the open or the step lands a frame or two
    // later) carries it on where it is (ui.hold), so it is neither cut short nor started again. stepped is the last
    // step pressed (a key, an arrow or a shoulder; pad.js steps through this page), kept until the index moves; a step
    // in a rack that cannot move is not kept. jumped marks a pick from the menu, which goes by the sign.
    const SLIDE_MS = 240;   // components.css: .rack-title.go-next / .go-prev
    let drawn = null, stepped = null, jumped = false;

    const movable = s => ((app.model(s.wigs ? 'wiggySetCycleState' : 'tailorSetCycleState') || {}).total || 0) > 1;
    const prev = s => { stepped = movable(s) ? 'prev' : null; app.emit(s.wigs ? 'wiggyCyclePrev' : 'tailorCyclePrev'); };
    const next = s => { stepped = movable(s) ? 'next' : null; app.emit(s.wigs ? 'wiggyCycleNext' : 'tailorCycleNext'); };
    // Which way the name slides when the index moves from `from` to `to`: the step that caused it (a wrap follows the
    // step), else the sign of the change (a pick from the menu).
    const direction = (from, to) => stepped && !jumped ? stepped : to > from ? 'next' : 'prev';
    // Both ask first (outfits.js); the accept does what the prompt did before.
    function resetToDefault(s) {
        const main = app.pages.main;
        if (s.wigs) { main.askDefaultHair(s); return; }
        main.askResetOutfit(s, () => {
            app.emit('tailorCancelCycle');
            app.emit('tailorResetOutfit');
            s.page = 'main';
            s.situation = 0;
            app.render();
        });
    }

    function render(s, B, zones) {
        const data = B.get(s.wigs ? 'wiggySetCycleState' : 'tailorSetCycleState') || {};
        const items = Array.isArray(data.items) ? data.items : [];
        const index = typeof data.index === 'number' ? data.index : -1, total = data.total || 0;
        // A rack just opened (or another one, or the card was drawn in between, as after Set outfit) rises; one
        // redrawn as it was draws still. Read before Outfits' render below replaces the zone.
        const fresh = !drawn || !drawn.card.isConnected || drawn.wigs !== s.wigs || drawn.rackId !== s.rackId;
        // The list is Outfits' own, live, with the open category marked (openId); only the card changes.
        const main = app.pages.main;
        if (main) main.render(s, B, zones);

        const right = zones.right;
        right.replaceChildren();
        const card = ui.h('div', { class: 'card rack' });
        card.append(ui.h('div', { class: 'rack-head' }, ui.h('span', { class: 'eyebrow', text: s.wigs ? t('title.hairDresser') : t('title.dressing') }), ui.h('i', { class: 'tl-pip', 'aria-hidden': 'true' }), ui.h('span', { class: 'rack-cat', text: s.categoryName, title: s.categoryName }), ui.help(t('help.cycle'))));
        const name = total > 0 ? data.name || '' : '—';
        const title = ui.h('span', { class: 'rack-title', text: name, title: name });
        card.append(ui.h('div', { class: 'rack-name' }, title, !s.wigs && data.armorRating > 0 ? ui.rating(data.armorRating) : null));
        // The rack rises when it opens; the name slides when the garment changes, but not while the rack is still
        // rising (the plugin's first state for a new rack replaces the last one's).
        const now = performance.now();
        const riseAt = fresh ? now : drawn.riseAt;
        let slide = fresh ? null : drawn.slide;
        if (fresh) { stepped = null; jumped = false; }
        else if (index !== drawn.index) {
            if (index >= 0 && drawn.index >= 0 && now - riseAt >= ui.RISE_MS) slide = { cls: 'go-' + direction(drawn.index, index), at: now };
            stepped = null; jumped = false;
        }
        ui.hold(card, 'enter', riseAt, ui.RISE_MS);
        if (slide) ui.hold(title, slide.cls, slide.at, SLIDE_MS);
        drawn = { wigs: s.wigs, rackId: s.rackId, index, card, riseAt, slide };
        card.append(ui.h('div', { class: 'rack-pos', text: total > 0 ? t(s.wigs ? 'label.wigRackPosition' : 'label.rackPosition', { index: index + 1, total }) : t('label.notAssigned') }));
        if (total > 1 && total <= 24) card.append(ui.h('div', { class: 'pips' }, ...items.map(it => ui.h('i', { class: it.index === index ? 'on' : '' }))));
        jump = ui.select({ label: t(s.wigs ? 'placeholder.jumpWig' : 'placeholder.jumpOutfit'), cls: 'is-placeholder', mlId: 'jump', search: t(s.wigs ? 'placeholder.searchWigs' : 'placeholder.searchOutfits'), searchValue: s.jumpSearch || '', disabled: total === 0,
            options: () => items.map(it => ({ value: it.index, label: it.name, selected: it.index === index })),
            onChange: value => { s.jumpOpen = false; jumped = true; stepped = null; app.emit(s.wigs ? 'wiggyCycleToIndex' : 'tailorCycleToIndex', { index: value }); } });
        card.append(jump);
        // Set outfit and Cancel do what Enter and Escape do here (design 5.8); Set outfit is the zone's primary accent button.
        const buttons = ui.actions(
            ui.button({ label: t(s.wigs ? 'prompt.setWig' : 'prompt.setOutfit'), tone: 'gradient', icon: 'check', disabled: total === 0, mlId: 'rack:set', onClick: () => app.confirmCycle() }),
            ui.button({ label: t('button.cancel'), mlId: 'rack:cancel', onClick: () => app.back() }));
        buttons.classList.add('rack-actions');
        card.append(buttons);
        if (app.input() !== 'gamepad') card.append(ui.h('p', { class: 'rack-hint', text: t('hint.cycleKeys') }));
        right.append(card);
        if (s.jumpOpen) { s.jumpOpen = false; requestAnimationFrame(() => jump.open()); }

        // Arrows beside the preview.
        zones.stage.replaceChildren(
            ui.button({ label: '', icon: 'chevronLeft', cls: 'round arrow arrow-left', title: t('prompt.previous'), disabled: total < 2, mlId: 'rack:prev', onClick: () => prev(s) }),
            ui.button({ label: '', icon: 'chevron', cls: 'round arrow arrow-right', title: t('prompt.next'), disabled: total < 2, mlId: 'rack:next', onClick: () => next(s) }));
    }

    app.registerPage('cycle', {
        layout: 'card',
        render,
        // Leaving the rack forgets what it drew, so a rack opened again rises (the card's own rise, as the rack closes
        // over it, is outfits.js's).
        leave() { drawn = null; stepped = null; jumped = false; },
        // The pad's shoulders (pad.js): one step, as the arrows and keys take it.
        step(s, delta) { if (delta > 0) next(s); else prev(s); },
        prompts(s) {
            const data = app.model(s.wigs ? 'wiggySetCycleState' : 'tailorSetCycleState') || {};
            const total = data.total || 0;
            // Previous and Next, each with its own key (Left and Right; the shoulders on a pad) and its own click (the
            // owner's fixes of 2026-11-12). Their labels differ, so a quick second click lands on the prompt the first did.
            const pad = app.input() === 'gamepad';
            return [
                { action: 'accept', label: t(s.wigs ? 'prompt.setWig' : 'prompt.setOutfit'), disabled: total === 0, onClick: () => app.confirmCycle() },
                { action: 'prevTab', glyph: app.glyph(pad ? 'prevTab' : 'left') || [], label: t('prompt.previous'), disabled: total < 2, onClick: () => prev(s) },
                { action: 'nextTab', glyph: app.glyph(pad ? 'nextTab' : 'right') || [], label: t('prompt.next'), disabled: total < 2, onClick: () => next(s) },
                { action: 'secondary', icon: 'reset', label: t(s.wigs ? 'prompt.defaultHair' : 'prompt.resetToDefault'), danger: true, disabled: s.defaultHairPending, onClick: () => resetToDefault(s) },
                app.input() === 'gamepad' && T.preview.framed(s) ? { action: 'rightStick', label: t('prompt.rotate') } : null,
                { action: 'cancel', label: t('prompt.cancel'), onClick: () => app.back() }
            ];
        },
        keys(e, s) {
            const typing = document.activeElement && document.activeElement.tagName === 'INPUT';
            if (typing || ui.menuOpen()) return false;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { prev(s); return true; }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { next(s); return true; }
            // Enter on another category never arrives: the list opens it and keeps the key. On a focused control that
            // is not a list row (the rack's Set outfit and Cancel, its arrows, the jump select, a strip tab, a prompt) it
            // is that control's own key; on the open row, or with nothing focused, it is Set outfit.
            const focused = document.activeElement;
            if (e.key === 'Enter' && focused && focused !== document.body && !focused.closest('.list')) return false;
            if (e.key === 'Enter') { app.confirmCycle(); return true; }
            // Up and Down walk the list, as on Outfits.
            const main = app.pages.main;
            return !!(main && main.keys && main.keys(e, s));
        }
    });
})();
