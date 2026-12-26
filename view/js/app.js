// The shell: boots strings, bridge and fit, keeps the page state, draws the
// strip and the prompt bar, routes topics through the router, handles the
// keyboard, and gives each page module its frame. Pages register themselves
// with registerPage(name, { layout, title, enter, render, leave, keys, prompts }).
(function () {
    'use strict';
    const T = window.Tailor, ui = T.ui, R = T.router, B = T.bridge, F = T.fit;
    const t = (key, values) => T.strings.t(key, values);
    const pages = {};
    const listeners = { render: [] };
    // The strip's pages, each with its painted art (view/icons/<art>-48.png).
    const STRIP = [
        { key: 'outfits', art: 'outfits' }, { key: 'manage', art: 'library' }, { key: 'situations', art: 'situations' },
        { key: 'export', art: 'export' }, { key: 'import', art: 'import' },
        { key: 'wigs', art: 'wigs' }, { key: 'haircolor', art: 'haircolor' }, { key: 'addwigs', art: 'addwigs' }, { key: 'settings', art: 'settings' }
    ];
    const VALID_THEMES = ['skyrim', 'regal', 'obsidian', 'frost', 'ostim'];
    const THEME_LABELS = { skyrim: 'Lodestar', regal: 'Regal', obsidian: 'Obsidian', frost: 'Frost', ostim: 'OStim' };
    let pendingTheme = null;
    const app = {
        state: R.initialState(), ready: false, pages, settings: {},
        themeState: { id: 'skyrim', fromLodestar: false, lodestarScale: 0.8 },
        applyTheme, themeLabel: id => THEME_LABELS[id] || id,
        registerPage, navigate, setState, render, refreshPrompts: renderPrompts, back, startCycle, edit, confirmCycle, confirm, prompt, toast, emit, on, header, forgetScroll, reveal, focusIdentity, restoreFocus, setScale,
        model: topic => B.get(topic), switchBusy, openGeneration, glyph, input: () => document.documentElement.dataset.mlInput === 'gamepad' && T.pad && T.pad.navigation() ? 'gamepad' : 'keyboard'
    };
    T.app = app;

    function flushPendingTheme() {
        if (!pendingTheme || typeof window.lodestarTheme !== 'function') return;
        const p = pendingTheme;
        pendingTheme = null;
        window.lodestarTheme(p.id, { fromLodestar: !!p.fromLodestar });
        const sel = document.getElementById('tailor-theme-select');
        if (sel) sel.classList.toggle('is-locked', !!p.fromLodestar);
    }
    // Never passes Lodestar's raw scale into --ls-scale so Tailor's calibrated 1600x900 fit isn't clobbered.
    function applyTheme(themeId, fromLodestar, lodestarScale) {
        const from = !!fromLodestar;
        let id = themeId;
        if (!VALID_THEMES.includes(id)) {
            if (from) return;   // unknown theme id from a newer Lodestar: keep current theme & unlocked selector
            id = 'skyrim';
        }
        const scale = typeof lodestarScale === 'number' && Number.isFinite(lodestarScale) ? lodestarScale : 0;
        const lockChanged = app.themeState.fromLodestar !== from;
        document.documentElement.dataset.theme = id;
        app.themeState = { id, fromLodestar: from, lodestarScale: scale };
        if (typeof window.lodestarTheme === 'function') {
            pendingTheme = null;
            window.lodestarTheme(id, { fromLodestar: from });
        } else {
            pendingTheme = { id, fromLodestar: from, lodestarScale: scale };
        }
        const sel = document.getElementById('tailor-theme-select');
        if (sel) sel.classList.toggle('is-locked', from);
        if (app.ready && app.state.page === 'settings') {
            if (lockChanged) render();
            else {
                const detail = document.querySelector('.setting-row.theme-row .setting-text > span');
                if (detail) detail.textContent = t(from ? 'settings.theme.detailLodestar' : 'settings.theme.detail');
            }
        }
    }
    window.tailorApplyTheme = applyTheme;

    function on(event, fn) { (listeners[event] = listeners[event] || []).push(fn); }
    function fire(event, arg) { for (const fn of listeners[event] || []) fn(arg); }
    function emit(name, payload) { return B.send(name, payload); }
    function openGeneration() { const g = B.get('tailorSetPreviewOpenGeneration'); return typeof g === 'number' ? g : 0; }
    function registerPage(name, page) { pages[name] = page; }
    const current = () => pages[app.state.page] || null;
    function enter() { const p = current(); if (p && p.enter) p.enter(app.state); }
    function leavePage() { const p = current(); if (p && p.leave) p.leave(app.state); }
    function setState(patch) { Object.assign(app.state, patch); }
    // Leaving Create or Edit with unsaved changes asks first (the owner's fixes of 2026-11-12). Every way out the page
    // itself starts comes through here: Back, Escape and B, Cancel, a strip tab, the target switch and the close chord.
    // Discard leaves exactly as before; Keep editing (focused, and Escape or B in the dialog) sends nothing.
    function guardLeave(proceed) {
        if (R.editUnsaved(app.state)) confirm('discardEdit', {}, proceed);
        else proceed();
    }
    function navigateNow(page, wigs) {
        leavePage();
        R.navigate(app.state, page, wigs === undefined ? app.state.wigs : !!wigs, emit);
        enter(); render();
    }
    function navigate(page, wigs) { guardLeave(() => navigateNow(page, wigs)); }
    function back() {
        if (ui.modalOpen() || ui.menuOpen()) { ui.closeMenu(); return; }
        const p = current();
        if (p && p.back && p.back(app.state) === true) { render(); return; }   // the page took it (edit mode, rotation)
        guardLeave(() => {
            leavePage();
            const result = R.back(app.state, emit);
            if (result !== 'close') { enter(); render(); }
        });
    }
    function startCycle(category, situation) {
        leavePage();
        B.drop(app.state.wigs ? 'wiggySetCycleState' : 'tailorSetCycleState');
        R.startCycle(app.state, category, situation || 0, app.state.wigs, emit);
        enter(); render();
    }
    function edit(id) { leavePage(); R.edit(app.state, id, emit); enter(); render(); }
    function confirmCycle() {
        const data = B.get(app.state.wigs ? 'wiggySetCycleState' : 'tailorSetCycleState') || {};
        const before = app.state.page;
        R.confirmCycle(app.state, data, emit);
        if (app.state.page !== before) { enter(); render(); }
    }
    function toast(text, danger) { ui.toast(text, danger ? 'danger' : 'info'); }
    function showResult(res) {
        if (!res || !res.toast) return;
        let text = res.literal ? res.toast : t(res.toast, res.values);
        if (res.lines && res.lines.length) text += '\n' + res.lines.join('\n');
        toast(text, res.danger);
    }
    // Confirm by key (confirm.<key>.*), then send the action: confirm('deleteCategory', {}, ['tailorDeleteCategory', {categoryId}]).
    // The action may be a function instead, run on the accept as it is (it renders for itself).
    function confirm(key, values, action) {
        values = values || {};
        if (key === 'deleteOutfit' && values.outfitId && !('names' in values)) {
            app.state.deleteId = values.outfitId;
            emit('tailorCheckOutfitUsage', { outfitId: values.outfitId });
            return Promise.resolve(null);
        }
        if (key === 'setSex' && !action) action = ['tailorSetOutfitSex', { outfitIds: values.outfitIds, sex: values.value }];
        const danger = key !== 'setSex';
        let message;
        if (key === 'deleteOutfit') {
            // An outfit holding pieces from the player's pack: those pieces are gone with it, said before the question.
            const id = action && action[1] && action[1].outfitId, row = (B.get('tailorSetOutfits') || []).find(o => o && o.id === id);
            const pack = !!(row && row.hasPackPieces);
            if (values.names) message = t(pack ? 'confirm.deleteOutfit.assignedPack' : 'confirm.deleteOutfit.assigned', values);
            else message = t('confirm.deleteOutfit.message') + (pack ? ' ' + t('confirm.deleteOutfit.pack') : '');
        }
        else if (key === 'setSex') message = t(values.count === 1 ? 'confirm.setSex.messageOne' : 'confirm.setSex.message', values);
        // Leaving an outfit with pieces taken from the pack: they go back, said with the question.
        else if (key === 'discardEdit') message = t('confirm.discardEdit.message') + (app.state.taken.size ? ' ' + t('confirm.discardEdit.pack') : '');
        else message = t(`confirm.${key}.message`, values);
        const cancel = key === 'discardEdit' ? t('confirm.discardEdit.keep') : undefined;
        return ui.confirm({ title: t(`confirm.${key}.title`), message, accept: t(`confirm.${key}.accept`), cancel, danger }).then(ok => {
            if (ok && typeof action === 'function') action();
            else if (ok && action) {
                if (action[0] === 'tailorDeleteOutfit' && app.state.outfitPreview) { emit('tailorCancelCreateOutfit'); app.state.outfitPreview = false; app.state.previewId = 0; }
                emit(action[0], action[1]);
                if (action[0] === 'tailorDeleteCategory') { app.state.category = -1; R.forgetName(app.state); }
                if (action[0] === 'wiggyDeleteCustomColor') app.state.selectedColor = -1;
                render();
            }
            return ok;
        });
    }
    // Named prompts a page owns: prompt('export', {outfitIds}) and prompt('copy', {outfitId}).
    function prompt(kind, values) {
        const page = kind === 'export' ? pages.export : pages.library;
        if (page && page.prompt) return page.prompt(kind, values || {});
        return Promise.resolve(null);
    }
    // The glyph for a prompt: the pad's label in the player's family (pad.js), or the key on a keyboard (null = no
    // badge). The keyboard has Enter, Escape and the arrows; the other actions are plain clickable prompts.
    const KEYS = { accept: 'key.enter', cancel: 'key.esc', prevTab: null, nextTab: null, left: 'key.left', right: 'key.right' };
    function glyph(action) {
        if (app.input() === 'gamepad') return T.pad.glyph(action);
        const key = KEYS[action];
        return key === undefined ? null : key ? t(key) : null;
    }

    // ── The frame ─────────────────────────────────────────────────────────
    const stripKey = () => {
        const s = app.state, w = s.wigs;
        switch (s.page) {
            case 'main': return w ? 'wigs' : 'outfits';
            case 'cycle': return w ? 'wigs' : 'outfits';   // the rack is Outfits' or Wigs' own
            case 'library': case 'create': case 'categories': case 'blacklist': return w ? 'wigs' : 'manage';
            case 'situations': return 'situations';
            case 'export': return 'export';
            case 'import': return 'import';
            case 'addwigs': return 'addwigs';
            case 'haircolor': case 'customcolors': return 'haircolor';
            case 'settings': return 'settings';
            default: return '';
        }
    };
    function go(key) {
        switch (key) {
            case 'outfits': return navigate('main', false);
            case 'manage': return navigate('library', false);
            case 'situations': return navigate('situations', app.state.wigs);
            case 'export': return navigate('export', false);
            case 'import': return navigate('import', false);
            case 'wigs': return navigate('main', true);
            case 'haircolor': return navigate('haircolor', true);
            case 'addwigs': return navigate('addwigs', true);
            case 'settings': return navigate('settings', app.state.wigs);
            default: return undefined;
        }
    }
    // The strip's ember bar is one element kept across renders, so it slides from tab to tab.
    function placeStripBar() {
        const strip = document.getElementById('strip'), bar = strip.querySelector('.strip-bar'), tab = strip.querySelector('.page.is-active');
        if (!bar) return;
        bar.classList.toggle('is-off', !tab);
        if (tab) bar.style.left = (tab.offsetLeft + (tab.offsetWidth - bar.offsetWidth) / 2) + 'px';
    }
    // What holds the target: the cycle, a preview or the hair editor. The strip's switch and the prompt bar's share it.
    function switchBusy(s) { return s.page === 'cycle' || s.outfitPreview || s.wigPreview || s.hairEditor; }
    // The target switch: between Add wigs and Settings behind a separator (Heath, 2026-11-04), it names the view it
    // goes to and shows its art, the player's helmet from an NPC and the hooded Nord from the player; the prompt bar
    // still names the target. Disabled without another view to go to, and while the target is held.
    function targetSwitch() {
        const b = ui.h('button', { type: 'button', class: 'page target', 'data-key': 'switch', 'data-ml-id': 'tab:switch' }, T.icons.art('player', 48), T.icons.art('npc', 48), ui.h('span', null));
        b.style.setProperty('--i', '8');
        b.addEventListener('click', () => { ui.sound('click'); guardLeave(() => emit('tailorSwitchTarget')); });
        return b;
    }
    // The strip's nine tabs and the switch are built once: a render moves the active state, sets the labels and turns
    // the switch to the view it goes to, never rebuilding the art.
    function renderStrip() {
        const strip = document.getElementById('strip');
        if (!strip.querySelector('.page')) {
            STRIP.forEach((p, i) => {
                if (i === 5 || i === 8) strip.append(ui.h('span', { class: 'sep' }));   // before Wigs, and before the switch and Settings
                if (i === 8) strip.append(targetSwitch());
                const b = ui.h('button', { type: 'button', class: 'page', role: 'tab', 'data-key': p.key, 'data-ml-id': 'tab:' + p.key }, T.icons.art(p.art, 48), ui.h('span', null));
                b.style.setProperty('--i', String(i < 8 ? i : i + 1));   // the entrance's order; the switch is 8
                b.addEventListener('click', () => { ui.sound('click'); go(p.key); });
                strip.append(b);
            });
            strip.append(ui.h('i', { class: 'strip-bar is-off', 'aria-hidden': 'true' }, ui.h('i', { class: 'strip-pip', 'aria-hidden': 'true' })));
        }
        const active = stripKey();
        for (const b of strip.querySelectorAll('.page:not(.target)')) {
            const key = b.dataset.key, label = t('page.' + key);
            b.classList.toggle('is-active', key === active);
            b.setAttribute('aria-selected', key === active ? 'true' : 'false');
            b.dataset.tip = label;
            b.lastElementChild.textContent = label;
        }
        const sw = strip.querySelector('.page.target'), target = B.get('tailorSetTarget') || {};
        const label = t(target.isPlayer ? 'button.npcView' : 'button.playerView');
        sw.disabled = !target.switchTo || switchBusy(app.state);
        sw.dataset.tip = label;
        sw.lastElementChild.textContent = label;
        sw.children[0].hidden = !!target.isPlayer;   // the helmet: where an NPC's view switches to
        sw.children[1].hidden = !target.isPlayer;    // the hooded Nord: where the player's view switches to
        placeStripBar();
    }
    // A page header: optional Back, the title, an optional right-hand node, the help badge.
    function header(title, o) {
        o = o || {};
        const head = ui.h('div', { class: 'work-head' });
        if (o.back) head.append(ui.button({ label: t('button.back'), icon: 'back', cls: 'back', onClick: () => back() }));
        head.append(ui.h('i', { class: 'tl-pip', 'aria-hidden': 'true' }));
        head.append(ui.h('h1', { class: 'work-title', text: title }));
        if (o.subtitle) head.append(ui.h('span', { class: 'work-sub', text: o.subtitle }));
        if (o.right) head.append(ui.h('span', { class: 'head-right' }, o.right));
        if (o.help) head.append(ui.help(t(o.help)));
        return head;
    }
    function renderPrompts() {
        const p = current();
        const items = p && p.prompts ? p.prompts(app.state) : [];
        ui.prompts(items.filter(Boolean).map(item => Object.assign({}, item, { glyph: item.glyph !== undefined ? item.glyph : glyph(item.action) })).map(item => item.glyph === null ? Object.assign(item, { glyph: [] }) : item));
    }
    // ── Scroll memory ─────────────────────────────────────────────────────
    // A render rebuilds the zones, so every scroller would start at the top after each change (a wig added, say).
    // Each list, the swatch grids and the condensed card keep their position across the renders of a page (Heath,
    // 2026-11-05), keyed by the page and the scroller's class (its state classes left out), numbered among its kind; the
    // rack's list is Outfits'. Each page keeps its own memory, so a list is where it was when the player comes back to
    // it from a sub-page, a dialog or another tab (the owner's fixes of 2026-11-12). A list starts at the top when it
    // shows another list: forgetScroll before the render forgets the page's own memory (another wig category, another
    // mod, a filter), and a new open or another target forgets every page's. A scroller the page itself scrolled while
    // rendering is left where the page put it; a row the page asks to show (reveal) is scrolled into view, the least it
    // takes, once the memory is back.
    const SCROLLERS = '.list, .swatch-scroll, .saved-colors, .card';
    const scrollPage = s => (s.page === 'cycle' ? 'main' : s.page) + (s.wigs ? 'w' : '');
    const stateClass = c => /^(is-|has-|go-)/.test(c) || c === 'on' || c === 'enter';
    const classKey = el => [...el.classList].filter(c => !stateClass(c)).join(' ');
    const scrollMemory = new Map();   // page → (scroller → scrollTop)
    let scrollPageKey = '', skipSave = false, revealRow = null;
    function scrollers(root) {
        const seen = new Map(), out = [];
        for (const el of root.querySelectorAll(SCROLLERS)) {
            const cls = classKey(el), n = seen.get(cls) || 0;
            seen.set(cls, n + 1);
            out.push([cls + '#' + n, el]);
        }
        return out;
    }
    const memoryOf = page => { if (!scrollMemory.has(page)) scrollMemory.set(page, new Map()); return scrollMemory.get(page); };
    function saveScroll(root, page) { const m = memoryOf(page); for (const [key, el] of scrollers(root)) { if (el.scrollTop > 0) m.set(key, el.scrollTop); else m.delete(key); } }
    function restoreScroll(root, page) { const m = memoryOf(page); for (const [key, el] of scrollers(root)) { const top = m.get(key); if (top && el.scrollTop === 0) el.scrollTop = top; } }
    function forgetScroll() { scrollMemory.delete(scrollPageKey); focusMemory.delete(scrollPageKey); rowMemory.delete(scrollPageKey); skipSave = true; }
    function forgetEverything() { scrollMemory.clear(); focusMemory.clear(); rowMemory.clear(); skipSave = true; }
    function reveal(row) { revealRow = row; }

    // ── Focus memory ──────────────────────────────────────────────────────
    // A render throws the focused control away with the zone it stood in, so the keyboard's focus fell to the page and
    // the next Tab started at the strip (the owner's fixes of 2026-11-12). Before a render the shell notes what had
    // focus by a stable identity (its data-ml-id, or the one of the row it is in with its place among the row's
    // controls; an id; a prompt's action and label; else its kind and place in its zone), and after it focuses the
    // same control again; one that is gone gives way to the control that took its place (the row now at its place in
    // the same list, else the list's last row). Each page keeps the last focus it had, so coming back to a page focuses
    // what was left there. Nothing is moved when the render left focus on a control (a field the player types in, a
    // strip tab), while a dialog or a menu is open, or with the pad, whose helper finds its selection by id itself.
    const FOCUSABLE = 'button, input, select, textarea, [tabindex]';
    const focusMemory = new Map();   // page → the identity of the control last focused there
    const rowMemory = new Map();     // page → the identity of the last control focused in one of its lists
    const usable = el => !!el && !el.disabled && el.getClientRects().length > 0;
    function focusIdentity(el) {
        const root = document.getElementById('app');
        if (!el || el === document.body || !el.isConnected || !root.contains(el) || el.closest('#modal, .select-menu, #strip')) return null;
        const id = {};
        const prompt = el.closest('#prompts .prompt');
        if (prompt) { id.prompt = (prompt.getAttribute('data-action') || '') + '|' + ((prompt.querySelector('.plabel') || {}).textContent || ''); return id; }
        const anchor = el.closest('[data-ml-id]');
        if (anchor && root.contains(anchor)) { id.ml = anchor.getAttribute('data-ml-id'); id.sub = anchor === el ? -1 : [...anchor.querySelectorAll(FOCUSABLE)].indexOf(el); }
        else if (el.id) id.elId = el.id;
        else {
            const zone = el.closest('#work-left, #work-right, #stage-clear');
            if (!zone) return null;
            id.zone = zone.id;
            id.sel = el.tagName.toLowerCase() + [...el.classList].filter(c => !stateClass(c)).map(c => '.' + c).join('');
            id.n = [...zone.querySelectorAll(id.sel)].indexOf(el);
        }
        const row = el.closest('.row'), list = row && row.closest('.list');
        if (list) { id.list = (scrollers(root).find(([, l]) => l === list) || [])[0]; id.index = [...list.querySelectorAll(':scope > .row')].indexOf(row); }
        if (el.tagName === 'INPUT' && typeof el.selectionStart === 'number') id.caret = [el.selectionStart, el.selectionEnd];
        return id;
    }
    function findFocus(id) {
        const root = document.getElementById('app');
        if (id.prompt) return [...document.querySelectorAll('#prompts .prompt')].find(p => (p.getAttribute('data-action') || '') + '|' + ((p.querySelector('.plabel') || {}).textContent || '') === id.prompt && usable(p)) || null;
        let el = null;
        if (id.ml) {
            const anchor = [...root.querySelectorAll('[data-ml-id]')].find(a => a.getAttribute('data-ml-id') === id.ml);
            if (anchor) el = id.sub >= 0 ? anchor.querySelectorAll(FOCUSABLE)[id.sub] || null : anchor;
        } else if (id.elId) el = document.getElementById(id.elId);
        else if (id.zone) { const zone = document.getElementById(id.zone); el = zone ? zone.querySelectorAll(id.sel)[id.n] || null : null; }
        if (usable(el)) return el;
        if (id.list) {
            const entry = scrollers(root).find(([key]) => key === id.list);
            const rows = entry ? [...entry[1].querySelectorAll(':scope > .row')] : [];
            if (rows.length) {
                const row = rows[Math.min(Math.max(id.index, 0), rows.length - 1)];
                const inner = id.sub >= 0 ? row.querySelectorAll(FOCUSABLE)[id.sub] : null;
                if (usable(inner)) return inner;
                if (usable(row)) return row;
            }
        }
        return null;
    }
    // Focuses the control an identity names (focusIdentity) without moving any scroller; true when it found one.
    function restoreFocus(id, retried) {
        const el = id && findFocus(id);
        if (!el) {
            if (!retried && id && id.ml) {
                const ce = [...document.querySelectorAll('[data-ml-id]')].find(a => a.getAttribute('data-ml-id') === id.ml);
                if (ce && /^LS-/.test(ce.tagName)) Promise.resolve().then(() => Promise.resolve().then(() => restoreFocus(id, true)));
            }
            return false;
        }
        const root = document.getElementById('app'), tops = scrollers(root).map(([, s]) => [s, s.scrollTop]);
        el.focus({ preventScroll: true });
        for (const [s, top] of tops) if (s.scrollTop !== top) s.scrollTop = top;
        if (id.caret && el.tagName === 'INPUT' && typeof el.setSelectionRange === 'function') { try { el.setSelectionRange(id.caret[0], id.caret[1]); } catch (e) { /* a field without a caret */ } }
        return true;
    }
    const padInUse = () => app.input() === 'gamepad';
    function render() {
        const s = app.state, p = current();
        const root = document.getElementById('app');
        const page = scrollPage(s), from = scrollPageKey;
        const watching = !ui.modalOpen() && !ui.menuOpen() && !padInUse();
        const had = watching ? focusIdentity(document.activeElement) : null;
        if (from && !skipSave) saveScroll(root, from);
        if (had && from && !skipSave) { focusMemory.set(from, had); if (had.list) rowMemory.set(from, had); }
        skipSave = false;
        scrollPageKey = page;
        root.dataset.page = s.page + (s.wigs ? '-wigs' : '');
        root.dataset.layout = p && p.layout ? (typeof p.layout === 'function' ? p.layout(s) : p.layout) : 'card';
        renderStrip();
        const leftZone = document.getElementById('work-left'), rightZone = document.getElementById('work-right'), stage = document.getElementById('stage-clear');
        stage.replaceChildren();
        if (p && p.render) {
            const leftBody = ui.panelBody(leftZone), rightBody = ui.panelBody(rightZone);
            p.render(s, B, { left: leftBody, right: rightBody, stage });
            if (!leftBody.childElementCount) leftZone.replaceChildren();
            if (!rightBody.childElementCount) rightZone.replaceChildren();
        } else {
            const leftBody = ui.panelBody(leftZone);
            leftBody.replaceChildren(header(t('title.' + s.page) === 'title.' + s.page ? s.page : t('title.' + s.page), { back: s.page !== 'main' }));
            rightZone.replaceChildren();
        }
        restoreScroll(root, page);
        if (revealRow && revealRow.isConnected) revealRow.scrollIntoView({ block: 'nearest' });
        revealRow = null;
        ui.fitNames();
        renderPrompts();
        const a = document.activeElement;
        // A control that is gone and had no list of its own (the rack's Cancel, a sub-page's Back) gives way to the row
        // the player was last on in this page's lists.
        if (watching && !ui.modalOpen() && !ui.menuOpen() && (!a || a === document.body || !a.isConnected)) {
            const want = page === from ? had : focusMemory.get(page);
            if (!restoreFocus(want) && want && !want.list) restoreFocus(rowMemory.get(page));
        }
        fire('render', s);
    }

    // ── Topics ────────────────────────────────────────────────────────────
    const ctx = { confirm };
    let language = '', openTimer = null, lastTarget = null, opening = false;
    const OPEN_SEQUENCE_MS = 1200;   // the longest entrance ends at 220 + 450 + 480 ms (pages.css)
    function onPublish(topic, value) {
        if (topic === 'tailorSetPreviewOpenGeneration') {
            opening = true;
            return;
        }
        if (topic === 'tailorShowPanel') {
            opening = false;
            app.state = R.initialState();
            B.consumeAll();
            // A new open starts clean: whatever the last one left (a modal, a menu, a toast) goes, and the
            // entrance animations run once, keyed on is-open for the length of the opening sequence only.
            ui.closeModal(); ui.closeMenu(); ui.clearToast();
            document.documentElement.classList.add('is-open');
            clearTimeout(openTimer);
            openTimer = setTimeout(() => document.documentElement.classList.remove('is-open'), OPEN_SEQUENCE_MS);
            forgetEverything();   // every list starts at the top, not where the last open left it
            navigate('main', false);
            if (T.pad) T.pad.reset();   // the ring starts afresh on Outfits, never on the tab the last open left it on
            return;
        }
        // Another target shows other lists (their situations, their outfits): every page's lists start at the top.
        if (topic === 'tailorSetTarget' && value && typeof value === 'object') {
            const who = (value.isPlayer ? 'player:' : 'npc:') + (value.name || '');
            if (lastTarget !== null && who !== lastTarget) forgetEverything();
            lastTarget = who;
        }
        if (topic === 'tailorSetTarget' && value && typeof value.language === 'string' && value.language !== language) {
            language = value.language;
            T.strings.load(language).then(render);
        }
        if (topic === 'tailorSetSettings' && value && typeof value === 'object') {
            app.settings = value;
            if (typeof value.uiScale === 'number' && value.uiScale !== F.scale()) F.setScale(value.uiScale);
            document.documentElement.classList.toggle('perf', !!value.performanceMode);   // Performance mode: no animations, transitions or sparks
            if (value.fromLodestar && value.lodestarTheme) applyTheme(value.lodestarTheme, true, value.lodestarScale);
            else if (value.theme) applyTheme(value.theme, false, 0);
        }
        if (opening) return;
        const before = app.state.page + '/' + app.state.wigs;
        const result = R.onTopic(app.state, topic, value, emit, ctx);
        showResult(result);
        if (app.state.page + '/' + app.state.wigs !== before) enter();
        render();
    }

    // ── Keyboard ──────────────────────────────────────────────────────────
    const typing = () => { const a = document.activeElement; return !!a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable); };
    function matchesHotkey(e) {
        const k = app.settings && app.settings.hotkey;
        if (!k || k.enabled === false || !k.keyCode) return false;
        return e.keyCode === k.keyCode && !!e.shiftKey === !!k.shift && !!e.ctrlKey === !!k.ctrl && !!e.altKey === !!k.alt;
    }
    window.addEventListener('keydown', e => {
        if (ui.modalOpen()) return;
        if (!typing() && !e.repeat && matchesHotkey(e)) { e.preventDefault(); guardLeave(() => { R.leave(app.state, emit); emit('tailorClose'); }); return; }
        if (e.key === 'Escape' || e.keyCode === 27) { e.preventDefault(); if (ui.menuOpen()) { ui.closeMenu(); return; } if (typing()) { document.activeElement.blur(); return; } back(); return; }
        if (ui.menuOpen()) return;
        const p = current();
        if (p && p.keys && p.keys(e, app.state) === true) e.preventDefault();
    });
    // Interface scale (Heath, 2026-11-05): applied, saved as the uiScale setting, named by a toast, and the page drawn
    // again so Settings' stepper shows it. The stepper and the keys below both come here.
    function setScale(percent) {
        F.setScale(percent);
        emit('tailorSetSetting', { name: 'uiScale', value: F.scale() });
        toast(t('toast.scale', { percent: F.scale() }));
        render();
    }
    // As a browser sizes a page: Ctrl with + or =, Ctrl with -, Ctrl with 0 for 100%, on every page while Tailor is
    // open (the page has the keyboard only while it holds UI mode). The virtual keys first, since that is what the
    // host sends; the key names for other layouts. A held key steps once, so a press is one save.
    window.addEventListener('keydown', e => {
        if (!e.ctrlKey || e.altKey || e.metaKey || e.repeat || ui.modalOpen()) return;
        const code = e.keyCode;
        const step = code === 187 || code === 107 || e.key === '+' || e.key === '=' ? 1
            : code === 189 || code === 109 || e.key === '-' ? -1
            : code === 48 || code === 96 || e.key === '0' ? 0 : null;
        if (step === null) return;
        e.preventDefault();
        setScale(step === 0 ? 100 : F.scale() + step * F.SCALE_STEP);
    });

    // ── Boot ──────────────────────────────────────────────────────────────
    function boot() {
        for (const topic of B.TOPICS) B.on(topic, value => onPublish(topic, value));
        if (F.onFit) F.onFit(placeStripBar);   // the tabs move when the stage condenses
        F.apply();
        applyTheme('skyrim', false, 0.8);
        render();
        app.ready = true;
        Promise.resolve().then(flushPendingTheme);
        window.addEventListener('load', flushPendingTheme);
        if (typeof customElements !== 'undefined' && typeof customElements.whenDefined === 'function') {
            customElements.whenDefined('ls-theme-select').then(flushPendingTheme);
            customElements.whenDefined('ls-panel').then(() => { flushPendingTheme(); render(); });
        }
        if (window.__tailorMock && window.__tailorMock.onAppReady) window.__tailorMock.onAppReady();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
