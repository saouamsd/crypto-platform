import { createClient } from "@supabase/supabase-js"

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

// generate crash point (random but controlled)
function generateCrashPoint() {
  const r = Math.random()
  if (r < 0.5) return (Math.random() * 2 + 1).toFixed(2)   // 1x - 3x
  if (r < 0.8) return (Math.random() * 5 + 2).toFixed(2)   // 2x - 7x
  return (Math.random() * 20 + 5).toFixed(2)              // 5x - 25x
}

export async function POST() {
  // Legacy endpoint kept for compatibility.
  // Crash has been upgraded to a secure 2-step flow:
  //   1) POST /api/crash/start (deduct bet + create server session)
  //   2) POST /api/crash/cashout (replay-protected payout)
  return Response.json(
    {
      error: "Crash endpoint upgraded. Use /api/crash/start then /api/crash/cashout."
    },
    { status: 410 }
  );
}

