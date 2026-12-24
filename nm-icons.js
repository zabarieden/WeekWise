// 🎨 NOT10 Nourish+ - drawn icons instead of emoji (pick 12ב of 2026-12-18: "pastel glass", one style for all of Nourish+).
// Every emoji that appears on a Nourish+ screen (the screens, its sheets and windows) is swapped for a drawn icon in the
// same place: a soft lavender-pink glass fill, a light outline and a tiny sparkle. On a light surface (dark text) the
// outline is deeper so it stays clear. Emoji without a drawing stay as they are. Texts, translations and data keep
// their emoji - only what is shown changes, so all 33 languages get the icons with no text change.
// ⏰ is not here on purpose: the whole app already draws it as the purple ringing clock (i18n.js CLOCK_SVG, her request).
// A new emoji on a Nourish+ screen → add its drawing here (24×24 grid: [glass shape, outline details]).

const NMI_N = v => +v.toFixed(2);
// circle, ellipse, rounded rectangle, star, gear, flower petals - as path data
const NMI_C = (x, y, r) => `M${NMI_N(x + r)} ${y}a${r} ${r} 0 1 1-${NMI_N(2 * r)} 0 ${r} ${r} 0 0 1 ${NMI_N(2 * r)} 0z`;
const NMI_E = (x, y, rx, ry) => `M${NMI_N(x + rx)} ${y}a${rx} ${ry} 0 1 1-${NMI_N(2 * rx)} 0 ${rx} ${ry} 0 0 1 ${NMI_N(2 * rx)} 0z`;
const NMI_R = (x, y, w, h, r) => `M${NMI_N(x + r)} ${y}h${NMI_N(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${NMI_N(h - 2 * r)}a${r} ${r} 0 0 1-${r} ${r}h-${NMI_N(w - 2 * r)}a${r} ${r} 0 0 1-${r}-${r}v-${NMI_N(h - 2 * r)}a${r} ${r} 0 0 1 ${r}-${r}z`;
function NMI_ST(cx, cy, R, r, n = 5) {
    let d = '';
    for (let i = 0; i < n * 2; i++) { const a = (-90 + i * 180 / n) * Math.PI / 180, rr = i % 2 ? r : R; d += `${i ? 'L' : 'M'}${NMI_N(cx + rr * Math.cos(a))} ${NMI_N(cy + rr * Math.sin(a))}`; }
    return d + 'z';
}
function NMI_GEAR(cx, cy, R, r, n) {
    let d = ''; const step = 360 / n;
    for (let i = 0; i < n; i++) {
        [[-0.2, r], [-0.1, R], [0.1, R], [0.2, r]].forEach(([k, rr], j) => {
            const a = (i * step + k * step - 90) * Math.PI / 180;
            d += `${i || j ? 'L' : 'M'}${NMI_N(cx + rr * Math.cos(a))} ${NMI_N(cy + rr * Math.sin(a))}`;
        });
    }
    return d + 'z';
}
const NMI_PET = (cx, cy, dist, r, n) => Array.from({ length: n }, (_, i) => { const a = (-90 + i * 360 / n) * Math.PI / 180; return NMI_C(NMI_N(cx + dist * Math.cos(a)), NMI_N(cy + dist * Math.sin(a)), r); }).join('');
// 4-point sparkle
const NMI_SPARK = (x, y, r) => `M${x} ${NMI_N(y - r)}Q${NMI_N(x + r * .18)} ${NMI_N(y - r * .18)} ${NMI_N(x + r)} ${y}Q${NMI_N(x + r * .18)} ${NMI_N(y + r * .18)} ${x} ${NMI_N(y + r)}Q${NMI_N(x - r * .18)} ${NMI_N(y + r * .18)} ${NMI_N(x - r)} ${y}Q${NMI_N(x - r * .18)} ${NMI_N(y - r * .18)} ${x} ${NMI_N(y - r)}z`;

const NMI_HEART = 'M12 20.5s-8-4.7-8-10.5A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 8 2.6c0 5.8-8 10.5-8 10.5z';
const NMI_HAND = 'M6.5 13V7a1.5 1.5 0 0 1 3 0v4.5-6a1.5 1.5 0 0 1 3 0v6-5a1.5 1.5 0 0 1 3 0v5.5-3a1.5 1.5 0 0 1 3 0V15a6.5 6.5 0 0 1-6.5 6.5h-.5c-2.5 0-4-1-5.5-3L3.6 15a1.5 1.5 0 0 1 2.4-1.8z';
const NMI_FACE = NMI_C(12, 12, 9);
const NMI_EYES = NMI_C(9, 10, 0.9) + NMI_C(15, 10, 0.9);
const NMI_EYES_SHUT = 'M7.5 10.5c.8.7 2 .7 2.8 0M13.7 10.5c.8.7 2 .7 2.8 0';
const NMI_EYES_SQZ = 'M7.5 9l2 1.2-2 1.2M16.5 9l-2 1.2 2 1.2';
const NMI_NOTE = NMI_R(5, 3, 13.5, 18, 2);

