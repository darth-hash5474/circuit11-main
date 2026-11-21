import type { ReactNode } from 'react';
import { Link } from 'react-router';

// Plain-language terms for a one-person website and software service. They are a sensible starting point, not legal advice:
// have them reviewed (the Kansas SBDC at Wichita State can point to low-cost options) before you rely on them for a large contract.
// If the business becomes an LLC, name the company here and in the footer.

export const LEGAL_UPDATED = 'November 21, 2026';
const CONTACT = 'contact@circuit11.com';

const Page = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="section-pad" aria-labelledby="legal-heading">
    <div className="container-site">
      <article className="mx-auto max-w-3xl space-y-4 text-lg leading-relaxed text-ink-600">
        <h1 id="legal-heading" className="text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl">{title}</h1>
        <p className="text-sm text-ink-600">Last updated {LEGAL_UPDATED}</p>
        {children}
        <p>
          Questions? Email <a href={`mailto:${CONTACT}`} className="underline">{CONTACT}</a> or use the <Link to="/contact" className="underline">contact form</Link>.
        </p>
      </article>
    </div>
  </section>
);

const H = ({ children }: { children: ReactNode }) => <h2 className="pt-4 text-xl font-bold text-ink-950">{children}</h2>;

export function Terms() {
  return (
    <Page title="Terms of Service">
      <p>
        These terms cover the Circuit11 website (circuit11.com) and the website care, website and software work Circuit11 does for clients,
        based in Wichita, Kansas. By asking for work, paying for a plan, or using the site, you agree to them. If you do not agree, please do not
        use the service.
      </p>

      <H>What we provide</H>
      <p>
        <strong>Care plans</strong> are ongoing monthly services: monitoring, backups, updates, changes and reports, at the level described for the plan on the{' '}
        <Link to="/plans" className="underline">plans page</Link> and in the message confirming your plan. <strong>Projects</strong>, such as a new website or a custom tool,
        are quoted in writing. The quote states the price, what is included and how payment is split. Work beyond the quote is priced separately and
        agreed before it starts. We do the work with reasonable skill and care.
      </p>

      <H>Billing and cancelling a care plan</H>
      <p>
        Care plans are month to month and billed monthly in advance by card through Stripe. We never see or store your card number. Taxes are added where required.
        You can cancel at any time by emailing us. The plan then ends at the close of the month you have paid for, and we will not charge you again. Charges are
        generally not refunded for time already used. If you were charged by mistake, or a service you paid for was not provided, email us within 14 days of the
        charge and we will make it right. A price change applies from your next billing date, and we will give at least 30 days&rsquo; notice.
      </p>

      <H>Projects</H>
      <p>
        Payment for a project follows the schedule in its quote, which usually includes a deposit before work begins. Delivery dates depend on you
        giving us the content, access and feedback we ask for. If those are late, the schedule moves with them.
      </p>

      <H>Your site, your content, your accounts</H>
      <p>
        You own your website, your content, your domain name and your hosting account. When a project is paid in full, you own the website and the custom work made for you.
        We keep ownership of the general tools, code libraries and know-how we use across clients, and you may use them as part of your site. You confirm that you
        have the right to use the text, images and other material you give us.
      </p>

      <H>Access to your accounts</H>
      <p>
        To work on your site we may need access to your hosting, domain, website admin or similar accounts. Please share access using separate logins or the
        provider&rsquo;s own sharing tools instead of emailing passwords. We use access only for your work, and you can remove it at any time.
      </p>

      <H>Backups, monitoring and availability</H>
      <p>
        We monitor your site and keep backups to reduce risk, but we cannot promise it will never go down or lose data. Your site depends on your hosting company, your domain
        provider and other third parties we do not control. Please keep your own copy of anything important. Fees charged by those providers are separate and are paid
        to them directly.
      </p>

      <H>Acceptable use</H>
      <p>
        Do not use our work for anything illegal, harassing, deceptive or that infringes someone else&rsquo;s rights. We may decline work or end a plan that does, and we will
        refund any unused prepaid time if we end a paid plan without cause.
      </p>

      <H>Liability</H>
      <p>
        To the extent the law allows, Circuit11 is not liable for indirect or consequential losses, such as lost sales, lost profits or lost data, and our total
        liability for any claim is limited to the amount you paid us in the 12 months before the claim. Nothing here limits liability that cannot be limited by law.
      </p>

      <H>Ending our work together</H>
      <p>
        Either of us may end the arrangement at any time. You owe the fees for work already done. On request, and once any amounts owed are paid, we will hand over
        your site files and remove our access to your accounts.
      </p>

      <H>Changes and governing law</H>
      <p>
        We may update these terms, and the date above will change when we do. Continuing to use the service after a change means you accept it. If a part of these terms
        cannot be enforced, the rest still apply. These terms are governed by the laws of the State of Kansas.
      </p>
    </Page>
  );
}

