"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"

export default function Withdraw() {
  const [user, setUser] = useState(null)
  const [amount, setAmount] = useState(0)
  const [address, setAddress] = useState("")
  const [message, setMessage] = useState("")

  useEffect(() => {
    const getUser = async () => {
      const { data } = await supabase.auth.getUser()
      setUser(data.user)
    }
    getUser()
  }, [])

  const requestWithdraw = async () => {
    const res = await fetch("/api/withdraw", {
      method: "POST",
      body: JSON.stringify({
        user_id: user.id,
        amount,
        method: "crypto",
        address
      })
    })

    const data = await res.json()

    if (data.error) {
      setMessage(data.error)
    } else {
      setMessage("Withdraw request sent (pending)")
    }
  }

  if (!user) return <p>Loading...</p>

  return (
    <div style={{ padding: "20px" }}>
      <h1>Withdraw</h1>

      <input
        type="number"
        placeholder="Amount"
        onChange={(e) => setAmount(parseFloat(e.target.value))}
      />

      <input
        type="text"
        placeholder="Wallet address"
        onChange={(e) => setAddress(e.target.value)}
      />

      <button onClick={requestWithdraw}>
        Request Withdraw
      </button>

      <p>{message}</p>
    </div>
  )
}