// emoji (without the U+FE0F variation mark) → [glass shape, outline details]
const NMI_ICONS = {
    // food & drinks
    '🍽': [NMI_C(12, 12, 5.2), 'M3.5 4v4.5a1.5 1.5 0 0 0 3 0V4M5 9.8V20M20.5 20V4c-1.5 1.2-2.2 3.2-2.2 5.5 0 1.2.7 1.8 2.2 1.8M14.6 12a2.6 2.6 0 0 1-2.6 2.6'],
    '☕': ['M4.5 9h11v4.5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z', 'M15.5 10.5h1.5a2.6 2.6 0 0 1 0 5.2h-1.8M8 2.8c-1 1.2 1 2.4 0 3.6M12 2.8c-1 1.2 1 2.4 0 3.6M5 21h11'],
    '🍵': ['M4.5 10h15l-1 6.5a4 4 0 0 1-4 3.5h-5a4 4 0 0 1-4-3.5z', 'M9 3.5c-.8 1 .8 2 0 3M13.5 3.5c-.8 1 .8 2 0 3M10 15.5c.5-2 2.8-3.2 4.5-2.2-.5 2-2.8 3.2-4.5 2.2z'],
    '🥤': ['M6.5 8h11l-1.4 12a1.6 1.6 0 0 1-1.6 1.4H9.5A1.6 1.6 0 0 1 7.9 20z', 'M5 8h14M12.5 8l1.8-5.5h3M7.2 13h9.6'],
    '🥛': ['M7 3h10l-1.3 17a1.6 1.6 0 0 1-1.6 1.5H9.9a1.6 1.6 0 0 1-1.6-1.5z', 'M7.6 9.5c1.5.8 3 .8 4.4 0s2.9-.8 4.4 0'],
    '💧': ['M12 3c3.6 4.6 6 7.8 6 11.2a6 6 0 0 1-12 0C6 10.8 8.4 7.6 12 3z', 'M9.4 14.6a2.7 2.7 0 0 0 2.6 2.6'],
    '🍕': ['M3.8 6.8c5.3-3.2 11.1-3.2 16.4 0L12 21.2z', 'M5.6 9.6c4.2-2.1 8.6-2.1 12.8 0' + NMI_C(10, 12.5, 1.1) + NMI_C(14.2, 13, 1.1) + NMI_C(12, 16.6, 1)],
    '🍟': ['M5 10.5h14l-1.7 10a1.6 1.6 0 0 1-1.6 1.3H8.3a1.6 1.6 0 0 1-1.6-1.3zM7.2 10.5L6.4 4.6l1.9-.3.9 6.2zM10.2 10.5V3h2v7.5zM14.6 10.5l.6-6.3 2 .2-.6 6.1z', 'M9 15c2 1.3 4 1.3 6 0'],
    '🍬': [NMI_C(12, 12, 3.6) + 'M8.6 10.9L4 8.2v7.6l4.6-2.7zM15.4 10.9L20 8.2v7.6l-4.6-2.7z', 'M10.8 10.2l2.4 3.6'],
    '🍭': [NMI_C(12, 8.5, 5.5), 'M12 14v7.5M12 8.5c0-1 .9-1.7 1.8-1.3 1.3.6 1.1 2.6-.4 3.2-1.9.7-3.7-.8-3.3-2.7.4-2 2.8-3.1 4.6-2.2'],
    '🥖': ['M4.6 19.4a2.2 2.2 0 0 1 0-3.1L16.3 4.6a2.2 2.2 0 0 1 3.1 3.1L7.7 19.4a2.2 2.2 0 0 1-3.1 0z', 'M8.3 13.7l2 2M11.3 10.7l2 2M14.3 7.7l2 2'],
    '🍞': ['M6 20.5v-9.3a3.6 3.6 0 0 1-1.2-6.5C6.4 3.6 9 3 12 3s5.6.6 7.2 1.7A3.6 3.6 0 0 1 18 11.2v9.3z', 'M9.5 14h.01M14.5 12.5h.01M12 17.5h.01'],
    '🥗': ['M3.5 12h17a8.5 8.5 0 0 1-17 0z', 'M7.5 12c-.6-2.6.9-4.6 3.4-4.8M11.5 12c-.2-3.2 1.6-5.4 4.6-5.2.4 2.6-1 4.6-3.4 5.2M16 12c.7-1.4 2.2-2 3.6-1.6M2.5 12h19'],
    '🥒': ['M5.4 18.6c-2-2-.4-6.6 3.6-10.6s8.6-5.6 10.6-3.6.4 6.6-3.6 10.6-8.6 5.6-10.6 3.6z', 'M9.5 12.5h.01M12.5 9.5h.01M12.5 14h.01M15 11h.01M15.3 6.8h.01M7 15.5h.01'],
    '🍓': ['M12 21c-4-1.5-7-6-7-9.5 0-2.7 2-4 4-4 1.2 0 2.2.4 3 1 .8-.6 1.8-1 3-1 2 0 4 1.3 4 4 0 3.5-3 8-7 9.5z', 'M12 8.5v-4M8.8 4.6c1 1.4 2 2 3.2 2s2.2-.6 3.2-2M9.5 12h.01M14.5 12h.01M12 14.8h.01M10 17.3h.01M14 17.3h.01'],
    '🍎': ['M12 7.5c-1-1-2.5-1.5-4-1.2C5.2 6.8 4 9.5 4.4 12.5c.6 4.4 3.2 8.2 5.7 8.2.8 0 1.2-.4 1.9-.4s1.1.4 1.9.4c2.5 0 5.1-3.8 5.7-8.2.4-3-.8-5.7-3.6-6.2-1.5-.3-3 .2-4 1.2z', 'M12 7.5c0-2 .6-3.4 2-4.5M13 5.2c.9-1.5 2.6-2 3.9-1.5-.4 1.5-2 2.4-3.9 1.5'],
    '🍫': [NMI_R(6, 3.5, 12, 17, 1.6), 'M6 9.2h12M6 14.8h12M12 3.5v17'],
    '🍮': ['M7.2 8.6c0-1.5 2.1-2.6 4.8-2.6s4.8 1.1 4.8 2.6L18.8 18H5.2z', 'M2.8 18.5h18.4M7.6 10.8c2.8.9 6 .9 8.8 0M9.6 10.9v1.8M14.2 10.9v2.4'],
    '🫙': [NMI_R(5.5, 7.5, 13, 14, 2.5), 'M7.5 7.5v-3a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v3M8.5 13h7'],
    '🥦': ['M7.2 12.5a3.3 3.3 0 0 1 .7-6.5 4 4 0 0 1 7.6-1.1 3.5 3.5 0 0 1 1.3 7.6z', 'M10 12.5l-1 8h6l-1-8M12 12.5V17'],
    '🥩': ['M4 13.5c0-5 4-9.5 9-9.5 4 0 7 2.6 7 6.3 0 3-2 4.4-4.4 5.4-2.4 1-3 4.3-6.6 4.3C6 20 4 17.4 4 13.5z', NMI_C(13.5, 9.8, 1.9)],
    // time
    '🕐': [NMI_C(12, 12, 8.5), 'M12 7v5l3.5 2'],
    '⏳': ['M7 3.5h10c0 4-2 6-5 8.5-3-2.5-5-4.5-5-8.5zM7 20.5h10c0-4-2-6-5-8.5-3 2.5-5 4.5-5 8.5z', 'M5.5 3.5h13M5.5 20.5h13'],
    '⏱': [NMI_C(12, 13.5, 7.5), 'M12 10v3.5M10 2.8h4M12 2.8V6M18 7l1.5-1.5'],
    '📅': [NMI_R(4, 5, 16, 16, 2.5), 'M4 10h16M8.5 3v4M15.5 3v4M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01'],
    // nature & sky
    '🌙': ['M19.5 14.8A8 8 0 1 1 9.2 4.5a6.5 6.5 0 0 0 10.3 10.3z', 'M17 3v3M15.5 4.5h3'],
    '☀': [NMI_C(12, 12, 4.2), 'M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M5.3 18.7l1.5-1.5M17.2 6.8l1.5-1.5'],
    '☁': ['M7 18.5a4 4 0 0 1-.6-8 5.5 5.5 0 0 1 10.6-1.3A4.7 4.7 0 0 1 17 18.5z', ''],
    '🌊': ['M3 15c2.5 0 3-2 5-2s2.5 2 5 2 3-2 5-2 2 1.4 3 2v5.5H3z', 'M3 9c2.5 0 3-2 5-2s2.5 2 5 2 3-2 5-2 2 1.4 3 2'],
    '🌱': ['M12 13C12 9 9.5 6.5 5 6.5 5 10.5 7.5 13 12 13zM12 11c0-3.5 2.2-6 6.5-6 0 4-2.5 6-6.5 6z', 'M12 21V11M8 21h8'],
    '🌿': ['M9 14.5c-2.5 0-4-1.2-4.5-3.5 2.5-.3 4 .8 4.5 3.5zM12.5 10.5c-.5-2.5.3-4.2 2.5-5 .6 2.5-.3 4.2-2.5 5zM13.5 12.5c2.5-.5 4.2.3 5 2.5-2.5.6-4.2-.3-5-2.5zM9.5 15c.5 2.5-.3 4.2-2.5 5-.6-2.5.3-4.2 2.5-5z', 'M5 20.5C9 15.5 13 10.5 19.5 4'],
    '🌳': ['M12 3a5 5 0 0 1 4.9 4 4.2 4.2 0 0 1-1.2 8.2H8.3A4.2 4.2 0 0 1 7.1 7 5 5 0 0 1 12 3z', 'M12 21v-9.5M12 15l-2.5-2M12 13.5l2.5-2M8.5 21h7'],
    '🪴': ['M7 14h10l-1.3 6a1.5 1.5 0 0 1-1.5 1.2H9.8A1.5 1.5 0 0 1 8.3 20zM12 14c0-4-2.5-6.5-6.5-6.5 0 4 2.5 6.5 6.5 6.5zM12 12c0-4.5 2-7.5 6.5-8.5.5 4.5-1.5 7.5-6.5 8.5z', 'M12 14V9'],
    '🌼': [NMI_PET(12, 12, 5, 2.8, 6), NMI_C(12, 12, 2.4)],
    '🌻': [NMI_PET(12, 10, 5.2, 2.2, 10), NMI_C(12, 10, 3) + 'M12 15v6.5M12 19c-1.5-1.8-3.5-2-5-1.2 1 1.6 3 2 5 1.2'],
    '🌄': ['M2.5 20l6-8 4 5 3-3.5 6 6.5z' + NMI_C(15.5, 8, 2.6), 'M15.5 2.5V4M20.5 8H22M11 8H9.5M19 4.5l1-1M12 4.5l-1-1'],
    '🌅': ['M7 15a5 5 0 0 1 10 0z', 'M3 15h18M6 18.5h12M9 21.5h6M12 4.5V7M5.6 8.6l1.6 1.6M18.4 8.6l-1.6 1.6'],
    '🏔': ['M2.5 20L10 6l4 7 2-3 5.5 10z', 'M7.6 10.5l2.4 1.4 2-1.5'],
    '⛰': ['M2.5 20L9.5 7l4 6.5 2.5-3.5 5.5 10z', 'M9.5 7l1.3 4.5'],
    '🌍': [NMI_C(12, 12, 8.5), 'M3.5 12h17M12 3.5c2.5 2.6 3.5 5.5 3.5 8.5s-1 5.9-3.5 8.5M12 3.5C9.5 6.1 8.5 9 8.5 12s1 5.9 3.5 8.5'],
    '🌠': [NMI_ST(15.5, 8.5, 6, 2.6), 'M3 21l6.5-6.5M4.5 15.5L7 13M9 20.5l2-2'],
    '⭐': [NMI_ST(12, 12.8, 9.5, 4.2), ''],
    '🌟': [NMI_ST(12, 12.5, 7.5, 3.3), 'M12 1.8v1.5M20 5l-1 1M4 5l1 1M21.5 15.5l-1.3-.4M2.5 15.5l1.3-.4'],
    '💫': [NMI_ST(17, 7, 4.2, 1.8), 'M4 15c1.8 3.6 6.6 4.8 10 2.8s3.8-7.2.6-8.6-6.9.5-5.6 3.6 5.6 2 5.2-.8'],
    '🕊': ['M3 13c3 0 5.5-1 7.5-3.5L13 6.5c1.5-1.8 4.5-1.6 5.5.5l2 .8-2 1c0 5-4 9.5-10 9.5L5 20.5l1.5-3.5C4.5 16 3.5 14.5 3 13z', 'M10.5 9.5c-.5-2.5-2.5-4-5-4.5.5 2.5 2 4 5 4.5M16.8 7.4h.01'],
    '🦋': ['M12 11C10 6.5 7.5 4 5 4c-2 0-2.5 2-1.5 4.5S6.5 12 12 11zM12 11c2-4.5 4.5-7 7-7 2 0 2.5 2 1.5 4.5S17.5 12 12 11zM12 12.5c-2 .5-5 1.5-5.5 4-.4 2 1 3.2 2.5 2.8 1.5-.4 2.6-3 3-6.8zM12 12.5c2 .5 5 1.5 5.5 4 .4 2-1 3.2-2.5 2.8-1.5-.4-2.6-3-3-6.8z', 'M12 8v12M10.5 5.5L12 8l1.5-2.5'],
    '🐢': ['M3.5 16a7 6.5 0 0 1 14 0z' + NMI_C(20.2, 13.8, 2), 'M2.5 16h16.5M6 16v2.6M14.5 16v2.6M7.5 16l1.4-3.6h3.4l1.4 3.6M8.9 12.4L8 9.8M12.3 12.4l.9-2.6M21 13.4h.01'],
    '🪨': ['M4 18.5l1.5-6L9 8l5-1.5 4.5 3 2 9z', 'M9 8l2 5 7.5-3.5M11 13l-5.5-.5'],
    '🪶': ['M19.5 4.5C14 4.5 8 8 6 15l3 .2c4.5-.5 9-3.5 10.5-10.7z', 'M4 20.5L15 9.5M9.2 12.5l3 .1M11.5 9.8l2.6-.1'],
    '🌬': ['', 'M3 8.5h10.5a2.5 2.5 0 1 0-2.5-2.5M3 12.5h15a3 3 0 1 1-3 3M3 16.5h7'],
    // people & body
    '🏃': [NMI_C(14.5, 4.2, 2), 'M13.5 8l-2.5 5 3.5 2.5-1 5.5M11 13l-4.5 1.5M13.5 8l3.5 3 3-1M13.5 8l-4 .5-2 2.5'],
    '🚶': [NMI_C(12.5, 4, 2), 'M12 7.5V14l-2 6.5M12 14l2.5 2.5v4M12 9l-3 3M12 9l3.5 2.5'],
    '🧘': [NMI_C(12, 5, 2.2) + 'M12 8.5c2.5 0 4 2.5 4.2 6.5H7.8C8 11 9.5 8.5 12 8.5z', 'M7.8 15l-3.3 2.5h15L16.2 15M8 11.5l-3.5 2M16 11.5l3.5 2'],
    '🙅': [NMI_C(12, 6.5, 3.2), 'M6.5 21c0-4 2.3-6.5 5.5-6.5s5.5 2.5 5.5 6.5M8 11.5l8 7M16 11.5l-8 7'],
    '🙋': [NMI_C(10, 8, 3.2), 'M4.5 21c0-4 2.3-7 5.5-7s5.5 3 5.5 7M15 14.5l2.5-6v-5'],
    '🙈': [NMI_C(12, 12.5, 7.5) + NMI_C(4.3, 11, 2) + NMI_C(19.7, 11, 2), 'M7 10.5c1.5-1.2 3.5-1.2 5 0 1.5-1.2 3.5-1.2 5 0M9.5 16.5c1.5 1 3.5 1 5 0'],
    '✋': [NMI_HAND, ''],
    '👋': [NMI_HAND, 'M20.2 3.8c1 1 1.5 2.2 1.5 3.5M2.5 17c.3 1.6 1.2 2.8 2.5 3.5'],
    '👆': ['M9.5 13V4a1.5 1.5 0 0 1 3 0v7l4.2.8a2.5 2.5 0 0 1 2 2.8l-.6 4a3.5 3.5 0 0 1-3.5 3H11.2a3.5 3.5 0 0 1-2.8-1.4L5.5 16.3a1.6 1.6 0 0 1 2.6-1.9z', 'M12.5 11v3M15.3 11.5v2.7'],
    '👍': ['M8 10.5l3.5-6.5c1.5 0 2.5 1.2 2.2 2.8L13.2 10h5a2 2 0 0 1 2 2.4l-1.3 6.5a2.5 2.5 0 0 1-2.5 2H8zM3.5 10.5H8v10.4H3.5z', ''],
    '🤝': ['M2.5 11l4-4 4 1.5 2.5-1.5 4 .5 4.5 4-6.5 6.5c-.8.8-2 .8-2.8 0z', 'M10.5 8.5l-3 3c-.6.6-.6 1.5 0 2s1.5.6 2 0l2.5-2.5 3 3M13.3 15.8l1.2 1.2M11.3 17.3l.9.9'],
    '🤲': ['M3 10.5c1.5 0 2.5 1 2.5 2.5v2.5c0 1.5 1 2.5 2.5 3l3.5 1.5V21H6c-2 0-3-1.5-3-3.5zM21 10.5c-1.5 0-2.5 1-2.5 2.5v2.5c0 1.5-1 2.5-2.5 3l-3.5 1.5V21H18c2 0 3-1.5 3-3.5z', 'M8.5 13l2 2.5M15.5 13l-2 2.5'],
    '🫶': ['M12 18s-6-3.5-6-7.9A3.2 3.2 0 0 1 12 8.2a3.2 3.2 0 0 1 6 1.9c0 4.4-6 7.9-6 7.9z', 'M3 12.5c1.5 3 4 5.2 6.5 6.5M21 12.5c-1.5 3-4 5.2-6.5 6.5'],
    '🙏': ['M12 4.5c-1 0-1.6.8-1.8 1.8L9 13l-3.5 4 3 3.5 3.5-3.5zM12 4.5c1 0 1.6.8 1.8 1.8L15 13l3.5 4-3 3.5-3.5-3.5z', 'M12 6v11'],
    '👂': ['M6.5 9.5a5.5 5.5 0 0 1 11 0c0 3-2 4-3 5.5-1 1.5-1 4-3.5 4.5-2 .4-3.5-1-3.5-3 0-1.5 1-2.2 1-3.5 0-1.5-2-2-2-3.5z', 'M9.5 10a2.5 2.5 0 0 1 5 0c0 1.5-1.5 2-1.5 3'],
    '🗣': ['M4 20v-3.5c-1.5-1.5-2-3.5-1.5-5.8C3.3 6.8 6.5 4 10.5 4.5c3.5.4 5.5 3 5.5 6l1.5 3-1.5.8v1.7a2 2 0 0 1-2 2H12V20z', 'M19 8.5c1 1 1 3 0 4M21 6.5c2 2.2 2 6.2 0 8.4'],
    '💪': ['M5 20c-1.5-3-1.2-7 .5-10L8 4.5h4l-.5 2.5-2 .5-.5 3 2.5-1c3-1 6.5.5 7.5 3.5 1 3.2-1 6.5-5 7z', 'M10 13c1.5-1.2 3.5-1 4.5.5'],
    '👟': ['M3 17.5v-8c0-.8.6-1.3 1.4-1.1l3.6.9 2-1.8 3 3.5c1.5 1.5 3.5 2 5.5 2.3 1.5.2 2.5 1.4 2.5 2.9v1.3z', 'M3 17.5h18V19a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM9.3 10.8l1.5-1M11.3 12.8l1.5-1'],
    '🤖': [NMI_R(5, 8, 14, 11, 3), 'M12 8V4.5' + NMI_C(12, 3.6, 0.9) + NMI_C(9.5, 12.5, 1) + NMI_C(14.5, 12.5, 1) + 'M9.5 16h5M3 12v3M21 12v3'],
    '🪞': [NMI_E(12, 9.5, 5.5, 6.5), 'M12 16v4.5M9 20.5h6M9.5 7.5l2-2M10 10.5l4-4'],
    // faces (how did it feel)
    '🙂': [NMI_FACE, NMI_EYES + 'M8.5 14.5c1.8 2 5.2 2 7 0'],
    '😐': [NMI_FACE, NMI_EYES + 'M8.5 15h7'],
    '😕': [NMI_FACE, NMI_EYES + 'M8.5 15.8c2.2-1.4 4.8-1.6 7-.4'],
    '😴': [NMI_FACE, NMI_EYES_SHUT + NMI_C(12, 15.5, 1.3) + 'M1.5 1.5h3.2L1.5 4.7h3.2'],
    '😄': [NMI_FACE, 'M7.5 10c.8-1 2-1 2.8 0M13.7 10c.8-1 2-1 2.8 0M8 13.5h8a4 4 0 0 1-8 0z'],
    '😌': [NMI_FACE, NMI_EYES_SHUT + 'M8.8 14.8c1.8 1.6 4.6 1.6 6.4 0'],
    '😩': [NMI_FACE, NMI_EYES_SQZ + 'M9 17.5a3 3 0 0 1 6 0z'],
    '😞': [NMI_FACE, NMI_EYES_SHUT + 'M8.5 16.8c1.8-2 5.2-2 7 0'],
    '😣': [NMI_FACE, NMI_EYES_SQZ + 'M8.5 16l1.4-1 1.4 1 1.4-1 1.4 1 1.4-1'],
    // hearts
    '💛': [NMI_HEART, ''],
    '💜': [NMI_HEART, ''],
    '💗': [NMI_HEART, 'M12 16.5s-4.5-2.7-4.5-5.9a2.4 2.4 0 0 1 4.5-1.5 2.4 2.4 0 0 1 4.5 1.5c0 3.2-4.5 5.9-4.5 5.9z'],
    // achievements, keys, the game
    '🏆': ['M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0z', 'M7.5 6H5a3 3 0 0 0 3 4.4M16.5 6H19a3 3 0 0 1-3 4.4M12 14v3.5M8.5 21h7M9.5 17.5h5V21h-5z'],
    '🏅': [NMI_C(12, 15, 6), 'M8 2.8l2.6 6.4M16 2.8l-2.6 6.4M12 12l1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z'],
    '🎁': ['M4.5 12.5h15V20a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1zM3.5 8.5h17v4h-17z', 'M12 8.5V21M12 8.5c-1.4-3.2-5.4-4.2-5.6-2.1-.2 1.8 2.6 2.1 5.6 2.1 3 0 5.8-.3 5.6-2.1-.2-2.1-4.2-1.1-5.6 2.1z'],
    '🔥': ['M12 21.5a6.2 6.2 0 0 0 6.2-6.2c0-4-2.8-6.3-4.1-9.8-1 2.3-2.2 3.4-3.6 3.8.1-2-.6-3.7-1.6-5.3-1.7 2.6-3.1 5.6-3.1 11.3a6.2 6.2 0 0 0 6.2 6.2z', 'M12 21.5c-1.5 0-2.6-1.1-2.6-2.6 0-1.6 1.2-2.6 2.6-4.3 1.4 1.7 2.6 2.7 2.6 4.3 0 1.5-1.1 2.6-2.6 2.6z'],
    '🔑': [NMI_C(7.5, 12, 4.5), 'M12 12h9M18 12v3.2M21 12v2.4' + NMI_C(7.5, 12, 1)],
    '🗝': [NMI_PET(6.5, 12, 2.2, 2.2, 3), NMI_C(6.5, 12, 1.1) + 'M10.3 12H21M17.5 12v3M20.5 12v2.2'],
    '🔒': [NMI_R(5, 10.5, 14, 10.5, 2.5), 'M8 10.5v-3a4 4 0 0 1 8 0v3M12 14.5V17'],
    '👑': ['M3.5 8l4.5 4 4-6.5 4 6.5 4.5-4-1.5 10.5h-14z', 'M5.5 21h13'],
    '💎': ['M6 4h12l3 5-9 11L3 9z', 'M3 9h18M9 4L7.5 9 12 20l4.5-11L15 4'],
    '🎯': [NMI_C(12, 12, 8.5), NMI_C(12, 12, 5) + NMI_C(12, 12, 1.6) + 'M12 12l6.5-6.5M16.5 4v3.5H20'],
    '🎉': ['M3.5 20.5L8 8.5l7.5 7.5z', 'M12 3.5v2M18.5 5.5L17 7M20.5 12h-2M14 9.5c1.2-1.6 1.2-3.2 0-4.8M15.5 11c1.6-1.2 3.2-1.2 4.8 0M6.2 13.2l4.6 4.6'],
    '🎈': ['M12 3a6 6 0 0 1 6 6.2c0 3.8-3 7.3-6 7.3s-6-3.5-6-7.3A6 6 0 0 1 12 3z', 'M11 16.5h2l-1 1.5M12 18c-1 1-1 2 0 3.5M9.5 6.5c-.8.6-1.3 1.5-1.4 2.5'],
    '🚀': ['M12 2.8c3 2 4.5 5.5 4.5 9.7l-1.5 4H9l-1.5-4C7.5 8.3 9 4.8 12 2.8z', NMI_C(12, 9.5, 1.6) + 'M7.8 12.8l-3 3.6 3.6.4M16.2 12.8l3 3.6-3.6.4M10.5 18.5l1.5 3 1.5-3'],
    '🎒': ['M6 10a6 6 0 0 1 12 0v9.5a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z', 'M9.5 4.5v-.7a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v.7M8.5 13.5h7v4h-7z'],
    // things & tools
    '🔄': ['', 'M4.5 10a7.5 7.5 0 0 1 13.4-3.8L20 8.5M20 4v4.5h-4.5M19.5 14a7.5 7.5 0 0 1-13.4 3.8L4 15.5M4 20v-4.5h4.5'],
    '✏': ['M15.5 4.5l4 4L9 19l-5 1 1-5z', 'M13.5 6.5l4 4M5.2 15.2l3.6 3.6'],
    '✍': ['M16 3l3.5 3.5-8.5 8.5-4.5 1 1-4.5z', 'M3 20.5c2-1.5 3.5-1.5 5 0s3 1.5 5 0 3.5-1.5 5 0M14 5l3.5 3.5'],
    '📝': [NMI_R(4.5, 3, 12, 17.5, 2) + 'M19.5 10.5l1.8 1.8-7.3 7.3-2.6.8.8-2.6z', 'M7.5 7.5h6M7.5 11h6M7.5 14.5h3'],
    '📋': [NMI_R(5, 4.5, 14, 17, 2.5), 'M9 3h6v3H9zM8.5 11h7M8.5 14.5h7M8.5 18h4'],
    '📌': ['M9 3.5h6l-1 5 3.5 4h-11l3.5-4z', 'M12 12.5v8'],
    '✉': [NMI_R(3, 5.5, 18, 13, 2), 'M3.5 7l8.5 6.5L20.5 7'],
    '💌': [NMI_R(3, 5.5, 18, 13, 2), 'M3.5 7.5L9 12M20.5 7.5L15 12M12 15.2s-2.6-1.5-2.6-3.3a1.4 1.4 0 0 1 2.6-.7 1.4 1.4 0 0 1 2.6.7c0 1.8-2.6 3.3-2.6 3.3z'],
    '📓': [NMI_NOTE, 'M8.5 3v18M11.5 7.5H16M11.5 10.5H16M5 7H3.5M5 12H3.5M5 17H3.5'],
    '📖': ['M12 6.5C10 5 7 4.5 3 5v13c4-.5 7 0 9 1.5zM12 6.5c2-1.5 5-2 9-1.5v13c-4-.5-7 0-9 1.5z', 'M12 6.5v13M5.5 9c1.6-.1 3 .2 4 .7M5.5 12.5c1.6-.1 3 .2 4 .7M18.5 9c-1.6-.1-3 .2-4 .7M18.5 12.5c-1.6-.1-3 .2-4 .7'],
    '📚': [NMI_R(3.5, 4, 4, 16, 1) + NMI_R(8.5, 4, 4, 16, 1) + 'M14 5.5l3.8-1 4 15-3.8 1z', 'M3.5 8h4M8.5 8h4M3.5 16h4M8.5 16h4'],
    '📄': ['M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z', 'M14 3v5h5M8.5 12.5h7M8.5 16h5'],
    '📰': [NMI_R(3, 4.5, 15, 15, 2) + 'M18 8h2.5a.5.5 0 0 1 .5.5V18a1.5 1.5 0 0 1-3 0z', 'M6 8.5h4V12H6zM12 9h3M12 12h3M6 15.5h9'],
    '📊': [NMI_R(4, 12, 3.5, 8, 1) + NMI_R(10.25, 7, 3.5, 13, 1) + NMI_R(16.5, 4, 3.5, 16, 1), 'M3 21h18'],
    '📈': ['M3.5 19.5L9 14l4 3 7.5-8.5V20h-17z', 'M3.5 19.5L9 14l4 3 7.5-8.5M15.5 8.5h5v5'],
    '📉': ['M3.5 6L9 11.5l4-3 7.5 8.5V20h-17z', 'M3.5 6L9 11.5l4-3 7.5 8.5M15.5 17h5v-5'],
    '📏': ['M3 16.5L16.5 3 21 7.5 7.5 21z', 'M6.8 12.7l1.8 1.8M9.3 10.2l1.2 1.2M11.8 7.7l1.8 1.8M14.3 5.2l1.2 1.2'],
    '⚖': ['M1.8 13.5h6.4a3.2 3.2 0 0 1-6.4 0zM15.8 13.5h6.4a3.2 3.2 0 0 1-6.4 0z', 'M12 4v16.5M7.5 20.5h9M4.5 7h15M2 13.5L5 7l3 6.5M16 13.5L19 7l3 6.5'],
    '⚙': [NMI_GEAR(12, 12, 9, 6.6, 8), NMI_C(12, 12, 2.8)],
    '🔤': [NMI_R(2.5, 4.5, 19, 15, 3), 'M5.5 16L8 8.5l2.5 7.5M6.3 13.8h3.4M13 8.5h2.8a2 2 0 0 1 0 4H13zM13 12.5h3.2a1.75 1.75 0 0 1 0 3.5H13z'],
    '🎨': ['M12 3.5a8.5 8.5 0 0 0 0 17c1.4 0 2-.9 2-1.9 0-1.6-1.4-2.1-1.4-3.4 0-1 .8-1.7 1.9-1.7h2.2a3.8 3.8 0 0 0 3.8-3.8C20.5 6.8 16.7 3.5 12 3.5z', NMI_C(7.8, 11.5, 1) + NMI_C(9.6, 7.6, 1) + NMI_C(14.4, 7.4, 1) + NMI_C(17, 11, 1)],
    '💡': ['M12 3a6 6 0 0 1 3.5 10.9c-.6.5-1 1.1-1 1.9v.7h-5v-.7c0-.8-.4-1.4-1-1.9A6 6 0 0 1 12 3z', 'M9.5 19h5M10.5 21.5h3M12 16.5v-4'],
    '🎵': [NMI_C(7, 17.5, 2.6) + NMI_C(17, 15.5, 2.6), 'M9.6 17.5V6l10-2v11.5M9.6 9.5l10-2'],
    '🎧': [NMI_R(3, 13.5, 4.5, 7.5, 2) + NMI_R(16.5, 13.5, 4.5, 7.5, 2), 'M4 15v-3a8 8 0 0 1 16 0v3'],
    '🎬': [NMI_R(3, 9.5, 18, 11.5, 2) + 'M3.2 9.5l-.6-3 16.6-3.2.6 3z', 'M7.2 5.6l2.4 3.2M12.2 4.7l2.4 3.2'],
    '🛒': ['M6.1 7.5h14.5l-1.8 6.5a1.6 1.6 0 0 1-1.5 1.2H9.1a1.6 1.6 0 0 1-1.6-1.2z' + NMI_C(9.9, 19.6, 1.4) + NMI_C(16.9, 19.6, 1.4), 'M2.8 4h2.4l2.3 10'],
    '🧺': ['M3 10.5h18l-2 9a2 2 0 0 1-2 1.5H7a2 2 0 0 1-2-1.5z', 'M7 10.5L10 4M17 10.5L14 4M8.5 14v3.5M12 14v3.5M15.5 14v3.5'],
    '📦': ['M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z', 'M3.5 7.5L12 12l8.5-4.5M12 12v9M7.8 5.2l8.5 4.6'],
    '🛋': ['M5 12V8a2.5 2.5 0 0 1 2.5-2.5h9A2.5 2.5 0 0 1 19 8v4zM4 11.5a2 2 0 0 1 2 2V15h12v-1.5a2 2 0 1 1 4 0V18a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 18v-4.5a2 2 0 0 1 2-2z', 'M5 19.5V21M19 19.5V21'],
    '🛏': [NMI_R(4.5, 10, 5, 3.5, 1.5) + 'M2.5 13.5h19v5h-19z', 'M2.5 6v14M21.5 13.5V20'],
    '🏠': ['M4 10.5L12 4l8 6.5V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z', 'M10 21v-5.5h4V21M2.5 11.8L12 4l9.5 7.8'],
    '🏡': ['M3 12l6.5-5.5L16 12v8.5H3z' + NMI_C(19.5, 10.5, 2.6), 'M19.5 13v7.5M7.5 20.5V16h4v4.5M1.5 20.5h21'],
    '💳': [NMI_R(2.5, 5.5, 19, 13, 2.5), 'M2.5 10h19M6 15h4'],
    '💰': ['M9 7.5h6c3 2.5 5.5 6 5.5 9a4 4 0 0 1-4 4h-9a4 4 0 0 1-4-4c0-3 2.5-6.5 5.5-9z', 'M9 7.5L7.5 3.5h9L15 7.5M12 10.5v8M14 12.2c-.4-.7-1.2-1-2-1-1.1 0-2 .6-2 1.5 0 2.2 4 1.2 4 3.3 0 .9-.9 1.5-2 1.5-.9 0-1.7-.4-2.1-1.1'],
    '📱': [NMI_R(6.5, 2.5, 11, 19, 2.5), 'M11 18.5h2'],
    '📞': ['M5 3.5h3.5L10 8 7.8 9.5a11 11 0 0 0 6.7 6.7l1.5-2.2 4.5 1.5V19a2 2 0 0 1-2 2A16.5 16.5 0 0 1 3 5.5a2 2 0 0 1 2-2z', ''],
    '📵': [NMI_R(8, 5, 8, 14, 2), NMI_C(12, 12, 9) + 'M5.6 5.6l12.8 12.8'],
    '📸': ['M3.5 8.8A1.8 1.8 0 0 1 5.3 7h2.4l1.6-2h5.4l1.6 2h2.4a1.8 1.8 0 0 1 1.8 1.8v8.9a1.8 1.8 0 0 1-1.8 1.8H5.3a1.8 1.8 0 0 1-1.8-1.8z', NMI_C(12, 13, 3.6) + 'M19.5 2l-1.2 2.3h2.4l-1.2 2.3'],
    '💾': ['M5 3.5h11.5l4 4V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V5A1.5 1.5 0 0 1 5 3.5z', 'M7.5 3.5v5h8v-5M7 20.5V14h10v6.5'],
    '🏷': ['M3.5 11.5v-7a1 1 0 0 1 1-1h7l9 9a1.5 1.5 0 0 1 0 2.1l-6.4 6.4a1.5 1.5 0 0 1-2.1 0z', NMI_C(8, 8, 1.5)],
    '⚕': [NMI_HEART, 'M4.5 12.5h3.5l1.5-2.5 2 5 1.6-2.5h6.4'],
    '🪫': [NMI_R(2.5, 7.5, 16.5, 9, 2.2), 'M21.5 10.5v3M6 10.5v3'],
    '⚡': ['M13.5 2.5L5 13.5h6l-1 8 8.5-11h-6z', ''],
    '💭': ['M7.5 15.5a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.4-1 4.3 4.3 0 0 1-.4 9z', NMI_C(6.5, 18.8, 1.3) + NMI_C(3.8, 21.2, 0.8)],
    '🧭': [NMI_C(12, 12, 8.5), 'M15.5 8.5l-2 5-5 2 2-5zM12 3.5V5M12 19v1.5M3.5 12H5M19 12h1.5'],
    // challenges that got their own picture (2026-12-19)
    '🕯': ['M8.5 10.5h7v9.6a1.4 1.4 0 0 1-1.4 1.4H9.9a1.4 1.4 0 0 1-1.4-1.4zM12 2.6c1.7 1.9 2.5 3.2 2.5 4.4a2.5 2.5 0 0 1-5 0c0-1.2.8-2.5 2.5-4.4z', 'M12 9.5v1M8.5 13c1.1 0 1.1 1.8 2.2 1.8M6 21.5h12'],
    '🫧': [NMI_C(9.5, 14, 6) + NMI_C(17.2, 6.8, 3.4) + NMI_C(18.3, 16.6, 2.2), 'M6.4 12.6a3.5 3.5 0 0 1 2.5-2.7M15.7 5.6a1.8 1.8 0 0 1 1.3-1'],
    '💐': [NMI_C(8.6, 7.2, 2.7) + NMI_C(15.4, 7.2, 2.7) + NMI_C(12, 4.9, 2.7) + 'M6.5 11h11l-4 10.5h-3z', 'M12 7.6V11M9.8 9.6l1.1 1.4M14.2 9.6l-1.1 1.4M9.6 15.5l2.4 1.3 2.4-1.3'],
    '🎟': ['M3.5 6.5h17v3.7a1.8 1.8 0 0 0 0 3.6v3.7h-17v-3.7a1.8 1.8 0 0 0 0-3.6z', 'M15.5 8v8M7 10.5h5M7 13.5h3.5'],
    '🧩': ['M5 8h4.2a2.4 2.4 0 1 1 3.6 0H17v3.2a2.4 2.4 0 1 1 0 3.6V20H5z', 'M8 17v-2.5'],
    '❔': [NMI_C(12, 12, 9), 'M9.3 9.3a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.3-2.7 4.4M12 17.6h.01'],
    '➕': ['M10.3 4.5h3.4v5.8h5.8v3.4h-5.8v5.8h-3.4v-5.8H4.5v-3.4h5.8z', ''],
    '➖': ['M4.5 10.3h15v3.4h-15z', ''],
    '↗': ['', 'M7 17L17 7M9 7h8v8'],
    '↩': ['', 'M9 14L4.5 9.5 9 5M4.5 9.5h10a5 5 0 0 1 0 10H11'],
    '⬅': ['', 'M19 12H5M11 6l-6 6 6 6'],
    '➡': ['', 'M5 12h14M13 6l6 6-6 6'],
};
const NMI_SPARK_D = NMI_SPARK(22, 2.2, 2.1);
// a second, smaller sparkle - shown only on challenge icons (theme.css [data-chc] .nmi-sp2)
const NMI_SPARK2_D = NMI_SPARK(1.2, 21.6, 1.5);

