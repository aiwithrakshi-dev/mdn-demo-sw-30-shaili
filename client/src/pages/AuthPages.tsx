/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import React, { Suspense, lazy, useState } from 'react';
import { Link, useLocation, useRoute } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { LogoMark } from '@/components/shaili/LogoMark';
import { Credit } from '@/components/shaili/Credit';

const Letterpress3D = lazy(() => import('@/components/shaili/Letterpress3D'));

const DEMO_ACCOUNTS = [
  { email: 'owner@hoovu.demo', label: 'Owner · Hoovu Creative' },
  { email: 'editor@hoovu.demo', label: 'Editor · Hoovu Creative' },
  { email: 'reviewer@kaapikatte.demo', label: 'Reviewer · Kaapi Katte only' },
  { email: 'dev@hoovu.demo', label: 'Developer · API & MCP' },
  { email: 'ananya@ananya.demo', label: 'Owner · Ananya Writes' },
  { email: 'admin@shaili.demo', label: 'Platform Admin' },
];

function AuthFrame({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] grid grid-cols-1 lg:grid-cols-12">
      <div className="lg:col-span-6 flex flex-col justify-between p-6 md:p-12">
        <Link href="/" className="no-underline">
          <LogoMark size={32} showWordmark />
        </Link>

        <div className="max-w-md w-full mx-auto py-10 space-y-6">
          <div className="space-y-1.5">
            <h1 className="type-h1 text-[var(--ink)] m-0">{title}</h1>
            <p className="type-body text-[var(--ink-2)] m-0">{subtitle}</p>
          </div>
          {children}
        </div>

        <div className="pt-6 border-t border-[var(--line)]">
          <Credit showContact />
        </div>
      </div>

      <div className="hidden lg:flex lg:col-span-6 border-l border-[var(--line)] bg-[var(--surface)] flex-col justify-center p-12 gap-6">
        <Suspense fallback={<div className="h-[320px] rounded-[16px] bg-[var(--surface-2)]" />}>
          <Letterpress3D mode="auth" />
        </Suspense>
        <div className="max-w-md space-y-2">
          <p className="font-serif text-[22px] leading-[30px] text-[var(--ink)] m-0">
            “Your voice, not the AI’s.”
          </p>
          <p className="type-body-sm text-[var(--ink-2)] m-0">
            Four seeded Bengaluru demo brands with 60 real samples each, verified traits, red-pencil diffs, and deterministic scoring ready from minute one.
          </p>
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const [email, setEmail] = useState('owner@hoovu.demo');
  const [password, setPassword] = useState('Demo@12345');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submitLogin(em: string, pw: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ ok: boolean; redirectTo: string }>('/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: em, password: pw }),
      });
      await qc.invalidateQueries({ queryKey: ['auth-me'] });
      setLocation(res.redirectTo || '/app');
    } catch (err: any) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthFrame title="Sign in to Shaili" subtitle="Open your editorial desk or try a seeded demo role.">
      <form
        onSubmit={e => {
          e.preventDefault();
          submitLogin(email, password);
        }}
        className="space-y-4"
      >
        <label className="block space-y-1.5">
          <span className="type-label text-[var(--ink-2)]">Email</span>
          <input
            type="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            className="w-full h-10 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="type-label text-[var(--ink-2)]">Password</span>
          <input
            type="password"
            required
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="w-full h-10 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]"
          />
        </label>

        {error && (
          <div role="alert" className="p-3 rounded-[8px] bg-[var(--off-soft)] text-[var(--off)] type-body-sm">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full h-10 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-medium disabled:opacity-50"
        >
          {loading ? 'Signing in…' : 'Sign in'}
        </button>

        <div className="flex items-center justify-between type-body-sm text-[var(--ink-2)]">
          <Link href="/forgot-password" className="hover:text-[var(--primary)]">
            Forgot password?
          </Link>
          <Link href="/signup" className="hover:text-[var(--primary)]">
            Create workspace
          </Link>
        </div>
      </form>

      <div className="pt-4 border-t border-[var(--line)] space-y-2.5">
        <p className="type-label text-[var(--ink-2)] m-0">Try a demo account (password: Demo@12345)</p>
        <div className="flex flex-wrap gap-2">
          {DEMO_ACCOUNTS.map(acc => (
            <button
              key={acc.email}
              type="button"
              onClick={() => {
                setEmail(acc.email);
                setPassword('Demo@12345');
                submitLogin(acc.email, 'Demo@12345');
              }}
              className="h-8 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-2)] type-body-sm text-[var(--ink)]"
            >
              {acc.label}
            </button>
          ))}
        </div>
      </div>
    </AuthFrame>
  );
}

