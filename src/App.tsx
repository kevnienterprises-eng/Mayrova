import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { CATEGORIES, DEFAULT_CONTACT_CONFIG } from './data/catalogData';
import { HomePage } from './pages/HomePage';
import { AppRoute, CatalogId, CategorySlug, ContactConfig } from './types/catalog';
import { StudioConfigState } from './types/studio';
import { trackEvent } from './utils/analytics';
import {
  EMPTY_CATALOG_OVERRIDES,
  PublicCatalogOverrides,
  resolvePublicCatalog,
} from './utils/catalogResolver';
import { loadStudioConfig, saveStudioConfig } from './utils/studioStorage';

const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })),
);
const AdminControlCenterPage = lazy(() =>
  import('./pages/AdminControlCenterPage').then((m) => ({ default: m.AdminControlCenterPage })),
);
const CapabilitiesPage = lazy(() =>
  import('./pages/CapabilitiesPage').then((m) => ({ default: m.CapabilitiesPage })),
);
const CatalogsLibraryPage = lazy(() =>
  import('./pages/CatalogsLibraryPage').then((m) => ({ default: m.CatalogsLibraryPage })),
);
const CategoryPage = lazy(() =>
  import('./pages/CategoryPage').then((m) => ({ default: m.CategoryPage })),
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })),
);
const DesignStudioPage = lazy(() =>
  import('./pages/DesignStudioPage').then((m) => ({ default: m.DesignStudioPage })),
);
const FlipbookPage = lazy(() =>
  import('./pages/FlipbookPage').then((m) => ({ default: m.FlipbookPage })),
);
const ProductDetailPage = lazy(() =>
  import('./pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage })),
);

const CONTACT_STORAGE_KEY = 'mayrova_contact_config_v1';

const RouteFallback: React.FC = () => (
  <div className="mx-auto flex min-h-[50vh] max-w-[1440px] items-center justify-center px-6 py-20 text-xs font-semibold tracking-[0.16em] text-[#555555] uppercase">
    Loading...
  </div>
);

function parseHashRoute(hash: string): AppRoute {
  const clean = hash.replace(/^#\/?/, '').trim();
  if (!clean) return { view: 'home' };
  const parts = clean.split('/');
  const head = parts[0];

  if (head === 'about') return { view: 'about' };
  if (head === 'capabilities') return { view: 'capabilities' };
  if (head === 'catalogs') return { view: 'catalogs' };
  if (head === 'studio') {
    const valid = parts[1] ? CATEGORIES.find((c) => c.slug === parts[1]) : undefined;
    return { view: 'studio', categorySlug: valid?.slug };
  }
  if (head === 'admin') {
    const sub = parts[1] && parts[1] !== 'dashboard' ? parts[1] : 'overview';
    return { view: 'admin', section: sub };
  }
  if (head === 'contact') return { view: 'contact' };
  if (head === 'category' && parts[1]) {
    const valid = CATEGORIES.find((c) => c.slug === parts[1]);
    if (valid) return { view: 'category', slug: valid.slug };
  }
  if (head === 'product' && parts[1]) {
    return { view: 'product', productId: parts[1] };
  }
  if (head === 'flipbook') {
    const candidate = parts[1];
    if (
      candidate === 'master' ||
      CATEGORIES.some((c) => c.slug === (candidate as CategorySlug))
    ) {
      return { view: 'flipbook', catalogId: candidate as CatalogId };
    }
    return { view: 'flipbook', catalogId: 'master' };
  }
  return { view: 'home' };
}

function routeToHash(route: AppRoute): string {
  switch (route.view) {
    case 'home':
      return '#/';
    case 'about':
      return '#/about';
    case 'capabilities':
      return '#/capabilities';
    case 'catalogs':
      return '#/catalogs';
    case 'studio':
      return route.categorySlug ? `#/studio/${route.categorySlug}` : '#/studio';
    case 'admin':
      return route.section && route.section !== 'overview'
        ? `#/admin/${route.section}`
        : '#/admin/dashboard';
    case 'contact':
      return '#/contact';
    case 'category':
      return `#/category/${route.slug}`;
    case 'product':
      return `#/product/${route.productId}`;
    case 'flipbook':
      return `#/flipbook/${route.catalogId}`;
  }
}

function getInitialRoute(): AppRoute {
  if (!window.location.hash && window.location.pathname.startsWith('/admin')) {
    const parts = window.location.pathname.replace(/^\/+/, '').split('/');
    const sub = parts[1] && parts[1] !== 'dashboard' ? parts[1] : 'overview';
    return { view: 'admin', section: sub };
  }
  return parseHashRoute(window.location.hash);
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => getInitialRoute());
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [contact, setContact] = useState<ContactConfig>(() => {
    try {
      const saved = localStorage.getItem(CONTACT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          whatsappLink: parsed.whatsappLink || DEFAULT_CONTACT_CONFIG.whatsappLink,
          emailAddress: parsed.emailAddress || DEFAULT_CONTACT_CONFIG.emailAddress,
          alibabaUrl: parsed.alibabaUrl || DEFAULT_CONTACT_CONFIG.alibabaUrl,
          websiteUrl: parsed.websiteUrl || DEFAULT_CONTACT_CONFIG.websiteUrl,
          phoneDisplay: parsed.phoneDisplay && !String(parsed.phoneDisplay).includes('[')
            ? parsed.phoneDisplay
            : DEFAULT_CONTACT_CONFIG.phoneDisplay,
        };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_CONTACT_CONFIG;
  });
  const [studioConfig, setStudioConfig] = useState<StudioConfigState>(() => loadStudioConfig());
  const [catalogOverrides, setCatalogOverrides] =
    useState<PublicCatalogOverrides>(EMPTY_CATALOG_OVERRIDES);

  const { categories: visibleCategories, products: visibleProducts } = useMemo(
    () => resolvePublicCatalog(catalogOverrides),
    [catalogOverrides],
  );

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute((prev) => {
        const next = parseHashRoute(window.location.hash);
        if (next.view === 'contact' && prev.view === 'contact') return prev;
        return next;
      });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleNavigate = useCallback((next: AppRoute) => {
    setRoute(next);
    const nextHash = routeToHash(next);
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleUpdateContact = useCallback((next: ContactConfig) => {
    setContact(next);
    try {
      localStorage.setItem(CONTACT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleUpdateStudioConfig = useCallback((next: StudioConfigState) => {
    setStudioConfig(next);
    saveStudioConfig(next);
  }, []);

  const refreshPublicConfig = useCallback(async () => {
    try {
      const [pubRes, studioRes] = await Promise.all([
        fetch('/api/public-config'),
        fetch('/api/studio-config'),
      ]);
      if (pubRes.ok) {
        const json = await pubRes.json();
        if (json.contact) {
          setContact((prev) => ({
            ...prev,
            ...json.contact,
          }));
        }
        setCatalogOverrides({
          categoryControls: Array.isArray(json.categoryControls) ? json.categoryControls : [],
          productOverrides: Array.isArray(json.productOverrides) ? json.productOverrides : [],
          deletedProductIds: Array.isArray(json.deletedProductIds) ? json.deletedProductIds : [],
        });
      }
      if (studioRes.ok) {
        const studioJson = await studioRes.json();
        if (studioJson.studioConfig) {
          setStudioConfig(studioJson.studioConfig as StudioConfigState);
        }
      }
    } catch {
      // non-blocking fallback to localStorage cache
    }
  }, []);

  useEffect(() => {
    void refreshPublicConfig();
  }, [refreshPublicConfig]);

  // Real-time pageview analytics (skips admin console itself)
  useEffect(() => {
    if (route.view === 'admin') return;
    trackEvent('pageview', {
      path: routeToHash(route),
      inStudio: route.view === 'studio',
    });
  }, [route]);

  // Real-time active visitor heartbeat every 30s
  useEffect(() => {
    const sendHeartbeat = () => {
      if (route.view === 'admin') return;
      trackEvent('heartbeat', {
        path: routeToHash(route),
        inStudio: route.view === 'studio',
      });
    };
    const interval = window.setInterval(sendHeartbeat, 30_000);
    return () => window.clearInterval(interval);
  }, [route]);

  return (
    <div className="flex min-h-screen flex-col bg-white text-black">
      <Header
        route={route}
        contact={contact}
        firstCategorySlug={visibleCategories[0]?.slug}
        onNavigate={handleNavigate}
      />

      <main className="flex-1">
        <Suspense fallback={<RouteFallback />}>
          {route.view === 'home' && (
            <HomePage
              contact={contact}
              categories={visibleCategories}
              products={visibleProducts}
              onNavigate={handleNavigate}
              onToast={showToast}
            />
          )}
          {route.view === 'about' && (
            <AboutPage
              contact={contact}
              categories={visibleCategories}
              onNavigate={handleNavigate}
            />
          )}
          {route.view === 'capabilities' && (
            <CapabilitiesPage contact={contact} onNavigate={handleNavigate} />
          )}
          {route.view === 'category' && (
            <CategoryPage
              slug={route.slug}
              contact={contact}
              categories={visibleCategories}
              onNavigate={handleNavigate}
              onToast={showToast}
            />
          )}
          {route.view === 'product' && (
            <ProductDetailPage
              productId={route.productId}
              contact={contact}
              studioConfig={studioConfig}
              categories={visibleCategories}
              products={visibleProducts}
              onNavigate={handleNavigate}
              onToast={showToast}
            />
          )}
          {route.view === 'studio' && (
            <DesignStudioPage
              studioConfig={studioConfig}
              contact={contact}
              initialCategory={route.categorySlug}
              onNavigate={handleNavigate}
              onToast={showToast}
            />
          )}
          {route.view === 'admin' && (
            <AdminControlCenterPage
              studioConfig={studioConfig}
              onUpdateStudioConfig={handleUpdateStudioConfig}
              onSyncPublicContact={handleUpdateContact}
              onPublicSettingsChanged={() => void refreshPublicConfig()}
              onToast={showToast}
              initialSection={route.section}
            />
          )}
          {route.view === 'flipbook' && (
            <FlipbookPage
              initialCatalogId={route.catalogId}
              contact={contact}
              categories={visibleCategories}
              onNavigate={handleNavigate}
              onToast={showToast}
            />
          )}
          {route.view === 'catalogs' && (
            <CatalogsLibraryPage
              contact={contact}
              categories={visibleCategories}
              onNavigate={handleNavigate}
              onToast={showToast}
            />
          )}
          {route.view === 'contact' && (
            <ContactPage
              contact={contact}
              categories={visibleCategories}
              prefillCategory={route.prefillCategory}
              prefillProduct={route.prefillProduct}
              prefillColor={route.prefillColor}
              onToast={showToast}
            />
          )}
        </Suspense>
      </main>

      <Footer contact={contact} categories={visibleCategories} onNavigate={handleNavigate} />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-5 bottom-5 z-50 border border-white/15 bg-black px-5 py-3 text-xs font-medium tracking-[0.06em] text-white shadow-2xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
