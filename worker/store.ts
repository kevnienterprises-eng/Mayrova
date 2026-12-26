import { CATEGORIES, DEFAULT_CONTACT_CONFIG } from '../src/data/catalogData';
import type {
  AdminManagedSettings,
  AnalyticsEventType,
  AnalyticsOverviewResponse,
  CustomPdfMeta,
} from '../src/types/admin';
import { DEFAULT_TRADE_SETTINGS, DEFAULT_WATERMARK_SETTINGS } from '../src/types/admin';
import type { CatalogId, CatalogProduct, InquiryRecord, InquiryStatus } from '../src/types/catalog';
import type { SavedDesignRecord } from '../src/types/studio';
import type { Env } from './types';

const VALID_EVENT_TYPES = new Set<AnalyticsEventType>([
  'pageview',
  'heartbeat',
  'click_whatsapp',
  'click_alibaba',
  'click_email',
  'pdf_download',
  'studio_session',
  'studio_design_created',
  'studio_product_select',
  'studio_fabric_select',
  'studio_color_select',
]);

function randomHex(byteCount: number): string {
  const bytes = new Uint8Array(byteCount);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function timingSafeEqualStr(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const ha = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(a)));
  const hb = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(b)));
  let diff = a.length === b.length ? 0 : 1;
  for (let i = 0; i < ha.length; i += 1) {
    diff |= ha[i] ^ hb[i];
  }
  return diff === 0;
}

function cleanText(raw: unknown, maxLen = 160): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function resolveSafePreview(raw: unknown, maxLen = 1_500_000): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/api/media/') && /^\/api\/media\/[a-zA-Z0-9._-]+$/.test(trimmed)) {
    return trimmed;
  }
  if (
    /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed) &&
    trimmed.length <= maxLen
  ) {
    return trimmed;
  }
  return undefined;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function defaultSettings(): AdminManagedSettings {
  return {
    contact: { ...DEFAULT_CONTACT_CONFIG },
    watermark: { ...DEFAULT_WATERMARK_SETTINGS },
    trade: { ...DEFAULT_TRADE_SETTINGS },
    categoryControls: CATEGORIES.map((c, idx) => ({
      slug: c.slug,
      enabled: true,
      sortOrder: idx,
    })),
    productOverrides: [],
    deletedProductIds: [],
    customPdfs: {},
  };
}

function mergeCategoryControls(raw?: AdminManagedSettings['categoryControls']) {
  const existing = Array.isArray(raw) ? raw : [];
  const seen = new Set(existing.map((c) => c.slug));
  const merged = [...existing];
  CATEGORIES.forEach((cat, idx) => {
    if (!seen.has(cat.slug)) {
      merged.push({ slug: cat.slug, enabled: true, sortOrder: idx + 100 });
    }
  });
  merged.sort((a, b) => a.sortOrder - b.sortOrder);
  return merged.map((c, idx) => ({ slug: c.slug, enabled: Boolean(c.enabled), sortOrder: idx }));
}

export async function getSettingsFromD1(db: D1Database): Promise<AdminManagedSettings> {
  const defaults = defaultSettings();

  const [settingRows, productRows, pdfRows] = await Promise.all([
    db.prepare('SELECT key, value_json FROM settings').all<{ key: string; value_json: string }>(),
    db.prepare('SELECT id, data_json, is_deleted FROM products ORDER BY updated_at_ms DESC').all<{
      id: string;
      data_json: string;
      is_deleted: number;
    }>(),
    db
      .prepare('SELECT catalog_id, filename, uploaded_at, size_bytes FROM custom_pdfs')
      .all<{ catalog_id: string; filename: string; uploaded_at: string; size_bytes: number }>(),
  ]);

  const map = new Map<string, string>();
  for (const row of settingRows.results ?? []) {
    map.set(row.key, row.value_json);
  }

  const safeParse = <T>(raw: string | undefined, fallback: T): T => {
    if (!raw) return fallback;
    try {
      return { ...fallback, ...(JSON.parse(raw) as Partial<T>) };
    } catch {
      return fallback;
    }
  };

  let rawCatControls: AdminManagedSettings['categoryControls'] | undefined;
  try {
    const rawCat = map.get('category_controls');
    if (rawCat) rawCatControls = JSON.parse(rawCat);
  } catch {
    rawCatControls = undefined;
  }

  const productOverrides: CatalogProduct[] = [];
  const deletedProductIds: string[] = [];
  for (const row of productRows.results ?? []) {
    if (row.is_deleted === 1) {
      deletedProductIds.push(row.id);
    } else {
      try {
        productOverrides.push(JSON.parse(row.data_json) as CatalogProduct);
      } catch {
        // skip corrupted row
      }
    }
  }

  const customPdfs: Record<string, CustomPdfMeta> = {};
  for (const row of pdfRows.results ?? []) {
    customPdfs[row.catalog_id] = {
      catalogId: row.catalog_id as CatalogId,
      filename: row.filename,
      uploadedAt: row.uploaded_at,
      sizeBytes: row.size_bytes,
    };
  }

  return {
    contact: safeParse(map.get('contact'), defaults.contact),
    watermark: safeParse(map.get('watermark'), defaults.watermark),
    trade: safeParse(map.get('trade'), defaults.trade),
    categoryControls: mergeCategoryControls(rawCatControls),
    productOverrides,
    deletedProductIds,
    customPdfs,
  };
}

