import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { getDb, getStoragePaths } from './db';

export type MediaCategory = '360' | 'angles' | 'models' | 'artwork' | 'textures' | 'references';

export const ALLOWED_MEDIA_CATEGORIES = new Set<MediaCategory>([
  '360',
  'angles',
  'models',
  'artwork',
  'textures',
  'references',
]);

export interface MediaAssetRecord {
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

const IMAGE_MAX_BYTES = 8 * 1024 * 1024; // 8 MB
const MODEL_MAX_BYTES = 25 * 1024 * 1024; // 25 MB
const PDF_MAX_BYTES = 15 * 1024 * 1024; // 15 MB

function sanitizeDisplayName(raw: string): string {
  return path.basename(String(raw || 'upload'))
    .replace(/[\u0000-\u001F\u007F<>:"/\\|?*]/g, '_')
    .trim()
    .slice(0, 140) || 'upload';
}

export function sanitizeSvgBuffer(buf: Buffer): Buffer | null {
  const text = buf.toString('utf8');
  const lower = text.toLowerCase();
  const forbidden = [
    '<script',
    'javascript:',
    'vbscript:',
    '<foreignobject',
    '<iframe',
    '<embed',
    '<object',
    '<!entity',
    '<!doctype',
  ];
  if (forbidden.some((t) => lower.includes(t))) return null;
  if (/\son[a-z]+\s*=/i.test(text)) return null;
  if (!/<svg[\s>]/i.test(text)) return null;
  return Buffer.from(text, 'utf8');
}

function sniffMimeAndExt(
  category: MediaCategory,
  buffer: Buffer,
  originalName: string,
): { mimeType: string; ext: string; safeBuffer: Buffer } {
  const origExt = path.extname(originalName).toLowerCase().replace('.', '');

  // Check magic bytes for raster images
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    if (category === 'models') throw new Error('3D model uploads must be .glb or .gltf files.');
    return { mimeType: 'image/png', ext: 'png', safeBuffer: buffer };
  }

  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    if (category === 'models') throw new Error('3D model uploads must be .glb or .gltf files.');
    return { mimeType: 'image/jpeg', ext: 'jpg', safeBuffer: buffer };
  }

  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    if (category === 'models') throw new Error('3D model uploads must be .glb or .gltf files.');
    return { mimeType: 'image/webp', ext: 'webp', safeBuffer: buffer };
  }

  // PDF allowed only for customer references (catalog PDFs use dedicated pdf-upload endpoint)
  if (
    category === 'references' &&
    buffer.length >= 5 &&
    buffer.subarray(0, 5).toString('ascii') === '%PDF-'
  ) {
    return { mimeType: 'application/pdf', ext: 'pdf', safeBuffer: buffer };
  }

  // GLB binary magic: "glTF"
  if (category === 'models') {
    if (buffer.length >= 12 && buffer.subarray(0, 4).toString('ascii') === 'glTF') {
      return { mimeType: 'model/gltf-binary', ext: 'glb', safeBuffer: buffer };
    }
    if (origExt === 'gltf') {
      try {
        const parsed = JSON.parse(buffer.toString('utf8')) as Record<string, unknown>;
        if (parsed && typeof parsed === 'object' && 'asset' in parsed) {
          return { mimeType: 'model/gltf+json', ext: 'gltf', safeBuffer: buffer };
        }
      } catch {
        // invalid JSON
      }
    }
    throw new Error('Invalid 3D model. Upload a valid binary .glb or .gltf file.');
  }

  // SVG allowed strictly for artwork
  if (category === 'artwork' && (origExt === 'svg' || buffer.toString('utf8', 0, 256).toLowerCase().includes('<svg'))) {
    const clean = sanitizeSvgBuffer(buffer);
    if (!clean) {
      throw new Error('SVG contains unsupported or active script content.');
    }
    return { mimeType: 'image/svg+xml', ext: 'svg', safeBuffer: clean };
  }

