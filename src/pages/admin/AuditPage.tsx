import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity, ShieldAlert, TimerReset } from 'lucide-react';
import { adminApi } from '../../api/admin';
import { PageHeader } from '../../components/layout/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';
import { PageSpinner } from '../../components/ui/Spinner';
import { StatCard } from '../../components/ui/StatCard';
import { formatDateTime } from '../../utils';
import type { AuditAction, AuditLog } from '../../types';

function formatAction(action: AuditAction) {
  return action
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function getActionVariant(action: AuditAction): 'default' | 'info' | 'success' | 'warning' | 'error' | 'purple' {
  if (action === 'login' || action === 'token_refresh') return 'success';
  if (action === 'search_performed' || action === 'profile_viewed') return 'info';
  if (action === 'login_failed' || action === 'user_deactivated') return 'error';
  if (action === 'user_created' || action === 'user_updated') return 'purple';
  if (action === 'application_status_changed' || action === 'resume_downloaded') return 'warning';
  return 'default';
}

function summarizeMetadata(metadata: AuditLog['metadata']) {
  if (!metadata) return '—';

  const entries = Object.entries(metadata).slice(0, 3);
  if (!entries.length) return '—';

  return entries
    .map(([key, value]) => {
      if (Array.isArray(value)) {
        return `${key}: ${value.join(', ')}`;
      }
      if (typeof value === 'object' && value !== null) {
        return `${key}: ${JSON.stringify(value)}`;
      }
      return `${key}: ${String(value)}`;
    })
    .join(' • ');
}

export function AuditPage() {
  const [page, setPage] = useState(1);

  const auditQuery = useQuery({
    queryKey: ['audit-logs', page],
    queryFn: () => adminApi.getAuditLogs({ page, limit: 20 }),
  });

  if (auditQuery.isLoading) {
    return <PageSpinner />;
  }

  const data = auditQuery.data;
  const latestEntry = data?.items[0];
  const riskyEvents = data?.items.filter(
    (log) => log.action === 'login_failed' || log.action === 'user_deactivated',
  ).length ?? 0;

  return (
    <div>
      <PageHeader
        title="Audit Logs"
        subtitle={data ? `${data.total} recorded events across authentication, search, and admin activity.` : 'Loading audit history...'}
      />

      <div className="px-8 py-6 space-y-6">
        {data && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <StatCard
              label="Total Events"
              value={data.total}
              icon={<Activity className="w-5 h-5" />}
              color="indigo"
              sub="Immutable audit trail entries"
            />
            <StatCard
              label="Risk Signals"
              value={riskyEvents}
              icon={<ShieldAlert className="w-5 h-5" />}
              color="red"
              sub="On the current page"
            />
            <StatCard
              label="Latest Event"
              value={latestEntry ? formatDateTime(latestEntry.createdAt) : '—'}
              icon={<TimerReset className="w-5 h-5" />}
              color="blue"
              sub="Most recent recorded action"
            />
          </div>
        )}

        <Card padding="none">
          {!data?.items.length ? (
            <EmptyState
              icon={<Activity className="w-8 h-8" />}
              title="No audit activity yet"
              description="System events will appear here once users start signing in, searching, and managing records."
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px]">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50">
                      {['Action', 'Resource', 'Actor', 'IP', 'Metadata', 'Created'].map((heading) => (
                        <th
                          key={heading}
                          className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {data.items.map((log) => (
                      <tr key={log.id} className="align-top hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                          <Badge variant={getActionVariant(log.action)}>
                            {formatAction(log.action)}
                          </Badge>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm font-medium text-gray-900">
                            {log.resourceType || 'System'}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {log.resourceId ? log.resourceId.slice(0, 8) : '—'}
                          </p>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm text-gray-900">{log.userId ? log.userId.slice(0, 8) : 'System'}</p>
                          <p className="mt-1 text-xs text-gray-500 truncate max-w-48">
                            {log.userAgent || 'User agent unavailable'}
                          </p>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">{log.ipAddress || '—'}</td>
                        <td className="px-6 py-4">
                          <p className="max-w-md text-sm leading-6 text-gray-600">{summarizeMetadata(log.metadata)}</p>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">{formatDateTime(log.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-gray-100 px-6">
                <Pagination
                  page={data.page}
                  totalPages={data.totalPages}
                  total={data.total}
                  limit={data.limit}
                  onPageChange={setPage}
                />
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
