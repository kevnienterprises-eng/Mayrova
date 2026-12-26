import { GState, jsPDF } from 'jspdf';
import {
  CATEGORIES,
  CUSTOMIZATION_SERVICES,
  MANUFACTURING_STAGES,
  OFFICIAL_CONTACT,
  SHIPPING_SOLUTIONS,
} from '../src/data/catalogData';
import type { WatermarkSettings } from '../src/types/admin';
import { DEFAULT_WATERMARK_SETTINGS } from '../src/types/admin';
import type { ApparelCategory, CatalogId, ContactConfig } from '../src/types/catalog';
import type { Env } from './types';

function randomHex(byteCount: number): string {
  const bytes = new Uint8Array(byteCount);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function getPdfOwnerPassword(env: Env): string {
  const fromEnv = (env.PDF_OWNER_PASSWORD || '').trim();
  // Keep owner password exclusively in server secret; use ephemeral CSPRNG fallback per document if unset.
  return fromEnv.length > 0 ? fromEnv : randomHex(24);
}

export function sanitizeRecipientName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[^\p{L}\p{N}\s.,&'()-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
}

export function isValidCatalogId(id: string): id is CatalogId {
  return id === 'master' || CATEGORIES.some((c) => c.slug === id);
}

const ALLOWED_ASSET_PREFIXES = ['/src/assets/images/', '/assets/aistudio/'];

async function fetchAssetJpeg(
  env: Env,
  origin: string,
  relativeWebPath: string,
): Promise<Uint8Array | null> {
  try {
    if (!ALLOWED_ASSET_PREFIXES.some((prefix) => relativeWebPath.startsWith(prefix))) {
      return null;
    }
    if (relativeWebPath.includes('..') || relativeWebPath.includes('\\')) {
      return null;
    }
    const assetUrl = new URL(relativeWebPath, origin);
    if (assetUrl.origin !== new URL(origin).origin) {
      return null;
    }
    const res = await env.ASSETS.fetch(new Request(assetUrl.toString()));
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    if (buf.byteLength < 4) return null;
    const bytes = new Uint8Array(buf);
    // Verify JPEG magic header (FF D8)
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
    return bytes;
  } catch {
    return null;
  }
}

function getJpegDimensions(bytes: Uint8Array): { width: number; height: number } {
  // Parse SOF0/SOF2 marker for accurate aspect ratio; fallback to 3:4 portrait.
  let offset = 2;
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = bytes[offset + 1];
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      const height = (bytes[offset + 5] << 8) | bytes[offset + 6];
      const width = (bytes[offset + 7] << 8) | bytes[offset + 8];
      if (width > 0 && height > 0) return { width, height };
      break;
    }
    const len = (bytes[offset + 2] << 8) | bytes[offset + 3];
    if (len < 2) break;
    offset += 2 + len;
  }
  return { width: 3, height: 4 };
}

