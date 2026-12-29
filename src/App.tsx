import { useEffect, useState } from 'react';
import { sections, type Section } from './SiteHeader';
import FireworksIntro from './FireworksIntro';
import ChristmasPage from './ChristmasPage';
import { BrandsDialog, WishDialog } from './Dialogs';
import { initialWish, readGreeting } from './wishes';

function currentSection() {
  return sections.find(section => `#${section}` === location.hash) ?? null;
}

function revealSection(section: Section | null, immediate = false) {
  window.requestAnimationFrame(() => {
    const target = document.getElementById(section ?? 'christmas');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'start', behavior: immediate || reducedMotion ? 'instant' : 'smooth' });
  });
}

export default function App() {
  const [active, setActive] = useState(currentSection);
  const [wish] = useState(initialWish);
  const [received, setReceived] = useState(readGreeting);
  const [dialog, setDialog] = useState<'brands' | 'wish' | null>(null);
  const [introState, setIntroState] = useState<'visible' | 'fading' | 'done'>('visible');
  const [introStarted, setIntroStarted] = useState(false);

  useEffect(() => {
    if (introState !== 'visible') return;
    window.scrollTo(0, 0);
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyOverscroll = body.style.overscrollBehavior;

    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    body.style.overscrollBehavior = 'none';

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      body.style.overscrollBehavior = prevBodyOverscroll;
    };
  }, [introState]);

  function finishIntro() {
    setIntroState('fading');
    window.setTimeout(() => setIntroState('done'), 1150);
  }

  useEffect(() => {
    const previousScrollMode = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    const initial = currentSection();
    if (initial) revealSection(initial, true);

    function restore() {
      const next = currentSection();
      setDialog(null);
      setReceived(readGreeting());
      setActive(next);
      revealSection(next);
    }
    window.addEventListener('popstate', restore);
    return () => {
      history.scrollRestoration = previousScrollMode;
      window.removeEventListener('popstate', restore);
    };
  }, []);

  function closeDialog() {
    if (received) {
      history.replaceState(null, '', location.pathname + location.search);
      setReceived(null);
    }
    setDialog(null);
  }

  function showAll() {
    history.pushState(null, '', location.pathname + location.search);
    setActive(null);
    revealSection(null);
  }

  return (
    <main
      className="grid min-h-svh place-items-center"
      onKeyDown={event => {
        if (event.key === 'Escape' && active && !dialog && !received) showAll();
      }}
    >
      <div className="pages grid" data-focused={active ?? undefined}>
        {sections.map(section => (
          <section
            id={section}
            key={section}
            tabIndex={-1}
            aria-label="Happy New Year"
            className={`scene scene--${section} relative ${section === active ? 'focused' : ''}`}
          >
            <ChristmasPage startPlay={introState !== 'visible'} />
            {section === 'christmas' && introState !== 'done' && (
              <div className={`fireworks-overlay ${introState === 'fading' ? 'is-fading' : ''}`}>
                <FireworksIntro
                  started={introStarted}
                  onStart={() => setIntroStarted(true)}
                  onComplete={finishIntro}
                />
              </div>
            )}
          </section>
        ))}
      </div>
      {introState === 'visible' && (
        <button type="button" className="fireworks-skip-btn" onClick={finishIntro}>
          Skip
        </button>
      )}
      {introState === 'visible' && !introStarted && (
        <div className="fireworks-tap-overlay">
          <button
            type="button"
            className="fireworks-tap-pill"
            onClick={() => setIntroStarted(true)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
            Tap to play
          </button>
        </div>
      )}
      {active && (
        <button className="return-link" type="button" onClick={showAll}>
          <svg aria-hidden="true" width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7">
            <path d="M3 10h15M9 3l-7 7 7 7" />
          </svg>
          View all
        </button>
      )}
      {dialog === 'brands' && <BrandsDialog close={closeDialog} create={() => closeDialog()} />}
      {(dialog === 'wish' || received) && (
        <WishDialog
          wish={received ?? wish}
          received={Boolean(received)}
          close={closeDialog}
          create={() => closeDialog()}
        />
      )}
    </main>
  );
}