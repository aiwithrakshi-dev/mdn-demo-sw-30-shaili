/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import React from 'react';
import { Link } from 'wouter';
import { PublicLayout } from '@/components/shaili/PublicLayout';

export default function NotFound() {
  return (
    <PublicLayout>
      <div className="max-w-lg mx-auto px-4 py-24 text-center space-y-4">
        <p className="type-label text-[var(--primary)] m-0">404</p>
        <h1 className="type-h1 text-[var(--ink)] m-0">Page not found</h1>
        <p className="type-body text-[var(--ink-2)] m-0">
          The page you are looking for was moved or does not exist on this editorial desk.
        </p>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center justify-center h-10 px-5 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-medium no-underline"
          >
            Return home
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
