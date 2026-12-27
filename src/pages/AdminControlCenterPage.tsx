import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Box,
  Inbox,
  LayoutGrid,
  Lock,
  LogOut,
  Palette,
  Settings,
  ShieldCheck,
  Sliders,
  Upload,
} from 'lucide-react';
import { AdminAnalyticsPanel } from '../components/admin/AdminAnalyticsPanel';
import { AdminCatalogAndPdfPanel } from '../components/admin/AdminCatalogAndPdfPanel';
import { AdminManagerPage } from './AdminManagerPage';
import { ALL_PRODUCTS, BRAND_LOGO_PATH } from '../data/catalogData';
import { AdminManagedSettings, AnalyticsOverviewResponse } from '../types/admin';
import { ContactConfig } from '../types/catalog';
import { GarmentAngle, ProductAngleAsset, StudioConfigState, Viewer360Calibration } from '../types/studio';
import {
  adminFetch,
  saveStudioConfigToServer,
  setAdminSessionToken,
  uploadAdminMedia,
} from '../utils/adminApi';

interface AdminControlCenterPageProps {
  studioConfig: StudioConfigState;
  onUpdateStudioConfig: (next: StudioConfigState) => void;
  onSyncPublicContact: (next: ContactConfig) => void;
  onPublicSettingsChanged: () => void;
  onToast: (message: string) => void;
  initialSection?: string;
}

type AdminSection =
  | 'overview'
  | 'studio'
  | 'inquiries'
  | 'catalog'
  | 'assets'
  | 'configurator'
  | 'pdf'
  | 'settings';

const NAV_ITEMS: { id: AdminSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Analytics & Traffic', icon: BarChart3 },
  { id: 'studio', label: 'Design Studio Log', icon: Palette },
  { id: 'inquiries', label: 'Inquiries & RFQs', icon: Inbox },
  { id: 'catalog', label: 'Categories & Products', icon: LayoutGrid },
  { id: 'assets', label: '360° & 3D Assets', icon: Box },
  { id: 'configurator', label: 'Studio Configurator', icon: Sliders },
  { id: 'pdf', label: 'PDF & Watermark', icon: ShieldCheck },
  { id: 'settings', label: 'Contact & Trade', icon: Settings },
];

const EIGHT_ANGLES: { key: keyof Pick<ProductAngleAsset, 'frontImageUrl' | 'front45LeftUrl' | 'leftImageUrl' | 'rearLeftUrl' | 'backImageUrl' | 'rearRightUrl' | 'rightImageUrl' | 'front45RightUrl'>; label: string }[] = [
  { key: 'frontImageUrl', label: 'Front (0°)' },
  { key: 'front45LeftUrl', label: '45° Left' },
  { key: 'leftImageUrl', label: 'Side Left (90°)' },
  { key: 'rearLeftUrl', label: 'Rear Left' },
  { key: 'backImageUrl', label: 'Back (180°)' },
  { key: 'rearRightUrl', label: 'Rear Right' },
  { key: 'rightImageUrl', label: 'Side Right (270°)' },
  { key: 'front45RightUrl', label: '45° Right' },
];

