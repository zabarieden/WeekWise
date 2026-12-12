// Supabase Edge Function: lemonsqueezy-webhook
//
// Receives subscription lifecycle events from Lemon Squeezy and updates
// user_premium accordingly. This is THE function that turns a real payment
// into is_premium=true - no other part of the app does this. It also turns a
// paid order for a pack of AI actions (and the NOT10 Nourish+ one-time
// purchase) into a row in ai_credit_packs (since 2026-12-08). Deployed with
// --no-verify-jwt since Lemon Squeezy never sends a Supabase auth JWT (see
// DEPLOY.md).
//
// Deploy this via the Supabase CLI - see DEPLOY.md in this folder.

import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
// .trim() on every secret: a value pasted in the Supabase dashboard often carries a trailing newline,
// which would break the signature check (and an Authorization header)
const LEMONSQUEEZY_WEBHOOK_SECRET = (Deno.env.get("LEMONSQUEEZY_WEBHOOK_SECRET") ?? "").trim();
const LEMONSQUEEZY_VARIANT_ID_MONTHLY = (Deno.env.get("LEMONSQUEEZY_VARIANT_ID_MONTHLY") ?? "").trim();
const LEMONSQUEEZY_VARIANT_ID_SEMIANNUAL = (Deno.env.get("LEMONSQUEEZY_VARIANT_ID_SEMIANNUAL") ?? "").trim();
// Premium yearly (since 2026-11-07). Without its own variant, the old semi-annual variant (edited in place
// in Lemon Squeezy to bill yearly) counts as yearly
const LEMONSQUEEZY_VARIANT_ID_YEARLY = (Deno.env.get("LEMONSQUEEZY_VARIANT_ID_YEARLY") ?? "").trim();
const LEMONSQUEEZY_VARIANT_ID_NEW_ME = (Deno.env.get("LEMONSQUEEZY_VARIANT_ID_NEW_ME") ?? "").trim();
// New Me has two plans: lifetime (one-time order, LEMONSQUEEZY_VARIANT_ID_NEW_ME) and
// monthly (a subscription, this variant). Neither ever touches is_premium/tier.
const LEMONSQUEEZY_VARIANT_ID_NEW_ME_MONTHLY = (Deno.env.get("LEMONSQUEEZY_VARIANT_ID_NEW_ME_MONTHLY") ?? "").trim();
// 🤖 AI action packs (2026-12-08): one-time orders - +100 actions valid 12 months, +1,000 valid 24 months,
// and since 2026-12-12 +5,000 valid 24 months (only from the second purchase - checked in create-checkout-session)
const LEMONSQUEEZY_VARIANT_ID_AI_TOPUP = (Deno.env.get("LEMONSQUEEZY_VARIANT_ID_AI_TOPUP") ?? "").trim();
const LEMONSQUEEZY_VARIANT_ID_AI_TOPUP_1000 = (Deno.env.get("LEMONSQUEEZY_VARIANT_ID_AI_TOPUP_1000") ?? "").trim();
const LEMONSQUEEZY_VARIANT_ID_AI_TOPUP_5000 = (Deno.env.get("LEMONSQUEEZY_VARIANT_ID_AI_TOPUP_5000") ?? "").trim();
const LEMONSQUEEZY_API_KEY = (Deno.env.get("LEMONSQUEEZY_API_KEY") ?? "").trim();

// The NOT10 Nourish+ one-time purchase comes with 2,000 AI actions that never expire
// (instead of the monthly 100 the subscriptions get - see _shared/ai-allowance.ts)
const NOURISH_ONETIME_AI_ACTIONS = 2000;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// Same rule as Premium below: "cancelled" keeps access until the paid period ends
// ("expired"), past_due gets the retry grace period
const ACCESS_STATUSES = ["active", "on_trial", "past_due", "cancelled"];

function isNewMeMonthly(variantId: string, productName: string): boolean {
    if (LEMONSQUEEZY_VARIANT_ID_NEW_ME_MONTHLY && variantId === LEMONSQUEEZY_VARIANT_ID_NEW_ME_MONTHLY) return true;
    // fallback for the first minutes after a new product is created, before the secret is set
    // (the product is now called "NOT10 Nourish+", the old name "New Me" is still recognised)
    return !LEMONSQUEEZY_VARIANT_ID_NEW_ME_MONTHLY && /new\s*me|nourish/i.test(productName || "");
}

