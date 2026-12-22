// 🍽️ NOT10 Nourish+ – a drawn picture for every meal of the menu (her request 2026-12-21: "תמונות של הכל… לכל ארוחה
// תמונה שאנשים יראו ממש מה שהם הולכים לאכול"; all 45 approved 2026-12-22). One SVG (viewBox 240×240) per menu option,
// built from food parts and seeded, so a meal always looks the same. Shown ONLY while the meal is as in the menu
// ("אם הם משנים אז אין תמונה זה נטו לבחירות הראשונות"): no picture for a meal of one's own, "something light", or a meal that a
// diet / what is liked changed (nmpChanged). Spreads to choose show one example spread.
// Everything stays inside this function – only the nmp* helpers are global.
(function () {
'use strict';
const N = v => +(+v).toFixed(1);
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const G = (x, y, r, s, body) => `<g transform="translate(${N(x)} ${N(y)})${r ? ` rotate(${N(r)})` : ''}${s && s !== 1 ? ` scale(${N(s)})` : ''}">${body}</g>`;
const SH = body => `<g filter="url(#pl-sh)">${body}</g>`;
// a soft round blob (for rice, hummus…): n points around, radius wobble
function blob(rx, ry, wob, seed, n = 14) {
    const r = rng(seed), pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = 1 + (r() - 0.5) * wob; pts.push([Math.cos(a) * rx * k, Math.sin(a) * ry * k]); }
    let d = '';
    for (let i = 0; i < n; i++) {
        const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
        if (!i) d += `M${N(p1[0])} ${N(p1[1])}`;
        const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
        d += `C${N(c1[0])} ${N(c1[1])} ${N(c2[0])} ${N(c2[1])} ${N(p2[0])} ${N(p2[1])}`;
    }
    return d + 'Z';
}
// scatter little things inside an ellipse
function scatter(rx, ry, count, seed, fn) {
    const r = rng(seed); let out = '';
    for (let i = 0; i < count; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()); out += fn(Math.cos(a) * rx * d, Math.sin(a) * ry * d, r() * 360, r, i); }
    return out;
}

const PL_DEFS = `<svg width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false"><defs>
<filter id="pl-sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.6" flood-color="#3a2a1a" flood-opacity=".28"/></filter>
<filter id="pl-sh2" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="3" stdDeviation="3.2" flood-color="#2a1a3a" flood-opacity=".22"/></filter>
<radialGradient id="pl-plate" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".78" stop-color="#f7f4f8"/><stop offset="1" stop-color="#e4dde8"/></radialGradient>
<radialGradient id="pl-well" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#f1edf3"/></radialGradient>
<radialGradient id="pl-bowl" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#f3eff6"/><stop offset="1" stop-color="#d9d0e0"/></radialGradient>
<linearGradient id="pl-crust" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9a35e"/><stop offset="1" stop-color="#a8692f"/></linearGradient>
<linearGradient id="pl-crustd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9783c"/><stop offset="1" stop-color="#7f4c22"/></linearGradient>
<radialGradient id="pl-crumb" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fbebc8"/><stop offset="1" stop-color="#efd09a"/></radialGradient>
<radialGradient id="pl-crumbw" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#ecd09c"/><stop offset="1" stop-color="#d2a96a"/></radialGradient>
<radialGradient id="pl-toast" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#f2c777"/><stop offset="1" stop-color="#d39a45"/></radialGradient>
<radialGradient id="pl-pita" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#f6e3bb"/><stop offset=".75" stop-color="#e8c58c"/><stop offset="1" stop-color="#d2a464"/></radialGradient>
<radialGradient id="pl-yolk" cx=".38" cy=".35" r=".7"><stop offset="0" stop-color="#ffd86a"/><stop offset="1" stop-color="#f0a21c"/></radialGradient>
<linearGradient id="pl-salmon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbae86"/><stop offset="1" stop-color="#ee7a52"/></linearGradient>
<linearGradient id="pl-chick" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6ddb6"/><stop offset="1" stop-color="#e4b97f"/></linearGradient>
<linearGradient id="pl-avoW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#86b843"/><stop offset=".45" stop-color="#c3dc6c"/><stop offset="1" stop-color="#eef2ad"/></linearGradient><radialGradient id="pl-avo" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#eef3a8"/><stop offset=".7" stop-color="#bfd96a"/><stop offset="1" stop-color="#8fbf4a"/></radialGradient>
<radialGradient id="pl-apple" cx=".38" cy=".35" r=".7"><stop offset="0" stop-color="#ff8d74"/><stop offset=".7" stop-color="#e04a3a"/><stop offset="1" stop-color="#b8302a"/></radialGradient>
<radialGradient id="pl-pear" cx=".38" cy=".35" r=".7"><stop offset="0" stop-color="#eef29a"/><stop offset="1" stop-color="#b9c84a"/></radialGradient>
<radialGradient id="pl-coffee" cx=".5" cy=".5" r=".55"><stop offset="0" stop-color="#7a4a2a"/><stop offset=".75" stop-color="#5a3219"/><stop offset="1" stop-color="#c58d5a"/></radialGradient>
<radialGradient id="pl-choc" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#8a5a3c"/><stop offset="1" stop-color="#5a3322"/></radialGradient>
<radialGradient id="pl-pan" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#5a5560"/><stop offset="1" stop-color="#2b2830"/></radialGradient>
<radialGradient id="pl-sauce" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#e8613f"/><stop offset="1" stop-color="#b8392a"/></radialGradient>
<radialGradient id="pl-oat" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#f6e7c8"/><stop offset="1" stop-color="#e2c99a"/></radialGradient>
<radialGradient id="pl-milk" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#f1eee6"/></radialGradient>
<radialGradient id="pl-rice" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#efeadc"/></radialGradient>
<radialGradient id="pl-hum" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#f3ddb0"/><stop offset="1" stop-color="#dcb678"/></radialGradient>
<linearGradient id="pl-bar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9b7be6"/><stop offset="1" stop-color="#6a4bc6"/></linearGradient>
<linearGradient id="pl-foil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f4f8"/><stop offset=".5" stop-color="#c9c9d4"/><stop offset="1" stop-color="#eeeef4"/></linearGradient>
<linearGradient id="pl-pop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb3c7"/><stop offset="1" stop-color="#f2648a"/></linearGradient>
<radialGradient id="pl-pita2" cx=".45" cy=".42" r=".62"><stop offset="0" stop-color="#f8e9c8"/><stop offset=".55" stop-color="#f0d6a4"/><stop offset=".88" stop-color="#dfae6c"/><stop offset="1" stop-color="#c68a4a"/></radialGradient>
<linearGradient id="pl-chick2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f1dcba"/><stop offset=".5" stop-color="#fbf1e1"/><stop offset="1" stop-color="#efdcbd"/></linearGradient>
<radialGradient id="pl-ceramic" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#bcd8ec"/><stop offset=".7" stop-color="#8fb8d8"/><stop offset="1" stop-color="#6593bb"/></radialGradient>
<linearGradient id="pl-blade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6f8fb"/><stop offset=".5" stop-color="#c3c9d2"/><stop offset="1" stop-color="#eef1f5"/></linearGradient>
<linearGradient id="pl-wrap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9b072"/><stop offset=".35" stop-color="#f4dfb4"/><stop offset=".65" stop-color="#efd5a0"/><stop offset="1" stop-color="#cb9b5c"/></linearGradient>
<linearGradient id="pl-cup" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e9e3f3"/><stop offset=".4" stop-color="#ffffff"/><stop offset="1" stop-color="#d9d1e8"/></linearGradient>
<linearGradient id="pl-bowl3" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cfe3f3"/><stop offset=".45" stop-color="#f3f8fc"/><stop offset="1" stop-color="#b8d2e8"/></linearGradient>
</defs></svg>`;

// ---------- dishes & bowls ----------
const plate = (r = 104) => `<circle cx="0" cy="5" r="${r}" fill="rgba(60,30,80,.13)"/><circle r="${r}" fill="url(#pl-plate)"/><circle r="${N(r * 0.78)}" fill="url(#pl-well)" stroke="#ece6ef" stroke-width="1.6"/>`;
const sidePlate = r => `<circle cx="0" cy="3" r="${r}" fill="rgba(60,30,80,.12)"/><circle r="${r}" fill="url(#pl-plate)"/><circle r="${N(r * 0.74)}" fill="url(#pl-well)" stroke="#ece6ef" stroke-width="1.2"/>`;
const bowl = (r, inner, rim = 'url(#pl-bowl)') => `<circle cx="0" cy="5" r="${r}" fill="rgba(60,30,80,.14)"/><circle r="${r}" fill="${rim}"/><circle r="${N(r * 0.86)}" fill="${inner}"/><path d="M${N(-r * 0.86)} 0a${N(r * 0.86)} ${N(r * 0.86)} 0 0 1 ${N(r * 1.72)} 0" fill="none" stroke="rgba(0,0,0,.06)" stroke-width="${N(r * 0.1)}"/>`;
const ramekin = (r, fill) => `<circle cx="0" cy="3" r="${r}" fill="rgba(60,30,80,.15)"/><circle r="${r}" fill="url(#pl-bowl)"/><circle r="${N(r * 0.8)}" fill="${fill}"/>`;
const cupRing = (r, fill, color = '#ffffff') => `<circle cx="0" cy="4" r="${r}" fill="rgba(60,30,80,.16)"/><circle r="${r}" fill="${color}" stroke="#e2dbe8" stroke-width="1.4"/><circle r="${N(r * 0.84)}" fill="${fill}"/>`;

// ---------- bread & co ----------
const LOAF = 'M-25 26L-25-6C-31-26-14-33 0-31C14-33 31-26 25-6L25 26Q25 30 21 30L-21 30Q-25 30-25 26Z';
function bread(kind = 'white', seed = 1) {
    const crust = kind === 'white' ? 'url(#pl-crust)' : 'url(#pl-crustd)', crumb = kind === 'white' ? 'url(#pl-crumb)' : 'url(#pl-crumbw)';
    const dots = scatter(16, 18, kind === 'white' ? 10 : 22, seed, (x, y, a) => kind === 'white'
        ? `<circle cx="${N(x)}" cy="${N(y + 1)}" r="1" fill="#e2bf86" opacity=".7"/>`
        : `<ellipse cx="${N(x)}" cy="${N(y + 1)}" rx="1.6" ry=".8" transform="rotate(${N(a)} ${N(x)} ${N(y + 1)})" fill="${a > 180 ? '#a8733e' : '#f2deb4'}"/>`);
    return `<path d="${LOAF}" fill="${crust}"/><path d="${LOAF}" transform="translate(0 1.5) scale(.86)" fill="${crumb}"/>${dots}`;
}
function toast(seed = 2, cheese = true) {
    const grill = [-12, 0, 12].map(o => `<path d="M${o - 14} -18L${o + 14} 22" stroke="#a9692a" stroke-width="2.6" stroke-linecap="round" opacity=".35"/>`).join('');
    const melt = cheese ? `<path d="M-27 4q-4 5 0 9q2 3 0 6M27-2q4 5 0 9q-2 3 1 6" stroke="#f7c948" stroke-width="5" stroke-linecap="round" fill="none"/>` : '';
    return `${melt}<path d="${LOAF}" fill="url(#pl-crustd)"/><path d="${LOAF}" transform="translate(0 1.5) scale(.86)" fill="url(#pl-toast)"/>${grill}`;
}
function pita(r = 40, seed = 4) {
    const spots = scatter(r * 0.7, r * 0.6, 7, seed, (x, y) => `<ellipse cx="${N(x)}" cy="${N(y)}" rx="${N(2 + (x % 3 + 3) / 2)}" ry="2" fill="#c98f4c" opacity=".45"/>`);
    return `<ellipse rx="${r}" ry="${N(r * 0.88)}" fill="url(#pl-pita)"/>${spots}<ellipse rx="${N(r * 0.62)}" ry="${N(r * 0.5)}" fill="none" stroke="#fff3d8" stroke-width="2" opacity=".5"/>`;
}
function halfPita(r = 40, seed = 5) {
    const spots = scatter(r * 0.6, r * 0.4, 4, seed, (x, y) => `<ellipse cx="${N(x)}" cy="${N(-Math.abs(y) - 4)}" rx="3" ry="2" fill="#c98f4c" opacity=".45"/>`);
    return `<path d="M${-r} 0A${r} ${N(r * 0.88)} 0 0 1 ${r} 0Z" fill="url(#pl-pita)"/><path d="M${-r} 0L${r} 0" stroke="#d6aa6c" stroke-width="2.4"/>${spots}`;
}
function wrapHalf(fill = 'tuna') {
    const inside = fill === 'tuna' ? '#e9d3a8' : '#f0d9b5';
    return `<rect x="-36" y="-15" width="64" height="30" rx="15" fill="#ecd3a2"/><path d="M-26-9q8-4 16 0M-18 6q8 4 16 0M2-8q8-3 14 1" stroke="#c99a5a" stroke-width="2" fill="none" opacity=".55" stroke-linecap="round"/>
<ellipse cx="27" cy="0" rx="9" ry="15" fill="#f8ecd2" stroke="#e0c08a" stroke-width="1.5"/><circle cx="27" cy="-5" r="4.4" fill="${inside}"/><circle cx="29" cy="4" r="3.6" fill="#6aa84f"/><circle cx="24" cy="5" r="2.8" fill="#e2533c"/><circle cx="25" cy="-1" r="2.4" fill="#9bd27e"/>`;
}