export async function updateSettingsInD1(
  db: D1Database,
  partial: Partial<AdminManagedSettings>,
): Promise<AdminManagedSettings> {
  const current = await getSettingsFromD1(db);
  const now = Date.now();
  const statements: D1PreparedStatement[] = [];

  if (partial.contact) {
    const contact = {
      whatsappLink: cleanText(partial.contact.whatsappLink, 240) || current.contact.whatsappLink,
      emailAddress: cleanText(partial.contact.emailAddress, 160) || current.contact.emailAddress,
      alibabaUrl: cleanText(partial.contact.alibabaUrl, 300) || current.contact.alibabaUrl,
      websiteUrl: cleanText(partial.contact.websiteUrl, 240),
      phoneDisplay: cleanText(partial.contact.phoneDisplay, 60) || current.contact.phoneDisplay,
    };
    statements.push(
      db
        .prepare(
          'INSERT INTO settings (key, value_json, updated_at_ms) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at_ms = excluded.updated_at_ms',
        )
        .bind('contact', JSON.stringify(contact), now),
    );
  }

  if (partial.watermark) {
    const wm = {
      enabled: Boolean(partial.watermark.enabled),
      primaryText: cleanText(partial.watermark.primaryText, 80) || 'MAYROVA INDUSTRIES',
      secondaryText: cleanText(partial.watermark.secondaryText, 120),
      opacity: Math.max(0.03, Math.min(0.35, Number(partial.watermark.opacity) || 0.085)),
      angle: Math.max(0, Math.min(60, Number(partial.watermark.angle) || 34)),
      fontSize: Math.max(14, Math.min(40, Number(partial.watermark.fontSize) || 26)),
      repeatPattern: ['diagonal-grid', 'triple-row', 'center-single'].includes(
        String(partial.watermark.repeatPattern),
      )
        ? partial.watermark.repeatPattern
        : 'triple-row',
      footerText: cleanText(partial.watermark.footerText, 180) || current.watermark.footerText,
      disableTextCopy: Boolean(partial.watermark.disableTextCopy),
      disableContentExtraction: Boolean(partial.watermark.disableContentExtraction),
      applyOwnerPassword: Boolean(partial.watermark.applyOwnerPassword),
    };
    statements.push(
      db
        .prepare(
          'INSERT INTO settings (key, value_json, updated_at_ms) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at_ms = excluded.updated_at_ms',
        )
        .bind('watermark', JSON.stringify(wm), now),
    );
  }

  if (partial.trade) {
    const trade = {
      requireCompanyName: Boolean(partial.trade.requireCompanyName),
      requireWhatsappNumber: Boolean(partial.trade.requireWhatsappNumber),
      requireDestinationCountry: Boolean(partial.trade.requireDestinationCountry),
      enableReferenceUploads: Boolean(partial.trade.enableReferenceUploads),
      inquiryRoutingNote: cleanText(partial.trade.inquiryRoutingNote, 280),
      shippingSummary: cleanText(partial.trade.shippingSummary, 400),
      ddpAvailabilityText: cleanText(partial.trade.ddpAvailabilityText, 400),
    };
    statements.push(
      db
        .prepare(
          'INSERT INTO settings (key, value_json, updated_at_ms) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at_ms = excluded.updated_at_ms',
        )
        .bind('trade', JSON.stringify(trade), now),
    );
  }

  if (Array.isArray(partial.categoryControls)) {
    const controls = partial.categoryControls.map((c, idx) => ({
      slug: c.slug,
      enabled: Boolean(c.enabled),
      sortOrder: idx,
    }));
    statements.push(
      db
        .prepare(
          'INSERT INTO settings (key, value_json, updated_at_ms) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at_ms = excluded.updated_at_ms',
        )
        .bind('category_controls', JSON.stringify(controls), now),
    );
  }

  if (Array.isArray(partial.productOverrides)) {
    for (const p of partial.productOverrides) {
      if (!p || typeof p.id !== 'string' || !p.id.trim()) continue;
      statements.push(
        db
          .prepare(
            'INSERT INTO products (id, code, name, category_slug, data_json, is_deleted, updated_at_ms) VALUES (?, ?, ?, ?, ?, 0, ?) ON CONFLICT(id) DO UPDATE SET code = excluded.code, name = excluded.name, category_slug = excluded.category_slug, data_json = excluded.data_json, is_deleted = 0, updated_at_ms = excluded.updated_at_ms',
          )
          .bind(
            cleanText(p.id, 100),
            cleanText(p.code, 40),
            cleanText(p.name, 140),
            cleanText(p.categorySlug, 60),
            JSON.stringify(p),
            now,
          ),
      );
    }
  }

  if (Array.isArray(partial.deletedProductIds)) {
    const desiredDeleted = new Set(
      partial.deletedProductIds.map((id) => cleanText(id, 100)).filter(Boolean),
    );
    // Mark newly deleted items
    for (const delId of desiredDeleted) {
      statements.push(
        db
          .prepare(
            'INSERT INTO products (id, code, name, category_slug, data_json, is_deleted, updated_at_ms) VALUES (?, ?, ?, ?, ?, 1, ?) ON CONFLICT(id) DO UPDATE SET is_deleted = 1, updated_at_ms = excluded.updated_at_ms',
          )
          .bind(delId, '', '', '', '{}', now),
      );
    }
    // Un-delete if caller removed it from deletedProductIds and it wasn't explicitly overridden
    for (const prevDel of current.deletedProductIds) {
      if (!desiredDeleted.has(prevDel)) {
        statements.push(
          db.prepare('DELETE FROM products WHERE id = ? AND is_deleted = 1').bind(prevDel),
        );
      }
    }
  }

  if (statements.length > 0) {
    await db.batch(statements);
  }

  return getSettingsFromD1(db);
}

