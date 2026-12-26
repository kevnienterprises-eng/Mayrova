import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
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
  getAnalyticsOverview,
  getCustomPdfBuffer,
  getPublicSettings,
  recordAnalyticsEvent,
  removeCustomPdf,
  setCustomPdfMeta,
  updateAdminSettings,
  updateInquiryStatus,
} from './server/store';
import type { CatalogId, InquiryStatus } from './src/types/catalog';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Optional server-side admin access key (never hardcoded in frontend or backend)
const ADMIN_ACCESS_KEY = (process.env.ADMIN_ACCESS_KEY || '').trim();
const activeAdminSessions = new Set<string>();

function readCookie(req: express.Request, name: string): string {
  const header = req.headers.cookie || '';
  const parts = header.split(';');
  for (const part of parts) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return '';
}

function isAuthorizedAdmin(req: express.Request): boolean {
  if (!ADMIN_ACCESS_KEY) return true;
  const token = readCookie(req, 'mayrova_admin_session') || String(req.headers['x-admin-token'] || '');
  return Boolean(token && activeAdminSessions.has(token));
}

function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  if (!isAuthorizedAdmin(req)) {
    res.status(401).json({ error: 'Admin authentication required.', authRequired: true });
    return;
  }
  next();
}

function detectCountryHeader(req: express.Request): string {
  const headerVal = String(
    req.headers['cf-ipcountry'] ||
      req.headers['x-vercel-ip-country'] ||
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

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '12mb' }));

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

  // Real-time visitor & click event tracking
  app.post('/api/track/event', (req, res) => {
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
  app.post('/api/inquiries', (req, res) => {
    const record = addInquiryRecord(req.body ?? {});
    res.status(201).json({ ok: true, inquiry: record });
  });

  // Public Design Studio saved design mockup log
  app.post('/api/designs', (req, res) => {
    const design = addSavedDesignRecord(req.body ?? {});
    res.status(201).json({ ok: true, design });
  });

  // Protected Catalog PDF Download (serves custom uploaded PDF if present, else dynamically generated watermarked PDF)
  app.post('/api/catalog-pdf', (req, res) => {
    const rawCatalogId = typeof req.body?.catalogId === 'string' ? req.body.catalogId.trim() : '';
    if (!isValidCatalogId(rawCatalogId)) {
      res.status(400).json({ error: 'Invalid catalog identifier.' });
      return;
    }

    const recipientName = sanitizeRecipientName(req.body?.recipientName);
    const settings = getPublicSettings();

    // Record download metric
    const proxyCountry = detectCountryHeader(req);
    recordAnalyticsEvent({
      type: 'pdf_download',
      sessionId: req.body?.sessionId,
      path: req.body?.path || '#/catalogs',
      label: rawCatalogId,
      country: proxyCountry || req.body?.country || 'Global / Unknown',
    });

    try {
      // Serve uploaded custom PDF when no personalized recipient stamp is requested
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

  // Optional Admin Authentication (only enforced when ADMIN_ACCESS_KEY env var is configured)
  app.post('/api/admin/login', (req, res) => {
    if (!ADMIN_ACCESS_KEY) {
      res.json({ ok: true, envAuthConfigured: false });
      return;
    }
    const provided = Buffer.from(String(req.body?.accessKey || ''));
    const expected = Buffer.from(ADMIN_ACCESS_KEY);
    if (provided.length !== expected.length || !crypto.timingSafeEqual(provided, expected)) {
      res.status(401).json({ error: 'Invalid admin access key.' });
      return;
    }
    const token = crypto.randomBytes(24).toString('hex');
    activeAdminSessions.add(token);
    res.setHeader(
      'Set-Cookie',
      `mayrova_admin_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200`,
    );
    res.json({ ok: true, envAuthConfigured: true });
  });

  app.post('/api/admin/logout', (req, res) => {
    const token = readCookie(req, 'mayrova_admin_session');
    if (token) activeAdminSessions.delete(token);
    res.setHeader('Set-Cookie', 'mayrova_admin_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
    res.json({ ok: true });
  });

  // Admin Overview & Live Analytics
  app.get('/api/admin/overview', (req, res) => {
    if (!isAuthorizedAdmin(req)) {
      res.status(401).json({ authRequired: true, envAuthConfigured: true });
      return;
    }
    res.json(getAnalyticsOverview(Boolean(ADMIN_ACCESS_KEY)));
  });

  // Admin Inquiry Management
  app.patch('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
    const status = String(req.body?.status || '') as InquiryStatus;
    const updated = updateInquiryStatus(req.params.id, status);
    if (!updated) {
      res.status(404).json({ error: 'Inquiry not found or invalid status.' });
      return;
    }
    res.json({ ok: true, inquiry: updated });
  });

  app.delete('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
    const removed = deleteInquiryRecord(req.params.id);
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

  // Admin Settings (Contact, Watermark Security, Trade/Form, Category Controls, Product Catalog)
  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const updated = updateAdminSettings(req.body ?? {});
    res.json({ ok: true, settings: updated });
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
    if (buffer.byteLength > 8 * 1024 * 1024) {
      res.status(400).json({ error: 'PDF must be 8 MB or smaller.' });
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

  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.resolve(distDir, 'index.html'));
      });
    }
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mayrova Industries catalog server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
