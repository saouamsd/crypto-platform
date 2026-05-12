import { createClient } from "@supabase/supabase-js";

let cached = { maintenance: null, fetchedAtMs: 0 };
const CACHE_TTL_MS = 2000; // keep maintenance reads cheap and fast

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url) throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL");
  if (!serviceRoleKey) throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");

  return createClient(url, serviceRoleKey);
}

export async function isMaintenanceMode() {
  const now = Date.now();
  if (cached.maintenance !== null && now - cached.fetchedAtMs < CACHE_TTL_MS) {
    return cached.maintenance;
  }

  const supabaseAdmin = getSupabaseAdmin();
  const { data, error } = await supabaseAdmin
    .from("system_settings")
    .select("value")
    .eq("key", "maintenance")
    .maybeSingle();

  if (error) {
    // fail-open would be dangerous; fail-closed blocks gameplay/withdraw during outages
    throw new Error(`maintenance lookup failed: ${error.message}`);
  }

  const value = data?.value;
  const maintenance = String(value).toLowerCase() === "true";

  cached = { maintenance, fetchedAtMs: now };
  return maintenance;
}

