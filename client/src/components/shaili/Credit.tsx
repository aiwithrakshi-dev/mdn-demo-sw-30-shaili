/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import React from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { CREDIT } from '@shared/credits';

export function Credit({
  compact = false,
  showContact = true,
  className = '',
}: {
  compact?: boolean;
  showContact?: boolean;
  className?: string;
}) {
  if (compact) {
    return (
      <div className={`type-body-sm text-[var(--ink-2)] ${className}`}>
        <a
          href={CREDIT.url}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-[var(--primary)] transition-colors underline underline-offset-2"
          aria-label={CREDIT.line}
        >
          Design &amp; developed by {CREDIT.name}
        </a>
      </div>
    );
  }

  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 type-body-sm text-[var(--ink-2)] ${className}`}>
      <p className="m-0">
        Design &amp; developed by {CREDIT.name} —{' '}
        <a
          href={CREDIT.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[var(--ink)] hover:text-[var(--primary)] underline underline-offset-2 font-medium"
        >
          {CREDIT.url}
        </a>
      </p>
      {showContact && (
        <p className="m-0 flex items-center gap-3">
          <span>
            {CREDIT.contact.label}:{' '}
            <a
              href={CREDIT.contact.link}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat with mydesignnexus on WhatsApp"
              className="text-[var(--ink)] hover:text-[var(--primary)] underline underline-offset-2 font-medium"
            >
              {CREDIT.contact.whatsapp}
            </a>
          </span>
        </p>
      )}
    </div>
  );
}

export function WhatsAppButton({
  variant = 'inline',
  label = 'Chat on WhatsApp',
  className = '',
}: {
  variant?: 'inline' | 'floating' | 'outline';
  label?: string;
  className?: string;
}) {
  if (variant === 'floating') {
    return (
      <a
        href={CREDIT.contact.link}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with mydesignnexus on WhatsApp"
        title={`${CREDIT.contact.label}: ${CREDIT.contact.whatsapp}`}
        className={`fixed right-5 bottom-6 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--on-primary)] sh-shadow-2 hover:scale-[1.03] active:scale-[0.98] transition-transform ${className}`}
      >
        <MessageCircle className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
      </a>
    );
  }

  if (variant === 'outline') {
    return (
      <a
        href={CREDIT.contact.link}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with mydesignnexus on WhatsApp"
        className={`inline-flex items-center justify-center gap-2 h-10 px-4 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-2)] font-medium text-[14px] transition-colors ${className}`}
      >
        <MessageCircle className="h-4 w-4 text-[var(--primary)]" strokeWidth={1.5} aria-hidden="true" />
        <span>{label}</span>
      </a>
    );
  }

  return (
    <a
      href={CREDIT.contact.link}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with mydesignnexus on WhatsApp"
      className={`inline-flex items-center justify-center gap-2 h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] hover:opacity-95 font-medium text-[14px] transition-opacity ${className}`}
    >
      <MessageCircle className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
      <span>{label}</span>
    </a>
  );
}

export function TelLink({ className = '' }: { className?: string }) {
  return (
    <a
      href={CREDIT.contact.tel}
      className={`inline-flex items-center gap-2 h-10 px-4 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-2)] font-medium text-[14px] transition-colors ${className}`}
    >
      <Phone className="h-4 w-4 text-[var(--ink-2)]" strokeWidth={1.5} aria-hidden="true" />
      <span>Call {CREDIT.contact.whatsapp}</span>
    </a>
  );
}
