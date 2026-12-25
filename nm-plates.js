// 🍽️ NOT10 Nourish+ – a drawn picture for every meal of the menu (her request 2026-12-21: "תמונות של הכל… לכל ארוחה
// תמונה שאנשים יראו ממש מה שהם הולכים לאכול"; all 45 approved 2026-12-22). One SVG (viewBox 240×240) per menu option,
// built from food parts and seeded, so a meal always looks the same. Since 2026-12-22 every choice has its picture: a meal
// that a diet or the liked foods changed is drawn from the same parts by what is really on the plate (nmpComposeSvg,
// approved card by card). No picture only for a meal of one's own and "something light". Spreads to choose show one example.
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
<radialGradient id="pl-tofu" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#fffdf6"/><stop offset=".7" stop-color="#f8f0dc"/><stop offset="1" stop-color="#ecdcb8"/></radialGradient>
<radialGradient id="pl-rice3" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".65" stop-color="#f7f3ea"/><stop offset="1" stop-color="#e4dcc9"/></radialGradient>
<radialGradient id="pl-steak" cx=".5" cy=".5" r=".62"><stop offset="0" stop-color="#eaa99a"/><stop offset=".6" stop-color="#d48573"/><stop offset="1" stop-color="#b0604c"/></radialGradient>
<linearGradient id="pl-avoS" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#4f7d2c"/><stop offset=".12" stop-color="#93c04a"/><stop offset=".35" stop-color="#d4e486"/><stop offset="1" stop-color="#f6f3c6"/></linearGradient>
<radialGradient id="pl-sweet" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#ffc47a"/><stop offset=".7" stop-color="#f69a42"/><stop offset="1" stop-color="#e27c28"/></radialGradient>
<radialGradient id="pl-pita3" cx=".42" cy=".38" r=".72"><stop offset="0" stop-color="#fbf0d8"/><stop offset=".6" stop-color="#f3dcae"/><stop offset=".9" stop-color="#e5bf82"/><stop offset="1" stop-color="#d4a564"/></radialGradient>
<radialGradient id="pl-rcake" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#fffaf0"/><stop offset=".8" stop-color="#f5ead0"/><stop offset="1" stop-color="#e6d2a6"/></radialGradient>
<linearGradient id="pl-can" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6f7fa"/><stop offset=".45" stop-color="#b6bac5"/><stop offset=".7" stop-color="#eaebf0"/><stop offset="1" stop-color="#9a9eab"/></linearGradient>
<radialGradient id="pl-tuna" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#f3dcc4"/><stop offset="1" stop-color="#dcb08c"/></radialGradient>
<linearGradient id="pl-rtdc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a3320"/><stop offset=".42" stop-color="#8d5a38"/><stop offset="1" stop-color="#4e2c1a"/></linearGradient>
<linearGradient id="pl-rtdv" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e6cfa4"/><stop offset=".42" stop-color="#fbeed2"/><stop offset="1" stop-color="#dcc296"/></linearGradient>
<linearGradient id="pl-rtdl1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff7aa8"/><stop offset=".55" stop-color="#b665e8"/><stop offset="1" stop-color="#7b56e0"/></linearGradient>
<linearGradient id="pl-rtdl2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5fd3c6"/><stop offset=".55" stop-color="#4aa6e8"/><stop offset="1" stop-color="#6a7be6"/></linearGradient>
<linearGradient id="pl-rtdsh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset=".25" stop-color="#ffffff" stop-opacity=".45"/><stop offset=".4" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
<clipPath id="pl-rtd-clip"><path d="M-10 -56C-10 -46 -26 -44 -26 -30C-26 -14 -20 -8 -20 4C-20 16 -26 22 -26 40L-26 58Q-26 68 -16 68L16 68Q26 68 26 58L26 40C26 22 20 16 20 4C20 -8 26 -14 26 -30C26 -44 10 -46 10 -56Z"/></clipPath>
<linearGradient id="pl-shkm" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b98a62"/><stop offset=".45" stop-color="#d6ab82"/><stop offset="1" stop-color="#a87a52"/></linearGradient>
<linearGradient id="pl-teaam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c9731f"/><stop offset=".45" stop-color="#e59a3c"/><stop offset="1" stop-color="#b8661a"/></linearGradient>
<radialGradient id="pl-bisc" cx=".45" cy=".4" r=".75"><stop offset="0" stop-color="#f6d79a"/><stop offset=".7" stop-color="#e9b867"/><stop offset="1" stop-color="#d49a48"/></radialGradient>
<linearGradient id="br-ctop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#946141"/><stop offset="1" stop-color="#6a3f25"/></linearGradient>
<radialGradient id="sw-van" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fffaf0"/><stop offset=".7" stop-color="#f7e6bf"/><stop offset="1" stop-color="#e9cf98"/></radialGradient>
<linearGradient id="sw-glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="rgba(205,225,245,.55)"/><stop offset=".45" stop-color="rgba(240,248,255,.25)"/><stop offset="1" stop-color="rgba(190,212,235,.55)"/></linearGradient>
<linearGradient id="sw-milk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8805a"/><stop offset="1" stop-color="#8f5a38"/></linearGradient>
<linearGradient id="sw-cake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e3d24"/><stop offset="1" stop-color="#4a2716"/></linearGradient>
<radialGradient id="sw-rug" cx=".45" cy=".3" r=".8"><stop offset="0" stop-color="#f6cd86"/><stop offset=".7" stop-color="#dc9c4b"/><stop offset="1" stop-color="#b8752e"/></radialGradient>
<linearGradient id="sw-cone" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d99a4c"/><stop offset=".5" stop-color="#efc27c"/><stop offset="1" stop-color="#cf8d3f"/></linearGradient>
<radialGradient id="sw-serve" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#ffffff"/><stop offset=".65" stop-color="#fbf3e2"/><stop offset="1" stop-color="#eedfbf"/></radialGradient>
<radialGradient id="sw-pral" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#b8814c"/><stop offset=".7" stop-color="#7d4a28"/><stop offset="1" stop-color="#5a321b"/></radialGradient>
<radialGradient id="sw-oreo" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#4d3224"/><stop offset="1" stop-color="#2c1a12"/></radialGradient>
<radialGradient id="sw-cookie" cx=".45" cy=".4" r=".75"><stop offset="0" stop-color="#f3cb85"/><stop offset=".75" stop-color="#e2a85c"/><stop offset="1" stop-color="#cf8f45"/></radialGradient>
<linearGradient id="br-cfront" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a321d"/><stop offset="1" stop-color="#3c2012"/></linearGradient>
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
// tofu cubes (her note 12-22: "הטופו נראה רע"): soft white-cream cubes seen a little from the side, lightly golden on the
// sides, with sesame and green onion on top
function tofu(n = 6, seed = 8) {
    const r = rng(seed); let out = '';
    const cols = n <= 4 ? 2 : 3, rows = Math.ceil(n / cols);
    const cube = (x, y, a) => `<g transform="translate(${N(x)} ${N(y)}) rotate(${N(a)})"><path d="M-8.5 -8.5L8.5 -8.5L11.5 -5.5L11.5 11.5L-5.5 11.5L-8.5 8.5Z" fill="#e8cc92"/><path d="M8.5 -8.5L11.5 -5.5L11.5 11.5L8.5 8.5Z" fill="#dbb470"/><path d="M-8.5 8.5L8.5 8.5L11.5 11.5L-5.5 11.5Z" fill="#d0a55e"/><rect x="-8.5" y="-8.5" width="17" height="17" rx="1.8" fill="url(#pl-tofu)" stroke="#e8d9b6" stroke-width=".7"/><path d="M-6 -5.5h8" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" opacity=".9"/></g>`;
    const pos = [];
    for (let i = 0; i < n; i++) pos.push([(i % cols - (cols - 1) / 2) * 22 + (r() - 0.5) * 3, (Math.floor(i / cols) - (rows - 1) / 2) * 22 + (r() - 0.5) * 3, (r() - 0.5) * 24]);
    // the back row first, so the cubes in front lie over them
    pos.sort((p, q) => p[1] - q[1]).forEach(([x, y, a]) => { out += cube(x, y, a); });
    const w = (cols - 1) * 11 + 9, h = (rows - 1) * 11 + 9;
    out += scatter(w, h, 10, seed + 3, (x, y, a, rn) => `<ellipse cx="${N(x)}" cy="${N(y)}" rx="1.3" ry=".7" transform="rotate(${N(a)} ${N(x)} ${N(y)})" fill="${rn() < 0.3 ? '#3a3530' : '#fbf3dc'}" stroke="#d9c79c" stroke-width=".3"/>`);
    out += scatter(w, h, 5, seed + 4, (x, y) => `<circle cx="${N(x)}" cy="${N(y)}" r="2" fill="none" stroke="#5aa64a" stroke-width="1.3"/>`);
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
// spaghetti (her note 12-22: "כל הפסטות לא נראות טוב"): long strands curled into a nest, each with a darker edge so the
// strands cross over each other
function pasta(seed = 17, R = 30) {
    const r = rng(seed); let out = '';
    const n = Math.round(14 + R * 0.6);
    for (let i = 0; i < n; i++) {
        const rad = R * (0.3 + r() * 0.7), a0 = r() * Math.PI * 2, sw = (0.7 + r() * 0.9) * Math.PI * (r() < 0.5 ? 1 : -1);
        const cx = (r() - 0.5) * R * 0.3, cy = (r() - 0.5) * R * 0.3;
        const x1 = cx + rad * Math.cos(a0), y1 = cy + rad * 0.9 * Math.sin(a0), x2 = cx + rad * Math.cos(a0 + sw), y2 = cy + rad * 0.9 * Math.sin(a0 + sw);
        const d = `M${N(x1)} ${N(y1)}A${N(rad)} ${N(rad * 0.9)} 0 ${Math.abs(sw) > Math.PI ? 1 : 0} ${sw > 0 ? 1 : 0} ${N(x2)} ${N(y2)}`;
        out += `<path d="${d}" stroke="#c99a3c" stroke-width="4" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#f5d57e" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
    }
    return out;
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
// honey as a small glossy pool (her note 12-22: the line on the oatmeal looked like a worm)
const honeyDrizzle = (w = 30) => { const line = `M${N(-w * 0.5)} ${N(-w * 0.1)}C${N(-w * 0.25)} ${N(-w * 0.3)} ${N(-w * 0.1)} ${N(w * 0.18)} ${N(w * 0.12)} ${N(-w * 0.04)}S${N(w * 0.38)} ${N(-w * 0.2)} ${N(w * 0.5)} ${N(w * 0.06)}`; return `<path d="${blob(w * 0.36, w * 0.22, 0.45, 77, 11)}" fill="#e2981c" opacity=".3"/><path d="${blob(w * 0.24, w * 0.14, 0.4, 78, 9)}" fill="#f2b236" opacity=".42"/><path d="${line}" stroke="#d98f1e" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".55"/><path d="${line}" stroke="#ffd36b" stroke-width="1" fill="none" stroke-linecap="round"/><ellipse cx="${N(-w * 0.08)}" cy="${N(-w * 0.05)}" rx="${N(w * 0.08)}" ry="${N(w * 0.025)}" fill="#fff8e0" opacity=".6"/>`; };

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
// ---------- the big snack choice (2026-12-24): a protein drink, popcorn, peanut puffs, edamame, protein ice cream ----------
// 🥤 a ready protein drink (her ask 2026-12-25, with a photo: "משקה חלבון אני רוצה שתעשה משהו ממש בסגנון הזה"): a curved
// plastic bottle, a ridged cap, a chocolate (or vanilla) top and a bright label with a big number – no name on it
const RTD_BODY = 'M-10 -56C-10 -46 -26 -44 -26 -30C-26 -14 -20 -8 -20 4C-20 16 -26 22 -26 40L-26 58Q-26 68 -16 68L16 68Q26 68 26 58L26 40C26 22 20 16 20 4C20 -8 26 -14 26 -30C26 -44 10 -46 10 -56Z';
function rtdBottle(top = 'url(#pl-rtdc)', label = 'url(#pl-rtdl1)', cap = '#6a4bc6', num = '25') {
    let ridges = '';
    for (let x = -10; x <= 10; x += 4) ridges += `<path d="M${x} -76V-62" stroke="rgba(0,0,0,.18)" stroke-width="1.2"/>`;
    return `<ellipse cx="0" cy="70" rx="34" ry="6" fill="rgba(60,30,80,.16)"/>`
        + `<path d="${RTD_BODY}" fill="${top}"/>`
        + `<g clip-path="url(#pl-rtd-clip)"><path d="M-30 -18Q0 -26 30 -18V52Q0 44 -30 52Z" fill="${label}"/><path d="M-30 -18Q0 -26 30 -18" stroke="#ffffff" stroke-opacity=".75" stroke-width="2" fill="none"/>`
        + `<path d="M-30 52Q0 44 30 52" stroke="#ffffff" stroke-opacity=".6" stroke-width="1.6" fill="none"/><rect x="-30" y="-60" width="60" height="130" fill="url(#pl-rtdsh)"/></g>`
        + `<text x="0" y="22" text-anchor="middle" direction="ltr" font-family="system-ui,-apple-system,'Segoe UI',Arial,sans-serif" font-weight="900" font-size="27" fill="#ffffff" letter-spacing="-1">${num}</text>`
        + `<text x="0" y="36" text-anchor="middle" direction="ltr" font-family="system-ui,-apple-system,'Segoe UI',Arial,sans-serif" font-weight="800" font-size="9" fill="#ffffff" opacity=".9">g</text>`
        + `<path d="M-12 -4h24" stroke="#ffffff" stroke-opacity=".8" stroke-width="2.4" stroke-linecap="round"/>`
        + `<rect x="-13" y="-62" width="26" height="8" rx="2" fill="${cap}" opacity=".85"/><rect x="-12" y="-78" width="24" height="17" rx="4" fill="${cap}"/>${ridges}<rect x="-12" y="-78" width="24" height="4" rx="2" fill="#ffffff" opacity=".28"/>`;
}
// 🧴 protein powder in a shaker (her pick 2026-12-25: picture 2 "כאבקת חלבון אם מישהו רוצה במקום"): a clear shaker with a
// chocolate shake inside, measuring lines, a lid with a flip spout and a loop
function shakerBottle() {
    const top = -28, bot = 62, wt = 28, wb = 24, lvl = top + 14;
    const xAt = y => wt - (wt - wb) * (y - top) / (bot - top);
    let ticks = '';
    for (let i = 0; i < 4; i++) { const y = lvl + 14 + i * 13; ticks += `<path d="M${N(xAt(y) - 9)} ${y}H${N(xAt(y) - 3)}" stroke="#f6efe8" stroke-width="1.6" stroke-linecap="round" opacity=".85"/>`; }
    let ridges = '';
    for (let x = -wt + 3; x <= wt - 3; x += 5) ridges += `<path d="M${x} ${top - 14}V${top - 3}" stroke="#6a4bc6" stroke-width="1.2"/>`;
    return `<ellipse cx="0" cy="${bot + 3}" rx="${wb + 12}" ry="6" fill="rgba(60,30,80,.16)"/>`
        + `<path d="M${N(-xAt(lvl) + 1.6)} ${lvl}L${-wb + 2} ${bot - 7}Q${-wb + 2} ${bot - 2} ${-wb + 7} ${bot - 2}L${wb - 7} ${bot - 2}Q${wb - 2} ${bot - 2} ${wb - 2} ${bot - 7}L${N(xAt(lvl) - 1.6)} ${lvl}Z" fill="url(#pl-shkm)"/>`
        + `<ellipse cx="0" cy="${lvl}" rx="${N(xAt(lvl) - 1.6)}" ry="4" fill="#e6c6a2"/>${ticks}`
        + `<path d="M${-wt} ${top}L${-wb} ${bot - 7}Q${-wb} ${bot} ${-wb + 7} ${bot}L${wb - 7} ${bot}Q${wb} ${bot} ${wb} ${bot - 7}L${wt} ${top}Z" fill="rgba(215,232,245,.18)" stroke="#c4d3e0" stroke-width="1.8"/>`
        + `<path d="M${-wt + 6} ${top + 6}L${-wb + 5} ${bot - 12}" stroke="#ffffff" stroke-opacity=".75" stroke-width="3.5" stroke-linecap="round"/>`
        + `<path d="M${-wt - 2} ${top - 15}Q0 ${top - 40} ${wt + 2} ${top - 15}Z" fill="#9a80e0"/>`
        + `<rect x="${-wt - 3}" y="${top - 16}" width="${(wt + 3) * 2}" height="16" rx="4" fill="#8466d8"/>${ridges}<rect x="${-wt - 3}" y="${top - 16}" width="${(wt + 3) * 2}" height="4" rx="2" fill="#a68ae8"/>`
        + `<path d="M4 ${top - 30}L14 ${top - 34}L18 ${top - 26}L8 ${top - 22}Z" fill="#6a4bc6"/>`
        + `<path d="M-20 ${top - 18}C-28 ${top - 40} -8 ${top - 46} -6 ${top - 27}" stroke="#6a4bc6" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
}
// ☕ tea (her pick 2026-12-25: picture 5, "התיון לצד השני ועדין יותר"): a glass mug from the side with amber tea, the handle
// on the left, a thin string over the rim on the right with a small light tag, and soft steam
function teaGlassMug() {
    const top = -30, bot = 34, w = 26, lvl = top + 10;
    const handle = `M${-w + 2} ${top + 10}C${-w - 22} ${top + 8} ${-w - 22} ${bot - 16} ${-w + 2} ${bot - 12}`;
    return `<ellipse cx="0" cy="${bot + 3}" rx="${w + 9}" ry="5" fill="rgba(60,30,80,.15)"/>`
        + `<path d="${handle}" stroke="#cfdbe6" stroke-width="7" fill="none" stroke-linecap="round"/><path d="${handle}" stroke="rgba(255,255,255,.75)" stroke-width="3" fill="none" stroke-linecap="round"/>`
        + `<path d="M${-w + 2} ${lvl}L${-w + 2} ${bot - 6}Q${-w + 2} ${bot - 2} ${-w + 6} ${bot - 2}L${w - 6} ${bot - 2}Q${w - 2} ${bot - 2} ${w - 2} ${bot - 6}L${w - 2} ${lvl}Z" fill="url(#pl-teaam)"/>`
        + `<ellipse cx="0" cy="${lvl}" rx="${w - 2}" ry="4.5" fill="#f0b45a"/>`
        + `<path d="M2 ${lvl + 7}h10v12q-5 3.5 -10 0Z" fill="#9a5a22" opacity=".45"/>`
        + `<path d="M${-w} ${top}L${-w} ${bot - 6}Q${-w} ${bot} ${-w + 6} ${bot}L${w - 6} ${bot}Q${w} ${bot} ${w} ${bot - 6}L${w} ${top}" fill="rgba(215,232,245,.18)" stroke="#c4d3e0" stroke-width="1.8"/>`
        + `<ellipse cx="0" cy="${top}" rx="${w}" ry="5" fill="none" stroke="#cfdbe6" stroke-width="1.8"/>`
        + `<path d="M${w - 7} ${top + 8}L${w - 7} ${bot - 10}" stroke="#ffffff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/>`
        + `<path d="M7 ${lvl + 7}Q10 ${top - 8} ${w + 1} ${top - 1}Q${w + 6} ${top + 5} ${w + 6} ${top + 13}" stroke="#d8cbb2" stroke-width=".8" fill="none"/>`
        + `<rect x="${w + 1.5}" y="${top + 13}" width="9" height="8" rx="1.6" fill="#fffdf7" stroke="#e2d6bf" stroke-width=".8"/><path d="M${w + 3.6} ${top + 17}h4.8" stroke="#d6bf94" stroke-width="1" stroke-linecap="round"/>`
        + `<path d="M-8 ${top - 10}c-6 -7 6 -11 0 -19M6 ${top - 8}c-6 -7 6 -11 0 -19" stroke="#c9bfe0" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".75"/>`;
}
// 🍪 a tea biscuit (her ask 2026-12-25: "עוגייה אחרת"): a rectangle with a scalloped edge, small holes in rows, golden
function teaBiscuit(seed = 141) {
    const W = 46, H = 32, r = rng(seed);
    let edge = '';
    const bump = 4;
    for (let x = -W / 2 + bump; x <= W / 2 - bump + 0.1; x += bump * 2) edge += `<circle cx="${N(x)}" cy="${-H / 2}" r="${bump}"/><circle cx="${N(x)}" cy="${H / 2}" r="${bump}"/>`;
    for (let y = -H / 2 + bump; y <= H / 2 - bump + 0.1; y += bump * 2) edge += `<circle cx="${-W / 2}" cy="${N(y)}" r="${bump}"/><circle cx="${W / 2}" cy="${N(y)}" r="${bump}"/>`;
    let holes = '';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) holes += `<circle cx="${N(-12 + i * 8)}" cy="${N(-7 + j * 7)}" r="1.1" fill="#b77a34" opacity="${N(0.6 + r() * 0.3)}"/>`;
    return `<rect x="${-W / 2 - 2}" y="${-H / 2 + 1}" width="${W + 4}" height="${H + 4}" rx="6" fill="rgba(60,30,80,.14)"/>`
        + `<g fill="#d9a352">${edge}</g><rect x="${-W / 2}" y="${-H / 2}" width="${W}" height="${H}" rx="3" fill="url(#pl-bisc)"/>`
        + `<rect x="${-W / 2 + 5}" y="${-H / 2 + 5}" width="${W - 10}" height="${H - 10}" rx="2.5" fill="none" stroke="#c98b3e" stroke-width=".9" opacity=".6"/>${holes}`;
}
// one popped corn: a soft cloud of puffs with one outline around all of them, a light shade inside, sometimes the golden hull
const popKernel = (x, y, a, r) => {
    const c = [];
    for (let i = 0; i < 5; i++) { const ang = i / 5 * Math.PI * 2 + r(); c.push([N(Math.cos(ang) * (2.6 + r() * 1.6)), N(Math.sin(ang) * (2.2 + r() * 1.4)), N(2.6 + r() * 1.6)]); }
    c.push([0, 0, 3.4]);
    const out = c.map(([cx, cy, rr]) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + N(rr + 0.8) + '" fill="#d9bf86"/>').join('');
    const fill = c.map(([cx, cy, rr]) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + rr + '" fill="' + (r() < 0.6 ? '#fffdf5' : '#fbf1d6') + '"/>').join('');
    const shade = '<path d="M' + N(c[1][0] - 1.5) + ' ' + N(c[1][1] + 1) + 'q2 1.6 4 0M' + N(c[3][0] - 1.5) + ' ' + N(c[3][1]) + 'q2 1.4 3.6 -.4" stroke="#ecdcb2" stroke-width=".9" fill="none" stroke-linecap="round"/>';
    const hull = r() < 0.5 ? '<path d="M' + N(c[0][0]) + ' ' + N(c[0][1] + c[0][2] - 1.2) + 'q1.6 1.8 3.2 .2l-1 -1.6z" fill="#e3a93a"/>' : '';
    return G(x, y, a, 1.55, out + fill + shade + hull);
};
// a blue bowl full to the top (the light snacks show well on it)
const snackBowl = r => bowl(r, '#d7e6f3', 'url(#pl-ceramic)');
function popcornBowl(r = 86, seed = 131) {
    return snackBowl(r) + SH(scatter(r * 0.7, r * 0.7, 58, seed, popKernel) + scatter(r * 0.48, r * 0.48, 30, seed + 1, popKernel) + scatter(r * 0.25, r * 0.25, 10, seed + 2, popKernel));
}
// peanut puffs: golden curved sticks with a few darker specks
const puff = (x, y, a, r) => {
    const L = 8 + r() * 3;
    return G(x, y, a, 1.45, '<path d="M' + N(-L) + ' 0Q' + N(-L) + ' -4.6 ' + N(-L / 2) + ' -4.3Q0 -3 ' + N(L / 2) + ' -4.5Q' + N(L) + ' -4.7 ' + N(L) + ' 0Q' + N(L) + ' 4.7 ' + N(L / 2) + ' 4.3Q0 3 ' + N(-L / 2) + ' 4.5Q' + N(-L) + ' 4.7 ' + N(-L) + ' 0Z" fill="' + (r() < 0.5 ? '#e8ad45' : '#eeb955') + '" stroke="#c98a2a" stroke-width=".8"/><path d="M' + N(-L + 3) + ' -1.8q' + N(L * 0.6) + ' -1.6 ' + N(L * 1.2) + ' 0" stroke="#f7d58a" stroke-width="1.3" fill="none" stroke-linecap="round"/><circle cx="' + N(-L / 3) + '" cy="1.6" r=".7" fill="#b9782a"/><circle cx="' + N(L / 3) + '" cy="1" r=".6" fill="#b9782a"/>');
};
function puffsBowl(r = 86, seed = 133) {
    return snackBowl(r) + SH(scatter(r * 0.68, r * 0.68, 44, seed, puff) + scatter(r * 0.45, r * 0.45, 22, seed + 1, puff) + scatter(r * 0.22, r * 0.22, 8, seed + 2, puff));
}
// shelled edamame (as in the text), two pods at the side so they are known at once, a few flakes of salt
function edamameBowl(r = 86, seed = 135) {
    const bean = (x, y, a, rn) => G(x, y, a, 1, '<ellipse rx="' + N(7 + rn() * 1.4) + '" ry="5.4" fill="' + (rn() < 0.5 ? '#8cc756' : '#79b846') + '" stroke="#5a9432" stroke-width=".9"/><ellipse cx="-2" cy="-1.8" rx="3" ry="1.5" fill="#c9eaa0" opacity=".8"/>');
    const beans = scatter(r * 0.7, r * 0.7, 70, seed, bean) + scatter(r * 0.45, r * 0.45, 30, seed + 4, bean) + scatter(r * 0.2, r * 0.2, 8, seed + 5, bean);
    const pods = G(-36, 34, -25, 1.45, edamame(1, 7)) + G(40, -30, 35, 1.45, edamame(1, 11));
    const salt = scatter(r * 0.7, r * 0.7, 30, seed + 2, (x, y, a) => '<rect x="' + N(x) + '" y="' + N(y) + '" width="1.8" height="1.8" fill="#ffffff" opacity=".95" transform="rotate(' + N(a) + ' ' + N(x) + ' ' + N(y) + ')"/>');
    return bowl(r, '#f5f1e8') + SH(beans + pods) + salt;
}
// two big scoops on top of the cup: vanilla in front, cocoa behind
const iceScoops = () => {
    const scoop = (cx, cy, rr, fill, edge, hi) => {
        let d = 'M' + (cx - rr) + ' ' + cy + 'A' + rr + ' ' + rr + ' 0 0 1 ' + (cx + rr) + ' ' + cy;
        const n = 6, st = rr * 2 / n;
        for (let i = 0; i < n; i++) d += 'q' + N(-st / 2) + ' ' + N(st * 0.5) + ' ' + N(-st) + ' 0';
        return '<path d="' + d + 'Z" fill="' + fill + '" stroke="' + edge + '" stroke-width="1.3"/><path d="M' + N(cx - rr * 0.6) + ' ' + N(cy - rr * 0.5) + 'q' + N(rr * 0.3) + ' ' + N(-rr * 0.3) + ' ' + N(rr * 0.65) + ' ' + N(-rr * 0.3) + '" stroke="' + hi + '" stroke-width="3.4" fill="none" stroke-linecap="round" opacity=".85"/>';
    };
    return scoop(16, -40, 27, '#a87452', '#8a5a3c', '#c99674') + scoop(-14, -34, 30, '#f7ecd6', '#e2cfa8', '#ffffff');
};

// ---------- more parts ----------
// pita (her note 12-22: "הפיתה לא נראית טוב"): a soft round bread, pale in the middle and golden to the edge, a puffed
// rim, a few toasted spots and a little flour; half a pita is a half moon with the pocket opening along the cut
function pita2(r = 40, seed = 4, half = false) {
    const ry = r * 0.92;
    const d = half ? `M${-r} 0A${r} ${N(ry)} 0 0 1 ${r} 0Q0 3 ${-r} 0Z` : blob(r, ry, 0.05, seed, 16);
    const rim = half
        ? `<path d="M${N(-r + 4.5)} -2A${N(r - 4.5)} ${N(ry - 4.5)} 0 0 1 ${N(r - 4.5)} -2" stroke="#fff4dc" stroke-width="3" fill="none" opacity=".55"/>`
        : `<path d="${blob(r - 4.5, ry - 4.5, 0.05, seed, 16)}" stroke="#fff4dc" stroke-width="3" fill="none" opacity=".5"/><path d="${blob(r - 7.5, ry - 7.5, 0.05, seed, 16)}" stroke="#dcb47a" stroke-width="1.2" fill="none" opacity=".35"/>`;
    const rn = rng(seed + 2); let spots = '';
    for (let i = 0; i < (half ? 6 : 11); i++) {
        const a = rn() * Math.PI * 2, dd = Math.sqrt(rn()) * 0.72, x = Math.cos(a) * r * dd;
        let y = Math.sin(a) * ry * dd;
        if (half) y = -Math.abs(y) * 0.85 - 7;
        const w = 2.5 + rn() * 4.5, h = 1.8 + rn() * 3;
        spots += `<ellipse cx="${N(x)}" cy="${N(y)}" rx="${N(w)}" ry="${N(h)}" transform="rotate(${N(rn() * 180)} ${N(x)} ${N(y)})" fill="#c48a4a" opacity="${N(0.22 + rn() * 0.25)}"/>`;
    }
    const flour = scatter(r * 0.7, ry * (half ? 0.6 : 0.7), half ? 8 : 16, seed + 3, (x, y, a, rn2) => { const yy = half ? -Math.abs(y) - 6 : y; return `<circle cx="${N(x)}" cy="${N(yy)}" r="${N(0.5 + rn2() * 0.6)}" fill="#fffaf0" opacity=".8"/>`; });
    const pocket = half ? `<path d="M${N(-r + 3)} -.5Q0 -6.5 ${N(r - 3)} -.5Q0 1.8 ${N(-r + 3)} -.5Z" fill="#a8743f" opacity=".5"/><path d="M${N(-r + 5)} -1.4Q0 -7.4 ${N(r - 5)} -1.4" stroke="#f9ead0" stroke-width="1.5" fill="none" stroke-linecap="round"/>` : '';
    return `<path d="${d}" fill="url(#pl-pita3)" stroke="#c99556" stroke-width="1.1"/>${rim}${spots}${flour}${pocket}`;
}
const SMEAR = { choc: ['#5b2f19', '#8a4f2e', '#2f170c'], pb: ['#c07f3e', '#e3b072', '#8f5526'], hummus: ['#d9b97c', '#f0dcb0', '#a8854c'], cheese: ['#f4f0e6', '#ffffff', '#d8d0bf'], labneh: ['#f4f0e6', '#ffffff', '#d8d0bf'], jam: ['#de3550', '#f694a6', '#a81d36'] };
// a spread that is really spread: knife swipes, a little shine, and its own toppings
function smear(kind, rx, ry, seed = 5) {
    const [base, hi, lo] = SMEAR[kind];
    const r = rng(seed);
    let ridges = '';
    for (let i = 0; i < (kind === 'jam' ? 0 : 4); i++) {
        const y = -ry * 0.55 + i * ry * 0.36 + (r() - 0.5) * 2, w = rx * (0.7 - Math.abs(i - 1.5) * 0.12), bend = 1.5 + r() * 2.5;
        ridges += `<path d="M${N(-w)} ${N(y)}Q0 ${N(y - bend)} ${N(w)} ${N(y)}" stroke="${lo}" stroke-opacity=".16" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M${N(-w)} ${N(y - 1.3)}Q0 ${N(y - bend - 1.3)} ${N(w)} ${N(y - 1.3)}" stroke="${hi}" stroke-opacity=".5" stroke-width="1.2" fill="none" stroke-linecap="round"/>`;
    }
    let extra = '';
    if (kind === 'hummus') extra = `<path d="${blob(rx * 0.4, ry * 0.32, 0.3, seed + 3, 8)}" fill="#c9a12a" opacity=".6"/>` + scatter(rx * 0.6, ry * 0.5, 7, seed + 4, (x, y) => `<circle cx="${N(x)}" cy="${N(y)}" r="1.1" fill="#b8532a"/>`) + scatter(rx * 0.6, ry * 0.5, 5, seed + 5, (x, y, a) => `<path d="M${N(x)} ${N(y)}l2.4 -1.2" stroke="#4f8a3a" stroke-width="1.6" stroke-linecap="round" transform="rotate(${N(a)} ${N(x)} ${N(y)})"/>`);
    if (kind === 'labneh') extra = `<path d="${blob(rx * 0.34, ry * 0.26, 0.35, seed + 3, 8)}" fill="#d9b43c" opacity=".5"/>` + scatter(rx * 0.75, ry * 0.65, 26, seed + 4, (x, y, a, rn) => `<circle cx="${N(x)}" cy="${N(y)}" r="${N(0.6 + rn() * 0.6)}" fill="${rn() < 0.6 ? '#6f7d3c' : '#9a7a44'}"/>`);
    if (kind === 'jam') extra = scatter(rx * 0.6, ry * 0.55, 6, seed + 6, (x, y, a) => `<path d="${blob(2.8, 2.2, 0.5, Math.round(a) + 7, 6)}" transform="translate(${N(x)} ${N(y)})" fill="#f0637a"/>`) + scatter(rx * 0.7, ry * 0.65, 14, seed + 8, (x, y) => `<ellipse cx="${N(x)}" cy="${N(y)}" rx=".7" ry=".45" fill="#f7d27a" opacity=".85"/>`) + `<ellipse cx="${N(-rx * 0.3)}" cy="${N(-ry * 0.35)}" rx="${N(rx * 0.28)}" ry="${N(ry * 0.12)}" fill="#fff" opacity=".35"/>`;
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
// a rice mound (her note 12-22: "האורז לא נראה טוב"): a soft white dome, light on top and shaded at the edge, grains with
// a soft shadow under each (no outlines), and a little parsley
function rice2(rx = 30, ry = 24, seed = 11) {
    const shape = blob(rx, ry, 0.12, seed);
    const rn = rng(seed + 2), count = Math.round(rx * ry / 3.4);
    let grains = '';
    for (let i = 0; i < count; i++) {
        const a = rn() * Math.PI * 2, d = Math.sqrt(rn()) * 0.9, x = Math.cos(a) * rx * d, y = Math.sin(a) * ry * d, ang = rn() * 180;
        const shade = (x / rx + y / ry) * 0.5;
        const fill = shade > 0.35 ? '#eee8db' : shade > 0 ? '#f9f6ef' : '#ffffff';
        grains += `<g transform="translate(${N(x)} ${N(y)}) rotate(${N(ang)})"><ellipse cx=".5" cy=".8" rx="2.9" ry="1.25" fill="#d6cdb7" opacity=".5"/><ellipse rx="2.9" ry="1.2" fill="${fill}"/></g>`;
    }
    const parsley = scatter(rx * 0.55, ry * 0.45, 4, seed + 5, (x, y, a) => `<path d="M${N(x)} ${N(y)}l2.4 -1.4" stroke="#4f8a3a" stroke-width="1.6" stroke-linecap="round" transform="rotate(${N(a)} ${N(x)} ${N(y)})"/>`);
    return `<path d="${shape}" transform="translate(1.5 2.5)" fill="rgba(80,60,30,.14)"/><path d="${shape}" fill="url(#pl-rice3)"/>${grains}${parsley}`;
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
    const lid = ''; // no lid (her note 12-22: what was above the cup did not look good)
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
// a puffed rice cake (her note 12-22: "לא נראה טוב הפריכיות"): light and airy - soft puffed grains packed together with no
// dark outlines, and a pale golden edge
function riceCake2(seed = 61, r = 22) {
    const rn = rng(seed); let grains = '';
    for (let gy = -r; gy <= r; gy += 4.2) for (let gx = -r; gx <= r; gx += 4.8) {
        const x = gx + (rn() - 0.5) * 2 + (Math.round(gy / 4.2) % 2 ? 2.4 : 0), y = gy + (rn() - 0.5) * 1.8;
        if (x * x + y * y > (r - 2.6) * (r - 2.6)) continue;
        const ex = 2.5 + rn() * 0.8, ey = 1.9 + rn() * 0.5, a = rn() * 180, toast = rn() < 0.18;
        grains += `<g transform="translate(${N(x)} ${N(y)}) rotate(${N(a)})"><ellipse cx=".5" cy=".7" rx="${N(ex)}" ry="${N(ey)}" fill="#d8c08e" opacity=".5"/><ellipse rx="${N(ex)}" ry="${N(ey)}" fill="${toast ? '#f3dfb2' : '#fffaf0'}"/></g>`;
    }
    return `<circle r="${r}" fill="url(#pl-rcake)" stroke="#dcc493" stroke-width="1.2"/>${grains}<circle r="${N(r - 1.2)}" fill="none" stroke="#e9d4a6" stroke-width="1.4" opacity=".7"/>`;
}
// a chocolate-coated protein bar cut in two: the cut side shows the inside
// 🍫 the protein bar (her pick 12-25: option 16 "בלי השקדים") - a chocolate bar in 3D: top, front, a cut end with the layers inside
function bar3(x0, y0, L, H, d, o = {}) {
    const dx = d, dy = -d * 0.6;
    const top = o.top || 'url(#br-ctop)', front = o.front || 'url(#br-cfront)', ink = o.ink || '#3c2012';
    const topF = `M${x0} ${y0}L${x0 + L} ${y0}L${N(x0 + L + dx)} ${N(y0 + dy)}L${N(x0 + dx)} ${N(y0 + dy)}Z`;
    const frontF = `M${x0} ${y0}H${x0 + L}V${y0 + H}Q${x0 + L} ${y0 + H + 2} ${x0 + L - 3} ${y0 + H + 2}H${x0 + 3}Q${x0} ${y0 + H + 2} ${x0} ${y0 + H}Z`;
    const endF = `M${x0 + L} ${y0}L${N(x0 + L + dx)} ${N(y0 + dy)}V${N(y0 + dy + H)}L${x0 + L} ${y0 + H + 1}Z`;
    let zig = '';
    if (o.drizzle) {
        const n = Math.max(4, Math.round(L / 9));
        for (let i = 0; i <= n; i++) { const t = i % 2 ? 0.82 : 0.18; zig += `${i ? 'L' : 'M'}${N(x0 + 5 + (L - 10) * i / n + dx * t)} ${N(y0 + dy * t)}`; }
    }
    const cut = o.cut ? `<path d="${endF}" fill="#f3e0b6" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>`
        + `<path d="M${x0 + L + 1.5} ${N(y0 + 3)}L${N(x0 + L + dx - 1.5)} ${N(y0 + dy + 2)}V${N(y0 + dy + H * 0.34)}L${x0 + L + 1.5} ${N(y0 + H * 0.4)}Z" fill="#d6913f"/>`
        + [[0.3, 0.62], [0.6, 0.75], [0.45, 0.5], [0.75, 0.6]].map(([t, v], i) => `<circle cx="${N(x0 + L + dx * t)}" cy="${N(y0 + dy * t + H * v)}" r="1.5" fill="${i % 2 ? '#b07a3e' : '#9a6a34'}"/>`).join('')
        : `<path d="${endF}" fill="${o.endFill || ink}"/>`;
    return `<ellipse cx="${N(x0 + L / 2 + dx / 2)}" cy="${y0 + H + 5}" rx="${N(L / 2 + 6)}" ry="5" fill="rgba(60,30,80,.15)"/>`
        + `<path d="${frontF}" fill="${front}"/><path d="${topF}" fill="${top}"/>`
        + (zig ? `<path d="${zig}" stroke="${o.drizzle}" stroke-width="2" fill="none" stroke-linejoin="round" stroke-linecap="round"/>` : '')
        + `<path d="M${x0 + 2} ${y0 + 0.8}H${x0 + L - 2}" stroke="rgba(255,255,255,.28)" stroke-width="1.6"/>` + cut;
}
const chocBar = (x0, y0, L) => bar3(x0, y0, L, 18, 20, { drizzle: '#e8cca0', cut: true });
// 🍦 the everyday sweets (her ask 2026-12-25) – a soft-serve cone, a scoop of ice cream, milk chocolate, a mini chocolate bar,
// pralines, sandwich cookies, a chocolate chip cookie, rugelach, a slice of chocolate cake, gummies
// a scoop of vanilla ice cream in a small glass bowl, with a rolled wafer
function iceBowl() {
    const scoop = `<path d="${blob(31, 27, 0.1, 211, 14)}" transform="translate(0 -14)" fill="url(#sw-van)"/>`
        + `<path d="M-26 -6q6 6 12 2q6 7 13 1q7 6 13 0q6 5 12 -2" stroke="#efdcae" stroke-width="3" fill="none" stroke-linecap="round"/>`
        + `<ellipse cx="-9" cy="-27" rx="9" ry="5" fill="#ffffff" opacity=".7"/>`;
    const wafer = `<g transform="translate(18 -30) rotate(28)"><rect x="-4" y="-26" width="8" height="40" rx="4" fill="#e9bf78" stroke="#c99550" stroke-width="1"/><path d="M-4 -18l8 -5M-4 -8l8 -5M-4 2l8 -5" stroke="#c99550" stroke-width="1"/></g>`;
    return `<ellipse cx="0" cy="44" rx="40" ry="7" fill="rgba(60,30,80,.15)"/>`
        + `<path d="M-14 40h28l-4 -8h-20Z" fill="url(#sw-glass)" stroke="#c4d3e0" stroke-width="1.4"/>`
        + `<path d="M-44 0Q-42 32 0 34Q42 32 44 0Z" fill="url(#sw-glass)" stroke="#c4d3e0" stroke-width="1.6"/>`
        + wafer + scoop
        + `<path d="M-44 0Q-42 32 0 34Q42 32 44 0" fill="none" stroke="#c4d3e0" stroke-width="1.6"/><path d="M-36 8Q-34 24 -20 29" stroke="#ffffff" stroke-opacity=".8" stroke-width="3" fill="none" stroke-linecap="round"/>`
        + `<ellipse cx="0" cy="0" rx="44" ry="9" fill="none" stroke="#d6e2ee" stroke-width="1.6"/>`;
}
// a soft-serve cone: a waffle cone with a grid, and the soft swirl in three rounds with a curl on top
function softServe() {
    let grid = '';
    for (let i = -5; i <= 5; i++) grid += `<path d="M${i * 9 - 30} -8L${i * 9 + 30} 60" stroke="#c98a3e" stroke-width="1.6"/><path d="M${i * 9 + 30} -8L${i * 9 - 30} 60" stroke="#c98a3e" stroke-width="1.6"/>`;
    const tier = (y, w, h, dx) => `<path d="M${N(dx - w)} ${y}Q${N(dx - w - 3)} ${N(y - h)} ${N(dx - w * 0.45)} ${N(y - h - 2)}H${N(dx + w * 0.45)}Q${N(dx + w + 3)} ${N(y - h)} ${N(dx + w)} ${y}Q${dx} ${N(y + 5)} ${N(dx - w)} ${y}Z" fill="url(#sw-serve)"/>`
        + `<path d="M${N(dx - w + 3)} ${N(y + 0.5)}Q${dx} ${N(y + 4.5)} ${N(dx + w - 3)} ${N(y + 0.5)}" stroke="#e3d2ae" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    return `<ellipse cx="0" cy="62" rx="20" ry="5" fill="rgba(60,30,80,.15)"/>`
        + `<clipPath id="sw-cone-cl"><path d="M-23 -6L23 -6L2 58Q0 61 -2 58Z"/></clipPath>`
        + `<path d="M-23 -6L23 -6L2 58Q0 61 -2 58Z" fill="url(#sw-cone)"/><g clip-path="url(#sw-cone-cl)">${grid}</g>`
        + `<path d="M-23 -6L-2 58" stroke="#b47732" stroke-width="1.4" opacity=".6"/>`
        + `<rect x="-26" y="-11" width="52" height="9" rx="4.5" fill="#d99c4f" stroke="#b47732" stroke-width="1.2"/>`
        + tier(-10, 27, 13, 0) + tier(-23, 21, 12, 2) + tier(-35, 14, 10, -1)
        + `<path d="M-6 -45Q-4 -57 6 -58Q2 -52 4 -46Z" fill="url(#sw-serve)"/>`
        + `<path d="M-19 -18Q-21 -26 -12 -30" stroke="#ffffff" stroke-width="3.2" fill="none" stroke-linecap="round" opacity=".9"/><circle cx="-8" cy="-38" r="2.4" fill="#ffffff" opacity=".85"/>`;
}
// milk chocolate: 4 squares (2×2), each with an embossed middle
function milkChoc() {
    const sq = (x, y) => bar3(x, y, 26, 7, 14, { top: 'url(#sw-milk)', front: '#7a4a2c', endFill: '#6b3f25' })
        + `<path d="M${x + 5} ${y - 2.2}L${x + 21} ${y - 2.2}L${N(x + 21 + 5.6)} ${N(y - 2.2 - 3.4)}L${N(x + 5 + 5.6)} ${N(y - 2.2 - 3.4)}Z" fill="#c48e64" opacity=".8"/>`;
    return sq(-30, -2) + sq(-2, -2) + sq(-16, 16) + sq(12, 16);
}
// a mini chocolate bar cut in two: chocolate ridges on top, the cut end shows nougat, caramel and peanuts
function miniBar(x0, y0, L, cut) {
    const H = 20, dx = 15, dy = -9;
    const P = (t, v) => `${N(x0 + L + dx * t)} ${N(y0 + dy * t + H * v)}`;
    let ridges = '';
    for (let i = 1; i < 4; i++) { const x = x0 + (L * i) / 4; ridges += `<path d="M${N(x)} ${y0}Q${N(x + dx * 0.5 + 2)} ${N(y0 + dy * 0.5 - 1.5)} ${N(x + dx)} ${N(y0 + dy)}" stroke="#2f180c" stroke-width="2.2" fill="none" opacity=".55"/>`; }
    const face = cut
        ? `<path d="M${P(0, 0)}L${P(1, 0)}L${P(1, 1)}L${P(0, 1.05)}Z" fill="#4a2716"/>`
            + `<path d="M${P(0.12, 0.5)}L${P(0.88, 0.5)}L${P(0.88, 0.86)}L${P(0.12, 0.9)}Z" fill="#f0d9ad"/>`
            + `<path d="M${P(0.12, 0.18)}L${P(0.88, 0.18)}L${P(0.88, 0.5)}L${P(0.12, 0.5)}Z" fill="#c97f2a"/>`
            + [[0.3, 0.32], [0.62, 0.28], [0.5, 0.4], [0.78, 0.38]].map(([t, v]) => `<ellipse cx="${N(x0 + L + dx * t)}" cy="${N(y0 + dy * t + H * v)}" rx="2.4" ry="1.7" fill="#e6b873" stroke="#a8722f" stroke-width=".7"/>`).join('')
        : '';
    return bar3(x0, y0, L, H, dx, { top: 'url(#br-ctop)', front: 'url(#br-cfront)', endFill: '#3c2012' }) + ridges + face;
}
// a hazelnut praline in a fluted brown paper cup: a crunchy chocolate ball with bits of nut
function praline(seed) {
    const r = rng(seed);
    let bits = '';
    for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 13; bits += `<ellipse cx="${N(Math.cos(a) * d)}" cy="${N(-9 + Math.sin(a) * d)}" rx="${N(1.2 + r() * 1.4)}" ry="${N(0.9 + r())}" fill="${r() < .55 ? '#d9a866' : '#4a2a16'}" transform="rotate(${N(r() * 180)} ${N(Math.cos(a) * d)} ${N(-9 + Math.sin(a) * d)})"/>`; }
    let flutes = '';
    for (let i = 0; i < 7; i++) { const x = -15 + i * 5; flutes += `<path d="M${x} 3L${N(x * 0.78)} 15" stroke="#5e3720" stroke-width="1.2"/>`; }
    let rim = 'M-17 3';
    for (let i = 0; i <= 12; i++) rim += `L${N(-17 + i * (34 / 12))} ${i % 2 ? 0 : 3}`;
    return `<ellipse cx="0" cy="17" rx="16" ry="3.5" fill="rgba(60,30,80,.15)"/>`
        + `<path d="M-15 3L15 3L12 15Q0 18 -12 15Z" fill="#8a5432"/>${flutes}`
        + `<circle cx="0" cy="-9" r="15" fill="url(#sw-pral)"/>${bits}`
        + `<path d="${rim}L15 6L-15 6Z" fill="#a0643c"/>`
        + `<ellipse cx="-6" cy="-16" rx="5" ry="3" fill="#ffffff" opacity=".3"/>`
        + `<path d="M-2 -25q4 -3 7 0q-1 4 -4 4q-3 0 -3 -4Z" fill="#c48a4c" stroke="#8a5a2c" stroke-width=".8"/>`;
}
// a chocolate sandwich cookie seen from the side: two dark wafers with the white cream between, a pattern on top
function sandwichCookie(r = 24) {
    const ry = r * 0.42;
    const band = (a, b, fill) => `<path d="M${-r} ${a}A${r} ${N(ry)} 0 0 0 ${r} ${a}V${b}A${r} ${N(ry)} 0 0 1 ${-r} ${b}Z" fill="${fill}"/>`;
    let ticks = '';
    for (let i = 1; i < 12; i++) { const a = Math.PI * i / 12, x = -Math.cos(a) * r, y = Math.sin(a) * ry; ticks += `<path d="M${N(x)} ${N(y + 0.5)}v4" stroke="#1f120b" stroke-width="1"/>`; }
    let petals = '';
    for (let i = 0; i < 10; i++) { const a = Math.PI * 2 * i / 10; petals += `<ellipse cx="${N(Math.cos(a) * r * 0.62)}" cy="${N(Math.sin(a) * ry * 0.62)}" rx="2.6" ry="1.2" fill="#55392a" transform="rotate(${N(a * 180 / Math.PI)} ${N(Math.cos(a) * r * 0.62)} ${N(Math.sin(a) * ry * 0.62)})"/>`; }
    return band(9, 14, '#24150d') + band(5, 9.5, '#f7f2e6') + band(0, 5.5, '#33201a') + ticks
        + `<ellipse cx="0" cy="0" rx="${r}" ry="${N(ry)}" fill="url(#sw-oreo)"/>`
        + `<ellipse cx="0" cy="0" rx="${N(r * 0.82)}" ry="${N(ry * 0.82)}" fill="none" stroke="#5b3e2e" stroke-width="1.2"/>` + petals
        + `<ellipse cx="0" cy="0" rx="${N(r * 0.3)}" ry="${N(ry * 0.3)}" fill="none" stroke="#5b3e2e" stroke-width="1.2"/>`
        + `<path d="M${N(-r * 0.7)} ${N(-ry * 0.45)}Q0 ${N(-ry * 1.05)} ${N(r * 0.5)} ${N(-ry * 0.7)}" stroke="#ffffff" stroke-opacity=".18" stroke-width="2" fill="none"/>`;
}
// a chocolate chip cookie: golden, thick, a few cracks and big chocolate pieces
function chipCookie(seed = 301) {
    const r = rng(seed);
    let chips = '';
    [[-12, -8, 4.2], [6, -12, 3.6], [14, 2, 4.4], [-4, 6, 4], [-16, 8, 3.2], [4, 16, 3.4], [-2, -18, 2.8], [18, -8, 2.6]].forEach(([x, y, s], i) => {
        chips += `<path d="${blob(s, N(s * 0.85), 0.35, seed + i * 7, 6)}" transform="translate(${x} ${y})" fill="#4a2716"/><circle cx="${N(x - s * 0.3)}" cy="${N(y - s * 0.35)}" r="${N(s * 0.28)}" fill="#7a4a2c"/>`;
    });
    let cracks = '';
    for (let i = 0; i < 6; i++) { const x = -18 + r() * 34, y = -16 + r() * 30; cracks += `<path d="M${N(x)} ${N(y)}q${N(3 + r() * 3)} ${N(-2 + r() * 4)} ${N(7 + r() * 4)} ${N(-1 + r() * 2)}" stroke="#f6d391" stroke-width="1.4" fill="none" stroke-linecap="round"/>`; }
    return `<ellipse cx="0" cy="30" rx="28" ry="5" fill="rgba(60,30,80,.15)"/>`
        + `<path d="${blob(28, 26, 0.08, seed, 14)}" transform="translate(0 4)" fill="#b8763a"/>`
        + `<path d="${blob(28, 26, 0.08, seed, 14)}" fill="url(#sw-cookie)"/>`
        + `<path d="${blob(28, 26, 0.08, seed, 14)}" fill="none" stroke="#c68840" stroke-width="1.2"/>` + cracks + chips
        + `<ellipse cx="-10" cy="-16" rx="8" ry="3.5" fill="#ffffff" opacity=".16"/>`;
}
// a chocolate rugelach: a golden crescent rolled up, chocolate showing in the rolls, a little powdered sugar
function rugelach(seed = 61) {
    const r = rng(seed);
    const body = 'M-30 12Q-30 -6 -16 -13Q0 -19 16 -13Q30 -6 30 12Q26 15 22 11Q14 -3 0 -3Q-14 -3 -22 11Q-26 15 -30 12Z';
    let rolls = '';
    [-0.78, -0.42, 0, 0.42, 0.78].forEach(t => {
        const a = Math.PI / 2 + t * 1.15, ox = Math.cos(a) * 27, oy = -Math.sin(a) * 17 + 4, ix = Math.cos(a) * 15, iy = -Math.sin(a) * 8 + 6;
        rolls += `<path d="M${N(ox)} ${N(oy)}Q${N((ox + ix) / 2 + 3)} ${N((oy + iy) / 2)} ${N(ix)} ${N(iy)}" stroke="#4a2716" stroke-width="2.6" fill="none" stroke-linecap="round"/>`
            + `<path d="M${N(ox + 2.2)} ${N(oy + 0.5)}Q${N((ox + ix) / 2 + 5)} ${N((oy + iy) / 2)} ${N(ix + 2)} ${N(iy + 0.4)}" stroke="#f6d397" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".9"/>`;
    });
    let sugar = '';
    for (let i = 0; i < 18; i++) { const a = Math.PI * (0.12 + r() * 0.76), d = 0.55 + r() * 0.4; sugar += `<circle cx="${N(Math.cos(a) * 26 * d)}" cy="${N(-Math.sin(a) * 15 * d + 2)}" r=".9" fill="#ffffff" opacity=".95"/>`; }
    return `<ellipse cx="0" cy="15" rx="30" ry="4.5" fill="rgba(60,30,80,.14)"/>`
        + `<path d="${body}" fill="url(#sw-rug)" stroke="#a8692a" stroke-width="1.2" stroke-linejoin="round"/>`
        + `<path d="M-30 12Q-27 9 -23 10M30 12Q27 9 23 10" stroke="#4a2716" stroke-width="2" fill="none" stroke-linecap="round"/>`
        + rolls + `<path d="M-18 -9Q0 -16 16 -10" stroke="#ffffff" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".35"/>` + sugar;
}
// a thin slice of chocolate cake: a wedge with a cream line in the middle
function cakeSlice() {
    const tip = [-36, 18], b1 = [30, 4], b2 = [40, 20], H = 22;
    const top = `M${tip[0]} ${tip[1] - H}L${b1[0]} ${b1[1] - H}L${b2[0]} ${b2[1] - H}Z`;
    const side = `M${tip[0]} ${tip[1] - H}L${b2[0]} ${b2[1] - H}L${b2[0]} ${b2[1]}L${tip[0]} ${tip[1]}Z`;
    const back = `M${b1[0]} ${b1[1] - H}L${b2[0]} ${b2[1] - H}L${b2[0]} ${b2[1]}L${b1[0]} ${b1[1]}Z`;
    return `<path d="${side}" fill="url(#sw-cake)"/><path d="M${tip[0]} ${tip[1] - H / 2}L${b2[0]} ${b2[1] - H / 2}" stroke="#f1dcc0" stroke-width="3.4"/>`
        + `<path d="${back}" fill="#3c2012"/><path d="${top}" fill="#4a2716"/><path d="M${tip[0] + 10} ${tip[1] - H - 2}L${b1[0] - 6} ${b1[1] - H}" stroke="#6e3d24" stroke-width="2" opacity=".8"/>`
        + `<path d="M${tip[0]} ${tip[1] - H}L${b2[0]} ${b2[1] - H}" stroke="#2e170c" stroke-width="1.4"/>`
        + [[-10, -16], [6, -18], [18, -12]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4" fill="#e9cfa6"/>`).join('');
}
// gummy candies: little bears and two-tone rings, see-through colors
function gummies() {
    const bear = (x, y, rot, col) => `<g transform="translate(${x} ${y}) rotate(${rot})"><circle cx="-4.6" cy="-13.5" r="2.8" fill="${col}"/><circle cx="4.6" cy="-13.5" r="2.8" fill="${col}"/><circle cx="0" cy="-9" r="6.2" fill="${col}"/><ellipse cx="0" cy="2" rx="7" ry="8" fill="${col}"/><ellipse cx="-7" cy="-1" rx="2.6" ry="3.4" fill="${col}"/><ellipse cx="7" cy="-1" rx="2.6" ry="3.4" fill="${col}"/><ellipse cx="-4" cy="9" rx="3" ry="3.4" fill="${col}"/><ellipse cx="4" cy="9" rx="3" ry="3.4" fill="${col}"/><ellipse cx="-2.4" cy="-11" rx="2" ry="1.2" fill="#ffffff" opacity=".6"/><ellipse cx="-2.6" cy="0" rx="2" ry="3.4" fill="#ffffff" opacity=".35"/></g>`;
    const ring = (x, y, col, col2) => `<g transform="translate(${x} ${y})"><circle r="8.5" fill="none" stroke="${col}" stroke-width="6.4"/><circle r="10.6" fill="none" stroke="${col2}" stroke-width="2.2"/><path d="M-6 -6a8 8 0 0 1 6 -2.5" stroke="#ffffff" stroke-opacity=".6" stroke-width="1.6" fill="none"/></g>`;
    return bear(-20, -6, -14, 'rgba(255,170,60,.92)') + bear(4, -14, 8, 'rgba(255,120,170,.9)') + bear(24, 4, 18, 'rgba(120,205,110,.9)')
        + bear(-8, 18, -4, 'rgba(255,214,70,.95)') + ring(-30, 18, 'rgba(255,140,190,.92)', 'rgba(255,235,245,.95)') + ring(14, 24, 'rgba(170,140,240,.9)', 'rgba(255,240,170,.95)');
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
// a quarter avocado as slices fanned out (her note 12-22: "אבוקדו לשנות"): pale green inside, darker to the skin edge
const avoQuarter2 = () => [-20, 0, 20].map(a => `<g transform="rotate(${a} 0 22)"><path d="M-1 -24C9 -19 12 4 5 21Q1 25 -3 21C-1 8 -2 -4 -6 -12C-8 -17 -6 -22 -1 -24Z" fill="url(#pl-avoS)"/><path d="M-1 -24C9 -19 12 4 5 21" stroke="#2f4a1f" stroke-width="1.5" fill="none" stroke-linecap="round"/></g>`).join('');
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
// tuna (her pick 12-22: "קופסת טונה פתוחה"): an open round can with the tuna flakes in it and the lid lifted at the back
function tuna(seed = 37) {
    const R = 22, rn = rng(seed);
    const lid = `<g transform="translate(-3 ${-R + 1}) rotate(-7)"><ellipse rx="${R}" ry="8.5" fill="url(#pl-can)" stroke="#9a9eab" stroke-width="1"/><ellipse rx="${R - 4.5}" ry="5.4" fill="none" stroke="#d3d6de" stroke-width="1.3"/><ellipse cx="0" cy="-6.2" rx="5.2" ry="2.6" fill="none" stroke="#a9adb8" stroke-width="2"/></g>`;
    let flakes = '';
    for (let i = 0; i < 18; i++) {
        const a = rn() * Math.PI * 2, d = Math.sqrt(rn()) * (R - 8), x = Math.cos(a) * d, y = Math.sin(a) * d;
        flakes += `<path d="${blob(2.8 + rn() * 2.6, 2 + rn() * 1.8, 0.6, Math.round(rn() * 900) + 3, 7)}" transform="translate(${N(x)} ${N(y)}) rotate(${N(rn() * 180)})" fill="${rn() < 0.5 ? '#f6e3cd' : '#e2b994'}"/><path d="M${N(x - 2.5)} ${N(y + 0.8)}q2.5 -1.8 5 0" stroke="#c4906a" stroke-width=".9" fill="none" opacity=".75"/>`;
    }
    return lid + `<circle cx="1.5" cy="3" r="${R}" fill="rgba(60,40,60,.18)"/><circle r="${R}" fill="url(#pl-can)" stroke="#8e93a0" stroke-width="1"/><circle r="${R - 2.4}" fill="none" stroke="#dfe1e7" stroke-width="1.6"/><circle r="${R - 3.6}" fill="#aeb2bd"/><circle r="${R - 4.8}" fill="url(#pl-tuna)"/>${flakes}<path d="M${-R + 7} -6q5 -7 13 -9" stroke="#fff" stroke-width="1.6" fill="none" opacity=".35" stroke-linecap="round"/>`;
}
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
    protein_bar: () => at(-10, 2, -8, 1.3, chocBar(-48, -4, 80), false),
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
    pasta_bolognese: () => G(C, C, 0, 1, bowl(96, "#fbf6ec")) + at(0, 0, 0, 1, pasta(78, 62), false) + at(0, 2, 0, 1, `<path d="${blob(30, 26, 0.3, 79)}" fill="url(#pl-sauce)"/>` + beefSauce(79) + scatter(30, 26, 4, 80, (x, y, a) => G(x, y, a, 0.8, leaf("#3f8a3a")))),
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
    cookie_tea: () => at(-30, -26, 0, 1.12, teaGlassMug(), false) + at(44, 46, 0, 1, sidePlate(46) + G(-3, -6, -12, 1, teaBiscuit()) + G(5, 9, 8, 1, teaBiscuit(147)), false),
    choc_berries: () => onSide(84, at(-26, -18, -10, 1.3, chocolate(2)) + [[14, 8], [30, 2], [24, 22], [8, 30], [40, 26], [44, 10], [30, 38]].map(([x, y]) => at(x, y, 0, 1.25, blueberry())).join("") + [[-8, 26, -20], [20, 46, 30], [48, 40, 10]].map(([x, y, a]) => at(x, y, a, 1.3, strawberry())).join(""), 1.15),
    small_bar: () => at(-8, 6, -8, 1.3, chocBar(-30, -4, 46), false),
    // the everyday sweets (2026-12-25)
    sw_softserve: () => at(2, -2, 8, 1.5, softServe(), false),
    sw_icecream: () => at(0, 0, 0, 1.25, iceBowl(), false),
    sw_milkchoc: () => onSide(84, at(0, 0, -6, 1.25, milkChoc()), 1.12),
    sw_minibar: () => onSide(84, at(-14, -12, -8, 1.25, miniBar(-22, -4, 34, true)) + at(14, 18, -8, 1.25, miniBar(-20, -4, 28, true)), 1.12),
    sw_pralines: () => onSide(84, at(-17, -6, 0, 1.3, praline(11)) + at(17, 10, 0, 1.3, praline(29)), 1.12),
    sw_sandwich: () => onSide(84, at(-12, -12, 0, 1.25, sandwichCookie()) + at(13, 14, 0, 1.25, sandwichCookie()), 1.12),
    sw_chipcookie: () => onSide(84, at(0, 0, 0, 1.4, chipCookie()), 1.12),
    sw_rugelach: () => onSide(84, at(-6, -16, -10, 1.3, rugelach()) + at(8, 20, 10, 1.3, rugelach(77)), 1.12),
    sw_cake: () => onSide(84, at(0, 4, 0, 1.25, cakeSlice()), 1.12),
    sw_gummies: () => onSide(84, at(0, 0, 0, 1.35, gummies()), 1.12),
    ice_pop: () => onSide(80, at(0, -4, 0, 1.1, popsicle()), 1.15),
    baked_apple: () => onSide(84, at(0, 0, 0, 1.3, bakedApple()), 1.2),
    plant_pudding: () => at(0, 18, 0, 1.25, puddingCup('#f2e2bf', '#e6f4e7'), false),
    // the big snack choice (2026-12-24)
    protein_drink: () => at(-38, 4, -6, 0.95, rtdBottle('url(#pl-rtdv)', 'url(#pl-rtdl2)', '#3f8fd0'), false) + at(24, -4, 4, 1.15, rtdBottle(), false),
    // protein powder in a shaker - the choice instead of a ready drink (nm-care 'powder')
    protein_shaker: () => at(-4, -6, 0, 1.12, shakerBottle(), false),
    popcorn_bowl: () => G(C, C, 0, 1, popcornBowl()),
    peanut_puffs: () => G(C, C, 0, 1, puffsBowl()),
    edamame_bowl: () => G(C, C, 0, 1, edamameBowl()),
    protein_icecream: () => at(0, 28, 0, 1.18, puddingCup('#f4e6cc', '#e6f0fb', iceScoops()), false),
    // ארוחה קטנה נוספת
    half_pita_eggs: () => onPlate(at(-14, -6, 0, 0.98, pita2(40, 94, true)) + at(22, 8, 0, 1, eggHalf()) + at(44, -8, 30, 1, eggHalf()) + at(36, 26, -20, 1, eggHalf()) + at(12, 30, 40, 1, eggHalf()) + at(-36, 32, -20, 1.2, carrotStick(26) + G(2, 9, 4, 1, kohlrabi(22)) + G(-2, -9, -6, 1, carrotStick(22))) + at(-6, 52, 0, 1.2, cucSlice(8) + G(14, 2, 0, 1, cucSlice(8)))),
};
// ---------- 🧩 a picture for a meal that changed ----------
// The approved picture stays while the meal LOOKS the same (gluten-free bread is still bread, the liked vegetables are still
// a salad, lactose-free yogurt is still yogurt). When what is on the plate looks different (one slice and an egg, tofu
// instead of chicken, olives instead of avocado, half the rice with green vegetables…), the plate is put together from the
// same drawn food parts, by what is really on it. items = [[ingredient, quantity, unit]] after all the swaps.

// ingredients that look the same in a picture
const NMP_LOOK = {
    whole_bread: 'bread', gf_bread: 'bread', spelt_bread: 'bread', gf_pita: 'spelt_pita', gf_tortilla: 'tortilla',
    lf_yogurt: 'protein_yogurt', soy_yogurt: 'protein_yogurt', lf_pudding: 'protein_pudding', soy_pudding: 'protein_pudding',
    lf_milk: 'milk', plant_milk: 'milk', gf_granola: 'granola', gf_oats: 'oats', gf_cereal: 'cereal', nosugar_cereal: 'cereal',
    gf_pasta: 'pasta', lf_soft_cheese: 'soft_cheese', vegan_cheese: 'yellow_cheese', cheese28: 'yellow_cheese',
    nosugar_jam: 'jam', silan: 'honey_silan', whole_crispbread: 'rice_cakes', brown_rice_quinoa: 'rice_quinoa', rice: 'rice_quinoa',
    rice_couscous_sweet_potato: 'rice_quinoa', vegan_bar: 'protein_bar', gf_protein_bar: 'protein_bar', gf_cookie: 'cookie', nosugar_cookie: 'cookie',
    gf_muffin: 'cheese_muffin', lk_almond_butter: 'peanut_butter', fish: 'white_fish', apple_pear: 'fruit',
    walnuts_almonds: 'nuts', almonds: 'nuts', lk_nuts: 'nuts', lean_beef_tofu: 'lean_beef',
    lf_protein_drink: 'protein_drink', plant_protein_drink: 'protein_drink',
};
const NMP_RAW_VEG = ['lk_tomato', 'lk_cucumber', 'lk_pepper', 'lk_carrot', 'lk_leaves'];
const NMP_COOK_VEG = ['lk_broccoli', 'lk_cauliflower', 'lk_zucchini', 'lk_eggplant', 'lk_mushrooms'];
// counted things: how many is part of the look (two slices ≠ one slice and an egg)
const NMP_COUNT = ['bread', 'spelt_pita', 'tortilla', 'eggs', 'potato', 'sweet_potato', 'rice_cakes', 'fruit', 'medjool_date', 'avocado', 'cheese_muffin', 'tuna_cheese_muffin'];
// not seen on the plate
const NMP_HIDDEN = ['olive_oil'];
function nmpLookOf(ing) {
    if (NMP_RAW_VEG.includes(ing)) return 'salad_veg';
    if (NMP_COOK_VEG.includes(ing)) return 'green_veg';
    return NMP_LOOK[ing] || ing;
}
function nmpLookSig(items) {
    const m = {};
    (items || []).forEach(([ing, q]) => {
        const k = nmpLookOf(ing);
        if (NMP_HIDDEN.includes(k)) return;
        m[k] = (m[k] || 0) + (Number(q) || 0);
    });
    return Object.keys(m).sort().map(k => NMP_COUNT.includes(k) ? `${k}:${Math.round(m[k] * 4) / 4}` : k).join('|');
}

// ---------- a few more food parts ----------
const nmpHash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
function couscous(rx = 28, ry = 22, seed = 120) { return `<path d="${blob(rx, ry, 0.2, seed)}" fill="#f0d48c"/>` + scatter(rx * 0.86, ry * 0.86, Math.round(rx * ry / 5), seed + 2, (x, y, a, r) => `<circle cx="${N(x)}" cy="${N(y)}" r="${N(0.9 + r() * 0.5)}" fill="${r() < 0.4 ? '#e0b257' : '#fbe7b0'}"/>`) + scatter(rx * 0.7, ry * 0.7, 6, seed + 3, (x, y, a) => `<path d="M${N(x)} ${N(y)}l3 -2" stroke="#3f8a3a" stroke-width="1.8" stroke-linecap="round" transform="rotate(${N(a)} ${N(x)} ${N(y)})"/>`); }
function buckwheat(rx = 28, ry = 22, seed = 121) { return `<path d="${blob(rx, ry, 0.2, seed)}" fill="#a77748"/>` + scatter(rx * 0.86, ry * 0.86, Math.round(rx * ry / 7), seed + 2, (x, y, a, r) => `<path d="M${N(x - 2.2)} ${N(y + 1.4)}L${N(x)} ${N(y - 2.2)}L${N(x + 2.2)} ${N(y + 1.4)}Z" fill="${r() < 0.5 ? '#7d522c' : '#c4955f'}" transform="rotate(${N(a)} ${N(x)} ${N(y)})"/>`); }
function mash(r = 26, seed = 122) {
    return `<path d="${blob(r, r * 0.82, 0.18, seed)}" fill="#f2deaa" stroke="#e2c47e" stroke-width="1.2"/><path d="${blob(r * 0.8, r * 0.64, 0.2, seed + 1)}" fill="#f8e9bf"/>`
        + `<path d="M${N(-r * 0.5)} 0q${N(r * 0.25)} ${N(-r * 0.35)} ${N(r * 0.5)} 0t${N(r * 0.5)} 0" stroke="#e5c983" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M${N(-r * 0.35)} ${N(r * 0.3)}q${N(r * 0.3)} ${N(-r * 0.25)} ${N(r * 0.6)} 0" stroke="#e5c983" stroke-width="1.6" fill="none" stroke-linecap="round"/>`
        + scatter(r * 0.6, r * 0.5, 6, seed + 2, (x, y, a) => `<path d="M${N(x)} ${N(y)}l2.6 -1.6" stroke="#4f9a3a" stroke-width="1.6" stroke-linecap="round" transform="rotate(${N(a)} ${N(x)} ${N(y)})"/>`);
}
// corn on the cob cut in two (her note 12-22: "שהתירס יראה יותר טוב")
function corn(rx = 22, ry = 18, seed = 123) {
    const cob = (x, y, a, L = 34) => {
        let k = '';
        [-5.6, -1.9, 1.9, 5.6].forEach((yy, row) => {
            const edge = Math.abs(yy) > 4, h = edge ? 2.6 : 3.4;
            for (let xx = -L / 2 + 3 + (row % 2) * 1.8; xx < L / 2 - 2; xx += 3.8) k += `<rect x="${N(xx - 1.7)}" y="${N(yy - h / 2)}" width="3.4" height="${h}" rx="1.2" fill="${edge ? '#eebb2c' : '#fcd85a'}"/><circle cx="${N(xx - 0.5)}" cy="${N(yy - 0.6)}" r=".6" fill="#fff3b8" opacity=".9"/>`;
        });
        return `<g transform="translate(${N(x)} ${N(y)}) rotate(${N(a)})"><rect x="${-L / 2}" y="-8" width="${L}" height="16" rx="7" fill="#d9a21c"/>${k}<rect x="${-L / 2}" y="-8" width="${L}" height="16" rx="7" fill="none" stroke="#c48c14" stroke-width=".8"/></g>`;
    };
    return cob(-3, -9, -10) + cob(4, 9, 8);
}
function chickpeas(rx = 24, ry = 18, seed = 124) { return scatter(rx, ry, Math.round(rx * ry / 11), seed, (x, y) => `<circle cx="${N(x)}" cy="${N(y)}" r="4.2" fill="#e6c27e" stroke="#c99a52" stroke-width=".9"/><path d="M${N(x - 1.6)} ${N(y - 1.4)}q1.4 -1.2 2.8 0" stroke="#f6dfae" stroke-width="1" fill="none"/>`); }
function beans(rx = 24, ry = 18, seed = 125) { return scatter(rx, ry, Math.round(rx * ry / 13), seed, (x, y, a) => `<g transform="translate(${N(x)} ${N(y)}) rotate(${N(a)})"><path d="M-5.5 -1.5C-5.5 -5 -1 -5.5 0 -3C1 -5.5 5.5 -5 5.5 -1.5C5.5 3.5 -5.5 3.5 -5.5 -1.5Z" fill="#8a3326"/><ellipse cx="-2" cy="-2" rx="1.6" ry=".9" fill="#c0614a" opacity=".7"/></g>`); }
function edamame(n = 5, seed = 126) {
    const r = rng(seed); let out = '';
    for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 9 + (r() - 0.5) * 4, y = (r() - 0.5) * 14, a = -30 + r() * 60;
        out += `<g transform="translate(${N(x)} ${N(y)}) rotate(${N(a)})"><path d="M-4 -15C-7 -8 -7 8 -4 15C0 18 4 15 5 9C6 3 6 -3 5 -9C4 -15 0 -18 -4 -15Z" fill="#7cbf4a" stroke="#5a9a32" stroke-width="1"/><circle cx="0" cy="-8" r="3" fill="#9ad466"/><circle cx="0.5" cy="0" r="3.2" fill="#9ad466"/><circle cx="0" cy="8" r="3" fill="#9ad466"/></g>`;
    }
    return out;
}
function olives(n = 7, seed = 127) {
    return scatter(16, 12, n, seed, (x, y, a, r) => {
        const green = r() < 0.5;
        return `<g transform="translate(${N(x)} ${N(y)}) rotate(${N(a)})"><ellipse rx="6" ry="4.6" fill="${green ? '#7d8a32' : '#2e2a30'}"/><ellipse cx="-1.8" cy="-1.6" rx="1.8" ry="1" fill="${green ? '#b3bd62' : '#6a6270'}" opacity=".8"/>${green ? '' : '<circle cx="2" cy=".5" r="1.3" fill="#141116"/>'}</g>`;
    });
}
const seedsBowl = (r = 13) => ramekin(r, '#efe3c8') + scatter(r * 0.62, r * 0.62, 16, 128, (x, y, a, rn) => `<ellipse cx="${N(x)}" cy="${N(y)}" rx="2.2" ry="1.2" fill="${rn() < 0.4 ? '#6f8a3a' : rn() < 0.7 ? '#d9c38f' : '#3a3530'}" transform="rotate(${N(a)} ${N(x)} ${N(y)})"/>`);
function nutsPile(n = 6, seed = 129) { return scatter(15, 11, n, seed, (x, y, a, r) => G(x, y, a, 1.05, r() < 0.5 ? walnut() : almond())); }
// lean beef as a seared steak cut in slices (her note 12-22: "הבקר לא נראה טוב"): a dark crust, pink-brown inside
function beef(rx = 26, ry = 20, seed = 130) {
    let out = '';
    for (let i = 0; i < 5; i++) {
        const off = i - 2;
        out += `<g transform="translate(${N(off * 9)} ${N(Math.abs(off) * 2)}) rotate(${N(off * 7)})"><rect x="-8" y="-21" width="16" height="42" rx="6" fill="#6e3820"/><rect x="-6.6" y="-19.6" width="13.2" height="39.2" rx="5" fill="url(#pl-steak)"/><path d="M-2 -14q1.5 14 0 28M2.4 -12q1.2 12 0 24" stroke="#e0a096" stroke-width=".9" fill="none" opacity=".5"/></g>`;
    }
    out += scatter(rx * 0.8, ry * 0.7, 8, seed + 1, (x, y) => `<circle cx="${N(x)}" cy="${N(y)}" r=".9" fill="#2b2420" opacity=".7"/>`);
    return out + G(rx * 0.6, -ry * 0.8, 30, 0.75, leaf('#3f8a3a'));
}
function cauliflower(seed = 131) {
    const flo = (x, y, s) => G(x, y, 0, s, `<path d="M0 3L0 10" stroke="#d9dcc0" stroke-width="4" stroke-linecap="round"/><circle cx="-5" cy="-1" r="5" fill="#f2eedc"/><circle cx="5" cy="-1" r="5" fill="#ece6cc"/><circle cx="0" cy="-6" r="5.5" fill="#faf7ea"/><circle cx="-2" cy="-7" r="1.4" fill="#e2dcc2"/><circle cx="3" cy="-2" r="1.2" fill="#e2dcc2"/>`);
    const r = rng(seed); let out = '';
    for (let i = 0; i < 5; i++) out += flo((r() - 0.5) * 44, (r() - 0.5) * 32, 0.9 + r() * 0.3);
    return out;
}
const zucchiniSlice = () => `<circle r="8" fill="#e9eec0" stroke="#4e7a2a" stroke-width="2.2"/><path d="M-4 -3l8 6M-5 1l7 5" stroke="#b89a5a" stroke-width="1.6" opacity=".6"/>`;
const eggplantSlice = () => `<circle r="9" fill="#efdcae" stroke="#4a2350" stroke-width="2.4"/><path d="M-5 -3l10 6M-6 1l9 6" stroke="#8a5a2a" stroke-width="1.8" opacity=".55"/>${[0, 90, 180, 270].map(a => `<circle cx="${N(Math.cos(a * Math.PI / 180) * 3.6)}" cy="${N(Math.sin(a * Math.PI / 180) * 3.6)}" r=".9" fill="#b9935a"/>`).join('')}`;
const mushroomSlice = () => `<path d="M-9 0C-9 -8 9 -8 9 0C9 2 5 2 3 2L3 9Q0 11 -3 9L-3 2C-5 2 -9 2 -9 0Z" fill="#e8d4b2" stroke="#a8825a" stroke-width="1.4"/>`;
const carrotRound = () => `<circle r="6.5" fill="#ef8420"/><circle r="4.6" fill="#f59a3a"/><circle r="2.2" fill="#f9b968"/>${[0, 45, 90, 135, 180, 225, 270, 315].map(a => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return `<path d="M${N(c * 2.4)} ${N(s * 2.4)}L${N(c * 5.6)} ${N(s * 5.6)}" stroke="#e57414" stroke-width=".6" opacity=".6"/>`; }).join('')}<path d="M-3.5 -3.4q2.5 -1.8 5 -1" stroke="#fff" stroke-width="1" fill="none" opacity=".45" stroke-linecap="round"/>`;
function vegPile(kind, seed) {
    const r = rng(seed); let out = '';
    const one = { zucchini: zucchiniSlice, eggplant: eggplantSlice, mushrooms: mushroomSlice, carrot: carrotRound, tomato: () => tomatoSlice(8), cucumber: () => cucSlice(8) }[kind];
    if (kind === 'pepper') { for (let i = 0; i < 5; i++) out += G((r() - 0.5) * 30, (r() - 0.5) * 22, r() * 360, 1, pepperStrip(i % 2 ? '#ef6a3a' : '#f6c642', 20)); return out; }
    if (kind === 'leaves') return babyGreens(22, 16, seed);
    for (let i = 0; i < 6; i++) out += G((r() - 0.5) * 34, (r() - 0.5) * 24, r() * 360, 1, one());
    return out;
}
// leafy greens when leaves are liked (her note 12-22: "שהירקות יראו יותר טובים"): ruffled lettuce, dark spinach and small
// leaves in many greens
function leafyMix(rx, ry, n, seed) {
    const r = rng(seed); let out = '';
    for (let i = 0; i < n; i++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.85, x = Math.cos(a) * rx * d, y = Math.sin(a) * ry * d, rot = r() * 360, k = r();
        if (k < 0.4) out += `<g transform="translate(${N(x)} ${N(y)}) rotate(${N(rot)})"><path d="${blob(9, 7, 0.55, Math.round(r() * 1000) + 1, 14)}" fill="#8fcf6a"/><path d="${blob(6, 4.5, 0.4, Math.round(r() * 1000) + 1, 10)}" fill="#c3e89d" opacity=".8"/><path d="M0 -6L0 6" stroke="#e8f6d4" stroke-width="1" opacity=".7"/></g>`;
        else if (k < 0.75) out += `<g transform="translate(${N(x)} ${N(y)}) rotate(${N(rot)})"><path d="M0 -9C6 -8 7 2 0 8C-7 2 -6 -8 0 -9Z" fill="#3e7d32"/><path d="M0 -7L0 10" stroke="#8cc46a" stroke-width="1" stroke-linecap="round"/><path d="M0 -2l-3 -2.4M0 1.5l3 -2.4" stroke="#6aa84f" stroke-width=".7"/></g>`;
        else out += G(x, y, rot, 0.6, leaf(leafColors[Math.floor(r() * leafColors.length)]));
    }
    return out;
}
// the salad, with only the vegetables that are liked (when there are liked ones)
function nmpSalad(raw, rx, ry, seed) {
    // more in a bigger bowl of salad (the amounts below are for a regular side salad)
    const f = Math.max(1, (rx * ry) / (30 * 24));
    const c = n => Math.round(n * f);
    if (!raw.length) return salad(rx, ry, seed, { leaves: c(9), tom: c(3), cuc: c(3), pep: c(2) });
    const has = k => raw.includes('lk_' + k);
    const n = raw.length;
    let out = (has('leaves') ? leafyMix(rx * 0.9, ry * 0.9, c(13), seed + 11) : '') + salad(rx, ry, seed, { leaves: c(has('leaves') ? 3 : n <= 2 ? 3 : 4), tom: has('tomato') ? c(n === 1 ? 9 : 5) : 0, cuc: has('cucumber') ? c(n === 1 ? 9 : 5) : 0, pep: has('pepper') ? c(n === 1 ? 7 : 4) : 0 });
    if (has('carrot')) out += scatter(rx * 0.72, ry * 0.72, c(n === 1 ? 8 : 4), seed + 9, (x, y) => G(x, y, 0, 0.95, carrotRound()));
    return out;
}
function nmpCooked(cook, seed) {
    if (!cook.length) return greenVeg(seed);
    // up to two kinds side by side
    const kinds = cook.slice(0, 2).map(i => i.slice(3));
    const one = (k, s) => k === 'broccoli' ? greenVeg(s) : k === 'cauliflower' ? cauliflower(s) : vegPile(k, s);
    return kinds.length === 1 ? one(kinds[0], seed) : G(-12, -4, 0, 0.75, one(kinds[0], seed)) + G(14, 8, 0, 0.75, one(kinds[1], seed + 1));
}
// sweet potato wedges: orange inside, a darker skin edge
// baked sweet potato halves (her note 12-22: "וגם הבטטות"): the skin around, orange inside, scored, with herbs
function sweetWedges(q = 1, seed = 132) {
    const k = Math.max(1, Math.min(3, Math.round(q * 2)));
    const pos = k === 1 ? [[0, 0, -15]] : k === 2 ? [[-4, -10, -18], [4, 11, 12]] : [[-6, -17, -20], [6, 0, 10], [-4, 17, -8]];
    const inE = (px, py) => (px * px) / 361 + (py * py) / 67 < 1;
    const half = (x, y, a, s) => {
        let score = '';
        for (let i = -3; i <= 3; i++) { const x0 = i * 5.4; [[x0 - 3, -6, x0 + 3, 6], [x0 + 3, -6, x0 - 3, 6]].forEach(([a1, b1, a2, b2]) => { if (inE(a1, b1) && inE(a2, b2)) score += `<path d="M${N(a1)} ${N(b1)}L${N(a2)} ${N(b2)}" stroke="#e0782a" stroke-width=".9" opacity=".6"/>`; }); }
        return `<g transform="translate(${N(x)} ${N(y)}) rotate(${N(a)}) scale(${s})"><ellipse rx="24" ry="12.5" fill="#7b3b2c"/><ellipse cx="-.5" cy="-.6" rx="21.5" ry="10.2" fill="url(#pl-sweet)"/>${score}<ellipse cx="-6" cy="-3.5" rx="7" ry="2.4" fill="#fff" opacity=".22"/></g>`;
    };
    return pos.map(([x, y, a]) => half(x, y, a, k === 3 ? 0.82 : 1)).join('') + scatter(20, 16, 6, seed, (x, y, a) => `<path d="M${N(x)} ${N(y)}l2.6 -1.4" stroke="#3f8a3a" stroke-width="1.5" stroke-linecap="round" transform="rotate(${N(a)} ${N(x)} ${N(y)})"/>`);
}
function friedEggs(n, seed) {
    const pos = [[-14, -8, 0], [16, 8, 40], [-6, 24, -30]];
    return pos.slice(0, Math.max(1, Math.min(3, Math.round(n)))).map(([x, y, a], i) => G(x, y, a, 0.85, friedEgg(seed + i))).join('');
}
// the shakshuka pan with the eggs that are really in it (or tofu, in a vegan menu)
function shakPan(eggs, tofuG, seed) {
    const flecks = scatter(42, 42, 16, 11, (x, y, a) => `<path d="M${N(x)} ${N(y)}l3 -2" stroke="#3f8a3a" stroke-width="2.2" stroke-linecap="round" transform="rotate(${N(a)} ${N(x)} ${N(y)})"/>`);
    const chunks = scatter(40, 40, 9, 12, (x, y) => `<circle cx="${N(x)}" cy="${N(y)}" r="3.4" fill="#f08a6a" opacity=".7"/>`);
    const pos = [[-16, -10, 0], [18, 12, 40], [-10, 22, -30], [20, -18, 20]];
    const inside = tofuG ? G(0, 2, 0, 1, tofu(tofuG < 120 ? 4 : 6, seed)) : pos.slice(0, Math.max(1, Math.min(4, Math.round(eggs)))).map(([x, y, a], i) => G(x, y, a, eggs > 2 ? 0.86 : 1, friedEgg(21 + i))).join('');
    return `<rect x="44" y="-7" width="46" height="14" rx="7" fill="#2b2830"/><circle cy="4" r="56" fill="rgba(40,20,30,.2)"/><circle r="56" fill="url(#pl-pan)"/><circle r="49" fill="url(#pl-sauce)"/>${chunks}${inside}${flecks}`;
}
function eggHalves(n, seed) {
    const pos = [[-10, -6, 10], [12, -8, -20], [0, 12, 30], [-20, 12, -10], [22, 10, 20], [2, -24, 0]];
    let out = '';
    for (let i = 0; i < Math.max(1, Math.min(6, n)); i++) out += G(pos[i][0], pos[i][1], pos[i][2], 1, eggHalf());
    return out;
}
// slices of bread, with what is spread on them
function breadSlices(n, spreads, seed) {
    const top = spreads.length ? spreads.map((k, i) => G(0, 2 - i * 4, 0, 1, k === 'honey' ? honeyDrizzle(22) : smear(k, 17, 20, seed + 7 + i))).join('') : '';
    if (n <= 0.6) return breadHalf('spelt', seed) + (top ? G(-12, 0, 0, 0.6, top) : '');
    if (n < 1.6) return bread('whole', seed) + top;
    const k = Math.min(3, Math.round(n));
    let out = '';
    for (let i = 0; i < k; i++) out += G((i - (k - 1) / 2) * 30, (i % 2) * 6, -8 + i * 10, 1, bread('whole', seed + i) + top);
    return out;
}
function pitaPart(n, spreads, seed) {
    const top = spreads.length ? spreads.map((k, i) => k === 'honey' ? G(0, -2, 0, 1, honeyDrizzle(30)) : G(0, n <= 0.6 ? -14 : 0, 0, 1, smear(k, n <= 0.6 ? 24 : 27, n <= 0.6 ? 10 : 22, seed + 5 + i))).join('') : '';
    return pita2(40, seed, n <= 0.6) + top;
}
function wrapPart(n, seed) { return n <= 0.6 ? wrap2() : G(-4, -14, -14, 1, wrap2()) + G(4, 16, 166, 1, wrap2()); }
function riceCakes(n, spreads, cucumber, seed) {
    const k = Math.max(1, Math.min(3, Math.round(n)));
    const pos = [[-20, -10], [16, -16], [0, 18]];
    let out = '';
    for (let i = 0; i < k; i++) out += G(pos[i][0], pos[i][1], 0, 1, riceCake2(seed + i) + spreads.map((s, j) => G(0, 0, 0, 1, smear(s, 14, 12, seed + 10 + i + j))).join('') + (cucumber ? G(-5, 2, 0, 0.9, cucSlice(8)) + G(7, -3, 0, 0.9, cucSlice(8)) : ''));
    return out;
}

// ---------- the parts of a plate ----------
// each part: { k: what, role: c(arbs) p(rotein) v(egetables) s(mall), w: weight (bigger is placed first), r: radius at scale 1, svg }
function nmpPlateParts(items, slot, seed, base) {
    const sum = {};
    items.forEach(([ing, q, u]) => { const k = nmpLookOf(ing); if (!sum[k]) sum[k] = { q: 0, ings: [] }; sum[k].q += Number(q) || 0; sum[k].ings.push(ing); });
    const has = k => !!sum[k];
    const q = k => (sum[k] ? sum[k].q : 0);
    const raw = items.map(i => i[0]).filter(i => NMP_RAW_VEG.includes(i));
    const cook = items.map(i => i[0]).filter(i => NMP_COOK_VEG.includes(i));
    const snack = slot === 'snack1' || slot === 'snack2';
    const parts = [];
    const add = (k, role, w, r, svg) => parts.push({ k, role, w, r, svg });
    // what is spread on the bread / pita / rice cakes
    const SPREAD_OF = { spread: 'hummus', peanut_butter: 'pb', jam: 'jam', honey_silan: 'honey' };
    const carbBase = has('rice_cakes') ? 'rice_cakes' : has('bread') ? 'bread' : has('spelt_pita') ? 'spelt_pita' : null;
    const spreads = [];
    if (carbBase) {
        Object.keys(SPREAD_OF).forEach(k => { if (has(k)) spreads.push(SPREAD_OF[k]); });
        // on a snack, the white cheese / hummus goes on the rice cakes or the bread
        if (snack && has('soft_cheese')) spreads.unshift('cheese');
        if (snack && has('hummus') && carbBase !== 'spelt_pita') spreads.unshift('hummus');
    }
    const spreadTaken = k => carbBase && (SPREAD_OF[k] && spreads.includes(SPREAD_OF[k]) || (snack && (k === 'soft_cheese' || k === 'hummus') && spreads.includes(k === 'soft_cheese' ? 'cheese' : 'hummus')));
    // carbs
    if (has('bread')) add('bread', 'c', 2, q('bread') >= 1.6 ? 40 : 28, breadSlices(q('bread'), carbBase === 'bread' ? spreads : [], seed));
    if (has('spelt_pita')) {
        const halfP = q('spelt_pita') <= 0.6, sp = carbBase === 'spelt_pita' ? spreads : [];
        add('pita', 'c', 2, halfP ? 30 : 36, pitaPart(q('spelt_pita'), halfP ? sp.filter(k => k === 'honey') : sp, seed + 1));
        if (halfP) sp.filter(k => k !== 'honey').forEach((k, i) => add('spread_' + k, 's', 1, 15, ramekin(13, '#fbfaf5') + smear(k, 9.5, 8.5, seed + 30 + i)));
    }
    if (has('tortilla')) add('wrap', 'c', 3, 27, wrapPart(q('tortilla'), seed));
    if (has('rice_cakes')) add('ricecakes', 'c', 2, 34, riceCakes(q('rice_cakes'), carbBase === 'rice_cakes' ? spreads.filter(s => s !== 'honey') : [], snack && has('cucumber'), seed + 2));
    const grain = (k, r, svg) => add(k, 'c', 2, r, svg);
    const gs = g => Math.max(0.72, Math.min(1.1, Math.sqrt(g / 45)));
    if (has('rice_quinoa')) { const s = gs(q('rice_quinoa')); grain('rice', 30 * s, rice2(30 * s, 24 * s, seed + 3)); }
    if (has('quinoa')) { const s = gs(q('quinoa')); grain('quinoa', 28 * s, quinoa(28 * s, 22 * s, seed + 4)); }
    if (has('couscous')) { const s = gs(q('couscous')); grain('couscous', 28 * s, couscous(28 * s, 22 * s, seed + 5)); }
    if (has('quinoa_lentils')) { const s = gs(q('quinoa_lentils')); grain('quinoa', 28 * s, quinoa(28 * s, 22 * s, seed + 4)); }
    if (has('lk_buckwheat')) { const s = gs(q('lk_buckwheat')); grain('buckwheat', 28 * s, buckwheat(28 * s, 22 * s, seed + 6)); }
    if (has('lentils')) add('lentils', 'p', 2, 28, lentils(28, 22, seed + 7));
    if (has('potato')) add('potato', 'c', 2, 26, q('potato') <= 0.6 ? G(0, 0, 0, 1, `<g transform="translate(-12 -6) rotate(-10)"><ellipse rx="15" ry="12" fill="#b98345"/><ellipse cx="-1" cy="-1" rx="12" ry="9.5" fill="#f5d784"/></g><g transform="translate(10 6) rotate(20)"><ellipse rx="15" ry="12" fill="#b98345"/><ellipse cx="-1" cy="-1" rx="12" ry="9.5" fill="#f5d784"/></g>`) : potato(seed + 8));
    if (has('sweet_potato')) add('sweet_potato', 'c', 2, 26, sweetWedges(q('sweet_potato'), seed + 9));
    if (has('mash')) add('mash', 'c', 2, 26, mash(26, seed + 10));
    if (has('lk_corn')) add('corn', 'c', 1, 20, corn(20, 15, seed + 11));
    if (has('pasta')) add('pasta', 'c', 2, 30, (has('tomato_sauce') ? `<path d="${blob(28, 24, 0.3, seed + 12)}" fill="url(#pl-sauce)"/>` : '') + pasta(seed + 12));
    // proteins
    // eggs as in the approved picture of the same meal: fried (eggs, bread and avocado) or hard-boiled halves
    if (has('eggs')) add('eggs', 'p', 2, 26, base === 'eggs_bread_avocado' ? friedEggs(q('eggs'), seed) : eggHalves(Math.round(q('eggs') * 2), seed));
    if (has('chicken')) add('chicken', 'p', 3, 28, chicken2(q('chicken') < 70 ? 3 : 5, q('chicken') < 70 ? 38 : 46));
    if (has('tuna_can') || has('lk_tuna')) add('tuna', 'p', 3, 28, tuna(seed + 13));
    else if (has('tuna_or_chicken')) add('chicken', 'p', 3, 28, chicken2(5, 46));
    if (has('salmon')) add('salmon', 'p', 3, 36, salmon());
    if (has('white_fish')) add('fish', 'p', 3, 36, whiteFish());
    if (has('tofu')) add('tofu', 'p', 3, 28, tofu(q('tofu') < 70 ? 4 : 6, seed + 14));
    if (has('lean_beef')) add('beef', 'p', 3, 26, beef(26, 20, seed + 15));
    if (has('chickpeas')) add('chickpeas', 'p', 2, 24, chickpeas(24, 18, seed + 16));
    if (has('lk_beans')) add('beans', 'p', 2, 24, beans(24, 18, seed + 17));
    if (has('lk_edamame')) add('edamame', 'p', 2, 24, edamame(5, seed + 18));
    if (has('yellow_cheese')) add('yellow_cheese', 'p', 1, 22, G(-6, -4, -8, 0.85, yellowCheese()) + G(8, 6, 12, 0.85, yellowCheese(false)));
    if (has('cheese_muffin') || has('tuna_cheese_muffin')) add('muffin', 'p', 2, 28, muffin(seed + 19));
    // vegetables
    if (has('salad_veg')) add('salad', 'v', q('salad_veg') >= 1.6 ? 3 : 2, q('salad_veg') >= 1.6 ? 40 : 30, nmpSalad(raw, q('salad_veg') >= 1.6 ? 44 : 30, q('salad_veg') >= 1.6 ? 36 : 24, seed + 20));
    if (has('green_veg')) add('greens', 'v', 2, 28, nmpCooked(cook, seed + 21));
    if (has('tomatoes')) add('tomatoes', 'v', 1, 18, G(-8, -4, 0, 1, tomatoSlice(9)) + G(8, 4, 0, 1, tomatoSlice(9)) + G(-2, 12, 0, 1, tomatoSlice(8)));
    if (has('cucumber') && !(snack && carbBase === 'rice_cakes')) add('cucumber', 'v', 1, 18, vegPile('cucumber', seed + 22));
    if (has('bell_pepper')) add('pepper', 'v', 1, 18, vegPile('pepper', seed + 23));
    if (has('baby_greens')) add('baby_greens', 's', 1, 18, babyGreens(18, 12, seed + 24));
    if (has('root_veg')) add('root_veg', 'v', 2, 28, rootVeg(seed + 25));
    if (has('veg_sticks')) add('veg_sticks', 'v', 2, 24, scatter(18, 14, 6, seed + 26, (x, y, a) => G(x, y, a * 0.3 - 30, 1, babyCarrot())) + G(-10, 22, 20, 1, kohlrabi(22)));
    // small things around
    if (has('avocado')) add('avocado', 's', 1, 18, q('avocado') >= 0.45 ? G(0, 0, 20, 0.8, avoHalf()) : G(0, 0, 70, 0.8, avoQuarter2()));
    if (has('tahini') && !spreadTaken('tahini')) add('tahini', 's', 1, 15, tahiniBowl(13));
    if (has('light_mayo_tahini')) add('tahini', 's', 1, 15, tahiniBowl(13));
    if (has('guacamole_tahini')) add('guac', 's', 1, 15, guacBowl(13));
    // a big portion of white cheese (from what is liked, instead of chicken) is a main part of the plate
    if (has('soft_cheese') && !spreadTaken('soft_cheese')) { if (q('soft_cheese') >= 100) add('cottage', 'p', 2, 26, cottage(24)); else add('cottage', 's', 1, 16, cottage(15)); }
    if (has('hummus') && !spreadTaken('hummus')) add('hummus', 's', 1, 17, hummusBowl(15));
    if (has('lk_olives')) add('olives', 's', 1, 17, olives(8, seed + 27));
    if (has('nuts')) add('nuts', 's', 1, 17, nutsPile(snack ? 8 : 6, seed + 28));
    if (has('lk_seeds') || has('chia_flax') || has('nuts_seeds')) add('seeds', 's', 1, 15, seedsBowl(13));
    if (has('peanut_butter') && !spreadTaken('peanut_butter')) add('pb', 's', 1, 12, G(0, 0, 0, 1.3, pbDollop(10)));
    if (has('fruit')) add('fruit', snack ? 'p' : 's', snack ? 2 : 1, 24, G(0, 0, 0, snack ? 1 : 0.7, apple()));
    if (has('medjool_date')) add('date', 's', 1, 16, G(0, 0, -20, 1.2, date()));
    if (has('berries')) add('berries', 's', 1, 18, scatter(12, 10, 6, seed + 29, (x, y) => G(x, y, 0, 1.2, blueberry())) + [[-8, 12, -20], [10, 10, 30]].map(([x, y, a]) => G(x, y, a, 1.2, strawberry())).join(''));
    if (has('dark_chocolate')) add('choc', 's', 1, 20, chocolate(2));
    return parts;
}
// where the parts go: the big ones in fixed places, the small ones on the free spots around them
const NMP_MAIN_SPOTS = {
    1: [[0, -4, 40]],
    2: [[-24, -14, 31], [26, 18, 31]],
    3: [[-26, -24, 27], [28, -20, 27], [0, 30, 28]],
    4: [[-28, -26, 25], [28, -26, 25], [-28, 30, 25], [28, 30, 25]],
};
function nmpLayout(parts, room, smallR) {
    const order = { c: 0, p: 1, v: 2, s: 3 };
    // a big salad meal: the salad fills the plate and the rest sits around it (as the approved big salad)
    const bigSalad = parts.find(p => p.k === 'salad' && p.w >= 3);
    if (bigSalad && room >= 60) {
        const k = room / 72;
        let out = at(-4 * k, -6 * k, 0, N(Math.min(1.2, (44 * k) / bigSalad.r)), bigSalad.svg);
        const spots = [[-50, 40], [44, 36], [46, -42], [-48, -38], [0, 56], [0, -58]];
        parts.filter(p => p !== bigSalad).sort((a, b) => b.w - a.w).slice(0, 6).forEach((p, i) => { out += at(N(spots[i][0] * k), N(spots[i][1] * k), 0, N(Math.min(1, ((p.role === 's' ? 15 : 22) * k) / p.r)), p.svg); });
        return out;
    }
    const big = parts.filter(p => p.role !== 's').sort((a, b) => b.w - a.w || order[a.role] - order[b.role]);
    let mains = big.slice(0, 4);
    let small = big.slice(4).concat(parts.filter(p => p.role === 's'));
    if (!mains.length && small.length) { mains = [small[0]]; small = small.slice(1); }
    // carbs top-right/left, protein next to them, vegetables below (as the approved plates)
    mains.sort((a, b) => order[a.role] - order[b.role]);
    const spots = NMP_MAIN_SPOTS[mains.length] || NMP_MAIN_SPOTS[4];
    const k = room / 72;
    let out = '';
    const placed = [];
    mains.forEach((p, i) => {
        const [x, y, r] = spots[i];
        const s = Math.min(1.25, (r * k) / p.r);
        out += at(x * k, y * k, 0, N(s), p.svg);
        placed.push([x * k, y * k, r * k]);
    });
    // the small ones: around the edge, as far as possible from what is there
    const ring = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2 - Math.PI / 2; return [Math.cos(a) * 52 * k, Math.sin(a) * 52 * k]; }).concat([[0, 0]]);
    small.slice(0, 5).forEach(p => {
        let best = null, bestD = -1;
        ring.forEach(([x, y]) => {
            const d = Math.min(...placed.map(([px, py, pr]) => Math.hypot(x - px, y - py) - pr));
            if (d > bestD) { bestD = d; best = [x, y]; }
        });
        const s = Math.min(1.1, (smallR * k) / p.r);
        out += at(N(best[0]), N(best[1]), 0, N(s), p.svg);
        placed.push([best[0], best[1], smallR * k]);
    });
    return out;
}

