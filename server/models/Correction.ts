import mongoose, { Schema, type Document, type Model } from 'mongoose';
import type { CorrectionItem, CorrectionMode, WritingTone } from '../../src/types.ts';

export interface ICorrectionDocument extends Document {
  userId: string;
  originalText: string;
  correctedText: string;
  mode: CorrectionMode;
  tone: WritingTone;
  grammarErrors: CorrectionItem[];
  spellingErrors: CorrectionItem[];
  punctuationErrors: CorrectionItem[];
  claritySuggestions: CorrectionItem[];
  sentenceImprovements: CorrectionItem[];
  summary: string;
  wordCount: number;
  issueCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const CorrectionItemSchema = new Schema<CorrectionItem>(
  {
    original: { type: String, required: true, default: '' },
    correction: { type: String, required: true, default: '' },
    explanation: { type: String, required: true, default: '' },
  },
  { _id: false }
);

const CorrectionSchema = new Schema<ICorrectionDocument>(
  {
    userId: { type: String, required: true, index: true },
    originalText: { type: String, required: true },
    correctedText: { type: String, required: true },
    mode: {
      type: String,
      enum: ['grammar', 'clarity', 'rewrite'],
      required: true,
      default: 'grammar',
    },
    tone: {
      type: String,
      enum: [
        'Professional',
        'Formal',
        'Friendly',
        'Casual',
        'Academic',
        'Simple English',
      ],
      required: true,
      default: 'Professional',
    },
    grammarErrors: { type: [CorrectionItemSchema], default: [] },
    spellingErrors: { type: [CorrectionItemSchema], default: [] },
    punctuationErrors: { type: [CorrectionItemSchema], default: [] },
    claritySuggestions: { type: [CorrectionItemSchema], default: [] },
    sentenceImprovements: { type: [CorrectionItemSchema], default: [] },
    summary: { type: String, default: '' },
    wordCount: { type: Number, required: true, default: 0 },
    issueCount: { type: Number, required: true, default: 0 },
  },
  {
    timestamps: true,
  }
);

export const CorrectionModel: Model<ICorrectionDocument> =
  mongoose.models.Correction ||
  mongoose.model<ICorrectionDocument>('Correction', CorrectionSchema);