function drawWatermarkOnPage(
  doc: jsPDF,
  isDarkPage: boolean,
  recipientName: string,
  logoBytes: Uint8Array | null,
  wm: WatermarkSettings,
) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();

  if (wm.enabled) {
    doc.saveGraphicsState();
    const effectiveOpacity = isDarkPage ? Math.min(0.35, wm.opacity + 0.01) : wm.opacity;
    doc.setGState(new GState({ opacity: effectiveOpacity }));
    doc.setTextColor(isDarkPage ? 255 : 30, isDarkPage ? 255 : 30, isDarkPage ? 255 : 30);

    const positions: [number, number][] =
      wm.repeatPattern === 'center-single'
        ? [[pw * 0.14, ph * 0.56]]
        : wm.repeatPattern === 'diagonal-grid'
          ? [
              [pw * 0.04, ph * 0.2],
              [pw * 0.42, ph * 0.2],
              [pw * 0.04, ph * 0.48],
              [pw * 0.42, ph * 0.48],
              [pw * 0.04, ph * 0.76],
              [pw * 0.42, ph * 0.76],
            ]
          : [
              [pw * 0.14, ph * 0.28],
              [pw * 0.14, ph * 0.56],
              [pw * 0.14, ph * 0.84],
            ];

    const primarySize =
      wm.repeatPattern === 'diagonal-grid' ? Math.min(wm.fontSize, 20) : wm.fontSize;

    positions.forEach(([x, y]) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(primarySize);
      doc.text(wm.primaryText || 'MAYROVA INDUSTRIES', x + 10, y, { angle: wm.angle });
      if (wm.secondaryText) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(Math.max(6.5, primarySize * 0.32));
        doc.text(wm.secondaryText, x + 14, y + 6.5, { angle: wm.angle });
      }
    });

    if (logoBytes) {
      doc.setGState(new GState({ opacity: Math.min(0.18, wm.opacity * 0.7) }));
      doc.addImage(logoBytes, 'JPEG', pw / 2 - 28, ph / 2 - 28, 56, 56);
    }

    doc.restoreGraphicsState();
  }

  if (recipientName) {
    doc.saveGraphicsState();
    doc.setGState(new GState({ opacity: isDarkPage ? 0.2 : 0.18 }));
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(isDarkPage ? 255 : 30, isDarkPage ? 255 : 30, isDarkPage ? 255 : 30);
    doc.text(
      `OFFICIAL COPY – PREPARED FOR ${recipientName.toUpperCase()}`,
      pw / 2,
      ph * 0.14,
      { align: 'center', angle: wm.angle },
    );
    doc.restoreGraphicsState();

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(isDarkPage ? 190 : 95, isDarkPage ? 190 : 95, isDarkPage ? 190 : 95);
    doc.text(`OFFICIAL COPY – PREPARED FOR ${recipientName.toUpperCase()}`, pw - 18, 9, {
      align: 'right',
    });
  }
}

