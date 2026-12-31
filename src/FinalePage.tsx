import { useEffect, useRef, useState } from 'react';
import Snow from './Snow';
import PhotoSphere from './PhotoSphere';
import { assetUrl } from './asset';

type FrameItem = {
  base: string;
  w: number;
  h: number;
  title: string;
  note: string;
  date: string;
  author: string;
  initial: string;
};

const FRAMES: ReadonlyArray<FrameItem> = [
  {
    base: '/images/roll/memory-1',
    w: 720,
    h: 960,
    title: 'Office Festive Vibes',
    note: 'All dressed up and smiling together in our studio.',
    date: '20 Oct',
    author: 'Rachnakar & Patrika',
    initial: 'R',
  },
  {
    base: '/images/roll/memory-2',
    w: 960,
    h: 540,
    title: 'Diwali Gift Moments',
    note: 'Celebrating the festival of lights with joy and sweet gifts.',
    date: '20 Oct',
    author: 'Rachnakar & Patrika',
    initial: 'R',
  },
  {
    base: '/images/roll/memory-3',
    w: 960,
    h: 540,
    title: 'Studio Family Selfie',
    note: 'Bright lights, warm smiles, and the best team around.',
    date: '20 Oct',
    author: 'Rachnakar & Patrika',
    initial: 'R',
  },
  {
    base: '/images/roll/memory-4',
    w: 540,
    h: 960,
    title: 'Evening Hangout',
    note: 'Good company, mirror selfies, and spontaneous laughs.',
    date: '15 Nov',
    author: 'Rachnakar & Patrika',
    initial: 'R',
  },
  {
    base: '/images/roll/memory-5',
    w: 960,
    h: 720,
    title: 'Festive Fun Together',
    note: 'Silly poses and endless laughter under the celebration lights.',
    date: '30 Nov',
    author: 'Rachnakar & Patrika',
    initial: 'R',
  },
  {
    base: '/images/roll/memory-6',
    w: 960,
    h: 720,
    title: 'Squad Goals',
    note: 'Colors, smiles, and memories we will cherish all year.',
    date: '30 Nov',
    author: 'Rachnakar & Patrika',
    initial: 'R',
  },
  {
    base: '/images/roll/memory-7',
    w: 960,
    h: 720,
    title: 'Night of Celebrations',
    note: 'Vibrant energy and unforgettable moments with everyone.',
    date: '12 Dec',
    author: 'Rachnakar & Patrika',
    initial: 'R',
  },
  {
    base: '/images/roll/memory-8',
    w: 640,
    h: 640,
    title: 'Creative Chaos',
    note: 'Ideas, notebooks, laughs, and teamwork coming alive.',
    date: '18 Dec',
    author: 'Rachnakar & Patrika',
    initial: 'R',
  },
  {
    base: '/images/roll/memory-9',
    w: 720,
    h: 960,
    title: 'Brothers in Celebration',
    note: 'Smiles, style, and festive moments worth remembering.',
    date: '22 Dec',
    author: 'Rachnakar & Patrika',
    initial: 'R',
  },
  {
    base: '/images/roll/memory-10',
    w: 720,
    h: 960,
    title: 'One Circle, One Family',
    note: 'Different stories, one unforgettable bond.',
    date: '31 Dec',
    author: 'Rachnakar & Patrika',
    initial: 'R',
  },
  {
    base: '/images/roll/memory-11',
    w: 720,
    h: 960,
    title: 'State Creators Award 2026',
    note: 'Proud moment holding the honor at GNIOT.',
    date: '2026',
    author: 'Rachnakar & Patrika',
    initial: 'R',
  },
  {
    base: '/images/roll/memory-12',
    w: 540,
    h: 960,
    title: 'Honored Visit',
    note: 'Grateful for the recognition and warm welcome.',
    date: '2026',
    author: 'Rachnakar & Patrika',
    initial: 'R',
  },
  {
    base: '/images/roll/memory-13',
    w: 540,
    h: 960,
    title: 'Spotlight Moment',
    note: "Celebrating Rachnakar's milestone on the grand stage.",
    date: '2026',
    author: 'Rachnakar & Patrika',
    initial: 'R',
  },
  {
    base: '/images/roll/memory-14',
    w: 960,
    h: 540,
    title: 'Brothers & Crew',
    note: 'Unforgettable evenings filled with music and brotherhood.',
    date: '2026',
    author: 'Rachnakar & Patrika',
    initial: 'R',
  },
  {
    base: '/images/roll/memory-15',
    w: 720,
    h: 960,
    title: 'Rooftop Cafe Evening',
    note: 'Good times and warm smiles under the night sky.',
    date: '2026',
    author: 'Rachnakar & Patrika',
    initial: 'R',
  },
];

