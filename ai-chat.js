// ===== העוזר: חלון שיחה (לפי בחירה מפורשת – אפשרות ג, "כאן בשבילך") =====
// במקום ארבע לשוניות: שיחה. בוחרים כלי (משהו ליומן / מה אכלתי / הוספת מתכון / טבלה) או פשוט כותבים,
// והעוזר מזהה לבד. מאחורי הקלעים רצים בדיוק אותם מנועים כמו קודם (parseScheduleWithAI, logFoodQuickAdd,
// buildTableWithAI וסריקת התמונה) דרך השדות של החלון הקודם (#modal-ai-brain, שנשאר מוסתר). כל הודעה
// שהם מציגים בזמן שהשיחה פתוחה מגיעה לשיחה כתשובה של העוזר, במקום טוסט. השיחה לא נשמרת - כל פתיחה מתחילה מחדש.
// מתחת לשורת הכתיבה: "AI עלול לטעות" (כמו שהיה); אחרי רישום אוכל: ✏️ לתקן קלוריות / חלבון (לפי בקשה מפורשת)
let aiChatTool = null;        // 'schedule' | 'food' | 'table' | null (= לזהות לבד)
let aiChatFromBag = false;    // השיחה נפתחה מהתיק שלי ("טבלה עם AI") - הכלי של הטבלה מופיע גם כשהמתג כבוי
// ללו"ז: 'auto' (ברירת המחדל - ה-AI מבין לבד אם זה פעם אחת, כל שבוע או "2 ימי שלישי") או מה שנבחר בכפתורים:
// פעם אחת / כל שבוע / כל יום. נגיעה שנייה בכפתור המסומן מחזירה ל-auto (בקשתה 2026-12-05)
let aiChatMode = 'auto';
let aiChatWhat = null;        // ❓ הבקשה שחסר בה מה לעשות ("יום שבת") - התשובה הבאה מצטרפת אליה
let aiChatBusy = false;
let aiChatAnswered = false;   // האם המנוע כבר ענה בשיחה (דרך הודעה) בריצה הנוכחית
let aiChatToastOrig = null;
let aiChatAsk = null;         // השאלה של הכלי שנבחר (ועוד לא נענתה) - בחירה בכלי אחר מחליפה אותה, לא מוסיפה עוד אחת

const AI_CHAT_SVG = {
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    // המראה בזכוכית (לפי בחירה מפורשת, 2026-10-21: "העוזר האישי - 6 זכוכית"): ניצוץ במקום הכדור, וציורים קטנים לכלים
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15.5l.6 1.7 1.7.6-1.7.6-.6 1.7-.6-1.7-1.7-.6 1.7-.6z"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    schedule: '<svg class="ai-chat-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    food: '<svg class="ai-chat-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 8c-3-2-8-1-8 5 0 4 3 8 5 8 1 0 2-.6 3-.6s2 .6 3 .6c2 0 5-4 5-8 0-6-5-7-8-5z"/><path d="M12 8c0-2 1-4 3-5"/></svg>',
    // 🧑‍🍳 "הוספת מתכון" (בקשתה 2026-12-05): כובע שף. בפנים - מצלמה (תמונה או קובץ), שרשרת (קישור), לוח עם שורות (טקסט)
    photo: '<svg class="ai-chat-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 17v-3.6A3.5 3.5 0 0 1 8.2 7.1a4 4 0 0 1 7.6 0 3.5 3.5 0 0 1 .7 6.3V17z"/><path d="M7.5 17h9v2.5a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1z"/><path d="M10.5 17v-3M13.5 17v-3"/></svg>',
    keep: '<svg class="ai-chat-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="3.4"/><path d="M12 15.9c-2.4-1.6-4.1-3-4.1-4.8a2.1 2.1 0 0 1 4.1-.8 2.1 2.1 0 0 1 4.1.8c0 1.8-1.7 3.2-4.1 4.8z"/></svg>',
    camera: '<svg class="ai-chat-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/></svg>',
    link: '<svg class="ai-chat-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="12.25" width="11" height="5.5" rx="2.75" transform="rotate(-45 9 15)"/><rect x="9.5" y="6.25" width="11" height="5.5" rx="2.75" transform="rotate(-45 15 9)"/></svg>',
    text: '<svg class="ai-chat-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="4.5" width="14" height="17" rx="2"/><path d="M9 4.5v-.7A1.3 1.3 0 0 1 10.3 2.5h3.4A1.3 1.3 0 0 1 15 3.8v.7M8.5 10h7M8.5 13.5h7M8.5 17h4.5"/></svg>',
    table: '<svg class="ai-chat-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M9 4v16"/></svg>',
    money: '<svg class="ai-chat-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3h8l-1.5 4h-5z"/><path d="M9.5 7C6 9.5 4 13 4 16a5 5 0 0 0 5 5h6a5 5 0 0 0 5-5c0-3-2-6.5-5.5-9"/><path d="M14 12.5c-.5-.8-1.3-1-2-1-1.2 0-2 .6-2 1.5s.9 1.3 2 1.5 2 .7 2 1.6-.9 1.5-2 1.5c-.8 0-1.6-.3-2-1M12 10.5v1M12 17.6v1"/></svg>',
    // הלב בברכה (במקום 💛, לפי בקשה מפורשת, 2026-11-15: "ללב סגול כזה מצויר שיהיה קשור לאפליקציה"): לב מצויר
    // ביד בסגול, עם הניצוץ של העוזר בפינה
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="aiHeartG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d8b4fe"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient></defs><path d="M12 20.3c-.4 0-.8-.2-1.1-.5C7.3 17 3.7 14 3.4 9.7 3.2 6.6 5.3 4.3 8 4.3c1.7 0 3.1.9 4 2.5.9-1.6 2.4-2.6 4.1-2.6 2.7 0 4.7 2.4 4.5 5.5-.3 4.3-3.9 7.3-7.5 10.1-.3.3-.7.5-1.1.5z" fill="url(#aiHeartG)" stroke="#7c3aed" stroke-width="1.5" stroke-linejoin="round"/><path d="M6.4 8.2c.2-1 .9-1.7 1.8-1.9" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".85"/><path class="ai-heart-spark" d="M20.2 1.6l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z" fill="#f5edff" stroke="#a78bfa" stroke-width=".6" stroke-linejoin="round"/></svg>',
};
// הכיתוב של כלי בלי האימוג'י שבתחילתו (בזכוכית יש ציור במקומו)
function aiChatPlainLabel(s) { return String(s || '').replace(/^\p{Extended_Pictographic}[️‍\p{Extended_Pictographic}]*\s*/u, ''); }

function aiChatEl() { return document.getElementById('ai-chat'); }
function aiChatIsOpen() { return !!aiChatEl(); }
function aiChatEsc(s) { return escapeHtmlForReport(s == null ? '' : String(s)); }
function aiChatBody() { const el = aiChatEl(); return el ? el.querySelector('.ai-chat-body') : null; }
function aiChatScroll() { const b = aiChatBody(); if (b) b.scrollTop = b.scrollHeight; }
// ⌨️ בטלפון (מסך מגע) המקלדת לא נפתחת לבד כשפותחים את העוזר או בוחרים כלי - רק כשנוגעים בשורת הכתיבה
// (בקשתה 2026-12-13: "המקלדת מכסה על כל המסך, אפשר שלא תיפתח עד שהמשתמש ילחץ על לרשום משהו?"). במחשב (עכבר) - כמו קודם
function aiChatFocusInput() {
    if (!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches)) return;
    const el = aiChatEl();
    const i = el && el.querySelector('.ai-chat-input input');
    if (i) i.focus();
}

function openAiChat(tool) {
    closeAiChat();
    const wrap = document.createElement('div');
    wrap.id = 'ai-chat';
    wrap.className = 'ai-chat';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', t('ai_chat_title'));
    wrap.innerHTML = `
        <div class="ai-chat-sheet">
            <div class="ai-chat-head">
                <span class="ai-chat-orb" aria-hidden="true">${AI_CHAT_SVG.spark}</span>
                <span class="ai-chat-titles"><b>${aiChatEsc(t('ai_chat_title'))}</b><small>${aiChatEsc(t('ai_chat_sub'))}</small></span>
                ${typeof aihStart === 'function' && aiChatHelpLook() !== 'row' ? `<button type="button" class="ai-chat-help" aria-label="${aiChatEsc(t('ai_help_aria'))}" title="${aiChatEsc(t('ai_help_aria'))}"><span class="ai-help-ring">${AIH_Q_SVG}</span></button>` : ''}
                <button type="button" class="ai-chat-x" aria-label="${aiChatEsc(t('close_btn'))}">${AI_CHAT_SVG.x}</button>
            </div>
            <div class="ai-chat-body" aria-live="polite"></div>
            <div class="ai-chat-suggest" role="group" aria-label="${aiChatEsc(aiChatPlainLabel(t('menu_saved_meals')))}" hidden></div>
            <form class="ai-chat-input" autocomplete="off">
                <input type="text" id="ai-chat-field" maxlength="600" enterkeyhint="send" autocomplete="off" placeholder="${aiChatEsc(t('ai_chat_placeholder'))}" aria-label="${aiChatEsc(t('ai_chat_placeholder'))}">
                <button type="button" class="ai-chat-mic dictate-btn${typeof homeSpeechSupported === 'function' && homeSpeechSupported() ? '' : ' hidden'}" aria-pressed="false" aria-label="${aiChatEsc(t('dictation_btn_aria'))}" title="${aiChatEsc(t('dictation_btn_aria'))}">${AI_CHAT_SVG.mic}</button>
                <button type="submit" class="ai-chat-send" aria-label="${aiChatEsc(t('ai_chat_send'))}">${AI_CHAT_SVG.send}</button>
                <p class="ai-chat-note">${aiChatEsc(t('ai_disclaimer_caption'))}</p>
            </form>
            <input type="file" class="ai-chat-cam-file" accept="image/*" hidden>
        </div>`;
    (document.querySelector('.phone-wrapper') || document.body).appendChild(wrap);
    document.body.classList.add('ai-chat-open');
    wrap.addEventListener('click', e => { if (e.target === wrap) closeAiChat(); });
    wrap.addEventListener('keydown', e => { if (e.key === 'Escape') closeAiChat(); });
    wrap.querySelector('.ai-chat-x').addEventListener('click', () => closeAiChat());
    // ❓ עזרה - שאלות על האפליקציה (ai-help.js)
    const helpBtn = wrap.querySelector('.ai-chat-help');
    if (helpBtn) helpBtn.addEventListener('click', () => { if (!aiChatBusy) aihStart(); });
    if (typeof aihPrev !== 'undefined') aihPrev = '';
    wrap.querySelector('.ai-chat-input').addEventListener('submit', e => { e.preventDefault(); if (aiChatBusy) return; if (typeof stopDictation === 'function') stopDictation(); aiChatSend(); });
    // 🎙️ לדבר במקום להקליד (לפי בקשה מפורשת, 2026-10-21) - אותה הכתבה כמו בפתקים, בכל הכלים של העוזר
    wrap.querySelector('.ai-chat-mic').addEventListener('click', e => { if (typeof toggleDictation === 'function') toggleDictation('ai-chat-field', e.currentTarget); });
    // 📷 צילום של מה שאכלתי (הבחירה שלה 41) - הכפתור בלשונית "מה אכלתי" (aiFoodPhotoBtn)
    const camFile = wrap.querySelector('.ai-chat-cam-file');
    camFile.addEventListener('change', () => { const f = camFile.files && camFile.files[0]; camFile.value = ''; if (f) aiFoodPhotoRun(f); });
    wrap.querySelector('#ai-chat-field').addEventListener('input', aiFoodSuggest);
    wrap.querySelector('#ai-chat-field').addEventListener('input', aiChatAskCalm);
    aiChatHookToasts();
    aiFoodCardEl = null;
    aiChatTool = null;
    aiChatMode = 'auto';
    aiChatWhat = null;
    aiChatBusy = false;
    aiChatAsk = null;
    aiMoney = null;
    aiChatChoice = null;
    aiRecipe = null;
    aiShop = null;
    aiChatFromBag = tool === 'table';
    aiChatSay(t('ai_chat_hi'), aiChatToolChips(), 'is-hello');
    if (tool === 'photo') aiRecipeStart();
    else if (tool) aiChatPickTool(tool);
    setTimeout(aiChatFocusInput, 80);
}

function closeAiChat() {
    const el = aiChatEl();
    if (el && typeof stopDictation === 'function') stopDictation();
    if (el) el.remove();
    document.body.classList.remove('ai-chat-open');
    aiChatUnhookToasts();
    // ❓ נסגר באמצע שאלה: מה שכבר ברור באותה בקשה נשמר (ההודעה מגיעה כהודעה קטנה רגילה)
    if (aiChatChoice) { aiChatChoice = null; if (typeof scheduleClarificationAbandon === 'function') scheduleClarificationAbandon(); }
}

// ---------- בועות וכפתורים ----------
// 💬 הטבעת של בועת השאלה נושמת רק עד שמתחילים לכתוב (הבחירה שלה 26) - אחר כך נשאר צל צבעוני עדין (32)
function aiChatAskCalm() {
    const el = aiChatEl();
    if (el) el.querySelectorAll('.is-ask.is-waiting').forEach(x => x.classList.remove('is-waiting'));
}
// כשכבר כתוב משהו בשדה - בלי נשימה
function aiChatAskWaitOk() {
    const i = document.getElementById('ai-chat-field');
    return !(i && i.value.trim());
}
function aiChatBubble(text, who, cls) {
    const b = aiChatBody();
    if (!b) return null;
    const el = document.createElement('div');
    el.className = `ai-chat-msg ${who === 'me' ? 'is-me' : 'is-bot'}${cls ? ' ' + cls : ''}`;
    // מה שנכתב בשיחה בכיוון של עצמו - קישור או אנגלית משמאל לימין גם בממשק בעברית
    if (who === 'me') el.dir = 'auto';
    if (who !== 'me' && text.includes('💛')) {
        text.split('💛').forEach((part, i) => {
            if (i) { const h = document.createElement('span'); h.className = 'ai-chat-heart'; h.innerHTML = AI_CHAT_SVG.heart; el.appendChild(h); }
            if (part) el.appendChild(document.createTextNode(part));
        });
    } else el.textContent = text;
    b.appendChild(el);
    aiChatScroll();
    return el;
}
function aiChatChips(chips) {
    const b = aiChatBody();
    if (!b || !chips || !chips.length) return null;
    const row = document.createElement('div');
    // ארבעת הכלים - באמצע, שניים בשורה (לפי בקשה מפורשת: "את הכל במרכז... רק שהשיחה תהיה בצד")
    row.className = 'ai-chat-chips' + (chips.every(c => c.tool) ? ' is-tools' : '');
    chips.forEach(c => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `ai-chat-chip${c.cls ? ' ' + c.cls : ''}${c.on ? ' is-on' : ''}`;
        if (c.icon) { btn.innerHTML = c.icon; const sp = document.createElement('span'); sp.textContent = c.label; btn.appendChild(sp); } else btn.textContent = c.label;
        if (c.tool) btn.dataset.tool = c.tool;
        if (c.mode) { btn.dataset.mode = c.mode; btn.setAttribute('aria-pressed', String(!!c.on)); }
        btn.addEventListener('click', c.onClick);
        row.appendChild(btn);
    });
    b.appendChild(row);
    aiChatScroll();
    return row;
}
function aiChatSay(text, chips, cls) {
    const el = aiChatBubble(text, 'bot', cls);
    aiChatChips(chips);
    return el;
}
// 💰 "התקציב שלי" רק למי שהדליק אותו - בהגדרות או בתחתית דף התקציב (aiBudgetOn ב-app.js, בקשתה 2026-12-05)
function aiChatBudgetOn() { return typeof aiBudgetOn === 'function' && aiBudgetOn(); }
function aiChatToolChips() {
    const tools = [['schedule', 'ai_chat_tool_schedule'], ['food', 'ai_chat_tool_food'], ['photo', 'ai_chat_tool_photo'], ['keep', 'keep_title']];
    // 🗂️ "טבלה חדשה" רק למי שמדליק בהגדרות (בקשתה 2026-12-14), או כשנכנסים מהתיק שלי. מי שכותב "טבלה" - נבנית גם בלי הכפתור
    if (aiChatFromBag || (typeof aiTableOn === 'function' && aiTableOn())) tools.push(['table', 'ai_chat_tool_table']);
    if (aiChatBudgetOn()) tools.push(['money', 'ai_chat_tool_money']);
    const chips = tools
        .map(([tool, key]) => ({ label: aiChatPlainLabel(t(key)), icon: AI_CHAT_SVG[tool], tool, cls: 'ai-chat-tool', onClick: () => (tool === 'photo' ? aiRecipeStart() : tool === 'keep' ? keepChatStart() : tool === 'money' ? aiMoneyStart() : aiChatPickTool(tool)) }));
    // ❔ שורה דקה "עזרה ושאלות" ברוחב מלא מתחת לכפתורים (רעיון 16) - רק למי שבחר בה בהגדרות; ברירת המחדל = ה-? למעלה
    if (typeof aihStart === 'function' && aiChatHelpLook() === 'row') {
        chips.push({ label: t('ai_help_row'), icon: AIH_Q_SVG, tool: 'help', cls: 'ai-chat-tool ai-chat-help-row', onClick: () => { if (!aiChatBusy) aihStart(); } });
    }
    return chips;
}
// ❔ איך נראית העזרה: 'circle' (ברירת המחדל) / 'row' (aiHelpLook ב-app.js, נבחר בהגדרות)
function aiChatHelpLook() { return typeof aiHelpLook === 'function' ? aiHelpLook() : 'circle'; }

// ---------- 🧑‍🍳 הוספת מתכון (בקשתה 2026-12-05: "הוספת מתכון" במקום "סריקת מתכון" - מתמונה, מקישור או מטקסט) ----------
// "איך להוסיף את המתכון?": תמונה או קובץ (הסריקה כמו קודם) / קישור (נכתב כאן בשיחה, והשרת קורא את הדף) / טקסט (המתכון
// השלם לא נכנס לשורה של השיחה - נפתח "מתכון חדש" עם התיבה להדבקה). המתכון תמיד נכנס לטופס, לבדיקה ולשמירה
let aiRecipe = null;   // { step: 'how' | 'link' }
function aiRecipeLinkOn() { return typeof recipeLinkLive === 'function' && recipeLinkLive(); }
function aiRecipeEnd() {
    aiRecipe = null;
    const f = document.getElementById('ai-chat-field');
    if (f) f.maxLength = 600;
}
function aiRecipeStart() {
    if (!aiChatIsOpen()) return;
    aiShop = null;
    aiChatTool = null;
    aiChatSyncNote();
    aiChatHighlightTool('photo');
    if (aiChatAsk) aiChatAsk.forEach(el => el && el.remove());
    aiRecipe = { step: 'how' };
    // 💬 אותה בועת שאלה בולטת כמו בשאר הכלים (בקשתה 2026-12-13: "גם פה תעשה את העיצוב החדש") - הטבעת נושמת עד שבוחרים דרך
    const ask = aiChatBubble(t('ai_recipe_q_how'), 'bot', 'is-ask is-waiting');
    const row = aiChatChips([
        { label: t('ai_recipe_by_photo'), icon: AI_CHAT_SVG.camera, cls: 'ai-chat-dest', onClick: () => { aiChatAskCalm(); aiRecipeEnd(); aiChatPhoto(); } },
        ...(aiRecipeLinkOn() ? [{ label: t('ai_recipe_by_link'), icon: AI_CHAT_SVG.link, cls: 'ai-chat-dest', onClick: () => { aiChatAskCalm(); aiRecipeAskLink(); } }] : []),
        { label: t('ai_recipe_by_text'), icon: AI_CHAT_SVG.text, cls: 'ai-chat-dest', onClick: () => { aiChatAskCalm(); aiRecipeEnd(); aiRecipeText(); } },
    ]);
    aiChatAsk = [ask, row].filter(Boolean);
}
function aiRecipeAskLink() {
    if (!aiChatIsOpen()) return;
    const f = document.getElementById('ai-chat-field');
    if (!(aiRecipe && aiRecipe.step === 'link')) {
        aiRecipe = { step: 'link' };
        aiChatBubble(t('ai_recipe_by_link'), 'me');
        aiChatSay(t('ai_recipe_q_link'), null, 'is-ask');
    }
    if (f) { f.maxLength = 2048; f.focus(); }
}
function aiRecipeText() {
    closeAiChat();
    if (typeof openAddRecipeForm !== 'function') return;
    openAddRecipeForm();
    setTimeout(() => { const ta = document.getElementById('recipe-ai-raw-input'); if (ta) ta.focus(); }, 350);
}
// המתכון מהקישור: הצליח - השיחה נסגרת והוא נכנס ל"מתכון חדש"; לא נקרא - אפשר להדביק את הטקסט או לצלם
async function aiRecipeFromLink(url) {
    aiRecipeEnd();
    const typing = aiChatBubble(t('recipe_link_reading'), 'bot', 'is-typing');
    aiChatBusy = true;
    let r;
    try { r = await fetchRecipeFromLink(url); } catch (e) { r = { status: 'failed' }; } finally { aiChatBusy = false; if (typing) typing.remove(); }
    if (r.status === 'ok' || r.status === 'limit') {
        // גם אם השיחה נסגרה בינתיים - המתכון כבר נקרא (ונספר), אז הוא נפתח בטופס
        closeAiChat();
        if (r.status === 'limit') { showAppToast(t('recipe_scan_limit_desc'), 'error'); openPremiumUpgradeModal(); return; }
        openAddRecipeForm();
        applyRecipeScanResult(r.recipe, true);
        return;
    }
    if (!aiChatIsOpen()) return;
    // 🤖 נגמרו פעולות ה-AI: החלון עם שתי החבילות (ai-topup.js) מעל השיחה
    if (r.status === 'premium_limit') { if (typeof openAiTopupSheet === 'function') openAiTopupSheet(); else aiChatSay(t('ai_monthly_limit_reached'), null, 'is-error'); return; }
    if (r.status === 'offline') { aiChatSay(t('error_not_connected'), null, 'is-error'); return; }
    aiChatSay(t('recipe_link_failed'), [
        { label: t('ai_recipe_by_text'), icon: AI_CHAT_SVG.text, cls: 'ai-chat-dest', onClick: () => aiRecipeText() },
        { label: t('ai_recipe_by_photo'), icon: AI_CHAT_SVG.camera, cls: 'ai-chat-dest', onClick: () => aiChatPhoto() },
    ], 'is-error');
}

