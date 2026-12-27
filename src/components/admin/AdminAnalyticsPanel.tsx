import React, { useState } from 'react';
import {
  Activity,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Layers,
  Mail,
  MessageCircle,
  Palette,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnalyticsOverviewResponse } from '../../types/admin';
import { SavedDesignRecord } from '../../types/studio';
import { PANEL_LABELS } from '../../data/studioLibrary';

interface AdminAnalyticsPanelProps {
  mode: 'overview' | 'studio';
  data: AnalyticsOverviewResponse;
  refreshing: boolean;
  onRefresh: () => void;
}

function formatDuration(sec: number): string {
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

export const AdminAnalyticsPanel: React.FC<AdminAnalyticsPanelProps> = ({
  mode,
  data,
  refreshing,
  onRefresh,
}) => {
  const [selectedDesign, setSelectedDesign] = useState<SavedDesignRecord | null>(null);
  const { totals, trafficTrends, topPages, peakHours, geoBreakdown, pdfDownloadsByCatalog, studioStats } = data;

  const downloadMockup = (d: SavedDesignRecord) => {
    if (!d.previewDataUrl) return;
    const a = document.createElement('a');
    a.href = d.previewDataUrl;
    a.download = `${d.referenceId}-${d.productName.replace(/\s+/g, '-')}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  if (mode === 'studio') {
    const linkedInquiry = (refId: string) =>
      data.inquiries.find((i) => i.designRefId === refId);

    return (
      <div className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black pb-4">
          <div>
            <div className="text-[11px] font-medium tracking-[0.16em] text-[#666666] uppercase">
              Custom Design Studio Telemetry
            </div>
            <h2 className="font-display mt-1 text-2xl font-bold uppercase">
              Design Studio Activity &amp; Mockup Log
            </h2>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex h-9 cursor-pointer items-center gap-2 border border-black px-4 text-[11px] font-semibold tracking-[0.1em] uppercase hover:bg-[#F2F2F2]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh Live Data
          </button>
        </div>

        {/* Studio KPI Strip */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Total Designs Created', value: totals.totalDesignsCreated, icon: Palette },
            { label: 'Active Studio Sessions', value: totals.activeStudioSessions, icon: Activity },
            { label: 'Saved Mockup Snapshots', value: data.savedDesigns.length, icon: Layers },
            {
              label: 'Studio Quote Requests',
              value: data.inquiries.filter((i) => i.source === 'design-studio').length,
              icon: FileText,
            },
          ].map((kpi) => (
            <div key={kpi.label} className="border border-[#E2E2E2] bg-white p-5">
              <div className="flex items-center justify-between text-[#666666]">
                <span className="text-[11px] font-medium tracking-[0.08em] uppercase">
                  {kpi.label}
                </span>
                <kpi.icon className="h-4 w-4 text-black" />
              </div>
              <div className="font-display mt-3 text-3xl font-bold text-black tabular-nums">
                {kpi.value}
              </div>
            </div>
          ))}
        </div>

        {/* Most Customized Products, Fabrics & Colors */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="border border-[#E2E2E2] bg-white p-6">
            <h3 className="font-display text-xs font-bold tracking-[0.14em] text-black uppercase">
              Most Customized Product Types
            </h3>
            {studioStats.topProducts.length === 0 ? (
              <p className="mt-4 text-xs text-[#666666]">
                No studio selections recorded yet. Open the Design Studio to track live activity.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {studioStats.topProducts.map((p) => (
                  <div key={p.name}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-black">{p.name}</span>
                      <span className="font-mono text-[#555555] tabular-nums">
                        {p.percent}% ({p.count})
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full bg-[#EFEFEF]">
                      <div className="h-full bg-black" style={{ width: `${Math.max(4, p.percent)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border border-[#E2E2E2] bg-white p-6">
            <h3 className="font-display text-xs font-bold tracking-[0.14em] text-black uppercase">
              Most Popular Fabrics
            </h3>
            {studioStats.topFabrics.length === 0 ? (
              <p className="mt-4 text-xs text-[#666666]">No fabric selections recorded yet.</p>
            ) : (
              <ul className="mt-4 divide-y divide-[#EEEEEE] text-xs">
                {studioStats.topFabrics.map((f) => (
                  <li key={f.name} className="flex items-center justify-between py-2.5">
                    <span className="font-medium text-black">{f.name}</span>
                    <span className="font-mono text-[#555555] tabular-nums">{f.count} picks</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border border-[#E2E2E2] bg-white p-6">
            <h3 className="font-display text-xs font-bold tracking-[0.14em] text-black uppercase">
              Most Selected Garment Colors
            </h3>
            {studioStats.topColors.length === 0 ? (
              <p className="mt-4 text-xs text-[#666666]">No color selections recorded yet.</p>
            ) : (
              <ul className="mt-4 divide-y divide-[#EEEEEE] text-xs">
                {studioStats.topColors.map((c) => (
                  <li key={c.name} className="flex items-center justify-between py-2.5">
                    <span className="flex items-center gap-2.5 font-medium text-black">
                      <span
                        className="inline-block h-4 w-4 border border-black/25"
                        style={{ backgroundColor: c.hex }}
                      />
                      {c.name}
                    </span>
                    <span className="font-mono text-[#555555] tabular-nums">{c.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Mockup Gallery & Saved Designs Log */}
        <div className="border border-[#E2E2E2] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E2E2] pb-3">
            <h3 className="font-display text-sm font-bold tracking-[0.14em] text-black uppercase">
              Mockup Gallery &amp; Saved Designs Log ({data.savedDesigns.length})
            </h3>
            <span className="text-[11px] text-[#666666]">
              Synced from customer Custom Design Studio sessions
            </span>
          </div>

          {data.savedDesigns.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#666666]">
              Saved customer designs and quote mockups will appear here with thumbnail previews, reference IDs, fabric specs, and contact info.
            </div>
          ) : (
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {data.savedDesigns.map((d) => {
                const quote = linkedInquiry(d.referenceId);
                return (
                  <article key={d.referenceId} className="flex flex-col border border-[#E2E2E2] bg-[#FAFAFA]">
                    <div className="flex aspect-[4/3] items-center justify-center overflow-hidden border-b border-[#E2E2E2] bg-[#F2F2F2]">
                      {d.previewDataUrl ? (
                        <img
                          src={d.previewDataUrl}
                          alt={`${d.productName} mockup ${d.referenceId}`}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <div className="text-center text-[11px] text-[#777777]">
                          <div
                            className="mx-auto mb-2 h-8 w-8 border border-black/25"
                            style={{ backgroundColor: d.bodyColorHex }}
                          />
                          {d.productName}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-4 text-xs">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-black">{d.referenceId}</span>
                          <span className="text-[10px] text-[#666666]">{d.savedAt}</span>
                        </div>
                        <div className="font-display text-sm font-bold text-black">
                          {d.subCategoryName || d.productName}
                        </div>
                        {d.subCategoryName && d.subCategoryName !== d.productName && (
                          <div className="text-[11px] text-[#666666]">{d.productName}</div>
                        )}
                        <div className="text-[#444444]">
                          {d.fabricName} · {d.gsm} GSM
                          {d.patternName ? ` · ${d.patternName}` : ''}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[#444444]">
                          {d.panels ? (
                            PANEL_LABELS.filter((p) => d.panels?.[p.key]).map((p) => (
                              <span
                                key={p.key}
                                title={`${p.label}: ${d.panels?.[p.key]}`}
                                className="inline-block h-3 w-3 border border-black/25"
                                style={{ backgroundColor: d.panels?.[p.key] }}
                              />
                            ))
                          ) : (
                            <span
                              className="inline-block h-3 w-3 border border-black/25"
                              style={{ backgroundColor: d.bodyColorHex }}
                            />
                          )}
                          <span className="ml-1">{d.bodyColorName}</span>
                          <span>·</span>
                          <span>{d.logoPlacementLabel}</span>
                        </div>
                        {quote && (
                          <div className="mt-2 border-t border-[#E2E2E2] pt-2 text-[11px] text-black">
                            <div className="font-semibold">{quote.customerName} ({quote.companyName})</div>
                            <div className="text-[#555555]">{quote.email}</div>
                          </div>
                        )}
                      </div>
                      <div className="mt-4 flex gap-2 border-t border-[#E2E2E2] pt-3">
                        <button
                          type="button"
                          onClick={() => setSelectedDesign(d)}
                          className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1 border border-black text-[10px] font-semibold uppercase hover:bg-black hover:text-white"
                        >
                          <Eye className="h-3 w-3" />
                          Inspect
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void import('../../utils/techPackPdf').then(({ downloadSavedDesignTechPack }) =>
                              downloadSavedDesignTechPack(d),
                            );
                          }}
                          className="inline-flex h-8 cursor-pointer items-center justify-center gap-1 border border-black bg-black px-2.5 text-[10px] font-semibold text-white uppercase hover:bg-[#333333]"
                          aria-label="Download Tech Pack PDF"
                        >
                          <FileText className="h-3 w-3" />
                          Tech Pack
                        </button>
                        {d.previewDataUrl && (
                          <button
                            type="button"
                            onClick={() => downloadMockup(d)}
                            className="inline-flex h-8 cursor-pointer items-center justify-center gap-1 border border-black/30 px-2 text-[10px] font-semibold uppercase hover:border-black"
                            aria-label="Download mockup PNG"
                          >
                            <Download className="h-3 w-3" />
                            PNG
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Inspect Modal */}
        {selectedDesign && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-black bg-white p-6">
              <div className="flex items-start justify-between gap-4 border-b border-black pb-3">
                <div>
                  <div className="font-mono text-[11px] text-[#666666]">{selectedDesign.referenceId}</div>
                  <h3 className="font-display text-lg font-bold uppercase">{selectedDesign.productName}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDesign(null)}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-black/25 hover:bg-black hover:text-white"
                  aria-label="Close mockup preview"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {selectedDesign.previewDataUrl && (
                <div className="mt-4 border border-[#E2E2E2] bg-[#F2F2F2] p-2">
                  <img
                    src={selectedDesign.previewDataUrl}
                    alt={selectedDesign.productName}
                    className="max-h-[380px] w-full object-contain"
                  />
                </div>
              )}
              <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
                <div><dt className="text-[#666666]">Category</dt><dd className="font-semibold">{selectedDesign.categoryName}</dd></div>
                <div><dt className="text-[#666666]">Sub-Category</dt><dd className="font-semibold">{selectedDesign.subCategoryName || selectedDesign.productName}</dd></div>
                <div><dt className="text-[#666666]">Fabric &amp; GSM</dt><dd className="font-semibold">{selectedDesign.fabricName} · {selectedDesign.gsm} GSM</dd></div>
                <div><dt className="text-[#666666]">Pattern Style</dt><dd className="font-semibold">{selectedDesign.patternName || 'Solid'}</dd></div>
                <div><dt className="text-[#666666]">Primary Color</dt><dd className="font-semibold">{selectedDesign.bodyColorName} ({selectedDesign.bodyColorHex})</dd></div>
                <div><dt className="text-[#666666]">Accent Panel</dt><dd className="font-semibold">{selectedDesign.accentColorName} ({selectedDesign.accentColorHex})</dd></div>
                <div><dt className="text-[#666666]">Logo Placement</dt><dd className="font-semibold">{selectedDesign.logoPlacementLabel}</dd></div>
                <div><dt className="text-[#666666]">Branding Method</dt><dd className="font-semibold">{selectedDesign.brandingMethodName}</dd></div>
              </dl>
              {selectedDesign.panels && (
                <div className="mt-4 border-t border-[#E2E2E2] pt-3">
                  <div className="mb-2 text-[10px] font-bold tracking-[0.12em] text-[#666666] uppercase">
                    Panel HEX Breakdown
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {PANEL_LABELS.map((p) => {
                      const hex = selectedDesign.panels?.[p.key];
                      if (!hex) return null;
                      return (
                        <div key={p.key} className="flex items-center gap-2 border border-[#E2E2E2] p-2 text-[11px]">
                          <span className="h-4 w-4 shrink-0 border border-black/25" style={{ backgroundColor: hex }} />
                          <div className="min-w-0">
                            <div className="truncate font-semibold">{p.label}</div>
                            <div className="font-mono text-[10px] text-[#666666]">{hex.toUpperCase()}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              <div className="mt-5 flex flex-wrap gap-2 border-t border-[#E2E2E2] pt-4">
                <button
                  type="button"
                  onClick={() => {
                    void import('../../utils/techPackPdf').then(({ downloadSavedDesignTechPack }) =>
                      downloadSavedDesignTechPack(selectedDesign),
                    );
                  }}
                  className="inline-flex h-10 cursor-pointer items-center gap-2 bg-black px-5 text-xs font-semibold text-white uppercase hover:bg-[#333333]"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Download Tech Pack PDF
                </button>
                {selectedDesign.previewDataUrl && (
                  <button
                    type="button"
                    onClick={() => downloadMockup(selectedDesign)}
                    className="inline-flex h-10 cursor-pointer items-center gap-2 border border-black px-4 text-xs font-semibold uppercase hover:bg-[#F2F2F2]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download PNG Mockup
                  </button>
                )}
              </div>
              {(() => {
                const quote = linkedInquiry(selectedDesign.referenceId);
                if (!quote) return null;
                return (
                  <div className="mt-5 border-t border-[#E2E2E2] pt-4 text-xs">
                    <div className="font-display font-bold uppercase">Linked Quote Specification</div>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      <div>Customer: {quote.customerName}</div>
                      <div>Company: {quote.companyName}</div>
                      <div>Email: {quote.email}</div>
                      <div>Quantity: {quote.quantity}</div>
                      <div>Country: {quote.destinationCountry}</div>
                      <div>Status: {quote.status || 'New'}</div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black pb-4">
        <div>
          <div className="text-[11px] font-medium tracking-[0.16em] text-[#666666] uppercase">
            Live Session &amp; Conversion Telemetry
          </div>
          <h2 className="font-display mt-1 text-2xl font-bold uppercase">
            Real-Time Visitor &amp; Click Analytics
          </h2>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex h-9 cursor-pointer items-center gap-2 border border-black px-4 text-[11px] font-semibold tracking-[0.1em] uppercase hover:bg-[#F2F2F2]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh Live Data
        </button>
      </div>

      {/* Primary Traffic Overview Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Active Live Visitors', value: totals.activeLiveVisitors, sub: 'Last 2 min heartbeats' },
          { label: 'Daily Visitors', value: totals.dailyVisitors, sub: 'Last 24 hours' },
          { label: 'Weekly / Monthly', value: `${totals.weeklyVisitors} / ${totals.monthlyVisitors}`, sub: `All-time: ${totals.allTimeVisitors}` },
          { label: 'Page Views & Avg Time', value: totals.totalPageViews, sub: `Avg session: ${formatDuration(totals.avgSessionDurationSec)}` },
        ].map((card) => (
          <div key={card.label} className="border border-[#E2E2E2] bg-white p-5">
            <div className="text-[11px] font-medium tracking-[0.08em] text-[#666666] uppercase">
              {card.label}
            </div>
            <div className="font-display mt-2.5 text-3xl font-bold text-black tabular-nums">
              {card.value}
            </div>
            <div className="mt-1 text-[11px] text-[#666666]">{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Click-Through Rate & Conversion Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'WhatsApp Clicks', value: totals.whatsappClicks, meta: `${totals.whatsappCtr}% CTR`, icon: MessageCircle },
          { label: 'Alibaba TrustPass Clicks', value: totals.alibabaClicks, meta: `${totals.alibabaCtr}% CTR`, icon: ExternalLink },
          { label: 'Email Inquiry Clicks', value: totals.emailClicks, meta: `${totals.emailCtr}% CTR`, icon: Mail },
          { label: 'Total PDF Downloads', value: totals.totalPdfDownloads, meta: 'Across 9 catalogs', icon: Download },
        ].map((c) => (
          <div key={c.label} className="border border-black bg-black p-5 text-white">
            <div className="flex items-center justify-between text-neutral-400">
              <span className="text-[10px] font-semibold tracking-[0.12em] uppercase">{c.label}</span>
              <c.icon className="h-4 w-4 text-white" />
            </div>
            <div className="mt-2.5 flex items-baseline justify-between">
              <span className="font-display text-3xl font-bold tabular-nums">{c.value}</span>
              <span className="font-mono text-xs text-neutral-300 tabular-nums">{c.meta}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Interactive Monochrome Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="border border-[#E2E2E2] bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#EEEEEE] pb-3">
            <h3 className="font-display text-xs font-bold tracking-[0.14em] uppercase">
              Traffic Trends (Last 7 Days)
            </h3>
            <span className="text-[10px] text-[#666666]">Visitors vs Page Views</span>
          </div>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trafficTrends}>
                <CartesianGrid stroke="#E8E8E8" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#555' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#555' }} />
                <Tooltip contentStyle={{ borderColor: '#000', fontSize: 12 }} />
                <Area type="monotone" dataKey="pageViews" name="Page Views" stroke="#000000" fill="#111111" fillOpacity={0.14} strokeWidth={2} />
                <Area type="monotone" dataKey="visitors" name="Visitors" stroke="#555555" fill="#888888" fillOpacity={0.15} strokeWidth={1.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="border border-[#E2E2E2] bg-white p-6 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#EEEEEE] pb-3">
            <h3 className="font-display text-xs font-bold tracking-[0.14em] uppercase">
              Peak Activity Hours
            </h3>
            <span className="text-[10px] text-[#666666]">24h distribution</span>
          </div>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={peakHours}>
                <CartesianGrid stroke="#EEEEEE" vertical={false} />
                <XAxis dataKey="hour" interval={3} tick={{ fontSize: 10, fill: '#555' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#555' }} />
                <Tooltip contentStyle={{ borderColor: '#000', fontSize: 12 }} />
                <Bar dataKey="activity" name="Events" fill="#111111" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Visited Pages + Geo Breakdown + PDF Download Breakdown */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="border border-[#E2E2E2] bg-white p-6">
          <h3 className="font-display text-xs font-bold tracking-[0.14em] uppercase">
            Top Visited Pages
          </h3>
          {topPages.length === 0 ? (
            <p className="mt-4 text-xs text-[#666666]">Browse the storefront to capture live route views.</p>
          ) : (
            <div className="mt-4 h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topPages} layout="vertical">
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: '#555' }} />
                  <YAxis type="category" dataKey="page" width={110} tick={{ fontSize: 10, fill: '#222' }} />
                  <Tooltip contentStyle={{ borderColor: '#000', fontSize: 12 }} />
                  <Bar dataKey="views" name="Views" fill="#000000" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="border border-[#E2E2E2] bg-white p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xs font-bold tracking-[0.14em] uppercase">
              Visitor Country Breakdown
            </h3>
            <Globe className="h-4 w-4 text-[#555555]" />
          </div>
          {geoBreakdown.length === 0 ? (
            <p className="mt-4 text-xs text-[#666666]">No geographic sessions logged yet.</p>
          ) : (
            <ul className="mt-4 space-y-2.5 text-xs">
              {geoBreakdown.map((g) => (
                <li key={g.country}>
                  <div className="flex justify-between">
                    <span className="font-medium text-black">{g.country}</span>
                    <span className="font-mono text-[#555555] tabular-nums">
                      {g.visitors} ({g.share}%)
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full bg-[#EFEFEF]">
                    <div className="h-full bg-black" style={{ width: `${Math.max(4, g.share)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-[10px] text-[#777777]">
            Detected via request geo headers or browser locale fallback when proxy headers are absent.
          </p>
        </div>

        <div className="border border-[#E2E2E2] bg-white p-6">
          <h3 className="font-display text-xs font-bold tracking-[0.14em] uppercase">
            PDF Downloads Per Catalog
          </h3>
          <ul className="mt-4 divide-y divide-[#EEEEEE] text-xs">
            {pdfDownloadsByCatalog.map((item) => (
              <li key={item.catalogId} className="flex items-center justify-between py-2">
                <span className={item.catalogId === 'master' ? 'font-bold text-black' : 'text-[#333333]'}>
                  {item.label}
                </span>
                <span className="font-mono font-semibold text-black tabular-nums">
                  {item.downloads}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Recent Live Activity Log */}
      <div className="border border-[#E2E2E2] bg-white p-6">
        <h3 className="font-display text-xs font-bold tracking-[0.14em] uppercase">
          Live Event Stream (Last 30 Events)
        </h3>
        {data.recentEvents.length === 0 ? (
          <p className="mt-4 text-xs text-[#666666]">Waiting for visitor interactions...</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-black text-[10px] tracking-[0.1em] text-[#555555] uppercase">
                <tr>
                  <th className="py-2 pr-4">Time</th>
                  <th className="py-2 pr-4">Event</th>
                  <th className="py-2 pr-4">Path / Item</th>
                  <th className="py-2">Region</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEEEEE]">
                {data.recentEvents.slice(0, 15).map((ev) => (
                  <tr key={ev.id}>
                    <td className="py-2 pr-4 font-mono text-[11px] text-[#666666] tabular-nums">
                      {new Date(ev.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="py-2 pr-4 font-medium text-black uppercase">{ev.type.replace(/_/g, ' ')}</td>
                    <td className="py-2 pr-4 text-[#444444]">{ev.label || ev.path}</td>
                    <td className="py-2 text-[#555555]">{ev.country}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
