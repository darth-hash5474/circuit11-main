import type { ReactNode } from 'react';
import { Link } from 'react-router';

export const LEGAL_UPDATED = 'November 13, 2026';
const CONTACT = 'contact@circuit11.com';

const Page = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="section-pad" aria-labelledby="legal-heading">
    <div className="container-site">
      <article className="mx-auto max-w-3xl space-y-4 text-lg leading-relaxed text-ink-600">
        <h1 id="legal-heading" className="text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl">{title}</h1>
        <p className="text-sm text-ink-600">Last updated {LEGAL_UPDATED}</p>
        {children}
        <p>
          Questions? Email <a href={`mailto:${CONTACT}`} className="underline">{CONTACT}</a> or use the <Link to="/contact" className="underline">support form</Link>.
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
        These terms cover the Circuit11 website (circuit11.com) and the Discord bots we run, starting with BotGuard. By adding a bot to a server,
        subscribing, or using the site, you agree to them. If you do not agree, please do not use the service.
      </p>

      <H>What we provide</H>
      <p>
        BotGuard organizes lobbies, balances teams and tracks ratings for communities on Discord. It does not connect to, read or change any game,
        and it is not a cheat, overlay or game modification. Circuit11 is independent and is not affiliated with Valve, Riot Games, NetEase Games,
        Marvel or Discord.
      </p>

      <H>Who can use it</H>
      <p>
        You must be old enough to use Discord in your country (at least 13) and able to form a binding agreement. If you add a bot to a server or buy
        a subscription for it, you confirm you have permission to do so, such as Manage Server rights. Server owners and admins are responsible for how
        the bot is used in their community, and members must follow Discord's Terms of Service and Community Guidelines.
      </p>

      <H>Free and Pro plans</H>
      <p>
        BotGuard has a free tier and a paid Pro plan, billed per Discord server, monthly or yearly. The current prices and what each plan includes are
        shown on the <Link to="/bots/botguard" className="underline">BotGuard page</Link> and at checkout. We may change features or prices. A price
        change applies from your next renewal, and we will give notice before it takes effect.
      </p>

      <H>Free trial, billing and cancellation</H>
      <p>
        New servers may be offered a free trial. If you start a trial, you will be charged when it ends unless you cancel first. Subscriptions renew
        automatically until cancelled. Cancel any time from the Discord command <code>/billing</code>, which opens the Stripe billing portal. Cancelling stops
        the next renewal, and Pro stays on until the end of the period you already paid for. Payments are processed by Stripe, and we never see or store your
        card number. Taxes are added where required.
      </p>

      <H>Refunds</H>
      <p>
        Because you can cancel before a trial ends and at any time after, charges are generally not refunded for time already used. If you were charged
        by mistake, or the service did not work as described, email us within 14 days of the charge and we will make it right. Where the law gives you
        a refund right, that right is not limited by these terms.
      </p>

      <H>Acceptable use</H>
      <p>
        Do not use the service to break the law, harass people, abuse or overload it, try to get around plan limits, reverse engineer it, or probe it for
        weaknesses without our written permission. If you find a security problem, please tell us at the address below. We may suspend or remove access to
        a server that violates these terms or Discord's rules, and we will refund any unused prepaid time if we end a paid subscription without cause.
      </p>

      <H>Your data and ours</H>
      <p>
        Your server's data stays yours, and we use it only to run the service as described in our <Link to="/privacy" className="underline">Privacy Policy</Link>.
        We own the BotGuard software, name and site. These terms give you a limited, revocable right to use the bot, not ownership of it.
      </p>

      <H>Availability and changes</H>
      <p>
        We work to keep the bot online, but it is provided "as is" and "as available". It depends on Discord and other providers, so we cannot promise
        uninterrupted service. We may update, pause or discontinue features, and we will give reasonable notice before ending a paid feature.
      </p>

      <H>Liability</H>
      <p>
        To the extent the law allows, Circuit11 is not liable for indirect or consequential losses, lost matches, lost ratings or lost data, and our total
        liability for any claim is limited to the amount you paid us in the 12 months before the claim. Nothing here limits liability that cannot be limited by law.
      </p>

      <H>Ending these terms</H>
      <p>
        You can stop at any time by removing the bot from your server and cancelling your subscription. We may update these terms, and the date above will
        change when we do. Continuing to use the service after a change means you accept it. If a part of these terms cannot be enforced, the rest still apply.
        These terms are governed by the laws of the United States and the state where Circuit11 operates.
      </p>
    </Page>
  );
}