// ---------- eggs ----------
function friedEgg(seed = 6) { return `<path d="${blob(24, 20, 0.35, seed, 9)}" fill="#fffdf6" stroke="#f1e6d2" stroke-width="1.2"/><circle cx="2" cy="1" r="9" fill="url(#pl-yolk)"/><ellipse cx="-1" cy="-2" rx="3" ry="2" fill="#fff3c4" opacity=".8"/>`; }
const eggHalf = () => `<ellipse rx="15" ry="11" fill="#fffdf8" stroke="#e6dccb" stroke-width="1.4"/><ellipse cx="1" rx="8" ry="7" fill="#f6cf55" stroke="#e8b73c" stroke-width="1.2"/><ellipse cx="-1" cy="-2" rx="3" ry="2" fill="#fae39a"/>`;
function scrambled(seed = 7) { return scatter(20, 16, 11, seed, (x, y, a) => `<path d="${blob(8, 6, 0.5, Math.round(a), 7)}" transform="translate(${N(x)} ${N(y)})" fill="${a > 180 ? '#f7d36b' : '#f3c24c'}" stroke="#e6ad30" stroke-width=".6"/>`); }
function shakshuka() {
    const flecks = scatter(42, 42, 16, 11, (x, y, a) => `<path d="M${N(x)} ${N(y)}l3 -2" stroke="#3f8a3a" stroke-width="2.2" stroke-linecap="round" transform="rotate(${N(a)} ${N(x)} ${N(y)})"/>`);
    const chunks = scatter(40, 40, 9, 12, (x, y) => `<circle cx="${N(x)}" cy="${N(y)}" r="3.4" fill="#f08a6a" opacity=".7"/>`);
    return `<rect x="44" y="-7" width="46" height="14" rx="7" fill="#2b2830"/><circle cy="4" r="56" fill="rgba(40,20,30,.2)"/><circle r="56" fill="url(#pl-pan)"/><circle r="49" fill="url(#pl-sauce)"/>${chunks}
${G(-16, -10, 0, 1, friedEgg(21))}${G(18, 12, 40, 1, friedEgg(22))}${flecks}`;
}

// ---------- proteins ----------
function chickenSlices(n = 5, len = 46) {
    let out = '';
    for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 11;
        out += `<g transform="translate(${N(x)} ${N(Math.abs(i - (n - 1) / 2) * 3)}) rotate(${N((i - (n - 1) / 2) * 6)})"><rect x="-7" y="${-len / 2}" width="15" height="${len}" rx="7" fill="url(#pl-chick)" stroke="#b9773e" stroke-width="2.6"/><path d="M-2 ${-len / 2 + 8}l5 4M-2 ${-len / 2 + 20}l5 4M-2 ${-len / 2 + 32}l5 4" stroke="#a8672f" stroke-width="1.8" stroke-linecap="round" opacity=".55"/></g>`;
    }
    return out;
}
function salmon() {
    const lines = [-22, -12, -2, 8, 18].map(x => `<path d="M${x} -14q6 14 0 28" stroke="#fff1e6" stroke-width="2.2" fill="none" opacity=".75"/>`).join('');
    return `<path d="M-36-12Q-34-20-24-20L28-18Q38-16 38-4L36 12Q34 20 24 20L-26 19Q-37 18-37 8Z" fill="url(#pl-salmon)"/>${lines}<path d="M-36-12Q-34-20-24-20L28-18Q38-16 38-4" stroke="#c9553a" stroke-width="3" fill="none" opacity=".55"/>`;
}
function whiteFish() {
    const lines = [-18, -6, 6, 18].map(x => `<path d="M${x} -12q5 12 0 24" stroke="#fffaf0" stroke-width="2" fill="none" opacity=".8"/>`).join('');
    return `<path d="M-36-10Q-30-19-16-18L26-16Q38-13 37 0Q36 13 24 16L-18 18Q-34 18-37 6Z" fill="#f4e7cc"/>${lines}<path d="M-36-10Q-30-19-16-18L26-16Q38-13 37 0Q36 13 24 16" stroke="#d9a04f" stroke-width="3.2" fill="none" opacity=".7"/>`;
}
const lemon = () => `<path d="M-17 0A17 17 0 0 1 17 0Z" fill="#fbe27a" stroke="#efc23a" stroke-width="2.6"/><path d="M0-1L-10-9M0-1L0-13M0-1L10-9" stroke="#fff7c8" stroke-width="1.4"/><path d="M-14-1H14" stroke="#f6dc6a" stroke-width="1.4"/>`;
function tofu(n = 6, seed = 8) {
    const r = rng(seed); let out = '';
    for (let i = 0; i < n; i++) { const x = (i % 3 - 1) * 19 + (r() - 0.5) * 4, y = (Math.floor(i / 3) - 0.5) * 19 + (r() - 0.5) * 4; out += `<g transform="translate(${N(x)} ${N(y)}) rotate(${N((r() - 0.5) * 30)})"><rect x="-8.5" y="-8.5" width="17" height="17" rx="3" fill="#e9b452"/><rect x="-6" y="-6" width="12" height="12" rx="2" fill="#f6d68c"/></g>`; }
    return out;
}
function tunaFlakes(seed = 9) { return `<path d="${blob(26, 20, 0.3, seed)}" fill="#e7cfa3"/>` + scatter(22, 16, 16, seed + 1, (x, y, a) => `<path d="M${N(x)} ${N(y)}q3-3 6 0" stroke="#c9a16a" stroke-width="1.8" fill="none" transform="rotate(${N(a)} ${N(x)} ${N(y)})"/>`); }
function beefSauce(seed = 10) { return scatter(26, 22, 18, seed, (x, y) => `<circle cx="${N(x)}" cy="${N(y)}" r="${N(2.4 + (Math.abs(x * 7) % 2))}" fill="#7a3b22"/>`); }

