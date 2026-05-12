"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"

export default function Faucet() {
  const [user, setUser] = useState(null)
  const [message, setMessage] = useState("")
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const getUser = async () => {
      const { data } = await supabase.auth.getUser()
      setUser(data.user)
    }
    getUser()
  }, [])

  const handleClaim = async () => {
    setLoading(true)
    setMessage("")

    const now = new Date()

    // 1) Check last claim
    const { data: claims } = await supabase
      .from("faucet_claims")
      .select("*")
      .eq("user_id", user.id)
      .order("claimed_at", { ascending: false })
      .limit(1)

    if (claims.length > 0) {
      const last = new Date(claims[0].claimed_at)
      const diff = (now - last) / 1000 / 60 // minutes

      if (diff < 60) {
        setMessage("❌ Come back after 60 minutes")
        setLoading(false)
        return
      }
    }

    // 2) Generate reward
    const reward = (Math.random() * 0.01).toFixed(4)

    // 3) Insert claim
    await supabase.from("faucet_claims").insert({
      user_id: user.id,
      amount: reward
    })

    // 4) Update balance
    const { data: balanceData } = await supabase
      .from("balances")
      .select("*")
      .eq("user_id", user.id)
      .single()

    if (balanceData) {
      await supabase
        .from("balances")
        .update({ amount: balanceData.amount + parseFloat(reward) })
        .eq("user_id", user.id)
    } else {
      await supabase.from("balances").insert({
        user_id: user.id,
        amount: reward
      })
    }

    setMessage(`✅ You earned ${reward}`)
    setLoading(false)
  }

  if (!user) return <p>Loading...</p>

  return (
    <div style={{ padding: "20px" }}>
      <h1>Faucet</h1>

      <button onClick={handleClaim} disabled={loading}>
        {loading ? "Processing..." : "Claim Reward"}
      </button>

      <p>{message}</p>
    </div>
  )
}