"use client"

import { useState, useEffect } from "react"

export default function Register() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [referral, setReferral] = useState(null)
  const [message, setMessage] = useState("")
  const [loading, setLoading] = useState(false)

  // 👇 get referral from URL
  useEffect(() => {
  const params = new URLSearchParams(window.location.search)
  const refValue = params.get("ref")

  if (refValue) {
    setTimeout(() => {
      setReferral(refValue)
    }, 0)
  }
  }, [])

  const handleRegister = async () => {
    setLoading(true)
    setMessage("")

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email,
          password,
          referral
        })
      })

      const data = await res.json()

      if (!res.ok) {
        setMessage(data.error || "Something went wrong")
      } else {
        setMessage("Account created successfully 🎉")
      }
    } catch (err) {
      setMessage("Server error")
    }

    setLoading(false)
  }

  return (
    <div style={{ padding: "20px" }}>
      <h1>Register</h1>

      {referral && (
        <p style={{ color: "green" }}>
          Referral detected: {referral}
        </p>
      )}

      <input
        placeholder="Email"
        onChange={(e) => setEmail(e.target.value)}
      />

      <br /><br />

      <input
        placeholder="Password"
        type="password"
        onChange={(e) => setPassword(e.target.value)}
      />

      <br /><br />

      <button onClick={handleRegister} disabled={loading}>
        {loading ? "Creating account..." : "Sign Up"}
      </button>

      <p>{message}</p>
    </div>
  )
}