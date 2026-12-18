import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark.tsx';
import { api } from '../lib/api.ts';
import type { PublicUser } from '../types.ts';

interface AuthPageProps {
  initialMode: 'login' | 'signup';
  onBackHome: () => void;
  onAuthSuccess: (user: PublicUser) => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthPage({
  initialMode,
  onBackHome,
  onAuthSuccess,
}: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function switchMode(next: 'login' | 'signup') {
    setMode(next);
    setError(null);
    setSuccess(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'signup') {
      if (name.trim().length < 2) {
        setError('Please enter your full name (at least 2 characters).');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Password and confirm password do not match.');
        return;
      }
    } else if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const res = await api.register({
          name: name.trim(),
          email: trimmedEmail,
          password,
          confirmPassword,
        });
        setSuccess('Account created! Opening your workspace...');
        onAuthSuccess(res.user);
      } else {
        const res = await api.login({
          email: trimmedEmail,
          password,
        });
        setSuccess('Signed in! Opening your workspace...');
        onAuthSuccess(res.user);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Authentication failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen soft-sky-gradient flex flex-col">
      <header className="mx-auto flex w-full max-w-[1200px] items-center justify-between gap-4 px-6 py-5">
        <button
          type="button"
          onClick={onBackHome}
          className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D63DC] rounded-md"
        >
          <BrandMark />
        </button>
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475D78] hover:text-[#0F223A] whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </button>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-8">
        <div className="w-full max-w-[440px] rounded-2xl border border-[#DCE7F3] bg-white p-7 shadow-[0_20px_50px_-30px_rgba(15,34,58,0.28)] sm:p-8">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F223A]">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="mt-1.5 text-sm text-[#475D78]">
            {mode === 'login'
              ? 'Sign in to access your grammar checker and saved history.'
              : 'Save every correction, switch tones, and track your progress.'}
          </p>

          <div className="mt-6 grid grid-cols-2 gap-1 rounded-lg bg-[#EAF2FC] p-1">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`rounded-md py-2 text-sm font-medium transition-colors ${
                mode === 'login'
                  ? 'bg-white text-[#0F223A] shadow-xs'
                  : 'text-[#475D78] hover:text-[#0F223A]'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`rounded-md py-2 text-sm font-medium transition-colors ${
                mode === 'signup'
                  ? 'bg-white text-[#0F223A] shadow-xs'
                  : 'text-[#475D78] hover:text-[#0F223A]'
              }`}
            >
              Sign Up
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div
              role="status"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="mb-1.5 block text-sm font-medium text-[#0F223A]"
                >
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  required
                  className="w-full rounded-lg border border-[#C4D7EC] bg-white px-3.5 py-2.5 text-sm text-[#0F223A] placeholder:text-[#8AA0BA] focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#BFDBFE]"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-sm font-medium text-[#0F223A]"
              >
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full rounded-lg border border-[#C4D7EC] bg-white px-3.5 py-2.5 text-sm text-[#0F223A] placeholder:text-[#8AA0BA] focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#BFDBFE]"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-sm font-medium text-[#0F223A]"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'login' ? 'Enter your password' : 'At least 8 characters'}
                  required
                  className="w-full rounded-lg border border-[#C4D7EC] bg-white py-2.5 pl-3.5 pr-11 text-sm text-[#0F223A] placeholder:text-[#8AA0BA] focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#BFDBFE]"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#647C99] hover:text-[#0F223A]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-confirm"
                  className="mb-1.5 block text-sm font-medium text-[#0F223A]"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    id="auth-confirm"
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    required
                    className="w-full rounded-lg border border-[#C4D7EC] bg-white py-2.5 pl-3.5 pr-11 text-sm text-[#0F223A] placeholder:text-[#8AA0BA] focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#BFDBFE]"
                  />
                  <button
                    type="button"
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    onClick={() => setShowConfirm((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#647C99] hover:text-[#0F223A]"
                  >
                    {showConfirm ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1D63DC] px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#154FB5] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {mode === 'login' ? 'Signing in...' : 'Creating account...'}
                </>
              ) : mode === 'login' ? (
                'Login'
              ) : (
                'Create Account'
              )}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-[#475D78]">
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button
              type="button"
              onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}
              className="font-medium text-[#1D63DC] hover:underline"
            >
              {mode === 'login' ? 'Sign Up' : 'Login'}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}
