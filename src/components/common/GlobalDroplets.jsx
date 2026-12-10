import React from 'react';

const DROPLETS = [
  { left: '6%', size: 10, delay: '0s', duration: '13s', opacity: 0.22, blur: 1 },
  { left: '14%', size: 6, delay: '3.2s', duration: '16s', opacity: 0.16, blur: 1.5 },
  { left: '23%', size: 14, delay: '7.5s', duration: '19s', opacity: 0.2, blur: 2 },
  { left: '31%', size: 7, delay: '1.8s', duration: '15s', opacity: 0.14, blur: 1 },
  { left: '39%', size: 11, delay: '9.4s', duration: '21s', opacity: 0.18, blur: 2 },
  { left: '47%', size: 5, delay: '4.6s', duration: '14s', opacity: 0.13, blur: 1 },
  { left: '55%', size: 13, delay: '11.2s', duration: '18s', opacity: 0.2, blur: 2 },
  { left: '63%', size: 8, delay: '2.4s', duration: '17s', opacity: 0.16, blur: 1 },
  { left: '71%', size: 16, delay: '6.1s', duration: '22s', opacity: 0.19, blur: 2.5 },
  { left: '79%', size: 6, delay: '8.7s', duration: '15s', opacity: 0.14, blur: 1 },
  { left: '87%', size: 12, delay: '0.9s', duration: '20s', opacity: 0.21, blur: 2 },
  { left: '94%', size: 9, delay: '5.5s', duration: '16s', opacity: 0.15, blur: 1.5 },
];

const DRIPS = [
  { left: '18%', delay: '2s', duration: '9s' },
  { left: '68%', delay: '6s', duration: '11s' },
  { left: '88%', delay: '10s', duration: '12s' },
];

/**
 * App-wide decorative droplet field. Pure CSS animation, no render loop.
 * Fixed behind all content and non-interactive so it never blocks controls.
 */
export default function GlobalDroplets() {
  return (
    <div className="global-droplets" aria-hidden="true">
      {DROPLETS.map((d, index) => (
        <span
          key={`drop-${index}`}
          className="droplet"
          style={{
            left: d.left,
            width: `${d.size}px`,
            height: `${d.size * 1.35}px`,
            animationDelay: d.delay,
            animationDuration: d.duration,
            '--drop-opacity': d.opacity,
            filter: `blur(${d.blur}px)`,
          }}
        />
      ))}
      {DRIPS.map((d, index) => (
        <span
          key={`drip-${index}`}
          className="droplet-drip"
          style={{ left: d.left, animationDelay: d.delay, animationDuration: d.duration }}
        />
      ))}
    </div>
  );
}
