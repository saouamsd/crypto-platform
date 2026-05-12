"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { supabase } from "@/lib/supabase"

export default function ViewAd() {
  const { id } = useParams()
  const [ad, setAd] = useState(null)
  const [timeLeft, setTimeLeft] = useState(0)
  const [user, setUser] = useState(null)
  const [message, setMessage] = useState("")

  useEffect(() => {
    const init = async () => {
      const { data: userData } = await supabase.auth.getUser()
      setUser(userData.user)

      const { data } = await supabase
        .from("ads")
        .select("*")
        .eq("id", id)
        .single()

      setAd(data)
      setTimeLeft(data.duration)
    }

    init()
  }, [id])

  // Timer
  useEffect(() => {
    if (timeLeft <= 0) return

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1)
    }, 1000)

    return () => clearInterval(timer)
  }, [timeLeft])

  const claimReward = async () => {
    const res = await fetch("/api/ads/view", {
      method: "POST",
      body: JSON.stringify({
        user_id: user.id,
        ad_id: id
      })
    })

    const data = await res.json()

    if (data.error) {
      setMessage(data.error)
    } else {
      setMessage(`Reward earned: ${data.reward}`)
    }
  }

  if (!ad) return <p>Loading...</p>

  return (
    <div style={{ padding: "20px" }}>
      <h1>{ad.title}</h1>

      <iframe
        src={ad.url}
        width="100%"
        height="400"
        style={{ border: "1px solid #ccc" }}
      />

      <p>Time left: {timeLeft}s</p>

      {timeLeft <= 0 && (
        <button onClick={claimReward}>
          Claim Reward
        </button>
      )}

      <p>{message}</p>
    </div>
  )
}