// ---------- bowls, cups and glasses ----------
function nmpBowlKind(items, base) {
    const has = k => items.some(([i]) => nmpLookOf(i) === k);
    if (has('oats')) return 'oat';
    if (has('cereal')) return 'cereal';
    if (has('protein_yogurt') && (has('granola') || has('berries') || has('nuts_seeds') || base === 'yogurt_bowl')) return 'yogurt';
    if (has('protein_yogurt')) return base === 'yogurt_fruit' ? 'glass' : base === 'choc_yogurt' ? 'yogcup' : 'yogurt';
    if (has('protein_pudding')) return 'pudding';
    if (has('pasta') && base === 'pasta_bolognese') return 'pasta';
    return null;
}
function nmpToppings(items, seed, spots) {
    const has = k => items.some(([i]) => nmpLookOf(i) === k);
    const tops = [];
    if (has('granola')) tops.push(granola(24, 15, 36, seed));
    if (has('nuts_seeds')) tops.push(scatter(22, 14, 20, seed + 1, (x, y, a, r) => r() < 0.5 ? G(x, y, a, 1, almond()) : `<ellipse cx="${N(x)}" cy="${N(y)}" rx="2.4" ry="1.3" fill="${r() < 0.5 ? '#6f8a3a' : '#d9c38f'}" transform="rotate(${N(a)} ${N(x)} ${N(y)})"/>`));
    if (has('berries')) tops.push(scatter(12, 14, 8, seed + 2, (x, y) => G(x, y, 0, 1.35, blueberry())) + [[-8, 20, -20], [10, 22, 30]].map(([x, y, a]) => G(x, y, a, 1.35, strawberry())).join(''));
    if (has('fruit')) tops.push(scatter(20, 18, 7, seed + 3, (x, y) => G(x, y, 0, 1.45, bananaSlice())));
    if (has('nuts')) tops.push([-24, -12, 0, 12, 24].map((x, i) => G(x, (i % 2) * 5, -20 + i * 10, 1.35, i % 2 ? walnut() : almond())).join(''));
    if (has('lk_seeds') || has('chia_flax')) tops.push(scatter(20, 12, 26, seed + 4, (x, y, a, r) => `<ellipse cx="${N(x)}" cy="${N(y)}" rx="2.3" ry="1.3" fill="${r() < 0.5 ? '#3a3530' : '#6f8a3a'}" transform="rotate(${N(a)} ${N(x)} ${N(y)})"/>`));
    if (has('peanut_butter')) tops.push(G(0, 0, 0, 1.6, pbDollop(11)));
    if (has('honey_silan')) tops.push(G(0, 0, -20, 1.5, honeyDrizzle(40)));
    return tops.slice(0, spots.length).map((tp, i) => at(spots[i][0], spots[i][1], 0, 1, tp)).join('');
}
function nmpBowl(kind, items, seed) {
    const spots = [[-34, -30], [38, -18], [-12, 46], [32, 34], [0, 0]];
    if (kind === 'yogurt') return G(C, C, 0, 1, yogurtBowl(96)) + nmpToppings(items, seed, spots);
    if (kind === 'oat') return G(C, C, 0, 1, bowl(96, 'url(#pl-oat)')) + at(0, 0, 0, 1, scatter(64, 64, 60, seed, (x, y) => `<ellipse cx="${N(x)}" cy="${N(y)}" rx="3.4" ry="2.2" fill="#e6cf9f"/>`), false) + nmpToppings(items, seed + 1, [[26, -20], [-28, 22], [-22, -32], [30, 36], [0, 4]]);
    if (kind === 'cereal') return at(0, 14, 0, 1.08, cerealBowl(63), false);
    if (kind === 'glass') return at(0, 4, 0, 1.05, yogurtGlass(), false);
    if (kind === 'yogcup') return at(0, 18, 0, 1.25, puddingCup('#6b3a22', '#efe3d6'), false);
    if (kind === 'pudding') {
        const has = k => items.some(([i]) => nmpLookOf(i) === k);
        // what goes on top of the pudding: peanut / almond butter, nuts or seeds
        const top = has('peanut_butter') ? `<g transform="translate(-8 -30)">${pbDollop(10)}</g>`
            : has('nuts') ? [-16, -4, 8, 18].map((x, i) => G(x, -30 + (i % 2) * 3, -20 + i * 14, 0.9, i % 2 ? walnut() : almond())).join('')
                : has('lk_seeds') || has('chia_flax') ? `<g transform="translate(0 -30)">${scatter(18, 5, 16, seed, (x, y, a, r) => `<ellipse cx="${N(x)}" cy="${N(y)}" rx="2.2" ry="1.2" fill="${r() < 0.5 ? '#6f8a3a' : '#3a3530'}" transform="rotate(${N(a)} ${N(x)} ${N(y)})"/>`)}</g>` : '';
        return at(0, 18, 0, 1.25, puddingCup('#c99a6a', '#f6f1ff', top), false);
    }
    if (kind === 'pasta') {
        const has = k => items.some(([i]) => nmpLookOf(i) === k);
        const q = k => items.filter(([i]) => nmpLookOf(i) === k).reduce((a, [, n]) => a + (Number(n) || 0), 0);
        const top = has('lean_beef') ? beefSauce(79) : has('tofu') ? G(0, 0, 0, 0.8, tofu(6, seed)) : has('chickpeas') ? chickpeas(22, 18, seed) : has('lk_beans') ? beans(22, 18, seed) : '';
        const layers = q('pasta') < 45 ? 3 : 4;
        return G(C, C, 0, 1, bowl(96, '#fbf6ec')) + at(0, 0, 0, 1, pasta(78, layers === 3 ? 54 : 62), false)
            + at(0, 2, 0, 1, (has('tomato_sauce') ? `<path d="${blob(30, 26, 0.3, 79)}" fill="url(#pl-sauce)"/>` : '') + top + scatter(30, 26, 4, 80, (x, y, a) => G(x, y, a, 0.8, leaf('#3f8a3a'))))
            + (has('green_veg') ? at(-44, 40, 0, 0.8, nmpCooked(items.map(i => i[0]).filter(i => NMP_COOK_VEG.includes(i)), seed + 3)) : '');
    }
    return null;
}