  throw new Error(
    category === 'references'
      ? 'Unsupported reference file. Upload PNG, JPG, WEBP, or PDF.'
      : 'Unsupported file type. Verify the file is a valid PNG, JPG, WEBP, or safe SVG (artwork only).',
  );
}

function getMaxBytes(category: MediaCategory, mimeType: string): number {
  if (category === 'models') return MODEL_MAX_BYTES;
  if (mimeType === 'application/pdf') return PDF_MAX_BYTES;
  return IMAGE_MAX_BYTES;
}

function resolveSafeMediaPath(category: MediaCategory, storedName: string): string {
  const { mediaDir } = getStoragePaths();
  const catDir = path.resolve(mediaDir, category);
  const safeBase = path.basename(storedName);
  const resolved = path.resolve(catDir, safeBase);
  if (!resolved.startsWith(catDir + path.sep)) {
    throw new Error('Invalid media path.');
  }
  return resolved;
}

function mapRow(row: Record<string, unknown>): MediaAssetRecord {
  const id = String(row.id);
  const isPublic = Boolean(row.is_public);
  const createdAtMs = Number(row.created_at_ms);
  return {
    id,
    category: String(row.category) as MediaCategory,
    originalName: String(row.original_name),
    storedName: String(row.stored_name),
    mimeType: String(row.mime_type),
    sizeBytes: Number(row.size_bytes),
    productId: row.product_id ? String(row.product_id) : undefined,
    slot: row.slot ? String(row.slot) : undefined,
    isPublic,
    url: `/api/media/${id}`,
    createdAtMs,
    createdAt: new Date(createdAtMs).toISOString(),
  };
}

