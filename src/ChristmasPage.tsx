import { useEffect, useRef, useState } from 'react';
import { assetUrl } from './asset';

const W = 600;
const H = 1068;
const SKY_H = Math.round(H * 0.56);
// Bonfire pit flame center matching hero-bg video fire pit
const FIRE_X = W * 0.525;
const FIRE_Y = H * 0.945;

const FW_COLORS: ReadonlyArray<[number, number, number]> = [
  [255, 222, 128], // champagne gold
  [255, 168, 86],  // warm amber
  [255, 128, 152], // rose burst
  [148, 214, 255], // soft moonlight blue
  [255, 240, 185], // warm ivory spark
];

type FwParticle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  color: string;
};

type SkyShot = {
  x: number;
  y: number;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  age: number;
  dur: number;
  color: string;
  rgb: readonly [number, number, number];
  silent?: boolean;
};

type TapSpark = {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  color: string;
};

type BlastFlash = {
  x: number;
  y: number;
  age: number;
  life: number;
  radius: number;
};

type Ember = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  age: number;
  life: number;
  hue: number;
  wobble: number;
};

type Star = {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  glint: boolean;
  tint: string;
};

function createRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let sharedAudioCtx: AudioContext | null = null;
function getAudioCtx() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) sharedAudioCtx = new Ctx();
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/** Plays a crisp, shimmering bell chime when tapping a hanging golden star */
function playStarChime(variant: 'long' | 'short') {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = variant === 'long' ? [1046.5, 1318.5, 1568.0, 2093.0] : [1318.5, 1568.0, 1975.5, 2637.0];

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = idx === 0 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, now + idx * 0.035);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.008, now + idx * 0.035 + 0.9);

    const peak = (0.14 / (idx + 1)) * 0.85;
    const t0 = now + idx * 0.035;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.15 - idx * 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 1.25);
  });
}

/** Fast crisp sky-shot launch whistle */
function playSkyShotLaunch() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(320, now);
  osc.frequency.exponentialRampToValueAtTime(1650, now + 0.24);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.032, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.28);
}

/** Snappy soft firework blast pop when the sky shot explodes */
function playSkyShotBoom() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(150, now);
  osc.frequency.exponentialRampToValueAtTime(38, now + 0.24);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.11, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.28);
}

/** Soft warm sparkle pop when releasing sparks from the bonfire */
function playSparkPop() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(540, now);
  osc.frequency.exponentialRampToValueAtTime(1420, now + 0.18);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.045, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.26);
}

