import { useEffect, useRef, useState } from 'react';

// Matches intro-bg.jpg (978 x 1608) aspect ratio at a lightweight resolution
const W = 600;
const H = 986;
const HORIZON = Math.round(H * 0.8); // 789 — exact Taj Mahal waterline
const WATER_H = H - HORIZON; // 197
const CENTER = { x: W / 2, y: 315 };
const LAUNCH_Y = 740; // Behind the Taj Mahal dome & building
const DURATION = 12.0;
const MIDNIGHT = 2.25;
const YEAR_TEXT = '2027';
const WISH_TEXT = 'Happy New Year';
const FIXED_DT = 1 / 30;
const ALPHA_BUCKETS = 6;

const SCHEDULE: ReadonlyArray<[number, number, number, number, number, number, [number, number, number]]> = [
  [MIDNIGHT, 300, 315, 230, 52, 240, [255, 217, 107]],
  [2.7, 145, 230, 110, 28, 128, [89, 217, 255]],
  [2.95, 455, 235, 110, 28, 128, [255, 107, 115]],
  [3.25, 225, 165, 105, 26, 118, [115, 255, 140]],
  [3.55, 385, 175, 105, 26, 122, [255, 224, 115]],
  [3.85, 115, 385, 95, 24, 112, [250, 122, 235]],
  [4.15, 485, 380, 95, 24, 112, [255, 166, 77]],
  [5.5, 110, 130, 90, 26, 102, [255, 89, 102]],
  [5.85, 490, 125, 90, 26, 102, [89, 184, 255]],
  [6.25, 155, 465, 95, 26, 108, [89, 255, 148]],
  [6.6, 445, 465, 95, 26, 108, [255, 209, 89]],
  [7.0, 95, 320, 85, 24, 98, [242, 115, 255]],
  [7.35, 505, 315, 85, 24, 98, [255, 153, 64]],
  [7.8, 300, 515, 115, 32, 126, [255, 235, 153]],
];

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

function randNormal(rng: Rng, mean = 0, std = 1) {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return mean + std * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * Flood-fills from the top edge through dark night-sky pixels so the Taj Mahal,
 * minarets, dome, trees, and lamps stay opaque in front of the fireworks.
 */
function buildForegroundMask(bgCanvas: HTMLCanvasElement): HTMLCanvasElement {
  const fgCanvas = makeCanvas(W, HORIZON);
  const fgCtx = fgCanvas.getContext('2d')!;
  fgCtx.drawImage(bgCanvas, 0, 0, W, HORIZON, 0, 0, W, HORIZON);

  const img = fgCtx.getImageData(0, 0, W, HORIZON);
  const data = img.data;
  const total = W * HORIZON;
  const visited = new Uint8Array(total);
  const stack = new Int32Array(total);
  let sp = 0;

  function isSky(idx: number) {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const lum = r * 0.299 + g * 0.587 + b * 0.114;
    return lum < 46 && b >= r - 2;
  }

  for (let x = 0; x < W; x++) {
    if (isSky(x)) {
      visited[x] = 1;
      stack[sp++] = x;
    }
  }

  while (sp > 0) {
    const idx = stack[--sp];
    data[idx * 4 + 3] = 0;

    const x = idx % W;
    const y = (idx - x) / W;

    if (x > 0) {
      const n = idx - 1;
      if (!visited[n] && isSky(n)) {
        visited[n] = 1;
        stack[sp++] = n;
      }
    }
    if (x + 1 < W) {
      const n = idx + 1;
      if (!visited[n] && isSky(n)) {
        visited[n] = 1;
        stack[sp++] = n;
      }
    }
    if (y > 0) {
      const n = idx - W;
      if (!visited[n] && isSky(n)) {
        visited[n] = 1;
        stack[sp++] = n;
      }
    }
    if (y + 1 < HORIZON) {
      const n = idx + W;
      if (!visited[n] && isSky(n)) {
        visited[n] = 1;
        stack[sp++] = n;
      }
    }
  }

  for (let y = 1; y < HORIZON - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const idx = y * W + x;
      if (data[idx * 4 + 3] === 0) continue;
      const touchingSky =
        data[(idx - 1) * 4 + 3] === 0 ||
        data[(idx + 1) * 4 + 3] === 0 ||
        data[(idx - W) * 4 + 3] === 0;
      if (touchingSky) {
        data[idx * 4 + 3] = 190;
      }
    }
  }

  fgCtx.putImageData(img, 0, 0);
  return fgCanvas;
}

