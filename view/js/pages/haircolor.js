// Hair color and Custom colors. Hair color: the current color, the presets in
// their families as swatches (a click applies one), the saved colors, Custom
// colors and Reset to default. Custom colors: the hue ring and the saturation
// square on a canvas, the swatch bar, the R G B fields, Add to custom colors
// and the saved grid with Delete selected; the live color applies as the wheel
// moves. Ported from Screen::HairColor() in TailorScreen.cpp. Colors are set
// through the style object, never a style attribute, for the page's CSP.
(function () {
    'use strict';
    const T = window.Tailor, ui = T.ui, app = T.app;
    const t = (key, values) => T.strings.t(key, values);
    const presets = Array.isArray(window.__tailorHairPresets) ? window.__tailorHairPresets : [];
    const clamp01 = v => Math.min(1, Math.max(0, v));
    const to255 = v => Math.round(clamp01(v) * 255);
    const rgbOf = s => ({ r: to255(s.rgb[0]), g: to255(s.rgb[1]), b: to255(s.rgb[2]) });
    const css = c => `rgb(${c.r}, ${c.g}, ${c.b})`;
    const data = B => B.get('wiggySetHairColor') || {};
    const savedOf = d => (Array.isArray(d.customColors) ? d.customColors : []).filter(c => c && typeof c.r === 'number');

    function rgbToHsv(r, g, b) {
        const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
        let h = 0;
        if (d > 0) {
            if (max === r) h = ((g - b) / d) % 6; else if (max === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
            h /= 6; if (h < 0) h += 1;
        }
        return [h, max > 0 ? d / max : 0, max];
    }
    function hsvToRgb(h, s, v) {
        const i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), u = v * (1 - (1 - f) * s);
        switch (i % 6) {
            case 0: return [v, u, p]; case 1: return [q, v, p]; case 2: return [p, v, u];
            case 3: return [p, q, v]; case 4: return [u, p, v]; default: return [v, p, q];
        }
    }
    function swatch(c, onClick, mlId) {
        const b = ui.h('button', { type: 'button', class: 'swatch', title: c.name || t('label.rgb', c), 'aria-label': c.name || t('label.rgb', c), 'data-ml-id': mlId, onclick: onClick });
        b.style.background = css(c);
        return b;
    }

    // ── Hair color ────────────────────────────────────────────────────────
    function renderHair(s, B, zones) {
        const left = zones.left;
        const d = data(B);
        left.replaceChildren(app.header(t('title.hairColor'), { back: true, help: 'help.hairColor' }));
        const isDefault = !!d.isDefault || typeof d.r !== 'number';
        const current = ui.h('p', { class: 'hair-current' });
        if (!isDefault) { const dot = ui.h('i', { class: 'hair-dot' }); dot.style.background = css(d); current.append(dot); }
        current.append(ui.h('span', { text: isDefault ? t('label.currentDefault') : t('label.currentRgb', { r: d.r, g: d.g, b: d.b }) }));
        left.append(current);
        left.append(ui.eyebrow(t('label.presets')));
        const scroll = ui.h('div', { class: 'swatch-scroll' });
        left.append(scroll);
        const families = [];
        for (const p of presets) { let f = families.find(x => x.name === p.family); if (!f) families.push(f = { name: p.family, colors: [] }); f.colors.push(p); }
        const saved = savedOf(d);
        if (saved.length) families.push({ name: t('label.saved'), colors: saved, saved: true });
        families.forEach((f, fi) => {
            scroll.append(ui.h('div', { class: 'swatch-head' }, ui.h('span', { class: 'eyebrow', text: f.name }), ui.h('span', { class: 'meta', text: String(f.colors.length) })));
            const row = ui.h('div', { class: 'swatches' });
            f.colors.forEach((c, ci) => row.append(swatch(c, () => app.emit('wiggyConfirmHairColor', { r: c.r, g: c.g, b: c.b }), (f.saved ? 'swatch:s:' : 'swatch:p:' + fi + ':') + ci)));
            scroll.append(row);
        });
        left.append(ui.actions(
            ui.button({ label: t('button.customColors'), icon: 'chevron', cls: 'icon-right', onClick: openCustom }),
            ui.button({ label: t('button.resetToDefault'), tone: 'danger', icon: 'reset', disabled: isDefault, onClick: () => app.emit('wiggyResetHairColor', {}) })));
    }
    // Custom colors is the same editor, so the page changes without leaving it (the editing lease stays).
    function openCustom() { app.state.page = 'customcolors'; app.state.selectedColor = -1; app.render(); }

    app.registerPage('haircolor', {
        layout: 'wide',
        render(s, B, zones) { zones.right.replaceChildren(); renderHair(s, B, zones); },
        prompts(s) {
            const isDefault = (() => { const d = app.model('wiggySetHairColor') || {}; return !!d.isDefault || typeof d.r !== 'number'; })();
            return [
                { action: 'accept', label: t('prompt.select'), onClick: () => { const a = document.activeElement; if (a && a.classList.contains('swatch')) a.click(); } },
                { action: 'secondary', icon: 'palette', label: t('button.customColors'), onClick: openCustom },
                { action: 'tertiary', icon: 'reset', label: t('prompt.resetToDefault'), danger: true, disabled: isDefault, onClick: () => { if (!isDefault) app.emit('wiggyResetHairColor', {}); } },
                { action: 'cancel', label: t('prompt.back'), onClick: () => app.back() }
            ];
        }
    });

    // ── Custom colors ─────────────────────────────────────────────────────
    const SIZE = 260, RING = 112, RING_W = 24, HALF = 62;
    let wheel = null, lastApplied = '', ringCanvas = null, ringPx = 0;

    function ensureRing(px) {
        if (ringCanvas && ringPx === px) return ringCanvas;
        ringCanvas = document.createElement('canvas');
        ringCanvas.width = ringCanvas.height = px;
        ringPx = px;
        const rctx = ringCanvas.getContext('2d');
        rctx.setTransform(px / SIZE, 0, 0, px / SIZE, 0, 0);
        const c = SIZE / 2;
        rctx.lineWidth = RING_W;
        for (let i = 0; i < 180; i++) {
            const a0 = i * 2 * Math.PI / 180, a1 = a0 + 2 * Math.PI / 180 + 0.01;
            const [r, g, b] = hsvToRgb(i / 180, 1, 1);
            rctx.strokeStyle = css({ r: to255(r), g: to255(g), b: to255(b) });
            rctx.beginPath(); rctx.arc(c, c, RING, a0, a1); rctx.stroke();
        }
        return ringCanvas;
    }

    function draw(s, canvas) {
        const scale = (T.fit && T.fit.zoom ? T.fit.zoom() : 1) * (window.devicePixelRatio || 1);
        const px = Math.max(1, Math.round(SIZE * scale));
        if (canvas.width !== px) canvas.width = canvas.height = px;
        const ctx = canvas.getContext('2d');
        ctx.setTransform(px / SIZE, 0, 0, px / SIZE, 0, 0);
        ctx.clearRect(0, 0, SIZE, SIZE);
        let [h, sat, val] = rgbToHsv(s.rgb[0], s.rgb[1], s.rgb[2]);
        if (sat === 0) h = s.colorHue;
        if (val === 0) sat = s.colorSaturation;
        s.colorHue = h; s.colorSaturation = sat;
        const c = SIZE / 2;
        ctx.drawImage(ensureRing(px), 0, 0, SIZE, SIZE);
        const [hr, hg, hb] = hsvToRgb(h, 1, 1);
        const x0 = c - HALF, y0 = c - HALF, side = 2 * HALF;
        const horizontal = ctx.createLinearGradient(x0, 0, x0 + side, 0);
        horizontal.addColorStop(0, '#fff'); horizontal.addColorStop(1, css({ r: to255(hr), g: to255(hg), b: to255(hb) }));
        ctx.fillStyle = horizontal; ctx.fillRect(x0, y0, side, side);
        const vertical = ctx.createLinearGradient(0, y0, 0, y0 + side);
        vertical.addColorStop(0, 'rgba(0,0,0,0)'); vertical.addColorStop(1, '#000');
        ctx.fillStyle = vertical; ctx.fillRect(x0, y0, side, side);
        const angle = h * 2 * Math.PI;
        const hx = c + Math.cos(angle) * RING, hy = c + Math.sin(angle) * RING;
        const sx = x0 + sat * side, sy = y0 + (1 - val) * side;
        for (const [strokeStyle, lineWidth] of [['rgba(0,0,0,0.65)', 3.5], ['#fff', 1.75]]) {
            ctx.strokeStyle = strokeStyle; ctx.lineWidth = lineWidth;
            ctx.beginPath(); ctx.arc(hx, hy, 7, 0, 2 * Math.PI); ctx.stroke();
            ctx.beginPath(); ctx.arc(sx, sy, 5, 0, 2 * Math.PI); ctx.stroke();
        }
    }
    function renderCustom(s, B, zones) {
        const left = zones.left;
        const d = data(B);
        left.replaceChildren(app.header(t('title.customColors'), { back: true, help: 'help.customColors' }));
        const canvas = ui.h('canvas', { class: 'wheel', width: SIZE, height: SIZE, 'aria-label': t('title.customColors') });
        const bar = ui.h('div', { class: 'swatch-bar' });
        const barLabel = ui.h('span', { class: 'swatch-label', text: t('label.rgb', rgbOf(s)) });
        left.append(ui.h('div', { class: 'wheel-box' }, canvas, ui.h('div', { class: 'swatch-col' }, bar, barLabel)));
        const fields = [0, 1, 2].map(i => ui.numberField({ label: 'RGB'[i], min: 0, max: 255, value: to255(s.rgb[i]), oninput: v => { s.rgb[i] = v / 255; changed(false); } }));
        left.append(ui.h('div', { class: 'rgb-row' }, ...fields.map((f, i) => ui.h('span', { class: 'rgb-field' }, ui.h('span', { class: 'eyebrow', text: 'RGB'[i] }), f))));
        left.append(ui.actions(ui.button({ label: t('button.addCustomColor'), tone: 'fill', icon: 'plus', mlId: 'colors:add', onClick: () => app.emit('wiggyAddCustomColor', rgbOf(s)) })));
        const saved = savedOf(d);
        if (s.selectedColor >= saved.length) s.selectedColor = -1;
        left.append(ui.eyebrow(t('label.savedColors'), t(saved.length === 1 ? 'label.color' : 'label.colors', { count: saved.length })));
        const grid = ui.h('div', { class: 'swatches saved' });
        saved.forEach((c, i) => {
            // A saved colour picked is previewed on the target as the wheel's colours are (the owner's fixes of 2026-11-12).
            const b = swatch(c, () => { s.selectedColor = i; s.rgb = [c.r / 255, c.g / 255, c.b / 255]; app.render(); preview(rgbOf(s)); const again = left.querySelector(`.saved .swatch[data-i="${i}"]`); if (again) again.focus(); }, 'cswatch:' + i);
            b.dataset.i = String(i);
            if (i === s.selectedColor) b.classList.add('is-selected');
            grid.append(b);
        });
        left.append(ui.h('div', { class: 'saved-colors' }, grid));
        left.append(ui.actions(ui.button({ label: t('button.deleteSelected'), tone: 'danger', disabled: s.selectedColor < 0, onClick: () => deleteSelected(s, saved) })));

        wheel = canvas;
        let drag = 0, moveRaf = 0, pendingEvent = null, activePointerId = null;
        const point = e => { const rect = canvas.getBoundingClientRect(); return [(e.clientX - rect.left) / rect.width * SIZE - SIZE / 2, (e.clientY - rect.top) / rect.height * SIZE - SIZE / 2]; };
        const move = e => {
            const [dx, dy] = point(e);
            let [h, sat, val] = rgbToHsv(s.rgb[0], s.rgb[1], s.rgb[2]);
            if (sat === 0) h = s.colorHue;
            if (val === 0) sat = s.colorSaturation;
            if (drag === 1) { h = Math.atan2(dy, dx) / (2 * Math.PI); if (h < 0) h += 1; }
            else { sat = clamp01((dx + HALF) / (2 * HALF)); val = 1 - clamp01((dy + HALF) / (2 * HALF)); }
            s.rgb = hsvToRgb(h, sat, val); s.colorHue = h; s.colorSaturation = sat;
            changed(true);
        };
        const releaseCapture = () => {
            if (activePointerId !== null && canvas.hasPointerCapture && canvas.hasPointerCapture(activePointerId)) {
                try { canvas.releasePointerCapture(activePointerId); } catch (_) {}
            }
            activePointerId = null;
        };
        const cancelDrag = () => {
            if (moveRaf) { cancelAnimationFrame(moveRaf); moveRaf = 0; }
            pendingEvent = null;
            drag = 0;
            releaseCapture();
        };
        const stopDrag = () => {
            if (moveRaf) { cancelAnimationFrame(moveRaf); moveRaf = 0; }
            if (drag && pendingEvent) {
                const ev = pendingEvent; pendingEvent = null;
                move(ev);
            }
            pendingEvent = null;
            drag = 0;
            releaseCapture();
        };
        cancelWheelDrag = cancelDrag;
        canvas.addEventListener('pointerdown', e => {
            if (e.button !== 0) return;
            const [dx, dy] = point(e);
            drag = Math.hypot(dx, dy) >= 96 ? 1 : Math.abs(dx) <= HALF && Math.abs(dy) <= HALF ? 2 : 0;
            if (!drag) return;
            if (moveRaf) { cancelAnimationFrame(moveRaf); moveRaf = 0; }
            pendingEvent = null;
            activePointerId = e.pointerId;
            canvas.setPointerCapture(e.pointerId); move(e); e.preventDefault();
        });
        canvas.addEventListener('pointermove', e => {
            if (!drag) return;
            if (typeof e.buttons === 'number' && (e.buttons & 1) === 0) { cancelDrag(); return; }
            pendingEvent = e;
            if (!moveRaf) {
                moveRaf = requestAnimationFrame(() => {
                    moveRaf = 0;
                    if (!canvas.isConnected || !pendingEvent || !drag) { pendingEvent = null; return; }
                    const ev = pendingEvent; pendingEvent = null;
                    move(ev);
                });
            }
        });
        canvas.addEventListener('pointerup', stopDrag);
        canvas.addEventListener('pointercancel', cancelDrag);
        canvas.addEventListener('lostpointercapture', cancelDrag);
        function changed(fromWheel) {
            const c = rgbOf(s);
            bar.style.background = css(c);
            barLabel.textContent = t('label.rgb', c);
            if (fromWheel) fields.forEach((f, i) => f.set([c.r, c.g, c.b][i]));
            draw(s, canvas);
            preview(c);
        }
        // The colour the page opened on counts as sent, so opening it or drawing it again sends nothing.
        if (!lastApplied) lastApplied = keyOf(rgbOf(s));
        bar.style.background = css(rgbOf(s));
        draw(s, canvas);
    }
    let cancelWheelDrag = () => {};
    for (const ev of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(ev, () => cancelWheelDrag());
    document.addEventListener('visibilitychange', () => { if (document.hidden) cancelWheelDrag(); });
    // The live colour goes to the target only when it changed (wiggyApplyHairColor previews it until the editor closes).
    const keyOf = c => `${c.r},${c.g},${c.b}`;
    function preview(c) { const key = keyOf(c); if (key !== lastApplied) { lastApplied = key; app.emit('wiggyApplyHairColor', c); } }
    function deleteSelected(s, saved) {
        const color = saved[s.selectedColor];
        if (!color) return;
        app.confirm('deleteColor', {}, ['wiggyDeleteCustomColor', { r: color.r, g: color.g, b: color.b }]);
    }
    if (T.fit && T.fit.onFit) T.fit.onFit(() => { if (wheel && wheel.isConnected) draw(app.state, wheel); });

    app.registerPage('customcolors', {
        layout: 'wide',
        render(s, B, zones) { zones.right.replaceChildren(); renderCustom(s, B, zones); },
        leave() { cancelWheelDrag(); cancelWheelDrag = () => {}; wheel = null; lastApplied = ''; },
        prompts(s) {
            return [
                // A (Enter) presses the focused control; Add is Y's, which the pad runs as this prompt's click.
                { action: 'accept', label: t('prompt.select') },
                { action: 'tertiary', icon: 'plus', label: t('button.addCustomColor'), onClick: () => app.emit('wiggyAddCustomColor', rgbOf(s)) },
                { action: 'secondary', icon: 'trash', label: t('button.deleteSelected'), danger: true, disabled: s.selectedColor < 0, onClick: () => deleteSelected(s, savedOf(app.model('wiggySetHairColor') || {})) },
                { action: 'cancel', label: t('prompt.back'), onClick: () => app.back() }
            ];
        }
    });
})();