export async function recordEventInD1(
  db: D1Database,
  input: {
    type?: unknown;
    sessionId?: unknown;
    path?: unknown;
    label?: unknown;
    meta?: unknown;
    country?: unknown;
    inStudio?: unknown;
  },
): Promise<boolean> {
  const type = String(input.type ?? '') as AnalyticsEventType;
  if (!VALID_EVENT_TYPES.has(type)) return false;

  const now = Date.now();
  const sessionId = cleanText(input.sessionId, 64) || `anon-${randomHex(6)}`;
  const eventPath = cleanText(input.path, 140) || '/';
  const label = cleanText(input.label, 120) || null;
  const meta = cleanText(input.meta, 120) || null;
  const country = cleanText(input.country, 64) || 'Global / Unknown';
  const inStudio =
    Boolean(input.inStudio) ||
    eventPath.startsWith('#/studio') ||
    eventPath.startsWith('/studio') ||
    type.startsWith('studio_');

  const stmts: D1PreparedStatement[] = [
    db
      .prepare(
        `INSERT INTO visitor_sessions (session_id, first_seen_ms, last_seen_ms, last_path, country, in_studio)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(session_id) DO UPDATE SET
           last_seen_ms = excluded.last_seen_ms,
           last_path = excluded.last_path,
           country = CASE WHEN visitor_sessions.country = 'Global / Unknown' OR visitor_sessions.country = 'Unknown' THEN excluded.country ELSE visitor_sessions.country END,
           in_studio = CASE WHEN excluded.in_studio = 1 THEN 1 WHEN (? - visitor_sessions.last_seen_ms) < 120000 THEN visitor_sessions.in_studio ELSE 0 END`,
      )
      .bind(sessionId, now, now, eventPath, country, inStudio ? 1 : 0, now),
  ];

  if (type !== 'heartbeat') {
    stmts.push(
      db
        .prepare(
          'INSERT INTO analytics_events (id, type, session_id, path, label, meta, country, timestamp, epoch_ms) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(
          `evt-${now}-${randomHex(3)}`,
          type,
          sessionId,
          eventPath,
          label,
          meta,
          country,
          new Date(now).toISOString(),
          now,
        ),
    );
  }

  await db.batch(stmts);
  return true;
}

export async function addInquiryInD1(
  db: D1Database,
  raw: Partial<InquiryRecord>,
): Promise<InquiryRecord> {
  const now = Date.now();
  const record: InquiryRecord = {
    id: cleanText(raw.id, 40) || `RFQ-${String(now).slice(-6)}`,
    submittedAt: cleanText(raw.submittedAt, 80) || new Date(now).toLocaleString(),
    customerName: cleanText(raw.customerName, 120),
    companyName: cleanText(raw.companyName, 120),
    email: cleanText(raw.email, 160),
    whatsappNumber: cleanText(raw.whatsappNumber, 40) || undefined,
    category: cleanText(raw.category, 80),
    productDescription: cleanText(raw.productDescription, 500),
    quantity: cleanText(raw.quantity, 80),
    destinationCountry: cleanText(raw.destinationCountry, 80),
    customizationRequirements: cleanText(raw.customizationRequirements, 1200),
    referenceImageNames: Array.isArray(raw.referenceImageNames)
      ? raw.referenceImageNames.map((n) => cleanText(n, 100)).filter(Boolean).slice(0, 10)
      : [],
    designRefId: cleanText(raw.designRefId, 60) || undefined,
    previewDataUrl: resolveSafePreview(raw.previewDataUrl, 900_000),
    status: 'New',
    source: raw.source === 'design-studio' ? 'design-studio' : 'contact-form',
    sizeBreakdown: cleanText(raw.sizeBreakdown, 300) || undefined,
    selectedFabric: cleanText(raw.selectedFabric, 120) || undefined,
    gsm: cleanText(raw.gsm, 40) || undefined,
    color: cleanText(raw.color, 80) || undefined,
    logoPlacement: cleanText(raw.logoPlacement, 80) || undefined,
    brandingMethod: cleanText(raw.brandingMethod, 80) || undefined,
  };

  await db
    .prepare(
      `INSERT INTO inquiries
        (id, submitted_at, status, source, customer_name, company_name, email, whatsapp_number, category, product_description, quantity, destination_country, design_ref_id, data_json, created_at_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET data_json = excluded.data_json, status = excluded.status`,
    )
    .bind(
      record.id,
      record.submittedAt,
      record.status ?? 'New',
      record.source ?? 'contact-form',
      record.customerName,
      record.companyName,
      record.email,
      record.whatsappNumber ?? null,
      record.category,
      record.productDescription,
      record.quantity,
      record.destinationCountry,
      record.designRefId ?? null,
      JSON.stringify(record),
      now,
    )
    .run();

  return record;
}

