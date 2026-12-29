import { useEffect, useRef } from 'react';

const FULL_MESSAGE = 'May the New Year bring happiness, health, and continued success to you and your family.';

function StarShape() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <polygon
        points="20,2 25.2,13.8 38,15 28.4,23.6 31.2,36.2 20,29.6 8.8,36.2 11.6,23.6 2,15 14.8,13.8"
        fill="#ffe073"
        stroke="#f4bd42"
        strokeWidth="1"
      />
    </svg>
  );
}

function FireworkBurst({ className }: { className: string }) {
  const rays = Array.from({ length: 16 }, (_, i) => i * 22.5);
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      {rays.map((angle, i) => (
        <line
          key={angle}
          x1="50"
          y1="50"
          x2="50"
          y2={i % 2 === 0 ? '8' : '18'}
          stroke="#f5d370"
          strokeWidth={i % 2 === 0 ? '2.6' : '1.8'}
          strokeLinecap="round"
          transform={`rotate(${angle} 50 50)`}
        />
      ))}
      <circle cx="50" cy="50" r="3" fill="#fff2b5" />
    </svg>
  );
}

export default function Welcome2027Page() {
  const stageRef = useRef<HTMLDivElement>(null);
  const snowRef = useRef<HTMLCanvasElement>(null);
  const typewriterRef = useRef<HTMLParagraphElement>(null);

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

    function play() {
      clearTimers();
      typewriterEl!.textContent = '';
      stage!.classList.remove('play');
      void stage!.offsetWidth;
      stage!.classList.add('play');

      schedule(() => {
        let i = 0;
        const typeNext = () => {
          typewriterEl!.textContent = FULL_MESSAGE.slice(0, ++i);
          if (i < FULL_MESSAGE.length) schedule(typeNext, 36);
        };
        typeNext();
      }, 2450);
    }

    let flakes: Array<{ x: number; y: number; r: number; vy: number; vx: number; a: number }> = [];
    let rafId = 0;
    let inView = false;
    let pageVisible = !document.hidden;

    function resizeSnow() {
      canvas!.width = stage!.clientWidth || 360;
      canvas!.height = stage!.clientHeight || 640;
      flakes = Array.from({ length: 50 }, () => ({
        x: Math.random() * canvas!.width,
        y: Math.random() * canvas!.height,
        r: Math.random() * 2.4 + 0.9,
        vy: Math.random() * 0.8 + 0.25,
        vx: (Math.random() - 0.5) * 0.35,
        a: Math.random() * 0.55 + 0.25,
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
        if (inView && !hasPlayed) {
          hasPlayed = true;
          play();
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

  return (
    <div className="w27-stage" ref={stageRef}>
      {/* Nested emerald paper-cut arches */}
      <div className="w27-arch w27-arch-1" />
      <div className="w27-arch w27-arch-2" />
      <div className="w27-arch w27-arch-3" />

      <canvas ref={snowRef} className="w27-snow" />

      {/* Top scalloped green & cream paper-cut clouds */}
      <svg className="w27-top-clouds" viewBox="0 0 400 130" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <filter id="w27CloudShadow" x="-10%" y="-10%" width="120%" height="140%">
            <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000" floodOpacity="0.4" />
          </filter>
        </defs>
        <path
          d="M0,0 H400 V76 C376,78 360,52 344,32 C320,52 292,38 278,18 C252,32 224,20 206,8 C184,26 154,28 138,14 C118,52 80,68 42,60 C24,56 10,64 0,72 Z"
          fill="#f6eed6"
          filter="url(#w27CloudShadow)"
        />
        <path d="M0,0 H175 C160,34 128,46 100,34 C82,62 42,74 0,58 Z" fill="#1b6b46" filter="url(#w27CloudShadow)" />
        <path d="M225,0 H400 V64 C362,76 322,60 304,34 C276,46 244,34 225,0 Z" fill="#1b6b46" filter="url(#w27CloudShadow)" />
        <path d="M0,0 H128 C110,22 86,26 68,14 C50,36 22,42 0,28 Z" fill="#125035" filter="url(#w27CloudShadow)" />
        <path d="M272,0 H400 V30 C376,44 348,36 330,14 C312,26 288,22 272,0 Z" fill="#125035" filter="url(#w27CloudShadow)" />
        <ellipse cx="44" cy="54" rx="52" ry="18" fill="#f6eed6" transform="rotate(-14 44 54)" opacity="0.95" />
        <ellipse cx="364" cy="58" rx="46" ry="18" fill="#f6eed6" transform="rotate(18 364 58)" opacity="0.95" />
      </svg>

      {/* Hanging golden stars */}
      <div className="w27-hanging-star w27-star-1"><div className="w27-string" /><StarShape /></div>
      <div className="w27-hanging-star w27-star-2"><div className="w27-string" /><StarShape /></div>
      <div className="w27-hanging-star w27-star-3"><div className="w27-string" /><StarShape /></div>
      <div className="w27-hanging-star w27-star-4"><div className="w27-string" /><StarShape /></div>

      {/* Golden starburst fireworks */}
      <FireworkBurst className="w27-burst w27-burst-1" />
      <FireworkBurst className="w27-burst w27-burst-2" />
      <FireworkBurst className="w27-burst w27-burst-3" />
      <FireworkBurst className="w27-burst w27-burst-4" />

      {/* Greeting typography */}
      <div className="w27-text-layer">
        <div className="w27-welcome">Welcome</div>
        <h2 className="w27-title">New Year</h2>
        <div className="w27-year">2027</div>
        <div className="w27-divider" aria-hidden="true">
          <span className="w27-divider-line" />
          <svg className="w27-bow" viewBox="0 0 60 36">
            <path d="M30,18 C18,6 4,10 10,20 C14,26 24,22 30,18 Z" fill="#1f7f48" stroke="#12502c" strokeWidth="1.5" />
            <path d="M30,18 C42,6 56,10 50,20 C46,26 36,22 30,18 Z" fill="#1f7f48" stroke="#12502c" strokeWidth="1.5" />
            <path d="M26,20 L18,34 M34,20 L42,34" stroke="#18683a" strokeWidth="4" strokeLinecap="round" />
            <circle cx="30" cy="18" r="4.5" fill="#2a9e5c" stroke="#12502c" strokeWidth="1.2" />
          </svg>
          <span className="w27-divider-line right" />
        </div>
        <p className="w27-message" ref={typewriterRef} />
      </div>

      {/* Separated Paper-cut Taj Mahal */}
      <img src="/images/papercraft/taj-mahal.png" alt="Taj Mahal" className="w27-taj" draggable={false} />

      {/* Separated Snowy Pine Trees */}
      <img src="/images/hero/side-tree.png" alt="" className="w27-tree w27-tree-l-big" draggable={false} />
      <img src="/images/hero/side-tree.png" alt="" className="w27-tree w27-tree-l-mid" draggable={false} />
      <img src="/images/hero/side-tree.png" alt="" className="w27-tree w27-tree-l-sm" draggable={false} />
      <img src="/images/hero/side-tree.png" alt="" className="w27-tree w27-tree-r-sm" draggable={false} />
      <img src="/images/hero/side-tree.png" alt="" className="w27-tree w27-tree-r-big" draggable={false} />

      {/* Layered cream paper-cut snow hills */}
      <div className="w27-hill w27-hill-back" />
      <div className="w27-hill w27-hill-mid-l" />
      <div className="w27-hill w27-hill-mid-r" />
      <div className="w27-hill w27-hill-front" />

      {/* Glowing streetlamps */}
      <div className="w27-lamp left"><div className="w27-bulb" /></div>
      <div className="w27-lamp right"><div className="w27-bulb" /></div>

      {/* Cute felt Snowman */}
      <svg className="w27-snowman" viewBox="0 0 130 165" aria-hidden="true">
        <defs>
          <radialGradient id="smBall" cx="38%" cy="32%" r="70%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="70%" stopColor="#f5f0e3" />
            <stop offset="100%" stopColor="#d9cfba" />
          </radialGradient>
        </defs>
        {/* Twig arms */}
        <path d="M36,102 L12,84 M20,90 L14,76 M94,102 L118,84 M110,90 L116,76" stroke="#694222" strokeWidth="4.2" strokeLinecap="round" />
        {/* Bottom & middle body */}
        <circle cx="65" cy="126" r="34" fill="url(#smBall)" />
        <circle cx="65" cy="118" r="3.5" fill="#222" />
        <circle cx="65" cy="134" r="3.5" fill="#222" />
        {/* Head */}
        <circle cx="65" cy="68" r="24" fill="url(#smBall)" />
        {/* Eyes, carrot nose & smile */}
        <circle cx="57" cy="62" r="2.8" fill="#222" />
        <circle cx="73" cy="62" r="2.8" fill="#222" />
        <polygon points="65,67 86,71 65,75" fill="#f07f1a" />
        <path d="M55,79 Q65,86 75,79" fill="none" stroke="#222" strokeWidth="2.4" strokeLinecap="round" />
        {/* Red scarf */}
        <rect x="40" y="87" width="50" height="11" rx="5.5" fill="#d62828" />
        <path d="M72,96 L82,126 L68,128 L60,96 Z" fill="#b81d24" />
        {/* Black top hat with red band */}
        <g transform="rotate(-14 65 44)">
          <rect x="34" y="42" width="62" height="7" rx="3.5" fill="#222" />
          <rect x="46" y="16" width="38" height="28" rx="3" fill="#2b2b2b" />
          <rect x="46" y="36" width="38" height="6" fill="#d62828" />
        </g>
      </svg>

      {/* Center gift boxes */}
      <svg className="w27-gifts" viewBox="0 0 150 90" aria-hidden="true">
        {/* Left red box */}
        <rect x="8" y="44" width="40" height="40" rx="2" fill="#d92b38" />
        <rect x="24" y="44" width="8" height="40" fill="#ffd166" />
        <rect x="8" y="60" width="40" height="7" fill="#ffd166" />
        <path d="M28,44 C16,30 12,44 28,44 C44,30 40,44 28,44 Z" fill="#ffd166" />
        {/* Tall center red box */}
        <rect x="48" y="26" width="48" height="58" rx="2" fill="#b81c28" />
        <rect x="67" y="26" width="10" height="58" fill="#f7f2e4" />
        <path d="M72,26 C56,8 52,26 72,26 C92,8 88,26 72,26 Z" fill="#ffd166" />
        {/* Right green box */}
        <rect x="102" y="48" width="38" height="36" rx="2" fill="#1e8048" />
        <rect x="117" y="48" width="8" height="36" fill="#ffd166" />
        <path d="M121,48 C110,36 106,48 121,48 C136,36 132,48 121,48 Z" fill="#ffd166" />
      </svg>

      {/* Separated Felt Santa Claus */}
      <img src="/images/hero/santa.png" alt="Santa Claus" className="w27-santa" draggable={false} />
    </div>
  );
}

