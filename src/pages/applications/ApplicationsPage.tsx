import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Search, Filter, FileText, ExternalLink } from 'lucide-react';
import { applicationsApi } from '../../api/applications';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { Pagination } from '../../components/ui/Pagination';
import { PageSpinner } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeader } from '../../components/layout/PageHeader';
import { getStatusLabel, timeAgo, formatFileSize } from '../../utils';
import type { ApplicationStatus } from '../../types';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'processing', label: 'Processing' },
  { value: 'completed', label: 'Completed' },
  { value: 'failed', label: 'Failed' },
];

function getStatusVariant(status: ApplicationStatus) {
  const map: Record<ApplicationStatus, 'warning' | 'info' | 'success' | 'error'> = {
    pending: 'warning', processing: 'info', completed: 'success', failed: 'error',
  };
  return map[status];
}

export function ApplicationsPage() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [emailSearch, setEmailSearch] = useState('');
  const [emailInput, setEmailInput] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['applications', { page, status: statusFilter, email: emailSearch }],
    queryFn: () =>
      applicationsApi.getAll({
        page,
        limit: 15,
        ...(statusFilter && { status: statusFilter }),
        ...(emailSearch && { email: emailSearch }),
      }),
  });

  const handleEmailSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setEmailSearch(emailInput);
    setPage(1);
  };

  return (
    <div>
      <PageHeader
        title="Applications"
        subtitle={data ? `${data.total} total submissions` : 'Loading...'}
      />

      <div className="px-8 py-6 space-y-4">
        {/* Filters */}
        <Card padding="sm">
          <div className="flex gap-3 items-end">
            <form onSubmit={handleEmailSearch} className="flex-1 flex gap-2">
              <div className="flex-1">
                <Input
                  placeholder="Search by email..."
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  leftIcon={<Search className="w-4 h-4" />}
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700 transition-colors"
              >
                Search
              </button>
              {emailSearch && (
                <button
                  type="button"
                  onClick={() => { setEmailSearch(''); setEmailInput(''); setPage(1); }}
                  className="px-3 py-2 text-gray-500 text-sm hover:text-gray-700"
                >
                  Clear
                </button>
              )}
            </form>
            <div className="w-48">
              <Select
                options={STATUS_OPTIONS}
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              />
            </div>
          </div>
        </Card>

        {/* Table */}
        <Card padding="none">
          {isLoading ? (
            <PageSpinner />
          ) : !data?.items.length ? (
            <EmptyState
              icon={<FileText className="w-8 h-8" />}
              title="No applications found"
              description="Try adjusting your filters or wait for new submissions."
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50">
                      {['Applicant', 'Position', 'Status', 'Resume Size', 'Applied', ''].map((h) => (
                        <th key={h} className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-6 py-3.5">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {data.items.map((app) => (
                      <tr key={app.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 font-semibold text-sm flex-shrink-0">
                              {app.firstName[0]}{app.lastName[0]}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900">
                                {app.firstName} {app.lastName}
                              </p>
                              <p className="text-xs text-gray-500">{app.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-700">
                            {app.positionAppliedFor ?? <span className="text-gray-400 italic">Not specified</span>}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant={getStatusVariant(app.status)} dot>
                            {getStatusLabel(app.status)}
                          </Badge>
                          {app.status === 'failed' && app.failureReason && (
                            <p className="text-xs text-red-500 mt-0.5 max-w-32 truncate" title={app.failureReason}>
                              {app.failureReason}
                            </p>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-500">{formatFileSize(Number(app.resumeSize))}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-500">{timeAgo(app.createdAt)}</span>
                        </td>
                        <td className="px-6 py-4">
                          <Link
                            to={`/applications/${app.id}`}
                            className="inline-flex items-center gap-1.5 text-sm text-brand-600 hover:text-brand-700 font-medium"
                          >
                            View <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-6 border-t border-gray-100">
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
