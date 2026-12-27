import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import {
  closeDatabase,
  createAdminSession,
  getDb,
  getStoragePaths,
  hashPasswordScrypt,
  revokeAdminSession,
  verifyAdminSession,
  verifyPasswordScrypt,
} from './server/db';
import {
  ALLOWED_MEDIA_CATEGORIES,
  deleteMediaAsset,
  getMediaAssetById,
  listMediaAssets,
  replaceMediaAsset,
  saveMediaFile,
  type MediaCategory,
} from './server/media';
import {
  buildProtectedCatalogPdf,
  isValidCatalogId,
  sanitizeRecipientName,
} from './server/pdfBuilder';
import {
  addInquiryRecord,
  addSavedDesignRecord,
  buildInquiriesCsv,
  deleteInquiryRecord,
  getAdminCredentialHash,
  getAnalyticsOverview,
  getCustomPdfBuffer,
  getPublicSettings,
  getStudioConfig,
  recordAnalyticsEvent,
  removeCustomPdf,
  saveStudioConfigToDb,
  setAdminCredentialHash,
  setCustomPdfMeta,
  updateAdminSettings,
  updateInquiryStatus,
} from './server/store';
import type { CatalogId, InquiryStatus } from './src/types/catalog';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';
const ADMIN_ACCESS_KEY = (process.env.ADMIN_ACCESS_KEY || '').trim();
const ALLOWED_ORIGIN = (process.env.ALLOWED_ORIGIN || '').trim();
const COOKIE_NAME = 'mayrova_admin_session';

// Simple in-memory sliding-window rate limiter per IP (safe for single-VPS Node/PM2 process)
interface RateBucket {
  count: number;
  resetAt: number;
}
const loginBuckets = new Map<string, RateBucket>();
const publicWriteBuckets = new Map<string, RateBucket>();

function checkRateLimit(
  map: Map<string, RateBucket>,
  key: string,
  maxRequests: number,
  windowMs: number,
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const existing = map.get(key);
  if (!existing || existing.resetAt <= now) {
    if (map.size > 5000) {
      for (const [k, v] of map.entries()) {
        if (v.resetAt <= now) map.delete(k);
      }
    }
    map.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  existing.count += 1;
  if (existing.count > maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  return { allowed: true, retryAfterSec: 0 };
}

function getClientIp(req: express.Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function publicWriteLimiter(req: express.Request, res: express.Response, next: express.NextFunction) {
  const { allowed, retryAfterSec } = checkRateLimit(publicWriteBuckets, getClientIp(req), 90, 60_000);
  if (!allowed) {
    res.setHeader('Retry-After', String(retryAfterSec));
    res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
    return;
  }
  next();
}

function readCookie(req: express.Request, name: string): string {
  const header = req.headers.cookie || '';
  const parts = header.split(';');
  for (const part of parts) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return '';
}

function extractAdminToken(req: express.Request): { token: string; fromCookie: boolean } {
  const auth = String(req.headers.authorization || '');
  if (auth.startsWith('Bearer ')) {
    return { token: auth.slice(7).trim(), fromCookie: false };
  }
  const headerTok = String(req.headers['x-admin-token'] || '').trim();
  if (headerTok) return { token: headerTok, fromCookie: false };
  const cookieTok = readCookie(req, COOKIE_NAME);
  if (cookieTok) return { token: cookieTok, fromCookie: true };
  return { token: '', fromCookie: false };
}

function isHttpsRequest(req: express.Request): boolean {
  if (req.secure) return true;
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return proto === 'https';
}

function verifyCsrfIfCookieMutation(req: express.Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  const customHeader = String(req.headers['x-requested-with'] || '');
  if (customHeader) return true;
  const origin = String(req.headers.origin || '').trim();
  if (!origin) return true;
  try {
    const parsedOrigin = new URL(origin);
    const reqHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    if (reqHost && parsedOrigin.host.toLowerCase() === reqHost.toLowerCase()) return true;
    if (ALLOWED_ORIGIN && parsedOrigin.origin === new URL(ALLOWED_ORIGIN).origin) return true;
    return false;
  } catch {
    return false;
  }
}

function isAdminConfigured(): boolean {
  if (ADMIN_ACCESS_KEY.length > 0) return true;
  if (isProd) return false; // Production MUST set ADMIN_ACCESS_KEY in .env (fail closed)
  return Boolean(getAdminCredentialHash());
}

function isAuthorizedAdmin(req: express.Request): boolean {
  if (!isAdminConfigured()) return false;
  const { token, fromCookie } = extractAdminToken(req);
  if (!token) return false;
  if (fromCookie && !verifyCsrfIfCookieMutation(req)) return false;
  return verifyAdminSession(token);
}

function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  if (isProd && !ADMIN_ACCESS_KEY) {
    res.status(503).json({
      error: 'Admin authentication is not configured on this server. Set ADMIN_ACCESS_KEY in .env.',
      authRequired: true,
      misconfigured: true,
    });
    return;
  }
  if (!isAdminConfigured()) {
    res.status(401).json({
      error: 'Admin setup required. Configure ADMIN_ACCESS_KEY or create an admin password.',
      authRequired: true,
      setupRequired: true,
    });
    return;
  }
  if (!isAuthorizedAdmin(req)) {
    res.status(401).json({ error: 'Admin authentication required.', authRequired: true });
    return;
  }
  next();
}

function buildSessionCookie(req: express.Request, token: string, maxAgeSec: number): string {
  const secure = isHttpsRequest(req) || isProd;
  const parts = [`${COOKIE_NAME}=${encodeURIComponent(token)}`, 'Path=/', 'HttpOnly', `Max-Age=${maxAgeSec}`];
  if (secure) {
    parts.push('Secure');
    parts.push(isProd ? 'SameSite=Lax' : 'SameSite=None');
    if (!isProd) parts.push('Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  return parts.join('; ');
}

function detectCountryHeader(req: express.Request): string {
  const headerVal = String(
    req.headers['x-geo-country'] ||
      req.headers['x-country-code'] ||
      req.headers['x-appengine-country'] ||
      '',
  )
    .trim()
    .toUpperCase();
  if (!headerVal || headerVal === 'XX' || headerVal === 'ZZ') return '';
  const map: Record<string, string> = {
    US: 'United States',
    GB: 'United Kingdom',
    DE: 'Germany',
    AE: 'UAE',
    AU: 'Australia',
    CA: 'Canada',
    PK: 'Pakistan',
    FR: 'France',
    NL: 'Netherlands',
    IT: 'Italy',
    ES: 'Spain',
    SA: 'Saudi Arabia',
    SE: 'Sweden',
    SG: 'Singapore',
  };
  return map[headerVal] || headerVal;
}

const mediaUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25 MB max (individual category caps enforced in server/media.ts)
    files: 1,
  },
});

const referenceUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024,
    files: 1,
  },
});

