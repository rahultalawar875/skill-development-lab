import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  RotateCcw,
} from 'lucide-react';
import type { CorrectionItem, CorrectionMode, CorrectionRecord } from '../types.ts';

interface ResultsPageProps {
  record: CorrectionRecord;
  onTryAgain: (originalText: string, tone: CorrectionRecord['tone']) => void;
  onBackToHistory: () => void;
}

type CategoryKey =
  | 'all'
  | 'grammar'
  | 'spelling'
  | 'punctuation'
  | 'clarity'
  | 'structure';

const MODE_LABELS: Record<CorrectionMode, string> = {
  grammar: 'Grammar Check',
  clarity: 'Clarity Improvement',
  rewrite: 'Rewrite Text',
};

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function ResultsPage({
  record,
  onTryAgain,
  onBackToHistory,
}: ResultsPageProps) {
  const [copied, setCopied] = useState(false);
  const [activeCategory, setActiveCategory] = useState<CategoryKey>('all');

  const categories: Array<{
    key: Exclude<CategoryKey, 'all'>;
    label: string;
    accentClass: string;
    items: CorrectionItem[];
  }> = [
    {
      key: 'grammar',
      label: 'Grammar Mistakes',
      accentClass: 'text-[#1D63DC]',
      items: record.grammarErrors,
    },
    {
      key: 'spelling',
      label: 'Spelling Mistakes',
      accentClass: 'text-[#DC2626]',
      items: record.spellingErrors,
    },
    {
      key: 'punctuation',
      label: 'Punctuation Corrections',
      accentClass: 'text-[#D97706]',
      items: record.punctuationErrors,
    },
    {
      key: 'clarity',
      label: 'Clarity Suggestions',
      accentClass: 'text-[#0D9488]',
      items: record.claritySuggestions,
    },
    {
      key: 'structure',
      label: 'Sentence Structure Improvements',
      accentClass: 'text-[#4F46E5]',
      items: record.sentenceImprovements,
    },
  ];

  const totalItems = categories.reduce((sum, cat) => sum + cat.items.length, 0);
  const visibleCategories =
    activeCategory === 'all'
      ? categories.filter((c) => c.items.length > 0)
      : categories.filter((c) => c.key === activeCategory);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(record.correctedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // fallback if clipboard blocked
    }
  }

  function handleDownload() {
    const content = [
      'Grammar and Clarity Fixer — Correction Report',
      `Mode: ${MODE_LABELS[record.mode]}`,
      `Tone: ${record.tone}`,
      `Date: ${formatDateTime(record.createdAt)}`,
      '',
      '--- Corrected Text ---',
      record.correctedText,
      '',
      '--- Original Text ---',
      record.originalText,
      '',
      '--- Summary ---',
      record.summary,
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `corrected-text-${record.id.slice(0, 8)}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#DCE7F3] pb-5 lg:flex-row lg:items-end">
        <div>
          <button
            type="button"
            onClick={onBackToHistory}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#647C99] hover:text-[#0F223A]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to History
          </button>
          <h1 className="font-display text-[26px] font-bold tracking-tight text-[#0F223A]">
            Correction Results
          </h1>
          <p className="mt-1 text-xs text-[#647C99]">
            {MODE_LABELS[record.mode]} · {record.tone} ·{' '}
            <span className="tabular-nums">{formatDateTime(record.createdAt)}</span> ·{' '}
            <span className="tabular-nums">{record.wordCount} words</span> ·{' '}
            <span className="tabular-nums">
              {totalItems} {totalItems === 1 ? 'change' : 'changes'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D63DC] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#154FB5] whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Corrected Text
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 rounded-lg border border-[#C4D7EC] bg-white px-4 py-2 text-sm font-medium text-[#0F223A] transition-colors hover:bg-[#F0F6FC] whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" />
            Download Text
          </button>
          <button
            type="button"
            onClick={() => onTryAgain(record.originalText, record.tone)}
            className="inline-flex items-center gap-2 rounded-lg border border-[#C4D7EC] bg-white px-4 py-2 text-sm font-medium text-[#0F223A] transition-colors hover:bg-[#F0F6FC] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-4 w-4" />
            Try Again
          </button>
        </div>
      </div>

      {/* Summary Note */}
      <div className="flex items-start gap-3 rounded-xl border border-[#DCE7F3] bg-[#F4F8FD] px-5 py-4">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A]" />
        <p className="text-sm leading-relaxed text-[#0F223A]">{record.summary}</p>
      </div>

      {/* Side-by-Side Comparison */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2 items-stretch">
        <div className="flex flex-col rounded-2xl border border-[#DCE7F3] bg-white p-6">
          <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#EBF2FA] pb-3">
            <h2 className="font-display text-sm font-semibold text-[#475D78]">
              Original Text
            </h2>
            <span className="font-mono text-xs text-[#647C99] tabular-nums">
              {record.originalText.length} chars
            </span>
          </div>
          <p className="flex-1 whitespace-pre-wrap text-[15px] leading-[1.75] text-[#475D78]">
            {record.originalText}
          </p>
        </div>

        <div className="flex flex-col rounded-2xl border border-[#BFD7F5] bg-[#FAFCFF] p-6">
          <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#DCE7F3] pb-3">
            <h2 className="font-display text-sm font-semibold text-[#0F223A]">
              Corrected Text
            </h2>
            <span className="font-mono text-xs text-[#1D63DC] tabular-nums">
              {record.tone}
            </span>
          </div>
          <p className="flex-1 whitespace-pre-wrap text-[15px] leading-[1.75] text-[#0F223A]">
            {record.correctedText}
          </p>
        </div>
      </section>

      {/* Detailed Explanations */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="font-display text-lg font-semibold text-[#0F223A]">
            Explanation of Changes
          </h2>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EAF2FC] p-1">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeCategory === 'all'
                  ? 'bg-white text-[#0F223A] shadow-xs'
                  : 'text-[#475D78] hover:text-[#0F223A]'
              }`}
            >
              All ({totalItems})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setActiveCategory(cat.key)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeCategory === cat.key
                    ? 'bg-white text-[#0F223A] shadow-xs'
                    : 'text-[#475D78] hover:text-[#0F223A]'
                }`}
              >
                {cat.label.split(' ')[0]} ({cat.items.length})
              </button>
            ))}
          </div>
        </div>

        {totalItems === 0 ? (
          <div className="rounded-2xl border border-[#DCE7F3] bg-white p-8 text-center">
            <CheckCircle2 className="mx-auto h-6 w-6 text-[#16A34A]" />
            <p className="mt-2 font-display text-sm font-semibold text-[#0F223A]">
              No mistakes found
            </p>
            <p className="mt-1 text-xs text-[#647C99]">
              Your text already reads clearly and follows standard English grammar.
            </p>
          </div>
        ) : visibleCategories.length === 0 ||
          visibleCategories.every((c) => c.items.length === 0) ? (
          <div className="rounded-2xl border border-[#DCE7F3] bg-white p-6 text-center text-sm text-[#647C99]">
            No changes were suggested in this category.
          </div>
        ) : (
          <div className="space-y-4">
            {visibleCategories
              .filter((cat) => cat.items.length > 0)
              .map((cat) => (
                <div
                  key={cat.key}
                  className="overflow-hidden rounded-2xl border border-[#DCE7F3] bg-white"
                >
                  <div className="flex items-center justify-between border-b border-[#EBF2FA] bg-[#F8FBFF] px-5 py-3">
                    <h3 className={`text-sm font-semibold ${cat.accentClass}`}>
                      {cat.label}
                    </h3>
                    <span className="font-mono text-xs text-[#647C99] tabular-nums">
                      {cat.items.length}
                    </span>
                  </div>
                  <ul className="divide-y divide-[#EBF2FA]">
                    {cat.items.map((item, idx) => (
                      <li key={`${cat.key}-${idx}`} className="px-5 py-4 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          {item.original && (
                            <span className="line-through text-[#DC2626] decoration-red-400/70">
                              {item.original}
                            </span>
                          )}
                          <ArrowRight className="h-3.5 w-3.5 text-[#8AA0BA] shrink-0" />
                          <span className="font-medium text-[#15803D]">
                            {item.correction}
                          </span>
                        </div>
                        <p className="text-sm leading-relaxed text-[#475D78]">
                          {item.explanation}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
          </div>
        )}
      </section>
    </div>
  );
}
