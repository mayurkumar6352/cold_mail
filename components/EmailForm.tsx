'use client';
import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, ChevronDown, ChevronUp,
  Briefcase, GraduationCap, Laptop, AlertCircle, Link2,
} from 'lucide-react';
import { clsx } from 'clsx';
import { moderateInput } from '@/lib/moderation';
import { isValidLinkedInUrl, isValidPortfolioUrl, normaliseUrl } from '@/lib/validation';
import type { EmailFormData, Tone, EmailTag, EmploymentType } from '@/types';

interface EmailFormProps {
  onGenerate: (data: EmailFormData) => void;
  isLoading: boolean;
}

// ─── Constant data ─────────────────────────────────────────────────────────────

const TONES: { value: Tone; label: string; desc: string }[] = [
  { value: 'professional', label: 'Professional', desc: 'Formal & precise'     },
  { value: 'friendly',     label: 'Friendly',     desc: 'Warm & approachable'  },
  { value: 'bold',         label: 'Bold',          desc: 'Direct & confident'  },
];

const TONE_ACTIVE: Record<Tone, string> = {
  professional: 'bg-ink-900 dark:bg-ink-100 text-white dark:text-ink-900 border-transparent',
  friendly:     'bg-sage-600 text-white border-transparent',
  bold:         'bg-amber-500 text-white border-transparent',
};

const EXPERIENCE_LEVELS = [
  { value: 'entry',  label: 'Entry',  sub: '0–2 yrs' },
  { value: 'mid',    label: 'Mid',    sub: '2–5 yrs' },
  { value: 'senior', label: 'Senior', sub: '5+ yrs'  },
];

const TAGS: { value: EmailTag; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: 'job',        label: 'Job',        icon: Briefcase     },
  { value: 'internship', label: 'Internship', icon: GraduationCap },
  { value: 'freelance',  label: 'Freelance',  icon: Laptop        },
];

const EMPLOYMENT_TYPES: { value: EmploymentType; label: string }[] = [
  { value: 'full-time', label: 'Full-time' },
  { value: 'part-time', label: 'Part-time' },
  { value: 'remote',    label: 'Remote'    },
  { value: 'contract',  label: 'Contract'  },
];

// ─── Default form state ────────────────────────────────────────────────────────

const DEFAULT_FORM: EmailFormData = {
  name: '',
  company: '',
  role: '',
  skills: '',
  experienceLevel: 'mid',
  tone: 'professional',
  tag: 'job',
  employmentTypes: ['full-time'],   // array, default one selection
  hiringManagerName: '',
  jobDescription: '',
  linkedinUrl: '',
  portfolioUrl: '',
  attachCv: false,
};

type FieldErrors = Partial<Record<keyof EmailFormData, string>>;

// ─── Component ────────────────────────────────────────────────────────────────