export async function updateInquiryStatusInD1(
  db: D1Database,
  id: string,
  status: InquiryStatus,
): Promise<InquiryRecord | null> {
  const allowed: InquiryStatus[] = ['New', 'In Review', 'Quoted', 'Contacted'];
  if (!allowed.includes(status)) return null;
  const row = await db
    .prepare('SELECT data_json FROM inquiries WHERE id = ?')
    .bind(id)
    .first<{ data_json: string }>();
  if (!row) return null;
  const rec = JSON.parse(row.data_json) as InquiryRecord;
  rec.status = status;
  await db
    .prepare('UPDATE inquiries SET status = ?, data_json = ? WHERE id = ?')
    .bind(status, JSON.stringify(rec), id)
    .run();
  return rec;
}

export async function deleteInquiryInD1(db: D1Database, id: string): Promise<boolean> {
  const res = await db.prepare('DELETE FROM inquiries WHERE id = ?').bind(id).run();
  return (res.meta?.changes ?? 0) > 0;
}

function sanitizePanels(raw: unknown): SavedDesignRecord['panels'] {
  if (!raw || typeof raw !== 'object') return undefined;
  const src = raw as Record<string, unknown>;
  const keys = ['body', 'sleeves', 'collar', 'cuffs', 'waistband', 'sidePanels', 'piping', 'stitching'] as const;
  const out: Record<string, string> = {};
  let hasAny = false;
  for (const k of keys) {
    const val = src[k];
    if (typeof val === 'string' && /^#[0-9A-Fa-f]{6}$/.test(val)) {
      out[k] = val;
      hasAny = true;
    }
  }
  return hasAny ? (out as SavedDesignRecord['panels']) : undefined;
}

export async function addSavedDesignInD1(
  db: D1Database,
  raw: Partial<SavedDesignRecord>,
): Promise<SavedDesignRecord> {
  const now = Date.now();
  const design: SavedDesignRecord = {
    referenceId: cleanText(raw.referenceId, 60) || `MYR-${now}`,
    savedAt: cleanText(raw.savedAt, 80) || new Date(now).toLocaleString(),
    categorySlug: (raw.categorySlug as SavedDesignRecord['categorySlug']) || 'gym-fitness-wear',
    categoryName: cleanText(raw.categoryName, 80),
    subCategoryName: cleanText(raw.subCategoryName, 120) || undefined,
    productId: cleanText(raw.productId, 80),
    productName: cleanText(raw.productName, 120),
    fabricId: cleanText(raw.fabricId, 80),
    fabricName: cleanText(raw.fabricName, 120),
    fabricComposition: cleanText(raw.fabricComposition, 140),
    gsm: Number.isFinite(Number(raw.gsm)) ? Number(raw.gsm) : 200,
    patternId: cleanText(raw.patternId, 40) as SavedDesignRecord['patternId'] || undefined,
    patternName: cleanText(raw.patternName, 80) || undefined,
    bodyColorName: cleanText(raw.bodyColorName, 60),
    bodyColorHex: /^#[0-9A-Fa-f]{6}$/.test(String(raw.bodyColorHex ?? ''))
      ? String(raw.bodyColorHex)
      : '#141414',
    accentColorName: cleanText(raw.accentColorName, 60),
    accentColorHex: /^#[0-9A-Fa-f]{6}$/.test(String(raw.accentColorHex ?? ''))
      ? String(raw.accentColorHex)
      : '#141414',
    panels: sanitizePanels(raw.panels),
    logoPlacementLabel: cleanText(raw.logoPlacementLabel, 80),
    brandingMethodName: cleanText(raw.brandingMethodName, 80),
    logoFileName: cleanText(raw.logoFileName, 120) || undefined,
    previewDataUrl: resolveSafePreview(raw.previewDataUrl, 900_000),
  };

  await db
    .prepare(
      `INSERT INTO saved_designs
        (reference_id, category_slug, product_name, fabric_name, body_color_name, body_color_hex, data_json, created_at_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(reference_id) DO UPDATE SET data_json = excluded.data_json`,
    )
    .bind(
      design.referenceId,
      design.categorySlug,
      design.productName,
      design.fabricName,
      design.bodyColorName,
      design.bodyColorHex,
      JSON.stringify(design),
      now,
    )
    .run();

  return design;
}

