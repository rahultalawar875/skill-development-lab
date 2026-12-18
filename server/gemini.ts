import { GoogleGenAI } from '@google/genai';
import type {
  AnalysisResult,
  CorrectionItem,
  CorrectionMode,
  WritingTone,
} from '../src/types.ts';

let client: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  if (!client) {
    client = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return client;
}

const CORRECTION_ITEM_SCHEMA = {
  type: 'object',
  properties: {
    original: {
      type: 'string',
      description: 'The exact phrase or short sentence fragment from the input text.',
    },
    correction: {
      type: 'string',
      description: 'The corrected or improved replacement phrase.',
    },
    explanation: {
      type: 'string',
      description: 'A brief, simple English explanation suitable for students and beginners.',
    },
  },
  required: ['original', 'correction', 'explanation'],
};

const ANALYSIS_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    originalText: { type: 'string' },
    correctedText: {
      type: 'string',
      description: 'The complete corrected or rewritten version of the input text.',
    },
    grammarErrors: {
      type: 'array',
      items: CORRECTION_ITEM_SCHEMA,
      description:
        'Subject-verb agreement, verb tense, article, preposition, plural/singular, and grammar mistakes.',
    },
    spellingErrors: {
      type: 'array',
      items: CORRECTION_ITEM_SCHEMA,
      description: 'Misspelled words and their corrected spellings.',
    },
    punctuationErrors: {
      type: 'array',
      items: CORRECTION_ITEM_SCHEMA,
      description: 'Comma, period, question mark, apostrophe, and capitalization fixes.',
    },
    claritySuggestions: {
      type: 'array',
      items: CORRECTION_ITEM_SCHEMA,
      description: 'Unclear, awkward, or overly complex phrases simplified for clarity.',
    },
    sentenceImprovements: {
      type: 'array',
      items: CORRECTION_ITEM_SCHEMA,
      description: 'Sentence structure, flow, readability, and tone improvements.',
    },
    summary: {
      type: 'string',
      description: 'A concise 1-2 sentence plain-English overview of the improvements made.',
    },
  },
  required: [
    'originalText',
    'correctedText',
    'grammarErrors',
    'spellingErrors',
    'punctuationErrors',
    'claritySuggestions',
    'sentenceImprovements',
    'summary',
  ],
};

function sanitizeItems(value: unknown): CorrectionItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (item): item is Record<string, unknown> =>
        typeof item === 'object' && item !== null
    )
    .map((item) => ({
      original: typeof item.original === 'string' ? item.original.trim() : '',
      correction: typeof item.correction === 'string' ? item.correction.trim() : '',
      explanation: typeof item.explanation === 'string' ? item.explanation.trim() : '',
    }))
    .filter((item) => item.original || item.correction);
}

function modeInstructions(mode: CorrectionMode): string {
  switch (mode) {
    case 'grammar':
      return 'Focus primarily on fixing grammar, subject-verb agreement, verb tense, articles, prepositions, spelling, and punctuation mistakes while keeping the original wording and voice intact wherever correct.';
    case 'clarity':
      return 'Fix all grammar, spelling, and punctuation errors, and actively simplify confusing, wordy, or awkward sentences into clear, natural, easy-to-understand English without changing the original meaning.';
    case 'rewrite':
      return 'Fix all grammar, spelling, and punctuation errors, and thoughtfully rewrite sentences to improve readability, flow, structure, and natural tone while strictly preserving the original meaning.';
  }
}

export async function analyzeWritingWithGemini(
  text: string,
  mode: CorrectionMode,
  tone: WritingTone
): Promise<AnalysisResult> {
  const ai = getAiClient();

  const systemInstruction = [
    'You are an expert, friendly English writing editor and tutor.',
    modeInstructions(mode),
    `Apply the requested writing tone: ${tone}. Keep the original meaning intact.`,
    'Categorize every notable change into the appropriate array: grammarErrors, spellingErrors, punctuationErrors, claritySuggestions, or sentenceImprovements.',
    'Keep each explanation concise, clear, and beginner-friendly (for example: "Use goes instead of go because the subject is She.").',
    'Preserve paragraph breaks in correctedText where appropriate.',
    'If the input text already has no errors in a category, return an empty array for that category.',
    'Always echo the exact input text in originalText.',
  ].join(' ');

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    system_instruction: systemInstruction,
    input: `Analyze and improve the following English text (mode: ${mode}, tone: ${tone}):\n\n${text}`,
    store: false,
    generation_config: {
      thinking_level: 'low',
    },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: ANALYSIS_RESPONSE_SCHEMA,
    },
  });

  const rawOutput = interaction.output_text?.trim();
  if (!rawOutput) {
    throw new Error('The AI service returned an empty response. Please try again.');
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawOutput) as Record<string, unknown>;
  } catch {
    throw new Error('The AI response could not be parsed. Please try again.');
  }

  return {
    originalText: text,
    correctedText:
      typeof parsed.correctedText === 'string' && parsed.correctedText.trim()
        ? parsed.correctedText.trim()
        : text,
    grammarErrors: sanitizeItems(parsed.grammarErrors),
    spellingErrors: sanitizeItems(parsed.spellingErrors),
    punctuationErrors: sanitizeItems(parsed.punctuationErrors),
    claritySuggestions: sanitizeItems(parsed.claritySuggestions),
    sentenceImprovements: sanitizeItems(parsed.sentenceImprovements),
    summary:
      typeof parsed.summary === 'string' && parsed.summary.trim()
        ? parsed.summary.trim()
        : 'Your text has been reviewed and refined for accuracy and clarity.',
  };
}
