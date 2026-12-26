import { DEFAULT_STUDIO_CONFIG } from '../data/studioData';
import {
  FabricWeaveType,
  GarmentAngle,
  SavedDesignRecord,
  StudioConfigState,
  StudioLogoState,
  StudioQuoteRecord,
} from '../types/studio';

const STUDIO_CONFIG_KEY = 'mayrova_studio_config_v1';
const SAVED_DESIGNS_KEY = 'mayrova_saved_designs_v1';
const STUDIO_QUOTES_KEY = 'mayrova_studio_quotes_v1';

const MAX_UPLOAD_BYTES = 6 * 1024 * 1024; // 6 MB per uploaded file

export function loadStudioConfig(): StudioConfigState {
  try {
    const raw = localStorage.getItem(STUDIO_CONFIG_KEY);
    if (!raw) return DEFAULT_STUDIO_CONFIG;
    const parsed = JSON.parse(raw) as Partial<StudioConfigState>;
    return {
      fabrics: Array.isArray(parsed.fabrics) && parsed.fabrics.length ? parsed.fabrics : DEFAULT_STUDIO_CONFIG.fabrics,
      colors: Array.isArray(parsed.colors) && parsed.colors.length ? parsed.colors : DEFAULT_STUDIO_CONFIG.colors,
      products: Array.isArray(parsed.products) && parsed.products.length ? parsed.products : DEFAULT_STUDIO_CONFIG.products,
      brandingMethods:
        Array.isArray(parsed.brandingMethods) && parsed.brandingMethods.length
          ? parsed.brandingMethods
          : DEFAULT_STUDIO_CONFIG.brandingMethods,
      productAssets: parsed.productAssets && typeof parsed.productAssets === 'object' ? parsed.productAssets : {},
      customArtworks: Array.isArray(parsed.customArtworks) ? parsed.customArtworks : undefined,
      gsmPresets: Array.isArray(parsed.gsmPresets) ? parsed.gsmPresets : undefined,
    };
  } catch {
    return DEFAULT_STUDIO_CONFIG;
  }
}

export function saveStudioConfig(config: StudioConfigState): boolean {
  try {
    localStorage.setItem(STUDIO_CONFIG_KEY, JSON.stringify(config));
    return true;
  } catch {
    return false;
  }
}

