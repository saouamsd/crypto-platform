"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { useRouter } from "next/navigation"

export default function Dashboard() {
  const [user, setUser] = useState(null)
  const [balance, setBalance] = useState(0)
  const router = useRouter()

  useEffect(() => {
    const loadData = async () => {
      const { data } = await supabase.auth.getUser()

      if (!data.user) {
        router.push("/login")
        return
      }

      setUser(data.user)

      // جلب balance
      const { data: balanceData } = await supabase
        .from("balances")
        .select("amount")
        .eq("user_id", data.user.id)
        .single()

      if (balanceData) {
        setBalance(balanceData.amount)
      } else {
        setBalance(0)
      }
    }

    loadData()
  }, [])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push("/login")
  }

  if (!user) return <p>Loading...</p>

  return (
    <div style={{ padding: "20px" }}>
      <h1>Dashboard</h1>

      <p><strong>Email:</strong> {user.email}</p>

      <h2>💰 Balance: {balance.toFixed(4)} USD</h2>

      <div style={{ marginTop: "20px" }}>
        <button onClick={() => router.push("/faucet")}>
          Faucet
        </button>

        <button onClick={() => router.push("/games")}>
          Games
        </button>
      </div>

      <br />

      <button onClick={handleLogout}>Logout</button>
    </div>
  )
}