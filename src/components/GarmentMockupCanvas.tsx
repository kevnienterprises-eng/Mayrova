import React, { useRef, useState } from 'react';
import {
  GarmentAngle,
  PanelColors,
  PatternStyleId,
  StudioFabric,
  StudioLogoState,
  StudioProductTemplate,
} from '../types/studio';

interface GarmentMockupCanvasProps {
  product: StudioProductTemplate;
  fabric: StudioFabric;
  bodyColorHex: string;
  accentColorHex: string;
  panelColors?: PanelColors;
  patternId?: PatternStyleId;
  angle: GarmentAngle;
  logo: StudioLogoState | null;
  onUpdateLogoPosition?: (x: number, y: number) => void;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  className?: string;
}

function isVeryLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return r * 0.299 + g * 0.587 + b * 0.114 > 195;
}

function renderWeavePattern(id: string, weave: StudioFabric['weaveType'], isLight: boolean) {
  const dark = isLight ? 'rgba(0,0,0,0.09)' : 'rgba(0,0,0,0.2)';
  const light = isLight ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.12)';
  switch (weave) {
    case 'mesh':
      return (
        <pattern id={id} width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="3.5" cy="3.5" r="1.35" fill={dark} />
          <circle cx="0" cy="0" r="0.8" fill={light} />
        </pattern>
      );
    case 'birdseye':
      return (
        <pattern id={id} width="9" height="9" patternUnits="userSpaceOnUse">
          <polygon points="4.5,1 7,4.5 4.5,8 2,4.5" fill="none" stroke={dark} strokeWidth="0.7" />
        </pattern>
      );
    case 'waffle':
      return (
        <pattern id={id} width="8" height="8" patternUnits="userSpaceOnUse">
          <rect x="0.5" y="0.5" width="6.5" height="6.5" fill="none" stroke={dark} strokeWidth="0.9" />
          <rect x="1.5" y="1.5" width="4.5" height="4.5" fill={light} opacity="0.25" />
        </pattern>
      );
    case 'twill':
      return (
        <pattern id={id} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <line x1="0" y1="0" x2="0" y2="8" stroke={dark} strokeWidth="1.4" />
          <line x1="4" y1="0" x2="4" y2="8" stroke={light} strokeWidth="0.8" />
        </pattern>
      );
    case 'canvas':
      return (
        <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse">
          <line x1="0" y1="3" x2="6" y2="3" stroke={dark} strokeWidth="1.1" />
          <line x1="3" y1="0" x2="3" y2="6" stroke={light} strokeWidth="0.9" />
        </pattern>
      );
    case 'fleece':
      return (
        <pattern id={id} width="10" height="10" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="3" r="0.9" fill={light} />
          <circle cx="7" cy="6" r="1" fill={dark} />
          <circle cx="5" cy="1.5" r="0.6" fill={dark} />
        </pattern>
      );
    case 'terry':
      return (
        <pattern id={id} width="8" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 3 Q2 1 4 3 T8 3" fill="none" stroke={dark} strokeWidth="0.8" />
          <path d="M0 5.5 Q2 3.5 4 5.5 T8 5.5" fill="none" stroke={light} strokeWidth="0.5" />
        </pattern>
      );
    case 'compression':
      return (
        <pattern id={id} width="5" height="5" patternUnits="userSpaceOnUse">
          <line x1="0" y1="2.5" x2="5" y2="2.5" stroke={light} strokeWidth="0.55" />
        </pattern>
      );
    default:
      return (
        <pattern id={id} width="4" height="4" patternUnits="userSpaceOnUse">
          <line x1="2" y1="0" x2="2" y2="4" stroke={dark} strokeWidth="0.55" />
          <line x1="0" y1="2" x2="4" y2="2" stroke={light} strokeWidth="0.35" />
        </pattern>
      );
  }
}

