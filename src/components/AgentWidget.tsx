import { useEffect } from 'react';
import { DESKFLYAI_URL, DESKFLYAI_WIDGET_KEY } from '../site';

// The Circuit11 assistant: one Circuit11 AI chat bubble that answers questions, runs a short project-discovery chat,
// and hands the visitor's brief to us as a ticket. It loads after the page is idle so it never slows first paint,
// and it renders nothing (and loads nothing) until a key is set in site.ts.
export default function AgentWidget() {
  useEffect(() => {
    if (!DESKFLYAI_WIDGET_KEY || document.querySelector('script[data-deskflyai-key]')) return;
    const load = () => {
      const script = document.createElement('script');
      script.src = `${DESKFLYAI_URL}/static/widget.js`;
      script.async = true;
      script.setAttribute('data-deskflyai-key', DESKFLYAI_WIDGET_KEY);
      document.body.appendChild(script);
    };
    // Older Safari has no requestIdleCallback, so fall back to a short timer.
    const hasIdle = 'requestIdleCallback' in window;
    const handle = hasIdle ? window.requestIdleCallback(load, { timeout: 4000 }) : window.setTimeout(load, 1500);
    return () => {
      if (hasIdle) window.cancelIdleCallback(handle);
      else window.clearTimeout(handle);
    };
  }, []);
  return null;
}
