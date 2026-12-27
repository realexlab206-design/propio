import { Resend } from 'resend';

export async function sendTransactionalEmail(input: { to: string; subject: string; html: string }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !from) return { ok: false as const, error: 'Resend non configuré' };
  try {
    const resend = new Resend(apiKey);
    await resend.emails.send({ from, to: input.to, subject: input.subject, html: input.html });
    return { ok: true as const };
  } catch (error) {
    return { ok: false as const, error: error instanceof Error ? error.message : 'Échec de l’envoi e-mail' };
  }
}
