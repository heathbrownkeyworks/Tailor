// Blacklist plugins (outfits) and Blacklist mods (wigs): the plugins Tailor
// scans, each hidden or shown, and Clear blacklist. Ported from Blacklist()
// in TailorScreen.cpp.
(function () {
    'use strict';
    const T = window.Tailor, ui = T.ui, app = T.app;
    const t = (key, values) => T.strings.t(key, values);
    let list = null;

    function toggle(s, plugin) {
        const blocked = !!plugin.blacklisted;
        const action = s.wigs ? (blocked ? 'wiggyUnblacklistPlugin' : 'wiggyBlacklistPlugin') : (blocked ? 'tailorUnblacklistPlugin' : 'tailorBlacklistPlugin');
        app.emit(action, { plugin: plugin.name });
    }
    function render(s, B, zones) {
        const left = zones.left;
        const rows = B.get(s.wigs ? 'wiggySetBlacklistData' : 'tailorSetBlacklistData') || [];
        left.replaceChildren(app.header(t(s.wigs ? 'title.wigBlacklist' : 'title.blacklist'), { back: true, help: s.wigs ? 'help.wigBlacklist' : 'help.blacklist' }));
        // Typing only swaps the rows, so the field keeps its focus and caret (and an IME its composition).
        left.append(ui.field({ placeholder: t('placeholder.searchPlugins'), icon: 'search', value: s.search, cls: 'f-search', oninput: v => { s.search = v; renderRows(); } }));
        const box = ui.h('div', { class: 'plugin-rows' });
        left.append(box);
        const renderRows = () => {
            const shown = rows.filter(p => !s.search || T.text.fold(p.name).includes(T.text.fold(s.search)));
            const items = shown.map(p => {
                const blocked = !!p.blacklisted;
                const count = s.wigs ? p.wigCount : p.armorCount;
                return {
                    id: p.name, name: p.name, plugin: p, cls: 'plugin' + (blocked ? ' is-blocked' : ''),
                    meta: ui.h('span', { class: blocked ? 'blocked' : '', text: blocked ? t('label.hidden') : t(s.wigs ? 'label.wigsCount' : 'label.armors', { count: count || 0 }) }),
                    actions: [ui.button({ label: t(blocked ? 'button.unblacklist' : 'button.blacklist'), tone: blocked ? 'primary' : 'danger', icon: 'ban', cls: 'sm', onClick: () => toggle(s, p) })]
                };
            });
            list = ui.list(box, items, { selectedId: s.selectedPlugin || null, emptyText: t('empty.noPluginMatch'), onSelect: item => { s.selectedPlugin = item.id; }, onOpen: item => toggle(s, item.plugin) });
        };
        renderRows();
        left.append(ui.actions(ui.button({ label: t('button.clearBlacklist'), tone: 'danger', icon: 'reset', onClick: () => app.confirm('clearBlacklist', {}, [s.wigs ? 'wiggyClearBlacklist' : 'tailorClearBlacklist']) })));
    }

    app.registerPage('blacklist', {
        layout: 'wide',
        render(s, B, zones) { zones.right.replaceChildren(); render(s, B, zones); },
        prompts(s) {
            return [
                { action: 'accept', label: t('button.blacklist') + ' / ' + t('button.unblacklist'), onClick: () => { if (list && list.selected()) list.open(list.selected()); } },
                { action: 'secondary', icon: 'reset', label: t('button.clearBlacklist'), danger: true, onClick: () => app.confirm('clearBlacklist', {}, [s.wigs ? 'wiggyClearBlacklist' : 'tailorClearBlacklist']) },
                { action: 'cancel', label: t('prompt.back'), onClick: () => app.back() }
            ];
        },
        keys(e) {
            if (!list) return false;
            const inField = document.activeElement && document.activeElement.tagName === 'INPUT';
            if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !inField && !document.activeElement.closest('.row')) { list.move(e.key === 'ArrowDown' ? 1 : -1, true); return true; }
            return false;
        }
    });
})();
