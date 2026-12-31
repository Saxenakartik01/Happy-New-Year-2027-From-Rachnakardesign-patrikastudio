import { useEffect, useRef, useState } from 'react';
import { sections, type Section } from './SiteHeader';
import ScratchIntro from './ScratchIntro';
import ChristmasPage from './ChristmasPage';
import FinalePage from './FinalePage';
import { BrandsDialog, WishDialog } from './Dialogs';
import { initialWish, readGreeting } from './wishes';
import { assetUrl } from './asset';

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
  const audioRef = useRef<HTMLAudioElement>(null);
  const userMutedRef = useRef(false);
  const [active, setActive] = useState(currentSection);
  const [wish] = useState(initialWish);
  const [received, setReceived] = useState(readGreeting);
  const [dialog, setDialog] = useState<'brands' | 'wish' | null>(null);
  const [introState, setIntroState] = useState<'visible' | 'fading' | 'done'>('visible');
  const [introStarted, setIntroStarted] = useState(false);
  const [heroVideoReady, setHeroVideoReady] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);

  function startBgMusic() {
    const audio = audioRef.current;
    if (!audio || userMutedRef.current) return;
    audio.volume = 0.72;
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => setMusicPlaying(true)).catch(() => setMusicPlaying(false));
    } else {
      setMusicPlaying(!audio.paused);
    }
  }

  function toggleBgMusic() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      userMutedRef.current = false;
      audio.volume = 0.72;
      audio.play().then(() => setMusicPlaying(true)).catch(() => {});
    } else {
      userMutedRef.current = true;
      audio.pause();
      setMusicPlaying(false);
    }
  }

  // Keep background music paused when browser tab is hidden; resume if user had it playing
  useEffect(() => {
    function onVis() {
      const audio = audioRef.current;
      if (!audio || introState === 'visible') return;
      if (document.hidden) {
        audio.pause();
      } else if (!userMutedRef.current) {
        audio.play().then(() => setMusicPlaying(true)).catch(() => {});
      }
    }
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [introState]);

  // If browser blocked autoplay right after intro end, start seamlessly on the next user tap
  useEffect(() => {
    if (introState === 'visible' || musicPlaying || userMutedRef.current) return;
    function resumeOnGesture() {
      if (!userMutedRef.current) startBgMusic();
    }
    window.addEventListener('pointerdown', resumeOnGesture, { once: true });
    return () => window.removeEventListener('pointerdown', resumeOnGesture);
  }, [introState, musicPlaying]);

  useEffect(() => {
    if (introState !== 'visible') return;
    window.scrollTo(0, 0);
    const html = document.documentElement;
    const body = document.body;
    const scroller = pagesRef.current;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyOverscroll = body.style.overscrollBehavior;
    const prevScrollerOverflowY = scroller?.style.overflowY ?? '';
    const prevScrollerTouchAction = scroller?.style.touchAction ?? '';

    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    body.style.overscrollBehavior = 'none';
    if (scroller) {
      scroller.scrollTop = 0;
      scroller.style.overflowY = 'hidden';
      scroller.style.touchAction = 'none';
    }

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      body.style.overscrollBehavior = prevBodyOverscroll;
      if (scroller) {
        scroller.style.overflowY = prevScrollerOverflowY;
        scroller.style.touchAction = prevScrollerTouchAction;
      }
    };
  }, [introState]);

  // Drive Hero -> Last page blur & merge smoothly via CSS var (zero React re-renders!)
  useEffect(() => {
    const scroller = pagesRef.current;
    if (!scroller) return;
    let rafId = 0;
    let lastP = -1;

    function update() {
      rafId = 0;
      if (!scroller) return;
      const h = scroller.clientHeight || 1;
      // Progress 0 -> 1 over the first 78% of one screen scroll
      const p = Math.max(0, Math.min(1, scroller.scrollTop / (h * 0.78)));
      if (Math.abs(p - lastP) < 0.002) return;
      lastP = p;
      scroller.style.setProperty('--hp-p', p.toFixed(3));
      const isScrolling = p > 0.005 ? 'true' : 'false';
      if (scroller.dataset.scrolling !== isScrolling) {
        scroller.dataset.scrolling = isScrolling;
      }
    }

    let lastW = scroller.clientWidth;
    let lastH = scroller.clientHeight;

    function onScroll() {
      if (rafId === 0) rafId = requestAnimationFrame(update);
    }

    function onResize() {
      if (!scroller) return;
      const w = scroller.clientWidth;
      const h = scroller.clientHeight;
      // Ignore small vertical-only address bar show/hide jitters on mobile Chrome/Safari
      if (w === lastW && Math.abs(h - lastH) < 120) return;
      lastW = w;
      lastH = h;
      onScroll();
    }

    update();
    scroller.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      scroller.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  function finishIntro() {
    setHeroVideoReady(true);
    setIntroState('fading');
    startBgMusic();
    window.setTimeout(() => setIntroState('done'), 760);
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
              <FinalePage onStoryOpenChange={setStoryOpen} />
            ) : (
              <ChristmasPage
                loadVideo={heroVideoReady || introState !== 'visible'}
                startPlay={introState !== 'visible'}
              />
            )}
            {section === 'christmas' && introState !== 'done' && (
              <>
                <div className={`fireworks-overlay ${introState === 'fading' ? 'is-fading' : ''}`}>
                  <ScratchIntro
                    started={introStarted}
                    onStart={() => setIntroStarted(true)}
                    onNearEnd={() => setHeroVideoReady(true)}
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
      <audio
        ref={audioRef}
        src={assetUrl('audio/bg-music.mp3')}
        loop
        preload="none"
        onPlay={() => setMusicPlaying(true)}
        onPause={() => setMusicPlaying(false)}
      />
      {introState !== 'visible' && !storyOpen && (
        <button
          type="button"
          className={`bg-music-btn ${musicPlaying ? 'is-playing' : ''}`}
          aria-label={musicPlaying ? 'Mute background music' : 'Play background music'}
          aria-pressed={musicPlaying}
          onClick={toggleBgMusic}
        >
          {musicPlaying ? (
            <span className="bg-music-bars" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          ) : (
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <path d="M22 9l-6 6M16 9l6 6" />
            </svg>
          )}
        </button>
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