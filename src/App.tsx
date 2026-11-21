import { Route, Routes } from 'react-router';
import { MinimalLayout, SiteLayout } from './components/Layouts';
import PageHead from './components/PageHead';
import ScrollManager from './components/ScrollManager';
import Home from './pages/Home';
import Plans from './pages/Plans';
import About from './pages/About';
import Faq from './pages/Faq';
import Contact from './pages/Contact';
import Success from './pages/Success';
import { Privacy, Terms } from './pages/Legal';
import NotFound from './pages/NotFound';

// Each path here also needs an entry in PAGES (src/seo.ts), ROUTES (scripts/prerender.ts)
// and STATIC_SITEMAP (src/data/seo/registry.ts) so it gets its own static HTML file.
export default function App() {
  return (
    <>
      <PageHead />
      <ScrollManager />
      <Routes>
        <Route element={<SiteLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/plans" element={<Plans />} />
          <Route path="/about" element={<About />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
        </Route>
        <Route element={<MinimalLayout />}>
          <Route path="/success" element={<Success />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}
