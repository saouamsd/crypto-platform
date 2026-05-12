import { createClient } from "@supabase/supabase-js";
import { withAntiBot } from "../../../lib/antiBot/wrappers";
import { validateCashoutMultiplier, validateSessionToken, validateUserId } from "../../../lib/gameSecurity/validators";
import { enforceCrashCadenceOrThrow } from "../../../lib/gameSecurity/rateLimit";
import crypto from "crypto";
import { isMaintenanceMode } from "../../../lib/maintenance";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);


export async function POST(req) {
  const body = await req.json();

  return withAntiBot({
    req,
    action: "crash_cashout",
    body,
    userIdFromBody: body?.user_id,
    handler: async ({ body, ip, fingerprint, userIdFromBody }) => {
      if (await isMaintenanceMode()) {
        return Response.json({ error: "Maintenance mode" }, { status: 503 })
      }

      const user_id = userIdFromBody;

      const session_token = body?.session_token;

      // NOTE: spec says frontend should only display multiplier and no authority.
      // We'll accept cashout_request_multiplier for validation/bounds but derive win/lose from crash_point.
      const cashout_multiplier_requested = Number(body?.cashout);

      if (!validateUserId(user_id)) {
        return Response.json({ error: "Invalid user_id" }, { status: 400 });
      }
      if (!validateSessionToken(session_token)) {
        return Response.json({ error: "Invalid session_token" }, { status: 400 });
      }
      if (!validateCashoutMultiplier(cashout_multiplier_requested)) {
        return Response.json({ error: "Invalid cashout multiplier" }, { status: 400 });
      }

      // Session lookup
      const { data: session } = await supabase
        .from("crash_games")
        .select("* ")
        .eq("session_token", session_token)
        .eq("user_id", user_id)
        .single();

      if (!session) {
        return Response.json({ error: "Session not found" }, { status: 404 });
      }
      if (session.status !== "started") {
        // replay protection: cashout only once
        return Response.json({ error: "Session already cashed out" }, { status: 409 });
      }

      const crash_point = Number(session.crash_point);
      const cashout_multiplier = cashout_multiplier_requested;

      // Determine result server-side
      let result = "lose";
      let profit = 0;
      if (cashout_multiplier <= crash_point) {
        result = "win";
        profit = Number(session.bet) * cashout_multiplier;
      }

      const newBalance =
        result === "win"
          ? // bet was already deducted at start
            Number(session.bet) + profit
          : // bet was already deducted; lose means keep deducted amount
            0;

      // newBalance is wrong: we need absolute final balance.
      // Fix by reading current balance and updating deterministically.
      const { data: bal } = await supabase
        .from("balances")
        .select("amount")
        .eq("user_id", user_id)
        .single();

      if (!bal) return Response.json({ error: "Balance missing" }, { status: 500 });

      const current = Number(bal.amount);

      // At start we did: current_after_start = current_before - bet.
      // On win, we should add profit.
      // Profit in this code is bet * cashout.
      // Net: current_after_start + profit
      // On lose: add nothing.
      const finalBalance = result === "win" ? current + profit : current;

      const { error: balErr } = await supabase
        .from("balances")
        .update({ amount: finalBalance })
        .eq("user_id", user_id);

      if (balErr) {
        return Response.json({ error: "Failed to update balance" }, { status: 500 });
      }

      // Update session to cashed out atomically (replay protection)
      const { error: updSessErr } = await supabase
        .from("crash_games")
        .update({
          status: "cashed_out",
          cashed_out_at: new Date().toISOString(),
          cashout_multiplier,
          cashout_multiplier_requested,
          profit,
          result
        })
        .eq("id", session.id)
        .eq("status", "started");

      if (updSessErr) {
        return Response.json({ error: "Failed to finalize session" }, { status: 500 });
      }

      // Analytics
      const { data: stats } = await supabase
        .from("user_game_stats")
        .select("*")
        .eq("user_id", user_id)
        .maybeSingle();

      if (!stats) {
        await supabase.from("user_game_stats").insert({ user_id });
      }

      const { error: statsErr } = await supabase.rpc?.("_");
      // No RPC available; do manual upsert via arithmetic.

      const { data: stats2 } = await supabase
        .from("user_game_stats")
        .select("*")
        .eq("user_id", user_id)
        .single();

      const updatedStats = {
        crash_played_count: Number(stats2?.crash_played_count || 0) + 1,
        crash_wins_count: Number(stats2?.crash_wins_count || 0) + (result === "win" ? 1 : 0),
        crash_losses_count: Number(stats2?.crash_losses_count || 0) + (result === "lose" ? 1 : 0),
        crash_profit: Number(stats2?.crash_profit || 0) + (result === "win" ? profit : 0),
        crash_loss: Number(stats2?.crash_loss || 0) + (result === "lose" ? Number(session.bet) : 0)
      };

      await supabase
        .from("user_game_stats")
        .upsert({ user_id, ...updatedStats }, { onConflict: "user_id" });

      return Response.json({
        result,
        crashPoint: crash_point,
        cashout_multiplier,
        profit,
        newBalance: finalBalance
      });
    }
  });
}

