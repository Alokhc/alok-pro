'use client';
import { useEffect } from 'react';
import './home.css';

declare global { interface Window { __homeStarted?: boolean; __heroErr?: (e: unknown) => void; __heroReady?: boolean } }

/**
 * The home page is the original one-page experience: static markup + the animation modules
 * in src/home/js. Each module exports init(), run once after the markup is on the page.
 */
export default function HomeExperience({ html }: { html: string }) {
  useEffect(() => {
    if (window.__homeStarted) return;        // React dev mode runs effects twice
    window.__homeStarted = true;
    window.__heroErr = (e: unknown) => {
      const el = document.getElementById('err');
      if (el) { el.style.display = 'block'; el.textContent = 'Chip failed to load:\n' + (e instanceof Error ? e.message : String(e)); }
      document.documentElement.classList.add('no-anim');
    };
    const safety = setTimeout(() => { if (!window.__heroReady) document.documentElement.classList.add('no-anim'); }, 4000);
    (async () => {
      const mods = await Promise.all([
        import('@/src/home/js/hero.js'), import('@/src/home/js/projects.js'), import('@/src/home/js/flow.js'),
        import('@/src/home/js/about.js'), import('@/src/home/js/reviews.js'), import('@/src/home/js/finale.js'),
      ]);
      for (const m of mods) { try { m.init(); } catch (e) { console.error(e); } }
    })();
    return () => clearTimeout(safety);
  }, []);
  return <div style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: html }} />;
}
