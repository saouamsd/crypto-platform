"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"

export default function CrashGame() {
  const [user, setUser] = useState(null)
  const [bet, setBet] = useState(0)
  const [cashout, setCashout] = useState(2)
  const [multiplier, setMultiplier] = useState(1)
  const [playing, setPlaying] = useState(false)
  const [result, setResult] = useState("")

  useEffect(() => {
    const getUser = async () => {
      const { data } = await supabase.auth.getUser()
      setUser(data.user)
    }
    getUser()
  }, [])

  const startGame = async () => {
    setPlaying(true)
    setResult("")
    setMultiplier(1)

    let interval = setInterval(() => {
      setMultiplier((prev) => {
        const next = prev + 0.05

        // auto stop UI (visual only)
        if (next >= cashout) {
          clearInterval(interval)
        }

        return next
      })
    }, 100)
  }

  const cashOut = async () => {
    setPlaying(false)

    const res = await fetch("/api/crash/play", {
      method: "POST",
      body: JSON.stringify({
        user_id: user.id,
        bet,
        cashout
      })
    })

    const data = await res.json()

    setResult(
      data.result === "win"
        ? `🎉 Win! +${data.profit}`
        : `💥 Crash! You lost`
    )
  }

  if (!user) return <p>Loading...</p>

  return (
    <div style={{ padding: "20px" }}>
      <h1>💥 Crash Game</h1>

      <input
        type="number"
        placeholder="Bet"
        onChange={(e) => setBet(parseFloat(e.target.value))}
      />

      <input
        type="number"
        step="0.1"
        placeholder="Cashout (e.g. 2x)"
        onChange={(e) => setCashout(parseFloat(e.target.value))}
      />

      <h2>Multiplier: {multiplier.toFixed(2)}x</h2>

      {!playing ? (
        <button onClick={startGame}>Start</button>
      ) : (
        <button onClick={cashOut}>Cash Out</button>
      )}

      <p>{result}</p>
    </div>
  )
}