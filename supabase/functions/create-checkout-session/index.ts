// Supabase Edge Function: create-checkout-session
//
// Creates a Lemon Squeezy Checkout for the logged-in user and returns its
// hosted URL, which the client redirects to directly. Runs server-side
// (service role) because it needs to read/write user_premium's billing
// columns, which the client no longer has write access to.
//
// Uses Lemon Squeezy (not Stripe) - Stripe does not support direct merchant
// accounts for businesses based in Israel, so this app uses Lemon Squeezy
// (a "Merchant of Record" that handles global tax/VAT compliance) instead.
// The DB columns are still named stripe_customer_id/stripe_subscription_id
// (added before this switch) - they now hold the Lemon Squeezy equivalents;
// renamed only in comments here, not in the schema, to avoid a second
// migration round-trip.
//
// Deploy this via the Supabase CLI - see DEPLOY.md in this folder.

import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const LEMONSQUEEZY_API_KEY = (Deno.env.get("LEMONSQUEEZY_API_KEY") ?? "").trim();
const LEMONSQUEEZY_STORE_ID = (Deno.env.get("LEMONSQUEEZY_STORE_ID") ?? "").trim();
const LEMONSQUEEZY_VARIANT_ID_MONTHLY = (Deno.env.get("LEMONSQUEEZY_VARIANT_ID_MONTHLY") ?? "").trim();
const LEMONSQUEEZY_VARIANT_ID_SEMIANNUAL = (Deno.env.get("LEMONSQUEEZY_VARIANT_ID_SEMIANNUAL") ?? "").trim();
// Premium yearly ($29.99, since 2026-11-07). If no separate yearly variant is set, the old
// semi-annual variant is used - it was edited in place in Lemon Squeezy to bill yearly
const LEMONSQUEEZY_VARIANT_ID_YEARLY = (Deno.env.get("LEMONSQUEEZY_VARIANT_ID_YEARLY") ?? "").trim() || LEMONSQUEEZY_VARIANT_ID_SEMIANNUAL;
const LEMONSQUEEZY_VARIANT_ID_NEW_ME = (Deno.env.get("LEMONSQUEEZY_VARIANT_ID_NEW_ME") ?? "").trim();
const LEMONSQUEEZY_VARIANT_ID_NEW_ME_MONTHLY = (Deno.env.get("LEMONSQUEEZY_VARIANT_ID_NEW_ME_MONTHLY") ?? "").trim();
// 🤖 AI action packs (2026-12-08): "ai_100" = +100 actions ($4.99, 12 months), "ai_1000" = +1,000 ($39.99, 24 months)
const LEMONSQUEEZY_VARIANT_ID_AI_TOPUP = (Deno.env.get("LEMONSQUEEZY_VARIANT_ID_AI_TOPUP") ?? "").trim();
const LEMONSQUEEZY_VARIANT_ID_AI_TOPUP_1000 = (Deno.env.get("LEMONSQUEEZY_VARIANT_ID_AI_TOPUP_1000") ?? "").trim();
// "ai_5000" = +5,000 actions ($169.99, 24 months, 2026-12-12) - for accounts that already bought a pack, or have Premium / Nourish+
const LEMONSQUEEZY_VARIANT_ID_AI_TOPUP_5000 = (Deno.env.get("LEMONSQUEEZY_VARIANT_ID_AI_TOPUP_5000") ?? "").trim();
const SITE_URL = Deno.env.get("SITE_URL")!;

const CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

