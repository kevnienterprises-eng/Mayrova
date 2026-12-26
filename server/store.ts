import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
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

const DATA_DIR = path.resolve(process.cwd(), 'server', 'data');
export const CUSTOM_PDF_DIR = path.resolve(DATA_DIR, 'custom-pdfs');
const STORE_PATH = path.resolve(DATA_DIR, 'mayrova-store.json');

interface StoredAnalyticsEvent {
  id: string;
  type: AnalyticsEventType;
  sessionId: string;
  path: string;
  label?: string;
  meta?: string;
  country: string;
  timestamp: string;
  epochMs: number;
}

interface StoredSession {
  sessionId: string;
  firstSeenMs: number;
  lastSeenMs: number;
  lastPath: string;
  country: string;
  inStudio: boolean;
}

interface PersistedStore {
  events: StoredAnalyticsEvent[];
  sessions: Record<string, StoredSession>;
  inquiries: InquiryRecord[];
  savedDesigns: SavedDesignRecord[];
  settings: AdminManagedSettings;
}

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

function createEmptyStore(): PersistedStore {
  return {
    events: [],
    sessions: {},
    inquiries: [],
    savedDesigns: [],
    settings: createDefaultSettings(),
  };
}

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(CUSTOM_PDF_DIR)) fs.mkdirSync(CUSTOM_PDF_DIR, { recursive: true });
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

let cachedStore: PersistedStore | null = null;

function loadStore(): PersistedStore {
  if (cachedStore) return cachedStore;
  ensureDirs();
  if (fs.existsSync(STORE_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as Partial<PersistedStore>;
      cachedStore = {
        events: Array.isArray(parsed.events) ? parsed.events.slice(-5000) : [],
        sessions: parsed.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {},
        inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
        savedDesigns: Array.isArray(parsed.savedDesigns) ? parsed.savedDesigns : [],
        settings: normalizeSettings(parsed.settings),
      };
      return cachedStore;
    } catch {
      cachedStore = createEmptyStore();
      return cachedStore;
    }
  }
  cachedStore = createEmptyStore();
  return cachedStore;
}