// ---------- grains & sides ----------
function rice(rx = 30, ry = 24, seed = 11) { return `<path d="${blob(rx, ry, 0.22, seed)}" fill="url(#pl-rice)" stroke="#ebe5d6" stroke-width="1"/>` + scatter(rx * 0.85, ry * 0.85, Math.round(rx * ry / 16), seed + 2, (x, y, a) => `<ellipse cx="${N(x)}" cy="${N(y)}" rx="2.6" ry="1.1" transform="rotate(${N(a)} ${N(x)} ${N(y)})" fill="#e6e0cf"/>`); }
function quinoa(rx = 28, ry = 22, seed = 12) { return `<path d="${blob(rx, ry, 0.22, seed)}" fill="#efe0bc"/>` + scatter(rx * 0.85, ry * 0.85, Math.round(rx * ry / 9), seed + 2, (x, y, a, r) => `<circle cx="${N(x)}" cy="${N(y)}" r="1.4" fill="${r() < 0.15 ? '#b8644a' : r() < 0.5 ? '#d8c28e' : '#f8efd8'}"/>`); }
function lentils(rx = 28, ry = 22, seed = 13) { return `<path d="${blob(rx, ry, 0.22, seed)}" fill="#7a6a42"/>` + scatter(rx * 0.85, ry * 0.85, Math.round(rx * ry / 8), seed + 2, (x, y, a, r) => `<ellipse cx="${N(x)}" cy="${N(y)}" rx="2.3" ry="1.8" fill="${r() < 0.5 ? '#5f5130' : '#968356'}"/>`); }
function potato(seed = 14) { const half = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><ellipse rx="15" ry="12" fill="#b98345"/><ellipse cx="-1" cy="-1" rx="12" ry="9.5" fill="#f5d784"/><circle cx="-4" cy="-3" r="2.2" fill="#e2b25a"/><circle cx="4" cy="2" r="1.8" fill="#e2b25a"/></g>`; return half(-12, -6, -10) + half(12, 4, 20) + half(-6, 14, 50) + scatter(20, 16, 7, seed, (x, y, a) => `<path d="M${N(x)} ${N(y)}l4 -1" stroke="#3f8a3a" stroke-width="1.6" stroke-linecap="round" transform="rotate(${N(a)} ${N(x)} ${N(y)})"/>`); }
function sweetPotato(n = 4, seed = 15) { let out = ''; for (let i = 0; i < n; i++) out += `<g transform="rotate(${-30 + i * 22}) translate(0 -2)"><path d="M-4 0L4 0L2 34Q0 37-2 34Z" fill="#f2994a" stroke="#c86a22" stroke-width="2"/></g>`; return out; }
function rootVeg(seed = 16) {
    return scatter(30, 24, 16, seed, (x, y, a, r) => {
        const k = r();
        if (k < 0.4) return `<circle cx="${N(x)}" cy="${N(y)}" r="6" fill="#f08a24"/><circle cx="${N(x)}" cy="${N(y)}" r="3" fill="#f7b46a"/>`;
        if (k < 0.7) return `<rect x="${N(x - 5)}" y="${N(y - 5)}" width="10" height="10" rx="2" fill="#f2a14e" stroke="#d07a2a" stroke-width="1" transform="rotate(${N(a)} ${N(x)} ${N(y)})"/>`;
        return `<rect x="${N(x - 5)}" y="${N(y - 5)}" width="10" height="10" rx="2" fill="#8e2c5a" transform="rotate(${N(a)} ${N(x)} ${N(y)})"/>`;
    }) + scatter(30, 24, 8, seed + 3, (x, y) => `<circle cx="${N(x)}" cy="${N(y)}" r="1.3" fill="#3f8a3a"/>`);
}
function pasta(seed = 17) {
    let noodles = '';
    const r = rng(seed);
    for (let i = 0; i < 16; i++) { const a = r() * 360, x = (r() - 0.5) * 50, y = (r() - 0.5) * 44; const h = N(6 + r() * 6), d = `M${N(x - 14)} ${N(y)}q7 -${h} 14 0t14 0`, t = `rotate(${N(a)} ${N(x)} ${N(y)})`; noodles += `<path d="${d}" stroke="#d4a447" stroke-width="5.2" fill="none" stroke-linecap="round" transform="${t}"/><path d="${d}" stroke="#f7dc8e" stroke-width="3.2" fill="none" stroke-linecap="round" transform="${t}"/>`; }
    return noodles;
}
function granola(rx, ry, n, seed) { return scatter(rx, ry, n, seed, (x, y, a) => `<path d="${blob(4, 3, 0.6, Math.round(a) + 3, 6)}" transform="translate(${N(x)} ${N(y)})" fill="${a > 200 ? '#c98a45' : '#dca660'}"/>`); }
function cornflakes(rx, ry, n, seed) { return scatter(rx, ry, n, seed, (x, y, a) => `<path d="${blob(6, 4.4, 0.7, Math.round(a) + 5, 6)}" transform="translate(${N(x)} ${N(y)}) rotate(${N(a)})" fill="${a > 180 ? '#f0b54a' : '#e9a43a'}" stroke="#d28a2a" stroke-width=".7"/>`); }

// ---------- vegetables ----------
const leafColors = ['#7cc16a', '#9bd27e', '#5aa64a', '#b5df8e', '#6db657'];
function leaf(c, s = 1, a = 0) { return `<path d="M0 -12C8 -9 10 2 0 12C-10 2 -8 -9 0 -12Z" fill="${c}" transform="rotate(${N(a)}) scale(${N(s)})"/><path d="M0 -10L0 10" stroke="rgba(255,255,255,.5)" stroke-width="1" transform="rotate(${N(a)}) scale(${N(s)})"/>`; }
const tomatoSlice = (r = 9) => `<circle r="${r}" fill="#e8503a"/><circle r="${N(r * 0.72)}" fill="#f47a62"/>${[0, 120, 240].map(a => `<ellipse cx="${N(Math.cos(a * Math.PI / 180) * r * 0.42)}" cy="${N(Math.sin(a * Math.PI / 180) * r * 0.42)}" rx="${N(r * 0.22)}" ry="${N(r * 0.13)}" fill="#fbd4a0" transform="rotate(${a})"/>`).join('')}`;
const tomatoWedge = () => `<path d="M-9 4A10 10 0 0 1 9 4Z" fill="#e8503a"/><path d="M-6 3A7 7 0 0 1 6 3Z" fill="#f6866a"/><circle cx="-2" cy="1" r="1" fill="#fbd4a0"/><circle cx="2.5" cy="1.2" r="1" fill="#fbd4a0"/>`;
const cucSlice = (r = 8) => `<circle r="${r}" fill="#dff0c0" stroke="#4e8a32" stroke-width="2"/>${[0, 72, 144, 216, 288].map(a => `<circle cx="${N(Math.cos(a * Math.PI / 180) * r * 0.42)}" cy="${N(Math.sin(a * Math.PI / 180) * r * 0.42)}" r="1" fill="#b9d690"/>`).join('')}`;
const pepperStrip = (c = '#f6c642', len = 22) => `<path d="M${-len / 2} 0q${len / 2} -7 ${len} 0" stroke="${c}" stroke-width="5.5" fill="none" stroke-linecap="round"/>`;
const carrotStick = (len = 30) => `<rect x="${-len / 2}" y="-3.5" width="${len}" height="7" rx="3.5" fill="#f08a24"/><path d="M${-len / 2 + 4} -1.2h${len - 8}" stroke="#f8b26a" stroke-width="1.4" stroke-linecap="round"/>`;
const babyCarrot = () => `<path d="M-14 -3Q-16 0-14 3L12 4Q16 0 12 -4Z" fill="#f08a24"/><path d="M-8 -1h14M-6 2h12" stroke="#f8b26a" stroke-width="1" stroke-linecap="round"/>`;
const kohlrabi = (len = 26) => `<rect x="${-len / 2}" y="-3.5" width="${len}" height="7" rx="2.5" fill="#eef3da" stroke="#c9d9a0" stroke-width="1"/>`;
function salad(rx = 34, ry = 28, seed = 18, opt = {}) {
    let out = scatter(rx, ry, opt.leaves || 12, seed, (x, y, a, r) => G(x, y, a, 0.9 + r() * 0.5, leaf(leafColors[Math.floor(r() * leafColors.length)])));
    out += scatter(rx * 0.8, ry * 0.8, opt.tom ?? 5, seed + 1, (x, y, a) => G(x, y, a, 1, tomatoWedge()));
    out += scatter(rx * 0.8, ry * 0.8, opt.cuc ?? 5, seed + 2, (x, y) => G(x, y, 0, 0.8, cucSlice()));
    out += scatter(rx * 0.75, ry * 0.75, opt.pep ?? 3, seed + 3, (x, y, a, r) => G(x, y, a, 0.7, pepperStrip(r() < 0.5 ? '#f6c642' : '#ef6a3a')));
    return out;
}
function babyGreens(rx = 22, ry = 16, seed = 19) { return scatter(rx, ry, 12, seed, (x, y, a, r) => G(x, y, a, 0.55 + r() * 0.3, leaf(leafColors[Math.floor(r() * leafColors.length)]))); }
function greenVeg(seed = 20) {
    const broc = (x, y, s) => G(x, y, 0, s, `<path d="M0 2L0 10" stroke="#a8c98a" stroke-width="4" stroke-linecap="round"/><circle cx="-5" cy="-1" r="5" fill="#4f8a3a"/><circle cx="5" cy="-1" r="5" fill="#5a9a42"/><circle cx="0" cy="-6" r="5.5" fill="#6aa84f"/><circle cx="-2" cy="-7" r="1.4" fill="#8cc46a"/>`);
    let out = '';
    const r = rng(seed);
    for (let i = 0; i < 5; i++) out += broc((r() - 0.5) * 50, (r() - 0.5) * 36, 0.9 + r() * 0.3);
    for (let i = 0; i < 6; i++) { const x = (r() - 0.5) * 46, y = (r() - 0.5) * 34; out += `<path d="M${N(x - 10)} ${N(y)}q10 -3 20 0" stroke="#5c9e3f" stroke-width="4.4" fill="none" stroke-linecap="round" transform="rotate(${N(r() * 360)} ${N(x)} ${N(y)})"/>`; }
    return out;
}
const avoHalf = () => `<path d="M0-26C13-26 20-10 20 6C20 20 11 27 0 27C-11 27-20 20-20 6C-20-10-13-26 0-26Z" fill="#3f6b2a"/><path d="M0-22C10-22 16-9 16 6C16 17 9 23 0 23C-9 23-16 17-16 6C-16-9-10-22 0-22Z" fill="url(#pl-avo)"/><circle cx="0" cy="8" r="8" fill="#8a5a32"/><circle cx="-2" cy="6" r="2.2" fill="#b07a4a"/>`;
function avoSlices(n = 4) { let out = ''; for (let i = 0; i < n; i++) out += `<g transform="rotate(${N(-24 + i * 14)}) translate(0 -14)"><path d="M-4 -16Q0 -20 4 -16L5 14Q0 18 -5 14Z" fill="url(#pl-avo)" stroke="#5f8f36" stroke-width="1.6"/></g>`; return out; }
const avoQuarter = () => [[0, -6, 0], [2, 8, 8]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-24 6Q0 -30 24 6Q0 -6-24 6Z" fill="url(#pl-avoW)"/><path d="M-24 6Q0 -30 24 6" stroke="#2f5420" stroke-width="3.4" fill="none" stroke-linecap="round"/></g>`).join("");

