import { useEffect, useRef, useState } from 'react';
import { sections, type Section } from './SiteHeader';
import ScratchIntro from './ScratchIntro';
import ChristmasPage from './ChristmasPage';
import FinalePage from './FinalePage';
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
  const pagesRef = useRef<HTMLDivElement>(null);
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

  // Drive Hero -> Last page blur & merge smoothly via CSS var (zero React re-renders!)
  useEffect(() => {
    const scroller = pagesRef.current;
    if (!scroller) return;
    let rafId = 0;

    function update() {
      rafId = 0;
      if (!scroller) return;
      const h = scroller.clientHeight || 1;
      // Progress 0 -> 1 over the first 78% of one screen scroll
      const p = Math.max(0, Math.min(1, scroller.scrollTop / (h * 0.78)));
      scroller.style.setProperty('--hp-p', p.toFixed(3));
      if (p > 0.005) {
        if (scroller.dataset.scrolling !== 'true') scroller.dataset.scrolling = 'true';
      } else if (scroller.dataset.scrolling !== 'false') {
        scroller.dataset.scrolling = 'false';
      }
    }

    function onScroll() {
      if (rafId === 0) rafId = requestAnimationFrame(update);
    }

    update();
    scroller.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      scroller.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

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
      <div ref={pagesRef} className="pages" data-focused={active ?? undefined}>
        {sections.map(section => (
          <section
            id={section}
            key={section}
            tabIndex={-1}
            aria-label={section === 'finale' ? 'Welcoming 2027' : 'Happy New Year'}
            className={`scene scene--${section} relative ${section === active ? 'focused' : ''}`}
          >
            {section === 'finale' ? (
              <FinalePage />
            ) : (
              <ChristmasPage startPlay={introState !== 'visible'} />
            )}
            {section === 'christmas' && introState !== 'done' && (
              <>
                <div className={`fireworks-overlay ${introState === 'fading' ? 'is-fading' : ''}`}>
                  <ScratchIntro
                    started={introStarted}
                    onStart={() => setIntroStarted(true)}
                    onComplete={finishIntro}
                  />
                </div>
                {introState === 'visible' && (
                  <button type="button" className="fireworks-skip-btn" onClick={finishIntro}>
                    Skip
                  </button>
                )}
              </>
            )}
          </section>
        ))}
      </div>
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