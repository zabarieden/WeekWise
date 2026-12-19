// One monthly AI allowance for every AI tool (her decision 2026-12-08) - see supabase/sql/2026-12-08_ai_allowance.sql.
//
//   Premium / NOT10 Nourish+ monthly ... 100 AI actions a month, renewing on the 1st (UTC), no carry-over
//   Food & drink logged by text ........ its own 300 a month (600 with NOT10 Nourish+), then the regular actions
//   NOT10 Nourish+ one-time payment ..... no monthly 100 - its 2,000 actions that never expire (a pack, granted by the
//                                         Lemon Squeezy webhook), + the food pool
//   Bought actions (+100 / +1,000) ...... used after the monthly ones, the pack that expires first goes first
//   Free accounts ....................... unchanged: 5 free tries per feature (each function's own *_lifetime_used),
//                                         then bought actions if they have any, otherwise the Premium window
//   The 7-day free trial (her decision 2026-12-19, "20 פעולות AI") ... the first 7 days of a new account: after the 5 free
//                                         tries of a tool, 20 more AI actions for all the tools together - counted under
//                                         the key "trial", so they never renew and a new month doesn't bring them back
//
// The flow in every AI function:
//   const plan = await aiPlanFor(supabase, userId, isDev);
//   const gate = await aiGate(supabase, userId, plan, "ai", freeUsed, FREE_LIMIT);   // before the AI call
//   if (!gate.ok) return jsonResponse(gate.body, 402);
//   ... the AI call ...
//   if (gate.freeTry) <count the free try as before> else await aiSpend(supabase, userId, plan, "ai");   // after success
//
// One tap = one action. Only a successful AI answer is counted (a failure or "nothing found" costs nothing).
// If the counter itself fails (the database is unreachable), the call goes through - a person is never blocked because
// of the counter, same rule as _shared/rate-limit.ts.

export const AI_MONTHLY_ACTIONS = 100;
export const AI_FOOD_MONTHLY_PREMIUM = 300;
export const AI_FOOD_MONTHLY_NOURISH = 600;
// The developer's own account tests every AI tool all the time - a bigger monthly allowance so testing never stops
export const AI_DEV_MONTHLY_ACTIONS = 1000;
// the free trial: same 7 days as FREE_TRIAL_DAYS in the app (from the account's creation)
export const AI_TRIAL_ACTIONS = 20;
export const AI_TRIAL_DAYS = 7;

export type AiPool = "ai" | "food";

export interface AiPlan {
    premium: boolean;   // Premium features are open (Premium, NOT10 Nourish+ or the developer)
    monthly: number;    // monthly AI actions (0 = none) - in the free trial: the trial's 20
    food: number;       // monthly food-logging pool (0 = none)
    renews: boolean;    // the plan has actions that renew every month
    key?: string;       // the counter's key instead of the month ("trial")
}

export interface AiGate {
    ok: boolean;
    freeTry: boolean;   // this call uses one of the 5 free tries (the function counts it itself, as before)
    body?: Record<string, unknown>;
}

// "2026-12" in UTC - the same key for every function, every server and the app
export function aiMonthKey(d = new Date()): string {
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

// deno-lint-ignore no-explicit-any
export async function aiPlanFor(supabase: any, userId: string, isDev: boolean): Promise<AiPlan> {
    // deno-lint-ignore no-explicit-any
    let row: any = null;
    try {
        const { data } = await supabase.from("user_premium").select("is_premium, new_me_purchased, new_me_plan").eq("user_id", userId).maybeSingle();
        row = data;
    } catch { /* no row = a free account */ }
    const sub = !!row?.is_premium;
    const nourish = !!row?.new_me_purchased;
    const nourishOneTime = nourish && row?.new_me_plan === "lifetime";
    const premium = isDev || sub || nourish;
    const monthly = isDev ? AI_DEV_MONTHLY_ACTIONS : (sub || (nourish && !nourishOneTime)) ? AI_MONTHLY_ACTIONS : 0;
    const food = (isDev || nourish) ? AI_FOOD_MONTHLY_NOURISH : premium ? AI_FOOD_MONTHLY_PREMIUM : 0;
    if (!premium) {
        // a free account in its first 7 days = the free trial: 20 actions after the free tries (only free accounts pay for
        // this one extra lookup, and if it fails they simply get the free tries as before)
        try {
            const { data } = await supabase.auth.admin.getUserById(userId);
            const created = data?.user?.created_at ? new Date(data.user.created_at).getTime() : 0;
            if (created && Date.now() - created < AI_TRIAL_DAYS * 86400000) {
                return { premium: false, monthly: AI_TRIAL_ACTIONS, food: 0, renews: false, key: "trial" };
            }
        } catch { /* no trial */ }
    }
    return { premium, monthly, food, renews: monthly > 0 };
}

function poolLimits(plan: AiPlan, pool: AiPool) {
    return { p_month_key: plan.key || aiMonthKey(), p_ai_limit: plan.monthly, p_food_limit: pool === "food" ? plan.food : 0 };
}

// Before the AI call: a free try, or an action left in the allowance / bought packs. Reads only.
// deno-lint-ignore no-explicit-any
export async function aiGate(supabase: any, userId: string, plan: AiPlan, pool: AiPool, freeUsed: number, freeLimit: number): Promise<AiGate> {
    if (!plan.premium && freeUsed < freeLimit) return { ok: true, freeTry: true };
    try {
        const { data, error } = await supabase.rpc("ai_allowance_status", { p_user: userId, ...poolLimits(plan, pool) });
        if (error || !data) return { ok: true, freeTry: false };
        if (Number(data.left) > 0) return { ok: true, freeTry: false };
        if (!plan.premium) {
            return { ok: false, freeTry: false, body: { error: "limit_reached", scope: "free_lifetime", used: freeUsed, limit: freeLimit } };
        }
        return {
            ok: false,
            freeTry: false,
            body: { error: "limit_reached", scope: "premium_monthly", pool, used: Number(data.month_used) || 0, limit: plan.monthly, renews: plan.renews },
        };
    } catch {
        return { ok: true, freeTry: false };
    }
}

// After a successful AI answer: spend one action (food pool -> monthly -> the pack that expires first)
// deno-lint-ignore no-explicit-any
export async function aiSpend(supabase: any, userId: string, plan: AiPlan, pool: AiPool): Promise<void> {
    try {
        await supabase.rpc("ai_allowance_spend", { p_user: userId, ...poolLimits(plan, pool) });
    } catch { /* counted on a best-effort basis - never fail an answer the person already got */ }
}
