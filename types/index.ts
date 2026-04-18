export type Tone = 'professional' | 'friendly' | 'bold';
export type EmailTag = 'job' | 'internship' | 'freelance';
export type EmploymentType = 'full-time' | 'part-time' | 'remote' | 'contract';

export interface EmailFormData {
  name: string;
  company: string;
  role: string;
  skills: string;
  experienceLevel: 'entry' | 'mid' | 'senior';
  tone: Tone;
  tag: EmailTag;
  /** One or more employment types — multi-select */
  employmentTypes: EmploymentType[];
  hiringManagerName?: string;
  jobDescription?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  attachCv: boolean;
}

export interface GeneratedEmail {
  subject: string;
  body: string;
  suggestions: Suggestion[];
}

export interface Suggestion {
  type: 'warning' | 'tip' | 'improvement';
  message: string;
}

export interface SavedEmail {
  id: string;
  subject: string;
  body: string;
  formData: EmailFormData;
  createdAt: number;
  tag: EmailTag;
}

export interface AnalyticsData {
  totalGenerated: number;
  totalSaved: number;
  toneUsage: Record<Tone, number>;
  tagUsage: Record<EmailTag, number>;
  dailyActivity: DailyActivity[];
  lastUpdated: number;
}

export interface DailyActivity {
  date: string;
  generated: number;
  saved: number;
}

export interface ThemeContextType {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

export interface ModerationResult {
  safe: boolean;
  reason?: string;
}

export type RefineAction = 'shorter' | 'more-professional' | 'more-impactful';