// Unified 600x420 SVG coordinate space; extended offscreen so all 15 photos keep crisp spacing
const VB_W = 600;
const VB_H = 420;
const P0 = { x: -520, y: 320 };
const P1 = { x: 135, y: 320 };
const P2 = { x: 392, y: 92 };
const P3 = { x: 1120, y: 64 };
const MAIN_PATH = `M${P0.x},${P0.y} C${P1.x},${P1.y} ${P2.x},${P2.y} ${P3.x},${P3.y}`;

const RIBBON_HALF_W = 68;
const SPROCKET_OFFSET = 54.5;
const FRAME_W = 92;
const FRAME_H = 72;
const FRAME_COUNT = FRAMES.length;
const SPROCKET_COUNT = 64;
const LUT_STEPS = 460;
const SCROLL_SPEED = 0.023;
const JCB_SPEED = 0.044;
const SPROCKET_HW = 5.2;
const SPROCKET_HH = 5.8;

function appendSprocketRect(out: string[], cx: number, cy: number, tx: number, ty: number, nx: number, ny: number) {
  const x0 = cx - tx * SPROCKET_HW - nx * SPROCKET_HH;
  const y0 = cy - ty * SPROCKET_HW - ny * SPROCKET_HH;
  const x1 = cx + tx * SPROCKET_HW - nx * SPROCKET_HH;
  const y1 = cy + ty * SPROCKET_HW - ny * SPROCKET_HH;
  const x2 = cx + tx * SPROCKET_HW + nx * SPROCKET_HH;
  const y2 = cy + ty * SPROCKET_HW + ny * SPROCKET_HH;
  const x3 = cx - tx * SPROCKET_HW + nx * SPROCKET_HH;
  const y3 = cy - ty * SPROCKET_HW + ny * SPROCKET_HH;
  out.push(
    `M${x0.toFixed(1)},${y0.toFixed(1)}L${x1.toFixed(1)},${y1.toFixed(1)}L${x2.toFixed(1)},${y2.toFixed(1)}L${x3.toFixed(1)},${y3.toFixed(1)}Z`,
  );
}

type CurveLUT = {
  x: Float32Array;
  y: Float32Array;
  nx: Float32Array;
  ny: Float32Array;
  deg: Float32Array;
  topEdgePath: string;
  botEdgePath: string;
  ribbonFillPath: string;
};

function buildCurveLUT(pathEl: SVGPathElement): CurveLUT {
  const totalLen = pathEl.getTotalLength();
  const x = new Float32Array(LUT_STEPS + 1);
  const y = new Float32Array(LUT_STEPS + 1);
  const nx = new Float32Array(LUT_STEPS + 1);
  const ny = new Float32Array(LUT_STEPS + 1);
  const deg = new Float32Array(LUT_STEPS + 1);

  for (let i = 0; i <= LUT_STEPS; i++) {
    const d = (i / LUT_STEPS) * totalLen;
    const pt = pathEl.getPointAtLength(d);
    const pA = pathEl.getPointAtLength(Math.max(0, d - 2.5));
    const pB = pathEl.getPointAtLength(Math.min(totalLen, d + 2.5));
    const dx = pB.x - pA.x;
    const dy = pB.y - pA.y;
    const mag = Math.hypot(dx, dy) || 1;
    const tx = dx / mag;
    const ty = dy / mag;
    x[i] = pt.x;
    y[i] = pt.y;
    nx[i] = ty;
    ny[i] = -tx;
    deg[i] = (Math.atan2(ty, tx) * 180) / Math.PI;
  }

  const step = 4;
  const topPts: string[] = [];
  const botPts: string[] = [];
  for (let i = 0; i <= LUT_STEPS; i += step) {
    const tx = (x[i] + nx[i] * RIBBON_HALF_W).toFixed(1);
    const ty = (y[i] + ny[i] * RIBBON_HALF_W).toFixed(1);
    const bx = (x[i] - nx[i] * RIBBON_HALF_W).toFixed(1);
    const by = (y[i] - ny[i] * RIBBON_HALF_W).toFixed(1);
    topPts.push(`${tx},${ty}`);
    botPts.push(`${bx},${by}`);
  }
  const topEdgePath = `M${topPts.join(' L')}`;
  const botEdgePath = `M${botPts.join(' L')}`;
  const ribbonFillPath = `${topEdgePath} L${botPts.reverse().join(' L')} Z`;

  return { x, y, nx, ny, deg, topEdgePath, botEdgePath, ribbonFillPath };
}

