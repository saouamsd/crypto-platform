"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"

export default function WheelGame() {
  const [user, setUser] = useState(null)
  const [result, setResult] = useState("")
  const [spinning, setSpinning] = useState(false)
  const [angle, setAngle] = useState(0)

  useEffect(() => {
    const getUser = async () => {
      const { data } = await supabase.auth.getUser()
      setUser(data.user)
    }
    getUser()
  }, [])

  const spin = async () => {
    setSpinning(true)
    setResult("")

    // animation only
    const randomAngle = Math.floor(Math.random() * 360) + 720
    setAngle(randomAngle)

    const res = await fetch("/api/wheel/spin", {
      method: "POST",
      body: JSON.stringify({
        user_id: user.id
      })
    })

    const data = await res.json()

    setTimeout(() => {
      setSpinning(false)
      setResult(`🎉 You won: $${data.reward}`)
    }, 2000)
  }

  if (!user) return <p>Loading...</p>

  return (
    <div style={{ padding: "20px", textAlign: "center" }}>
      <h1>🎡 Lucky Wheel</h1>

      <div
        style={{
          width: "200px",
          height: "200px",
          borderRadius: "50%",
          border: "5px solid black",
          margin: "20px auto",
          transform: `rotate(${angle}deg)`,
          transition: "2s"
        }}
      />

      <button onClick={spin} disabled={spinning}>
        {spinning ? "Spinning..." : "Spin"}
      </button>

      <p>{result}</p>
    </div>
  )
}