export async function createAdminSession(db: D1Database): Promise<string> {
  const rawToken = randomHex(24);
  const hash = await sha256Hex(rawToken);
  const now = Date.now();
  const expiresAt = now + 12 * 60 * 60 * 1000;
  await db
    .prepare('DELETE FROM admin_sessions WHERE expires_at_ms < ?')
    .bind(now)
    .run();
  await db
    .prepare('INSERT INTO admin_sessions (token_hash, created_at_ms, expires_at_ms) VALUES (?, ?, ?)')
    .bind(hash, now, expiresAt)
    .run();
  return rawToken;
}

export async function verifyAdminSession(db: D1Database, rawToken: string): Promise<boolean> {
  if (!rawToken) return false;
  const hash = await sha256Hex(rawToken);
  const row = await db
    .prepare('SELECT expires_at_ms FROM admin_sessions WHERE token_hash = ?')
    .bind(hash)
    .first<{ expires_at_ms: number }>();
  if (!row) return false;
  return row.expires_at_ms > Date.now();
}

export async function revokeAdminSession(db: D1Database, rawToken: string): Promise<void> {
  if (!rawToken) return;
  const hash = await sha256Hex(rawToken);
  await db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').bind(hash).run();
}

export async function saveCustomPdf(
  env: Env,
  catalogId: CatalogId,
  filename: string,
  bytes: Uint8Array,
): Promise<CustomPdfMeta> {
  const safeName = cleanText(filename, 140) || `Mayrova-${catalogId}-Catalog.pdf`;
  const uploadedAt = new Date().toLocaleString();

  if (env.R2_BUCKET) {
    const r2Key = `pdfs/${catalogId}.pdf`;
    await env.R2_BUCKET.put(r2Key, bytes, {
      httpMetadata: {
        contentType: 'application/pdf',
        contentDisposition: `attachment; filename="${safeName.replace(/["\r\n]/g, '')}"`,
      },
    });
    await env.DB.prepare(
      `INSERT INTO custom_pdfs (catalog_id, filename, uploaded_at, size_bytes, storage_backend, r2_key, data_base64)
       VALUES (?, ?, ?, ?, 'r2', ?, NULL)
       ON CONFLICT(catalog_id) DO UPDATE SET filename = excluded.filename, uploaded_at = excluded.uploaded_at, size_bytes = excluded.size_bytes, storage_backend = 'r2', r2_key = excluded.r2_key, data_base64 = NULL`,
    )
      .bind(catalogId, safeName, uploadedAt, bytes.byteLength, r2Key)
      .run();
  } else {
    // D1 row limit safe cap (~1.2 MB base64 fallback when R2 is not bound)
    if (bytes.byteLength > 900_000) {
      throw new Error('PDF exceeds 900 KB D1 fallback limit. Bind Cloudflare R2_BUCKET for PDFs up to 8 MB.');
    }
    const b64 = bytesToBase64(bytes);
    await env.DB.prepare(
      `INSERT INTO custom_pdfs (catalog_id, filename, uploaded_at, size_bytes, storage_backend, r2_key, data_base64)
       VALUES (?, ?, ?, ?, 'd1', NULL, ?)
       ON CONFLICT(catalog_id) DO UPDATE SET filename = excluded.filename, uploaded_at = excluded.uploaded_at, size_bytes = excluded.size_bytes, storage_backend = 'd1', r2_key = NULL, data_base64 = excluded.data_base64`,
    )
      .bind(catalogId, safeName, uploadedAt, bytes.byteLength, b64)
      .run();
  }

  return { catalogId, filename: safeName, uploadedAt, sizeBytes: bytes.byteLength };
}

export async function loadCustomPdf(
  env: Env,
  catalogId: CatalogId,
): Promise<{ filename: string; bytes: Uint8Array } | null> {
  const row = await env.DB.prepare(
    'SELECT filename, storage_backend, r2_key, data_base64 FROM custom_pdfs WHERE catalog_id = ?',
  )
    .bind(catalogId)
    .first<{
      filename: string;
      storage_backend: string;
      r2_key: string | null;
      data_base64: string | null;
    }>();
  if (!row) return null;

  if (row.storage_backend === 'r2' && row.r2_key && env.R2_BUCKET) {
    const obj = await env.R2_BUCKET.get(row.r2_key);
    if (!obj) return null;
    return { filename: row.filename, bytes: new Uint8Array(await obj.arrayBuffer()) };
  }
  if (row.data_base64) {
    return { filename: row.filename, bytes: base64ToBytes(row.data_base64) };
  }
  return null;
}

