import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import {
  clearSessionCookie,
  hashPassword,
  requireAuth,
  setSessionCookie,
  signAuthToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import {
  clearCorrectionsByUser,
  createUser,
  deleteCorrectionByIdForUser,
  deleteUserAndData,
  findCorrectionByIdForUser,
  findUserByEmail,
  findUserById,
  initDatabase,
  listCorrectionsByUser,
  saveCorrection,
  toPublicUser,
  updateUserName,
  updateUserPassword,
} from './server/store.ts';
import { analyzeWritingWithGemini } from './server/gemini.ts';
import {
  WRITING_TONES,
  type CorrectionMode,
  type WritingTone,
} from './src/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const MAX_TEXT_LENGTH = 10000;
const PREVIEW_MAX_LENGTH = 1500;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_MODES: CorrectionMode[] = ['grammar', 'clarity', 'rewrite'];

const previewBuckets = new Map<string, { count: number; resetAt: number }>();

function checkPreviewRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowMs = 60_000;
  const maxPerWindow = 10;
  const bucket = previewBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    previewBuckets.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxPerWindow) {
    return false;
  }
  bucket.count += 1;
  return true;
}

function asNonEmptyString(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const rawMsg = err instanceof Error ? err.message : 'Unable to process text right now.';
  if (rawMsg.includes('GEMINI_API_KEY')) {
    return {
      status: 503,
      message: 'The AI service is not configured yet. Please check Settings > Secrets.',
    };
  }
  if (rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('API_KEY_INVALID')) {
    return {
      status: 502,
      message: 'The AI API key could not be verified. Please check Settings > Secrets.',
    };
  }
  if (rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429')) {
    return {
      status: 429,
      message: 'The AI service is temporarily busy. Please wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: rawMsg,
  };
}

async function startServer() {
  await initDatabase();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // ---- Authentication Routes ----

  app.post('/api/auth/register', async (req: Request, res: Response) => {
    try {
      const name = asNonEmptyString(req.body?.name);
      const email = asNonEmptyString(req.body?.email)?.toLowerCase() ?? null;
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const confirmPassword =
        typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

      if (!name || name.length < 2 || name.length > 80) {
        res.status(400).json({ error: 'Please enter a full name (2 to 80 characters).' });
        return;
      }
      if (!email || !EMAIL_REGEX.test(email) || email.length > 160) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (password.length < 8) {
        res.status(400).json({ error: 'Password must be at least 8 characters long.' });
        return;
      }
      if (password !== confirmPassword) {
        res.status(400).json({ error: 'Passwords do not match.' });
        return;
      }

      const existing = await findUserByEmail(email);
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const passwordHash = await hashPassword(password);
      const user = await createUser({ name, email, passwordHash });
      const token = signAuthToken(user.id, user.email);
      setSessionCookie(req, res, token);

      res.status(201).json({
        token,
        user: toPublicUser(user),
      });
    } catch (err) {
      console.error('Register error:', err);
      res.status(500).json({ error: 'Unable to create account right now.' });
    }
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const email = asNonEmptyString(req.body?.email)?.toLowerCase() ?? null;
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!email || !EMAIL_REGEX.test(email) || !password) {
        res.status(400).json({ error: 'Please enter both your email and password.' });
        return;
      }

      const user = await findUserByEmail(email);
      if (!user) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const valid = await verifyPassword(password, user.passwordHash);
      if (!valid) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const token = signAuthToken(user.id, user.email);
      setSessionCookie(req, res, token);

      res.json({
        token,
        user: toPublicUser(user),
      });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ error: 'Unable to sign in right now.' });
    }
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const user = await findUserById(req.userId!);
      if (!user) {
        clearSessionCookie(req, res);
        res.status(401).json({ error: 'Account not found.' });
        return;
      }
      const corrections = await listCorrectionsByUser(user.id);
      res.json({
        user: toPublicUser(user),
        stats: {
          totalCorrections: corrections.length,
          totalIssuesFixed: corrections.reduce((sum, item) => sum + item.issueCount, 0),
          totalWordsReviewed: corrections.reduce((sum, item) => sum + item.wordCount, 0),
        },
      });
    } catch (err) {
      console.error('Auth me error:', err);
      res.status(500).json({ error: 'Unable to load account details.' });
    }
  });

  app.patch('/api/auth/profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const name = asNonEmptyString(req.body?.name);
      if (!name || name.length < 2 || name.length > 80) {
        res.status(400).json({ error: 'Please enter a valid name (2 to 80 characters).' });
        return;
      }
      const updated = await updateUserName(req.userId!, name);
      if (!updated) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }
      res.json({ user: toPublicUser(updated) });
    } catch (err) {
      console.error('Update profile error:', err);
      res.status(500).json({ error: 'Unable to update profile.' });
    }
  });

  app.patch('/api/auth/password', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const currentPassword =
        typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
      const newPassword =
        typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
      const confirmNewPassword =
        typeof req.body?.confirmNewPassword === 'string' ? req.body.confirmNewPassword : '';

      if (!currentPassword || !newPassword) {
        res.status(400).json({ error: 'Please enter your current and new password.' });
        return;
      }
      if (newPassword.length < 8) {
        res.status(400).json({ error: 'New password must be at least 8 characters long.' });
        return;
      }
      if (newPassword !== confirmNewPassword) {
        res.status(400).json({ error: 'New passwords do not match.' });
        return;
      }

      const user = await findUserById(req.userId!);
      if (!user) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }

      const matches = await verifyPassword(currentPassword, user.passwordHash);
      if (!matches) {
        res.status(401).json({ error: 'Your current password is incorrect.' });
        return;
      }

      const nextHash = await hashPassword(newPassword);
      await updateUserPassword(user.id, nextHash);
      res.json({ ok: true, message: 'Password updated successfully.' });
    } catch (err) {
      console.error('Change password error:', err);
      res.status(500).json({ error: 'Unable to change password right now.' });
    }
  });

  app.delete('/api/auth/account', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      await deleteUserAndData(req.userId!);
      clearSessionCookie(req, res);
      res.json({ ok: true });
    } catch (err) {
      console.error('Delete account error:', err);
      res.status(500).json({ error: 'Unable to delete account right now.' });
    }
  });

  // ---- AI Correction Routes ----

  app.post('/api/corrections/preview', async (req: Request, res: Response) => {
    try {
      const ip = req.ip || 'unknown';
      if (!checkPreviewRateLimit(ip)) {
        res.status(429).json({
          error: 'Too many quick checks. Please wait a minute or create a free account.',
        });
        return;
      }

      const text = asNonEmptyString(req.body?.text);
      const rawMode = req.body?.mode;
      const rawTone = req.body?.tone;

      if (!text) {
        res.status(400).json({ error: 'Please enter some English text to check.' });
        return;
      }
      if (text.length > PREVIEW_MAX_LENGTH) {
        res.status(400).json({
          error: `Quick preview supports up to ${PREVIEW_MAX_LENGTH} characters. Sign in for longer documents.`,
        });
        return;
      }

      const mode: CorrectionMode = VALID_MODES.includes(rawMode) ? rawMode : 'grammar';
      const tone: WritingTone = WRITING_TONES.includes(rawTone) ? rawTone : 'Professional';

      const result = await analyzeWritingWithGemini(text, mode, tone);
      res.json({ result, mode, tone });
    } catch (err) {
      console.error('Preview analysis error:', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post(
    '/api/corrections/analyze',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const text = asNonEmptyString(req.body?.text);
        const rawMode = req.body?.mode;
        const rawTone = req.body?.tone;

        if (!text) {
          res.status(400).json({ error: 'Please paste or type English text before analyzing.' });
          return;
        }
        if (text.length > MAX_TEXT_LENGTH) {
          res.status(400).json({
            error: `Text must be ${MAX_TEXT_LENGTH.toLocaleString()} characters or fewer.`,
          });
          return;
        }

        const mode: CorrectionMode = VALID_MODES.includes(rawMode) ? rawMode : 'grammar';
        const tone: WritingTone = WRITING_TONES.includes(rawTone) ? rawTone : 'Professional';

        const result = await analyzeWritingWithGemini(text, mode, tone);
        const record = await saveCorrection({
          userId: req.userId!,
          mode,
          tone,
          result,
        });

        res.status(201).json({ record });
      } catch (err) {
        console.error('Analyze error:', err);
        const formatted = formatGeminiError(err);
        res.status(formatted.status).json({ error: formatted.message });
      }
    }
  );

  app.get('/api/corrections', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const records = await listCorrectionsByUser(req.userId!);
      res.json({ records });
    } catch (err) {
      console.error('List corrections error:', err);
      res.status(500).json({ error: 'Unable to load correction history.' });
    }
  });

  app.get('/api/corrections/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const record = await findCorrectionByIdForUser(req.params.id, req.userId!);
      if (!record) {
        res.status(404).json({ error: 'Correction record not found.' });
        return;
      }
      res.json({ record });
    } catch (err) {
      console.error('Get correction error:', err);
      res.status(500).json({ error: 'Unable to load correction record.' });
    }
  });

  app.delete(
    '/api/corrections/:id',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const deleted = await deleteCorrectionByIdForUser(req.params.id, req.userId!);
        if (!deleted) {
          res.status(404).json({ error: 'Correction record not found.' });
          return;
        }
        res.json({ ok: true });
      } catch (err) {
        console.error('Delete correction error:', err);
        res.status(500).json({ error: 'Unable to delete correction record.' });
        return;
      }
    }
  );

  app.delete('/api/corrections', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const deletedCount = await clearCorrectionsByUser(req.userId!);
      res.json({ ok: true, deletedCount });
    } catch (err) {
      console.error('Clear history error:', err);
      res.status(500).json({ error: 'Unable to clear history.' });
    }
  });

  // ---- Frontend Vite Middleware (Dev) or Static Dist (Prod) ----
  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Grammar and Clarity Fixer running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
