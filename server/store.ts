import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { CATEGORIES, DEFAULT_CONTACT_CONFIG } from '../src/data/catalogData';
import { DEFAULT_STUDIO_CONFIG } from '../src/data/studioData';
import type {
  AdminManagedSettings,
  AnalyticsEventType,
  AnalyticsOverviewResponse,
  CustomPdfMeta,
} from '../src/types/admin';
import { DEFAULT_TRADE_SETTINGS, DEFAULT_WATERMARK_SETTINGS } from '../src/types/admin';
import type { CatalogId, CatalogProduct, InquiryRecord, InquiryStatus } from '../src/types/catalog';
import type { ProductAngleAsset, SavedDesignRecord, StudioConfigState } from '../src/types/studio';
import { getDb, getStoragePaths } from './db';
import { persistDataUrlIfNeeded } from './media';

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

function createDefaultSettings(): AdminManagedSettings {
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

function normalizeSettings(raw?: Partial<AdminManagedSettings>): AdminManagedSettings {
  const defaults = createDefaultSettings();
  if (!raw) return defaults;

  const existingSlugs = new Set((raw.categoryControls ?? []).map((c) => c.slug));
  const mergedCategoryControls = [...(raw.categoryControls ?? [])];
  CATEGORIES.forEach((cat, idx) => {
    if (!existingSlugs.has(cat.slug)) {
      mergedCategoryControls.push({ slug: cat.slug, enabled: true, sortOrder: idx + 100 });
    }
  });
  mergedCategoryControls.sort((a, b) => a.sortOrder - b.sortOrder);

  return {
    contact: { ...defaults.contact, ...(raw.contact ?? {}) },
    watermark: { ...defaults.watermark, ...(raw.watermark ?? {}) },
    trade: { ...defaults.trade, ...(raw.trade ?? {}) },
    categoryControls: mergedCategoryControls.map((c, idx) => ({ ...c, sortOrder: idx })),
    productOverrides: Array.isArray(raw.productOverrides) ? raw.productOverrides : [],
    deletedProductIds: Array.isArray(raw.deletedProductIds) ? raw.deletedProductIds : [],
    customPdfs: raw.customPdfs && typeof raw.customPdfs === 'object' ? raw.customPdfs : {},
  };
}

function cleanText(raw: unknown, maxLen = 160): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function resolveSafeDataUrl(raw: unknown, maxBytes = 1_500_000): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (
    !/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed) ||
    trimmed.length > maxBytes
  ) {
    return undefined;
  }
  return trimmed;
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

export function getPublicSettings(): AdminManagedSettings {
  const db = getDb();
  const row = db.prepare('SELECT value_json FROM settings WHERE key = ?').get('admin_settings') as
    | { value_json: string }
    | undefined;
  if (!row) return createDefaultSettings();
  try {
    return normalizeSettings(JSON.parse(row.value_json) as Partial<AdminManagedSettings>);
  } catch {
    return createDefaultSettings();
  }
}

function saveSettingsRow(settings: AdminManagedSettings): void {
  const db = getDb();
  db.prepare(`
    INSERT INTO settings (key, value_json, updated_at_ms)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at_ms = excluded.updated_at_ms
  `).run('admin_settings', JSON.stringify(settings), Date.now());
}

export function getAdminCredentialHash(): string | null {
  const db = getDb();
  const row = db
    .prepare('SELECT value_json FROM settings WHERE key = ?')
    .get('admin_bootstrap_credential') as { value_json: string } | undefined;
  if (!row) return null;
  try {
    const parsed = JSON.parse(row.value_json) as { hash?: string };
    return typeof parsed.hash === 'string' && parsed.hash.includes(':') ? parsed.hash : null;
  } catch {
    return null;
  }
}

export function setAdminCredentialHash(hash: string): boolean {
  const db = getDb();
  const res = db
    .prepare('INSERT OR IGNORE INTO settings (key, value_json, updated_at_ms) VALUES (?, ?, ?)')
    .run('admin_bootstrap_credential', JSON.stringify({ hash }), Date.now());
  return res.changes > 0;
}