function jsonResponse(body: unknown, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json", ...CORS_HEADERS },
    });
}

Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS_HEADERS });
    if (req.method !== "POST") return jsonResponse({ error: "method_not_allowed" }, 405);

    try {
        const authHeader = req.headers.get("Authorization") || "";
        const jwt = authHeader.replace("Bearer ", "");
        const { data: userData, error: userError } = await supabase.auth.getUser(jwt);
        if (userError || !userData?.user) return jsonResponse({ error: "unauthorized" }, 401);
        const userId = userData.user.id;
        const userEmail = userData.user.email ?? undefined;

        const body = await req.json().catch(() => ({}));
        const tier = body?.tier;
        // "semiannual" is still accepted from app versions cached before 2026-11-07 - it is now the yearly plan
        const TIERS = ["monthly", "yearly", "semiannual", "new_me", "new_me_monthly", "ai_100", "ai_1000", "ai_5000"];
        if (!TIERS.includes(tier)) {
            return jsonResponse({ error: "invalid_tier" }, 400);
        }
        // The big pack is offered from the second purchase: the account already bought a pack (+100 / +1,000 /
        // +5,000) that was not refunded, OR it has Premium or NOT10 Nourish+ (her decision 2026-12-13: "yes, why not")
        if (tier === "ai_5000") {
            const [packs, plan] = await Promise.all([
                supabase.from("ai_credit_packs")
                    .select("id", { count: "exact", head: true })
                    .eq("user_id", userId).eq("refunded", false).like("kind", "topup_%"),
                supabase.from("user_premium").select("is_premium, new_me_purchased").eq("user_id", userId).maybeSingle(),
            ]);
            if (packs.error) return jsonResponse({ error: "server_error" }, 500);
            const paidPlan = !!plan.data?.is_premium || !!plan.data?.new_me_purchased;
            if (!packs.count && !paidPlan) return jsonResponse({ error: "not_eligible" }, 403);
        }
        // "new_me" = the New Me program for life (one-time order), "new_me_monthly" = New Me
        // as a monthly subscription. Neither touches is_premium - see lemonsqueezy-webhook.
        // "ai_100" / "ai_1000" / "ai_5000" = a one-time pack of AI actions (the webhook adds it to ai_credit_packs)
        const variantId = tier === "monthly" ? LEMONSQUEEZY_VARIANT_ID_MONTHLY
            : tier === "yearly" || tier === "semiannual" ? LEMONSQUEEZY_VARIANT_ID_YEARLY
            : tier === "new_me_monthly" ? LEMONSQUEEZY_VARIANT_ID_NEW_ME_MONTHLY
            : tier === "ai_100" ? LEMONSQUEEZY_VARIANT_ID_AI_TOPUP
            : tier === "ai_1000" ? LEMONSQUEEZY_VARIANT_ID_AI_TOPUP_1000
            : tier === "ai_5000" ? LEMONSQUEEZY_VARIANT_ID_AI_TOPUP_5000
            : LEMONSQUEEZY_VARIANT_ID_NEW_ME;
        if (!variantId) return jsonResponse({ error: "not_configured" }, 503);
        // 🎟️ 50% promo code (2026-12-18): checked again here (never trust the app) and passed to Lemon Squeezy as the
        // discount code - only on the Premium plans. Lemon Squeezy applies it and keeps its own limits
        let discountCode: string | undefined;
        const promo = String(body?.promo ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 24);
        if (promo && (tier === "monthly" || tier === "yearly" || tier === "semiannual")) {
            const { data: pc } = await supabase.from("promo_codes")
                .select("kind, active, expires_at, ls_discount_code").eq("code", promo).maybeSingle();
            // once per person: never for someone who already had a paid Premium (same rule as redeem-promo)
            const { data: had } = await supabase.from("user_premium").select("subscription_status").eq("user_id", userId).maybeSingle();
            const paidBefore = !!had?.subscription_status && had.subscription_status !== "promo" && had.subscription_status !== "promo_ended";
            if (pc && pc.active && pc.kind === "premium_half" && pc.ls_discount_code && !paidBefore
                && !(pc.expires_at && new Date(pc.expires_at) <= new Date())) {
                discountCode = pc.ls_discount_code;
            }
        }
        const redirectParam = tier.startsWith("new_me") ? "newme_success" : tier.startsWith("ai_") ? "ai_success" : "success";

        // Lemon Squeezy Checkouts API - JSON:API shape. custom_data.supabase_user_id
        // is how the webhook resolves which user_premium row to update later
        // (see meta.custom_data in lemonsqueezy-webhook/index.ts)
        const response = await fetch("https://api.lemonsqueezy.com/v1/checkouts", {
            method: "POST",
            headers: {
                "Accept": "application/vnd.api+json",
                "Content-Type": "application/vnd.api+json",
                "Authorization": `Bearer ${LEMONSQUEEZY_API_KEY}`,
            },
            body: JSON.stringify({
                data: {
                    type: "checkouts",
                    attributes: {
                        checkout_data: {
                            email: userEmail,
                            custom: { supabase_user_id: userId },
                            ...(discountCode ? { discount_code: discountCode } : {}),
                        },
                        product_options: {
                            redirect_url: `${SITE_URL}/index.html?checkout=${redirectParam}`,
                        },
                        // the code box on the payment page shows only when the app sent a code it checked -
                        // so nobody can type NOT10HALF there by hand and skip the once-per-person rule
                        checkout_options: { discount: !!discountCode },
                    },
                    relationships: {
                        store: { data: { type: "stores", id: LEMONSQUEEZY_STORE_ID } },
                        variant: { data: { type: "variants", id: variantId } },
                    },
                },
            }),
        });

        if (!response.ok) {
            const detail = await response.text();
            return jsonResponse({ error: "lemonsqueezy_error", detail }, 502);
        }
        const result = await response.json();
        const checkoutUrl = result?.data?.attributes?.url;
        if (!checkoutUrl) return jsonResponse({ error: "no_checkout_url" }, 502);

        return jsonResponse({ url: checkoutUrl });
    } catch (err) {
        return jsonResponse({ error: "server_error", detail: String(err) }, 500);
    }
});