export function SignupPage() {
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await apiFetch('/api/v1/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ name, email, workspaceName, password }),
      });
      await qc.invalidateQueries({ queryKey: ['auth-me'] });
      setLocation('/app');
    } catch (err: any) {
      setError(err.message || 'Sign up failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthFrame title="Create a Shaili workspace" subtitle="Teach your first brand voice in minutes.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block space-y-1">
          <span className="type-label text-[var(--ink-2)]">Full name</span>
          <input required value={name} onChange={e => setName(e.target.value)} className="w-full h-10 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--surface)]" />
        </label>
        <label className="block space-y-1">
          <span className="type-label text-[var(--ink-2)]">Work email</span>
          <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full h-10 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--surface)]" />
        </label>
        <label className="block space-y-1">
          <span className="type-label text-[var(--ink-2)]">Workspace name</span>
          <input required value={workspaceName} onChange={e => setWorkspaceName(e.target.value)} placeholder="e.g. Namma Studio" className="w-full h-10 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--surface)]" />
        </label>
        <label className="block space-y-1">
          <span className="type-label text-[var(--ink-2)]">Password (10+ chars, letter &amp; number)</span>
          <input type="password" required minLength={10} value={password} onChange={e => setPassword(e.target.value)} className="w-full h-10 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--surface)]" />
        </label>
        {error && <div role="alert" className="p-3 rounded-[8px] bg-[var(--off-soft)] text-[var(--off)] type-body-sm">{error}</div>}
        <button type="submit" disabled={loading} className="w-full h-10 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-medium">
          {loading ? 'Creating workspace…' : 'Create workspace'}
        </button>
        <p className="type-body-sm text-[var(--ink-2)] text-center m-0">
          Already have an account? <Link href="/login" className="text-[var(--primary)]">Sign in</Link>
        </p>
      </form>
    </AuthFrame>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('editor@hoovu.demo');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await apiFetch('/api/v1/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
    setResult(res);
    setLoading(false);
  }

  return (
    <AuthFrame title="Reset your password" subtitle="Enter your account email to receive a single-use reset link.">
      <form onSubmit={submit} className="space-y-4">
        <label className="block space-y-1">
          <span className="type-label text-[var(--ink-2)]">Email</span>
          <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full h-10 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--surface)]" />
        </label>
        <button type="submit" disabled={loading} className="w-full h-10 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-medium">
          {loading ? 'Sending…' : 'Send reset link'}
        </button>
        {result && (
          <div className="sh-paper p-4 space-y-2 type-body-sm">
            <p className="m-0 text-[var(--ink)]">{result.message}</p>
            {result.demoLink && (
              <div className="p-2.5 rounded-[6px] bg-[var(--info-soft)] text-[var(--info)]">
                <p className="m-0 font-semibold">{result.demoNotice}</p>
                <Link href={result.demoLink} className="underline font-mono text-[12px]">
                  {result.demoLink}
                </Link>
              </div>
            )}
          </div>
        )}
      </form>
    </AuthFrame>
  );
}

export function ResetPasswordPage() {
  const [, params] = useRoute('/reset-password/:token');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      const res = await apiFetch('/api/v1/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token: params?.token, password }),
      });
      setMsg(res.message);
    } catch (e: any) {
      setErr(e.message);
    }
  }

  return (
    <AuthFrame title="Choose a new password" subtitle="Use at least 10 characters with a letter and a number.">
      <form onSubmit={submit} className="space-y-4">
        <label className="block space-y-1">
          <span className="type-label text-[var(--ink-2)]">New password</span>
          <input type="password" required minLength={10} value={password} onChange={e => setPassword(e.target.value)} className="w-full h-10 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--surface)]" />
        </label>
        {err && <p className="type-body-sm text-[var(--off)]">{err}</p>}
        {msg && (
          <div className="p-3 rounded-[8px] bg-[var(--added-soft)] text-[var(--added)] type-body-sm">
            {msg} <Link href="/login" className="underline font-semibold ml-1">Sign in</Link>
          </div>
        )}
        <button type="submit" className="w-full h-10 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-medium">
          Update password
        </button>
      </form>
    </AuthFrame>
  );
}

export function InviteAcceptPage() {
  const [, params] = useRoute('/invite/:token');
  const [, setLocation] = useLocation();
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch(`/api/v1/auth/invite/${params?.token}/accept`, {
        method: 'POST',
        body: JSON.stringify({ name, password }),
      });
      setLocation('/app');
    } catch (e: any) {
      setErr(e.message);
    }
  }

  return (
    <AuthFrame title="Accept workspace invite" subtitle="Set your name and password to join the team.">
      <form onSubmit={submit} className="space-y-4">
        <label className="block space-y-1">
          <span className="type-label text-[var(--ink-2)]">Full name</span>
          <input required value={name} onChange={e => setName(e.target.value)} className="w-full h-10 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--surface)]" />
        </label>
        <label className="block space-y-1">
          <span className="type-label text-[var(--ink-2)]">Password (10+ chars)</span>
          <input type="password" required minLength={10} value={password} onChange={e => setPassword(e.target.value)} className="w-full h-10 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--surface)]" />
        </label>
        {err && <p className="type-body-sm text-[var(--off)]">{err}</p>}
        <button type="submit" className="w-full h-10 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-medium">
          Join workspace
        </button>
      </form>
    </AuthFrame>
  );
}
