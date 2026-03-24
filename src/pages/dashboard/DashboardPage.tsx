import { useQuery } from '@tanstack/react-query';
import {
  FileText, Users, CheckCircle2, XCircle, Clock,
  Zap, Database, TrendingUp, ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api/admin';
import { applicationsApi } from '../../api/applications';
import { StatCard } from '../../components/ui/StatCard';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { PageSpinner } from '../../components/ui/Spinner';
import { PageHeader } from '../../components/layout/PageHeader';
import { useAuthStore } from '../../store/auth';
import { getStatusColor, getStatusLabel, timeAgo } from '../../utils';
import type { ApplicationStatus } from '../../types';

function getStatusVariant(status: ApplicationStatus) {
  const map: Record<ApplicationStatus, 'warning' | 'info' | 'success' | 'error'> = {
    pending:    'warning',
    processing: 'info',
    completed:  'success',
    failed:     'error',
  };
  return map[status];
}

export function DashboardPage() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'admin';

  const statsQuery = useQuery({
    queryKey: ['admin-stats'],
    queryFn: adminApi.getStats,
    enabled: isAdmin,
    refetchInterval: 30000,
  });

  const recentQuery = useQuery({
    queryKey: ['applications', { page: 1, limit: 6 }],
    queryFn: () => applicationsApi.getAll({ page: 1, limit: 6 }),
  });

  if (isAdmin && statsQuery.isLoading) return <PageSpinner />;

  const stats = statsQuery.data;
  const recent = recentQuery.data?.items ?? [];

  return (
    <div>
      <PageHeader
        title={`Good morning, ${user?.firstName} 👋`}
        subtitle="Here's what's happening with your recruitment pipeline today."
      />

      <div className="px-8 py-6 space-y-6">
        {/* Stats grid (admin only) */}
        {isAdmin && stats && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Applications"
              value={stats.applications.total}
              icon={<FileText className="w-5 h-5" />}
              color="indigo"
            />
            <StatCard
              label="Pending Review"
              value={stats.applications.pending}
              icon={<Clock className="w-5 h-5" />}
              color="amber"
            />
            <StatCard
              label="AI Processed"
              value={stats.applications.completed}
              icon={<CheckCircle2 className="w-5 h-5" />}
              color="green"
            />
            <StatCard
              label="Processing Errors"
              value={stats.applications.failed}
              icon={<XCircle className="w-5 h-5" />}
              color="red"
            />
          </div>
        )}

        {isAdmin && stats && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <StatCard
              label="Active Users"
              value={`${stats.users.active} / ${stats.users.total}`}
              icon={<Users className="w-5 h-5" />}
              color="purple"
              sub="HR team members"
            />
            <StatCard
              label="Indexed in Qdrant"
              value={stats.qdrant.indexedCandidates}
              icon={<Database className="w-5 h-5" />}
              color="blue"
              sub="Searchable candidate vectors"
            />
            <StatCard
              label="Processing"
              value={stats.applications.processing}
              icon={<Zap className="w-5 h-5" />}
              color="indigo"
              sub="Currently in AI pipeline"
            />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Applications */}
          <div className="lg:col-span-2">
            <Card padding="none">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                <h2 className="font-semibold text-gray-900">Recent Applications</h2>
                <Link
                  to="/applications"
                  className="text-sm text-brand-600 hover:text-brand-700 flex items-center gap-1 font-medium"
                >
                  View all <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              {recentQuery.isLoading ? (
                <div className="py-8 flex justify-center">
                  <div className="w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : recent.length === 0 ? (
                <div className="py-12 text-center text-gray-400 text-sm">
                  No applications yet.
                </div>
              ) : (
                <div className="divide-y divide-gray-50">
                  {recent.map((app) => (
                    <Link
                      key={app.id}
                      to={`/applications/${app.id}`}
                      className="flex items-center gap-4 px-6 py-3.5 hover:bg-gray-50 transition-colors group"
                    >
                      <div className="w-9 h-9 rounded-full bg-brand-100 flex items-center justify-center flex-shrink-0 text-brand-700 font-semibold text-sm">
                        {app.firstName[0]}{app.lastName[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {app.firstName} {app.lastName}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {app.positionAppliedFor ?? app.email}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <Badge variant={getStatusVariant(app.status)} dot>
                          {getStatusLabel(app.status)}
                        </Badge>
                        <span className="text-xs text-gray-400">{timeAgo(app.createdAt)}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Quick actions */}
          <div className="space-y-4">
            <Card>
              <h2 className="font-semibold text-gray-900 mb-4">Quick Actions</h2>
              <div className="space-y-2">
                <Link to="/search">
                  <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-brand-50 transition-colors group cursor-pointer">
                    <div className="w-9 h-9 rounded-lg bg-brand-100 flex items-center justify-center text-brand-600 group-hover:bg-brand-600 group-hover:text-white transition-colors">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">AI Search</p>
                      <p className="text-xs text-gray-500">Find candidates</p>
                    </div>
                  </div>
                </Link>
                <Link to="/applications">
                  <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors group cursor-pointer">
                    <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center text-gray-600">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">Applications</p>
                      <p className="text-xs text-gray-500">Review submissions</p>
                    </div>
                  </div>
                </Link>
              </div>
            </Card>

            <Card className="bg-gradient-to-br from-brand-600 to-brand-700 border-0 text-white">
              <div className="mb-3">
                <Zap className="w-8 h-8 text-brand-200 mb-2" />
                <h3 className="font-semibold text-base">AI Powered</h3>
                <p className="text-brand-200 text-sm mt-1">
                  Every resume is automatically parsed and semantically indexed for instant natural-language search.
                </p>
              </div>
              <Link to="/search">
                <button className="text-sm font-medium text-white bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg transition-colors">
                  Try AI Search →
                </button>
              </Link>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
