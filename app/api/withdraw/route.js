import { createClient } from "@supabase/supabase-js"

import { withAntiBot } from "../../../lib/antiBot/wrappers"
import { isMaintenanceMode } from "../../../lib/maintenance"

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)


export async function POST(req) {
  const body = await req.json()

  return withAntiBot({
    req,
    action: "withdraw",
    body,
    userIdFromBody: body?.user_id,
    handler: async ({ body }) => {
      if (await isMaintenanceMode()) {
        return Response.json({ error: "Maintenance mode" }, { status: 503 })
      }

      const { user_id, amount, method, address } = body


      // 1. check balance
      const { data: balance } = await supabase
        .from("balances")
        .select("*")
        .eq("user_id", user_id)
        .single()

      if (!balance || balance.amount < amount) {
        return Response.json({ error: "Insufficient balance" }, { status: 400 })
      }

      // 2. minimum withdraw check
      if (amount < 1) {
        return Response.json({ error: "Minimum withdraw is 1$" }, { status: 400 })
      }

      // 3. create withdraw request
      await supabase.from("withdrawals").insert({
        user_id,
        amount,
        method,
        address,
        status: "pending"
      })

      // 4. subtract balance (freeze funds)
      await supabase
        .from("balances")
        .update({ amount: balance.amount - amount })
        .eq("user_id", user_id)

      return Response.json({ success: true })
    }
  })
}

