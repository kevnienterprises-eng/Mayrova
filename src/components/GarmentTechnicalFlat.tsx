import React from 'react';
import { CatalogProduct } from '../types/catalog';

interface GarmentTechnicalFlatProps {
  product: CatalogProduct;
  mode: 'front' | 'back' | 'fabric' | 'stitching';
  colorHex: string;
}

export const GarmentTechnicalFlat: React.FC<GarmentTechnicalFlatProps> = ({
  product,
  mode,
  colorHex,
}) => {
  const isLight =
    colorHex.toUpperCase() === '#F4F4F2' ||
    colorHex.toUpperCase() === '#F3EFE6' ||
    colorHex.toUpperCase() === '#F8F8F5' ||
    colorHex.toUpperCase() === '#EAE7DF' ||
    colorHex.toUpperCase() === '#F4F3EF';

  const strokeColor = isLight ? '#181818' : '#FFFFFF';
  const outlineColor = '#111111';

  if (mode === 'fabric') {
    return (
      <div className="relative flex h-full w-full flex-col justify-between bg-[#F2F2F2] p-8 text-black">
        <div className="flex items-center justify-between text-[11px] tracking-[0.14em] text-neutral-600 uppercase">
          <span>Macro Weave Illustration</span>
          <span className="font-mono tabular-nums">{product.code}</span>
        </div>

        <div className="my-6 flex flex-1 items-center justify-center">
          <div className="relative h-64 w-64 overflow-hidden border border-black/20 shadow-sm sm:h-72 sm:w-72">
            <div
              className="h-full w-full"
              style={{
                backgroundColor: colorHex,
                backgroundImage:
                  'repeating-linear-gradient(45deg, rgba(255,255,255,0.12) 0px, rgba(255,255,255,0.12) 2px, rgba(0,0,0,0.08) 2px, rgba(0,0,0,0.08) 6px), repeating-linear-gradient(-45deg, rgba(255,255,255,0.07) 0px, rgba(255,255,255,0.07) 2px, transparent 2px, transparent 6px)',
              }}
            />
            <div className="absolute right-3 bottom-3 bg-white/95 px-2.5 py-1 font-mono text-[10px] text-black uppercase">
              Swatch Reference
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 border-t border-black/15 pt-4 text-xs">
          <div>
            <div className="text-neutral-500">Material Direction</div>
            <div className="mt-0.5 font-medium text-black">{product.fabricOptions}</div>
          </div>
          <div>
            <div className="text-neutral-500">GSM Weight</div>
            <div className="mt-0.5 font-medium text-black">{product.gsmOptions}</div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'stitching') {
    return (
      <div className="relative flex h-full w-full flex-col justify-between bg-[#F2F2F2] p-8 text-black">
        <div className="flex items-center justify-between text-[11px] tracking-[0.14em] text-neutral-600 uppercase">
          <span>Seam &amp; Construction Schematic</span>
          <span className="font-mono tabular-nums">{product.code}</span>
        </div>

        <div className="my-6 flex flex-1 items-center justify-center">
          <svg
            viewBox="0 0 360 220"
            className="h-56 w-full max-w-md border border-black/15 bg-white"
            role="img"
            aria-label={`Stitching and seam construction schematic for ${product.name}`}
          >
            {/* Left fabric panel */}
            <rect x="20" y="26" width="156" height="168" fill={colorHex} opacity="0.95" />
            {/* Right fabric panel */}
            <rect x="184" y="26" width="156" height="168" fill={colorHex} opacity="0.82" />
            {/* Center seam line */}
            <line x1="180" y1="26" x2="180" y2="194" stroke={outlineColor} strokeWidth="2" />
            {/* Twin-needle coverstitch lines */}
            <line x1="168" y1="30" x2="168" y2="190" stroke={strokeColor} strokeWidth="1.5" strokeDasharray="6 4" />
            <line x1="192" y1="30" x2="192" y2="190" stroke={strokeColor} strokeWidth="1.5" strokeDasharray="6 4" />
            {/* Overlock zigzag edge indicator */}
            <polyline
              points="174,36 186,44 174,52 186,60 174,68 186,76 174,84 186,92 174,100 186,108 174,116 186,124 174,132 186,140 174,148 186,156 174,164 186,172 174,180"
              fill="none"
              stroke={strokeColor}
              strokeWidth="0.9"
              opacity="0.7"
            />
            {/* Callout lines */}
            <line x1="168" y1="62" x2="54" y2="62" stroke={isLight ? '#000' : '#FFF'} strokeWidth="0.8" />
            <text x="32" y="56" fontSize="9" fill={isLight ? '#000' : '#FFF'} fontFamily="IBM Plex Mono, monospace">
              COVERSTITCH / FLATLOCK
            </text>
            <line x1="180" y1="152" x2="290" y2="152" stroke={isLight ? '#000' : '#FFF'} strokeWidth="0.8" />
            <text x="206" y="146" fontSize="9" fill={isLight ? '#000' : '#FFF'} fontFamily="IBM Plex Mono, monospace">
              REINFORCED SEAM
            </text>
          </svg>
        </div>

        <div className="grid grid-cols-3 gap-4 border-t border-black/15 pt-4 text-xs">
          <div>
            <div className="text-neutral-500">Seam Options</div>
            <div className="mt-0.5 font-medium">Overlock · Flatlock · Lockstitch</div>
          </div>
          <div>
            <div className="text-neutral-500">Reinforcement</div>
            <div className="mt-0.5 font-medium">Bar-tack at stress points</div>
          </div>
          <div>
            <div className="text-neutral-500">Trim Finish</div>
            <div className="mt-0.5 font-medium">Woven / heat-transfer label</div>
          </div>
        </div>
      </div>
    );
  }

  // Front & Back garment silhouettes
  const isBack = mode === 'back';
  const type = product.garmentType;

  const renderShape = () => {
    if (type === 'pants' || type === 'breeches' || type === 'leggings') {
      return (
        <g>
          <path
            d="M84 30 L176 30 L190 218 L148 218 L130 96 L112 218 L70 218 Z"
            fill={colorHex}
            stroke={outlineColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line x1="84" y1="48" x2="176" y2="48" stroke={strokeColor} strokeWidth="1" opacity="0.7" />
          {!isBack ? (
            <>
              <line x1="130" y1="30" x2="130" y2="96" stroke={strokeColor} strokeWidth="1" opacity="0.7" />
              <path d="M88 52 L106 80" fill="none" stroke={strokeColor} strokeWidth="1" opacity="0.65" />
              <path d="M172 52 L154 80" fill="none" stroke={strokeColor} strokeWidth="1" opacity="0.65" />
              {type === 'breeches' && (
                <>
                  <ellipse cx="98" cy="154" rx="10" ry="22" fill="#000000" opacity="0.28" />
                  <ellipse cx="162" cy="154" rx="10" ry="22" fill="#000000" opacity="0.28" />
                </>
              )}
            </>
          ) : (
            <>
              <rect x="92" y="62" width="24" height="10" fill="none" stroke={strokeColor} strokeWidth="1" opacity="0.65" />
              <rect x="144" y="62" width="24" height="10" fill="none" stroke={strokeColor} strokeWidth="1" opacity="0.65" />
              <path d="M86 56 Q130 68 174 56" fill="none" stroke={strokeColor} strokeWidth="0.9" opacity="0.6" />
            </>
          )}
        </g>
      );
    }

    if (type === 'shorts') {
      return (
        <g>
          <path
            d="M78 54 L182 54 L196 172 L144 176 L130 120 L116 176 L64 172 Z"
            fill={colorHex}
            stroke={outlineColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line x1="78" y1="74" x2="182" y2="74" stroke={strokeColor} strokeWidth="1.2" opacity="0.7" />
          <line x1="130" y1="54" x2="130" y2="120" stroke={strokeColor} strokeWidth="0.9" opacity="0.6" />
          {!isBack && (
            <path d="M122 66 L138 66" fill="none" stroke={strokeColor} strokeWidth="2" />
          )}
        </g>
      );
    }

    if (type === 'bra') {
      return (
        <g>
          <path
            d="M84 56 L104 56 L112 96 L148 96 L156 56 L176 56 L186 138 L74 138 Z"
            fill={colorHex}
            stroke={outlineColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line x1="74" y1="122" x2="186" y2="122" stroke={strokeColor} strokeWidth="1.2" opacity="0.7" />
        </g>
      );
    }

    if (type === 'coverall') {
      return (
        <g>
          <path
            d="M86 24 L174 24 L214 58 L196 86 L174 72 L174 218 L142 218 L130 144 L118 218 L86 218 L86 72 L64 86 L46 58 Z"
            fill={colorHex}
            stroke={outlineColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line x1="86" y1="118" x2="174" y2="118" stroke={strokeColor} strokeWidth="1.2" opacity="0.7" />
          {!isBack && <line x1="130" y1="24" x2="130" y2="118" stroke={strokeColor} strokeWidth="1.4" opacity="0.8" />}
          <rect x="86" y="92" width="88" height="7" fill="#E5E5E5" opacity="0.7" />
        </g>
      );
    }

    if (type === 'tank' || type === 'vest') {
      return (
        <g>
          <path
            d="M84 36 L106 36 L112 72 Q130 82 148 72 L154 36 L176 36 L182 198 L78 198 Z"
            fill={colorHex}
            stroke={outlineColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {type === 'vest' && (
            <>
              <line x1="130" y1="76" x2="130" y2="198" stroke={strokeColor} strokeWidth="1.2" opacity="0.75" />
              <rect x="79" y="138" width="102" height="10" fill="#E5E5E5" opacity="0.85" />
              <rect x="79" y="164" width="102" height="10" fill="#E5E5E5" opacity="0.85" />
            </>
          )}
        </g>
      );
    }

    // Standard upper-body silhouette (tee, hoodie, jacket, polo, shirt, tracksuit, rashguard, uniform, kimono, set)
    const hasHood = type === 'hoodie' || type === 'zip-hoodie';
    const hasZip = type === 'zip-hoodie' || type === 'jacket' || type === 'tracksuit';
    const hasButtons = type === 'polo' || type === 'shirt' || type === 'uniform';
    const isLong =
      type === 'hoodie' ||
      type === 'zip-hoodie' ||
      type === 'sweatshirt' ||
      type === 'jacket' ||
      type === 'tracksuit' ||
      type === 'kimono';

    return (
      <g>
        {hasHood && (
          <path
            d="M96 42 Q130 6 164 42 L158 58 Q130 48 102 58 Z"
            fill={colorHex}
            stroke={outlineColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        )}
        <path
          d={
            isLong
              ? 'M86 42 L130 52 L174 42 L222 86 L208 186 L186 184 L182 104 L178 202 L82 202 L78 104 L74 184 L52 186 L38 86 Z'
              : 'M84 42 L130 52 L176 42 L220 82 L198 108 L178 90 L178 200 L82 200 L82 90 L62 108 L40 82 Z'
          }
          fill={colorHex}
          stroke={outlineColor}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Neckline / Collar */}
        <path
          d={isBack ? 'M102 46 Q130 56 158 46' : 'M102 46 Q130 74 158 46'}
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.2"
          opacity="0.8"
        />
        {/* Waistband / Hem */}
        <line x1="82" y1="190" x2="178" y2="190" stroke={strokeColor} strokeWidth="0.9" strokeDasharray="4 3" opacity="0.65" />
        {/* Front details */}
        {!isBack && hasZip && (
          <line x1="130" y1="62" x2="130" y2="202" stroke={strokeColor} strokeWidth="1.5" opacity="0.85" />
        )}
        {!isBack && type === 'hoodie' && (
          <path
            d="M96 138 L164 138 L170 178 L90 178 Z"
            fill="none"
            stroke={strokeColor}
            strokeWidth="1.1"
            opacity="0.7"
          />
        )}
        {!isBack && hasButtons && (
          <>
            <line x1="130" y1="62" x2="130" y2="108" stroke={strokeColor} strokeWidth="1.2" opacity="0.75" />
            <circle cx="130" cy="74" r="2.2" fill={strokeColor} />
            <circle cx="130" cy="90" r="2.2" fill={strokeColor} />
          </>
        )}
        {!isBack && type === 'kimono' && (
          <path d="M108 46 L146 132 L130 144 L96 80" fill="none" stroke={strokeColor} strokeWidth="1.4" opacity="0.75" />
        )}
        {isBack && (
          <path
            d="M84 68 L176 68"
            fill="none"
            stroke={strokeColor}
            strokeWidth="0.8"
            strokeDasharray="4 4"
            opacity="0.55"
          />
        )}
      </g>
    );
  };

  return (
    <div className="relative flex h-full w-full flex-col justify-between bg-[#F2F2F2] p-8 text-black">
      <div className="flex items-center justify-between text-[11px] tracking-[0.14em] text-neutral-600 uppercase">
        <span>{isBack ? 'Back Technical Flat' : 'Front Technical Flat'}</span>
        <span className="font-mono tabular-nums">{product.code}</span>
      </div>

      <div className="my-4 flex flex-1 items-center justify-center">
        <svg
          viewBox="0 0 260 240"
          className="h-72 w-72 sm:h-80 sm:w-80"
          role="img"
          aria-label={`${isBack ? 'Back' : 'Front'} technical flat diagram for ${product.name}`}
        >
          {renderShape()}
        </svg>
      </div>

      <div className="flex items-center justify-between border-t border-black/15 pt-4 text-xs text-neutral-600">
        <span>Illustrative silhouette schematic · Final pattern per client tech pack</span>
        <span className="font-mono uppercase">{isBack ? 'Rear View' : 'Front View'}</span>
      </div>
    </div>
  );
};
