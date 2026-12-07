// ===== העוזר: חלון שיחה (לפי בחירה מפורשת – אפשרות ג, "כאן בשבילך") =====
// במקום ארבע לשוניות: שיחה. בוחרים כלי (משהו ליומן / מה אכלתי / הוספת מתכון / טבלה) או פשוט כותבים,
// והעוזר מזהה לבד. מאחורי הקלעים רצים בדיוק אותם מנועים כמו קודם (parseScheduleWithAI, logFoodQuickAdd,
// buildTableWithAI וסריקת התמונה) דרך השדות של החלון הקודם (#modal-ai-brain, שנשאר מוסתר). כל הודעה
// שהם מציגים בזמן שהשיחה פתוחה מגיעה לשיחה כתשובה של העוזר, במקום טוסט. השיחה לא נשמרת - כל פתיחה מתחילה מחדש.
// מתחת לשורת הכתיבה: "AI עלול לטעות" (כמו שהיה); אחרי רישום אוכל: ✏️ לתקן קלוריות / חלבון (לפי בקשה מפורשת)
let aiChatTool = null;        // 'schedule' | 'food' | 'table' | null (= לזהות לבד)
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
                <button type="button" class="ai-chat-x" aria-label="${aiChatEsc(t('close_btn'))}">${AI_CHAT_SVG.x}</button>
            </div>
            <div class="ai-chat-body" aria-live="polite"></div>
            <form class="ai-chat-input" autocomplete="off">
                <input type="text" id="ai-chat-field" maxlength="600" enterkeyhint="send" autocomplete="off" placeholder="${aiChatEsc(t('ai_chat_placeholder'))}" aria-label="${aiChatEsc(t('ai_chat_placeholder'))}">
                <button type="button" class="ai-chat-mic dictate-btn${typeof homeSpeechSupported === 'function' && homeSpeechSupported() ? '' : ' hidden'}" aria-pressed="false" aria-label="${aiChatEsc(t('dictation_btn_aria'))}" title="${aiChatEsc(t('dictation_btn_aria'))}">${AI_CHAT_SVG.mic}</button>
                <button type="submit" class="ai-chat-send" aria-label="${aiChatEsc(t('ai_chat_send'))}">${AI_CHAT_SVG.send}</button>
                <p class="ai-chat-note">${aiChatEsc(t('ai_disclaimer_caption'))}</p>
            </form>
        </div>`;
    (document.querySelector('.phone-wrapper') || document.body).appendChild(wrap);
    document.body.classList.add('ai-chat-open');
    wrap.addEventListener('click', e => { if (e.target === wrap) closeAiChat(); });
    wrap.addEventListener('keydown', e => { if (e.key === 'Escape') closeAiChat(); });
    wrap.querySelector('.ai-chat-x').addEventListener('click', () => closeAiChat());
    wrap.querySelector('.ai-chat-input').addEventListener('submit', e => { e.preventDefault(); if (aiChatBusy) return; if (typeof stopDictation === 'function') stopDictation(); aiChatSend(); });
    // 🎙️ לדבר במקום להקליד (לפי בקשה מפורשת, 2026-10-21) - אותה הכתבה כמו בפתקים, בכל הכלים של העוזר
    wrap.querySelector('.ai-chat-mic').addEventListener('click', e => { if (typeof toggleDictation === 'function') toggleDictation('ai-chat-field', e.currentTarget); });
    aiChatHookToasts();
    aiChatTool = null;
    aiChatMode = 'auto';
    aiChatWhat = null;
    aiChatBusy = false;
    aiChatAsk = null;
    aiMoney = null;
    aiChatChoice = null;
    aiRecipe = null;
    aiShop = null;
    aiChatSay(t('ai_chat_hi'), aiChatToolChips(), 'is-hello');
    if (tool === 'photo') aiRecipeStart();
    else if (tool) aiChatPickTool(tool);
    setTimeout(() => { const i = wrap.querySelector('.ai-chat-input input'); if (i) i.focus(); }, 80);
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
    const tools = [['schedule', 'ai_chat_tool_schedule'], ['food', 'ai_chat_tool_food'], ['photo', 'ai_chat_tool_photo'], ['table', 'ai_chat_tool_table']];
    if (aiChatBudgetOn()) tools.push(['money', 'ai_chat_tool_money']);
    return tools
        .map(([tool, key]) => ({ label: aiChatPlainLabel(t(key)), icon: AI_CHAT_SVG[tool], tool, cls: 'ai-chat-tool', onClick: () => (tool === 'photo' ? aiRecipeStart() : tool === 'money' ? aiMoneyStart() : aiChatPickTool(tool)) }));
}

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
    const ask = aiChatBubble(t('ai_recipe_q_how'), 'bot');
    const row = aiChatChips([
        { label: t('ai_recipe_by_photo'), icon: AI_CHAT_SVG.camera, cls: 'ai-chat-dest', onClick: () => { aiRecipeEnd(); aiChatPhoto(); } },
        ...(aiRecipeLinkOn() ? [{ label: t('ai_recipe_by_link'), icon: AI_CHAT_SVG.link, cls: 'ai-chat-dest', onClick: () => aiRecipeAskLink() }] : []),
        { label: t('ai_recipe_by_text'), icon: AI_CHAT_SVG.text, cls: 'ai-chat-dest', onClick: () => { aiRecipeEnd(); aiRecipeText(); } },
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
    if (r.status === 'premium_limit') { aiChatSay(t('ai_monthly_limit_reached'), null, 'is-error'); return; }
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
}
// "AI עלול לטעות" לא מופיע בכלי "משהו ליומן" (לפי בקשה מפורשת: "אפשר למחוק רק ביומן בכל השאר להשאיר")
function aiChatSyncNote() { const el = aiChatEl(); if (el) el.classList.toggle('is-schedule', aiChatTool === 'schedule'); }
function aiChatPickTool(tool) {
    if (!aiChatIsOpen()) return;
    aiRecipeEnd();
    aiShop = null;
    aiChatTool = tool;
    aiChatSyncNote();
    aiChatHighlightTool(tool);
    if (aiChatAsk) aiChatAsk.forEach(el => el.remove());
    const ask = aiChatBubble(t('ai_chat_ask_' + tool), 'bot');
    const modes = tool === 'schedule' ? aiChatChips(aiChatModeChips()) : null;
    // ⭐🛒 "מה אכלתי": הארוחות הקבועות של השעה בנגיעה אחת, ו"לרשימת הקניות"
    const saved = tool === 'food' ? aiFoodSavedRow() : null;
    const shop = tool === 'food' ? aiChatChips([aiShopChip()]) : null;
    aiChatAsk = [ask, modes, saved, shop].filter(Boolean);
    const i = aiChatEl().querySelector('.ai-chat-input input');
    if (i) i.focus();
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
    if (tool === 'schedule' && !aiChatReminderAsked && typeof scheduleAiReminderCandidates === 'function') {
        const cand = scheduleAiReminderCandidates();
        if (cand) { aiChatReminderAsked = true; setTimeout(() => aiChatAskReminder(cand), 350); }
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
    form.innerHTML = `<label class="ai-chat-preset-name"><span>${aiChatEsc(t('preset_name_placeholder'))}</span><input type="text" name="name" maxlength="120" value="${aiChatEsc(entry.text)}"></label>`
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

// ---------- ⭐ ארוחות קבועות ו🛒 רשימת הקניות בתוך "מה אכלתי" (בחירתה 2026-12-07: אפשרות 1, עם הזיהוי מאפשרות 2) ----------
// בקשתה: "תוסיף לעוזר אישי ארוחה קבועה ורשימה בתוך האוכל בצורה חכמה". ב"מה אכלתי": עד 3 ארוחות קבועות שמתאימות לשעה (בכל
// קבוצה - מה שנבחר לאחרונה). נגיעה רושמת עם המספרים השמורים, בלי AI, בדיוק כמו "+ להיום" בדף שלהן; "כל הקבועות" פותח את
// הדף. "לרשימת הקניות": מה שנכתב אחר כך נכנס לרשימה (shopAddMany - בלי כפילויות). וגם בכתיבה חופשית: שם של ארוחה קבועה
// ("אכלתי טוסט גבינה") נרשם מהקבועות, וכשיש במשפט עוד משהו - שואלים קודם; "נגמר החלב והביצים" / "אין לנו לחם" מציע להוסיף
// לרשימת הקניות, וכל פריט עם ✓ שאפשר להוריד
let aiShop = null;   // { step: 'ask' } - נבחר "לרשימת הקניות": ההודעה הבאה נכנסת לרשימה
function aiFoodPresets() { return typeof cachedPresets !== 'undefined' && Array.isArray(cachedPresets) ? cachedPresets : []; }
function aiFoodHourCats() {
    const h = new Date().getHours();
    return h >= 5 && h < 11 ? ['morning'] : h >= 11 && h < 16 ? ['noon', 'soup'] : h >= 16 && h < 22 ? ['evening', 'soup'] : ['snack', 'sweet', 'dessert', 'drinks'];
}
function aiFoodPicks() {
    const cats = aiFoodHourCats();
    const recent = (a, b) => String(b.last_used_at || '').localeCompare(String(a.last_used_at || ''));
    const all = aiFoodPresets();
    return all.filter(p => cats.includes(p.meal_category)).sort(recent)
        .concat(all.filter(p => !cats.includes(p.meal_category)).sort(recent)).slice(0, 3);
}
function aiFoodSavedRow() {
    const b = aiChatBody();
    const all = aiFoodPresets();
    if (!b || !all.length) return null;
    const picks = aiFoodPicks();
    const row = document.createElement('div');
    row.className = 'ai-chat-saved';
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', t('menu_saved_meals'));
    row.innerHTML = `<span class="ai-chat-saved-h" aria-hidden="true">⭐ ${aiChatEsc(t('menu_saved_meals'))}</span>`;
    picks.forEach(p => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ai-chat-saved-card';
        btn.innerHTML = `<b>${aiChatEsc(p.food_name)}</b><small>${aiChatEsc(`${p.calories} ${t('calories_unit')}`)}</small>`;
        btn.addEventListener('click', () => aiFoodLogPreset(p, false));
        row.appendChild(btn);
    });
    if (all.length > picks.length) {
        const more = document.createElement('button');
        more.type = 'button';
        more.className = 'ai-chat-saved-card is-all';
        more.innerHTML = `<b>${aiChatEsc(t('ai_food_all_saved'))}</b><small>⭐ ${aiChatEsc(all.length.toLocaleString(currentLang))}</small>`;
        more.addEventListener('click', () => { closeAiChat(); if (typeof openSavedMealsPage === 'function') openSavedMealsPage(); });
        row.appendChild(more);
    }
    b.appendChild(row);
    aiChatScroll();
    return row;
}
// רישום של ארוחה קבועה מהשיחה: אותה דרך כמו "+ להיום" (המשבצת הפנויה הבאה, "לאחרונה"), והתשובה עם המספרים השמורים.
// fromText - נכתבה בשיחה (ולא נבחרה בכרטיס): "נוסף מהארוחות הקבועות"
async function aiFoodLogPreset(p, fromText) {
    if (!p || aiChatBusy || !aiChatIsOpen()) return;
    aiChatBusy = true;
    aiShop = null;
    aiChatTool = 'food';
    aiChatSyncNote();
    aiChatHighlightTool('food');
    if (!fromText) aiChatBubble(p.food_name, 'me');
    let entry = null;
    try {
        lastFoodQuickEntry = null;
        await addQuickLogEntry(p.food_name, p.calories, p.meal_category, p.protein_grams);
        entry = aiChatFoodEntry();
        if (entry) {
            // ⭐ כבר ארוחה קבועה - בלי "שמירה כארוחה קבועה" אחרי הרישום
            entry.fromPreset = true;
            if (typeof markPresetUsed === 'function') markPresetUsed(p.id);
            if (typeof refreshTodayNutritionViewIfOpen === 'function') refreshTodayNutritionViewIfOpen();
            if (typeof updateHomeCalorieBadge === 'function') updateHomeCalorieBadge();
            if (typeof nmAfterTrackerChange === 'function') nmAfterTrackerChange();
        }
    } catch (e) {
        console.error('ai saved meal failed', e);
    } finally {
        aiChatBusy = false;
    }
    if (!aiChatIsOpen()) return;
    if (!entry) { aiChatSay(t('nm_save_error'), null, 'is-error'); return; }
    const nums = typeof presetNumsText === 'function' ? presetNumsText(p) : `${p.calories} ${t('calories_unit')}`;
    aiChatSay(`${t(fromText ? 'ai_food_from_saved' : 'quick_add_logged_toast')} ${p.food_name} · ${nums}`, aiChatAfterChips('food'), 'is-ok');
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
function aiShopChip() {
    return { label: t('ai_dest_shopping'), icon: AI_DEST_ICONS.shopping, cls: 'ai-chat-dest', onClick: aiShopAskStart };
}
function aiShopAskStart() {
    if (!aiChatIsOpen()) return;
    aiShop = { step: 'ask' };
    aiChatSay(t('ai_shop_ask'), null, 'is-ask');
    const i = aiChatEl().querySelector('.ai-chat-input input');
    if (i) i.focus();
}
// "נגמר החלב והביצים" / "אין לנו לחם בבית" / "we're out of milk" → ['חלב', 'ביצים']. רק משפט קצר בלי מספרים (לא בקשה ליומן)
const AI_SHOP_OUT_RE = [
    /(?:^|\s)(?:נגמר|נגמרה|נגמרו|נגמרים|נגמרות|אזל|אזלה|אזלו)\s+(?:לנו\s+|לי\s+)?(.+)$/,
    /(?:^|\s)אין\s+(?:לנו\s+(?:בבית\s+)?|בבית\s+)(.+)$/,
    /\b(?:we(?:'re|’re| are)\s+out\s+of|i(?:'m|’m| am)\s+out\s+of|(?:we|i)(?:'ve|’ve| have)?\s+(?:ran|run)\s+out\s+of)\s+(.+)$/i,
];
// כמה פריטים בהודעה אחת: פסיק, או "ו"/"and" בשפת האפליקציה ("חלב וביצים", "lait et œufs", "leche y huevos").
// ביפנית, בסינית ובתאית גם רווח מפריד. ו' שהיא תחילת המילה (וניל, וודקה, ופל) - לא "ו" החיבור
const AI_SHOP_AND = { en: 'and', es: 'y|e', fr: 'et', ru: 'и', de: 'und', pt: 'e', hi: 'और', ko: '그리고', tr: 've', id: 'dan', it: 'e|ed', vi: 'và',
    pl: 'i|oraz', ur: 'اور', bn: 'এবং|ও', sw: 'na', uk: 'і|й|та', el: 'και|κι', nl: 'en', ca: 'i', ro: 'și|şi', yo: 'àti|ati', sv: 'och', nb: 'og',
    da: 'og', cs: 'a|i', hu: 'és', fi: 'ja' };
function aiShopSplitRe() {
    const and = [...new Set(['and', ...String(AI_SHOP_AND[currentLang] || '').split('|')])].filter(Boolean).join('|');
    const space = ['ja', 'zh', 'th'].includes(currentLang) ? '|\\s+' : '';
    return new RegExp(`\\s*(?:[,，،、;；؛]|\\s+(?:${and})\\s+|\\s+&\\s+|\\s+וגם\\s+|\\s+ו(?!ניל|ודקה|יסקי|יטמינ|ופל)(?=\\S)|\\s+و\\s*(?!رق|رد|افل)(?=\\S)|\\s*และ\\s*${space})\\s*`, 'i');
}
// "תוסיף חלב" / "add milk" / "צריך לקנות לחם" - רק מה שקונים נכנס לרשימה
const AI_SHOP_LEAD = /^(?:(?:please\s+)?(?:add|buy|get)\s+|(?:צריך\s+|צריכים\s+)?(?:לקנות|להוסיף|תוסיף|תוסיפי|תוסיפו|תקנה|תקני|תקנו)\s+)/i;
function aiShopItems(raw) {
    let parts = String(raw || '').trim().replace(AI_SHOP_LEAD, '').replace(/[.!?…。！？]+$/, '')
        .split(aiShopSplitRe())
        .map(x => x.trim().replace(/\s+(?:בבית|לנו|לי|at home|please)$/i, '').replace(/^(?:the|some)\s+/i, '').trim())
        .filter(Boolean);
    // "החלב והביצים": ה' הידיעה יורדת רק כשכל הפריטים מתחילים בה
    if (parts.length && parts.every(x => /^ה\S{2,}/.test(x))) parts = parts.map(x => x.slice(1));
    return [...new Set(parts)].slice(0, 12);
}
// "נגמר לי הכוח" / "נגמרה לי הסבלנות" - לא משהו לקנות
const AI_SHOP_NOT_ITEMS = new Set(['כוח', 'סבלנות', 'זמן', 'אנרגיה', 'מוטיבציה', 'אוויר', 'time', 'patience', 'energy', 'steam', 'ideas']);
// "אין לנו לימודים מחר" / "נגמרה הפגישה" / "we're out of time this week" - משפט של זמן או של לו"ז, לא של קניות
const AI_SHOP_NOT_SHOP = /(?:^|\s)[הבמלו]?(?:מחר|היום|הערב|הלילה|אתמול|שבוע|השבוע|סופ"ש|שבת|יום|פגישה|פגישות|שיעור|שיעורים|לימודים|סרט|חופש|חופשה|עבודה|משמרת|הרצאה|אימון|חג|חגים|תוכניות|תכניות|כסף)(?=\s|$)|\b(?:today|tomorrow|tonight|yesterday|week|weekend|meeting|class|school|work|shift|money|plans|movie)\b/i;
function aiShopOutOf(text) {
    const s = String(text || '').trim();
    if (!s || /\d/.test(s) || s.split(/\s+/).length > 10) return null;
    for (const re of AI_SHOP_OUT_RE) {
        const m = s.match(re);
        if (!m) continue;
        if (AI_SHOP_NOT_SHOP.test(m[1])) return null;
        const items = aiShopItems(m[1]).filter(x => !AI_SHOP_NOT_ITEMS.has(x.toLocaleLowerCase()) && !AI_SHOP_NOT_ITEMS.has(x.replace(/^ה/, '')));
        if (items.length) return items;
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
            aiChatSay(String(msg) + note, err && !fixable ? null : aiChatAfterChips(aiChatTool), err ? 'is-error' : 'is-ok');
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
};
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
    const order = isLink ? ['recipe', 'note', 'schedule', 'routine', 'workout', 'goal', 'shopping']
        : kind ? ['workout', 'schedule', 'routine', 'goal', 'note', 'shopping'] : ['schedule', 'routine', 'workout', 'goal', 'note', 'shopping'];
    const row = [];
    const chips = order.map((k, i) => ({
        label: t('ai_dest_' + k), icon: AI_DEST_ICONS[k], cls: 'ai-chat-dest', on: i === 0 && (!!kind || isLink),
        onClick: () => { row.forEach(el => el && el.remove()); aiChatBubble(t('ai_dest_' + k), 'me'); aiChatAddTo(k, text); },
    }));
    row.push(aiChatBubble(t(kind ? 'ai_dest_q_workout' : 'ai_dest_q'), 'bot'));
    row.push(aiChatChips(chips));
}
async function aiChatAddTo(dest, text) {
    if (dest === 'recipe') { const link = recipeLinkIn(text); if (link) await aiRecipeFromLink(link.url); return; }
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
    // 🛒 נבחר "לרשימת הקניות" - מה שנכתב נכנס לרשימה ("חלב, ביצים ולחם" = שלושה פריטים)
    if (aiShop) { aiShop = null; await aiShopAdd(aiShopItems(text)); return; }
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

// תמונה של מתכון: כמו הלשונית "תמונה" בחלון הקודם - בוחרים תמונה או קובץ, והסריקה ממשיכה בטופס המתכון
function aiChatPhoto() {
    closeAiChat();
    const inp = document.getElementById('ai-brain-image-input');
    if (inp) inp.click();
}
