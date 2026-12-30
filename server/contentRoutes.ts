import type { Express, RequestHandler } from 'express';
import fs from 'fs';
import path from 'path';
import {
  calculateReadingTimeMinutes,
  computeLearningAnalytics,
  slugifyText,
} from './contentAnalytics.ts';
import { generateId, getDb, saveDb } from './db.ts';
import { isValidSafeUrl } from './security.ts';
import type {
  BlogPost,
  BlogStatus,
  DeveloperUpdate,
  DeveloperUpdateCategory,
  LearningEntry,
  LearningStatus,
  RoadmapItem,
  RoadmapMilestone,
  RoadmapStatus,
} from '../src/types/portfolio.ts';

const VALID_BLOG_STATUS = new Set<BlogStatus>(['DRAFT', 'PUBLISHED', 'ARCHIVED']);
const VALID_LEARNING_STATUS = new Set<LearningStatus>(['PLANNED', 'IN_PROGRESS', 'COMPLETED']);
const VALID_ROADMAP_STATUS = new Set<RoadmapStatus>(['PLANNED', 'CURRENTLY_LEARNING', 'COMPLETED']);
const VALID_UPDATE_CATEGORIES = new Set<DeveloperUpdateCategory>([
  'PROJECT_UPDATE',
  'ACHIEVEMENT',
  'CERTIFICATION',
  'CODING_MILESTONE',
  'TECHNICAL_DISCOVERY',
  'GENERAL',
]);

function parsePage(raw: unknown, fallback = 1): number {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : fallback;
}

function parsePageSize(raw: unknown, fallback = 9): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.min(50, Math.floor(n));
}

function cleanStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => String(item).trim())
      .filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function cleanSafeUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return isValidSafeUrl(trimmed) ? trimmed : '';
}

function paginate<T>(items: T[], page: number, pageSize: number) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    total,
    page: safePage,
    pageSize,
    totalPages,
  };
}

