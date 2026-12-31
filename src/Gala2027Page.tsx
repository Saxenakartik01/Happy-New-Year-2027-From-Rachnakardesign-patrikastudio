import { useEffect, useRef } from 'react';

const W = 600;
const H = 1068;
const SKY_H = Math.round(H * 0.66); // Keep stars, shooting stars & fireworks above the Taj Mahal

type Rng = () => number;
function createRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  color: string;
};

type ShootingStar = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  age: number;
  life: number;
};

const BURST_COLORS = [
  [255, 215, 110], // gold
  [255, 110, 100], // coral-red
  [255, 180, 90],  // warm amber
  [255, 238, 175], // champagne
  [255, 145, 185], // rose gold
];

export default function Gala2027Page() {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);

  function goToSection(id: string) {
    const el = document.getElementById(id);
    if (el) {
      el.focus({ preventScroll: true });
      el.scrollIntoView({ inline: 'start', block: 'nearest', behavior: 'smooth' });
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (startXRef.current === null || startYRef.current === null) return;
    const dx = e.clientX - startXRef.current;
    const dy = Math.abs(e.clientY - startYRef.current);
    startXRef.current = null;
    startYRef.current = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > dy * 1.15) {
      goToSection(dx < 0 ? 'finale' : 'christmas');
    }
  }

  function handlePointerCancel() {
    startXRef.current = null;
    startYRef.current = null;
  }

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0]?.isIntersecting) {
          stage.classList.add('play');
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const trailCanvas = document.createElement('canvas');
    trailCanvas.width = W;
    trailCanvas.height = SKY_H;
    const trailCtx = trailCanvas.getContext('2d')!;

    const starRng = createRng(202791);
    const stars = Array.from({ length: 145 }, (_, i) => {
      const glint = i < 20;
      return {
        x: starRng() * W,
        y: starRng() * (SKY_H * 0.96),
        size: glint ? 1.8 + starRng() * 1.1 : 0.7 + starRng() * 1.15,
        phase: starRng() * Math.PI * 2,
        speed: 1.2 + starRng() * 2.5,
        tint:
          starRng() < 0.42
            ? 'rgb(255, 232, 176)'
            : starRng() < 0.68
              ? 'rgb(205, 224, 255)'
              : 'rgb(255, 255, 255)',
        glint,
      };
    });

    const rng = createRng(202799);
    const particles: Particle[] = [];
    const shooters: ShootingStar[] = [];
    let rafId = 0;
    let inView = false;
    let pageVisible = !document.hidden;
    let lastNow = performance.now();
    let clock = 0;
    let nextBurst = 0.25;
    let nextShoot = 0.45;
    let burstCount = 0;

    function spawnBurst(cx?: number, cy?: number) {
      const x = cx ?? (rng() < 0.5 ? 48 + rng() * 145 : W - (48 + rng() * 145));
      const y = cy ?? (56 + rng() * (SKY_H * 0.5));
      const rgb = BURST_COLORS[Math.floor(rng() * BURST_COLORS.length)];
      const count = 48 + Math.floor(rng() * 34);
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.14;
        const speed = 38 + Math.sqrt(rng()) * 115;
        const boost = 0.85 + rng() * 0.35;
        const r = Math.min(255, (rgb[0] * boost) | 0);
        const g = Math.min(255, (rgb[1] * boost) | 0);
        const b = Math.min(255, (rgb[2] * boost) | 0);
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          age: 0,
          life: 1.0 + rng() * 0.85,
          color: `rgb(${r},${g},${b})`,
        });
      }
    }

    function spawnShooter() {
      const fromRight = rng() < 0.5;
      const startX = fromRight ? W * (0.42 + rng() * 0.58) : W * (rng() * 0.5);
      const startY = 18 + rng() * (SKY_H * 0.44);
      const speed = 250 + rng() * 140;
      const angle = fromRight ? Math.PI * (0.76 + rng() * 0.1) : Math.PI * (0.14 + rng() * 0.1);
      shooters.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        len: 75 + rng() * 65,
        age: 0,
        life: 0.78 + rng() * 0.42,
      });
    }

    // Immediate opening bursts framing the page
    spawnBurst(76, 110);
    spawnBurst(W - 78, 138);
    spawnShooter();

    function schedule() {
      if (rafId === 0 && inView && pageVisible) {
        lastNow = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    }

    function tick(now: number) {
      rafId = 0;
      if (!inView || !pageVisible) return;
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      clock += dt;

      // Fade firework trails
      trailCtx.save();
      trailCtx.globalCompositeOperation = 'destination-out';
      trailCtx.fillStyle = 'rgba(0,0,0,0.14)';
      trailCtx.fillRect(0, 0, W, SKY_H);
      trailCtx.restore();

      // Periodically spawn live fireworks along upper side sky
      if (clock >= nextBurst) {
        spawnBurst();
        burstCount++;
        nextBurst = clock + (burstCount % 3 === 0 ? 0.55 : 1.05 + rng() * 0.75);
      }

      // Periodically spawn shooting stars
      if (clock >= nextShoot) {
        spawnShooter();
        nextShoot = clock + 1.15 + rng() * 1.1;
      }

      // Step & draw firework sparks
      trailCtx.save();
      trailCtx.globalCompositeOperation = 'lighter';
      let pw = 0;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.age += dt;
        if (p.age >= p.life) continue;
        const damp = Math.exp(-1.45 * dt);
        p.vx *= damp;
        p.vy = p.vy * damp + 42 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const alpha = Math.pow(1 - p.age / p.life, 1.3);
        trailCtx.globalAlpha = alpha;
        trailCtx.fillStyle = p.color;
        trailCtx.fillRect(p.x - 1, p.y - 1, 2.3, 2.3);
        particles[pw++] = p;
      }
      particles.length = pw;
      trailCtx.restore();

      ctx!.clearRect(0, 0, W, H);

      // 1. Shining star dots
      ctx!.save();
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const tw = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(clock * s.speed + s.phase), 1.7);
        ctx!.globalAlpha = tw * (s.glint ? 0.95 : 0.75);
        ctx!.fillStyle = s.tint;
        ctx!.beginPath();
        ctx!.arc(s.x, s.y, s.size * (0.75 + 0.3 * tw), 0, Math.PI * 2);
        ctx!.fill();
        if (s.glint && tw > 0.45) {
          const arm = s.size * (2.5 + 2.0 * tw);
          ctx!.strokeStyle = s.tint;
          ctx!.lineWidth = 0.7;
          ctx!.globalAlpha = (tw - 0.35) * 0.8;
          ctx!.beginPath();
          ctx!.moveTo(s.x - arm, s.y);
          ctx!.lineTo(s.x + arm, s.y);
          ctx!.moveTo(s.x, s.y - arm);
          ctx!.lineTo(s.x, s.y + arm);
          ctx!.stroke();
        }
      }
      ctx!.restore();

      // 2. Live fireworks trails
      ctx!.drawImage(trailCanvas, 0, 0);

      // 3. Shooting stars
      ctx!.save();
      ctx!.lineCap = 'round';
      let sw = 0;
      for (let i = 0; i < shooters.length; i++) {
        const st = shooters[i];
        st.age += dt;
        if (st.age >= st.life) continue;
        st.x += st.vx * dt;
        st.y += st.vy * dt;
        const frac = 1 - st.age / st.life;
        const mag = Math.hypot(st.vx, st.vy) || 1;
        const tx = st.x - (st.vx / mag) * st.len;
        const ty = st.y - (st.vy / mag) * st.len;
        const grad = ctx!.createLinearGradient(st.x, st.y, tx, ty);
        grad.addColorStop(0, `rgba(255, 252, 232, ${frac.toFixed(3)})`);
        grad.addColorStop(0.3, `rgba(255, 224, 150, ${(frac * 0.68).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255, 210, 120, 0)');
        ctx!.strokeStyle = grad;
        ctx!.lineWidth = 2.6 * (0.5 + 0.5 * frac);
        ctx!.beginPath();
        ctx!.moveTo(st.x, st.y);
        ctx!.lineTo(tx, ty);
        ctx!.stroke();

        ctx!.fillStyle = `rgba(255, 255, 245, ${frac.toFixed(3)})`;
        ctx!.beginPath();
        ctx!.arc(st.x, st.y, 2.2 + 1.1 * frac, 0, Math.PI * 2);
        ctx!.fill();
        shooters[sw++] = st;
      }
      shooters.length = sw;
      ctx!.restore();

      rafId = requestAnimationFrame(tick);
    }

    function onVisibilityChange() {
      pageVisible = !document.hidden;
      schedule();
    }

    const observer = new IntersectionObserver(
      entries => {
        inView = entries[0]?.isIntersecting ?? false;
        schedule();
      },
      { threshold: 0.05 },
    );
    observer.observe(stage);
    document.addEventListener('visibilitychange', onVisibilityChange);
    schedule();

    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return (
    <div
      className="gala-stage"
      ref={stageRef}
      aria-label="From 2026 to 2027 — A Celebration Together"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
    >
      {/* Bottom Taj Mahal gala dinner & stage */}
      <div className="gala-bg-wrap">
        <img
          src="/images/gala-taj-bg.jpg"
          alt="Taj Mahal New Year gala celebration"
          className="gala-bg-img"
          draggable={false}
        />
      </div>

      {/* Live stars, shooting stars & fireworks canvas */}
      <canvas ref={canvasRef} width={W} height={H} className="gala-fx-canvas" />

      {/* Main editorial typography */}
      <div className="gala-content">
        {/* Original brand logos with vertical gold divider */}
        <div className="gala-brand">
          <img
            src="/images/hero/logo-rachnakar-light.png"
            alt="Rachnakar Designs"
            className="gala-logo-rachnakar"
            draggable={false}
          />
          <span className="gala-v-line" aria-hidden="true" />
          <img
            src="/images/hero/logo-patrika.png"
            alt="Patrika Studio"
            className="gala-logo-patrika"
            draggable={false}
          />
        </div>

        {/* PRESENTS divider */}
        <div className="gala-presents">
          <span className="gala-p-line" />
          <span className="gala-p-text">PRESENTS</span>
          <span className="gala-p-line right" />
        </div>

        {/* Ornate pill badge */}
        <div className="gala-badge">
          <div className="gala-badge-top">FROM 2026 TO 2027</div>
          <div className="gala-badge-sub">A CELEBRATION TOGETHER</div>
        </div>

        {/* Flowing white script Happy */}
        <div className="gala-happy">Happy</div>

        {/* Gold serif NEW YEAR + starburst */}
        <div className="gala-newyear-row">
          <span className="gala-newyear">NEW YEAR</span>
          <svg className="gala-starburst" viewBox="0 0 100 100" aria-hidden="true">
            {Array.from({ length: 14 }, (_, i) => (
              <line
                key={i}
                x1="50"
                y1="50"
                x2="50"
                y2={i % 2 === 0 ? '8' : '22'}
                stroke="#f6d57a"
                strokeWidth={i % 2 === 0 ? '2.4' : '1.6'}
                strokeLinecap="round"
                transform={`rotate(${i * (360 / 14)} 50 50)`}
              />
            ))}
            <circle cx="50" cy="50" r="3.5" fill="#fff6d1" />
          </svg>
        </div>

        {/* Glitter gold 2027 + sweeping golden spark arc */}
        <div className="gala-year-wrap">
          <div className="gala-year">2027</div>
          <svg className="gala-swoosh" viewBox="0 0 420 120" aria-hidden="true">
            <defs>
              <linearGradient id="galaArcGrad" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0%" stopColor="rgba(255,224,130,0)" />
                <stop offset="35%" stopColor="#f5c961" />
                <stop offset="78%" stopColor="#fff4c4" />
                <stop offset="100%" stopColor="rgba(255,224,130,0)" />
              </linearGradient>
            </defs>
            <path
              d="M28,108 C88,36 225,92 315,72 C368,60 398,28 408,4"
              fill="none"
              stroke="url(#galaArcGrad)"
              strokeWidth="4"
              strokeLinecap="round"
            />
            {[
              [285, 76, 2.6], [306, 73, 3.2], [326, 68, 2.2], [344, 62, 3.5],
              [358, 54, 2.4], [372, 46, 3.0], [386, 35, 2.2], [398, 20, 2.8],
              [332, 82, 1.8], [352, 70, 2.0], [378, 58, 1.8],
            ].map(([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} fill="#fff4c2" opacity="0.9" />
            ))}
          </svg>
        </div>

        {/* Tagline + diamond divider */}
        <p className="gala-tagline">
          A New Year. A New Beginning.<br />
          A Thousand Possibilities.
        </p>

        <div className="gala-divider" aria-hidden="true">
          <span className="gala-d-line" />
          <svg viewBox="0 0 24 24" className="gala-d-diamond">
            <path d="M12,2 L15,9 L22,12 L15,15 L12,22 L9,15 L2,12 L9,9 Z" fill="#f0c766" />
          </svg>
          <span className="gala-d-line right" />
        </div>
      </div>

      {/* Swipe right CTA pill */}
      <button
        type="button"
        className="hero-swipe-hint"
        onClick={() => goToSection('finale')}
        aria-label="Go to next page"
      >
        <span>Swipe right</span>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </button>
    </div>
  );
}