function saveStore(store: PersistedStore) {
  ensureDirs();
  // Trim oversized event history and stale session map entries cleanly
  if (store.events.length > 5000) {
    store.events = store.events.slice(-5000);
  }
  const sessionEntries = Object.entries(store.sessions);
  if (sessionEntries.length > 2000) {
    sessionEntries.sort((a, b) => b[1].lastSeenMs - a[1].lastSeenMs);
    store.sessions = Object.fromEntries(sessionEntries.slice(0, 2000));
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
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

export function getPublicSettings(): AdminManagedSettings {
  return loadStore().settings;
}

export function recordAnalyticsEvent(input: {
  type?: unknown;
  sessionId?: unknown;
  path?: unknown;
  label?: unknown;
  meta?: unknown;
  country?: unknown;
  inStudio?: unknown;
}) {
  const type = String(input.type ?? '') as AnalyticsEventType;
  if (!VALID_EVENT_TYPES.has(type)) return false;

  const store = loadStore();
  const now = Date.now();
  const sessionId = cleanText(input.sessionId, 64) || `anon-${crypto.randomBytes(6).toString('hex')}`;
  const eventPath = cleanText(input.path, 140) || '/';
  const label = cleanText(input.label, 120) || undefined;
  const meta = cleanText(input.meta, 120) || undefined;
  const country = cleanText(input.country, 64) || 'Unknown';
  const inStudio =
    Boolean(input.inStudio) ||
    eventPath.startsWith('#/studio') ||
    eventPath.startsWith('/studio') ||
    type.startsWith('studio_');

  const existing = store.sessions[sessionId];
  store.sessions[sessionId] = {
    sessionId,
    firstSeenMs: existing?.firstSeenMs ?? now,
    lastSeenMs: now,
    lastPath: eventPath,
    country: existing?.country && existing.country !== 'Unknown' ? existing.country : country,
    inStudio: inStudio || (existing?.inStudio && now - existing.lastSeenMs < 120_000 ? true : false),
  };

  if (type !== 'heartbeat') {
    store.events.push({
      id: `evt-${now}-${crypto.randomBytes(3).toString('hex')}`,
      type,
      sessionId,
      path: eventPath,
      label,
      meta,
      country: store.sessions[sessionId].country,
      timestamp: new Date(now).toISOString(),
      epochMs: now,
    });
  }

  saveStore(store);
  return true;
}

export function addInquiryRecord(raw: Partial<InquiryRecord>): InquiryRecord {
  const store = loadStore();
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

  store.inquiries = [record, ...store.inquiries.filter((i) => i.id !== record.id)].slice(0, 500);
  saveStore(store);
  return record;
}

export function updateInquiryStatus(id: string, status: InquiryStatus): InquiryRecord | null {
  const allowed: InquiryStatus[] = ['New', 'In Review', 'Quoted', 'Contacted'];
  if (!allowed.includes(status)) return null;
  const store = loadStore();
  const target = store.inquiries.find((i) => i.id === id);
  if (!target) return null;
  target.status = status;
  saveStore(store);
  return target;
}

export function deleteInquiryRecord(id: string): boolean {
  const store = loadStore();
  const prevLen = store.inquiries.length;
  store.inquiries = store.inquiries.filter((i) => i.id !== id);
  if (store.inquiries.length !== prevLen) {
    saveStore(store);
    return true;
  }
  return false;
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

export function addSavedDesignRecord(raw: Partial<SavedDesignRecord>): SavedDesignRecord {
  const store = loadStore();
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

  store.savedDesigns = [
    design,
    ...store.savedDesigns.filter((d) => d.referenceId !== design.referenceId),
  ].slice(0, 300);
  saveStore(store);
  return design;
}

export function updateAdminSettings(partial: Partial<AdminManagedSettings>): AdminManagedSettings {
  const store = loadStore();
  const next = store.settings;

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

  store.settings = normalizeSettings(next);
  saveStore(store);
  return store.settings;
}

export function setCustomPdfMeta(catalogId: CatalogId, filename: string, buffer: Buffer): CustomPdfMeta {
  ensureDirs();
  const safeName = `${catalogId.replace(/[^a-z0-9-]/gi, '')}.pdf`;
  const targetPath = path.resolve(CUSTOM_PDF_DIR, safeName);
  if (!targetPath.startsWith(CUSTOM_PDF_DIR + path.sep)) {
    throw new Error('Invalid PDF destination.');
  }
  fs.writeFileSync(targetPath, buffer);

  const meta: CustomPdfMeta = {
    catalogId,
    filename: cleanText(filename, 140) || `Mayrova-${catalogId}-Catalog.pdf`,
    uploadedAt: new Date().toLocaleString(),
    sizeBytes: buffer.byteLength,
  };
  const store = loadStore();
  store.settings.customPdfs[catalogId] = meta;
  saveStore(store);
  return meta;
}

export function getCustomPdfBuffer(catalogId: CatalogId): { filename: string; buffer: Buffer } | null {
  const store = loadStore();
  const meta = store.settings.customPdfs[catalogId];
  if (!meta) return null;
  const safeName = `${catalogId.replace(/[^a-z0-9-]/gi, '')}.pdf`;
  const targetPath = path.resolve(CUSTOM_PDF_DIR, safeName);
  if (!targetPath.startsWith(CUSTOM_PDF_DIR + path.sep) || !fs.existsSync(targetPath)) {
    return null;
  }
  return {
    filename: meta.filename,
    buffer: fs.readFileSync(targetPath),
  };
}

export function removeCustomPdf(catalogId: CatalogId): boolean {
  const store = loadStore();
  const safeName = `${catalogId.replace(/[^a-z0-9-]/gi, '')}.pdf`;
  const targetPath = path.resolve(CUSTOM_PDF_DIR, safeName);
  if (targetPath.startsWith(CUSTOM_PDF_DIR + path.sep) && fs.existsSync(targetPath)) {
    fs.unlinkSync(targetPath);
  }
  const existed = Boolean(store.settings.customPdfs[catalogId]);
  delete store.settings.customPdfs[catalogId];
  saveStore(store);
  return existed;
}

export function getAnalyticsOverview(envAuthConfigured: boolean): AnalyticsOverviewResponse {
  const store = loadStore();
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const sessions = Object.values(store.sessions);

  const dailyVisitors = sessions.filter((s) => now - s.lastSeenMs <= dayMs).length;
  const weeklyVisitors = sessions.filter((s) => now - s.lastSeenMs <= 7 * dayMs).length;
  const monthlyVisitors = sessions.filter((s) => now - s.lastSeenMs <= 30 * dayMs).length;
  const allTimeVisitors = sessions.length;
  const activeLiveVisitors = sessions.filter((s) => now - s.lastSeenMs <= 120_000).length;
  const activeStudioSessions = sessions.filter(
    (s) => s.inStudio && now - s.lastSeenMs <= 120_000,
  ).length;

  const avgSessionDurationSec =
    sessions.length > 0
      ? Math.round(
          sessions.reduce((sum, s) => sum + Math.max(5, (s.lastSeenMs - s.firstSeenMs) / 1000), 0) /
            sessions.length,
        )
      : 0;

  const pageViews = store.events.filter((e) => e.type === 'pageview');
  const whatsappClicks = store.events.filter((e) => e.type === 'click_whatsapp').length;
  const alibabaClicks = store.events.filter((e) => e.type === 'click_alibaba').length;
  const emailClicks = store.events.filter((e) => e.type === 'click_email').length;
  const pdfDownloads = store.events.filter((e) => e.type === 'pdf_download');
  const studioDesignsCreated = store.events.filter((e) => e.type === 'studio_design_created').length;

  const denom = Math.max(1, pageViews.length);
  const toPct = (n: number) => (pageViews.length === 0 ? 0 : Number(((n / denom) * 100).toFixed(1)));

  // 7-day traffic trend
  const trendMap = new Map<string, { visitors: Set<string>; pageViews: number }>();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now - i * dayMs);
    const key = d.toISOString().slice(5, 10);
    trendMap.set(key, { visitors: new Set(), pageViews: 0 });
  }
  store.events.forEach((ev) => {
    const key = new Date(ev.epochMs).toISOString().slice(5, 10);
    const bucket = trendMap.get(key);
    if (!bucket) return;
    bucket.visitors.add(ev.sessionId);
    if (ev.type === 'pageview') bucket.pageViews += 1;
  });
  const trafficTrends = Array.from(trendMap.entries()).map(([date, b]) => ({
    date,
    visitors: b.visitors.size,
    pageViews: b.pageViews,
  }));

  // Top visited pages
  const pageCount = new Map<string, number>();
  pageViews.forEach((ev) => {
    const key = ev.path || '#/';
    pageCount.set(key, (pageCount.get(key) ?? 0) + 1);
  });
  const topPages = Array.from(pageCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([page, views]) => ({ page, views }));

  // Peak hours (0-23)
  const hourBuckets = Array.from({ length: 24 }, (_, h) => ({
    hour: `${String(h).padStart(2, '0')}:00`,
    activity: 0,
  }));
  store.events.forEach((ev) => {
    const h = new Date(ev.epochMs).getHours();
    hourBuckets[h].activity += 1;
  });

  // Geo country breakdown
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

  // PDF downloads by catalog (all 8 categories + master)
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

  // Studio activity breakdowns (combining live events + saved designs)
  const prodCount = new Map<string, number>();
  const fabCount = new Map<string, number>();
  const colorMap = new Map<string, { name: string; hex: string; count: number }>();

  store.savedDesigns.forEach((d) => {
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

  store.events.forEach((ev) => {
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
      totalDesignsCreated: Math.max(studioDesignsCreated, store.savedDesigns.length),
    },
    trafficTrends,
    topPages,
    peakHours: hourBuckets,
    geoBreakdown,
    pdfDownloadsByCatalog,
    studioStats: {
      topProducts,
      topFabrics,
      topColors,
    },
    recentEvents: store.events
      .slice(-30)
      .reverse()
      .map((e) => ({
        id: e.id,
        type: e.type,
        path: e.path,
        label: e.label,
        country: e.country,
        timestamp: e.timestamp,
      })),
    inquiries: store.inquiries,
    savedDesigns: store.savedDesigns,
    settings: store.settings,
  };
}

export function buildInquiriesCsv(): string {
  const store = loadStore();
  const escapeCsv = (raw: unknown): string => {
    let val = String(raw ?? '');
    // Protect against spreadsheet formula injection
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

  const rows = store.inquiries.map((rec) =>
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
