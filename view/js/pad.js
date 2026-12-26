// The pad: the page's side of Magelight's gamepad layer (host 1.6.0; design
// section 7 as amended 2026-11-04). One focus scope over the page, whose
// candidates leave out the prompt bar (the legend for the buttons already on
// the pad); a scope of its own for every dialog and menu (ui.js asks through
// T.pad.scope); the prompts' glyphs from the helper, in the player's family;
// and what Magelight's defaults leave to the page. Inert without the helper,
// without the layer (capabilities.gamepad) and in the keys style, where the
// host types the pad and the page answers it as a keyboard. Loaded last.
(function () {
    'use strict';
    const T = window.Tailor, app = T.app, ui = T.ui;
    const SELECTOR = 'button,input,select,textarea,a[href],[tabindex],[data-ml-focusable]';
    // The labels of the two controls no action is bound to (getPrompt knows bound actions only), by glyph family.
    const LABELS = { xbox: { rightTrigger: 'RT', rightStick: 'RS' }, playstation: { rightTrigger: 'R2', rightStick: 'R' }, generic: { rightTrigger: 'RT', rightStick: 'RS' } };
    const ACTIONS = { prevTab: 'previousTab' };   // the page's name for Magelight's
    const STICK_RATE = 2 * Math.PI / 3;   // the right stick at full tilt: three seconds a turn
    let helper = null, pageScope = null, numEdit = null;

    const layerOn = () => { const info = window.__MAGELIGHT__; return !!(info && info.capabilities && info.capabilities.gamepad); };
    const live = el => !!el && !el.disabled && el.getClientRects().length > 0;
    const text = el => el.tagName === 'INPUT' && el.type === 'text';
    // Where the ring starts on a page, and where it goes when its control leaves the DOM: the selected row, any row,
    // a situation card, a swatch, a plain control (not Back, not a help badge, not a text field), the stage's buttons,
    // then the strip's active tab.
    function firstFocus() {
        for (const sel of ['.row.is-selected', '.row', '.sit-card', '.swatch', '.btn:not(.back):not(.help), .select, .switch, [role="switch"]', SELECTOR]) {
            for (const zone of ['#work-left', '#work-right']) {
                const root = document.querySelector(zone);
                const hit = root && [...root.querySelectorAll(sel)].find(el => live(el) && !text(el));
                if (hit) return hit;
            }
        }
        return [...document.querySelectorAll('#stage-clear button')].find(live) || document.querySelector('#strip .page.is-active');
    }
    // The one scope over the page. Its candidates leave out the prompt bar, and the dialog and menu hosts, which
    // have scopes of their own: the page's selection stays where it was (a row's Delete, a select's trigger) while
    // one is open, and comes back to it when it closes.
    function attachPage() {
        const root = document.getElementById('app');
        return helper.attachNavigation({ root: document.getElementById('app'), initialFocus: firstFocus, onBack: () => app.back(),
            getCandidates: () => [...root.querySelectorAll(SELECTOR)].filter(el => !el.closest('#prompts, #modal, .select-menu')) });
    }
    function attach() {
        const pad = window.magelight && window.magelight.gamepad;
        if (helper || !pad || !layerOn()) return;
        helper = pad;
        pageScope = attachPage();
        helper.onStateChange(() => app.render());   // the device or the style changed: the prompts and the hints follow
        helper.onAction(handle);
    }
    // A fresh page scope: every open starts the ring on the page (app.js, tailorShowPanel), never on the tab the
    // last open left it on, since the strip's tabs outlive an open.
    function reset() {
        if (!helper) return;
        if (pageScope) pageScope();
        numEdit = null;
        pageScope = attachPage();
    }

    // ── What Magelight's defaults leave to the page ───────────────────────
    // The helper's selection (DOM focus follows it only while the pad is in use).
    const selected = () => document.querySelector('[data-ml-focused]');
    // The current page's prompt for an action (secondary, tertiary, rightTrigger), run as a click on it would be.
    function runPrompt(name) {
        const page = app.pages[app.state.page];
        const items = page && page.prompts ? page.prompts(app.state).filter(Boolean) : [];
        const item = items.find(i => i.action === name);
        if (!item || item.disabled || !item.onClick) return false;
        ui.sound('click');
        item.onClick();
        return true;
    }
    // An RGB number field is edited as the helper edits a text field: A enters, B leaves (the helper keeps its own
    // edit mode in step, since both see the same presses), and up and down step it only meanwhile, so the ring can
    // leave the row otherwise. A click into a field, or typing in one, edits it as it does for the helper.
    const num = el => !!el && el.tagName === 'INPUT' && !!el.closest('.field.num');
    document.addEventListener('mousedown', e => { numEdit = num(e.target) ? e.target : null; }, true);
    document.addEventListener('keydown', () => { if (num(document.activeElement)) numEdit = document.activeElement; }, true);
    // Before any scope's defaults; true takes the input. A dialog or a menu on top answers for itself.
    function handle(e) {
        if (e.phase === 'cancel') { numEdit = null; return false; }
        // The right stick turns the NPC while they are framed (no rotation mode: Heath, 2026-11-04); elsewhere
        // Magelight scrolls with it. One change per host batch, so rotateTo sends it as it is: nothing to coalesce.
        if (e.control === 'rightStick' && e.phase === 'change') {
            if (ui.modalOpen() || ui.menuOpen() || !T.preview.framed(app.state)) return false;
            T.preview.rotateTo(app.state.yaw + e.x * STICK_RATE * e.dt);
            return true;
        }
        if (ui.modalOpen() || ui.menuOpen()) return false;
        if (e.phase !== 'press' && e.phase !== 'repeat') return false;
        const sel = selected();
        // Let <ls-theme-select> step itself on Left/Right instead of moving focus away.
        if ((e.action === 'left' || e.action === 'right') && sel && sel.closest && sel.closest('ls-theme-select')) {
            const host = sel.closest('ls-theme-select');
            host.dispatchEvent(new KeyboardEvent('keydown', { key: e.action === 'left' ? 'ArrowLeft' : 'ArrowRight', bubbles: true, cancelable: true }));
            return true;
        }
        // Up and down step an RGB field being edited by one (held: again and again).
        if ((e.action === 'up' || e.action === 'down') && num(sel) && numEdit === sel) {
            const min = Number(sel.dataset.min), max = Number(sel.dataset.max);
            sel.value = String(Math.min(max, Math.max(min, (Math.round(Number(sel.value)) || 0) + (e.action === 'up' ? 1 : -1))));
            sel.dispatchEvent(new Event('input', { bubbles: true }));
            sel.dispatchEvent(new Event('change', { bubbles: true }));
            return true;
        }
        if (e.phase !== 'press') return false;
        if (e.action === 'accept' && num(sel)) { numEdit = numEdit === sel ? null : sel; return false; }
        if (e.action === 'cancel') { numEdit = null; return false; }
        if (e.action === 'accept') {
            // A with the ring on a list row opens it; in the rack, on the open category's row, it is Set outfit;
            // on a situation card it is Dress. A control inside either (Delete, Add, the clear x, Random, a select)
            // keeps its own click.
            const row = sel && sel.matches('.row') ? sel : null, list = row && row.closest('.list');
            if (row && list && list._list) {
                if (app.state.page === 'cycle' && list._list.isOpen(row.dataset.id)) { app.confirmCycle(); return true; }
                list._list.open(row.dataset.id);
                return true;
            }
            const card = sel && sel.matches('.sit-card') ? sel : null;
            if (card) { const dress = card.querySelector('.btn.tone-primary'); if (dress && !dress.disabled) dress.click(); return true; }
            return false;
        }
        // The shoulders step the rack through the page (it sends tailorCyclePrev / tailorCycleNext), so the name slides
        // from the side it was stepped to.
        if ((e.action === 'previousTab' || e.action === 'nextTab') && app.state.page === 'cycle') {
            app.pages.cycle.step(app.state, e.action === 'nextTab' ? 1 : -1);
            return true;
        }
        if (e.action === 'secondary' || e.action === 'tertiary') return runPrompt(e.action);
        if (e.control === 'rightTrigger' && e.action === 'none') return runPrompt('rightTrigger');
        return false;
    }
    const navigation = () => !!helper && helper.getState().style === 'navigation';
    // The glyph for a prompt's action, or null when the pad has none for it.
    function glyph(action) {
        if (!helper) return null;
        const family = LABELS[helper.getState().glyphFamily] || LABELS.generic;
        if (family[action]) return family[action];
        const prompt = helper.getPrompt(ACTIONS[action] || action);
        return prompt && prompt.label ? prompt.label : null;
    }
    // A dialog's or a menu's own scope while it is open; the dispose gives the page back its selection.
    function scope(root, o) {
        if (!helper) return () => {};
        return helper.attachNavigation(Object.assign({ root }, o));
    }

    T.pad = { attach, navigation, glyph, scope, reset };
    attach();
})();
