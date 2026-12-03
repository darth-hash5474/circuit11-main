import { Link } from 'react-router';
import Logo from './Logo';
import { DESKFLYAI_URL, EMAIL } from '../site';
import { PLANS, usd } from '../data/services';

// An item is either a page on this site (`to`) or a link to another site (`href`).
type FooterItem = { to: string; label: string } | { href: string; label: string };

const Col = ({ title, items }: { title: string; items: FooterItem[] }) => (
  <nav aria-label={title}>
    <h2 className="font-sans text-sm font-bold text-white">{title}</h2>
    <ul className="mt-3 space-y-2 text-sm">
      {items.map((item) => (
        <li key={item.label}>
          {'href' in item
            ? <a href={item.href} className="footer-link-light">{item.label}</a>
            : <Link to={item.to} className="footer-link-light">{item.label}</Link>}
        </li>
      ))}
    </ul>
  </nav>
);

export default function Footer() {
  return (
    <footer className="band-navy mt-12 py-14 sm:mt-16">
      <div className="container-site px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3 lg:col-span-1">
            <Logo dark />
            <p className="text-sm text-ink-700">Website care and custom software for Kansas businesses. Based in Wichita, working remotely across the state.</p>
            <p className="text-sm"><a href={`mailto:${EMAIL}`} className="footer-link-light">{EMAIL}</a></p>
            <p className="text-sm text-ink-700">
              Also from Circuit11:{' '}
              <a href={DESKFLYAI_URL} className="footer-link-light font-semibold underline underline-offset-4">Circuit11 AI</a>
              , an automated receptionist for your website.
            </p>
          </div>
          <Col title="Care plans" items={PLANS.map((p) => ({ to: '/plans', label: `${p.name}, ${usd(p.monthly)}/mo` }))} />
          <Col
            title="Projects"
            items={[
              { to: '/plans#build', label: 'New websites' },
              { to: '/plans#tools', label: 'Custom tools' },
              { href: DESKFLYAI_URL, label: 'Circuit11 AI receptionist' },
              { to: '/contact?topic=check', label: 'Free site check' },
            ]}
          />
          <Col
            title="Company"
            items={[
              { to: '/about', label: 'About' },
              { to: '/faq', label: 'FAQ' },
              { to: '/contact', label: 'Contact' },
            ]}
          />
        </div>
        <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 border-t border-ink-200 pt-6 text-sm">
          <Link to="/terms" className="footer-link-light">Terms</Link>
          <Link to="/privacy" className="footer-link-light">Privacy</Link>
        </div>
        <p className="mt-4 text-sm text-ink-700">&copy; <time dateTime="2026">2026</time> Circuit11. Wichita, Kansas.</p>
      </div>
    </footer>
  );
}
