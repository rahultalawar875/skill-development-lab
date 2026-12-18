import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { UserModel } from './models/User.ts';
import { CorrectionModel } from './models/Correction.ts';
import type {
  AnalysisResult,
  CorrectionMode,
  CorrectionRecord,
  PublicUser,
  WritingTone,
} from '../src/types.ts';

interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

interface LocalDatabase {
  users: StoredUser[];
  corrections: CorrectionRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.resolve(DATA_DIR, 'grammar-fixer-store.json');

let useMongo = false;
let initialized = false;
let writeQueue: Promise<void> = Promise.resolve();

function ensureSafeDataPath(): string {
  if (!DATA_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path configuration.');
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  return DATA_FILE;
}

function readLocalDb(): LocalDatabase {
  const filePath = ensureSafeDataPath();
  if (!fs.existsSync(filePath)) {
    return { users: [], corrections: [] };
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<LocalDatabase>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      corrections: Array.isArray(parsed.corrections) ? parsed.corrections : [],
    };
  } catch {
    return { users: [], corrections: [] };
  }
}

function writeLocalDb(db: LocalDatabase): Promise<void> {
  writeQueue = writeQueue.then(async () => {
    const filePath = ensureSafeDataPath();
    const tmpPath = path.resolve(DATA_DIR, `tmp-${crypto.randomUUID()}.json`);
    if (!tmpPath.startsWith(DATA_DIR + path.sep)) {
      throw new Error('Invalid temporary storage path.');
    }
    await fs.promises.writeFile(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
    await fs.promises.rename(tmpPath, filePath);
  });
  return writeQueue;
}

export async function initDatabase(): Promise<'mongodb' | 'local'> {
  if (initialized) {
    return useMongo ? 'mongodb' : 'local';
  }
  const mongoUri = process.env.MONGODB_URI?.trim();
  if (mongoUri) {
    try {
      await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 5000,
      });
      useMongo = true;
      initialized = true;
      console.log('Connected to MongoDB via Mongoose.');
      return 'mongodb';
    } catch (err) {
      console.warn(
        'Could not reach MongoDB; using local persistent store instead.',
        err instanceof Error ? err.message : ''
      );
    }
  }
  ensureSafeDataPath();
  useMongo = false;
  initialized = true;
  return 'local';
}

export function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

export async function findUserByEmail(email: string): Promise<StoredUser | null> {
  const normalized = email.trim().toLowerCase();
  if (useMongo) {
    const doc = await UserModel.findOne({ email: normalized }).lean();
    if (!doc) return null;
    return {
      id: String(doc._id),
      name: doc.name,
      email: doc.email,
      passwordHash: doc.passwordHash,
      createdAt: doc.createdAt.toISOString(),
    };
  }
  const db = readLocalDb();
  return db.users.find((u) => u.email === normalized) ?? null;
}

export async function findUserById(id: string): Promise<StoredUser | null> {
  if (useMongo) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const doc = await UserModel.findById(id).lean();
    if (!doc) return null;
    return {
      id: String(doc._id),
      name: doc.name,
      email: doc.email,
      passwordHash: doc.passwordHash,
      createdAt: doc.createdAt.toISOString(),
    };
  }
  const db = readLocalDb();
  return db.users.find((u) => u.id === id) ?? null;
}

export async function createUser(input: {
  name: string;
  email: string;
  passwordHash: string;
}): Promise<StoredUser> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const cleanName = input.name.trim();

  if (useMongo) {
    const doc = await UserModel.create({
      name: cleanName,
      email: normalizedEmail,
      passwordHash: input.passwordHash,
    });
    return {
      id: String(doc._id),
      name: doc.name,
      email: doc.email,
      passwordHash: doc.passwordHash,
      createdAt: doc.createdAt.toISOString(),
    };
  }

  const db = readLocalDb();
  const newUser: StoredUser = {
    id: crypto.randomUUID(),
    name: cleanName,
    email: normalizedEmail,
    passwordHash: input.passwordHash,
    createdAt: new Date().toISOString(),
  };
  db.users.push(newUser);
  await writeLocalDb(db);
  return newUser;
}

export async function updateUserName(id: string, name: string): Promise<StoredUser | null> {
  const cleanName = name.trim();
  if (useMongo) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const doc = await UserModel.findByIdAndUpdate(
      id,
      { $set: { name: cleanName } },
      { new: true }
    ).lean();
    if (!doc) return null;
    return {
      id: String(doc._id),
      name: doc.name,
      email: doc.email,
      passwordHash: doc.passwordHash,
      createdAt: doc.createdAt.toISOString(),
    };
  }
  const db = readLocalDb();
  const idx = db.users.findIndex((u) => u.id === id);
  if (idx === -1) return null;
  db.users[idx] = { ...db.users[idx], name: cleanName };
  await writeLocalDb(db);
  return db.users[idx];
}

export async function updateUserPassword(id: string, passwordHash: string): Promise<boolean> {
  if (useMongo) {
    if (!mongoose.Types.ObjectId.isValid(id)) return false;
    const res = await UserModel.updateOne(
      { _id: id },
      { $set: { passwordHash } }
    );
    return res.matchedCount > 0;
  }
  const db = readLocalDb();
  const idx = db.users.findIndex((u) => u.id === id);
  if (idx === -1) return false;
  db.users[idx] = { ...db.users[idx], passwordHash };
  await writeLocalDb(db);
  return true;
}

