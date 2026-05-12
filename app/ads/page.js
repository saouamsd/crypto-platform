"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { useRouter } from "next/navigation"

export default function AdsPage() {
  const [ads, setAds] = useState([])
  const router = useRouter()

  useEffect(() => {
    const loadAds = async () => {
      const { data } = await supabase
        .from("ads")
        .select("*")
        .eq("is_active", true)

      setAds(data)
    }

    loadAds()
  }, [])

  return (
    <div style={{ padding: "20px" }}>
      <h1>📢 Ads</h1>

      {ads.map((ad) => (
        <div key={ad.id} style={{ marginBottom: "10px" }}>
          <p>{ad.title}</p>
          <p>Reward: {ad.reward}</p>

          <button onClick={() => router.push(`/ads/${ad.id}`)}>
            View Ad
          </button>
        </div>
      ))}
    </div>
  )
}