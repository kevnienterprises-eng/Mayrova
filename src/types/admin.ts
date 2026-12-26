import { CatalogId, CatalogProduct, CategorySlug, ContactConfig, InquiryRecord } from './catalog';
import { SavedDesignRecord } from './studio';

export interface CategoryControlSetting {
  slug: CategorySlug;
  enabled: boolean;
  sortOrder: number;
}

export interface WatermarkSettings {
  enabled: boolean;
  primaryText: string;
  secondaryText: string;
  opacity: number; // 0.03 - 0.35
  angle: number; // 0 - 60
  fontSize: number; // 14 - 40
  repeatPattern: 'diagonal-grid' | 'triple-row' | 'center-single';
  footerText: string;
  disableTextCopy: boolean;
  disableContentExtraction: boolean;
  applyOwnerPassword: boolean;
}

export interface TradeAndFormSettings {
  requireCompanyName: boolean;
  requireWhatsappNumber: boolean;
  requireDestinationCountry: boolean;
  enableReferenceUploads: boolean;
  inquiryRoutingNote: string;
  shippingSummary: string;
  ddpAvailabilityText: string;
}

export interface CustomPdfMeta {
  catalogId: CatalogId;
  filename: string;
  uploadedAt: string;
  sizeBytes: number;
}

export interface AdminManagedSettings {
  contact: ContactConfig;
  watermark: WatermarkSettings;
  trade: TradeAndFormSettings;
  categoryControls: CategoryControlSetting[];
  productOverrides: CatalogProduct[];
  deletedProductIds: string[];
  customPdfs: Record<string, CustomPdfMeta>;
}

export type AnalyticsEventType =
  | 'pageview'
  | 'heartbeat'
  | 'click_whatsapp'
  | 'click_alibaba'
  | 'click_email'
  | 'pdf_download'
  | 'studio_session'
  | 'studio_design_created'
  | 'studio_product_select'
  | 'studio_fabric_select'
  | 'studio_color_select';

export interface AnalyticsOverviewResponse {
  authRequired: boolean;
  envAuthConfigured: boolean;
  totals: {
    dailyVisitors: number;
    weeklyVisitors: number;
    monthlyVisitors: number;
    allTimeVisitors: number;
    activeLiveVisitors: number;
    activeStudioSessions: number;
    totalPageViews: number;
    avgSessionDurationSec: number;
    whatsappClicks: number;
    alibabaClicks: number;
    emailClicks: number;
    totalPdfDownloads: number;
    whatsappCtr: number;
    alibabaCtr: number;
    emailCtr: number;
    totalDesignsCreated: number;
  };
  trafficTrends: { date: string; visitors: number; pageViews: number }[];
  topPages: { page: string; views: number }[];
  peakHours: { hour: string; activity: number }[];
  geoBreakdown: { country: string; visitors: number; share: number }[];
  pdfDownloadsByCatalog: { catalogId: string; label: string; downloads: number }[];
  studioStats: {
    topProducts: { name: string; count: number; percent: number }[];
    topFabrics: { name: string; count: number }[];
    topColors: { name: string; hex: string; count: number }[];
  };
  recentEvents: {
    id: string;
    type: AnalyticsEventType;
    path: string;
    label?: string;
    country: string;
    timestamp: string;
  }[];
  inquiries: InquiryRecord[];
  savedDesigns: SavedDesignRecord[];
  settings: AdminManagedSettings;
}

export const DEFAULT_WATERMARK_SETTINGS: WatermarkSettings = {
  enabled: true,
  primaryText: 'MAYROVA INDUSTRIES',
  secondaryText: '© MAYROVA INDUSTRIES – ALL RIGHTS RESERVED',
  opacity: 0.085,
  angle: 34,
  fontSize: 26,
  repeatPattern: 'triple-row',
  footerText: '© MAYROVA INDUSTRIES | OFFICIAL PRODUCT CATALOG | ALL RIGHTS RESERVED | SIALKOT, PAKISTAN',
  disableTextCopy: true,
  disableContentExtraction: true,
  applyOwnerPassword: true,
};

export const DEFAULT_TRADE_SETTINGS: TradeAndFormSettings = {
  requireCompanyName: true,
  requireWhatsappNumber: false,
  requireDestinationCountry: true,
  enableReferenceUploads: true,
  inquiryRoutingNote: 'All inquiries route directly to mayrovaindustries@gmail.com and +92 307 9444770.',
  shippingSummary: 'Air freight, sea freight, and express courier dispatch arranged from Sialkot, Pakistan.',
  ddpAvailabilityText: 'DDP (Delivered Duty Paid) options available on eligible international routes depending on destination country and order volume.',
};
