import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { SITE_NAME, SITE_URL } from "./config";

/** Email is optional: without SMTP settings, everything that needs it stays hidden. */
export function mailReady() {
  return !!(process.env.SMTP_HOST && (process.env.MAIL_FROM || process.env.SMTP_USER));
}

let transport: Transporter | undefined;

function getTransport() {
  if (transport) return transport;
  const host = process.env.SMTP_HOST!;
  const port = Number(process.env.SMTP_PORT) || 587;
  const local = host === "localhost" || host === "127.0.0.1";
  transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    // Never send the login or a reset link in the clear, except to a mail server on this machine,
    // whose certificate usually isn't issued for "localhost".
    requireTLS: !local && port !== 465,
    tls: local ? { rejectUnauthorized: false } : undefined,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || "" } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return transport;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export type Mail = { to: string; subject: string; lines: string[]; button?: { label: string; path: string }; footer?: string };

/** Sends one email. Failures are logged, not thrown, and the link itself is never logged. */
export async function sendMail(m: Mail): Promise<boolean> {
  if (!mailReady()) return false;
  const url = m.button ? `${SITE_URL}${m.button.path}` : null;
  const footer = m.footer ?? `If this wasn't you, you can ignore this email.`;
  const text = [...m.lines, ...(url ? [`${m.button!.label}: ${url}`] : []), footer, SITE_NAME].join("\n\n");
  const html = `<!doctype html><html><body style="margin:0;background:#0B0710;padding:32px 16px;font-family:Inter,Arial,sans-serif">
<div style="max-width:480px;margin:0 auto;background:#150D1C;border:1px solid #2C2036;border-radius:14px;padding:28px;color:#F7F2FA">
<p style="margin:0 0 20px;font-size:18px;font-weight:700">${esc(SITE_NAME)}</p>
${m.lines.map((l) => `<p style="margin:0 0 16px;font-size:15px;line-height:1.55">${esc(l)}</p>`).join("\n")}
${url ? `<p style="margin:24px 0"><a href="${esc(url)}" style="display:inline-block;background:#D13BD0;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 20px;border-radius:10px">${esc(m.button!.label)}</a></p>
<p style="margin:0 0 16px;font-size:12px;line-height:1.5;color:#A99BB5;word-break:break-all">Or open this link: ${esc(url)}</p>` : ""}
<p style="margin:20px 0 0;font-size:12px;line-height:1.5;color:#A99BB5">${esc(footer)}</p>
</div></body></html>`;
  try {
    await getTransport().sendMail({
      from: process.env.MAIL_FROM || `${SITE_NAME} <${process.env.SMTP_USER}>`,
      to: m.to,
      subject: m.subject,
      text,
      html,
    });
    return true;
  } catch (e) {
    console.error("Email failed:", e instanceof Error ? e.message : e);
    return false;
  }
}
