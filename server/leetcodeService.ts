import type { LeetCodeProfile, LeetCodeSyncLog, LeetCodeSyncTrigger } from '../src/types/portfolio.ts';
import { generateId, getDb, saveDb } from './db.ts';

const LEETCODE_GRAPHQL_URL = 'https://leetcode.com/graphql';
const MAX_SYNC_LOGS = 50;
const MIN_INTERVAL_MINUTES = 15;
const MAX_INTERVAL_MINUTES = 10080;

const LEETCODE_PROFILE_QUERY = `
  query getUserProfile($username: String!) {
    matchedUser(username: $username) {
      username
      profile {
        ranking
        reputation
      }
      submitStatsGlobal {
        acSubmissionNum {
          difficulty
          count
        }
      }
      userCalendar {
        streak
        totalActiveDays
      }
    }
    userContestRanking(username: $username) {
      attendedContestsCount
      rating
      globalRanking
      topPercentage
    }
  }
`;

export function normalizeLeetCodeUsername(raw: string): string {
  const trimmed = raw.trim();
  const urlMatch = trimmed.match(/leetcode\.com\/u\/([^/?#]+)/i) || trimmed.match(/leetcode\.com\/([^/?#]+)/i);
  const extracted = urlMatch ? urlMatch[1] : trimmed;
  return extracted.replace(/^@/, '').trim();
}

export function isValidLeetCodeUsername(username: string): boolean {
  return /^[A-Za-z0-9_-]{1,80}$/.test(username);
}

export function clampSyncInterval(minutes: unknown, fallback = 360): number {
  const n = Number(minutes);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(MIN_INTERVAL_MINUTES, Math.min(MAX_INTERVAL_MINUTES, Math.round(n)));
}

function asNonNegativeInt(val: unknown): number | null {
  if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) return null;
  return Math.round(val);
}

function asFiniteNumber(val: unknown): number | null {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  return Math.round(val * 100) / 100;
}

interface ParsedLeetCodeStats {
  totalSolved: number | null;
  easySolved: number | null;
  mediumSolved: number | null;
  hardSolved: number | null;
  contestRating: number | null;
  globalRanking: number | null;
  topPercentage: number | null;
  attendedContests: number | null;
  maxStreak: number | null;
  activeDays: number | null;
  reputation: number | null;
}

interface GraphQLPayload {
  data?: {
    matchedUser?: {
      username?: string;
      profile?: {
        ranking?: number;
        reputation?: number;
      } | null;
      submitStatsGlobal?: {
        acSubmissionNum?: Array<{ difficulty?: string; count?: number }>;
      } | null;
      userCalendar?: {
        streak?: number;
        totalActiveDays?: number;
      } | null;
    } | null;
    userContestRanking?: {
      attendedContestsCount?: number;
      rating?: number;
      globalRanking?: number;
      topPercentage?: number;
    } | null;
  };
  errors?: Array<{ message?: string }>;
}

async function fetchLeetCodeGraphQL(username: string): Promise<{
  stats: ParsedLeetCodeStats;
  partialWarning: string | null;
}> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  let resp: Response;
  try {
    resp = await fetch(LEETCODE_GRAPHQL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Referer: `https://leetcode.com/u/${encodeURIComponent(username)}/`,
        'User-Agent': 'vinay-kumar-portfolio-sync/1.0',
      },
      body: JSON.stringify({
        query: LEETCODE_PROFILE_QUERY,
        variables: { username },
      }),
      signal: controller.signal,
    });
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') {
      throw new Error('LeetCode API request timed out after 8 seconds.');
    }
    throw new Error('Unable to reach LeetCode GraphQL API right now.');
  } finally {
    clearTimeout(timeout);
  }

  if (resp.status === 429) {
    throw new Error('LeetCode API rate limit reached (HTTP 429). Try again later.');
  }
  if (!resp.ok) {
    throw new Error(`LeetCode API responded with HTTP ${resp.status}.`);
  }

  let json: GraphQLPayload;
  try {
    json = (await resp.json()) as GraphQLPayload;
  } catch {
    throw new Error('LeetCode API returned an invalid non-JSON response.');
  }

  const matchedUser = json.data?.matchedUser;
  if (!matchedUser) {
    const errMsg = json.errors?.[0]?.message;
    throw new Error(
      errMsg ? `LeetCode user error: ${errMsg}` : `LeetCode user "${username}" was not found.`
    );
  }

  const acList = Array.isArray(matchedUser.submitStatsGlobal?.acSubmissionNum)
    ? matchedUser.submitStatsGlobal.acSubmissionNum
    : [];

  const getCount = (difficulty: string): number | null => {
    const found = acList.find((x) => x.difficulty?.toLowerCase() === difficulty.toLowerCase());
    return found ? asNonNegativeInt(found.count) : null;
  };

  const contest = json.data?.userContestRanking ?? null;
  const profileRanking = asNonNegativeInt(matchedUser.profile?.ranking);
  const contestRanking = asNonNegativeInt(contest?.globalRanking);

  const stats: ParsedLeetCodeStats = {
    totalSolved: getCount('All'),
    easySolved: getCount('Easy'),
    mediumSolved: getCount('Medium'),
    hardSolved: getCount('Hard'),
    contestRating: contest ? asFiniteNumber(contest.rating) : null,
    globalRanking: profileRanking ?? contestRanking,
    topPercentage: contest ? asFiniteNumber(contest.topPercentage) : null,
    attendedContests: contest ? asNonNegativeInt(contest.attendedContestsCount) : null,
    maxStreak: asNonNegativeInt(matchedUser.userCalendar?.streak),
    activeDays: asNonNegativeInt(matchedUser.userCalendar?.totalActiveDays),
    reputation:
      typeof matchedUser.profile?.reputation === 'number' && Number.isFinite(matchedUser.profile.reputation)
        ? Math.round(matchedUser.profile.reputation)
        : null,
  };

  const missing: string[] = [];
  if (stats.totalSolved === null) missing.push('submission stats');
  if (stats.maxStreak === null || stats.activeDays === null) missing.push('calendar streak');
  if (contest === null) missing.push('contest rating (no rated contests yet)');

  return {
    stats,
    partialWarning: missing.length > 0 && acList.length === 0 ? `Partial data missing: ${missing.join(', ')}.` : null,
  };
}