// ---------- 💰 שיחה על כסף (הבחירה שלה, 2026-11-15: w4 "העוזר מוביל לתקציב") ----------
// שלוש שאלות קצרות ואז סיכום, בלי AI: כמה נכנס בחודש → על מה הולך כסף (צ'יפים) → כמה בערך לכל אחד (שדות) →
// סיכום עם "להכניס לתקציב" (הכנסה צפויה + תקציב מתוכנן + תקציב לכל קטגוריה). תמיד יש "סיימנו" - אין לופ
let aiMoney = null;   // { step: 'income' | 'cats' | 'amounts' | 'summary', income, cats: [], amounts: {} }
function aiMoneyCats() {
    const built = (typeof FINANCE_CATEGORIES !== 'undefined' ? FINANCE_CATEGORIES.expense : []).map(([v, k]) => ({ v, label: t(k) }));
    const custom = typeof getCustomFinanceCategoriesForType === 'function' ? getCustomFinanceCategoriesForType('expense').map(c => ({ v: `custom_${c.id}`, label: `${c.icon || '🏷️'} ${c.name}` })) : [];
    return built.concat(custom);
}
function aiMoneyDone() { return { label: t('ai_money_done'), onClick: () => aiMoneyEnd() }; }
function aiMoneyEnd(silent) {
    aiMoney = null;
    aiChatTool = null;
    aiChatSyncNote();
    aiChatHighlightTool(null);
    if (!silent) aiChatSay(t('ai_chat_hi_again'), aiChatToolChips());
}
// בקשה מפורשת (2026-12-01): "לשנות הכל, אפשר לקחת הצעות ממקומות אחרים, והדוגמה לא טובה - זה לא רק הכנסות זה גם
// הוצאות" → הפתיחה מסבירה את שני הצדדים עם דוגמה לכל אחד; הצעות: לפי מה שנרשם בפועל ב-3 החודשים האחרונים, או
// חלוקת 50/30/20 (צרכים / רצונות / חיסכון); בסיכום אפשר לחזור להכנסה, לקטגוריות או לסכומים, ולהוסיף קטגוריה משלי
const AI_MONEY_NEEDS = ['housing', 'bills', 'food', 'transport', 'health', 'work'];
// ביקשו לסדר תקציב כשהתקציב בעוזר כבוי: שאלה אחת עם "להדליק" - נדלק (בחשבון, כמו המתג בהגדרות) והשיחה על כסף מתחילה
function aiBudgetOffer() {
    aiChatSay(t('ai_budget_off_q'), null, 'is-ask');
    aiChatOnceChips([{ label: t('ai_budget_on_btn'), onClick: async () => {
        aiChatBubble(t('ai_budget_on_btn'), 'me');
        if (typeof toggleAiBudget === 'function') await toggleAiBudget(true);
        if (aiChatIsOpen() && aiChatBudgetOn()) aiMoneyStart();
    } }]);
}
let aiMoneyHist = null;   // { income, spent: { category: avg } } - ממוצע לחודש מהחודשים האחרונים שיש בהם רישומים
async function aiMoneyLoadHistory() {
    if (aiMoneyHist) return aiMoneyHist;
    aiMoneyHist = { income: 0, spent: {} };
    try {
        if (typeof currentFinancePeriodKey !== 'function' || typeof getFinancePeriodRange !== 'function' || typeof shiftMonthKey !== 'function') return aiMoneyHist;
        const key = currentFinancePeriodKey();
        const start = getFinancePeriodRange(shiftMonthKey(key, -3)).start, end = getFinancePeriodRange(shiftMonthKey(key, -1)).end;
        const { data } = await supabaseClient.from('budget_tracker').select('entry_type, category, amount, entry_date').eq('user_id', currentUserId).gte('entry_date', start).lte('entry_date', end).limit(5000);
        const rows = data || [];
        const months = new Set(rows.map(r => String(r.entry_date).slice(0, 7))).size || 1;
        rows.forEach(r => {
            const n = Number(r.amount) || 0;
            if (r.entry_type === 'income') aiMoneyHist.income += n;
            else if (r.entry_type === 'expense') { const c = r.category || 'other'; aiMoneyHist.spent[c] = (aiMoneyHist.spent[c] || 0) + n; }
        });
        aiMoneyHist.income = Math.round(aiMoneyHist.income / months);
        Object.keys(aiMoneyHist.spent).forEach(c => { aiMoneyHist.spent[c] = Math.round(aiMoneyHist.spent[c] / months); });
    } catch {}
    return aiMoneyHist;
}
function aiMoneyHasHistory() { return !!(aiMoneyHist && (aiMoneyHist.income || Object.keys(aiMoneyHist.spent).length)); }
async function aiMoneyStart() {
    if (!aiChatIsOpen()) return;
    aiShop = null;
    if (aiChatAsk) aiChatAsk.forEach(el => el.remove());
    aiChatAsk = null;
    aiChatTool = 'money';
    aiChatSyncNote();
    aiChatHighlightTool('money');
    if (typeof loadCustomFinanceCategories === 'function' && typeof cachedCustomFinanceCategories !== 'undefined' && !cachedCustomFinanceCategories.length) { try { await loadCustomFinanceCategories(); } catch {} }
    aiMoney = { step: 'income', income: 0, cats: [], amounts: {} };
    aiMoneyHist = null;
    await aiMoneyLoadHistory();
    aiChatSay(t('ai_money_intro'));
    const chips = [];
    if (aiMoneyHasHistory()) chips.push({ label: t('ai_money_from_history'), cls: 'is-on', onClick: () => aiMoneyFromHistory() });
    chips.push(aiMoneyDone());
    aiChatSay(t('ai_money_q_income'), chips);
}
// 💡 הכול לפי מה שנרשם בחודשים האחרונים - ישר לסיכום (ומשם לשנות מה שרוצים)
function aiMoneyFromHistory() {
    if (!aiMoney || !aiMoneyHasHistory()) return;
    aiMoney.income = aiMoneyHist.income || aiMoney.income;
    const valid = new Set(aiMoneyCats().map(c => c.v));
    aiMoney.amounts = {};
    Object.entries(aiMoneyHist.spent).forEach(([c, n]) => { if (valid.has(c) && n > 0) aiMoney.amounts[c] = n; });
    aiMoney.cats = Object.keys(aiMoney.amounts);
    if (!aiMoney.income) { aiMoney.step = 'income'; aiChatSay(t('ai_money_need_number'), [aiMoneyDone()]); return; }
    aiMoneySummary();
}
// חלוקת 50/30/20: חצי לצרכים (דיור, חשבונות, מזון, תחבורה, בריאות, עבודה), 30% לשאר, 20% נשאר לחיסכון
function aiMoneyRuleSplit(cats) {
    const needs = cats.filter(c => AI_MONEY_NEEDS.includes(c.v)), wants = cats.filter(c => !AI_MONEY_NEEDS.includes(c.v));
    const out = {};
    const share = (list, total) => { if (!list.length) return; const each = Math.floor(total / list.length); list.forEach(c => { out[c.v] = each; }); };
    const inc = aiMoney.income || 0;
    if (!wants.length) share(needs, inc * 0.8);
    else if (!needs.length) share(wants, inc * 0.8);
    else { share(needs, inc * 0.5); share(wants, inc * 0.3); }
    return out;
}
function aiMoneyNumbers(text) {
    const s = String(text || '').replace(/(\d),(\d{3})/g, '$1$2').replace(/(\d+(?:\.\d+)?)\s*(אלף|k\b|K\b|thousand)/g, (m, n) => String(Number(n) * 1000));
    return (s.match(/\d+(?:\.\d+)?/g) || []).map(Number).filter(n => n > 0);
}
function aiMoneyAnswer(text) {
    if (!aiMoney) return;
    if (aiMoney.step === 'income') {
        const total = aiMoneyNumbers(text).reduce((a, b) => a + b, 0);
        if (!total) { aiChatSay(t('ai_money_need_number'), [aiMoneyDone()]); return; }
        aiMoney.income = Math.round(total);
        aiMoneyAskCats();
        return;
    }
    // בשאר השלבים התשובה היא בכפתורים ובשדות
    aiChatSay(t('ai_money_use_buttons'), [aiMoneyDone()]);
}
function aiMoneyAskCats() {
    aiMoney.step = 'cats';
    const chosen = new Set(aiMoney.cats);
    aiChatSay(t('ai_money_q_cats'));
    aiChatChips(aiMoneyCats().map(c => ({
        label: c.label, cls: 'ai-chat-mode', on: chosen.has(c.v),
        onClick: e => { chosen.has(c.v) ? chosen.delete(c.v) : chosen.add(c.v); e.currentTarget.classList.toggle('is-on', chosen.has(c.v)); },
    })));
    aiChatChips([{ label: t('ai_money_next'), cls: 'is-on', onClick: () => {
        if (!chosen.size) { aiChatSay(t('ai_money_pick_one')); return; }
        aiMoney.cats = [...chosen];
        aiMoneyAskAmounts();
    } }, { label: t('ai_money_add_cat'), onClick: () => { aiMoney.cats = [...chosen]; aiMoneyAddCat(); } }, aiMoneyDone()]);
}
// ＋ קטגוריה משלי - נשמרת גם בתקציב (custom_finance_categories) ונבחרת מיד
function aiMoneyAddCat() {
    const b = aiChatBody();
    if (!b) return;
    const form = document.createElement('form');
    form.className = 'ai-chat-msg is-bot ai-chat-fix ai-money-form';
    form.innerHTML = `<label><span>${aiChatEsc(t('ai_money_add_cat_ph'))}</span><input type="text" name="n" maxlength="40" required></label><button type="submit" class="ai-chat-chip is-on">${aiChatEsc(t('ai_money_next'))}</button>`;
    form.addEventListener('submit', async e => {
        e.preventDefault();
        const name = form.querySelector('[name="n"]').value.trim().slice(0, 40);
        if (!name) return;
        form.querySelectorAll('input, button').forEach(x => { x.disabled = true; });
        const { data, error } = await supabaseClient.from('custom_finance_categories').insert({ user_id: currentUserId, username: currentUsername, entry_type: 'expense', name, icon: '🏷️', sort_order: Date.now() }).select('id').single();
        if (error || !data) { aiChatSay(t('nm_save_error'), [aiMoneyDone()], 'is-error'); return; }
        if (typeof loadCustomFinanceCategories === 'function') { try { await loadCustomFinanceCategories(); } catch {} }
        aiMoney.cats = [...new Set([...aiMoney.cats, `custom_${data.id}`])];
        aiMoneyAskCats();
    });
    b.appendChild(form);
    aiChatScroll();
    form.querySelector('input').focus();
}
function aiMoneyAskAmounts() {
    aiMoney.step = 'amounts';
    const b = aiChatBody();
    if (!b) return;
    aiChatSay(t('ai_money_q_amounts'));
    const cats = aiMoneyCats().filter(c => aiMoney.cats.includes(c.v));
    const known = typeof cachedFinanceCatTargets !== 'undefined' ? cachedFinanceCatTargets : {};
    // 💡 הצעות שממלאות את השדות (ואפשר לשנות כל מספר): לפי ההוצאות שלי בחודשים האחרונים / חלוקת 50/30/20
    const fill = vals => { cats.forEach(c => { const inp = form.querySelector(`[name="${CSS.escape(c.v)}"]`); if (inp && vals[c.v] != null) inp.value = Math.round(vals[c.v]); }); };
    const sugg = [];
    if (aiMoneyHist && cats.some(c => aiMoneyHist.spent[c.v] > 0)) sugg.push({ label: t('ai_money_sugg_mine'), onClick: () => fill(aiMoneyHist.spent) });
    if (aiMoney.income > 0) sugg.push({ label: t('ai_money_sugg_rule'), onClick: () => fill(aiMoneyRuleSplit(cats)) });
    if (sugg.length) aiChatChips(sugg);
    const form = document.createElement('form');
    form.className = 'ai-chat-msg is-bot ai-chat-fix ai-money-form';
    form.innerHTML = cats.map(c => `<label><span>${aiChatEsc(c.label)}</span><input type="number" name="${aiChatEsc(c.v)}" inputmode="decimal" min="0" step="1" value="${aiChatEsc(aiMoney.amounts[c.v] || known[c.v] || '')}"></label>`).join('')
        + `<button type="submit" class="ai-chat-chip is-on">${aiChatEsc(t('ai_money_next'))}</button>`;
    form.addEventListener('submit', e => {
        e.preventDefault();
        aiMoney.amounts = {};
        cats.forEach(c => { const v = Math.max(0, Math.round(Number(form.querySelector(`[name="${CSS.escape(c.v)}"]`).value) || 0)); if (v) aiMoney.amounts[c.v] = v; });
        form.querySelectorAll('input, button').forEach(x => { x.disabled = true; });
        aiMoneySummary();
    });
    b.appendChild(form);
    aiChatScroll();
    const first = form.querySelector('input');
    if (first) first.focus();
}
function aiMoneySummary() {
    aiMoney.step = 'summary';
    const total = Object.values(aiMoney.amounts).reduce((a, n) => a + n, 0);
    const left = aiMoney.income - total;
    const fmt = n => Math.round(n).toLocaleString();
    const b = aiChatBody();
    if (!b) return;
    aiChatSay(t('ai_money_summary_intro'));
    const card = document.createElement('div');
    card.className = 'ai-chat-msg is-bot ai-money-sum';
    card.innerHTML = `<div><span>${aiChatEsc(t('ai_money_sum_in'))}</span><b>${fmt(aiMoney.income)}</b></div>`
        + `<div><span>${aiChatEsc(t('ai_money_sum_out'))}</span><b>${fmt(total)}</b></div>`
        + `<div class="${left < 0 ? 'is-over' : 'is-left'}"><span>${aiChatEsc(t(left < 0 ? 'ai_money_sum_over' : 'ai_money_sum_left'))}</span><b>${fmt(Math.abs(left))}</b></div>`;
    b.appendChild(card);
    aiChatChips([
        { label: t('ai_money_save'), cls: 'is-on', onClick: () => aiMoneySave() },
        { label: t('ai_money_change_income'), onClick: () => { aiMoney.step = 'income'; aiChatSay(t('ai_money_q_income'), [aiMoneyDone()]); } },
        { label: t('ai_money_change_cats'), onClick: () => aiMoneyAskCats() },
        { label: t('ai_money_change'), onClick: () => aiMoneyAskAmounts() },
        aiMoneyDone(),
    ]);
}
async function aiMoneySave() {
    if (!aiMoney || !supabaseClient || !currentUserId) return;
    const m = aiMoney;
    const total = Object.values(m.amounts).reduce((a, n) => a + n, 0);
    const monthKey = typeof currentFinancePeriodKey === 'function' ? currentFinancePeriodKey() : getLocalDateString().slice(0, 7);
    const rows = Object.entries(m.amounts).map(([category, amount]) => ({ user_id: currentUserId, category, amount, updated_at: new Date().toISOString() }));
    const [r1, r2] = await Promise.all([
        supabaseClient.from('budget_monthly_targets').upsert({ user_id: currentUserId, username: currentUsername, month_key: monthKey, target_income: m.income, target_amount: total }, { onConflict: 'user_id,month_key' }),
        rows.length ? supabaseClient.from('budget_category_targets').upsert(rows, { onConflict: 'user_id,category' }) : Promise.resolve({ error: null }),
    ]);
    if (!aiChatIsOpen()) return;
    if ((r1 && r1.error) || (r2 && r2.error)) { aiChatSay(t('nm_save_error'), [aiMoneyDone()], 'is-error'); return; }
    if (typeof renderFinanceSummary === 'function' && document.getElementById('finance-summary-month-label')) { try { renderFinanceSummary(); } catch {} }
    aiMoneyEnd(true);
    aiChatSay(t('ai_money_saved'), [
        { label: t('ai_money_open_budget'), onClick: () => { closeAiChat(); showTabSection('finance-section'); } },
        { label: t('ai_chat_more'), onClick: () => aiChatSay(t('ai_chat_hi_again'), aiChatToolChips()) },
    ], 'is-ok');
}
function aiChatModeChips() {
    return [['onetime', 'ai_chat_mode_onetime'], ['recurring', 'ai_chat_mode_recurring'], ['recurring-daily', 'ai_chat_mode_daily']]
        .map(([mode, key]) => ({
            label: t(key), mode, on: aiChatMode === mode, cls: 'ai-chat-mode',
            onClick: e => {
                aiChatMode = aiChatMode === mode ? 'auto' : mode;
                e.currentTarget.parentElement.querySelectorAll('.ai-chat-mode').forEach(x => { const on = x.dataset.mode === aiChatMode; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', String(on)); });
            },
        }));
}
// סימון הכלי בכפתורים בלבד (לסיור באפליקציה) - בלי הודעה חדשה
function aiChatHighlightTool(tool) {
    const el = aiChatEl();
    if (el) el.querySelectorAll('.ai-chat-tool').forEach(x => x.classList.toggle('is-on', x.dataset.tool === tool));
    const help = el && el.querySelector('.ai-chat-help');
    if (help) { help.classList.toggle('is-on', tool === 'help'); help.setAttribute('aria-pressed', String(tool === 'help')); }
    // כלי אחר - כרטיס האוכל ושורת ההצעות יורדים
    if (tool !== 'food') { aiFoodCardDrop(); aiFoodSuggestHide(); }
}
// "AI עלול לטעות" לא מופיע בכלי "משהו ליומן" (לפי בקשה מפורשת: "אפשר למחוק רק ביומן בכל השאר להשאיר")
// ❓ בעזרה אין AI (התשובות מהשאלות והתשובות של האפליקציה) - גם שם לא מופיע
function aiChatSyncNote() { const el = aiChatEl(); if (el) { el.classList.toggle('is-schedule', aiChatTool === 'schedule'); el.classList.toggle('is-help', aiChatTool === 'help'); } }
function aiChatPickTool(tool) {
    if (!aiChatIsOpen()) return;
    aiRecipeEnd();
    aiShop = null;
    aiChatTool = tool;
    aiChatSyncNote();
    aiChatHighlightTool(tool);
    if (aiChatAsk) aiChatAsk.forEach(el => el.remove());
    // 🍎 "מה אכלתי": הכרטיס עם הלשוניות (מה אכלתי | קבועות | רשימה) - השאלה בתוך הלשונית הראשונה
    if (tool === 'food') {
        const card = aiFoodCard();
        aiChatAsk = card ? [card] : null;
    } else {
        // 💬 בועת שאלה בולטת (הבחירות שלה 26 + 32): גל אור אחד, טבעת שנושמת עד שמתחילים לכתוב, ואז צל עדין
        const ask = aiChatBubble(t('ai_chat_ask_' + tool), 'bot', 'is-ask is-waiting');
        const modes = tool === 'schedule' ? aiChatChips(aiChatModeChips()) : null;
        // 📷 תור / הזמנה מתמונה (בחירתה 2026-12-08): נפתח הטופס של אירוע חדש ובחירת התמונה, והפרטים נשארים שם לבדיקה (calendar-details.js)
        const photo = tool === 'schedule' && typeof calxPhotoFromAssistant === 'function' ? aiChatChips([{ label: t('calx_photo_btn'), icon: AI_CHAT_SVG.camera, cls: 'ai-chat-dest ai-chat-photo-event', onClick: () => calxPhotoFromAssistant() }]) : null;
        aiChatAsk = [ask, modes, photo].filter(Boolean);
    }
    aiChatFocusInput();
}
let aiChatReminderAsked = false;
function aiChatAskReminder(cand) {
    if (!aiChatIsOpen()) return;
    const pick = (label, minutes) => ({
        label, onClick: async () => {
            if (!minutes) { aiChatSay(t('ai_chat_rem_skip')); return; }
            const ok = typeof setScheduleAiReminder === 'function' && await setScheduleAiReminder(cand, minutes);
            if (!aiChatIsOpen()) return;
            aiChatSay(ok ? `${t('ai_chat_rem_done')} · ${label}` : t('nm_save_error'), null, ok ? 'is-ok' : 'is-error');
        },
    });
    aiChatSay(t('ai_chat_rem_q'), [pick(t('ai_chat_rem_10'), 10), pick(t('ai_chat_rem_30'), 30), pick(t('ai_chat_rem_60'), 60), pick(t('ai_chat_rem_none'), 0)]);
}
// 📍 "„קניון עזריאלי” – זה מקום שאפשר לנסוע אליו?" - כן = נשמר כמקום (סיכה של Waze / מפות ליד הפריט); לא = כלום.
// כמה מקומות - אחד אחרי השני, ובסוף (אם יש) שאלת התזכורת
function aiChatAskPlace(list, then) {
    if (!aiChatIsOpen()) return;
    const ask = list[0];
    const next = () => setTimeout(() => {
        if (list.length > 1) aiChatAskPlace(list.slice(1), then);
        else if (then) then();
    }, 300);
    // תשובה אחת - שני הכפתורים ננעלים בנגיעה (שלא יישמר פעמיים)
    const lock = e => { const row = e && e.currentTarget && e.currentTarget.closest('.ai-chat-chips'); if (row) row.querySelectorAll('button').forEach(b => { b.disabled = true; }); };
    aiChatSay(t('ai_chat_place_q').replace('{place}', ask.place), [
        { label: t('ai_chat_place_yes'), cls: 'ai-chat-place-yes', onClick: async e => {
            lock(e);
            const ok = typeof setScheduleAiPlace === 'function' && await setScheduleAiPlace(ask);
            if (!aiChatIsOpen()) return;
            aiChatSay(ok ? t('ai_chat_place_saved') : t('nm_save_error'), null, ok ? 'is-ok' : 'is-error');
            next();
        } },
        { label: t('ai_chat_place_no'), cls: 'ai-chat-place-no', onClick: e => { lock(e); aiChatSay(t('ai_chat_place_skip')); next(); } },
    ], 'is-ask');
}
function aiChatAfterChips(tool) {
    const chips = [{ label: t('ai_chat_more'), onClick: () => { aiChatTool = null; aiChatSyncNote(); aiChatSay(t('ai_chat_hi_again'), aiChatToolChips()); } }];
    // 📅 נפתח הלוח החודשי בדיוק על היום של מה שנוסף עכשיו (בקשתה 2026-11-24), ובלי תוצאה - הלוח כרגיל
    if (tool === 'schedule') chips.push({ label: t('ai_chat_see_calendar'), onClick: () => {
        closeAiChat();
        const date = typeof scheduleAiResultDate === 'function' ? scheduleAiResultDate() : null;
        if (date && typeof openCalendarAtDate === 'function') openCalendarAtDate(date); else showTabSection('schedule-section');
    } });
    // ✏️ דבר אחד שנוסף (או סדרה אחת) - נפתח לתיקון בנגיעה (בחירתה 2026-12-05, הצעה 3)
    const one = tool === 'schedule' ? aiChatCreatedOne() : null;
    if (one) chips.unshift({ label: t('ai_chat_fix'), cls: 'ai-chat-fix-chip', onClick: () => {
        closeAiChat();
        if (one.table === 'calendar_events') openEditCalendarEvent({ id: one.row.id });
        else openGlanceTaskEditor(one.row.id, one.row.task_title, String(one.row.time_of_day || '').slice(0, 5), one.row.day_of_week, one.row.reminder_minutes, one.row.reminder_text);
    } });
    // ↺ "השבוע אין" בטעות - מחזירים
    const skips = tool === 'schedule' && typeof scheduleAiLastSkips !== 'undefined' ? scheduleAiLastSkips : [];
    if (skips.length) chips.unshift({ label: t('calv_undo'), cls: 'ai-chat-fix-chip', onClick: async e => {
        if (e && e.currentTarget) e.currentTarget.disabled = true;
        const list = scheduleAiLastSkips;
        scheduleAiLastSkips = [];
        const ok = list.length && typeof aiUndoSkips === 'function' && await aiUndoSkips(list);
        if (aiChatIsOpen() && ok) aiChatSay(t('calv_restored'), null, 'is-ok');
    } });
    // ⏰ אחרי שנוסף משהו עם שעה ובלי תזכורת - שאלה אחת: לשים גם תזכורת? (בקשתה 2026-11-24)
    // 📍 ולפניה - "זה מקום?" כשה-AI לא בטוח (בקשתה 2026-12-17); התזכורת אחרי התשובה
    if (tool === 'schedule' && !aiChatReminderAsked && typeof scheduleAiReminderCandidates === 'function') {
        const cand = scheduleAiReminderCandidates();
        const places = typeof scheduleAiPlaceAsks !== 'undefined' ? scheduleAiPlaceAsks.splice(0) : [];
        const then = cand ? () => aiChatAskReminder(cand) : null;
        if (cand || places.length) { aiChatReminderAsked = true; setTimeout(() => places.length ? aiChatAskPlace(places, then) : then(), 350); }
    }
    if (tool === 'money_log') chips.push({ label: t('ai_money_open_budget'), onClick: () => { closeAiChat(); showTabSection('finance-section'); } });
    if (tool === 'food') {
        const entry = aiChatFoodEntry();
        if (entry) chips.unshift({ label: t('ai_chat_food_edit'), cls: 'ai-chat-fix-chip', onClick: () => aiChatOpenFoodFix(entry) });
        // ⭐ כל ארוחה שנרשמה - אפשר לשמור אותה כארוחה קבועה (בקשתה 2026-12-07). מה שנרשם מהקבועות כבר שמור
        if (entry && !entry.fromPreset) chips.splice(1, 0, aiChatPresetChip(entry));
        chips.push({ label: t('ai_chat_see_food'), onClick: () => { closeAiChat(); showTabSection('nutrition-section'); } });
    }
    return chips;
}

// מה שהעוזר הוסיף עכשיו, אם זה דבר אחד בלבד (שורה ביומן / סדרה אחת - הפעם הראשונה שלה / שורה בשגרה השבועית)
function aiChatCreatedOne() {
    if (typeof scheduleAiCreated === 'undefined' || !scheduleAiCreated) return null;
    const cal = scheduleAiCreated.calendar || [], weekly = scheduleAiCreated.weekly || [];
    if (weekly.length === 1 && !cal.length) return { table: 'weekly_schedule', row: weekly[0] };
    if (!weekly.length && cal.length) {
        const groups = new Set(cal.map(r => r.recurrence_group_id || r.id));
        if (groups.size === 1) return { table: 'calendar_events', row: cal.slice().sort((a, b) => String(a.event_date).localeCompare(String(b.event_date)))[0] };
    }
    return null;
}

// ---------- ✏️ תיקון קלוריות / חלבון של מה שנרשם עכשיו ----------
// lastFoodQuickEntry (app.js) מתאפס בכל שליחה של אוכל, אז זה תמיד מה שנרשם בשליחה הזו
function aiChatFoodEntry() {
    return typeof lastFoodQuickEntry !== 'undefined' && lastFoodQuickEntry ? lastFoodQuickEntry : null;
}
function aiChatOpenFoodFix(entry) {
    const b = aiChatBody();
    if (!b || !entry) return;
    b.querySelectorAll('.ai-chat-fix').forEach(el => el.remove());
    const form = document.createElement('form');
    form.className = 'ai-chat-msg is-bot ai-chat-fix';
    const prot = entry.protein != null ? Math.round(entry.protein) : '';
    form.innerHTML = `<label><span>${aiChatEsc(t('calories_input_placeholder'))}</span><input type="number" name="cal" inputmode="numeric" min="1" max="9999" step="1" value="${aiChatEsc(entry.calories)}"></label>`
        + `<label><span>${aiChatEsc(t('protein_input_placeholder'))}</span><input type="number" name="prot" inputmode="numeric" min="0" max="999" step="1" value="${aiChatEsc(prot)}"></label>`
        + `<button type="submit" class="ai-chat-chip is-on">${aiChatEsc(t('save_generic'))}</button>`;
    form.addEventListener('submit', async e => {
        e.preventDefault();
        const calRaw = form.querySelector('[name="cal"]').value.trim();
        const protRaw = form.querySelector('[name="prot"]').value.trim();
        const cal = Math.round(Number(calRaw));
        const protein = protRaw === '' ? null : Math.round(Number(protRaw));
        if (!calRaw || !Number.isFinite(cal) || cal <= 0 || (protein != null && (!Number.isFinite(protein) || protein < 0))) {
            aiChatSay(t('ai_chat_food_invalid'), null, 'is-error');
            return;
        }
        const btn = form.querySelector('button');
        btn.disabled = true;
        const ok = await updateQuickLogEntry(entry, cal, protein);
        if (!aiChatIsOpen()) return;
        if (!ok) { btn.disabled = false; aiChatSay(t('nm_save_error'), null, 'is-error'); return; }
        form.remove();
        const summary = `${cal} ${t('calories_unit')}${protein != null ? ` · ${t('nm_protein_short').replace('{n}', protein)}` : ''}`;
        aiChatSay(`${t('ai_chat_food_updated')} ${entry.text} (${summary})`, aiChatAfterChips('food'), 'is-ok');
    });
    b.appendChild(form);
    aiChatScroll();
    const first = form.querySelector('input');
    if (first) { first.focus(); first.select(); }
}

// ---------- ⭐ שמירה כארוחה קבועה ----------
// בקשתה 2026-12-07: "ובAI כל ארוחה שמוסיפים תהיה האפשרות לשמור כארוחה קבועה". אחרי כל ארוחה שנרשמה בעוזר - "⭐ שמירה כארוחה
// קבועה" פותח כאן בשיחה טופס קטן: השם (אפשר לשנות), סוג הארוחה (מסומן לפי השעה; "✏️ אחר" = כותבים לבד) ושמירה. אותה רשימה
// כמו ⭐ ארוחות קבועות (meal_presets) ואותה מגבלה בחינם. ארוחה שכבר שמורה באותו שם - לא נשמרת פעמיים
function aiChatPresetChip(entry) {
    return { label: `⭐ ${t('meal_save_preset_title')}`, cls: 'ai-chat-fix-chip', onClick: () => aiChatOpenPresetSave(entry) };
}
function aiChatPresetGuess() {
    const h = new Date().getHours();
    return h < 11 ? 'morning' : h < 16 ? 'noon' : 'evening';
}
function aiChatOpenPresetSave(entry) {
    const b = aiChatBody();
    if (!b || !entry) return;
    b.querySelectorAll('.ai-chat-preset').forEach(el => el.remove());
    const cats = typeof PRESET_CATEGORY_ORDER !== 'undefined' ? PRESET_CATEGORY_ORDER : ['morning', 'noon', 'evening', 'snack'];
    let cat = aiChatPresetGuess();
    const form = document.createElement('form');
    form.className = 'ai-chat-msg is-bot ai-chat-fix ai-chat-preset';
    const summary = `${entry.calories} ${t('calories_unit')}${entry.protein != null ? ` · ${t('nm_protein_short').replace('{n}', Math.round(entry.protein))}` : ''}`;
    form.innerHTML = `<label class="ai-chat-preset-name"><span>${aiChatEsc(t('preset_name_placeholder'))}</span><input type="text" name="name" maxlength="120" value="${aiChatEsc(entry.label || entry.text)}"></label>`
        + `<span class="ai-chat-preset-sum">${aiChatEsc(summary)}</span>`
        + `<div class="ai-chat-preset-cats" role="group" aria-label="${aiChatEsc(t('ai_preset_cat_q'))}"><span class="ai-chat-preset-q">${aiChatEsc(t('ai_preset_cat_q'))}</span>`
        + cats.map(k => `<button type="button" class="ai-chat-chip${k === cat ? ' is-on' : ''}" data-cat="${k}" aria-pressed="${k === cat}">${aiChatEsc(t('preset_cat_' + k))}</button>`).join('')
        + `<button type="button" class="ai-chat-chip" data-cat="" aria-pressed="false">${aiChatEsc(t('select_other_manual'))}</button></div>`
        + `<input type="text" name="other" class="ai-chat-preset-other hidden" maxlength="40" placeholder="${aiChatEsc(t('select_other_placeholder'))}" aria-label="${aiChatEsc(t('select_other_manual'))}">`
        + `<button type="submit" class="ai-chat-chip is-on ai-chat-preset-save">${aiChatEsc(t('save_generic'))}</button>`;
    const other = form.querySelector('[name="other"]');
    form.querySelectorAll('[data-cat]').forEach(btn => btn.addEventListener('click', () => {
        cat = btn.dataset.cat;
        form.querySelectorAll('[data-cat]').forEach(x => { const on = x === btn; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', String(on)); });
        other.classList.toggle('hidden', cat !== '');
        if (cat === '') other.focus();
    }));
    form.addEventListener('submit', async e => {
        e.preventDefault();
        const save = form.querySelector('.ai-chat-preset-save');
        if (save.disabled) return;
        const name = form.querySelector('[name="name"]').value.trim();
        const category = cat || other.value.trim();
        if (!name) { aiChatSay(t('meal_save_preset_missing'), null, 'is-error'); return; }
        if (!category) { aiChatSay(t('select_other_missing'), null, 'is-error'); other.focus(); return; }
        save.disabled = true;
        try {
            if (typeof loadPresetManageList === 'function') await loadPresetManageList();
            const list = typeof cachedPresets !== 'undefined' ? cachedPresets : [];
            if (list.some(p => String(p.food_name || '').trim().toLowerCase() === name.toLowerCase())) {
                form.remove();
                aiChatSay(t('ai_preset_exists').replace('{name}', name), aiChatAfterChips('food'));
                return;
            }
            if (!isPremiumUser && list.length >= MEAL_PRESET_FREE_LIMIT) {
                save.disabled = false;
                aiChatSay(t('preset_limit_desc'), [{ label: t('premium_upgrade_cta'), onClick: () => { closeAiChat(); openPremiumUpgradeModal(); } }], 'is-error');
                return;
            }
            const { error } = await supabaseClient.from('meal_presets').insert({
                username: currentUsername, user_id: currentUserId, meal_category: category, food_name: name,
                calories: Math.round(Number(entry.calories) || 0), protein_grams: entry.protein != null ? entry.protein : null, description: null,
            });
            if (!aiChatIsOpen()) return;
            if (error) { save.disabled = false; aiChatSay(t('nm_save_error'), null, 'is-error'); return; }
            if (typeof loadMealPresetsToSelects === 'function') loadMealPresetsToSelects();
            if (typeof loadPresetManageList === 'function') loadPresetManageList();
            form.remove();
            aiChatSay(`⭐ ${t('meal_save_preset_success')} ${name}`, [
                { label: `⭐ ${t('menu_saved_meals')}`, onClick: () => { closeAiChat(); if (typeof openSavedMealsPage === 'function') openSavedMealsPage(); } },
                { label: t('ai_chat_more'), onClick: () => { aiChatTool = null; aiChatSyncNote(); aiChatSay(t('ai_chat_hi_again'), aiChatToolChips()); } },
            ], 'is-ok');
        } catch {
            save.disabled = false;
            if (aiChatIsOpen()) aiChatSay(t('nm_save_error'), null, 'is-error');
        }
    });
    b.appendChild(form);
    aiChatScroll();
}

// ---------- 🍎 כרטיס האוכל: מה אכלתי | קבועות | רשימה (בחירתה 2026-12-07: "כרטיס אוכל עם לשוניות - מספר 4") ----------
// קודם (בקשתה: "תוסיף לעוזר אישי ארוחה קבועה ורשימה בתוך האוכל בצורה חכמה") היו כאן כרטיסים של השעה וכפתור לרשימה.
// עכשיו ב"מה אכלתי" יש כרטיס אחד עם שלוש לשוניות:
// "מה אכלתי" - כותבים חופשי בשורה למטה. "קבועות" - חיפוש, ו-＋ רושם בנגיעה אחת עם המספרים השמורים, בלי AI, בדיוק כמו
// "+ להיום" בדף שלהן (קודם אלה שמתאימות לשעה, ובכל קבוצה - מה שנבחר לאחרונה); האישור ✓ בתוך הכרטיס. "רשימה" - רשימת
// הקניות: ✓ מסמן שנקנה (הקו נשאר, כמו ברשימה עצמה), ושורה להוספה; כשהלשונית הזו פתוחה גם מה שנכתב בשורה למטה נכנס
// לרשימה (shopAddMany - בלי כפילויות). וגם בכתיבה חופשית: שם של ארוחה קבועה ("אכלתי טוסט גבינה") נרשם מהקבועות, וכשיש
// במשפט עוד משהו - שואלים קודם; "נגמר החלב והביצים" / "אין לנו לחם" מציע להוסיף לרשימת הקניות, וכל פריט עם ✓ שאפשר להוריד
let aiShop = null;          // { step: 'list' } - הלשונית "רשימה" פתוחה: מה שנכתב בשורה למטה נכנס לרשימה
let aiFoodCardEl = null;    // הכרטיס שבשיחה (יש רק אחד - בחירה חדשה ב"מה אכלתי" מחליפה אותו)
const AI_FOOD_SVG = {
    pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L18.5 9.5l-4-4L4 16z"/><path d="M13 7l4 4"/></svg>',
    star: '<svg class="ai-food-star" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.6l2.5 5.2 5.7.8-4.1 4 1 5.6L12 16.5l-5.1 2.7 1-5.6-4.1-4 5.7-.8z"/></svg>',
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2.2l2.1 10.2a1.6 1.6 0 0 0 1.6 1.3h7.9a1.6 1.6 0 0 0 1.6-1.2L20 8H6.2"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>',
};
function aiFoodPresets() { return typeof cachedPresets !== 'undefined' && Array.isArray(cachedPresets) ? cachedPresets : []; }
function aiFoodHourCats() {
    const h = new Date().getHours();
    return h >= 5 && h < 11 ? ['morning'] : h >= 11 && h < 16 ? ['noon', 'soup'] : h >= 16 && h < 22 ? ['evening', 'soup'] : ['snack', 'sweet', 'dessert', 'drinks'];
}
// הקבועות לפי הסדר: קודם אלה שמתאימות לשעה, ובכל קבוצה - מה שנבחר לאחרונה
function aiFoodOrdered() {
    const cats = aiFoodHourCats();
    const recent = (a, b) => String(b.last_used_at || '').localeCompare(String(a.last_used_at || ''));
    const all = aiFoodPresets();
    return all.filter(p => cats.includes(p.meal_category)).sort(recent).concat(all.filter(p => !cats.includes(p.meal_category)).sort(recent));
}
function aiFoodKcal(p) { return `${p.calories} ${t('calories_unit')}`; }
function aiFoodCardOn() { return !!(aiFoodCardEl && aiFoodCardEl.isConnected); }
function aiFoodCardDrop() {
    if (aiFoodCardEl) aiFoodCardEl.remove();
    aiFoodCardEl = null;
    aiShop = null;
}
function aiFoodCard() {
    const b = aiChatBody();
    if (!b) return null;
    aiFoodCardDrop();
    const tabs = [['write', AI_FOOD_SVG.pen, aiChatPlainLabel(t('ai_chat_tool_food'))], ['saved', AI_FOOD_SVG.star, t('ai_food_tab_saved')], ['list', AI_FOOD_SVG.cart, t('ai_food_tab_list')]];
    const card = document.createElement('div');
    card.className = 'ai-food-card';
    card.innerHTML = `<div class="ai-food-tabs" role="tablist" aria-label="${aiChatEsc(aiChatPlainLabel(t('ai_chat_tool_food')))}">${tabs.map(([k, ic, label]) =>
        `<button type="button" role="tab" class="ai-food-tab" data-tab="${k}" id="ai-food-tab-${k}" aria-controls="ai-food-pane" aria-selected="false" tabindex="-1">${ic}<span>${aiChatEsc(label)}</span></button>`).join('')}</div>
        <div class="ai-food-pane" id="ai-food-pane" role="tabpanel"></div>`;
    card.querySelectorAll('.ai-food-tab').forEach(btn => btn.addEventListener('click', () => aiFoodShowTab(btn.dataset.tab, true)));
    // ←/→ בין הלשוניות (מימין לשמאל - הפוך), Home / End
    card.querySelector('.ai-food-tabs').addEventListener('keydown', e => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault();
        const order = tabs.map(x => x[0]);
        const rtl = getComputedStyle(card).direction === 'rtl';
        const cur = order.indexOf(card.dataset.tab);
        let i = e.key === 'Home' ? 0 : e.key === 'End' ? order.length - 1 : cur + ((e.key === 'ArrowRight') !== rtl ? 1 : -1);
        i = (i + order.length) % order.length;
        aiFoodShowTab(order[i], true);
        const btn = card.querySelector(`.ai-food-tab[data-tab="${order[i]}"]`);
        if (btn) btn.focus();
    });
    b.appendChild(card);
    aiFoodCardEl = card;
    // ✏️ תמיד נפתח ב"מה אכלתי" (בקשתה 2026-12-07: "אני רוצה שזה יפתח ישר במה אכלתי כדיפולט"); הקבועות - בנגיעה בלשונית
    aiFoodShowTab('write', false);
    aiFoodCardIntoView(card);
    return card;
}
// הלשוניות תמיד נראות כשהכרטיס נפתח: כרטיס שנכנס כולו - גוללים לסוף כרגיל; כרטיס גבוה מהחלון - הראש שלו למעלה
function aiFoodCardIntoView(card) {
    const b = aiChatBody();
    if (!b || !card || !card.isConnected) return;
    if (card.offsetHeight <= b.clientHeight - 16) { aiChatScroll(); return; }
    b.scrollTop += card.getBoundingClientRect().top - b.getBoundingClientRect().top - 8;
}
function aiFoodShowTab(tab, byUser) {
    const card = aiFoodCardEl;
    if (!card || !card.isConnected) return;
    if (byUser) { aiChatTool = 'food'; aiChatSyncNote(); aiChatHighlightTool('food'); }
    card.dataset.tab = tab;
    card.querySelectorAll('.ai-food-tab').forEach(btn => {
        const on = btn.dataset.tab === tab;
        btn.classList.toggle('is-on', on);
        btn.setAttribute('aria-selected', String(on));
        btn.tabIndex = on ? 0 : -1;
    });
    const pane = card.querySelector('.ai-food-pane');
    pane.setAttribute('aria-labelledby', `ai-food-tab-${tab}`);
    aiShop = tab === 'list' ? { step: 'list' } : null;
    aiFoodSuggestHide();
    pane.innerHTML = '';
    if (tab === 'write') {
        pane.innerHTML = `<p class="ai-food-write is-ask${aiChatAskWaitOk() ? ' is-waiting' : ''}">${aiChatEsc(t('ai_chat_ask_food'))}</p><div class="ai-food-acts"></div>`;
        const acts = pane.querySelector('.ai-food-acts');
        aiFoodPhotoBtn(acts);
        aiFoodSweetBtn(pane, acts);
    }
    else if (tab === 'saved') aiFoodSavedPane(pane);
    else aiFoodListPane(pane);
}
// 📷 "צילום של מה שאכלתי" (הבחירה שלה 41): ליד "בא לי מתוק", ממש מעל שורת הכתיבה. לא בתוך שורת הכתיבה - שם אין מקום
// (הטקסט בשדה היה נחתך כמעט בכל השפות)
function aiFoodPhotoBtn(host) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ai-food-more ai-photo-btn';
    btn.innerHTML = `${AI_CHAT_SVG.camera}<span>${aiChatEsc(t('ai_food_photo_btn'))}</span>`;
    btn.addEventListener('click', () => {
        if (aiChatBusy || aiFoodPhotoBusy) return;
        const f = aiChatEl() && aiChatEl().querySelector('.ai-chat-cam-file');
        if (f) f.click();
    });
    host.appendChild(btn);
}
// ✓ בתוך הכרטיס: מה נרשם / מה נוסף לרשימה (או שגיאה)
function aiFoodDoneEl() {
    const done = document.createElement('div');
    done.className = 'ai-food-done';
    done.setAttribute('role', 'status');
    done.hidden = true;
    return done;
}
function aiFoodDone(done, text, isError) {
    if (!done || !done.isConnected) { aiChatSay(text, null, isError ? 'is-error' : 'is-ok'); return; }
    done.classList.toggle('is-error', !!isError);
    done.innerHTML = isError ? '' : AI_FOOD_SVG.check;
    const sp = document.createElement('span');
    sp.textContent = text;
    done.appendChild(sp);
    done.hidden = false;
}
// ⭐ "קבועות": חיפוש, 4 הראשונות לפי השעה, ו"כל הקבועות (12)" פותח את כולן כאן
function aiFoodSavedPane(pane) {
    const all = aiFoodOrdered();
    const done = aiFoodDoneEl();
    pane.appendChild(done);
    if (!all.length) {
        pane.insertAdjacentHTML('beforeend', `<p class="ai-food-empty">${aiChatEsc(t('preset_manage_empty'))}</p>`);
        const open = document.createElement('button');
        open.type = 'button';
        open.className = 'ai-food-more';
        open.textContent = aiChatPlainLabel(t('menu_saved_meals'));
        open.addEventListener('click', () => { closeAiChat(); if (typeof openSavedMealsPage === 'function') openSavedMealsPage(); });
        pane.appendChild(open);
        return;
    }
    const search = document.createElement('label');
    search.className = 'ai-food-search';
    search.innerHTML = `${AI_FOOD_SVG.search}<input type="search" enterkeyhint="search" autocomplete="off" placeholder="${aiChatEsc(t('preset_quick_add_search_placeholder'))}" aria-label="${aiChatEsc(t('preset_quick_add_search_placeholder'))}">`;
    const rows = document.createElement('div');
    rows.className = 'ai-food-rows';
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'ai-food-more';
    pane.append(search, rows, more);
    const input = search.querySelector('input');
    let open = false;
    const draw = () => {
        const q = aiFoodNorm(input.value);
        const hits = q ? all.filter(p => aiFoodNorm(p.food_name).includes(q)) : all;
        const shown = q || open ? hits.slice(0, 80) : hits.slice(0, 4);
        rows.innerHTML = '';
        if (!shown.length) rows.innerHTML = `<p class="ai-food-empty">${aiChatEsc(t('calv_search_none'))}</p>`;
        shown.forEach(p => rows.appendChild(aiFoodSavedRowEl(p, done)));
        const rest = !q && !open && all.length > shown.length;
        more.hidden = !rest;
        if (rest) more.textContent = `${t('ai_food_all_saved')} (${all.length.toLocaleString(currentLang)})`;
    };
    more.addEventListener('click', () => { open = true; draw(); });
    input.addEventListener('input', draw);
    draw();
}
function aiFoodSavedRowEl(p, done) {
    const row = document.createElement('div');
    row.className = 'ai-food-row';
    row.innerHTML = `${AI_FOOD_SVG.star}<span class="ai-food-row-main"><b></b><small></small></span>`;
    row.querySelector('b').textContent = p.food_name;
    row.querySelector('small').textContent = aiFoodKcal(p);
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'ai-food-plus';
    add.setAttribute('aria-label', `${t('presets_add_today_long')}: ${p.food_name}`);
    add.innerHTML = AI_FOOD_SVG.plus;
    add.addEventListener('click', async () => {
        if (add.dataset.busy) return;
        add.dataset.busy = '1';
        aiChatTool = 'food';
        aiChatSyncNote();
        aiChatHighlightTool('food');
        const entry = await aiFoodLogCore(p);
        delete add.dataset.busy;
        if (!aiChatIsOpen()) return;
        if (!entry) { aiFoodDone(done, t('nm_save_error'), true); return; }
        const nums = typeof presetNumsText === 'function' ? presetNumsText(p) : aiFoodKcal(p);
        aiFoodDone(done, `${t('quick_add_logged_toast')} ${p.food_name} · ${nums}`);
        // 🔢 "כמה אכלתי?" מתחת לשורה של מה שנרשם (aiFoodQtyRow)
        if (done && done.isConnected && entry.id) {
            const pane = done.parentNode;
            pane.querySelectorAll(':scope > .ai-food-qty').forEach(el => el.remove());
            done.after(aiFoodQtyRow(entry));
        }
    });
    row.appendChild(add);
    return row;
}
// 🍫 "בא לי מתוק" (בקשתה 2026-12-07: "לבדוק מה אפשר לאכול שיש חשק למתוק או מה לעשות"; הבחירה שלה 2026-12-08: כפתור
// בכרטיס האוכל שמראה מיד רעיונות עם קלוריות בערך): נגיעה פותחת מתחתיו מה אפשר לאכול (＋ רושם להיום כנשנוש מתוק, בלי
// השאלה על שמירה כארוחה קבועה), מה אפשר לעשות, ותוכנית לרגעים האלה ב"מה מפריע לי" (הנושא "מתוקים"). הציורים - של change.js
const AI_SWEET_EAT = [
    { k: 'fruit', g: 'apple', kcal: 80, prot: 1 },
    { k: 'dates', g: 'dates', kcal: 130, prot: 1 },
    { k: 'yogurt', g: 'yogurt', kcal: 120, prot: 6 },
    { k: 'choc', g: 'choco', kcal: 30, prot: 0 },
    { k: 'grapes', g: 'grapes', kcal: 50, prot: 0 },
    { k: 'tea', g: 'cup', kcal: 5, prot: 0 },
];
const AI_SWEET_DO = [['water', 'glass'], ['brush', 'brush'], ['walk', 'walk'], ['check', 'bubble']];
function aiSweetSvg(g) { return typeof chgSvg === 'function' ? chgSvg(g, 'ai-sweet-ic') : ''; }
function aiFoodSweetBtn(pane, host) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ai-food-more ai-sweet-btn';
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = `${aiSweetSvg('t_sweets')}<span>${aiChatEsc(t('ai_sweet_btn'))}</span>`;
    const box = document.createElement('div');
    box.className = 'ai-sweet';
    box.hidden = true;
    btn.addEventListener('click', () => {
        const open = box.hidden;
        if (open && !box.childElementCount) aiFoodSweetFill(box);
        box.hidden = !open;
        btn.setAttribute('aria-expanded', String(open));
        btn.classList.toggle('is-on', open);
        if (!open) return;
        // הכפתור עולה לראש השיחה, והרעיונות נראים מתחתיו
        const b = aiChatBody();
        if (b) b.scrollTop += btn.getBoundingClientRect().top - b.getBoundingClientRect().top - 8;
    });
    // הכפתור בשורה עם 📷 (כשיש), והרעיונות מתחת לשורה
    (host || pane).appendChild(btn);
    pane.appendChild(box);
}
function aiFoodSweetFill(box) {
    const done = aiFoodDoneEl();
    const head = key => { const h = document.createElement('h4'); h.className = 'ai-sweet-h'; h.textContent = t(key); return h; };
    const rows = document.createElement('div');
    rows.className = 'ai-food-rows';
    AI_SWEET_EAT.forEach(it => rows.appendChild(aiFoodSweetRowEl(it, done)));
    const list = document.createElement('ul');
    list.className = 'ai-sweet-do';
    list.innerHTML = AI_SWEET_DO.map(([k, g]) => `<li>${aiSweetSvg(g)}<span>${aiChatEsc(t('ai_sweet_d_' + k))}</span></li>`).join('');
    const plan = document.createElement('button');
    plan.type = 'button';
    plan.className = 'ai-food-more';
    plan.textContent = t('ai_sweet_plan');
    plan.addEventListener('click', () => {
        closeAiChat();
        if (typeof openGoalsVisionDrawer === 'function') { openGoalsVisionDrawer(); if (typeof gvShowTab === 'function') gvShowTab('me'); }
        setTimeout(() => { if (typeof openChangeFlow === 'function') openChangeFlow('sweets'); }, 450);
    });
    box.append(done, head('ai_sweet_eat'), rows, head('ai_sweet_do'), list, plan);
}
function aiFoodSweetRowEl(it, done) {
    const name = t('ai_sweet_f_' + it.k);
    const kcal = `≈ ${it.kcal} ${t('calories_unit')}`;
    const row = document.createElement('div');
    row.className = 'ai-food-row';
    row.innerHTML = `${aiSweetSvg(it.g)}<span class="ai-food-row-main"><b></b><small></small></span>`;
    row.querySelector('b').textContent = name;
    row.querySelector('small').textContent = kcal;
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'ai-food-plus';
    add.setAttribute('aria-label', `${t('presets_add_today_long')}: ${name}`);
    add.innerHTML = AI_FOOD_SVG.plus;
    add.addEventListener('click', async () => {
        if (add.dataset.busy) return;
        add.dataset.busy = '1';
        aiChatTool = 'food';
        aiChatSyncNote();
        aiChatHighlightTool('food');
        const entry = await aiFoodLogCore({ food_name: name, calories: it.kcal, meal_category: 'sweet', protein_grams: it.prot });
        delete add.dataset.busy;
        if (!aiChatIsOpen()) return;
        if (!entry) { aiFoodDone(done, t('nm_save_error'), true); return; }
        aiFoodDone(done, `${t('quick_add_logged_toast')} ${name} · ${kcal}`);
    });
    row.appendChild(add);
    return row;
}
// ---------- 📷 צילום של מה שאכלתי (הבחירה שלה 41, 2026-12-12) ----------
// מצלמים או בוחרים תמונה, ה-AI (scan-meal-photo) מציע מה יש בה וכמה קלוריות לכל דבר, ותמיד מאשרים לפני שמירה:
// אפשר לתקן שם או מספר ולהוריד פריט ב-✕. "לרשום" - שורה אחת ביומן האוכל (כמו כתיבה), עם ✏️ לתיקון אחר כך.
// כל תמונה = פעולת AI אחת (בחינם: 5 ניסיונות לכל החיים). התמונה עצמה לא נשמרת
let aiFoodPhotoBusy = false;
async function aiFoodPhotoRun(file) {
    if (!file || aiFoodPhotoBusy || aiChatBusy || !aiChatIsOpen()) return;
    if (!/^image\//.test(file.type || '')) { aiChatSay(t('calx_photo_not_image'), null, 'is-error'); return; }
    if (typeof supabaseClient === 'undefined' || !supabaseClient || !currentUserId) { aiChatSay(t('error_not_connected'), null, 'is-error'); return; }
    aiChatTool = 'food';
    aiChatSyncNote();
    aiFoodSuggestHide();
    aiChatAskCalm();
    aiFoodPhotoBubble(file);
    const typing = aiChatBubble(t('ai_food_photo_working'), 'bot', 'is-typing');
    aiFoodPhotoBusy = true;
    aiChatBusy = true;
    let res = null, out = {};
    try {
        const payload = await downscaleImageToBase64(file, 1280, 0.85);
        const { data: sessionData } = await supabaseClient.auth.getSession();
        const token = sessionData && sessionData.session ? sessionData.session.access_token : null;
        if (!token) throw new Error('no session');
        const send = () => fetch(`${SUPABASE_URL}/functions/v1/scan-meal-photo`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ imageBase64: payload.base64, mediaType: payload.mediaType, language: currentLang }),
        });
        res = await send().catch(() => null);
        // תקלה רגעית ברשת או אצל ה-AI - עוד ניסיון אחד
        if (!res || res.status >= 500) res = await send().catch(() => null);
        out = res ? await res.json().catch(() => ({})) : {};
    } catch (e) {
        out = { error: 'failed' };
    } finally {
        aiFoodPhotoBusy = false;
        aiChatBusy = false;
        if (typing) typing.remove();
    }
    if (!aiChatIsOpen()) return;
    if (res && (res.status === 402 || out.error === 'limit_reached')) {
        if (out.scope === 'free_lifetime') {
            aiChatSay(t('ai_free_lifetime_limit_toast').replace('{limit}', '5').replace('{feature}', t('feature_name_meal_photo')),
                [{ label: t('premium_upgrade_cta'), onClick: () => { closeAiChat(); openPremiumUpgradeModal(); } }], 'is-error');
        } else if (typeof openAiTopupSheet === 'function') openAiTopupSheet();   // 🤖 נגמרו פעולות ה-AI (ai-topup.js)
        else aiChatSay(t('ai_monthly_limit_reached'), null, 'is-error');
        return;
    }
    if (!res || !res.ok || !out.ok) { aiChatSay(t('ai_food_photo_failed'), null, 'is-error'); return; }
    if (typeof loadAiUsage === 'function') loadAiUsage();
    const items = (Array.isArray(out.items) ? out.items : []).map(it => {
        const p = Number(it && it.protein_grams);
        return {
            name: String((it && it.food_name) || '').replace(/\s+/g, ' ').trim().slice(0, 80),
            kcal: Math.max(0, Math.round(Number(it && it.calories) || 0)),
            prot: Number.isFinite(p) && p >= 0 ? Math.round(p) : null,
        };
    }).filter(it => it.name).slice(0, 12);
    if (!items.length) { aiChatSay(t('ai_food_photo_none'), null, 'is-error'); return; }
    aiFoodPhotoCard(items);
}
// הבועה שלי עם התמונה הקטנה
function aiFoodPhotoBubble(file) {
    const b = aiChatBody();
    if (!b) return;
    const el = document.createElement('div');
    el.className = 'ai-chat-msg is-me is-photo';
    const img = document.createElement('img');
    img.alt = t('ai_food_photo_btn');
    const url = URL.createObjectURL(file);
    img.onload = () => { URL.revokeObjectURL(url); aiChatScroll(); };
    img.onerror = () => { URL.revokeObjectURL(url); el.remove(); };
    img.src = url;
    el.appendChild(img);
    b.appendChild(el);
    aiChatScroll();
}
// שם ארוך יורד שורה (לא נחתך) - השדה גדל לפי הטקסט
function aiFoodPhotoGrow(ta) {
    ta.style.height = 'auto';
    ta.style.height = `${ta.scrollHeight + ta.offsetHeight - ta.clientHeight}px`;
}
function aiFoodPhotoCard(items) {
    const b = aiChatBody();
    if (!b) return;
    const card = document.createElement('div');
    card.className = 'ai-food-card ai-photo-card';
    card.innerHTML = `<p class="ai-photo-q">${aiChatEsc(t('ai_food_photo_q'))}</p><div class="ai-food-rows"></div>
        <p class="ai-photo-total" aria-live="polite"></p>
        <div class="ai-photo-acts"><button type="button" class="ai-photo-save">${AI_FOOD_SVG.check}<span>${aiChatEsc(t('ai_food_photo_save'))}</span></button><button type="button" class="ai-food-more ai-photo-cancel">${aiChatEsc(t('cancel_btn'))}</button></div>`;
    const rows = card.querySelector('.ai-food-rows');
    const total = card.querySelector('.ai-photo-total');
    const save = card.querySelector('.ai-photo-save');
    const cancel = card.querySelector('.ai-photo-cancel');
    const read = () => [...rows.querySelectorAll('.ai-photo-row')].map(r => ({
        name: r.querySelector('textarea').value.replace(/\s+/g, ' ').trim(),
        kcal: Math.max(0, Math.min(9999, Math.round(Number(r.querySelector('input').value) || 0))),
        prot: r.dataset.prot === '' ? null : Number(r.dataset.prot),
    })).filter(x => x.name);
    const sum = () => {
        const list = read();
        const kcal = list.reduce((s, x) => s + x.kcal, 0);
        const prot = list.length && list.every(x => x.prot != null) ? list.reduce((s, x) => s + x.prot, 0) : null;
        const n = v => Number(v).toLocaleString(currentLang);
        total.textContent = prot != null
            ? t('ai_food_photo_total_p').replace('{calories}', n(kcal)).replace('{protein}', n(prot))
            : t('ai_food_photo_total').replace('{calories}', n(kcal));
        save.disabled = !list.length || kcal <= 0;
        return { list, kcal, prot };
    };
    items.forEach(it => {
        const row = document.createElement('div');
        row.className = 'ai-food-row ai-photo-row';
        row.dataset.prot = it.prot == null ? '' : String(it.prot);
        const name = document.createElement('textarea');
        name.rows = 1;
        name.maxLength = 80;
        name.value = it.name;
        name.setAttribute('aria-label', t('ai_food_photo_name'));
        name.addEventListener('input', () => { aiFoodPhotoGrow(name); sum(); });
        name.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
        const kcal = document.createElement('input');
        kcal.type = 'number';
        kcal.inputMode = 'numeric';
        kcal.min = '0';
        kcal.max = '9999';
        kcal.step = '1';
        kcal.value = String(it.kcal);
        kcal.setAttribute('aria-label', `${t('calories_unit')} – ${it.name}`);
        kcal.addEventListener('input', sum);
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'ai-photo-del';
        del.setAttribute('aria-label', `${t('ai_food_photo_remove')}: ${it.name}`);
        del.innerHTML = AI_CHAT_SVG.x;
        del.addEventListener('click', () => { row.remove(); sum(); });
        row.append(name, kcal, del);
        rows.appendChild(row);
    });
    cancel.addEventListener('click', () => {
        card.remove();
        aiChatSay(t('ai_food_photo_skip'));
    });
    save.addEventListener('click', async () => {
        if (save.dataset.busy) return;
        const { list, kcal, prot } = sum();
        if (!list.length || kcal <= 0) return;
        save.dataset.busy = '1';
        card.querySelectorAll('button, input, textarea').forEach(x => { x.disabled = true; });
        aiChatTool = 'food';
        aiChatSyncNote();
        aiChatHighlightTool('food');
        if (typeof lastFoodQuickEntry !== 'undefined') lastFoodQuickEntry = null;
        aiChatAnswered = false;
        const reasoning = `📷 ${list.map(x => `${x.name}: ${x.kcal}`).join('; ')}`;
        try {
            await commitFoodQuickAdd(list.map(x => x.name).join(', '), kcal, prot, reasoning);
            card.classList.add('is-done');
            card.querySelector('.ai-photo-acts').remove();
        } catch (e) {
            console.error('meal photo log failed', e);
            delete save.dataset.busy;
            card.querySelectorAll('button, input, textarea').forEach(x => { x.disabled = false; });
            sum();
            if (aiChatIsOpen()) aiChatSay(t('nm_save_error'), null, 'is-error');
        }
    });
    b.appendChild(card);
    rows.querySelectorAll('textarea').forEach(aiFoodPhotoGrow);
    sum();
    aiFoodCardIntoView(card);
}
// 🛒 "רשימה": מה שעוד לא נקנה (בלי מה שבדרך), ומה שכבר בעגלה ✓ בסוף. 12 ראשונים, והשאר ב"לפתוח את רשימת הקניות"
function aiFoodListPane(pane) {
    const done = aiFoodDoneEl();
    const form = document.createElement('form');
    form.className = 'ai-food-add';
    form.setAttribute('autocomplete', 'off');
    const ph = `${t('ai_shop_add_btn')}…`;
    form.innerHTML = `<input type="text" maxlength="200" enterkeyhint="done" autocomplete="off" placeholder="${aiChatEsc(ph)}" aria-label="${aiChatEsc(t('ai_shop_add_btn'))}"><button type="submit" class="ai-food-plus" aria-label="${aiChatEsc(t('ai_shop_add_btn'))}">${AI_FOOD_SVG.plus}</button>`;
    form.addEventListener('submit', async e => {
        e.preventDefault();
        const i = form.querySelector('input');
        const v = i.value.trim();
        if (!v) return;
        i.value = '';
        await aiFoodListAdd(v);
        if (i.isConnected) i.focus();
    });
    const list = document.createElement('div');
    list.className = 'ai-food-items';
    list.setAttribute('role', 'list');
    list.setAttribute('aria-label', t('ai_dest_shopping'));
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'ai-food-more';
    open.textContent = t('ai_dest_open_shopping');
    open.addEventListener('click', () => { closeAiChat(); if (typeof navigateFromMenu === 'function') navigateFromMenu('my-center-section', 'shopping'); });
    pane.append(done, form, list, open);
    aiFoodListLoad();
}
async function aiFoodListFetch() {
    if (typeof supabaseClient === 'undefined' || typeof currentUserId === 'undefined' || !currentUserId) return [];
    const { data, error } = await supabaseClient.from('my_center_tasks').select('id, content, shop_state, created_at').eq('user_id', currentUserId)
        .eq('task_type', 'general').eq('is_deleted', false).eq('is_completed', false).order('created_at', { ascending: false });
    if (error) return null;
    return (data || []).filter(r => r.shop_state !== 'transit');
}
async function aiFoodListLoad() {
    const card = aiFoodCardEl;
    let rows = null;
    try { rows = await aiFoodListFetch(); } catch { rows = null; }
    if (!card || card !== aiFoodCardEl || !card.isConnected || card.dataset.tab !== 'list') return;
    const list = card.querySelector('.ai-food-items');
    if (!list) return;
    list.innerHTML = '';
    if (!rows || !rows.length) {
        list.innerHTML = `<p class="ai-food-empty">${aiChatEsc(t(rows ? 'shop_order_empty' : 'ai_chat_error'))}</p>`;
        return;
    }
    rows.filter(r => r.shop_state !== 'cart').concat(rows.filter(r => r.shop_state === 'cart')).slice(0, 12).forEach(r => {
        const li = document.createElement('div');
        li.setAttribute('role', 'listitem');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ai-food-item';
        btn.innerHTML = `<span class="ai-food-box">${AI_FOOD_SVG.check}</span><span class="ai-food-item-name"></span>`;
        btn.querySelector('.ai-food-item-name').textContent = r.content;
        btn.setAttribute('aria-label', `${t('shop_cart_mark')}: ${r.content}`);
        const paint = () => { const on = r.shop_state === 'cart'; btn.classList.toggle('is-done', on); btn.setAttribute('aria-pressed', String(on)); };
        paint();
        btn.addEventListener('click', async () => {
            if (btn.dataset.busy) return;
            btn.dataset.busy = '1';
            const was = r.shop_state || null;
            r.shop_state = was === 'cart' ? null : 'cart';
            paint();
            const ok = typeof shopUpdate === 'function' && await shopUpdate(r.id, { shop_state: r.shop_state });
            delete btn.dataset.busy;
            if (!ok) { r.shop_state = was; paint(); return; }
            if (typeof loadCenterItems === 'function') loadCenterItems('general');
        });
        li.appendChild(btn);
        list.appendChild(li);
    });
}
// מה שנכתב (בכרטיס או בשורה למטה כשהלשונית "רשימה" פתוחה) - לרשימה: "חלב, ביצים ולחם" = שלושה פריטים
async function aiFoodListAdd(text) {
    const items = aiShopItems(text);
    if (!items.length || typeof shopAddMany !== 'function' || aiChatBusy) return;
    aiChatBusy = true;
    let res = null;
    try { res = await shopAddMany(items); } catch { res = null; } finally { aiChatBusy = false; }
    if (!aiChatIsOpen()) return;
    const card = aiFoodCardEl;
    const done = card && card.isConnected ? card.querySelector('.ai-food-done') : null;
    if (!res || res.error) { aiFoodDone(done, t('nm_save_error'), true); return; }
    if (typeof loadCenterItems === 'function') loadCenterItems('general');
    aiFoodDone(done, res.added ? t('ai_shop_added').replace('{items}', aiShopListText(items)) : t('tbl_shop_already'));
    await aiFoodListLoad();
    if (card && card.isConnected) card.scrollIntoView({ block: 'nearest' });
}
// ⭐ בזמן הכתיבה ב"מה אכלתי" (בחירתה 2026-12-07: "רק בטאב של האוכל"): עד 3 ארוחות קבועות שמתאימות למה שנכתב, מעל
// שורת הכתיבה. כל מילה שנכתבה (חוץ מ"אכלתי", "היום"...) צריכה להופיע בשם. נגיעה רושמת אותה, כמו ＋ בכרטיס
function aiFoodSuggestBox() { const el = aiChatEl(); return el ? el.querySelector('.ai-chat-suggest') : null; }
function aiFoodSuggestHide() { const box = aiFoodSuggestBox(); if (box) { box.hidden = true; box.innerHTML = ''; } }
function aiFoodSuggest() {
    const box = aiFoodSuggestBox();
    const input = document.getElementById('ai-chat-field');
    if (!box || !input) return;
    const q = aiFoodNorm(input.value);
    const words = q.split(' ').filter(w => w && !AI_FOOD_FILLER.has(w));
    if (aiChatTool !== 'food' || aiShop || aiChatBusy || q.length < 2 || !words.length || words.join('').length < 2) { aiFoodSuggestHide(); return; }
    const joined = words.join(' ');
    const hits = aiFoodOrdered().map(p => ({ p, n: aiFoodNorm(p.food_name) }))
        .filter(x => x.n && words.every(w => x.n.includes(w)))
        .sort((a, b) => Number(b.n.startsWith(joined)) - Number(a.n.startsWith(joined)))
        .slice(0, 3);
    box.innerHTML = '';
    hits.forEach(({ p }) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ai-chat-suggest-chip';
        btn.innerHTML = `${AI_FOOD_SVG.star}<b></b><small></small>`;
        btn.querySelector('b').textContent = p.food_name;
        btn.querySelector('small').textContent = aiFoodKcal(p);
        // המקלדת נשארת פתוחה
        btn.addEventListener('pointerdown', e => e.preventDefault());
        btn.addEventListener('click', () => {
            if (aiChatBusy) return;
            input.value = '';
            aiFoodSuggestHide();
            aiFoodLogPreset(p, false);
        });
        box.appendChild(btn);
    });
    box.hidden = !hits.length;
}
// רישום של ארוחה קבועה: אותה דרך כמו "+ להיום" (המשבצת הפנויה הבאה, "לאחרונה"). מחזיר את מה שנרשם (או null)
async function aiFoodLogCore(p) {
    if (!p || aiChatBusy || !aiChatIsOpen()) return null;
    aiChatBusy = true;
    let entry = null;
    try {
        lastFoodQuickEntry = null;
        await addQuickLogEntry(p.food_name, p.calories, p.meal_category, p.protein_grams);
        entry = aiChatFoodEntry();
        if (entry) {
            // ⭐ כבר ארוחה קבועה - בלי "שמירה כארוחה קבועה" אחרי הרישום
            entry.fromPreset = true;
            if (p.id && typeof markPresetUsed === 'function') markPresetUsed(p.id);
            if (typeof refreshTodayNutritionViewIfOpen === 'function') refreshTodayNutritionViewIfOpen();
            if (typeof updateHomeCalorieBadge === 'function') updateHomeCalorieBadge();
            if (typeof nmAfterTrackerChange === 'function') nmAfterTrackerChange();
        }
    } catch (e) {
        console.error('ai saved meal failed', e);
    } finally {
        aiChatBusy = false;
    }
    return entry;
}
// מהשיחה (שורת ההצעות או שם שנכתב): הבועה של מה שנבחר, והתשובה עם המספרים השמורים.
// fromText - נכתבה בשיחה (ולא נבחרה): "נוסף מהארוחות הקבועות"
async function aiFoodLogPreset(p, fromText) {
    if (!p || aiChatBusy || !aiChatIsOpen()) return;
    aiChatTool = 'food';
    aiChatSyncNote();
    aiChatHighlightTool('food');
    if (!fromText) aiChatBubble(p.food_name, 'me');
    const entry = await aiFoodLogCore(p);
    if (!aiChatIsOpen()) return;
    if (!entry) { aiChatSay(t('nm_save_error'), null, 'is-error'); return; }
    const nums = typeof presetNumsText === 'function' ? presetNumsText(p) : aiFoodKcal(p);
    const msg = aiChatSay(`${t(fromText ? 'ai_food_from_saved' : 'quick_add_logged_toast')} ${p.food_name} · ${nums}`, aiChatAfterChips('food'), 'is-ok');
    aiFoodQtyMaybe(msg, entry, true);
}
// 🔢 "כמה אכלתי?" (בקשתה 2026-12-13: "בעוזר לשאול כמה אכלת? נגיד אם יש יחידה שיהיה אפשר לרשום 4 ואז זה תופס ארוחה אחת
// בארוחות"): אחרי שנרשם אוכל - ×1 ×2 ×3 ×4 או מספר אחר (גם 1.5). אותה שורה מתעדכנת (updateQuickLogEntryQty ב-app.js), כך
// שזו נשארת ארוחה אחת. בארוחה קבועה - תמיד; באוכל שנכתב - רק כשאין בו מספר ("2 ביצים" כבר אומר כמה)
function aiFoodQtyMaybe(host, entry, always) {
    if (!host || !entry || !entry.id || (!always && /\d/.test(String(entry.text || '')))) return;
    host.querySelectorAll('.ai-food-qty').forEach(el => el.remove());
    host.appendChild(aiFoodQtyRow(entry));
    aiChatScroll();
}
function aiFoodQtyRow(entry) {
    const box = document.createElement('div');
    box.className = 'ai-food-qty';
    box.innerHTML = `<span class="ai-food-qty-q">${aiChatEsc(t('ai_food_qty_q'))}</span><div class="ai-food-qty-chips"></div><span class="ai-food-qty-sum" hidden></span>`;
    const chips = box.querySelector('.ai-food-qty-chips');
    const sum = box.querySelector('.ai-food-qty-sum');
    let busy = false;
    const paint = () => {
        const cur = entry.qty || 1;
        chips.querySelectorAll('[data-q]').forEach(b => { const on = Number(b.dataset.q) === cur; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); });
        const custom = ![1, 2, 3, 4].includes(cur);
        other.classList.toggle('is-on', custom);
        other.textContent = custom ? `×${cur.toLocaleString(currentLang)}` : t('select_other_manual');
    };
    const set = async q => {
        if (busy || !(q > 0) || q === (entry.qty || 1)) return;
        busy = true;
        box.classList.add('is-busy');
        const ok = typeof updateQuickLogEntryQty === 'function' && await updateQuickLogEntryQty(entry, q);
        busy = false;
        box.classList.remove('is-busy');
        if (!aiChatIsOpen()) return;
        paint();
        if (!ok) { aiChatSay(t('nm_save_error'), null, 'is-error'); return; }
        sum.hidden = false;
        sum.textContent = `${entry.label} · ${entry.calories} ${t('calories_unit')}${entry.protein != null ? ` · ${t('nm_protein_short').replace('{n}', entry.protein)}` : ''}`;
    };
    [1, 2, 3, 4].forEach(q => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ai-chat-chip';
        b.dataset.q = String(q);
        b.textContent = `×${q.toLocaleString(currentLang)}`;
        b.addEventListener('click', () => set(q));
        chips.appendChild(b);
    });
    const other = document.createElement('button');
    other.type = 'button';
    other.className = 'ai-chat-chip';
    const form = document.createElement('form');
    form.className = 'ai-food-qty-other';
    form.hidden = true;
    form.innerHTML = `<input type="number" inputmode="decimal" min="0.5" max="50" step="0.5" aria-label="${aiChatEsc(t('ai_food_qty_q'))}"><button type="submit" class="ai-chat-chip is-on">${aiChatEsc(t('save_generic'))}</button>`;
    const input = form.querySelector('input');
    other.addEventListener('click', () => { form.hidden = false; input.value = String(entry.qty || ''); input.focus(); });
    form.addEventListener('submit', e => {
        e.preventDefault();
        const v = Number(String(input.value).replace(',', '.'));
        if (!(v > 0) || v > 50) { aiChatSay(t('ai_chat_food_invalid'), null, 'is-error'); return; }
        form.hidden = true;
        set(Math.round(v * 2) / 2);
    });
    chips.appendChild(other);
    sum.before(form);
    paint();
    return box;
}
// שם של ארוחה קבועה בתוך מה שנכתב. "מדויק" = חוץ מהשם יש במשפט רק מילים כמו "אכלתי" / "היום" / "לארוחת בוקר"
// (ובעברית גם ה'/ו'/ב'... שמחוברות לשם). מספר ("2 טוסט") או עוד אוכל ("וסלט") - לא מדויק, ושואלים קודם
const AI_FOOD_FILLER = new Set(['אכלתי', 'אכלנו', 'שתיתי', 'שתינו', 'נשנשתי', 'טעמתי', 'היום', 'עכשיו', 'הבוקר', 'בבוקר', 'בצהריים', 'הערב', 'בערב', 'בלילה',
    'ארוחת', 'ארוחה', 'לארוחת', 'בוקר', 'צהריים', 'ערב', 'לבוקר', 'לצהריים', 'לערב', 'את', 'גם', 'קצת', 'לי', 'רק', 'אחת', 'אחד', 'של',
    'ate', 'had', 'have', 'just', 'drank', 'for', 'breakfast', 'lunch', 'dinner', 'snack', 'an', 'the', 'some', 'today', 'now', 'my', 'this', 'morning', 'tonight', 'evening', 'also', 'at', 'as']);
