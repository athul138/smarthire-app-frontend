import { useMutation, useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  Briefcase,
  Building2,
  Clock3,
  Database,
  Download,
  ExternalLink,
  FileText,
  Globe,
  GraduationCap,
  Languages,
  Link as LinkIcon,
  Linkedin,
  Mail,
  Phone,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Navigate, useParams } from 'react-router-dom';
import { applicationsApi } from '../../api/applications';
import { PageHeader } from '../../components/layout/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardHeader } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageSpinner } from '../../components/ui/Spinner';
import { formatDate, formatDateTime, formatFileSize, getStatusLabel, timeAgo } from '../../utils';
import type { ApplicationStatus } from '../../types';

function getStatusVariant(status: ApplicationStatus): 'warning' | 'info' | 'success' | 'error' {
  if (status === 'completed') return 'success';
  if (status === 'processing') return 'info';
  if (status === 'failed') return 'error';
  return 'warning';
}

function getProfileMessage(status: ApplicationStatus) {
  if (status === 'pending') {
    return 'This application is queued for AI processing. Structured candidate data will appear here once parsing starts.';
  }
  if (status === 'processing') {
    return 'The AI pipeline is currently extracting skills, experience, and education from the uploaded resume.';
  }
  if (status === 'failed') {
    return 'Profile extraction failed for this application. Review the processing details and retry from the backend workflow if needed.';
  }
  return 'No candidate profile data is available for this application yet.';
}

interface DetailRowProps {
  label: string;
  value: string;
}

function DetailRow({ label, value }: DetailRowProps) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-gray-400">{label}</p>
      <p className="mt-1 text-sm text-gray-700">{value}</p>
    </div>
  );
}

