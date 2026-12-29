import { BrandSignature, Lettering } from './Artwork';
import type { Navigate } from './SiteHeader';

export default function Celebration({ navigate }: { navigate: Navigate }) {
  return (
    <div className="arch relative grow">
      <button type="button" onClick={() => navigate('brands')} className="arch-signature absolute">
        <BrandSignature className="w-full" />
      </button>
      <h2 className="new-year pointer-events-none absolute inset-0">
        <img className="salutation absolute" src="/images/happy-new-year.svg" alt="Happy New Year" />
        <img className="copper-year absolute" src="/images/year-foil.svg" alt="2027" />
      </h2>
      <svg className="blessing absolute w-full" viewBox="0 0 941 352" fill="#48101b" fontStyle="italic" fontFamily="Tinos, serif">
        <g transform="translate(474 21)" fill="#68270f">
          {[-1, 1].map(direction => (
            <g key={direction} transform={`scale(${direction} 1)`}>
              <path d="M153 0 43-2 40-4 33 0 40 3 43 2Z" />
              <path fillRule="evenodd" d="M0 0C10-14 26-10 26 0 26 10 10 12 0 0ZM4 0C13-6 21-6 21 0 21 6 13 6 4 0Z" />
            </g>
          ))}
          <path d="M0 0Q-11-13 0-19Q11-13 0 0Q-9 10 0 17Q9 10 0 0" />
        </g>
        <g stroke="#48101b" strokeWidth="0.38">
          <Lettering x={475} y={107} width={539} size={47}>May this New Year bring new</Lettering>
          <Lettering x={476} y={161} width={551} size={47}>opportunities, joyful moments</Lettering>
          <Lettering x={473} y={214} width={403} size={47}>and endless happiness</Lettering>
          <Lettering x={474} y={267} width={439} size={47}>to you and your family!</Lettering>
        </g>
        <g transform="translate(475 321)" fill="#ac600f">
          <path d="M-66 0-21-2-26 1ZM66 0 21-2 26 1Z" />
          <path d="M0-16 5-10 0-4-5-10ZM-27 0Q-19-7-11 0L0 12 11 0Q19-7 27 0Q19 8 11 0L0-4-11 0Q-19 8-27 0ZM0 7 5 15 0 22-5 15Z" fill="none" stroke="#ac600f" strokeWidth="2.5" />
        </g>
      </svg>
      <div aria-hidden="true" className="diya-glow absolute pointer-events-none" />
    </div>
  );
}