function renderGraphicPattern(id: string, style: PatternStyleId, accentHex: string) {
  switch (style) {
    case 'chevron':
      return (
        <pattern id={id} width="120" height="46" patternUnits="userSpaceOnUse">
          <polygon points="0,8 60,34 120,8 120,24 60,46 0,24" fill={accentHex} opacity="0.34" />
        </pattern>
      );
    case 'dot-matrix':
      return (
        <pattern id={id} width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="2.2" fill={accentHex} opacity="0.32" />
          <circle cx="11" cy="11" r="1.4" fill="#000000" opacity="0.22" />
        </pattern>
      );
    case 'team-stripes':
      return (
        <pattern id={id} width="300" height="180" patternUnits="userSpaceOnUse">
          <rect x="0" y="96" width="300" height="14" fill={accentHex} opacity="0.65" />
          <rect x="0" y="118" width="300" height="7" fill={accentHex} opacity="0.45" />
        </pattern>
      );
    case 'geometric':
      return (
        <pattern id={id} width="40" height="40" patternUnits="userSpaceOnUse">
          <polygon points="0,0 40,20 0,40" fill={accentHex} opacity="0.24" />
          <polygon points="40,0 40,40 20,20" fill="#000000" opacity="0.14" />
        </pattern>
      );
    case 'camo':
      return (
        <pattern id={id} width="96" height="96" patternUnits="userSpaceOnUse">
          <ellipse cx="22" cy="24" rx="22" ry="12" fill={accentHex} opacity="0.32" transform="rotate(-18 22 24)" />
          <ellipse cx="66" cy="30" rx="20" ry="11" fill="#000000" opacity="0.24" transform="rotate(24 66 30)" />
          <ellipse cx="44" cy="70" rx="26" ry="13" fill="#000000" opacity="0.2" transform="rotate(-12 44 70)" />
          <ellipse cx="82" cy="82" rx="18" ry="10" fill={accentHex} opacity="0.26" />
        </pattern>
      );
    case 'marbled':
      return (
        <pattern id={id} width="100" height="60" patternUnits="userSpaceOnUse">
          <path d="M0 20 Q25 4 50 20 T100 20" fill="none" stroke={accentHex} strokeWidth="6" opacity="0.26" />
          <path d="M0 44 Q25 58 50 44 T100 44" fill="none" stroke="#FFFFFF" strokeWidth="3" opacity="0.22" />
        </pattern>
      );
    case 'vintage-wash':
      return (
        <pattern id={id} width="80" height="80" patternUnits="userSpaceOnUse">
          <circle cx="24" cy="28" r="24" fill="#FFFFFF" opacity="0.1" />
          <circle cx="62" cy="60" r="28" fill="#000000" opacity="0.12" />
        </pattern>
      );
    case 'gradient':
      return (
        <linearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={accentHex} stopOpacity="0.24" />
          <stop offset="55%" stopColor="#000000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.38" />
        </linearGradient>
      );
    default:
      return null;
  }
}

