import { format, parseISO, formatDistanceToNow } from 'date-fns';
import type { ApplicationStatus } from '../types';

export function formatDate(date: string | Date | null): string {
  if (!date) return '—';
  try {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return format(d, 'MMM d, yyyy');
  } catch {
    return '—';
  }
}

export function formatDateTime(date: string | Date | null): string {
  if (!date) return '—';
  try {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return format(d, 'MMM d, yyyy h:mm a');
  } catch {
    return '—';
  }
}

export function timeAgo(date: string | Date | null): string {
  if (!date) return '—';
  try {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return formatDistanceToNow(d, { addSuffix: true });
  } catch {
    return '—';
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getStatusColor(status: ApplicationStatus): string {
  const map: Record<ApplicationStatus, string> = {
    pending:    'bg-amber-100 text-amber-800',
    processing: 'bg-blue-100 text-blue-800',
    completed:  'bg-emerald-100 text-emerald-800',
    failed:     'bg-red-100 text-red-800',
  };
  return map[status] ?? 'bg-gray-100 text-gray-800';
}

export function getStatusLabel(status: ApplicationStatus): string {
  const map: Record<ApplicationStatus, string> = {
    pending:    'Pending',
    processing: 'Processing',
    completed:  'Completed',
    failed:     'Failed',
  };
  return map[status] ?? status;
}

export function getRoleLabel(role: string): string {
  const map: Record<string, string> = {
    admin:     'Admin',
    hr:        'HR',
    recruiter: 'Recruiter',
  };
  return map[role] ?? role;
}

export function getScoreColor(score: number): string {
  if (score >= 0.8) return 'text-emerald-600';
  if (score >= 0.6) return 'text-blue-600';
  if (score >= 0.4) return 'text-amber-600';
  return 'text-gray-500';
}

export function initials(firstName: string, lastName: string): string {
  return `${firstName[0] ?? ''}${lastName[0] ?? ''}`.toUpperCase();
}
