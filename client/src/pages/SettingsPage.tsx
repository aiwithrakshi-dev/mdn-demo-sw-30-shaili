/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AppShell } from '@/components/shaili/AppShell';
import { StatusPill } from '@/components/shaili/VoiceComponents';
import { apiFetch } from '@/lib/api';

export default function SettingsPage() {
  const qc = useQueryClient();
  const { data: meData } = useQuery({
    queryKey: ['auth-me'],
    queryFn: () => apiFetch<any>('/api/v1/auth/me'),
  });
  const { data: membersData } = useQuery({
    queryKey: ['members'],
    queryFn: () => apiFetch<{ members: any[] }>('/api/v1/workspace/members'),
  });

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('editor');
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  async function sendInvite(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiFetch<{ inviteUrl: string }>('/api/v1/workspace/invites', {
      method: 'POST',
      body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
    });
    setInviteLink(res.inviteUrl);
    setInviteEmail('');
    await qc.invalidateQueries({ queryKey: ['members'] });
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    await apiFetch('/api/v1/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword: curPw, newPassword: newPw }),
    });
    setCurPw('');
    setNewPw('');
    setMsg('Password updated.');
  }

  return (
    <AppShell
      title="Settings"
      subtitle="Manage your workspace team, account security, and data portability."
    >
      {msg && <div className="p-3 rounded-[8px] bg-[var(--added-soft)] text-[var(--added)] type-body-sm">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="sh-paper p-6 space-y-4">
          <h2 className="type-h2 m-0">Workspace Team</h2>
          <form onSubmit={sendInvite} className="flex flex-wrap gap-2">
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={e => setInviteEmail(e.target.value)}
              placeholder="teammate@agency.in"
              className="flex-1 h-9 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--bg)] type-body-sm"
            />
            <select value={inviteRole} onChange={e => setInviteRole(e.target.value)} className="h-9 px-2 rounded-[6px] border border-[var(--line)] bg-[var(--bg)] type-body-sm">
              <option value="editor">Editor</option>
              <option value="reviewer">Reviewer</option>
              <option value="developer">Developer</option>
              <option value="admin">Admin</option>
            </select>
            <button type="submit" className="h-9 px-4 rounded-[8px] bg-[var(--primary)] text-[var(--on-primary)] type-body-sm font-medium">
              Invite
            </button>
          </form>

          {inviteLink && (
            <div className="p-3 rounded-[8px] bg-[var(--info-soft)] text-[var(--info)] type-body-sm">
              Demo invite link: <code className="font-mono text-[12px] break-all">{inviteLink}</code>
            </div>
          )}

          <div className="space-y-2">
            {(membersData?.members || []).map((m: any) => (
              <div key={m.userId} className="flex items-center justify-between p-3 rounded-[8px] border border-[var(--line)] bg-[var(--bg)]">
                <div>
                  <p className="font-medium text-[14px] m-0">{m.name}</p>
                  <p className="type-body-sm text-[var(--ink-2)] m-0">{m.email}</p>
                </div>
                <StatusPill label={m.role} tone="neutral" />
              </div>
            ))}
          </div>
        </div>

        <div className="sh-paper p-6 space-y-4 h-fit">
          <h2 className="type-h2 m-0">Account Security</h2>
          <p className="type-body-sm text-[var(--ink-2)] m-0">
            Signed in as <strong>{meData?.user?.email}</strong>.
          </p>
          <form onSubmit={changePassword} className="space-y-3">
            <input
              type="password"
              required
              value={curPw}
              onChange={e => setCurPw(e.target.value)}
              placeholder="Current password"
              className="w-full h-9 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--bg)] type-body-sm"
            />
            <input
              type="password"
              required
              minLength={10}
              value={newPw}
              onChange={e => setNewPw(e.target.value)}
              placeholder="New password (10+ chars)"
              className="w-full h-9 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--bg)] type-body-sm"
            />
            <button type="submit" className="h-9 px-4 rounded-[8px] bg-[var(--primary)] text-[var(--on-primary)] type-body-sm font-medium">
              Update password
            </button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
