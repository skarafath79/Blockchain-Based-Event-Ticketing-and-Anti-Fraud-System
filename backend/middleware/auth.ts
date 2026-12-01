import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { getApps, getApp, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

export interface AuthenticatedUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  name?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

function getFirebaseProjectId(): string | undefined {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      if (parsed.projectId && parsed.projectId !== 'remixed-project-id') {
        return parsed.projectId;
      }
    }
  } catch {
    // Ignore config read errors
  }
  return process.env.FIREBASE_PROJECT_ID;
}

function ensureAdminApp() {
  if (getApps().length > 0) {
    return getApp();
  }
  const projectId = getFirebaseProjectId();
  return projectId ? initializeApp({ projectId }) : initializeApp();
}

export async function requireFirebaseAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required. Missing Bearer token.' });
      return;
    }

    const idToken = authHeader.slice(7).trim();
    if (!idToken) {
      res.status(401).json({ error: 'Authentication required. Empty token.' });
      return;
    }

    const app = ensureAdminApp();
    const decoded = await getAuth(app).verifyIdToken(idToken);

    if (!decoded.email_verified) {
      res.status(403).json({ error: 'Verified email address is required.' });
      return;
    }

    req.user = {
      uid: decoded.uid,
      email: decoded.email || '',
      emailVerified: Boolean(decoded.email_verified),
      name: decoded.name,
    };

    next();
  } catch (err) {
    res.status(401).json({
      error: 'Invalid or expired authentication token.',
      details: err instanceof Error ? err.message : 'Token verification failed',
    });
  }
}
