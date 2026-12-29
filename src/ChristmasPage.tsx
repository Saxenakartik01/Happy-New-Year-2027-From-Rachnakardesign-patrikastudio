import { useEffect, useRef } from 'react';

const FULL_MESSAGE = 'and best wishes for continued success to you and your family.';

const TWINKLE_STARS: ReadonlyArray<{ x: number; y: number; s: number; d: number; t: number; gold?: boolean }> = [
  { x: 18, y: 24, s: 3.5, d: 0.0, t: 2.6, gold: true },
  { x: 82, y: 26, s: 3.0, d: 0.7, t: 3.1 },
  { x: 26, y: 31, s: 2.2, d: 1.1, t: 2.4 },
  { x: 74, y: 32, s: 2.6, d: 0.3, t: 2.9, gold: true },
  { x: 14, y: 38, s: 2.8, d: 1.5, t: 3.2 },
  { x: 86, y: 40, s: 3.2, d: 0.9, t: 2.7, gold: true },
  { x: 22, y: 45, s: 2.2, d: 0.5, t: 2.8 },
  { x: 78, y: 47, s: 2.5, d: 1.8, t: 3.0 },
  { x: 30, y: 52, s: 3.0, d: 0.2, t: 2.5, gold: true },
  { x: 70, y: 53, s: 2.4, d: 1.3, t: 3.3 },
  { x: 46, y: 22, s: 2.5, d: 0.6, t: 2.7 },
  { x: 56, y: 24, s: 3.0, d: 1.4, t: 2.9, gold: true },
  { x: 16, y: 55, s: 2.4, d: 0.8, t: 3.1 },
  { x: 84, y: 56, s: 2.8, d: 1.6, t: 2.6 },
  { x: 39, y: 58, s: 2.2, d: 0.4, t: 2.8, gold: true },
  { x: 61, y: 58, s: 2.4, d: 1.2, t: 3.0 },
];