// one drawn icon (markup) - also for code that wants an icon directly
function nmiSvg(emoji) {
    const ic = NMI_ICONS[String(emoji || '').replace(/️/g, '')];
    if (!ic) return '';
    return `<svg class="nmi" viewBox="-2 -2 28 28" aria-hidden="true" focusable="false">${ic[0] ? `<path class="nmi-f" d="${ic[0]}"/>` : ''}${ic[1] ? `<path class="nmi-s" d="${ic[1]}"/>` : ''}<path class="nmi-sp" d="${NMI_SPARK_D}"/><path class="nmi-sp2" d="${NMI_SPARK2_D}"/></svg>`;
}

// challenge colours (2026-12-19, her request: "in the colour of the magical world with sparkles") - one set per group:
// big = lantern gold, mini = fairy turquoise, the weekly areas each their own. Used by theme.css [data-chc="…"]
const NMI_CH_PAL = {"big":["#fff3c4","#f5ad48","#fffbea","#ffe3a3","#b7791f","#d9822b"],"mini":["#c9fbf2","#56c9df","#f0fffb","#b5f3ee","#0f8a94","#2b8fc9"],"self":["#ffd9ef","#ee76b8","#fff2fa","#ffc6e6","#c0337f","#d9468f"],"calm":["#d8fbe4","#63c993","#f2fff6","#bdf0d2","#1f8a5a","#2f9e6e"],"home":["#ffe6cc","#f5925f","#fff6ec","#ffd2b3","#c2562a","#d9703f"],"mind":["#dce8ff","#7b9bff","#f3f7ff","#c7d6ff","#3554c9","#5a5fd6"],"others":["#ffe9c2","#ff8a9b","#fff7ea","#ffd0c0","#c4475e","#d06a2a"],"brave":["#ece0ff","#9d78f7","#f8f3ff","#dccbff","#6d3fd6","#8b4fe0"]};
const NMI_CH_DEFS = g => Object.entries(NMI_CH_PAL).map(([k, c]) => g('nmiCF-' + k, c[0], c[1]) + g('nmiCS-' + k, c[2], c[3]) + g('nmiCD-' + k, c[4], c[5])).join('');

