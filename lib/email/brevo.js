import "server-only";
import { site } from "@/lib/site";

// Brevo (transactional email API) se mail bhejna. Key aur sender .env se:
// BREVO_API_KEY, BREVO_SENDER_EMAIL, BREVO_SENDER_NAME

const endpoint = "https://api.brevo.com/v3/smtp/email";

export async function sendEmail({ to, toName, subject, html, text }) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  if (!apiKey || !senderEmail) throw new Error("Email is not configured. Add BREVO_API_KEY and BREVO_SENDER_EMAIL to .env.");

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "api-key": apiKey, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { email: senderEmail, name: process.env.BREVO_SENDER_NAME || site.brand },
      to: [{ email: to, ...(toName && { name: toName }) }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    // Brevo ka error message log mein (key kabhi nahi)
    const detail = await response.text().catch(() => "");
    throw new Error(`Brevo returned ${response.status}: ${detail.slice(0, 300)}`);
  }
}

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Code wala email: Pure Shine ke rang (navy + gold), sab email apps mein chalne wala simple table layout
export function codeEmail({ name, heading, intro, code, minutes }) {
  const hello = name ? `Hello ${name},` : "Hello,";
  const footer = `If you didn't ask for this, you can ignore this email. Never share this code with anyone, including our staff.`;
  const text = [hello, "", intro, "", `Your code: ${code}`, `It expires in ${minutes} minutes.`, "", footer, "", `${site.brand} · ${site.website}`].join("\n");
  const html = `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background:#f4f6fa;font-family:Arial,Helvetica,sans-serif;color:#172443;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fa;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:14px;overflow:hidden;">
        <tr><td style="background:#0b1f4b;padding:20px 28px;border-bottom:4px solid #d9a43b;">
          <span style="font-size:20px;font-weight:bold;color:#ffffff;">${escapeHtml(site.brand)}</span>
        </td></tr>
        <tr><td style="padding:28px;">
          <h1 style="margin:0 0 12px;font-size:20px;color:#0b1f4b;">${escapeHtml(heading)}</h1>
          <p style="margin:0 0 8px;font-size:15px;line-height:1.5;">${escapeHtml(hello)}</p>
          <p style="margin:0 0 20px;font-size:15px;line-height:1.5;">${escapeHtml(intro)}</p>
          <p style="margin:0 0 8px;text-align:center;">
            <span style="display:inline-block;padding:14px 22px;border-radius:10px;background:#fdf3da;border:1px solid #d9a43b;font-size:30px;font-weight:bold;letter-spacing:8px;color:#0b1f4b;">${escapeHtml(code)}</span>
          </p>
          <p style="margin:0 0 20px;text-align:center;font-size:13px;color:#526078;">This code expires in ${minutes} minutes.</p>
          <p style="margin:0;font-size:13px;line-height:1.5;color:#526078;">${escapeHtml(footer)}</p>
        </td></tr>
        <tr><td style="padding:16px 28px;background:#f8f9fc;font-size:12px;color:#526078;">
          ${escapeHtml(site.brand)} · ${escapeHtml(site.phone)} · ${escapeHtml(site.website)}
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
  return { html, text };
}
