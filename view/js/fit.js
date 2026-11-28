// The stage fit, as Horde does it: the 1600x900 design zooms to the window,
// the player's interface scale multiplies that zoom, and the stage grows to
// fill whatever the window has left. Above 100% the stage is smaller than the
// design, and the condensed classes tell the CSS how much room is left.
// Dual-use: the maths is exported to Node for tests; the browser half applies it.
(function () {
    'use strict';
    const STAGE_W = 1600, STAGE_H = 900;
    const MIN_SCALE = 70, MAX_SCALE = 170, SCALE_STEP = 5;

    function zoomFor(w, h, scalePercent) {
        const fitZoom = Math.min(Math.max(Math.min(w / STAGE_W, h / STAGE_H), 0.5), 3);
        return fitZoom * (scalePercent / 100);
    }
    function classesFor(stageW, stageH) {
        const classes = [];
        if (stageW < 1560) classes.push('compact');
        if (stageW < 1200) classes.push('narrow');
        if (stageH < 760) classes.push('short');
        if (stageH < 600) classes.push('shorter');
        return classes;
    }
    // rect is in stage pixels; the result is fractions of the window, clamped to it.
    function viewportFor(rect, zoom, w, h) {
        const clamp01 = v => Math.min(1, Math.max(0, v));
        const x = clamp01(rect.x * zoom / w), y = clamp01(rect.y * zoom / h);
        const width = Math.max(0, Math.min(rect.width * zoom / w, 1 - x));
        const height = Math.max(0, Math.min(rect.height * zoom / h, 1 - y));
        return { x, y, width, height };
    }

    let scalePercent = 100, zoom = 1;
    const listeners = [];
    function apply() {
        if (typeof document === 'undefined') return;
        const app = document.getElementById('app');
        if (!app) return;
        const w = window.innerWidth || STAGE_W, h = window.innerHeight || STAGE_H;
        zoom = zoomFor(w, h, scalePercent);
        const stageW = w / zoom, stageH = h / zoom;
        app.style.zoom = zoom;
        app.style.width = stageW + 'px';
        app.style.height = stageH + 'px';
        app.classList.remove('compact', 'narrow', 'short', 'shorter');
        app.classList.add(...classesFor(stageW, stageH));
        for (const fn of listeners) fn({ zoom, stageW, stageH, w, h });
    }
    function setScale(percent) {
        scalePercent = Math.min(MAX_SCALE, Math.max(MIN_SCALE, Math.round(percent)));
        apply();
    }

    const api = {
        STAGE_W, STAGE_H, MIN_SCALE, MAX_SCALE, SCALE_STEP,
        zoomFor, classesFor, viewportFor,
        apply, setScale, scale: () => scalePercent, zoom: () => zoom, onFit: fn => listeners.push(fn)
    };
    if (typeof module === 'object' && module.exports) module.exports = api;
    else {
        (window.Tailor = window.Tailor || {}).fit = api;
        window.addEventListener('resize', apply);
        window.addEventListener('DOMContentLoaded', apply);
    }
})();
