import { Route, Routes } from 'react-router';
import { MinimalLayout, SiteLayout } from './components/Layouts';
import PageHead from './components/PageHead';
import ScrollManager from './components/ScrollManager';
import Home from './pages/Home';
import AiAssistant from './pages/AiAssistant';
import Faq from './pages/Faq';
import Contact from './pages/Contact';
import Success from './pages/Success';
import Cart from './pages/Cart';
import NotFound from './pages/NotFound';
import Dashboard from './pages/Dashboard';
import { ListingPage, BotsHub } from './pages/Bots';
import { GamePage, GamesHub } from './pages/Games';
import { GuidePage, GuidesHub } from './pages/seo/Pages';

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
          <Route path="/bots" element={<BotsHub />} />
          <Route path="/bots/:slug" element={<ListingPage />} />
          <Route path="/games" element={<GamesHub />} />
          <Route path="/games/:slug" element={<GamePage />} />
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
