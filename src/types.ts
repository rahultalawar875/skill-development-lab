export type CorrectionMode = 'grammar' | 'clarity' | 'rewrite';

export type WritingTone =
  | 'Professional'
  | 'Formal'
  | 'Friendly'
  | 'Casual'
  | 'Academic'
  | 'Simple English';

export const WRITING_TONES: WritingTone[] = [
  'Professional',
  'Formal',
  'Friendly',
  'Casual',
  'Academic',
  'Simple English',
];

export interface CorrectionItem {
  original: string;
  correction: string;
  explanation: string;
}

export interface AnalysisResult {
  originalText: string;
  correctedText: string;
  grammarErrors: CorrectionItem[];
  spellingErrors: CorrectionItem[];
  punctuationErrors: CorrectionItem[];
  claritySuggestions: CorrectionItem[];
  sentenceImprovements: CorrectionItem[];
  summary: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface CorrectionRecord extends AnalysisResult {
  id: string;
  userId: string;
  mode: CorrectionMode;
  tone: WritingTone;
  wordCount: number;
  issueCount: number;
  createdAt: string;
}
