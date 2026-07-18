import nodemailer from "nodemailer"

type SendEmailInput = {
  to: string
  subject: string
  html: string
  text: string
}

const host = process.env.SMTP_HOST
const port = Number(process.env.SMTP_PORT ?? 587)
const user = process.env.SMTP_USER
const pass = process.env.SMTP_PASSWORD
const from = process.env.EMAIL_FROM ?? user

// ยังไม่ตั้งค่า SMTP → โหมด dev: log อีเมลออก console แทนการส่งจริง
const isConfigured = Boolean(host && user && pass)

// สร้าง transporter ครั้งเดียวแล้วใช้ซ้ำ (nodemailer pool connection ให้เอง)
const transporter = isConfigured
  ? nodemailer.createTransport({
      host,
      port,
      secure: port === 465, // 465 = implicit TLS, 587 = STARTTLS
      auth: { user, pass },
    })
  : null

export async function sendEmail({ to, subject, html, text }: SendEmailInput) {
  if (!transporter) {
    console.log(
      [
        "[email] SMTP ยังไม่ได้ตั้งค่า — ไม่ได้ส่งอีเมลจริง",
        `  to: ${to}`,
        `  subject: ${subject}`,
        `  body: ${text}`,
      ].join("\n"),
    )
    return
  }

  await transporter.sendMail({ from, to, subject, html, text })
}

export function resetPasswordEmail(url: string) {
  const text = `ตั้งรหัสผ่านใหม่ที่ลิงก์นี้ (หมดอายุใน 1 ชั่วโมง): ${url}`

  const html = `<!doctype html>
<html lang="th">
  <body style="margin:0;padding:24px;background:#f6f6f7;font-family:'Segoe UI',Tahoma,sans-serif;color:#18181b">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center">
          <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:12px;padding:32px">
            <tr>
              <td>
                <h1 style="margin:0 0 16px;font-size:20px">ตั้งรหัสผ่านใหม่</h1>
                <p style="margin:0 0 24px;font-size:14px;line-height:1.7;color:#52525b">
                  เราได้รับคำขอรีเซ็ตรหัสผ่านสำหรับบัญชี StockApp ของคุณ
                  กดปุ่มด้านล่างเพื่อตั้งรหัสผ่านใหม่ ลิงก์นี้ใช้ได้ครั้งเดียวและหมดอายุใน 1 ชั่วโมง
                </p>
                <a href="${url}" style="display:inline-block;padding:12px 24px;border-radius:8px;background:#db2777;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none">
                  ตั้งรหัสผ่านใหม่
                </a>
                <p style="margin:24px 0 0;font-size:12px;line-height:1.7;color:#71717a">
                  ถ้าคุณไม่ได้เป็นคนขอรีเซ็ตรหัสผ่าน ไม่ต้องทำอะไรทั้งสิ้น รหัสผ่านเดิมของคุณยังใช้ได้ตามปกติ
                </p>
                <p style="margin:16px 0 0;font-size:12px;line-height:1.7;color:#a1a1aa;word-break:break-all">
                  ถ้าปุ่มกดไม่ได้ ให้คัดลอกลิงก์นี้ไปวางในเบราว์เซอร์:<br />${url}
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`

  return { subject: "ตั้งรหัสผ่านใหม่ — StockApp", html, text }
}