let syncInProgress = false;
let lastSchedulerAttemptMs = 0;
let schedulerHandle: ReturnType<typeof setInterval> | null = null;

function appendSyncLog(log: LeetCodeSyncLog): void {
  const db = getDb();
  db.leetcodeSyncLogs.unshift(log);
  if (db.leetcodeSyncLogs.length > MAX_SYNC_LOGS) {
    db.leetcodeSyncLogs.length = MAX_SYNC_LOGS;
  }
}

export async function synchronizeLeetCodeProfile(triggerType: LeetCodeSyncTrigger): Promise<{
  profile: LeetCodeProfile;
  log: LeetCodeSyncLog;
}> {
  const db = getDb();
  const profile = db.leetcodeProfile;

  if (syncInProgress) {
    const skippedLog: LeetCodeSyncLog = {
      id: generateId('lc-log'),
      profileId: profile.id,
      triggerType,
      status: 'SKIPPED',
      message: 'A synchronization is already in progress.',
      errorDetails: null,
      totalSolvedSnapshot: profile.totalSolved,
      contestRatingSnapshot: profile.contestRating,
      globalRankingSnapshot: profile.globalRanking,
      durationMs: 0,
      syncedAt: new Date().toISOString(),
    };
    appendSyncLog(skippedLog);
    saveDb(db);
    return { profile, log: skippedLog };
  }

  syncInProgress = true;
  lastSchedulerAttemptMs = Date.now();
  const startedAt = Date.now();
  const username = normalizeLeetCodeUsername(profile.username);

  try {
    if (!isValidLeetCodeUsername(username)) {
      throw new Error('Configured LeetCode username is invalid.');
    }

    const { stats, partialWarning } = await fetchLeetCodeGraphQL(username);
    const nowIso = new Date().toISOString();

    // Never overwrite valid stored statistics with null or missing values
    const next: LeetCodeProfile = {
      ...profile,
      username,
      totalSolved: stats.totalSolved ?? profile.totalSolved,
      easySolved: stats.easySolved ?? profile.easySolved,
      mediumSolved: stats.mediumSolved ?? profile.mediumSolved,
      hardSolved: stats.hardSolved ?? profile.hardSolved,
      contestRating: stats.contestRating ?? profile.contestRating,
      globalRanking: stats.globalRanking ?? profile.globalRanking,
      topPercentage: stats.topPercentage ?? profile.topPercentage,
      attendedContests: stats.attendedContests ?? profile.attendedContests,
      maxStreak: stats.maxStreak ?? profile.maxStreak,
      activeDays: stats.activeDays ?? profile.activeDays,
      reputation: stats.reputation ?? profile.reputation,
      lastSyncedAt: nowIso,
      lastSyncStatus: partialWarning ? 'PARTIAL' : 'SUCCESS',
      lastSyncError: partialWarning,
      updatedAt: nowIso,
    };

    db.leetcodeProfile = next;
    const log: LeetCodeSyncLog = {
      id: generateId('lc-log'),
      profileId: next.id,
      triggerType,
      status: partialWarning ? 'PARTIAL' : 'SUCCESS',
      message: partialWarning
        ? `Synced @${username} with partial fields. Existing values preserved where missing.`
        : `Synced @${username} from LeetCode (${next.totalSolved} solved, ${next.activeDays} active days).`,
      errorDetails: partialWarning,
      totalSolvedSnapshot: next.totalSolved,
      contestRatingSnapshot: next.contestRating,
      globalRankingSnapshot: next.globalRanking,
      durationMs: Date.now() - startedAt,
      syncedAt: nowIso,
    };
    appendSyncLog(log);
    saveDb(db);
    return { profile: next, log };
  } catch (err) {
    const nowIso = new Date().toISOString();
    const errorMsg = err instanceof Error ? err.message : 'Unexpected LeetCode synchronization failure.';

    // Keep all stored statistics intact on error
    db.leetcodeProfile = {
      ...profile,
      lastSyncStatus: 'FAILED',
      lastSyncError: errorMsg,
      updatedAt: nowIso,
    };

    const log: LeetCodeSyncLog = {
      id: generateId('lc-log'),
      profileId: profile.id,
      triggerType,
      status: 'FAILED',
      message: `Synchronization failed for @${username}. Stored statistics preserved.`,
      errorDetails: errorMsg,
      totalSolvedSnapshot: profile.totalSolved,
      contestRatingSnapshot: profile.contestRating,
      globalRankingSnapshot: profile.globalRanking,
      durationMs: Date.now() - startedAt,
      syncedAt: nowIso,
    };
    appendSyncLog(log);
    saveDb(db);
    return { profile: db.leetcodeProfile, log };
  } finally {
    syncInProgress = false;
  }
}

export function startLeetCodeScheduler(): void {
  if (schedulerHandle) return;
  schedulerHandle = setInterval(() => {
    const db = getDb();
    const lc = db.leetcodeProfile;
    if (!lc.autoSyncEnabled || !isValidLeetCodeUsername(lc.username)) {
      return;
    }
    const intervalMs = clampSyncInterval(lc.syncIntervalMinutes, 360) * 60_000;
    const lastRefMs = Math.max(
      lastSchedulerAttemptMs,
      lc.lastSyncedAt ? Date.parse(lc.lastSyncedAt) || 0 : 0
    );
    if (Date.now() - lastRefMs >= intervalMs) {
      void synchronizeLeetCodeProfile('SCHEDULED');
    }
  }, 60_000);
  // Don't hold process exit open unnecessarily
  schedulerHandle.unref?.();
}
