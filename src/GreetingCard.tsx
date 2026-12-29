import { useEffect, useRef, useState } from 'react';
import { sparklePath } from './Artwork';
import type { Wish } from './wishes';

const artwork = new Map<string, Promise<HTMLImageElement>>();

function image(name: string) {
  let pending = artwork.get(name);
  if (!pending) {
    const img = new Image();
    img.src = `/images/${name}`;
    pending = img.decode().then(() => img);
    artwork.set(name, pending);
  }
  return pending;
}

type Brush = CanvasRenderingContext2D;

function frame(ctx: Brush) {
  const gold = ctx.createLinearGradient(0, 50, 720, 350);
  ['#af591b', '#ffdf80', '#fff5b8', '#cc7827', '#ffe9a3', '#fff4c0', '#ab5a19', '#fff2ad'].forEach((color, index) => {
    gold.addColorStop(index / 7, color);
  });
  ctx.fillStyle = gold;
  ctx.fillRect(0, 0, 728, 578);
  for (const [inset, color] of [[0.6, '#ad691b'], [2, '#fff4bb'], [6.5, '#9a541b'], [8, '#fff0a9']] as const) {
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.roundRect(inset, inset, 728 - inset * 2, 578 - inset * 2, 36 - inset);
    ctx.stroke();
  }
  ctx.translate(9, 9);
  ctx.beginPath();
  ctx.roundRect(0, 0, 710, 560, 27);
  ctx.clip();
}

function title(ctx: Brush, text: string, baseline: number, size: number, width: number) {
  ctx.save();
  ctx.font = `italic 680 ${size}px Baskervville, serif`;
  ctx.translate(352, baseline);
  ctx.scale(width / ctx.measureText(text).width, 1);
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

function wrap(ctx: Brush, text: string, maxWidth: number) {
  const lines: string[] = [];
  const paragraphs = text.trim().split(/\n+/).filter(Boolean);
  for (const part of paragraphs.length > 6 ? [text] : paragraphs) {
    let line = '';
    for (const word of part.trim().split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width <= maxWidth) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      line = word;
      if (ctx.measureText(word).width <= maxWidth) continue;
      line = '';
      for (const char of word) {
        if (ctx.measureText(line + char).width > maxWidth) {
          lines.push(line);
          line = '';
        }
        line += char;
      }
    }
    if (line) lines.push(line);
  }
  // Avoid leaving one word on the last line unless it was an explicit break.
  if (paragraphs.length === 1 && lines.length > 1 && !lines[lines.length - 1].includes(' ')) {
    const previous = lines[lines.length - 2];
    const split = previous.lastIndexOf(' ');
    const pair = `${previous.slice(split + 1)} ${lines[lines.length - 1]}`;
    if (split > 0 && ctx.measureText(pair).width < maxWidth) {
      lines.splice(-2, 2, previous.slice(0, split), pair);
    }
  }
  return lines;
}

function writeMessage(ctx: Brush, wish: Wish, signed: boolean, dark: boolean) {
  const ink = dark ? '#fff8eb' : '#0a0d12';
  const width = wish.message.length > 122 ? 396 : 290;
  const signature = signed && wish.sender.trim();
  let size = 25.5;
  let lines: string[];
  // Fit longer messages to the space between the ornament and studio seal.
  do {
    ctx.font = `510 ${size}px Cabin, sans-serif`;
    lines = wrap(ctx, wish.message, width);
    if (lines.length * size * 1.17 <= 151 || size < 12) break;
    size -= 0.5;
  } while (true);

  const step = size * 1.17;
  const greetingY = (signature ? 196 : 202) + (149 - step * lines.length) * 0.34;
  ctx.fillStyle = ink;
  ctx.save();
  ctx.translate(354, 0);
  ctx.scale(1.015, 1);
  ctx.save();
  ctx.font = '625 25.5px Cabin, sans-serif';
  ctx.fillText(`Dear ${wish.recipient.trim() || 'friend'},`, 0, greetingY, 423);
  ctx.restore();

  lines.forEach((line, index) => {
    const last = index === lines.length - 1;
    const y = greetingY + 37 + index * step;
    ctx.fillText(line, last ? -size * 0.6 : 0, y);
    if (last) {
      ctx.save();
      ctx.translate(ctx.measureText(line).width / 2 - size * 0.3, y - size * 0.8);
      ctx.scale(size / 30, size / 30);
      ctx.fillStyle = '#ffca20';
      ctx.fill(new Path2D(sparklePath));
      ctx.restore();
    }
  });

  if (signature) {
    ctx.fillStyle = dark ? '#ffe3a1' : '#600d21';
    ctx.font = 'italic 610 22px Baskervville, serif';
    ctx.fillText(`From ${signature}`, 0, Math.min(381, greetingY + 41 + step * lines.length), 404);
  }
  ctx.restore();
}