async function startServer() {
  // Initialize SQLite WAL database & run safe timestamped JSON migration on boot
  getDb();
  const paths = getStoragePaths();
  console.log(`[Mayrova Storage] Active DATA_DIR=${paths.dataDir}`);

  if (isProd && !ADMIN_ACCESS_KEY) {
    console.warn(
      '[Mayrova Security] WARNING: ADMIN_ACCESS_KEY is missing in production. All /api/admin/* routes are locked (HTTP 503).',
    );
  }

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers (compatible with CloudPanel Nginx HTTPS and preview iframes)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (isProd) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  // Strict CORS only when an explicit ALLOWED_ORIGIN is configured
  app.use((req, res, next) => {
    const origin = String(req.headers.origin || '').trim();
    if (origin && ALLOWED_ORIGIN && origin === ALLOWED_ORIGIN) {
      res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, X-Admin-Token');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }
    next();
  });

  app.use(express.json({ limit: '25mb' }));

  // Lightweight health check for PM2 / Nginx / uptime monitors
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, status: 'up', uptimeSec: Math.round(process.uptime()) });
  });

  // Public read-only storefront configuration
  app.get('/api/public-config', (_req, res) => {
    const settings = getPublicSettings();
    res.json({
      contact: settings.contact,
      trade: settings.trade,
      categoryControls: settings.categoryControls,
      productOverrides: settings.productOverrides,
      deletedProductIds: settings.deletedProductIds,
      customPdfs: settings.customPdfs,
    });
  });

  // Public read-only VPS-persisted Studio config (360° sequences, GLB models, fabrics, colors, artworks, GSM presets)
  app.get('/api/studio-config', (_req, res) => {
    res.json({ ok: true, studioConfig: getStudioConfig() });
  });

  // Serve VPS-stored media files (private customer references require admin auth)
  app.get('/api/media/:id', (req, res) => {
    const found = getMediaAssetById(String(req.params.id || ''));
    if (!found) {
      res.status(404).json({ error: 'Media asset not found.' });
      return;
    }
    if (!found.meta.isPublic && !isAuthorizedAdmin(req)) {
      res.status(401).json({ error: 'Admin authentication required to view private uploads.' });
      return;
    }
    res.setHeader('Content-Type', found.meta.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (found.meta.mimeType === 'image/svg+xml') {
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    }
    if (found.meta.mimeType === 'application/pdf') {
      const safeName = found.meta.originalName.replace(/["\r\n]/g, '');
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    }
    res.setHeader(
      'Cache-Control',
      found.meta.isPublic ? 'public, max-age=604800' : 'private, no-store',
    );
    res.sendFile(found.filePath);
  });

  // Public customer reference upload (stored privately; accessible only to authenticated admins)
  app.post('/api/references', publicWriteLimiter, referenceUpload.single('file'), (req, res) => {
    if (!req.file) {
      res.status(400).json({ error: 'No reference file provided.' });
      return;
    }
    try {
      const saved = saveMediaFile({
        category: 'references',
        buffer: req.file.buffer,
        originalName: req.file.originalname,
        slot: 'customer-reference',
      });
      res.status(201).json({
        ok: true,
        reference: {
          id: saved.id,
          originalName: saved.originalName,
          mimeType: saved.mimeType,
          sizeBytes: saved.sizeBytes,
        },
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid reference file.' });
    }
  });

  // Real-time visitor & click event tracking
  app.post('/api/track/event', publicWriteLimiter, (req, res) => {
    const proxyCountry = detectCountryHeader(req);
    const ok = recordAnalyticsEvent({
      type: req.body?.type,
      sessionId: req.body?.sessionId,
      path: req.body?.path,
      label: req.body?.label,
      meta: req.body?.meta,
      country: proxyCountry || req.body?.country || 'Global / Unknown',
      inStudio: req.body?.inStudio,
    });
    if (!ok) {
      res.status(400).json({ error: 'Invalid event type.' });
      return;
    }
    res.status(200).json({ ok: true });
  });

  // Public RFQ submission (from Contact Page & Custom Design Studio)
  app.post('/api/inquiries', publicWriteLimiter, (req, res) => {
    const record = addInquiryRecord(req.body ?? {});
    res.status(201).json({ ok: true, inquiry: record });
  });

  // Public Design Studio saved design mockup log
  app.post('/api/designs', publicWriteLimiter, (req, res) => {
    const design = addSavedDesignRecord(req.body ?? {});
    res.status(201).json({ ok: true, design });
  });

  // Protected Catalog PDF Download
  app.post('/api/catalog-pdf', publicWriteLimiter, (req, res) => {
    const rawCatalogId = typeof req.body?.catalogId === 'string' ? req.body.catalogId.trim() : '';
    if (!isValidCatalogId(rawCatalogId)) {
      res.status(400).json({ error: 'Invalid catalog identifier.' });
      return;
    }

    const recipientName = sanitizeRecipientName(req.body?.recipientName);
    const settings = getPublicSettings();
    const proxyCountry = detectCountryHeader(req);

    recordAnalyticsEvent({
      type: 'pdf_download',
      sessionId: req.body?.sessionId,
      path: req.body?.path || '#/catalogs',
      label: rawCatalogId,
      country: proxyCountry || req.body?.country || 'Global / Unknown',
    });

    try {
      if (!recipientName) {
        const custom = getCustomPdfBuffer(rawCatalogId as CatalogId);
        if (custom) {
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', `attachment; filename="${custom.filename.replace(/["\r\n]/g, '')}"`);
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.setHeader('Cache-Control', 'no-store');
          res.status(200).send(custom.buffer);
          return;
        }
      }

      const { filename, buffer } = buildProtectedCatalogPdf(
        rawCatalogId,
        recipientName,
        settings.watermark,
        settings.contact,
      );
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).send(buffer);
    } catch {
      res.status(500).json({ error: 'Unable to generate protected catalog PDF.' });
    }
  });

  // Dev-only one-time first-run setup when ADMIN_ACCESS_KEY is unset (disabled in production)
  app.post('/api/admin/bootstrap', (req, res) => {
    const ip = getClientIp(req);
    const limit = checkRateLimit(loginBuckets, `bootstrap:${ip}`, 8, 15 * 60_000);
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSec));
      res.status(429).json({ error: 'Too many setup attempts. Please wait before retrying.' });
      return;
    }
    if (isProd || ADMIN_ACCESS_KEY) {
      res.status(403).json({ error: 'Bootstrap setup is disabled when production mode or ADMIN_ACCESS_KEY is active.' });
      return;
    }
    if (getAdminCredentialHash()) {
      res.status(409).json({ error: 'Admin password has already been initialized.' });
      return;
    }
    const password = String(req.body?.password || '').trim();
    if (password.length < 12) {
      res.status(400).json({ error: 'Choose an admin password of at least 12 characters.' });
      return;
    }
    const hash = hashPasswordScrypt(password);
    const stored = setAdminCredentialHash(hash);
    if (!stored) {
      res.status(409).json({ error: 'Admin password has already been initialized.' });
      return;
    }
    const token = createAdminSession();
    res.setHeader('Set-Cookie', buildSessionCookie(req, token, 43200));
    res.json({ ok: true, token, envAuthConfigured: false });
  });

  // Admin Login (rate-limited, fails closed in production when ADMIN_ACCESS_KEY is missing)
  app.post('/api/admin/login', (req, res) => {
    const ip = getClientIp(req);
    const limit = checkRateLimit(loginBuckets, ip, 8, 15 * 60_000);
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSec));
      res.status(429).json({ error: 'Too many login attempts. Please wait 15 minutes.' });
      return;
    }

    if (isProd && !ADMIN_ACCESS_KEY) {
      res.status(503).json({
        error: 'Admin authentication is not configured. Set ADMIN_ACCESS_KEY in .env on the server.',
        misconfigured: true,
      });
      return;
    }

    const providedKey = String(req.body?.accessKey || '');
    let valid = false;

    if (ADMIN_ACCESS_KEY) {
      const provided = Buffer.from(providedKey);
      const expected = Buffer.from(ADMIN_ACCESS_KEY);
      valid = provided.length === expected.length && crypto.timingSafeEqual(provided, expected);
    } else {
      const storedHash = getAdminCredentialHash();
      if (!storedHash) {
        res.status(401).json({
          error: 'No admin password configured yet. Complete initial setup first.',
          setupRequired: true,
        });
        return;
      }
      valid = verifyPasswordScrypt(providedKey, storedHash);
    }

    if (!valid) {
      res.status(401).json({ error: 'Invalid admin credentials.' });
      return;
    }

    const token = createAdminSession();
    res.setHeader('Set-Cookie', buildSessionCookie(req, token, 43200));
    res.json({ ok: true, token, envAuthConfigured: Boolean(ADMIN_ACCESS_KEY) });
  });

  app.post('/api/admin/logout', (req, res) => {
    const { token } = extractAdminToken(req);
    if (token) revokeAdminSession(token);
    res.setHeader('Set-Cookie', buildSessionCookie(req, '', 0));
    res.json({ ok: true });
  });

  // Admin Overview & Live Analytics
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    res.json(getAnalyticsOverview(Boolean(ADMIN_ACCESS_KEY)));
  });

  // Admin Inquiry Management
  app.patch('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
    const status = String(req.body?.status || '') as InquiryStatus;
    const updated = updateInquiryStatus(String(req.params.id), status);
    if (!updated) {
      res.status(404).json({ error: 'Inquiry not found or invalid status.' });
      return;
    }
    res.json({ ok: true, inquiry: updated });
  });

  app.delete('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
    const removed = deleteInquiryRecord(String(req.params.id));
    if (!removed) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/inquiries/export', requireAdmin, (_req, res) => {
    const csv = buildInquiriesCsv();
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="Mayrova-Industries-Leads.csv"');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.status(200).send(`\uFEFF${csv}`);
  });

  // Admin Settings
  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const updated = updateAdminSettings(req.body ?? {});
    res.json({ ok: true, settings: updated });
  });

  // Admin Persistent Studio Config + Legacy localStorage Import
  app.get('/api/admin/studio-config', requireAdmin, (_req, res) => {
    res.json({ ok: true, studioConfig: getStudioConfig() });
  });

  app.put('/api/admin/studio-config', requireAdmin, (req, res) => {
    try {
      const saved = saveStudioConfigToDb(req.body?.studioConfig ?? req.body ?? {});
      res.json({ ok: true, studioConfig: saved });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to save studio config.' });
    }
  });

  app.post('/api/admin/studio-config/import-legacy', requireAdmin, (req, res) => {
    try {
      const raw = req.body?.studioConfig ?? req.body;
      if (!raw || typeof raw !== 'object') {
        res.status(400).json({ error: 'Invalid legacy studio configuration payload.' });
        return;
      }
      const saved = saveStudioConfigToDb(raw);
      res.json({ ok: true, studioConfig: saved });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to import legacy studio config.' });
    }
  });

  // Admin Media Management APIs (list, upload, replace, delete)
  app.get('/api/admin/media', requireAdmin, (req, res) => {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : undefined;
    res.json({ ok: true, assets: listMediaAssets(category) });
  });

  app.post('/api/admin/media', requireAdmin, mediaUpload.single('file'), (req, res) => {
    const category = String(req.body?.category || '').trim() as MediaCategory;
    if (!ALLOWED_MEDIA_CATEGORIES.has(category)) {
      res.status(400).json({ error: 'Invalid media category. Use: 360, angles, models, artwork, textures, references.' });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: 'No file attached.' });
      return;
    }
    try {
      const asset = saveMediaFile({
        category,
        buffer: req.file.buffer,
        originalName: req.file.originalname,
        productId: req.body?.productId ? String(req.body.productId) : undefined,
        slot: req.body?.slot ? String(req.body.slot) : undefined,
      });
      res.status(201).json({ ok: true, asset });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid media upload.' });
    }
  });

  app.put('/api/admin/media/:id', requireAdmin, mediaUpload.single('file'), (req, res) => {
    if (!req.file) {
      res.status(400).json({ error: 'No replacement file attached.' });
      return;
    }
    try {
      const updated = replaceMediaAsset(String(req.params.id), req.file.buffer, req.file.originalname);
      if (!updated) {
        res.status(404).json({ error: 'Media asset not found.' });
        return;
      }
      res.json({ ok: true, asset: updated });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to replace media asset.' });
    }
  });

  app.delete('/api/admin/media/:id', requireAdmin, (req, res) => {
    const deleted = deleteMediaAsset(String(req.params.id));
    if (!deleted) {
      res.status(404).json({ error: 'Media asset not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Admin Custom PDF Document Upload / Revert
  app.post('/api/admin/pdf-upload/:catalogId', requireAdmin, (req, res) => {
    const catalogId = String(req.params.catalogId || '').trim();
    if (!isValidCatalogId(catalogId)) {
      res.status(400).json({ error: 'Invalid catalog identifier.' });
      return;
    }
    const rawDataUrl = String(req.body?.dataUrl || '');
    const rawFilename = String(req.body?.filename || `Mayrova-${catalogId}-Catalog.pdf`);
    if (!rawDataUrl.startsWith('data:application/pdf;base64,')) {
      res.status(400).json({ error: 'Only valid PDF files are accepted.' });
      return;
    }
    const b64 = rawDataUrl.slice('data:application/pdf;base64,'.length);
    const buffer = Buffer.from(b64, 'base64');
    if (buffer.byteLength < 10 || buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
      res.status(400).json({ error: 'Uploaded file is not a valid PDF document.' });
      return;
    }
    if (buffer.byteLength > 15 * 1024 * 1024) {
      res.status(400).json({ error: 'PDF must be 15 MB or smaller.' });
      return;
    }
    const meta = setCustomPdfMeta(catalogId, rawFilename, buffer);
    res.status(201).json({ ok: true, pdf: meta });
  });

  app.delete('/api/admin/pdf-upload/:catalogId', requireAdmin, (req, res) => {
    const catalogId = String(req.params.catalogId || '').trim();
    if (!isValidCatalogId(catalogId)) {
      res.status(400).json({ error: 'Invalid catalog identifier.' });
      return;
    }
    removeCustomPdf(catalogId);
    res.json({ ok: true });
  });

  // Central API 404 handler (never fall through to SPA HTML for unknown /api routes)
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir, { maxAge: '7d', index: false }));
      app.get('*', (_req, res) => {
        res.sendFile(path.resolve(distDir, 'index.html'));
      });
    } else {
      console.warn('[Mayrova] Production dist/ directory not found. Run `npm run build` first.');
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  // Global error handler (Multer limits, bad JSON, unexpected errors)
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err instanceof multer.MulterError) {
      res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ error: err.message });
      return;
    }
    if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
      res.status(400).json({ error: 'Malformed JSON request body.' });
      return;
    }
    console.error('[Mayrova Error]', err);
    res.status(500).json({ error: isProd ? 'Internal server error.' : String(err) });
  });

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mayrova Industries catalog server running on http://0.0.0.0:${PORT} (${isProd ? 'production' : 'development'})`);
  });

  const shutdown = (signal: string) => {
    console.log(`[Mayrova] Received ${signal}. Shutting down gracefully...`);
    server.close(() => {
      closeDatabase();
      process.exit(0);
    });
    setTimeout(() => {
      closeDatabase();
      process.exit(1);
    }, 10_000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  closeDatabase();
  process.exit(1);
});
