import { useEffect, useRef } from 'react';
import { assetUrl } from './asset';

export type SpherePhoto = {
  base: string;
  w: number;
  h: number;
  title: string;
  note: string;
};

type RowSpec = {
  v0: number;
  v1: number;
  cols: number;
  stagger: number; // 0..1 fraction of column width
};

// 6 latitude bands matching the curved faceted globe silhouette with balanced tile counts
const ROWS: ReadonlyArray<RowSpec> = [
  { v0: 0.0, v1: 0.145, cols: 4, stagger: 0.0 },
  { v0: 0.145, v1: 0.32, cols: 6, stagger: 0.5 },
  { v0: 0.32, v1: 0.5, cols: 8, stagger: 0.0 },
  { v0: 0.5, v1: 0.68, cols: 8, stagger: 0.5 },
  { v0: 0.68, v1: 0.855, cols: 6, stagger: 0.0 },
  { v0: 0.855, v1: 1.0, cols: 4, stagger: 0.5 },
];

const ATLAS_W = 1024;
const ATLAS_H = 512;
const DEFAULT_RENDER_SIZE = 320; // Crisp internal sphere diameter; smoothly scaled by GPU CSS compositor
const AUTO_SPIN_SPEED = 0.24; // rad/s gentle showcase rotation
const BASE_PITCH = 0.22; // ~12.6° tilt showing the curved golden polar crown

function getTilePhotoIndex(rowIdx: number, colIdx: number, count: number): number {
  if (count <= 0) return 0;
  // Deterministic stride ensures neighboring tiles (horizontal & vertical) display varied memories
  return (rowIdx * 3 + colIdx * 2 + (rowIdx % 2)) % count;
}

