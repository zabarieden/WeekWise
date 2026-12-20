// 🤖 פעולות AI (2026-12-08). מאז היום לכל כלי ה-AI יש מונה אחד בשרת (supabase/functions/_shared/ai-allowance.ts):
// פרימיום = 100 פעולות בחודש לכל הכלים יחד, מתחדשות ב-1 לכל חודש (בלי צבירה). רישום אוכל ושתייה בכתיבה - במאגר
// חודשי נפרד: 300 בפרימיום, 600 ב-NOT10 Nourish+. Nourish+ בתשלום אחד = 2,000 פעולות בלי תפוגה (במקום ה-100
// החודשיות). כשהפעולות נגמרות: חבילות - +100 ב-$4.99 (בתוקף 12 חודשים) או +1,000 ב-$39.99 (בתוקף 24 חודשים).
// בלי פרימיום: 5 ניסיונות חינם לכל כלי, כמו קודם.
// החבילה הגדולה (בחירה 49, 2026-12-12): +5,000 ב-$169.99, בתוקף 24 חודשים, מה שלא נוצל פג. מוצעת מהקנייה השנייה:
// למי שכבר קנה חבילה בעבר, או קנה פרימיום או NOT10 Nourish+ (מאז 2026-12-13), כשהפעולות נגמרו (החלון נפתח מ"נגמרו",
// לא מההגדרות). השרת בודק את זה שוב בקנייה.
// בקובץ הזה: החלון "נגמרו פעולות ה-AI" (העיצוב שנבחר - שני כרטיסים זה לצד זה), הכרטיס "פעולות AI" בהגדרות > חשבון,
// והחזרה מהקנייה (?checkout=ai_success, ר' handleCheckoutReturn ב-app.js). השרת סופר - כאן רק מציגים וקונים

// אותם מספרים כמו בשרת (_shared/ai-allowance.ts)
const AIQ_MONTHLY = 100;
const AIQ_FOOD_PREMIUM = 300;
const AIQ_FOOD_NOURISH = 600;
const AIQ_DEV_MONTHLY = 1000;
// החבילה הגדולה דלוקה מאז 2026-12-13: המוצר ב-Lemon Squeezy קיים, הסוד LEMONSQUEEZY_VARIANT_ID_AI_TOPUP_5000 נשמר,
// create-checkout-session + lemonsqueezy-webhook עלו וה-CHECK בטבלה עודכן (supabase/sql/2026-12-12_ai_pack_5000.sql)
const AIQ_5000_ON = true;
// גם לפרימיום / NOT10 Nourish+ בלי חבילה קודמת (2026-12-13) - דלוק: create-checkout-session עם אותו תנאי עלה לשרת באישורה
const AIQ_5000_FOR_PAID = true;
// promo_100 = 100 פעולות במתנה מקוד הטבה (2026-12-18) - נגמרות יחד עם הפרימיום של המתנה
// gift_200 = 200 פעולות במתנה בסוף כל 22 האתגרים של NOT10 Nourish+ (2026-12-18, claim_nourish_gift_ai) - פעם אחת, בלי תפוגה
// room_100 = 100 פעולות במתנה לכל חדר חדש שנפתח ב-NOT10 Nourish+ (2026-12-20, claim_room_gift_ai) - בתוקף 30 יום
const AIQ_PACK_SIZE = { topup_100: 100, topup_1000: 1000, topup_5000: 5000, promo_100: 100, gift_200: 200, room_100: 100 };

// התוכנית של החשבון - בדיוק כמו aiPlanFor בשרת
function aiqPlan() {
    const dev = typeof isDevSuperuserAccount !== 'undefined' && !!isDevSuperuserAccount;
    const nourish = typeof hasNewMe !== 'undefined' && !!hasNewMe;
    const real = typeof isRealPremiumUser !== 'undefined' && !!isRealPremiumUser;
    const fromNewMe = typeof premiumFromNewMe !== 'undefined' && !!premiumFromNewMe;
    const sub = real && !fromNewMe;   // מנוי פרימיום (is_premium)
    const nourishOneTime = nourish && typeof newMeBilling !== 'undefined' && !!newMeBilling
        && ('planRaw' in newMeBilling ? newMeBilling.planRaw : newMeBilling.plan) === 'lifetime';
    const premium = dev || sub || nourish;
    const monthly = dev ? AIQ_DEV_MONTHLY : (sub || (nourish && !nourishOneTime)) ? AIQ_MONTHLY : 0;
    const food = (dev || nourish) ? AIQ_FOOD_NOURISH : premium ? AIQ_FOOD_PREMIUM : 0;
    return { premium, monthly, food, renews: monthly > 0 };
}