function sampleLUT(lut: CurveLUT, u: number) {
  const f = u * LUT_STEPS;
  const i0 = Math.floor(f);
  const i1 = Math.min(LUT_STEPS, i0 + 1);
  const t = f - i0;
  return {
    x: lut.x[i0] + (lut.x[i1] - lut.x[i0]) * t,
    y: lut.y[i0] + (lut.y[i1] - lut.y[i0]) * t,
    nx: lut.nx[i0] + (lut.nx[i1] - lut.nx[i0]) * t,
    ny: lut.ny[i0] + (lut.ny[i1] - lut.ny[i0]) * t,
    deg: lut.deg[i0] + (lut.deg[i1] - lut.deg[i0]) * t,
  };
}

export default function FinalePage({
  onStoryOpenChange,
}: {
  onStoryOpenChange?: (open: boolean) => void;
} = {}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const ribbonRef = useRef<SVGPathElement>(null);
  const topSheenRef = useRef<SVGPathElement>(null);
  const botSheenRef = useRef<SVGPathElement>(null);
  const frameRefs = useRef<Array<SVGGElement | null>>([]);
  const sprocketsPathRef = useRef<SVGPathElement | null>(null);
  const snowClipRef = useRef<SVGRectElement | null>(null);
  const snowBankRef = useRef<SVGPathElement | null>(null);
  const jcbRef = useRef<SVGGElement | null>(null);
  const wheelBackRef = useRef<SVGGElement | null>(null);
  const wheelFrontRef = useRef<SVGGElement | null>(null);
  const puffRefs = useRef<Array<SVGCircleElement | null>>([]);
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [liked, setLiked] = useState<Record<number, boolean>>({});
  const [likePopKey, setLikePopKey] = useState(0);
  const openRef = useRef(false);
  openRef.current = openIdx !== null;

  function goStory(delta: number) {
    setOpenIdx(prev => {
      if (prev === null) return null;
      return (prev + delta + FRAMES.length) % FRAMES.length;
    });
  }

  function toggleLike(idx: number, e: React.MouseEvent) {
    e.stopPropagation();
    setLiked(prev => ({ ...prev, [idx]: !prev[idx] }));
    setLikePopKey(k => k + 1);
  }

  useEffect(() => {
    onStoryOpenChange?.(openIdx !== null);
  }, [openIdx, onStoryOpenChange]);

  useEffect(() => {
    if (openIdx === null) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpenIdx(null);
      else if (e.key === 'ArrowRight') goStory(1);
      else if (e.key === 'ArrowLeft') goStory(-1);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openIdx]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0]?.isIntersecting) stage.classList.add('play');
      },
      { threshold: 0.12 },
    );
    const fullObserver = new IntersectionObserver(
      entries => {
        if (entries[0]?.isIntersecting) {
          stage.classList.add('stars-visible');
        } else {
          stage.classList.remove('stars-visible');
        }
      },
      { threshold: 0.92 },
    );
    observer.observe(stage);
    fullObserver.observe(stage);
    return () => {
      observer.disconnect();
      fullObserver.disconnect();
    };
  }, []);

  // Build exact normal-offset filmstrip geometry once and animate smoothly in SVG coords
  useEffect(() => {
    const stage = stageRef.current;
    const pathEl = pathRef.current;
    if (!stage || !pathEl) return;

    const lut = buildCurveLUT(pathEl);
    ribbonRef.current?.setAttribute('d', lut.ribbonFillPath);
    topSheenRef.current?.setAttribute('d', lut.topEdgePath);
    botSheenRef.current?.setAttribute('d', lut.botEdgePath);

    if (snowBankRef.current) {
      const topLine: string[] = [];
      const baseLine: string[] = [];
      for (let i = 0; i <= LUT_STEPS; i += 4) {
        const bx = lut.x[i] + lut.nx[i] * (RIBBON_HALF_W - 1.5);
        const by = lut.y[i] + lut.ny[i] * (RIBBON_HALF_W - 1.5);
        const drift = 9 + Math.sin(i * 0.22) * 3.2 + Math.cos(i * 0.45) * 1.8;
        const sx = lut.x[i] + lut.nx[i] * (RIBBON_HALF_W + drift);
        const sy = lut.y[i] + lut.ny[i] * (RIBBON_HALF_W + drift);
        topLine.push(`${sx.toFixed(1)},${sy.toFixed(1)}`);
        baseLine.push(`${bx.toFixed(1)},${by.toFixed(1)}`);
      }
      snowBankRef.current.setAttribute('d', `M${topLine.join(' L')} L${baseLine.reverse().join(' L')} Z`);
    }

    let progress = 0;
    let jcbProgress = 0.08;
    let rafId = 0;
    let inView = false;
    let pageVisible = !document.hidden;
    let lastNow = performance.now();
    const sprocketParts: string[] = new Array(SPROCKET_COUNT * 2);

    function applyPositions() {
      let spIdx = 0;
      for (let s = 0; s < SPROCKET_COUNT; s++) {
        const u = (progress + s / SPROCKET_COUNT) % 1;
        const p = sampleLUT(lut, u);
        const tx = -p.ny;
        const ty = p.nx;
        const topCx = p.x + p.nx * SPROCKET_OFFSET;
        const topCy = p.y + p.ny * SPROCKET_OFFSET;
        const botCx = p.x - p.nx * SPROCKET_OFFSET;
        const botCy = p.y - p.ny * SPROCKET_OFFSET;
        appendSprocketRect(sprocketParts, topCx, topCy, tx, ty, p.nx, p.ny);
        spIdx++;
        appendSprocketRect(sprocketParts, botCx, botCy, tx, ty, p.nx, p.ny);
        spIdx++;
      }
      if (sprocketsPathRef.current && spIdx > 0) {
        sprocketsPathRef.current.setAttribute('d', sprocketParts.join(''));
        sprocketParts.length = 0;
      }

      for (let i = 0; i < FRAME_COUNT; i++) {
        const gEl = frameRefs.current[i];
        if (!gEl) continue;
        const u = (progress + i / FRAME_COUNT) % 1;
        const p = sampleLUT(lut, u);
        gEl.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.deg.toFixed(2)})`);
      }

      const jp = sampleLUT(lut, jcbProgress);
      const jx = jp.x + jp.nx * (RIBBON_HALF_W + 1);
      const jy = jp.y + jp.ny * (RIBBON_HALF_W + 1);
      if (jcbRef.current) {
        jcbRef.current.setAttribute('transform', `translate(${jx.toFixed(1)} ${jy.toFixed(1)}) rotate(${jp.deg.toFixed(2)})`);
      }
      const wheelRot = (jcbProgress * 2800).toFixed(1);
      wheelBackRef.current?.setAttribute('transform', `translate(-18 -13) rotate(${wheelRot})`);
      wheelFrontRef.current?.setAttribute('transform', `translate(9 -10) rotate(${wheelRot})`);

      if (snowClipRef.current) {
        const plowEdgeX = jx + 34;
        snowClipRef.current.setAttribute('x', plowEdgeX.toFixed(1));
        snowClipRef.current.setAttribute('width', String(Math.max(0, 1180 - plowEdgeX)));
      }

      for (let k = 0; k < 3; k++) {
        const puff = puffRefs.current[k];
        if (!puff) continue;
        const ph = (jcbProgress * 18 + k * 0.33) % 1;
        const px = 42 + ph * 18 + k * 4;
        const py = -8 - Math.sin(ph * Math.PI) * (14 + k * 4);
        const r = (1 - ph) * (3.6 - k * 0.45);
        puff.setAttribute('cx', px.toFixed(1));
        puff.setAttribute('cy', py.toFixed(1));
        puff.setAttribute('r', Math.max(0.5, r).toFixed(2));
        puff.setAttribute('opacity', ((1 - ph) * 0.92).toFixed(2));
      }
    }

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
      if (!openRef.current) {
        progress = (progress + dt * SCROLL_SPEED) % 1;
        jcbProgress = (jcbProgress + dt * JCB_SPEED) % 1;
        applyPositions();
      }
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
      { rootMargin: '220px 0px', threshold: 0.01 },
    );
    observer.observe(stage);
    document.addEventListener('visibilitychange', onVisibilityChange);

    applyPositions();
    schedule();

    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const openFrame = openIdx !== null ? FRAMES[openIdx] : null;

  return (
    <div
      ref={stageRef}
      className="journey-stage"
      aria-label="2026 to 2027 — One Beautiful Journey"
    >
      {/* Gentle falling snow across the Last page */}
      <Snow count={44} speed={0.85} size={1} className="journey-snow-layer" />

      {/* Hanging 3D Golden-Grid Photo Earth ornament in the top-right corner (in place of hanging stars) */}
      <div className="hanging-earth-wrap">
        <div className="hanging-earth-pendulum">
          <span className="hp-hang-cord hanging-earth-cord" aria-hidden="true" />
          <span className="hanging-earth-cap" aria-hidden="true" />
          <div className="hanging-earth-body">
            <PhotoSphere
              photos={FRAMES}
              renderSize={180}
              paused={openIdx !== null}
              onSelect={idx => setOpenIdx(idx)}
            />
          </div>
        </div>
      </div>

      {/* Top-left original brand logos (AVIF -> WebP -> PNG fallback) */}
      <div className="journey-top-logos">
        <a
          href="https://www.rachnakardesigns.com/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Rachnakar Designs"
          style={{ display: 'inline-flex', pointerEvents: 'auto' }}
        >
          <picture>
            <source srcSet={assetUrl('images/hero/logo-rachnakar-light.avif')} type="image/avif" />
            <source srcSet={assetUrl('images/hero/logo-rachnakar-light.webp')} type="image/webp" />
            <img
              src={assetUrl('images/hero/logo-rachnakar-light.png')}
              alt="Rachnakar Designs"
              width="738"
              height="233"
              loading="lazy"
              decoding="async"
              className="j-logo-rachnakar"
              draggable={false}
            />
          </picture>
        </a>
        <span className="j-logo-vline" aria-hidden="true" />
        <a
          href="https://patrikastudio.com/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Patrika Studio"
          style={{ display: 'inline-flex', pointerEvents: 'auto' }}
        >
          <picture>
            <source srcSet={assetUrl('images/hero/logo-patrika.avif')} type="image/avif" />
            <source srcSet={assetUrl('images/hero/logo-patrika.webp')} type="image/webp" />
            <img
              src={assetUrl('images/hero/logo-patrika.png')}
              alt="Patrika Studio"
              width="523"
              height="556"
              loading="lazy"
              decoding="async"
              className="j-logo-patrika"
              draggable={false}
            />
          </picture>
        </a>
      </div>

      {/* Opening serif quote */}
      <header className="journey-header">
        <p>2026 to 2027…</p>
        <p>Countless Moments…</p>
        <p>One Beautiful Journey…</p>
      </header>

      {/* Precision unified SVG curved 35mm cinema filmstrip roll with all 8 new photos */}
      <div className="journey-curve-wrap" aria-label="Curved moving filmstrip memories">
        <svg className="journey-curve-svg" viewBox={`0 0 ${VB_W} ${VB_H}`} preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="filmAcetate" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#14100d" />
              <stop offset="32%" stopColor="#090706" />
              <stop offset="56%" stopColor="#1b1510" />
              <stop offset="82%" stopColor="#0a0807" />
              <stop offset="100%" stopColor="#16110d" />
            </linearGradient>
            <linearGradient id="filmEdgeGlow" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(244,224,174,0.18)" />
              <stop offset="50%" stopColor="rgba(255,238,196,0.44)" />
              <stop offset="100%" stopColor="rgba(244,224,174,0.18)" />
            </linearGradient>
            <clipPath id="filmFrameGate">
              <rect x={-FRAME_W / 2} y={-FRAME_H / 2} width={FRAME_W} height={FRAME_H} rx="3.5" ry="3.5" />
            </clipPath>
            <clipPath id="filmSnowClip">
              <rect ref={snowClipRef} x="0" y="-40" width="760" height="460" />
            </clipPath>
            <linearGradient id="snowRidgeGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="65%" stopColor="#eaf2ff" />
              <stop offset="100%" stopColor="#c7d8ee" />
            </linearGradient>
            <linearGradient id="jcbYellow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffd75e" />
              <stop offset="55%" stopColor="#f0a81e" />
              <stop offset="100%" stopColor="#b87408" />
            </linearGradient>
          </defs>

          <path ref={pathRef} d={MAIN_PATH} fill="none" stroke="none" />
          <path ref={ribbonRef} fill="url(#filmAcetate)" />
          <path ref={topSheenRef} fill="none" stroke="url(#filmEdgeGlow)" strokeWidth="1.6" />
          <path ref={botSheenRef} fill="none" stroke="url(#filmEdgeGlow)" strokeWidth="1.6" />
          <path ref={sprocketsPathRef} fill="#f0e4c6" opacity="0.9" stroke="#f0e4c6" strokeWidth="1.8" strokeLinejoin="round" />

          {FRAMES.map((frame, i) => {
            const frameNo = String(i + 1).padStart(2, '0');
            return (
              <g
                key={i}
                ref={el => { frameRefs.current[i] = el; }}
                className="journey-svg-frame"
                role="button"
                tabIndex={0}
                aria-label={`Open memory: ${frame.title}`}
                onClick={() => setOpenIdx(i)}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setOpenIdx(i);
                  }
                }}
              >
                <rect
                  x={-FRAME_W / 2 - 2}
                  y={-FRAME_H / 2 - 2}
                  width={FRAME_W + 4}
                  height={FRAME_H + 4}
                  rx="4.5"
                  ry="4.5"
                  fill="#0b0807"
                  stroke="#e9d8b1"
                  strokeWidth="1.5"
                  className="journey-gate-border"
                />
                <image
                  href={assetUrl(`${frame.base}.webp`)}
                  x={-FRAME_W / 2}
                  y={-FRAME_H / 2}
                  width={FRAME_W}
                  height={FRAME_H}
                  preserveAspectRatio="xMidYMid meet"
                  clipPath="url(#filmFrameGate)"
                  className="journey-gate-img"
                />
                <rect
                  x={-FRAME_W / 2}
                  y={-FRAME_H / 2}
                  width={FRAME_W}
                  height={FRAME_H}
                  rx="3.5"
                  ry="3.5"
                  fill="rgba(165, 118, 56, 0.1)"
                  pointerEvents="none"
                  className="journey-gate-tint"
                />
                <line
                  x1={FRAME_W / 2 + 11.5}
                  y1={-FRAME_H / 2 + 5}
                  x2={FRAME_W / 2 + 11.5}
                  y2={FRAME_H / 2 - 5}
                  stroke="rgba(236, 214, 162, 0.22)"
                  strokeWidth="1"
                />
                <text
                  transform={`translate(${FRAME_W / 2 + 6.5} 0) rotate(-90)`}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="rgba(244, 214, 138, 0.48)"
                  fontSize="5"
                  fontFamily="monospace"
                  letterSpacing="1.2"
                >
                  {frameNo}A
                </text>
              </g>
            );
          })}

          <path ref={snowBankRef} fill="url(#snowRidgeGrad)" clipPath="url(#filmSnowClip)" pointerEvents="none" />

          {/* Festive Santa yellow JCB snow-plow driving along the top of the curved filmstrip */}
          <g ref={jcbRef} pointerEvents="none" aria-hidden="true">
            <ellipse cx="4" cy="-1" rx="34" ry="3.2" fill="rgba(0,0,0,0.45)" />
            <path d="M-32,-22 L-40,-34 L-32,-42" fill="none" stroke="#cf8a12" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="-34" cy="-29" r="6" fill="#2f6e3a" stroke="#1e4b25" strokeWidth="1" />
            <circle cx="-36" cy="-31" r="1.4" fill="#d9382e" />
            <circle cx="-31" cy="-28" r="1.2" fill="#f7d363" />
            <rect x="-26" y="-27" width="38" height="14" rx="3" fill="url(#jcbYellow)" stroke="#6e4406" strokeWidth="1" />
            <path d="M-24,-27 L-20,-48 L2,-48 L6,-27 Z" fill="#263344" stroke="#f0a81e" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M-18,-45 L-14,-29 L-6,-29 L-10,-45 Z" fill="rgba(220,240,255,0.28)" />
            <circle cx="-7" cy="-38" r="4.5" fill="#ffd9b8" />
            <path d="M-11.5,-39 Q-7,-47 -2.5,-39 Z" fill="#d62828" />
            <circle cx="-11.5" cy="-42.5" r="1.6" fill="#fff" />
            <rect x="-11.5" y="-35.5" width="9" height="4.2" rx="2" fill="#fff" />
            <rect x="-12" y="-32" width="10" height="5" rx="2" fill="#d62828" />
            <path d="M4,-28 L22,-22 L24,-12 L4,-12 Z" fill="url(#jcbYellow)" stroke="#6e4406" strokeWidth="1" />
            <rect x="13" y="-35" width="3" height="10" rx="1" fill="#3a3d42" />
            <path d="M-23,-49 Q-9,-55 5,-49" fill="none" stroke="#2f6e3a" strokeWidth="5.5" strokeLinecap="round" />
            <circle cx="-17" cy="-50.5" r="1.6" fill="#f7d363" />
            <circle cx="-1" cy="-50.5" r="1.6" fill="#f7d363" />
            <circle cx="-9" cy="-51.5" r="2.6" fill="#d92b2b" />
            <path d="M-9,-51.5 L-14,-48 M-9,-51.5 L-4,-48" stroke="#d92b2b" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M12,-21 L28,-16 L33,-8" fill="none" stroke="#e89e18" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M26,-16 L40,-13 L45,-3 L28,-2 Z" fill="url(#jcbYellow)" stroke="#6e4406" strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M29,-13 Q36,-22 43,-12 Z" fill="#f6f9ff" />
            <g ref={wheelBackRef} transform="translate(-18 -13)">
              <circle cx="0" cy="0" r="12" fill="#23262b" stroke="#111" strokeWidth="1.5" />
              <circle cx="0" cy="0" r="6.2" fill="#f0b02c" stroke="#704507" strokeWidth="1" />
              <line x1="-6" y1="0" x2="6" y2="0" stroke="#704507" strokeWidth="1.4" />
              <line x1="0" y1="-6" x2="0" y2="6" stroke="#704507" strokeWidth="1.4" />
            </g>
            <g ref={wheelFrontRef} transform="translate(9 -10)">
              <circle cx="0" cy="0" r="9.2" fill="#23262b" stroke="#111" strokeWidth="1.4" />
              <circle cx="0" cy="0" r="4.6" fill="#f0b02c" stroke="#704507" strokeWidth="1" />
              <line x1="-4.5" y1="0" x2="4.5" y2="0" stroke="#704507" strokeWidth="1.2" />
              <line x1="0" y1="-4.5" x2="0" y2="4.5" stroke="#704507" strokeWidth="1.2" />
            </g>
            {[0, 1, 2].map(k => (
              <circle key={k} ref={el => { puffRefs.current[k] = el; }} cx="44" cy="-10" r="2.5" fill="#fff" opacity="0.9" />
            ))}
          </g>
        </svg>
      </div>

      {/* Warm New Year wish below the curved filmstrip roll */}
      <footer className="journey-closing">
        <h2 className="journey-closing-title">Happy New Year</h2>
        <div className="journey-closing-divider" aria-hidden="true">
          <span />
          <svg viewBox="0 0 16 16" width="12" height="12">
            <path d="M8,1 L10,6 L15,8 L10,10 L8,15 L6,10 L1,8 L6,6 Z" fill="#f0c96c" />
          </svg>
          <span className="right" />
        </div>
        <p className="journey-closing-body">
          May you bring endless happiness, laughter, and beautiful moments to you and your family.
        </p>
        <p className="journey-closing-body" style={{ marginTop: '2.2cqw' }}>
          With warm wishes,
          <br />
          <strong>
            <a
              href="https://www.rachnakardesigns.com/"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'inherit', textDecoration: 'none', pointerEvents: 'auto' }}
            >
              Rachnakar Designs
            </a>{' '}
            &amp;{' '}
            <a
              href="https://patrikastudio.com/"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'inherit', textDecoration: 'none', pointerEvents: 'auto' }}
            >
              Patrika Studio
            </a>
          </strong>
        </p>
      </footer>

      {/* Frosted mirror white-haze credit patch at the very bottom */}
      <div className="journey-credit-wrap">
        <a
          href="https://www.rachnakardesigns.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="journey-credit-pill"
        >
          <span className="journey-credit-text">Designed By RachnakarDesigns</span>
        </a>
      </div>

      {/* Instagram-story style memory viewer modal with segmented progress bars & like button */}
      {openFrame && openIdx !== null && (
        <div
          className="story-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={openFrame.title}
          onClick={() => setOpenIdx(null)}
        >
          <div className="story-card" onClick={e => e.stopPropagation()}>
            <picture className="story-media">
              <source srcSet={assetUrl(`${openFrame.base}.avif`)} type="image/avif" />
              <source srcSet={assetUrl(`${openFrame.base}.webp`)} type="image/webp" />
              <img
                src={assetUrl(`${openFrame.base}.jpg`)}
                alt={openFrame.title}
                width={openFrame.w}
                height={openFrame.h}
                decoding="async"
                draggable={false}
              />
            </picture>
            <div className="story-scrim-top" aria-hidden="true" />
            <div className="story-scrim-bottom" aria-hidden="true" />
            <button
              type="button"
              className="story-nav-zone story-nav-prev"
              aria-label="Previous memory"
              onClick={() => goStory(-1)}
            />
            <button
              type="button"
              className="story-nav-zone story-nav-next"
              aria-label="Next memory"
              onClick={() => goStory(1)}
            />
            <div className="story-progress" aria-hidden="true">
              {FRAMES.map((_, idx) => (
                <span key={idx} className="story-progress-seg">
                  <span
                    className={`story-progress-fill ${
                      idx < openIdx ? 'is-done' : idx === openIdx ? 'is-active' : ''
                    }`}
                  />
                </span>
              ))}
            </div>
            <div className="story-header">
              <div className="story-author">
                <span className="story-avatar-ring" aria-hidden="true">
                  <span className="story-avatar-inner">
                    <picture>
                      <source srcSet={assetUrl('images/hero/rachnakar-mark.webp')} type="image/webp" />
                      <img
                        src={assetUrl('images/hero/rachnakar-mark.png')}
                        alt=""
                        width="129"
                        height="129"
                        className="story-avatar-logo"
                        decoding="async"
                        draggable={false}
                      />
                    </picture>
                  </span>
                </span>
                <div className="story-author-meta">
                  <span className="story-author-name">{openFrame.author}</span>
                  <span className="story-author-date">{openFrame.date}</span>
                </div>
              </div>
              <button
                type="button"
                className="story-close"
                aria-label="Close memory"
                onClick={() => setOpenIdx(null)}
              >
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
            <div className="story-footer">
              <div className="story-caption">
                <h3>{openFrame.title}</h3>
                <p>{openFrame.note}</p>
              </div>
              <button
                key={`like-${openIdx}-${likePopKey}`}
                type="button"
                className={`story-like-btn ${liked[openIdx] ? 'is-liked' : ''}`}
                aria-label={liked[openIdx] ? 'Unlike memory' : 'Like memory'}
                aria-pressed={Boolean(liked[openIdx])}
                onClick={e => toggleLike(openIdx, e)}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="30"
                  height="30"
                  fill={liked[openIdx] ? '#ff3b5c' : 'none'}
                  stroke={liked[openIdx] ? '#ff3b5c' : '#ffffff'}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 21s-6.9-4.35-9.5-8.6C.6 9.1 2.2 5 6.2 4.5c2.2-.3 4.2.9 5.8 2.8 1.6-1.9 3.6-3.1 5.8-2.8 4 .5 5.6 4.6 3.7 7.9C18.9 16.65 12 21 12 21z" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
