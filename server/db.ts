import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { INITIAL_DB, type PortfolioDatabase } from './seedData.ts';
import { hashPassword } from './security.ts';
import { normalizeAnimationSettings } from '../src/data/animationDefaults.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'portfolio-db.json');

let memoryDb: PortfolioDatabase | null = null;

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function getDb(): PortfolioDatabase {
  if (memoryDb) return memoryDb;
  ensureDataDir();
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PortfolioDatabase>;
      memoryDb = {
        ...structuredClone(INITIAL_DB),
        ...parsed,
        profile: { ...INITIAL_DB.profile, ...(parsed.profile || {}) },
        leetcodeProfile: {
          ...INITIAL_DB.leetcodeProfile,
          ...(parsed.leetcodeProfile || {}),
        },
        leetcodeSyncLogs: Array.isArray(parsed.leetcodeSyncLogs) ? parsed.leetcodeSyncLogs : [],
        animationSettings: normalizeAnimationSettings(
          parsed.animationSettings,
          INITIAL_DB.animationSettings
        ),
        blogs: Array.isArray(parsed.blogs) ? parsed.blogs : [],
        learningEntries: Array.isArray(parsed.learningEntries) ? parsed.learningEntries : [],
        roadmapItems: Array.isArray(parsed.roadmapItems) ? parsed.roadmapItems : [],
        developerUpdates: Array.isArray(parsed.developerUpdates) ? parsed.developerUpdates : [],
        careerPilotSettings: {
          ...INITIAL_DB.careerPilotSettings,
          ...(parsed.careerPilotSettings || {}),
        },
        settings: { ...INITIAL_DB.settings, ...(parsed.settings || {}) },
      };
    } catch {
      memoryDb = structuredClone(INITIAL_DB);
    }
  } else {
    memoryDb = structuredClone(INITIAL_DB);
    saveDb(memoryDb);
  }

  // Optional environment-based single-owner admin initialization (no hardcoded password!)
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const envPassword = process.env.ADMIN_INITIAL_PASSWORD?.trim();
  if (memoryDb.adminUsers.length === 0 && envEmail && envPassword && envPassword.length >= 8) {
    const ts = new Date().toISOString();
    memoryDb.adminUsers.push({
      id: crypto.randomUUID(),
      email: envEmail,
      displayName: memoryDb.profile.fullName || 'Portfolio Owner',
      role: 'ADMIN',
      passwordHash: hashPassword(envPassword),
      createdAt: ts,
      updatedAt: ts,
    });
    saveDb(memoryDb);
  }

  return memoryDb;
}

export function saveDb(db: PortfolioDatabase): void {
  ensureDataDir();
  memoryDb = db;
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function generateId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

export function sortByOrder<T extends { displayOrder: number; createdAt?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    if (a.displayOrder !== b.displayOrder) return a.displayOrder - b.displayOrder;
    return (b.createdAt || '').localeCompare(a.createdAt || '');
  });
}
