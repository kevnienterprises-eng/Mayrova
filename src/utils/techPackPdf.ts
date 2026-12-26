import { GState, jsPDF } from 'jspdf';
import { OFFICIAL_CONTACT } from '../data/catalogData';
import { PANEL_LABELS, buildDefaultPanelColors, getPatternLabel } from '../data/studioLibrary';
import {
  PanelColors,
  PatternStyleId,
  SavedDesignRecord,
  StudioLogoState,
  StudioProductTemplate,
} from '../types/studio';

export interface TechPackInput {
  referenceId: string;
  categoryName: string;
  subCategoryName: string;
  productName: string;
  silhouette: StudioProductTemplate['silhouette'];
  fabricName: string;
  fabricComposition: string;
  fabricStretch: string;
  gsm: number;
  patternId: PatternStyleId;
  patternName?: string;
  panels: PanelColors;
  moq?: string;
  constructionNote?: string;
  logo?: StudioLogoState | null;
  logoFileName?: string;
  logoPlacementLabel?: string;
  brandingMethodName?: string;
  previewDataUrl?: string;
  createdAt?: string;
}

const WORKFLOW_STAGES = [
  '01 Tech Pack',
  '02 Sourcing',
  '03 Patterning',
  '04 Sample',
  '05 Grading',
  '06 Cutting',
  '07 Print / Emb',
  '08 Sewing',
  '09 QC & Pack',
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [20, 20, 20];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some((v) => Number.isNaN(v))) return [20, 20, 20];
  return [r, g, b];
}

function isBottomSilhouette(silhouette: StudioProductTemplate['silhouette']): boolean {
  return silhouette === 'leggings' || silhouette === 'breeches' || silhouette === 'fight-shorts';
}

async function rasterizeDataUrlToPng(dataUrl: string, maxDim = 256): Promise<string | null> {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const ratio = img.width / Math.max(1, img.height);
        const w = ratio >= 1 ? maxDim : Math.max(1, Math.round(maxDim * ratio));
        const h = ratio >= 1 ? Math.max(1, Math.round(maxDim / ratio)) : maxDim;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

function applyWatermarkAndFooter(doc: jsPDF, referenceId: string, pageNum: number, totalPages: number) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();

  // Permanent translucent diagonal watermark
  doc.saveGraphicsState();
  try {
    doc.setGState(new GState({ opacity: 0.08 }));
  } catch {
    // fallback if GState unavailable
  }
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  const lines = [
    { y: 85, x: pw / 2 },
    { y: 165, x: pw / 2 },
    { y: 245, x: pw / 2 },
  ];
  lines.forEach((pos) => {
    doc.text('MAYROVA INDUSTRIES', pos.x, pos.y, { align: 'center', angle: 34 });
  });
  doc.restoreGraphicsState();

  // Bottom copyright bar
  doc.setDrawColor(210, 210, 210);
  doc.setLineWidth(0.3);
  doc.line(14, ph - 14, pw - 14, ph - 14);
  doc.setTextColor(95, 95, 95);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(
    `© MAYROVA INDUSTRIES · Sialkot, Pakistan · Ref: ${referenceId} · Official Tech Pack Specification`,
    14,
    ph - 8.5,
  );
  doc.text(`Page ${pageNum} of ${totalPages}`, pw - 14, ph - 8.5, { align: 'right' });
}

function drawCallout(
  doc: jsPDF,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  label: string,
  align: 'left' | 'right' = 'left',
) {
  doc.setDrawColor(80, 80, 80);
  doc.setLineWidth(0.25);
  doc.line(x1, y1, x2, y2);
  doc.setFillColor(0, 0, 0);
  doc.circle(x1, y1, 0.7, 'F');
  doc.setTextColor(40, 40, 40);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  const offset = align === 'left' ? 1.5 : -1.5;
  doc.text(label, x2 + offset, y2 + 0.8, { align });
}