function paint(ctx: Brush, wish: Wish, signed: boolean, background: HTMLImageElement, seal: HTMLImageElement) {
  const dark = wish.style === 'Festive';
  ctx.save();
  const scale = ctx.canvas.width / 728;
  ctx.scale(scale, scale);
  ctx.imageSmoothingQuality = 'high';
  frame(ctx);
  ctx.drawImage(background, 0, 0, 710, 560);
  ctx.fillStyle = dark ? '#ffde8a' : wish.style === 'Minimal' ? '#405529' : '#5b0616';
  ctx.textAlign = 'center';
  title(ctx, 'Happy', 78, 51, 154);
  title(ctx, 'New Year', 136, 54, 245);
  ctx.save();
  ctx.translate(353, 160);
  ctx.strokeStyle = ctx.fillStyle;
  ctx.fill(new Path2D('M-111 0 -27 -1 -24 0 -27 1ZM111 0 27 -1 24 0 27 1ZM0-2 2 0 0 2-2 0Z'));
  ctx.stroke(new Path2D('M-25 0Q-19-5-14 0T-5 0L0-6 5 0Q10-5 15 0T25 0M-25 0Q-19 5-14 0T-5 0L0 6 5 0Q10 5 15 0T25 0'));
  ctx.restore();
  writeMessage(ctx, wish, signed, dark);
  if (dark) ctx.filter = 'brightness(0) invert(95%) sepia(25%)';
  ctx.drawImage(seal, 177, 397, 343, 51);
  ctx.restore();
}

type CardProps = {
  wish: Wish;
  signed: boolean;
  onReady?: (file: File) => void;
};

export default function GreetingCard({ wish, signed, onReady }: CardProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState(false);
  const scale = onReady || window.devicePixelRatio > 1 ? 2 : 1;

  useEffect(() => {
    let current = true;
    Promise.all([
      image(`${wish.style.toLowerCase()}.webp`), image('studios.svg'),
      document.fonts.load('italic 680 52px Baskervville'), document.fonts.load('510 25px Cabin'),
    ]).then(([background, seal]) => {
      const ctx = canvas.current?.getContext('2d');
      if (!current || !ctx) return;
      paint(ctx, wish, signed, background, seal);
      setError(false);
      if (onReady) {
        ctx.canvas.toBlob(blob => {
          if (current && blob) onReady(new File([blob], 'New-Year-2027.png', { type: 'image/png' }));
        });
      }
    }).catch(() => { if (current) setError(true); });
    return () => { current = false; };
  }, [wish, signed, scale, onReady]);

  return (
    <div className="greeting-card relative">
      <canvas
        ref={canvas}
        className="block w-full"
        width={728 * scale}
        height={578 * scale}
        role="img"
        aria-label={`${wish.style} greeting: Happy New Year. Dear ${wish.recipient}, ${wish.message}${signed ? ` From ${wish.sender}.` : ''}`}
      />
      {error && <p className="absolute inset-0 grid place-items-center bg-amber-50 p-6 text-center text-base" role="alert">Unable to load this greeting. Please reload the page and try again.</p>}
    </div>
  );
}