export function Privacy() {
  return (
    <Page title="Privacy Policy">
      <p>
        This explains what Circuit11 collects when you use circuit11.com or our Discord bots, why, and what you can ask us to do about it. We keep it
        small on purpose: we collect only what the service needs and we do not sell personal data.
      </p>

      <H>What the Discord bot stores</H>
      <ul className="list-disc space-y-2 pl-6">
        <li>Server (guild) settings, such as chosen channel and voice channel IDs, and the plan for that server.</li>
        <li>For each player who joins a queue: their Discord user ID, display name, rating, win and loss counts, and chosen roles.</li>
        <li>Match records: who played, which team, the result, and rating changes.</li>
        <li>Billing links: a Stripe customer and subscription ID attached to the server.</li>
      </ul>
      <p>
        The bot does not read message contents, and it does not store your messages, email address, IP address or voice audio. It uses the Discord permissions it
        asks for, such as moving members between voice channels you set up.
      </p>

      <H>What the website collects</H>
      <ul className="list-disc space-y-2 pl-6">
        <li>
          <strong>Contact form:</strong> your name, email and message, so we can reply. It is sent to us by email through Resend, and we send you a confirmation.
        </li>
        <li>
          <strong>Orders and subscriptions:</strong> your email, what you bought, the amount and Stripe reference IDs, kept for accounting and support. Card details
          are entered on Stripe's page and never reach us.
        </li>
        <li>
          <strong>Technical data:</strong> your IP address is used briefly in memory for rate limiting and abuse protection, and our host keeps ordinary server logs.
          We do not run advertising trackers or analytics cookies.
        </li>
      </ul>

      <H>How we use it</H>
      <p>
        To run lobbies, ratings and subscriptions, to bill you, to answer support requests, to prevent abuse and fraud, and to meet legal and tax duties.
        We do not use it for advertising and we do not sell it.
      </p>

      <H>Who handles it for us</H>
      <p>
        We use a small set of providers to operate the service: Discord (the platform the bot runs on), Stripe (payments), Render (hosting), Neon (database),
        Resend (email) and Namecheap (domain and email forwarding). They process data only to provide their service to us under their own terms and privacy
        policies. We may also disclose information if the law requires it or to protect our users and service.
      </p>

      <H>How long we keep it</H>
      <p>
        Server and player data is kept while the bot is in your server. If you remove the bot, we delete that server's data when you ask us to. Order records are kept as long as accounting and tax rules require. Support emails are kept while needed to help you.
      </p>

      <H>Your choices</H>
      <p>
        You can ask to see, correct or delete the data we hold about you, including your Discord ID and ratings, by emailing the address below from the
        account or server concerned so we can verify it. Server admins can also remove the bot at any time. If you live in a place with privacy rights, such as
        California or the EU and UK, you have the rights your law gives you, and we will respond within the time it requires.
      </p>

      <H>Children</H>
      <p>
        The service is not for children under 13, or under the minimum age Discord sets for your country. If you believe a child has given us data, tell us and
        we will delete it.
      </p>

      <H>Security and changes</H>
      <p>
        We protect data with encrypted connections, restricted access keys and signed payment notifications, but no system is perfectly secure. We may update
        this policy and will change the date above when we do. Material changes will be announced on the site.
      </p>
    </Page>
  );
}
