import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  History,
  Loader2,
  PenSquare,
  SlidersHorizontal,
  UserCircle2,
} from 'lucide-react';
import {
  WRITING_TONES,
  type CorrectionMode,
  type CorrectionRecord,
  type PublicUser,
  type WritingTone,
} from '../types.ts';

interface DashboardPageProps {
  user: PublicUser;
  history: CorrectionRecord[];
  loadingHistory: boolean;
  onAnalyze: (text: string, mode: CorrectionMode, tone: WritingTone) => Promise<void>;
  analyzing: boolean;
  analyzeError: string | null;
  onOpenChecker: (prefill?: string, tone?: WritingTone) => void;
  onViewRecord: (record: CorrectionRecord) => void;
  onOpenHistory: () => void;
  onOpenProfile: () => void;
}

const MODE_LABELS: Record<CorrectionMode, string> = {
  grammar: 'Grammar Fix',
  clarity: 'Clarity Improvement',
  rewrite: 'Rewrite Text',
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function DashboardPage({
  user,
  history,
  loadingHistory,
  onAnalyze,
  analyzing,
  analyzeError,
  onOpenChecker,
  onViewRecord,
  onOpenHistory,
  onOpenProfile,
}: DashboardPageProps) {
  const [quickText, setQuickText] = useState('');
  const [quickTone, setQuickTone] = useState<WritingTone>('Professional');
  const [localError, setLocalError] = useState<string | null>(null);

  const firstName = user.name.trim().split(/\s+/)[0] || 'Writer';
  const totalCorrections = history.length;
  const totalIssues = history.reduce((sum, item) => sum + item.issueCount, 0);
  const totalWords = history.reduce((sum, item) => sum + item.wordCount, 0);
  const recent = history.slice(0, 5);

  async function handleQuickRun(mode: CorrectionMode) {
    const trimmed = quickText.trim();
    if (!trimmed) {
      setLocalError('Paste or type a sentence below to start checking.');
      return;
    }
    setLocalError(null);
    await onAnalyze(trimmed, mode, quickTone);
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome & Stats Strip */}
      <section className="flex flex-col justify-between gap-6 border-b border-[#DCE7F3] pb-7 lg:flex-row lg:items-end">
        <div>
          <h1 className="font-display text-[28px] font-bold tracking-tight text-[#0F223A]">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1.5 text-sm text-[#475D78]">
            Paste text into the editor below or open a previous draft to review every
            explanation.
          </p>
        </div>

        <div className="grid grid-cols-3 divide-x divide-[#DCE7F3] sm:gap-0">
          <div className="pr-5 sm:pr-7">
            <div className="text-xs text-[#647C99]">Total corrections</div>
            <div className="mt-1 font-display text-2xl font-bold text-[#0F223A] tabular-nums">
              {totalCorrections}
            </div>
          </div>
          <div className="px-5 sm:px-7">
            <div className="text-xs text-[#647C99]">Issues resolved</div>
            <div className="mt-1 font-display text-2xl font-bold text-[#0F223A] tabular-nums">
              {totalIssues}
            </div>
          </div>
          <div className="pl-5 sm:pl-7">
            <div className="text-xs text-[#647C99]">Words reviewed</div>
            <div className="mt-1 font-display text-2xl font-bold text-[#0F223A] tabular-nums">
              {totalWords.toLocaleString()}
            </div>
          </div>
        </div>
      </section>

      {/* Quick Text Editor */}
      <section className="rounded-2xl border border-[#DCE7F3] bg-white shadow-[0_12px_32px_-24px_rgba(15,34,58,0.25)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EBF2FA] bg-[#F4F8FD] px-5 py-3">
          <span className="font-display text-sm font-semibold text-[#0F223A]">
            Quick Editor
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-[#647C99] mr-1">Tone:</span>
            {WRITING_TONES.map((tone) => (
              <button
                key={tone}
                type="button"
                onClick={() => setQuickTone(tone)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  quickTone === tone
                    ? 'bg-[#1D63DC] text-white'
                    : 'text-[#475D78] hover:bg-white hover:text-[#0F223A]'
                }`}
              >
                {tone}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5">
          <textarea
            value={quickText}
            onChange={(e) => {
              setQuickText(e.target.value);
              if (localError) setLocalError(null);
            }}
            rows={4}
            maxLength={10000}
            placeholder="Paste or type your English text here..."
            aria-label="Quick English text editor"
            className="w-full resize-y bg-transparent text-[15px] leading-[1.7] text-[#0F223A] placeholder:text-[#8AA0BA] focus:outline-none"
          />

          {(localError || analyzeError) && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{localError || analyzeError}</span>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EBF2FA] pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={analyzing}
                onClick={() => handleQuickRun('grammar')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1D63DC] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#154FB5] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {analyzing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                Fix Grammar
              </button>
              <button
                type="button"
                disabled={analyzing}
                onClick={() => handleQuickRun('clarity')}
                className="inline-flex items-center rounded-lg border border-[#C4D7EC] bg-white px-4 py-2 text-sm font-medium text-[#0F223A] transition-colors hover:bg-[#F0F6FC] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                Improve Clarity
              </button>
              <button
                type="button"
                disabled={analyzing}
                onClick={() => handleQuickRun('rewrite')}
                className="inline-flex items-center rounded-lg border border-[#C4D7EC] bg-white px-4 py-2 text-sm font-medium text-[#0F223A] transition-colors hover:bg-[#F0F6FC] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                Rewrite Text
              </button>
            </div>

            <button
              type="button"
              onClick={() => onOpenChecker(quickText, quickTone)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D63DC] hover:underline whitespace-nowrap shrink-0"
            >
              Open full editor
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Quick Actions */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => onOpenChecker()}
          className="flex flex-col items-start rounded-xl border border-[#DCE7F3] bg-white p-5 text-left transition-colors hover:border-[#93B8E8] hover:bg-[#FAFCFF]"
        >
          <PenSquare className="h-5 w-5 text-[#1D63DC]" />
          <span className="mt-3 font-display text-sm font-semibold text-[#0F223A]">
            Open Grammar Checker
          </span>
          <span className="mt-1 text-xs leading-relaxed text-[#647C99]">
            Full-size workspace with live word counts and mode controls.
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenHistory}
          className="flex flex-col items-start rounded-xl border border-[#DCE7F3] bg-white p-5 text-left transition-colors hover:border-[#93B8E8] hover:bg-[#FAFCFF]"
        >
          <History className="h-5 w-5 text-[#1D63DC]" />
          <span className="mt-3 font-display text-sm font-semibold text-[#0F223A]">
            Browse Saved History
          </span>
          <span className="mt-1 text-xs leading-relaxed text-[#647C99]">
            Revisit previous corrections, filter by tone, or clean up old drafts.
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenProfile}
          className="flex flex-col items-start rounded-xl border border-[#DCE7F3] bg-white p-5 text-left transition-colors hover:border-[#93B8E8] hover:bg-[#FAFCFF]"
        >
          <UserCircle2 className="h-5 w-5 text-[#1D63DC]" />
          <span className="mt-3 font-display text-sm font-semibold text-[#0F223A]">
            Account &amp; Profile
          </span>
          <span className="mt-1 text-xs leading-relaxed text-[#647C99]">
            Update your name, change password, or manage account settings.
          </span>
        </button>
      </section>

      {/* Recent Correction History */}
      <section>
        <div className="mb-3 flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-[#0F223A]">
            Recent Corrections
          </h2>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onOpenHistory}
              className="text-xs font-medium text-[#1D63DC] hover:underline whitespace-nowrap shrink-0"
            >
              View all ({history.length})
            </button>
          )}
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#DCE7F3] bg-white">
          {loadingHistory ? (
            <div className="divide-y divide-[#EBF2FA]">
              {[1, 2, 3].map((row) => (
                <div key={row} className="p-4 flex items-center justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-2/3 animate-pulse rounded bg-[#E6EFF8]" />
                    <div className="h-3 w-1/3 animate-pulse rounded bg-[#EEF4FB]" />
                  </div>
                  <div className="h-4 w-16 animate-pulse rounded bg-[#E6EFF8]" />
                </div>
              ))}
            </div>
          ) : recent.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <SlidersHorizontal className="h-6 w-6 text-[#8AA0BA]" />
              <p className="mt-3 font-display text-sm font-semibold text-[#0F223A]">
                No corrections saved yet
              </p>
              <p className="mt-1 max-w-sm text-xs text-[#647C99]">
                Your reviewed sentences and rewritten paragraphs will appear here
                automatically after your first check.
              </p>
              <button
                type="button"
                onClick={() => onOpenChecker()}
                className="mt-4 rounded-lg bg-[#1D63DC] px-4 py-2 text-xs font-medium text-white hover:bg-[#154FB5]"
              >
                Check Your First Draft
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#EBF2FA]">
              {recent.map((record) => (
                <button
                  key={record.id}
                  type="button"
                  onClick={() => onViewRecord(record)}
                  className="flex w-full flex-col gap-1.5 px-5 py-4 text-left transition-colors hover:bg-[#F7FBFF] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1 pr-4">
                    <p className="truncate text-sm font-medium text-[#0F223A]">
                      {record.originalText}
                    </p>
                    <p className="mt-0.5 text-xs text-[#647C99]">
                      {MODE_LABELS[record.mode]} · {record.tone} ·{' '}
                      <span className="tabular-nums">
                        {record.issueCount}{' '}
                        {record.issueCount === 1 ? 'change' : 'changes'}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-[#647C99] shrink-0">
                    <span className="tabular-nums">{formatDate(record.createdAt)}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#1D63DC]" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