// the whole picture: the plate kind follows the approved picture of the same option (bowl / glass / cup / side plate / plate)
function nmpComposeSvg(items, base, slot, seedKey) {
    const seed = nmpHash(String(seedKey || base || '')) % 900 + 50;
    // the shakshuka stays a shakshuka: the pan with its eggs (or tofu), the bread beside it, the salad bowl
    if (base === 'shakshuka' && items.some(([i]) => i === 'eggs' || i === 'tofu')) {
        const q = k => items.filter(([i]) => nmpLookOf(i) === k).reduce((a, [, n]) => a + (Number(n) || 0), 0);
        const raw = items.map(i => i[0]).filter(i => NMP_RAW_VEG.includes(i));
        const breadN = q('bread');
        const breadSvg = breadN >= 1.6 ? at(70, 50, -20, 0.8, bread('white', 1)) + at(52, 74, 10, 0.8, bread('white', 2)) : breadN > 0 ? at(62, 62, -20, 0.95, bread('white', 1)) : '';
        const extra = nmpPlateParts(items.filter(([i]) => !['eggs', 'tofu', 'bread', 'tomatoes', 'salad_veg', 'tahini', 'olive_oil'].includes(nmpLookOf(i)) && !NMP_RAW_VEG.includes(i)), 'meal1', seed, base).filter(p => p.role === 's').slice(0, 2);
        return at(-12, -8, 0, 1.08, shakPan(q('eggs'), q('tofu'), seed), false) + breadSvg
            + at(66, -64, 0, 0.82, bowl(34, 'url(#pl-well)') + nmpSalad(raw, 24, 20, 21) + (q('tahini') ? tahiniDrizzle(24) : ''), false)
            + extra.map((p, i) => at(i ? -74 : -62, i ? 20 : 66, 0, Math.min(1.1, 18 / p.r), p.svg)).join('');
    }
    const kind = nmpBowlKind(items, base);
    if (kind) {
        // a yogurt / oatmeal bowl with something next to it (an egg from "lower carb"…) - the bowl a little to the side
        const rest = items.filter(([i]) => !['protein_yogurt', 'oats', 'milk', 'granola', 'berries', 'fruit', 'nuts', 'lk_seeds', 'chia_flax', 'nuts_seeds', 'peanut_butter', 'honey_silan', 'cereal', 'protein_pudding', 'pasta', 'tomato_sauce', 'lean_beef', 'tofu', 'chickpeas', 'lk_beans', 'green_veg', 'olive_oil'].includes(nmpLookOf(i)) && !NMP_COOK_VEG.includes(i));
        const b = nmpBowl(kind, items, seed);
        if (b && !rest.length) return b;
    }
    const parts = nmpPlateParts(items, slot, seed, base);
    if (!parts.length) return null;
    const snack = slot === 'snack1' || slot === 'snack2';
    const coffee = items.some(([i]) => i === 'coffee');
    if (snack && parts.length <= 3 && !parts.some(p => p.k === 'salad' && p.w >= 3)) {
        const body = nmpLayout(parts, 60, 18);
        // with a coffee: the cup above, the small plate below it (as the approved coffee snacks)
        const around = (dx, dy, s, b) => `<g transform="translate(${C + dx} ${C + dy}) scale(${s}) translate(${-C} ${-C})">${b}</g>`;
        return coffee ? at(-36, -28, 0, 1.12, coffeeCup(28), false) + G(C + 46, C + 46, 0, 1, sidePlate(46)) + around(46, 46, 0.62, body) : onSide(86, body, 1.12);
    }
    return onPlate(nmpLayout(parts, 70, 16), 1.12);
}

