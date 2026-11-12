import { Link } from 'react-router';
import Logo from './Logo';
import { EMAIL } from '../site';
import { AREAS, INDUSTRIES, SERVICES, areaPath, industryPath, servicePath } from '../data/seo/registry';

const Col = ({ title, items }: { title: string; items: { to: string; label: string }[] }) => (
  <nav aria-label={title}>
    <h2 className="font-sans text-sm font-bold text-white">{title}</h2>
    <ul className="mt-3 space-y-2 text-sm">
      {items.map(({ to, label }) => (
        <li key={to}><Link to={to} className="footer-link-light">{label}</Link></li>
      ))}
    </ul>
  </nav>
);

export default function Footer() {
  return (
    <footer className="band-navy mt-12 py-14 sm:mt-16">
      <div className="container-site px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-3 lg:col-span-1">
            <Logo dark />
            <p className="text-sm text-ink-300">Websites, web apps and software for Kansas small businesses. Based in Wichita, working with the whole state by Zoom.</p>
            <p className="text-sm"><a href={`mailto:${EMAIL}`} className="footer-link-light">{EMAIL}</a></p>
          </div>
          <Col title="Services" items={[...SERVICES.map((s) => ({ to: servicePath(s.slug), label: s.name })), { to: '/ai-assistant', label: 'DeskFlyAI assistant' }]} />
          <Col title="Industries" items={INDUSTRIES.map((s) => ({ to: industryPath(s.slug), label: s.name }))} />
          <Col title="Wichita area" items={AREAS.filter((a) => a.slug === 'wichita' || a.group === 'wichita').map((a) => ({ to: areaPath(a.slug), label: a.name }))} />
          <Col title="Across Kansas" items={AREAS.filter((a) => a.slug !== 'wichita' && !a.group).map((a) => ({ to: areaPath(a.slug), label: a.name }))} />
        </div>
        <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 border-t border-ink-800 pt-6 text-sm">
          <Link to="/guides" className="footer-link-light">Guides</Link>
          <Link to="/faq" className="footer-link-light">FAQ</Link>
          <Link to="/contact" className="footer-link-light">Contact</Link>
          <a href="https://portal.devforgeict.com" rel="nofollow" className="footer-link-light">Client portal</a>
          <Link to="/dashboard" rel="nofollow" className="footer-link-light opacity-60">Operator</Link>
        </div>
        <p className="mt-4 text-sm text-ink-300">&copy; <time dateTime="2026">2026</time> DevForge ICT. Made in Wichita, Kansas.</p>
      </div>
    </footer>
  );
}
