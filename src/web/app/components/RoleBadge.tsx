'use client';

import { BadgeCheck, ShieldCheck } from 'lucide-react';
import type { UserRole } from '@/shared/db/types';

const BADGE_MAP: Record<
  Exclude<UserRole, 'student'>,
  { label: string; className: string }
> = {
  super_admin: { label: 'Super Admin', className: 'text-amber-500' },
  faculty: { label: 'Faculty', className: 'text-amber-500' },
  lead: { label: 'Lead', className: 'text-blue-600 dark:text-blue-400' },
  team: { label: 'Team', className: 'text-emerald-600 dark:text-emerald-400' },
};

export function RoleBadge({
  role,
  size = 'sm',
}: {
  role?: UserRole | null;
  size?: 'sm' | 'md';
}) {
  if (!role || role === 'student') return null;

  const meta = BADGE_MAP[role];
  const iconClass = size === 'md' ? 'w-5 h-5' : 'w-4 h-4';

  return (
    <span title={meta.label} className="inline-flex items-center shrink-0">
      {role === 'super_admin' ? (
        <ShieldCheck className={`${iconClass} ${meta.className}`} />
      ) : (
        <BadgeCheck className={`${iconClass} ${meta.className}`} />
      )}
    </span>
  );
}