// ---------- which picture belongs to which menu option ----------
// [1,300 plan, 1,500 plan] or one picture for both. "Something light" (snack1 F) has none – it is what was picked
const NMP_MAP = {
    meal1: { A: ['shakshuka', 'eggs_bread_avocado'], B: ['tortilla', 'tuna_salad'], C: ['yogurt_bowl', 'oatmeal'], D: 'pita_spread_veg', E: ['pita_eggs_cheese', 'pita_eggs_avocado'], F: 'chicken_rice_salad', G: 'cheese_toast_egg', H: 'spelt_gouda_pb' },
    snack1: { A: ['apple_nuts', 'date_nuts'], B: ['pudding_pb', 'yogurt_fruit'], C: ['ricecakes_cheese', 'protein_bar'], D: ['half_pita_spread', 'pita_spread'], E: 'cereal_milk' },
    meal2: { A: ['chicken_rice_greens', 'chicken_rice_salad2'], B: ['salmon_potato', 'fish_quinoa'], C: ['tofu_lentils', 'pasta_bolognese'], D: ['big_salad_pita', 'big_salad_pita_egg'] },
    snack2: { A: ['muffin_veg', 'bread_pb_honey'], B: ['choc_coffee', 'choc_almonds_coffee'], C: ['carrots_hummus', 'ricecakes_cheese_pepper'], D: 'small_toast' },
};
// "something sweet" – the same in both snacks and both plans
const NMP_SWEET = { G: 'choc_yogurt', H: 'protein_pudding', I: 'cookie_tea', J: 'choc_berries', K: 'small_bar', L: 'ice_pop', M: 'baked_apple', N: 'plant_pudding',
    // the new snacks (2026-12-24): a protein drink, natural popcorn, peanut puffs, edamame, protein ice cream
    O: 'protein_drink', P: 'popcorn_bowl', Q: 'peanut_puffs', R: 'edamame_bowl', S: 'protein_icecream',
    // the everyday sweets (2026-12-25)
    a: 'sw_softserve', b: 'sw_icecream', c: 'sw_milkchoc', d: 'sw_minibar', e: 'sw_pralines', f: 'sw_sandwich', g: 'sw_chipcookie', h: 'sw_rugelach', i: 'sw_cake', j: 'sw_gummies' };
