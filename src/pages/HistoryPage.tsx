import { useMemo, useState } from 'react';
import {
  ArrowRight,
  History,
  Loader2,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { CorrectionMode, CorrectionRecord } from '../types.ts';

interface HistoryPageProps {
  records: CorrectionRecord[];
  loading: boolean;
  onViewRecord: (record: CorrectionRecord) => void;
  onDeleteRecord: (id: string) => Promise<void>;
  onClearAll: () => Promise<void>;
  onOpenChecker: () => void;
}

const MODE_LABELS: Record<CorrectionMode, string> = {
  grammar: 'Grammar Fix',
  clarity: 'Clarity Improvement',
  rewrite: 'Rewrite Text',
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function HistoryPage({
  records,
  loading,
  onViewRecord,
  onDeleteRecord,
  onClearAll,
  onOpenChecker,
}: HistoryPageProps) {
  const [query, setQuery] = useState('');
  const [modeFilter, setModeFilter] = useState<'all' | CorrectionMode>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showClearModal, setShowClearModal] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((item) => {
      if (modeFilter !== 'all' && item.mode !== modeFilter) return false;
      if (!q) return true;
      return (
        item.originalText.toLowerCase().includes(q) ||
        item.correctedText.toLowerCase().includes(q) ||
        item.tone.toLowerCase().includes(q)
      );
    });
  }, [records, query, modeFilter]);

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await onDeleteRecord(id);
    } finally {
      setDeletingId(null);
    }
  }

  async function handleConfirmClearAll() {
    setClearingAll(true);
    try {
      await onClearAll();
      setShowClearModal(false);
    } finally {
      setClearingAll(false);
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 border-b border-[#DCE7F3] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-[26px] font-bold tracking-tight text-[#0F223A]">
            Correction History
          </h1>
          <p className="mt-1 text-sm text-[#475D78] tabular-nums">
            {records.length} {records.length === 1 ? 'record' : 'records'} saved in your
            account
          </p>
        </div>

        {records.length > 0 && (
          <button
            type="button"
            onClick={() => setShowClearModal(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-4 w-4" />
            Clear All History
          </button>
        )}
      </div>

      {records.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8AA0BA]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search original text, corrected text, or tone..."
              className="w-full rounded-lg border border-[#C4D7EC] bg-white py-2 pl-10 pr-3.5 text-sm text-[#0F223A] placeholder:text-[#8AA0BA] focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#BFDBFE]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EAF2FC] p-1">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'grammar', label: 'Grammar' },
                { id: 'clarity', label: 'Clarity' },
                { id: 'rewrite', label: 'Rewrite' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setModeFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  modeFilter === tab.id
                    ? 'bg-white text-[#0F223A] shadow-xs'
                    : 'text-[#475D78] hover:text-[#0F223A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-[#DCE7F3] bg-white">
        {loading ? (
          <div className="divide-y divide-[#EBF2FA]">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="p-5 space-y-2">
                <div className="h-4 w-3/4 animate-pulse rounded bg-[#E6EFF8]" />
                <div className="h-4 w-1/2 animate-pulse rounded bg-[#EEF4FB]" />
                <div className="h-3 w-1/4 animate-pulse rounded bg-[#EEF4FB]" />
              </div>
            ))}
          </div>
        ) : records.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <History className="h-7 w-7 text-[#8AA0BA]" />
            <p className="mt-3 font-display text-base font-semibold text-[#0F223A]">
              No correction history yet
            </p>
            <p className="mt-1 max-w-sm text-sm text-[#647C99]">
              Run your first grammar check or clarity rewrite to start building a
              searchable archive of improved drafts.
            </p>
            <button
              type="button"
              onClick={onOpenChecker}
              className="mt-5 rounded-lg bg-[#1D63DC] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#154FB5]"
            >
              Open Grammar Checker
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-[#647C99]">
            No records match your current search or filter.
          </div>
        ) : (
          <ul className="divide-y divide-[#EBF2FA]">
            {filtered.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-4 p-5 transition-colors hover:bg-[#F8FBFF] lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#647C99]">
                    <span className="font-medium text-[#1D63DC]">
                      {MODE_LABELS[item.mode]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.tone}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatDate(item.createdAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {item.issueCount} {item.issueCount === 1 ? 'change' : 'changes'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                    <p className="line-clamp-2 text-sm text-[#647C99]">
                      <span className="font-medium text-[#475D78]">Original: </span>
                      {item.originalText}
                    </p>
                    <p className="line-clamp-2 text-sm text-[#0F223A]">
                      <span className="font-medium text-[#15803D]">Corrected: </span>
                      {item.correctedText}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onViewRecord(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#C4D7EC] bg-white px-3.5 py-2 text-xs font-medium text-[#0F223A] hover:bg-[#F0F6FC] whitespace-nowrap shrink-0"
                  >
                    View Details
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === item.id}
                    aria-label="Delete correction record"
                    onClick={() => handleDelete(item.id)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#DCE7F3] bg-white text-[#647C99] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                  >
                    {deletingId === item.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Clear All Confirmation Modal */}
      {showClearModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F223A]/40 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-history-title"
          onClick={() => !clearingAll && setShowClearModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#DCE7F3] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4">
              <h3
                id="clear-history-title"
                className="font-display text-lg font-semibold text-[#0F223A]"
              >
                Clear all history?
              </h3>
              <button
                type="button"
                aria-label="Close dialog"
                disabled={clearingAll}
                onClick={() => setShowClearModal(false)}
                className="rounded-lg p-1.5 text-[#647C99] hover:bg-[#F0F6FC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-[#475D78]">
              This will permanently remove all {records.length} saved correction{' '}
              {records.length === 1 ? 'record' : 'records'} from your account. This
              action cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={clearingAll}
                onClick={() => setShowClearModal(false)}
                className="rounded-lg border border-[#C4D7EC] bg-white px-4 py-2 text-sm font-medium text-[#0F223A] hover:bg-[#F0F6FC]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={clearingAll}
                onClick={handleConfirmClearAll}
                className="inline-flex items-center gap-2 rounded-lg bg-[#DC2626] px-4 py-2 text-sm font-medium text-white hover:bg-[#B91C1C] disabled:opacity-60"
              >
                {clearingAll && <Loader2 className="h-4 w-4 animate-spin" />}
                Clear All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
