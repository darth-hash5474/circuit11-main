import { Route, Routes } from 'react-router';
import { MinimalLayout, SiteLayout } from './components/Layouts';
import PageHead from './components/PageHead';
import ScrollManager from './components/ScrollManager';
import Home from './pages/Home';
import Services from './pages/Services';
import AiAssistant from './pages/AiAssistant';
import Faq from './pages/Faq';
import Contact from './pages/Contact';
import Success from './pages/Success';
import Cart from './pages/Cart';
import NotFound from './pages/NotFound';
import Dashboard from './pages/Dashboard';
import { AddonPage, AddonsHub, TemplatePage, TemplatesHub } from './pages/Catalog';
import { AreaPage, AreasHub, GuidePage, GuidesHub, IndustriesHub, IndustryPage, ServicePage } from './pages/seo/Pages';

// Each path here also needs an entry in PAGES (src/seo.js) and ROUTES
// (scripts/prerender.js) so it gets its own static HTML file.
export default function App() {
  return (
    <>
      <PageHead />
      <ScrollManager />
      <Routes>
        <Route element={<SiteLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/services" element={<Services />} />
          <Route path="/services/:slug" element={<ServicePage />} />
          <Route path="/templates" element={<TemplatesHub />} />
          <Route path="/templates/:slug" element={<TemplatePage />} />
          <Route path="/addons" element={<AddonsHub />} />
          <Route path="/addons/:slug" element={<AddonPage />} />
          <Route path="/industries" element={<IndustriesHub />} />
          <Route path="/industries/:slug" element={<IndustryPage />} />
          <Route path="/areas" element={<AreasHub />} />
          <Route path="/areas/:slug" element={<AreaPage />} />
          <Route path="/guides" element={<GuidesHub />} />
          <Route path="/guides/:slug" element={<GuidePage />} />
          <Route path="/ai-assistant" element={<AiAssistant />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/cart" element={<Cart />} />
        </Route>
        <Route element={<MinimalLayout />}>
          <Route path="/success" element={<Success />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}
