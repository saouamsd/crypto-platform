import { createClient } from "@supabase/supabase-js"

import { withAntiBot } from "../../../lib/antiBot/wrappers"

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

// Generate unique referral code
function generateReferralCode() {
  return Math.random().toString(36).substring(2, 10).toUpperCase()
}

export async function POST(req) {
  return withAntiBot({
    req,
    action: "register",
    body: await req.json(),
    userIdFromBody: null,
    handler: async ({ body }) => {
      try {
        const { email, password, referral } = body

        // 🔐 validation
        if (!email || !password) {
          return Response.json({ error: "Missing fields" }, { status: 400 })
        }

        // 1️⃣ create auth user
        const { data, error } = await supabase.auth.admin.createUser({
          email,
          password,
          email_confirm: true
        })

        if (error) {
          return Response.json({ error: error.message }, { status: 400 })
        }

        const user = data.user

        // 2️⃣ generate unique referral code
        let referralCode = generateReferralCode()

        // ensure uniqueness (important)
        let exists = true
        while (exists) {
          const { data: existing } = await supabase
            .from("users")
            .select("referral_code")
            .eq("referral_code", referralCode)
            .single()

          if (!existing) {
            exists = false
          } else {
            referralCode = generateReferralCode()
          }
        }

        // 3️⃣ insert user
        const { error: insertError } = await supabase.from("users").insert({
          id: user.id,
          email,
          referral_code: referralCode,
          referred_by: referral || null
        })

        if (insertError) {
          return Response.json({ error: insertError.message }, { status: 400 })
        }

        // 4️⃣ create balance
        await supabase.from("balances").insert({
          user_id: user.id,
          amount: 0
        })

        // 5️⃣ referral bonus (optional but PRO)
        if (referral) {
          const { data: refUser } = await supabase
            .from("users")
            .select("*")
            .eq("referral_code", referral)
            .single()

          if (refUser) {
            const bonus = 0.1

            const { data: balance } = await supabase
              .from("balances")
              .select("amount")
              .eq("user_id", refUser.id)
              .single()

            const newAmount = (balance?.amount || 0) + bonus

            await supabase
              .from("balances")
              .update({ amount: newAmount })
              .eq("user_id", refUser.id)
          }
        }

        return Response.json({
          success: true,
          user_id: user.id,
          referral_code: referralCode
        })

      } catch (err) {
        return Response.json(
          { error: "Server error", details: err.message },
          { status: 500 }
        )
      }
    }
  })
}