export default function ChristmasPage({
  loadVideo = true,
  startPlay = true,
}: {
  loadVideo?: boolean;
  startPlay?: boolean;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const burstRef = useRef<((cx?: number, cy?: number, count?: number) => void) | null>(null);
  const skyShotRef = useRef<((tx: number, ty: number) => void) | null>(null);
  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const movedRef = useRef(false);
  const [shineLongKey, setShineLongKey] = useState(0);
  const [shineShortKey, setShineShortKey] = useState(0);

  function ensureHeroPlay() {
    const vid = videoRef.current;
    if (!vid || !loadVideo || !startPlay || document.hidden) return;
    vid.muted = true;
    vid.loop = true;
    if (vid.ended) vid.currentTime = 0;
    if (vid.paused) {
      vid.play().catch(() => {});
    }
  }

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !loadVideo) return;
    vid.muted = true;
    vid.loop = true;
    if (startPlay) ensureHeroPlay();
  }, [loadVideo]);

  useEffect(() => {
    const stage = stageRef.current;
    const vid = videoRef.current;
    if (stage && startPlay) stage.classList.add('play');
    if (!vid) return;
    if (startPlay && loadVideo) {
      ensureHeroPlay();
    } else if (!startPlay) {
      vid.pause();
    }
  }, [startPlay, loadVideo]);

  useEffect(() => {
    if (!startPlay) return;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    // Pre-bake tall, bright golden-orange bonfire flame tongue sprite (zero createRadialGradient in rAF!)
    const flameSprite = document.createElement('canvas');
    flameSprite.width = 64;
    flameSprite.height = 140;
    const fsCtx = flameSprite.getContext('2d')!;
    const fGrad = fsCtx.createRadialGradient(32, 92, 2, 32, 74, 62);
    fGrad.addColorStop(0, 'rgba(255, 255, 232, 0.85)');
    fGrad.addColorStop(0.22, 'rgba(255, 218, 88, 0.68)');
    fGrad.addColorStop(0.52, 'rgba(255, 132, 24, 0.34)');
    fGrad.addColorStop(0.82, 'rgba(255, 72, 10, 0.08)');
    fGrad.addColorStop(1, 'rgba(255, 50, 0, 0)');
    fsCtx.fillStyle = fGrad;
    fsCtx.fillRect(0, 0, 64, 140);

    // Pre-bake reusable blast flash glow sprite once for instant zero-cost firework booms
    const flashSprite = document.createElement('canvas');
    flashSprite.width = 96;
    flashSprite.height = 96;
    const flCtx = flashSprite.getContext('2d')!;
    const flGrad = flCtx.createRadialGradient(48, 48, 2, 48, 48, 48);
    flGrad.addColorStop(0, 'rgba(255, 255, 240, 0.95)');
    flGrad.addColorStop(0.3, 'rgba(255, 224, 140, 0.62)');
    flGrad.addColorStop(0.65, 'rgba(255, 160, 68, 0.18)');
    flGrad.addColorStop(1, 'rgba(255, 120, 40, 0)');
    flCtx.fillStyle = flGrad;
    flCtx.fillRect(0, 0, 96, 96);

    const rng = createRng(202702);
    const stars: Star[] = Array.from({ length: 120 }, (_, i) => {
      const glint = i < 18;
      return {
        x: rng() * W,
        y: rng() * (H * 0.48),
        r: glint ? 1.65 + rng() * 1.1 : 0.65 + rng() * 1.1,
        phase: rng() * Math.PI * 2,
        speed: 1.4 + rng() * 2.8,
        glint,
        tint:
          rng() < 0.42
            ? 'rgb(255, 236, 184)'
            : rng() < 0.65
              ? 'rgb(212, 228, 255)'
              : 'rgb(255, 255, 255)',
      };
    });

    const trailCanvas = document.createElement('canvas');
    trailCanvas.width = W;
    trailCanvas.height = SKY_H;
    const trailCtx = trailCanvas.getContext('2d')!;

    const embers: Ember[] = [];
    const fwParticles: FwParticle[] = [];
    const skyShots: SkyShot[] = [];
    const tapSparks: TapSpark[] = [];
    const blastFlashes: BlastFlash[] = [];
    let rafId = 0;
    let inView = true;
    let pageVisible = !document.hidden;
    let lastNow = performance.now();
    let clock = 0;
    let spawnAcc = 0;
    let nextBurst = 0.35;

    function spawnSkyFirework(cx?: number, cy?: number) {
      if (fwParticles.length > 160) return;
      const bx = cx ?? (W * (0.42 + rng() * 0.48));
      const by = cy ?? (H * (0.09 + rng() * 0.24));
      const rgb = FW_COLORS[Math.floor(rng() * FW_COLORS.length)];
      const count = 38 + Math.floor(rng() * 24);
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.14;
        const speed = 34 + Math.sqrt(rng()) * 112;
        const boost = 0.85 + rng() * 0.32;
        const r = Math.min(255, (rgb[0] * boost) | 0);
        const g = Math.min(255, (rgb[1] * boost) | 0);
        const b = Math.min(255, (rgb[2] * boost) | 0);
        fwParticles.push({
          x: bx,
          y: by,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          age: 0,
          life: 1.05 + rng() * 0.9,
          color: `rgb(${r},${g},${b})`,
        });
      }
    }

    // Immediate opening firework bursts framing the sky wish text
    spawnSkyFirework(W * 0.62, H * 0.15);
    spawnSkyFirework(W * 0.46, H * 0.25);

    function spawnEmber(ox = FIRE_X, oy = FIRE_Y, burst = false) {
      if (embers.length >= (burst ? 160 : 120)) return;
      const spreadX = burst ? 44 : 24;
      const angle = burst
        ? -Math.PI / 2 + (rng() - 0.5) * 1.15
        : -Math.PI / 2 + (rng() - 0.5) * 0.38;
      const speed = burst
        ? 145 + rng() * 265
        : 65 + rng() * 118;
      embers.push({
        x: ox + (rng() - 0.5) * spreadX,
        y: oy - (burst ? 0 : 18) + (rng() - 0.5) * (burst ? 18 : 16),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: burst ? 1.8 + rng() * 2.9 : 1.0 + rng() * 1.75,
        age: 0,
        life: burst ? 1.2 + rng() * 1.35 : 1.45 + rng() * 1.5,
        hue: 28 + rng() * 26,
        wobble: rng() * Math.PI * 2,
      });
    }

    function spawnSparkBurst(cx = FIRE_X, cy = FIRE_Y, count = 46) {
      for (let i = 0; i < count; i++) {
        spawnEmber(cx, cy, true);
      }
    }
    burstRef.current = spawnSparkBurst;

    function launchSkyShot(tx: number, ty: number, silent = false) {
      if (skyShots.length >= 6) skyShots.shift();
      const rgb = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)];
      // Launch from behind the central treeline (~49% height, between the two buildings)
      const sx = W * (0.40 + Math.random() * 0.22);
      const sy = H * 0.49;
      const clampedX = Math.max(28, Math.min(W - 28, tx));
      const clampedY = Math.max(36, Math.min(H * 0.34, ty));
      skyShots.push({
        x: sx,
        y: sy,
        sx,
        sy,
        tx: clampedX,
        ty: clampedY,
        age: 0,
        dur: silent ? 0.42 + Math.random() * 0.16 : 0.26 + Math.random() * 0.08,
        color: `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`,
        rgb,
        silent,
      });
      if (!silent) playSkyShotLaunch();
    }
    skyShotRef.current = (tx, ty) => launchSkyShot(tx, ty, false);

    function explodeSkyShot(shot: SkyShot) {
      if (!shot.silent) playSkyShotBoom();
      if (blastFlashes.length < 6) {
        blastFlashes.push({
          x: shot.tx,
          y: shot.ty,
          age: 0,
          life: 0.28,
          radius: 135,
        });
      }
      // Keep particle cap safe for low-end mobile GPUs
      if (tapSparks.length > 220) {
        tapSparks.splice(0, tapSparks.length - 160);
      }
      const rgb = shot.rgb;
      const outerCount = 42;
      const innerCount = 20;
      for (let i = 0; i < outerCount; i++) {
        const angle = (i / outerCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
        const speed = 155 + Math.random() * 145;
        const boost = 0.9 + Math.random() * 0.28;
        const r = Math.min(255, (rgb[0] * boost) | 0);
        const g = Math.min(255, (rgb[1] * boost) | 0);
        const b = Math.min(255, (rgb[2] * boost) | 0);
        tapSparks.push({
          x: shot.tx,
          y: shot.ty,
          px: shot.tx,
          py: shot.ty,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          age: 0,
          life: 0.72 + Math.random() * 0.42,
          size: 2.2 + Math.random() * 1.4,
          color: `rgb(${r},${g},${b})`,
        });
      }
      for (let i = 0; i < innerCount; i++) {
        const angle = (i / innerCount) * Math.PI * 2 + Math.random() * 0.2;
        const speed = 55 + Math.random() * 80;
        tapSparks.push({
          x: shot.tx,
          y: shot.ty,
          px: shot.tx,
          py: shot.ty,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          age: 0,
          life: 0.48 + Math.random() * 0.28,
          size: 1.9 + Math.random() * 1.1,
          color: 'rgb(255,248,214)',
        });
      }
    }

    // Seed ambient rising embers immediately
    for (let i = 0; i < 24; i++) {
      spawnEmber();
      embers[i].age = rng() * 1.2;
      embers[i].y -= rng() * 160;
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
      const elapsed = (now - lastNow) / 1000;
      // Pace decorative FX canvas to ~33fps so the phone GPU gives full priority to smooth hero video playback
      if (elapsed < 0.028) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.05, elapsed);
      lastNow = now;
      clock += dt;

      // Lively steady plume of golden bonfire sparks drifting upward
      spawnAcc += dt * 26;
      while (spawnAcc >= 1) {
        spawnAcc -= 1;
        spawnEmber();
      }

      // Periodically launch automatic sky shots into the upper sky (silent so no unprompted audio)
      if (clock >= nextBurst) {
        spawnSkyFirework();
        launchSkyShot(W * (0.28 + rng() * 0.54), H * (0.08 + rng() * 0.2), true);
        nextBurst = clock + 1.05 + rng() * 0.9;
      }

      // Clear offscreen trail canvas completely once particles finish so zero residual alpha ghosts remain
      if (fwParticles.length === 0) {
        trailCtx.globalCompositeOperation = 'source-over';
        trailCtx.clearRect(0, 0, W, SKY_H);
      } else {
        // Fast clean decay avoiding 8-bit destination-out quantization ghosting
        trailCtx.save();
        trailCtx.globalCompositeOperation = 'destination-out';
        trailCtx.fillStyle = 'rgba(0,0,0,0.22)';
        trailCtx.fillRect(0, 0, W, SKY_H);
        trailCtx.restore();
      }

      trailCtx.save();
      trailCtx.globalCompositeOperation = 'lighter';
      let fpw = 0;
      for (let i = 0; i < fwParticles.length; i++) {
        const p = fwParticles[i];
        p.age += dt;
        if (p.age >= p.life) continue;
        const damp = Math.exp(-1.38 * dt);
        p.vx *= damp;
        p.vy = p.vy * damp + 40 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const alpha = Math.pow(1 - p.age / p.life, 1.25) * 0.85;
        trailCtx.globalAlpha = alpha;
        trailCtx.fillStyle = p.color;
        trailCtx.fillRect(p.x - 1, p.y - 1, 2.3, 2.3);
        fwParticles[fpw++] = p;
      }
      fwParticles.length = fpw;
      trailCtx.restore();

      // Always reset composite state before clearing main canvas so no previous frame lingers
      ctx!.globalAlpha = 1;
      ctx!.globalCompositeOperation = 'source-over';
      ctx!.clearRect(0, 0, W, H);

      // 1. Animated shining dot stars (ultra-fast fillRect for dots, crisp glints on top stars)
      ctx!.save();
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const tw = 0.2 + 0.8 * Math.pow(0.5 + 0.5 * Math.sin(clock * s.speed + s.phase), 1.85);
        ctx!.globalAlpha = tw * (s.glint ? 0.96 : 0.78);
        ctx!.fillStyle = s.tint;
        const sz = s.r * (1.4 + 0.6 * tw);
        ctx!.fillRect(s.x - sz * 0.5, s.y - sz * 0.5, sz, sz);

        if (s.glint && tw > 0.45) {
          const arm = s.r * (2.5 + 2.4 * tw);
          ctx!.globalAlpha = (tw - 0.35) * 0.88;
          ctx!.fillRect(s.x - arm, s.y - 0.45, arm * 2, 0.9);
          ctx!.fillRect(s.x - 0.45, s.y - arm, 0.9, arm * 2);
        }
      }
      ctx!.restore();

      // 1b. Live sky fireworks glowing softly behind the Hero wish text
      ctx!.save();
      ctx!.globalCompositeOperation = 'screen';
      ctx!.drawImage(trailCanvas, 0, 0);
      ctx!.restore();

      // 2. Glowing bonfire flame tongues seated directly inside the brick fire pit
      ctx!.save();
      ctx!.globalCompositeOperation = 'lighter';
      for (let f = 0; f < 4; f++) {
        const phase = clock * (7.8 + f * 1.45) + f * 1.8;
        const centerBoost = f === 1 || f === 2 ? 1 : 0;
        const fx = FIRE_X + (f - 1.5) * 11 + Math.sin(phase) * 4;
        const fh = 108 + Math.sin(phase * 1.35) * 20 + centerBoost * 24;
        const fw = 42 + Math.cos(phase * 0.9) * 7 + centerBoost * 5;
        ctx!.drawImage(flameSprite, fx - fw * 0.5, FIRE_Y - fh * 0.62, fw, fh);
      }
      ctx!.restore();

      // 3. Rising crackling sparks & embers (fast fillRect halo + core)
      ctx!.save();
      ctx!.globalCompositeOperation = 'lighter';
      let ew = 0;
      for (let i = 0; i < embers.length; i++) {
        const e = embers[i];
        e.age += dt;
        if (e.age >= e.life) continue;
        const damp = Math.exp(-0.78 * dt);
        e.vx = e.vx * damp + Math.sin(clock * 4.8 + e.wobble) * 32 * dt;
        e.vy = e.vy * damp - 24 * dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;

        const lifeFrac = 1 - e.age / e.life;
        const alpha = Math.pow(lifeFrac, 1.05);
        const lum = 58 + lifeFrac * 34;

        ctx!.globalAlpha = alpha * 0.42;
        ctx!.fillStyle = `hsl(${e.hue}, 100%, 60%)`;
        const hs = e.size * 3.1;
        ctx!.fillRect(e.x - hs * 0.5, e.y - hs * 0.5, hs, hs);

        ctx!.globalAlpha = alpha;
        ctx!.fillStyle = `hsl(${e.hue + 10}, 100%, ${lum}%)`;
        const cs = e.size * 1.5;
        ctx!.fillRect(e.x - cs * 0.5, e.y - cs * 0.5, cs, cs);

        embers[ew++] = e;
      }
      embers.length = ew;
      ctx!.restore();

      // 4. Interactive tap-to-launch fast sky shots, bright flashes & blasting streaks
      if (skyShots.length > 0 || blastFlashes.length > 0 || tapSparks.length > 0) {
        ctx!.save();
        ctx!.globalCompositeOperation = 'lighter';

        // Active rising rockets
        let sw = 0;
        for (let i = 0; i < skyShots.length; i++) {
          const s = skyShots[i];
          const prevX = s.x;
          const prevY = s.y;
          s.age += dt;
          const t = Math.min(1, s.age / s.dur);
          // Fast initial launch, snappy arrival right at tap point
          const ease = 1 - Math.pow(1 - t, 2.2);
          s.x = s.sx + (s.tx - s.sx) * ease;
          s.y = s.sy + (s.ty - s.sy) * ease;

          // Bright streaking rocket tail
          ctx!.globalAlpha = 0.92;
          ctx!.strokeStyle = s.color;
          ctx!.lineWidth = 3.2;
          ctx!.lineCap = 'round';
          ctx!.beginPath();
          ctx!.moveTo(prevX, Math.min(H * 0.5, prevY + 14 * (1 - t)));
          ctx!.lineTo(s.x, s.y);
          ctx!.stroke();

          // White-hot rocket head
          ctx!.globalAlpha = 1;
          ctx!.fillStyle = '#fff9de';
          ctx!.fillRect(s.x - 2.4, s.y - 2.4, 4.8, 4.8);

          // Drop tiny sparkling trail ember behind rocket
          if (tapSparks.length < 220 && Math.random() < 0.75) {
            tapSparks.push({
              x: s.x,
              y: s.y,
              px: s.x,
              py: s.y,
              vx: (Math.random() - 0.5) * 38,
              vy: 45 + Math.random() * 65,
              age: 0,
              life: 0.24 + Math.random() * 0.14,
              size: 1.7,
              color: 'rgb(255,222,148)',
            });
          }

          if (t >= 1) {
            explodeSkyShot(s);
          } else {
            skyShots[sw++] = s;
          }
        }
        skyShots.length = sw;

        // Pre-baked blast flash glow at explosion point
        let bw = 0;
        for (let i = 0; i < blastFlashes.length; i++) {
          const fl = blastFlashes[i];
          fl.age += dt;
          if (fl.age >= fl.life) continue;
          const lf = 1 - fl.age / fl.life;
          const r = fl.radius * (0.45 + (1 - lf) * 0.85);
          ctx!.globalAlpha = lf * lf;
          ctx!.drawImage(flashSprite, fl.x - r, fl.y - r, r * 2, r * 2);
          blastFlashes[bw++] = fl;
        }
        blastFlashes.length = bw;

        // Exploding radial streaks with snappy drag & gentle gravity
        let tw = 0;
        for (let i = 0; i < tapSparks.length; i++) {
          const sp = tapSparks[i];
          sp.age += dt;
          if (sp.age >= sp.life) continue;
          sp.px = sp.x;
          sp.py = sp.y;
          const damp = Math.exp(-2.15 * dt);
          sp.vx *= damp;
          sp.vy = sp.vy * damp + 125 * dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;

          const lf = 1 - sp.age / sp.life;
          const alpha = Math.pow(lf, 1.15);
          ctx!.globalAlpha = alpha * 0.88;
          ctx!.strokeStyle = sp.color;
          ctx!.lineWidth = sp.size;
          ctx!.lineCap = 'round';
          ctx!.beginPath();
          ctx!.moveTo(sp.px, sp.py);
          ctx!.lineTo(sp.x, sp.y);
          ctx!.stroke();

          if (lf > 0.35) {
            ctx!.globalAlpha = alpha;
            ctx!.fillStyle = '#fffbe6';
            const hs = sp.size * 0.9;
            ctx!.fillRect(sp.x - hs * 0.5, sp.y - hs * 0.5, hs, hs);
          }

          tapSparks[tw++] = sp;
        }
        tapSparks.length = tw;

        ctx!.restore();
      }

      rafId = requestAnimationFrame(tick);
    }

    function syncVideoPlayback() {
      const vid = videoRef.current;
      if (!vid) return;
      if (inView && pageVisible && loadVideo) {
        vid.play().catch(() => {});
      } else {
        vid.pause();
      }
    }

    function onVisibilityChange() {
      pageVisible = !document.hidden;
      syncVideoPlayback();
      schedule();
    }

    const observer = new IntersectionObserver(
      entries => {
        inView = entries[0]?.isIntersecting ?? false;
        syncVideoPlayback();
        schedule();
      },
      { rootMargin: '80px 0px', threshold: 0.01 },
    );
    observer.observe(stage);
    document.addEventListener('visibilitychange', onVisibilityChange);
    schedule();

    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      skyShots.length = 0;
      tapSparks.length = 0;
      blastFlashes.length = 0;
      fwParticles.length = 0;
      trailCtx.globalCompositeOperation = 'source-over';
      trailCtx.clearRect(0, 0, W, SKY_H);
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, W, H);
    };
  }, [startPlay, loadVideo]);

  function handleStarTap(variant: 'long' | 'short', e: React.MouseEvent | React.PointerEvent) {
    e.stopPropagation();
    playStarChime(variant);
    if (variant === 'long') {
      setShineLongKey(k => k + 1);
      // Small golden sparkle puff from the star area
      burstRef.current?.(W * 0.14, H * 0.25, 18);
    } else {
      setShineShortKey(k => k + 1);
      burstRef.current?.(W * 0.29, H * 0.17, 16);
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    ensureHeroPlay();
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
    movedRef.current = false;
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (startXRef.current === null || startYRef.current === null) return;
    if (
      Math.abs(e.clientX - startXRef.current) > 12 ||
      Math.abs(e.clientY - startYRef.current) > 12
    ) {
      movedRef.current = true;
    }
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (startXRef.current === null || startYRef.current === null) return;
    const wasTap = !movedRef.current;
    startXRef.current = null;
    startYRef.current = null;

    if (!wasTap) return;
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const yFrac = (e.clientY - rect.top) / (rect.height || 1);

    if (yFrac <= 0.3) {
      // Top 30% area: launch fast sky shot and blast right at the tap point
      const canvas = canvasRef.current;
      if (canvas) {
        const cRect = canvas.getBoundingClientRect();
        const tx = ((e.clientX - cRect.left) / (cRect.width || 1)) * W;
        const ty = ((e.clientY - cRect.top) / (cRect.height || 1)) * H;
        skyShotRef.current?.(tx, ty);
      }
    } else if (yFrac >= 0.8) {
      // Bottom 20% area: release sparks from the bonfire
      playSparkPop();
      burstRef.current?.(FIRE_X, FIRE_Y, 52);
      stage.classList.remove('fire-flare');
      void stage.offsetWidth;
      stage.classList.add('fire-flare');
    }
  }

  function handlePointerCancel() {
    startXRef.current = null;
    startYRef.current = null;
  }

  return (
    <div
      ref={stageRef}
      className="hp-stage"
      aria-label="New Year bonfire celebration — tap stars to shine, tap fire for sparks, swipe to continue"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
    >
      {/* Scroll-driven parallax & subtle scale wrapper for Hero background video */}
      <div className="hero-background">
        <video
          key={loadVideo ? 'hero-active' : 'hero-idle'}
          ref={videoRef}
          className="hp-bg-video"
          poster={assetUrl('images/hero-poster.webp')}
          autoPlay={startPlay && loadVideo}
          loop
          muted
          playsInline
          disableRemotePlayback
          preload={loadVideo ? 'auto' : 'none'}
          onCanPlay={ensureHeroPlay}
          onLoadedData={ensureHeroPlay}
          onStalled={ensureHeroPlay}
          onWaiting={ensureHeroPlay}
          onEnded={e => {
            const vid = e.currentTarget;
            vid.currentTime = 0;
            vid.play().catch(() => {});
          }}
        >
          {loadVideo && (
            <>
              <source src={assetUrl('videos/hero-bg.webm')} type="video/webm" />
              <source src={assetUrl('videos/hero-bg.mp4')} type="video/mp4" />
            </>
          )}
        </video>
      </div>

      {/* Warm pulsing ambient bonfire glow */}
      <div className="hp-fire-glow" aria-hidden="true" />

      {/* Live shining dot stars, gentle flame glow & tap-to-burst sparks canvas */}
      <canvas ref={canvasRef} width={W} height={H} className="hp-fx-canvas" />

      {/* Two hanging golden stars (top-left: 1 long, 1 shorter) with tap-to-shine + chime sound */}
      <div className="hp-hanging-stars">
        <button
          type="button"
          className="hp-hang-star hp-hang-long"
          aria-label="Tap hanging golden star to shine"
          onPointerDown={e => e.stopPropagation()}
          onPointerUp={e => e.stopPropagation()}
          onClick={e => handleStarTap('long', e)}
        >
          <span className="hp-hang-cord" aria-hidden="true" />
          <span key={`l-${shineLongKey}`} className={`hp-star-body ${shineLongKey > 0 ? 'is-shining' : ''}`}>
            <span className="hp-star-aura" aria-hidden="true" />
            <picture>
              <source srcSet={assetUrl('images/hero-hanging-star.avif')} type="image/avif" />
              <source srcSet={assetUrl('images/hero-hanging-star.webp')} type="image/webp" />
              <img src={assetUrl('images/hero-hanging-star.png')} alt="" width="514" height="607" className="hp-star-img" decoding="async" draggable={false} />
            </picture>
            <svg viewBox="0 0 60 60" className="hp-star-flare" aria-hidden="true">
              <path
                d="M30,1 L33,25 L52,8 L35,27 L59,30 L35,33 L52,52 L33,35 L30,59 L27,35 L8,52 L25,33 L1,30 L25,27 L8,8 L27,25 Z"
                fill="#fff6cc"
              />
            </svg>
          </span>
        </button>

        <button
          type="button"
          className="hp-hang-star hp-hang-short"
          aria-label="Tap shorter hanging golden star to shine"
          onPointerDown={e => e.stopPropagation()}
          onPointerUp={e => e.stopPropagation()}
          onClick={e => handleStarTap('short', e)}
        >
          <span className="hp-hang-cord" aria-hidden="true" />
          <span key={`s-${shineShortKey}`} className={`hp-star-body ${shineShortKey > 0 ? 'is-shining' : ''}`}>
            <span className="hp-star-aura" aria-hidden="true" />
            <picture>
              <source srcSet={assetUrl('images/hero-hanging-star.avif')} type="image/avif" />
              <source srcSet={assetUrl('images/hero-hanging-star.webp')} type="image/webp" />
              <img src={assetUrl('images/hero-hanging-star.png')} alt="" width="514" height="607" className="hp-star-img" decoding="async" draggable={false} />
            </picture>
            <svg viewBox="0 0 60 60" className="hp-star-flare" aria-hidden="true">
              <path
                d="M30,1 L33,25 L52,8 L35,27 L59,30 L35,33 L52,52 L33,35 L30,59 L27,35 L8,52 L25,33 L1,30 L25,27 L8,8 L27,25 Z"
                fill="#fff6cc"
              />
            </svg>
          </span>
        </button>
      </div>

      {/* Subtle bottom lip + scroll-driven frosted blur & merge veil */}
      <div className="hp-bottom-blend" aria-hidden="true" />
      <div className="hp-scroll-veil" aria-hidden="true" />
    </div>
  );
}