// Persistent Studio Config (360° sequences, angle photos, GLB models, fabrics, colors, artworks, GSM presets)
export function getStudioConfig(): StudioConfigState {
  const db = getDb();
  const row = db.prepare('SELECT value_json FROM settings WHERE key = ?').get('studio_config') as
    | { value_json: string }
    | undefined;
  if (!row) return DEFAULT_STUDIO_CONFIG;
  try {
    const parsed = JSON.parse(row.value_json) as Partial<StudioConfigState>;
    return {
      fabrics: Array.isArray(parsed.fabrics) && parsed.fabrics.length ? parsed.fabrics : DEFAULT_STUDIO_CONFIG.fabrics,
      colors: Array.isArray(parsed.colors) && parsed.colors.length ? parsed.colors : DEFAULT_STUDIO_CONFIG.colors,
      products: Array.isArray(parsed.products) && parsed.products.length ? parsed.products : DEFAULT_STUDIO_CONFIG.products,
      brandingMethods:
        Array.isArray(parsed.brandingMethods) && parsed.brandingMethods.length
          ? parsed.brandingMethods
          : DEFAULT_STUDIO_CONFIG.brandingMethods,
      productAssets:
        parsed.productAssets && typeof parsed.productAssets === 'object' ? parsed.productAssets : {},
      customArtworks: Array.isArray(parsed.customArtworks) ? parsed.customArtworks : [],
      gsmPresets: Array.isArray(parsed.gsmPresets) ? parsed.gsmPresets : undefined,
    };
  } catch {
    return DEFAULT_STUDIO_CONFIG;
  }
}

export function saveStudioConfigToDb(raw: Partial<StudioConfigState>): StudioConfigState {
  const current = getStudioConfig();
  const merged: StudioConfigState = {
    fabrics: Array.isArray(raw.fabrics) && raw.fabrics.length ? raw.fabrics : current.fabrics,
    colors: Array.isArray(raw.colors) && raw.colors.length ? raw.colors : current.colors,
    products: Array.isArray(raw.products) && raw.products.length ? raw.products : current.products,
    brandingMethods:
      Array.isArray(raw.brandingMethods) && raw.brandingMethods.length
        ? raw.brandingMethods
        : current.brandingMethods,
    productAssets:
      raw.productAssets && typeof raw.productAssets === 'object' ? raw.productAssets : current.productAssets,
    customArtworks: Array.isArray(raw.customArtworks) ? raw.customArtworks : current.customArtworks ?? [],
    gsmPresets: Array.isArray(raw.gsmPresets) ? raw.gsmPresets : current.gsmPresets,
  };

  // Extract any embedded data: URLs onto persistent VPS disk so SQLite stays lean and fast
  const normalizedAssets: Record<string, ProductAngleAsset> = {};
  for (const [productId, asset] of Object.entries(merged.productAssets)) {
    if (!asset || typeof asset !== 'object') continue;
    const seq: string[] = [];
    for (let i = 0; i < (Array.isArray(asset.sequenceFrames) ? asset.sequenceFrames.length : 0); i++) {
      const saved = persistDataUrlIfNeeded(
        asset.sequenceFrames[i],
        '360',
        `${productId}-frame-${String(i + 1).padStart(2, '0')}`,
        productId,
        `frame-${i + 1}`,
      );
      if (saved) seq.push(saved);
    }

    const angleFields = [
      'frontImageUrl',
      'front45LeftUrl',
      'leftImageUrl',
      'rearLeftUrl',
      'backImageUrl',
      'rearRightUrl',
      'rightImageUrl',
      'front45RightUrl',
    ] as const;

    const copy: ProductAngleAsset = {
      ...asset,
      productId,
      sequenceFrames: seq,
      updatedAt: asset.updatedAt || new Date().toLocaleString(),
    };

    for (const f of angleFields) {
      if (asset[f]) {
        copy[f] = persistDataUrlIfNeeded(asset[f], 'angles', `${productId}-${f}`, productId, f);
      }
    }
    if (asset.model3dUrl) {
      copy.model3dUrl = persistDataUrlIfNeeded(
        asset.model3dUrl,
        'models',
        asset.model3dName || `${productId}.glb`,
        productId,
        'model3d',
      );
    }
    normalizedAssets[productId] = copy;
  }
  merged.productAssets = normalizedAssets;

  merged.fabrics = merged.fabrics.map((fab) => ({
    ...fab,
    textureImageDataUrl: fab.textureImageDataUrl
      ? persistDataUrlIfNeeded(fab.textureImageDataUrl, 'textures', `texture-${fab.id}`, fab.id, 'texture')
      : undefined,
  }));

  merged.customArtworks = (merged.customArtworks ?? []).map((art) => ({
    ...art,
    svgDataUrl:
      persistDataUrlIfNeeded(art.svgDataUrl, 'artwork', `artwork-${art.id}`, undefined, 'stock-artwork') ||
      art.svgDataUrl,
  }));

  const db = getDb();
  db.prepare(`
    INSERT INTO settings (key, value_json, updated_at_ms)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at_ms = excluded.updated_at_ms
  `).run('studio_config', JSON.stringify(merged), Date.now());

  return merged;
}

