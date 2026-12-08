/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import React, { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Info,
  Layers,
  LogOut,
  Moon,
  Palette,
  PenLine,
  Plug,
  Settings,
  Shield,
  Sun,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { LogoMark } from './LogoMark';
import { Credit } from './Credit';
import { useTheme } from '@/contexts/ThemeContext';
import { CREDIT } from '@shared/credits';

export function useAuthSession() {
  return useQuery({
    queryKey: ['auth-me'],
    queryFn: () => apiFetch<{ authenticated: boolean; demoMode: boolean; user: any; workspaces?: any[] }>('/api/v1/auth/me'),
    staleTime: 15_000,
  });
}

export function AppShell({
  children,
  title,
  subtitle,
  actions,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  const [location, setLocation] = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const qc = useQueryClient();

  const { data: session, isLoading } = useAuthSession();
  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => apiFetch<{ notifications: any[] }>('/api/v1/notifications'),
    enabled: Boolean(session?.authenticated && session?.user?.workspaceId),
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center">
        <div className="sh-paper p-6 flex items-center gap-3">
          <LogoMark size={28} />
          <span className="type-body text-[var(--ink-2)]">Opening your editor’s desk…</span>
        </div>
      </div>
    );
  }

  if (!session?.authenticated) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center p-6">
        <div className="sh-paper p-8 max-w-md w-full space-y-4 text-center">
          <div className="flex justify-center">
            <LogoMark size={40} showWordmark />
          </div>
          <h1 className="type-h1 text-[var(--ink)] m-0">Sign in to Shaili</h1>
          <p className="type-body text-[var(--ink-2)] m-0">
            Use one of the seeded demo accounts or your workspace credentials to open the editorial desk.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Link
              href="/login"
              className="inline-flex items-center justify-center h-10 px-5 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-medium"
            >
              Sign in
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center h-10 px-5 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] font-medium"
            >
              Back to home
            </Link>
          </div>
          <div className="pt-4 border-t border-[var(--line)]">
            <Credit compact />
          </div>
        </div>
      </div>
    );
  }

  const user = session.user;
  const role = user.role as string;

  const navItems = [
    { href: '/app', label: 'Brands', icon: Layers, show: role !== 'platform_admin' },
    { href: '/app/write', label: 'Write', icon: PenLine, show: ['owner', 'editor', 'reviewer'].includes(role) },
    { href: '/app/score', label: 'Score', icon: Gauge, show: ['owner', 'editor', 'reviewer'].includes(role) },
    { href: '/app/review', label: 'Review', icon: CheckSquare, show: ['owner', 'reviewer', 'editor'].includes(role) },
    { href: '/app/integrations', label: 'Integrations', icon: Plug, show: ['owner', 'developer'].includes(role) },
    { href: '/app/usage', label: 'Usage', icon: BarChart3, show: ['owner', 'editor', 'developer'].includes(role) },
    { href: '/app/activity', label: 'Activity', icon: Activity, show: role !== 'platform_admin' },
    { href: '/app/settings', label: 'Settings', icon: Settings, show: role !== 'platform_admin' },
    { href: '/admin', label: 'Admin console', icon: Shield, show: role === 'platform_admin' },
    { href: '/app/design-system', label: 'Design system', icon: Palette, show: true },
    { href: '/app/about', label: 'About & credits', icon: Info, show: true },
  ].filter(item => item.show);

  async function handleLogout() {
    await apiFetch('/api/v1/auth/logout', { method: 'POST' });
    await qc.invalidateQueries({ queryKey: ['auth-me'] });
    setLocation('/login');
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex flex-col">
      {user.isDemoWorkspace && !bannerDismissed && (
        <div className="bg-[var(--surface-2)] border-b border-[var(--line)] px-4 py-2 flex items-center justify-between gap-3 type-body-sm">
          <span className="text-[var(--ink)]">
            <strong>Demo workspace:</strong> {user.workspaceName} · Signed in as{' '}
            <span className="font-mono text-[12px]">{user.email}</span> ({role})
          </span>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            className="p-1 rounded hover:bg-[var(--surface)] text-[var(--ink-2)]"
            aria-label="Dismiss demo banner"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="flex flex-1 min-h-0">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden md:flex flex-col border-r border-[var(--line)] bg-[var(--surface)] transition-all shrink-0 ${
            collapsed ? 'w-[68px]' : 'w-[240px]'
          }`}
        >
          <div className="h-14 px-4 flex items-center justify-between border-b border-[var(--line)]">
            <Link href={role === 'platform_admin' ? '/admin' : '/app'} className="flex items-center gap-2 no-underline">
              <LogoMark size={28} showWordmark={!collapsed} />
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed(c => !c)}
              className="h-8 w-8 inline-flex items-center justify-center rounded-[6px] hover:bg-[var(--surface-2)] text-[var(--ink-2)]"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          </div>

          <nav className="flex-1 p-2 space-y-1 overflow-y-auto" aria-label="Main navigation">
            {navItems.map(item => {
              const Icon = item.icon;
              const active =
                item.href === '/app'
                  ? location === '/app'
                  : location.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  className={`flex items-center gap-2.5 h-10 px-3 rounded-[8px] type-body-sm font-medium transition-colors no-underline ${
                    active
                      ? 'bg-[var(--primary-soft)] text-[var(--primary)]'
                      : 'text-[var(--ink-2)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </nav>

          {/* Mandatory mydesignnexus credit at foot of sidebar */}
          <div className="p-3 border-t border-[var(--line)]">
            {collapsed ? (
              <a
                href={CREDIT.url}
                target="_blank"
                rel="noopener noreferrer"
                title={CREDIT.line}
                aria-label={CREDIT.line}
                className="h-8 w-8 mx-auto inline-flex items-center justify-center rounded-[6px] text-[var(--ink-2)] hover:text-[var(--primary)] hover:bg-[var(--surface-2)]"
              >
                <BookOpen className="h-4 w-4" />
              </a>
            ) : (
              <div className="space-y-1">
                <Credit compact />
                <a
                  href={CREDIT.contact.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block type-label text-[var(--ink-2)] hover:text-[var(--primary)] no-underline"
                >
                  WhatsApp: {CREDIT.contact.whatsapp}
                </a>
              </div>
            )}
          </div>
        </aside>

        {/* Main area */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 px-4 md:px-6 border-b border-[var(--line)] bg-[var(--surface)] flex items-center justify-between gap-3 sticky top-0 z-20">
            <div className="flex items-center gap-3 min-w-0">
              <Link href="/app" className="md:hidden">
                <LogoMark size={28} />
              </Link>
              <span className="type-body-sm font-semibold text-[var(--ink)] truncate">
                {user.workspaceName || 'Platform Administration'}
              </span>
              <span className="hidden sm:inline-flex px-2 py-0.5 rounded-[6px] bg-[var(--surface-2)] text-[var(--ink-2)] type-label">
                {role}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/docs"
                className="hidden sm:inline-flex items-center h-8 px-3 rounded-[8px] type-body-sm text-[var(--ink-2)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)] no-underline"
              >
                API &amp; MCP Docs
              </Link>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen(o => !o)}
                  className="h-8 w-8 inline-flex items-center justify-center rounded-[8px] hover:bg-[var(--surface-2)] text-[var(--ink-2)]"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" strokeWidth={1.5} />
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-[12px] border border-[var(--line)] bg-[var(--surface)] sh-shadow-1 p-3 z-30 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="type-label text-[var(--ink)]">Notifications</span>
                      <button type="button" onClick={() => setNotifOpen(false)} className="text-[var(--ink-2)]">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {(notifData?.notifications || []).length === 0 ? (
                      <p className="type-body-sm text-[var(--ink-2)] m-0">All caught up.</p>
                    ) : (
                      (notifData?.notifications || []).map((n: any) => (
                        <Link
                          key={n.id}
                          href={n.href || '/app'}
                          onClick={() => setNotifOpen(false)}
                          className="block p-2 rounded-[8px] hover:bg-[var(--surface-2)] no-underline"
                        >
                          <p className="type-body-sm font-medium text-[var(--ink)] m-0">{n.title}</p>
                          <p className="type-body-sm text-[var(--ink-2)] m-0">{n.body}</p>
                        </Link>
                      ))
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                className="h-8 w-8 inline-flex items-center justify-center rounded-[8px] hover:bg-[var(--surface-2)] text-[var(--ink-2)]"
                aria-label="Toggle light and dark theme"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" strokeWidth={1.5} /> : <Moon className="h-4 w-4" strokeWidth={1.5} />}
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-[8px] hover:bg-[var(--surface-2)] text-[var(--ink-2)] type-body-sm"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.5} />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 md:p-6 pb-20 md:pb-8 max-w-[1440px] w-full mx-auto">
            {(title || actions) && (
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                  {title && <h1 className="type-h1 text-[var(--ink)] m-0">{title}</h1>}
                  {subtitle && <p className="type-body-sm text-[var(--ink-2)] m-0 mt-1">{subtitle}</p>}
                </div>
                {actions && <div className="flex items-center gap-2">{actions}</div>}
              </div>
            )}
            {children}
          </main>
        </div>
      </div>

      {/* Mobile bottom navigation bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-[var(--surface)] border-t border-[var(--line)] flex items-center justify-around px-2 z-30"
        aria-label="Mobile navigation"
      >
        {navItems.slice(0, 5).map(item => {
          const Icon = item.icon;
          const active = item.href === '/app' ? location === '/app' : location.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center min-w-[44px] min-h-[44px] gap-0.5 no-underline ${
                active ? 'text-[var(--primary)]' : 'text-[var(--ink-2)]'
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={1.5} />
              <span className="text-[11px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
