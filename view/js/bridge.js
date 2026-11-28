// The bridge between the page and the plugin: a store of the latest value of
// every topic TailorUI publishes, with a version per publish so a consumer can
// ask "changed since I last looked" (Changed() in the ImGui screen), and
// send() for the page's actions. In game the host is window.magelight; in a
// browser dev/mock.js installs a stand-in and attaches it.
// Dual-use: createStore() is exported to Node for the tests.
(function () {
    'use strict';
    // Everything TailorUI::Publish sends. tests/view/ActionContract.mjs keeps this list exact.
    const TOPICS = [
        'tailorCycleUnavailable', 'tailorSetAllCategories', 'tailorSetArmorForPlugin', 'tailorSetArmorPlugins',
        'tailorSetBlacklistData', 'tailorSetCategories', 'tailorSetCategoryOutfits', 'tailorSetCycleState',
        'tailorSetHotkeyResult',
        'tailorSetLibraryState', 'tailorSetOutfitData', 'tailorSetOutfitUsage', 'tailorSetOutfits', 'tailorSetPackArmor',
        'tailorSetPreviewOpenGeneration', 'tailorSetPreviewState', 'tailorSetSettings', 'tailorSetSituationData',
        'tailorSetTarget', 'tailorSetTransferData', 'tailorShowPanel', 'tailorTransferResult', 'toast',
        'wiggyDefaultHairResult', 'wiggySetBlacklistData', 'wiggySetCategories', 'wiggySetCycleState',
        'wiggySetHairColor', 'wiggySetModWigs', 'wiggySetTarget', 'wiggySetWigSituationData'
    ];

    function createStore() {
        const values = new Map(), versions = new Map(), consumed = new Map(), listeners = new Map(), any = [];
        return {
            publish(topic, value) {
                values.set(topic, value);
                versions.set(topic, (versions.get(topic) || 0) + 1);
                for (const fn of listeners.get(topic) || []) fn(value, topic);
                for (const fn of any) fn(topic, value);
            },
            // A late subscriber gets the latest value at once; '*' hears every publish after its own.
            on(topic, fn) {
                if (topic === '*') { any.push(fn); return; }
                if (!listeners.has(topic)) listeners.set(topic, []);
                listeners.get(topic).push(fn);
                if (values.has(topic)) fn(values.get(topic), topic);
            },
            get: topic => values.get(topic),
            has: topic => values.has(topic),
            version: topic => versions.get(topic) || 0,
            changed(topic) {
                const v = versions.get(topic) || 0;
                if ((consumed.get(topic) || 0) === v) return false;
                consumed.set(topic, v);
                return true;
            },
            consumeAll() { for (const [topic, v] of versions) consumed.set(topic, v); }
        };
    }

    function parse(raw) {
        if (typeof raw !== 'string') return raw;
        if (raw === '') return null;
        try { return JSON.parse(raw); } catch (error) { return raw; }
    }

    if (typeof module === 'object' && module.exports) { module.exports = { createStore, TOPICS, parse }; return; }

    const store = createStore();
    const bridge = Object.assign({}, store, {
        TOPICS,
        host: null,
        focused: false,
        hasHost: () => !!(bridge.host && typeof bridge.host.send === 'function'),
        attach(host) {
            bridge.host = host;
            for (const topic of TOPICS) host.on(topic, raw => store.publish(topic, parse(raw)));
            host.on('__uimode', raw => { bridge.focused = raw === '1' || raw === 1 || raw === true; });
        },
        send(name, payload) {
            if (!bridge.hasHost()) { console.warn('Tailor: no host for action ' + name); return false; }
            bridge.host.send(name, JSON.stringify(payload === undefined ? {} : payload));
            return true;
        }
    });
    (window.Tailor = window.Tailor || {}).bridge = bridge;
    if (window.magelight && typeof window.magelight.on === 'function') bridge.attach(window.magelight);
})();
