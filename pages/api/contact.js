import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { first_name, last_name, email, company, service, message } = req.body

  if (!first_name || !email || !message) {
    return res.status(400).json({ error: 'Missing required fields' })
  }

  try {
    await resend.emails.send({
      from: 'Palstek Corp Website <noreply@palstekcorp.com>',
      to: 'info@palstekcorp.com',
      replyTo: email,
      subject: `New enquiry from ${first_name} ${last_name} — ${service || 'General'}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;border-radius:8px">
          <div style="background:#0b1e3d;padding:20px 24px;border-radius:8px 8px 0 0;margin-bottom:0">
            <h2 style="color:#fff;margin:0;font-size:1.2rem">New Enquiry — Palstek Corp</h2>
          </div>
          <div style="background:#fff;padding:24px;border-radius:0 0 8px 8px;border:1px solid #e0e8f0">
            <table style="width:100%;border-collapse:collapse">
              <tr><td style="padding:8px 0;border-bottom:1px solid #f0f4f8;width:35%;color:#6a7a94;font-size:0.9rem">Name</td><td style="padding:8px 0;border-bottom:1px solid #f0f4f8;font-weight:600;color:#1a2540">${first_name} ${last_name}</td></tr>
              <tr><td style="padding:8px 0;border-bottom:1px solid #f0f4f8;color:#6a7a94;font-size:0.9rem">Email</td><td style="padding:8px 0;border-bottom:1px solid #f0f4f8;color:#1a2540"><a href="mailto:${email}" style="color:#9b2335">${email}</a></td></tr>
              <tr><td style="padding:8px 0;border-bottom:1px solid #f0f4f8;color:#6a7a94;font-size:0.9rem">Company</td><td style="padding:8px 0;border-bottom:1px solid #f0f4f8;color:#1a2540">${company || '—'}</td></tr>
              <tr><td style="padding:8px 0;border-bottom:1px solid #f0f4f8;color:#6a7a94;font-size:0.9rem">Service</td><td style="padding:8px 0;border-bottom:1px solid #f0f4f8;color:#1a2540">${service || '—'}</td></tr>
              <tr><td style="padding:8px 0;color:#6a7a94;font-size:0.9rem;vertical-align:top;padding-top:12px">Message</td><td style="padding:8px 0;padding-top:12px;color:#1a2540;line-height:1.6">${message}</td></tr>
            </table>
            <div style="margin-top:24px;padding:16px;background:#f8f0f1;border-radius:6px;border-left:3px solid #9b2335">
              <p style="margin:0;font-size:0.85rem;color:#6a7a94">Reply directly to this email to respond to ${first_name}.</p>
            </div>
          </div>
        </div>
      `
    })

    return res.status(200).json({ success: true })
  } catch (error) {
    console.error('Resend error:', error)
    return res.status(500).json({ error: 'Failed to send email' })
  }
}