export async function deleteCustomPdf(env: Env, catalogId: CatalogId): Promise<void> {
  const row = await env.DB.prepare('SELECT r2_key FROM custom_pdfs WHERE catalog_id = ?')
    .bind(catalogId)
    .first<{ r2_key: string | null }>();
  if (row?.r2_key && env.R2_BUCKET) {
    await env.R2_BUCKET.delete(row.r2_key);
  }
  await env.DB.prepare('DELETE FROM custom_pdfs WHERE catalog_id = ?').bind(catalogId).run();
}

export async function saveUploadedMedia(
  env: Env,
  filename: string,
  contentType: string,
  bytes: Uint8Array,
): Promise<{ key: string; url: string; storage: 'r2' | 'd1' }> {
  const ext =
    contentType === 'image/png'
      ? 'png'
      : contentType === 'image/webp'
        ? 'webp'
        : 'jpg';
  const key = `${Date.now().toString(36)}-${randomHex(6)}.${ext}`;
  const safeName = cleanText(filename, 140) || `media.${ext}`;
  const now = Date.now();

  if (env.R2_BUCKET) {
    const r2Key = `media/${key}`;
    await env.R2_BUCKET.put(r2Key, bytes, { httpMetadata: { contentType } });
    await env.DB.prepare(
      'INSERT INTO uploaded_media (key, filename, content_type, size_bytes, storage_backend, r2_key, data_base64, created_at_ms) VALUES (?, ?, ?, ?, ?, ?, NULL, ?)',
    )
      .bind(key, safeName, contentType, bytes.byteLength, 'r2', r2Key, now)
      .run();
    return { key, url: `/api/media/${key}`, storage: 'r2' };
  }

  if (bytes.byteLength > 900_000) {
    throw new Error('Image exceeds 900 KB D1 fallback limit. Bind Cloudflare R2_BUCKET for larger uploads.');
  }
  const b64 = bytesToBase64(bytes);
  await env.DB.prepare(
    'INSERT INTO uploaded_media (key, filename, content_type, size_bytes, storage_backend, r2_key, data_base64, created_at_ms) VALUES (?, ?, ?, ?, ?, NULL, ?, ?)',
  )
    .bind(key, safeName, contentType, bytes.byteLength, 'd1', b64, now)
    .run();
  return { key, url: `/api/media/${key}`, storage: 'd1' };
}

export async function loadUploadedMedia(
  env: Env,
  key: string,
): Promise<{ contentType: string; bytes: Uint8Array } | null> {
  if (!/^[a-zA-Z0-9._-]+$/.test(key)) return null;
  const row = await env.DB.prepare(
    'SELECT content_type, storage_backend, r2_key, data_base64 FROM uploaded_media WHERE key = ?',
  )
    .bind(key)
    .first<{
      content_type: string;
      storage_backend: string;
      r2_key: string | null;
      data_base64: string | null;
    }>();
  if (!row) return null;

  if (row.storage_backend === 'r2' && row.r2_key && env.R2_BUCKET) {
    const obj = await env.R2_BUCKET.get(row.r2_key);
    if (!obj) return null;
    return { contentType: row.content_type, bytes: new Uint8Array(await obj.arrayBuffer()) };
  }
  if (row.data_base64) {
    return { contentType: row.content_type, bytes: base64ToBytes(row.data_base64) };
  }
  return null;
}

export async function deleteUploadedMedia(env: Env, key: string): Promise<boolean> {
  if (!/^[a-zA-Z0-9._-]+$/.test(key)) return false;
  const row = await env.DB.prepare('SELECT r2_key FROM uploaded_media WHERE key = ?')
    .bind(key)
    .first<{ r2_key: string | null }>();
  if (!row) return false;
  if (row.r2_key && env.R2_BUCKET) {
    await env.R2_BUCKET.delete(row.r2_key);
  }
  await env.DB.prepare('DELETE FROM uploaded_media WHERE key = ?').bind(key).run();
  return true;
}