function drawCopyrightFooter(
  doc: jsPDF,
  pageNum: number,
  isDarkPage: boolean,
  wm: WatermarkSettings,
  contact: ContactConfig,
) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  const emailAddress = contact.emailAddress || OFFICIAL_CONTACT.emailAddress;
  const emailLink = `mailto:${emailAddress}`;
  const alibabaUrl = contact.alibabaUrl || OFFICIAL_CONTACT.alibabaUrl;

  doc.setDrawColor(isDarkPage ? 65 : 215, isDarkPage ? 65 : 215, isDarkPage ? 65 : 215);
  doc.setLineWidth(0.3);
  doc.line(18, ph - 17, pw - 18, ph - 17);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.6);
  doc.setTextColor(isDarkPage ? 225 : 40, isDarkPage ? 225 : 40, isDarkPage ? 225 : 40);
  doc.text(
    wm.footerText ||
      '© MAYROVA INDUSTRIES | OFFICIAL PRODUCT CATALOG | ALL RIGHTS RESERVED | SIALKOT, PAKISTAN',
    18,
    ph - 12.2,
    { maxWidth: pw - 52 },
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(isDarkPage ? 185 : 90, isDarkPage ? 185 : 90, isDarkPage ? 185 : 90);
  doc.textWithLink(emailAddress, 18, ph - 7.8, {
    url: emailLink,
  });
  doc.text('  ·  ', 18 + doc.getTextWidth(emailAddress), ph - 7.8);
  doc.textWithLink(alibabaUrl, 18 + doc.getTextWidth(`${emailAddress}  ·  `), ph - 7.8, {
    url: alibabaUrl,
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(isDarkPage ? 210 : 70, isDarkPage ? 210 : 70, isDarkPage ? 210 : 70);
  doc.text(`PAGE ${String(pageNum).padStart(2, '0')}`, pw - 18, ph - 10, { align: 'right' });
}

function drawUniformPlate(doc: jsPDF, x: number, y: number, w: number, h: number) {
  doc.setFillColor(242, 242, 242);
  doc.rect(x, y, w, h, 'F');
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.3);
  doc.rect(x, y, w, h, 'S');

  const swatches = [
    { name: 'Executive Navy', rgb: [27, 42, 65] as const },
    { name: 'Hospitality Burgundy', rgb: [104, 33, 44] as const },
    { name: 'Medical Slate', rgb: [59, 110, 140] as const },
    { name: 'Tailored Charcoal', rgb: [51, 54, 58] as const },
    { name: 'Crisp Chalk', rgb: [244, 243, 239] as const },
  ];

  const pad = 10;
  const cols = swatches.length;
  const swW = (w - pad * 2 - (cols - 1) * 4) / cols;
  const swH = h * 0.48;
  swatches.forEach((s, idx) => {
    const sx = x + pad + idx * (swW + 4);
    const sy = y + 20;
    doc.setFillColor(s.rgb[0], s.rgb[1], s.rgb[2]);
    doc.rect(sx, sy, swW, swH, 'F');
    doc.setDrawColor(190, 190, 190);
    doc.rect(sx, sy, swW, swH, 'S');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(30, 30, 30);
    doc.text(s.name, sx, sy + swH + 6, { maxWidth: swW });
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(0, 0, 0);
  doc.text('UNIFORM WEAR — TEXTILE & COLORWAY SPECIFICATION PLATE', x + pad, y + 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(90, 90, 90);
  doc.text(
    'Original corporate, hospitality, medical, and institutional fabrics matched per client program. Studio photography pending supply.',
    x + pad,
    y + h - 10,
    { maxWidth: w - pad * 2 },
  );
}

function addCoverPage(
  doc: jsPDF,
  title: string,
  subtitle: string,
  kicker: string,
  logoBytes: Uint8Array | null,
  heroBytes: Uint8Array | null,
  isUniformCover: boolean,
  recipientName: string,
  wm: WatermarkSettings,
  contact: ContactConfig,
) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();

  doc.setFillColor(0, 0, 0);
  doc.rect(0, 0, pw, ph, 'F');

  if (logoBytes) {
    doc.addImage(logoBytes, 'JPEG', 18, 16, 16, 16);
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.text('MAYROVA INDUSTRIES', logoBytes ? 39 : 18, 25.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(185, 185, 185);
  doc.text('SIALKOT, PAKISTAN  ·  B2B CUSTOM APPAREL MANUFACTURING', pw - 18, 25.5, {
    align: 'right',
  });

  doc.setDrawColor(65, 65, 65);
  doc.setLineWidth(0.35);
  doc.line(18, 38, pw - 18, 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(190, 190, 190);
  doc.text(kicker.toUpperCase(), 18, 50);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(255, 255, 255);
  const titleLines = doc.splitTextToSize(title.toUpperCase(), pw - 36);
  doc.text(titleLines, 18, 63);

  const afterTitleY = 63 + titleLines.length * 10.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(215, 215, 215);
  const subLines = doc.splitTextToSize(subtitle, pw - 36);
  doc.text(subLines, 18, afterTitleY + 2);

  const imgY = afterTitleY + subLines.length * 5.8 + 8;
  const maxImgH = ph - imgY - 38;
  if (heroBytes) {
    const dims = getJpegDimensions(heroBytes);
    const ratio = dims.width / dims.height;
    let drawW = pw - 36;
    let drawH = drawW / ratio;
    if (drawH > maxImgH) {
      drawH = maxImgH;
      drawW = drawH * ratio;
    }
    doc.addImage(heroBytes, 'JPEG', (pw - drawW) / 2, imgY, drawW, drawH);
  } else if (isUniformCover) {
    drawUniformPlate(doc, 18, imgY, pw - 36, Math.min(maxImgH, 118));
  } else {
    doc.setFillColor(20, 20, 20);
    doc.rect(18, imgY, pw - 36, maxImgH, 'F');
    doc.setDrawColor(65, 65, 65);
    doc.rect(18, imgY, pw - 36, maxImgH, 'S');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(175, 175, 175);
    doc.text('EIGHT CORE MANUFACTURING DIVISIONS', 30, imgY + 16);
    CATEGORIES.forEach((cat, idx) => {
      const cy = imgY + 30 + idx * 12.2;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.8);
      doc.setTextColor(255, 255, 255);
      doc.text(`${cat.number}   ${cat.name.toUpperCase()}`, 30, cy);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(165, 165, 165);
      doc.text(`${cat.products.length} items  ·  ${cat.primaryColorLabel}`, pw - 30, cy, {
        align: 'right',
      });
      doc.setDrawColor(48, 48, 48);
      doc.line(30, cy + 3.8, pw - 30, cy + 3.8);
    });
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(255, 255, 255);
  doc.text('YOUR VISION. OUR MANUFACTURING EXPERTISE.', 18, ph - 25);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(195, 195, 195);
  doc.textWithLink(
    `WhatsApp: ${contact.phoneDisplay || OFFICIAL_CONTACT.whatsappDisplay}`,
    pw - 18,
    ph - 25,
    {
      align: 'right',
      url: contact.whatsappLink || OFFICIAL_CONTACT.whatsappLink,
    },
  );

  drawWatermarkOnPage(doc, true, recipientName, logoBytes, wm);
  drawCopyrightFooter(doc, 1, true, wm, contact);
}

function addCategoryPages(
  doc: jsPDF,
  cat: ApparelCategory,
  catBytes: Uint8Array | null,
  startPage: number,
  logoBytes: Uint8Array | null,
  recipientName: string,
  wm: WatermarkSettings,
  contact: ContactConfig,
): number {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  let page = startPage;

  doc.addPage();
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pw, ph, 'F');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 100, 100);
  doc.text(`DIVISION ${cat.number}  ·  ${cat.name.toUpperCase()}`, 18, 22);
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.6);
  doc.line(18, 26, pw - 18, 26);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(23);
  doc.setTextColor(0, 0, 0);
  doc.text(cat.name.toUpperCase(), 18, 39);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.8);
  doc.setTextColor(60, 60, 60);
  const descLines = doc.splitTextToSize(cat.description, pw - 36);
  doc.text(descLines, 18, 48);

  const visualY = 48 + descLines.length * 5.2 + 8;
  const visualH = 128;
  if (catBytes) {
    const dims = getJpegDimensions(catBytes);
    const ratio = dims.width / dims.height;
    const drawW = Math.min(pw - 36, visualH * ratio);
    const drawH = drawW / ratio;
    doc.addImage(catBytes, 'JPEG', 18, visualY, drawW, drawH);

    const colX = 18 + drawW + 10;
    const colW = pw - 18 - colX;
    if (colW > 42) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(0, 0, 0);
      doc.text('CATEGORY SUMMARY', colX, visualY + 6);
      doc.setDrawColor(210, 210, 210);
      doc.line(colX, visualY + 9, pw - 18, visualY + 9);

      const metaRows = [
        ['Total Silhouettes', `${cat.products.length} Catalog Items`],
        ['Primary Colorway', cat.primaryColorLabel],
        ['GSM Specification', 'Per selected fabric'],
        ['Sizing', 'Custom size charts'],
        ['Branding', 'Print · Embroidery · Labels'],
        ['Supply Model', 'OEM · ODM · Private Label'],
      ];
      let ry = visualY + 18;
      metaRows.forEach(([k, v]) => {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.4);
        doc.setTextColor(110, 110, 110);
        doc.text(k.toUpperCase(), colX, ry);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.8);
        doc.setTextColor(0, 0, 0);
        doc.text(v, colX, ry + 4.4, { maxWidth: colW });
        ry += 14;
      });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.4);
      doc.setTextColor(110, 110, 110);
      doc.text('REFERENCE COLORWAYS', colX, ry + 4);
      let sy = ry + 9;
      cat.swatches.forEach((sw) => {
        const hex = sw.hex.replace('#', '');
        doc.setFillColor(
          parseInt(hex.slice(0, 2), 16),
          parseInt(hex.slice(2, 4), 16),
          parseInt(hex.slice(4, 6), 16),
        );
        doc.rect(colX, sy, 6, 4.5, 'F');
        doc.setDrawColor(200, 200, 200);
        doc.rect(colX, sy, 6, 4.5, 'S');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(40, 40, 40);
        doc.text(sw.name, colX + 9, sy + 3.4);
        sy += 7;
      });
    }
  } else {
    drawUniformPlate(doc, 18, visualY, pw - 36, 116);
  }

  doc.setFillColor(242, 242, 242);
  doc.rect(18, ph - 48, pw - 36, 20, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(0, 0, 0);
  doc.text('PHOTOGRAPHY & BRAND PROTECTION NOTE', 24, ph - 40.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(65, 65, 65);
  doc.text(
    'Original garment colors are preserved accurately against monochrome editorial environments. Exact fabric compositions and GSM weights are confirmed per client tech pack. Unauthorized redistribution or rebranding is prohibited.',
    24,
    ph - 35,
    { maxWidth: pw - 48 },
  );

  drawWatermarkOnPage(doc, false, recipientName, logoBytes, wm);
  drawCopyrightFooter(doc, page, false, wm, contact);
  page += 1;

  doc.addPage();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(0, 0, 0);
  doc.text(`${cat.number}. ${cat.name.toUpperCase()} — PRODUCT SPECIFICATIONS`, 18, 22);
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.line(18, 26, pw - 18, 26);

  let y = 34;
  const cardW = (pw - 36 - 8) / 2;
  const cardH = 38;
  let col = 0;

  cat.products.forEach((product) => {
    if (y + cardH > ph - 25) {
      drawWatermarkOnPage(doc, false, recipientName, logoBytes, wm);
      drawCopyrightFooter(doc, page, false, wm, contact);
      page += 1;
      doc.addPage();
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(0, 0, 0);
      doc.text(`${cat.number}. ${cat.name.toUpperCase()} — CONTINUED`, 18, 22);
      doc.setDrawColor(210, 210, 210);
      doc.line(18, 26, pw - 18, 26);
      y = 34;
      col = 0;
    }

    const x = 18 + col * (cardW + 8);
    doc.setFillColor(248, 248, 248);
    doc.rect(x, y, cardW, cardH, 'F');
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.3);
    doc.rect(x, y, cardW, cardH, 'S');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(115, 115, 115);
    doc.text(product.code, x + 5, y + 7);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.2);
    doc.setTextColor(0, 0, 0);
    doc.text(product.name, x + 5, y + 13, { maxWidth: cardW - 10 });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.4);
    doc.setTextColor(65, 65, 65);
    const shortLines = doc.splitTextToSize(product.shortDescription, cardW - 10).slice(0, 2);
    doc.text(shortLines, x + 5, y + 18.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.7);
    doc.setTextColor(95, 95, 95);
    doc.text(`Fabric: ${product.fabricOptions}`, x + 5, y + 29, { maxWidth: cardW - 10 });
    doc.text('GSM: Per selected fabric  ·  Fit: Custom / Regular', x + 5, y + 34, {
      maxWidth: cardW - 10,
    });

    col += 1;
    if (col === 2) {
      col = 0;
      y += cardH + 6;
    }
  });

  drawWatermarkOnPage(doc, false, recipientName, logoBytes, wm);
  drawCopyrightFooter(doc, page, false, wm, contact);
  return page + 1;
}

