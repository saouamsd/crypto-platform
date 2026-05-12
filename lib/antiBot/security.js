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


function sha256Hex(input) {
  return crypto.createHash("sha256").update(String(input)).digest("hex");
}

export function getClientIp(req) {
  // x-forwarded-for can be a comma-separated list: client, proxy1, proxy2...
  const xff = req.headers?.get?.("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }

  // Next.js may expose ip on the request object in some runtimes.
  const direct = req.ip;
  if (typeof direct === "string" && direct.length > 0) return direct;

  return "unknown";
}

function safeUserAgent(ua) {
  if (!ua || typeof ua !== "string") return "";
  return ua.slice(0, 512);
}

export function getFingerprint(req, body = {}) {
  // Basic fingerprint: userAgent + screen resolution hash
  // Screen resolution can be provided by frontend (recommended keys: screen_w, screen_h)
  // If not provided, fingerprint still works from userAgent.
  const ua = safeUserAgent(req.headers?.get?.("user-agent") || "");

  const screenW = body?.screen_w ?? req.headers?.get?.("x-screen-w");
  const screenH = body?.screen_h ?? req.headers?.get?.("x-screen-h");

  const w = Number.isFinite(Number(screenW)) ? Number(screenW) : "";
  const h = Number.isFinite(Number(screenH)) ? Number(screenH) : "";

  return sha256Hex(`${ua}|${w}x${h}`);
}

function nowMinusMinutes(minutes) {
  return new Date(Date.now() - minutes * 60 * 1000).toISOString();
}

function nowMinusDays(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}


export async function logSecurityEvent({ user_id, ip, fingerprint, action, blocked, reason }) {
  // Insert best-effort; never block the user solely due to logging failure.
  try {
    await supabaseAdmin.from("security_logs").insert({
      user_id: user_id || null,
      ip,
      fingerprint: fingerprint || null,
      action,
      blocked: blocked ? true : false,
      reason: reason || null
    });
  } catch (_) {
    // swallow
  }
}

export async function getActionRateLimitCount({ ip, action, windowMinutes = 1 }) {
  const since = nowMinusMinutes(windowMinutes);

  // Supabase builder support varies; do a filtered count query.
  const { count, error } = await supabaseAdmin
    .from("security_logs")
    .select("id", { count: "exact", head: true })
    .eq("ip", ip)
    .eq("action", action)
    .eq("blocked", false)
    .gte("created_at", since);

  if (error) throw error;
  return count || 0;
}






export async function checkRateLimitOrThrow({ ip, action, max = 5, windowMinutes = 1 }) {
  const count = await getActionRateLimitCount({ ip, action, windowMinutes });
  if (count >= max) {
    const err = new Error("Rate limit exceeded");
    err.status = 429;
    throw err;
  }
}


export async function countDistinctUsersFromIp({ ip, sinceIso }) {
  // Determine how many distinct users have registered from this IP.
  // We rely on our own register logs.
  const { data, error } = await supabaseAdmin
    .from("security_logs")
    .select("user_id")
    .eq("ip", ip)
    .eq("action", "register")
    .eq("blocked", false)
    .gte("created_at", sinceIso);

  if (error) throw error;

  const set = new Set((data || []).map((r) => r.user_id).filter(Boolean));
  return set.size;
}

export async function detectRepeatedPattern({ ip, fingerprint, action, sinceIso, minEvents = 8 }) {
  // Basic repeated burst detection across same IP+fingerprint for the same action.
  // Uses logs (we insert after passing checks). This is defensive.
  let query = supabaseAdmin
    .from("security_logs")
    .select("id")
    .eq("ip", ip)
    .eq("fingerprint", fingerprint)
    .eq("action", action)
    .eq("blocked", false)
    .gte("created_at", sinceIso);

  const { data, error } = await query;
  if (error) throw error;
  const n = (data || []).length;
  return n >= minEvents;
}

export function validateUuid(maybeUuid) {
  if (!maybeUuid || typeof maybeUuid !== "string") return false;
  const s = maybeUuid.trim();
  return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(
    s
  );
}

export function isValidPositiveNumber(n, { min = 0 } = {}) {
  const num = Number(n);
  if (!Number.isFinite(num)) return false;
  if (num < min) return false;
  return true;
}

export function isProbablyValidAddress(address) {
  // Minimal server-side sanity. Your app may use different address formats.
  if (!address || typeof address !== "string") return false;
  const a = address.trim();
  // generic: must be long enough
  return a.length >= 8 && a.length <= 128;
}

export function getActionFromRequestPath(pathname) {
  if (!pathname) return "unknown";
  if (pathname.includes("faucet")) return "faucet";
  if (pathname.includes("register")) return "register";
  if (pathname.includes("withdraw")) return "withdraw";
  if (pathname.includes("ads")) return "ads_view";
  return "unknown";
}

