// The live preview's shell. The rectangle the page leaves clear (#stage-clear)
// is reported to the plugin after every layout change (tailorPreviewViewport,
// as fractions of the window), a drag on it or the rotate arrows turn the NPC
// (tailorPreviewRotate, yaw wrapped to (-pi, pi] with a sequence number), and
// the clear zone shows the status texts: the preview preparing, or no target.
// The rectangle comes from offsets relative to #app, never from
// getBoundingClientRect, so the stage zoom is applied once, by fit.viewportFor.
(function () {
    'use strict';
    const T = window.Tailor, ui = T.ui, app = T.app, F = T.fit;
    const t = (key, values) => T.strings.t(key, values);
    const TAU = 2 * Math.PI, HOLD_RATE = Math.PI / 3, KEY_STEP = Math.PI / 36, MIN_PREVIEW = 120;
    const round = v => Math.round(v * 10000) / 10000;
    let lastSent = '', sequence = 0, hold = null, holdEl = null, holdPointerId = null, pending = 0, flushQueued = false, stopDrag = () => {};

    const zone = () => document.getElementById('stage-clear');
    function report() {
        const z = zone();
        if (!z) return;
        const v = F.viewportFor(ui.stageRect(z), F.zoom(), window.innerWidth, window.innerHeight);
        const payload = { x: round(v.x), y: round(v.y), width: round(v.width), height: round(v.height), hairMode: !!app.state.wigs, openGeneration: app.openGeneration() };
        const key = JSON.stringify(payload);
        if (key === lastSent) return;
        lastSent = key;
        app.emit('tailorPreviewViewport', payload);
    }

    // ── Rotation ──────────────────────────────────────────────────────────
    function wrap(a) { a = a % TAU; if (a > Math.PI) a -= TAU; if (a <= -Math.PI) a += TAU; return a; }
    function rotateTo(yaw) {
        app.state.yaw = wrap(yaw);
        app.emit('tailorPreviewRotate', { yaw: round(app.state.yaw), sequence: ++sequence, openGeneration: app.openGeneration() });
    }
    // Drags and held arrows add up within a frame and send once per frame.
    function rotateBy(delta) {
        pending += delta;
        if (flushQueued) return;
        flushQueued = true;
        requestAnimationFrame(() => { flushQueued = false; const d = pending; pending = 0; if (d) rotateTo(app.state.yaw + d); });
    }
    function startHold(direction, el, pointerId) {
        stopHold();
        holdEl = el || null;
        holdPointerId = typeof pointerId === 'number' ? pointerId : null;
        let last = performance.now();
        const tick = now => {
            const dt = Math.min(Math.max(0, now - last), 100);
            rotateBy(direction * HOLD_RATE * dt / 1000);
            last = now;
            hold = requestAnimationFrame(tick);
        };
        hold = requestAnimationFrame(tick);
    }
    function stopHold() {
        if (hold) cancelAnimationFrame(hold);
        hold = null;
        if (holdEl && holdPointerId !== null && holdEl.hasPointerCapture && holdEl.hasPointerCapture(holdPointerId)) {
            try { holdEl.releasePointerCapture(holdPointerId); } catch (_) {}
        }
        holdEl = null;
        holdPointerId = null;
    }
    function arrow(direction) {
        const b = ui.button({ label: '', icon: direction < 0 ? 'rotateL' : 'rotateR', cls: 'round rotate ' + (direction < 0 ? 'rotate-left' : 'rotate-right'), title: t('button.rotatePreview') });
        b.addEventListener('pointerdown', e => { if (e.button !== 0) return; b.setPointerCapture(e.pointerId); startHold(direction, b, e.pointerId); e.preventDefault(); });
        for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(name, stopHold);
        // A keyboard's Enter or Space and the pad's A arrive as a click with no pointer (detail 0): one step. A mouse
        // click (detail 1) is the hold above, already counted.
        b.addEventListener('click', e => { if (e.detail === 0) rotateBy(direction * KEY_STEP); });
        return b;
    }
    function drag(z) {
        let lastX = null, id = null;
        const end = () => {
            if (id !== null && z.hasPointerCapture && z.hasPointerCapture(id)) {
                try { z.releasePointerCapture(id); } catch (_) {}
            }
            lastX = null; id = null; app.state.rotating = false;
        };
        z.addEventListener('pointerdown', e => {
            if (e.target !== z || e.button !== 0) return;
            lastX = e.clientX; id = e.pointerId; z.setPointerCapture(id); app.state.rotating = true; e.preventDefault();
        });
        z.addEventListener('pointermove', e => {
            if (lastX === null || e.pointerId !== id) return;
            if (typeof e.buttons === 'number' && (e.buttons & 1) === 0) { end(); return; }
            const width = Math.max(1, z.offsetWidth * F.zoom());
            rotateBy((e.clientX - lastX) / width * TAU);
            lastX = e.clientX;
        });
        stopDrag = end;
        z.addEventListener('pointerup', end);
        z.addEventListener('pointercancel', end);
        z.addEventListener('lostpointercapture', end);
    }

    // ── The zone's content after each render ──────────────────────────────
    // Whether the NPC is framed in the clear area: a target with a name, the preview not reported inactive, and
    // room for it. The pad's right stick turns them while this holds (pad.js), and the prompt bar says so.
    function framed(s) {
        const z = zone();
        if (!z) return false;
        const target = app.model(s.wigs ? 'wiggySetTarget' : 'tailorSetTarget') || {};
        const state = app.model('tailorSetPreviewState') || {};
        return !!target.name && target.hasTarget !== false && state.active !== false && z.offsetWidth >= MIN_PREVIEW;
    }
    function renderStage(s) {
        const z = zone();
        if (!z) return;
        stopHold();
        z.querySelectorAll('.rotate, .rotate-reset, .stage-hint, .stage-status').forEach(el => el.remove());
        const target = app.model(s.wigs ? 'wiggySetTarget' : 'tailorSetTarget') || {};
        const state = app.model('tailorSetPreviewState') || {};
        // The rectangle holds nothing while the NPC is live; without one it shows the status and its illustration.
        const status = (text, art) => ui.h('div', { class: 'stage-status' }, ui.empty(text, art));
        if (target.hasTarget === false || !target.name) { z.append(status(typeof target.notice === 'string' && target.notice ? target.notice : t('empty.noTarget'), 'empty-target')); return; }
        if (state.active === false) { z.append(status(typeof state.message === 'string' && state.message ? state.message : t('empty.previewPreparing'), 'empty-preview')); return; }
        if (!framed(s)) return;
        z.append(arrow(-1), arrow(1),
            ui.button({ label: t('button.resetToFront'), cls: 'sm rotate-reset', onClick: () => rotateTo(0) }));
        if (app.input() !== 'gamepad') z.append(ui.h('p', { class: 'stage-hint', text: t('hint.rotate') }));
    }

    app.on('render', s => { renderStage(s); report(); });
    if (F.onFit) F.onFit(() => { if (app.ready) report(); });
    const stopAll = () => { stopHold(); stopDrag(); };
    for (const ev of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(ev, stopAll);
    window.addEventListener('pointermove', e => { if (hold && typeof e.buttons === 'number' && (e.buttons & 1) === 0) stopHold(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) stopAll(); });
    if (T.bridge && T.bridge.on) T.bridge.on('tailorShowPanel', stopAll);
    const z = zone();
    if (z) drag(z);
    T.preview = { report, rotateTo, rotateBy, wrap, framed, sequence: () => sequence };
})();