type TextPoints = { xs: Float32Array; ys: Float32Array; ph: Float32Array; n: number };

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  color: string;
  grav: number;
  drag: number;
};

class ParticleSystem {
  list: Particle[] = [];

  reset() {
    this.list.length = 0;
  }

  spawnOne(
    x: number,
    y: number,
    vx: number,
    vy: number,
    life: number,
    color: string,
    grav = 55,
    drag = 1.4,
  ) {
    this.list.push({ x, y, vx, vy, age: 0, life, color, grav, drag });
  }

  burst(
    cx: number,
    cy: number,
    n: number,
    smin: number,
    smax: number,
    rgb: [number, number, number],
    rng: Rng,
    lifeMin = 1.1,
    lifeMax = 2.0,
    grav = 52,
  ) {
    for (let i = 0; i < n; i++) {
      const angle = rng() * Math.PI * 2;
      const rad = Math.sqrt(0.08 + rng() * 0.92);
      const speed = smin + (smax - smin) * rad;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const life = lifeMin + rng() * (lifeMax - lifeMin);
      const boost = 0.85 + rng() * 0.4;
      const r = Math.min(255, (rgb[0] * boost) | 0);
      const g = Math.min(255, (rgb[1] * boost) | 0);
      const b = Math.min(255, (rgb[2] * boost) | 0);
      this.spawnOne(cx, cy, vx, vy, life, `rgb(${r},${g},${b})`, grav, 1.35);
    }
  }

  step(dt: number) {
    const list = this.list;
    let write = 0;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      p.age += dt;
      if (p.age >= p.life) continue;
      const damp = Math.exp(-p.drag * dt);
      p.vx *= damp;
      p.vy = p.vy * damp + p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      list[write++] = p;
    }
    list.length = write;
  }

  draw(targetCtx: CanvasRenderingContext2D, t: number) {
    const list = this.list;
    targetCtx.save();
    targetCtx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const frac = 1 - p.age / p.life;
      if (frac <= 0) continue;
      const twinkle = 0.78 + 0.22 * Math.sin(t * 26 + p.x * 0.2);
      const alpha = Math.pow(frac, 1.25) * twinkle;
      if (alpha <= 0.03) continue;
      targetCtx.globalAlpha = alpha;
      targetCtx.fillStyle = p.color;
      targetCtx.fillRect(p.x - 1, p.y - 1, 2.2, 2.2);
    }
    targetCtx.globalAlpha = 1;
    targetCtx.restore();
  }
}