export function Privacy() {
  return (
    <Page title="Privacy Policy">
      <p>
        This explains what Circuit11 collects when you use circuit11.com or when we work on your website, why, and what you can ask us to do about it. We keep it
        small on purpose: we collect only what the work needs and we do not sell personal data.
      </p>

      <H>What the website collects</H>
      <ul className="list-disc space-y-2 pl-6">
        <li>
          <strong>Contact form:</strong> your name, email, business name (if you give one), the topic you chose and your message, so we can reply. It is sent to us by email
          through Resend, and we send you a confirmation.
        </li>
        <li>
          <strong>Payments:</strong> your email, what you paid for, the amount and Stripe reference IDs, kept for accounting and support. Card details
          are entered on Stripe&rsquo;s page and never reach us.
        </li>
        <li>
          <strong>Technical data:</strong> your IP address is used briefly in memory for rate limiting and abuse protection, and our host keeps ordinary server logs.
          We do not run advertising trackers or analytics cookies.
        </li>
      </ul>

      <H>When we work on your website</H>
      <p>
        While looking after your site we may see its content, messages that visitors send through its forms, and the accounts we are given access to. We use this only to do the work you asked for,
        we ask for the least access we need, and we do not sell it or share it except with the providers needed to do the job. The data on your website belongs to you, and
        you are responsible for the privacy policy that covers your own visitors.
      </p>

      <H>How we use it</H>
      <p>
        To answer your messages, do the work, bill you, prevent abuse and fraud, and meet legal and tax duties. We do not use it for advertising.
      </p>

      <H>Who handles it for us</H>
      <p>
        We use a small set of providers to operate the service: Stripe (payments), Render (hosting), Neon (database), Resend (email), Namecheap (domain and email
        forwarding), and the monitoring and backup tools used for client sites. They process data only to provide their service to us under their own terms and privacy
        policies. We may also disclose information if the law requires it or to protect our clients and service.
      </p>

      <H>How long we keep it</H>
      <p>
        Contact messages are kept while they are needed to help you. Order and payment records are kept as long as accounting and tax rules require. Access to a client&rsquo;s accounts is
        removed when the work ends, and backups of a client&rsquo;s site are deleted on request or when the arrangement ends.
      </p>

      <H>Your choices</H>
      <p>
        You can ask to see, correct or delete the data we hold about you by emailing the address below from the address we have on file so we can verify it. If you live in a place with
        privacy rights, such as California, you have the rights your law gives you, and we will respond within the time it requires.
      </p>

      <H>Children</H>
      <p>
        The service is for businesses and is not directed at children under 13. If you believe a child has given us data, tell us and we will delete it.
      </p>

      <H>Security and changes</H>
      <p>
        We protect data with encrypted connections, restricted access keys and signed payment notifications, but no system is perfectly secure. We may update
        this policy and will change the date above when we do. Material changes will be announced on the site.
      </p>
    </Page>
  );
}