// החודש לפי UTC, כמו בשרת - ה-1 לחודש הבא הוא יום החידוש
function aiqMonthKey(d = new Date()) { return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`; }
function aiqRenewDate() { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1, 12)); }
function aiqNum(n) { try { return Number(n).toLocaleString(currentLang); } catch (e) { return String(n); } }
// יום החידוש הוא תמיד ה-1 לחודש: בצרפתית "1er janvier", בפורטוגזית "1º de janeiro"
function aiqDay(date) {
    try {
        const s = date.toLocaleDateString(currentLang, { day: 'numeric', month: 'long', timeZone: 'UTC' });
        if (currentLang === 'fr') return s.replace(/^1 /, '1er ');
        if (currentLang === 'pt') return s.replace(/^1 de /, '1º de ');
        return s;
    } catch (e) { return date.toISOString().slice(0, 10); }
}
function aiqFullDate(date) { try { return date.toLocaleDateString(currentLang, { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return date.toISOString().slice(0, 10); } }

// כמה נשארו: השורה של החשבון ב-user_ai_usage והחבילות שלו (ai_credit_packs - לקריאה בלבד מהדפדפן)
async function aiqLoad() {
    if (typeof supabaseClient === 'undefined' || !supabaseClient || typeof currentUserId === 'undefined' || !currentUserId) return null;
    const key = aiqMonthKey();
    const [u, p] = await Promise.all([
        supabaseClient.from('user_ai_usage').select('ai_month_key, ai_month_used, food_month_key, food_month_used').eq('user_id', currentUserId).maybeSingle(),
        supabaseClient.from('ai_credit_packs').select('kind, credits, used, expires_at, refunded, created_at').eq('user_id', currentUserId).order('created_at', { ascending: true }),
    ]);
    const row = (u && u.data) || {};
    const now = Date.now();
    const all = (p && p.data) || [];
    const packs = all
        .filter(x => !x.refunded && x.used < x.credits && (!x.expires_at || new Date(x.expires_at).getTime() > now))
        .map(x => ({ kind: x.kind, left: x.credits - x.used, expires: x.expires_at }));
    return {
        monthUsed: row.ai_month_key === key ? (row.ai_month_used || 0) : 0,
        foodUsed: row.food_month_key === key ? (row.food_month_used || 0) : 0,
        packs,
        // כבר נקנתה חבילה בעבר (גם אם נגמרה או פגה) - התנאי לחבילה הגדולה, כמו בשרת
        boughtPack: all.some(x => !x.refunded && /^topup_/.test(x.kind || '')),
    };
}

// ===== החלון: "נגמרו פעולות ה-AI" / "פעולות AI נוספות" =====
// נפתח מעל כל חלון אחר בלי לסגור אותו (לא openModal) - מה שהיה פתוח מחכה מתחת.
// mode: 'more' = מההגדרות (בלי "נגמרו"); 'auto' = מתוך הקלדה (שתייה) - לא נפתח שוב אם נסגר לפני פחות מדקה
let aiqClosedAt = 0;
function openAiTopupSheet(mode) {
    const modal = document.getElementById('modal-ai-topup');
    if (!modal) return;
    if (modal.classList.contains('open')) return;
    if (mode === 'auto' && Date.now() - aiqClosedAt < 60000) return;
    const plan = aiqPlan();
    const more = mode === 'more';
    const title = document.getElementById('aiq-title');
    if (title) title.textContent = more ? t('aiq_title_more') : plan.renews ? t('aiq_title_month') : t('aiq_title_out');
    const renew = document.getElementById('aiq-renews');
    if (renew) {
        const show = !more && plan.renews;
        renew.textContent = show ? t('aiq_renews').replace('{date}', aiqDay(aiqRenewDate())) : '';
        renew.classList.toggle('hidden', !show);
    }
    modal.querySelectorAll('[data-aiq-num]').forEach(el => { el.textContent = '+' + aiqNum(el.dataset.aiqNum); });
    const big = document.getElementById('aiq-big');
    if (big) big.classList.add('hidden');
    modal.classList.add('open');
    const wrapper = document.querySelector('.phone-wrapper');
    if (wrapper) wrapper.classList.add('modal-open');
    requestAnimationFrame(() => aiqFit(modal));
    // החבילה הגדולה: רק כשהפעולות נגמרו (לא מההגדרות), למי שכבר קנה חבילה בעבר - או שיש לו פרימיום או NOT10 Nourish+
    // (בקשתה 2026-12-13: "כן למה לא בעצם"; אותו תנאי בשרת, create-checkout-session)
    if (big && AIQ_5000_ON && !more) {
        const paidPlan = AIQ_5000_FOR_PAID && ((typeof isRealPremiumUser !== 'undefined' && !!isRealPremiumUser) || (typeof hasNewMe !== 'undefined' && !!hasNewMe));
        const show = () => { if (!modal.classList.contains('open')) return; big.classList.remove('hidden'); aiqFit(modal); };
        if (paidPlan) show();
        else aiqLoad().then(st => { if (st && st.boughtPack) show(); }).catch(() => {});
    }
}
function closeAiTopupSheet() {
    aiqClosedAt = Date.now();
    if (typeof closeModal === 'function') closeModal('modal-ai-topup');
}
// שני הכרטיסים זה לצד זה; רק אם בשפה מסוימת משהו לא נכנס (מסך צר) - אחד מתחת לשני
function aiqFit(modal) {
    const cards = modal.querySelector('.aiq-cards');
    if (!cards) return;
    cards.classList.remove('aiq-stack');
    const over = [...cards.querySelectorAll('.aiq-card > *')].some(el => el.scrollWidth > el.clientWidth + 1);
    cards.classList.toggle('aiq-stack', over);
}

// קנייה: checkout אמיתי של Lemon Squeezy (create-checkout-session, tier ai_100 / ai_1000 / ai_5000).
// הפעולות נכנסות לחשבון רק אחרי תשלום אמיתי, דרך lemonsqueezy-webhook
async function buyAiPack(tier, btn) {
    if (typeof supabaseClient === 'undefined' || !supabaseClient || !currentUserId) { showAppToast(t('error_not_connected'), 'error'); return; }
    const original = btn ? btn.textContent : null;
    if (btn) { btn.disabled = true; btn.textContent = t('food_ai_estimating'); }
    try {
        const { data: sessionData } = await supabaseClient.auth.getSession();
        const token = sessionData && sessionData.session ? sessionData.session.access_token : null;
        if (!token) { showAppToast(t('error_not_connected'), 'error'); return; }
        const res = await fetch(`${SUPABASE_URL}/functions/v1/create-checkout-session`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ tier }),
        });
        const result = await res.json().catch(() => ({}));
        if (!res.ok || !result.url) { showAppToast(t('settings_billing_error_toast'), 'error'); return; }
        window.location.href = result.url;
    } catch (e) {
        showAppToast(t('settings_billing_error_toast'), 'error');
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = original; }
    }
}

// חזרה מהקנייה. הפעולות נוספות כשהתשלום מאושר (webhook) - לפעמים כמה שניות אחרי החזרה, אז הכרטיס מתרענן שוב
function handleAiCheckoutReturn() {
    showAppToast(t('aiq_bought_toast'), 'success', 4500);
    [4000, 15000].forEach(ms => setTimeout(() => { renderAiActionsCard(); }, ms));
}

// ===== הגדרות > חשבון: "פעולות AI" =====
async function renderAiActionsCard() {
    const box = document.getElementById('settings-ai-actions');
    const body = document.getElementById('settings-ai-actions-body');
    if (!box || !body) return;
    const plan = aiqPlan();
    let st = null;
    try { st = await aiqLoad(); } catch (e) { st = null; }
    const packs = st ? st.packs : [];
    const show = plan.monthly > 0 || plan.food > 0 || packs.length > 0;
    box.classList.toggle('hidden', !show);
    body.textContent = '';
    if (!show) return;
    const renewLine = t('aiq_renews').replace('{date}', aiqDay(aiqRenewDate()));
    let renewShown = false;
    const addRow = (name, value, sub) => {
        const row = document.createElement('div');
        row.className = 'aiq-row';
        const n = document.createElement('span');
        n.className = 'aiq-row-name';
        n.textContent = name;
        const v = document.createElement('span');
        v.className = 'aiq-row-val';
        v.textContent = value;
        row.append(n, v);
        if (sub) {
            const s = document.createElement('span');
            s.className = 'aiq-row-sub';
            s.textContent = sub;
            row.append(s);
        }
        body.append(row);
    };
    const leftOf = (used, total) => t('aiq_left_of').replace('{left}', aiqNum(Math.max(0, total - used))).replace('{total}', aiqNum(total));
    if (plan.monthly > 0) {
        addRow(t('aiq_row_month'), leftOf(st ? st.monthUsed : 0, plan.monthly), renewLine);
        renewShown = true;
    }
    if (plan.food > 0) {
        addRow(t('aiq_row_food'), leftOf(st ? st.foodUsed : 0, plan.food), renewShown ? '' : renewLine);
    }
    packs.forEach(pk => {
        // "+100" נשאר "+100" גם בשפות מימין לשמאל (בידוד LTR), ו-"+" של Nourish+ לא קופץ לצד השני
        const name = pk.kind === 'nourish_onetime' ? '⁦NOT10 Nourish+⁩'
            : t('aiq_pack_name').replace('{n}', '⁦+' + aiqNum(AIQ_PACK_SIZE[pk.kind] || 100) + '⁩');
        const sub = pk.expires ? t('aiq_valid_until').replace('{date}', aiqFullDate(new Date(pk.expires))) : t('aiq_no_expiry');
        addRow(name, t('aiq_left').replace('{left}', aiqNum(pk.left)), sub);
    });
}
