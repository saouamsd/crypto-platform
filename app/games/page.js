"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"

export default function DiceGame() {
  const [user, setUser] = useState(null)
  const [bet, setBet] = useState(0)
  const [result, setResult] = useState("")

  useEffect(() => {
    const getUser = async () => {
      const { data } = await supabase.auth.getUser()
      setUser(data.user)
    }
    getUser()
  }, [])

  const playDice = async () => {
    if (bet <= 0) {
      setResult("Enter a valid bet amount")
      return
    }

    // Generate random number (1–100)
    const roll = Math.floor(Math.random() * 100) + 1

    const isWin = roll > 50

    // Get user balance
    const { data: balanceData } = await supabase
      .from("balances")
      .select("*")
      .eq("user_id", user.id)
      .single()

    if (!balanceData || balanceData.amount < bet) {
      setResult("❌ Insufficient balance")
      return
    }

    let newBalance

    if (isWin) {
      newBalance = balanceData.amount + bet
      setResult(`🎉 You won! Roll: ${roll}`)
    } else {
      newBalance = balanceData.amount - bet
      setResult(`😢 You lost! Roll: ${roll}`)
    }

    // Update balance
    await supabase
      .from("balances")
      .update({ amount: newBalance })
      .eq("user_id", user.id)
  }

  if (!user) return <p>Loading...</p>

  return (
    <div style={{ padding: "20px" }}>
      <h1>🎲 Dice Game</h1>

      <input
        type="number"
        placeholder="Bet amount"
        onChange={(e) => setBet(parseFloat(e.target.value))}
      />

      <button onClick={playDice}>Play</button>

      <p>{result}</p>
    </div>
  )
}