function drawFlatGarment(
  doc: jsPDF,
  cx: number,
  cy: number,
  scale: number,
  isBack: boolean,
  silhouette: StudioProductTemplate['silhouette'],
  panels: PanelColors,
  logoPng: string | null,
  logo?: StudioLogoState | null,
) {
  const [br, bg, bb] = hexToRgb(panels.body);
  const [sr, sg, sb] = hexToRgb(panels.sleeves);
  const [cr, cg, cb] = hexToRgb(panels.collar);
  const [fr, fg, fb] = hexToRgb(panels.cuffs);
  const [wr, wg, wb] = hexToRgb(panels.waistband);
  const [pr, pg, pb] = hexToRgb(panels.sidePanels);
  const [pir, pig, pib] = hexToRgb(panels.piping);
  const [str, stg, stb] = hexToRgb(panels.stitching);

  const isBottom = isBottomSilhouette(silhouette);
  const isShortBottom = silhouette === 'fight-shorts';
  const isSleeveless = silhouette === 'sports-bra';

  doc.setDrawColor(35, 35, 35);
  doc.setLineWidth(0.35);

  if (isBottom) {
    // Waistband
    doc.setFillColor(wr, wg, wb);
    doc.rect(cx - 17 * scale, cy - 28 * scale, 34 * scale, 6 * scale, 'FD');

    const legH = isShortBottom ? 24 : 50;
    // Left leg
    doc.setFillColor(br, bg, bb);
    doc.rect(cx - 17 * scale, cy - 22 * scale, 15.5 * scale, legH * scale, 'FD');
    // Right leg
    doc.rect(cx + 1.5 * scale, cy - 22 * scale, 15.5 * scale, legH * scale, 'FD');

    // Side panels
    doc.setFillColor(pr, pg, pb);
    doc.rect(cx - 17 * scale, cy - 22 * scale, 3.2 * scale, legH * scale, 'FD');
    doc.rect(cx + 13.8 * scale, cy - 22 * scale, 3.2 * scale, legH * scale, 'FD');

    // Cuffs / Hem
    doc.setFillColor(fr, fg, fb);
    doc.rect(cx - 17 * scale, cy + (-22 + legH - 4) * scale, 15.5 * scale, 4 * scale, 'FD');
    doc.rect(cx + 1.5 * scale, cy + (-22 + legH - 4) * scale, 15.5 * scale, 4 * scale, 'FD');

    // Center seam / fly stitching
    doc.setDrawColor(str, stg, stb);
    doc.setLineWidth(0.25);
    doc.setLineDashPattern([1, 1], 0);
    doc.line(cx, cy - 22 * scale, cx, cy + (isShortBottom ? -6 : -2) * scale);
    doc.setLineDashPattern([], 0);
  } else {
    // Top garment silhouette
    const bodyH = silhouette === 'sports-bra' ? 24 : 46;
    const bodyTop = cy - 22 * scale;
    const bodyBot = bodyTop + bodyH * scale;
    const sleeveH = silhouette === 'tee' || silhouette === 'polo' || silhouette === 'competition-shirt' ? 18 : 34;

    // Sleeves (if not sports bra)
    if (!isSleeveless) {
      doc.setFillColor(sr, sg, sb);
      // Left sleeve
      doc.lines(
        [
          [-16 * scale, 6 * scale],
          [-5 * scale, sleeveH * scale],
          [7 * scale, -1 * scale],
          [14 * scale, -(sleeveH - 6) * scale],
        ],
        cx - 17 * scale,
        bodyTop + 2 * scale,
        [1, 1],
        'FD',
        true,
      );
      // Right sleeve
      doc.lines(
        [
          [16 * scale, 6 * scale],
          [5 * scale, sleeveH * scale],
          [-7 * scale, -1 * scale],
          [-14 * scale, -(sleeveH - 6) * scale],
        ],
        cx + 17 * scale,
        bodyTop + 2 * scale,
        [1, 1],
        'FD',
        true,
      );

      // Sleeve cuffs
      doc.setFillColor(fr, fg, fb);
      doc.rect(cx - 33 * scale, bodyTop + (sleeveH + 3.5) * scale, 7.5 * scale, 3 * scale, 'FD');
      doc.rect(cx + 25.5 * scale, bodyTop + (sleeveH + 3.5) * scale, 7.5 * scale, 3 * scale, 'FD');
    }

    // Main Torso Body
    doc.setFillColor(br, bg, bb);
    doc.rect(cx - 17 * scale, bodyTop, 34 * scale, bodyH * scale, 'FD');

    // Side Panels
    doc.setFillColor(pr, pg, pb);
    doc.rect(cx - 17 * scale, bodyTop + 10 * scale, 3.6 * scale, (bodyH - 13) * scale, 'FD');
    doc.rect(cx + 13.4 * scale, bodyTop + 10 * scale, 3.6 * scale, (bodyH - 13) * scale, 'FD');

    // Piping along side panel seam
    doc.setDrawColor(pir, pig, pib);
    doc.setLineWidth(0.5);
    doc.line(cx - 13.3 * scale, bodyTop + 10 * scale, cx - 13.3 * scale, bodyBot - 3.5 * scale);
    doc.line(cx + 13.3 * scale, bodyTop + 10 * scale, cx + 13.3 * scale, bodyBot - 3.5 * scale);

    // Waistband / Bottom Hem
    doc.setDrawColor(35, 35, 35);
    doc.setLineWidth(0.35);
    doc.setFillColor(wr, wg, wb);
    doc.rect(cx - 17 * scale, bodyBot - 4 * scale, 34 * scale, 4 * scale, 'FD');

    // Collar / Hood
    doc.setFillColor(cr, cg, cb);
    if (silhouette === 'hoodie') {
      doc.roundedRect(cx - 11 * scale, bodyTop - 11 * scale, 22 * scale, 13 * scale, 4, 4, 'FD');
      if (!isBack) {
        doc.setFillColor(245, 245, 245);
        doc.ellipse(cx, bodyTop + 2 * scale, 6.5 * scale, 4 * scale, 'FD');
      }
    } else if (silhouette === 'polo' || silhouette === 'uniform-shirt' || silhouette === 'competition-shirt') {
      doc.rect(cx - 9 * scale, bodyTop - 4 * scale, 18 * scale, 5.5 * scale, 'FD');
      if (!isBack) {
        doc.setDrawColor(pir, pig, pib);
        doc.rect(cx - 2 * scale, bodyTop + 1.5 * scale, 4 * scale, 11 * scale, 'FD');
      }
    } else {
      doc.ellipse(cx, bodyTop + 0.5 * scale, 7.5 * scale, isBack ? 2.5 * scale : 4.2 * scale, 'FD');
    }

    // Center Zipper for jackets / tracksuits
    if ((silhouette === 'jacket' || silhouette === 'tracksuit' || silhouette === 'workwear-jacket') && !isBack) {
      doc.setDrawColor(pir, pig, pib);
      doc.setLineWidth(0.5);
      doc.line(cx, bodyTop + 2 * scale, cx, bodyBot - 4 * scale);
    }

    // Decorative flatlock stitching
    doc.setDrawColor(str, stg, stb);
    doc.setLineWidth(0.25);
    doc.setLineDashPattern([1, 1], 0);
    doc.line(cx - 16 * scale, bodyBot - 5.2 * scale, cx + 16 * scale, bodyBot - 5.2 * scale);
    doc.setLineDashPattern([], 0);
  }

  // Embed rasterized logo if placed on this view
  if (logoPng && logo) {
    const onThisFace =
      (!isBack && (logo.angle === 'front' || logo.angle === 'left' || logo.angle === 'right')) ||
      (isBack && logo.angle === 'back');
    if (onThisFace) {
      const boxW = Math.min(18, Math.max(7, 11 * logo.scale)) * scale;
      const boxH = boxW;
      const lx = cx + ((logo.x - 50) / 100) * 32 * scale - boxW / 2;
      const ly = cy - 16 * scale + ((logo.y - 30) / 100) * 36 * scale - boxH / 2;
      try {
        doc.addImage(logoPng, 'PNG', lx, ly, boxW, boxH);
      } catch {
        // skip invalid image gracefully
      }
    }
  }
}