// the colors (one set of gradients for the whole page; on a light surface the deeper set)
function nmiDefs() {
    if (document.getElementById('nmi-defs')) return;
    const g = (id, a, b) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="3" y1="3" x2="21" y2="21"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
    const box = document.createElement('div');
    box.innerHTML = `<svg id="nmi-defs" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false"><defs>${g('nmiF', '#d9c8ff', '#ff9fd0')}${g('nmiS', '#f3edff', '#ffcce6')}${g('nmiFd', '#c4b5fd', '#f9a8d4')}${g('nmiSd', '#7c3aed', '#db2777')}${NMI_CH_DEFS(g)}</defs></svg>`;
    document.body.appendChild(box.firstChild);
}

// ---------- swapping on screen ----------
// where: the Nourish+ section and the windows it opens (sheets, Sky's makeover, the bag, the world map, the story)
const NMI_SCOPE = '#new-me-section, .nm-sheet-overlay, .nmg-evolve, .nmg-bagview, .nmg-map, .nm-story-overlay, .nm1-stage';
// never inside: typing fields, lists of choices, drawings, and places that keep the emoji on purpose
const NMI_SKIP = 'textarea, input, select, option, svg, canvas, script, style, [contenteditable="true"], [data-nmi-skip]';
const NMI_RE = /\p{Extended_Pictographic}️?(?:‍\p{Extended_Pictographic}️?)*/gu;
const NMI_TEST = /\p{Extended_Pictographic}/u;
const NMI_TPL = {};