async function newMeRow(userId: string) {
    const { data } = await supabase.from("user_premium")
        .select("new_me_plan, new_me_subscription_id, new_me_subscription_status")
        .eq("user_id", userId).maybeSingle();
    return data || {};
}

// Buying lifetime while a monthly New Me subscription runs: cancel the monthly so it isn't
// charged again (Lemon Squeezy keeps it until the end of the paid period, then "expired")
async function cancelNewMeMonthly(subscriptionId: string) {
    if (!LEMONSQUEEZY_API_KEY || !subscriptionId) return;
    try {
        await fetch(`https://api.lemonsqueezy.com/v1/subscriptions/${subscriptionId}`, {
            method: "DELETE",
            headers: { "Accept": "application/vnd.api+json", "Authorization": `Bearer ${LEMONSQUEEZY_API_KEY}` },
        });
    } catch { /* best effort - the user can still cancel from the portal */ }
}

// Lemon Squeezy signs the raw request body with the webhook signing secret
// (HMAC-SHA256, hex digest) and sends it in X-Signature. Must hash the RAW
// body (before JSON.parse), and compare in constant time to avoid a timing
// side-channel on the comparison itself.
async function verifySignature(rawBody: string, signature: string): Promise<boolean> {
    // Without the secret anyone could sign with an empty key and fake an upgrade - refuse everything instead
    if (!signature || !LEMONSQUEEZY_WEBHOOK_SECRET) return false;
    const key = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(LEMONSQUEEZY_WEBHOOK_SECRET),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"],
    );
    const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(rawBody));
    const hex = Array.from(new Uint8Array(mac)).map((b) => b.toString(16).padStart(2, "0")).join("");
    if (hex.length !== signature.length) return false;
    let diff = 0;
    for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ signature.charCodeAt(i);
    return diff === 0;
}

function aiPackForVariant(variantId: string): { kind: string; credits: number; months: number } | null {
    if (!variantId) return null;
    if (LEMONSQUEEZY_VARIANT_ID_AI_TOPUP && variantId === LEMONSQUEEZY_VARIANT_ID_AI_TOPUP) return { kind: "topup_100", credits: 100, months: 12 };
    if (LEMONSQUEEZY_VARIANT_ID_AI_TOPUP_1000 && variantId === LEMONSQUEEZY_VARIANT_ID_AI_TOPUP_1000) return { kind: "topup_1000", credits: 1000, months: 24 };
    if (LEMONSQUEEZY_VARIANT_ID_AI_TOPUP_5000 && variantId === LEMONSQUEEZY_VARIANT_ID_AI_TOPUP_5000) return { kind: "topup_5000", credits: 5000, months: 24 };
    return null;
}

// One row per order (order_id is unique), so a resent webhook never adds the actions twice.
// expires_at null = never expires. Returns false when the row couldn't be saved
async function addAiPack(userId: string, orderId: string, kind: string, credits: number, expiresAt: string | null): Promise<boolean> {
    const { error } = await supabase.from("ai_credit_packs").upsert(
        { user_id: userId, kind, credits, used: 0, expires_at: expiresAt, order_id: orderId },
        { onConflict: "order_id", ignoreDuplicates: true },
    );
    return !error;
}

// A full refund takes the pack's remaining actions away (a partial refund keeps it)
async function refundAiPack(orderId: string) {
    await supabase.from("ai_credit_packs").update({ refunded: true }).eq("order_id", orderId);
}

function tierFromVariantId(variantId: string): string | null {
    if (!variantId) return null;
    if (variantId === LEMONSQUEEZY_VARIANT_ID_MONTHLY) return "monthly";
    if (variantId === LEMONSQUEEZY_VARIANT_ID_YEARLY || variantId === LEMONSQUEEZY_VARIANT_ID_SEMIANNUAL) return "yearly";
    return null;
}

