// Settings: the three switches with their help, and Interface scale, a stepper
// from 70% to 170% in steps of 5 (the keys Ctrl + and Ctrl - do the same on
// every page; app.setScale applies and saves both). A slider stood here until
// 2026-11-05: each drag step rezoomed the page under the pointer, so the track
// moved and the pointer read a new value, a loop that ran to either end.
// Ported from DrawSettingsScreen in screens/SettingsScreen.cpp, plus the scale
// row design 6.13 adds. Performance mode (2026-11-12) is a fourth switch, under
// Interface: the shell puts html.perf on when tailorSetSettings says so.
(function () {
    'use strict';
    const T = window.Tailor, ui = T.ui, app = T.app, F = T.fit;
    const t = (key, values) => T.strings.t(key, values);
    const SWITCHES = ['disableFavorite', 'hideWeapons', 'hideHelmets'];
    const DEFAULT_SCALE = 100;

    function switchRow(name, on) {
        const sw = ui.switchDiamond({ on, label: t(on ? 'settings.on' : 'settings.off'), mlId: 'switch:' + name, onToggle: v => {
            sw.set(v);
            sw.label = t(v ? 'settings.on' : 'settings.off');
            app.emit('tailorSetSetting', { name, on: v });
        } });
        return ui.h('div', { class: 'setting-row' },
            ui.h('div', { class: 'setting-text' }, ui.h('b', { text: t(`settings.${name}.label`) }), ui.h('span', { text: t(`settings.${name}.detail`) })),
            ui.help(t(`settings.${name}.help`)), sw);
    }
    function themeRow() {
        const sel = document.createElement('ls-theme-select');
        sel.id = 'tailor-theme-select';
        sel.setAttribute('data-ml-id', 'theme:select');
        sel.addEventListener('change', e => {
            const next = e.detail && e.detail.theme;
            if (!next) return;
            app.applyTheme(next, false, 0);
            app.emit('tailorSetSetting', { name: 'theme', value: next });
            app.toast(t('toast.theme', { name: app.themeLabel(next) }));
        });
        const fromLodestar = !!(app.themeState && app.themeState.fromLodestar);
        sel.classList.toggle('is-locked', fromLodestar);
        return ui.h('div', { class: 'setting-row theme-row' },
            ui.h('div', { class: 'setting-text' },
                ui.h('b', { text: t('settings.theme.label') }),
                ui.h('span', { text: t(fromLodestar ? 'settings.theme.detailLodestar' : 'settings.theme.detail') })),
            ui.help(t('settings.theme.help')),
            sel);
    }
    function scaleRow(scale) {
        const value = ui.h('span', { class: 'scale-value', text: t('label.percent', { value: scale }) });
        const minus = ui.button({ label: '', icon: 'minus', cls: 'round sm scale-minus', mlId: 'scale:minus', title: t('button.scaleDown'), disabled: scale <= F.MIN_SCALE, onClick: () => app.setScale(F.scale() - F.SCALE_STEP) });
        const plus = ui.button({ label: '', icon: 'plus', cls: 'round sm scale-plus', mlId: 'scale:plus', title: t('button.scaleUp'), disabled: scale >= F.MAX_SCALE, onClick: () => app.setScale(F.scale() + F.SCALE_STEP) });
        const reset = ui.button({ label: t('button.default'), cls: 'sm', mlId: 'scale:default', disabled: scale === DEFAULT_SCALE, onClick: () => app.setScale(DEFAULT_SCALE) });
        return ui.h('div', { class: 'setting-row scale' },
            ui.h('div', { class: 'setting-text' }, ui.h('b', { text: t('settings.uiScale.label') }), ui.h('span', { text: t('settings.uiScale.detail') })),
            ui.help(t('settings.uiScale.help')),
            ui.h('div', { class: 'scale-control' }, minus, value, plus, reset));
    }
    // The opening chord: Shift or Alt, and the key the box takes once clicked. The plugin decides and answers on
    // tailorSetHotkeyResult; the row shows a new key only when tailorSetSettings brings it.
    let armed = null, armedModifier = '', pendingModifier = '';
    const allowedKey = c => (c >= 65 && c <= 90) || (c >= 48 && c <= 57) || (c >= 112 && c <= 123);
    function onFocusLost() {
        if (!armed) return;
        disarm();
        app.render();
    }
    function onVisibilityChange() {
        if (document.hidden) onFocusLost();
    }
    function onKey(e) {
        if (!armed || app.state.page !== 'settings' || !app.state.hotkeyArmed) { disarm(); return; }
        if (ui.menuOpen() || ui.modalOpen()) return;
        if (e.repeat || e.keyCode === 16 || e.keyCode === 17 || e.keyCode === 18 || e.keyCode === 91 || e.keyCode === 92) return;
        e.preventDefault(); e.stopImmediatePropagation();
        const mod = armedModifier;
        disarm();
        const live = (T.bridge.get('tailorSetSettings') || {}).hotkey;
        const chosenMod = (mod === 'shift' || mod === 'alt') ? mod : (live && live.modifier);
        if (e.keyCode !== 27) app.emit('tailorSetHotkey', { modifier: chosenMod, keyCode: e.keyCode });
        app.render();
    }
    function arm(modifier, keepError) {
        if (armed) { if (app.state.hotkeyArmed && armedModifier === modifier) return; disarm(); }
        armed = onKey; armedModifier = modifier; pendingModifier = '';
        window.addEventListener('keydown', onKey, { capture: true });
        window.addEventListener('blur', onFocusLost);
        document.addEventListener('visibilitychange', onVisibilityChange);
        app.setState(keepError ? { hotkeyArmed: true } : { hotkeyArmed: true, hotkeyError: null });
        app.render();
    }
    function disarm() {
        window.removeEventListener('keydown', onKey, { capture: true });
        window.removeEventListener('blur', onFocusLost);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        armed = null;
        armedModifier = '';
        app.setState({ hotkeyArmed: false });
    }
    if (T.bridge && T.bridge.on) {
        T.bridge.on('tailorSetHotkeyResult', data => {
            const mod = pendingModifier;
            pendingModifier = '';
            if (!data || data.ok || app.state.page !== 'settings') return;
            if (mod === 'shift' || mod === 'alt') arm(mod, true);
        });
    }
    function hotkeyRow(hotkey, s) {
        const disabled = 'disabled' in hotkey ? !!hotkey.disabled : !hotkey.keyCode;
        const activeModifier = (s.hotkeyArmed && (armedModifier === 'shift' || armedModifier === 'alt'))
            ? armedModifier
            : (disabled ? 'none' : (hotkey.modifier || 'other'));
        const choosable = !disabled && (hotkey.modifier === 'shift' || hotkey.modifier === 'alt');
        const chooser = ui.select({ label: t('settings.hotkey.modifier.' + activeModifier), mlId: 'hotkey:modifier',
            options: ['shift', 'alt'].map(value => ({ value, label: t('settings.hotkey.modifier.' + value), selected: activeModifier === value })),
            onChange: v => {
                if (armed) disarm();
                if (disabled || !allowedKey(hotkey.keyCode)) { arm(v); return; }
                pendingModifier = !choosable ? v : '';
                app.emit('tailorSetHotkey', { modifier: v, keyCode: hotkey.keyCode });
            } });
        const key = ui.h('button', { type: 'button', class: 'hotkey-key' + (s.hotkeyArmed ? ' is-armed' : ''), 'data-ml-id': 'hotkey:key', text: s.hotkeyArmed ? t('settings.hotkey.press') : (disabled ? t('settings.hotkey.modifier.none') : hotkey.key),
            disabled: !choosable && !s.hotkeyArmed, onclick: () => arm(activeModifier) });
        const off = ui.button({ label: t('settings.off'), cls: 'sm', mlId: 'hotkey:off', disabled, onClick: () => { pendingModifier = ''; if (armed) disarm(); app.emit('tailorSetHotkey', { modifier: 'none', keyCode: 0 }); } });
        const reset = ui.button({ label: t('button.default'), cls: 'sm', mlId: 'hotkey:default', disabled: !disabled && hotkey.modifier === 'shift' && hotkey.keyCode === 88, onClick: () => { pendingModifier = ''; if (armed) disarm(); app.emit('tailorSetHotkey', { modifier: 'shift', keyCode: 88 }); } });
        const detail = s.hotkeyArmed ? t('settings.hotkey.detailArmed', { key: disabled ? t('settings.hotkey.modifier.none') : hotkey.key })
            : disabled ? t('settings.hotkey.detailOff')
            : !choosable ? t('settings.hotkey.detailOther')
            : t('settings.hotkey.detail', { chord: t('settings.hotkey.chord', { modifier: t('settings.hotkey.modifier.' + hotkey.modifier), key: hotkey.key }) });
        const error = s.hotkeyError;
        return ui.h('div', { class: 'setting-row' },
            ui.h('div', { class: 'setting-text' }, ui.h('b', { text: t('settings.hotkey.label') }), ui.h('span', { text: detail }),
                error ? ui.h('span', { class: 'refusal', text: t('settings.hotkey.' + error.reason, { key: error.key, action: error.usedBy }) }) : null),
            ui.help(t('settings.hotkey.help')),
            ui.h('div', { class: 'hotkey-control' }, chooser, ui.h('span', { class: 'hotkey-plus', text: '+' }), key, off, reset));
    }
    function render(s, B, zones) {
        const left = zones.left;
        const settings = B.get('tailorSetSettings') || {};
        left.replaceChildren(app.header(t('title.settings'), { back: true, subtitle: t('settings.subtitle') }));
        left.append(ui.h('div', { class: 'setting-scroll' },
            ui.eyebrow(t('settings.section.outfits')),
            ui.h('div', { class: 'setting-rows' }, ...SWITCHES.map(name => switchRow(name, !!settings[name]))),
            ui.eyebrow(t('settings.section.interface')),
            // The scale in force, which the plugin's uiScale set at the open; Performance mode shows what the plugin holds.
            ui.h('div', { class: 'setting-rows' }, themeRow(settings), scaleRow(F.scale()), switchRow('performanceMode', !!settings.performanceMode)),
            ui.eyebrow(t('settings.section.hotkey')),
            ui.h('div', { class: 'setting-rows' }, hotkeyRow(settings.hotkey || {}, s))));
    }

    app.registerPage('settings', {
        layout: 'wide',
        render(s, B, zones) { zones.right.replaceChildren(); render(s, B, zones); },
        enter() { pendingModifier = ''; if (armed) disarm(); },
        leave() { pendingModifier = ''; if (armed) disarm(); },
        back() { pendingModifier = ''; if (armed) { disarm(); app.render(); return true; } return false; },
        prompts() {
            return [
                { action: 'accept', label: t('prompt.select'), onClick: () => { const a = document.activeElement; if (a && (a.classList.contains('switch') || a.classList.contains('tl-toggle') || a.getAttribute('role') === 'switch')) a.click(); } },
                { action: 'cancel', label: t('prompt.back'), onClick: () => app.back() }
            ];
        }
    });
})();
