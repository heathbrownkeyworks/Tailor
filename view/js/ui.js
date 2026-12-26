// The component layer of the Nordic skin: lists with the diamond cursor,
// underline fields and selects, diamond switches, chips, text buttons, the
// prompt bar, toasts, modals, help badges. Pages build their screens from
// these and never write markup for them twice. Game names go in as text,
// never as HTML.
(function () {
    'use strict';
    const T = window.Tailor;
    const t = (key, values) => T.strings.t(key, values);
    const app = () => document.getElementById('app');

    function h(tag, attrs, ...children) {
        const el = document.createElement(tag);
        if (attrs) for (const [key, value] of Object.entries(attrs)) {
            if (value === null || value === undefined || value === false) continue;
            if (key === 'class') el.className = value;
            else if (key === 'text') el.textContent = value;
            else if (key === 'title') el.dataset.tip = value;   // the page draws its own tooltips (tooltip.js); no title reaches the host
            else if (key === 'dataset') Object.assign(el.dataset, value);
            else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2), value);
            else if (value === true) el.setAttribute(key, '');
            else el.setAttribute(key, value);
        }
        for (const child of children.flat()) {
            if (child === null || child === undefined || child === false) continue;
            el.append(child.nodeType ? child : document.createTextNode(String(child)));
        }
        if (attrs && attrs.title && !el.hasAttribute('aria-label') && !el.textContent.trim()) el.setAttribute('aria-label', attrs.title);
        return el;
    }
    // Static markup of our own only.
    function el(html) { const tpl = document.createElement('template'); tpl.innerHTML = html.trim(); return tpl.content.firstElementChild; }
    const icon = (name, cls) => T.icons.element(name, cls);
    function sound(name) { const host = window.magelight; if (host && typeof host.sound === 'function') host.sound(name); }
    // An element's box in stage pixels (the 1600x900 design space), scrolling ancestors accounted for.
    function stageRect(node) {
        const root = app();
        let x = 0, y = 0;
        for (let n = node; n && n !== root; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
        for (let p = node.parentElement; p && p !== root; p = p.parentElement) { x -= p.scrollLeft; y -= p.scrollTop; }
        return { x, y, width: node.offsetWidth, height: node.offsetHeight };
    }

    // ── Lists ────────────────────────────────────────────────────────────
    // o.right: the data-ml-id the pad's Right goes to from this row (the rack's Set outfit), where the nearest control
    // to the right would be another.
    // A row is a button; one that carries its own buttons (o.actions) is a focusable div instead,
    // since a button cannot hold buttons, and clicks on its actions never reach the row. Its data-ml-id keeps the
    // pad's selection on the same row across a render, and off a row of another page that shares the id.
    // The rack's list is Outfits' list, so its rows keep their ids and the pad's selection across the open.
    const pageKey = () => { const s = T.app && T.app.state; return s ? (s.page === 'cycle' ? 'main' : s.page) + (s.wigs ? 'w' : '') : ''; };
    function row(o) {
        const cls = 'row' + (o.empty ? ' is-empty' : '') + (o.selected ? ' is-selected' : '') + (o.open ? ' is-open' : '') + (o.magic ? ' magic' : '') + (o.actions ? ' has-actions' : '') + (o.cls ? ' ' + o.cls : '');
        const r = o.actions
            ? h('div', { class: cls, 'data-id': o.id, 'data-ml-id': 'row:' + pageKey() + ':' + o.id, 'data-ml-right': o.right, title: o.title, tabindex: '0', role: 'button' })
            : h('button', { type: 'button', class: cls, 'data-id': o.id, 'data-ml-id': 'row:' + pageKey() + ':' + o.id, 'data-ml-right': o.right, title: o.title, disabled: !!o.disabled });
        if (o.check !== undefined) r.append(h('span', { class: 'check' + (o.check ? ' on' : ''), 'aria-hidden': 'true' }, h('i')));
        // The tile: o.icon, a glyph name or a node (painted art), else o.letter in flare; o.tile 'lg' is the outfit rows' larger well.
        // o.badge: a small mark drawn before the name (the enchanted rune).
        const tileCls = 'row-icon' + (o.tile === 'lg' ? ' lg' : '');
        if (o.icon) r.append(h('span', { class: tileCls }, o.icon.nodeType ? o.icon : icon(o.icon)));
        else if (o.letter) r.append(h('span', { class: tileCls + ' is-letter' }, h('b', { text: o.letter })));
        const body = h('span', { class: 'row-body' }, h('span', { class: 'name' }, o.badge || null, o.name));
        if (o.meta) body.append(h('span', { class: 'meta' }, o.meta));
        r.append(body);
        if (o.trail) r.append(h('span', { class: 'trail' }, o.trail));
        if (o.count !== undefined) r.append(h('span', { class: 'n' }, String(o.count), o.countOf !== undefined && o.countOf !== o.count ? h('small', { text: t('label.of', { total: o.countOf }) }) : null));
        if (o.actions) {
            const stop = e => e.stopPropagation();
            r.append(h('span', { class: 'trail row-actions', onclick: stop, ondblclick: stop, onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') stop(e); } }, ...o.actions));
        }
        if (o.open) r.append(h('span', { class: 'open-mark', 'aria-hidden': 'true' }, icon('chevron')));   // the open row's chevron, last
        return r;
    }
    // Tiles (design 5.2, 5.3). A category: its situation's art for a pool, its armor type's art for an armor-type default,
    // else the first letter of its name. An outfit: the art of the first armor type it belongs to, else 'other'. Its
    // categories are names on Manage outfits, matched only to a default category whose armorType the plugin set (a custom
    // category named "heavy" gets no armor art), and the armor-type keys themselves on Export (byKey).
    const ARMOR_TYPES = ['heavy', 'light', 'clothing'];
    const tile = {
        category(c) {
            if (c.situationType) return { icon: T.icons.art(c.situationType, 24) };
            if (ARMOR_TYPES.includes(c.armorType)) return { icon: T.icons.art(c.armorType, 24) };
            return { letter: T.text.initial(c.displayName || c.name) };
        },
        outfit(o, categories, byKey) {
            const typeOf = name => byKey && ARMOR_TYPES.includes(name) ? name
                : ((categories || []).find(c => ARMOR_TYPES.includes(c.armorType) && (c.name === name || c.displayName === name)) || {}).armorType;
            const key = (Array.isArray(o.categories) ? o.categories : []).map(typeOf).find(Boolean) || 'other';
            return { icon: T.icons.art(key, 36), tile: 'lg' };
        }
    };
    // items: row options, or { section: 'label' }. o: { selectedId, onSelect, onOpen, emptyText, openId, openOnClick }.
    // openId marks the row that is open (the rack on the stand): open() does nothing to it, and Enter on it goes
    // to the page. openOnClick: a click opens the row it selects (Outfits), where a double-click opens nothing more.
    function list(container, items, o) {
        o = o || {};
        container.classList.add('list');
        container.classList.toggle('has-open', o.openId !== null && o.openId !== undefined);   // only the open row is molten there (no :has)
        container.replaceChildren();
        const rows = new Map();
        const isOpen = id => o.openId !== undefined && String(id) === String(o.openId);
        for (const item of items) {
            if (item.section) { container.append(h('div', { class: 'sub', text: item.section })); continue; }
            const r = row(Object.assign({}, item, { selected: String(item.id) === String(o.selectedId), open: isOpen(item.id) }));
            r._item = item;
            r.style.setProperty('--i', String(rows.size));   // the opening sequence staggers rows by this
            rows.set(String(item.id), r);
            container.append(r);
        }
        if (!rows.size && o.emptyText) container.append(empty(o.emptyText, o.emptyArt));
        function select(id, viaKeys) {
            if (!rows.has(String(id))) return;
            for (const [key, r] of rows) {
                const on = key === String(id);
                r.classList.toggle('is-selected', on);
                if (on) { r.scrollIntoView({ block: 'nearest' }); if (viaKeys) r.focus({ preventScroll: true }); }
            }
            const changed = String(o.selectedId) !== String(id);
            o.selectedId = rows.get(String(id))._item.id;
            if (changed) sound('focus');
            if (o.onSelect) o.onSelect(rows.get(String(id))._item);
        }
        function open(id) { const r = rows.get(String(id)); if (r && o.onOpen && !isOpen(id)) { sound('click'); o.onOpen(r._item); } }
        function move(delta, viaKeys) {
            const keys = [...rows.keys()];
            const i = keys.indexOf(String(o.selectedId));
            const next = keys[Math.min(keys.length - 1, Math.max(0, i + delta))];
            if (next !== undefined) select(next, viaKeys);
        }
        // The gap under a row (its margin) belongs to the list box, so a click there landed on nothing (the owner's fixes
        // of 2026-11-12): a click or double-click whose target is the box itself, at a point in the gap under a row, is
        // given to that row as a click on its plate would be, so every listener on the box sees the row. Bound once per
        // box, it reads the box's current rows; one below the last row's gap, or in the padding, stays a click on nothing.
        if (!container._gap) {
            container._gap = e => {
                if (e.target !== container || !container._list) return;
                const zoom = T.fit && T.fit.zoom ? T.fit.zoom() : 1;
                const px = e.clientX / zoom, py = e.clientY / zoom;
                for (const r of container._list.rows.values()) {
                    const b = stageRect(r);
                    if (!b.height || r.disabled) continue;
                    const gap = parseFloat(getComputedStyle(r).marginBottom) || 0;
                    if (px < b.x || px >= b.x + b.width || py < b.y + b.height || py >= b.y + b.height + gap) continue;
                    e.stopImmediatePropagation();
                    if (e.type === 'click' && e.detail <= 1) r.focus({ preventScroll: true });
                    r.dispatchEvent(new MouseEvent(e.type, { bubbles: true, cancelable: true, detail: e.detail, clientX: e.clientX, clientY: e.clientY, screenX: e.screenX, screenY: e.screenY, button: e.button }));
                    return;
                }
            };
            container.addEventListener('click', container._gap, true);
            container.addEventListener('dblclick', container._gap, true);
        }
        container.onclick = e => { const r = e.target.closest('.row'); if (r && !r.disabled && rows.has(r.dataset.id)) { select(r.dataset.id); if (o.openOnClick) open(r.dataset.id); } };
        container.ondblclick = e => { const r = e.target.closest('.row'); if (r && !r.disabled && !o.openOnClick) open(r.dataset.id); };
        container.onkeydown = e => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { move(e.key === 'ArrowDown' ? 1 : -1, true); e.preventDefault(); }
            else if (e.key === 'Enter' && e.target.closest('.row') && !isOpen(o.selectedId)) { open(o.selectedId); e.preventDefault(); e.stopPropagation(); }
        };
        container.onfocusin = e => { const r = e.target.closest('.row'); if (r && rows.has(r.dataset.id) && r.dataset.id !== String(o.selectedId)) select(r.dataset.id); };
        const api = { rows, select, open, move, isOpen, selected: () => o.selectedId, count: () => rows.size };
        container._list = api;   // the pad reaches the list through its container (pad.js: A opens the selected row)
        return api;
    }

    // ── Fields ───────────────────────────────────────────────────────────
    function field(o) {
        const input = h('input', { type: o.type || 'text', placeholder: o.placeholder || '', value: o.value || '', spellcheck: 'false', autocomplete: 'off', 'aria-label': o.placeholder || o.label || null });
        if (o.oninput) input.addEventListener('input', () => o.oninput(input.value));
        if (o.onchange) input.addEventListener('change', () => o.onchange(input.value));
        const label = h('label', { class: 'field' + (o.cls ? ' ' + o.cls : '') }, o.icon ? icon(o.icon) : null, input);
        label.input = input;
        return label;
    }
    function nameField(o) {
        const f = field(o);
        let cut = '', full = '';
        f.setName = name => { full = name || ''; cut = T.text.cutName(full); f.input.value = cut; if (cut === full) { cut = ''; full = ''; } };
        f.effectiveName = () => T.text.effectiveName(f.input.value, full, cut);
        if (o.value) f.setName(o.value);
        return f;
    }
    function numberField(o) {
        const clamp = v => Math.min(o.max, Math.max(o.min, Math.round(Number(v)) || 0));
        const f = field({ type: 'text', value: String(o.value === undefined ? o.min : o.value), cls: 'num', label: o.label,
            oninput: v => { if (o.oninput && v !== '' && !isNaN(Number(v))) o.oninput(clamp(v)); },
            onchange: v => { f.input.value = String(clamp(v)); if (o.onchange) o.onchange(clamp(v)); } });
        f.input.inputMode = 'numeric';
        f.input.dataset.min = String(o.min); f.input.dataset.max = String(o.max);   // the pad steps it within these (pad.js)
        f.set = n => { f.input.value = String(n); };
        return f;
    }

    // ── Selects ──────────────────────────────────────────────────────────
    let openMenu = null;
    function outside(e) { if (openMenu && !openMenu.menu.contains(e.target) && !openMenu.trigger.contains(e.target)) closeMenu(); }
    function closeMenu() {
        if (!openMenu) return;
        const { menu, trigger, leave, returnId } = openMenu;
        openMenu = null;
        if (leave) leave();   // the menu's pad scope goes with it; the page gets its selection back
        menu.remove();
        trigger.setAttribute('aria-expanded', 'false');
        document.removeEventListener('mousedown', outside, true);
        if (trigger.isConnected) trigger.focus({ preventScroll: true });
        else if (openMenu === null && returnId && T.app && T.app.restoreFocus) T.app.restoreFocus(returnId);   // a render rebuilt the trigger
    }
    // o: { label, options | () => options, search, multi, onChange(value, selected), disabled, tint, cls, width, mlId }
    // mlId (here, on a button and on a switch): a data-ml-id unique on the page, so the pad's ring finds the control
    // again when a render rebuilds it.
    // option: { value, label, selected, disabled, tint }
    function select(o) {
        const label = h('span', { class: 'select-label', text: o.label });
        const trigger = h('button', { type: 'button', class: 'select' + (o.cls ? ' ' + o.cls : '') + (o.tint ? ' tint-' + o.tint : ''), 'aria-haspopup': 'listbox', 'aria-expanded': 'false', disabled: !!o.disabled, title: o.title, 'data-ml-id': o.mlId }, label, icon('chevronDown', 'i chev'));
        trigger.setLabel = text => { label.textContent = text; };
        function open() {
            if (openMenu && openMenu.trigger === trigger) return;
            closeMenu();
            const options = typeof o.options === 'function' ? o.options() : o.options;
            const menu = h('div', { class: 'select-menu', role: 'listbox' });
            const body = h('div', { class: 'select-body' });
            let filter = o.searchValue || '';
            function render(opening) {
                body.replaceChildren();
                const shown = options.filter(opt => !filter || T.text.fold(opt.label).includes(T.text.fold(filter)));
                shown.forEach((opt, i) => {
                    const b = h('button', { type: 'button', class: 'option' + (opt.selected ? ' is-selected' : '') + (opt.tint ? ' tint-' + opt.tint : '') + (opening ? ' is-entering' : ''), role: 'option', 'aria-selected': opt.selected ? 'true' : 'false', disabled: !!opt.disabled, 'data-ml-id': 'opt:' + String(opt.value) },
                        h('span', { class: 'mark' }, h('i')), h('span', { class: 'label', text: opt.label }), opt.selected ? icon('check', 'i check') : null);
                    if (opening) b.style.setProperty('--i', String(Math.min(i, 12)));   // the menu's items arrive 24 ms apart when it opens; a redraw shows them at once
                    b.addEventListener('click', () => {
                        sound('click');
                        if (o.multi) { opt.selected = !opt.selected; o.onChange(opt.value, opt.selected); render(); }
                        else { closeMenu(); o.onChange(opt.value); }
                    });
                    body.append(b);
                });
                if (!shown.length) body.append(h('p', { class: 'empty', text: t('empty.noOptions') }));
            }
            let searchInput = null;
            if (o.search) {
                searchInput = h('input', { type: 'text', class: 'select-search', placeholder: o.search, value: filter, spellcheck: 'false', 'aria-label': o.search });
                searchInput.addEventListener('input', () => { filter = searchInput.value; render(); });
                menu.append(h('label', { class: 'field menu-field' }, icon('search'), searchInput));
            }
            menu.append(body);
            render(true);
            // Placed under the trigger in stage pixels; placed again whenever the stage refits. As wide as its widest
            // option, so every name reads whole (Heath, 2026-11-05), never narrower than the trigger or the page's
            // width, and never past the stage: a menu that would cross the right edge moves left instead.
            const place = () => {
                const r = stageRect(trigger);
                const stageW = app().clientWidth, stageH = app().clientHeight;
                menu.style.width = 'auto';   // shrink-to-fit: the widest option, with the scrollbar's room when the body scrolls
                const natural = menu.offsetWidth + (body.scrollHeight > body.clientHeight ? 8 : 0);
                const width = Math.min(Math.max(r.width, o.width || 0, natural), stageW - 16);
                menu.style.width = width + 'px';
                menu.style.left = Math.max(8, Math.min(r.x, stageW - 8 - width)) + 'px';
                menu.style.top = (r.y + r.height + 4) + 'px';
                if (r.y + r.height + 4 + menu.offsetHeight > stageH - 8) menu.style.top = Math.max(8, r.y - menu.offsetHeight - 4) + 'px';
            };
            app().append(menu);
            place();
            openMenu = { menu, trigger, place, leave: null, returnId: T.app && T.app.focusIdentity ? T.app.focusIdentity(trigger) : null };
            trigger.setAttribute('aria-expanded', 'true');
            document.addEventListener('mousedown', outside, true);
            menu.addEventListener('keydown', e => {
                const opts = [...body.querySelectorAll('.option:not(:disabled)')];
                const i = opts.indexOf(document.activeElement);
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { const next = opts[Math.min(opts.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1)))]; if (next) next.focus(); e.preventDefault(); }
                else if (e.key === 'Escape' || (e.key === 'Tab' && !o.multi)) { closeMenu(); e.stopPropagation(); e.preventDefault(); }
            });
            const first = searchInput || body.querySelector('.option.is-selected') || body.querySelector('.option');
            if (first) first.focus();
            // The menu takes the pad while it is open, attached after the keyboard's focus so the ring lands on the
            // chosen option, not on the search field (which needs a keyboard).
            openMenu.leave = T.pad ? T.pad.scope(menu, { initialFocus: () => body.querySelector('.option.is-selected') || body.querySelector('.option'), onBack: closeMenu }) : null;
        }
        trigger.addEventListener('click', () => { if (openMenu && openMenu.trigger === trigger) closeMenu(); else open(); });
        trigger.open = open;
        return trigger;
    }

    // ── Panels ───────────────────────────────────────────────────────────
    // Keeps one persistent <ls-panel> inside a work zone and returns its body.
    // Falls back to the host element before lodestar-ui.js upgrades the custom element.
    function panelBody(zone) {
        let panel = zone.querySelector(':scope > ls-panel');
        if (!panel) {
            panel = document.createElement('ls-panel');
            panel.className = 'tl-panel';
            panel.setAttribute('tone', 'plate');
            panel.setAttribute('lift', 'false');
            panel.setAttribute('flush', '');
            zone.replaceChildren(panel);
        }
        return panel.body || panel;
    }

    // ── Small things ─────────────────────────────────────────────────────
    function switchDiamond(o) {
        const sw = document.createElement('ls-toggle');
        const on = !!o.on;
        sw.className = 'tl-toggle' + (on ? ' on' : '') + (o.cls ? ' ' + o.cls : '');
        sw.checked = on;
        if (on) sw.setAttribute('checked', '');
        sw.disabled = !!o.disabled;
        sw.label = o.label || '';
        sw.setAttribute('aria-checked', on ? 'true' : 'false');
        sw.dataset.checked = on ? 'true' : 'false';
        if (o.title) sw.dataset.tip = o.title;
        if (o.mlId) sw.setAttribute('data-ml-id', o.mlId);
        sw.set = v => {
            const next = !!v;
            sw.checked = next;
            if (next) sw.setAttribute('checked', ''); else sw.removeAttribute('checked');
            sw.classList.toggle('on', next);
            sw.setAttribute('aria-checked', next ? 'true' : 'false');
            sw.dataset.checked = next ? 'true' : 'false';
        };
        sw.click = function () {
            const inner = sw.querySelector('[role="switch"]');
            if (inner) inner.click();
            else HTMLElement.prototype.click.call(sw);
        };
        sw.focus = function (opts) {
            const inner = sw.querySelector('[role="switch"]');
            if (inner) inner.focus(opts);
            else HTMLElement.prototype.focus.call(sw, opts);
        };
        sw.addEventListener('change', e => {
            sound('click');
            const v = !!(e.detail && e.detail.checked);
            sw.classList.toggle('on', v);
            sw.setAttribute('aria-checked', v ? 'true' : 'false');
            sw.dataset.checked = v ? 'true' : 'false';
            if (o.onToggle) o.onToggle(v);
        });
        return sw;
    }
    const chip = (text, tint) => h('span', { class: 'chip' + (tint ? ' tint-' + tint : ''), text });
    function sexTag(sex) { return sex === 1 ? chip(t('option.female'), 'rose') : sex === 0 ? chip(t('option.male'), 'steel') : null; }
    const rating = n => n > 0 ? h('span', { class: 'rating' }, icon('shield'), String(n)) : null;   // the shield, then the number (design 5.4)
    function button(o) {
        // o.icon: a glyph name, or a node (painted art) drawn in its place. An empty label leaves no span, so
        // an icon-only button centres its glyph with no flex gap beside it.
        const b = h('button', { type: 'button', class: 'btn tone-' + (o.tone || 'neutral') + (o.cls ? ' ' + o.cls : ''), disabled: !!o.disabled, title: o.title, id: o.id, 'data-action': o.action, 'data-ml-id': o.mlId },
            o.icon ? (o.icon.nodeType ? o.icon : icon(o.icon)) : null, o.label ? h('span', { class: 'label', text: o.label }) : null);
        if (o.onClick) b.addEventListener('click', e => { sound('click'); o.onClick(e); });
        b.setLabel = s => { const label = b.querySelector('.label'); if (label) label.textContent = s; };
        b.enable = on => { b.disabled = !on; };
        return b;
    }
    const actions = (...buttons) => h('div', { class: 'actions' }, ...buttons);
    // The brand line's hint: the chord the plugin sends (tailorSetSettings.hotkey, the INI's keys, so an INI that still
    // says Shift+Z reads so), else Escape, which always closes from Outfits.
    function closesText() {
        const settings = T.bridge && T.bridge.get ? T.bridge.get('tailorSetSettings') : null;
        const chord = T.text.hotkeyLabel(settings && settings.hotkey);
        return chord ? t('brand.closes', { chord }) : t('brand.closesEscape');
    }
    // The last prompt a click pressed (its action and label: Cancel and Close share the cancel action). The bar is
    // rebuilt after a press, so the second click of a double-click lands on whatever prompt is under the pointer
    // then; it counts only on the prompt the first pressed (the rack's step prompt, clicked quickly, still steps).
    // Keyboard and pad presses (detail 0) always count.
    let lastPrompt = null;
    // items: { glyph: 'A' | ['LB','RB'], icon (a glyph name, drawn only when no key cap shows), label, onClick, danger, disabled }
    function prompts(items, o) {
        const bar = document.getElementById('prompts');
        bar.replaceChildren(h('i', { class: 'prompts-pip', 'aria-hidden': 'true' }));
        for (const p of items) {
            if (!p) continue;
            const glyphs = [].concat(p.glyph).filter(g => g !== null && g !== undefined && g !== '');
            const b = h('button', { type: 'button', class: 'prompt' + (p.danger ? ' is-danger' : '') + (glyphs.length || p.icon ? '' : ' no-key') + (p.onClick ? '' : ' legend'), disabled: !!p.disabled, 'data-action': p.action },
                ...(!glyphs.length && p.icon ? [icon(p.icon)] : []), ...glyphs.map(g => h('span', { class: 'key' + (String(g).length > 1 ? ' wide' : ''), text: g })), h('span', { class: 'plabel', text: p.label }));
            const identity = (p.action || '') + '|' + p.label;
            if (p.onClick) b.addEventListener('click', e => { if (e.detail > 1 && identity !== lastPrompt) return; lastPrompt = identity; sound('click'); p.onClick(); });
            bar.append(b);
        }
        if (!o || o.brand !== false) bar.append(h('span', { class: 'brand' }, T.icons.art('brand', 28), t('brand.name'), h('small', { text: closesText() })));
    }
    let toastTimer = null;
    function toast(text, kind, o) {
        const box = document.getElementById('toasts');
        box.replaceChildren();
        const el = h('div', { class: 'toast' + (kind === 'danger' ? ' is-danger' : '') },
            h('i', { class: 'tl-toast-mark', 'aria-hidden': 'true' }),
            h('span', { class: 'tl-toast-text', text }));
        box.append(el);
        requestAnimationFrame(() => el.classList.add('show'));
        clearTimeout(toastTimer);
        if (o && o.sticky) return;
        const life = Math.min(9000, 2200 + text.length * 40);
        toastTimer = setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 260); }, life);
    }

    // ── Modals ───────────────────────────────────────────────────────────
    // The open modal's close, so a new open (tailorShowPanel) can dismiss whatever the last one left.
    let activeClose = null;
    const closeModal = () => { if (activeClose) activeClose(null); };
    function clearToast() { clearTimeout(toastTimer); document.getElementById('toasts').replaceChildren(); }
    function openModal(build) {
        closeMenu();
        closeModal();
        const host = document.getElementById('modal');
        host.replaceChildren();
        host.hidden = false;
        document.documentElement.classList.add('modal-open');
        return new Promise(resolve => {
            const returnFocus = document.activeElement;
            // A render while the dialog is open can rebuild the control that opened it: focus goes back to its rebuilt
            // self, found by its identity (app.js).
            const returnId = T.app && T.app.focusIdentity ? T.app.focusIdentity(returnFocus) : null;
            let done = false, leaveNav = null;
            const close = value => {
                if (done) return; done = true;
                if (activeClose === close) activeClose = null;
                if (leaveNav) leaveNav();   // the dialog's pad scope goes with it; the page gets its selection back
                host.hidden = true; host.replaceChildren();
                document.documentElement.classList.remove('modal-open');
                document.removeEventListener('keydown', trap, true);
                if (returnFocus && document.contains(returnFocus)) returnFocus.focus({ preventScroll: true });
                else if (returnId) T.app.restoreFocus(returnId);
                resolve(value);
            };
            const { card: built, initialFocus } = build(close);
            activeClose = close;
            host.append(built);
            const cardOf = () => built.matches && built.matches('ls-dialog') ? (built.querySelector('[role="dialog"]') || built) : built;
            // Attach the pad scope at once so B/Escape always close immediately; move focus once Svelte mounts <ls-dialog>.
            leaveNav = T.pad ? T.pad.scope(built, { initialFocus: () => (initialFocus && initialFocus.isConnected ? initialFocus : cardOf().querySelector('button')), onBack: () => close(null) }) : null;
            const trap = e => {
                if (e.key === 'Tab') {
                    const card = cardOf();
                    const f = [...card.querySelectorAll('button:not(:disabled), input:not(:disabled)')];
                    if (!f.length) return;
                    const i = f.indexOf(document.activeElement);
                    const next = e.shiftKey ? (i <= 0 ? f[f.length - 1] : f[i - 1]) : (i >= f.length - 1 ? f[0] : f[i + 1]);
                    next.focus(); e.preventDefault();
                } else if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(null); }
            };
            document.addEventListener('keydown', trap, true);
            const focusFirst = () => {
                if (done) return;
                const first = (initialFocus && initialFocus.isConnected ? initialFocus : cardOf().querySelector('button'));
                if (first && first.isConnected) first.focus();
            };
            if (initialFocus && initialFocus.isConnected) focusFirst();
            else Promise.resolve().then(() => Promise.resolve().then(focusFirst));
        });
    }
    function makeDialog(o) {
        const dialog = document.createElement('ls-dialog');
        dialog.className = 'tl-dialog';
        dialog.setAttribute('open', '');
        dialog.open = true;
        dialog.setAttribute('buttons', '[]');
        dialog.buttons = [];
        const width = o.width || 500;
        dialog.setAttribute('width', String(width));
        dialog.width = width;
        if (o.title) { dialog.setAttribute('heading', o.title); dialog.heading = o.title; }
        if (o.eyebrow) { dialog.setAttribute('kicker', o.eyebrow); dialog.kicker = o.eyebrow; }
        return dialog;
    }
    // o: { eyebrow, title, message, accept, cancel (its label; Cancel by default), danger (default true) } → Promise<boolean>
    function confirm(o) {
        return openModal(close => {
            const danger = o.danger !== false;
            // A destructive confirm is a coral outline; a committing one carries the copper gradient.
            const accept = button({ label: o.accept || t('button.confirm'), tone: danger ? 'danger-outline' : 'gradient', onClick: () => close(true) });
            const cancel = button({ label: o.cancel || t('button.cancel'), onClick: () => close(false) });
            const dialog = makeDialog({ eyebrow: o.eyebrow || t('confirm.eyebrow'), title: o.title, width: 500 });
            if (danger) dialog.classList.add('is-danger');
            const body = dialog.body || dialog;
            if (o.message) body.append(h('p', { class: 'tl-dialog-msg', text: o.message }));
            const btns = actions(accept, cancel);
            btns.classList.add('tl-dialog-actions');
            body.append(btns);
            return { card: dialog, initialFocus: cancel };
        });
    }
    // o: { eyebrow, title, message, placeholder, value, validate(value) → error | '', accept } → Promise<string | null>
    function prompt(o) {
        return openModal(close => {
            const error = h('p', { class: 'error tl-dialog-error', hidden: true });
            const input = h('input', { type: 'text', value: o.value || '', placeholder: o.placeholder || '', spellcheck: 'false', autocomplete: 'off', 'aria-label': o.title });
            let touched = false;
            const accept = button({ label: o.accept || t('button.save'), tone: 'gradient', onClick: submit });
            function check(show) {
                const problem = o.validate ? o.validate(input.value) : '';
                error.textContent = problem; error.hidden = !(problem && show);
                accept.disabled = T.text.blank(input.value) || (!!problem && touched);
                return !problem;
            }
            function submit() { touched = true; if (check(true)) close(input.value); }
            input.addEventListener('input', () => { touched = true; check(true); });
            input.addEventListener('keydown', e => { if (e.key === 'Enter') { submit(); e.preventDefault(); } });
            const dialog = makeDialog({ eyebrow: o.eyebrow || '', title: o.title, width: 520 });
            const body = dialog.body || dialog;
            if (o.message) body.append(h('p', { class: 'tl-dialog-msg', text: o.message }));
            const btns = actions(accept, button({ label: t('button.cancel'), onClick: () => close(null) }));
            btns.classList.add('tl-dialog-actions');
            body.append(h('label', { class: 'field tl-dialog-field' }, input), error, btns);
            check(false);
            return { card: dialog, initialFocus: input };
        });
    }
    const modalOpen = () => !document.getElementById('modal').hidden;

    const help = text => h('button', { type: 'button', class: 'help', title: text, 'aria-label': t('button.help'), text: '?' });
    // The card's header bar: the target's art and the name, which has the whole row (the sex is the card's first
    // fact and the target switch is in the strip; Heath, 2026-11-04). o: { name, art }
    const nameplate = o => h('div', { class: 'nameplate' },
        h('i', { class: 'tl-pip', 'aria-hidden': 'true' }),
        h('div', { class: 'nameplate-row' }, o.art || null, h('span', { class: 'name', text: o.name, title: o.name })));
    // The card's name is 30 px when its row has the room and smaller, down to 16 px, when it does not, so a long name
    // shrinks before the ellipsis cuts it. app.render runs this after each page renders; every fit runs it again,
    // since the room changes with the stage.
    const NAME_MAX = 30, NAME_MIN = 16;
    function fitNames() {
        for (const name of document.querySelectorAll('.nameplate .name')) {
            name.style.fontSize = '';
            if (!name.clientWidth) continue;
            let size = NAME_MAX;
            while (name.scrollWidth > name.clientWidth && size > NAME_MIN) name.style.fontSize = (--size) + 'px';
        }
    }
    // A one-shot motion that began at `at` (performance.now()) and lasts `ms`, on an element a render has just built:
    // inside that time the element takes the class with a negative delay, so a rebuilt element carries the motion on
    // where the last one was, never from the start; after it, or before it (a stamp from a clock that has since gone
    // back), nothing (design 6: motion on a change, not a render). RISE_MS is the card's and the rack's rise.
    const RISE_MS = 360;   // components.css: .card.enter
    function hold(el, cls, at, ms) {
        const elapsed = performance.now() - at;
        if (!(elapsed >= 0 && elapsed < ms)) return;
        el.classList.add(cls);
        if (elapsed > 0) el.style.animationDelay = -Math.round(elapsed) + 'ms';
    }
    const sub = text => h('div', { class: 'sub', text });
    const eyebrow = (text, meta) => h('div', { class: 'eyebrow-line' }, h('i', { class: 'tl-pip', 'aria-hidden': 'true' }), h('span', { class: 'eyebrow', text }), meta ? h('span', { class: 'meta', text: meta }) : null);
    // An empty state: the text, with its painted illustration above it when the page has one.
    const empty = (text, artKey) => artKey
        ? h('div', { class: 'empty-state' }, T.icons.empty(artKey), h('p', { class: 'empty', text }))
        : h('p', { class: 'empty', text });

    if (T.fit && T.fit.onFit) T.fit.onFit(() => { if (openMenu) openMenu.place(); fitNames(); });
    // A name fitted in the fallback font is measured again once Sofia Sans Semi Condensed has loaded (where the engine reports it).
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', fitNames);

    // Keyboard use shows focus rings; a click hides them.
    window.addEventListener('keydown', e => { if (['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', ' '].includes(e.key)) document.documentElement.classList.add('keyboard-nav'); }, true);
    document.addEventListener('mousedown', () => document.documentElement.classList.remove('keyboard-nav'), true);

    T.ui = { h, el, icon, sound, stageRect, panelBody, row, list, tile, field, nameField, numberField, select, closeMenu, menuOpen: () => !!openMenu,
        switchDiamond, chip, sexTag, rating, button, actions, prompts, toast, clearToast, confirm, prompt, modalOpen, closeModal, help, nameplate, fitNames, hold, RISE_MS, sub, eyebrow, empty };
})();
