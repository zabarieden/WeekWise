// Supabase Edge Function: redeem-promo  (2026-12-18)
//
// The "I have a code" field on the Premium page. Two kinds of codes (table promo_codes, server-only):
//  * premium_free - a gift: Premium for N months + a pack of AI actions that ends with it. Everything is written in
//                   one DB transaction by redeem_promo_free (once per account, max uses, locks the code row).
//  * premium_half - a discount on the paid plans: nothing is written here, the app keeps the code and sends it with
//                   the checkout (create-checkout-session passes the Lemon Squeezy discount code).
// Returns { ok, kind, until?, ai?, months?, percent? } or { error: bad_code | already_used | used_up | already_premium | half_used }.

import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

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

// "not10 gift" / "NOT10-GIFT" -> "NOT10GIFT"
export function normalizeCode(raw: unknown): string {
    return String(raw ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 24);
}

// a paid Premium subscription ever started (the Lemon Squeezy webhook writes its status; the gift code writes promo / promo_ended)
function paidBefore(status: string | null | undefined): boolean {
    return !!status && status !== "promo" && status !== "promo_ended";
}

Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS_HEADERS });
    if (req.method !== "POST") return jsonResponse({ error: "method_not_allowed" }, 405);

    try {
        const jwt = (req.headers.get("Authorization") || "").replace("Bearer ", "");
        const { data: userData, error: userError } = await supabase.auth.getUser(jwt);
        if (userError || !userData?.user) return jsonResponse({ error: "unauthorized" }, 401);
        const userId = userData.user.id;

        const body = await req.json().catch(() => ({}));
        const code = normalizeCode(body?.code);
        if (code.length < 4) return jsonResponse({ error: "bad_code" });

        const { data: row, error } = await supabase.from("promo_codes")
            .select("code, kind, months, active, expires_at").eq("code", code).maybeSingle();
        if (error) return jsonResponse({ error: "server_error" }, 500);
        if (!row || !row.active || (row.expires_at && new Date(row.expires_at) <= new Date())) {
            return jsonResponse({ error: "bad_code" });
        }

        if (row.kind === "premium_half") {
            const { data: plan } = await supabase.from("user_premium")
                .select("is_premium, tier, subscription_status").eq("user_id", userId).maybeSingle();
            if (plan?.is_premium && plan?.tier !== "promo") return jsonResponse({ error: "already_premium" });
            // once per person (her question 2026-12-19: "they could use it every 3 months?"): only for someone who never had a
            // paid Premium - cancelling and subscribing again does not bring the half price back. The gift Premium doesn't count
            if (paidBefore(plan?.subscription_status)) return jsonResponse({ error: "half_used" });
            return jsonResponse({ ok: true, kind: "premium_half", code, percent: 50, months: row.months });
        }

        const { data: result, error: rpcError } = await supabase.rpc("redeem_promo_free", { p_user: userId, p_code: code });
        if (rpcError) return jsonResponse({ error: "server_error" }, 500);
        if (result?.error) return jsonResponse({ error: result.error });
        return jsonResponse({ ok: true, kind: "premium_free", until: result.until, ai: result.ai, months: result.months });
    } catch (_err) {
        return jsonResponse({ error: "server_error" }, 500);
    }
});