export const GarmentMockupCanvas: React.FC<GarmentMockupCanvasProps> = ({
  product,
  fabric,
  bodyColorHex,
  accentColorHex,
  panelColors,
  patternId = 'solid',
  angle,
  logo,
  onUpdateLogoPosition,
  svgRef,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);

  const pBody = panelColors?.body ?? bodyColorHex;
  const pSleeves =
    panelColors?.sleeves ??
    ((product.silhouette === 'jacket' ||
      product.silhouette === 'tracksuit' ||
      product.silhouette === 'rashguard') &&
    product.hasAccentPanel
      ? accentColorHex
      : bodyColorHex);
  const pCollar = panelColors?.collar ?? (product.hasAccentPanel ? accentColorHex : bodyColorHex);
  const pCuffs =
    panelColors?.cuffs ??
    (product.hasAccentPanel &&
    (product.silhouette === 'sweatshirt' || product.silhouette === 'jacket')
      ? accentColorHex
      : bodyColorHex);
  const pWaist = panelColors?.waistband ?? accentColorHex;
  const pSide = panelColors?.sidePanels ?? accentColorHex;
  const pPiping = panelColors?.piping ?? '#FFFFFF';
  const pStitch =
    panelColors?.stitching ??
    (isVeryLightHex(pBody) ? 'rgba(20,20,20,0.45)' : 'rgba(255,255,255,0.45)');

  const isLightBody = isVeryLightHex(pBody);
  const outline = '#121212';
  const patternIdWeave = `weave-${fabric.id}-${angle}`;
  const graphicPatternId = `gpat-${patternId}-${angle}`;
  const shadeId = `shade-${product.id}-${angle}`;
  const isSide = angle === 'left' || angle === 'right';
  const isBack = angle === 'back';
  const s = product.silhouette;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !onUpdateLogoPosition || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(12, Math.min(88, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(10, Math.min(88, ((e.clientY - rect.top) / rect.height) * 100));
    onUpdateLogoPosition(Math.round(x), Math.round(y));
  };

  const renderFillLayers = (d: string, fillHex = pBody, applyGraphic = false) => (
    <>
      <path d={d} fill={fillHex} stroke={outline} strokeWidth="2.2" strokeLinejoin="round" />
      {applyGraphic && patternId !== 'solid' && (
        <path d={d} fill={`url(#${graphicPatternId})`} pointerEvents="none" />
      )}
      <path d={d} fill={`url(#${patternIdWeave})`} opacity="0.88" pointerEvents="none" />
      <path d={d} fill={`url(#${shadeId})`} opacity="0.52" pointerEvents="none" />
    </>
  );

  const renderGarment = () => {
    if (isSide) {
      const isBottom = s === 'leggings' || s === 'breeches' || s === 'fight-shorts';
      if (isBottom) {
        const legPath =
          s === 'fight-shorts'
            ? 'M118 76 L182 76 L192 224 L112 224 Z'
            : 'M120 42 L180 42 L188 308 L138 308 L116 140 Z';
        return (
          <g>
            {renderFillLayers(legPath, pBody, true)}
            <rect x="120" y="42" width="60" height="18" fill={pWaist} stroke={outline} strokeWidth="1.5" />
            <rect x="148" y="60" width="9" height={s === 'fight-shorts' ? 160 : 244} fill={pSide} opacity="0.88" />
            <line x1="147" y1="60" x2="147" y2={s === 'fight-shorts' ? 220 : 302} stroke={pPiping} strokeWidth="1.6" />
            <line x1="158" y1="62" x2="158" y2={s === 'fight-shorts' ? 220 : 302} stroke={pStitch} strokeDasharray="5 4" strokeWidth="1.2" />
            {s === 'breeches' && (
              <ellipse cx="152" cy="190" rx="16" ry="38" fill={pSide} opacity="0.45" />
            )}
          </g>
        );
      }

      const bodySide = 'M114 66 Q150 48 184 68 L194 276 L108 276 Z';
      const sleeveSide =
        s === 'tee' || s === 'polo' || s === 'sports-bra' || s === 'rashguard'
          ? 'M126 78 Q152 72 174 88 L178 158 L128 164 Z'
          : 'M126 78 Q152 72 174 88 L172 252 L134 252 Z';
      return (
        <g transform={angle === 'right' ? 'translate(300,0) scale(-1,1)' : undefined}>
          {s === 'hoodie' && (
            <path d="M114 66 Q128 20 170 40 L176 70 Z" fill={pCollar} stroke={outline} strokeWidth="2" />
          )}
          {renderFillLayers(bodySide, pBody, true)}
          {renderFillLayers(sleeveSide, pSleeves, true)}
          <rect x="148" y="88" width="12" height="184" fill={pSide} opacity="0.82" />
          <line x1="126" y1="158" x2="178" y2="158" stroke={pStitch} strokeWidth="1.2" strokeDasharray="4 3" />
        </g>
      );
    }

    if (s === 'leggings' || s === 'breeches') {
      const path = 'M86 38 L214 38 L228 312 L176 312 L150 132 L124 312 L72 312 Z';
      return (
        <g>
          {renderFillLayers(path, pBody, true)}
          <path d="M86 38 L214 38 L214 60 L86 60 Z" fill={pWaist} stroke={outline} strokeWidth="1.6" />
          <line x1="86" y1="60" x2="214" y2="60" stroke={pPiping} strokeWidth="1.4" />
          <path d="M86 60 L96 60 L82 312 L72 312 Z" fill={pSide} opacity="0.86" />
          <path d="M214 60 L204 60 L218 312 L228 312 Z" fill={pSide} opacity="0.86" />
          <line x1="150" y1="60" x2="150" y2="132" stroke={pStitch} strokeWidth="1.2" />
          <rect x="72" y="298" width="52" height="14" fill={pCuffs} stroke={outline} strokeWidth="1.2" />
          <rect x="176" y="298" width="52" height="14" fill={pCuffs} stroke={outline} strokeWidth="1.2" />
          {s === 'breeches' && (
            <>
              <ellipse cx="108" cy="212" rx="14" ry="34" fill={pSide} opacity="0.55" stroke={outline} strokeWidth="0.8" />
              <ellipse cx="192" cy="212" rx="14" ry="34" fill={pSide} opacity="0.55" stroke={outline} strokeWidth="0.8" />
            </>
          )}
        </g>
      );
    }

    if (s === 'fight-shorts') {
      const path = 'M72 68 L228 68 L244 238 L172 244 L150 162 L128 244 L56 238 Z';
      return (
        <g>
          {renderFillLayers(path, pBody, true)}
          <rect x="72" y="68" width="156" height="24" fill={pWaist} stroke={outline} strokeWidth="1.8" />
          <path d="M72 92 L84 92 L70 238 L56 238 Z" fill={pSide} opacity="0.88" />
          <path d="M228 92 L216 92 L230 238 L244 238 Z" fill={pSide} opacity="0.88" />
          <path d="M72 206 L86 238 M228 206 L214 238" stroke={pPiping} strokeWidth="2.2" />
          <line x1="150" y1="92" x2="150" y2="162" stroke={pStitch} strokeWidth="1.3" />
          {!isBack && <rect x="136" y="74" width="28" height="12" fill="none" stroke={pStitch} strokeWidth="1.2" />}
        </g>
      );
    }

    if (s === 'sports-bra') {
      const path = 'M86 68 L112 68 L124 128 L176 128 L188 68 L214 68 L228 204 L72 204 Z';
      return (
        <g>
          {renderFillLayers(path, pBody, true)}
          <rect x="72" y="182" width="156" height="22" fill={pWaist} stroke={outline} strokeWidth="1.8" />
          <line x1="72" y1="182" x2="228" y2="182" stroke={pPiping} strokeWidth="1.6" />
          <path d="M112 68 Q150 144 188 68" fill="none" stroke={pStitch} strokeWidth="1.2" />
        </g>
      );
    }

    const isLongSleeve =
      s === 'hoodie' ||
      s === 'sweatshirt' ||
      s === 'jacket' ||
      s === 'tracksuit' ||
      s === 'workwear-jacket' ||
      s === 'competition-shirt' ||
      s === 'uniform-shirt';

    const torsoPath = 'M88 58 L150 74 L212 58 L216 286 L84 286 Z';
    const leftSleevePath = isLongSleeve
      ? 'M88 58 L30 122 L48 266 L76 264 L88 142 Z'
      : 'M88 58 L28 118 L56 154 L88 122 Z';
    const rightSleevePath = isLongSleeve
      ? 'M212 58 L270 122 L252 266 L224 264 L212 142 Z'
      : 'M212 58 L272 118 L244 154 L212 122 Z';

    return (
      <g>
        {s === 'hoodie' && (
          <path
            d="M104 60 Q150 6 196 60 L186 80 Q150 64 114 80 Z"
            fill={pCollar}
            stroke={outline}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        )}

        {renderFillLayers(leftSleevePath, pSleeves, true)}
        {renderFillLayers(rightSleevePath, pSleeves, true)}

        {/* Sleeve Cuff Bands */}
        {isLongSleeve && (
          <>
            <polygon points="48,256 76,254 76,266 48,268" fill={pCuffs} stroke={outline} strokeWidth="1.2" />
            <polygon points="224,254 252,256 252,268 224,266" fill={pCuffs} stroke={outline} strokeWidth="1.2" />
          </>
        )}

        {renderFillLayers(torsoPath, pBody, true)}

        {/* Side Accent Panels */}
        <path d="M88 110 L98 110 L94 272 L84 272 Z" fill={pSide} opacity="0.82" />
        <path d="M212 110 L202 110 L206 272 L216 272 Z" fill={pSide} opacity="0.82" />

        {/* Collar */}
        {s === 'polo' || s === 'uniform-shirt' || s === 'competition-shirt' || s === 'workwear-jacket' ? (
          <path
            d="M116 60 L150 86 L184 60 L172 46 L150 62 L128 46 Z"
            fill={pCollar}
            stroke={outline}
            strokeWidth="1.8"
          />
        ) : (
          <path
            d={isBack ? 'M114 62 Q150 74 186 62' : 'M114 62 Q150 96 186 62'}
            fill="none"
            stroke={pCollar}
            strokeWidth="6"
          />
        )}

        {/* Hem & Cuff ribbing */}
        <rect x="84" y="272" width="132" height="14" fill={pCuffs} stroke={outline} strokeWidth="1.4" opacity="0.96" />
        <line x1="88" y1="264" x2="212" y2="264" stroke={pStitch} strokeDasharray="5 3" strokeWidth="1.1" />

        {!isBack && s === 'hoodie' && (
          <>
            <path d="M108 190 L192 190 L200 246 L100 246 Z" fill="none" stroke={pStitch} strokeWidth="1.5" />
            <line x1="138" y1="78" x2="138" y2="120" stroke={pPiping} strokeWidth="2.1" />
            <line x1="162" y1="78" x2="162" y2="120" stroke={pPiping} strokeWidth="2.1" />
          </>
        )}

        {!isBack && (s === 'jacket' || s === 'tracksuit' || s === 'workwear-jacket') && (
          <line x1="150" y1="76" x2="150" y2="286" stroke={pPiping} strokeWidth="2.2" />
        )}

        {!isBack && s === 'workwear-jacket' && (
          <>
            <rect x="85" y="182" width="130" height="14" fill="#D9D9D9" opacity="0.88" />
            <rect x="98" y="114" width="38" height="36" fill="none" stroke={pStitch} strokeWidth="1.4" />
            <rect x="164" y="114" width="38" height="36" fill="none" stroke={pStitch} strokeWidth="1.4" />
          </>
        )}

        {!isBack && (s === 'polo' || s === 'uniform-shirt' || s === 'competition-shirt') && (
          <>
            <line x1="150" y1="84" x2="150" y2="152" stroke={pStitch} strokeWidth="1.5" />
            <circle cx="150" cy="100" r="2.8" fill={pStitch} />
            <circle cx="150" cy="120" r="2.8" fill={pStitch} />
            <circle cx="150" cy="140" r="2.8" fill={pStitch} />
          </>
        )}

        {/* Shoulder Piping Seam */}
        <path d="M88 58 L38 118" fill="none" stroke={pPiping} strokeWidth="2" opacity="0.9" />
        <path d="M212 58 L262 118" fill="none" stroke={pPiping} strokeWidth="2" opacity="0.9" />

        {isBack && (
          <path d="M88 94 L212 94" fill="none" stroke={pStitch} strokeDasharray="5 4" strokeWidth="1.2" />
        )}
      </g>
    );
  };

  const showLogoHere = logo && logo.angle === angle;

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerUp={() => setDragging(false)}
      onPointerLeave={() => setDragging(false)}
      className={`relative flex aspect-[1/1] w-full select-none items-center justify-center overflow-hidden bg-[#EDEDED] ${className}`}
    >
      <div
        className="pointer-events-none absolute bottom-10 left-1/2 h-6 w-52 -translate-x-1/2 rounded-full bg-black/10 blur-md"
        aria-hidden="true"
      />

      <svg
        ref={svgRef}
        viewBox="0 0 300 330"
        className="relative z-10 h-[86%] w-[86%] drop-shadow-[0_10px_22px_rgba(0,0,0,0.14)]"
        role="img"
        aria-label={`${product.name} custom mockup — ${angle} view in ${fabric.name}`}
      >
        <defs>
          {fabric.textureImageDataUrl ? (
            <pattern id={patternIdWeave} width="48" height="48" patternUnits="userSpaceOnUse">
              <image
                href={fabric.textureImageDataUrl}
                x="0"
                y="0"
                width="48"
                height="48"
                preserveAspectRatio="xMidYMid slice"
              />
            </pattern>
          ) : (
            renderWeavePattern(patternIdWeave, fabric.weaveType, isLightBody)
          )}
          {renderGraphicPattern(graphicPatternId, patternId, pSide)}
          <linearGradient id={shadeId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#000000" stopOpacity="0.28" />
            <stop offset="28%" stopColor="#FFFFFF" stopOpacity="0.16" />
            <stop offset="68%" stopColor="#FFFFFF" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.32" />
          </linearGradient>
        </defs>

        {renderGarment()}
      </svg>

      {showLogoHere && logo && (
        <div
          onPointerDown={(e) => {
            if (!onUpdateLogoPosition) return;
            e.stopPropagation();
            setDragging(true);
          }}
          style={{
            left: `${logo.x}%`,
            top: `${logo.y}%`,
            transform: `translate(-50%, -50%) rotate(${logo.rotation}deg) scale(${logo.scale})`,
          }}
          className={`absolute z-20 ${onUpdateLogoPosition ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'}`}
          title={onUpdateLogoPosition ? 'Drag to reposition logo' : logo.name}
        >
          <img
            src={logo.dataUrl}
            alt="Uploaded custom logo preview"
            draggable={false}
            className={`max-h-24 max-w-24 object-contain ${
              logo.brandingMethodId === 'embroidery'
                ? 'drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)] contrast-110'
                : logo.brandingMethodId === 'silicone-printing'
                  ? 'drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)] brightness-105'
                  : logo.brandingMethodId === 'heat-transfer' || logo.brandingMethodId === 'sublimation'
                    ? 'brightness-105'
                    : ''
            }`}
          />
          {onUpdateLogoPosition && (
            <div className="pointer-events-none absolute -inset-1 border border-dashed border-black/45 opacity-0 transition-opacity hover:opacity-100" />
          )}
        </div>
      )}

      <div className="pointer-events-none absolute top-3 left-3 bg-white/90 px-2.5 py-1 font-mono text-[10px] font-medium tracking-[0.12em] text-black uppercase">
        {angle} view · {fabric.name}
      </div>
    </div>
  );
};