export const AdminControlCenterPage: React.FC<AdminControlCenterPageProps> = ({
  studioConfig,
  onUpdateStudioConfig,
  onSyncPublicContact,
  onPublicSettingsChanged,
  onToast,
  initialSection,
}) => {
  const validInitial = NAV_ITEMS.some((n) => n.id === initialSection)
    ? (initialSection as AdminSection)
    : 'overview';
  const [section, setSection] = useState<AdminSection>(validInitial);
  const [overview, setOverview] = useState<AnalyticsOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [authRequired, setAuthRequired] = useState(false);
  const [setupRequired, setSetupRequired] = useState(false);
  const [misconfigured, setMisconfigured] = useState(false);
  const [accessKey, setAccessKey] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);

  // 8-angle & calibration state
  const [assetSkuId, setAssetSkuId] = useState<string>(ALL_PRODUCTS[0]?.id ?? '');

  const fetchOverview = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    else setRefreshing(true);
    try {
      const res = await adminFetch('/api/admin/overview');
      if (res.status === 503) {
        const err = await res.json().catch(() => ({}));
        setMisconfigured(Boolean(err.misconfigured));
        setAuthRequired(true);
        setOverview(null);
        return;
      }
      if (res.status === 401) {
        const err = await res.json().catch(() => ({}));
        setMisconfigured(false);
        setSetupRequired(Boolean(err.setupRequired));
        setAuthRequired(true);
        setOverview(null);
        return;
      }
      if (!res.ok) throw new Error('Failed to load overview');
      const json = (await res.json()) as AnalyticsOverviewResponse;
      setAuthRequired(false);
      setSetupRequired(false);
      setMisconfigured(false);
      setOverview(json);
    } catch {
      if (!quiet) onToast('Unable to load admin analytics from server.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [onToast]);

  useEffect(() => {
    void fetchOverview(false);
  }, [fetchOverview]);

  // Real-time 15s polling while viewing live dashboards
  useEffect(() => {
    if (authRequired || (section !== 'overview' && section !== 'studio')) return;
    const timer = window.setInterval(() => {
      void fetchOverview(true);
    }, 15000);
    return () => window.clearInterval(timer);
  }, [authRequired, section, fetchOverview]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    try {
      const res = await adminFetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessKey }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoginError(json.error || 'Invalid admin credentials.');
        return;
      }
      if (typeof json.token === 'string') setAdminSessionToken(json.token);
      setAccessKey('');
      setAuthRequired(false);
      setSetupRequired(false);
      void fetchOverview(false);
    } catch {
      setLoginError('Unable to reach server. Please try again.');
    }
  };

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (accessKey.trim().length < 12) {
      setLoginError('Choose a password of at least 12 characters.');
      return;
    }
    if (accessKey !== setupConfirm) {
      setLoginError('Passwords do not match.');
      return;
    }
    try {
      const res = await adminFetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: accessKey }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoginError(json.error || 'Unable to complete initial admin setup.');
        return;
      }
      if (typeof json.token === 'string') setAdminSessionToken(json.token);
      setAccessKey('');
      setSetupConfirm('');
      setAuthRequired(false);
      setSetupRequired(false);
      onToast('Admin password saved securely.');
      void fetchOverview(false);
    } catch {
      setLoginError('Unable to reach server. Please try again.');
    }
  };

  const handleLogout = async () => {
    try {
      await adminFetch('/api/admin/logout', { method: 'POST' });
    } catch {
      // clear local session token even if request fails
    }
    setAdminSessionToken(null);
    void fetchOverview(false);
  };

  const handleSaveSettings = async (partial: Partial<AdminManagedSettings>) => {
    try {
      const res = await adminFetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(partial),
      });
      if (!res.ok) {
        onToast('Could not save settings.');
        return;
      }
      const json = await res.json();
      if (partial.contact && json.settings?.contact) {
        onSyncPublicContact(json.settings.contact);
      }
      onPublicSettingsChanged();
      void fetchOverview(true);
    } catch {
      onToast('Unable to reach server to save settings.');
    }
  };

  const persistStudioConfig = useCallback(
    (next: StudioConfigState) => {
      onUpdateStudioConfig(next);
      void saveStudioConfigToServer(next).catch((err) => {
        onToast(err instanceof Error ? err.message : 'Saved locally; VPS sync failed.');
      });
    },
    [onUpdateStudioConfig, onToast],
  );

  const activeAsset: ProductAngleAsset = studioConfig.productAssets[assetSkuId] ?? {
    productId: assetSkuId,
    sequenceFrames: [],
    updatedAt: '',
  };

  const activeCal: Viewer360Calibration = activeAsset.calibration ?? {
    rotationSpeedMs: 110,
    autoRotateDefault: true,
    zoomSensitivity: 0.25,
    defaultAngle: 'front',
  };

  const handleEightAngleUpload = async (
    key: (typeof EIGHT_ANGLES)[number]['key'],
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const asset = await uploadAdminMedia({
        file,
        category: 'angles',
        productId: assetSkuId,
        slot: key,
      });
      const next: StudioConfigState = {
        ...studioConfig,
        productAssets: {
          ...studioConfig.productAssets,
          [assetSkuId]: {
            ...activeAsset,
            productId: assetSkuId,
            [key]: asset.url,
            updatedAt: new Date().toLocaleString(),
          },
        },
      };
      persistStudioConfig(next);
      onToast('Angle image saved to persistent VPS storage.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Invalid image file.');
    }
  };

  const updateCalibration = (patch: Partial<Viewer360Calibration>) => {
    persistStudioConfig({
      ...studioConfig,
      productAssets: {
        ...studioConfig.productAssets,
        [assetSkuId]: {
          ...activeAsset,
          productId: assetSkuId,
          calibration: { ...activeCal, ...patch },
          updatedAt: new Date().toLocaleString(),
        },
      },
    });
  };

  if (authRequired) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-6 py-16">
        <div className="w-full border border-black bg-white p-8">
          <div className="flex items-center gap-3 border-b border-[#E2E2E2] pb-4">
            <Lock className="h-5 w-5 text-black" />
            <div>
              <div className="text-[10px] font-semibold tracking-[0.16em] text-[#666666] uppercase">
                Restricted Back-Office
              </div>
              <h1 className="font-display text-lg font-bold uppercase">
                Mayrova Admin Control Center
              </h1>
            </div>
          </div>

          {misconfigured ? (
            <div className="mt-6 space-y-3 text-xs leading-relaxed text-[#333333]">
              <p className="font-semibold text-black">
                Admin access is locked (production secret missing).
              </p>
              <p>
                Set <code className="bg-[#F2F2F2] px-1.5 py-0.5 font-mono">ADMIN_ACCESS_KEY</code> inside your server <code className="bg-[#F2F2F2] px-1.5 py-0.5 font-mono">.env</code> file and restart the Node.js process with PM2.
              </p>
            </div>
          ) : setupRequired ? (
            <form onSubmit={handleBootstrap} className="mt-6 space-y-4">
              <p className="text-xs leading-relaxed text-[#555555]">
                No admin password is configured yet for this development preview. Choose a password (12+ characters) to lock the back-office, or set <code className="bg-[#F2F2F2] px-1 font-mono">ADMIN_ACCESS_KEY</code> in <code className="bg-[#F2F2F2] px-1 font-mono">.env</code>.
              </p>
              <label className="block space-y-1.5 text-xs">
                <span className="font-semibold uppercase">Create Admin Password</span>
                <input
                  type="password"
                  required
                  minLength={12}
                  value={accessKey}
                  onChange={(e) => setAccessKey(e.target.value)}
                  placeholder="Minimum 12 characters"
                  className="h-11 w-full border border-black/30 px-3 text-sm focus:border-black focus:outline-none"
                />
              </label>
              <label className="block space-y-1.5 text-xs">
                <span className="font-semibold uppercase">Confirm Password</span>
                <input
                  type="password"
                  required
                  minLength={12}
                  value={setupConfirm}
                  onChange={(e) => setSetupConfirm(e.target.value)}
                  placeholder="Re-enter password"
                  className="h-11 w-full border border-black/30 px-3 text-sm focus:border-black focus:outline-none"
                />
              </label>
              {loginError && <p className="text-xs text-red-700">{loginError}</p>}
              <button
                type="submit"
                className="h-11 w-full cursor-pointer bg-black text-xs font-semibold tracking-[0.14em] text-white uppercase hover:bg-[#333333]"
              >
                Save Password &amp; Sign In
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin}>
              <label className="mt-6 block space-y-1.5 text-xs">
                <span className="font-semibold uppercase">Admin Access Key</span>
                <input
                  type="password"
                  required
                  value={accessKey}
                  onChange={(e) => setAccessKey(e.target.value)}
                  placeholder="Enter server-configured key"
                  className="h-11 w-full border border-black/30 px-3 text-sm focus:border-black focus:outline-none"
                />
              </label>
              {loginError && <p className="mt-2 text-xs text-red-700">{loginError}</p>}
              <button
                type="submit"
                className="mt-5 h-11 w-full cursor-pointer bg-black text-xs font-semibold tracking-[0.14em] text-white uppercase hover:bg-[#333333]"
              >
                Sign In to Dashboard
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="view-enter min-h-[calc(100vh-4rem)] bg-[#F7F7F7] text-black">
      <div className="mx-auto flex max-w-[1440px] flex-col lg:flex-row">
        {/* Luxury Monochrome Sidebar */}
        <aside className="border-b border-[#262626] bg-black text-white lg:min-h-[calc(100vh-4rem)] lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0">
          <div className="flex items-center justify-between border-b border-white/15 px-5 py-5">
            <div className="flex items-center gap-2.5">
              <img
                src={BRAND_LOGO_PATH}
                alt=""
                referrerPolicy="no-referrer"
                className="h-7 w-7 rounded-full border border-white/25 object-cover"
              />
              <div>
                <div className="font-display text-xs font-bold tracking-[0.14em] uppercase">
                  Control Center
                </div>
                <div className="text-[10px] text-neutral-400">Mayrova Back-Office</div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="cursor-pointer text-neutral-400 hover:text-white"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>

          <nav className="flex gap-1 overflow-x-auto p-3 lg:flex-col" aria-label="Admin sections">
            {NAV_ITEMS.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap px-3.5 py-2.5 text-left text-xs font-medium transition-colors lg:w-full ${
                    active
                      ? 'bg-white text-black font-semibold'
                      : 'text-neutral-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {overview && !overview.envAuthConfigured && (
            <div className="mx-3 mb-4 hidden border border-white/20 bg-white/5 p-3 text-[10px] leading-relaxed text-neutral-300 lg:block">
              Tip: Set <code className="text-white">ADMIN_ACCESS_KEY</code> in server environment secrets before production deployment to require sign-in.
            </div>
          )}
        </aside>

        {/* Main Panel Workspace */}
        <div className="flex-1 p-5 sm:p-8">
          {loading || !overview ? (
            <div className="border border-[#E2E2E2] bg-white p-12 text-center text-xs text-[#555555]">
              Loading Mayrova Admin Control Center...
            </div>
          ) : (
            <>
              {(section === 'overview' || section === 'studio') && (
                <AdminAnalyticsPanel
                  mode={section}
                  data={overview}
                  refreshing={refreshing}
                  onRefresh={() => void fetchOverview(true)}
                />
              )}

              {(section === 'inquiries' || section === 'catalog' || section === 'pdf' || section === 'settings') && (
                <AdminCatalogAndPdfPanel
                  mode={section}
                  inquiries={overview.inquiries}
                  settings={overview.settings}
                  onSaveSettings={handleSaveSettings}
                  onRefresh={() => void fetchOverview(true)}
                  onToast={onToast}
                />
              )}

              {section === 'assets' && (
                <div className="space-y-8">
                  <div className="border-b border-black pb-4">
                    <div className="text-[11px] font-medium tracking-[0.16em] text-[#666666] uppercase">
                      Interactive Media Calibration
                    </div>
                    <h2 className="font-display mt-1 text-2xl font-bold uppercase">
                      360° Viewer &amp; 3D Asset Manager
                    </h2>
                  </div>

                  {/* 8-Angle Preset Assignment & Calibration */}
                  <div className="border border-[#E2E2E2] bg-white p-6">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EEEEEE] pb-4">
                      <h3 className="font-display text-xs font-bold tracking-[0.14em] uppercase">
                        8-Angle Assignment &amp; Viewer Calibration
                      </h3>
                      <select
                        value={assetSkuId}
                        onChange={(e) => setAssetSkuId(e.target.value)}
                        className="border border-black/25 bg-white px-3 py-1.5 text-xs"
                      >
                        {ALL_PRODUCTS.map((p) => (
                          <option key={p.id} value={p.id}>
                            [{p.code}] {p.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {EIGHT_ANGLES.map((slot) => (
                        <label
                          key={slot.key}
                          className="flex cursor-pointer flex-col items-center justify-center border border-dashed border-black/30 p-3 text-center text-[11px] hover:border-black"
                        >
                          <Upload className="mb-1 h-4 w-4" />
                          <span className="font-medium text-black">{slot.label}</span>
                          <span className="mt-0.5 text-[10px] text-[#666666]">
                            {activeAsset[slot.key] ? 'Assigned' : 'Empty'}
                          </span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="sr-only"
                            onChange={(e) => handleEightAngleUpload(slot.key, e)}
                          />
                        </label>
                      ))}
                    </div>

                    <div className="mt-6 grid gap-4 border-t border-[#EEEEEE] pt-4 text-xs sm:grid-cols-4">
                      <label className="space-y-1">
                        <span className="font-semibold uppercase">Rotation Speed ({activeCal.rotationSpeedMs}ms)</span>
                        <input
                          type="range"
                          min={50}
                          max={300}
                          step={10}
                          value={activeCal.rotationSpeedMs}
                          onChange={(e) => updateCalibration({ rotationSpeedMs: Number(e.target.value) })}
                          className="w-full accent-black"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold uppercase">Zoom Step ({activeCal.zoomSensitivity})</span>
                        <select
                          value={String(activeCal.zoomSensitivity)}
                          onChange={(e) => updateCalibration({ zoomSensitivity: Number(e.target.value) })}
                          className="w-full border border-black/25 bg-white px-2.5 py-1.5"
                        >
                          <option value="0.15">0.15× (Fine)</option>
                          <option value="0.25">0.25× (Standard)</option>
                          <option value="0.5">0.50× (Fast)</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold uppercase">Default Angle</span>
                        <select
                          value={activeCal.defaultAngle}
                          onChange={(e) => updateCalibration({ defaultAngle: e.target.value as GarmentAngle })}
                          className="w-full border border-black/25 bg-white px-2.5 py-1.5"
                        >
                          <option value="front">Front</option>
                          <option value="back">Back</option>
                          <option value="left">Left</option>
                          <option value="right">Right</option>
                        </select>
                      </label>
                      <label className="flex items-end gap-2 pb-1.5">
                        <input
                          type="checkbox"
                          checked={activeCal.autoRotateDefault}
                          onChange={(e) => updateCalibration({ autoRotateDefault: e.target.checked })}
                          className="h-4 w-4 accent-black"
                        />
                        <span className="font-semibold uppercase">Auto-Rotate on Hover</span>
                      </label>
                    </div>
                  </div>

                  {/* Full Sequence & GLB/GLTF Manager */}
                  <div className="border border-[#E2E2E2] bg-white">
                    <AdminManagerPage
                      studioConfig={studioConfig}
                      onUpdateConfig={persistStudioConfig}
                      onToast={onToast}
                    />
                  </div>
                </div>
              )}

              {section === 'configurator' && (
                <div className="space-y-6">
                  <div className="border-b border-black pb-4">
                    <div className="text-[11px] font-medium tracking-[0.16em] text-[#666666] uppercase">
                      Studio Libraries &amp; Mockup Layers
                    </div>
                    <h2 className="font-display mt-1 text-2xl font-bold uppercase">
                      Custom Design Studio Configurator
                    </h2>
                  </div>
                  <div className="border border-[#E2E2E2] bg-white">
                    <AdminManagerPage
                      studioConfig={studioConfig}
                      onUpdateConfig={persistStudioConfig}
                      onToast={onToast}
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
