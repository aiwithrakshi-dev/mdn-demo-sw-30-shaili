/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import React, { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { MOTION } from './tokens';

gsap.registerPlugin(useGSAP);

export function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (!ref.current) return;
        gsap.from(ref.current, {
          opacity: 0,
          y: MOTION.offsetY,
          duration: MOTION.duration.md,
          delay,
          ease: MOTION.ease.enter,
          clearProps: 'transform,opacity',
        });
      });
    },
    { scope: ref }
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

export function Stagger({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (!ref.current) return;
        const items = Array.from(ref.current.children).slice(0, 20);
        if (items.length === 0) return;
        gsap.from(items, {
          opacity: 0,
          y: MOTION.offsetY,
          duration: MOTION.duration.md,
          stagger: MOTION.stagger,
          ease: MOTION.ease.enter,
          clearProps: 'transform,opacity',
        });
      });
    },
    { scope: ref }
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

export function useCountTo(target: number, from = 0): number {
  const [val, setVal] = useState(target);
  const objRef = useRef({ value: from });

  useGSAP(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setVal(target);
      return;
    }
    objRef.current.value = from;
    gsap.to(objRef.current, {
      value: target,
      duration: MOTION.duration.lg,
      ease: MOTION.ease.settle,
      onUpdate: () => setVal(Math.round(objRef.current.value)),
    });
  }, [target, from]);

  return val;
}

export function DrawLine({
  className = '',
}: {
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 8"
      className={`h-2 w-24 text-[var(--primary)] ${className}`}
      fill="none"
    >
      <path
        d="M2 5.5C28 2.5 64 2.5 118 4.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}
