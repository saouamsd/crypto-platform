import { createClient } from "@supabase/supabase-js"

import { withAntiBot } from "../../../../lib/antiBot/wrappers"
import { isMaintenanceMode } from "../../../../lib/maintenance";


const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY // (server only)
)


export async function POST(req) {
  const body = await req.json()

  return withAntiBot({
    req,
    action: "ads_view",
    body,
    userIdFromBody: body?.user_id,
    handler: async ({ body }) => {
      if (await isMaintenanceMode()) {
        return Response.json({ error: "Maintenance mode" }, { status: 503 })
      }

      const { user_id, ad_id } = body


      // 1) Get ad
      const { data: ad } = await supabase
        .from("ads")
        .select("*")
        .eq("id", ad_id)
        .single()

      if (!ad || !ad.is_active) {
        return Response.json({ error: "Ad not available" }, { status: 400 })
      }

      // 2) Check if already viewed (optional limit)
      const { data: existing } = await supabase
        .from("ad_views")
        .select("*")
        .eq("user_id", user_id)
        .eq("ad_id", ad_id)
        .limit(1)

      if (existing.length > 0) {
        return Response.json({ error: "Already viewed" }, { status: 400 })
      }

      if (!body.watch_time || body.watch_time < ad.duration) {
        return Response.json({ error: "Not enough watch time" }, { status: 400 })
      }

      // 3) Add reward to balance
      const { data: balanceData } = await supabase
        .from("balances")
        .select("*")
        .eq("user_id", user_id)
        .single()

      const newBalance = (balanceData?.amount || 0) + ad.reward

      await supabase
        .from("balances")
        .upsert({ user_id, amount: newBalance })

      // 4) Save view
      await supabase.from("ad_views").insert({
        user_id,
        ad_id,
        reward: ad.reward
      })

      return Response.json({ success: true, reward: ad.reward })
    }
  })
}