function addWorkflowAndContactPages(
  doc: jsPDF,
  startPage: number,
  logoBytes: Uint8Array | null,
  recipientName: string,
  wm: WatermarkSettings,
  contact: ContactConfig,
) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  let page = startPage;

  doc.addPage();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(0, 0, 0);
  doc.text('CUSTOMIZATION & PRIVATE LABEL SERVICES', 18, 22);
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.line(18, 26, pw - 18, 26);

  const cW = (pw - 36 - 12) / 3;
  CUSTOMIZATION_SERVICES.forEach((srv, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = 18 + col * (cW + 6);
    const y = 34 + row * 19;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(120, 120, 120);
    doc.text(srv.number, x, y);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(0, 0, 0);
    doc.text(srv.title, x, y + 4.2, { maxWidth: cW });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(80, 80, 80);
    doc.text(srv.detail, x, y + 8.2, { maxWidth: cW });
  });

  const mY = 138;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.setTextColor(0, 0, 0);
  doc.text('NINE-STAGE MANUFACTURING WORKFLOW (EXACT ORDER)', 18, mY);
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.45);
  doc.line(18, mY + 3.5, pw - 18, mY + 3.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(90, 90, 90);
  doc.text(
    'PRODUCT DEVELOPMENT -> FABRIC SOURCING -> PATTERN MAKING -> FABRIC SPREADING -> FABRIC CUTTING -> PRINTING & EMBROIDERY -> STITCHING -> FINISHING & QC -> PACKAGING & DISPATCH',
    18,
    mY + 9,
    { maxWidth: pw - 36 },
  );

  MANUFACTURING_STAGES.forEach((st, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = 18 + col * (cW + 6);
    const y = mY + 17 + row * 34;
    const isHighlight = st.key === 'decoration';
    doc.setFillColor(isHighlight ? 0 : 246, isHighlight ? 0 : 246, isHighlight ? 0 : 246);
    doc.rect(x, y, cW, 30, 'F');
    doc.setDrawColor(isHighlight ? 0 : 215, isHighlight ? 0 : 215, isHighlight ? 0 : 215);
    doc.rect(x, y, cW, 30, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.setTextColor(isHighlight ? 255 : 0, isHighlight ? 255 : 0, isHighlight ? 255 : 0);
    doc.text(`${st.number}. ${st.title.toUpperCase()}`, x + 3, y + 6, { maxWidth: cW - 6 });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.1);
    doc.setTextColor(isHighlight ? 220 : 75, isHighlight ? 220 : 75, isHighlight ? 220 : 75);
    doc.text(st.bullets.slice(0, 6).join(' · '), x + 3, y + 14.5, { maxWidth: cW - 6 });

    if (st.highlight) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(5.8);
      doc.setTextColor(255, 255, 255);
      doc.text('BEFORE STITCHING ASSEMBLY', x + 3, y + 26.5);
    }
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(105, 105, 105);
  doc.text(
    'Note: Shipping methods, delivery times, and DDP availability depend on destination country and order requirements.',
    18,
    ph - 24,
  );

  drawWatermarkOnPage(doc, false, recipientName, logoBytes, wm);
  drawCopyrightFooter(doc, page, false, wm, contact);
  page += 1;

  doc.addPage();
  doc.setFillColor(0, 0, 0);
  doc.rect(0, 0, pw, ph, 'F');

  if (logoBytes) {
    doc.addImage(logoBytes, 'JPEG', 18, 22, 16, 16);
  }
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(180, 180, 180);
  doc.text('OFFICIAL B2B CONTACT  ·  SIALKOT, PAKISTAN', logoBytes ? 39 : 18, 32);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.setTextColor(255, 255, 255);
  doc.text('MAYROVA INDUSTRIES', 18, 54);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(215, 215, 215);
  doc.text('Your Vision. Our Manufacturing Expertise.', 18, 63);
  doc.setFontSize(9);
  doc.setTextColor(175, 175, 175);
  doc.text('Custom Apparel Manufacturing  |  Private Label  |  Worldwide Supply', 18, 70);

  doc.setDrawColor(65, 65, 65);
  doc.line(18, 80, pw - 18, 80);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  doc.text('GLOBAL APPAREL SUPPLY SOLUTIONS', 18, 94);
  let gy = 104;
  SHIPPING_SOLUTIONS.forEach((sol) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(240, 240, 240);
    doc.text(sol.title, 18, gy);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(175, 175, 175);
    doc.text(sol.detail, 18, gy + 4.8, { maxWidth: pw - 36 });
    gy += 15;
  });

  doc.setDrawColor(65, 65, 65);
  doc.line(18, 186, pw - 18, 186);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text('OFFICIAL CHANNELS', 18, 200);

  const linkItems = [
    {
      label: 'WHATSAPP DIRECT',
      display: `${contact.phoneDisplay || OFFICIAL_CONTACT.whatsappDisplay}  (${contact.whatsappLink || OFFICIAL_CONTACT.whatsappLink})`,
      url: contact.whatsappLink || OFFICIAL_CONTACT.whatsappLink,
    },
    {
      label: 'BUSINESS EMAIL',
      display: contact.emailAddress || OFFICIAL_CONTACT.emailAddress,
      url: `mailto:${contact.emailAddress || OFFICIAL_CONTACT.emailAddress}`,
    },
    {
      label: 'ALIBABA TRUSTPASS',
      display: contact.alibabaUrl || OFFICIAL_CONTACT.alibabaUrl,
      url: contact.alibabaUrl || OFFICIAL_CONTACT.alibabaUrl,
    },
  ];

  let ly = 214;
  linkItems.forEach((item) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(165, 165, 165);
    doc.text(item.label, 18, ly);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(255, 255, 255);
    doc.textWithLink(item.display, 64, ly, { url: item.url });
    ly += 12;
  });

  drawWatermarkOnPage(doc, true, recipientName, logoBytes, wm);
  drawCopyrightFooter(doc, page, true, wm, contact);
}

