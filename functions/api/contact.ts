/**
 * Direct contact-form handler for circuit11.com.
 *
 * Replaces the old relay to the shared prairie-dispatch-db worker
 * (functions/api/v1/dispatch.js, now removed) — that worker was built for
 * multi-tenant SMS dispatch and wasn't a good fit for a single site's
 * contact form. This calls Resend directly, the same pattern specterui.dev
 * already uses (specter-ui/nodejs-backend/src/routes/contact.ts).
 *
 * Required secrets/vars (set in the Render dashboard; see render.yaml):
 *   RESEND_API_KEY   secret — from resend.com/api-keys
 *   RESEND_FROM      var    — sender address on a domain verified with Resend
 *                             (e.g. contact@circuit11.com — the domain
 *                             must be verified in the Resend dashboard, or
 *                             sends will fail even with a valid API key)
 *   CONTACT_TO       var    — where the lead notification gets delivered
 *                             (your inbox, not the customer's)
 *
 * Sends two emails per submission: the lead notification to CONTACT_TO
 * (reply-able straight to the customer via reply_to), and a short
 * confirmation back to the customer's own address.
 */

interface Env {
  RESEND_API_KEY: string;
  RESEND_FROM: string;
  CONTACT_TO?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
}

const MAX_FIELD_LENGTH = 2000;
// What the visitor picked on the form, in words for the notification email.
const TOPICS: Record<string, string> = {
  check: 'A free site check',
  care: 'A website care plan',
  quote: 'A new website',
  tool: 'A custom tool or app',
  other: 'Something else',
};
const EMAIL_RE = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/;
const MAX_EMAIL_LENGTH = 254;
// Visitor text that ends up in an email header (reply-to, subject): no line breaks or address punctuation.
const headerSafe = (s: string): string => s.replace(/[\r\n<>",;]+/g, ' ').replace(/\s+/g, ' ').trim();

export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) throw new Error();
    body = parsed as Record<string, unknown>;
  } catch {
    return Response.json({ error: 'Malformed request body.' }, { status: 400 });
  }

  // Honeypot: real visitors never fill this in (it's visually hidden).
  if (typeof body._gotcha === 'string' && body._gotcha.trim() !== '') {
    return Response.json({ ok: true });
  }

  const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
  const business = typeof body.business === 'string' ? body.business.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const topicKey = typeof body.topic === 'string' ? body.topic.trim() : '';
  const topic = TOPICS[topicKey] ?? TOPICS['other']!;
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (!customerName || !email || !message) {
    return Response.json(
      { error: 'Name, email, and message are all required.' },
      { status: 400 }
    );
  }

  if (email.length > MAX_EMAIL_LENGTH || !EMAIL_RE.test(email)) {
    return Response.json({ error: "That email address doesn't look valid." }, { status: 400 });
  }

  for (const [field, value] of Object.entries({ customerName, business, email, message })) {
    if (value.length > MAX_FIELD_LENGTH) {
      return Response.json({ error: `${field} is too long.` }, { status: 400 });
    }
  }

  const to = env.CONTACT_TO || 'contact@circuit11.com';
  const leadText =
    `New contact form submission from circuit11.com\n\n` +
    `Name: ${customerName}\n` +
    `Topic: ${topic}\n` +
    `Company/product: ${business || '(not given)'}\n` +
    `Email: ${email}\n\n` +
    `Message:\n${message}`;

  try {
    // Lead notification — goes to you, reply-able straight to the customer.
    const leadRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `Circuit11 contact form <${env.RESEND_FROM}>`,
        to: [to],
        reply_to: `${headerSafe(customerName) || 'Customer'} <${email}>`,
        subject: `[${topic}] New message from ${headerSafe(customerName)}${business ? ` (${headerSafe(business)})` : ''}`,
        text: leadText,
        html: `<p><strong>Name:</strong> ${escapeHtml(customerName)}</p><p><strong>Topic:</strong> ${escapeHtml(topic)}</p><p><strong>Company/product:</strong> ${escapeHtml(business || '(not given)')}</p><p><strong>Email:</strong> ${escapeHtml(email)}</p><p>${escapeHtml(message).replace(/\n/g, '<br>')}</p>`,
      }),
    });

    if (!leadRes.ok) {
      const data = await leadRes.json().catch(() => ({}));
      console.error('Resend API error (lead notification)', leadRes.status, data);
      return Response.json({ error: 'Failed to send message. Try again later.' }, { status: 502 });
    }
  } catch (err) {
    console.error('Resend request failed (lead notification)', err);
    return Response.json({ error: 'Failed to send message. Try again later.' }, { status: 502 });
  }

  // Confirmation to the customer — best-effort only. The lead notification
  // above already succeeded and is what actually gets you paid, so a hiccup
  // here shouldn't make the form look like it failed.
  try {
    const confirmRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `Circuit11 <${env.RESEND_FROM}>`,
        to: [email],
        reply_to: env.RESEND_FROM,
        subject: "Got it — thanks for reaching out to Circuit11",
        text:
          `Hi ${customerName},\n\n` +
          `Thanks for reaching out about ${topic.toLowerCase()} — I'll get back to you by email within one business day.\n\n` +
          `Here's what you sent, for your records:\n\n${message}\n\n` +
          `— Gavin, Circuit11`,
        html:
          `<p>Hi ${escapeHtml(customerName)},</p>` +
          `<p>Thanks for reaching out about ${escapeHtml(topic.toLowerCase())} — I'll get back to you by email within one business day.</p>` +
          `<p><strong>Your message:</strong><br>${escapeHtml(message).replace(/\n/g, '<br>')}</p>` +
          `<p>— Gavin, Circuit11</p>`,
      }),
    });

    if (!confirmRes.ok) {
      const data = await confirmRes.json().catch(() => ({}));
      console.error('Resend API error (customer confirmation)', confirmRes.status, data);
    }
  } catch (err) {
    console.error('Resend request failed (customer confirmation)', err);
  }

  return Response.json({ ok: true });
}

export async function onRequestOptions(): Promise<Response> {
  return new Response(null, { status: 405, headers: { Allow: 'POST' } });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