export function ApplicationDetailPage() {
  const { id } = useParams();

  if (!id) {
    return <Navigate to="/applications" replace />;
  }

  const applicationQuery = useQuery({
    queryKey: ['application', id],
    queryFn: () => applicationsApi.getById(id),
  });

  const downloadMutation = useMutation({
    mutationFn: () => applicationsApi.getResumeUrl(id),
    onSuccess: (url) => {
      window.open(url, '_blank', 'noopener,noreferrer');
    },
    onError: () => {
      toast.error('Unable to fetch the resume download link.');
    },
  });

  if (applicationQuery.isLoading) {
    return <PageSpinner />;
  }

  const application = applicationQuery.data;
  if (!application) {
    return <PageSpinner label="Loading application..." />;
  }

  const profile = application.candidateProfile;

  return (
    <div>
      <PageHeader
        title={`${application.firstName} ${application.lastName}`}
        subtitle={application.positionAppliedFor
          ? `${application.positionAppliedFor} • Applied ${timeAgo(application.createdAt)}`
          : `Applied ${timeAgo(application.createdAt)}`}
        action={
          <Button
            leftIcon={<Download className="w-4 h-4" />}
            loading={downloadMutation.isPending}
            onClick={() => downloadMutation.mutate()}
          >
            Download Resume
          </Button>
        }
      />

      <div className="px-8 py-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <Card>
            <p className="text-sm font-medium text-gray-500">Application Status</p>
            <div className="mt-3">
              <Badge variant={getStatusVariant(application.status)} dot>
                {getStatusLabel(application.status)}
              </Badge>
            </div>
            <p className="mt-3 text-xs text-gray-500">Updated {formatDateTime(application.updatedAt)}</p>
          </Card>
          <Card>
            <p className="text-sm font-medium text-gray-500">Applied On</p>
            <p className="mt-3 text-lg font-semibold text-gray-900">{formatDate(application.createdAt)}</p>
            <p className="mt-1 text-xs text-gray-500">{timeAgo(application.createdAt)}</p>
          </Card>
          <Card>
            <p className="text-sm font-medium text-gray-500">Resume File</p>
            <p className="mt-3 text-lg font-semibold text-gray-900">{formatFileSize(Number(application.resumeSize))}</p>
            <p className="mt-1 text-xs text-gray-500">{application.resumeContentType}</p>
          </Card>
          <Card>
            <p className="text-sm font-medium text-gray-500">AI Indexing</p>
            <p className="mt-3 text-lg font-semibold text-gray-900">
              {profile?.isIndexed ? 'Indexed in Qdrant' : 'Pending index'}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {profile?.totalExperienceYears != null
                ? `${profile.totalExperienceYears} years parsed`
                : 'Experience data unavailable'}
            </p>
          </Card>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="space-y-6">
            <Card>
              <CardHeader title="Contact" subtitle="Applicant details and source links" />
              <div className="space-y-4">
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <Mail className="w-4 h-4 text-gray-400" />
                  <span>{application.email}</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <Phone className="w-4 h-4 text-gray-400" />
                  <span>{application.phone || 'Phone not provided'}</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <Briefcase className="w-4 h-4 text-gray-400" />
                  <span>{application.positionAppliedFor || 'Position not specified'}</span>
                </div>
                {application.linkedinUrl && (
                  <a
                    href={application.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-3 text-sm font-medium text-brand-600 hover:text-brand-700"
                  >
                    <Linkedin className="w-4 h-4" />
                    View LinkedIn <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {application.portfolioUrl && (
                  <a
                    href={application.portfolioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-3 text-sm font-medium text-brand-600 hover:text-brand-700"
                  >
                    <Globe className="w-4 h-4" />
                    View Portfolio <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </Card>

            <Card>
              <CardHeader title="Processing" subtitle="Pipeline state and system metadata" />
              <div className="space-y-4">
                <DetailRow label="Attempts" value={String(application.processingAttempts)} />
                <DetailRow label="Processed At" value={formatDateTime(application.processedAt)} />
                <DetailRow label="Resume Key" value={application.resumeKey} />
                {application.failureReason && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <p>{application.failureReason}</p>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </div>

          <div className="xl:col-span-2 space-y-6">
            {profile ? (
              <>
                <Card>
                  <CardHeader title="AI Summary" subtitle="Structured profile extracted from the uploaded resume" />
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div>
                      <p className="text-sm leading-6 text-gray-600">
                        {profile.summary || 'No summary was extracted from the resume.'}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <DetailRow label="Current Title" value={profile.currentTitle || 'Not available'} />
                      <DetailRow label="Current Company" value={profile.currentCompany || 'Not available'} />
                      <DetailRow label="Experience" value={profile.totalExperienceYears != null ? `${profile.totalExperienceYears} years` : 'Not available'} />
                      <DetailRow label="Indexed" value={profile.isIndexed ? 'Yes' : 'No'} />
                    </div>
                  </div>
                </Card>

                <Card>
                  <CardHeader title="Skills & Signals" subtitle="Quick scan of extracted keywords and supporting data" />
                  <div className="space-y-5">
                    <div>
                      <div className="mb-3 flex items-center gap-2 text-sm font-medium text-gray-700">
                        <Sparkles className="w-4 h-4 text-brand-600" />
                        Skills
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {profile.skills.length ? (
                          profile.skills.map((skill) => (
                            <Badge key={skill} variant="purple">
                              {skill}
                            </Badge>
                          ))
                        ) : (
                          <Badge>No skills extracted</Badge>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <div className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                          <Languages className="w-4 h-4 text-brand-600" />
                          Languages
                        </div>
                        <p className="text-sm text-gray-600">
                          {profile.languages?.length ? profile.languages.join(', ') : 'No languages extracted'}
                        </p>
                      </div>
                      <div>
                        <div className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                          <LinkIcon className="w-4 h-4 text-brand-600" />
                          Certifications
                        </div>
                        <p className="text-sm text-gray-600">
                          {profile.certifications?.length ? profile.certifications.join(', ') : 'No certifications extracted'}
                        </p>
                      </div>
                    </div>
                  </div>
                </Card>

                <Card>
                  <CardHeader title="Experience" subtitle="Role history extracted from the candidate profile" />
                  {profile.experience.length ? (
                    <div className="space-y-4">
                      {profile.experience.map((item, index) => (
                        <div key={`${item.company}-${item.title}-${index}`} className="rounded-xl border border-gray-100 p-4">
                          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                              <p className="text-sm font-semibold text-gray-900">{item.title}</p>
                              <p className="text-sm text-gray-500">{item.company}</p>
                            </div>
                            <p className="text-xs text-gray-500">
                              {item.startDate} - {item.isCurrent ? 'Present' : item.endDate || '—'}
                            </p>
                          </div>
                          {item.description && <p className="mt-3 text-sm leading-6 text-gray-600">{item.description}</p>}
                          {!!item.skills.length && (
                            <div className="mt-3 flex flex-wrap gap-2">
                              {item.skills.map((skill) => (
                                <Badge key={`${item.company}-${skill}`}>{skill}</Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      icon={<Building2 className="w-8 h-8" />}
                      title="No experience parsed"
                      description="The AI pipeline did not return structured work history for this candidate."
                    />
                  )}
                </Card>

                <Card>
                  <CardHeader title="Education" subtitle="Academic background extracted from the resume" />
                  {profile.education.length ? (
                    <div className="space-y-4">
                      {profile.education.map((item, index) => (
                        <div key={`${item.institution}-${item.degree}-${index}`} className="rounded-xl border border-gray-100 p-4">
                          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                              <p className="text-sm font-semibold text-gray-900">{item.degree}</p>
                              <p className="text-sm text-gray-500">
                                {item.institution}
                                {item.field ? ` • ${item.field}` : ''}
                              </p>
                            </div>
                            <p className="text-xs text-gray-500">
                              {item.startDate} - {item.endDate || 'Present'}
                            </p>
                          </div>
                          <p className="mt-3 text-sm text-gray-600">
                            {item.gpa != null ? `GPA: ${item.gpa}` : 'GPA not provided'}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      icon={<GraduationCap className="w-8 h-8" />}
                      title="No education parsed"
                      description="No structured education records were returned for this profile."
                    />
                  )}
                </Card>
              </>
            ) : (
              <Card padding="none">
                <EmptyState
                  icon={<Database className="w-8 h-8" />}
                  title="Candidate profile not available"
                  description={getProfileMessage(application.status)}
                />
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