function hitTestPhoto(nx: number, ny: number, nz: number, yaw: number, pitch: number, count: number): number {
  // Apply X pitch then Y yaw (matching renderer)
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const py = ny * cosP - nz * sinP;
  const pz = ny * sinP + nz * cosP;

  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const rx = nx * cosY + pz * sinY;
  const rz = -nx * sinY + pz * cosY;

  const u = (Math.atan2(rx, rz) / (Math.PI * 2) + 0.5) % 1;
  // sy is +1 at top of sphere -> v=0 (top of atlas); -1 at bottom -> v=1
  const v = Math.max(0, Math.min(0.9999, Math.acos(Math.max(-1, Math.min(1, py))) / Math.PI));

  let rowIdx = ROWS.findIndex(r => v >= r.v0 && v < r.v1);
  if (rowIdx < 0) rowIdx = ROWS.length - 1;
  const row = ROWS[rowIdx];
  const shiftedU = (u - row.stagger / row.cols + 1) % 1;
  const colIdx = Math.floor(shiftedU * row.cols) % row.cols;
  return getTilePhotoIndex(rowIdx, colIdx, count);
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  visualAspect: number,
) {
  const iw = img.naturalWidth || img.width || 1;
  const ih = img.naturalHeight || img.height || 1;
  const imgAspect = iw / ih;
  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;
  if (imgAspect > visualAspect) {
    sw = ih * visualAspect;
    sx = (iw - sw) * 0.5;
  } else {
    sh = iw / visualAspect;
    // Slight upper bias so faces/heads stay nicely framed in portrait group shots
    sy = (ih - sh) * 0.3;
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function buildAtlas(images: ReadonlyArray<HTMLImageElement | null>, count: number): Uint32Array {
  const atlas = document.createElement('canvas');
  atlas.width = ATLAS_W;
  atlas.height = ATLAS_H;
  const ctx = atlas.getContext('2d')!;

  // Rich glossy obsidian-gold backing
  ctx.fillStyle = '#09070b';
  ctx.fillRect(0, 0, ATLAS_W, ATLAS_H);

  // 1. Draw properly aspect-compensated curved photo tiles across all 6 latitude rings
  for (let r = 0; r < ROWS.length; r++) {
    const row = ROWS[r];
    const y0 = row.v0 * ATLAS_H;
    const y1 = row.v1 * ATLAS_H;
    const rh = y1 - y0;
    const latMid = ((row.v0 + row.v1) * 0.5 - 0.5) * Math.PI;
    // Correct equirectangular horizontal stretching so faces stay natural on the 3D sphere
    const cosLat = Math.max(0.28, Math.cos(latMid));
    const colW = ATLAS_W / row.cols;
    const visualAspect = (colW * cosLat) / rh;

    for (let c = -1; c <= row.cols; c++) {
      const wrappedCol = ((c % row.cols) + row.cols) % row.cols;
      const x0 = (c + row.stagger) * colW;
      if (x0 + colW <= 0 || x0 >= ATLAS_W) continue;

      const photoIdx = getTilePhotoIndex(r, wrappedCol, count);
      const img = images[photoIdx];

      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, y0, colW, rh);
      ctx.clip();
      if (img && img.complete && img.naturalWidth > 0) {
        drawCoverImage(ctx, img, x0, y0, colW, rh, visualAspect);
      } else {
        const fallbackGrad = ctx.createLinearGradient(x0, y0, x0 + colW, y0 + rh);
        fallbackGrad.addColorStop(0, '#1a1222');
        fallbackGrad.addColorStop(1, '#2b1d14');
        ctx.fillStyle = fallbackGrad;
        ctx.fillRect(x0, y0, colW, rh);
      }
      ctx.restore();
    }
  }

  // 2. Paint thick luminous metallic gold latitude bands & intersection glows
  const hBorder = 9;
  for (let r = 0; r < ROWS.length; r++) {
    const y = ROWS[r].v0 * ATLAS_H;
    if (r === 0) continue;
    const g = ctx.createLinearGradient(0, y - hBorder * 0.5, 0, y + hBorder * 0.5);
    g.addColorStop(0, '#6d4710');
    g.addColorStop(0.2, '#e2a944');
    g.addColorStop(0.5, '#fff5c8');
    g.addColorStop(0.8, '#d49830');
    g.addColorStop(1, '#5d3b0b');
    ctx.fillStyle = g;
    ctx.fillRect(0, y - hBorder * 0.5, ATLAS_W, hBorder);

    // Subtle soft amber glow halo bleeding onto tile edges
    ctx.fillStyle = 'rgba(255, 224, 130, 0.2)';
    ctx.fillRect(0, y - hBorder * 0.95, ATLAS_W, hBorder * 1.9);
  }

  // Top & bottom polar cap gold rings
  ctx.fillStyle = '#e7b454';
  ctx.fillRect(0, 0, ATLAS_W, 5);
  ctx.fillRect(0, ATLAS_H - 5, ATLAS_W, 5);

  // 3. Paint longitude gold seams (width compensated by 1/cos(lat) for uniform 3D thickness!)
  for (let r = 0; r < ROWS.length; r++) {
    const row = ROWS[r];
    const y0 = row.v0 * ATLAS_H;
    const rh = (row.v1 - row.v0) * ATLAS_H;
    const latMid = ((row.v0 + row.v1) * 0.5 - 0.5) * Math.PI;
    const cosLat = Math.max(0.26, Math.cos(latMid));
    const vBorder = 8.5 / cosLat;
    const colW = ATLAS_W / row.cols;

    for (let c = 0; c <= row.cols; c++) {
      const x = (c + row.stagger) * colW;
      const drawAt = (px: number) => {
        const g = ctx.createLinearGradient(px - vBorder * 0.5, 0, px + vBorder * 0.5, 0);
        g.addColorStop(0, '#6d4710');
        g.addColorStop(0.22, '#e2a944');
        g.addColorStop(0.5, '#fff6cc');
        g.addColorStop(0.78, '#d49830');
        g.addColorStop(1, '#5d3b0b');
        ctx.fillStyle = g;
        ctx.fillRect(px - vBorder * 0.5, y0, vBorder, rh);

        // Soft glowing corner specular flares where vertical seams meet latitude rings
        for (const cy of [y0, y0 + rh]) {
          if (cy <= 2 || cy >= ATLAS_H - 2) continue;
          const rg = ctx.createRadialGradient(px, cy, 0, px, cy, vBorder * 1.15);
          rg.addColorStop(0, 'rgba(255, 250, 214, 0.92)');
          rg.addColorStop(0.45, 'rgba(255, 210, 108, 0.36)');
          rg.addColorStop(1, 'rgba(255, 196, 80, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(px, cy, vBorder * 1.15, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      drawAt(x);
      if (x - vBorder < 0) drawAt(x + ATLAS_W);
      if (x + vBorder > ATLAS_W) drawAt(x - ATLAS_W);
    }
  }

  const raw = ctx.getImageData(0, 0, ATLAS_W, ATLAS_H);
  return new Uint32Array(raw.data.buffer);
}

export default function PhotoSphere({
  photos,
  paused = false,
  renderSize = DEFAULT_RENDER_SIZE,
  onSelect,
}: {
  photos: ReadonlyArray<SpherePhoto>;
  paused?: boolean;
  renderSize?: number;
  onSelect?: (index: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const stateRef = useRef({
    yaw: 0.4,
    pitch: BASE_PITCH,
    velYaw: 0,
    velPitch: 0,
    dragging: false,
    moved: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const S = renderSize;
    const half = S * 0.5;
    const radius = half - 1.5;

    // Precompute sphere pixel coordinates, normals, lighting & smooth AA edge mask ONCE
    const pixIdxArr: number[] = [];
    const nxArr: number[] = [];
    const nyArr: number[] = [];
    const nzArr: number[] = [];
    const shadeArr: number[] = [];
    const alphaArr: number[] = [];

    for (let y = 0; y < S; y++) {
      const sy = (half - (y + 0.5)) / radius;
      for (let x = 0; x < S; x++) {
        const sx = (x + 0.5 - half) / radius;
        const r2 = sx * sx + sy * sy;
        const r = Math.sqrt(r2);
        if (r > 1.012) continue;

        const nz = Math.sqrt(Math.max(0, 1 - r2));
        // Glossy 3D spherical lighting: soft key light top-left, warm rim highlight, gentle dark edge
        const key = Math.max(0, sx * -0.38 + sy * 0.46 + nz * 0.8);
        const rim = Math.pow(1 - nz, 2.4) * 0.24;
        const bottomBounce = Math.max(0, -sy) * (1 - nz) * 0.16;
        const spec = Math.pow(Math.max(0, sx * -0.34 + sy * 0.44 + nz * 0.83), 18) * 0.28;
        const lum = Math.min(1.24, 0.5 + key * 0.6 + rim * 0.28 + bottomBounce + spec);

        // Smooth ~1.5px anti-aliased sphere outer silhouette
        const edge = Math.max(0, Math.min(1, (1.012 - r) / 0.018));
        pixIdxArr.push(y * S + x);
        nxArr.push(sx);
        nyArr.push(sy);
        nzArr.push(nz);
        shadeArr.push(lum);
        alphaArr.push((edge * 255) | 0);
      }
    }

    const pCount = pixIdxArr.length;
    const pixIdx = new Int32Array(pixIdxArr);
    const nxT = new Float32Array(nxArr);
    const nyT = new Float32Array(nyArr);
    const nzT = new Float32Array(nzArr);
    const shadeT = new Float32Array(shadeArr);
    const alphaT = new Uint8Array(alphaArr);

    const imgData = ctx.createImageData(S, S);
    const dst32 = new Uint32Array(imgData.data.buffer);

    // Load all memory photos (WebP) and bake the equirectangular atlas
    const loadedImgs: Array<HTMLImageElement | null> = new Array(photos.length).fill(null);
    let atlas32 = buildAtlas(loadedImgs, photos.length);
    let disposed = false;

    photos.forEach((photo, idx) => {
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => {
        if (disposed) return;
        loadedImgs[idx] = im;
        atlas32 = buildAtlas(loadedImgs, photos.length);
        renderFrame();
      };
      im.src = assetUrl(`${photo.base}.webp`);
    });

    const INV_TWO_PI = 1 / (Math.PI * 2);
    const INV_PI = 1 / Math.PI;
    const ATLAS_WM1 = ATLAS_W - 1;
    const ATLAS_HM1 = ATLAS_H - 1;

    function renderFrame() {
      const st = stateRef.current;
      const cosY = Math.cos(st.yaw);
      const sinY = Math.sin(st.yaw);
      const cosP = Math.cos(st.pitch);
      const sinP = Math.sin(st.pitch);

      for (let i = 0; i < pCount; i++) {
        const nx = nxT[i];
        const ny = nyT[i];
        const nz = nzT[i];

        const py = ny * cosP - nz * sinP;
        const pz = ny * sinP + nz * cosP;
        const rx = nx * cosY + pz * sinY;
        const rz = -nx * sinY + pz * cosY;

        let u = Math.atan2(rx, rz) * INV_TWO_PI + 0.5;
        if (u >= 1) u -= 1;
        else if (u < 0) u += 1;
        const clampedPy = py > 1 ? 1 : py < -1 ? -1 : py;
        const v = Math.acos(clampedPy) * INV_PI;

        const ux = (u * ATLAS_WM1) | 0;
        const vy = (v * ATLAS_HM1) | 0;
        const c = atlas32[vy * ATLAS_W + ux];
        const sh = shadeT[i];

        // Pack ABGR (little-endian canvas ImageData)
        let r = ((c & 0xff) * sh) | 0;
        let g = (((c >>> 8) & 0xff) * sh) | 0;
        let b = (((c >>> 16) & 0xff) * sh) | 0;
        if (r > 255) r = 255;
        if (g > 255) g = 255;
        if (b > 255) b = 255;

        dst32[pixIdx[i]] = (alphaT[i] << 24) | (b << 16) | (g << 8) | r;
      }

      ctx!.putImageData(imgData, 0, 0);
    }

    let rafId = 0;
    let inView = false;
    let pageVisible = !document.hidden;
    let lastNow = performance.now();

    function schedule() {
      if (rafId === 0 && inView && pageVisible && !disposed) {
        lastNow = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    }

    function tick(now: number) {
      rafId = 0;
      if (!inView || !pageVisible || disposed) return;
      const elapsed = (now - lastNow) / 1000;
      // Smooth ~35-45fps pacing keeps battery cool while looking silky on mobile
      if (elapsed < 0.022) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.05, elapsed);
      lastNow = now;

      if (!pausedRef.current) {
        const st = stateRef.current;
        if (!st.dragging) {
          // Decay drag inertia smoothly back into hypnotic auto-rotation
          if (Math.abs(st.velYaw) > 0.005 || Math.abs(st.velPitch) > 0.005) {
            st.yaw += st.velYaw * dt;
            st.pitch = Math.max(-0.65, Math.min(0.65, st.pitch + st.velPitch * dt));
            const damp = Math.exp(-3.4 * dt);
            st.velYaw *= damp;
            st.velPitch *= damp;
          } else {
            st.yaw += AUTO_SPIN_SPEED * dt;
            // Gently settle tilt back toward the showcase 12.6° polar crown angle
            st.pitch += (BASE_PITCH - st.pitch) * Math.min(1, dt * 1.4);
          }
        }
        renderFrame();
      }

      rafId = requestAnimationFrame(tick);
    }

    const io = new IntersectionObserver(
      entries => {
        inView = entries[0]?.isIntersecting ?? false;
        schedule();
      },
      { rootMargin: '160px 0px', threshold: 0.01 },
    );
    io.observe(canvas);

    function onVis() {
      pageVisible = !document.hidden;
      schedule();
    }
    document.addEventListener('visibilitychange', onVis);

    renderFrame();
    schedule();

    return () => {
      disposed = true;
      if (rafId !== 0) cancelAnimationFrame(rafId);
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [photos, renderSize]);

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const st = stateRef.current;
    st.dragging = true;
    st.moved = false;
    st.lastX = e.clientX;
    st.lastY = e.clientY;
    st.velYaw = 0;
    st.velPitch = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const st = stateRef.current;
    if (!st.dragging) return;
    const dx = e.clientX - st.lastX;
    const dy = e.clientY - st.lastY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) st.moved = true;
    st.lastX = e.clientX;
    st.lastY = e.clientY;
    const sens = 0.0085;
    st.yaw -= dx * sens;
    st.pitch = Math.max(-0.65, Math.min(0.65, st.pitch - dy * sens));
    st.velYaw = -dx * sens * 26;
    st.velPitch = -dy * sens * 26;
  }

  function onPointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    const st = stateRef.current;
    if (!st.dragging) return;
    st.dragging = false;
    if (!st.moved && onSelect) {
      const rect = e.currentTarget.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / (rect.width || 1)) * 2 - 1;
      const sy = 1 - ((e.clientY - rect.top) / (rect.height || 1)) * 2;
      const r2 = sx * sx + sy * sy;
      if (r2 <= 1) {
        const nz = Math.sqrt(1 - r2);
        onSelect(hitTestPhoto(sx, sy, nz, st.yaw, st.pitch, photos.length));
      }
    }
  }

  return (
    <div className="photo-sphere-wrap">
      <div className="photo-sphere-halo" aria-hidden="true" />
      <canvas
        ref={canvasRef}
        width={renderSize}
        height={renderSize}
        className="photo-sphere-canvas"
        aria-label="Interactive 3D photo sphere — drag to spin, tap any memory to view"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />
    </div>
  );
}
