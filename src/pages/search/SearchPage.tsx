import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Clock3,
  Mail,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { searchApi } from '../../api/search';
import { PageHeader } from '../../components/layout/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardHeader } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import { Spinner } from '../../components/ui/Spinner';
import { formatDate, getScoreColor } from '../../utils';
import type { SearchResult } from '../../types';

const schema = z.object({
  query: z.string().min(3, 'Enter at least 3 characters').max(500),
  minExperienceYears: z.string().optional(),
  requiredSkills: z.string().optional(),
  limit: z.enum(['5', '10', '20', '50']),
});

type FormValues = z.infer<typeof schema>;

const SUGGESTIONS = [
  'Senior React developer with 5+ years of TypeScript and design system experience',
  'Python backend engineer with fintech experience and PostgreSQL skills',
  'Recruiter with SaaS hiring background and stakeholder management',
];

function parseSkills(value: string | undefined) {
  return (value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function getAverageScore(results: SearchResult[]) {
  if (!results.length) return 0;
  const total = results.reduce((sum, result) => sum + result.score, 0);
  return Math.round((total / results.length) * 100);
}

export function SearchPage() {
  const [submittedQuery, setSubmittedQuery] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      query: '',
      minExperienceYears: '',
      requiredSkills: '',
      limit: '10',
    },
  });

  const searchMutation = useMutation({
    mutationFn: async (values: FormValues) =>
      searchApi.search({
        query: values.query.trim(),
        limit: Number(values.limit),
        minExperienceYears: values.minExperienceYears
          ? Number(values.minExperienceYears)
          : undefined,
        requiredSkills: parseSkills(values.requiredSkills),
      }),
  });

  const results = searchMutation.data ?? [];
  const bestMatch = results[0];
  const averageScore = getAverageScore(results);

  const onSubmit = (values: FormValues) => {
    const cleanQuery = values.query.trim();
    setSubmittedQuery(cleanQuery);
    searchMutation.mutate({ ...values, query: cleanQuery });
  };

  return (
    <div>
      <PageHeader
        title="Candidate Search"
        subtitle="Use natural language to surface the strongest applicants from your indexed pipeline."
      />

      <div className="px-8 py-6 space-y-6">
        <Card className="border-brand-100 bg-gradient-to-br from-white via-white to-brand-50">
          <CardHeader
            title="Describe the ideal candidate"
            subtitle="Blend responsibilities, seniority, industry context, and must-have skills in one search."
          />

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label htmlFor="search-query" className="block text-sm font-medium text-gray-700 mb-1.5">
                Search prompt
              </label>
              <div className="relative">
                <div className="absolute top-3 left-3 text-gray-400 pointer-events-none">
                  <Sparkles className="w-4 h-4" />
                </div>
                <textarea
                  id="search-query"
                  rows={5}
                  className={`w-full rounded-xl border bg-white py-3 pl-10 pr-4 text-sm text-gray-900 shadow-sm transition-colors focus:outline-none focus:ring-2 ${
                    errors.query
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-200'
                      : 'border-gray-300 focus:border-brand-400 focus:ring-brand-200'
                  }`}
                  placeholder="Example: Senior React engineer with 5+ years of TypeScript, design systems, and mentoring experience"
                  {...register('query')}
                />
              </div>
              {errors.query && <p className="mt-1 text-xs text-red-600">{errors.query.message}</p>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                label="Minimum experience"
                type="number"
                min="0"
                max="50"
                placeholder="e.g. 4"
                leftIcon={<Clock3 className="w-4 h-4" />}
                error={errors.minExperienceYears?.message}
                {...register('minExperienceYears')}
              />
              <Input
                label="Required skills"
                placeholder="React, TypeScript, GraphQL"
                leftIcon={<SlidersHorizontal className="w-4 h-4" />}
                error={errors.requiredSkills?.message}
                hint="Separate skills with commas"
                {...register('requiredSkills')}
              />
              <div>
                <label htmlFor="search-limit" className="block text-sm font-medium text-gray-700 mb-1">
                  Result limit
                </label>
                <select
                  id="search-limit"
                  className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 shadow-sm transition-colors focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200"
                  {...register('limit')}
                >
                  <option value="5">Top 5</option>
                  <option value="10">Top 10</option>
                  <option value="20">Top 20</option>
                  <option value="50">Top 50</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setValue('query', suggestion, { shouldDirty: true, shouldValidate: true })}
                  className="rounded-full border border-brand-200 bg-white px-3 py-1.5 text-xs font-medium text-brand-700 transition-colors hover:bg-brand-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-gray-100 pt-5">
              <p className="text-sm text-gray-500">
                Searches run against indexed candidate profiles in Qdrant and return the best semantic matches.
              </p>
              <Button type="submit" loading={searchMutation.isPending} leftIcon={<Search className="w-4 h-4" />}>
                Search Candidates
              </Button>
            </div>
          </form>
        </Card>

        {searchMutation.data && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <p className="text-sm font-medium text-gray-500">Matches found</p>
              <p className="mt-2 text-3xl font-bold text-gray-900">{results.length}</p>
              <p className="mt-1 text-xs text-gray-500">For “{submittedQuery}”</p>
            </Card>
            <Card>
              <p className="text-sm font-medium text-gray-500">Average relevance</p>
              <p className={`mt-2 text-3xl font-bold ${getScoreColor(averageScore / 100)}`}>{averageScore}%</p>
              <p className="mt-1 text-xs text-gray-500">Across the returned candidate set</p>
            </Card>
            <Card>
              <p className="text-sm font-medium text-gray-500">Best match</p>
              <p className="mt-2 text-lg font-semibold text-gray-900">
                {bestMatch ? `${bestMatch.candidate.firstName} ${bestMatch.candidate.lastName}` : 'No match'}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {bestMatch ? `${Math.round(bestMatch.score * 100)}% relevance` : 'Try broadening the prompt'}
              </p>
            </Card>
          </div>
        )}

        <div className="space-y-4">
          {searchMutation.isPending && (
            <Card className="py-14">
              <Spinner size="lg" label="Running semantic search..." />
            </Card>
          )}

          {!searchMutation.isPending && submittedQuery && results.length === 0 && (
            <Card padding="none">
              <EmptyState
                icon={<Search className="w-8 h-8" />}
                title="No indexed candidates matched this search"
                description="Try broadening the job description, removing filters, or waiting for more resumes to finish AI processing."
              />
            </Card>
          )}

          {!searchMutation.isPending && results.length > 0 && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {results.map((result) => (
                <Card key={result.applicationId} className="border-gray-200 hover:border-brand-200 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <Link
                        to={`/applications/${result.applicationId}`}
                        className="text-lg font-semibold text-gray-900 transition-colors hover:text-brand-600"
                      >
                        {result.candidate.firstName} {result.candidate.lastName}
                      </Link>
                      <p className="mt-1 text-sm text-gray-500">
                        {result.candidate.currentTitle || 'Candidate profile'}
                        {result.candidate.currentCompany ? ` at ${result.candidate.currentCompany}` : ''}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`text-3xl font-bold ${getScoreColor(result.score)}`}>
                        {Math.round(result.score * 100)}%
                      </p>
                      <p className="text-xs uppercase tracking-wide text-gray-400">match score</p>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-gray-500">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-gray-400" />
                      <span className="truncate">{result.candidate.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-gray-400" />
                      <span>
                        {result.candidate.totalExperienceYears != null
                          ? `${result.candidate.totalExperienceYears} years experience`
                          : 'Experience not parsed yet'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-gray-400" />
                      <span>{result.candidate.currentCompany || 'Company not available'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock3 className="w-4 h-4 text-gray-400" />
                      <span>Applied {formatDate(result.candidate.appliedAt)}</span>
                    </div>
                  </div>

                  {result.candidate.summary && (
                    <p className="mt-5 text-sm leading-6 text-gray-600">{result.candidate.summary}</p>
                  )}

                  <div className="mt-5 flex flex-wrap gap-2">
                    {result.candidate.skills.length ? (
                      result.candidate.skills.slice(0, 8).map((skill) => (
                        <Badge key={skill} variant="purple">
                          {skill}
                        </Badge>
                      ))
                    ) : (
                      <Badge>Skills pending extraction</Badge>
                    )}
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-gray-100 pt-4">
                    <p className="text-xs text-gray-500">Application ID: {result.applicationId.slice(0, 8)}</p>
                    <Link
                      to={`/applications/${result.applicationId}`}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 transition-colors hover:text-brand-700"
                    >
                      View profile <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
