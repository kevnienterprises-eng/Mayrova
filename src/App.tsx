import React, { useCallback, useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { CATEGORIES, DEFAULT_CONTACT_CONFIG } from './data/catalogData';
import { AboutPage } from './pages/AboutPage';
import { AdminControlCenterPage } from './pages/AdminControlCenterPage';
import { CapabilitiesPage } from './pages/CapabilitiesPage';
import { CatalogsLibraryPage } from './pages/CatalogsLibraryPage';
import { CategoryPage } from './pages/CategoryPage';
import { ContactPage } from './pages/ContactPage';
import { DesignStudioPage } from './pages/DesignStudioPage';
import { FlipbookPage } from './pages/FlipbookPage';
import { HomePage } from './pages/HomePage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { AppRoute, CatalogId, CategorySlug, ContactConfig } from './types/catalog';
import { StudioConfigState } from './types/studio';
import { trackEvent } from './utils/analytics';
import { loadStudioConfig, saveStudioConfig } from './utils/studioStorage';

const CONTACT_STORAGE_KEY = 'mayrova_contact_config_v1';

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
      const res = await fetch('/api/public-config');
      if (!res.ok) return;
      const json = await res.json();
      if (json.contact) {
        setContact((prev) => ({
          ...prev,
          ...json.contact,
        }));
      }
    } catch {
      // non-blocking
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
      <Header route={route} onNavigate={handleNavigate} />

      <main className="flex-1">
        {route.view === 'home' && (
          <HomePage contact={contact} onNavigate={handleNavigate} onToast={showToast} />
        )}
        {route.view === 'about' && <AboutPage contact={contact} onNavigate={handleNavigate} />}
        {route.view === 'capabilities' && (
          <CapabilitiesPage contact={contact} onNavigate={handleNavigate} />
        )}
        {route.view === 'category' && (
          <CategoryPage
            slug={route.slug}
            contact={contact}
            onNavigate={handleNavigate}
            onToast={showToast}
          />
        )}
        {route.view === 'product' && (
          <ProductDetailPage
            productId={route.productId}
            contact={contact}
            studioConfig={studioConfig}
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
            onNavigate={handleNavigate}
            onToast={showToast}
          />
        )}
        {route.view === 'catalogs' && (
          <CatalogsLibraryPage
            contact={contact}
            onNavigate={handleNavigate}
            onToast={showToast}
          />
        )}
        {route.view === 'contact' && (
          <ContactPage
            contact={contact}
            onUpdateContact={handleUpdateContact}
            prefillCategory={route.prefillCategory}
            prefillProduct={route.prefillProduct}
            prefillColor={route.prefillColor}
            onToast={showToast}
          />
        )}
      </main>

      <Footer contact={contact} onNavigate={handleNavigate} />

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