export default function FireworksIntro({
  onComplete,
  onStart,
  started = false,
}: {
  onComplete?: () => void;
  onStart?: () => void;
  started?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<'idle' | 'playing' | 'ended'>('idle');
  const startPlaybackRef = useRef<() => void>(() => {});
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const onStartRef = useRef(onStart);
  onStartRef.current = onStart;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const bgCanvas = makeCanvas(W, H);
    const bgCtx = bgCanvas.getContext('2d', { alpha: false })!;
    let tajFgCanvas: HTMLCanvasElement | null = null;
    let bgLoaded = false;

    const trailCanvas = makeCanvas(W, HORIZON);
    const trailCtx = trailCanvas.getContext('2d')!;
    const instantCanvas = makeCanvas(W, HORIZON);
    const instantCtx = instantCanvas.getContext('2d')!;
    const glowCanvas = makeCanvas(W, HORIZON);
    const glowCtx = glowCanvas.getContext('2d')!;
    const skyCompositeCanvas = makeCanvas(W, HORIZON);
    const skyCompositeCtx = skyCompositeCanvas.getContext('2d')!;
    const tightCanvas = makeCanvas(W / 2, Math.floor(HORIZON / 2));
    const tightCtx = tightCanvas.getContext('2d')!;
    const wideCanvas = makeCanvas(Math.floor(W / 5), Math.floor(HORIZON / 5));
    const wideCtx = wideCanvas.getContext('2d')!;

    const grad = bgCtx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#04060d');
    grad.addColorStop(1, '#0c1324');
    bgCtx.fillStyle = grad;
    bgCtx.fillRect(0, 0, W, H);

    let disposed = false;
    const bgImage = new Image();
    bgImage.src = '/images/intro-bg.jpg';
    bgImage.onload = () => {
      if (disposed) return;
      bgCtx.drawImage(bgImage, 0, 0, W, H);
      tajFgCanvas = buildForegroundMask(bgCanvas);
      bgLoaded = true;
      renderComposite(simTime);
    };

    function sampleTextPoints(text: string, fontSize: number, cx: number, cy: number, nPoints: number, rng: Rng): TextPoints {
      const mask = makeCanvas(W, HORIZON);
      const mctx = mask.getContext('2d')!;
      mctx.fillStyle = '#000';
      mctx.fillRect(0, 0, W, HORIZON);
      mctx.fillStyle = '#fff';
      mctx.font = `700 ${fontSize}px Georgia, "Times New Roman", serif`;
      mctx.textAlign = 'center';
      mctx.textBaseline = 'middle';
      mctx.fillText(text, cx, cy);

      const data = mctx.getImageData(0, 0, W, HORIZON).data;
      const coords: number[] = [];
      for (let y = 0; y < HORIZON; y += 2) {
        for (let x = 0; x < W; x += 2) {
          if (data[(y * W + x) * 4] > 128) coords.push(x, y);
        }
      }
      const total = coords.length / 2;
      const xs = new Float32Array(nPoints);
      const ys = new Float32Array(nPoints);
      const ph = new Float32Array(nPoints);
      for (let i = 0; i < nPoints; i++) {
        const pick = Math.floor(rng() * total) * 2;
        xs[i] = coords[pick] + (rng() * 1.2 - 0.6);
        ys[i] = coords[pick + 1] + (rng() * 1.2 - 0.6);
        ph[i] = rng() * Math.PI * 2;
      }
      return { xs, ys, ph, n: nPoints };
    }

    const textRng = createRng(202703);
    const countdownPts: Record<'3' | '2' | '1', TextPoints> = {
      '3': sampleTextPoints('3', 148, 475, 220, 620, textRng),
      '2': sampleTextPoints('2', 148, 475, 220, 620, textRng),
      '1': sampleTextPoints('1', 148, 475, 220, 620, textRng),
    };
    const yearPts = sampleTextPoints(YEAR_TEXT, 168, W / 2, 375, 1750, textRng);
    const wishPts = sampleTextPoints(WISH_TEXT, 54, W / 2, 225, 950, textRng);

    const buckets: number[][] = Array.from({ length: ALPHA_BUCKETS }, () => []);

    function drawTextParticles(targetCtx: CanvasRenderingContext2D, pts: TextPoints, color: string, t: number, freq: number, fade: number) {
      for (let b = 0; b < ALPHA_BUCKETS; b++) buckets[b].length = 0;
      for (let i = 0; i < pts.n; i++) {
        const tw = (0.45 + 0.55 * Math.sin(t * freq + pts.ph[i])) * fade;
        if (tw <= 0.05) continue;
        let b = (tw * ALPHA_BUCKETS) | 0;
        if (b >= ALPHA_BUCKETS) b = ALPHA_BUCKETS - 1;
        buckets[b].push(i);
      }

      targetCtx.save();
      targetCtx.globalCompositeOperation = 'lighter';
      targetCtx.fillStyle = color;
      for (let b = 0; b < ALPHA_BUCKETS; b++) {
        const indices = buckets[b];
        if (indices.length === 0) continue;
        targetCtx.globalAlpha = (b + 0.65) / ALPHA_BUCKETS;
        targetCtx.beginPath();
        for (let k = 0; k < indices.length; k++) {
          const i = indices[k];
          targetCtx.rect(pts.xs[i] - 0.8, pts.ys[i] - 0.8, 1.8, 1.8);
        }
        targetCtx.fill();
      }
      targetCtx.globalAlpha = 1;
      targetCtx.restore();
    }

    // Seeded shining stars in the upper night sky (visible before & during fireworks)
    const starRng = createRng(202799);
    const stars: Array<{ x: number; y: number; size: number; phase: number; speed: number; tint: string; glint: boolean }> = [];
    for (let i = 0; i < 85; i++) {
      const bright = i < 12;
      stars.push({
        x: starRng() * W,
        y: starRng() * (HORIZON * 0.74),
        size: bright ? 1.8 + starRng() * 0.9 : 0.8 + starRng() * 1.1,
        phase: starRng() * Math.PI * 2,
        speed: 1.4 + starRng() * 2.4,
        tint: starRng() < 0.35 ? 'rgb(255, 236, 186)' : 'rgb(225, 236, 255)',
        glint: bright,
      });
    }

    function drawShiningStars(targetCtx: CanvasRenderingContext2D, clock: number) {
      targetCtx.save();
      targetCtx.globalCompositeOperation = 'screen';
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const tw = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(clock * s.speed + s.phase), 1.8);
        targetCtx.globalAlpha = tw * (s.glint ? 0.95 : 0.75);
        targetCtx.fillStyle = s.tint;
        targetCtx.beginPath();
        targetCtx.arc(s.x, s.y, s.size * (0.75 + 0.3 * tw), 0, Math.PI * 2);
        targetCtx.fill();

        if (s.glint && tw > 0.45) {
          const arm = s.size * (2.6 + 2.2 * tw);
          targetCtx.strokeStyle = s.tint;
          targetCtx.lineWidth = 0.7;
          targetCtx.globalAlpha = (tw - 0.35) * 0.8;
          targetCtx.beginPath();
          targetCtx.moveTo(s.x - arm, s.y);
          targetCtx.lineTo(s.x + arm, s.y);
          targetCtx.moveTo(s.x, s.y - arm);
          targetCtx.lineTo(s.x, s.y + arm);
          targetCtx.stroke();
        }
      }
      targetCtx.globalAlpha = 1;
      targetCtx.restore();
    }

    const ps = new ParticleSystem();
    let simRng = createRng(2027);
    const fired = new Array(SCHEDULE.length).fill(false);
    let rainReleased = false;
    let simTime = 0;
    let starTime = 0;
    let accumulator = 0;
    let playing = false;
    let inView = true;
    let pageVisible = !document.hidden;
    let lastRaf = performance.now();
    let lastStarDraw = 0;
    let rafId = 0;

    function resetSimulation() {
      simTime = 0;
      accumulator = 0;
      simRng = createRng(2027);
      fired.fill(false);
      rainReleased = false;
      ps.reset();
      trailCtx.clearRect(0, 0, W, HORIZON);
      instantCtx.clearRect(0, 0, W, HORIZON);
    }

    function stepFrame(t: number) {
      const fadeOut = t >= 8.8 ? 0.08 : 0.13;
      trailCtx.save();
      trailCtx.globalCompositeOperation = 'destination-out';
      trailCtx.fillStyle = `rgba(0, 0, 0, ${fadeOut})`;
      trailCtx.fillRect(0, 0, W, HORIZON);
      trailCtx.restore();

      instantCtx.clearRect(0, 0, W, HORIZON);

      if (t < MIDNIGHT) {
        const digit = t < 0.75 ? '3' : t < 1.5 ? '2' : '1';
        const pts = countdownPts[digit];
        const localT = (t % 0.75) / 0.75;
        const env = Math.pow(Math.sin(localT * Math.PI), 0.4);
        drawTextParticles(instantCtx, pts, 'rgb(255,209,92)', t, 20.0, env);

        const u = t / MIDNIGHT;
        const ry = LAUNCH_Y - (LAUNCH_Y - CENTER.y) * (1 - Math.pow(1 - u, 2.2));
        trailCtx.save();
        trailCtx.globalCompositeOperation = 'lighter';
        trailCtx.fillStyle = 'rgb(255, 235, 185)';
        trailCtx.fillRect(CENTER.x - 2, ry - 1.5, 4, 3);
        trailCtx.restore();

        for (let i = 0; i < 10; i++) {
          ps.spawnOne(
            CENTER.x + randNormal(simRng, 0, 2.2),
            ry + 4,
            randNormal(simRng, 0, 16),
            26 + simRng() * 68,
            0.35 + simRng() * 0.45,
            'rgb(255,199,82)',
            75,
            0.9,
          );
        }
      }

      for (let i = 0; i < SCHEDULE.length; i++) {
        const [bt, bx, by, n, smin, smax, rgb] = SCHEDULE[i];
        if (!fired[i] && t >= bt) {
          ps.burst(bx, by, n, smin, smax, rgb, simRng);
          fired[i] = true;
        }
      }

      if (t >= 4.8 && t < 8.8) {
        const fade = Math.min(1, (t - 4.8) / 0.65);
        drawTextParticles(instantCtx, yearPts, 'rgb(255,214,97)', t, 16.0, fade);
        drawTextParticles(instantCtx, wishPts, 'rgb(255,245,224)', t, 18.0, fade);
      }

      if (t >= 8.8 && !rainReleased) {
        const totalYear = yearPts.n;
        const totalAll = totalYear + wishPts.n;
        for (let i = 0; i < 150; i++) {
          const idx = Math.floor(simRng() * totalAll);
          const px = idx < totalYear ? yearPts.xs[idx] : wishPts.xs[idx - totalYear];
          const py = idx < totalYear ? yearPts.ys[idx] : wishPts.ys[idx - totalYear];
          ps.spawnOne(
            px,
            py,
            randNormal(simRng, 0, 10),
            -12 + simRng() * 40,
            2.6 + simRng() * 1.2,
            'rgb(255,229,115)',
            140,
            0.45,
          );
        }
        rainReleased = true;
      }

      ps.step(FIXED_DT);
      ps.draw(trailCtx, t);
    }

    function renderComposite(t: number) {
      glowCtx.clearRect(0, 0, W, HORIZON);
      glowCtx.drawImage(trailCanvas, 0, 0);
      glowCtx.save();
      glowCtx.globalCompositeOperation = 'lighter';
      glowCtx.drawImage(instantCanvas, 0, 0);
      glowCtx.restore();

      skyCompositeCtx.clearRect(0, 0, W, HORIZON);
      skyCompositeCtx.drawImage(glowCanvas, 0, 0);
      skyCompositeCtx.save();
      skyCompositeCtx.globalCompositeOperation = 'lighter';

      tightCtx.clearRect(0, 0, tightCanvas.width, tightCanvas.height);
      tightCtx.drawImage(glowCanvas, 0, 0, tightCanvas.width, tightCanvas.height);
      skyCompositeCtx.globalAlpha = 0.55;
      skyCompositeCtx.drawImage(tightCanvas, 0, 0, W, HORIZON);

      wideCtx.clearRect(0, 0, wideCanvas.width, wideCanvas.height);
      wideCtx.drawImage(tightCanvas, 0, 0, wideCanvas.width, wideCanvas.height);
      skyCompositeCtx.globalAlpha = 0.62;
      skyCompositeCtx.drawImage(wideCanvas, 0, 0, W, HORIZON);
      skyCompositeCtx.restore();

      ctx!.drawImage(bgCanvas, 0, 0);
      drawShiningStars(ctx!, starTime);

      ctx!.save();
      ctx!.globalCompositeOperation = 'screen';
      ctx!.drawImage(skyCompositeCanvas, 0, 0);
      ctx!.restore();

      if (bgLoaded && tajFgCanvas) {
        ctx!.drawImage(tajFgCanvas, 0, 0);
      }

      ctx!.save();
      ctx!.globalCompositeOperation = 'screen';
      const strip = 4;
      for (let r = 0; r < WATER_H; r += strip) {
        const srcY = HORIZON - strip - r * 3.1;
        if (srcY < 0) break;
        const shift = Math.sin(r * 0.28 + t * 4.2) * (1.2 + r * 0.045);
        ctx!.globalAlpha = (1.0 - (r / WATER_H) * 0.72) * 0.58;
        ctx!.setTransform(1, 0, 0, -1, shift, HORIZON + r + strip);
        ctx!.drawImage(skyCompositeCanvas, 0, srcY, W, strip, 0, 0, W, strip);
      }
      ctx!.setTransform(1, 0, 0, 1, 0, 0);
      ctx!.restore();
    }

    function shouldAnimate() {
      return inView && pageVisible;
    }

    function scheduleTick() {
      if (rafId === 0 && shouldAnimate()) {
        lastRaf = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    }

    function tick(now: number) {
      rafId = 0;
      if (!shouldAnimate()) return;

      const elapsed = Math.min(0.1, (now - lastRaf) / 1000);
      lastRaf = now;
      starTime += elapsed;

      if (playing) {
        accumulator += elapsed;
        let stepped = false;
        while (accumulator >= FIXED_DT) {
          stepFrame(simTime);
          simTime += FIXED_DT;
          accumulator -= FIXED_DT;
          stepped = true;
          if (simTime >= DURATION) {
            playing = false;
            setStatus('ended');
            onCompleteRef.current?.();
            break;
          }
        }
        if (stepped) renderComposite(simTime);
        if (!playing && onCompleteRef.current) return;
      } else if (now - lastStarDraw >= 55) {
        lastStarDraw = now;
        renderComposite(simTime);
      }

      rafId = requestAnimationFrame(tick);
    }

    function startPlayback() {
      resetSimulation();
      playing = true;
      setStatus('playing');
      onStartRef.current?.();
      renderComposite(simTime);
      scheduleTick();
    }
    startPlaybackRef.current = startPlayback;

    function onVisibilityChange() {
      pageVisible = !document.hidden;
      scheduleTick();
    }

    const observer = new IntersectionObserver(
      entries => {
        inView = entries[0]?.isIntersecting ?? true;
        scheduleTick();
      },
      { threshold: 0.05 },
    );
    observer.observe(container);
    document.addEventListener('visibilitychange', onVisibilityChange);

    renderComposite(simTime);
    scheduleTick();

    return () => {
      disposed = true;
      if (rafId !== 0) cancelAnimationFrame(rafId);
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (started && status === 'idle') {
      startPlaybackRef.current();
    }
  }, [started, status]);

  function handleActivate() {
    if (status === 'idle') {
      startPlaybackRef.current();
    }
  }

  return (
    <div
      ref={containerRef}
      className="fireworks-intro"
      role="button"
      tabIndex={0}
      aria-label={status === 'playing' ? 'Happy New Year 2027 fireworks animation playing' : 'Tap to play fireworks animation'}
      onClick={handleActivate}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleActivate();
        }
      }}
    >
      <canvas ref={canvasRef} width={W} height={H} className="fireworks-canvas" />
    </div>
  );
}
