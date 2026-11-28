// The icons. Two kinds: the painted set (view/icons/<key>-<size>.png, cut from
// the masters by tools/view-icons/sizes.py, which also writes the ART table
// below), served by art() and empty(); and the inline SVG glyphs for controls
// (search, plus, x, chevrons, check, back, help, reset, rotate, swap, the
// outfit tools, the row actions and the rating's shield), tinted through currentColor. The glyphs are Lucide's (1.7.0,
// ISC, licenses/Lucide-ISC.txt) under the page's own names, on Lucide's 24 grid
// with its 2-unit stroke: to add one, copy the icon's nodes from the lucide
// package. Dual-use: Node gets ART, slotKey and the glyph strings for
// tests/view/Icons.mjs.
(function () {
    'use strict';
    // name: the Lucide icon
    const paths = {
        x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', // x
        plus: '<path d="M5 12h14"/><path d="M12 5v14"/>', // plus
        minus: '<path d="M5 12h14"/>', // minus
        check: '<path d="M20 6 9 17l-5-5"/>', // check
        search: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>', // search
        chevron: '<path d="m9 18 6-6-6-6"/>', // chevron-right
        chevronDown: '<path d="m6 9 6 6 6-6"/>', // chevron-down
        chevronLeft: '<path d="m15 18-6-6 6-6"/>', // chevron-left
        back: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', // arrow-left
        help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>', // circle-question-mark
        reset: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>', // rotate-ccw
        rotateL: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>', // rotate-ccw
        rotateR: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>', // rotate-cw
        swap: '<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>', // arrow-left-right
        shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>', // shield
        pencil: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>', // pencil
        copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>', // copy
        trash: '<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>', // trash-2
        ban: '<circle cx="12" cy="12" r="10"/><path d="M4.929 4.929 19.07 19.071"/>', // ban
        upload: '<path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>', // upload
        grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>', // layout-grid
        layers: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>', // layers
        palette: '<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/>' // palette
    };
    // The painted keys and the CSS sizes each is cut at. Written by tools/view-icons/sizes.py; never by hand.
    /* ART:begin */
    const ART = {
        "outfits": [48],
        "library": [48],
        "situations": [48],
        "export": [48],
        "import": [48],
        "wigs": [48],
        "haircolor": [48],
        "addwigs": [48],
        "settings": [48],
        "adventuring": [56, 36, 24],
        "town": [56, 36, 24],
        "home": [56, 36, 24],
        "sleep": [56, 36, 24],
        "swimming": [56, 36, 24],
        "warm": [56, 36, 24],
        "heavy": [36, 24],
        "light": [36, 24],
        "clothing": [36, 24],
        "body": [36],
        "head": [36],
        "hair": [36],
        "hands": [36],
        "forearms": [36],
        "feet": [36],
        "calves": [36],
        "shield": [36],
        "amulet": [36],
        "ring": [36],
        "circlet": [36],
        "ears": [36],
        "tail": [36],
        "other": [36],
        "enchanted": [20],
        "player": [48, 28, 24],
        "npc": [48, 28, 24],
        "random": [20],
        "brand": [28],
        "empty-outfits": [220],
        "empty-wigs": [220],
        "empty-import": [220],
        "empty-target": [220],
        "empty-preview": [220],
    };
    /* ART:end */
    // The plugin's slot names (GetArmorSlotName in TailorUI.cpp) to the art that stands for them.
    const SLOTS = { Body: 'body', Head: 'head', Hair: 'hair', 'Long Hair': 'hair', Hands: 'hands', Forearms: 'forearms', Feet: 'feet', Calves: 'calves', Shield: 'shield', Amulet: 'amulet', Ring: 'ring', Circlet: 'circlet', Ears: 'ears', Tail: 'tail' };
    const slotKey = name => SLOTS[name] || 'other';

    function svg(name, cls) {
        return '<svg class="' + (cls || 'i') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || '') + '</svg>';
    }
    function element(name, cls) {
        const wrap = document.createElement('span');
        wrap.innerHTML = svg(name, cls);
        return wrap.firstElementChild;
    }
    // A painted icon at one of its cut sizes. The text beside it carries the meaning; alt stays empty.
    function image(src, width, height, cls) {
        const img = document.createElement('img');
        img.className = cls; img.src = src; img.width = width; img.height = height; img.alt = ''; img.draggable = false;
        return img;
    }
    const art = (key, size) => image('icons/' + key + '-' + size + '.png', size, size, 'art art-' + size);
    const empty = key => image('icons/empty/' + key + '.png', 220, 220, 'art art-empty');

    const api = { svg, element, names: () => Object.keys(paths), art, empty, slotKey, ART };
    if (typeof module === 'object' && module.exports) module.exports = api;
    else (window.Tailor = window.Tailor || {}).icons = api;
})();
