// 😊 בוחר אימוג'ים לשורת טקסט (בקשתה 2026-12-12: "רק פה ובמשימות של העבודה להוסיף אימוגים לבבות - דברים של עבודה -
// פרצופים - חיות וגם כל הכוכבים וכאלה זיקוקים וכאלה"): בחלון "הוספת פריט" (פתקים ורשימות) ובמשימות העבודה (work.js).
// כפתור 😊 ליד השדה פותח מתחתיו לוח עם 5 לשוניות; נגיעה באימוג'י מכניסה אותו במקום הסמן, והלוח נשאר פתוח לעוד.
// בלי ✨ (הכלל שלה - אף פעם לא האימוג'י הזה)
const EMOJI_PICK_CATS = [
    { id: 'hearts', icon: '❤️', key: 'emoji_cat_hearts', list: ['❤️', '🩷', '🧡', '💛', '💚', '🩵', '💙', '💜', '🤎', '🖤', '🤍', '🩶', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '❣️', '💌', '🫶', '🥰', '😍', '😘', '💐', '🌹', '🌷', '🌸'] },
    { id: 'work', icon: '💼', key: 'emoji_cat_work', list: ['💼', '💻', '🖥️', '⌨️', '🖱️', '📱', '☎️', '📞', '📧', '📨', '📩', '📝', '✏️', '🖊️', '📌', '📍', '📎', '🗂️', '📁', '📂', '📊', '📈', '📉', '📋', '🗓️', '📅', '⏰', '⏳', '✅', '☑️', '✔️', '❗', '❓', '💡', '🔔', '📣', '🤝', '🎯', '🚀', '🧾', '💰', '💳', '🏢', '🧠', '☕'] },
    { id: 'faces', icon: '😊', key: 'emoji_cat_faces', list: ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '🙂', '😊', '😇', '🥹', '😉', '😌', '😋', '😎', '🤩', '🥳', '🤗', '🤭', '🤔', '🫡', '😴', '🥱', '😮', '😯', '😲', '🥺', '😢', '😭', '😤', '😬', '🙄', '😏', '🤓', '🧐', '😷', '🤒', '🤯', '🫠', '🙃', '😶', '🤫', '👍', '👏', '🙌', '💪', '🙏', '👋', '✌️'] },
    { id: 'animals', icon: '🐶', key: 'emoji_cat_animals', list: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🐦', '🐤', '🦆', '🦉', '🦄', '🐝', '🦋', '🐞', '🐢', '🐍', '🐙', '🐠', '🐬', '🐳', '🦈', '🐘', '🦒', '🦓', '🐴', '🐑', '🐐', '🦔', '🐿️', '🦥', '🦦', '🐾'] },
    { id: 'stars', icon: '⭐', key: 'emoji_cat_stars', list: ['⭐', '🌟', '💫', '🌠', '🌙', '☀️', '🌈', '☄️', '🎆', '🎇', '🎉', '🎊', '🥳', '🎈', '🎁', '🏆', '🥇', '🏅', '👑', '💎', '🔥', '💥', '⚡', '🪄', '🔮', '🍀', '🌻', '🎵', '🎶', '🫧'] },
];
let emojiPickCat = 'hearts';
function emojiPickEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
// הכפתור עצמו - inputId: השדה שאליו נכנס האימוג'י
function emojiPickBtnHtml(inputId, extraClass) {
    const label = typeof t === 'function' ? t('emoji_pick_btn') : 'Emoji';
    return `<button type="button" class="emoji-pick-btn${extraClass ? ' ' + extraClass : ''}" data-emoji-for="${emojiPickEsc(inputId)}" onclick="emojiPickToggle(this)" aria-expanded="false" aria-label="${emojiPickEsc(label)}" title="${emojiPickEsc(label)}"><span aria-hidden="true">😊</span></button>`;
}
function emojiPickPanelHtml() {
    const cat = EMOJI_PICK_CATS.find(c => c.id === emojiPickCat) || EMOJI_PICK_CATS[0];
    const tabs = EMOJI_PICK_CATS.map(c => `<button type="button" class="emoji-pick-tab${c.id === cat.id ? ' is-on' : ''}" role="tab" aria-selected="${c.id === cat.id}" data-emoji-cat="${c.id}" aria-label="${emojiPickEsc(t(c.key))}" title="${emojiPickEsc(t(c.key))}"><span aria-hidden="true">${c.icon}</span></button>`).join('');
    const grid = cat.list.map(e => `<button type="button" class="emoji-pick-ch" data-emoji="${e}">${e}</button>`).join('');
    return `<div class="emoji-pick-tabs" role="tablist">${tabs}</div><div class="emoji-pick-grid" role="tabpanel" aria-label="${emojiPickEsc(t(cat.key))}">${grid}</div>`;
}
// הלוח נפתח מתחת לשורה של הכפתור (data-emoji-host), כדי לא לשבור שורות צפופות כמו השורה המהירה במשימות
function emojiPickToggle(btn) {
    const host = btn.closest('[data-emoji-host]') || btn.parentElement;
    const open = host.nextElementSibling && host.nextElementSibling.classList.contains('emoji-pick') ? host.nextElementSibling : null;
    document.querySelectorAll('.emoji-pick').forEach(p => { if (p !== open) p.remove(); });
    document.querySelectorAll('.emoji-pick-btn[aria-expanded="true"]').forEach(b => { if (b !== btn) b.setAttribute('aria-expanded', 'false'); });
    if (open) { open.remove(); btn.setAttribute('aria-expanded', 'false'); return; }
    const panel = document.createElement('div');
    panel.className = 'emoji-pick';
    panel.dataset.for = btn.dataset.emojiFor;
    panel.innerHTML = emojiPickPanelHtml();
    host.insertAdjacentElement('afterend', panel);
    btn.setAttribute('aria-expanded', 'true');
    panel.addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });
    panel.addEventListener('click', e => {
        const tab = e.target.closest('[data-emoji-cat]');
        if (tab) { emojiPickCat = tab.dataset.emojiCat; panel.innerHTML = emojiPickPanelHtml(); return; }
        const ch = e.target.closest('[data-emoji]');
        if (ch) emojiPickInsert(document.getElementById(panel.dataset.for), ch.dataset.emoji);
    });
}
// במקום הסמן (ואם השדה לא היה בפוקוס - בסוף), ואז אירוע input כדי שהתצוגה המקדימה / השמירה יתעדכנו
function emojiPickInsert(input, ch) {
    if (!input) return;
    const v = input.value || '';
    const focused = document.activeElement === input;
    const s = focused && typeof input.selectionStart === 'number' ? input.selectionStart : v.length;
    const e = focused && typeof input.selectionEnd === 'number' ? input.selectionEnd : v.length;
    const max = input.maxLength > 0 ? input.maxLength : Infinity;
    if (v.length - (e - s) + ch.length > max) return;
    input.value = v.slice(0, s) + ch + v.slice(e);
    const pos = s + ch.length;
    try { input.focus({ preventScroll: true }); input.setSelectionRange(pos, pos); } catch {}
    input.dispatchEvent(new Event('input', { bubbles: true }));
}
// סגירה כשהחלון נסגר / מתחלף
function emojiPickCloseAll() {
    document.querySelectorAll('.emoji-pick').forEach(p => p.remove());
    document.querySelectorAll('.emoji-pick-btn[aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false'));
}
