import type { StudioConfigState } from '../types/studio';

export type MediaCategory = '360' | 'angles' | 'models' | 'artwork' | 'textures' | 'references';

export interface MediaAssetItem {
  id: string;
  category: MediaCategory;
  originalName: string;
  storedName: string;
  mimeType: string;
  sizeBytes: number;
  productId?: string;
  slot?: string;
  isPublic: boolean;
  url: string;
  createdAtMs: number;
  createdAt: string;
}

// Held strictly in JS memory (never persisted to localStorage or sessionStorage)
let inMemoryAdminToken: string | null = null;

export function setAdminSessionToken(token: string | null): void {
  inMemoryAdminToken = token && token.trim() ? token.trim() : null;
}

export function getAdminHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'MayrovaAdmin',
    ...(extra ?? {}),
  };
  if (inMemoryAdminToken) {
    headers.Authorization = `Bearer ${inMemoryAdminToken}`;
  }
  return headers;
}

export async function adminFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const customHeaders = init.headers as Record<string, string> | undefined;
  return fetch(url, {
    ...init,
    credentials: 'include',
    headers: getAdminHeaders(customHeaders),
  });
}

export async function uploadAdminMedia(params: {
  file: File;
  category: MediaCategory;
  productId?: string;
  slot?: string;
}): Promise<MediaAssetItem> {
  const form = new FormData();
  form.append('category', params.category);
  if (params.productId) form.append('productId', params.productId);
  if (params.slot) form.append('slot', params.slot);
  form.append('file', params.file);

  const res = await adminFetch('/api/admin/media', {
    method: 'POST',
    body: form,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.error || `Media upload failed (HTTP ${res.status}).`);
  }
  return json.asset as MediaAssetItem;
}

export async function listAdminMedia(category?: MediaCategory): Promise<MediaAssetItem[]> {
  const qs = category ? `?category=${encodeURIComponent(category)}` : '';
  const res = await adminFetch(`/api/admin/media${qs}`);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.error || 'Unable to load VPS media library.');
  }
  return (json.assets ?? []) as MediaAssetItem[];
}

export async function replaceAdminMedia(id: string, file: File): Promise<MediaAssetItem> {
  const form = new FormData();
  form.append('file', file);
  const res = await adminFetch(`/api/admin/media/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: form,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.error || 'Unable to replace media file.');
  }
  return json.asset as MediaAssetItem;
}

export async function deleteAdminMedia(id: string): Promise<void> {
  const res = await adminFetch(`/api/admin/media/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new Error(json.error || 'Unable to delete media file.');
  }
}

export async function saveStudioConfigToServer(
  studioConfig: StudioConfigState,
): Promise<StudioConfigState> {
  const res = await adminFetch('/api/admin/studio-config', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studioConfig }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.error || 'Unable to persist studio configuration to VPS.');
  }
  return json.studioConfig as StudioConfigState;
}

export async function importLegacyStudioConfigToServer(
  studioConfig: StudioConfigState,
): Promise<StudioConfigState> {
  const res = await adminFetch('/api/admin/studio-config/import-legacy', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studioConfig }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.error || 'Unable to migrate legacy studio data to VPS.');
  }
  return json.studioConfig as StudioConfigState;
}
