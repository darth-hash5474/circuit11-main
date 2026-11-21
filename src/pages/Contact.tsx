import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { EMAIL } from '../site';
import { findPlan, usd } from '../data/services';

const TOPICS: [value: string, label: string][] = [
  ['check', 'A free site check'],
  ['care', 'A website care plan'],
  ['quote', 'A new website'],
  ['tool', 'A custom tool or app'],
  ['other', 'Something else'],
];

// /contact?topic=care&plan=standard preselects the topic and starts the message (the plans page links here).
function initialTopic(): string {
  if (typeof window === 'undefined') return 'check';
  const t = new URLSearchParams(window.location.search).get('topic') ?? '';
  return TOPICS.some(([v]) => v === t) ? t : 'check';
}
function initialMessage(): string {
  if (typeof window === 'undefined') return '';
  const plan = findPlan(new URLSearchParams(window.location.search).get('plan') ?? '');
  return plan ? `I'm interested in ${plan.name} (${usd(plan.monthly)}/month). My website is: ` : '';
}

const SUBMIT_LABEL = "Let's Get To Work";

function Required() {
  return (
    <>
      {' '}
      <span className="text-brand-300" aria-hidden="true">*</span>
      <span className="sr-only"> (required)</span>
    </>
  );
}

type InfoItemProps = {
  icon: ReactNode;
  title: string;
  children: ReactNode;
};

function InfoItem({ icon, title, children }: InfoItemProps) {
  return (
    <div className="flex items-start gap-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-900/50 text-brand-300" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">{icon}</svg>
      </span>
      <div>
        <p className="font-semibold text-ink-900">{title}</p>
        {children}
      </div>
    </div>
  );
}

export default function Contact() {
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const errorRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = status === 'success' ? successRef.current : status === 'error' ? errorRef.current : null;
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [status]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());

    // Formspree-style honeypot: bots fill hidden fields humans never see.
    const gotcha = String(data._gotcha || '').trim();
    if (gotcha !== '') {
      setStatus('success');
      return;
    }

    setStatus('sending');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: data.customerName,
          business: data.business,
          email: data.email,
          topic: data.topic,
          message: data.message,
          _gotcha: gotcha,
        }),
      });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      await res.json();
      form.reset();
      setStatus('success');
    } catch {
      setStatus('error');
    }
  }

  return (
    <section id="contact" className="section-pad" aria-labelledby="contact-heading">
      <div className="container-site">
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <h1 id="contact-heading" className="text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl">Get in touch</h1>
            <p className="mt-4 text-lg text-ink-600">Ask for a free site check, a care plan, a new website or a custom tool. Send a note and I'll reply by email within one business day.</p>

            <address className="mt-8 space-y-4 not-italic">
              <InfoItem
                title="Wichita, serving all of Kansas"
                icon={
                  <>
                    <circle cx="12" cy="12" r="10" />
                    <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                  </>
                }
              >
                <p className="text-ink-600">I work remotely with businesses across Kansas, by email, phone or video call. If you would rather talk, say so in your message and we will set up a call.</p>
              </InfoItem>
              <InfoItem
                title="Fast replies"
                icon={
                  <>
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </>
                }
              >
                <p className="text-ink-600">I answer within one business day. Prefer email? <a href={`mailto:${EMAIL}`} className="text-link">{EMAIL}</a></p>
              </InfoItem>
            </address>
          </div>

          <div className="space-y-6">
            {status === 'error' && (
              <div ref={errorRef} className="card border-ink-200 bg-ink-50 text-center" role="alert">
                <p className="text-lg font-semibold text-ink-900">Message not sent</p>
                <p className="mt-2 text-lg text-ink-600">
                  Something went wrong. Please email us directly at <a href={`mailto:${EMAIL}`} className="text-link">{EMAIL}</a>.
                </p>
              </div>
            )}

            <div ref={successRef} className="card border-brand-700 bg-brand-900/50 text-center" role="status" aria-live="polite" hidden={status !== 'success'}>
              <p className="text-lg font-semibold text-ink-900">Got it — thank you!</p>
              <p className="mt-2 text-lg text-ink-600">Thanks for reaching out. I'll reply by email within one business day.</p>
            </div>

            <form name="contact" className="card space-y-6" onSubmit={handleSubmit} hidden={status === 'success'}>
              <p className="sr-only" aria-hidden="true">
                <label htmlFor="contact-gotcha">Leave this field empty</label>
                <input type="text" id="contact-gotcha" name="_gotcha" tabIndex={-1} autoComplete="off" />
              </p>

              <header className="space-y-1">
                <h2 id="contact-form-title" className="text-lg font-semibold text-ink-900">Tell me what you need</h2>
                <p id="contact-form-description" className="text-lg text-ink-600">
                  Leave your details and I'll reply by email. Fields marked with an asterisk (<span aria-hidden="true">*</span>) are required.
                </p>
              </header>

              <fieldset className="space-y-5 border-0 p-0" aria-labelledby="contact-form-title" aria-describedby="contact-form-description">
                <legend className="sr-only">Contact request details</legend>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className="block text-sm font-medium text-ink-700">
                      Your name<Required />
                    </label>
                    <input type="text" id="contact-name" name="customerName" required minLength={2} maxLength={100} autoComplete="name" aria-required="true" className="field-input" />
                  </div>

                  <div>
                    <label htmlFor="contact-business" className="block text-sm font-medium text-ink-700">
                      Business name <span className="text-ink-600">(optional)</span>
                    </label>
                    <input type="text" id="contact-business" name="business" maxLength={120} autoComplete="organization" className="field-input" />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-email" className="block text-sm font-medium text-ink-700">
                    Email<Required />
                  </label>
                  <input type="email" id="contact-email" name="email" required maxLength={200} autoComplete="email" inputMode="email" aria-required="true" className="field-input" placeholder="jane@example.com" />
                </div>

                <div>
                  <label htmlFor="contact-topic" className="block text-sm font-medium text-ink-700">
                    What is this about?<Required />
                  </label>
                  <select id="contact-topic" name="topic" required defaultValue={initialTopic()} aria-required="true" className="field-input">
                    {TOPICS.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
                  </select>
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-sm font-medium text-ink-700">
                    How can I help?<Required />
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={5}
                    required
                    minLength={10}
                    maxLength={2000}
                    aria-required="true"
                    autoComplete="off"
                    spellCheck="true"
                    defaultValue={initialMessage()}
                    className="field-input min-h-[8rem] resize-y"
                    placeholder="For a free site check, include your website address. Otherwise, tell me what you need and what kind of business you run."
                  />
                </div>

                <button type="submit" className="btn-primary w-full" aria-describedby="form-privacy" disabled={status === 'sending'}>
                  {status === 'sending' ? 'Sending…' : SUBMIT_LABEL}
                </button>
                <p id="form-privacy" className="text-center text-xs text-ink-600">Sent securely over HTTPS. I only use your details to reply to you.</p>
              </fieldset>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
