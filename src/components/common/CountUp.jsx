import React, { useEffect, useRef, useState } from 'react';

/**
 * Accessible count-up for numeric statistics.
 * Runs once when the element enters the viewport and honours reduced motion.
 */
export default function CountUp({ value, duration = 1100 }) {
  const numeric = Number(value);
  const isNumeric = Number.isFinite(numeric);
  const ref = useRef(null);
  const [display, setDisplay] = useState(isNumeric ? 0 : value);

  useEffect(() => {
    if (!isNumeric) {
      setDisplay(value);
      return undefined;
    }

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setDisplay(numeric);
      return undefined;
    }

    let frame = 0;
    const node = ref.current;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const tick = (now) => {
          const progress = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          setDisplay(Math.round(numeric * eased));
          if (progress < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.2 }
    );
    if (node) observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value, duration, isNumeric, numeric]);

  const text = isNumeric ? Number(display).toLocaleString('en-IN') : value;
  return <span ref={ref}>{text}</span>;
}