export function recordAnalyticsEvent(input: {
  type?: unknown;
  sessionId?: unknown;
  path?: unknown;
  label?: unknown;
  meta?: unknown;
  country?: unknown;
  inStudio?: unknown;
}): boolean {
  const type = String(input.type ?? '') as AnalyticsEventType;
  if (!VALID_EVENT_TYPES.has(type)) return false;

  const db = getDb();
  const now = Date.now();
  const sessionId = cleanText(input.sessionId, 64) || `anon-${crypto.randomBytes(6).toString('hex')}`;
  const eventPath = cleanText(input.path, 140) || '/';
  const label = cleanText(input.label, 120) || null;
  const meta = cleanText(input.meta, 120) || null;
  const incomingCountry = cleanText(input.country, 64) || 'Unknown';
  const inStudio =
    Boolean(input.inStudio) ||
    eventPath.startsWith('#/studio') ||
    eventPath.startsWith('/studio') ||
    type.startsWith('studio_');

  const existing = db
    .prepare('SELECT first_seen_ms, last_seen_ms, country, in_studio FROM visitor_sessions WHERE session_id = ?')
    .get(sessionId) as
    | { first_seen_ms: number; last_seen_ms: number; country: string; in_studio: number }
    | undefined;

  const finalCountry =
    existing?.country && existing.country !== 'Unknown' ? existing.country : incomingCountry;
  const finalInStudio =
    inStudio || (existing?.in_studio && now - existing.last_seen_ms < 120_000 ? true : false);

  db.prepare(`
    INSERT INTO visitor_sessions (session_id, first_seen_ms, last_seen_ms, last_path, country, in_studio)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(session_id) DO UPDATE SET
      last_seen_ms = excluded.last_seen_ms,
      last_path = excluded.last_path,
      country = excluded.country,
      in_studio = excluded.in_studio
  `).run(sessionId, existing?.first_seen_ms ?? now, now, eventPath, finalCountry, finalInStudio ? 1 : 0);

  if (type !== 'heartbeat') {
    db.prepare(`
      INSERT INTO analytics_events (id, type, session_id, path, label, meta, country, timestamp, epoch_ms)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      `evt-${now}-${crypto.randomBytes(3).toString('hex')}`,
      type,
      sessionId,
      eventPath,
      label,
      meta,
      finalCountry,
      new Date(now).toISOString(),
      now,
    );
  }

  return true;
}

export function addInquiryRecord(raw: Partial<InquiryRecord>): InquiryRecord {
  const db = getDb();
  const record: InquiryRecord = {
    id: cleanText(raw.id, 40) || `RFQ-${String(Date.now()).slice(-6)}`,
    submittedAt: cleanText(raw.submittedAt, 80) || new Date().toLocaleString(),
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
    previewDataUrl: resolveSafeDataUrl(raw.previewDataUrl, 1_500_000),
    status: 'New',
    source: raw.source === 'design-studio' ? 'design-studio' : 'contact-form',
    sizeBreakdown: cleanText(raw.sizeBreakdown, 300) || undefined,
    selectedFabric: cleanText(raw.selectedFabric, 120) || undefined,
    gsm: cleanText(raw.gsm, 40) || undefined,
    color: cleanText(raw.color, 80) || undefined,
    logoPlacement: cleanText(raw.logoPlacement, 80) || undefined,
    brandingMethod: cleanText(raw.brandingMethod, 80) || undefined,
  };

  db.prepare(`
    INSERT INTO inquiries
      (id, status, source, submitted_at, customer_name, company_name, email, whatsapp_number,
       category, product_description, quantity, destination_country, design_ref_id, data_json, created_at_ms)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET data_json = excluded.data_json, status = excluded.status
  `).run(
    record.id,
    record.status,
    record.source,
    record.submittedAt,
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
    Date.now(),
  );

  return record;
}

export function updateInquiryStatus(id: string, status: InquiryStatus): InquiryRecord | null {
  const allowed: InquiryStatus[] = ['New', 'In Review', 'Quoted', 'Contacted'];
  if (!allowed.includes(status)) return null;
  const db = getDb();
  const row = db.prepare('SELECT data_json FROM inquiries WHERE id = ?').get(id) as
    | { data_json: string }
    | undefined;
  if (!row) return null;
  const rec = JSON.parse(row.data_json) as InquiryRecord;
  rec.status = status;
  db.prepare('UPDATE inquiries SET status = ?, data_json = ? WHERE id = ?').run(
    status,
    JSON.stringify(rec),
    id,
  );
  return rec;
}

export function deleteInquiryRecord(id: string): boolean {
  const db = getDb();
  const info = db.prepare('DELETE FROM inquiries WHERE id = ?').run(id);
  return info.changes > 0;
}

export function addSavedDesignRecord(raw: Partial<SavedDesignRecord>): SavedDesignRecord {
  const db = getDb();
  const design: SavedDesignRecord = {
    referenceId: cleanText(raw.referenceId, 60) || `MYR-${Date.now()}`,
    savedAt: cleanText(raw.savedAt, 80) || new Date().toLocaleString(),
    categorySlug: (raw.categorySlug as SavedDesignRecord['categorySlug']) || 'gym-fitness-wear',
    categoryName: cleanText(raw.categoryName, 80),
    subCategoryName: cleanText(raw.subCategoryName, 120) || undefined,
    productId: cleanText(raw.productId, 80),
    productName: cleanText(raw.productName, 120),
    fabricId: cleanText(raw.fabricId, 80),
    fabricName: cleanText(raw.fabricName, 120),
    fabricComposition: cleanText(raw.fabricComposition, 140),
    gsm: Number.isFinite(Number(raw.gsm)) ? Number(raw.gsm) : 200,
    patternId: (cleanText(raw.patternId, 40) as SavedDesignRecord['patternId']) || undefined,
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
    previewDataUrl: resolveSafeDataUrl(raw.previewDataUrl, 1_500_000),
  };

  db.prepare(`
    INSERT INTO saved_designs
      (reference_id, category_slug, product_name, fabric_name, body_color_name, body_color_hex, data_json, created_at_ms)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(reference_id) DO UPDATE SET data_json = excluded.data_json
  `).run(
    design.referenceId,
    design.categorySlug,
    design.productName,
    design.fabricName,
    design.bodyColorName,
    design.bodyColorHex,
    JSON.stringify(design),
    Date.now(),
  );

  return design;
}

export function updateAdminSettings(partial: Partial<AdminManagedSettings>): AdminManagedSettings {
  const next = getPublicSettings();

  if (partial.contact) {
    next.contact = {
      whatsappLink: cleanText(partial.contact.whatsappLink, 240) || next.contact.whatsappLink,
      emailAddress: cleanText(partial.contact.emailAddress, 160) || next.contact.emailAddress,
      alibabaUrl: cleanText(partial.contact.alibabaUrl, 300) || next.contact.alibabaUrl,
      websiteUrl: cleanText(partial.contact.websiteUrl, 240),
      phoneDisplay: cleanText(partial.contact.phoneDisplay, 60) || next.contact.phoneDisplay,
    };
  }

  if (partial.watermark) {
    next.watermark = {
      enabled: Boolean(partial.watermark.enabled),
      primaryText: cleanText(partial.watermark.primaryText, 80) || 'MAYROVA INDUSTRIES',
      secondaryText: cleanText(partial.watermark.secondaryText, 120),
      opacity: Math.max(0.03, Math.min(0.35, Number(partial.watermark.opacity) || 0.085)),
      angle: Math.max(0, Math.min(60, Number(partial.watermark.angle) || 34)),
      fontSize: Math.max(14, Math.min(40, Number(partial.watermark.fontSize) || 26)),
      repeatPattern: ['diagonal-grid', 'triple-row', 'center-single'].includes(
        String(partial.watermark.repeatPattern),
      )
        ? (partial.watermark.repeatPattern as AdminManagedSettings['watermark']['repeatPattern'])
        : 'triple-row',
      footerText: cleanText(partial.watermark.footerText, 180) || next.watermark.footerText,
      disableTextCopy: Boolean(partial.watermark.disableTextCopy),
      disableContentExtraction: Boolean(partial.watermark.disableContentExtraction),
      applyOwnerPassword: Boolean(partial.watermark.applyOwnerPassword),
    };
  }

  if (partial.trade) {
    next.trade = {
      requireCompanyName: Boolean(partial.trade.requireCompanyName),
      requireWhatsappNumber: Boolean(partial.trade.requireWhatsappNumber),
      requireDestinationCountry: Boolean(partial.trade.requireDestinationCountry),
      enableReferenceUploads: Boolean(partial.trade.enableReferenceUploads),
      inquiryRoutingNote: cleanText(partial.trade.inquiryRoutingNote, 280),
      shippingSummary: cleanText(partial.trade.shippingSummary, 400),
      ddpAvailabilityText: cleanText(partial.trade.ddpAvailabilityText, 400),
    };
  }

  if (Array.isArray(partial.categoryControls)) {
    next.categoryControls = partial.categoryControls.map((c, idx) => ({
      slug: c.slug,
      enabled: Boolean(c.enabled),
      sortOrder: idx,
    }));
  }

  if (Array.isArray(partial.productOverrides)) {
    next.productOverrides = partial.productOverrides as CatalogProduct[];
  }

  if (Array.isArray(partial.deletedProductIds)) {
    next.deletedProductIds = partial.deletedProductIds
      .map((id) => cleanText(id, 100))
      .filter(Boolean);
  }

  const normalized = normalizeSettings(next);
  saveSettingsRow(normalized);
  return normalized;
}

export function setCustomPdfMeta(catalogId: CatalogId, filename: string, buffer: Buffer): CustomPdfMeta {
  const { pdfsDir } = getStoragePaths();
  const safeName = `${catalogId.replace(/[^a-z0-9-]/gi, '')}.pdf`;
  const targetPath = path.resolve(pdfsDir, safeName);
  if (!targetPath.startsWith(pdfsDir + path.sep)) {
    throw new Error('Invalid PDF destination.');
  }
  const tmpPath = `${targetPath}.tmp`;
  fs.writeFileSync(tmpPath, buffer, { mode: 0o640 });
  fs.renameSync(tmpPath, targetPath);

  const meta: CustomPdfMeta = {
    catalogId,
    filename: cleanText(filename, 140) || `Mayrova-${catalogId}-Catalog.pdf`,
    uploadedAt: new Date().toLocaleString(),
    sizeBytes: buffer.byteLength,
  };
  const settings = getPublicSettings();
  settings.customPdfs[catalogId] = meta;
  saveSettingsRow(settings);
  return meta;
}

export function getCustomPdfBuffer(catalogId: CatalogId): { filename: string; buffer: Buffer } | null {
  const { pdfsDir } = getStoragePaths();
  const settings = getPublicSettings();
  const meta = settings.customPdfs[catalogId];
  if (!meta) return null;
  const safeName = `${catalogId.replace(/[^a-z0-9-]/gi, '')}.pdf`;
  const targetPath = path.resolve(pdfsDir, safeName);
  if (!targetPath.startsWith(pdfsDir + path.sep) || !fs.existsSync(targetPath)) {
    return null;
  }
  return {
    filename: meta.filename,
    buffer: fs.readFileSync(targetPath),
  };
}

export function removeCustomPdf(catalogId: CatalogId): boolean {
  const { pdfsDir } = getStoragePaths();
  const safeName = `${catalogId.replace(/[^a-z0-9-]/gi, '')}.pdf`;
  const targetPath = path.resolve(pdfsDir, safeName);
  if (targetPath.startsWith(pdfsDir + path.sep) && fs.existsSync(targetPath)) {
    fs.unlinkSync(targetPath);
  }
  const settings = getPublicSettings();
  const existed = Boolean(settings.customPdfs[catalogId]);
  delete settings.customPdfs[catalogId];
  saveSettingsRow(settings);
  return existed;
}

export function getAnalyticsOverview(envAuthConfigured: boolean): AnalyticsOverviewResponse {
  const db = getDb();
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const sessions = db.prepare('SELECT * FROM visitor_sessions').all() as Array<{
    session_id: string;
    first_seen_ms: number;
    last_seen_ms: number;
    last_path: string;
    country: string;
    in_studio: number;
  }>;
  const events = db.prepare('SELECT * FROM analytics_events ORDER BY epoch_ms DESC LIMIT 5000').all() as Array<{
    id: string;
    type: AnalyticsEventType;
    session_id: string;
    path: string;
    label: string | null;
    meta: string | null;
    country: string;
    timestamp: string;
    epoch_ms: number;
  }>;
  const inquiryRows = db
    .prepare('SELECT data_json FROM inquiries ORDER BY created_at_ms DESC LIMIT 500')
    .all() as Array<{ data_json: string }>;
  const designRows = db
    .prepare('SELECT data_json FROM saved_designs ORDER BY created_at_ms DESC LIMIT 300')
    .all() as Array<{ data_json: string }>;

  const inquiries = inquiryRows.map((r) => JSON.parse(r.data_json) as InquiryRecord);
  const savedDesigns = designRows.map((r) => JSON.parse(r.data_json) as SavedDesignRecord);
  const settings = getPublicSettings();

  const dailyVisitors = sessions.filter((s) => now - s.last_seen_ms <= dayMs).length;
  const weeklyVisitors = sessions.filter((s) => now - s.last_seen_ms <= 7 * dayMs).length;
  const monthlyVisitors = sessions.filter((s) => now - s.last_seen_ms <= 30 * dayMs).length;
  const allTimeVisitors = sessions.length;
  const activeLiveVisitors = sessions.filter((s) => now - s.last_seen_ms <= 120_000).length;
  const activeStudioSessions = sessions.filter(
    (s) => Boolean(s.in_studio) && now - s.last_seen_ms <= 120_000,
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
    const d = new Date(now - i * dayMs);
    trendMap.set(d.toISOString().slice(5, 10), { visitors: new Set(), pageViews: 0 });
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

  const hourBuckets = Array.from({ length: 24 }, (_, h) => ({
    hour: `${String(h).padStart(2, '0')}:00`,
    activity: 0,
  }));
  events.forEach((ev) => {
    hourBuckets[new Date(ev.epoch_ms).getHours()].activity += 1;
  });

  const countryMap = new Map<string, number>();
  sessions.forEach((s) => {
    const c = s.country || 'Unknown';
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
    {
      catalogId: 'master',
      label: 'Master Catalog PDF',
      downloads: dlMap.get('master') ?? 0,
    },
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
      const hexMatch = (ev.meta ?? '').match(/#[0-9A-Fa-f]{6}/);
      const hex = hexMatch ? hexMatch[0] : '#141414';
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
    peakHours: hourBuckets,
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

export function buildInquiriesCsv(): string {
  const db = getDb();
  const rows = db
    .prepare('SELECT data_json FROM inquiries ORDER BY created_at_ms DESC LIMIT 2000')
    .all() as Array<{ data_json: string }>;
  const inquiries = rows.map((r) => JSON.parse(r.data_json) as InquiryRecord);

  const escapeCsv = (raw: unknown): string => {
    let val = String(raw ?? '');
    if (/^[=+\-@\t\r]/.test(val)) val = `'${val}`;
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

  const csvRows = inquiries.map((rec) =>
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

  return [headers.map(escapeCsv).join(','), ...csvRows].join('\r\n');
}
