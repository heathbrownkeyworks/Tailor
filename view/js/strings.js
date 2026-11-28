// The strings table. Every visible string comes through t(key, values); the
// tables are globals from strings/<lang>.js (a page cannot fetch its own files
// under Ultralight's CSP), English the fallback for any key a language lacks.
// Dual-use: Node loads strings/en.json directly for the tests.
(function () {
    'use strict';
    let table = {}, fallback = {}, lang = 'en';
    const missing = new Set();

    function format(text, values) {
        if (!values) return text;
        return text.replace(/\{(\w+)\}/g, (whole, key) => key in values ? String(values[key]) : whole);
    }
    function t(key, values) {
        const text = key in table ? table[key] : key in fallback ? fallback[key] : null;
        if (text === null) { missing.add(key); return key; }
        return format(text, values);
    }
    function use(json, tag) { table = json; fallback = fallback && Object.keys(fallback).length ? fallback : json; lang = tag; }
    // The game's language arrives as a BCP 47 tag; a table for the tag, else its language part, else English.
    function load(tag) {
        if (typeof window === 'undefined') return Promise.resolve();
        const tables = window.__tailorStrings || {};
        fallback = tables.en || {};
        const full = String(tag || 'en'), short = full.toLowerCase().split('-')[0];
        table = tables[full] || tables[short] || fallback;
        lang = tables[full] ? full : tables[short] ? short : 'en';
        document.documentElement.lang = full;
        return Promise.resolve();
    }

    const api = { t, load, use, format, missing: () => [...missing], lang: () => lang, table: () => table };
    if (typeof module === 'object' && module.exports) {
        const fs = require('fs'), path = require('path');
        api.use(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'strings', 'en.json'), 'utf8')), 'en');
        module.exports = api;
    } else {
        (window.Tailor = window.Tailor || {}).strings = api;
        // English at once, so t() reads before the plugin's language arrives.
        api.load(document.documentElement.lang || 'en');
    }
})();
