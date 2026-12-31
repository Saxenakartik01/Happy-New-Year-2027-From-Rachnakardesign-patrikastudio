import { useEffect, useId, useRef, useState } from 'react';
import { Lettering } from './Artwork';

export const sections = ['christmas', 'finale'] as const;
export type Section = typeof sections[number];
export type Navigate = (destination: Section | 'home' | 'brands') => void;

const pages = ['home', ...sections, 'brands'] as const;
const titles = {
  home: 'Home',
  celebration: 'Celebration',
  'create-a-wish': 'Create a Wish',
  christmas: 'Happy New Year',
  'welcome-2027': 'Welcome 2027',
  finale: 'Welcoming 2027',
  'gala-2027': 'From 2026 to 2027',
  brands: 'Our Brands',
};

const mastheads = {
  home: {
    height: 125, size: 45, first: 52, second: 92, left: 273, right: 661,
    widths: [205, 145, 141, 128], cross: [471.5, 60],
  },
  celebration: {
    height: 129, size: 50, first: 50, second: 95, left: 281, right: 647,
    widths: [234, 164, 156, 138], cross: [479, 61],
  },
  'create-a-wish': {
    height: 115, size: 45, first: 44, second: 85, left: 321, right: 639,
    widths: [212, 151, 151, 135], cross: [493, 53.5],
  },
  christmas: {
    height: 125, size: 45, first: 52, second: 92, left: 273, right: 661,
    widths: [205, 145, 141, 128], cross: [471.5, 60],
  },
  'welcome-2027': {
    height: 125, size: 45, first: 52, second: 92, left: 273, right: 661,
    widths: [205, 145, 141, 128], cross: [471.5, 60],
  },
  finale: {
    height: 125, size: 45, first: 52, second: 92, left: 273, right: 661,
    widths: [205, 145, 141, 128], cross: [471.5, 60],
  },
  'gala-2027': {
    height: 125, size: 45, first: 52, second: 92, left: 273, right: 661,
    widths: [205, 145, 141, 128], cross: [471.5, 60],
  },
};

function Masthead({ section }: { section: Section }) {
  const { height, size, first, second, left, right, widths, cross } = mastheads[section];
  return (
    <svg aria-hidden="true" viewBox={`0 0 941 ${height}`} className="masthead-text w-full" fill="currentColor">
      <Lettering x={left} y={first} width={widths[0]} size={size}>Rachnakar</Lettering>
      <Lettering x={left} y={second} width={widths[1]} size={size * 0.96}>Designs</Lettering>
      <Lettering x={right} y={first} width={widths[2]} size={size * 1.02}>Patrika</Lettering>
      <Lettering x={right} y={second + 1} width={widths[3]} size={size * 1.02}>Studio</Lettering>
      <path transform={`translate(${cross.join(' ')})`} stroke="#ffe698" strokeWidth="3.7" d="M-14-14 14 14M-14 14 14-14" />
    </svg>
  );
}

type HeaderProps = {
  section: Section;
  active: Section | null;
  navigate: Navigate;
};

export default function SiteHeader({ section, active, navigate }: HeaderProps) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: Event) {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
    };
  }, [open]);

  function links(inMenu: boolean) {
    const selected = inMenu ? section : (active === section ? section : 'create-a-wish');
    return pages.map(page => (
      <button
        key={page}
        type="button"
        aria-current={page === selected ? 'page' : undefined}
        onClick={() => {
          setOpen(false);
          navigate(page);
        }}
      >
        <span>{titles[page]}</span>
      </button>
    ));
  }

  return (
    <header className="site-header relative shrink-0">
      <div className="masthead relative">
        <button type="button" className="brand-link absolute inset-0" aria-label="Rachnakar Designs and Patrika Studio: Our Brands" onClick={() => navigate('brands')}>
          <Masthead section={section} />
        </button>
        <div
          className="menu-position absolute"
          ref={container}
          onKeyDown={event => {
            if (event.key === 'Escape' && open) {
              event.stopPropagation();
              setOpen(false);
              toggle.current?.focus();
            }
          }}
        >
          <button
            ref={toggle}
            type="button"
            className="menu-toggle flex size-full items-center justify-center"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls={open ? menuId : undefined}
            onClick={() => setOpen(prev => !prev)}
          >
            <svg viewBox="0 0 56 44" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="5.5">
              {open ? <path d="m10 4 36 36M10 40 46 4" /> : <path d="M3 3H53M3 22H53M3 41H53" />}
            </svg>
          </button>
          {open && <nav id={menuId} className="menu-list absolute" aria-label={`${titles[section]} menu`}>{links(true)}</nav>}
        </div>
      </div>
      <nav className="link-bar relative" aria-label={`${titles[section]} navigation`}>{links(false)}</nav>
    </header>
  );
}