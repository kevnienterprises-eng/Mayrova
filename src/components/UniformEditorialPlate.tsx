import React from 'react';

interface UniformEditorialPlateProps {
  compact?: boolean;
  className?: string;
}

const UNIFORM_SWATCHES = [
  { label: 'Executive Navy', role: 'Corporate Suiting', hex: '#1B2A41', weave: 'twill' },
  { label: 'Hospitality Burgundy', role: 'Venue & Aprons', hex: '#68212C', weave: 'plain' },
  { label: 'Medical Slate', role: 'Scrub Programs', hex: '#3B6E8C', weave: 'poplin' },
  { label: 'Tailored Charcoal', role: 'Staff Blazers', hex: '#33363A', weave: 'twill' },
];

export const UniformEditorialPlate: React.FC<UniformEditorialPlateProps> = ({
  compact = false,
  className = '',
}) => {
  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden bg-[#111111] text-white ${
        compact ? 'p-5' : 'p-6 sm:p-8'
      } ${className}`}
    >
      {/* Subtle monochrome drafting grid */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.14]"
        aria-hidden="true"
      >
        <defs>
          <pattern id="uniform-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#ffffff" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#uniform-grid)" />
      </svg>

      {/* Top metadata */}
      <div className="relative z-10 flex items-center justify-between gap-4 border-b border-white/15 pb-3 text-[11px] tracking-[0.16em] text-neutral-300 uppercase">
        <span>Division 07 · Uniform Wear</span>
        <span className="font-mono tabular-nums">Swatch Plate</span>
      </div>

      {/* Central tailored garment linework silhouettes in natural fabric color accents */}
      <div className={`relative z-10 grid flex-1 grid-cols-2 items-center gap-4 ${compact ? 'py-4' : 'py-8'}`}>
        {/* Corporate Blazer Silhouette */}
        <div className="flex flex-col items-center gap-2">
          <svg
            viewBox="0 0 120 140"
            className={`${compact ? 'h-24 w-24' : 'h-36 w-36 sm:h-40 sm:w-40'}`}
            role="img"
            aria-label="Tailored corporate blazer technical silhouette in executive navy"
          >
            <path
              d="M36 22 L48 16 L60 28 L72 16 L84 22 L102 36 L96 92 L82 94 L82 122 L38 122 L38 94 L24 92 L18 36 Z"
              fill="#1B2A41"
              stroke="#EAEAEA"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <path d="M48 16 L60 66 L72 16" fill="none" stroke="#EAEAEA" strokeWidth="1.1" />
            <path d="M60 66 L60 122" fill="none" stroke="#EAEAEA" strokeWidth="0.9" opacity="0.7" />
            <path d="M36 22 L28 110" fill="none" stroke="#FFFFFF" strokeWidth="0.6" opacity="0.35" />
            <path d="M84 22 L92 110" fill="none" stroke="#FFFFFF" strokeWidth="0.6" opacity="0.35" />
            <circle cx="56" cy="76" r="2" fill="#EAEAEA" />
            <circle cx="56" cy="90" r="2" fill="#EAEAEA" />
            <rect x="68" y="88" width="12" height="3" fill="none" stroke="#EAEAEA" strokeWidth="0.8" />
          </svg>
          <span className="text-[11px] tracking-[0.1em] text-neutral-300 uppercase">Corporate</span>
        </div>

        {/* Medical Scrub / Hospitality Apron Duo */}
        <div className="flex flex-col items-center gap-2">
          <svg
            viewBox="0 0 120 140"
            className={`${compact ? 'h-24 w-24' : 'h-36 w-36 sm:h-40 sm:w-40'}`}
            role="img"
            aria-label="Hospitality apron and medical scrub tunic technical silhouette"
          >
            {/* Scrub Tunic */}
            <path
              d="M34 22 L49 18 L60 34 L71 18 L86 22 L100 38 L92 60 L82 56 L82 118 L38 118 L38 56 L28 60 L20 38 Z"
              fill="#3B6E8C"
              stroke="#EAEAEA"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <path d="M49 18 L60 38 L71 18" fill="none" stroke="#EAEAEA" strokeWidth="1.1" />
            {/* Front hospitality burgundy pocket patch accent */}
            <rect x="44" y="82" width="14" height="18" fill="#68212C" stroke="#EAEAEA" strokeWidth="0.9" />
            <rect x="62" y="82" width="14" height="18" fill="#68212C" stroke="#EAEAEA" strokeWidth="0.9" />
            <line x1="60" y1="38" x2="60" y2="118" stroke="#FFFFFF" strokeWidth="0.5" strokeDasharray="2 3" opacity="0.5" />
          </svg>
          <span className="text-[11px] tracking-[0.1em] text-neutral-300 uppercase">Medical &amp; Hospitality</span>
        </div>
      </div>

      {/* Natural fabric swatch strip */}
      <div className="relative z-10 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {UNIFORM_SWATCHES.map((swatch) => (
          <div key={swatch.label} className="space-y-1.5">
            <div
              className={`w-full border border-white/25 ${compact ? 'h-7' : 'h-10'}`}
              style={{
                backgroundColor: swatch.hex,
                backgroundImage:
                  swatch.weave === 'twill'
                    ? 'repeating-linear-gradient(135deg, rgba(255,255,255,0.08) 0px, rgba(255,255,255,0.08) 1px, transparent 1px, transparent 5px)'
                    : 'repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0px, rgba(255,255,255,0.05) 1px, transparent 1px, transparent 4px)',
              }}
            />
            <div className="text-[10px] leading-tight">
              <div className="font-medium text-white truncate">{swatch.label}</div>
              {!compact && <div className="text-neutral-400 truncate">{swatch.role}</div>}
            </div>
          </div>
        ))}
      </div>

      {!compact && (
        <div className="relative z-10 mt-4 border-t border-white/15 pt-3 text-[11px] text-neutral-400">
          Illustrative textile &amp; silhouette plate · Original-color uniform photography pending supply.
        </div>
      )}
    </div>
  );
};
