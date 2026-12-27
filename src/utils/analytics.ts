import type { AnalyticsEventType } from '../types/admin';
import type { SavedDesignRecord } from '../types/studio';

const SESSION_KEY = 'mayrova_visitor_session_v1';

export function getVisitorSessionId(): string {
  try {
    let existing = sessionStorage.getItem(SESSION_KEY);
    if (!existing) {
      existing = `ses-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
      sessionStorage.setItem(SESSION_KEY, existing);
    }
    return existing;
  } catch {
    return `ses-${Date.now().toString(36)}`;
  }
}

function getBrowserCountryHint(): string {
  try {
    const lang = navigator.language || '';
    const region = lang.split('-')[1]?.toUpperCase();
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
    if (region && map[region]) return map[region];
    if (region) return region;
    return 'Global / Unknown';
  } catch {
    return 'Global / Unknown';
  }
}

export function trackEvent(
  type: AnalyticsEventType,
  options?: { path?: string; label?: string; meta?: string; inStudio?: boolean },
) {
  const payload = {
    type,
    sessionId: getVisitorSessionId(),
    path: options?.path ?? (window.location.hash || '#/'),
    label: options?.label,
    meta: options?.meta,
    country: getBrowserCountryHint(),
    inStudio: options?.inStudio ?? false,
  };

  try {
    void fetch('/api/track/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {
      // non-blocking analytics
    });
  } catch {
    // non-blocking analytics
  }
}

export function syncSavedDesignToServer(design: SavedDesignRecord) {
  try {
    void fetch('/api/designs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(design),
      keepalive: true,
    }).catch(() => {
      // non-blocking sync
    });
  } catch {
    // non-blocking sync
  }
}

export function syncInquiryToServer(payload: Record<string, unknown>) {
  try {
    void fetch('/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {
      // non-blocking sync
    });
  } catch {
    // non-blocking sync
  }
}
