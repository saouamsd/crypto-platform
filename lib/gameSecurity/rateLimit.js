import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

function assertEnv() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");
  }
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL");
  }
}
assertEnv();

function nowIso() {
  return new Date().toISOString();
}

export async function getLatestGameStart({ userId, gameType }) {
  // gameType: "crash" | "wheel"
  // Returns latest started_at for that user and game type.
  if (gameType === "crash") {
    const { data, error } = await supabaseAdmin
      .from("crash_games")
      .select("started_at,status")
      .eq("user_id", userId)
      .order("started_at", { ascending: false })
      .limit(1);
    if (error) throw error;
    return data && data[0] ? data[0] : null;
  }
  if (gameType === "wheel") {
    const { data, error } = await supabaseAdmin
      .from("wheel_games")
      .select("started_at,status")
      .eq("user_id", userId)
      .order("started_at", { ascending: false })
      .limit(1);
    if (error) throw error;
    return data && data[0] ? data[0] : null;
  }
  throw new Error("Unknown gameType");
}

export async function enforceCooldownOrThrow({ userId, gameType, cooldownSeconds, actionLabel }) {
  const latest = await getLatestGameStart({ userId, gameType });
  if (!latest || !latest.started_at) return;

  // If last game was started recently, block.
  const startedAt = new Date(latest.started_at).getTime();
  const ageSeconds = (Date.now() - startedAt) / 1000;
  if (ageSeconds < cooldownSeconds) {
    const err = new Error(`${actionLabel} cooldown active`);
    err.status = 429;
    throw err;
  }
}

export async function enforceCrashCadenceOrThrow({ userId, minSecondsBetweenGames }) {
  // Stronger than cooldownSeconds: ensures crash start can't be spammed.
  return enforceCooldownOrThrow({
    userId,
    gameType: "crash",
    cooldownSeconds: minSecondsBetweenGames,
    actionLabel: "Crash"
  });
}

export function newSessionToken() {
  // Opaque, unpredictable token.
  return crypto.randomBytes(24).toString("base64url");
}

export function getActionForLogs(gameAction) {
  // for security_logs.action
  if (gameAction === "crash_start") return "crash_start";
  if (gameAction === "crash_cashout") return "crash_cashout";
  if (gameAction === "wheel_spin") return "wheel_spin";
  return "unknown";
}

export async function insertSecurityLog({ userId, ip, fingerprint, action, blocked, reason }) {
  // Best-effort; should not block gameplay if it fails.
  try {
    await supabaseAdmin.from("security_logs").insert({
      user_id: userId || null,
      ip: ip || "unknown",
      fingerprint: fingerprint || null,
      action: action || "unknown",
      blocked: blocked ? true : false,
      reason: reason || null
    });
  } catch (_) {}
}



