import nodemailer, { Transporter } from "nodemailer";

let cachedTransporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (cachedTransporter) return cachedTransporter;

  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT ?? "587", 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    console.warn(
      "[mail] SMTP not configured (SMTP_HOST/SMTP_USER/SMTP_PASS missing) — emails will be skipped."
    );
    return null;
  }

  cachedTransporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // true for 465, false for 587/STARTTLS
    auth: { user, pass },
  });
  return cachedTransporter;
}

export type ResolvedEmailParams = {
  to: string;
  requesterName: string;
  requestType: string;
  requestId: string;
  resolutionNote?: string;
};

export async function sendResolvedEmail(params: ResolvedEmailParams): Promise<{
  ok: boolean;
  skipped?: boolean;
  error?: string;
}> {
  const transporter = getTransporter();
  if (!transporter) return { ok: false, skipped: true };

  const from =
    process.env.SMTP_FROM ?? `Ed-Admin <no-reply@${process.env.SMTP_HOST ?? "localhost"}>`;

  const refId = params.requestId.slice(0, 8);
  const subject = `Your ${params.requestType} request has been resolved (#${refId})`;

  const text = [
    `Hi ${params.requesterName || "there"},`,
    ``,
    `Good news — your ${params.requestType.toLowerCase()} request (reference #${refId}) has been marked as resolved.`,
    params.resolutionNote ? `\nNote from the team:\n${params.resolutionNote}\n` : ``,
    `If you still have questions or feel this wasn't fully addressed, just reply to this email and we'll take another look.`,
    ``,
    `— Ed-Admin Team`,
  ].join("\n");

  const html = `
    <div style="font-family: -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; max-width: 560px; color: #0f172a;">
      <p>Hi ${escapeHtml(params.requesterName || "there")},</p>
      <p>
        Good news — your <strong>${escapeHtml(params.requestType)}</strong> request
        (reference <code>#${escapeHtml(refId)}</code>) has been marked as
        <strong style="color:#15803d;">resolved</strong>.
      </p>
      ${
        params.resolutionNote
          ? `<p style="background:#f1f5f9;border-left:3px solid #94a3b8;padding:10px 12px;border-radius:4px;white-space:pre-wrap;">${escapeHtml(
              params.resolutionNote
            )}</p>`
          : ""
      }
      <p>If you still have questions or feel this wasn't fully addressed, just reply to this email and we'll take another look.</p>
      <p style="color:#64748b;">— Ed-Admin Team</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from,
      to: params.to,
      subject,
      text,
      html,
    });
    return { ok: true };
  } catch (e: any) {
    console.error("[mail] sendResolvedEmail failed:", e?.message ?? e);
    return { ok: false, error: e?.message ?? "send failed" };
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
