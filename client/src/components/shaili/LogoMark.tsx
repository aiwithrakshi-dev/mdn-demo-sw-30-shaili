/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import React from 'react';
import { APP_NAME } from '@shared/credits';

export function LogoMark({
  size = 32,
  showWordmark = false,
  className = '',
}: {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span
        className="inline-flex items-center justify-center rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] shrink-0"
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        <svg
          width={Math.round(size * 0.62)}
          height={Math.round(size * 0.62)}
          viewBox="0 0 28 28"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Single pen-stroke serif S ending in a proofreader's caret (^) */}
          <path
            d="M19.5 7.2C18.2 5.4 15.8 4.5 13.2 4.8C9.8 5.2 7.6 7.4 8.0 10.1C8.4 12.6 11.2 13.4 14.3 14.2C17.6 15.0 20.2 16.2 19.8 19.3C19.4 22.1 16.4 23.6 12.9 23.2C10.4 22.9 8.6 21.8 7.5 20.3"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <path
            d="M20.2 22.5L22.8 19.2L25.4 22.5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {showWordmark && (
        <span className="font-sans font-bold tracking-tight text-[var(--ink)] text-[18px] leading-none">
          {APP_NAME}
        </span>
      )}
    </span>
  );
}

export function ProofMark({
  kind,
  className = '',
}: {
  kind: 'caret' | 'pilcrow' | 'delete';
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center text-[var(--primary)] font-serif font-semibold select-none ${className}`}
    >
      {kind === 'caret' && (
        <svg width="18" height="14" viewBox="0 0 18 14" fill="none">
          <path d="M2 12L9 2L16 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {kind === 'pilcrow' && <span className="text-[18px] leading-none">¶</span>}
      {kind === 'delete' && (
        <svg width="18" height="16" viewBox="0 0 18 16" fill="none">
          <path d="M3 13C6 10 12 4 14 3C16 2 16 6 12 8C8 10 4 9 5 5C6 2 10 3 15 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )}
    </span>
  );
}
