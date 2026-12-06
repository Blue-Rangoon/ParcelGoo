import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Info,
  Lock,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { SeasonalBackdrop } from '../components/SeasonalBackdrop';
import { SocialIcons } from '../components/SocialIcons';
import { ThemeToggle } from '../context/ThemeContext';
import {
  ensureDemoUserLogin,
  loginUser,
  registerUser,
  type AuthUser,
} from '../services/auth';
import type { AppRoute } from './LandingPage';

interface AuthShellProps {
  onNavigate: (route: AppRoute) => void;
  title: string;
  subtitle: string;
  asideHeading: string;
  asideBody: string;
  children: React.ReactNode;
}

const AuthShell: React.FC<AuthShellProps> = ({
  onNavigate,
  title,
  subtitle,
  asideHeading,
  asideBody,
  children,
}) => {
  return (
    <div
      className="relative isolate min-h-screen flex flex-col"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <SeasonalBackdrop zIndex={0} />
      {/* Top minimal bar */}
      <header
        className="pg-nav relative z-10 border-b"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="max-w-[1120px] mx-auto px-5 sm:px-8 h-[64px] flex items-center justify-between">
          <BrandLogo size="sm" onClick={() => onNavigate('landing')} />

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="pg-btn pg-btn-ghost px-3 h-9 text-[13.5px]"
            >
              <ArrowLeft size={15} />
              <span className="hidden sm:inline">Back to Home</span>
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main layout */}
      <main className="relative z-10 flex-1 flex items-start lg:items-center justify-center px-4 sm:px-8 py-8 sm:py-14">
        <div className="w-full max-w-[920px] grid lg:grid-cols-12 rounded-[12px] overflow-hidden border pg-card-panel">
          {/* Form Column */}
          <div className="lg:col-span-7 min-w-0 p-6 sm:p-10" style={{ backgroundColor: 'var(--bg-surface)' }}>
            <div className="mb-7">
              <h1 className="text-[24px] sm:text-[27px] font-bold tracking-[-0.025em] leading-[1.2]">
                {title}
              </h1>
              <p className="text-[14px] mt-1.5 leading-[1.55]" style={{ color: 'var(--text-secondary)' }}>
                {subtitle}
              </p>
            </div>
            {children}
          </div>

          {/* Carbon Ink Brand Context Panel */}
          <aside
            className="lg:col-span-5 min-w-0 p-7 sm:p-9 flex flex-col justify-between border-t lg:border-t-0 lg:border-l"
            style={{
              backgroundColor: '#0F172A',
              borderColor: 'var(--border-subtle)',
              color: '#F8FAFC',
            }}
          >
            <div>
              <div className="inline-flex items-center gap-2 mb-6">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: '#C4F013' }} />
                <span className="font-mono-data text-[11px] uppercase tracking-[0.08em]" style={{ color: '#94A3B8' }}>
                  ParcelGoo Workspace
                </span>
              </div>

              <h2 className="text-[20px] font-bold tracking-[-0.02em] leading-[1.3] text-white mb-3">
                {asideHeading}
              </h2>
              <p className="text-[13.5px] leading-[1.65]" style={{ color: '#94A3B8' }}>
                {asideBody}
              </p>

              <ul className="mt-7 space-y-3 text-[13px]" style={{ color: '#CBD5E1' }}>
                {[
                  '12-feature single-order probability scoring',
                  'Shipping mode, region & category insights',
                  'CSV, Excel (.xlsx) & XML batch analysis',
                  'Calibration, Brier Score & ROC-AUC overview',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <span
                      className="mt-0.5 w-4 h-4 rounded-[4px] inline-flex items-center justify-center shrink-0"
                      style={{ backgroundColor: 'rgba(196, 240, 19, 0.16)', color: '#C4F013' }}
                    >
                      <Check size={11} strokeWidth={2.75} />
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div
              className="mt-8 pt-5 border-t flex items-start gap-2.5 text-[11.5px] leading-[1.55]"
              style={{ borderColor: '#1E293B', color: '#94A3B8' }}
            >
              <Lock size={14} className="shrink-0 mt-0.5" style={{ color: '#60A5FA' }} />
              <span>
                Academic demo auth uses Web Crypto PBKDF2-SHA256 with random per-user salts in browser
                storage. Passwords are never saved in plaintext. Not intended for production use.
              </span>
            </div>
          </aside>
        </div>
      </main>

      {/* Compact footer with quick links + social icons (theme-aware) */}
      <footer
        className="relative z-10 border-t py-6"
        style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="max-w-[1120px] mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2" aria-label="Footer quick links">
            <button type="button" className="pg-footer-link !m-0" onClick={() => onNavigate('landing')}>
              Home
            </button>
            <a href="#features" className="pg-footer-link !m-0" onClick={(e) => { e.preventDefault(); onNavigate('landing'); window.setTimeout(() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' }), 60); }}>
              Features
            </a>
            <a href="#statistics" className="pg-footer-link !m-0" onClick={(e) => { e.preventDefault(); onNavigate('landing'); window.setTimeout(() => document.getElementById('statistics')?.scrollIntoView({ behavior: 'smooth' }), 60); }}>
              Statistics
            </a>
            <button type="button" className="pg-footer-link !m-0" onClick={() => onNavigate('login')}>
              Login
            </button>
            <button type="button" className="pg-footer-link !m-0" onClick={() => onNavigate('register')}>
              Create Account
            </button>
          </nav>
          <SocialIcons />
        </div>
      </footer>
    </div>
  );
};

/* ---------- Honest Google OAuth placeholder (shared by Login & Create Account) ---------- */

const GoogleFutureButton: React.FC = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="pg-btn pg-btn-secondary pg-btn-wrap w-full h-10 font-medium text-[13.5px]"
        aria-expanded={open}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
          <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z" />
          <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-3l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.9-2.1-6.8-5H1.2v3.1C3.2 21.3 7.3 24 12 24Z" />
          <path fill="#FBBC05" d="M5.2 14.2c-.2-.7-.4-1.5-.4-2.2s.2-1.5.4-2.2V6.7H1.2C.4 8.3 0 10.1 0 12s.4 3.7 1.2 5.3l4-3.1Z" />
          <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.3 0 3.2 2.7 1.2 6.7l4 3.1c.9-2.9 3.6-5 6.8-5Z" />
        </svg>
        <span>Continue with Google</span>
        <span
          className="font-mono-data text-[10px] px-1.5 py-0.5 rounded ml-1 shrink-0"
          style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-muted)' }}
        >
          Soon
        </span>
      </button>

      {open && (
        <div
          role="status"
          className="flex items-start gap-2.5 p-3 rounded-[7px] border text-[12.5px] leading-[1.5]"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <Info size={15} className="shrink-0 mt-0.5" style={{ color: 'var(--brand-blue-accent)' }} />
          <span>
            Google OAuth sign-in is a planned future integration and is not configured in this
            university demonstration. Create a local demo account or use the academic demo entry
            below.
          </span>
        </div>
      )}
    </>
  );
};

