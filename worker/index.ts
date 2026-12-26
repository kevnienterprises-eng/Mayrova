import { Hono, type Context } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import type { CatalogId, InquiryStatus } from '../src/types/catalog';
import { buildProtectedCatalogPdf, isValidCatalogId, sanitizeRecipientName } from './pdfBuilder';
import {
  addInquiryInD1,
  addSavedDesignInD1,
  buildInquiriesCsvFromD1,
  createAdminSession,
  deleteCustomPdf,
  deleteInquiryInD1,
  deleteUploadedMedia,
  getAnalyticsOverviewFromD1,
  getSettingsFromD1,
  loadCustomPdf,
  loadUploadedMedia,
  recordEventInD1,
  revokeAdminSession,
  saveCustomPdf,
  saveUploadedMedia,
  timingSafeEqualStr,
  updateInquiryStatusInD1,
  updateSettingsInD1,
  verifyAdminSession,
} from './store';
import type { Env } from './types';

type AppEnv = { Bindings: Env };

const SESSION_COOKIE = 'mayrova_admin_session';

const COUNTRY_NAME_MAP: Record<string, string> = {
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

function detectCountry(req: Request): string {
  const cfCountry = (req as Request & { cf?: { country?: string } }).cf?.country;
  const raw = String(
    cfCountry ||
      req.headers.get('cf-ipcountry') ||
      req.headers.get('x-vercel-ip-country') ||
      '',
  )
    .trim()
    .toUpperCase();
  if (!raw || raw === 'XX' || raw === 'ZZ') return '';
  return COUNTRY_NAME_MAP[raw] || raw;
}

function getAdminAccessKey(env: Env): string {
  return (env.ADMIN_ACCESS_KEY || '').trim();
}

function isSameOriginMutation(c: Context<AppEnv>): boolean {
  const origin = c.req.header('origin');
  if (!origin) return true; // non-CORS same-origin or server-to-server call
  const reqHost = c.req.header('host');
  if (!reqHost) return false;
  try {
    const parsed = new URL(origin);
    return parsed.host === reqHost;
  } catch {
    return false;
  }
}

async function isAuthorizedAdmin(c: Context<AppEnv>): Promise<boolean> {
  const configuredKey = getAdminAccessKey(c.env);
  if (!configuredKey) return true;
  const headerToken = (c.req.header('x-admin-token') || '').trim();
  if (headerToken) {
    return verifyAdminSession(c.env.DB, headerToken);
  }
  const cookieToken = getCookie(c, SESSION_COOKIE) || '';
  if (!cookieToken) return false;
  if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method) && !isSameOriginMutation(c)) {
    return false;
  }
  return verifyAdminSession(c.env.DB, cookieToken);
}