export async function deleteUserAndData(id: string): Promise<boolean> {
  if (useMongo) {
    if (!mongoose.Types.ObjectId.isValid(id)) return false;
    await CorrectionModel.deleteMany({ userId: id });
    const res = await UserModel.deleteOne({ _id: id });
    return res.deletedCount > 0;
  }
  const db = readLocalDb();
  const prevLen = db.users.length;
  db.users = db.users.filter((u) => u.id !== id);
  db.corrections = db.corrections.filter((c) => c.userId !== id);
  if (db.users.length === prevLen) return false;
  await writeLocalDb(db);
  return true;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function countIssues(result: AnalysisResult): number {
  return (
    result.grammarErrors.length +
    result.spellingErrors.length +
    result.punctuationErrors.length +
    result.claritySuggestions.length +
    result.sentenceImprovements.length
  );
}

export async function saveCorrection(input: {
  userId: string;
  mode: CorrectionMode;
  tone: WritingTone;
  result: AnalysisResult;
}): Promise<CorrectionRecord> {
  const wordCount = countWords(input.result.originalText);
  const issueCount = countIssues(input.result);

  if (useMongo) {
    const doc = await CorrectionModel.create({
      userId: input.userId,
      mode: input.mode,
      tone: input.tone,
      originalText: input.result.originalText,
      correctedText: input.result.correctedText,
      grammarErrors: input.result.grammarErrors,
      spellingErrors: input.result.spellingErrors,
      punctuationErrors: input.result.punctuationErrors,
      claritySuggestions: input.result.claritySuggestions,
      sentenceImprovements: input.result.sentenceImprovements,
      summary: input.result.summary,
      wordCount,
      issueCount,
    });
    return {
      id: String(doc._id),
      userId: doc.userId,
      mode: doc.mode,
      tone: doc.tone,
      originalText: doc.originalText,
      correctedText: doc.correctedText,
      grammarErrors: doc.grammarErrors,
      spellingErrors: doc.spellingErrors,
      punctuationErrors: doc.punctuationErrors,
      claritySuggestions: doc.claritySuggestions,
      sentenceImprovements: doc.sentenceImprovements,
      summary: doc.summary,
      wordCount: doc.wordCount,
      issueCount: doc.issueCount,
      createdAt: doc.createdAt.toISOString(),
    };
  }

  const db = readLocalDb();
  const record: CorrectionRecord = {
    id: crypto.randomUUID(),
    userId: input.userId,
    mode: input.mode,
    tone: input.tone,
    originalText: input.result.originalText,
    correctedText: input.result.correctedText,
    grammarErrors: input.result.grammarErrors,
    spellingErrors: input.result.spellingErrors,
    punctuationErrors: input.result.punctuationErrors,
    claritySuggestions: input.result.claritySuggestions,
    sentenceImprovements: input.result.sentenceImprovements,
    summary: input.result.summary,
    wordCount,
    issueCount,
    createdAt: new Date().toISOString(),
  };
  db.corrections.unshift(record);
  await writeLocalDb(db);
  return record;
}

export async function listCorrectionsByUser(userId: string): Promise<CorrectionRecord[]> {
  if (useMongo) {
    const docs = await CorrectionModel.find({ userId })
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    return docs.map((doc) => ({
      id: String(doc._id),
      userId: doc.userId,
      mode: doc.mode,
      tone: doc.tone,
      originalText: doc.originalText,
      correctedText: doc.correctedText,
      grammarErrors: doc.grammarErrors,
      spellingErrors: doc.spellingErrors,
      punctuationErrors: doc.punctuationErrors,
      claritySuggestions: doc.claritySuggestions,
      sentenceImprovements: doc.sentenceImprovements,
      summary: doc.summary,
      wordCount: doc.wordCount,
      issueCount: doc.issueCount,
      createdAt: doc.createdAt.toISOString(),
    }));
  }
  const db = readLocalDb();
  return db.corrections
    .filter((c) => c.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function findCorrectionByIdForUser(
  id: string,
  userId: string
): Promise<CorrectionRecord | null> {
  if (useMongo) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const doc = await CorrectionModel.findOne({ _id: id, userId }).lean();
    if (!doc) return null;
    return {
      id: String(doc._id),
      userId: doc.userId,
      mode: doc.mode,
      tone: doc.tone,
      originalText: doc.originalText,
      correctedText: doc.correctedText,
      grammarErrors: doc.grammarErrors,
      spellingErrors: doc.spellingErrors,
      punctuationErrors: doc.punctuationErrors,
      claritySuggestions: doc.claritySuggestions,
      sentenceImprovements: doc.sentenceImprovements,
      summary: doc.summary,
      wordCount: doc.wordCount,
      issueCount: doc.issueCount,
      createdAt: doc.createdAt.toISOString(),
    };
  }
  const db = readLocalDb();
  return db.corrections.find((c) => c.id === id && c.userId === userId) ?? null;
}

export async function deleteCorrectionByIdForUser(
  id: string,
  userId: string
): Promise<boolean> {
  if (useMongo) {
    if (!mongoose.Types.ObjectId.isValid(id)) return false;
    const res = await CorrectionModel.deleteOne({ _id: id, userId });
    return res.deletedCount > 0;
  }
  const db = readLocalDb();
  const prevLen = db.corrections.length;
  db.corrections = db.corrections.filter((c) => !(c.id === id && c.userId === userId));
  if (db.corrections.length === prevLen) return false;
  await writeLocalDb(db);
  return true;
}

export async function clearCorrectionsByUser(userId: string): Promise<number> {
  if (useMongo) {
    const res = await CorrectionModel.deleteMany({ userId });
    return res.deletedCount ?? 0;
  }
  const db = readLocalDb();
  const prevLen = db.corrections.length;
  db.corrections = db.corrections.filter((c) => c.userId !== userId);
  const removed = prevLen - db.corrections.length;
  if (removed > 0) {
    await writeLocalDb(db);
  }
  return removed;
}