function aiFoodNorm(s) {
    return String(s || '').normalize('NFC').toLocaleLowerCase().replace(/[֑-ׇ]/g, '')
        .replace(/["'`״׳’.,!?;:()[\]{}…\-–—。、，！？：；（）「」『』]/g, ' ').replace(/\s+/g, ' ').trim();
}
// תאית, יפנית, סינית וקוריאנית: השם יכול להיות צמוד למילים שלידו ("我吃了芝士吐司", "토스트를"), אז לא בודקים רווח סביבו
const AI_FOOD_NOSPACE = /[฀-๿぀-ヿ㐀-鿿가-힯]/;
function aiFoodSavedFind(text) {
    const s = aiFoodNorm(text);
    if (!s) return null;
    let best = null;
    aiFoodPresets().forEach(p => {
        const n = aiFoodNorm(p.food_name);
        if (!n) return;
        const loose = n.length >= 2 && AI_FOOD_NOSPACE.test(n);
        for (let at = s.indexOf(n); at >= 0; at = s.indexOf(n, at + 1)) {
            const before = s.slice(0, at), after = s.slice(at + n.length);
            if (!loose && (!(before === '' || before.endsWith(' ') || /(^| )[והבלמשכ]{1,2}$/.test(before)) || !(after === '' || after.startsWith(' ')))) continue;
            const rest = `${before.replace(/[והבלמשכ]{1,2}$/, '')} ${after}`.split(' ').filter(w => (w.length > 1 || /\d/.test(w)) && !AI_FOOD_FILLER.has(w));
            const c = { p, exact: !rest.length, len: n.length };
            if (!best || (c.exact && !best.exact) || (c.exact === best.exact && c.len > best.len)) best = c;
            break;
        }
    });
    return best;
}
// isFood: נבחר "מה אכלתי" או שהמשפט נשמע כמו אוכל. אחרת - רק כשנכתב השם עצמו בדיוק
async function aiFoodSavedTry(text, isFood) {
    const m = aiFoodSavedFind(text);
    if (!m) return false;
    if (!isFood && !(m.exact && aiFoodNorm(text) === aiFoodNorm(m.p.food_name))) return false;
    if (m.exact) { await aiFoodLogPreset(m.p, true); return true; }
    aiChatAnswered = true;
    aiChatTool = 'food';
    aiChatSyncNote();
    aiChatSay(t('ai_food_is_saved_q').replace('{name}', m.p.food_name), null, 'is-ask');
    aiChatOnceChips([
        { label: `${t('ai_food_saved_yes')} · ${m.p.calories} ${t('calories_unit')}`, onClick: () => aiFoodLogPreset(m.p, true) },
        { label: t('ai_food_saved_no'), onClick: () => aiChatRun('food', text) },
    ]);
    return true;
}
// 🛒 "נגמר החלב והביצים" / "אין לנו לחם בבית" / "we're out of milk" → ['חלב', 'ביצים']. רק משפט קצר בלי מספרים (לא בקשה ליומן).
// 🌍 בכל 33 השפות (בקשתה 2026-12-07: "אפשר להוסיף את זה בכל השפות כמובן וצריך"). לכל שפה: re - המשפטים של "נגמר" / "אין
// לנו עוד" / "לא נשאר" (הפריטים בקבוצה הראשונה - לפני הפועל או אחריו), lead / tail - מה שיורד מתחילת פריט ומסופו (ה'
// הידיעה, "el", "בבית"), base - הצורה הרגילה של מצרכים נפוצים ("нет молока" ← "молоко"), fix - תיקון קטן לפריט (מילית
// בקוריאנית, "-nya" באינדונזית), stop - מילים שאומרות שזה לא קניות (זמן, כסף, סבלנות, היום / מחר, פגישה, סוללה...).
// נבדקות שפת האפליקציה, עברית ואנגלית. ביפנית, בסינית ובתאית אין רווחים - מילת stop נבדקת בתוך הפריט
const AI_SHOP_OUT = {
    he: {
        re: [
            /(?:^|\s)(?:נגמר|נגמרה|נגמרו|נגמרים|נגמרות|אזל|אזלה|אזלו)\s+(?:(?:לנו|לי|כבר)\s+)*(.+)$/,
            // "חסר לי אבא" הוא געגוע - "חסר" רק עם "לנו" או "בבית"
            /(?:^|\s)(?:חסר|חסרה|חסרים|חסרות)\s+לנו\s+(?:(?:כבר|בבית)\s+)*(.+)$/,
            /(?:^|\s)(?:חסר|חסרה|חסרים|חסרות)\s+(.+?)\s+בבית$/,
            /(?:^|\s)אין\s+(?:(?:לנו|לי|יותר|כבר|בבית)\s+)+(.+?)(?:\s+(?:בבית|יותר))?$/,
            /(?:^|\s)אין\s+(.+?)\s+(?:בבית|יותר)$/,
            /(?:^|\s)לא\s+(?:נשאר|נשארה|נשארו)\s+(?:(?:לנו|לי|יותר)\s+)*(.+)$/,
            /^(.+?)\s+(?:נגמר|נגמרה|נגמרו|נגמרים|נגמרות|אזל|אזלה|אזלו)(?:\s+(?:לנו|לי|בבית|כבר))*$/,
        ],
        tail: /\s+(?:בבית|לנו|לי|כבר)$/,
        stop: 'מחר|היום|הערב|הלילה|אתמול|שבוע|סופ"ש|סופש|שבת|יום|פגישה|פגישות|שיעור|שיעורים|לימודים|סרט|חופש|חופשה|עבודה|משמרת|הרצאה|אימון|חג|חגים|תוכניות|תכניות|תוכנית|כסף|כוח|כח|סבלנות|זמן|אנרגיה|מוטיבציה|אוויר|בעיה|בעיות|מושג|ברירה|כלום|מישהו|סוללה|בטריה|חשמל|אינטרנט|קליטה|שעה|דקה|דקות|רעיונות|רעיון|חשק|כיף|תקווה|מקום|מקומות|תור|מבחן|משחק|מסיבה|מה|מי|איך|איפה|למה|לאן|עם|זה|ככה|הכל|הכול|משהו|דבר|אף|סיבה|צורך|טעם|דרך|מצב|סיכוי|ספק|חברים|חבר|חברה|אותך|אותו|אותה|אותם|אותי|עונה|סדרה|פרק|טיול|קורס|סמסטר|שנה|חודש|תקופה|קיץ|חורף|חיים|מנוי|תוקף|מבצע|הנחה|נפח|דאטה|גלישה|שירות|קשר|אהבה',
    },
    en: {
        re: [
            /(?:^|\s)(?:(?:we|i)(?:'re|’re|'m|’m|\s+are|\s+am)\s+(?:all\s+)?|(?:we|i)(?:'ve|’ve|\s+have)?\s+(?:just\s+)?(?:ran|run)\s+)out\s+of\s+(.+)$/i,
            /^(?:all\s+)?out\s+of\s+(.+)$/i,
            /^no\s+more\s+(.+?)(?:\s+(?:left|at\s+home))?$/i,
            /(?:^|\s)there(?:'s|’s|\s+is|\s+are)\s+no\s+(?:more\s+)?(.+?)\s+(?:left|at\s+home|in\s+the\s+house)$/i,
            /(?:^|\s)(?:we|i)\s+(?:have|got)\s+no\s+(?:more\s+)?(.+?)(?:\s+(?:left|at\s+home))?$/i,
            /(?:^|\s)(?:we|i)\s+(?:don't|don’t|do\s+not)\s+have\s+any\s+(?:more\s+)?(.+?)(?:\s+(?:left|at\s+home))?$/i,
            /^(?:the\s+|our\s+|my\s+)?(.+?)\s+(?:ran\s+out|(?:is|are|'s|’s)\s+(?:all\s+)?(?:gone|finished|used\s+up))$/i,
        ],
        lead: /^(?:the|some|any|our|my)\s+/i,
        tail: /\s+(?:at\s+home|left|please)$/i,
        stop: 'time|patience|energy|steam|ideas|idea|money|cash|plans|plan|meeting|meetings|class|classes|school|work|job|shift|movie|game|match|show|episode|party|semester|term|holiday|vacation|trip|today|tomorrow|tonight|yesterday|week|weekend|problem|problems|issue|issues|worries|clue|choice|choices|options|luck|breath|office|town|battery|power|signal|wifi|internet|data|excuses|way|nothing|anything|someone|anyone|one|friends|friend|reason|need|doubt|chance|sense|words|space|room|seats|tickets|motivation|strength|here|there|it|this|that|he|she|they|everyone|everything|order|control|mind|shape|curiosity|question|reach|sight|touch|nowhere|practice|character|place|house|bed|season|sync|range|service|stock|pain|headache|rain|snow|storm|flu|sadness|fear|anger|stress|anxiety|mood|feeling|love|magic|crying|drama|fighting|lies|waiting|talking',
    },
    es: {
        re: [
            /(?:^|\s)(?:ya\s+)?se\s+(?:nos\s+|me\s+|le\s+)?(?:acab[óo]|acabaron|termin[óo]|terminaron|agot[óo]|agotaron)\s+(.+)$/i,
            /(?:^|\s)(?:nos\s+quedamos|me\s+qued[ée]|estamos|estoy)\s+sin\s+(.+)$/i,
            /(?:^|\s)(?:ya\s+)?no\s+(?:hay|queda|quedan|tenemos|tengo)\s+m[áa]s\s+(.+)$/i,
            /(?:^|\s)ya\s+no\s+(?:hay|queda|quedan|tenemos|tengo)\s+(.+)$/i,
            /(?:^|\s)no\s+(?:hay|queda|quedan|tenemos|tengo)\s+(.+?)\s+en\s+(?:la\s+)?casa$/i,
            /(?:^|\s)no\s+(?:queda|quedan|tenemos)\s+(.+)$/i,
            /^(?:el\s+|la\s+|los\s+|las\s+)?(.+?)\s+se\s+(?:nos\s+|me\s+)?(?:acab[óo]|acabaron|termin[óo]|terminaron|agot[óo]|agotaron)$/i,
        ],
        lead: /^(?:el|la|los|las|un|una|unos|unas|de|del|más|mas)\s+/i,
        tail: /\s+(?:en\s+(?:la\s+)?casa|ya|más|mas)$/i,
        stop: 'tiempo|paciencia|energía|energia|ganas|dinero|plata|ideas|idea|problema|problemas|reunión|reunion|clase|clases|escuela|colegio|trabajo|turno|planes|plan|película|pelicula|partido|fiesta|hoy|mañana|manana|semana|fin de semana|nada|nadie|batería|bateria|luz|internet|señal|senal|opción|opcion|salida|tarea|tareas|vacaciones|curso|examen|sitio|lugar|motivo|remedio',
    },
    fr: {
        re: [
            /(?:^|\s)(?:il\s+)?n['’]?\s*y\s+a\s+plus\s+(?:de\s+|d['’]\s*|du\s+|des\s+)(.+)$/i,
            /(?:^|\s)y\s+a\s+plus\s+(?:de\s+|d['’]\s*|du\s+|des\s+)(.+)$/i,
            /(?:^|\s)(?:on|nous|je|j['’])\s*(?:n['’]\s*)?(?:a|avons|ai)\s+plus\s+(?:de\s+|d['’]\s*|du\s+|des\s+)(.+)$/i,
            /(?:^|\s)(?:il\s+)?ne\s+reste\s+plus\s+(?:de\s+|d['’]\s*|du\s+|des\s+)(.+)$/i,
            /(?:^|\s)(?:on\s+est|nous\s+sommes|je\s+suis)\s+(?:à|a)\s+court\s+(?:de\s+|d['’]\s*)(.+)$/i,
            /^plus\s+(?:de\s+|d['’]\s*)(.+)$/i,
            /^(?:le\s+|la\s+|les\s+|l['’]\s*)?(.+?)\s+(?:est|sont)\s+(?:fini|finie|finis|finies|épuisé|épuisée|épuisés|épuisées|epuise|epuisee)$/i,
        ],
        lead: /^(?:(?:le|la|les|du|des|de|un|une)\s+|(?:l|d)['’]\s*)/i,
        tail: /\s+(?:à\s+la\s+maison|a\s+la\s+maison|chez\s+nous|du\s+tout)$/i,
        stop: 'temps|patience|énergie|energie|argent|sous|idées|idees|idée|idee|envie|problème|probleme|réunion|reunion|cours|école|ecole|travail|boulot|aujourd\'hui|demain|semaine|week-end|weekend|rien|personne|batterie|réseau|reseau|internet|place|places|film|match|vacances|soirée|soiree|choix|raison|courage|force',
    },
    pt: {
        re: [
            /(?:^|\s)(?:já\s+|ja\s+)?acab(?:ou|aram)\s+(.+)$/i,
            /(?:^|\s)(?:não|nao)\s+(?:tem|temos|há|ha|tenho)\s+mais\s+(.+)$/i,
            /(?:^|\s)(?:ficamos|fiquei|estamos|estou)\s+sem\s+(.+)$/i,
            /(?:^|\s)(?:não|nao)\s+(?:tem|temos|há|ha|tenho)\s+(.+?)\s+em\s+casa$/i,
            /(?:^|\s)(?:não|nao)\s+temos\s+(.+)$/i,
            /(?:^|\s)falt(?:ou|aram)\s+(.+)$/i,
            /^(?:o\s+|a\s+|os\s+|as\s+)?(.+?)\s+(?:já\s+|ja\s+)?acab(?:ou|aram)$/i,
        ],
        lead: /^(?:o|a|os|as|um|uma|de|do|da|dos|das|mais)\s+/i,
        tail: /\s+(?:em\s+casa|mais)$/i,
        stop: 'tempo|paciência|paciencia|energia|dinheiro|grana|ideias|ideia|vontade|problema|problemas|reunião|reuniao|aula|aulas|escola|trabalho|turno|planos|plano|filme|jogo|festa|hoje|amanhã|amanha|semana|fim de semana|nada|ninguém|ninguem|bateria|luz|internet|sinal|férias|ferias|prova|lugar|escolha|motivo|força|forca',
    },
    it: {
        re: [
            /(?:^|\s)(?:è|é|e['’])\s+finit[oaie]\s+(.+)$/i,
            /(?:^|\s)sono\s+finit[ie]\s+(.+)$/i,
            /(?:^|\s)(?:abbiamo|ho)\s+finito\s+(.+)$/i,
            /(?:^|\s)non\s+(?:c['’]\s*è|c['’]\s*e|ce|ci\s+sono|abbiamo|ho)\s+pi[uù]\s+(.+)$/i,
            /(?:^|\s)(?:siamo|sono)\s+senza\s+(.+)$/i,
            /(?:^|\s)manca(?:no)?\s+(.+)$/i,
            /^(?:il\s+|lo\s+|la\s+|i\s+|gli\s+|le\s+|l['’]\s*)?(.+?)\s+(?:è|é|e['’])\s+(?:finit|terminat)[oaie]$/i,
            /^(?:i\s+|gli\s+|le\s+)?(.+?)\s+sono\s+(?:finit|terminat)[ie]$/i,
        ],
        lead: /^(?:(?:il|lo|la|i|gli|le|del|dello|della|dei|degli|delle|un|uno|una)\s+|(?:l|dell|un)['’]\s*)/i,
        tail: /\s+(?:a\s+casa|in\s+casa)$/i,
        stop: 'tempo|pazienza|energia|soldi|idee|idea|voglia|problema|problemi|riunione|lezione|lezioni|scuola|lavoro|turno|piani|film|partita|festa|oggi|domani|settimana|weekend|fine settimana|niente|nulla|nessuno|batteria|luce|internet|campo|libro|compiti|esame|serie|corso|progetto|poco|vacanze|posto|scelta|motivo|forza|forze',
    },
    ca: {
        re: [
            /(?:^|\s)(?:ja\s+)?s['’]\s*ha(?:n)?\s+acabat\s+(.+)$/i,
            /(?:^|\s)(?:ja\s+)?no\s+(?:queda|queden)\s+(?:més\s+|mes\s+)?(.+)$/i,
            /(?:^|\s)no\s+hi\s+ha\s+m[ée]s\s+(.+)$/i,
            /(?:^|\s)(?:ens\s+hem|m['’]\s*he)\s+quedat\s+sense\s+(.+)$/i,
            /(?:^|\s)no\s+tenim\s+(?:més\s+|mes\s+)?(.+)$/i,
            /^(?:el\s+|la\s+|els\s+|les\s+|l['’]\s*)?(.+?)\s+s['’]\s*ha(?:n)?\s+acabat$/i,
        ],
        lead: /^(?:(?:el|la|els|les|un|una|de|del|dels)\s+|(?:l|d)['’]\s*)/i,
        tail: /\s+(?:a\s+casa|ja)$/i,
        stop: 'temps|paciència|paciencia|energia|diners|idees|ganes|problema|problemes|reunió|reunio|classe|classes|escola|feina|torn|plans|pel·lícula|pellicula|partit|festa|avui|demà|dema|setmana|cap de setmana|res|ningú|ningu|bateria|llum|internet|vacances|lloc|força|forca',
    },
    ro: {
        re: [
            /(?:^|\s)s-a(?:u)?\s+terminat\s+(.+)$/i,
            /(?:^|\s)nu\s+mai\s+(?:avem|am|e|este|sunt|avem\s+deloc)\s+(.+)$/i,
            /(?:^|\s)(?:am|ai)\s+r[ăa]mas\s+f[ăa]r[ăa]\s+(.+)$/i,
            /^(.+?)\s+s-a(?:u)?\s+terminat$/i,
        ],
        tail: /\s+(?:acasă|acasa|deloc)$/i,
        // "laptele" ← lapte (ה' הידיעה ברומנית בסוף המילה)
        base: 'laptele:lapte|pâinea:pâine|ouăle:ouă|cafeaua:cafea|zahărul:zahăr|untul:unt|brânza:brânză|uleiul:ulei|făina:făină|orezul:orez|sarea:sare|ceaiul:ceai|apa:apă|carnea:carne|puiul:pui|iaurtul:iaurt|smântâna:smântână|cartofii:cartofi|ceapa:ceapă|roșiile:roșii|merele:mere|bananele:banane|legumele:legume|fructele:fructe|sucul:suc|berea:bere|vinul:vin|hârtia igienică:hârtie igienică|săpunul:săpun|șamponul:șampon|scutecele:scutece|pastele:paste|biscuiții:biscuiți|ciocolata:ciocolată',
        stop: 'timp|timpul|rabdare|răbdare|răbdarea|energie|energia|bani|banii|idei|ideile|chef|cheful|problema|problemă|sedinta|ședința|ședință|curs|cursul|scoala|școala|școală|serviciu|serviciul|munca|muncă|tura|planuri|planurile|filmul|film|meciul|petrecerea|azi|astazi|astăzi|maine|mâine|saptamana|săptămâna|weekend|nimic|nimeni|bateria|curent|curentul|internet|internetul|semnal|semnalul|vacanta|vacanța|ora|lectia|lecția|loc|locul|putere|puterea|ziua|seara|distracția|jocul|meciul',
    },
    ru: {
        re: [
            /(?:^|\s)(?:у\s+нас\s+|у\s+меня\s+)?(?:уже\s+)?(?:за)?кончи(?:лся|лась|лось|лись)\s+(.+)$/i,
            /(?:^|\s)(?:у\s+нас\s+|у\s+меня\s+|дома\s+)?(?:(?:уже|больше|совсем)\s+)*нет\s+(?:больше\s+)?(.+?)(?:\s+(?:дома|уже|больше))?$/i,
            /(?:^|\s)не\s+осталось\s+(.+)$/i,
            /^(.+?)\s+(?:уже\s+)?(?:за)?кончи(?:лся|лась|лось|лись)$/i,
        ],
        tail: /\s+(?:дома|уже|больше)$/i,
        base: 'молока:молоко|хлеба:хлеб|яиц:яйца|сыра:сыр|масла:масло|сахара:сахар|чая:чай|воды:вода|соли:соль|муки:мука|риса:рис|гречки:гречка|макарон:макароны|мяса:мясо|курицы:курица|фарша:фарш|колбасы:колбаса|йогурта:йогурт|творога:творог|сметаны:сметана|кефира:кефир|картошки:картошка|картофеля:картофель|лука:лук|моркови:морковь|помидоров:помидоры|огурцов:огурцы|яблок:яблоки|бананов:бананы|овощей:овощи|фруктов:фрукты|сока:сок|пива:пиво|вина:вино|туалетной бумаги:туалетная бумага|бумаги:бумага|мыла:мыло|шампуня:шампунь|подгузников:подгузники|корма:корм|хлопьев:хлопья|печенья:печенье|шоколада:шоколад',
        stop: 'времени|время|денег|деньги|терпения|сил|силы|энергии|настроения|смысла|выбора|идей|идеи|проблем|проблемы|работы|работа|школы|урока|уроков|урок|пары|пар|занятий|встречи|встреча|сегодня|завтра|недели|выходных|ничего|никого|света|интернета|связи|сети|зарядки|батареи|спасибо|я|ты|мы|вы|он|она|они|это|не|так|ну|конечно|да|за что|фильм|фильма|игра|игры|отпуск|отпуска|праздник|экзамен|сериал|сериала|слов|ответа|вопросов|мест|места|шансов|лекция|совещание|разговор|вечеринка|смена|четверть|сезон|лето|зима|время|терпение|игра',
    },
    uk: {
        re: [
            /(?:^|\s)(?:у\s+нас\s+|в\s+нас\s+|у\s+мене\s+)?(?:вже\s+)?(?:за|с)?кінчи(?:вся|лася|лось|лося|лись|лися)\s+(.+)$/i,
            /(?:^|\s)(?:у\s+нас\s+|в\s+нас\s+|у\s+мене\s+|вдома\s+)?(?:(?:вже|більше)\s+)*(?:немає|нема)\s+(?:більше\s+)?(.+?)(?:\s+(?:вдома|вже|більше))?$/i,
            /(?:^|\s)не\s+залиши(?:лось|лося|вся|лася|лись)\s+(.+)$/i,
            /^(.+?)\s+(?:вже\s+)?(?:за|с)?кінчи(?:вся|лася|лось|лося|лись|лися)$/i,
        ],
        tail: /\s+(?:вдома|вже|більше)$/i,
        base: 'молока:молоко|хліба:хліб|яєць:яйця|сиру:сир|масла:масло|цукру:цукор|чаю:чай|кави:кава|води:вода|солі:сіль|борошна:борошно|рису:рис|гречки:гречка|макаронів:макарони|м\'яса:м\'ясо|м’яса:м’ясо|курки:курка|ковбаси:ковбаса|йогурту:йогурт|сметани:сметана|кефіру:кефір|картоплі:картопля|цибулі:цибуля|моркви:морква|помідорів:помідори|огірків:огірки|яблук:яблука|бананів:банани|овочів:овочі|фруктів:фрукти|соку:сік|пива:пиво|вина:вино|туалетного паперу:туалетний папір|паперу:папір|мила:мило|шампуню:шампунь|підгузків:підгузки|корму:корм|печива:печиво|шоколаду:шоколад',
        stop: 'часу|час|грошей|гроші|терпіння|сил|сили|енергії|настрою|сенсу|вибору|ідей|проблем|проблеми|роботи|робота|школи|уроку|уроків|урок|пар|занять|зустрічі|сьогодні|завтра|тижня|вихідних|нічого|нікого|світла|інтернету|зв\'язку|зв’язку|мережі|заряду|батареї|дякую|я|ти|ми|ви|він|вона|вони|це|не|так|ну|звісно|за що|фільм|гра|відпустка|свято|іспит|серіал|місця|шансів|зустріч|нарада|лекція|пара|розмова|вечірка|зміна|сезон|літо|зима|терпіння|урок',
    },
    pl: {
        re: [
            /(?:^|\s)(?:już\s+|juz\s+)?sko[nń]czy(?:[łl]o|[łl]a|[łl]|[łl]y|li)\s+si[eę]\s+(.+)$/i,
            /(?:^|\s)(?:już\s+|juz\s+)?(?:nie\s+ma(?:m|my)?|zabrak[łl]o|brak|brakuje)\s+(?:już\s+|juz\s+)?(.+?)(?:\s+(?:w\s+domu|już|juz))?$/i,
            /^(.+?)\s+(?:już\s+|juz\s+)?si[eę]\s+sko[nń]czy(?:[łl]o|[łl]a|[łl]|[łl]y|li)$/i,
        ],
        tail: /\s+(?:w\s+domu|już|juz)$/i,
        base: 'mleka:mleko|chleba:chleb|jajek:jajka|jaj:jajka|masła:masło|masla:maslo|sera:ser|cukru:cukier|kawy:kawa|herbaty:herbata|wody:woda|soli:sól|mąki:mąka|ryżu:ryż|makaronu:makaron|mięsa:mięso|kurczaka:kurczak|kiełbasy:kiełbasa|jogurtu:jogurt|twarogu:twaróg|śmietany:śmietana|ziemniaków:ziemniaki|cebuli:cebula|marchewki:marchewka|pomidorów:pomidory|ogórków:ogórki|jabłek:jabłka|bananów:banany|warzyw:warzywa|owoców:owoce|soku:sok|piwa:piwo|wina:wino|papieru toaletowego:papier toaletowy|papieru:papier|mydła:mydło|szamponu:szampon|pieluch:pieluchy|pieluszek:pieluszki|karmy:karma|płatków:płatki|ciastek:ciastka|czekolady:czekolada|oleju:olej',
        stop: 'czasu|czas|pieniędzy|pieniedzy|kasy|cierpliwości|cierpliwosci|siły|sily|sił|sil|energii|nastroju|sensu|wyboru|pomysłów|pomyslow|problemu|problem|problemów|problemow|sprawy|pracy|szkoły|szkoly|szkoła|szkola|lekcji|lekcja|zajęć|zajec|spotkania|dzisiaj|dziś|dzis|jutro|tygodnia|weekendu|nic|nikogo|prądu|pradu|internetu|zasięgu|zasiegu|baterii|za co|dzięki|dzieki|ja|ty|my|wy|on|ona|oni|to|nie|tak|no|film|filmu|mecz|meczu|urlop|urlopu|egzamin|serial|miejsca|szans',
    },
    cs: {
        re: [
            /(?:^|\s)(?:už\s+|uz\s+)?(?:nám\s+|nam\s+|mi\s+)?do[šs](?:lo|el|la|ly|li)\s+(.+)$/i,
            /(?:^|\s)(?:už\s+|uz\s+)?(?:nemáme|nemame|nemám|nemam)\s+(?:už\s+|uz\s+)?(?:žádn[éáýí]\s+|zadn[eayi]\s+)?(.+?)(?:\s+(?:doma|už|uz))?$/i,
            /(?:^|\s)(?:už\s+|uz\s+)(?:není|neni|nejsou)\s+(.+)$/i,
            /(?:^|\s)(?:není|neni|nejsou)\s+(.+?)\s+doma$/i,
            /^(.+?)\s+(?:už\s+|uz\s+)?(?:nám\s+|nam\s+|mi\s+)?do[šs](?:lo|el|la|ly|li)$/i,
        ],
        tail: /\s+(?:doma|už|uz)$/i,
        base: 'mléka:mléko|másla:máslo|sýra:sýr|cukru:cukr|kávy:káva|čaje:čaj|vody:voda|soli:sůl|mouky:mouka|těstovin:těstoviny|masa:maso|kuřete:kuře|salámu:salám|jogurtu:jogurt|tvarohu:tvaroh|smetany:smetana|brambor:brambory|mrkve:mrkev|rajčat:rajčata|okurek:okurky|jablek:jablka|banánů:banány|zeleniny:zelenina|džusu:džus|piva:pivo|vína:víno|toaletního papíru:toaletní papír|papíru:papír|mýdla:mýdlo|šamponu:šampon|plen:pleny|vajec:vejce|vajíček:vajíčka',
        stop: 'čas|času|cas|casu|peníze|peněz|penize|penez|trpělivost|trpelivost|síla|sila|sil|energie|nálada|nalada|smysl|výběr|vyber|nápady|napady|problém|problem|problémy|problemy|práce|prace|škola|skola|školy|skoly|hodina|hodiny|schůzka|schuzka|dnes|zítra|zitra|týden|tyden|víkend|vikend|nic|nikdo|proud|internet|signál|signal|baterie|zač|zac|to|ten|ta|jsem|jsi|je|jsme|domů|domu|tam|sem|film|zápas|zapas|dovolená|dovolena|zkouška|zkouska|seriál|serial|místo|misto',
    },
    el: {
        re: [
            /(?:^|\s)(?:μας\s+|μου\s+)?(?:τελε[ιί]ωσ[εα]ν?|σ[ωώ]θηκ[εα]ν?|[έε]χει\s+τελει[ωώ]σει|[έε]χουν\s+τελει[ωώ]σει)\s+(.+)$/i,
            /(?:^|\s)δεν\s+(?:[έε]χουμε|[έε]χει|υπ[άα]ρχει|υπ[άα]ρχουν|[έε]χω)\s+(?:(?:[άα]λλο|[άα]λλα|[άα]λλη|[άα]λλες|πια)\s+)?(.+?)(?:\s+(?:πια|στο\s+σπ[ίι]τι))?$/i,
            /^(.+?)\s+(?:μας\s+|μου\s+)?(?:τελε[ιί]ωσ[εα]ν?|σ[ωώ]θηκ[εα]ν?)$/i,
        ],
        lead: /^(?:το|τα|η|ο|οι|τον|την|τους|τις|του|της|των)\s+/i,
        tail: /\s+(?:πια|στο\s+σπ[ίι]τι)$/i,
        stop: 'χρονο|χρονος|καιρο|λεφτα|χρηματα|υπομονη|ενεργεια|δυναμη|κουραγιο|ορεξη|ιδεα|ιδεες|προβλημα|προβληματα|σημασια|δουλεια|σχολειο|μαθημα|μαθηματα|ταξη|συναντηση|ραντεβου|σημερα|αυριο|εβδομαδα|σαββατοκυριακο|τιποτα|κανεις|κανενα|ρευμα|ιντερνετ|σημα|μπαταρια|ταινια|αγωνας|παιχνιδι|διακοπες|εξεταση|εξετασεις|σειρα|θεση|θεσεις|λογο|λογια|νοημα|επιλογη',
    },
    de: {
        re: [
            /(?:^|\s)(?:wir\s+haben|ich\s+habe|ich\s+hab|haben\s+wir|hab\s+ich)\s+(?:keine|keinen|kein)\s+(.+?)\s+mehr(?:\s+(?:zu\s+hause|zuhause|daheim|da))?$/i,
            /^(?:es\s+gibt\s+)?(?:keine|keinen|kein)\s+(.+?)\s+mehr(?:\s+(?:da|im\s+haus|zu\s+hause|zuhause|daheim))?$/i,
            /(?:^|\s)(?:uns|mir)\s+(?:ist|sind)\s+(?:(?:der|die|das)\s+)?(.+?)\s+ausgegangen$/i,
            /^(?:der\s+|die\s+|das\s+|unsere?\s+|meine?\s+)?(.+?)\s+(?:ist|sind)\s+(?:uns\s+)?(?:alle|aus|leer|aufgebraucht|ausgegangen)$/i,
        ],
        lead: /^(?:der|die|das|den|dem|ein|eine|einen|unsere|unser|meine|mein|kein|keine|keinen)\s+/i,
        tail: /\s+(?:zu\s+hause|zuhause|daheim|mehr)$/i,
        stop: 'zeit|geduld|lust|energie|kraft|geld|ideen|idee|termin|termine|problem|probleme|arbeit|schule|unterricht|kurs|besprechung|meeting|heute|morgen|woche|wochenende|nichts|niemand|strom|internet|empfang|akku|batterie|licht|spiel|film|party|feier|urlaub|ferien|prüfung|pruefung|serie|kopf|konto|sinn|ahnung|wahl|chance|ausrede|ausreden|plan|pläne|plaene|kino|platz',
    },
    nl: {
        re: [
            /(?:^|\s)(?:we|wij|ik|jij|je)\s+(?:hebben|heb)\s+geen\s+(.+?)\s+meer(?:\s+(?:in\s+huis|thuis))?$/i,
            /^(?:er\s+is\s+)?geen\s+(.+?)\s+meer(?:\s+(?:in\s+huis|thuis))?$/i,
            /(?:^|\s)(?:we|wij|ik)\s+(?:zitten|zit)\s+zonder\s+(.+)$/i,
            /^(?:de\s+|het\s+|onze\s+|ons\s+|mijn\s+)?(.+?)\s+(?:is|zijn)\s+(?:helemaal\s+)?op$/i,
        ],
        lead: /^(?:de|het|een|onze|ons|mijn)\s+/i,
        tail: /\s+(?:in\s+huis|thuis|meer)$/i,
        stop: 'tijd|geduld|energie|kracht|geld|zin|ideeën|ideeen|idee|probleem|problemen|werk|school|les|lessen|vergadering|afspraak|vandaag|morgen|week|weekend|niks|niets|niemand|stroom|internet|bereik|batterij|accu|film|wedstrijd|feest|vakantie|examen|serie|keus|keuze|kans|plek|plaats',
    },
    sv: {
        re: [
            /(?:^|\s)(?:det\s+är\s+|det\s+e\s+|vi\s+har\s+|jag\s+har\s+)?slut\s+p[åa]\s+(.+)$/i,
            /(?:^|\s)(?:vi|jag)\s+har\s+(?:ingen|inget|inga)\s+(?:mer\s+)?(.+?)(?:\s+(?:kvar|hemma))?$/i,
            /^(?:ingen|inget|inga)\s+(?:mer\s+)?(.+?)\s+kvar$/i,
            /^(.+?)\s+(?:är|e|har\s+tagit|tog)\s+slut$/i,
        ],
        tail: /\s+(?:kvar|hemma)$/i,
        // "mjölken" ← mjölk (ה' הידיעה בשוודית, בנורווגית ובדנית בסוף המילה)
        base: 'mjölken:mjölk|brödet:bröd|smöret:smör|osten:ost|kaffet:kaffe|teet:te|sockret:socker|mjölet:mjöl|riset:ris|saltet:salt|oljan:olja|äggen:ägg|ägget:ägg|yoghurten:yoghurt|filen:fil|grädden:grädde|potatisen:potatis|löken:lök|tomaterna:tomater|äpplena:äpplen|bananerna:bananer|juicen:juice|ölen:öl|vinet:vin|toapappret:toapapper|tvålen:tvål|schampot:schampo|blöjorna:blöjor|pastan:pasta|köttet:kött|kycklingen:kyckling|korven:korv|flingorna:flingor',
        stop: 'tid|tiden|tålamod|talamod|energi|ork|pengar|lust|idéer|ideer|idé|ide|problem|jobb|jobbet|arbete|skola|skolan|lektion|lektionen|möte|mote|mötet|motet|idag|i dag|imorgon|i morgon|vecka|helg|helgen|inget|ingenting|ingen|ström|strom|internet|täckning|tackning|batteri|batteriet|film|filmen|match|matchen|fest|festen|semester|semestern|prov|provet|serie|plats|platser|val|chans|ursäkt|ursakt',
    },
    nb: {
        re: [
            /(?:^|\s)(?:vi\s+er\s+|jeg\s+er\s+|det\s+er\s+)?tom(?:me|t)?\s+for\s+(.+)$/i,
            /(?:^|\s)(?:vi|jeg)\s+har\s+(?:ikke\s+mer|ingen|ikke\s+noe|ikke\s+noen|ikke\s+flere)\s+(.+?)(?:\s+(?:igjen|hjemme))?$/i,
            /^(?:ikke\s+mer|ingen)\s+(.+?)\s+igjen$/i,
            /^(.+?)\s+er\s+(?:tom|tomt|tomme|slutt|oppbrukt|brukt\s+opp)$/i,
            /^(.+?)\s+(?:tok|har\s+tatt)\s+slutt$/i,
        ],
        tail: /\s+(?:igjen|hjemme)$/i,
        base: 'melken:melk|brødet:brød|smøret:smør|osten:ost|kaffen:kaffe|teen:te|sukkeret:sukker|melet:mel|risen:ris|saltet:salt|oljen:olje|eggene:egg|egget:egg|yoghurten:yoghurt|fløten:fløte|potetene:poteter|løken:løk|tomatene:tomater|eplene:epler|bananene:bananer|juicen:juice|ølet:øl|vinen:vin|dopapiret:dopapir|toalettpapiret:toalettpapir|såpen:såpe|sjampoen:sjampo|bleiene:bleier|pastaen:pasta|kjøttet:kjøtt|kyllingen:kylling|pølsene:pølser',
        stop: 'tid|tida|tiden|tålmodighet|talmodighet|energi|krefter|penger|lyst|ideer|idé|ide|problem|jobb|jobben|arbeid|skole|skolen|time|timen|møte|mote|møtet|motet|i dag|idag|i morgen|imorgen|uke|helg|helgen|ingenting|ingen|strøm|strom|nett|internett|dekning|batteri|batteriet|film|filmen|kamp|kampen|fest|festen|ferie|ferien|eksamen|serie|plass|valg|sjanse|unnskyldning',
    },
    da: {
        re: [
            /(?:^|\s)(?:vi\s+er\s+|jeg\s+er\s+)?l[øo]bet\s+t[øo]r\s+for\s+(.+)$/i,
            /(?:^|\s)(?:der\s+er|vi\s+har|jeg\s+har)\s+(?:ikke\s+mere|ingen|ikke\s+flere|ikke\s+noget|ikke\s+nogen)\s+(.+?)(?:\s+(?:tilbage|hjemme|mere))?$/i,
            /^(?:ikke\s+mere|ingen)\s+(.+?)\s+tilbage$/i,
            /^(.+?)\s+er\s+(?:sluppet\s+op|slut|opbrugt|brugt\s+op|tom)$/i,
            /^(.+?)\s+slap\s+op$/i,
        ],
        tail: /\s+(?:tilbage|hjemme|mere)$/i,
        base: 'mælken:mælk|brødet:brød|smørret:smør|osten:ost|kaffen:kaffe|teen:te|sukkeret:sukker|melet:mel|risen:ris|saltet:salt|olien:olie|æggene:æg|ægget:æg|yoghurten:yoghurt|fløden:fløde|kartoflerne:kartofler|løget:løg|tomaterne:tomater|æblerne:æbler|bananerne:bananer|juicen:juice|øllet:øl|vinen:vin|toiletpapiret:toiletpapir|sæben:sæbe|shampooen:shampoo|bleerne:bleer|pastaen:pasta|kødet:kød|kyllingen:kylling|pølserne:pølser',
        stop: 'tid|tiden|tålmodighed|talmodighed|energi|kræfter|krafter|penge|lyst|ideer|idé|ide|problem|problemer|arbejde|job|skole|skolen|time|timen|møde|mode|mødet|modet|i dag|idag|i morgen|imorgen|uge|weekend|ingenting|ingen|strøm|strom|net|internet|dækning|daekning|batteri|batteriet|film|filmen|kamp|kampen|fest|festen|ferie|ferien|eksamen|serie|plads|valg|chance|undskyldning',
    },
    fi: {
        re: [
            /(?:^|\s)(?:meiltä\s+|meilta\s+|multa\s+|minulta\s+|kotoa\s+)?(?:on\s+)?loppu(?:i|ivat|nut|neet)\s+(.+)$/i,
            /(?:^|\s)(?:meillä\s+|meilla\s+|kotona\s+)?ei\s+ole\s+(?:enää\s+|enaa\s+)?(.+?)(?:\s+(?:enää|enaa|kotona))?$/i,
            /^(?:meiltä\s+|meilta\s+)?(.+?)\s+(?:on\s+)?(?:loppu|lopussa|loppui|loppuivat|loppunut|loppuneet)$/i,
        ],
        tail: /\s+(?:enää|enaa|kotona)$/i,
        base: 'maitoa:maito|leipää:leipä|kahvia:kahvi|voita:voi|juustoa:juusto|munia:munat|kananmunia:kananmunat|sokeria:sokeri|teetä:tee|vettä:vesi|suolaa:suola|jauhoja:jauhot|riisiä:riisi|pastaa:pasta|makaronia:makaroni|lihaa:liha|kanaa:kana|makkaraa:makkara|jogurttia:jogurtti|rahkaa:rahka|kermaa:kerma|perunoita:perunat|sipulia:sipuli|porkkanoita:porkkanat|tomaatteja:tomaatit|kurkkuja:kurkut|omenoita:omenat|banaaneja:banaanit|vihanneksia:vihannekset|hedelmiä:hedelmät|mehua:mehu|olutta:olut|viiniä:viini|vessapaperia:vessapaperi|paperia:paperi|saippuaa:saippua|shampoota:shampoo|vaippoja:vaipat|ruokaa:ruoka|muroja:murot|keksejä:keksit|suklaata:suklaa',
        stop: 'aikaa|aika|rahaa|raha|rahat|kärsivällisyyttä|karsivallisyytta|energiaa|voimia|voimat|intoa|ideoita|ongelmaa|ongelma|väliä|valia|töitä|toita|työ|tyo|koulua|koulu|tuntia|tunti|kokousta|kokous|tänään|tanaan|huomenna|viikko|viikonloppu|mitään|mitaan|ketään|ketaan|sähköä|sahkoa|nettiä|nettia|kenttää|kenttaa|akku|akkua|elokuva|peli|juhlat|loma|tentti|sarja|paikkaa|valinnanvaraa|mahdollisuutta',
    },
    hu: {
        re: [
            /(?:^|\s)(?:már\s+|mar\s+)?elfogy(?:ott|tak)\s+(?:a\s+|az\s+)?(.+)$/i,
            /(?:^|\s)(?:már\s+|mar\s+)?nincs(?:enek)?\s+(?:(?:több|tobb|már|mar|itthon|otthon)\s+)*(.+?)(?:\s+(?:itthon|otthon|már|mar))?$/i,
            /(?:^|\s)kifogyt(?:unk|am|ak|[áa]l)\s+(?:a\s+|az\s+)?(.+)$/i,
            /^(?:a\s+|az\s+)?(.+?)\s+(?:már\s+|mar\s+)?elfogy(?:ott|tak)$/i,
        ],
        lead: /^(?:a|az|egy)\s+/i,
        tail: /\s+(?:itthon|otthon|már|mar)$/i,
        stop: 'idő|ido|időm|idom|időnk|idonk|pénz|penz|pénzem|penzem|türelem|turelem|türelmem|turelmem|energia|erő|ero|erőm|erom|kedv|kedvem|ötlet|otlet|ötletem|otletem|gond|probléma|problema|munka|iskola|óra|ora|értekezlet|ertekezlet|megbeszélés|megbeszeles|ma|holnap|hét|het|hétvége|hetvege|semmi|senki|mit|áram|aram|net|internet|térerő|terero|akku|film|meccs|buli|szabadság|szabadsag|vizsga|sorozat|hely|választás|valasztas|esély|esely|baj|benne|semmi|senki|helyem',
        fix: x => (/^.{2,}(?:ból|ből)$/i.test(x) ? x.slice(0, -3) : x),
    },
    tr: {
        re: [
            /^(?:evde\s+)?(?:hiç\s+|hic\s+)?(.+?)\s+(?:de\s+|da\s+)?(?:bitti|bitmiş|bitmis|tükendi|tukendi|kalmadı|kalmadi|kalmamış|kalmamis)(?:\s+(?:ya|yaa|be|artık|artik))?$/i,
            /^(?:evde\s+)?(?:hiç\s+|hic\s+)?(.+?)\s+yok(?:\s+(?:evde|artık|artik))?$/i,
        ],
        tail: /\s+(?:evde|artık|artik|de|da)$/i,
        stop: 'zaman|zamanım|zamanim|vakit|vaktim|para|param|sabır|sabir|sabrım|sabrim|enerji|enerjim|gücüm|gucum|halim|sorun|problem|gerek|ders|okul|iş|is|işim|isim|toplantı|toplanti|bugün|bugun|yarın|yarin|hafta|plan|planım|planim|şarj|sarj|internet|kimse|şey|sey|haberim|fikrim|film|maç|mac|parti|tatil|sınav|sinav|dizi|yer|seçenek|secenek|şans|sans|bahane|ışık|isik|elektrik',
        // "sütümüz" ← süt, "ekmeğimiz" ← ekmek
        fix: x => {
            if (x.includes(' ')) return x;
            const m = x.match(/^(.{2,}?)(?:ımız|imiz|umuz|ümüz|mız|miz|muz|müz)$/i);
            return m ? m[1].replace(/ğ$/i, 'k') : x;
        },
    },
    id: {
        re: [
            /(?:^|\s)kehabisan\s+(.+)$/i,
            /^(?:stok\s+)?(.+?)\s+(?:sudah\s+|udah\s+|sdh\s+|dah\s+)?habis(?:\s+(?:nih|deh|ya|lagi|semua|total))*$/i,
            /(?:^|\s)(?:tidak|nggak|ngga|gak|ga|enggak|engga|ndak)\s+ada\s+(.+?)(?:\s+lagi)?(?:\s+di\s+rumah)?$/i,
            /(?:^|\s)(?:sudah\s+|udah\s+)?(?:tidak|nggak|ngga|gak|ga|enggak)\s+punya\s+(.+?)(?:\s+lagi)?$/i,
        ],
        tail: /\s+(?:lagi|di\s+rumah)$/i,
        stop: 'waktu|waktunya|uang|duit|duitnya|tenaga|energi|ide|masalah|rapat|kelas|sekolah|kerja|kerjaan|pekerjaan|hari ini|besok|minggu|apa-apa|apa apa|siapa-siapa|siapa|yang|pulsa|kuota|baterai|batre|sinyal|listrik|internet|sabar|kesabaran|kesabaranku|film|pertandingan|pesta|libur|liburan|ujian|tempat|pilihan|kesempatan|alasan|apa',
        // "susunya" ← susu
        fix: x => x.replace(/^(\S{3,})nya$/i, '$1'),
    },
    vi: {
        re: [
            /^(.+?)\s+(?:đã\s+)?hết\s+(?:rồi|sạch|sạch\s+rồi|mất\s+rồi)$/i,
            /(?:^|\s)(?:nhà\s+)?(?:(?:mình|tôi|em|anh|chị|chúng\s+ta|chúng\s+tôi)\s+)?(?:đã\s+)?hết\s+(?:sạch\s+)?(?!(?:rồi|luôn|sạch|mất)(?:\s|$))(.+?)(?:\s+(?:rồi|luôn|mất\s+rồi))*$/i,
            /(?:^|\s)(?:không|ko|chẳng|hông)\s+còn\s+(.+?)(?:\s+(?:nữa|rồi))*$/i,
        ],
        tail: /\s+(?:rồi|nữa|luôn)$/i,
        stop: 'thời gian|tiền|giờ|kiên nhẫn|năng lượng|sức|việc|cách|hạn|lòng|ý|chỗ|hôm nay|ngày mai|tuần|cuộc họp|lớp|học|pin|điện|mạng|sóng|gì|ai|phim|trận|tiệc|kỳ nghỉ|thi|cơ hội|lý do|ý tưởng',
    },
    ja: {
        re: [
            /^(?:もう)?(.+?)(?:が|も|は|を)(?:もう)?(?:ない|無い|ありません|ないです|なくなった|無くなった|なくなっちゃった|なくなりました|切れた|きれた|切れちゃった|切れました|切らした|切らしてる|切らしている|切れてる|切れている)(?:よ|ね|わ|な|ー|～)*$/,
            /^(?:もう)?(.*?[ァ-ヿ一-鿿々ー])(?:もう)?(?:ない|無い|なくなった|無くなった|切れた|きれた|切らした|切れてる)(?:よ|ね|わ|な|ー|～)*$/,
        ],
        lead: /^(?:家に|うちに|家には|うちには|冷蔵庫に|冷蔵庫の|もう)/,
        stop: '時間|お金|暇|余裕|やる気|元気|気力|体力|問題|仕方|意味|興味|自信|関係|予定|用事|仕事|学校|授業|会議|今日|明日|週末|何も|なにも|誰も|電池|充電|電波|ネット|勿体|半端|食欲|場所|選択肢|チャンス|言い訳|映画|試合|休み',
        // רק כשזה כל הפריט ("用がない", "しょうがない") - "しょうゆ" ו"しょうが" הם מצרכים
        only: '用|金|気|手|術|策|訳|道|元|力|しょう|しかた|何|なに|誰|だれ|どこ',
        glue: s => s.replace(/([ァ-ヿ一-鿿々ー])[とや]([぀-ヿ一-鿿])/g, '$1、$2'),
    },
    zh: {
        re: [
            /^(?:家里|家裡|冰箱里|冰箱裡|我们家|我們家)?(?:的)?(.+?)(?:都|也)?(?:没了|沒了|没有了|沒有了|用完了|吃完了|喝完了|用光了|吃光了|喝光了|卖完了|賣完了)(?:啊|呀|吧|呢|哦|喔|啦)*$/,
            /^(?:家里|家裡|冰箱里|冰箱裡|我们家|我們家)?(?:已经|已經)?(?:没有|沒有|没|沒)(.+?)了(?:啊|呀|吧|呢|哦|喔|啦)*$/,
        ],
        stop: '时间|時間|钱|錢|办法|辦法|问题|問題|关系|關係|意思|事|课|課|会|會|工作|计划|計劃|电|電|网|網|信号|信號|救|戏|戲|劲|勁|力气|力氣|心情|兴趣|興趣|今天|明天|周末|週末|什么|什麼|机会|機會|座位|位置|电影|電影|比赛|比賽|假期',
        only: '空|人|事|招|辙|轍|路|法|用',
        glue: s => s.replace(/([一-鿿])(?:和|跟|与|與|及|还有|還有|以及)([一-鿿])/g, '$1、$2'),
    },
    th: {
        re: [
            /^(?:ที่บ้าน\s*)?(.+?)\s*(?:ก็\s*)?หมด\s*(?:แล้ว\s*)?(?:(?:ค่ะ|คะ|ครับ|นะ|จ้า|เลย|อะ)\s*)*$/,
            /^(?:ที่บ้าน\s*)?(?:ไม่มี|ไม่เหลือ)\s*(.+?)\s*(?:(?:แล้ว|เหลือ|อีก|เลย)\s*)*(?:(?:ค่ะ|คะ|ครับ|นะ|จ้า)\s*)*$/,
        ],
        stop: 'เวลา|เงิน|ตังค์|ปัญหา|อะไร|ใคร|แบต|เน็ต|อินเทอร์เน็ต|งาน|เรียน|ประชุม|วันนี้|พรุ่งนี้|แรง|ไฟ|สัญญาณ|ความอดทน|กำลังใจ|ความหมาย|โอกาส|หนัง|อารมณ์',
        glue: s => s.replace(/(\S)กับ(?=\S)/g, '$1,'),
    },
    ko: {
        re: [
            /^(?:집에\s*|냉장고에\s*)?(.+?)\s*(?:다\s*)?(?:떨어졌(?:어|어요|다|네|네요|음|습니다)|떨어짐|없(?:어|어요|다|네|네요|음|습니다)|다\s*썼(?:어|어요|다)|바닥났(?:어|어요|다)|동났(?:어|어요|다))[.!~ㅠㅜ]*$/,
        ],
        stop: '시간|돈|힘|기운|의욕|맛|재미|상관|필요|수|문제|걱정|관심|의미|생각|기억|이유|방법|답|말|자신|아무|아무것|아무도|아무것도|수업|약속|회의|학교|일|오늘|내일|주말|배터리|와이파이|인터넷|신호|전기|자리|기회|선택|핑계|영화|경기|파티|휴가|시험|정신|할|알|어쩔',
        glue: s => s.replace(/(\S)(?:이랑|랑|하고)\s+/g, '$1, '),
        // "우유가" ← 우유, "계란이" ← 계란 (이/은 רק אחרי הברה עם עיצור סוגר, 가/는 רק בלי) - "오이" נשאר 오이
        fix: x => {
            const m = x.match(/^(.*?)(\S)(이|가|은|는)$/);
            if (!m) return x;
            const c = m[2].charCodeAt(0) - 0xAC00;
            if (c < 0 || c > 11171) return x;
            const closed = c % 28 !== 0;
            return (closed ? m[3] === '이' || m[3] === '은' : m[3] === '가' || m[3] === '는') ? m[1] + m[2] : x;
        },
    },
    hi: {
        re: [
            /^(?:घर\s+में\s+|हमारे\s+पास\s+|मेरे\s+पास\s+)?(.+?)\s+ख\u093C?(?:त्म|तम)(?:\s+हो\s+(?:गया|गयी|गई|गए|गये|चुका|चुकी|चुके))?(?:\s+(?:है|हैं))?$/,
            /^(?:घर\s+में|हमारे\s+पास|मेरे\s+पास)\s+(.+?)\s+(?:अब\s+)?नहीं\s+(?:है|हैं|बचा|बची|बचे)(?:\s+(?:है|हैं))?$/,
            /^(.+?)\s+(?:अब\s+)?नहीं\s+(?:बचा|बची|बचे)(?:\s+(?:है|हैं))?$/,
        ],
        tail: /\s+भी$/,
        stop: 'समय|वक्त|वक़्त|पैसे|पैसा|धैर्य|ताकत|ताक़त|हिम्मत|काम|स्कूल|क्लास|मीटिंग|आज|कल|हफ्ता|हफ़्ता|बात|पता|कुछ|कोई|बैटरी|बिजली|नेटवर्क|इंटरनेट|फिल्म|फ़िल्म|मैच|पार्टी|छुट्टी|परीक्षा|मौका|मौक़ा|जगह|बहाना|मतलब|दिक्कत|परेशानी|समस्या|टेंशन',
    },
    ur: {
        re: [
            /^(?:گھر\s+میں\s+|ہمارے\s+پاس\s+|میرے\s+پاس\s+)?(.+?)\s+ختم(?:\s+ہو\s+(?:گیا|گئی|گئے|چکا|چکی|چکے))?(?:\s+(?:ہے|ہیں))?$/,
            /^(?:گھر\s+میں|ہمارے\s+پاس|میرے\s+پاس)\s+(.+?)\s+(?:اب\s+)?نہیں\s+(?:ہے|ہیں|بچا|بچی|بچے)(?:\s+(?:ہے|ہیں))?$/,
            /^(.+?)\s+(?:اب\s+)?نہیں\s+(?:بچا|بچی|بچے)(?:\s+(?:ہے|ہیں))?$/,
        ],
        tail: /\s+بھی$/,
        stop: 'وقت|پیسے|پیسہ|صبر|طاقت|ہمت|کام|اسکول|سکول|کلاس|میٹنگ|آج|کل|ہفتہ|بات|پتہ|کچھ|کوئی|بیٹری|بجلی|نیٹ|انٹرنیٹ|فلم|میچ|پارٹی|چھٹی|امتحان|موقع|جگہ|بہانہ|مطلب|مسئلہ|پریشانی|ٹینشن',
        // מקלדת ערבית: ي / ى / ك / ه ← האותיות של אורדו
        prep: s => s.replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/ه(?=\s|$)/g, 'ہ').replace(/هو/g, 'ہو'),
    },
    bn: {
        re: [
            /^(?:বাড়িতে\s+|ঘরে\s+|আমাদের\s+|আমার\s+)?(.+?)\s+(?:শেষ|ফুরিয়ে)(?:\s+(?:হয়ে\s+)?(?:গেছে|গেল|গিয়েছে))?$/,
            /^(?:বাড়িতে|ঘরে|আমাদের|আমার)\s+(.+?)\s+(?:আর\s+)?নেই$/,
            /^(.+?)\s+আর\s+নেই(?:\s+(?:বাড়িতে|ঘরে))?$/,
            /^(.+?)\s+নেই\s+(?:বাড়িতে|ঘরে)$/,
        ],
        stop: 'সময়|টাকা|ধৈর্য|শক্তি|কাজ|স্কুল|ক্লাস|মিটিং|আজ|কাল|সপ্তাহ|সমস্যা|কিছু|কেউ|ব্যাটারি|বিদ্যুৎ|নেট|ইন্টারনেট|সিনেমা|খেলা|পার্টি|ছুটি|পরীক্ষা|সুযোগ|জায়গা|অজুহাত|মানে|কথা',
    },
    sw: {
        re: [
            /^(.+?)\s+(?:ya|u|i|zi|ki|vi|li|wa|a|ku|pa)me(?:isha|kwisha)(?:\s+(?:kabisa|nyumbani|tena))*$/i,
            /(?:^|\s)(?:tumeishiwa|nimeishiwa)\s+(?:na\s+)?(.+)$/i,
            /(?:^|\s)(?:hatuna|sina)\s+(?:tena\s+)?(.+?)(?:\s+(?:tena|nyumbani))*$/i,
            /^(.+?)\s+(?:haya|hau|hai|hazi|haki|havi|hali|hawa)po(?:\s+(?:tena|nyumbani))*$/i,
        ],
        tail: /\s+(?:tena|nyumbani|kabisa)$/i,
        stop: 'muda|wakati|pesa|hela|shida|tatizo|matatizo|nguvu|subira|darasa|shule|kazi|mkutano|leo|kesho|wiki|mpango|mipango|chochote|kitu|yeyote|mtu|umeme|mtandao|intaneti|betri|chaji|filamu|mechi|sherehe|likizo|mtihani|nafasi|sababu|jibu',
    },
    yo: {
        re: [
            /^(.+?)\s+ti\s+t[aàá]n(?:\s+(?:p[aàá]t[aàá]|n[iìí]\s+il[eèéẹ][̀́]?))?$/i,
            /(?:^|\s)k[oòó]\s+s[iìí]\s+(.+?)(?:\s+m[oòóọ][̀́]?)?(?:\s+n[iìí]\s+il[eèéẹ][̀́]?)?$/i,
            /(?:^|\s)a\s+k[oòó]\s+n[iìí]\s+(.+?)(?:\s+m[oòóọ][̀́]?)?(?:\s+n[iìí]\s+il[eèéẹ][̀́]?)?$/i,
            /^(.+?)\s+k[oòó]\s+s[iìí]\s+m[oòóọ][̀́]?$/i,
        ],
        stop: 'akoko|asiko|owo|isoro|ise|ile-iwe|ile iwe|ipade|loni|ola|ose|nnkan|ohunkohun|enikeni|ina|batiri|ere|isinmi|idanwo|aaye|anfani|awawi|suuru|agbara',
    },
    ar: {
        re: [
            /(?:^|\s)(?:خلص|خلصت|خلصوا|نفد|نفدت|نفذ|نفذت|انتهى|انتهت|انتهي)\s+(.+)$/,
            /(?:^|\s)(?:ما\s+(?:عندنا|عندي|في|فيه|فيش|عاد\s+في|عاد\s+فيه|عاد\s+عندنا|بقى|بقي|ضل|ظل)|مافي|مافيه|مافيش|ماعندنا|ماعندي|مفيش|لا\s+يوجد|ليس\s+لدينا|ليس\s+عندنا|مش\s+عندنا|معندناش|ماعادش)\s+(.+?)(?:\s+(?:بالبيت|في\s+البيت|بالمنزل|في\s+المنزل))?$/,
            /^(.+?)\s+(?:خلص|خلصت|خلصوا|نفد|نفدت|نفذ|نفذت|انتهى|انتهت)$/,
        ],
        tail: /\s+(?:بالبيت|في\s+البيت|بالمنزل|في\s+المنزل)$/,
        stop: 'وقت|فلوس|مال|مصاري|صبر|طاقة|حيل|مشكلة|مشاكل|شغل|عمل|دوام|مدرسة|درس|دروس|اجتماع|يوم|بكرا|بكرة|غدا|أسبوع|اسبوع|شي|شيء|شئ|حد|أحد|احد|نت|انترنت|إنترنت|شحن|بطارية|كهرباء|ضو|فيلم|مباراة|حفلة|إجازة|اجازة|امتحان|مكان|فرصة|عذر|داعي|كلام|حاجة',
    },
};
// "חלב, ביצים ולחם": פסיק, או "ו" / "and" בשפה ("leche y huevos", "lait et œufs"). ביפנית, בסינית ובתאית גם רווח מפריד.
// ו' שהיא תחילת המילה (וניל, וודקה, ופל) - לא "ו" החיבור
const AI_SHOP_AND = { en: 'and', es: 'y|e|ni', fr: 'et|ni', ru: 'и', de: 'und', pt: 'e|nem', hi: 'और', ko: '그리고', tr: 've', id: 'dan|sama|serta', it: 'e|ed|né',
    vi: 'và|với', pl: 'i|oraz|ani', ur: 'اور', bn: 'এবং|ও|আর', sw: 'na', uk: 'і|й|та', el: 'και|κι', nl: 'en', ca: 'i|ni', ro: 'și|şi|nici', yo: 'àti|ati',
    sv: 'och', nb: 'og', da: 'og', cs: 'a|i|ani', hu: 'és|meg', fi: 'ja' };
function aiShopSplitRe(lang = currentLang) {
    const and = [...new Set(['and', ...String(AI_SHOP_AND[lang] || '').split('|')])].filter(Boolean).join('|');
    const space = ['ja', 'zh', 'th'].includes(lang) ? '|\\s+' : '';
    return new RegExp(`\\s*(?:[,，،、;；؛]|\\s+(?:${and})\\s+|\\s+&\\s+|\\s+וגם\\s+|\\s+ו(?!ניל|ודקה|יסקי|יטמינ|ופל)(?=\\S)|\\s+و\\s*(?!رق|رد|افل)(?=\\S)|\\s*และ\\s*${space})\\s*`, 'i');
}
// "תוסיף חלב" / "add milk" / "צריך לקנות לחם" - רק מה שקונים נכנס לרשימה
const AI_SHOP_LEAD = /^(?:(?:please\s+)?(?:add|buy|get)\s+|(?:צריך\s+|צריכים\s+)?(?:לקנות|להוסיף|תוסיף|תוסיפי|תוסיפו|תקנה|תקני|תקנו)\s+)/i;
function aiShopItems(raw, lang = currentLang) {
    const L = AI_SHOP_OUT[lang] || {};
    let s = String(raw || '').normalize('NFC').trim().replace(AI_SHOP_LEAD, '').replace(/[.!?…。！？]+$/, '');
    if (L.glue) s = L.glue(s);
    let parts = s.split(aiShopSplitRe(lang)).map(x => {
        let y = String(x || '').trim();
        for (let i = 0; i < 2; i++) {
            if (L.tail) y = y.replace(L.tail, '').trim();
            if (L.lead) y = y.replace(L.lead, '').trim();
        }
        y = y.replace(/\s+(?:בבית|לנו|לי|at home|please)$/i, '').replace(/^(?:the|some)\s+/i, '').trim();
        if (L.fix) y = L.fix(y).trim();
        if (L.base) { const b = aiShopBase(lang)[aiShopFold(y, lang)]; if (b) y = b; }
        return y;
    }).filter(Boolean);
    // "החלב והביצים" / "الحليب والبيض": ה' / ال הידיעה יורדת רק כשכל הפריטים מתחילים בה
    if (parts.length && parts.every(x => /^ה\S{2,}/.test(x))) parts = parts.map(x => x.slice(1));
    if (parts.length && parts.every(x => /^ال\S{2,}/.test(x))) parts = parts.map(x => x.slice(2));
    return [...new Set(parts)].slice(0, 12);
}
// להשוואה בלבד: אותיות קטנות, בלי ניקוד וסימנים מעל האותיות (בווייטנאמית הסימנים הם חלק מהמילה - נשארים)
function aiShopFold(s, lang) {
    let x = String(s || '').normalize('NFC').toLowerCase().replace(/[’`]/g, "'").trim();
    if (lang !== 'vi') x = x.normalize('NFD').replace(/[\u0300-\u036f\u0591-\u05c7\u064b-\u065f\u0670\u0323]/g, '').normalize('NFC');
    return x;
}
const aiShopCache = {};
function aiShopPrep(lang) {
    if (aiShopCache[lang]) return aiShopCache[lang];
    const L = AI_SHOP_OUT[lang];
    if (!L) return null;
    const base = {};
    String(L.base || '').split('|').filter(Boolean).forEach(pair => { const [k, v] = pair.split(':'); base[aiShopFold(k, lang)] = v; });
    // הסימנים שבתוך התבניות - באותה צורה כמו מה שנכתב (NFC: בבנגלית ובהינדי ড় / য় / ख़ נשארות מפורקות)
    aiShopCache[lang] = {
        re: L.re.map(r => new RegExp(r.source.normalize('NFC'), r.flags)),
        stop: String(L.stop || '').split('|').map(w => aiShopFold(w, lang)).filter(Boolean),
        only: String(L.only || '').split('|').map(w => aiShopFold(w, lang)).filter(Boolean),
        base,
    };
    return aiShopCache[lang];
}
function aiShopBase(lang) { const P = aiShopPrep(lang); return P ? P.base : {}; }
const AI_SHOP_GLUED = ['ja', 'zh', 'th'];
// מילה שאומרת שזה לא קניות ("נגמר לי הזמן", "no hay clase mañana"). בעברית גם עם אות בהתחלה (הזמן, למחר), בערבית בלי ال
function aiShopStopped(item, lang) {
    const P = aiShopPrep(lang);
    if (!P) return false;
    const f = aiShopFold(item, lang);
    if (P.only.includes(f)) return true;
    if (AI_SHOP_GLUED.includes(lang)) return P.stop.some(w => f.includes(w));
    const words = f.split(/\s+/).map(w => (lang === 'ko' ? AI_SHOP_OUT.ko.fix(w) : w));
    const padded = ` ${words.join(' ')} `;
    return P.stop.some(w => (w.includes(' ') ? padded.includes(` ${w} `) : words.some(x => x === w
        || (lang === 'he' && /^[הבמלוש]/.test(x) && x.slice(1) === w)
        || (lang === 'ar' && x.replace(/^(?:و|ف|ب|ك|ل)?(?:ال)?/, '') === w))));
}
function aiShopLangs() { return [...new Set([currentLang, 'he', 'en'])].filter(l => AI_SHOP_OUT[l]); }
function aiShopOutOf(text) {
    let s = String(text || '').normalize('NFC').trim().replace(/[.!?…。！？]+$/, '').trim();
    if (!s || s.length > 90 || /[\d٠-٩۰-۹०-९০-৯๐-๙]/.test(s) || s.split(/\s+/).length > 10) return null;
    for (const lang of aiShopLangs()) {
        const P = aiShopPrep(lang);
        const L = AI_SHOP_OUT[lang];
        const src = L.prep ? L.prep(s) : s;
        for (const re of P.re) {
            const m = src.match(re);
            if (!m || !m[1] || !m[1].trim()) continue;
            if (aiShopStopped(m[1], lang)) return null;
            const items = aiShopItems(m[1], lang).filter(x => x.length > (AI_SHOP_GLUED.includes(lang) || lang === 'ko' ? 0 : 1));
            if (items.some(x => aiShopStopped(x, lang))) return null;
            if (items.length) return items;
        }
    }
    return null;
}
function aiShopListText(items) {
    try { return new Intl.ListFormat(currentLang, { type: 'conjunction' }).format(items); } catch { return items.join(', '); }
}
function aiShopOffer(items) {
    aiChatAnswered = true;
    const picked = new Set(items);
    aiChatSay(t('ai_shop_offer_q'), null, 'is-ask');
    const row = aiChatChips(items.map(it => ({
        label: `✓ ${it}`, on: true, cls: 'ai-chat-shop-item',
        onClick: e => {
            const btn = e.currentTarget;
            const on = !picked.has(it);
            if (on) picked.add(it); else picked.delete(it);
            btn.classList.toggle('is-on', on);
            btn.setAttribute('aria-pressed', String(on));
            btn.textContent = `${on ? '✓' : '+'} ${it}`;
        },
    })));
    if (row) row.querySelectorAll('button').forEach(btn => btn.setAttribute('aria-pressed', 'true'));
    const lock = () => { if (row) row.querySelectorAll('button').forEach(btn => { btn.disabled = true; }); };
    aiChatOnceChips([
        { label: t('ai_shop_add_btn'), cls: 'is-on', onClick: () => { lock(); aiShopAdd([...picked]); } },
        { label: t('ai_nm_alt_no'), onClick: () => { lock(); aiChatSay(t('ai_chat_hi_again'), aiChatToolChips()); } },
    ]);
}
async function aiShopAdd(items) {
    const list = (items || []).map(x => String(x).trim()).filter(Boolean);
    if (!list.length || typeof shopAddMany !== 'function') { aiChatSay(t('ai_chat_hi_again'), aiChatToolChips()); return; }
    aiChatBusy = true;
    let res = null;
    try { res = await shopAddMany(list); } catch { res = null; } finally { aiChatBusy = false; }
    if (!aiChatIsOpen()) return;
    if (!res || res.error) { aiChatSay(t('nm_save_error'), null, 'is-error'); return; }
    if (typeof loadCenterItems === 'function') loadCenterItems('general');
    if (aiFoodCardOn() && aiFoodCardEl.dataset.tab === 'list') aiFoodListLoad();
    aiChatSay(res.added ? t('ai_shop_added').replace('{items}', aiShopListText(list)) : t('tbl_shop_already'), [
        { label: t('ai_dest_open_shopping'), onClick: () => { closeAiChat(); navigateFromMenu('my-center-section', 'shopping'); } },
        { label: t('ai_chat_more'), onClick: () => { aiChatTool = null; aiChatSyncNote(); aiChatSay(t('ai_chat_hi_again'), aiChatToolChips()); } },
    ], 'is-ok');
}

// ---------- 💎 NOT10 Nourish+: איזו ארוחה זו? ----------
// בקשתה 2026-12-02: "בעוזר האישי אפשר לרשום מה אכלת ואם למישהו יש את הנוריש שגם ישאל איזה ארוחה זו? ושיבחר את אחת
// הארוחות או לחלופין ירשום זו ארוחה אחרת... האם תרצה שזו תהיה חלופה לארוחה זו?... שירשום גם שם האיי אי עלול לטעות".
// אוכל שנכתב בעוזר, אצל מי שיש לו NOT10 Nourish+ ועוד יש ארוחות פתוחות היום: לפני הרישום - איזו ארוחה זו. ארוחה מהתפריט
// = ✓ של הארוחה עם מה שנאכל באמת (nmLogAiMeal), ואז שאלה אם להוסיף אותה כ"או" של הארוחה (nmAddAlternative);
// "ארוחה אחרת" = נרשם כרגיל ביומן הארוחות. מחזיר true כשהשאלה הוצגה (והרישום מחכה לבחירה)
async function aiChatNourishAsk(text, calories, protein, reasoning) {
    if (!aiChatIsOpen() || aiChatTool !== 'food') return false;
    if (typeof hasNewMe === 'undefined' || !hasNewMe) return false;
    if (typeof ensureNourish === 'function' && !(await ensureNourish())) return false;
    if (typeof nmEnsureHomeData !== 'function' || !(await nmEnsureHomeData()) || typeof nmProfile === 'undefined' || !nmProfile) return false;
    const open = nmActiveOrder().filter(s => !nmTodayCheckins[s] && !nmIsFree(s));
    if (!open.length) return false;
    const food = { text, calories: Math.round(calories), protein: protein != null ? protein : null, reasoning };
    aiChatAnswered = true;
    const lines = [`${text} · ~${food.calories} ${t('calories_unit')}`, t('ai_nm_which_meal'), t('nm_ai_note')];
    aiChatBubble(lines.join('\n'), 'bot', 'is-nm-ask');
    const chips = open.map(slot => ({ label: nmSlotName(slot), onClick: () => aiChatNourishLog(slot, food) }));
    chips.push({ label: t('ai_nm_other_meal'), onClick: () => aiChatNourishOther(food) });
    aiChatOnceChips(chips);
    return true;
}
// כפתורים שנלחצים פעם אחת - אחרי הבחירה כל השורה נסגרת (שלא יירשם פעמיים)
function aiChatOnceChips(chips) {
    let row = null;
    const wrap = chips.map(c => ({ ...c, onClick: e => {
        if (row) row.querySelectorAll('button').forEach(b => { b.disabled = true; });
        if (e && e.currentTarget) e.currentTarget.classList.add('is-on');
        c.onClick(e);
    } }));
    row = aiChatChips(wrap);
    return row;
}
async function aiChatNourishLog(slot, food) {
    const name = nmSlotName(slot);
    const key = await nmLogAiMeal(slot, food);
    if (!aiChatIsOpen()) return;
    if (!key) { aiChatSay(t('nm_save_error'), null, 'is-error'); return; }
    aiChatSay(t('ai_nm_logged').replace('{meal}', name), null, 'is-ok');
    aiChatSay(t('ai_nm_alt_ask').replace('{meal}', name));
    // ⭐ גם ארוחה של NOT10 Nourish+ שנרשמה מהעוזר - אפשר לשמור כארוחה קבועה
    const entry = { text: food.text, calories: food.calories, protein: food.protein };
    aiChatOnceChips([
        { label: t('ai_nm_alt_yes'), onClick: async () => {
            const ok = await nmAddAlternative(slot, key);
            if (!aiChatIsOpen()) return;
            if (!ok) { aiChatSay(t('nm_save_error'), null, 'is-error'); return; }
            const first = nmItemShort(nmItemInfo(nmPermanentKey(slot)));
            aiChatSay(t('ai_nm_alt_done').replace('{meal}', name).replace('{a}', first).replace('{b}', food.text), aiChatNourishAfter(entry), 'is-ok');
        } },
        { label: t('ai_nm_alt_no'), onClick: () => aiChatSay(t('ai_chat_hi_again'), aiChatNourishAfter(entry)) },
    ]);
}
async function aiChatNourishOther(food) {
    lastFoodQuickEntry = null;
    await addQuickLogEntry(food.text, food.calories, undefined, food.protein, food.reasoning);
    refreshTodayNutritionViewIfOpen();
    if (typeof updateHomeCalorieBadge === 'function') updateHomeCalorieBadge();
    if (typeof nmAfterTrackerChange === 'function') nmAfterTrackerChange();
    if (!aiChatIsOpen()) return;
    aiChatSay(`${t('quick_add_logged_toast')} ${food.text} (${food.calories} ${t('calories_unit')})\n${t('nm_ai_note')}`, aiChatAfterChips('food'), 'is-ok');
}
function aiChatNourishAfter(entry) {
    return [
        ...(entry ? [aiChatPresetChip(entry)] : []),
        { label: t('ai_chat_more'), onClick: () => { aiChatTool = null; aiChatSyncNote(); aiChatSay(t('ai_chat_hi_again'), aiChatToolChips()); } },
        { label: t('ai_nm_open'), onClick: () => { closeAiChat(); if (typeof openNewMeFromHome === 'function') openNewMeFromHome(); } },
    ];
}

// ---------- ההודעות של המנועים מגיעות לשיחה ----------
function aiChatHookToasts() {
    if (aiChatToastOrig) return;
    aiChatToastOrig = showAppToast;
    const orig = aiChatToastOrig;
    const hooked = function (msg, type, ...rest) {
        if (aiChatIsOpen() && msg) {
            // הודעה של המיקרופון ("לא שמעתי") היא לא התשובה לבקשה - ה"✓ בוצע" עדיין מגיע
            const fromMic = typeof DICTATION_ERROR_KEYS !== 'undefined' && Object.values(DICTATION_ERROR_KEYS).concat('quick_note_voice_failed').some(k => t(k) === String(msg));
            if (!fromMic) aiChatAnswered = true;
            const err = type === 'error';
            // גם כשההודעה היא אזהרה (כמו "נראה הרבה") - אם האוכל כבר נרשם, אפשר לתקן אותו
            const fixable = err && aiChatTool === 'food' && aiChatFoodEntry();
            // אוכל שנרשם - גם כאן כתוב שה-AI עלול לטעות (בקשתה 2026-12-02: "שירשום גם שם האיי אי עלול לטעות יש לבדוק תוצאות")
            const note = aiChatTool === 'food' && (!err || fixable) ? '\n' + t('nm_ai_note') : '';
            const said = aiChatSay(String(msg) + note, err && !fixable ? null : aiChatAfterChips(aiChatTool), err ? 'is-error' : 'is-ok');
            if (aiChatTool === 'food' && (!err || fixable)) aiFoodQtyMaybe(said, aiChatFoodEntry(), false);
            return undefined;
        }
        return orig.call(this, msg, type, ...rest);
    };
    showAppToast = hooked;
    window.showAppToast = hooked;
}
function aiChatUnhookToasts() {
    if (!aiChatToastOrig) return;
    showAppToast = aiChatToastOrig;
    window.showAppToast = aiChatToastOrig;
    aiChatToastOrig = null;
}

// ---------- 🧭 לאן להוסיף? (לפי בקשה מפורשת, 2026-11-26: "האם להוסיף את זה לאימונים שלך / או למשהו אחר שאפשר להוסיף
// באפליקציה - תפתח את כל הקטגוריות והמשתמש יבחר") ----------
// משהו שלא ברור לאן הוא שייך (בלי כלי שנבחר), או שנראה כמו אימון ("אימון ב-7 בבוקר") - שואלים לפני שמוסיפים, עם כל
// המקומות: אימונים, יומן, השגרה שלי, יעד חדש, פתקים ורשימת הקניות. אימון - ראשון ומודגש
const AI_DEST_ICONS = {
    workout: '<svg class="ai-chat-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="7.4" y="10.6" width="9.2" height="2.8" rx="1.4" fill="#c4b5fd"/><rect x="4.3" y="5.8" width="3.8" height="12.4" rx="1.7" fill="#8b5cf6"/><rect x="15.9" y="5.8" width="3.8" height="12.4" rx="1.7" fill="#8b5cf6"/><rect x="1.5" y="8.5" width="3.3" height="7" rx="1.4" fill="#a78bfa"/><rect x="19.2" y="8.5" width="3.3" height="7" rx="1.4" fill="#a78bfa"/></svg>',
    schedule: AI_CHAT_SVG.schedule,
    routine: '<svg class="ai-chat-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M5 3.5 2.5 6M19 3.5 21.5 6"/></svg>',
    goal: '<svg class="ai-chat-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>',
    note: '<svg class="ai-chat-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h10l4 4v14H5z"/><path d="M14 3v5h5M8.5 12h7M8.5 16h5"/></svg>',
    shopping: '<svg class="ai-chat-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2l2.2 11h10.6L20 7H6.2"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/></svg>',
    recipe: AI_CHAT_SVG.photo,
    food: '<svg class="ai-chat-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 8c-1.7-1.3-4.7-1.4-6.1.9-1.6 2.6-.5 7.1 1.7 9.6 1.2 1.4 2.7 1.6 4.4.8 1.7.8 3.2.6 4.4-.8 2.2-2.5 3.3-7 1.7-9.6C16.7 6.6 13.7 6.7 12 8z"/><path d="M12 8c0-2.1.9-3.7 2.7-4.6"/></svg>',
};
// 🍎 "לאוכל שלי" (בקשתה 2026-12-20: "אם בטעות לא לחצתי על האוכל"): משפט עם כמויות ("200 גרם", "כוס", "פרוסה") או מילים
// של אוכל בלי "אכלתי" - נראה כמו אוכל, ו"לאוכל שלי" ראשון ומודגש. הרישום עצמו - כמו בכלי "מה אכלתי" (קלוריות לבדיקה)
const AI_FOOD_AMOUNT = /\d+(?:[.,]\d+)?\s*(?:גרם|גר['׳]?|ג['׳]|מ["״]ל|g\b|gr\b|grams?\b|ml\b|kg\b|ק["״]ג)|(?:^|[\s\d])(?:כוס|כוסות|כף|כפות|כפית|כפיות|פרוסה|פרוסות|יחידה|קערה|צלחת|חופן|cups?|tbsp|tsp|slices?|bowl|handful|spoons?)(?:\s|$)/i;
const AI_FOOD_WORDS = /לחם|פיתה|חלב|יוגורט|גבינה|ביצה|ביצים|קורנפלקס|גרנולה|שיבולת|אורז|פסטה|עוף|בשר|דג|טונה|סלט|ירקות|פירות|תפוח|בננה|שוקולד|עוגה|עוגיות|קינדר|במבה|ביסלי|פיצה|המבורגר|שניצל|חומוס|טחינה|פלאפל|שקשוקה|קפה|תה|מיץ|גלידה|\bbread\b|\bmilk\b|yogh?urt|cheese|\beggs?\b|cereal|cornflakes|granola|oats|\brice\b|pasta|chicken|\bbeef\b|\bfish\b|tuna|salad|banana|apple|chocolate|\bcake\b|cookies?|pizza|burger|sandwich|coffee|juice|ice cream/i;
function aiChatFoodLike(text) {
    const s = String(text || '');
    if (aiChatWorkoutLike(s) || aiChatGuessTime(s)) return false;
    return AI_FOOD_AMOUNT.test(s) || AI_FOOD_WORDS.test(s);
}
// "ב-7 בבוקר" / "at 7pm" / "13:30" / "ב-8 בערב" → "07:00" / "19:00" / "13:30" / "20:00"; בלי שעה → null
function aiChatGuessTime(text) {
    const s = String(text || '');
    // רק שעה של ממש: "13:30" או מספר אחרי "ב" / "at" (לא "5 ק״מ" או "30 דקות")
    const m = s.match(/(\d{1,2})[:.](\d{2})\s*(am|pm|a\.m\.|p\.m\.)?/i) || s.match(/(?:^|[\s(])(?:ב-?|at\s+|@\s*)(\d{1,2})()\s*(am|pm|a\.m\.|p\.m\.)?(?!\d)/i);
    if (!m) return null;
    let h = Number(m[1]);
    const min = Number(m[2] || 0);
    if (h > 23 || min > 59) return null;
    const pmWord = /pm|p\.m\./i.test(m[3] || '') || /בערב|בלילה|אחה"צ|אחה״צ|אחר הצהריים|evening|tonight|afternoon/i.test(s);
    const noon = /בצהריים|\bnoon\b/i.test(s);
    if ((pmWord || (noon && h <= 4)) && h < 12) h += 12;
    if (/am|a\.m\./i.test(m[3] || '') && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}
// "אימון" / "workout" / "להתאמן" בלי סוג מסוים - גם נראה כמו אימון
const AI_WORKOUT_WORDS = /אימון|אימונים|להתאמן|התעמלות|ספורט|workout|exercis|\btrain(ing)?\b|\bsport|entrena|ejercicio|entraîn|trainier|тренир|تمرين|رياضة|allenam|treino|exercício|antrenman|egzersiz|latihan|olahraga|tập luyện|trening|ćwicz|cvič|edzés|harjoit|treen|άσκηση|προπόνη|exercici|antrenament|mazoezi|eré-ìmárale|ออกกำลัง|トレーニング|运动|锻炼|训练|운동|व्यायाम|वर्कआउट|ورزش|ব্যায়াম|ওয়ার্কআউট/i;
function aiChatWorkoutLike(text) { return !!((typeof wkGuessKind === 'function' && wkGuessKind(text)) || AI_WORKOUT_WORDS.test(String(text || ''))); }
function aiChatAskDest(text) {
    // קישור לבד (כשקריאת מתכון מקישור פעילה): "למתכונים שלי" ראשון ומודגש, ואחריו הפתקים
    const link = aiRecipeLinkOn() ? recipeLinkIn(text) : null;
    const isLink = !!(link && link.onlyLink);
    const kind = !isLink && aiChatWorkoutLike(text);
    const food = !isLink && !kind && aiChatFoodLike(text);
    const order = isLink ? ['recipe', 'note', 'schedule', 'routine', 'workout', 'goal', 'shopping', 'food']
        : kind ? ['workout', 'schedule', 'routine', 'goal', 'note', 'shopping', 'food']
        : food ? ['food', 'schedule', 'routine', 'workout', 'goal', 'note', 'shopping']
        : ['schedule', 'food', 'routine', 'workout', 'goal', 'note', 'shopping'];
    const row = [];
    const chips = order.map((k, i) => ({
        label: t('ai_dest_' + k), icon: AI_DEST_ICONS[k], cls: 'ai-chat-dest', on: i === 0 && (!!kind || isLink || food),
        onClick: () => { row.forEach(el => el && el.remove()); aiChatBubble(t('ai_dest_' + k), 'me'); aiChatAddTo(k, text); },
    }));
    row.push(aiChatBubble(t(kind ? 'ai_dest_q_workout' : food ? 'ai_dest_q_food' : 'ai_dest_q'), 'bot'));
    row.push(aiChatChips(chips));
}
async function aiChatAddTo(dest, text) {
    if (dest === 'recipe') { const link = recipeLinkIn(text); if (link) await aiRecipeFromLink(link.url); return; }
    // 🍎 לאוכל שלי: ארוחה קבועה בשם הזה - מהקבועות; אחרת כמו "אכלתי ..." (הקלוריות מחושבות ונבדקות לפני הרישום)
    if (dest === 'food') { if (!(await aiFoodSavedTry(text, true))) await aiChatRun('food', text); return; }
    // ליומן: כמו תמיד. אחר כך ההודעה הבאה שוב נשאלת (לא "נתקעים" על היומן)
    if (dest === 'schedule') { await aiChatRun('schedule', text); aiChatTool = null; aiChatSyncNote(); return; }
    if (dest === 'note' || dest === 'shopping') {
        const ok = typeof insertCenterItemDirect === 'function' && await insertCenterItemDirect(dest === 'note' ? 'weekly' : 'general', text, null, null, null, true);
        if (!aiChatIsOpen()) return;
        aiChatSay(ok ? t(dest === 'note' ? 'notes_ai_added' : 'notes_ai_added_shopping') : t('nm_save_error'), ok ? [
            { label: t('ai_chat_more'), onClick: () => { aiChatTool = null; aiChatSyncNote(); aiChatSay(t('ai_chat_hi_again'), aiChatToolChips()); } },
            { label: t(dest === 'note' ? 'ai_dest_open_notes' : 'ai_dest_open_shopping'), onClick: () => { closeAiChat(); navigateFromMenu('my-center-section', dest === 'note' ? 'notes' : 'shopping'); } },
        ] : null, ok ? 'is-ok' : 'is-error');
        return;
    }
    closeAiChat();
    if (dest === 'workout') {
        // נפתח "אימון חדש" עם הסוג, השם והשעה שזוהו - בוחרים ימים ושומרים
        navigateFromMenu('sport-section');
        setTimeout(() => {
            if (typeof openWorkoutEditor !== 'function') return;
            openWorkoutEditor(null);
            const kind = typeof wkGuessKind === 'function' ? wkGuessKind(text) : null;
            if (typeof workoutDraft !== 'undefined' && workoutDraft) {
                // סוג שזוהה ("ריצה", "יוגה") נבחר; "אימון" כללי - בוחרים סוג בעצמכם; משהו אחר לגמרי - "אחר" עם השם
                if (kind) workoutDraft.kind = kind;
                else if (!AI_WORKOUT_WORDS.test(text)) { workoutDraft.kind = 'custom'; workoutDraft.custom_name = text.slice(0, 40); }
                workoutDraft.time = aiChatGuessTime(text);
                if (typeof renderWorkoutEditor === 'function') renderWorkoutEditor();
            }
        }, 350);
    } else if (dest === 'routine') {
        // עוזר השגרה מקבל את הטקסט ומוסיף לטאב הפתוח (גם בלי שעה - ב"בלי שעה")
        await openDailyBoardModal();
        const name = (typeof routineActiveTabName === 'function' && routineActiveTabName()) || (dailyBoardTabs[0] && dailyBoardTabs[0].name) || '';
        openRoutineAiModal(name);
        if (name) {
            routineAiNext();
            const ta = document.getElementById('routine-ai-text');
            if (ta) { ta.value = text; if (typeof createRoutineWithAI === 'function') createRoutineWithAI(); }
        }
    } else if (dest === 'goal') {
        openGoalsVisionDrawer();
        setTimeout(() => {
            openVisionGoalModal();
            const inp = document.getElementById('vision-goal-title-input');
            if (inp) { inp.value = text.slice(0, 120); inp.focus(); }
        }, 300);
    }
}

// ---------- שליחה ----------
// בלי כלי שנבחר: אוכל ("אכלתי", "ארוחה"...) / טבלה / ואחרת - היומן
function aiChatDetect(text) {
    const s = String(text || '').toLowerCase();
    if (/טבלה|טבלת|\btable\b|spreadsheet/.test(s)) return 'table';
    // 💰 כסף: "לסדר את החודש / התקציב" פותח את השיחה על כסף; "הוצאתי 50 על סופר" נרשם ישר בתקציב.
    // התקציב בעוזר כבוי (ברירת המחדל): "לסדר את התקציב" מציע להדליק (money_off), והוצאה שנכתבה ממשיכה כמו כל משפט
    if (/(לסדר|לבנות|לתכנן).{0,12}(תקציב|הוצאות|הכנסות|החודש)|\bbudget\b|plan my month/.test(s)) return aiChatBudgetOn() ? 'money' : 'money_off';
    if (aiChatBudgetOn() && /\d/.test(s) && /הוצאתי|שילמתי|קיבלתי|קניתי|משכורת|הכנסה|הוצאה|₪|\bspent\b|\bpaid\b|\bsalary\b|\bincome\b|\bexpense\b|\bearned\b/.test(s)) return 'money_log';
    if (/אכלתי|שתיתי|נשנשתי|ארוחה|ארוחת|קלוריות|קק"ל|קק״ל|\bate\b|\beaten\b|calorie|kcal|breakfast|lunch|dinner|snack/.test(s)) return 'food';
    return 'schedule';
}
async function aiChatSend() {
    const el = aiChatEl();
    if (!el || aiChatBusy) return;
    const input = el.querySelector('.ai-chat-input input');
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    aiFoodSuggestHide();
    // 🛒 בכרטיס האוכל פתוחה הלשונית "רשימה" - מה שנכתב נכנס לרשימה, והאישור בתוך הכרטיס
    if (aiShop && aiShop.step === 'list' && aiFoodCardOn() && !aiChatChoice && !aiMoney && !aiChatWhat && !aiRecipe) { await aiFoodListAdd(text); return; }
    aiChatBubble(text, 'me');
    aiChatAsk = null;
    // ❓ שאלה עם כפתורים שלא נענתה: מה שכבר ברור נשמר, והשאלה נעזבת. "מתי?" - מה שנכתב הוא התשובה ("מחר ב-10")
    if (aiChatChoice) {
        const pending = aiChatChoice;
        aiChatChoice = null;
        if (pending.row) pending.row.querySelectorAll('button').forEach(b => { b.disabled = true; });
        const ev = typeof scheduleClarificationAbandon === 'function' ? await scheduleClarificationAbandon() : null;
        if (pending.typedEv && ev && ev.task_title) {
            const prevTool = aiChatTool;
            await aiChatRun('schedule', `${ev.task_title} ${text}`);
            aiChatTool = prevTool;
            aiChatSyncNote();
            return;
        }
    }
    // 🧑‍🍳 שאלנו על מתכון: קישור - קוראים את המתכון מהדף. משהו אחר - יוצאים מהמתכון, והבקשה ממשיכה כרגיל
    if (aiRecipe) {
        const link = aiRecipeLinkOn() ? recipeLinkIn(text) : null;
        aiRecipeEnd();
        if (link) { await aiRecipeFromLink(link.url); return; }
    }
    // באמצע השיחה על כסף - התשובה הולכת לשאלה ששאלנו
    if (aiMoney) { aiMoneyAnswer(text); return; }
    // ❓ שאלנו "מה להוסיף?" על יום / שעה - התשובה + הבקשה הקודמת = בקשה אחת שלמה ("מבחן" + "יום שבת")
    if (aiChatWhat) { const base = aiChatWhat; aiChatWhat = null; await aiChatRun('schedule', `${text} ${base}`); return; }
    // ❓ עזרה (ai-help.js): נבחרה "עזרה" - כל מה שנכתב הוא שאלה על האפליקציה. בלי כלי - שאלה כמו "איך מוסיפים תזכורת?" שיש לה
    // תשובה טובה נענית כאן; אין תשובה טובה - הבקשה ממשיכה כרגיל
    if (typeof aihAnswer === 'function') {
        if (aiChatTool === 'help') { aihAnswer(text, false); return; }
        if (!aiChatTool && aihIsQuestion(text) && aihAnswer(text, true)) return;
    }
    // 🛒 "נגמר החלב והביצים" / "אין לנו לחם" - מציעים להוסיף לרשימת הקניות (לא כשנבחר כלי אחר, כמו היומן)
    const outOf = !aiChatTool || aiChatTool === 'food' ? aiShopOutOf(text) : null;
    if (outOf) { aiShopOffer(outOf); return; }
    // 🔗 רק קישור, בלי כלי שנבחר: "לאן להוסיף?" עם המתכונים ראשונים - ולא ניחוש לפי מילים שבתוך הקישור ("dinner" ← אוכל)
    if (!aiChatTool && aiRecipeLinkOn()) {
        const link = recipeLinkIn(text);
        if (link && link.onlyLink) { aiChatAskDest(text); return; }
    }
    let tool = aiChatTool || aiChatDetect(text);
    if (tool === 'money_off') { aiBudgetOffer(); return; }
    if (tool === 'money' && !aiChatTool) { aiMoneyStart(); return; }
    if (tool === 'money') tool = aiChatDetect(text) === 'money_log' ? 'money_log' : 'money';
    if (tool === 'money') { aiMoneyStart(); return; }
    if (tool === 'money_log') {
        aiChatTool = 'money_log';
        const fin = document.getElementById('ai-finance-input');
        if (fin && typeof parseFinanceWithAI === 'function') { fin.value = text; aiChatAnswered = false; await parseFinanceWithAI(); }
        aiChatTool = null;
        aiChatSyncNote();
        return;
    }
    // ⭐ שם של ארוחה קבועה ("אכלתי טוסט גבינה") - נרשם מהקבועות, בלי AI. בלי כלי ובלי מילה של אוכל - רק השם עצמו
    if ((tool === 'food' || (tool === 'schedule' && !aiChatTool)) && await aiFoodSavedTry(text, tool === 'food')) return;
    // 🧭 לאן להוסיף? - כשלא נבחר כלי (הזיהוי נפל על היומן), או כשזה נראה כמו אימון גם בכלי היומן
    if (tool === 'schedule' && (!aiChatTool || aiChatWorkoutLike(text))) { aiChatAskDest(text); return; }
    await aiChatRun(tool, text);
}
// ❓ שאלה קטנה של היומן עם כפתורים (בחירתה 2026-12-05: "08:00 כבר עברה", "5:00 או 17:00?", "איזה יום בסוף השבוע?",
// "רק הפעם הקרובה או מעכשיו והלאה?", "מתי?"). נוגעים בכפתור - או כותבים משהו אחר (ב"מתי?" מה שנכתב הוא התשובה)
let aiChatChoice = null;
function aiChatAskChoice(question, options, typedEv) {
    if (!aiChatIsOpen()) return false;
    aiChatAnswered = true;
    aiChatSay(question, null, 'is-ask');
    const token = { typedEv, tool: aiChatTool || 'schedule' };
    token.row = aiChatOnceChips(options.map(o => ({
        label: o.label,
        onClick: async () => {
            if (aiChatChoice !== token) return;
            aiChatChoice = null;
            aiChatBubble(o.label, 'me');
            // ההודעה של הסיום עם הכפתורים של היומן ("לראות ביומן", "לתקן")
            const prev = aiChatTool;
            aiChatTool = token.tool;
            try { await o.onPick(); } finally { if (aiChatTool === token.tool) aiChatTool = prev; }
        },
    })));
    aiChatChoice = token;
    return true;
}
// ❓ נקרא מ-parseScheduleWithAI כשכתבו רק יום או שעה בלי מה לעשות: בשיחה - שאלה, והתשובה הבאה מצטרפת. מחזיר false מחוץ לשיחה
function aiChatAskWhat(text, question) {
    if (!aiChatIsOpen()) return false;
    aiChatWhat = text;
    aiChatAnswered = true;
    aiChatSay(question, null, 'is-ask');
    setTimeout(() => { const i = aiChatEl() && aiChatEl().querySelector('.ai-chat-input input'); if (i) i.focus(); }, 60);
    return true;
}
async function aiChatRun(tool, text) {
    aiChatTool = tool;
    aiChatSyncNote();
    const typing = aiChatBubble(t('ai_chat_working_' + tool), 'bot', 'is-typing');
    aiChatBusy = true;
    aiChatAnswered = false;
    aiChatReminderAsked = false;
    try {
        if (tool === 'food') {
            document.getElementById('food-quick-add-input').value = text;
            if (typeof lastFoodQuickEntry !== 'undefined') lastFoodQuickEntry = null;
            await logFoodQuickAdd();
        } else if (tool === 'table') {
            document.getElementById('ai-table-input').value = text;
            await buildTableWithAI();
        } else {
            setScheduleAiMode(aiChatMode);
            document.getElementById('ai-schedule-input').value = text;
            await parseScheduleWithAI();
        }
    } catch (e) {
        console.error('ai chat failed', e);
        if (aiChatIsOpen()) aiChatSay(t('ai_chat_error'), null, 'is-error');
        aiChatAnswered = true;
    } finally {
        aiChatBusy = false;
        if (typing) typing.remove();
    }
    if (!aiChatIsOpen()) return;
    // יציאה מהלופ (לפי דיווח מפורש, 2026-11-15: "איך יוצאים מהלופ?"): טבלה היא בקשה חד-פעמית - אחרי שנבנתה, ההודעה
    // הבאה שוב מזוהה לבד (ולא בונה עוד טבלה)
    if (tool === 'table') { aiChatTool = null; aiChatSyncNote(); aiChatHighlightTool(null); }
    // הטבלה נפתחת במסך שלה - שם התוצאה
    if (tool === 'table' && document.querySelector('.apple-modal.open') && !aiChatAnswered) { closeAiChat(); return; }
    // שאלת הבהרה של היומן נפתחה מעל השיחה
    const clarify = document.getElementById('modal-schedule-clarify');
    if (clarify && clarify.classList.contains('open')) { aiChatSay(t('ai_chat_pending')); return; }
    if (!aiChatAnswered) aiChatSay(t('ai_chat_done'), aiChatAfterChips(tool), 'is-ok');
}

// 🔎 החלון "לא מצאנו התאמה מדויקת" נסגר בלי בחירה (food-find.js): לא נרשם כלום, אז לא אומרים "נרשם"
function aiChatFoodCancelled() {
    if (!aiChatIsOpen()) return;
    aiChatAnswered = true;
    aiChatSay(t('ff_not_logged'));
}

// תמונה של מתכון: כמו הלשונית "תמונה" בחלון הקודם - בוחרים תמונה או קובץ, והסריקה ממשיכה בטופס המתכון
function aiChatPhoto() {
    closeAiChat();
    const inp = document.getElementById('ai-brain-image-input');
    if (inp) inp.click();
}