async function readJsonBody(c: Context<AppEnv>): Promise<Record<string, unknown>> {
  try {
    const parsed = await c.req.json();
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function decodeBase64ToBytes(base64: string): Uint8Array | null {
  try {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function hasValidImageMagic(bytes: Uint8Array, contentType: string): boolean {
  if (bytes.byteLength < 12) return false;
  if (contentType === 'image/png') {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    );
  }
  if (contentType === 'image/jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (contentType === 'image/webp') {
    // RIFF....WEBP
    return (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }
  return false;
}

function hasPdfHeader(bytes: Uint8Array): boolean {
  return (
    bytes.byteLength >= 10 &&
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d // -
  );
}

const app = new Hono<AppEnv>();

// Security headers across all Worker responses
app.use('*', async (c, next) => {
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.res.headers.delete('X-Powered-By');
});

// 1. Public read-only storefront configuration
app.get('/api/public-config', async (c) => {
  const settings = await getSettingsFromD1(c.env.DB);
  return c.json({
    contact: settings.contact,
    trade: settings.trade,
    categoryControls: settings.categoryControls,
    productOverrides: settings.productOverrides,
    deletedProductIds: settings.deletedProductIds,
    customPdfs: settings.customPdfs,
  });
});

// 2. Real-time visitor & click event tracking
app.post('/api/track/event', async (c) => {
  const body = await readJsonBody(c);
  const cfCountry = detectCountry(c.req.raw);
  const ok = await recordEventInD1(c.env.DB, {
    type: body.type,
    sessionId: body.sessionId,
    path: body.path,
    label: body.label,
    meta: body.meta,
    country: cfCountry || body.country || 'Global / Unknown',
    inStudio: body.inStudio,
  });
  if (!ok) {
    return c.json({ error: 'Invalid event type.' }, 400);
  }
  return c.json({ ok: true });
});

// 3. Public RFQ submission (Contact Page & Custom Design Studio)
app.post('/api/inquiries', async (c) => {
  const body = await readJsonBody(c);
  const inquiry = await addInquiryInD1(c.env.DB, body);
  return c.json({ ok: true, inquiry }, 201);
});

// 4. Public Design Studio saved design mockup log
app.post('/api/designs', async (c) => {
  const body = await readJsonBody(c);
  const design = await addSavedDesignInD1(c.env.DB, body);
  return c.json({ ok: true, design }, 201);
});

// 5. Protected Catalog PDF Download (custom uploaded PDF or dynamically watermarked PDF)
app.post('/api/catalog-pdf', async (c) => {
  const body = await readJsonBody(c);
  const rawCatalogId = typeof body.catalogId === 'string' ? body.catalogId.trim() : '';
  if (!isValidCatalogId(rawCatalogId)) {
    return c.json({ error: 'Invalid catalog identifier.' }, 400);
  }

  const recipientName = sanitizeRecipientName(body.recipientName);
  const settings = await getSettingsFromD1(c.env.DB);
  const cfCountry = detectCountry(c.req.raw);

  await recordEventInD1(c.env.DB, {
    type: 'pdf_download',
    sessionId: body.sessionId,
    path: body.path || '#/catalogs',
    label: rawCatalogId,
    country: cfCountry || body.country || 'Global / Unknown',
  });

  try {
    if (!recipientName) {
      const custom = await loadCustomPdf(c.env, rawCatalogId as CatalogId);
      if (custom) {
        const safeFilename = custom.filename.replace(/["\r\n]/g, '');
        return new Response(custom.bytes, {
          status: 200,
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="${safeFilename}"`,
            'X-Content-Type-Options': 'nosniff',
            'Cache-Control': 'no-store',
          },
        });
      }
    }

    const origin = new URL(c.req.url).origin;
    const { filename, bytes } = await buildProtectedCatalogPdf(
      c.env,
      origin,
      rawCatalogId,
      recipientName,
      settings.watermark,
      settings.contact,
    );
    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return c.json({ error: 'Unable to generate protected catalog PDF.' }, 500);
  }
});

// 6. Admin Login (D1-persisted hashed session token)
app.post('/api/admin/login', async (c) => {
  const configuredKey = getAdminAccessKey(c.env);
  if (!configuredKey) {
    return c.json({ ok: true, envAuthConfigured: false });
  }
  const body = await readJsonBody(c);
  const provided = typeof body.accessKey === 'string' ? body.accessKey : '';
  const valid = await timingSafeEqualStr(provided, configuredKey);
  if (!valid) {
    return c.json({ error: 'Invalid admin access key.' }, 401);
  }
  const token = await createAdminSession(c.env.DB);
  const isHttps = new URL(c.req.url).protocol === 'https:';
  setCookie(c, SESSION_COOKIE, token, {
    path: '/',
    httpOnly: true,
    sameSite: 'Lax',
    secure: isHttps,
    maxAge: 43200,
  });
  return c.json({ ok: true, envAuthConfigured: true });
});

// 7. Admin Logout
app.post('/api/admin/logout', async (c) => {
  const cookieToken = getCookie(c, SESSION_COOKIE) || '';
  if (cookieToken) {
    await revokeAdminSession(c.env.DB, cookieToken);
  }
  const isHttps = new URL(c.req.url).protocol === 'https:';
  deleteCookie(c, SESSION_COOKIE, {
    path: '/',
    httpOnly: true,
    sameSite: 'Lax',
    secure: isHttps,
  });
  return c.json({ ok: true });
});

// 8. Admin Overview & Live Analytics
app.get('/api/admin/overview', async (c) => {
  const configured = Boolean(getAdminAccessKey(c.env));
  if (!(await isAuthorizedAdmin(c))) {
    return c.json({ authRequired: true, envAuthConfigured: configured }, 401);
  }
  const overview = await getAnalyticsOverviewFromD1(c.env.DB, configured);
  return c.json(overview);
});

// 9. Admin Inquiry Status Update
app.patch('/api/admin/inquiries/:id', async (c) => {
  if (!(await isAuthorizedAdmin(c))) {
    return c.json({ error: 'Admin authentication required.', authRequired: true }, 401);
  }
  const body = await readJsonBody(c);
  const status = String(body.status || '') as InquiryStatus;
  const updated = await updateInquiryStatusInD1(c.env.DB, c.req.param('id'), status);
  if (!updated) {
    return c.json({ error: 'Inquiry not found or invalid status.' }, 404);
  }
  return c.json({ ok: true, inquiry: updated });
});

// 10. Admin Inquiry Delete
app.delete('/api/admin/inquiries/:id', async (c) => {
  if (!(await isAuthorizedAdmin(c))) {
    return c.json({ error: 'Admin authentication required.', authRequired: true }, 401);
  }
  const removed = await deleteInquiryInD1(c.env.DB, c.req.param('id'));
  if (!removed) {
    return c.json({ error: 'Inquiry not found.' }, 404);
  }
  return c.json({ ok: true });
});

// 11. Admin Inquiries CSV Export (formula-injection hardened)
app.get('/api/admin/inquiries/export', async (c) => {
  if (!(await isAuthorizedAdmin(c))) {
    return c.json({ error: 'Admin authentication required.', authRequired: true }, 401);
  }
  const csv = await buildInquiriesCsvFromD1(c.env.DB);
  return new Response(`\uFEFF${csv}`, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="Mayrova-Industries-Leads.csv"',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    },
  });
});

// 12. Admin Settings Update
app.put('/api/admin/settings', async (c) => {
  if (!(await isAuthorizedAdmin(c))) {
    return c.json({ error: 'Admin authentication required.', authRequired: true }, 401);
  }
  const body = await readJsonBody(c);
  const updated = await updateSettingsInD1(c.env.DB, body);
  return c.json({ ok: true, settings: updated });
});

// 13. Admin Custom PDF Upload (R2 up to 8 MB, D1 fallback up to 900 KB)
app.post('/api/admin/pdf-upload/:catalogId', async (c) => {
  if (!(await isAuthorizedAdmin(c))) {
    return c.json({ error: 'Admin authentication required.', authRequired: true }, 401);
  }
  const catalogId = (c.req.param('catalogId') || '').trim();
  if (!isValidCatalogId(catalogId)) {
    return c.json({ error: 'Invalid catalog identifier.' }, 400);
  }
  const body = await readJsonBody(c);
  const rawDataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : '';
  const rawFilename =
    typeof body.filename === 'string' && body.filename.trim()
      ? body.filename.trim()
      : `Mayrova-${catalogId}-Catalog.pdf`;

  const prefix = 'data:application/pdf;base64,';
  if (!rawDataUrl.startsWith(prefix)) {
    return c.json({ error: 'Only valid PDF files are accepted.' }, 400);
  }
  const bytes = decodeBase64ToBytes(rawDataUrl.slice(prefix.length));
  if (!bytes || !hasPdfHeader(bytes)) {
    return c.json({ error: 'Uploaded file is not a valid PDF document.' }, 400);
  }
  if (bytes.byteLength > 8 * 1024 * 1024) {
    return c.json({ error: 'PDF must be 8 MB or smaller.' }, 400);
  }

  try {
    const pdf = await saveCustomPdf(c.env, catalogId, rawFilename, bytes);
    return c.json({ ok: true, pdf }, 201);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'PDF upload failed.';
    return c.json({ error: msg }, 413);
  }
});

// 14. Admin Custom PDF Revert / Delete
app.delete('/api/admin/pdf-upload/:catalogId', async (c) => {
  if (!(await isAuthorizedAdmin(c))) {
    return c.json({ error: 'Admin authentication required.', authRequired: true }, 401);
  }
  const catalogId = (c.req.param('catalogId') || '').trim();
  if (!isValidCatalogId(catalogId)) {
    return c.json({ error: 'Invalid catalog identifier.' }, 400);
  }
  await deleteCustomPdf(c.env, catalogId);
  return c.json({ ok: true });
});

// 15. Admin Media Upload (R2 up to 6 MB, D1 fallback up to 900 KB)
app.post('/api/admin/media-upload', async (c) => {
  if (!(await isAuthorizedAdmin(c))) {
    return c.json({ error: 'Admin authentication required.', authRequired: true }, 401);
  }
  const body = await readJsonBody(c);
  const rawDataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : '';
  const rawFilename = typeof body.filename === 'string' ? body.filename.trim() : 'media';

  const match = rawDataUrl.match(/^data:(image\/(png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    return c.json({ error: 'Only PNG, JPEG, or WebP images are accepted.' }, 400);
  }
  const contentType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  const bytes = decodeBase64ToBytes(match[3]);
  if (!bytes || !hasValidImageMagic(bytes, contentType)) {
    return c.json({ error: 'Uploaded file header does not match image format.' }, 400);
  }
  if (bytes.byteLength > 6 * 1024 * 1024) {
    return c.json({ error: 'Image must be 6 MB or smaller.' }, 400);
  }

  try {
    const uploaded = await saveUploadedMedia(c.env, rawFilename, contentType, bytes);
    return c.json({ ok: true, ...uploaded }, 201);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Media upload failed.';
    return c.json({ error: msg }, 413);
  }
});

// 16. Public Media Stream (serves uploaded images from R2 or D1 fallback)
app.get('/api/media/:key', async (c) => {
  const key = c.req.param('key') || '';
  const media = await loadUploadedMedia(c.env, key);
  if (!media) {
    return c.json({ error: 'Media not found.' }, 404);
  }
  return new Response(media.bytes, {
    status: 200,
    headers: {
      'Content-Type': media.contentType,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
});

// 17. Admin Media Delete
app.delete('/api/admin/media/:key', async (c) => {
  if (!(await isAuthorizedAdmin(c))) {
    return c.json({ error: 'Admin authentication required.', authRequired: true }, 401);
  }
  const key = c.req.param('key') || '';
  const deleted = await deleteUploadedMedia(c.env, key);
  if (!deleted) {
    return c.json({ error: 'Media not found.' }, 404);
  }
  return c.json({ ok: true });
});

// Fallback for unknown API routes
app.all('/api/*', (c) => c.json({ error: 'API route not found.' }, 404));

// Delegate all non-API requests to Cloudflare Workers Static Assets (SPA routing handled by assets config)
app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw));

export default {
  fetch: app.fetch,
} satisfies ExportedHandler<Env>;
