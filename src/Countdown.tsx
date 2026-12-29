import { useEffect, useId, useState } from 'react';
import { GoldDivider, Lettering, LotusDivider } from './Artwork';
import type { Navigate } from './SiteHeader';

const newYear = new Date(2027, 0, 1).getTime();
const units = ['Days', 'Hours', 'Minutes', 'Seconds'];
const labelWidths = [67, 81, 114, 111];

function remainingTime() {
  return Math.max(0, Math.ceil((newYear - Date.now()) / 1000));
}

function Timer() {
  const [time, setTime] = useState(remainingTime);
  const fillId = useId();
  const finished = time === 0;

  useEffect(() => {
    if (finished) return;
    const interval = window.setInterval(() => setTime(remainingTime()), 1000);
    return () => window.clearInterval(interval);
  }, [finished]);

  const values = [Math.floor(time / 86400), Math.floor(time / 3600) % 24, Math.floor(time / 60) % 60, time % 60];

  return (
    <div className="timer absolute flex justify-between" role="timer" aria-label="Time until January 1, 2027">
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <linearGradient id={fillId} x2="0" y2="1">
            <stop stopColor="#fff1a9" />
            <stop offset=".53" stopColor="#ffd77a" />
            <stop offset="1" stopColor="#ffbf5c" />
          </linearGradient>
        </defs>
      </svg>
      {values.map((value, index) => (
        <div key={units[index]} className="time-piece relative">
          <svg viewBox="0 0 170 147" className="relative h-full w-full">
            <Lettering
              x="85" y="81" size={76} width={value > 99 ? 119 : 86}
              fontWeight="485" style={{ fontVariantNumeric: 'lining-nums' }} fill={`url(#${fillId})`}
            >
              {String(value).padStart(2, '0')}
            </Lettering>
            <Lettering x="85" y="122" size={29.5} width={labelWidths[index]} fontWeight="520" fill="#fff9de">
              {units[index]}
            </Lettering>
          </svg>
        </div>
      ))}
    </div>
  );
}

export default function Countdown({ navigate }: { navigate: Navigate }) {
  return (
    <div className="midnight relative grow">
      <div aria-hidden="true" className="firelight pointer-events-none absolute inset-0" />
      <h1 className="countdown-title absolute inset-x-0" aria-label="Countdown to 2027">
        <svg aria-hidden="true" className="night-intro absolute w-full" viewBox="0 0 941 199" fill="#ffe7a8">
          <LotusDivider />
          <Lettering x={466} y={184} size={62} width={594} fontWeight="460" fontStyle="italic">COUNTDOWN TO</Lettering>
        </svg>
        <img className="gold-year absolute" src="/images/year-gold.svg" alt="2027" />
        <svg className="title-divider absolute w-full" viewBox="0 0 941 36" aria-hidden="true">
          <GoldDivider y={19} />
        </svg>
      </h1>
      <img src="/images/midnight-clock.svg" className="midnight-clock absolute" alt="" />
      <Timer />
      <svg className="beginning absolute w-full" viewBox="0 0 941 111" fill="#ffeac0">
        <GoldDivider y={18} scale={0.95} />
        <Lettering x="468" y="91.5" size={54} width={569} fontStyle="italic" fontWeight="465">A New Beginning Awaits</Lettering>
      </svg>
      <button className="celebrate absolute" aria-label="Let's Celebrate" type="button" onClick={() => navigate('christmas')}>
        <svg aria-hidden="true" className="size-full" viewBox="0 0 484 85" fill="currentColor">
          <Lettering x={222} y={56} size={39} width={319} fontWeight="700">LET&#8217;S CELEBRATE</Lettering>
          <path d="m406 35 8 8-8 8" fill="none" stroke="currentColor" strokeWidth={3.5} />
        </svg>
      </button>
      <button className="down-arrow absolute grid place-items-center" type="button" onClick={() => navigate('christmas')} aria-label="Go to the celebration">
        <svg aria-hidden="true" viewBox="0 0 70 70" fill="none" stroke="currentColor" strokeWidth="3.3">
          <circle cx="35" cy="35" r="32" />
          <path d="M35 19v27m-14-13 14 14 14-14" />
        </svg>
      </button>
    </div>
  );
}