export async function downloadTechPackPdf(input: TechPackInput): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pw = doc.internal.pageSize.getWidth();
  const totalPages = 2;

  const logoPng = input.logo?.dataUrl
    ? await rasterizeDataUrlToPng(input.logo.dataUrl, 240)
    : null;

  const patternLabel = input.patternName || getPatternLabel(input.patternId);
  const dateLabel = input.createdAt || new Date().toLocaleDateString();

  // ================= PAGE 1: OVERVIEW & ANNOTATED FLATS =================
  // Header Band
  doc.setFillColor(0, 0, 0);
  doc.rect(0, 0, pw, 29, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('MAYROVA INDUSTRIES', 14, 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('MANUFACTURING TECH PACK & BILL OF MATERIALS SPECIFICATION', 14, 19.5);
  doc.setFontSize(7.5);
  doc.setTextColor(200, 200, 200);
  doc.text('Sialkot, Pakistan  ·  OEM / ODM / Private Label B2B Apparel Manufacturing', 14, 24.5);

  doc.setTextColor(255, 255, 255);
  doc.setFont('courier', 'bold');
  doc.setFontSize(10);
  doc.text(`REF: ${input.referenceId}`, pw - 14, 13, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(200, 200, 200);
  doc.text(`DATE: ${dateLabel}`, pw - 14, 19.5, { align: 'right' });
  doc.text(`CATEGORY: ${input.categoryName.toUpperCase()}`, pw - 14, 24.5, { align: 'right' });

  // Title Block
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text(input.subCategoryName.toUpperCase(), 14, 41);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(80, 80, 80);
  doc.text(
    `Silhouette: ${input.productName}   ·   Pattern: ${patternLabel}   ·   Target MOQ: ${input.moq || '50 pcs / style'}`,
    14,
    46.5,
  );
  if (input.constructionNote) {
    doc.setFontSize(8);
    doc.text(`Construction: ${input.constructionNote}`, 14, 51.5);
  }

  // Technical Drawings Container
  doc.setDrawColor(215, 215, 215);
  doc.setFillColor(248, 248, 248);
  doc.rect(14, 57, pw - 28, 128, 'FD');

  doc.setDrawColor(225, 225, 225);
  doc.line(pw / 2, 57, pw / 2, 185);

  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('FRONT VIEW — TECHNICAL FLAT', 14 + (pw - 28) / 4, 65, { align: 'center' });
  doc.text('BACK VIEW — TECHNICAL FLAT', 14 + ((pw - 28) * 3) / 4, 65, { align: 'center' });

  const frontCx = 14 + (pw - 28) / 4;
  const backCx = 14 + ((pw - 28) * 3) / 4;
  const flatCy = 122;
  const flatScale = 1.15;

  drawFlatGarment(doc, frontCx, flatCy, flatScale, false, input.silhouette, input.panels, logoPng, input.logo);
  drawFlatGarment(doc, backCx, flatCy, flatScale, true, input.silhouette, input.panels, logoPng, input.logo);

  // Annotations on Front Flat
  drawCallout(doc, frontCx + 6, flatCy - 24, frontCx + 27, flatCy - 30, 'Collar / Hood', 'left');
  drawCallout(doc, frontCx - 16, flatCy - 5, frontCx - 29, flatCy - 12, 'Body Panel', 'right');
  drawCallout(doc, frontCx - 18, flatCy + 10, frontCx - 29, flatCy + 15, 'Side Panel', 'right');
  drawCallout(doc, frontCx + 15, flatCy + 24, frontCx + 27, flatCy + 30, 'Waistband / Hem', 'left');
  if (input.logo) {
    drawCallout(doc, frontCx, flatCy - 6, frontCx + 27, flatCy - 6, `Logo: ${input.brandingMethodName || 'Custom'}`, 'left');
  }

  // Annotations on Back Flat
  drawCallout(doc, backCx - 12, flatCy + 2, backCx - 28, flatCy - 2, 'Stitching Seam', 'right');
  drawCallout(doc, backCx + 15, flatCy + 14, backCx + 26, flatCy + 20, 'Piping / Trim', 'left');

  // Quick Production Summary Card
  doc.setDrawColor(0, 0, 0);
  doc.setFillColor(255, 255, 255);
  doc.rect(14, 194, pw - 28, 72, 'FD');
  doc.setFillColor(242, 242, 242);
  doc.rect(14, 194, pw - 28, 8.5, 'F');
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('QUICK SPECIFICATION SUMMARY', 18, 199.8);

  const summaryRows: [string, string][] = [
    ['Division / Category', input.categoryName],
    ['Sub-Category / Style', input.subCategoryName],
    ['Base Fabric', `${input.fabricName} (${input.fabricComposition})`],
    ['Custom Fabric Weight', `${input.gsm} GSM`],
    ['Surface Pattern', patternLabel],
    ['Primary Body HEX', input.panels.body.toUpperCase()],
    ['Logo Placement', input.logoPlacementLabel || (input.logo ? input.logo.placementId : 'None')],
    ['Branding Method', input.brandingMethodName || (input.logo ? input.logo.brandingMethodId : 'N/A')],
  ];

  let sy = 209.5;
  summaryRows.forEach(([k, v], i) => {
    if (i > 0) {
      doc.setDrawColor(235, 235, 235);
      doc.line(18, sy - 4.2, pw - 18, sy - 4.2);
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(90, 90, 90);
    doc.text(k, 18, sy);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0, 0, 0);
    doc.text(v, 76, sy);
    sy += 7.1;
  });

  // Mini color swatch row preview inside summary
  const chipStartX = 148;
  PANEL_LABELS.forEach((p, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = chipStartX + col * 24;
    const y = 210 + row * 12;
    const [r, g, b] = hexToRgb(input.panels[p.key]);
    doc.setFillColor(r, g, b);
    doc.setDrawColor(30, 30, 30);
    doc.rect(x, y, 5.5, 5.5, 'FD');
    doc.setFont('courier', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(40, 40, 40);
    doc.text(input.panels[p.key].toUpperCase(), x + 7, y + 4);
  });

  applyWatermarkAndFooter(doc, input.referenceId, 1, totalPages);

  // ================= PAGE 2: BOM, PANELS, SIZING & LINKS =================
  doc.addPage();
  doc.setFillColor(0, 0, 0);
  doc.rect(0, 0, pw, 18, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`MAYROVA INDUSTRIES  ·  BILL OF MATERIALS & SIZING  (${input.referenceId})`, 14, 11.5);

  // Section 1: 8-Panel Color Breakdown Table
  let y = 28;
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('1. MULTI-PANEL COLOR BREAKDOWN (HEX & RGB)', 14, y);
  y += 4;

  doc.setFillColor(242, 242, 242);
  doc.rect(14, y, pw - 28, 7, 'F');
  doc.setFontSize(7.5);
  doc.text('PANEL', 18, y + 4.8);
  doc.text('SWATCH', 68, y + 4.8);
  doc.text('HEX CODE', 96, y + 4.8);
  doc.text('RGB VALUES', 132, y + 4.8);
  doc.text('FINISH', 168, y + 4.8);
  y += 7;

  PANEL_LABELS.forEach((panel) => {
    const hex = input.panels[panel.key].toUpperCase();
    const [r, g, b] = hexToRgb(hex);
    doc.setDrawColor(230, 230, 230);
    doc.rect(14, y, pw - 28, 8, 'S');
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(panel.label, 18, y + 5.2);

    doc.setFillColor(r, g, b);
    doc.setDrawColor(40, 40, 40);
    doc.rect(68, y + 1.5, 14, 5, 'FD');

    doc.setFont('courier', 'normal');
    doc.setFontSize(8);
    doc.text(hex, 96, y + 5.2);
    doc.text(`rgb(${r}, ${g}, ${b})`, 132, y + 5.2);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(panel.key === 'body' ? patternLabel : 'Solid Dyed / Trim', 168, y + 5.2);
    y += 8;
  });

  // Section 2: Fabric & Artwork Production Specs
  y += 9;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(0, 0, 0);
  doc.text('2. FABRIC, GSM & BRANDING SPECIFICATIONS', 14, y);
  y += 4;

  const techRows: [string, string][] = [
    ['Fabric Name', input.fabricName],
    ['Composition', input.fabricComposition],
    ['Weight Specification', `${input.gsm} GSM (Custom Tolerance ±5%)`],
    ['Stretch & Recovery', input.fabricStretch],
    ['All-Over Pattern Style', patternLabel],
    ['Uploaded / Stock Artwork', input.logoFileName || input.logo?.name || 'No artwork attached'],
    ['Branding Method', input.brandingMethodName || (input.logo ? input.logo.brandingMethodId : 'None')],
    ['Artwork Placement', input.logoPlacementLabel || (input.logo ? input.logo.placementId : 'None')],
    [
      'Artwork Scale / Rotation',
      input.logo ? `${Math.round(input.logo.scale * 100)}% scale  ·  ${input.logo.rotation}° rotation` : '—',
    ],
  ];

  techRows.forEach(([label, val]) => {
    doc.setDrawColor(232, 232, 232);
    doc.rect(14, y, pw - 28, 7, 'S');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(80, 80, 80);
    doc.text(label, 18, y + 4.7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0, 0, 0);
    doc.text(val, 78, y + 4.7);
    y += 7;
  });

  // Section 3: Sizing Matrix
  y += 9;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('3. STANDARD REFERENCE SIZING MATRIX (CM / UNISEX GRADED)', 14, y);
  y += 4;

  const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  const isBottom = isBottomSilhouette(input.silhouette);
  const measureRows = isBottom
    ? [
        ['Waist (Relaxed)', '64', '68', '72', '76', '80', '84'],
        ['Hip Width', '86', '90', '94', '98', '102', '106'],
        ['Inseam Length', '68', '70', '72', '74', '75', '76'],
      ]
    : [
        ['Chest (1/2)', '48', '51', '54', '57', '60', '63'],
        ['Body Length', '66', '69', '72', '75', '77', '79'],
        ['Shoulder Width', '43', '45', '47', '49', '51', '53'],
      ];

  const colW = (pw - 28 - 44) / sizes.length;
  doc.setFillColor(242, 242, 242);
  doc.rect(14, y, pw - 28, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('MEASUREMENT', 18, y + 4.7);
  sizes.forEach((s, idx) => {
    doc.text(s, 58 + idx * colW + colW / 2, y + 4.7, { align: 'center' });
  });
  y += 7;

  measureRows.forEach((row) => {
    doc.setDrawColor(230, 230, 230);
    doc.rect(14, y, pw - 28, 7, 'S');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.text(row[0], 18, y + 4.7);
    doc.setFont('courier', 'normal');
    for (let i = 1; i < row.length; i++) {
      doc.text(row[i], 58 + (i - 1) * colW + colW / 2, y + 4.7, { align: 'center' });
    }
    y += 7;
  });
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(6.8);
  doc.setTextColor(100, 100, 100);
  doc.text('Custom buyer grading, US/EU/UK fits, and private label sizing charts supported on bulk orders.', 14, y + 4.5);

  // Section 4: 9-Stage Manufacturing Workflow
  y += 12;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(0, 0, 0);
  doc.text('4. 9-STAGE MANUFACTURING WORKFLOW', 14, y);
  y += 4;

  const boxW = (pw - 28) / 3;
  WORKFLOW_STAGES.forEach((stage, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const sx = 14 + col * boxW;
    const syBox = y + row * 8.5;
    doc.setDrawColor(210, 210, 210);
    doc.setFillColor(row % 2 === 0 ? 250 : 244, row % 2 === 0 ? 250 : 244, row % 2 === 0 ? 250 : 244);
    doc.rect(sx, syBox, boxW, 7.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(20, 20, 20);
    doc.text(stage.toUpperCase(), sx + 3, syBox + 4.8);
  });

  // Official Contact Box with clickable links
  y += 33;
  doc.setFillColor(0, 0, 0);
  doc.rect(14, y, pw - 28, 25, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('SUBMIT THIS TECH PACK FOR SAMPLE & BULK QUOTATION', 18, y + 7);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);

  const waLabel = `WhatsApp: ${OFFICIAL_CONTACT.whatsappDisplay}`;
  doc.textWithLink(waLabel, 18, y + 14.5, { url: OFFICIAL_CONTACT.whatsappLink });
  const mailLabel = `Email: ${OFFICIAL_CONTACT.emailAddress}`;
  doc.textWithLink(mailLabel, 78, y + 14.5, { url: `mailto:${OFFICIAL_CONTACT.emailAddress}` });
  const aliLabel = 'Alibaba TrustPass Verified Profile';
  doc.textWithLink(aliLabel, 18, y + 20.5, { url: OFFICIAL_CONTACT.alibabaUrl });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(195, 195, 195);
  doc.text('MOQ from 40–50 pcs/style · Global DHL/FedEx/Air/Sea DDP', pw - 18, y + 20.5, { align: 'right' });

  applyWatermarkAndFooter(doc, input.referenceId, 2, totalPages);

  doc.save(`Mayrova-TechPack-${input.referenceId}.pdf`);
}

export async function downloadSavedDesignTechPack(d: SavedDesignRecord): Promise<void> {
  const panels: PanelColors = buildDefaultPanelColors(d.bodyColorHex, d.accentColorHex, d.panels);
  const guessSilhouette = (): StudioProductTemplate['silhouette'] => {
    const n = `${d.subCategoryName ?? ''} ${d.productName}`.toLowerCase();
    if (n.includes('legging') || n.includes('jogger')) return 'leggings';
    if (n.includes('short')) return 'fight-shorts';
    if (n.includes('breech')) return 'breeches';
    if (n.includes('bra') || n.includes('stringer')) return 'sports-bra';
    if (n.includes('hoodie')) return 'hoodie';
    if (n.includes('polo')) return 'polo';
    if (n.includes('sweatshirt')) return 'sweatshirt';
    if (n.includes('tracksuit') || n.includes('quarter-zip')) return 'tracksuit';
    if (n.includes('jacket')) return 'jacket';
    if (n.includes('rash')) return 'rashguard';
    return 'tee';
  };

  await downloadTechPackPdf({
    referenceId: d.referenceId,
    categoryName: d.categoryName,
    subCategoryName: d.subCategoryName || d.productName,
    productName: d.productName,
    silhouette: guessSilhouette(),
    fabricName: d.fabricName,
    fabricComposition: d.fabricComposition,
    fabricStretch: 'See custom studio specification',
    gsm: d.gsm,
    patternId: d.patternId ?? 'solid',
    patternName: d.patternName,
    panels,
    logoFileName: d.logoFileName,
    logoPlacementLabel: d.logoPlacementLabel,
    brandingMethodName: d.brandingMethodName,
    previewDataUrl: d.previewDataUrl,
    createdAt: d.savedAt,
  });
}
