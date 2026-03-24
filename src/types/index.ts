// ─── Auth ──────────────────────────────────────────────────────────────────

export type UserRole = 'admin' | 'hr' | 'recruiter';
export type UserStatus = 'active' | 'inactive' | 'suspended';

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
  user: AuthUser;
}

// ─── Users ─────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

// ─── Applications ──────────────────────────────────────────────────────────

export type ApplicationStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface WorkExperience {
  company: string;
  title: string;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  description: string;
  skills: string[];
}

export interface Education {
  institution: string;
  degree: string;
  field: string;
  startDate: string;
  endDate: string | null;
  gpa: number | null;
}

export interface CandidateProfile {
  id: string;
  applicationId: string;
  skills: string[];
  experience: WorkExperience[];
  education: Education[];
  certifications: string[] | null;
  languages: string[] | null;
  totalExperienceYears: number | null;
  currentTitle: string | null;
  currentCompany: string | null;
  summary: string | null;
  isIndexed: boolean;
  createdAt: string;
}

export interface Application {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  linkedinUrl: string | null;
  portfolioUrl: string | null;
  positionAppliedFor: string | null;
  resumeKey: string;
  resumeContentType: string;
  resumeSize: number;
  status: ApplicationStatus;
  processingAttempts: number;
  failureReason: string | null;
  processedAt: string | null;
  candidateProfile: CandidateProfile | null;
  createdAt: string;
  updatedAt: string;
}

// ─── Search ────────────────────────────────────────────────────────────────

export interface SearchResult {
  applicationId: string;
  score: number;
  candidate: {
    firstName: string;
    lastName: string;
    email: string;
    currentTitle: string | null;
    currentCompany: string | null;
    totalExperienceYears: number | null;
    skills: string[];
    summary: string | null;
    appliedAt: string;
  };
}

// ─── Audit ─────────────────────────────────────────────────────────────────

export type AuditAction =
  | 'login' | 'logout' | 'login_failed' | 'token_refresh'
  | 'application_created' | 'application_status_changed'
  | 'search_performed' | 'profile_viewed'
  | 'user_created' | 'user_updated' | 'user_deactivated'
  | 'resume_downloaded';

export interface AuditLog {
  id: string;
  userId: string | null;
  action: AuditAction;
  resourceId: string | null;
  resourceType: string | null;
  metadata: Record<string, unknown> | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}

// ─── Admin ─────────────────────────────────────────────────────────────────

export interface DashboardStats {
  applications: {
    total: number;
    pending: number;
    processing: number;
    completed: number;
    failed: number;
  };
  users: {
    total: number;
    active: number;
  };
  qdrant: {
    indexedCandidates: number;
    vectorDimensions: number;
  };
}

// ─── API Response ──────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiError {
  success: false;
  statusCode: number;
  message: string;
  errors: string[] | null;
  path: string;
  timestamp: string;
}