export default function ChristmasPage({ startPlay = true }: { startPlay?: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const snowRef = useRef<HTMLCanvasElement>(null);
  const typewriterRef = useRef<HTMLParagraphElement>(null);
  const replayFnRef = useRef<() => void>(() => {});
  const startPlayRef = useRef(startPlay);
  startPlayRef.current = startPlay;

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = snowRef.current;
    const typewriterEl = typewriterRef.current;
    if (!stage || !canvas || !typewriterEl) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let timers: number[] = [];
    let hasPlayed = false;

    function clearTimers() {
      timers.forEach(clearTimeout);
      timers = [];
    }

    function schedule(fn: () => void, delay: number) {
      timers.push(window.setTimeout(fn, delay));
    }

    function replay() {
      clearTimers();
      typewriterEl!.textContent = '';
      stage!.classList.remove('play');
      void stage!.offsetWidth;
      stage!.classList.add('play');

      schedule(() => {
        let i = 0;
        const typeNext = () => {
          typewriterEl!.textContent = FULL_MESSAGE.slice(0, ++i);
          if (i < FULL_MESSAGE.length) schedule(typeNext, 44);
        };
        typeNext();
      }, 2700);
    }
    replayFnRef.current = replay;

    // Snow particle system (pauses automatically when off-screen or hidden)
    let flakes: Array<{ x: number; y: number; r: number; vy: number; vx: number; a: number }> = [];
    let rafId = 0;
    let inView = false;
    let pageVisible = !document.hidden;

    function resizeSnow() {
      canvas!.width = stage!.clientWidth || 360;
      canvas!.height = stage!.clientHeight || 640;
      flakes = Array.from({ length: 70 }, () => ({
        x: Math.random() * canvas!.width,
        y: Math.random() * canvas!.height,
        r: Math.random() * 2.8 + 0.8,
        vy: Math.random() * 1.0 + 0.35,
        vx: (Math.random() - 0.5) * 0.45,
        a: Math.random() * 0.6 + 0.25,
      }));
    }

    function scheduleSnow() {
      if (rafId === 0 && inView && pageVisible) {
        rafId = requestAnimationFrame(renderSnow);
      }
    }

    function renderSnow() {
      rafId = 0;
      if (!inView || !pageVisible) return;
      ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
      for (const f of flakes) {
        f.y += f.vy;
        f.x += f.vx;
        if (f.y > canvas!.height + 6) {
          f.y = -6;
          f.x = Math.random() * canvas!.width;
        }
        if (f.x > canvas!.width + 6) f.x = -6;
        if (f.x < -6) f.x = canvas!.width + 6;
        ctx!.beginPath();
        ctx!.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx!.fillStyle = `rgba(255,255,255,${f.a})`;
        ctx!.fill();
      }
      rafId = requestAnimationFrame(renderSnow);
    }

    function onVisibilityChange() {
      pageVisible = !document.hidden;
      scheduleSnow();
    }

    const observer = new IntersectionObserver(
      entries => {
        inView = entries[0]?.isIntersecting ?? false;
        if (inView && startPlayRef.current && !hasPlayed) {
          hasPlayed = true;
          replay();
        }
        scheduleSnow();
      },
      { threshold: 0.15 },
    );

    observer.observe(stage);
    window.addEventListener('resize', resizeSnow);
    document.addEventListener('visibilitychange', onVisibilityChange);
    resizeSnow();

    return () => {
      clearTimers();
      if (rafId !== 0) cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', resizeSnow);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (startPlay) {
      replayFnRef.current();
    }
  }, [startPlay]);

  return (
    <div className="paper-stage" ref={stageRef}>
      {/* Nested emerald paper-cut arches */}
      <div className="paper-arch paper-arch-1" />
      <div className="paper-arch paper-arch-2" />
      <div className="paper-arch paper-arch-3" />

      <canvas ref={snowRef} className="paper-snow" />

      {/* Shining/twinkling star dots across the emerald sky */}
      <div className="paper-twinkle-stars" aria-hidden="true">
        {TWINKLE_STARS.map((star, i) => (
          <span
            key={i}
            className={star.gold ? 'is-gold' : undefined}
            style={{
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: `${star.s}px`,
              height: `${star.s}px`,
              animationDelay: `${star.d}s`,
              animationDuration: `${star.t}s`,
            }}
          />
        ))}
      </div>

      {/* Layered scalloped green & cream paper-cut clouds at the top */}
      <svg className="paper-top-clouds" viewBox="0 0 400 130" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <filter id="cloudShadow" x="-10%" y="-10%" width="120%" height="140%">
            <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000" floodOpacity="0.4" />
          </filter>
        </defs>
        <path
          d="M0,0 H400 V76 C376,78 360,52 344,32 C320,52 292,38 278,18 C252,32 224,20 206,8 C184,26 154,28 138,14 C118,52 80,68 42,60 C24,56 10,64 0,72 Z"
          fill="#f6eed6"
          filter="url(#cloudShadow)"
        />
        <path
          d="M0,0 H175 C160,34 128,46 100,34 C82,62 42,74 0,58 Z"
          fill="#1b6b46"
          filter="url(#cloudShadow)"
        />
        <path
          d="M225,0 H400 V64 C362,76 322,60 304,34 C276,46 244,34 225,0 Z"
          fill="#1b6b46"
          filter="url(#cloudShadow)"
        />
        <path
          d="M0,0 H128 C110,22 86,26 68,14 C50,36 22,42 0,28 Z"
          fill="#125035"
          filter="url(#cloudShadow)"
        />
        <path
          d="M272,0 H400 V30 C376,44 348,36 330,14 C312,26 288,22 272,0 Z"
          fill="#125035"
          filter="url(#cloudShadow)"
        />
        <ellipse cx="44" cy="54" rx="52" ry="18" fill="#f6eed6" transform="rotate(-14 44 54)" opacity="0.92" />
        <ellipse cx="364" cy="58" rx="46" ry="18" fill="#f6eed6" transform="rotate(18 364 58)" opacity="0.92" />
      </svg>

      {/* Hanging golden stars under the top clouds */}
      {[1, 2, 3, 4].map(n => (
        <div key={n} className={`paper-hanging-star paper-star-${n}`} aria-hidden="true">
          <div className="paper-star-string" />
          <svg viewBox="0 0 40 40">
            <polygon
              points="20,2 25.2,13.8 38,15 28.4,23.6 31.2,36.2 20,29.6 8.8,36.2 11.6,23.6 2,15 14.8,13.8"
              fill="#ffe073"
              stroke="#f4bd42"
              strokeWidth="1"
            />
          </svg>
        </div>
      ))}

      {/* Left & right felt snowy cottages + rising chimney smoke */}
      <img src="/images/hero/house.png" alt="" className="paper-house left" draggable={false} />
      <div className="paper-smoke left" aria-hidden="true">
        <span /><span /><span /><span />
      </div>
      <img src="/images/hero/house.png" alt="" className="paper-house right" draggable={false} />
      <div className="paper-smoke right" aria-hidden="true">
        <span /><span /><span /><span />
      </div>

      {/* Rolling hills */}
      <div className="paper-hill paper-hill-back-l" />
      <div className="paper-hill paper-hill-back-r" />
      <div className="paper-hill paper-hill-front" />

      {/* Side felt snowy pine trees */}
      <img src="/images/hero/side-tree.png" alt="" className="paper-side-tree left" draggable={false} />
      <img src="/images/hero/side-tree.png" alt="" className="paper-side-tree right" draggable={false} />

      {/* Streetlamps */}
      <div className="paper-lamp left"><div className="paper-bulb" /></div>
      <div className="paper-lamp right"><div className="paper-bulb" /></div>

      {/* Center felt decorated Christmas tree */}
      <img src="/images/hero/tree.png" alt="Christmas Tree" className="paper-hero-tree" draggable={false} />

      {/* Cute felt polar bear waving on the left */}
      <img src="/images/hero/bear.png" alt="Polar bear" className="paper-polar-bear" draggable={false} />

      {/* Jolly felt Santa Claus waving on the right */}
      <img src="/images/hero/santa.png" alt="Santa Claus" className="paper-santa" draggable={false} />

      {/* Richly shaded gift boxes with metallic ribbons & bows */}
      <svg className="paper-gifts" viewBox="0 0 190 60" aria-hidden="true">
        <defs>
          <linearGradient id="gRed" x1="0" y1="0" x2="1" y2="0.8">
            <stop offset="0%" stopColor="#f0424f" />
            <stop offset="100%" stopColor="#8c141d" />
          </linearGradient>
          <linearGradient id="gGold" x1="0" y1="0" x2="1" y2="0.8">
            <stop offset="0%" stopColor="#ffe17d" />
            <stop offset="100%" stopColor="#b87c0d" />
          </linearGradient>
          <linearGradient id="gGreen" x1="0" y1="0" x2="1" y2="0.8">
            <stop offset="0%" stopColor="#35b870" />
            <stop offset="100%" stopColor="#145e35" />
          </linearGradient>
          <linearGradient id="gCream" x1="0" y1="0" x2="1" y2="0.8">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#cfc4ab" />
          </linearGradient>
        </defs>
        <ellipse cx="95" cy="54" rx="86" ry="5" fill="rgba(0,0,0,0.22)" />
        {/* Left red box */}
        <rect x="8" y="22" width="32" height="32" rx="2" fill="url(#gRed)" />
        <rect x="6" y="18" width="36" height="8" rx="1.5" fill="#d92b38" />
        <rect x="21" y="18" width="6" height="36" fill="url(#gGold)" />
        <path d="M24,18 C14,6 11,18 24,18 C37,6 34,18 24,18 Z" fill="url(#gGold)" />
        {/* Gold box */}
        <rect x="46" y="30" width="26" height="24" rx="2" fill="url(#gGold)" />
        <rect x="44" y="26" width="30" height="6" rx="1.5" fill="#f0b630" />
        <rect x="56" y="26" width="6" height="28" fill="url(#gRed)" />
        <path d="M59,26 C50,16 48,26 59,26 C70,16 68,26 59,26 Z" fill="url(#gRed)" />
        {/* Cream box */}
        <rect x="80" y="26" width="30" height="28" rx="2" fill="url(#gCream)" />
        <rect x="78" y="22" width="34" height="7" rx="1.5" fill="#f7f2e4" />
        <rect x="92" y="22" width="6" height="32" fill="url(#gRed)" />
        <path d="M95,22 C86,12 84,22 95,22 C106,12 104,22 95,22 Z" fill="url(#gRed)" />
        {/* Tall crimson box */}
        <rect x="116" y="18" width="32" height="36" rx="2" fill="url(#gRed)" />
        <rect x="114" y="14" width="36" height="8" rx="1.5" fill="#c71c28" />
        <rect x="129" y="14" width="6" height="40" fill="url(#gCream)" />
        <path d="M132,14 C122,3 119,14 132,14 C145,3 142,14 132,14 Z" fill="url(#gGold)" />
        {/* Emerald box */}
        <rect x="154" y="28" width="26" height="26" rx="2" fill="url(#gGreen)" />
        <rect x="152" y="24" width="30" height="6" rx="1.5" fill="#2aa360" />
        <rect x="164" y="24" width="6" height="30" fill="url(#gGold)" />
        <path d="M167,24 C159,15 157,24 167,24 C177,15 175,24 167,24 Z" fill="url(#gGold)" />
      </svg>

      {/* Text layer + brand logos below */}
      <div className="paper-text-layer">
        <h2 className="paper-script-title">Happy New Year,</h2>
        <p className="paper-message" ref={typewriterRef} />
        <div className="paper-logos">
          <img src="/images/hero/logo-rachnakar.png" alt="Rachnakar Designs" className="paper-logo paper-logo-rachnakar" draggable={false} />
          <img src="/images/hero/logo-patrika.png" alt="Patrika Studio" className="paper-logo paper-logo-patrika" draggable={false} />
        </div>
      </div>
    </div>
  );
}