export function loadSavedDesigns(): SavedDesignRecord[] {
  try {
    const raw = localStorage.getItem(SAVED_DESIGNS_KEY);
    return raw ? (JSON.parse(raw) as SavedDesignRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveDesignRecord(record: SavedDesignRecord): SavedDesignRecord[] {
  const existing = loadSavedDesigns();
  const next = [record, ...existing.filter((d) => d.referenceId !== record.referenceId)].slice(0, 25);
  try {
    localStorage.setItem(SAVED_DESIGNS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function deleteSavedDesign(referenceId: string): SavedDesignRecord[] {
  const next = loadSavedDesigns().filter((d) => d.referenceId !== referenceId);
  try {
    localStorage.setItem(SAVED_DESIGNS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function loadStudioQuotes(): StudioQuoteRecord[] {
  try {
    const raw = localStorage.getItem(STUDIO_QUOTES_KEY);
    return raw ? (JSON.parse(raw) as StudioQuoteRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveStudioQuote(record: StudioQuoteRecord): StudioQuoteRecord[] {
  const next = [record, ...loadStudioQuotes()].slice(0, 25);
  try {
    localStorage.setItem(STUDIO_QUOTES_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function generateDesignReferenceId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `MYV-${suffix}`;
}

export function sanitizeSvgText(svgText: string): string | null {
  // Reject dangerous SVG constructs before allowing data-URI preview inside <img>.
  const lower = svgText.toLowerCase();
  const forbidden = ['<script', 'javascript:', 'vbscript:', '<foreignobject', '<iframe', '<embed', '<object'];
  if (forbidden.some((token) => lower.includes(token))) {
    return null;
  }
  if (/\son[a-z]+\s*=/i.test(svgText)) {
    return null;
  }
  if (!/<svg[\s>]/i.test(svgText)) {
    return null;
  }
  return svgText;
}

export async function readValidatedImageFile(
  file: File,
  allowSvg = false,
): Promise<{ dataUrl: string; mimeType: string; name: string }> {
  const ext = file.name.toLowerCase().split('.').pop() || '';
  const allowedExts = allowSvg ? ['png', 'jpg', 'jpeg', 'svg'] : ['png', 'jpg', 'jpeg', 'webp'];
  const allowedMimes = allowSvg
    ? ['image/png', 'image/jpeg', 'image/svg+xml']
    : ['image/png', 'image/jpeg', 'image/webp'];

  if (!allowedExts.includes(ext) && !allowedMimes.includes(file.type)) {
    throw new Error(
      allowSvg
        ? 'Unsupported file type. Please upload PNG, JPG, JPEG, or safe SVG.'
        : 'Unsupported image type. Please upload PNG, JPG, JPEG, or WEBP.',
    );
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('File exceeds the 6 MB upload limit.');
  }

  if (ext === 'svg' || file.type === 'image/svg+xml') {
    const rawText = await file.text();
    const safeSvg = sanitizeSvgText(rawText);
    if (!safeSvg) {
      throw new Error('SVG contains unsupported active content. Upload a clean vector SVG, PNG, or JPG.');
    }
    const encoded = btoa(unescape(encodeURIComponent(safeSvg)));
    return {
      dataUrl: `data:image/svg+xml;base64,${encoded}`,
      mimeType: 'image/svg+xml',
      name: file.name,
    };
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
        resolve({
          dataUrl: reader.result,
          mimeType: file.type || 'image/png',
          name: file.name,
        });
      } else {
        reject(new Error('Could not read uploaded image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

export function getWeaveCssBackground(weave: FabricWeaveType, textureUrl?: string): string {
  if (textureUrl) {
    return `url("${textureUrl}")`;
  }
  switch (weave) {
    case 'fleece':
      return 'radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px), radial-gradient(rgba(0,0,0,0.12) 1px, transparent 1px)';
    case 'terry':
      return 'repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0 2px, rgba(0,0,0,0.07) 2px 4px), repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0 1px, transparent 1px 4px)';
    case 'waffle':
      return 'repeating-linear-gradient(0deg, rgba(0,0,0,0.14) 0 1px, transparent 1px 6px), repeating-linear-gradient(90deg, rgba(255,255,255,0.1) 0 1px, transparent 1px 6px)';
    case 'mesh':
      return 'radial-gradient(rgba(0,0,0,0.22) 1.3px, transparent 1.3px), radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)';
    case 'birdseye':
      return 'repeating-linear-gradient(60deg, rgba(0,0,0,0.11) 0 1px, transparent 1px 5px), repeating-linear-gradient(-60deg, rgba(255,255,255,0.09) 0 1px, transparent 1px 5px)';
    case 'twill':
      return 'repeating-linear-gradient(135deg, rgba(255,255,255,0.08) 0 1.5px, rgba(0,0,0,0.08) 1.5px 4.5px)';
    case 'canvas':
      return 'repeating-linear-gradient(0deg, rgba(0,0,0,0.1) 0 2px, transparent 2px 4px), repeating-linear-gradient(90deg, rgba(255,255,255,0.07) 0 2px, transparent 2px 4px)';
    case 'compression':
      return 'repeating-linear-gradient(180deg, rgba(255,255,255,0.06) 0 1px, transparent 1px 3px)';
    case 'interlock':
      return 'repeating-linear-gradient(90deg, rgba(255,255,255,0.045) 0 1px, rgba(0,0,0,0.045) 1px 3px)';
    case 'poplin':
      return 'repeating-linear-gradient(0deg, rgba(255,255,255,0.04) 0 1px, transparent 1px 3px), repeating-linear-gradient(90deg, rgba(0,0,0,0.04) 0 1px, transparent 1px 3px)';
    default:
      return 'repeating-linear-gradient(90deg, rgba(255,255,255,0.04) 0 1px, rgba(0,0,0,0.04) 1px 2px)';
  }
}

export async function exportDesignPreviewPng(params: {
  referenceId: string;
  productName: string;
  categoryName: string;
  fabricName: string;
  gsm: number;
  bodyColorHex: string;
  bodyColorName: string;
  accentColorHex: string;
  angle: GarmentAngle;
  logo: StudioLogoState | null;
  svgElement: SVGSVGElement | null;
}): Promise<string> {
  const width = 1000;
  const height = 1180;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Monochrome studio backdrop
  ctx.fillStyle = '#F2F2F2';
  ctx.fillRect(0, 0, width, height);

  // Header band
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, 92);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 26px Archivo, Helvetica, Arial, sans-serif';
  ctx.fillText('MAYROVA INDUSTRIES', 48, 56);
  ctx.fillStyle = '#BBBBBB';
  ctx.font = '500 15px "IBM Plex Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${params.referenceId}  ·  ${params.angle.toUpperCase()} VIEW`, width - 48, 55);
  ctx.textAlign = 'left';

  // Render garment SVG snapshot
  if (params.svgElement) {
    const serialized = new XMLSerializer().serializeToString(params.svgElement);
    const svgBlob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    await new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 140, 140, 720, 720);
        URL.revokeObjectURL(url);
        resolve();
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve();
      };
      img.src = url;
    });
  }

  // Render uploaded logo if present on active angle
  if (params.logo && params.logo.angle === params.angle) {
    await new Promise<void>((resolve) => {
      const lImg = new Image();
      lImg.onload = () => {
        const cx = 140 + (params.logo!.x / 100) * 720;
        const cy = 140 + (params.logo!.y / 100) * 720;
        const baseSize = 150 * params.logo!.scale;
        const ratio = lImg.width / Math.max(1, lImg.height);
        const w = ratio >= 1 ? baseSize : baseSize * ratio;
        const h = ratio >= 1 ? baseSize / ratio : baseSize;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((params.logo!.rotation * Math.PI) / 180);
        if (params.logo!.brandingMethodId === 'embroidery' || params.logo!.brandingMethodId === 'silicone-printing') {
          ctx.shadowColor = 'rgba(0,0,0,0.35)';
          ctx.shadowBlur = 4;
          ctx.shadowOffsetY = 2;
        }
        ctx.drawImage(lImg, -w / 2, -h / 2, w, h);
        ctx.restore();
        resolve();
      };
      lImg.onerror = () => resolve();
      lImg.src = params.logo!.dataUrl;
    });
  }

  // Spec footer card
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(48, 920, width - 96, 178);
  ctx.strokeStyle = '#E2E2E2';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 920, width - 96, 178);

  ctx.fillStyle = '#000000';
  ctx.font = '700 28px Archivo, Helvetica, Arial, sans-serif';
  ctx.fillText(params.productName.toUpperCase(), 80, 972);

  ctx.fillStyle = '#555555';
  ctx.font = '500 18px "Plus Jakarta Sans", Helvetica, Arial, sans-serif';
  ctx.fillText(`${params.categoryName}  ·  ${params.fabricName} (${params.gsm} GSM)`, 80, 1008);

  // Color swatch indicator
  ctx.fillStyle = params.bodyColorHex;
  ctx.fillRect(80, 1030, 34, 34);
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1;
  ctx.strokeRect(80, 1030, 34, 34);
  ctx.fillStyle = '#222222';
  ctx.font = '500 16px "IBM Plex Mono", monospace';
  ctx.fillText(`${params.bodyColorName} (${params.bodyColorHex})`, 128, 1053);

  // Subtle watermark line
  ctx.fillStyle = '#777777';
  ctx.font = '500 13px "IBM Plex Mono", monospace';
  ctx.fillText(
    '© MAYROVA INDUSTRIES · VISUAL CUSTOMIZATION PREVIEW · mayrovaindustries@gmail.com',
    48,
    1140,
  );

  return canvas.toDataURL('image/png');
}
