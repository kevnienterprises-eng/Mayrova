import { FabricWeaveType, PatternStyleId, StudioLogoState } from '../types/studio';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [40, 40, 40];
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

function mixHex(hexA: string, hexB: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r},${g},${b})`;
}

function isLightHex(hex: string): boolean {
  const [r, g, b] = hexToRgb(hex);
  return r * 0.299 + g * 0.587 + b * 0.114 > 175;
}

function drawPattern(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  baseHex: string,
  accentHex: string,
  pattern: PatternStyleId,
) {
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  if (pattern === 'solid') return;

  const altDark = mixHex(baseHex, '#000000', 0.28);
  const altLight = mixHex(baseHex, '#FFFFFF', 0.22);
  const accentSoft = mixHex(baseHex, accentHex, 0.55);

  if (pattern === 'gradient') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, mixHex(baseHex, accentHex, 0.15));
    grad.addColorStop(0.55, baseHex);
    grad.addColorStop(1, mixHex(baseHex, '#000000', 0.45));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    return;
  }

  if (pattern === 'chevron') {
    ctx.save();
    for (let i = -2; i < 6; i++) {
      const y = i * (h * 0.18) + 40;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w * 0.5, y + h * 0.14);
      ctx.lineTo(w, y);
      ctx.lineTo(w, y + h * 0.065);
      ctx.lineTo(w * 0.5, y + h * 0.205);
      ctx.lineTo(0, y + h * 0.065);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? accentSoft : altDark;
      ctx.globalAlpha = i % 2 === 0 ? 0.5 : 0.35;
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (pattern === 'team-stripes') {
    ctx.save();
    ctx.fillStyle = accentHex;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(0, h * 0.34, w, h * 0.06);
    ctx.fillRect(0, h * 0.43, w, h * 0.035);
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = altLight;
    ctx.fillRect(0, h * 0.39, w, h * 0.025);
    ctx.restore();
    return;
  }

  if (pattern === 'dot-matrix') {
    ctx.save();
    const step = 18;
    for (let y = 0; y < h; y += step) {
      const ratio = y / h;
      const r = Math.max(1, (1 - Math.abs(ratio - 0.52) * 1.45) * 5.2);
      ctx.fillStyle = ratio > 0.5 ? altDark : accentSoft;
      ctx.globalAlpha = 0.38;
      for (let x = (Math.floor(y / step) % 2) * (step / 2); x < w; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  if (pattern === 'geometric') {
    ctx.save();
    ctx.strokeStyle = accentSoft;
    ctx.lineWidth = 2;
    for (let y = 0; y < h + 64; y += 64) {
      for (let x = 0; x < w + 64; x += 64) {
        ctx.fillStyle = (x + y) % 128 === 0 ? altDark : altLight;
        ctx.globalAlpha = (x + y) % 128 === 0 ? 0.26 : 0.11;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 64, y + 32);
        ctx.lineTo(x, y + 64);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 0.24;
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }

  if (pattern === 'camo') {
    ctx.save();
    // Deterministic seeded organic camo blobs
    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const palette = [altDark, mixHex(baseHex, accentHex, 0.42), mixHex(baseHex, '#000000', 0.44), altLight];
    for (let i = 0; i < 48; i++) {
      const cx = rand() * w;
      const cy = rand() * h;
      const rx = 28 + rand() * 68;
      const ry = 18 + rand() * 44;
      ctx.fillStyle = palette[i % palette.length];
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (pattern === 'marbled') {
    ctx.save();
    for (let i = 0; i < 18; i++) {
      const startY = (i / 18) * h;
      ctx.beginPath();
      ctx.moveTo(0, startY);
      for (let x = 0; x <= w; x += 24) {
        const wave = Math.sin(x * 0.018 + i * 0.9) * 28 + Math.cos(x * 0.042 - i * 0.5) * 14;
        ctx.lineTo(x, startY + wave);
      }
      ctx.strokeStyle = i % 3 === 0 ? altLight : i % 2 === 0 ? accentSoft : altDark;
      ctx.lineWidth = i % 4 === 0 ? 12 : 4;
      ctx.globalAlpha = i % 3 === 0 ? 0.25 : 0.34;
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (pattern === 'vintage-wash') {
    ctx.save();
    let seed = 1337;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < 90; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 18 + rand() * 70;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      const col = i % 2 === 0 ? altLight : altDark;
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.globalAlpha = 0.16;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();
  }
}

function drawWeaveOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  weave: FabricWeaveType,
  baseHex: string,
  gsm: number,
) {
  const light = isLightHex(baseHex);
  const weightBoost = Math.min(1.45, Math.max(0.75, gsm / 260));
  const darkAlpha = (light ? 0.08 : 0.16) * weightBoost;
  const lightAlpha = (light ? 0.24 : 0.08) * weightBoost;

  ctx.save();
  if (weave === 'mesh' || weave === 'birdseye') {
    const step = weave === 'mesh' ? 10 : 12;
    ctx.fillStyle = `rgba(0,0,0,${darkAlpha * 1.4})`;
    for (let y = 0; y < h; y += step) {
      for (let x = (Math.floor(y / step) % 2) * (step / 2); x < w; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, weave === 'mesh' ? 2.1 : 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (weave === 'waffle') {
    ctx.strokeStyle = `rgba(0,0,0,${darkAlpha})`;
    ctx.lineWidth = 1.4;
    for (let x = 0; x < w; x += 10) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 10) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  } else if (weave === 'twill' || weave === 'canvas') {
    ctx.strokeStyle = `rgba(255,255,255,${lightAlpha})`;
    ctx.lineWidth = weave === 'canvas' ? 1.6 : 1.1;
    for (let i = -h; i < w + h; i += 8) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + (weave === 'twill' ? h : 0), h);
      ctx.stroke();
    }
    ctx.strokeStyle = `rgba(0,0,0,${darkAlpha})`;
    for (let i = 0; i < h; i += 8) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(w, i);
      ctx.stroke();
    }
  } else if (weave === 'fleece' || weave === 'terry') {
    let s = 7;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    const count = weave === 'fleece' ? 2400 : 1600;
    for (let i = 0; i < count; i++) {
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(255,255,255,${lightAlpha * 0.9})`
          : `rgba(0,0,0,${darkAlpha * 0.9})`;
      ctx.fillRect(rand() * w, rand() * h, weave === 'terry' ? 4 : 2, 1.8);
    }
  } else if (weave === 'compression' || weave === 'interlock') {
    ctx.fillStyle = `rgba(255,255,255,${lightAlpha * 0.65})`;
    for (let x = 0; x < w; x += 4) {
      ctx.fillRect(x, 0, 1, h);
    }
  } else {
    // Jersey / poplin subtle vertical knit
    ctx.fillStyle = `rgba(0,0,0,${darkAlpha * 0.5})`;
    for (let x = 0; x < w; x += 5) {
      ctx.fillRect(x, 0, 1, h);
    }
    ctx.fillStyle = `rgba(255,255,255,${lightAlpha * 0.45})`;
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 1);
    }
  }
  ctx.restore();
}

