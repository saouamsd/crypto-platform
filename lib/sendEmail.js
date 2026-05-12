import nodemailer from "nodemailer"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export async function sendEmail(to, subject, html) {
  const { data: settings } = await supabase
    .from("system_settings")
    .select("*")

  const config = Object.fromEntries(
    settings.map(s => [s.key, s.value])
  )

  const transporter = nodemailer.createTransport({
    host: config.smtp_host,
    port: Number(config.smtp_port),
    secure: false,
    auth: {
      user: config.smtp_user,
      pass: config.smtp_pass
    }
  })

  await transporter.sendMail({
    from: config.smtp_from,
    to,
    subject,
    html
  })
}