/* ---------- Login Page ---------- */

interface LoginPageProps {
  onNavigate: (route: AppRoute) => void;
  onAuthSuccess: (user: AuthUser) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onNavigate, onAuthSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const nextFieldErrors: { email?: string; password?: string } = {};

    if (!email.trim()) {
      nextFieldErrors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextFieldErrors.email = 'Enter a valid email address.';
    }
    if (!password) {
      nextFieldErrors.password = 'Password is required.';
    }

    setFieldErrors(nextFieldErrors);
    if (Object.keys(nextFieldErrors).length > 0) return;

    setSubmitting(true);
    try {
      const result = await loginUser(email, password, remember);
      if (result.ok) {
        onAuthSuccess(result.user);
      } else {
        setError(result.error);
      }
    } catch {
      setError('Unable to verify credentials in this browser context.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const user = await ensureDemoUserLogin();
      onAuthSuccess(user);
    } catch {
      setError('Could not initialize demo session. Ensure browser storage is enabled.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      onNavigate={onNavigate}
      title="Log in to ParcelGoo"
      subtitle="Access your delivery-risk predictor, batch evaluator, and seller insights."
      asideHeading="Anticipate delays with calibrated historical probabilities."
      asideBody="Evaluate every shipping option quantitatively before dispatch using historical e-commerce records and interpretable model statistics."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3.5 rounded-[7px] border text-[13px] leading-[1.45]"
            style={{
              backgroundColor: 'var(--risk-high-bg)',
              borderColor: 'var(--risk-high-border)',
              color: 'var(--risk-high-text)',
            }}
          >
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor="login-email" className="block text-[13px] font-semibold mb-1.5">
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@university.edu"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
            }}
            className={`pg-input h-10 ${fieldErrors.email ? 'pg-input-error' : ''}`}
            aria-invalid={Boolean(fieldErrors.email)}
          />
          {fieldErrors.email && (
            <p className="text-[12px] mt-1" style={{ color: 'var(--risk-high-text)' }}>
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="login-password" className="block text-[13px] font-semibold mb-1.5">
            Password
          </label>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
              }}
              className={`pg-input h-10 pr-10 ${fieldErrors.password ? 'pg-input-error' : ''}`}
              aria-invalid={Boolean(fieldErrors.password)}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded cursor-pointer bg-transparent border-0"
              style={{ color: 'var(--text-muted)' }}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {fieldErrors.password && (
            <p className="text-[12px] mt-1" style={{ color: 'var(--risk-high-text)' }}>
              {fieldErrors.password}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between pt-0.5">
          <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer select-none" style={{ color: 'var(--text-secondary)' }}>
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="w-4 h-4 rounded accent-[#1565D8] cursor-pointer"
            />
            Remember me on this browser
          </label>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="pg-btn pg-btn-primary w-full h-10.5 mt-1"
        >
          {submitting ? 'Verifying…' : 'Login'}
          {!submitting && <ArrowRight size={15} />}
        </button>

        {/* Subtle divider */}
        <div className="relative py-2 flex items-center">
          <div className="flex-1 border-t" style={{ borderColor: 'var(--border-subtle)' }} />
          <span className="px-3 font-mono-data text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>
            or
          </span>
          <div className="flex-1 border-t" style={{ borderColor: 'var(--border-subtle)' }} />
        </div>

        {/* Honest Google sign-in placeholder (no simulated login) */}
        <GoogleFutureButton />

        {/* Academic evaluator fast entry */}
        <button
          type="button"
          onClick={handleQuickDemo}
          disabled={submitting}
          className="pg-btn pg-btn-ghost pg-btn-wrap w-full h-9 text-[12.5px] font-medium border border-dashed"
          style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
        >
          Continue with Demo Account (seller@ParcelGoo.edu)
        </button>
      </form>

      <p className="mt-6 text-[13.5px] text-center" style={{ color: 'var(--text-secondary)' }}>
        Don&apos;t have an account?{' '}
        <button
          type="button"
          onClick={() => onNavigate('register')}
          className="bg-transparent border-0 p-0 cursor-pointer font-semibold underline-offset-4 hover:underline"
          style={{ color: 'var(--brand-blue-accent)' }}
        >
          Create an account
        </button>
      </p>
    </AuthShell>
  );
};

/* ---------- Create Account Page ---------- */

interface RegisterPageProps {
  onNavigate: (route: AppRoute) => void;
  onAuthSuccess: (user: AuthUser) => void;
}

function getPasswordStrength(pw: string): { score: number; label: string; color: string } {
  if (!pw) return { score: 0, label: '', color: 'transparent' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;

  if (score <= 1) return { score: 1, label: 'Weak', color: 'var(--risk-high-bar)' };
  if (score === 2) return { score: 2, label: 'Fair', color: 'var(--risk-mod-bar)' };
  if (score === 3) return { score: 3, label: 'Good', color: 'var(--brand-blue)' };
  return { score: 4, label: 'Strong', color: 'var(--risk-low-bar)' };
}

export const CreateAccountPage: React.FC<RegisterPageProps> = ({ onNavigate, onAuthSuccess }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const next: Record<string, string> = {};

    if (name.trim().length < 2) {
      next.name = 'Enter your full name or username (minimum 2 characters).';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (password.length < 8) {
      next.password = 'Password must be at least 8 characters.';
    }
    if (confirm !== password) {
      next.confirm = 'Passwords do not match.';
    }

    setFieldErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      const result = await registerUser(name, email, password);
      if (result.ok) {
        onAuthSuccess(result.user);
      } else {
        setError(result.error);
      }
    } catch {
      setError('Account registration failed. Check browser Web Crypto & localStorage support.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      onNavigate={onNavigate}
      title="Create your account"
      subtitle="Set up a local ParcelGoo workspace to explore predictions and delivery insights."
      asideHeading="Built for transparent probability & seller analysis."
      asideBody="Connect straight to the ParcelGoo FastAPI model to score single shipments, audit CSV/XLSX/XML order sheets, and inspect historical reliability."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3.5 rounded-[7px] border text-[13px] leading-[1.45]"
            style={{
              backgroundColor: 'var(--risk-high-bg)',
              borderColor: 'var(--risk-high-border)',
              color: 'var(--risk-high-text)',
            }}
          >
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor="reg-name" className="block text-[13px] font-semibold mb-1.5">
            Full name or username
          </label>
          <input
            id="reg-name"
            type="text"
            autoComplete="name"
            placeholder="Alex Rivera"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: '' }));
            }}
            className={`pg-input h-10 ${fieldErrors.name ? 'pg-input-error' : ''}`}
          />
          {fieldErrors.name && (
            <p className="text-[12px] mt-1" style={{ color: 'var(--risk-high-text)' }}>
              {fieldErrors.name}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="reg-email" className="block text-[13px] font-semibold mb-1.5">
            Email address
          </label>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            placeholder="alex@university.edu"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
            }}
            className={`pg-input h-10 ${fieldErrors.email ? 'pg-input-error' : ''}`}
          />
          {fieldErrors.email && (
            <p className="text-[12px] mt-1" style={{ color: 'var(--risk-high-text)' }}>
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="reg-password" className="block text-[13px] font-semibold mb-1.5">
            Password
          </label>
          <div className="relative">
            <input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
              }}
              className={`pg-input h-10 pr-10 ${fieldErrors.password ? 'pg-input-error' : ''}`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded cursor-pointer bg-transparent border-0"
              style={{ color: 'var(--text-muted)' }}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {password.length > 0 && (
            <div className="mt-2 flex items-center gap-2">
              <div className="flex-1 grid grid-cols-4 gap-1">
                {[1, 2, 3, 4].map((step) => (
                  <span
                    key={step}
                    className="h-1 rounded-full transition-colors"
                    style={{
                      backgroundColor:
                        strength.score >= step ? strength.color : 'var(--bg-subtle)',
                    }}
                  />
                ))}
              </div>
              <span className="font-mono-data text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                {strength.label}
              </span>
            </div>
          )}

          {fieldErrors.password && (
            <p className="text-[12px] mt-1" style={{ color: 'var(--risk-high-text)' }}>
              {fieldErrors.password}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="reg-confirm" className="block text-[13px] font-semibold mb-1.5">
            Confirm password
          </label>
          <div className="relative">
            <input
              id="reg-confirm"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Repeat password"
              value={confirm}
              onChange={(e) => {
                setConfirm(e.target.value);
                if (fieldErrors.confirm) setFieldErrors((p) => ({ ...p, confirm: '' }));
              }}
              className={`pg-input h-10 pr-10 ${fieldErrors.confirm ? 'pg-input-error' : ''}`}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded cursor-pointer bg-transparent border-0"
              style={{ color: 'var(--text-muted)' }}
              aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
            >
              {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {fieldErrors.confirm && (
            <p className="text-[12px] mt-1" style={{ color: 'var(--risk-high-text)' }}>
              {fieldErrors.confirm}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="pg-btn pg-btn-lime w-full h-11 font-bold mt-2"
        >
          {submitting ? 'Creating account…' : 'Create Account'}
          {!submitting && <ArrowRight size={15} strokeWidth={2.2} />}
        </button>

        {/* Subtle divider */}
        <div className="relative py-2 flex items-center">
          <div className="flex-1 border-t" style={{ borderColor: 'var(--border-subtle)' }} />
          <span className="px-3 font-mono-data text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>
            or
          </span>
          <div className="flex-1 border-t" style={{ borderColor: 'var(--border-subtle)' }} />
        </div>

        {/* Honest Google OAuth placeholder — future integration, no simulated signup */}
        <GoogleFutureButton />
      </form>

      <p className="mt-6 text-[13.5px] text-center" style={{ color: 'var(--text-secondary)' }}>
        Already have an account?{' '}
        <button
          type="button"
          onClick={() => onNavigate('login')}
          className="bg-transparent border-0 p-0 cursor-pointer font-semibold underline-offset-4 hover:underline"
          style={{ color: 'var(--brand-blue-accent)' }}
        >
          Log in
        </button>
      </p>
    </AuthShell>
  );
};