export function buildPanelCanvas(params: {
  baseHex: string;
  accentHex: string;
  weave: FabricWeaveType;
  pattern: PatternStyleId;
  gsm: number;
  size?: number;
  decalLogo?: StudioLogoState | null;
  decalImage?: HTMLImageElement | null;
}): HTMLCanvasElement {
  const size = params.size ?? 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  drawPattern(ctx, size, size, params.baseHex, params.accentHex, params.pattern);
  drawWeaveOverlay(ctx, size, size, params.weave, params.baseHex, params.gsm);

  if (params.decalLogo && params.decalImage) {
    const cx = (params.decalLogo.x / 100) * size;
    const cy = (params.decalLogo.y / 100) * size;
    const maxDim = size * 0.34 * params.decalLogo.scale;
    const ratio = params.decalImage.width / Math.max(1, params.decalImage.height);
    const drawW = ratio >= 1 ? maxDim : maxDim * ratio;
    const drawH = ratio >= 1 ? maxDim / ratio : maxDim;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((params.decalLogo.rotation * Math.PI) / 180);
    if (
      params.decalLogo.brandingMethodId === 'embroidery' ||
      params.decalLogo.brandingMethodId === 'silicone-printing'
    ) {
      ctx.shadowColor = 'rgba(0,0,0,0.42)';
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 2;
    }
    ctx.drawImage(params.decalImage, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }

  return canvas;
}

export function buildWeaveBumpCanvas(weave: FabricWeaveType, gsm: number): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  drawWeaveOverlay(ctx, size, size, weave, '#808080', gsm);
  return canvas;
}
