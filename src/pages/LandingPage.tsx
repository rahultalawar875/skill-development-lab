import { useState } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  GraduationCap,
  Loader2,
  Menu,
  MessageSquareText,
  PenLine,
  SlidersHorizontal,
  SpellCheck2,
  X,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import { api } from '../lib/api.ts';
import {
  WRITING_TONES,
  type AnalysisResult,
  type CorrectionMode,
  type WritingTone,
} from '../types.ts';

interface LandingPageProps {
  isAuthenticated: boolean;
  onNavigateAuth: (mode: 'login' | 'signup') => void;
  onEnterApp: (section?: 'dashboard' | 'checker') => void;
}

const SAMPLE_TEXT =
  'She go to college every day and she want to improve her writting skills so she can get a good job after graduate.';

export function LandingPage({
  isAuthenticated,
  onNavigateAuth,
  onEnterApp,
}: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [demoText, setDemoText] = useState(SAMPLE_TEXT);
  const [demoMode, setDemoMode] = useState<CorrectionMode>('grammar');
  const [demoTone, setDemoTone] = useState<WritingTone>('Professional');
  const [demoResult, setDemoResult] = useState<AnalysisResult | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);
  const [copiedDemo, setCopiedDemo] = useState(false);
  const [infoDialog, setInfoDialog] = useState<'privacy' | 'contact' | null>(null);

  async function handleRunPreview() {
    const trimmed = demoText.trim();
    if (!trimmed) {
      setDemoError('Please enter a sentence or short paragraph to test.');
      return;
    }
    setDemoError(null);
    setDemoLoading(true);
    try {
      const response = await api.previewAnalysis({
        text: trimmed,
        mode: demoMode,
        tone: demoTone,
      });
      setDemoResult(response.result);
    } catch (err) {
      setDemoError(
        err instanceof Error ? err.message : 'Unable to check text right now.'
      );
    } finally {
      setDemoLoading(false);
    }
  }

  async function handleCopyDemo() {
    if (!demoResult) return;
    try {
      await navigator.clipboard.writeText(demoResult.correctedText);
      setCopiedDemo(true);
      setTimeout(() => setCopiedDemo(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  function scrollToSection(id: string) {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  const demoIssueTotal = demoResult
    ? demoResult.grammarErrors.length +
      demoResult.spellingErrors.length +
      demoResult.punctuationErrors.length +
      demoResult.claritySuggestions.length +
      demoResult.sentenceImprovements.length
    : 0;

  return (
    <div id="home" className="min-h-screen bg-[#F8FBFF] text-[#0F223A]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-[#DCE7F3]/90 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-6 py-3.5">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('home');
            }}
            className="whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D63DC] rounded-md"
          >
            <BrandMark />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#475D78]">
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('home');
              }}
              className="hover:text-[#0F223A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Home
            </a>
            <a
              href="#features"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('features');
              }}
              className="hover:text-[#0F223A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#about"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('about');
              }}
              className="hover:text-[#0F223A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              About
            </a>
            {!isAuthenticated ? (
              <button
                type="button"
                onClick={() => onNavigateAuth('login')}
                className="hover:text-[#0F223A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Login
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onEnterApp('dashboard')}
                className="hover:text-[#0F223A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Dashboard
              </button>
            )}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() =>
                isAuthenticated ? onEnterApp('checker') : onNavigateAuth('signup')
              }
              className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#1D63DC] px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#154FB5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D63DC] whitespace-nowrap shrink-0"
            >
              {isAuthenticated ? 'Open Editor' : 'Sign Up'}
            </button>

            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-lg border border-[#DCE7F3] bg-white text-[#0F223A]"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#DCE7F3] bg-white px-6 py-4 md:hidden">
            <div className="flex flex-col gap-3 text-sm font-medium text-[#475D78]">
              <button
                type="button"
                onClick={() => scrollToSection('home')}
                className="py-2 text-left hover:text-[#0F223A]"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('features')}
                className="py-2 text-left hover:text-[#0F223A]"
              >
                Features
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('about')}
                className="py-2 text-left hover:text-[#0F223A]"
              >
                About
              </button>
              {!isAuthenticated ? (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigateAuth('login')}
                    className="py-2 text-left hover:text-[#0F223A]"
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateAuth('signup')}
                    className="mt-1 rounded-lg bg-[#1D63DC] px-4 py-2.5 text-center font-medium text-white"
                  >
                    Sign Up
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => onEnterApp('dashboard')}
                  className="mt-1 rounded-lg bg-[#1D63DC] px-4 py-2.5 text-center font-medium text-white"
                >
                  Open Dashboard
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="soft-sky-gradient border-b border-[#DCE7F3]">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-stretch gap-10 px-6 py-14 md:py-20 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.1] tracking-tight text-[#0F223A]">
              Write Better. Communicate Clearly.
            </h1>
            <p className="mt-5 max-w-[54ch] text-[16px] leading-[1.65] text-[#475D78]">
              Grammar and Clarity Fixer checks your English for grammar, spelling,
              punctuation, and awkward phrasing—then rewrites it in natural prose with
              plain-language explanations you can learn from.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() =>
                  isAuthenticated ? onEnterApp('checker') : onNavigateAuth('signup')
                }
                className="inline-flex items-center gap-2 rounded-lg bg-[#1D63DC] px-6 py-3 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#154FB5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D63DC] whitespace-nowrap shrink-0"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('try-it-now')}
                className="inline-flex items-center gap-2 rounded-lg border border-[#C4D7EC] bg-white px-6 py-3 text-sm font-medium text-[#0F223A] transition-colors hover:bg-[#F0F6FC] whitespace-nowrap shrink-0"
              >
                Try It Now
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#647C99]">
              <span>Grammar &amp; spelling checks</span>
              <span aria-hidden="true">·</span>
              <span>6 writing tones</span>
              <span aria-hidden="true">·</span>
              <span>Plain-English explanations</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full overflow-hidden rounded-2xl border border-[#DCE7F3] bg-white shadow-[0_18px_45px_-28px_rgba(15,34,58,0.35)]">
              <SafeImage
                src="/src/assets/images/hero_writing_workspace_1797610244649.jpg"
                alt="Minimal sunlit writing desk with laptop, notebook, and fountain pen"
                fallbackTitle="Focused English Writing Workspace"
                className="h-full min-h-[280px] w-full object-cover lg:min-h-[380px]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Try It Now Workbench */}
      <section id="try-it-now" className="mx-auto max-w-[1200px] px-6 py-16 md:py-20">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h2 className="font-display text-[28px] font-semibold tracking-tight text-[#0F223A]">
              Try It Now
            </h2>
            <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed text-[#475D78]">
              Paste a sentence below to preview live grammar correction, clarity
              suggestions, and tone rewriting without creating an account.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EAF2FC] p-1">
            {(
              [
                { id: 'grammar', label: 'Fix Grammar' },
                { id: 'clarity', label: 'Improve Clarity' },
                { id: 'rewrite', label: 'Rewrite Text' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setDemoMode(item.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  demoMode === item.id
                    ? 'bg-white text-[#0F223A] shadow-xs'
                    : 'text-[#475D78] hover:text-[#0F223A]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#DCE7F3] bg-white shadow-[0_12px_36px_-24px_rgba(15,34,58,0.25)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE7F3] bg-[#F4F8FD] px-5 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-[#647C99]">Tone:</span>
              {WRITING_TONES.map((tone) => (
                <button
                  key={tone}
                  type="button"
                  onClick={() => setDemoTone(tone)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    demoTone === tone
                      ? 'bg-[#1D63DC] text-white'
                      : 'text-[#475D78] hover:bg-white hover:text-[#0F223A]'
                  }`}
                >
                  {tone}
                </button>
              ))}
            </div>
            <span className="font-mono text-xs text-[#647C99] tabular-nums">
              {demoText.trim() ? demoText.trim().split(/\s+/).length : 0} words
            </span>
          </div>

          <div className="grid grid-cols-1 divide-y divide-[#DCE7F3] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
            <div className="flex flex-col p-5 md:p-6">
              <label
                htmlFor="landing-demo-input"
                className="mb-2 text-xs font-medium text-[#647C99]"
              >
                Original English text
              </label>
              <textarea
                id="landing-demo-input"
                value={demoText}
                onChange={(e) => setDemoText(e.target.value)}
                rows={5}
                maxLength={1500}
                placeholder="Paste or type your English text here..."
                className="w-full flex-1 resize-none bg-transparent text-[15px] leading-[1.7] text-[#0F223A] placeholder:text-[#8AA0BA] focus:outline-none"
              />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#EBF2FA]">
                <button
                  type="button"
                  onClick={() => {
                    setDemoText('');
                    setDemoResult(null);
                    setDemoError(null);
                  }}
                  className="text-xs font-medium text-[#647C99] hover:text-[#0F223A]"
                >
                  Clear text
                </button>
                <button
                  type="button"
                  onClick={handleRunPreview}
                  disabled={demoLoading}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1D63DC] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#154FB5] disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {demoLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    'Check Text'
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-col bg-[#FAFCFF] p-5 md:p-6">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#647C99]">
                  Improved version
                </span>
                {demoResult && (
                  <button
                    type="button"
                    onClick={handleCopyDemo}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D63DC] hover:text-[#154FB5]"
                  >
                    {copiedDemo ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                )}
              </div>

              {demoError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                  {demoError}
                </div>
              )}

              {!demoError && !demoResult && !demoLoading && (
                <p className="flex-1 text-[15px] leading-[1.7] text-[#647C99]">
                  Select a correction mode and tone, then click{' '}
                  <span className="font-medium text-[#0F223A]">Check Text</span> to view
                  the refined sentence and clear explanations for every fix.
                </p>
              )}

              {demoLoading && (
                <div className="flex-1 space-y-3 pt-1">
                  <div className="h-4 w-11/12 animate-pulse rounded bg-[#E2ECF7]" />
                  <div className="h-4 w-4/5 animate-pulse rounded bg-[#E2ECF7]" />
                  <div className="h-4 w-3/5 animate-pulse rounded bg-[#E2ECF7]" />
                </div>
              )}

              {!demoLoading && demoResult && (
                <div className="flex flex-1 flex-col justify-between gap-4 animate-fade-in">
                  <div>
                    <p className="text-[15px] leading-[1.7] text-[#0F223A]">
                      {demoResult.correctedText}
                    </p>
                    <p className="mt-3 text-xs leading-relaxed text-[#475D78]">
                      {demoResult.summary}
                    </p>
                  </div>

                  <div className="border-t border-[#DCE7F3] pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#647C99]">
                      <span className="tabular-nums">
                        {demoIssueTotal}{' '}
                        {demoIssueTotal === 1 ? 'suggestion' : 'suggestions'} identified ·{' '}
                        {demoTone}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          isAuthenticated
                            ? onEnterApp('checker')
                            : onNavigateAuth('signup')
                        }
                        className="font-medium text-[#1D63DC] hover:underline"
                      >
                        Save corrections with a free account
                      </button>
                    </div>
                    {demoResult.grammarErrors.length > 0 && (
                      <div className="mt-2.5 text-xs text-[#475D78]">
                        <span className="font-medium text-[#0F223A]">
                          Example fix:
                        </span>{' '}
                        &ldquo;{demoResult.grammarErrors[0].original}&rdquo; → &ldquo;
                        {demoResult.grammarErrors[0].correction}&rdquo; —{' '}
                        {demoResult.grammarErrors[0].explanation}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights (Asymmetric Bento Grid) */}
      <section
        id="features"
        className="border-y border-[#DCE7F3] bg-white py-16 md:py-20"
      >
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-[30px] font-semibold tracking-tight text-[#0F223A]">
              Every essential check in one calm workspace
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#475D78]">
              Designed for students preparing essays, professionals drafting client
              emails, and educators giving clear feedback.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            <article className="flex flex-col justify-between rounded-2xl border border-[#DCE7F3] bg-[#F8FBFF] p-6 md:col-span-2">
              <div>
                <SpellCheck2 className="h-5 w-5 text-[#1D63DC]" />
                <h3 className="mt-4 font-display text-lg font-semibold text-[#0F223A]">
                  Grammar, Spelling, and Punctuation
                </h3>
                <p className="mt-2 max-w-[58ch] text-sm leading-relaxed text-[#475D78]">
                  Detects subject-verb agreement mistakes, tense shifts, article and
                  preposition errors, misspellings, missing commas, apostrophes, and
                  capitalization issues across full paragraphs.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#647C99]">
                <span>Original: &ldquo;She go to college every day.&rdquo;</span>
                <span aria-hidden="true">→</span>
                <span className="font-medium text-[#0F223A]">
                  &ldquo;She goes to college every day.&rdquo;
                </span>
              </div>
            </article>

            <article className="rounded-2xl border border-[#DCE7F3] bg-white p-6">
              <SlidersHorizontal className="h-5 w-5 text-[#1D63DC]" />
              <h3 className="mt-4 font-display text-lg font-semibold text-[#0F223A]">
                Six Writing Tones
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475D78]">
                Adapt the same message into Professional, Formal, Friendly, Casual,
                Academic, or Simple English while preserving its original meaning.
              </p>
            </article>

            <article className="rounded-2xl border border-[#DCE7F3] bg-white p-6">
              <MessageSquareText className="h-5 w-5 text-[#1D63DC]" />
              <h3 className="mt-4 font-display text-lg font-semibold text-[#0F223A]">
                Clarity &amp; Sentence Rewriting
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475D78]">
                Turns dense or awkward sentences into direct, readable English with
                smoother pacing and stronger word choice.
              </p>
            </article>

            <article className="rounded-2xl border border-[#DCE7F3] bg-white p-6 md:col-span-2">
              <BookOpenCheck className="h-5 w-5 text-[#1D63DC]" />
              <h3 className="mt-4 font-display text-lg font-semibold text-[#0F223A]">
                Beginner-Friendly Explanations &amp; Personal History
              </h3>
              <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-[#475D78]">
                Every change includes a concise explanation in plain English so you
                understand why a correction was made. Signed-in accounts save past
                drafts for easy review, download, and cleanup.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-[1200px] px-6 py-16 md:py-20">
        <h2 className="font-display text-[28px] font-semibold tracking-tight text-[#0F223A]">
          How It Works
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-8 border-t border-[#DCE7F3] pt-8 md:grid-cols-3">
          <div>
            <span className="font-mono text-xs font-medium text-[#1D63DC]">01.</span>
            <h3 className="mt-2 font-display text-lg font-semibold text-[#0F223A]">
              Paste or type your draft
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475D78]">
              Write essays, emails, reports, or messages in the distraction-free editor
              with live word and character counts.
            </p>
          </div>
          <div>
            <span className="font-mono text-xs font-medium text-[#1D63DC]">02.</span>
            <h3 className="mt-2 font-display text-lg font-semibold text-[#0F223A]">
              Choose mode and tone
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475D78]">
              Select Fix Grammar, Improve Clarity, or Rewrite Text along with your
              preferred voice, from Simple English to Academic.
            </p>
          </div>
          <div>
            <span className="font-mono text-xs font-medium text-[#1D63DC]">03.</span>
            <h3 className="mt-2 font-display text-lg font-semibold text-[#0F223A]">
              Review, learn, and export
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475D78]">
              Compare original and corrected text side by side, read plain-English
              explanations, then copy or download your final draft.
            </p>
          </div>
        </div>
      </section>

      {/* Benefits & About Section */}
      <section id="about" className="border-t border-[#DCE7F3] bg-white py-16 md:py-20">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-stretch gap-10 px-6 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <div className="h-full overflow-hidden rounded-2xl border border-[#DCE7F3] bg-[#F0F6FC]">
              <SafeImage
                src="/src/assets/images/about_editorial_study_1797610244235.jpg"
                alt="Student organizing clean written pages beside a tablet in a bright study room"
                fallbackTitle="Built for Clear English Learning"
                className="h-full min-h-[260px] w-full object-cover"
              />
            </div>
          </div>

          <div className="flex flex-col justify-center lg:col-span-7">
            <h2 className="font-display text-[30px] font-semibold tracking-tight text-[#0F223A]">
              Built to teach clarity, not hide it behind black-box edits
            </h2>
            <p className="mt-4 max-w-[62ch] text-[15px] leading-[1.7] text-[#475D78]">
              Good writing comes from understanding your habits. Whether you are a
              university student learning English, a teacher reviewing assignments, or a
              professional sending important updates, every correction pairs a clean
              revision with the exact rule behind it.
            </p>

            <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-3 border-t border-[#EBF2FA] pt-6">
              <div>
                <GraduationCap className="h-5 w-5 text-[#1D63DC]" />
                <h3 className="mt-2.5 text-sm font-semibold text-[#0F223A]">Students</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#475D78]">
                  Polish assignments and build confidence in English grammar.
                </p>
              </div>
              <div>
                <FileText className="h-5 w-5 text-[#1D63DC]" />
                <h3 className="mt-2.5 text-sm font-semibold text-[#0F223A]">
                  Professionals
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#475D78]">
                  Send concise, natural emails, summaries, and proposals.
                </p>
              </div>
              <div>
                <PenLine className="h-5 w-5 text-[#1D63DC]" />
                <h3 className="mt-2.5 text-sm font-semibold text-[#0F223A]">Teachers</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#475D78]">
                  Share simple explanations that reinforce everyday rules.
                </p>
              </div>
            </div>

            <div className="mt-8 flex items-center gap-4 border-t border-[#EBF2FA] pt-6">
              <SafeImage
                src="/src/assets/images/avatar_writer_portrait_1797610246805.jpg"
                alt="Portrait of Hannah Carter, English instructor"
                fallbackTitle="HC"
                className="h-12 w-12 shrink-0 rounded-full object-cover border border-[#DCE7F3]"
              />
              <div>
                <p className="text-sm italic leading-relaxed text-[#0F223A]">
                  &ldquo;My students stopped guessing why a sentence felt off once every
                  fix came with a short, plain-English note.&rdquo;
                </p>
                <p className="mt-1 text-xs text-[#647C99]">
                  Hannah Carter · Writing Instructor, Northbridge Community College
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final Call to Action */}
      <section className="mx-auto max-w-[1200px] px-6 py-16">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-[#DCE7F3] bg-gradient-to-r from-[#EFF6FF] via-white to-[#F0F9FF] px-7 py-10 md:flex-row md:items-center md:px-10">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#0F223A]">
              Ready to write with greater clarity?
            </h2>
            <p className="mt-1.5 text-sm text-[#475D78]">
              Create a free account to save correction history and switch tones anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              isAuthenticated ? onEnterApp('checker') : onNavigateAuth('signup')
            }
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D63DC] px-6 py-3 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#154FB5] whitespace-nowrap shrink-0"
          >
            Get Started
            <CheckCircle2 className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-[#DCE7F3] bg-white">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-6 py-8 sm:flex-row sm:items-center">
          <div className="text-sm text-[#647C99]">
            <span className="font-display font-semibold text-[#0F223A]">
              Grammar and Clarity Fixer
            </span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>© {new Date().getFullYear()} All rights reserved.</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-[#475D78]">
            <button
              type="button"
              onClick={() => setInfoDialog('contact')}
              className="hover:text-[#0F223A] hover:underline underline-offset-4"
            >
              Contact
            </button>
            <button
              type="button"
              onClick={() => setInfoDialog('privacy')}
              className="hover:text-[#0F223A] hover:underline underline-offset-4"
            >
              Privacy
            </button>
          </div>
        </div>
      </footer>

      {infoDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F223A]/40 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="footer-dialog-title"
          onClick={() => setInfoDialog(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#DCE7F3] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4">
              <h3
                id="footer-dialog-title"
                className="font-display text-lg font-semibold text-[#0F223A]"
              >
                {infoDialog === 'privacy' ? 'Privacy Information' : 'Contact Us'}
              </h3>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setInfoDialog(null)}
                className="rounded-lg p-1.5 text-[#647C99] hover:bg-[#F0F6FC] hover:text-[#0F223A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#475D78]">
              {infoDialog === 'privacy'
                ? 'Your account password is encrypted on the server, and signed-in correction history is accessible only to your account. You can clear individual records, wipe all history, or delete your account at any time from your Profile page.'
                : 'Have a question about Grammar and Clarity Fixer or feedback for classroom use? Reach the support team at support@grammarclarityfixer.app.'}
            </p>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setInfoDialog(null)}
                className="rounded-lg bg-[#1D63DC] px-4 py-2 text-sm font-medium text-white hover:bg-[#154FB5]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
