import React from 'react';

// Line icons drawn on a 24px grid, 2px stroke. Decorative unless a label is passed.
const P = {
  home: 'M3 10.5 12 3l9 7.5M5 9.5V20h14V9.5M10 20v-6h4v6',
  insights: 'M3 20h18M6 16v-5M11 16V7M16 16v-8M20 16v-3',
  activity: 'M13 2.5a2 2 0 1 0 0 4 2 2 0 1 0 0-4M8 21l3-6 3 2v4M6 12l3-4 4 1 3 3 3 1M11 15l-1-6',
  history: 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4',
  me: 'M12 4a4 4 0 1 0 0 8 4 4 0 1 0 0-8M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6',
  check: 'M5 12.5 9.5 17 19 7.5',
  alert: 'M12 3 2 20h20L12 3ZM12 10v4M12 17v.5',
  off: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M6 6l12 12',
  approx: 'M5 9c2-2 4-2 7 0s5 2 7 0M5 15c2-2 4-2 7 0s5 2 7 0',
  flask: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3M7.5 15h9',
  back: 'm15 5-7 7 7 7',
  next: 'm9 5 7 7-7 7',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M12 11v6M12 7.5v.5',
  walking: 'M13 2.5a2 2 0 1 0 0 4 2 2 0 1 0 0-4M10 21l2-6 3 3v3M8 11l3-3 3 2 3 3M11 8l-1 7',
  balance: 'M12 3v18M5 21h14M5 8h14M5 8l-3 6h6L5 8ZM19 8l-3 6h6l-3-6Z',
  strength: 'M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12',
  mobility: 'M12 3a9 9 0 1 1-6.4 2.6M5 3v4h4',
  battery: 'M2 7h17v10H2zM22 11v2',
  sync: 'M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4',
  shield: 'M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6l-8-3Z',
  bell: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4l2-2ZM10 21h4',
  target: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10M12 11a1 1 0 1 0 0 2 1 1 0 1 0 0-2',
  share: 'M12 3v12M7 8l5-5 5 5M5 13v7h14v-7',
  card: 'M3 6h18v12H3zM3 10h18',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18',
  sliders: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4',
  insole: 'M12 2c4 0 6 3.5 6 8 0 4-1.5 6-1.5 9 0 2-1.5 3-4.5 3s-4.5-1-4.5-3c0-3-1.5-5-1.5-9 0-4.5 2-8 6-8Z',
  sensor: 'M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7',
  play: 'M7 4v16l13-8L7 4Z',
  pause: 'M7 4h3v16H7zM14 4h3v16h-3z',
  copy: 'M8 8h12v12H8zM4 16V4h12',
  user: 'M12 4a4 4 0 1 0 0 8 4 4 0 1 0 0-8M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6',
  restart: 'M4 12a8 8 0 1 0 2.3-5.7L4 8.5M4 4v4.5h4.5',
  plus: 'M12 5v14M5 12h14',
  doc: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5',
  light: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z',
};

export default function Icon({ name, size = 22, label, ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden={label ? undefined : true}
      role={label ? 'img' : undefined} aria-label={label} {...rest}>
      <path d={P[name]} />
    </svg>
  );
}
