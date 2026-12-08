/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import React from 'react';
import { Link } from 'wouter';
import { Moon, Sun } from 'lucide-react';
import { LogoMark } from './LogoMark';
import { Credit, WhatsAppButton } from './Credit';
import { useTheme } from '@/contexts/ThemeContext';

export function PublicLayout({
  children,
  showFloatingWhatsApp = true,
}: {
  children: React.ReactNode;
  showFloatingWhatsApp?: boolean;
}) {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex flex-col">
      <header className="sticky top-0 z-30 h-16 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="max-w-[1440px] mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-4">
          <Link href="/" className="no-underline">
            <LogoMark size={32} showWordmark />
          </Link>

          <nav className="hidden md:flex items-center gap-6 type-body-sm font-medium text-[var(--ink-2)]" aria-label="Primary">
            <Link href="/try" className="hover:text-[var(--ink)] no-underline">Try scorer</Link>
            <Link href="/guides" className="hover:text-[var(--ink)] no-underline">Guides</Link>
            <Link href="/docs" className="hover:text-[var(--ink)] no-underline">API &amp; MCP</Link>
            <Link href="/extension" className="hover:text-[var(--ink)] no-underline">Extension</Link>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="h-9 w-9 inline-flex items-center justify-center rounded-[8px] hover:bg-[var(--surface-2)] text-[var(--ink-2)]"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" strokeWidth={1.5} /> : <Moon className="h-4 w-4" strokeWidth={1.5} />}
            </button>
            <Link
              href="/login"
              className="inline-flex items-center justify-center h-9 px-4 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-2)] type-body-sm font-medium no-underline"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center justify-center h-9 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] hover:opacity-95 type-body-sm font-medium no-underline"
            >
              Start free
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[var(--line)] bg-[var(--surface)] mt-16">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 py-10 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-8">
            <div className="space-y-2 max-w-sm">
              <LogoMark size={28} showWordmark />
              <p className="type-body-sm text-[var(--ink-2)] m-0">
                Shaili (ಶೈಲಿ / शैली) learns a brand’s real voice, rewrites AI drafts without changing facts, and scores voice drift deterministically.
              </p>
            </div>
            <div className="flex flex-wrap gap-8 type-body-sm">
              <div className="space-y-2">
                <p className="type-label text-[var(--ink)] m-0">Product</p>
                <div className="flex flex-col gap-1.5 text-[var(--ink-2)]">
                  <Link href="/try" className="hover:text-[var(--ink)] no-underline">Try live scorer</Link>
                  <Link href="/guides" className="hover:text-[var(--ink)] no-underline">Feature clips</Link>
                  <Link href="/docs" className="hover:text-[var(--ink)] no-underline">API &amp; MCP reference</Link>
                  <Link href="/extension" className="hover:text-[var(--ink)] no-underline">Chrome extension</Link>
                </div>
              </div>
              <div className="space-y-2">
                <p className="type-label text-[var(--ink)] m-0">Legal &amp; info</p>
                <div className="flex flex-col gap-1.5 text-[var(--ink-2)]">
                  <Link href="/privacy" className="hover:text-[var(--ink)] no-underline">Privacy</Link>
                  <Link href="/terms" className="hover:text-[var(--ink)] no-underline">Terms</Link>
                  <a href="/humans.txt" className="hover:text-[var(--ink)] no-underline">humans.txt</a>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-[var(--line)]">
            <Credit showContact />
          </div>
        </div>
      </footer>

      {showFloatingWhatsApp && <WhatsAppButton variant="floating" />}
    </div>
  );
}