export async function getAnalyticsOverviewFromD1(
  db: D1Database,
  envAuthConfigured: boolean,
): Promise<AnalyticsOverviewResponse> {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const [sessionsRes, eventsRes, inquiriesRes, designsRes, settings] = await Promise.all([
    db
      .prepare('SELECT first_seen_ms, last_seen_ms, country, in_studio FROM visitor_sessions ORDER BY last_seen_ms DESC LIMIT 2000')
      .all<{ first_seen_ms: number; last_seen_ms: number; country: string; in_studio: number }>(),
    db
      .prepare('SELECT id, type, session_id, path, label, meta, country, timestamp, epoch_ms FROM analytics_events ORDER BY epoch_ms DESC LIMIT 5000')
      .all<{
        id: string;
        type: AnalyticsEventType;
        session_id: string;
        path: string;
        label: string | null;
        meta: string | null;
        country: string;
        timestamp: string;
        epoch_ms: number;
      }>(),
    db
      .prepare('SELECT data_json FROM inquiries ORDER BY created_at_ms DESC LIMIT 500')
      .all<{ data_json: string }>(),
    db
      .prepare('SELECT data_json FROM saved_designs ORDER BY created_at_ms DESC LIMIT 300')
      .all<{ data_json: string }>(),
    getSettingsFromD1(db),
  ]);

  const sessions = sessionsRes.results ?? [];
  const events = eventsRes.results ?? [];
  const inquiries = (inquiriesRes.results ?? []).flatMap((r) => {
    try {
      return [JSON.parse(r.data_json) as InquiryRecord];
    } catch {
      return [];
    }
  });
  const savedDesigns = (designsRes.results ?? []).flatMap((r) => {
    try {
      return [JSON.parse(r.data_json) as SavedDesignRecord];
    } catch {
      return [];
    }
  });

  const dailyVisitors = sessions.filter((s) => now - s.last_seen_ms <= dayMs).length;
  const weeklyVisitors = sessions.filter((s) => now - s.last_seen_ms <= 7 * dayMs).length;
  const monthlyVisitors = sessions.filter((s) => now - s.last_seen_ms <= 30 * dayMs).length;
  const allTimeVisitors = sessions.length;
  const activeLiveVisitors = sessions.filter((s) => now - s.last_seen_ms <= 120_000).length;
  const activeStudioSessions = sessions.filter(
    (s) => s.in_studio === 1 && now - s.last_seen_ms <= 120_000,
  ).length;

  const avgSessionDurationSec =
    sessions.length > 0
      ? Math.round(
          sessions.reduce((sum, s) => sum + Math.max(5, (s.last_seen_ms - s.first_seen_ms) / 1000), 0) /
            sessions.length,
        )
      : 0;

  const pageViews = events.filter((e) => e.type === 'pageview');
  const whatsappClicks = events.filter((e) => e.type === 'click_whatsapp').length;
  const alibabaClicks = events.filter((e) => e.type === 'click_alibaba').length;
  const emailClicks = events.filter((e) => e.type === 'click_email').length;
  const pdfDownloads = events.filter((e) => e.type === 'pdf_download');
  const studioDesignsCreated = events.filter((e) => e.type === 'studio_design_created').length;

  const denom = Math.max(1, pageViews.length);
  const toPct = (n: number) => (pageViews.length === 0 ? 0 : Number(((n / denom) * 100).toFixed(1)));

  const trendMap = new Map<string, { visitors: Set<string>; pageViews: number }>();
  for (let i = 6; i >= 0; i -= 1) {
    const key = new Date(now - i * dayMs).toISOString().slice(5, 10);
    trendMap.set(key, { visitors: new Set(), pageViews: 0 });
  }
  events.forEach((ev) => {
    const key = new Date(ev.epoch_ms).toISOString().slice(5, 10);
    const bucket = trendMap.get(key);
    if (!bucket) return;
    bucket.visitors.add(ev.session_id);
    if (ev.type === 'pageview') bucket.pageViews += 1;
  });
  const trafficTrends = Array.from(trendMap.entries()).map(([date, b]) => ({
    date,
    visitors: b.visitors.size,
    pageViews: b.pageViews,
  }));

  const pageCount = new Map<string, number>();
  pageViews.forEach((ev) => {
    const key = ev.path || '#/';
    pageCount.set(key, (pageCount.get(key) ?? 0) + 1);
  });
  const topPages = Array.from(pageCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([page, views]) => ({ page, views }));

  const peakHours = Array.from({ length: 24 }, (_, h) => ({
    hour: `${String(h).padStart(2, '0')}:00`,
    activity: 0,
  }));
  events.forEach((ev) => {
    const h = new Date(ev.epoch_ms).getUTCHours();
    peakHours[h].activity += 1;
  });

  const countryMap = new Map<string, number>();
  sessions.forEach((s) => {
    const c = s.country || 'Global / Unknown';
    countryMap.set(c, (countryMap.get(c) ?? 0) + 1);
  });
  const geoBreakdown = Array.from(countryMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([country, visitors]) => ({
      country,
      visitors,
      share: allTimeVisitors > 0 ? Math.round((visitors / allTimeVisitors) * 100) : 0,
    }));

  const dlMap = new Map<string, number>();
  pdfDownloads.forEach((ev) => {
    const id = ev.label || 'master';
    dlMap.set(id, (dlMap.get(id) ?? 0) + 1);
  });
  const pdfDownloadsByCatalog = [
    ...CATEGORIES.map((c) => ({
      catalogId: c.slug,
      label: c.name,
      downloads: dlMap.get(c.slug) ?? 0,
    })),
    { catalogId: 'master', label: 'Master Catalog PDF', downloads: dlMap.get('master') ?? 0 },
  ];

  const prodCount = new Map<string, number>();
  const fabCount = new Map<string, number>();
  const colorMap = new Map<string, { name: string; hex: string; count: number }>();

  savedDesigns.forEach((d) => {
    prodCount.set(d.productName, (prodCount.get(d.productName) ?? 0) + 1);
    fabCount.set(d.fabricName, (fabCount.get(d.fabricName) ?? 0) + 1);
    const ck = d.bodyColorName || d.bodyColorHex;
    const prev = colorMap.get(ck);
    colorMap.set(ck, {
      name: d.bodyColorName || d.bodyColorHex,
      hex: d.bodyColorHex || '#141414',
      count: (prev?.count ?? 0) + 1,
    });
  });

  events.forEach((ev) => {
    if (ev.type === 'studio_product_select' && ev.label) {
      prodCount.set(ev.label, (prodCount.get(ev.label) ?? 0) + 1);
    } else if (ev.type === 'studio_fabric_select' && ev.label) {
      fabCount.set(ev.label, (fabCount.get(ev.label) ?? 0) + 1);
    } else if (ev.type === 'studio_color_select' && ev.label) {
      const hex = /^#[0-9A-Fa-f]{6}$/.test(ev.meta ?? '') ? ev.meta! : '#141414';
      const prev = colorMap.get(ev.label);
      colorMap.set(ev.label, { name: ev.label, hex, count: (prev?.count ?? 0) + 1 });
    }
  });

  const totalProdPicks = Array.from(prodCount.values()).reduce((a, b) => a + b, 0);
  const topProducts = Array.from(prodCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({
      name,
      count,
      percent: totalProdPicks > 0 ? Math.round((count / totalProdPicks) * 100) : 0,
    }));
  const topFabrics = Array.from(fabCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({ name, count }));
  const topColors = Array.from(colorMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return {
    authRequired: false,
    envAuthConfigured,
    totals: {
      dailyVisitors,
      weeklyVisitors,
      monthlyVisitors,
      allTimeVisitors,
      activeLiveVisitors,
      activeStudioSessions,
      totalPageViews: pageViews.length,
      avgSessionDurationSec,
      whatsappClicks,
      alibabaClicks,
      emailClicks,
      totalPdfDownloads: pdfDownloads.length,
      whatsappCtr: toPct(whatsappClicks),
      alibabaCtr: toPct(alibabaClicks),
      emailCtr: toPct(emailClicks),
      totalDesignsCreated: Math.max(studioDesignsCreated, savedDesigns.length),
    },
    trafficTrends,
    topPages,
    peakHours,
    geoBreakdown,
    pdfDownloadsByCatalog,
    studioStats: { topProducts, topFabrics, topColors },
    recentEvents: events.slice(0, 30).map((e) => ({
      id: e.id,
      type: e.type,
      path: e.path,
      label: e.label ?? undefined,
      country: e.country,
      timestamp: e.timestamp,
    })),
    inquiries,
    savedDesigns,
    settings,
  };
}

export async function buildInquiriesCsvFromD1(db: D1Database): Promise<string> {
  const res = await db
    .prepare('SELECT data_json FROM inquiries ORDER BY created_at_ms DESC LIMIT 2000')
    .all<{ data_json: string }>();
  const inquiries = (res.results ?? []).flatMap((r) => {
    try {
      return [JSON.parse(r.data_json) as InquiryRecord];
    } catch {
      return [];
    }
  });

  const escapeCsv = (raw: unknown): string => {
    let val = String(raw ?? '');
    if (/^[=+\-@\t\r]/.test(val)) {
      val = `'${val}`;
    }
    return `"${val.replace(/"/g, '""')}"`;
  };

  const headers = [
    'RFQ ID',
    'Status',
    'Source',
    'Submitted At',
    'Customer Name',
    'Company Name',
    'Email',
    'WhatsApp',
    'Country',
    'Category',
    'Product',
    'Quantity',
    'Size Breakdown',
    'Design Ref ID',
    'Fabric',
    'GSM',
    'Color',
    'Logo Placement',
    'Branding Method',
    'Customization Notes',
  ];

  const rows = inquiries.map((rec) =>
    [
      rec.id,
      rec.status || 'New',
      rec.source || 'contact-form',
      rec.submittedAt,
      rec.customerName,
      rec.companyName,
      rec.email,
      rec.whatsappNumber || '',
      rec.destinationCountry,
      rec.category,
      rec.productDescription,
      rec.quantity,
      rec.sizeBreakdown || '',
      rec.designRefId || '',
      rec.selectedFabric || '',
      rec.gsm || '',
      rec.color || '',
      rec.logoPlacement || '',
      rec.brandingMethod || '',
      rec.customizationRequirements,
    ]
      .map(escapeCsv)
      .join(','),
  );

  return [headers.map(escapeCsv).join(','), ...rows].join('\r\n');
}
