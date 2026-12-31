import { useEffect, useRef } from 'react';

type Flake = {
  x: number;
  y: number;
  r: number;
  base: number;
  vy: number;
  vx: number;
  sway: number;
  phase: number;
  bucket: 0 | 1 | 2;
};

const ALPHA_BUCKETS = [0.42, 0.68, 0.94];

type Props = {
  count?: number;
  className?: string;
  speed?: number;
  size?: number;
};

export default function Snow({
  count = 80,
  className,
  speed = 1,
  size = 1,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');

    if (!canvas || !ctx) return;

    const reduce = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    const flakes: Flake[] = [];
    let w = 0;
    let h = 0;
    let raf = 0;
    let last = 0;
    let inView = false;

    const make = (): Flake => {
      const depth = Math.random();
      const base = (14 + depth * 30) * speed;

      return {
        x: Math.random() * w,
        y: Math.random() * h,
        r: (0.6 + depth * 1.9) * size,
        base,
        vy: base,
        vx: 0,
        sway: 5 + Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
        bucket: Math.min(2, Math.floor(depth * 3)) as 0 | 1 | 2,
      };
    };

    const draw = (dt: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#fff';

      for (const f of flakes) {
        f.phase += dt * 0.9;
        f.vy += (f.base - f.vy) * Math.min(1, dt * 1.6);

        f.x += Math.sin(f.phase) * f.sway * dt;
        f.y += f.vy * dt;

        if (f.y > h + 6) {
          f.y = -6;
          f.x = Math.random() * w;
        }

        if (f.x > w + 6) f.x = -6;
        else if (f.x < -6) f.x = w + 6;
      }

      for (let b = 0; b < ALPHA_BUCKETS.length; b++) {
        ctx.globalAlpha = ALPHA_BUCKETS[b];
        ctx.beginPath();

        for (const f of flakes) {
          if (f.bucket !== b) continue;

          ctx.moveTo(f.x + f.r, f.y);
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        }

        ctx.fill();
      }
    };

    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;

      if (!w || !h) return;

      const dpr = Math.min(window.devicePixelRatio || 1, w < 520 ? 1.25 : 1.5);

      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (!flakes.length) {
        for (let i = 0; i < count; i++) {
          flakes.push(make());
        }
      }

      if (reduce) draw(0);
    };

    const schedule = () => {
      if (!reduce && raf === 0 && inView && !document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    const loop = (t: number) => {
      raf = 0;
      if (!inView || document.hidden) return;

      const dt = (t - last) / 1000 || 0;
      // Smooth ~33fps canvas pacing halves mobile GPU fillrate while keeping snowfall silky
      if (dt >= 0.028) {
        last = t;
        draw(Math.min(0.05, dt));
      }
      raf = requestAnimationFrame(loop);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const io = new IntersectionObserver(
      entries => {
        inView = entries[0]?.isIntersecting ?? false;
        schedule();
      },
      { rootMargin: '160px 0px', threshold: 0.01 },
    );
    io.observe(canvas);

    const onVis = () => schedule();
    document.addEventListener('visibilitychange', onVis);

    resize();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [count, speed, size]);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
