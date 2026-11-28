// The page's own tooltips, one solid colour with a flare edge, in place of the ones Magelight
// draws from a title (index.html opts out with data-ml-tooltip="off", and ui.h
// turns every title into data-tip, so no title reaches the host). A tip shows
// 450 ms after the pointer settles on its element, at once while another tip
// was up within the last 350 ms or on keyboard focus, sits above the element
// (below it when the top is near) inside the stage, and stays until the pointer
// or the focus leaves; a press, a key, a scroll or a render that removes the
// element takes it away. A tip that only repeats text the player can read shows
// only when that text is hidden or cut short (the strip's tabs on a narrow
// stage, the card's switch in the compact card, a name under an ellipsis).
(function () {
    'use strict';
    const T = window.Tailor, ui = T.ui;
    const SHOW_DELAY = 450, WARM_WINDOW = 350, GAP = 8, MARGIN = 8, STAGE_W = 1600, STAGE_H = 900;
    let box = null, anchor = null, pending = null, timer = null, hiddenAt = -Infinity;

    const stage = () => document.getElementById('app');
    function element() {
        if (!box) { box = ui.h('div', { class: 'tooltip', role: 'tooltip', 'aria-hidden': 'true' }); stage().append(box); }
        return box;
    }
    // Text the player can already read is no tip, unless it is hidden or cut short.
    function redundant(el, tip) {
        if (el.textContent.trim() !== tip) return false;
        const cut = n => n.scrollWidth > n.clientWidth + 1;
        if (cut(el)) return false;
        for (const n of el.querySelectorAll('*')) {
            if (n.textContent.trim() === tip && (getComputedStyle(n).display === 'none' || cut(n))) return false;
        }
        return true;
    }
    // Centred above the element, below it when the top is near, never past the stage's edges. Stage pixels: the
    // rectangle comes from offsets relative to #app, so the zoom applies once to both.
    function place(el) {
        const b = element(), r = ui.stageRect(el);
        b.style.left = '0px'; b.style.top = '0px';
        const w = b.offsetWidth, h = b.offsetHeight;
        let x = Math.round(r.x + r.width / 2 - w / 2), y = Math.round(r.y - GAP - h);
        const below = y < MARGIN;
        if (below) y = Math.round(r.y + r.height + GAP);
        x = Math.max(MARGIN, Math.min(STAGE_W - MARGIN - w, x));
        y = Math.max(MARGIN, Math.min(STAGE_H - MARGIN - h, y));
        b.style.left = x + 'px'; b.style.top = y + 'px';
        b.classList.toggle('below', below);
    }
    function cancel() { clearTimeout(timer); timer = null; pending = null; }
    function show(el) {
        cancel();
        const tip = el && el.getAttribute('data-tip');
        if (!tip || !el.isConnected || redundant(el, tip)) { hide(); return; }
        if (el === anchor) return;
        const b = element();
        anchor = el;
        b.textContent = tip;
        b.setAttribute('aria-hidden', 'false');
        place(el);   // reads the box's size, so the rise transitions from the hidden state
        b.classList.add('show');
    }
    function hide() {
        cancel();
        if (!anchor) return;
        anchor = null; hiddenAt = performance.now();
        box.classList.remove('show'); box.setAttribute('aria-hidden', 'true');
    }
    function schedule(el) {
        if (el === pending) return;
        cancel();
        pending = el;
        const warm = performance.now() - hiddenAt < WARM_WINDOW;
        timer = setTimeout(() => { timer = null; pending = null; show(el); }, warm ? 0 : SHOW_DELAY);
    }
    // The pending tip shows now: the sweep's probe; nothing in the page calls it.
    function flush() { if (!timer) return; clearTimeout(timer); timer = null; const el = pending; pending = null; show(el); }

    // The tipped element under the pointer. A disabled control gets no pointer events (its parent does), so the
    // hit test under the pointer stands in for it: the hint on a disabled Random switch still shows.
    const closest = node => node && node.closest ? node.closest('[data-tip]') : null;
    function under(e) {
        let el = closest(e.target);
        if (!el && typeof e.clientX === 'number') el = closest(document.elementFromPoint(e.clientX, e.clientY));
        return el;
    }
    document.addEventListener('pointerover', e => {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        const el = under(e);
        if (el === anchor || el === pending) return;
        if (anchor) hide();
        if (el) schedule(el); else cancel();
    }, true);
    document.addEventListener('pointerout', e => {
        const el = closest(e.target);
        if (!el || (e.relatedTarget && el.contains(e.relatedTarget))) return;
        if (el === anchor) hide(); else if (el === pending) cancel();
    }, true);
    document.addEventListener('pointermove', e => {
        if (!anchor) return;
        const hit = document.elementFromPoint(e.clientX, e.clientY);
        if (!hit || !anchor.contains(hit)) hide();
    }, true);
    document.addEventListener('focusin', e => {
        if (!document.documentElement.classList.contains('keyboard-nav') && document.documentElement.dataset.mlInput !== 'gamepad') return;
        const el = closest(e.target);
        if (el) show(el); else hide();
    }, true);
    document.addEventListener('focusout', e => { if (anchor && e.target === anchor) hide(); }, true);
    for (const name of ['pointerdown', 'keydown', 'scroll']) document.addEventListener(name, hide, true);
    new MutationObserver(() => {
        if (anchor && !anchor.isConnected) hide();
        if (pending && !pending.isConnected) cancel();
    }).observe(stage(), { childList: true, subtree: true });

    T.tooltip = { show, hide, flush };
})();
