import { useEffect } from 'react';
import { DESKFLYAI_URL, DESKFLYAI_WIDGET_KEY } from '../site';

// The DevForge assistant: one DeskFlyAI chat bubble that answers questions, runs a short project-discovery chat,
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
    const idle = window.requestIdleCallback;
    const handle = idle ? idle(load, { timeout: 4000 }) : window.setTimeout(load, 1500);
    return () => {
      if (idle) window.cancelIdleCallback(handle as number);
      else window.clearTimeout(handle as number);
    };
  }, []);
  return null;
}
