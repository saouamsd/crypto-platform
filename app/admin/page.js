"use client"

import { useEffect, useState } from "react"

export default function Admin() {
  const [stats, setStats] = useState(null)
  const [settings, setSettings] = useState({})

  const load = async () => {
    const res = await fetch("/api/admin/stats")
    setStats(await res.json())
  }

  const saveSetting = async (key, value) => {
    await fetch("/api/admin/settings", {
      method: "POST",
      body: JSON.stringify({ key, value })
    })
  }

  useEffect(() => {
  const init = async () => {
    await load()
  }

  init()

  const interval = setInterval(() => {
    load()
  }, 5000)

  return () => clearInterval(interval)
  }, [])

  if (!stats) return <p>Loading...</p>

  return (
    <div style={{ padding: "20px" }}>
      <h1>🧠 FULL ADMIN PANEL</h1>

      {/* 📊 STATS */}
      <h2>📊 Stats</h2>
      <p>Users: {stats.users}</p>
      <p>Balance: {stats.totalBalance}</p>
      <p>Withdrawals: {stats.pendingWithdrawals}</p>

      {/* 📧 SMTP CONTROL */}
      <h2>📧 SMTP Settings</h2>

      <input placeholder="smtp_host"
        onChange={(e) => saveSetting("smtp_host", e.target.value)}
      />

      <input placeholder="smtp_user"
        onChange={(e) => saveSetting("smtp_user", e.target.value)}
      />

      <input placeholder="smtp_pass"
        type="password"
        onChange={(e) => saveSetting("smtp_pass", e.target.value)}
      />

      <input placeholder="smtp_port"
        onChange={(e) => saveSetting("smtp_port", e.target.value)}
      />

      {/* 💸 SYSTEM CONTROL */}
      <h2>⚙️ System Control</h2>

      <button onClick={() => saveSetting("maintenance", "true")}>
        Enable Maintenance Mode
      </button>

      <button onClick={() => saveSetting("maintenance", "false")}>
        Disable Maintenance Mode
      </button>
    </div>
  )
}