export function saveMediaFile(params: {
  category: MediaCategory;
  buffer: Buffer;
  originalName: string;
  productId?: string;
  slot?: string;
}): MediaAssetRecord {
  if (!ALLOWED_MEDIA_CATEGORIES.has(params.category)) {
    throw new Error('Invalid media category.');
  }
  if (!params.buffer || params.buffer.byteLength === 0) {
    throw new Error('Uploaded file is empty.');
  }

  const sanitizedName = sanitizeDisplayName(params.originalName);
  const { mimeType, ext, safeBuffer } = sniffMimeAndExt(params.category, params.buffer, sanitizedName);
  const maxBytes = getMaxBytes(params.category, mimeType);
  if (safeBuffer.byteLength > maxBytes) {
    throw new Error(`File exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB limit.`);
  }

  const id = crypto.randomUUID();
  const storedName = `${params.category}-${id}.${ext}`;
  const targetPath = resolveSafeMediaPath(params.category, storedName);

  // Atomic write via temp file
  const tmpPath = `${targetPath}.tmp`;
  fs.writeFileSync(tmpPath, safeBuffer, { mode: 0o640 });
  fs.renameSync(tmpPath, targetPath);

  const isPublic = params.category !== 'references';
  const now = Date.now();
  const productId = params.productId ? String(params.productId).slice(0, 100) : null;
  const slot = params.slot ? String(params.slot).slice(0, 60) : null;

  const db = getDb();
  db.prepare(`
    INSERT INTO media_assets
      (id, category, original_name, stored_name, mime_type, size_bytes, product_id, slot, is_public, created_at_ms)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, params.category, sanitizedName, storedName, mimeType, safeBuffer.byteLength, productId, slot, isPublic ? 1 : 0, now);

  return {
    id,
    category: params.category,
    originalName: sanitizedName,
    storedName,
    mimeType,
    sizeBytes: safeBuffer.byteLength,
    productId: productId ?? undefined,
    slot: slot ?? undefined,
    isPublic,
    url: `/api/media/${id}`,
    createdAtMs: now,
    createdAt: new Date(now).toISOString(),
  };
}

export function listMediaAssets(category?: string): MediaAssetRecord[] {
  const db = getDb();
  if (category && ALLOWED_MEDIA_CATEGORIES.has(category as MediaCategory)) {
    const rows = db
      .prepare('SELECT * FROM media_assets WHERE category = ? ORDER BY created_at_ms DESC LIMIT 500')
      .all(category) as Record<string, unknown>[];
    return rows.map(mapRow);
  }
  const rows = db
    .prepare('SELECT * FROM media_assets ORDER BY created_at_ms DESC LIMIT 500')
    .all() as Record<string, unknown>[];
  return rows.map(mapRow);
}

export function getMediaAssetById(id: string): { meta: MediaAssetRecord; filePath: string } | null {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = getDb();
  const row = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!row) return null;
  const meta = mapRow(row);
  const filePath = resolveSafeMediaPath(meta.category, meta.storedName);
  if (!fs.existsSync(filePath)) return null;
  return { meta, filePath };
}

export function replaceMediaAsset(
  id: string,
  buffer: Buffer,
  originalName: string,
): MediaAssetRecord | null {
  const existing = getMediaAssetById(id);
  if (!existing) return null;

  const sanitizedName = sanitizeDisplayName(originalName);
  const { mimeType, ext, safeBuffer } = sniffMimeAndExt(existing.meta.category, buffer, sanitizedName);
  const maxBytes = getMaxBytes(existing.meta.category, mimeType);
  if (safeBuffer.byteLength > maxBytes) {
    throw new Error(`File exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB limit.`);
  }

  const newStoredName = `${existing.meta.category}-${id}-${Date.now()}.${ext}`;
  const newPath = resolveSafeMediaPath(existing.meta.category, newStoredName);
  const tmpPath = `${newPath}.tmp`;
  fs.writeFileSync(tmpPath, safeBuffer, { mode: 0o640 });
  fs.renameSync(tmpPath, newPath);

  if (existing.filePath !== newPath && fs.existsSync(existing.filePath)) {
    try {
      fs.unlinkSync(existing.filePath);
    } catch {
      // non-fatal cleanup
    }
  }

  const db = getDb();
  db.prepare(`
    UPDATE media_assets
       SET original_name = ?, stored_name = ?, mime_type = ?, size_bytes = ?, created_at_ms = ?
     WHERE id = ?
  `).run(sanitizedName, newStoredName, mimeType, safeBuffer.byteLength, Date.now(), id);

  const updated = getMediaAssetById(id);
  return updated ? updated.meta : null;
}

export function deleteMediaAsset(id: string): boolean {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return false;
  const db = getDb();
  const row = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!row) return false;
  const meta = mapRow(row);
  const filePath = resolveSafeMediaPath(meta.category, meta.storedName);
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch {
      // non-fatal
    }
  }
  const info = db.prepare('DELETE FROM media_assets WHERE id = ?').run(id);
  return info.changes > 0;
}

// Convert any data: URL inside an imported legacy localStorage studioConfig into persistent VPS disk media.
export function persistDataUrlIfNeeded(
  value: unknown,
  category: MediaCategory,
  fallbackName: string,
  productId?: string,
  slot?: string,
): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const trimmed = value.trim();

  // Keep existing /api/media/... or HTTPS URLs untouched
  if (trimmed.startsWith('/api/media/') || /^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  if (!trimmed.startsWith('data:')) return undefined;
  const match = trimmed.match(/^data:([^;]+);base64,([A-Za-z0-9+/=\s]+)$/);
  if (!match) return undefined;

  const mime = match[1].toLowerCase();
  const buffer = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
  let ext = 'bin';
  if (mime.includes('png')) ext = 'png';
  else if (mime.includes('jpeg') || mime.includes('jpg')) ext = 'jpg';
  else if (mime.includes('webp')) ext = 'webp';
  else if (mime.includes('svg')) ext = 'svg';
  else if (mime.includes('gltf-binary') || fallbackName.toLowerCase().endsWith('.glb')) ext = 'glb';
  else if (mime.includes('gltf+json') || fallbackName.toLowerCase().endsWith('.gltf')) ext = 'gltf';

  const name = fallbackName.includes('.') ? fallbackName : `${fallbackName}.${ext}`;
  const saved = saveMediaFile({
    category,
    buffer,
    originalName: name,
    productId,
    slot,
  });
  return saved.url;
}