export function registerContentRoutes(app: Express, requireAdmin: RequestHandler): void {
  // ======================= PUBLIC BLOG ENDPOINTS =======================
  app.get('/api/public/blogs', (req, res) => {
    const db = getDb();
    const q = String(req.query.q || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim().toLowerCase();
    const tag = String(req.query.tag || '').trim().toLowerCase();
    const featured = req.query.featured === 'true';
    const page = parsePage(req.query.page, 1);
    const pageSize = parsePageSize(req.query.pageSize, 6);

    const published = db.blogs.filter((b) => b.status === 'PUBLISHED');
    const categories = Array.from(new Set(published.map((b) => b.category).filter(Boolean))).sort();
    const tags = Array.from(new Set(published.flatMap((b) => b.tags).filter(Boolean))).sort();

    let filtered = published;
    if (q) {
      filtered = filtered.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.excerpt.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q) ||
          b.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    if (category && category !== 'all') {
      filtered = filtered.filter((b) => b.category.toLowerCase() === category);
    }
    if (tag && tag !== 'all') {
      filtered = filtered.filter((b) => b.tags.some((t) => t.toLowerCase() === tag));
    }
    if (featured) {
      filtered = filtered.filter((b) => b.featured);
    }

    filtered = [...filtered].sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      const ad = a.publishedAt || a.createdAt;
      const bd = b.publishedAt || b.createdAt;
      return bd.localeCompare(ad);
    });

    res.json({
      ...paginate(filtered, page, pageSize),
      categories,
      tags,
    });
  });

  app.get('/api/public/blogs/:slug', (req, res) => {
    const db = getDb();
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const post = db.blogs.find((b) => b.status === 'PUBLISHED' && b.slug.toLowerCase() === slug);
    if (!post) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }
    res.json(post);
  });

  // ======================= PUBLIC LEARNING JOURNEY =======================
  app.get('/api/public/learning/analytics', (_req, res) => {
    const db = getDb();
    res.json(computeLearningAnalytics(db.learningEntries, db.roadmapItems));
  });

  app.get('/api/public/learning', (req, res) => {
    const db = getDb();
    const q = String(req.query.q || '').trim().toLowerCase();
    const technology = String(req.query.technology || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim().toUpperCase();
    const month = String(req.query.month || '').trim();
    const year = String(req.query.year || '').trim();
    const sort = String(req.query.sort || 'newest').toLowerCase();
    const page = parsePage(req.query.page, 1);
    const pageSize = parsePageSize(req.query.pageSize, 6);

    const published = db.learningEntries.filter((e) => e.published);
    const technologies = Array.from(
      new Set(published.map((e) => e.technology).filter(Boolean))
    ).sort();

    let filtered = published;
    if (q) {
      filtered = filtered.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.technology.toLowerCase().includes(q) ||
          e.topics.some((t) => t.toLowerCase().includes(q)) ||
          e.notes.toLowerCase().includes(q) ||
          e.whatILearned.toLowerCase().includes(q)
      );
    }
    if (technology && technology !== 'all') {
      filtered = filtered.filter((e) => e.technology.toLowerCase() === technology);
    }
    if (status && status !== 'ALL' && VALID_LEARNING_STATUS.has(status as LearningStatus)) {
      filtered = filtered.filter((e) => e.status === status);
    }
    if (month) {
      filtered = filtered.filter((e) => e.learningDate.startsWith(month));
    }
    if (year) {
      filtered = filtered.filter((e) => e.learningDate.startsWith(year));
    }

    filtered = [...filtered].sort((a, b) => {
      if (sort === 'oldest') {
        const cmp = a.learningDate.localeCompare(b.learningDate);
        return cmp !== 0 ? cmp : a.dayNumber - b.dayNumber;
      }
      if (sort === 'day') {
        return b.dayNumber - a.dayNumber;
      }
      const cmp = b.learningDate.localeCompare(a.learningDate);
      return cmp !== 0 ? cmp : b.dayNumber - a.dayNumber;
    });

    res.json({
      ...paginate(filtered, page, pageSize),
      technologies,
    });
  });

  app.get('/api/public/learning/:id', (req, res) => {
    const db = getDb();
    const entry = db.learningEntries.find((e) => e.published && e.id === req.params.id);
    if (!entry) {
      res.status(404).json({ error: 'Learning entry not found.' });
      return;
    }
    res.json(entry);
  });

  // ======================= PUBLIC SKILLS ROADMAP =======================
  app.get('/api/public/roadmap', (req, res) => {
    const db = getDb();
    const category = String(req.query.category || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim().toUpperCase();

    const published = db.roadmapItems.filter((r) => r.published);
    const categories = Array.from(new Set(published.map((r) => r.category).filter(Boolean))).sort();

    let filtered = published;
    if (category && category !== 'all') {
      filtered = filtered.filter((r) => r.category.toLowerCase() === category);
    }
    if (status && status !== 'ALL' && VALID_ROADMAP_STATUS.has(status as RoadmapStatus)) {
      filtered = filtered.filter((r) => r.status === status);
    }

    filtered = [...filtered].sort((a, b) => {
      if (a.displayOrder !== b.displayOrder) return a.displayOrder - b.displayOrder;
      return b.updatedAt.localeCompare(a.updatedAt);
    });

    res.json({ items: filtered, total: filtered.length, categories });
  });

  // ======================= PUBLIC DEVELOPER UPDATES =======================
  app.get('/api/public/updates', (req, res) => {
    const db = getDb();
    const q = String(req.query.q || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim().toUpperCase();
    const page = parsePage(req.query.page, 1);
    const pageSize = parsePageSize(req.query.pageSize, 6);

    let filtered = db.developerUpdates.filter((u) => u.published);
    if (q) {
      filtered = filtered.filter(
        (u) =>
          u.title.toLowerCase().includes(q) ||
          u.summary.toLowerCase().includes(q)
      );
    }
    if (
      category &&
      category !== 'ALL' &&
      VALID_UPDATE_CATEGORIES.has(category as DeveloperUpdateCategory)
    ) {
      filtered = filtered.filter((u) => u.category === category);
    }

    filtered = [...filtered].sort((a, b) => b.updateDate.localeCompare(a.updateDate));
    res.json(paginate(filtered, page, pageSize));
  });

  // ======================= ADMIN BLOG CRUD =======================
  app.get('/api/admin/blogs', requireAdmin, (_req, res) => {
    const db = getDb();
    const sorted = [...db.blogs].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    res.json(sorted);
  });

  app.post('/api/admin/blogs', requireAdmin, (req, res) => {
    const db = getDb();
    const body = req.body ?? {};
    const title = String(body.title || '').trim();
    const content = String(body.content || '').trim();
    if (!title || !content) {
      res.status(400).json({ error: 'Title and content are required.' });
      return;
    }

    let slug = slugifyText(String(body.slug || title));
    if (db.blogs.some((b) => b.slug.toLowerCase() === slug.toLowerCase())) {
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    }

    const status: BlogStatus = VALID_BLOG_STATUS.has(body.status) ? body.status : 'DRAFT';
    const now = new Date().toISOString();
    const post: BlogPost = {
      id: generateId('blog'),
      slug,
      title,
      excerpt: String(body.excerpt || '').trim(),
      content,
      coverImageUrl: cleanSafeUrl(body.coverImageUrl),
      category: String(body.category || 'Backend Engineering').trim() || 'Backend Engineering',
      tags: cleanStringArray(body.tags),
      seoTitle: String(body.seoTitle || title).trim(),
      seoDescription: String(body.seoDescription || body.excerpt || '').trim(),
      status,
      featured: Boolean(body.featured),
      publishedAt:
        status === 'PUBLISHED'
          ? typeof body.publishedAt === 'string' && body.publishedAt
            ? body.publishedAt
            : now
          : null,
      readingTimeMinutes: calculateReadingTimeMinutes(content),
      createdAt: now,
      updatedAt: now,
    };

    db.blogs.push(post);
    saveDb(db);
    res.status(201).json(post);
  });

  app.put('/api/admin/blogs/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const idx = db.blogs.findIndex((b) => b.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }

    const current = db.blogs[idx];
    const body = req.body ?? {};
    const title = body.title !== undefined ? String(body.title).trim() : current.title;
    const content = body.content !== undefined ? String(body.content).trim() : current.content;
    if (!title || !content) {
      res.status(400).json({ error: 'Title and content cannot be empty.' });
      return;
    }

    let slug =
      body.slug !== undefined && String(body.slug).trim()
        ? slugifyText(String(body.slug))
        : current.slug;
    if (
      db.blogs.some((b, i) => i !== idx && b.slug.toLowerCase() === slug.toLowerCase())
    ) {
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    }

    const status: BlogStatus =
      body.status !== undefined && VALID_BLOG_STATUS.has(body.status)
        ? body.status
        : current.status;
    const now = new Date().toISOString();

    const updated: BlogPost = {
      ...current,
      slug,
      title,
      excerpt: body.excerpt !== undefined ? String(body.excerpt).trim() : current.excerpt,
      content,
      coverImageUrl:
        body.coverImageUrl !== undefined
          ? cleanSafeUrl(body.coverImageUrl)
          : current.coverImageUrl,
      category:
        body.category !== undefined
          ? String(body.category).trim() || 'Backend Engineering'
          : current.category,
      tags: body.tags !== undefined ? cleanStringArray(body.tags) : current.tags,
      seoTitle: body.seoTitle !== undefined ? String(body.seoTitle).trim() : current.seoTitle,
      seoDescription:
        body.seoDescription !== undefined
          ? String(body.seoDescription).trim()
          : current.seoDescription,
      status,
      featured: body.featured !== undefined ? Boolean(body.featured) : current.featured,
      publishedAt:
        status === 'PUBLISHED'
          ? current.publishedAt ||
            (typeof body.publishedAt === 'string' && body.publishedAt ? body.publishedAt : now)
          : status === 'DRAFT'
          ? null
          : current.publishedAt,
      readingTimeMinutes: calculateReadingTimeMinutes(content),
      updatedAt: now,
    };

    db.blogs[idx] = updated;
    saveDb(db);
    res.json(updated);
  });

  app.patch('/api/admin/blogs/:id/status', requireAdmin, (req, res) => {
    const db = getDb();
    const post = db.blogs.find((b) => b.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }
    const status = req.body?.status;
    if (!VALID_BLOG_STATUS.has(status)) {
      res.status(400).json({ error: 'Status must be DRAFT, PUBLISHED, or ARCHIVED.' });
      return;
    }
    post.status = status;
    if (status === 'PUBLISHED' && !post.publishedAt) {
      post.publishedAt = new Date().toISOString();
    }
    post.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json(post);
  });

  app.delete('/api/admin/blogs/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const idx = db.blogs.findIndex((b) => b.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }
    db.blogs.splice(idx, 1);
    saveDb(db);
    res.json({ success: true });
  });

  // ======================= ADMIN LEARNING JOURNAL CRUD =======================
  app.get('/api/admin/learning', requireAdmin, (_req, res) => {
    const db = getDb();
    const sorted = [...db.learningEntries].sort((a, b) => {
      const cmp = b.learningDate.localeCompare(a.learningDate);
      return cmp !== 0 ? cmp : b.dayNumber - a.dayNumber;
    });
    res.json({
      items: sorted,
      analytics: computeLearningAnalytics(db.learningEntries, db.roadmapItems),
    });
  });

  app.post('/api/admin/learning', requireAdmin, (req, res) => {
    const db = getDb();
    const body = req.body ?? {};
    const title = String(body.title || '').trim();
    const technology = String(body.technology || '').trim();
    const learningDate = String(body.learningDate || new Date().toISOString().slice(0, 10)).slice(0, 10);
    if (!title || !technology || !/^\d{4}-\d{2}-\d{2}$/.test(learningDate)) {
      res.status(400).json({ error: 'Title, technology, and valid YYYY-MM-DD date are required.' });
      return;
    }

    const maxDay = db.learningEntries.reduce((max, e) => Math.max(max, e.dayNumber), 0);
    const parsedDay = Number(body.dayNumber);
    const dayNumber = Number.isInteger(parsedDay) && parsedDay > 0 ? parsedDay : maxDay + 1;
    const status: LearningStatus = VALID_LEARNING_STATUS.has(body.status)
      ? body.status
      : 'COMPLETED';
    const now = new Date().toISOString();

    const resources = Array.isArray(body.resources)
      ? body.resources
          .map((r: { label?: unknown; url?: unknown }) => ({
            label: String(r?.label || '').trim(),
            url: cleanSafeUrl(r?.url),
          }))
          .filter((r: { label: string; url: string }) => r.label && r.url)
      : [];

    const attachments = Array.isArray(body.attachments)
      ? body.attachments.map((u: unknown) => cleanSafeUrl(u)).filter(Boolean)
      : [];

    const entry: LearningEntry = {
      id: generateId('learn'),
      dayNumber,
      learningDate,
      title,
      technology,
      topics: cleanStringArray(body.topics),
      notes: String(body.notes || '').trim(),
      codeExample: String(body.codeExample || ''),
      codeLanguage: String(body.codeLanguage || 'java').trim() || 'java',
      whatILearned: String(body.whatILearned || '').trim(),
      challenges: String(body.challenges || '').trim(),
      resources,
      attachments,
      status,
      published: body.published !== undefined ? Boolean(body.published) : true,
      createdAt: now,
      updatedAt: now,
    };

    db.learningEntries.push(entry);
    saveDb(db);
    res.status(201).json(entry);
  });

  app.put('/api/admin/learning/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const idx = db.learningEntries.findIndex((e) => e.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Learning entry not found.' });
      return;
    }

    const current = db.learningEntries[idx];
    const body = req.body ?? {};
    const title = body.title !== undefined ? String(body.title).trim() : current.title;
    const technology =
      body.technology !== undefined ? String(body.technology).trim() : current.technology;
    const learningDate =
      body.learningDate !== undefined ? String(body.learningDate).slice(0, 10) : current.learningDate;
    if (!title || !technology || !/^\d{4}-\d{2}-\d{2}$/.test(learningDate)) {
      res.status(400).json({ error: 'Title, technology, and valid date are required.' });
      return;
    }

    const parsedDay = body.dayNumber !== undefined ? Number(body.dayNumber) : current.dayNumber;
    const updated: LearningEntry = {
      ...current,
      dayNumber: Number.isInteger(parsedDay) && parsedDay > 0 ? parsedDay : current.dayNumber,
      learningDate,
      title,
      technology,
      topics: body.topics !== undefined ? cleanStringArray(body.topics) : current.topics,
      notes: body.notes !== undefined ? String(body.notes).trim() : current.notes,
      codeExample:
        body.codeExample !== undefined ? String(body.codeExample) : current.codeExample,
      codeLanguage:
        body.codeLanguage !== undefined
          ? String(body.codeLanguage).trim() || 'java'
          : current.codeLanguage,
      whatILearned:
        body.whatILearned !== undefined ? String(body.whatILearned).trim() : current.whatILearned,
      challenges:
        body.challenges !== undefined ? String(body.challenges).trim() : current.challenges,
      resources: Array.isArray(body.resources)
        ? body.resources
            .map((r: { label?: unknown; url?: unknown }) => ({
              label: String(r?.label || '').trim(),
              url: cleanSafeUrl(r?.url),
            }))
            .filter((r: { label: string; url: string }) => r.label && r.url)
        : current.resources,
      attachments: Array.isArray(body.attachments)
        ? body.attachments.map((u: unknown) => cleanSafeUrl(u)).filter(Boolean)
        : current.attachments,
      status:
        body.status !== undefined && VALID_LEARNING_STATUS.has(body.status)
          ? body.status
          : current.status,
      published: body.published !== undefined ? Boolean(body.published) : current.published,
      updatedAt: new Date().toISOString(),
    };

    db.learningEntries[idx] = updated;
    saveDb(db);
    res.json(updated);
  });

  app.patch('/api/admin/learning/:id/publish', requireAdmin, (req, res) => {
    const db = getDb();
    const entry = db.learningEntries.find((e) => e.id === req.params.id);
    if (!entry) {
      res.status(404).json({ error: 'Learning entry not found.' });
      return;
    }
    entry.published = Boolean(req.body?.published);
    entry.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json(entry);
  });

  app.delete('/api/admin/learning/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const idx = db.learningEntries.findIndex((e) => e.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Learning entry not found.' });
      return;
    }
    db.learningEntries.splice(idx, 1);
    saveDb(db);
    res.json({ success: true });
  });

  // ======================= ADMIN ROADMAP CRUD =======================
  app.get('/api/admin/roadmap', requireAdmin, (_req, res) => {
    const db = getDb();
    const sorted = [...db.roadmapItems].sort((a, b) => a.displayOrder - b.displayOrder);
    res.json(sorted);
  });

  app.post('/api/admin/roadmap', requireAdmin, (req, res) => {
    const db = getDb();
    const body = req.body ?? {};
    const technology = String(body.technology || '').trim();
    const category = String(body.category || 'Backend Development').trim();
    if (!technology) {
      res.status(400).json({ error: 'Technology name is required.' });
      return;
    }

    const milestones: RoadmapMilestone[] = Array.isArray(body.milestones)
      ? body.milestones
          .map((m: { id?: unknown; title?: unknown; completed?: unknown }) => ({
            id: typeof m?.id === 'string' && m.id ? m.id : generateId('ms'),
            title: String(m?.title || '').trim(),
            completed: Boolean(m?.completed),
          }))
          .filter((m: RoadmapMilestone) => m.title)
      : [];

    const status: RoadmapStatus = VALID_ROADMAP_STATUS.has(body.status)
      ? body.status
      : 'PLANNED';
    const progressRaw = Number(body.progress);
    const progress =
      status === 'COMPLETED'
        ? 100
        : Number.isFinite(progressRaw)
        ? Math.max(0, Math.min(100, Math.round(progressRaw)))
        : 0;

    const now = new Date().toISOString();
    const item: RoadmapItem = {
      id: generateId('road'),
      technology,
      category: category || 'Backend Development',
      status,
      progress,
      goal: String(body.goal || '').trim(),
      milestones,
      targetDate: typeof body.targetDate === 'string' ? body.targetDate.slice(0, 10) : '',
      displayOrder:
        typeof body.displayOrder === 'number' ? body.displayOrder : db.roadmapItems.length + 1,
      published: body.published !== undefined ? Boolean(body.published) : true,
      createdAt: now,
      updatedAt: now,
    };

    db.roadmapItems.push(item);
    saveDb(db);
    res.status(201).json(item);
  });

  app.put('/api/admin/roadmap/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const idx = db.roadmapItems.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Roadmap item not found.' });
      return;
    }
    const current = db.roadmapItems[idx];
    const body = req.body ?? {};
    const technology =
      body.technology !== undefined ? String(body.technology).trim() : current.technology;
    if (!technology) {
      res.status(400).json({ error: 'Technology name is required.' });
      return;
    }

    const status: RoadmapStatus =
      body.status !== undefined && VALID_ROADMAP_STATUS.has(body.status)
        ? body.status
        : current.status;
    const progressRaw = body.progress !== undefined ? Number(body.progress) : current.progress;
    const progress =
      status === 'COMPLETED'
        ? 100
        : Number.isFinite(progressRaw)
        ? Math.max(0, Math.min(100, Math.round(progressRaw)))
        : current.progress;

    const updated: RoadmapItem = {
      ...current,
      technology,
      category:
        body.category !== undefined ? String(body.category).trim() || current.category : current.category,
      status,
      progress,
      goal: body.goal !== undefined ? String(body.goal).trim() : current.goal,
      milestones: Array.isArray(body.milestones)
        ? body.milestones
            .map((m: { id?: unknown; title?: unknown; completed?: unknown }) => ({
              id: typeof m?.id === 'string' && m.id ? m.id : generateId('ms'),
              title: String(m?.title || '').trim(),
              completed: Boolean(m?.completed),
            }))
            .filter((m: RoadmapMilestone) => m.title)
        : current.milestones,
      targetDate:
        body.targetDate !== undefined ? String(body.targetDate).slice(0, 10) : current.targetDate,
      displayOrder:
        typeof body.displayOrder === 'number' ? body.displayOrder : current.displayOrder,
      published: body.published !== undefined ? Boolean(body.published) : current.published,
      updatedAt: new Date().toISOString(),
    };

    db.roadmapItems[idx] = updated;
    saveDb(db);
    res.json(updated);
  });

  app.patch('/api/admin/roadmap/:id/publish', requireAdmin, (req, res) => {
    const db = getDb();
    const item = db.roadmapItems.find((r) => r.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Roadmap item not found.' });
      return;
    }
    item.published = Boolean(req.body?.published);
    item.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json(item);
  });

  app.delete('/api/admin/roadmap/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const idx = db.roadmapItems.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Roadmap item not found.' });
      return;
    }
    db.roadmapItems.splice(idx, 1);
    saveDb(db);
    res.json({ success: true });
  });

  // ======================= ADMIN DEVELOPER UPDATES CRUD =======================
  app.get('/api/admin/updates', requireAdmin, (_req, res) => {
    const db = getDb();
    const sorted = [...db.developerUpdates].sort((a, b) =>
      b.updateDate.localeCompare(a.updateDate)
    );
    res.json(sorted);
  });

  app.post('/api/admin/updates', requireAdmin, (req, res) => {
    const db = getDb();
    const body = req.body ?? {};
    const title = String(body.title || '').trim();
    const summary = String(body.summary || '').trim();
    if (!title || !summary) {
      res.status(400).json({ error: 'Title and summary are required.' });
      return;
    }

    const category: DeveloperUpdateCategory = VALID_UPDATE_CATEGORIES.has(body.category)
      ? body.category
      : 'GENERAL';
    const now = new Date().toISOString();
    const item: DeveloperUpdate = {
      id: generateId('upd'),
      title,
      category,
      summary,
      updateDate: String(body.updateDate || now.slice(0, 10)).slice(0, 10),
      imageUrl: cleanSafeUrl(body.imageUrl),
      externalUrl: cleanSafeUrl(body.externalUrl),
      published: body.published !== undefined ? Boolean(body.published) : true,
      createdAt: now,
      updatedAt: now,
    };

    db.developerUpdates.push(item);
    saveDb(db);
    res.status(201).json(item);
  });

  app.put('/api/admin/updates/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const idx = db.developerUpdates.findIndex((u) => u.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Developer update not found.' });
      return;
    }
    const current = db.developerUpdates[idx];
    const body = req.body ?? {};
    const title = body.title !== undefined ? String(body.title).trim() : current.title;
    const summary = body.summary !== undefined ? String(body.summary).trim() : current.summary;
    if (!title || !summary) {
      res.status(400).json({ error: 'Title and summary cannot be empty.' });
      return;
    }

    const updated: DeveloperUpdate = {
      ...current,
      title,
      summary,
      category:
        body.category !== undefined && VALID_UPDATE_CATEGORIES.has(body.category)
          ? body.category
          : current.category,
      updateDate:
        body.updateDate !== undefined ? String(body.updateDate).slice(0, 10) : current.updateDate,
      imageUrl: body.imageUrl !== undefined ? cleanSafeUrl(body.imageUrl) : current.imageUrl,
      externalUrl:
        body.externalUrl !== undefined ? cleanSafeUrl(body.externalUrl) : current.externalUrl,
      published: body.published !== undefined ? Boolean(body.published) : current.published,
      updatedAt: new Date().toISOString(),
    };

    db.developerUpdates[idx] = updated;
    saveDb(db);
    res.json(updated);
  });

  app.patch('/api/admin/updates/:id/publish', requireAdmin, (req, res) => {
    const db = getDb();
    const item = db.developerUpdates.find((u) => u.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Developer update not found.' });
      return;
    }
    item.published = Boolean(req.body?.published);
    item.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json(item);
  });

  app.delete('/api/admin/updates/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const idx = db.developerUpdates.findIndex((u) => u.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Developer update not found.' });
      return;
    }
    db.developerUpdates.splice(idx, 1);
    saveDb(db);
    res.json({ success: true });
  });

  // ======================= ADMIN MEDIA LIBRARY =======================
  app.get('/api/admin/media', requireAdmin, (_req, res) => {
    const db = getDb();
    const sorted = [...db.files].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json(sorted);
  });

  app.delete('/api/admin/media/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const idx = db.files.findIndex((f) => f.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Media item not found.' });
      return;
    }
    const [removed] = db.files.splice(idx, 1);
    if (removed?.url?.startsWith('/uploads/')) {
      const target = path.resolve(process.cwd(), 'public', removed.url.replace(/^\/+/, ''));
      const uploadsRoot = path.resolve(process.cwd(), 'public', 'uploads');
      if (target.startsWith(uploadsRoot) && fs.existsSync(target)) {
        try {
          fs.unlinkSync(target);
        } catch {
          // Ignore file unlink failure so metadata remains consistent
        }
      }
    }
    saveDb(db);
    res.json({ success: true });
  });
}