function nmiNode(key, dark) {
    let tpl = NMI_TPL[key];
    if (!tpl) { tpl = NMI_TPL[key] = document.createElement('template'); tpl.innerHTML = nmiSvg(key); }
    const el = tpl.content.firstChild.cloneNode(true);
    if (dark) el.classList.add('is-dk');
    return el;
}
// dark text = a light surface → the deeper outline
function nmiDarkText(el) {
    const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(getComputedStyle(el).color || '');
    return !!m && (0.299 * m[1] + 0.587 * m[2] + 0.114 * m[3]) / 255 < 0.5;
}
function nmiSwap(node, dark) {
    const s = node.data;
    let frag = null, last = 0, m;
    NMI_RE.lastIndex = 0;
    while ((m = NMI_RE.exec(s))) {
        const key = m[0].replace(/️/g, '');
        if (!NMI_ICONS[key]) continue;
        frag = frag || document.createDocumentFragment();
        if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
        frag.appendChild(nmiNode(key, dark));
        last = m.index + m[0].length;
    }
    if (!frag) return;
    if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
    node.replaceWith(frag);
}
// all emoji text under an element (or one text node)
function nmIconize(target) {
    if (!target) return;
    const hits = [];
    const take = n => { if (NMI_TEST.test(n.data)) { const p = n.parentElement; if (p && !p.closest(NMI_SKIP)) hits.push(n); } };
    if (target.nodeType === 3) take(target);
    else if (target.nodeType === 1 && !target.closest(NMI_SKIP)) {
        const w = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
        for (let n = w.nextNode(); n; n = w.nextNode()) take(n);
    }
    if (!hits.length) return;
    // first read all the colors (one style pass), then change the page
    const dark = hits.map(n => nmiDarkText(n.parentElement));
    hits.forEach((n, i) => { if (n.isConnected) nmiSwap(n, dark[i]); });
}

