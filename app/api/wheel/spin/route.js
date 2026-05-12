import { createClient } from "@supabase/supabase-js";
import { withAntiBot } from "../../../lib/antiBot/wrappers";
import { sampleWeighted } from "../../../lib/gameSecurity/random";
import { validateUserId } from "../../../lib/gameSecurity/validators";
import { enforceCooldownOrThrow, newSessionToken } from "../../../lib/gameSecurity/rateLimit";
import crypto from "crypto";
import { isMaintenanceMode } from "../../../lib/maintenance";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);


const rewardDistribution = [
  { value: 0.0, weight: 40 },
  { value: 0.1, weight: 25 },
  { value: 0.2, weight: 15 },
  { value: 0.5, weight: 10 },
  { value: 1.0, weight: 7 },
  { value: 2.0, weight: 2 },
  { value: 5.0, weight: 1 }
];

export async function POST(req) {
  const body = await req.json();

  return withAntiBot({
    req,
    action: "wheel_spin",
    body,
    userIdFromBody: body?.user_id,
    handler: async ({ userIdFromBody }) => {
      if (await isMaintenanceMode()) {
        return Response.json({ error: "Maintenance mode" }, { status: 503 })
      }

      const user_id = userIdFromBody;

      if (!validateUserId(user_id)) {
        return Response.json({ error: "Invalid user" }, { status: 400 });
      }

      // Wheel cooldown: 30s server-side
      await enforceCooldownOrThrow({
        userId: user_id,
        gameType: "wheel",
        cooldownSeconds: 30,
        actionLabel: "Wheel"
      });

      const reward = sampleWeighted(rewardDistribution);
      const session_token = newSessionToken();
      const result = reward > 0 ? "win" : "lose";

      // Update balance
      const { data: balance } = await supabase
        .from("balances")
        .select("amount")
        .eq("user_id", user_id)
        .single();

      const current = Number(balance?.amount || 0);
      const newBalance = current + Number(reward);

      await supabase
        .from("balances")
        .update({ amount: newBalance })
        .eq("user_id", user_id);

      // log spin
      await supabase.from("wheel_games").insert({
        user_id,
        reward,
        status: "completed",
        result,
        session_token
      });

      // analytics
      const { data: stats } = await supabase
        .from("user_game_stats")
        .select("*")
        .eq("user_id", user_id)
        .maybeSingle();

      if (!stats) {
        await supabase.from("user_game_stats").insert({ user_id });
      }

      const { data: stats2 } = await supabase
        .from("user_game_stats")
        .select("*")
        .eq("user_id", user_id)
        .single();

      const updatedStats = {
        wheel_spins_count: Number(stats2?.wheel_spins_count || 0) + 1,
        wheel_wins_count: Number(stats2?.wheel_wins_count || 0) + (result === "win" ? 1 : 0),
        wheel_losses_count: Number(stats2?.wheel_losses_count || 0) + (result === "lose" ? 1 : 0),
        wheel_profit: Number(stats2?.wheel_profit || 0) + (result === "win" ? Number(reward) : 0),
        wheel_loss: Number(stats2?.wheel_loss || 0) + (result === "lose" ? 0 : 0)
      };

      await supabase
        .from("user_game_stats")
        .upsert({ user_id, ...updatedStats }, { onConflict: "user_id" });

      return Response.json({ reward, newBalance, result });
    }
  });
}