Deno.serve(async (req) => {
    if (req.method !== "POST") return new Response("method_not_allowed", { status: 405 });

    const rawBody = await req.text();
    const signature = req.headers.get("X-Signature") || "";
    if (!(await verifySignature(rawBody, signature))) {
        return new Response(JSON.stringify({ error: "invalid_signature" }), { status: 401 });
    }

    let payload: any;
    try {
        payload = JSON.parse(rawBody);
    } catch {
        return new Response(JSON.stringify({ error: "invalid_json" }), { status: 400 });
    }

    // דה-דופליקציה: Lemon Squeezy יכולה לשלוח את אותו אירוע יותר מפעם אחת
    // (retry אחרי timeout, resend ידני מהדשבורד). אין X-Event-Id רשמי בתיעוד,
    // אז בונים מזהה יציב מ-event_name+id של האובייקט - אותו אירוע תמיד ייתן
    // אותו מזהה, גם אם נשלח שוב. אם ה-insert נכשל (מפתח כבר קיים) - כבר טופל
    const eventId = `${payload?.meta?.event_name || "unknown"}:${payload?.data?.id || "unknown"}:${payload?.meta?.custom_data?.supabase_user_id || ""}:${payload?.data?.attributes?.updated_at || payload?.data?.attributes?.status || ""}`;
    const { error: dedupError } = await supabase.from("lemonsqueezy_webhook_events").insert({ event_id: eventId });
    if (dedupError) {
        return new Response(JSON.stringify({ received: true, deduped: true }), { status: 200 });
    }

    const eventName: string = payload?.meta?.event_name || "";

    // New Me lifetime = a ONE-TIME purchase (an order). Only ever touches the new_me_*
    // columns - never is_premium/tier. The first payment of the monthly plan also arrives
    // as an order - ignored here, the subscription events below handle it
    if (eventName === "order_created" || eventName === "order_refunded") {
        const orderAttrs = payload?.data?.attributes || {};
        const orderUserId = payload?.meta?.custom_data?.supabase_user_id;
        const variantId = String(orderAttrs?.first_order_item?.variant_id ?? "");
        const orderId = String(payload?.data?.id ?? "");

        // 🤖 a pack of AI actions (+100 / +1,000)
        const pack = aiPackForVariant(variantId);
        if (pack && orderUserId && orderId) {
            if (eventName === "order_created" && orderAttrs.status === "paid") {
                const qty = Math.max(1, Math.min(20, Math.round(Number(orderAttrs?.first_order_item?.quantity) || 1)));
                const from = new Date(orderAttrs.created_at || Date.now());
                const expires = new Date(isNaN(from.getTime()) ? Date.now() : from.getTime());
                expires.setUTCMonth(expires.getUTCMonth() + pack.months);
                if (!(await addAiPack(orderUserId, orderId, pack.kind, pack.credits * qty, expires.toISOString()))) {
                    // not saved: forget this event so Lemon Squeezy's retry is processed again (a paid pack must never get lost)
                    await supabase.from("lemonsqueezy_webhook_events").delete().eq("event_id", eventId);
                    return new Response(JSON.stringify({ error: "pack_not_saved" }), { status: 500 });
                }
                return new Response(JSON.stringify({ received: true, ai_pack: pack.kind }), { status: 200 });
            }
            if (eventName === "order_refunded" && orderAttrs.status === "refunded") await refundAiPack(orderId);
            return new Response(JSON.stringify({ received: true, ai_pack_refund: orderAttrs.status === "refunded" }), { status: 200 });
        }

        if (!orderUserId || !LEMONSQUEEZY_VARIANT_ID_NEW_ME || variantId !== LEMONSQUEEZY_VARIANT_ID_NEW_ME) {
            return new Response(JSON.stringify({ received: true, ignored: true }), { status: 200 });
        }
        const row: any = await newMeRow(orderUserId);
        const monthlyRunning = ACCESS_STATUSES.includes(row.new_me_subscription_status || "");
        if (eventName === "order_created" && orderAttrs.status === "paid") {
            await supabase.from("user_premium").upsert(
                { user_id: orderUserId, new_me_purchased: true, new_me_order_id: orderId, new_me_plan: "lifetime" },
                { onConflict: "user_id" },
            );
            // 🤖 the one-time purchase includes 2,000 AI actions that never expire
            if (!(await addAiPack(orderUserId, orderId, "nourish_onetime", NOURISH_ONETIME_AI_ACTIONS, null))) {
                await supabase.from("lemonsqueezy_webhook_events").delete().eq("event_id", eventId);
                return new Response(JSON.stringify({ error: "pack_not_saved" }), { status: 500 });
            }
            if (monthlyRunning && row.new_me_subscription_status !== "cancelled") await cancelNewMeMonthly(row.new_me_subscription_id);
            return new Response(JSON.stringify({ received: true, new_me: true }), { status: 200 });
        }
        // refund (or an unpaid order): back to the monthly plan if one still runs, otherwise no access.
        // A full refund also takes away the 2,000 actions that came with it
        if (eventName === "order_refunded" && orderAttrs.status === "refunded") await refundAiPack(orderId);
        await supabase.from("user_premium").upsert(
            { user_id: orderUserId, new_me_purchased: monthlyRunning, new_me_order_id: orderId, new_me_plan: monthlyRunning ? "monthly" : null },
            { onConflict: "user_id" },
        );
        return new Response(JSON.stringify({ received: true, new_me: monthlyRunning }), { status: 200 });
    }

    // subscription_payment_* events carry an invoice (data.type "subscription-invoices"),
    // not the subscription - its status is "paid"/"void", which must never be read as a
    // subscription status. subscription_updated is sent on every renewal anyway
    if (!eventName.startsWith("subscription_") || payload?.data?.type !== "subscriptions") {
        return new Response(JSON.stringify({ received: true, ignored: true }), { status: 200 });
    }

    const attrs = payload?.data?.attributes || {};
    const userId = payload?.meta?.custom_data?.supabase_user_id;
    if (!userId) {
        // לא אמור לקרות (custom_data נשלח בכל checkout - ר' create-checkout-session),
        // אבל אם כן - אין למי לעדכן, מדווחים "התקבל" בלי שגיאה כדי ש-LS לא ינסה שוב לשווא
        return new Response(JSON.stringify({ received: true, no_user_id: true }), { status: 200 });
    }

    // "cancelled" לא אומר "פג מיד" - זה אומר שהחיוב העתידי בוטל, אבל התקופה
    // ששולמה כבר ממשיכה עד "expired" בפועל (אותה התנהגות בדיוק כמו
    // cancel_at_period_end ב-Stripe). past_due מקבל תקופת חסד (ניסיונות חיוב
    // חוזרים) ולא נחסם מיד - רק unpaid (כל הניסיונות נכשלו) חוסם
    const status: string = attrs.status;
    const variantId = String(attrs.variant_id ?? "");

    // New Me monthly - its own columns; a lifetime purchase always keeps access
    if (isNewMeMonthly(variantId, attrs.product_name)) {
        const row: any = await newMeRow(userId);
        const lifetime = row.new_me_plan === "lifetime";
        const access = ACCESS_STATUSES.includes(status);
        await supabase.from("user_premium").upsert(
            {
                user_id: userId,
                new_me_purchased: lifetime || access,
                new_me_plan: lifetime ? "lifetime" : (access ? "monthly" : null),
                new_me_subscription_id: String(payload.data.id),
                new_me_subscription_status: status,
                new_me_renews_at: attrs.renews_at || null,
                new_me_ends_at: attrs.ends_at || null,
            },
            { onConflict: "user_id" },
        );
        return new Response(JSON.stringify({ received: true, new_me_monthly: access }), { status: 200 });
    }

    // Premium - only its own variants. Anything else (a product this webhook doesn't know)
    // must never switch Premium on or off
    const tier = tierFromVariantId(variantId);
    if (!tier) return new Response(JSON.stringify({ received: true, ignored: true, unknown_variant: variantId }), { status: 200 });
    const isPremium = ACCESS_STATUSES.includes(status);

    await supabase.from("user_premium").upsert(
        {
            user_id: userId,
            is_premium: isPremium,
            tier,
            stripe_customer_id: String(attrs.customer_id),
            stripe_subscription_id: String(payload.data.id),
            subscription_status: status,
        },
        { onConflict: "user_id" },
    );

    return new Response(JSON.stringify({ received: true }), { status: 200 });
});