let nmiObserver = null;
function nmiStart() {
    if (nmiObserver) return;
    const section = document.getElementById('new-me-section');
    const wrap = document.querySelector('.phone-wrapper') || document.body;
    if (!section) return;
    nmiDefs();
    const deep = { childList: true, subtree: true, characterData: true };
    nmiObserver = new MutationObserver(recs => {
        for (const r of recs) {
            if (r.type === 'characterData') { const p = r.target.parentElement; if (p && p.closest(NMI_SCOPE)) nmIconize(r.target); continue; }
            r.addedNodes.forEach(n => {
                if (n.nodeType === 3) { const p = n.parentElement; if (p && p.closest(NMI_SCOPE)) nmIconize(n); return; }
                if (n.nodeType !== 1 || n instanceof SVGElement) return;
                // a Nourish+ window opened on top of the app: icons now, and follow its changes
                if (r.target === wrap && n.matches(NMI_SCOPE)) { nmiObserver.observe(n, deep); nmIconize(n); return; }
                if (n.closest(NMI_SCOPE)) nmIconize(n);
            });
        }
    });
    nmiObserver.observe(section, deep);
    nmiObserver.observe(wrap, { childList: true });
    nmIconize(section);
    wrap.querySelectorAll(':scope > .nm-sheet-overlay, :scope > .nmg-evolve, :scope > .nmg-bagview, :scope > .nmg-map, :scope > .nm-story-overlay, :scope > .nm1-stage').forEach(el => { nmiObserver.observe(el, deep); nmIconize(el); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', nmiStart, { once: true });
else nmiStart();