export async function buildProtectedCatalogPdf(
  env: Env,
  origin: string,
  catalogId: CatalogId,
  rawRecipientName?: unknown,
  watermarkSettings?: WatermarkSettings,
  contactOverride?: ContactConfig,
): Promise<{ filename: string; bytes: Uint8Array }> {
  const wm: WatermarkSettings = watermarkSettings ?? DEFAULT_WATERMARK_SETTINGS;
  const contact: ContactConfig = contactOverride ?? {
    whatsappLink: OFFICIAL_CONTACT.whatsappLink,
    emailAddress: OFFICIAL_CONTACT.emailAddress,
    alibabaUrl: OFFICIAL_CONTACT.alibabaUrl,
    websiteUrl: '',
    phoneDisplay: OFFICIAL_CONTACT.whatsappDisplay,
  };
  const recipientName = sanitizeRecipientName(rawRecipientName);

  const isMaster = catalogId === 'master';
  const category = isMaster ? undefined : CATEGORIES.find((c) => c.slug === catalogId);
  if (!isMaster && !category) {
    throw new Error('Invalid catalog ID');
  }

  const logoBytes = await fetchAssetJpeg(
    env,
    origin,
    '/assets/aistudio/WhatsApp_Image_2026-12-25_at_8.59.18_AM_6313a828.jpeg',
  );

  const userPermissions: ('print' | 'modify' | 'copy' | 'annot-forms')[] = [];
  if (!wm.disableTextCopy && !wm.disableContentExtraction) {
    userPermissions.push('copy');
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    ...(wm.applyOwnerPassword
      ? {
          encryption: {
            userPassword: '',
            ownerPassword: getPdfOwnerPassword(env),
            userPermissions,
          },
        }
      : {}),
  });

  doc.setProperties({
    title: isMaster
      ? 'Mayrova Industries Official Apparel Manufacturing Catalog'
      : `Mayrova Industries Official ${category!.name} Catalog`,
    subject: 'Custom Apparel Manufacturing and Private Label Product Portfolio',
    author: 'Mayrova Industries',
    keywords:
      'Mayrova Industries, Custom Apparel Manufacturing, OEM, ODM, Private Label, Sialkot, Pakistan, © Mayrova Industries. All Rights Reserved.',
    creator: 'Mayrova Industries Official Catalog System',
  });

  if (isMaster) {
    addCoverPage(
      doc,
      'Complete Master Apparel Catalog',
      'Eight specialized custom apparel divisions including Gym & Fitness Wear for international brands, wholesalers, and private label buyers.',
      'Master Digital Portfolio · OEM / ODM / Private Label',
      logoBytes,
      null,
      false,
      recipientName,
      wm,
      contact,
    );

    doc.addPage();
    const pw = doc.internal.pageSize.getWidth();
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(110, 110, 110);
    doc.text('ABOUT MAYROVA INDUSTRIES', 18, 24);
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.5);
    doc.line(18, 28, pw - 18, 28);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(0, 0, 0);
    doc.text('YOUR VISION. OUR MANUFACTURING EXPERTISE.', 18, 44, { maxWidth: pw - 36 });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(55, 55, 55);
    const intro =
      'Mayrova Industries is a custom apparel manufacturing company based in Sialkot, Pakistan, specializing in the production of diverse clothing collections for international brands, wholesalers and businesses.\n\nFrom sportswear, gym & fitness wear, and streetwear to equestrian apparel, workwear and combat sports clothing, we provide customized manufacturing solutions designed around our clients’ requirements.\n\nOur focus is on product development, fabric selection, customized designs, private labeling and reliable manufacturing partnerships.';
    doc.text(doc.splitTextToSize(intro, pw - 36), 18, 66);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    doc.text('CATALOG CONTENTS — 8 DIVISIONS', 18, 134);
    doc.setDrawColor(210, 210, 210);
    doc.line(18, 138, pw - 18, 138);
    let idxY = 148;
    CATEGORIES.forEach((cat) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(0, 0, 0);
      doc.text(`${cat.number}   ${cat.name}`, 18, idxY);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(95, 95, 95);
      doc.text(`${cat.products.length} products · ${cat.primaryColorLabel}`, pw - 18, idxY, {
        align: 'right',
      });
      doc.setDrawColor(232, 232, 232);
      doc.line(18, idxY + 4, pw - 18, idxY + 4);
      idxY += 11.5;
    });
    drawWatermarkOnPage(doc, false, recipientName, logoBytes, wm);
    drawCopyrightFooter(doc, 2, false, wm, contact);

    // Fetch all category hero photos concurrently from Workers Static Assets
    const categoryImages = await Promise.all(
      CATEGORIES.map((cat) =>
        cat.imageUrl ? fetchAssetJpeg(env, origin, cat.imageUrl) : Promise.resolve(null),
      ),
    );

    let nextPage = 3;
    CATEGORIES.forEach((cat, idx) => {
      nextPage = addCategoryPages(
        doc,
        cat,
        categoryImages[idx],
        nextPage,
        logoBytes,
        recipientName,
        wm,
        contact,
      );
    });
    addWorkflowAndContactPages(doc, nextPage, logoBytes, recipientName, wm, contact);

    return {
      filename: 'Mayrova-Industries-Complete-Master-Apparel-Catalog.pdf',
      bytes: new Uint8Array(doc.output('arraybuffer')),
    };
  }

  const cat = category!;
  const catBytes = cat.imageUrl ? await fetchAssetJpeg(env, origin, cat.imageUrl) : null;
  addCoverPage(
    doc,
    `${cat.name} Catalog`,
    cat.tagline,
    `Division ${cat.number} · Custom Apparel Manufacturing`,
    logoBytes,
    catBytes,
    cat.slug === 'uniform-wear',
    recipientName,
    wm,
    contact,
  );
  const nextPage = addCategoryPages(doc, cat, catBytes, 2, logoBytes, recipientName, wm, contact);
  addWorkflowAndContactPages(doc, nextPage, logoBytes, recipientName, wm, contact);

  return {
    filename: `Mayrova-Industries-${cat.name.replace(/\s+/g, '-')}-Catalog.pdf`,
    bytes: new Uint8Array(doc.output('arraybuffer')),
  };
}
