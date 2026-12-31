import type { SVGProps } from 'react';

type LetteringProps = SVGProps<SVGTextElement> & {
  width: number;
  size: number;
};

// Keep the typesetting registered to the illustrations at every screen size.
export function Lettering({ width, size, ...props }: LetteringProps) {
  return (
    <text textAnchor="middle" textLength={width} lengthAdjust="spacingAndGlyphs" fontSize={size} {...props} />
  );
}

export function GoldDivider({ y, scale = 1 }: { y: number; scale?: number }) {
  return (
    <g transform={`translate(470.5 ${y}) scale(${scale})`} fill="#ffdf8a">
      {[-1, 1].map(direction => (
        <g key={direction} transform={`scale(${direction} 1)`}>
          <path d="M235 0 51-1.6 46-3 40 0 46 3 51 1.6Z" />
          <path d="M11 0Q23-13 41 0Q27 12 11 0Z" fill="none" stroke="#ffdf8a" strokeWidth="2.4" />
          <path d="M24-6 30 0 28 3Z" />
        </g>
      ))}
      <path d="M0-15 12-1 0 11-12-1Z" fill="none" stroke="#ffdf8a" strokeWidth="3" />
      <path d="M0-6 3-1 0 3-3-1Z" />
    </g>
  );
}

import { assetUrl } from './asset';

export function LotusDivider() {
  return (
    <g transform="translate(470 97)" fill="#ffe79f">
      {[-1, 1].map(direction => (
        <g key={direction} transform={`scale(${direction} 1)`}>
          <path d="M229 0 54-1.3 50-4 39 0 50 4 54 1.5Z" />
          <path d="M0-38C15-21 11-7 0 4 13 16 29 7 35-5 22-11 11-1 0 4M0 4C19 2 24-11 24-23Q14-22 9-15" fill="none" stroke="#ffe79f" strokeWidth="3.2" />
        </g>
      ))}
      <path d="M0 5 3.5 10 0 15-3.5 10Z" />
    </g>
  );
}

export function Flourish({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} fill="currentColor">
      {[-1, 1].map(direction => (
        <g key={direction} transform={`scale(${direction} 1)`}>
          <path d="M192 0 46-1.6 41-3.5 36 0 41 3.5 46 1.6Z" />
          <path d="M10 0Q16 8 25 1C37-8 47 2 40 3Q32 7 30 2M7-1Q14-7 20-2" fill="none" stroke="currentColor" strokeWidth="2.2" />
        </g>
      ))}
      <path d="M0-10 8-2 0 5-8-2ZM-8 5 0 10 8 5" fill="none" stroke="currentColor" strokeWidth="2.4" />
      <circle cy="-2" r="1.7" />
    </g>
  );
}

export const sparklePath = 'M19 0C21 12 22 13 31 15 22 18 21 18 19 30 16 19 16 18 7 15 16 12 16 11 19 0ZM5 1 7 5 10 6 7 8 5 11 3 8 0 6 3 5ZM5 20 6 23 10 25 6 27 5 30 3 27 0 25 3 23Z';

export function Sparkles() {
  return (
    <svg aria-hidden="true" className="sparkles" viewBox="0 0 31 30" fill="#ffcd13">
      <path d={sparklePath} />
    </svg>
  );
}

export function BrandSignature({ className }: { className?: string }) {
  return <img className={className} src={assetUrl('images/studios.svg')} alt="Rachnakar Designs and Patrika Studio" width="565" height="84" />;
}