// ---------- spreads, dips, dairy ----------
function hummusBowl(r = 22) {
    const peas = scatter(r * 0.35, r * 0.3, 5, 31, (x, y) => `<circle cx="${N(x)}" cy="${N(y)}" r="2.6" fill="#e9c27a" stroke="#c99a52" stroke-width=".8"/>`);
    return bowl(r, 'url(#pl-hum)') + `<path d="M${N(-r * 0.5)} 0a${N(r * 0.5)} ${N(r * 0.45)} 0 1 0 ${N(r)} 0a${N(r * 0.3)} ${N(r * 0.28)} 0 1 0 ${N(-r * 0.6)} 0" stroke="#c99a52" stroke-width="1.8" fill="none" opacity=".7"/><ellipse rx="${N(r * 0.32)}" ry="${N(r * 0.22)}" fill="rgba(214,180,40,.45)"/>${peas}<circle cx="${N(r * 0.4)}" cy="${N(-r * 0.3)}" r="1.4" fill="#c4562f"/><circle cx="${N(-r * 0.35)}" cy="${N(r * 0.35)}" r="1.2" fill="#c4562f"/>`;
}
const tahiniDrizzle = (w = 40) => `<path d="M${-w / 2} 0q${w / 8} -7 ${w / 4} 0t${w / 4} 0t${w / 4} 0t${w / 4} 0" stroke="#efdcb2" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
const tahiniBowl = (r = 15) => ramekin(r, '#ead4a4') + `<path d="M-5 -2q5 -4 10 0" stroke="#d2b47a" stroke-width="1.6" fill="none"/>`;
const guacBowl = (r = 15) => ramekin(r, '#9cc95a') + scatter(r * 0.5, r * 0.5, 6, 41, (x, y) => `<circle cx="${N(x)}" cy="${N(y)}" r="1.6" fill="#6f9e3a"/>`) + `<circle cx="3" cy="-3" r="1.6" fill="#e2533c"/>`;
const whiteCheese = (r = 15) => ramekin(r, '#fbfaf5') + `<path d="M-6 -1q6 -5 12 0" stroke="#e8e2d4" stroke-width="1.6" fill="none"/>`;
const cottage = (r = 15) => ramekin(r, '#fbfaf5') + scatter(r * 0.65, r * 0.65, 14, 43, (x, y) => `<circle cx="${N(x)}" cy="${N(y)}" r="2" fill="#f1ede2" stroke="#e2dccd" stroke-width=".6"/>`);
const yellowCheese = (holes = true) => `<rect x="-17" y="-17" width="34" height="34" rx="3" fill="#f7d35c" stroke="#e6b53a" stroke-width="1.4"/>${holes ? '<circle cx="-7" cy="-6" r="2.6" fill="#eab943"/><circle cx="6" cy="5" r="3.2" fill="#eab943"/><circle cx="-4" cy="9" r="1.8" fill="#eab943"/>' : ''}`;
const halfCheese = () => `<path d="M-15 -15L15 -15L-15 15Z" fill="#f7d35c" stroke="#e6b53a" stroke-width="1.4"/><circle cx="-7" cy="-6" r="2.4" fill="#eab943"/>`;
const pbDollop = (r = 9) => `<path d="${blob(r, r * 0.8, 0.3, 51, 8)}" fill="#c58a45"/><path d="M${-r * 0.4} 0q${r * 0.4} -${r * 0.4} ${r * 0.8} 0" stroke="#e0aa68" stroke-width="1.6" fill="none"/>`;
const pbSpread = (w = 34, h = 30) => `<path d="${blob(w / 2, h / 2, 0.25, 52, 10)}" fill="#c58a45" opacity=".95"/><path d="M-8 -4q8 -5 16 0M-10 5q9 -4 18 0" stroke="#e0aa68" stroke-width="1.6" fill="none" opacity=".8"/>`;
const chocSpread = (w = 34, h = 30) => `<path d="${blob(w / 2, h / 2, 0.25, 53, 10)}" fill="#6b3b24"/><path d="M-8 -4q8 -5 16 0M-10 5q9 -4 18 0" stroke="#8a5534" stroke-width="1.6" fill="none"/>`;
const jamSpread = (w = 22, h = 18) => `<path d="${blob(w / 2, h / 2, 0.3, 54, 8)}" fill="#b8325a"/><ellipse cx="-3" cy="-3" rx="3" ry="2" fill="#e0688a" opacity=".7"/>`;
const honeyDrizzle = (w = 30) => `<path d="M${-w / 2} -4q${w / 4} 10 ${w / 2} 0t${w / 2} 2" stroke="#f2b33d" stroke-width="3" fill="none" stroke-linecap="round" opacity=".9"/>`;

// ---------- fruit, nuts, sweets ----------
const blueberry = () => `<circle r="4.2" fill="#3d4f9a"/><circle cx="-1.2" cy="-1.3" r="1.2" fill="#8a9ad6" opacity=".7"/><path d="M-1 0.6l2 0M0-0.4l0 2" stroke="#26336a" stroke-width=".8"/>`;
const strawberry = () => `<path d="M0 10C-9 4-9-6-4-7C-2-8 2-8 4-7C9-6 9 4 0 10Z" fill="#e2443b"/><path d="M-5-7L0-3L5-7L2-9L0-6L-2-9Z" fill="#4f9a3a"/>${[[-3, -2], [2, -2], [-1, 2], [3, 3], [-4, 3], [0, 6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".7" fill="#ffe27a"/>`).join('')}`;
const almond = () => `<path d="M0 -8C5 -5 5 4 0 8C-5 4 -5 -5 0 -8Z" fill="#b07040"/><path d="M0 -5L0 5" stroke="#8a5530" stroke-width=".9" opacity=".6"/>`;
const walnut = () => `<path d="M-8 0C-8 -7 -2 -8 0 -6C2 -8 8 -7 8 0C8 7 2 8 0 6C-2 8 -8 7 -8 0Z" fill="#b8854a"/><path d="M0 -5L0 5M-5 -3q2 3 0 6M5 -3q-2 3 0 6" stroke="#8a5a2a" stroke-width="1.2" fill="none"/>`;
const date = () => `<ellipse rx="15" ry="7.5" fill="#6b3a1f"/><path d="M-9 -2q5 3 10 0M-5 3q5 -2 10 0" stroke="#4a2612" stroke-width="1.3" fill="none"/><ellipse cx="-4" cy="-3" rx="4" ry="1.6" fill="#9a5a34" opacity=".7"/>`;
const apple = (s = 1) => `<g transform="scale(${s})"><circle r="24" fill="url(#pl-apple)"/><circle cx="-8" cy="-9" r="6" fill="#ffb3a0" opacity=".5"/><path d="M0 -6L2 -16" stroke="#6b3a1f" stroke-width="2.6" stroke-linecap="round"/><path d="M2 -14C8 -20 15 -18 16 -14C10 -10 5 -11 2 -14Z" fill="#5aa64a"/></g>`;
const pear = () => `<path d="M0 -26C7 -26 9 -16 10 -10C18 -4 20 10 14 18C8 26-8 26-14 18C-20 10-18-4-10-10C-9-16-7-26 0-26Z" fill="url(#pl-pear)"/><path d="M0 -24L1 -31" stroke="#6b3a1f" stroke-width="2.4" stroke-linecap="round"/>`;
const bananaSlice = () => `<circle r="7" fill="#fbeeb8" stroke="#efd889" stroke-width="1"/>${[0, 120, 240].map(a => `<circle cx="${N(Math.cos(a * Math.PI / 180) * 2.6)}" cy="${N(Math.sin(a * Math.PI / 180) * 2.6)}" r=".8" fill="#c9a24a"/>`).join('')}`;
const chocPiece = (w = 20, h = 14) => `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="1.6" fill="url(#pl-choc)"/><path d="M0 ${-h / 2 + 1}V${h / 2 - 1}" stroke="#3e2216" stroke-width="1.2"/><rect x="${-w / 2 + 2}" y="${-h / 2 + 2}" width="${w / 2 - 3}" height="${h - 4}" rx="1" fill="none" stroke="#9a6a4a" stroke-width=".8" opacity=".5"/>`;
function chocolate(n = 3) { let out = ''; for (let i = 0; i < n; i++) out += G((i - (n - 1) / 2) * 16, (i % 2) * 5, (i - 1) * 12, 1, chocPiece()); return out; }
function coffeeCup(r = 26) { return `<circle cx="0" cy="4" r="${r + 10}" fill="rgba(60,30,80,.12)"/><circle r="${r + 10}" fill="url(#pl-plate)"/><rect x="${r - 4}" y="-6" width="16" height="12" rx="6" fill="#ffffff" stroke="#e2dbe8" stroke-width="1.4"/><circle r="${r}" fill="#ffffff" stroke="#e2dbe8" stroke-width="1.6"/><circle r="${N(r * 0.8)}" fill="url(#pl-coffee)"/><circle cx="${N(-r * 0.2)}" cy="${N(-r * 0.2)}" r="${N(r * 0.18)}" fill="#e4b98a" opacity=".55"/>`; }
function teaCup(r = 22) { return `<circle cx="0" cy="4" r="${r + 8}" fill="rgba(60,30,80,.12)"/><circle r="${r + 8}" fill="url(#pl-plate)"/><rect x="${r - 4}" y="-5" width="14" height="10" rx="5" fill="#ffffff" stroke="#e2dbe8" stroke-width="1.4"/><circle r="${r}" fill="#ffffff" stroke="#e2dbe8" stroke-width="1.6"/><circle r="${N(r * 0.8)}" fill="#d9993a" opacity=".85"/><circle cx="${N(-r * 0.25)}" cy="${N(-r * 0.25)}" r="${N(r * 0.2)}" fill="#f3c97a" opacity=".6"/>`; }
function riceCake(seed = 61) { return `<circle r="22" fill="#e9d3a2" stroke="#d6b77a" stroke-width="1.6"/>` + scatter(18, 18, 34, seed, (x, y, a, r) => `<circle cx="${N(x)}" cy="${N(y)}" r="${N(2 + r() * 1.6)}" fill="${r() < 0.5 ? '#f3e3bf' : '#dcc08a'}"/>`); }
function cupDessert(fill, r = 26, spoon = true, label = '#efe8ff') { return `<circle cx="0" cy="4" r="${r}" fill="rgba(60,30,80,.16)"/><circle r="${r}" fill="${label}" stroke="#d6cdea" stroke-width="1.6"/><circle r="${N(r * 0.84)}" fill="${fill}"/><path d="M${N(-r * 0.4)} ${N(-r * 0.2)}q${N(r * 0.4)} -${N(r * 0.25)} ${N(r * 0.8)} 0" stroke="rgba(255,255,255,.35)" stroke-width="2" fill="none"/>${spoon ? `<g transform="rotate(35)"><ellipse cx="0" cy="${N(-r * 0.15)}" rx="7" ry="9.5" fill="#d9d9e2" stroke="#b9b9c6" stroke-width="1"/><rect x="-2.2" y="${N(-r * 0.15 + 8)}" width="4.4" height="${N(r * 1.3)}" rx="2.2" fill="#d9d9e2" stroke="#b9b9c6" stroke-width="1"/></g>` : ''}`; }
function proteinBar(open = true) {
    return `<g transform="rotate(-18)"><rect x="-42" y="-13" width="70" height="26" rx="4" fill="url(#pl-bar)"/><path d="M-42 -13l-6 4v18l6 4" fill="url(#pl-foil)"/><rect x="-30" y="-5" width="30" height="10" rx="5" fill="rgba(255,255,255,.28)"/>${open ? `<path d="M28 -13L44 -15Q50 -14 50 -8L50 8Q50 14 44 15L28 13Z" fill="#7a4a2e"/><path d="M28 -13L34 -17L36 -10L30 -6Z" fill="url(#pl-foil)"/>` + scatter(8, 7, 6, 71, (x, y) => `<circle cx="${N(x + 41)}" cy="${N(y)}" r="1.5" fill="#d9a35a"/>`) : ''}</g>`;
}
function muffin(seed = 81) { return `<circle cx="0" cy="3" r="27" fill="rgba(60,30,80,.15)"/><circle r="27" fill="#cfe6f7"/>${Array.from({ length: 20 }, (_, i) => { const a = i / 20 * Math.PI * 2; return `<path d="M${N(Math.cos(a) * 21)} ${N(Math.sin(a) * 21)}L${N(Math.cos(a) * 27)} ${N(Math.sin(a) * 27)}" stroke="#a9cde9" stroke-width="1.4"/>`; }).join('')}<path d="${blob(22, 21, 0.18, seed, 11)}" fill="#e0a85a"/><path d="${blob(16, 15, 0.25, seed + 1, 9)}" fill="#ecc07a"/>` + scatter(14, 13, 9, seed + 2, (x, y, a, r) => `<circle cx="${N(x)}" cy="${N(y)}" r="${N(1.6 + r())}" fill="${r() < 0.4 ? '#5aa64a' : r() < 0.7 ? '#e9d3a8' : '#f7d35c'}"/>`); }
function cookie(seed = 91) { return `<circle cx="0" cy="3" r="25" fill="rgba(60,30,80,.14)"/><path d="${blob(25, 24, 0.12, seed, 12)}" fill="#d9a35a"/><path d="${blob(19, 18, 0.2, seed + 1, 10)}" fill="#e6b770" opacity=".7"/>` + scatter(18, 17, 9, seed + 2, (x, y, a) => `<path d="${blob(3, 2.6, 0.5, Math.round(a), 6)}" transform="translate(${N(x)} ${N(y)})" fill="#5a3420"/>`); }
function popsicle() { return `<g transform="rotate(-25)"><rect x="-4" y="26" width="8" height="34" rx="4" fill="#e7c88e" stroke="#cfa86a" stroke-width="1"/><path d="M-18 -34Q-18 -44 -8 -44L8 -44Q18 -44 18 -34L18 30Q18 34 14 34L-14 34Q-18 34-18 30Z" fill="url(#pl-pop)"/><path d="M-10 -36L-10 22" stroke="rgba(255,255,255,.45)" stroke-width="4" stroke-linecap="round"/>` + scatter(10, 28, 12, 95, (x, y) => `<circle cx="${N(x + 2)}" cy="${N(y - 6)}" r="1" fill="#ffe0ea"/>`) + `</g>`; }
function bakedApple() { return `<circle r="25" fill="#b84a36"/><path d="${blob(25, 25, 0.12, 97, 12)}" fill="#c25b3e"/><path d="M-14 -6q6 4 12 0M-10 8q7 -3 14 2M4 -14q4 6 10 4" stroke="#8a3424" stroke-width="1.6" fill="none"/><ellipse cx="0" cy="0" rx="9" ry="8" fill="#f1cf8a"/><ellipse cx="0" cy="0" rx="5" ry="4.4" fill="#d9a35a"/>` + scatter(22, 22, 22, 98, (x, y) => `<circle cx="${N(x)}" cy="${N(y)}" r=".9" fill="#6b3a1f" opacity=".8"/>`) + `<path d="M0 -4L1 -12" stroke="#6b3a1f" stroke-width="2.4" stroke-linecap="round"/><path d="M27 8q6 6 2 12" stroke="rgba(214,140,70,.6)" stroke-width="5" fill="none" stroke-linecap="round"/>`; }
const chiaDots = (rx, ry, seed = 99) => scatter(rx, ry, 24, seed, (x, y) => `<circle cx="${N(x)}" cy="${N(y)}" r=".9" fill="#2b2b33"/>`);

// ---------- more parts ----------
function pita2(r = 40, seed = 4, half = false) {
    const ry = r * 0.9;
    const fy = y => half ? -Math.abs(y) - 3 : y;
    const d = half ? `M${-r} 0A${r} ${N(ry)} 0 0 1 ${r} 0Z` : blob(r, ry, 0.05, seed, 16);
    const blisters = scatter(r * 0.55, ry * (half ? 0.75 : 0.55), half ? 3 : 5, seed + 2, (x, y, a, rn) => {
        const w = 6 + rn() * 6, h = 3.5 + rn() * 3, yy = fy(y);
        return `<ellipse cx="${N(x)}" cy="${N(yy)}" rx="${N(w)}" ry="${N(h)}" transform="rotate(${N(a)} ${N(x)} ${N(yy)})" fill="#fbecc9" opacity=".6"/><ellipse cx="${N(x + 1)}" cy="${N(yy + 1)}" rx="${N(w * 0.5)}" ry="${N(h * 0.45)}" transform="rotate(${N(a)} ${N(x)} ${N(yy)})" fill="#c98f4c" opacity=".3"/>`;
    });
    const flecks = scatter(r * 0.84, ry * (half ? 0.85 : 0.8), half ? 16 : 30, seed + 1, (x, y, a, rn) => {
        const yy = fy(y);
        return `<ellipse cx="${N(x)}" cy="${N(yy)}" rx="${N(0.8 + rn() * 1.8)}" ry="${N(0.6 + rn())}" transform="rotate(${N(a)} ${N(x)} ${N(yy)})" fill="${rn() < 0.4 ? '#a8692f' : '#c98f4c'}" opacity="${N(0.4 + rn() * 0.45)}"/>`;
    });
    const pocket = half ? `<path d="M${N(-r + 2)} -1Q0 -7 ${N(r - 2)} -1Q0 1.5 ${N(-r + 2)} -1Z" fill="#f2dcae" stroke="#d6a868" stroke-width="1"/><path d="M${N(-r + 8)} -1.6Q0 -5 ${N(r - 8)} -1.6" stroke="#b98448" stroke-width="1.2" fill="none" opacity=".6"/>` : '';
    return `<path d="${d}" fill="url(#pl-pita2)" stroke="#c08446" stroke-width="1.3"/>${blisters}${flecks}${pocket}`;
}
const SMEAR = { choc: ['#5b2f19', '#8a4f2e', '#2f170c'], pb: ['#c07f3e', '#e3b072', '#8f5526'], hummus: ['#d9b97c', '#f0dcb0', '#a8854c'], cheese: ['#f4f0e6', '#ffffff', '#d8d0bf'], labneh: ['#f4f0e6', '#ffffff', '#d8d0bf'], jam: ['#a5263d', '#d65a73', '#6e1426'] };
// a spread that is really spread: knife swipes, a little shine, and its own toppings
function smear(kind, rx, ry, seed = 5) {
    const [base, hi, lo] = SMEAR[kind];
    const r = rng(seed);
    let ridges = '';
    for (let i = 0; i < 4; i++) {
        const y = -ry * 0.55 + i * ry * 0.36 + (r() - 0.5) * 2, w = rx * (0.7 - Math.abs(i - 1.5) * 0.12), bend = 1.5 + r() * 2.5;
        ridges += `<path d="M${N(-w)} ${N(y)}Q0 ${N(y - bend)} ${N(w)} ${N(y)}" stroke="${lo}" stroke-opacity=".16" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M${N(-w)} ${N(y - 1.3)}Q0 ${N(y - bend - 1.3)} ${N(w)} ${N(y - 1.3)}" stroke="${hi}" stroke-opacity=".5" stroke-width="1.2" fill="none" stroke-linecap="round"/>`;
    }
    let extra = '';
    if (kind === 'hummus') extra = `<path d="${blob(rx * 0.4, ry * 0.32, 0.3, seed + 3, 8)}" fill="#c9a12a" opacity=".6"/>` + scatter(rx * 0.6, ry * 0.5, 7, seed + 4, (x, y) => `<circle cx="${N(x)}" cy="${N(y)}" r="1.1" fill="#b8532a"/>`) + scatter(rx * 0.6, ry * 0.5, 5, seed + 5, (x, y, a) => `<path d="M${N(x)} ${N(y)}l2.4 -1.2" stroke="#4f8a3a" stroke-width="1.6" stroke-linecap="round" transform="rotate(${N(a)} ${N(x)} ${N(y)})"/>`);
    if (kind === 'labneh') extra = `<path d="${blob(rx * 0.34, ry * 0.26, 0.35, seed + 3, 8)}" fill="#d9b43c" opacity=".5"/>` + scatter(rx * 0.75, ry * 0.65, 26, seed + 4, (x, y, a, rn) => `<circle cx="${N(x)}" cy="${N(y)}" r="${N(0.6 + rn() * 0.6)}" fill="${rn() < 0.6 ? '#6f7d3c' : '#9a7a44'}"/>`);
    if (kind === 'jam') extra = scatter(rx * 0.6, ry * 0.5, 6, seed + 6, (x, y) => `<ellipse cx="${N(x)}" cy="${N(y)}" rx="2" ry="1.4" fill="#7e1a2e" opacity=".55"/>`);
    return `<path d="${blob(rx, ry, 0.2, seed, 12)}" fill="${base}" stroke="${lo}" stroke-opacity=".3" stroke-width="1"/>${ridges}${extra}<path d="M${N(-rx * 0.45)} ${N(-ry * 0.5)}q${N(rx * 0.25)} -3 ${N(rx * 0.5)} 0" stroke="#fff" stroke-opacity=".35" stroke-width="2" fill="none" stroke-linecap="round"/>`;
}
const knife = (spread = '#8a4f2e') => `<rect x="-34" y="-3.6" width="30" height="7.2" rx="3.6" fill="#f4efe6" stroke="#d9d0c2" stroke-width="1"/><path d="M-4 -3.2L30 -2.6Q37 0 30 2.8L-4 3.2Z" fill="url(#pl-blade)" stroke="#aab0ba" stroke-width=".8"/><path d="M14 -1.5Q24 -2.6 31 0Q24 2.4 14 1.6Z" fill="${spread}" opacity=".85"/>`;
// grilled chicken breast cut into slices: pale inside, a golden seared edge, fanned out
function chicken2(n = 5, len = 46) {
    let out = '';
    for (let i = 0; i < n; i++) {
        const off = i - (n - 1) / 2, L = len * (1 - Math.abs(off) / n * 0.55), w = 15, t = -L / 2, b = L / 2;
        const body = `M${-w / 2} ${N(t + 4)}Q${N(-w / 2 - 2)} 0 ${-w / 2} ${N(b - 4)}Q${-w / 2} ${N(b)} ${N(-w / 2 + 5)} ${N(b)}L${N(w / 2 - 4)} ${N(b)}Q${w / 2} ${N(b)} ${w / 2} ${N(b - 4)}Q${N(w / 2 + 1.5)} 0 ${w / 2} ${N(t + 4)}Q${w / 2} ${N(t)} ${N(w / 2 - 4)} ${N(t)}L${N(-w / 2 + 5)} ${N(t)}Q${-w / 2} ${N(t)} ${-w / 2} ${N(t + 4)}Z`;
        const sear = `M${-w / 2} ${N(t + 3)}Q${N(-w / 2 - 2)} 0 ${-w / 2} ${N(b - 3)}`;
        const marks = [0.28, 0.55, 0.8].map(f => { const y = t + L * f; return `<path d="M${-w / 2 - 1.8} ${N(y - 1.2)}l3.4 2.4" stroke="#9a5f2c" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round"/>`; }).join('');
        const fibers = [-2.5, 2.5].map(o => `<path d="M${o} ${N(t + 5)}Q${o + 1} 0 ${o} ${N(b - 5)}" stroke="#e8d2ae" stroke-width="1" fill="none"/>`).join('');
        out += `<g transform="translate(${N(off * 10.5)} ${N(Math.abs(off) * 2.5)}) rotate(${N(off * 5)})"><path d="${body}" fill="url(#pl-chick2)" stroke="#d9b17c" stroke-width="1"/><path d="${sear}" stroke="#cf9350" stroke-width="4" fill="none" stroke-linecap="round"/>${marks}${fibers}</g>`;
    }
    return out;
}
// a rice mound where you can see the grains
function rice2(rx = 30, ry = 24, seed = 11) {
    const base = `<path d="${blob(rx, ry, 0.18, seed)}" fill="#ece5d4"/><path d="${blob(rx * 0.93, ry * 0.9, 0.18, seed)}" transform="translate(-1 -1.5)" fill="#fbf9f3"/>`;
    return base + scatter(rx * 0.9, ry * 0.88, Math.round(rx * ry / 6), seed + 2, (x, y, a, rn) => `<ellipse cx="${N(x)}" cy="${N(y)}" rx="3.3" ry="1.45" transform="rotate(${N(a)} ${N(x)} ${N(y)})" fill="${rn() < 0.3 ? '#f1ebdc' : '#fffefb'}" stroke="#d6cdb8" stroke-width=".55"/>`);
}
// a blue ceramic bowl with yogurt and a swirl in it
function yogurtBowl(r = 96) {
    const swirl = `M0 0a5 5 0 0 1 10 0a10 10 0 0 1 -20 0a15 15 0 0 1 30 0a20 20 0 0 1 -40 0`;
    return `<circle cx="0" cy="5" r="${r}" fill="rgba(60,30,80,.14)"/><circle r="${r}" fill="url(#pl-ceramic)"/><circle r="${N(r * 0.86)}" fill="#fdfcf8"/><circle r="${N(r * 0.86)}" fill="none" stroke="rgba(40,70,110,.12)" stroke-width="${N(r * 0.05)}"/>`
        + `<g transform="translate(2 6) scale(1.5)"><path d="${swirl}" fill="none" stroke="#e7e1d4" stroke-width="3.2" stroke-linecap="round"/><path d="${swirl}" transform="translate(-.8 -1)" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/></g>`;
}
// a tall glass with yogurt, seen from the side (her note: "a big cup like this")
function yogurtGlass() {
    const top = -66, bot = 70, wt = 46, wb = 36, xAt = y => wt - (wt - wb) * (y - top) / (bot - top);
    const body = `M${-wt} ${top}L${-wb} ${bot - 8}Q${-wb} ${bot} ${-wb + 8} ${bot}L${wb - 8} ${bot}Q${wb} ${bot} ${wb} ${bot - 8}L${wt} ${top}Z`;
    const yy = top + 18, band = 18;
    const fill = (y1, y2, c) => `<path d="M${N(-xAt(y1) + 2)} ${y1}L${N(-xAt(y2) + 2)} ${y2}L${N(xAt(y2) - 2)} ${y2}L${N(xAt(y1) - 2)} ${y1}Z" fill="${c}"/>`;
    const bananaSide = [-26, -8, 12, 28].map((x, i) => `<ellipse cx="${x}" cy="${band + (i % 2) * 5}" rx="8.5" ry="6" fill="#fbecb0" stroke="#e8cf7c" stroke-width="1"/><circle cx="${x}" cy="${band + (i % 2) * 5}" r="1" fill="#c9a24a"/>`).join('');
    const topSlices = [[-18, -3], [2, -6], [20, -2], [-6, 3], [14, 4]].map(([x, y]) => `<ellipse cx="${x}" cy="${yy + y}" rx="8" ry="4.2" fill="#fbeeb8" stroke="#e6cd7a" stroke-width="1"/><circle cx="${x}" cy="${yy + y}" r=".9" fill="#c9a24a"/>`).join('');
    const chia = scatter(30, 6, 18, 33, (x, y) => `<circle cx="${N(x)}" cy="${N(yy + y)}" r=".9" fill="#2b2b33"/>`);
    return `<ellipse cx="0" cy="${bot + 4}" rx="${wb + 14}" ry="8" fill="rgba(60,30,80,.16)"/>`
        + fill(yy, bot - 4, '#fbfaf4') + `<path d="M${-wb + 3} ${bot - 6}Q0 ${bot - 1} ${wb - 3} ${bot - 6}" stroke="#f3efe4" stroke-width="4" fill="none"/>` + bananaSide
        + `<ellipse cx="0" cy="${yy}" rx="${N(xAt(yy) - 2)}" ry="9" fill="#fffdf8" stroke="#ece6d8" stroke-width="1"/>` + topSlices + chia
        + `<g transform="rotate(22 30 ${top})"><rect x="26" y="${top - 46}" width="5" height="70" rx="2.5" fill="#d9d9e2" stroke="#b9b9c6" stroke-width="1"/></g>`
        + `<path d="${body}" fill="rgba(215,232,245,.22)" stroke="#c4d3e0" stroke-width="2"/><ellipse cx="0" cy="${top}" rx="${wt}" ry="9" fill="none" stroke="#cfdbe6" stroke-width="2"/>`
        + `<path d="M${-wt + 7} ${top + 12}L${-wb + 6} ${bot - 14}" stroke="#ffffff" stroke-opacity=".7" stroke-width="4" stroke-linecap="round"/>`;
}
// a pudding cup seen from the side and a little from above, lid peeled back, spoon inside
function puddingCup(fill = '#6b3a22', label = '#ece6fb', topping = '') {
    const top = -30, bot = 44, wt = 46, wb = 33;
    const body = `M${-wt} ${top}L${-wb} ${bot - 6}Q${-wb} ${bot} ${-wb + 6} ${bot}L${wb - 6} ${bot}Q${wb} ${bot} ${wb} ${bot - 6}L${wt} ${top}Z`;
    const lid = `<path d="M${-wt + 6} ${top - 4}Q${-wt - 2} ${top - 40} ${-10} ${top - 52}Q${24} ${top - 58} ${wt - 4} ${top - 8}Z" fill="url(#pl-foil)" stroke="#c4c4d0" stroke-width="1.2"/><path d="M${-wt + 14} ${top - 14}Q${-8} ${top - 44} ${wt - 14} ${top - 16}" stroke="#ffffff" stroke-opacity=".6" stroke-width="3" fill="none"/>`;
    const spoon = `<g transform="rotate(28 8 ${top})"><rect x="5" y="${top - 52}" width="6" height="56" rx="3" fill="#d9d9e2" stroke="#b9b9c6" stroke-width="1"/></g>`;
    return `<ellipse cx="0" cy="${bot + 3}" rx="${wb + 12}" ry="7" fill="rgba(60,30,80,.16)"/>` + lid
        + `<path d="${body}" fill="url(#pl-cup)"/><path d="M${-wt + 4.5} ${top + 16}L${-wb + 3} ${bot - 20}L${wb - 3} ${bot - 20}L${wt - 4.5} ${top + 16}Z" fill="${label}"/><path d="M${-wt + 9} ${top + 8}L${-wb + 7} ${bot - 8}" stroke="#ffffff" stroke-opacity=".75" stroke-width="5" stroke-linecap="round"/>`
        + `<ellipse cx="0" cy="${top}" rx="${wt}" ry="13" fill="#ffffff" stroke="#dcd6e8" stroke-width="1.4"/><ellipse cx="0" cy="${top + 1}" rx="${wt - 5}" ry="9.5" fill="${fill}"/><path d="M-20 ${top - 2}q12 -4 26 0" stroke="#ffffff" stroke-opacity=".3" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
        + topping + spoon;
}
// cornflakes in a bowl, with milk pouring in
function cerealBowl(seed = 63) {
    const rx = 80, ry = 24, rimY = -4;
    const r = rng(seed);
    const flakes = [];
    for (let i = 0; i < 120; i++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()), x = Math.cos(a) * (rx - 10) * d, y = rimY + Math.sin(a) * (ry - 5) * d;
        const lift = (1 - d * d) * 20 * (0.6 + r() * 0.4);
        flakes.push([x, y - lift, r() * 360, Math.round(r() * 1000)]);
    }
    flakes.sort((p, q) => p[1] - q[1]);
    const fl = flakes.map(([x, y, a, s]) => `<g transform="translate(${N(x)} ${N(y)}) rotate(${N(a)})"><path d="${blob(7.5, 5.2, 0.65, s, 7)}" fill="${s % 3 ? '#efb04a' : '#e39a33'}" stroke="#c47a22" stroke-width=".8"/><path d="M-3 -1q3 -2 6 0" stroke="#f8d48a" stroke-width="1.1" fill="none" stroke-linecap="round"/></g>`).join('');
    const stream = `M24 -124C22 -90 14 -60 8 -24`;
    return `<ellipse cx="0" cy="66" rx="70" ry="10" fill="rgba(60,30,80,.14)"/>`
        + `<path d="M${-rx} ${rimY}Q${-rx + 4} 62 0 64Q${rx - 4} 62 ${rx} ${rimY}Z" fill="url(#pl-bowl3)" stroke="#ddd3e6" stroke-width="1.4"/>`
        + `<ellipse cx="0" cy="${rimY}" rx="${rx - 3}" ry="${ry - 3}" fill="#fdfcf7"/>` + fl
        + `<ellipse cx="8" cy="-22" rx="16" ry="5" fill="#fffef9" opacity=".95"/>`
        + `<path d="M${-rx} ${rimY}A${rx} ${ry} 0 0 0 ${rx} ${rimY}" fill="none" stroke="#f6f2f9" stroke-width="5"/><path d="M${-rx} ${rimY}A${rx} ${ry} 0 0 0 ${rx} ${rimY}" fill="none" stroke="#ddd3e6" stroke-width="1.2" transform="translate(0 2.4)"/>`
        + `<path d="${stream}" stroke="#e6e2d8" stroke-width="11" fill="none" stroke-linecap="round"/><path d="${stream}" stroke="#fffefa" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M22 -118C20 -90 13 -62 8 -30" stroke="#ffffff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".9"/>`
        + [[-8, -34, 2.6], [22, -36, 2.2], [-14, -26, 1.8], [28, -26, 2], [2, -42, 1.6]].map(([x, y, s]) => `<circle cx="${x}" cy="${y}" r="${s}" fill="#fffefa" stroke="#e4e0d6" stroke-width=".8"/>`).join('');
}
// a puffed rice cake: little puffed grains packed together
function riceCake2(seed = 61, r = 22) {
    const rn = rng(seed); let grains = '';
    for (let gy = -r; gy <= r; gy += 4.6) for (let gx = -r; gx <= r; gx += 5.2) {
        const x = gx + (rn() - 0.5) * 2.4 + (Math.round(gy / 4.6) % 2 ? 2.6 : 0), y = gy + (rn() - 0.5) * 2;
        if (x * x + y * y > (r - 3) * (r - 3)) continue;
        grains += `<ellipse cx="${N(x)}" cy="${N(y)}" rx="${N(2.6 + rn() * 0.9)}" ry="${N(2 + rn() * 0.6)}" transform="rotate(${N(rn() * 180)} ${N(x)} ${N(y)})" fill="${rn() < 0.25 ? '#efd9a6' : '#f8edd2'}" stroke="#d6ba82" stroke-width=".6"/>`;
    }
    return `<circle r="${r}" fill="#d9bc84" stroke="#c6a466" stroke-width="1.4"/>${grains}`;
}
// a chocolate-coated protein bar cut in two: the cut side shows the inside
function proteinBar2(len1 = 58, len2 = 30) {
    const piece = (L, x0, y0) => {
        const d = 14, h = 11;
        const topF = `M${x0} ${y0}L${x0 + L} ${y0}L${x0 + L + d} ${y0 - d}L${x0 + d} ${y0 - d}Z`;
        const front = `M${x0} ${y0}L${x0 + L} ${y0}L${x0 + L} ${y0 + h}L${x0} ${y0 + h}Z`;
        const cut = `M${x0 + L} ${y0}L${x0 + L + d} ${y0 - d}L${x0 + L + d} ${y0 - d + h}L${x0 + L} ${y0 + h}Z`;
        const zig = Array.from({ length: Math.floor(L / 7) }, (_, i) => `${i ? 'L' : 'M'}${N(x0 + 5 + i * 7)} ${N(y0 - (i % 2 ? 3 : d - 3))}`).join('');
        const nuts = [[0.3, 0.35, '#b07a3e'], [0.62, 0.55, '#f0dcb0'], [0.45, 0.75, '#9a6a34'], [0.78, 0.3, '#f0dcb0']].map(([fx, fy, c]) => `<circle cx="${N(x0 + L + d * fx)}" cy="${N(y0 - d * fx + h * fy)}" r="1.7" fill="${c}"/>`).join('');
        return `<path d="${front}" fill="#4a2716"/><path d="${topF}" fill="url(#pl-choc)"/><path d="${zig}" stroke="#9a6442" stroke-width="1.8" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="${cut}" fill="#e6c38a" stroke="#4a2716" stroke-width="1.6"/>${nuts}`;
    };
    return piece(len1, -52, 8) + piece(len2, 18, 2);
}
// one half of a whole-wheat wrap: the cut end shows the filling
function wrap2() {
    const L = 64, R = 17, ex = L / 2 - 4;
    const spots = scatter(L * 0.4, R * 0.75, 12, 7, (x, y, a, rn) => `<ellipse cx="${N(x - 4)}" cy="${N(y)}" rx="${N(1.5 + rn() * 2.5)}" ry="${N(1 + rn())}" transform="rotate(${N(a)} ${N(x - 4)} ${N(y)})" fill="#b07a3e" opacity="${N(0.25 + rn() * 0.35)}"/>`);
    const lettuce = `<path d="M${ex - 6} ${-R + 5}q2 -3 4 0q2 -3 4 0q2 -3 4 0q1 3 -1 6q-5 2 -11 0Z" fill="#6db657"/><path d="M${ex - 7} ${R - 8}q2 3 5 0q2 3 5 0q2 3 4 0l-1 -4q-6 -2 -12 0Z" fill="#9bd27e"/>`;
    return `<path d="M${-L / 2} ${-R}L${ex} ${-R}L${ex} ${R}L${-L / 2} ${R}Q${-L / 2 - 11} 0 ${-L / 2} ${-R}Z" fill="url(#pl-wrap)"/>${spots}<path d="M${-L / 2 + 4} ${-R * 0.25}Q0 ${-R * 0.55} ${ex - 2} ${-R * 0.35}" stroke="#d1a461" stroke-width="1.4" fill="none"/>`
        + `<ellipse cx="${ex}" cy="0" rx="9.5" ry="${R}" fill="#f6e7c6" stroke="#d9b47a" stroke-width="1.4"/><ellipse cx="${ex}" cy="0" rx="7.2" ry="${R - 3}" fill="#e6cb9c"/>` + lettuce
        + `<circle cx="${ex + 1}" cy="2" r="2.4" fill="#e8503a"/><circle cx="${ex - 2}" cy="-4" r="1.8" fill="#f47a62"/><path d="M${ex} 0m-3 0a3 4 0 1 0 6 0a5 7 0 1 0 -9 -2" stroke="#f3e1b8" stroke-width="1.4" fill="none"/>`;
}
// a quarter avocado: flesh up, dark skin on the curved side, the hollow where the pit was
const avoQuarter2 = () => `<path d="M0-26C13-26 20-10 20 6C20 20 11 27 0 27L0 17A9 9 0 0 0 0 -1Z" fill="#3f6b2a"/><path d="M.6-22.5C10-22.5 16.4-9 16.4 6C16.4 17 9.4 23.4 .6 23.4L.6 17.6A9.6 9.6 0 0 0 .6 -1.6Z" fill="url(#pl-avo)"/><path d="M0 17A9 9 0 0 0 0 -1" fill="none" stroke="#b9cf5c" stroke-width="1.6"/>`;
// half a slice of bread (the slice cut in two); mirror with scale(-1 1) for the other half
const HALF_LOAF = 'M0 -31C-14 -33 -31 -26 -25 -6L-25 26Q-25 30 -21 30L0 30Z';
function breadHalf(kind = 'spelt', seed = 1) {
    const crust = kind === 'white' ? 'url(#pl-crust)' : 'url(#pl-crustd)', crumb = kind === 'white' ? 'url(#pl-crumb)' : 'url(#pl-crumbw)';
    const dots = scatter(9, 18, 12, seed, (x, y, a) => `<ellipse cx="${N(x - 12)}" cy="${N(y + 1)}" rx="1.6" ry=".8" transform="rotate(${N(a)} ${N(x - 12)} ${N(y + 1)})" fill="${a > 180 ? '#a8733e' : '#f2deb4'}"/>`);
    return `<path d="${HALF_LOAF}" fill="${crust}"/><path d="${HALF_LOAF}" transform="translate(0 1.5) scale(.86)" fill="${crumb}"/>${dots}`;
}

// ---------- the dishes ----------
// each: [id, svg body around the center (120,120)]
const C = 120;
const at = (x, y, r, s, body, shadow = true) => G(C + x, C + y, r, s, shadow ? SH(body) : body);
// zoom = the food is drawn a little bigger than the layout numbers, so the plate looks full
const Z = (z, body) => `<g transform="translate(${C} ${C}) scale(${z}) translate(${-C} ${-C})">${body}</g>`;
const onPlate = (body, z = 1.24) => G(C, C, 0, 1, plate()) + Z(z, body);
const onSide = (r, body, z = 1.35) => G(C, C, 0, 1, sidePlate(r)) + Z(z, body);
const tuna = (seed = 37) => `<path d="${blob(28, 22, 0.3, seed)}" fill="#e9c9a0"/>` + scatter(24, 18, 22, seed + 1, (x, y, a, r) => `<path d="M${N(x)} ${N(y)}q3-3 7 0" stroke="${r() < 0.5 ? '#c99a64' : '#f4dcb8'}" stroke-width="2.2" fill="none" stroke-linecap="round" transform="rotate(${N(a)} ${N(x)} ${N(y)})"/>`) + `<path d="${blob(9, 7, 0.3, seed + 5, 8)}" transform="translate(10 -8)" fill="#fbf6e8"/>`;
const at2 = (x, y, r, s, body) => G(C + x, C + y, r, s, body);
const DISHES = {
    // ארוחה ראשונה
    shakshuka: () => at(-12, -8, 0, 1.08, shakshuka(), false) + at(62, 62, -20, 0.95, bread('white', 1)) + at(66, -64, 0, 0.82, bowl(34, 'url(#pl-well)') + salad(24, 20, 21, { leaves: 9, tom: 3, cuc: 3, pep: 2 }) + tahiniDrizzle(24), false),
    tortilla: () => onPlate(at(-6, -22, -18, 1.25, wrap2()) + at(6, 18, 162, 1.25, wrap2()) + at(-44, 42, 0, 1, babyGreens(18, 12, 23)) + at(46, -46, 0, 1, guacBowl(14)) + at(50, 38, 0, 1, salad(14, 12, 24, { leaves: 5, tom: 2, cuc: 2, pep: 1 })), 1.12),
    chicken_rice_salad: () => onPlate(at(-26, -20, 0, 1, rice2(32, 25, 25)) + at(20, 18, 28, 1, chicken2(5, 46)) + at(36, -34, 0, 1, salad(22, 18, 26, { leaves: 8, tom: 3, cuc: 3, pep: 2 })) + at(-34, 38, 0, 1, babyGreens(20, 12, 27))),
    yogurt_bowl: () => G(C, C, 0, 1, yogurtBowl(96)) + at(-36, -34, 0, 1, granola(24, 15, 36, 28)) + at(40, -18, 0, 1, scatter(12, 16, 9, 29, (x, y) => G(x, y, 0, 1.35, blueberry())) + [[-8, 22, -20], [10, 26, 30], [-2, -24, 10]].map(([x, y, a]) => G(x, y, a, 1.35, strawberry())).join('')) + at(-14, 50, 0, 1, [-30, -18, -6, 6, 18, 30].map((x, i) => G(x, (i % 2) * 4, -20 + i * 8, 1.35, almond())).join('')),
    eggs_bread_avocado: () => onPlate(at(-30, -26, 0, 1, friedEgg(32)) + at(-4, -46, 20, 1, friedEgg(33)) + at(38, -10, 10, 0.78, bread('whole', 34)) + at(52, 14, -8, 0.78, bread('whole', 35)) + at(-38, 28, 30, 0.95, avoHalf()) + at(-2, 40, 0, 1, cottage(14)) + at(28, 50, 0, 1, salad(20, 14, 36, { leaves: 6, tom: 2, cuc: 2, pep: 1 }))),
    tuna_salad: () => onPlate(at(-22, -18, 0, 1, tuna(37)) + at(28, -36, 0, 1, eggHalf()) + at(46, -14, 20, 1, eggHalf()) + at(16, -52, -15, 1, eggHalf()) + at(-12, -48, 15, 1, eggHalf()) + at(50, 26, -10, 0.74, bread('whole', 39)) + at(22, 46, 12, 0.74, bread('whole', 40)) + at(-38, 34, 0, 1, salad(20, 16, 41, { leaves: 7, tom: 3, cuc: 2, pep: 1 }))),
    oatmeal: () => G(C, C, 0, 1, bowl(96, 'url(#pl-oat)')) + at(0, 0, 0, 1, scatter(64, 64, 60, 42, (x, y) => `<ellipse cx="${N(x)}" cy="${N(y)}" rx="3.4" ry="2.2" fill="#e6cf9f"/>`), false) + at(26, -20, 0, 1, scatter(22, 20, 8, 43, (x, y) => G(x, y, 0, 1.45, bananaSlice()))) + at(-28, 22, 0, 1.6, pbDollop(11)) + at(-2, 4, -20, 1.5, honeyDrizzle(50)) + at(-22, -32, 0, 1, scatter(14, 10, 7, 44, (x, y) => G(x, y, 0, 1.35, blueberry()))) + at(30, 36, 0, 1, scatter(12, 8, 5, 45, (x, y) => G(x, y, 0, 1.35, blueberry()))),
    pita_spread_veg: () => onPlate(at(-12, -14, 0, 1.08, pita2(40, 45) + smear('hummus', 27, 22, 46)) + at(8, 50, -10, 1.05, knife('#d9b878')) + at(50, 18, -70, 1.2, carrotStick(26) + G(4, 10, 0, 1, carrotStick(24))) + at(46, -42, 0, 1.25, cucSlice(9) + G(13, 8, 0, 1, cucSlice(8)) + G(-6, 15, 0, 1, tomatoSlice(8)))),
    pita_eggs_cheese: () => onPlate(at(-20, -26, 0, 0.92, pita2(40, 46)) + at(24, -40, 0, 1, eggHalf()) + at(44, -18, 25, 1, eggHalf()) + at(32, 6, -10, 1, eggHalf()) + at(-36, 32, 0, 1, cottage(16)) + at(18, 44, 0, 1, salad(24, 16, 47, { leaves: 7, tom: 3, cuc: 3, pep: 2 }))),
    pita_eggs_avocado: () => onPlate(at(-20, -26, 0, 0.92, pita2(40, 48)) + at(24, -40, 0, 1, eggHalf()) + at(44, -18, 25, 1, eggHalf()) + at(32, 6, -10, 1, eggHalf()) + at(-42, 28, 0, 1, cottage(15)) + at(-8, 46, 75, 0.9, avoQuarter2()) + at(38, 42, 0, 1, salad(16, 14, 49, { leaves: 6, tom: 2, cuc: 2, pep: 1 }))),
    cheese_toast_egg: () => onPlate(at(-24, -16, -8, 0.95, toast(50)) + at(22, -30, 10, 0.95, toast(51)) + at(-34, 40, 0, 1, eggHalf() + G(10, 8, 30, 1, eggHalf())) + at(30, 34, 0, 1, salad(26, 18, 52, { leaves: 8, tom: 3, cuc: 3, pep: 2 }))),
    spelt_gouda_pb: () => onPlate(at(-24, 0, -8, 1.45, breadHalf('spelt', 53) + G(-12, -2, 0, 0.72, halfCheese())) + at(22, 2, 6, 1.45, `<g transform="scale(-1 1)">${breadHalf('spelt', 54)}</g>` + G(11, 6, 0, 1, smear('pb', 9.5, 17, 55)) + G(11, -13, 0, 1, smear('jam', 9, 7.5, 56))), 1.1),
    // נשנוש ראשון
    apple_nuts: () => onSide(80, at(-16, -10, 0, 1.25, apple()) + at(30, 14, 30, 1.3, walnut()) + at(18, 34, -20, 1.3, walnut()) + at(38, 36, 70, 1.3, walnut()) + at(-12, 34, 10, 1.3, walnut()) + at(44, -10, 40, 1.3, walnut()), 1.2),
    pudding_pb: () => at(0, 18, 0, 1.25, puddingCup('#6b3a22', '#efe7fb', `<g transform="translate(-8 -30)">${pbDollop(10)}</g>`), false),
    ricecakes_cheese: () => onPlate(at(-34, -18, 0, 1.15, riceCake2(56)) + at(10, -30, 0, 1.15, riceCake2(57) + G(0, 0, 0, 1, smear('cheese', 14, 12, 58)) + G(-6, -2, 0, 0.9, cucSlice(8)) + G(7, 4, 0, 0.9, cucSlice(8))) + at(-12, 22, 0, 1.15, riceCake2(59) + G(0, 0, 0, 1, smear('cheese', 14, 12, 60)) + G(-5, 2, 0, 0.9, cucSlice(8)) + G(8, -4, 0, 0.9, cucSlice(8))) + at(44, 30, 0, 1, cucSlice(9) + G(10, 10, 0, 1, cucSlice(9)) + G(-6, 14, 0, 1, cucSlice(9))), 1.12),
    date_nuts: () => onSide(80, at(-18, -18, -20, 1.6, date()) + [[22, 0, 1], [36, 18, 0], [16, 22, 1], [2, 36, 0], [28, 40, 1], [46, -2, 0], [-14, 22, 1], [40, 34, 0], [10, 4, 0], [-28, 38, 1], [54, 16, 1]].map(([x, y, w], i) => at(x, y, i * 47, 1.15, w ? walnut() : almond())).join(''), 1.2),
    yogurt_fruit: () => at(0, 4, 0, 1.05, yogurtGlass(), false),
    protein_bar: () => onSide(84, at(0, 4, -8, 1.05, proteinBar2()) + at(-30, 40, 0, 1, almond() + G(10, 4, 40, 1, almond()) + G(22, -2, -30, 1, almond())), 1.12),
    half_pita_spread: () => onSide(86, at(0, 12, 0, 1.25, pita2(40, 61, true) + G(0, -15, 0, 1, smear('pb', 24, 10, 62))) + at(12, 44, -8, 1, knife('#c07f3e')), 1.12),
    pita_spread: () => onSide(86, at(-4, -8, 0, 1.15, pita2(40, 62) + smear('labneh', 28, 24, 63)) + at(16, 52, -10, 1, knife('#f2efe6')), 1.1),
    cereal_milk: () => at(0, 14, 0, 1.08, cerealBowl(63), false),
    // ארוחה שנייה
    chicken_rice_greens: () => onPlate(at(-26, -22, 0, 1, rice2(30, 24, 64)) + at(20, 20, 25, 1, chicken2(4, 44)) + at(-24, 38, 0, 0.9, greenVeg(65)) + at(40, -30, 0, 0.85, greenVeg(66))),
    salmon_potato: () => onPlate(at(-6, -32, -8, 1, salmon()) + at(36, -46, 30, 0.75, lemon()) + at(-40, 26, 0, 1, potato(67)) + at(28, 34, 0, 1, salad(30, 22, 68, { leaves: 10, tom: 4, cuc: 4, pep: 2 }))),
    tofu_lentils: () => G(C, C, 0, 1, bowl(96, 'url(#pl-well)')) + at(-28, -26, 0, 1.15, lentils(30, 26, 69)) + at(30, -24, 0, 1.15, tofu(6, 70)) + at(0, 36, 0, 1, salad(48, 22, 71, { leaves: 13, tom: 5, cuc: 5, pep: 3 })) + at(0, 4, -10, 1.2, tahiniDrizzle(50)),
    big_salad_pita: () => onPlate(at(-6, -6, 0, 1, salad(52, 44, 72, { leaves: 24, tom: 8, cuc: 8, pep: 5 })) + at(-50, 40, 20, 0.6, pita2(40, 73)) + at(44, 34, 0, 0.9, avoHalf()) + at(46, -42, 0, 1, tahiniBowl(13)) + at(-8, 22, 30, 0.7, chicken2(3, 38)), 1.14),
    chicken_rice_salad2: () => onPlate(at(-26, -18, 0, 1, rice2(32, 26, 74)) + at(20, -26, 20, 1, chicken2(4, 46)) + at(12, 36, 0, 1, salad(36, 22, 75, { leaves: 12, tom: 4, cuc: 4, pep: 3 }))),
    fish_quinoa: () => onPlate(at(-4, -34, -6, 1, whiteFish()) + at(38, -56, 30, 0.8, lemon()) + at(-34, 26, 0, 1, quinoa(28, 24, 76)) + at(32, 28, 0, 1, rootVeg(77))),
    pasta_bolognese: () => G(C, C, 0, 1, bowl(96, "#fbf6ec")) + at(0, 0, 0, 1, Array.from({ length: 4 }, (_, i) => `<g transform="rotate(${i * 47}) scale(${1.25 + i * 0.12})">${pasta(78 + i * 7)}</g>`).join(""), false) + at(0, 2, 0, 1, `<path d="${blob(30, 26, 0.3, 79)}" fill="url(#pl-sauce)"/>` + beefSauce(79) + scatter(30, 26, 4, 80, (x, y, a) => G(x, y, a, 0.8, leaf("#3f8a3a")))),
    big_salad_pita_egg: () => onPlate(at(-6, -8, 0, 1, salad(52, 42, 82, { leaves: 24, tom: 8, cuc: 8, pep: 5 })) + at(-50, 42, 20, 0.6, pita2(40, 83)) + at(40, 40, 0, 1, eggHalf() + G(10, -14, 30, 1, eggHalf())) + at(48, -40, 0, 1, tahiniBowl(13)) + at(-6, 24, 30, 0.7, chicken2(3, 38)), 1.14),
    // נשנוש שני
    muffin_veg: () => onSide(84, at(-18, -12, 0, 1.15, muffin()) + at(30, 32, 0, 1.4, carrotStick(26) + G(6, 9, 10, 1, kohlrabi(24)) + G(-4, -10, -10, 1, carrotStick(22))), 1.2),
    choc_coffee: () => at(-34, -26, 0, 1.12, coffeeCup(28), false) + at(46, 48, 0, 1, sidePlate(46) + G(0, 0, 0, 1.45, chocolate(2)), false),
    carrots_hummus: () => onSide(86, at(-18, -14, 0, 1.05, hummusBowl(30)) + at(36, 34, 0, 1.2, scatter(18, 14, 6, 84, (x, y, a) => G(x, y, a * 0.3 - 30, 1, babyCarrot())) + G(-10, 26, 20, 1, kohlrabi(22))), 1.15),
    small_toast: () => onSide(84, at(0, 0, -6, 1.35, toast(85) + G(-6, 6, 0, 1, tomatoSlice(7)) + G(7, 10, 0, 1, tomatoSlice(7))), 1.15),
    bread_pb_honey: () => onSide(84, at(0, 4, -6, 1.35, bread('whole', 86) + G(0, 3, 0, 1, smear('pb', 20, 24, 87)) + G(0, 0, 0, 1, honeyDrizzle(24))), 1.15),
    choc_almonds_coffee: () => at(-36, -28, 0, 1.12, coffeeCup(28), false) + at(46, 46, 0, 1, sidePlate(46) + G(-4, -6, 0, 1.2, chocolate(2)) + G(-4, 20, 0, 1, scatter(14, 6, 5, 87, (x, y, a) => G(x, y, a, 1.1, almond()))), false),
    ricecakes_cheese_pepper: () => onPlate(at(-26, -22, 0, 1.15, riceCake2(88) + G(0, 0, 0, 1, smear('cheese', 14, 12, 90)) + G(-5, 2, 0, 0.9, cucSlice(8)) + G(8, -4, 0, 0.9, cucSlice(8))) + at(22, -28, 0, 1.15, riceCake2(89) + G(0, 0, 0, 1, smear('cheese', 14, 12, 91)) + G(0, 0, 0, 1, pepperStrip('#ef6a3a', 18))) + at(-24, 34, 0, 1, cucSlice(9) + G(14, 4, 0, 1, cucSlice(9))) + at(22, 36, 0, 1.1, pepperStrip('#ef6a3a', 22) + G(4, 8, 0, 1, pepperStrip('#f6c642', 20))), 1.12),
    // משהו מתוק
    choc_yogurt: () => at(0, 18, 0, 1.25, puddingCup('#6b3a22', '#efe3d6'), false),
    protein_pudding: () => at(0, 18, 0, 1.25, puddingCup('#c99a6a', '#f6f1ff'), false),
    cookie_tea: () => at(-32, -30, 0, 1.1, teaCup(26), false) + at(44, 44, 0, 1, sidePlate(46) + G(0, 0, 0, 1.25, cookie()), false),
    choc_berries: () => onSide(84, at(-26, -18, -10, 1.3, chocolate(2)) + [[14, 8], [30, 2], [24, 22], [8, 30], [40, 26], [44, 10], [30, 38]].map(([x, y]) => at(x, y, 0, 1.25, blueberry())).join("") + [[-8, 26, -20], [20, 46, 30], [48, 40, 10]].map(([x, y, a]) => at(x, y, a, 1.3, strawberry())).join(""), 1.15),
    small_bar: () => onSide(80, at(0, 4, -8, 0.95, proteinBar2(50, 26)), 1.12),
    ice_pop: () => onSide(80, at(0, -4, 0, 1.1, popsicle()), 1.15),
    baked_apple: () => onSide(84, at(0, 0, 0, 1.3, bakedApple()), 1.2),
    plant_pudding: () => at(0, 18, 0, 1.25, puddingCup('#f2e2bf', '#e6f4e7'), false),
    // ארוחה קטנה נוספת
    half_pita_eggs: () => onPlate(at(-14, -6, 0, 0.98, pita2(40, 94, true)) + at(22, 8, 0, 1, eggHalf()) + at(44, -8, 30, 1, eggHalf()) + at(36, 26, -20, 1, eggHalf()) + at(12, 30, 40, 1, eggHalf()) + at(-36, 32, -20, 1.2, carrotStick(26) + G(2, 9, 4, 1, kohlrabi(22)) + G(-2, -9, -6, 1, carrotStick(22))) + at(-6, 52, 0, 1.2, cucSlice(8) + G(14, 2, 0, 1, cucSlice(8)))),
};

// ---------- which picture belongs to which menu option ----------
// [1,300 plan, 1,500 plan] or one picture for both. "Something light" (snack1 F) has none – it is what was picked
const NMP_MAP = {
    meal1: { A: ['shakshuka', 'eggs_bread_avocado'], B: ['tortilla', 'tuna_salad'], C: ['yogurt_bowl', 'oatmeal'], D: 'pita_spread_veg', E: ['pita_eggs_cheese', 'pita_eggs_avocado'], F: 'chicken_rice_salad', G: 'cheese_toast_egg', H: 'spelt_gouda_pb' },
    snack1: { A: ['apple_nuts', 'date_nuts'], B: ['pudding_pb', 'yogurt_fruit'], C: ['ricecakes_cheese', 'protein_bar'], D: ['half_pita_spread', 'pita_spread'], E: 'cereal_milk' },
    meal2: { A: ['chicken_rice_greens', 'chicken_rice_salad2'], B: ['salmon_potato', 'fish_quinoa'], C: ['tofu_lentils', 'pasta_bolognese'], D: ['big_salad_pita', 'big_salad_pita_egg'] },
    snack2: { A: ['muffin_veg', 'bread_pb_honey'], B: ['choc_coffee', 'choc_almonds_coffee'], C: ['carrots_hummus', 'ricecakes_cheese_pepper'], D: 'small_toast' },
};
// "something sweet" – the same in both snacks and both plans
const NMP_SWEET = { G: 'choc_yogurt', H: 'protein_pudding', I: 'cookie_tea', J: 'choc_berries', K: 'small_bar', L: 'ice_pop', M: 'baked_apple', N: 'plant_pudding' };
// the extra small meal (NEW_ME_SIDE_OPTIONS)
const NMP_SIDE = { pita: 'pita_spread', yogurt: 'yogurt_fruit', rice: 'ricecakes_cheese', cereal: 'cereal_milk', egg: 'half_pita_eggs' };

function nmpDishId(key) {
    const m = /^p(1300|1500)_(meal1|snack1|meal2|snack2)_([A-N])$/.exec(key || '');
    if (!m) return null;
    let id = (m[2] === 'snack1' || m[2] === 'snack2') && NMP_SWEET[m[3]] ? NMP_SWEET[m[3]] : null;
    if (!id) { const v = (NMP_MAP[m[2]] || {})[m[3]]; id = Array.isArray(v) ? v[m[1] === '1500' ? 1 : 0] : v || null; }
    return id && DISHES[id] ? id : null;
}
// the meal is not what is drawn any more: a diet changed something in it (gluten-free, vegan, lower carb…) or what is
// liked brought another protein / carb / fat. Liked vegetables in the salad, or one part of "rice / quinoa", keep the picture
function nmpChanged(key) {
    if (typeof nmcSwapOne !== 'function' || typeof NEW_ME_INGREDIENTS === 'undefined') return false;
    const ings = NEW_ME_INGREDIENTS[key];
    if (!ings || !ings.length) return false;
    const diets = typeof nmcState === 'function' ? nmcState().d : [];
    return ings.some(([ing, q, u]) => { const r = nmcSwapOne(ing, q, u, diets, key); return !!(r.major || (r.by && r.by !== 'like')); });
}
function nmpForKey(key) { const id = nmpDishId(key); return id && !nmpChanged(key) ? id : null; }
// it = nmItemInfo(...) – a meal of one's own (or from the assistant) never has a picture
function nmpForItem(it) { return it && !it.custom && it.key ? nmpForKey(it.key) : null; }
function nmpForSide(sideId) { const id = NMP_SIDE[sideId]; return id && DISHES[id] ? id : null; }

// the shared gradients / shadows - once in the page
function nmpDefs() {
    if (document.getElementById('nmp-defs')) return;
    const d = document.createElement('div');
    d.id = 'nmp-defs';
    d.setAttribute('aria-hidden', 'true');
    d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
    d.innerHTML = PL_DEFS;
    document.body.appendChild(d);
}
const nmpCache = new Map();
function nmpSvg(id) {
    if (!nmpCache.has(id)) nmpCache.set(id, `<svg class="nmp-svg" viewBox="0 0 240 240" aria-hidden="true" focusable="false">${DISHES[id]()}</svg>`);
    return nmpCache.get(id);
}
// the picture: a button that opens it big (cards), or just the picture (inside another button, like the swap list)
function nmpPicHtml(id, opts) {
    if (!id || !DISHES[id]) return '';
    nmpDefs();
    const o = opts || {};
    const cls = 'nmp-pic' + (o.size ? ' nmp-' + o.size : '');
    if (o.still) return `<span class="${cls}" aria-hidden="true">${nmpSvg(id)}</span>`;
    return `<button type="button" class="${cls}" data-nmp="${id}" onclick="nmpZoom(this)" aria-label="${nmEsc(t('nmp_pic_label'))}" title="${nmEsc(t('nmp_pic_label'))}">${nmpSvg(id)}</button>`;
}
// name + text beside the picture (or just them, when there is no picture)
function nmpRowHtml(id, inner, opts) {
    if (!id) return inner;
    const tag = opts && opts.still ? 'span' : 'div';
    return `<${tag} class="nmp-row"><${tag} class="nmp-main">${inner}</${tag}>${nmpPicHtml(id, opts)}</${tag}>`;
}
// big, with the meal's name and text from its card
function nmpZoom(btn) {
    const id = btn && btn.dataset.nmp;
    if (!id || !DISHES[id] || typeof nmOpenSheet !== 'function') return;
    const card = btn.closest('.nm-meal, .nml-card, .nmq-card');
    const txt = sel => { const el = card && card.querySelector(sel); return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; };
    const name = txt('.nm-option-name'), text = txt('.nm-option-text');
    nmpDefs();
    nmOpenSheet(`
        <div class="nmp-big">${nmpSvg(id)}</div>
        ${name ? `<h4 class="nmp-big-name">${nmEsc(name)}</h4>` : ''}
        ${text && text !== name ? `<p class="nm-fine nmp-big-text">${nmEsc(text)}</p>` : ''}
        <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('nm_back'))}</button>`, 'nmp-sheet');
}
Object.assign(window, { nmpDishId, nmpChanged, nmpForKey, nmpForItem, nmpForSide, nmpPicHtml, nmpRowHtml, nmpZoom, NMP_DISH_IDS: Object.keys(DISHES) });

})();
