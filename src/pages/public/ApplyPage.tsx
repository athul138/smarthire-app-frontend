import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Upload, FileText, X, Sparkles, CheckCircle2, User, Mail,
  Phone, Linkedin, Globe, Briefcase
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { applicationsApi } from '../../api/applications';
import toast from 'react-hot-toast';

const schema = z.object({
  firstName:          z.string().min(1, 'Required').max(100),
  lastName:           z.string().min(1, 'Required').max(100),
  email:              z.string().email('Invalid email'),
  phone:              z.string().optional(),
  linkedinUrl:        z.string().url('Invalid URL').optional().or(z.literal('')),
  portfolioUrl:       z.string().url('Invalid URL').optional().or(z.literal('')),
  positionAppliedFor: z.string().max(255).optional(),
});

type FormValues = z.infer<typeof schema>;

const ALLOWED_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export function ApplyPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const handleFile = (f: File) => {
    setFileError('');
    if (!ALLOWED_TYPES.includes(f.type)) {
      setFileError('Only PDF or Word documents (.pdf, .doc, .docx) are accepted.');
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      setFileError('File must be under 10 MB.');
      return;
    }
    setFile(f);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const onSubmit = async (values: FormValues) => {
    if (!file) { setFileError('Please upload your resume.'); return; }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('firstName', values.firstName);
      fd.append('lastName', values.lastName);
      fd.append('email', values.email);
      if (values.phone) fd.append('phone', values.phone);
      if (values.linkedinUrl) fd.append('linkedinUrl', values.linkedinUrl);
      if (values.portfolioUrl) fd.append('portfolioUrl', values.portfolioUrl);
      if (values.positionAppliedFor) fd.append('positionAppliedFor', values.positionAppliedFor);
      fd.append('resume', file);

      await applicationsApi.submit(fd);
      navigate('/apply/success');
    } catch {
      toast.error('Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 via-white to-indigo-50">
      {/* Header */}
      <header className="border-b border-white/80 bg-white/70 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-bold text-gray-900 text-lg">SmartHire</span>
            <span className="text-gray-400 text-sm ml-2">· Job Application</span>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-6 py-12">
        {/* Hero */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-brand-100 text-brand-700 text-sm font-medium px-4 py-1.5 rounded-full mb-4">
            <Sparkles className="w-4 h-4" />
            AI-Powered Screening
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-3">
            Apply for a position
          </h1>
          <p className="text-gray-500 text-lg">
            Upload your resume and our AI will match you with the best opportunities.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            {/* Personal Info */}
            <div className="px-8 pt-8 pb-6">
              <h2 className="text-base font-semibold text-gray-900 mb-5 flex items-center gap-2">
                <User className="w-4 h-4 text-brand-600" />
                Personal Information
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="First Name"
                  required
                  placeholder="Jane"
                  leftIcon={<User className="w-4 h-4" />}
                  error={errors.firstName?.message}
                  {...register('firstName')}
                />
                <Input
                  label="Last Name"
                  required
                  placeholder="Smith"
                  leftIcon={<User className="w-4 h-4" />}
                  error={errors.lastName?.message}
                  {...register('lastName')}
                />
              </div>
              <div className="grid grid-cols-2 gap-4 mt-4">
                <Input
                  label="Email Address"
                  type="email"
                  required
                  placeholder="jane@example.com"
                  leftIcon={<Mail className="w-4 h-4" />}
                  error={errors.email?.message}
                  {...register('email')}
                />
                <Input
                  label="Phone"
                  type="tel"
                  placeholder="+1 555 000 0000"
                  leftIcon={<Phone className="w-4 h-4" />}
                  error={errors.phone?.message}
                  {...register('phone')}
                />
              </div>
            </div>

            <div className="border-t border-gray-100" />

            {/* Professional */}
            <div className="px-8 py-6">
              <h2 className="text-base font-semibold text-gray-900 mb-5 flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-brand-600" />
                Professional Details
              </h2>
              <div className="space-y-4">
                <Input
                  label="Position Applying For"
                  placeholder="e.g. Senior Software Engineer"
                  leftIcon={<Briefcase className="w-4 h-4" />}
                  {...register('positionAppliedFor')}
                />
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="LinkedIn URL"
                    type="url"
                    placeholder="https://linkedin.com/in/..."
                    leftIcon={<Linkedin className="w-4 h-4" />}
                    error={errors.linkedinUrl?.message}
                    {...register('linkedinUrl')}
                  />
                  <Input
                    label="Portfolio / Website"
                    type="url"
                    placeholder="https://yoursite.com"
                    leftIcon={<Globe className="w-4 h-4" />}
                    error={errors.portfolioUrl?.message}
                    {...register('portfolioUrl')}
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100" />

            {/* Resume Upload */}
            <div className="px-8 py-6">
              <h2 className="text-base font-semibold text-gray-900 mb-5 flex items-center gap-2">
                <FileText className="w-4 h-4 text-brand-600" />
                Resume Upload <span className="text-red-500 ml-0.5">*</span>
              </h2>

              {file ? (
                <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                  <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
                    <FileText className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{file.name}</p>
                    <p className="text-xs text-gray-500">
                      {(file.size / 1024).toFixed(0)} KB
                    </p>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={onDrop}
                  className={`
                    border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors
                    ${dragOver
                      ? 'border-brand-400 bg-brand-50'
                      : 'border-gray-200 hover:border-brand-300 hover:bg-gray-50'
                    }
                    ${fileError ? 'border-red-300 bg-red-50' : ''}
                  `}
                >
                  <div className="w-12 h-12 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-3">
                    <Upload className="w-6 h-6 text-gray-400" />
                  </div>
                  <p className="text-sm font-medium text-gray-700 mb-1">
                    Drop your resume here or{' '}
                    <span className="text-brand-600">browse</span>
                  </p>
                  <p className="text-xs text-gray-400">PDF, DOC, DOCX · Max 10 MB</p>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
              />
              {fileError && <p className="mt-2 text-xs text-red-600">{fileError}</p>}
            </div>

            {/* Submit */}
            <div className="px-8 pb-8">
              <Button
                type="submit"
                size="lg"
                loading={submitting}
                className="w-full"
              >
                {submitting ? 'Submitting application...' : 'Submit Application'}
              </Button>
              <p className="text-center text-xs text-gray-400 mt-3">
                Your data is processed securely. We'll reach out if you're a match.
              </p>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
