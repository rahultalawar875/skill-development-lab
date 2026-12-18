import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Eraser,
  Loader2,
  PenSquare,
  RefreshCw,
  Wand2,
} from 'lucide-react';
import {
  WRITING_TONES,
  type CorrectionMode,
  type WritingTone,
} from '../types.ts';

interface CheckerPageProps {
  initialText: string;
  initialTone: WritingTone;
  analyzing: boolean;
  analyzeError: string | null;
  onAnalyze: (text: string, mode: CorrectionMode, tone: WritingTone) => Promise<void>;
  onClearError: () => void;
}

const SAMPLE_SNIPPETS: Array<{ label: string; text: string }> = [
  {
    label: 'Student Essay',
    text: 'Yesterday I go to library for study english grammar. The teacher give me many homeworks, however I dont know how to start writing my essay clearly.',
  },
  {
    label: 'Work Email',
    text: 'Hi team, I am writing to tell you that the meeting which was supposed to happen at 3pm today will be moved to tomorrow because of some urgent issues that came up suddenly.',
  },
  {
    label: 'Everyday Message',
    text: 'Please send me the document as soon as possible so I can check it before the client call, thanks alot for your help on this.',
  },
];

export function CheckerPage({
  initialText,
  initialTone,
  analyzing,
  analyzeError,
  onAnalyze,
  onClearError,
}: CheckerPageProps) {
  const [text, setText] = useState(initialText);
  const [tone, setTone] = useState<WritingTone>(initialTone);
  const [activeMode, setActiveMode] = useState<CorrectionMode | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    setText(initialText);
  }, [initialText]);

  useEffect(() => {
    setTone(initialTone);
  }, [initialTone]);

  const trimmed = text.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
  const charCount = text.length;

  async function handleAction(mode: CorrectionMode) {
    if (!trimmed) {
      setLocalError('Please paste or type some English text before continuing.');
      return;
    }
    setLocalError(null);
    onClearError();
    setActiveMode(mode);
    await onAnalyze(trimmed, mode, tone);
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-[26px] font-bold tracking-tight text-[#0F223A]">
            Grammar Checker
          </h1>
          <p className="mt-1 text-sm text-[#475D78]">
            Paste your draft, select a writing tone, and choose how you want to refine
            your English.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-[#647C99]">
          <span>Try sample:</span>
          {SAMPLE_SNIPPETS.map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => {
                setText(sample.text);
                setLocalError(null);
                onClearError();
              }}
              className="rounded-md border border-[#DCE7F3] bg-white px-2.5 py-1 font-medium text-[#475D78] transition-colors hover:border-[#93B8E8] hover:text-[#0F223A] whitespace-nowrap shrink-0"
            >
              {sample.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tone Selection */}
      <div className="rounded-xl border border-[#DCE7F3] bg-white p-4">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#0F223A]">Writing Tone</span>
          <span className="text-xs text-[#647C99]">
            Meaning is preserved while matching your selected style
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {WRITING_TONES.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setTone(option)}
              className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tone === option
                  ? 'border-[#1D63DC] bg-[#1D63DC] text-white shadow-xs'
                  : 'border-[#DCE7F3] bg-[#F8FBFF] text-[#475D78] hover:border-[#93B8E8] hover:text-[#0F223A]'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      {/* Main Editor Surface */}
      <div className="relative overflow-hidden rounded-2xl border border-[#DCE7F3] bg-white shadow-[0_14px_38px_-26px_rgba(15,34,58,0.28)]">
        <div className="flex items-center justify-between gap-4 border-b border-[#EBF2FA] bg-[#F4F8FD] px-5 py-3">
          <div className="flex items-center gap-4 text-xs text-[#647C99] font-mono tabular-nums">
            <span>{wordCount} words</span>
            <span aria-hidden="true">·</span>
            <span>{charCount.toLocaleString()} / 10,000 characters</span>
          </div>

          <button
            type="button"
            onClick={() => {
              setText('');
              setLocalError(null);
              onClearError();
            }}
            disabled={!text || analyzing}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475D78] hover:text-[#0F223A] disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Eraser className="h-3.5 w-3.5" />
            Clear text
          </button>
        </div>

        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (localError) setLocalError(null);
          }}
          disabled={analyzing}
          maxLength={10000}
          placeholder="Paste or type your English text here..."
          aria-label="English text input editor"
          className="min-h-[300px] w-full resize-y bg-white p-6 text-[16px] leading-[1.75] text-[#0F223A] placeholder:text-[#8AA0BA] focus:outline-none disabled:bg-[#FAFCFF] disabled:text-[#647C99]"
        />

        {(localError || analyzeError) && (
          <div className="px-6 pb-4">
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{localError || analyzeError}</span>
            </div>
          </div>
        )}

        {/* Loading Overlay Banner */}
        {analyzing && (
          <div className="border-t border-[#DCE7F3] bg-[#EFF6FF] px-6 py-4">
            <div className="flex items-center gap-3 text-sm font-medium text-[#1D63DC]">
              <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              <span>
                {activeMode === 'clarity'
                  ? `Improving clarity in ${tone} tone...`
                  : activeMode === 'rewrite'
                    ? `Rewriting sentences in ${tone} tone...`
                    : `Checking grammar, spelling, and punctuation (${tone})...`}
              </span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#DCEAFB]">
              <div className="h-full w-2/5 animate-pulse rounded-full bg-[#1D63DC]" />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EBF2FA] bg-[#FAFCFF] px-5 py-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={analyzing}
              onClick={() => handleAction('grammar')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1D63DC] px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#154FB5] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {analyzing && activeMode === 'grammar' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <PenSquare className="h-4 w-4" />
              )}
              Fix Grammar
            </button>

            <button
              type="button"
              disabled={analyzing}
              onClick={() => handleAction('clarity')}
              className="inline-flex items-center gap-2 rounded-lg border border-[#C4D7EC] bg-white px-5 py-2.5 text-sm font-medium text-[#0F223A] transition-colors hover:bg-[#F0F6FC] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {analyzing && activeMode === 'clarity' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wand2 className="h-4 w-4 text-[#1D63DC]" />
              )}
              Improve Clarity
            </button>

            <button
              type="button"
              disabled={analyzing}
              onClick={() => handleAction('rewrite')}
              className="inline-flex items-center gap-2 rounded-lg border border-[#C4D7EC] bg-white px-5 py-2.5 text-sm font-medium text-[#0F223A] transition-colors hover:bg-[#F0F6FC] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {analyzing && activeMode === 'rewrite' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4 text-[#1D63DC]" />
              )}
              Rewrite Text
            </button>
          </div>

          <span className="text-xs text-[#647C99]">
            Results are saved automatically to your History
          </span>
        </div>
      </div>
    </div>
  );
}