export function EmailForm({ onGenerate, isLoading }: EmailFormProps) {
  const [form, setForm] = useState<EmailFormData>(DEFAULT_FORM);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // Generic text-field handler
  const handleTextField =
    (field: keyof EmailFormData) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm(f => ({ ...f, [field]: e.target.value }));
      setFieldErrors(prev => ({ ...prev, [field]: undefined }));
      setGlobalError(null);
    };

  // Toggle one employment type in/out of the selection array
  const toggleEmploymentType = useCallback((type: EmploymentType) => {
    setForm(f => {
      const current = f.employmentTypes ?? [];
      const next = current.includes(type)
        ? current.filter(t => t !== type)
        : [...current, type];
      // Keep at least one selected
      return { ...f, employmentTypes: next.length > 0 ? next : current };
    });
  }, []);

  // Validate all required fields + URL fields
  const validateFields = useCallback((): boolean => {
    const errors: FieldErrors = {};

    if (!form.name.trim()) {
      errors.name = 'Your name is required.';
    }
    if (!form.company.trim() || form.company.trim().length < 2) {
      errors.company = 'Enter a valid company name (at least 2 characters).';
    }
    if (!form.role.trim() || form.role.trim().length < 2) {
      errors.role = 'Enter a valid role (at least 2 characters).';
    }
    const skills = form.skills.split(',').map(s => s.trim()).filter(Boolean);
    if (skills.length < 2) {
      errors.skills = 'Enter at least 2 skills, separated by commas.';
    }

    const linkedinRaw = form.linkedinUrl?.trim() ?? '';
    if (linkedinRaw) {
      if (!isValidLinkedInUrl(normaliseUrl(linkedinRaw))) {
        errors.linkedinUrl =
          'Please enter a valid LinkedIn profile URL (e.g. https://linkedin.com/in/your-handle)';
      }
    }

    const portfolioRaw = form.portfolioUrl?.trim() ?? '';
    if (portfolioRaw) {
      if (!isValidPortfolioUrl(normaliseUrl(portfolioRaw))) {
        errors.portfolioUrl =
          'Please enter a valid URL starting with https:// (e.g. https://github.com/you)';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }, [form]);

  const handleSubmit = useCallback((e?: React.FormEvent) => {
    e?.preventDefault();
    setGlobalError(null);
    if (!validateFields()) return;

    // Normalise URLs
    const normalisedForm: EmailFormData = {
      ...form,
      linkedinUrl: form.linkedinUrl?.trim()
        ? normaliseUrl(form.linkedinUrl.trim()) : '',
      portfolioUrl: form.portfolioUrl?.trim()
        ? normaliseUrl(form.portfolioUrl.trim()) : '',
    };

    // Content moderation
    const modResult = moderateInput({
      name:              normalisedForm.name,
      company:           normalisedForm.company,
      role:              normalisedForm.role,
      skills:            normalisedForm.skills,
      jobDescription:    normalisedForm.jobDescription,
      hiringManagerName: normalisedForm.hiringManagerName,
    });
    if (!modResult.safe) {
      setGlobalError(modResult.reason ?? 'Please enter professional and appropriate content.');
      return;
    }

    onGenerate(normalisedForm);
  }, [form, onGenerate, validateFields]);

  // ⌘ Enter / Ctrl+Enter shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') handleSubmit();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handleSubmit]);

  const skillCount = form.skills.split(',').filter(s => s.trim()).length;
  const isFormValid =
    form.name.trim() &&
    form.company.trim().length >= 2 &&
    form.role.trim().length >= 2 &&
    skillCount >= 2;

  // ── Reusable sub-components ──────────────────────────────────────────────────

  // Inactive chip: border + readable text in both modes
  const inactiveChip = 'border-ink-200 dark:border-ink-700 text-ink-800 dark:text-ink-200 hover:border-ink-400 dark:hover:border-ink-500 hover:bg-ink-50 dark:hover:bg-ink-800/60';

  return (
    <motion.div
      className="card p-6 sm:p-8"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Header */}
      <div className="mb-6">
        <h2 className="font-display text-2xl text-ink-900 dark:text-ink-50 mb-1">
          Craft your email
        </h2>
        <p className="text-sm text-ink-600 dark:text-ink-300">
          Fill in your details to generate a personalised cold email.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>

        {/* ── Email type ────────────────────────────────────────── */}
        <div>
          <label className="label">Email Type</label>
          <div className="flex gap-2">
            {TAGS.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setForm(f => ({ ...f, tag: value }))}
                className={clsx(
                  'flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-2xl border',
                  'text-sm font-medium transition-all duration-150',
                  form.tag === value
                    ? 'bg-ink-900 dark:bg-amber-500 text-white dark:text-ink-900 border-transparent'
                    : inactiveChip
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Employment type — MULTI-SELECT ────────────────────── */}
        <div>
          <label className="label">
            Employment Type
            <span className="normal-case font-normal text-ink-500 dark:text-ink-400 ml-1">
              (select all that apply)
            </span>
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {EMPLOYMENT_TYPES.map(({ value, label }) => {
              const isActive = (form.employmentTypes ?? []).includes(value);
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => toggleEmploymentType(value)}
                  aria-pressed={isActive}
                  className={clsx(
                    'py-2.5 rounded-xl border text-xs font-semibold transition-all duration-150 text-center',
                    'focus:outline-none focus:ring-2 focus:ring-amber-400',
                    isActive
                      ? 'bg-ink-900 dark:bg-amber-500 text-white dark:text-ink-900 border-transparent shadow-sm'
                      : inactiveChip
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
          {/* Show selected combination as a readable preview */}
          {(form.employmentTypes ?? []).length > 1 && (
            <p className="text-xs text-ink-500 dark:text-ink-400 mt-2">
              Selected:{' '}
              <span className="font-medium text-ink-700 dark:text-ink-300">
                {(form.employmentTypes ?? []).join(' + ')}
              </span>
            </p>
          )}
        </div>

        {/* ── Name + Company ────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Your Name *</label>
            <input
              className={clsx('input-field', fieldErrors.name && 'ring-2 ring-red-400 border-transparent')}
              placeholder="Alex Johnson"
              value={form.name}
              onChange={handleTextField('name')}
              autoComplete="name"
            />
            {fieldErrors.name && <p className="field-error">{fieldErrors.name}</p>}
          </div>
          <div>
            <label className="label">Company Name *</label>
            <input
              className={clsx('input-field', fieldErrors.company && 'ring-2 ring-red-400 border-transparent')}
              placeholder="Stripe, Anthropic…"
              value={form.company}
              onChange={handleTextField('company')}
            />
            {fieldErrors.company && <p className="field-error">{fieldErrors.company}</p>}
          </div>
        </div>

        {/* ── Role ─────────────────────────────────────────────── */}
        <div>
          <label className="label">Target Role *</label>
          <input
            className={clsx('input-field', fieldErrors.role && 'ring-2 ring-red-400 border-transparent')}
            placeholder="Senior Frontend Engineer, Product Designer…"
            value={form.role}
            onChange={handleTextField('role')}
          />
          {fieldErrors.role && <p className="field-error">{fieldErrors.role}</p>}
        </div>

        {/* ── Skills ───────────────────────────────────────────── */}
        <div>
          <label className="label">
            Your Skills *
            <span className="normal-case font-normal text-ink-500 dark:text-ink-400 ml-1">
              (comma-separated, min. 2)
            </span>
          </label>
          <input
            className={clsx('input-field', fieldErrors.skills && 'ring-2 ring-red-400 border-transparent')}
            placeholder="React, TypeScript, Node.js, GraphQL, AWS"
            value={form.skills}
            onChange={handleTextField('skills')}
          />
          {fieldErrors.skills ? (
            <p className="field-error">{fieldErrors.skills}</p>
          ) : (
            <p className="text-xs text-ink-500 dark:text-ink-400 mt-1">
              {skillCount} skill{skillCount !== 1 ? 's' : ''} entered
              {skillCount >= 2 && (
                <span className="ml-1.5 text-sage-500 dark:text-sage-400 font-semibold">✓</span>
              )}
            </p>
          )}
        </div>

        {/* ── Experience level ─────────────────────────────────── */}
        <div>
          <label className="label">Experience Level</label>
          <div className="grid grid-cols-3 gap-2">
            {EXPERIENCE_LEVELS.map(({ value, label, sub }) => {
              const isActive = form.experienceLevel === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() =>
                    setForm(f => ({ ...f, experienceLevel: value as EmailFormData['experienceLevel'] }))
                  }
                  className={clsx(
                    'py-3 rounded-2xl border text-center transition-all duration-150',
                    'focus:outline-none focus:ring-2 focus:ring-amber-400',
                    isActive
                      ? 'bg-ink-900 dark:bg-amber-500 text-white dark:text-ink-900 border-transparent'
                      : inactiveChip
                  )}
                >
                  <div className={clsx('text-sm font-semibold', !isActive && 'text-ink-800 dark:text-ink-200')}>
                    {label}
                  </div>
                  <div className={clsx('text-xs mt-0.5', isActive ? 'text-white dark:text-ink-900/80' : 'text-ink-500 dark:text-ink-400')}>
                    {sub}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Tone ─────────────────────────────────────────────── */}
        <div>
          <label className="label">Writing Tone</label>
          <div className="grid grid-cols-3 gap-2">
            {TONES.map(({ value, label, desc }) => {
              const isActive = form.tone === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setForm(f => ({ ...f, tone: value }))}
                  className={clsx(
                    'py-3 px-3 rounded-2xl border text-left transition-all duration-150',
                    'focus:outline-none focus:ring-2 focus:ring-amber-400',
                    isActive ? TONE_ACTIVE[value] : inactiveChip
                  )}
                >
                  <div className={clsx('text-sm font-semibold', !isActive && 'text-ink-800 dark:text-ink-200')}>
                    {label}
                  </div>
                  <div className={clsx('text-xs mt-0.5 truncate', isActive ? 'text-white dark:text-ink-900/80' : 'text-ink-500 dark:text-ink-400')}>
                    {desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Advanced options toggle ──────────────────────────── */}
        <button
          type="button"
          onClick={() => setShowAdvanced(v => !v)}
          className="flex items-center gap-2 text-sm text-ink-600 dark:text-ink-300 hover:text-ink-900 dark:hover:text-ink-50 transition-colors duration-150"
        >
          {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          <span>{showAdvanced ? 'Hide' : 'Show'} advanced options</span>
          <span className="tag bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 ml-1 text-[10px]">
            Boosts quality
          </span>
        </button>

        <AnimatePresence initial={false}>
          {showAdvanced && (
            <motion.div
              key="advanced"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-4 overflow-hidden"
            >
              {/* Hiring manager */}
              <div>
                <label className="label">
                  Hiring Manager Name
                  <span className="normal-case font-normal text-ink-500 dark:text-ink-400 ml-1">(optional)</span>
                </label>
                <input
                  className="input-field"
                  placeholder="e.g. Sarah Chen — personalises the greeting"
                  value={form.hiringManagerName ?? ''}
                  onChange={handleTextField('hiringManagerName')}
                />
              </div>

              {/* LinkedIn */}
              <div>
                <label className="label">
                  LinkedIn Profile URL
                  <span className="normal-case font-normal text-ink-500 dark:text-ink-400 ml-1">(optional)</span>
                </label>
                <div className="relative">
                  <Link2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400 dark:text-ink-500 pointer-events-none" />
                  <input
                    className={clsx(
                      'input-field pl-10',
                      fieldErrors.linkedinUrl && 'ring-2 ring-red-400 border-transparent'
                    )}
                    placeholder="https://linkedin.com/in/your-handle"
                    value={form.linkedinUrl ?? ''}
                    onChange={handleTextField('linkedinUrl')}
                    type="url"
                    autoComplete="url"
                  />
                </div>
                {fieldErrors.linkedinUrl ? (
                  <p className="field-error">{fieldErrors.linkedinUrl}</p>
                ) : (
                  <p className="text-xs text-ink-500 dark:text-ink-400 mt-1">
                    Must be a linkedin.com/in/ profile URL
                  </p>
                )}
              </div>

              {/* Portfolio */}
              <div>
                <label className="label">
                  Portfolio / Projects Link
                  <span className="normal-case font-normal text-ink-500 dark:text-ink-400 ml-1">(optional)</span>
                </label>
                <div className="relative">
                  <Link2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400 dark:text-ink-500 pointer-events-none" />
                  <input
                    className={clsx(
                      'input-field pl-10',
                      fieldErrors.portfolioUrl && 'ring-2 ring-red-400 border-transparent'
                    )}
                    placeholder="https://github.com/you or https://yoursite.com"
                    value={form.portfolioUrl ?? ''}
                    onChange={handleTextField('portfolioUrl')}
                    type="url"
                    autoComplete="url"
                  />
                </div>
                {fieldErrors.portfolioUrl ? (
                  <p className="field-error">{fieldErrors.portfolioUrl}</p>
                ) : (
                  <p className="text-xs text-ink-500 dark:text-ink-400 mt-1">
                    GitHub, personal website, Dribbble, etc.
                  </p>
                )}
              </div>

              {/* Job description */}
              <div>
                <label className="label">
                  Job Description
                  <span className="normal-case font-normal text-ink-500 dark:text-ink-400 ml-1">
                    (paste for best results)
                  </span>
                </label>
                <textarea
                  className="input-field min-h-[110px]"
                  placeholder="Paste the full job description — the generator will mirror their exact language…"
                  value={form.jobDescription ?? ''}
                  onChange={handleTextField('jobDescription')}
                />
              </div>

              {/* CV toggle */}
              <label className="flex items-center gap-3 cursor-pointer">
                <div className="relative flex-shrink-0">
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={form.attachCv}
                    onChange={e => setForm(f => ({ ...f, attachCv: e.target.checked }))}
                  />
                  <div className={clsx(
                    'w-10 h-6 rounded-full transition-colors duration-200',
                    form.attachCv ? 'bg-ink-900 dark:bg-amber-500' : 'bg-ink-200 dark:bg-ink-700'
                  )} />
                  <div className={clsx(
                    'absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-200',
                    form.attachCv ? 'translate-x-5' : 'translate-x-1'
                  )} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink-800 dark:text-ink-200">Mention CV / Résumé</p>
                  <p className="text-xs text-ink-500 dark:text-ink-400">
                    Adds a line confirming your CV is attached
                  </p>
                </div>
              </label>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Global error ─────────────────────────────────────── */}
        <AnimatePresence>
          {globalError && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="flex items-start gap-2.5 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/40 rounded-2xl p-3"
            >
              <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-xs font-medium text-red-700 dark:text-red-300 leading-relaxed">
                {globalError}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Submit ───────────────────────────────────────────── */}
        <div className="pt-1 flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <button
            type="submit"
            disabled={!isFormValid || isLoading}
            className="btn-primary flex items-center gap-2 min-w-[160px] justify-center"
          >
            {isLoading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Crafting…
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generate Email
              </>
            )}
          </button>
          <span className="text-xs text-ink-500 dark:text-ink-400">
            <kbd className="px-1.5 py-0.5 bg-ink-100 dark:bg-ink-800 rounded font-mono text-[10px] text-ink-700 dark:text-ink-300 border border-ink-200 dark:border-ink-700">
              ⌘ Enter
            </kbd>
            {' '}to generate
          </span>
        </div>
      </form>
    </motion.div>
  );
}