// the extra small meal (NEW_ME_SIDE_OPTIONS)
const NMP_SIDE = { pita: 'pita_spread', yogurt: 'yogurt_fruit', rice: 'ricecakes_cheese', cereal: 'cereal_milk', egg: 'half_pita_eggs' };

function nmpDishId(key) {
    const m = /^p(1300|1500)_(meal1|snack1|meal2|snack2)_([A-Za-z])$/.exec(key || '');
    if (!m) return null;
    let id = (m[2] === 'snack1' || m[2] === 'snack2') && NMP_SWEET[m[3]] ? NMP_SWEET[m[3]] : null;
    if (!id) { const v = (NMP_MAP[m[2]] || {})[m[3]]; id = Array.isArray(v) ? v[m[1] === '1500' ? 1 : 0] : v || null; }
    return id && DISHES[id] ? id : null;
}
// how each option looks as in the menu (no diet, nothing liked) - while the meal still looks like that, its picture stays
const NMP_BASE_SIG = {"p1300_meal1_A":"bread:2|eggs:2|salad_veg|tahini|tomatoes","p1300_meal1_B":"baby_greens|guacamole_tahini|salad_veg|tortilla:1|tuna_or_chicken","p1300_meal1_F":"baby_greens|chicken|rice_quinoa|salad_veg","p1300_meal1_C":"berries|granola|nuts|protein_yogurt","p1300_snack1_A":"fruit:1|nuts","p1300_snack1_B":"peanut_butter|protein_pudding","p1300_snack1_C":"cucumber|rice_cakes:3|soft_cheese","p1300_meal2_A":"chicken|green_veg|rice_quinoa","p1300_meal2_B":"potato:1|salad_veg|salmon","p1300_meal2_C":"lentils|salad_veg|tahini|tofu","p1300_snack2_A":"salad_veg|tuna_cheese_muffin:1","p1300_snack2_B":"coffee|dark_chocolate","p1300_snack2_C":"hummus|veg_sticks","p1500_meal1_A":"avocado:0.5|bread:2|eggs:2|salad_veg|soft_cheese","p1500_meal1_B":"bread:2|eggs:2|light_mayo_tahini|salad_veg|tuna_can","p1500_meal1_F":"baby_greens|chicken|rice_quinoa|salad_veg","p1500_meal1_C":"fruit:1|honey_silan|milk|oats|peanut_butter","p1500_snack1_A":"medjool_date:1|nuts","p1500_snack1_B":"chia_flax|fruit:0.5|protein_yogurt","p1500_snack1_C":"protein_bar","p1500_meal2_A":"chicken|rice_quinoa|salad_veg","p1500_meal2_B":"quinoa_lentils|root_veg|white_fish","p1500_meal2_C":"lean_beef|pasta|tomato_sauce","p1500_snack2_A":"bread:1|honey_silan|peanut_butter","p1500_snack2_B":"coffee|dark_chocolate|nuts","p1500_snack2_C":"bell_pepper|cucumber|rice_cakes:2|soft_cheese","p1300_meal1_D":"salad_veg|spelt_pita:1|spread","p1300_meal1_E":"eggs:3|salad_veg|soft_cheese|spelt_pita:1","p1300_snack1_D":"spelt_pita:0.5|spread","p1300_snack1_E":"cereal|milk","p1300_meal2_D":"chicken|rice_quinoa|salad_veg|spelt_pita:1|tahini","p1500_meal1_D":"salad_veg|spelt_pita:1|spread","p1500_meal1_E":"avocado:0.25|eggs:3|salad_veg|soft_cheese|spelt_pita:1","p1500_snack1_D":"spelt_pita:1|spread","p1500_snack1_E":"cereal|milk","p1300_meal1_G":"bread:2|eggs:1|salad_veg|tomatoes|yellow_cheese","p1500_meal1_G":"bread:2|eggs:1|salad_veg|tomatoes|yellow_cheese","p1300_snack2_D":"bread:1|tomatoes|yellow_cheese","p1500_snack2_D":"bread:1|tomatoes|yellow_cheese","p1300_meal1_H":"bread:1|jam|peanut_butter|yellow_cheese","p1500_meal1_H":"bread:1|jam|peanut_butter|yellow_cheese","p1500_meal2_D":"chicken|eggs:1|rice_quinoa|salad_veg|spelt_pita:1|tahini","p1300_snack1_G":"protein_yogurt","p1300_snack1_H":"protein_pudding","p1300_snack1_I":"cookie","p1300_snack1_J":"berries|dark_chocolate","p1300_snack1_K":"protein_bar","p1300_snack1_L":"popsicle","p1300_snack1_M":"fruit:1","p1300_snack1_N":"protein_pudding","p1300_snack2_G":"protein_yogurt","p1300_snack2_H":"protein_pudding","p1300_snack2_I":"cookie","p1300_snack2_J":"berries|dark_chocolate","p1300_snack2_K":"protein_bar","p1300_snack2_L":"popsicle","p1300_snack2_M":"fruit:1","p1300_snack2_N":"protein_pudding","p1500_snack1_G":"protein_yogurt","p1500_snack1_H":"protein_pudding","p1500_snack1_I":"cookie","p1500_snack1_J":"berries|dark_chocolate","p1500_snack1_K":"protein_bar","p1500_snack1_L":"popsicle","p1500_snack1_M":"fruit:1","p1500_snack1_N":"protein_pudding","p1500_snack2_G":"protein_yogurt","p1500_snack2_H":"protein_pudding","p1500_snack2_I":"cookie","p1500_snack2_J":"berries|dark_chocolate","p1500_snack2_K":"protein_bar","p1500_snack2_L":"popsicle","p1500_snack2_M":"fruit:1","p1500_snack2_N":"protein_pudding","p1300_snack1_O":"protein_drink","p1300_snack1_P":"popcorn","p1300_snack1_Q":"peanut_puffs","p1300_snack1_R":"lk_edamame","p1300_snack1_S":"protein_icecream","p1300_snack2_O":"protein_drink","p1300_snack2_P":"popcorn","p1300_snack2_Q":"peanut_puffs","p1300_snack2_R":"lk_edamame","p1300_snack2_S":"protein_icecream","p1500_snack1_O":"protein_drink","p1500_snack1_P":"popcorn","p1500_snack1_Q":"peanut_puffs","p1500_snack1_R":"lk_edamame","p1500_snack1_S":"protein_icecream","p1500_snack2_O":"protein_drink","p1500_snack2_P":"popcorn","p1500_snack2_Q":"peanut_puffs","p1500_snack2_R":"lk_edamame","p1500_snack2_S":"protein_icecream"};
// a meal that a diet (gluten-free, vegan, lower carb…) or the liked foods changed gets a picture put together from the same
// drawn food parts, by what is really on the plate (her ask 2026-12-22: "בכל בחירה אפשרויות של הארוחות תמונות אמורות להופיע").
// The same meal with the same food always gets the same picture
const nmpComposed = new Map();
function nmpForKey(key) {
    const id = nmpDishId(key);
    if (!id || typeof nmcFlat !== 'function' || typeof NEW_ME_INGREDIENTS === 'undefined' || !NEW_ME_INGREDIENTS[key]) return id;
    let items, sig;
    try {
        items = nmcFlat(key).map(x => [x.ing, +(+x.qty).toFixed(3), x.unit || '']);
        sig = nmpLookSig(items);
    } catch (e) { return id; }
    if (!NMP_BASE_SIG[key] || sig === NMP_BASE_SIG[key]) return id;
    // protein powder instead of a ready drink → the shaker
    if (items.some(([i]) => i === 'protein_powder' || i === 'plant_protein_powder')) return 'protein_shaker';
    // a sweet snack that now looks just like another sweet of the menu (protein ice cream → an ice pop for vegans): that one's picture
    const sw = /^p(\d+)_(snack[12])_([A-Za-z])$/.exec(key);
    if (sw && NMP_SWEET[sw[3]]) {
        const twin = Object.keys(NMP_SWEET).find(L => L !== sw[3] && NMP_BASE_SIG[`p${sw[1]}_${sw[2]}_${L}`] === sig);
        if (twin && DISHES[NMP_SWEET[twin]]) return NMP_SWEET[twin];
    }
    const seedKey = key + '|' + sig;
    // the id follows everything on the plate (two meals that look alike can still have other vegetables in the salad)
    const cid = 'c' + nmpHash(seedKey + '|' + JSON.stringify(items)).toString(36);
    if (!nmpComposed.has(cid)) {
        let body = null;
        try { body = nmpComposeSvg(items, id, /^p\d+_(\w+?)_[A-Za-z]$/.exec(key)[1], seedKey); } catch (e) { body = null; }
        nmpComposed.set(cid, body || '');
    }
    return nmpComposed.get(cid) ? cid : null;
}
// the meal does not look as in the menu any more (its picture is put together)
function nmpChanged(key) { const id = nmpForKey(key); return !!id && !DISHES[id]; }
const nmpHas = id => !!id && (!!DISHES[id] || !!nmpComposed.get(id));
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
    if (!nmpCache.has(id)) nmpCache.set(id, `<svg class="nmp-svg" viewBox="0 0 240 240" aria-hidden="true" focusable="false">${DISHES[id] ? DISHES[id]() : nmpComposed.get(id) || ''}</svg>`);
    return nmpCache.get(id);
}
// the picture: a button that opens it big (cards), or just the picture (inside another button, like the swap list)
function nmpPicHtml(id, opts) {
    if (!nmpHas(id)) return '';
    nmpDefs();
    const o = opts || {};
    const cls = 'nmp-pic' + (o.size ? ' nmp-' + o.size : '');
    if (o.still) return `<span class="${cls}" aria-hidden="true">${nmpSvg(id)}</span>`;
    return `<button type="button" class="${cls}" data-nmp="${id}" onclick="nmpZoom(this)" aria-label="${nmEsc(t('nmp_pic_label'))}" title="${nmEsc(t('nmp_pic_label'))}">${nmpSvg(id)}</button>`;
}
// ---------- 🍮 the "sweet things and snacks" likes have a picture too (her ask 2026-12-25: "להוסיף תמונות לכל המתוק ונשנושים") ----------
// a menu picture where one fits, else a small drawing of its own
const NMP_LIKE = {
    protein_drink: 'protein_drink', protein_dessert: 'protein_pudding', popcorn: 'popcorn_bowl', peanut_puffs: 'peanut_puffs',
    dark_chocolate: () => onSide(80, at(0, 2, -12, 2.2, chocolate(2)), 1.15),
    ice_cream: 'protein_icecream',
    cookie: () => onSide(80, at(0, 0, 0, 1.6, cookie()), 1.15),
    protein_bar: 'small_bar'
};
const nmpLikeCache = new Map();
function nmpLikePic(likeId) {
    const v = NMP_LIKE[likeId];
    if (!v || (typeof v === 'string' && !DISHES[v])) return '';
    nmpDefs();
    if (!nmpLikeCache.has(likeId)) nmpLikeCache.set(likeId, typeof v === 'function' ? `<svg class="nmp-svg" viewBox="0 0 240 240" aria-hidden="true" focusable="false">${v()}</svg>` : nmpSvg(v));
    return `<span class="nmp-pic nmp-like" aria-hidden="true">${nmpLikeCache.get(likeId)}</span>`;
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
    if (!nmpHas(id) || typeof nmOpenSheet !== 'function') return;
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
Object.assign(window, { nmpDishId, nmpChanged, nmpForKey, nmpForItem, nmpForSide, nmpPicHtml, nmpLikePic, nmpRowHtml, nmpZoom, NMP_DISH_IDS: Object.keys(DISHES) });

})();
