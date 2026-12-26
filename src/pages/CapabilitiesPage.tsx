import React from 'react';
import { ArrowRight } from 'lucide-react';
import { OfficialContactBar } from '../components/OfficialContactBar';
import {
  CUSTOMIZATION_SERVICES,
  MANUFACTURING_STAGES,
  SHIPPING_SOLUTIONS,
} from '../data/catalogData';
import { AppRoute, ContactConfig } from '../types/catalog';

interface CapabilitiesPageProps {
  contact: ContactConfig;
  onNavigate: (route: AppRoute) => void;
}

const StageSchematicIcon: React.FC<{ stageKey: string }> = ({ stageKey }) => {
  switch (stageKey) {
    case 'development':
      return (
        <svg viewBox="0 0 64 40" className="h-10 w-16" aria-hidden="true">
          <rect x="6" y="4" width="52" height="32" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <line x1="14" y1="14" x2="38" y2="14" stroke="currentColor" strokeWidth="1.2" />
          <line x1="14" y1="22" x2="50" y2="22" stroke="currentColor" strokeWidth="0.9" />
          <circle cx="46" cy="14" r="3" fill="none" stroke="currentColor" strokeWidth="1.1" />
        </svg>
      );
    case 'fabric':
      return (
        <svg viewBox="0 0 64 40" className="h-10 w-16" aria-hidden="true">
          <rect x="10" y="6" width="44" height="28" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <path d="M10 15 H54 M10 24 H54 M21 6 V34 M32 6 V34 M43 6 V34" stroke="currentColor" strokeWidth="0.8" />
        </svg>
      );
    case 'pattern':
      return (
        <svg viewBox="0 0 64 40" className="h-10 w-16" aria-hidden="true">
          <path d="M18 6 L46 6 L54 16 L46 20 L44 34 L20 34 L18 20 L10 16 Z" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <line x1="32" y1="6" x2="32" y2="34" stroke="currentColor" strokeDasharray="3 2" strokeWidth="0.9" />
        </svg>
      );
    case 'spreading':
      return (
        <svg viewBox="0 0 64 40" className="h-10 w-16" aria-hidden="true">
          <rect x="8" y="24" width="48" height="8" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <rect x="10" y="16" width="44" height="6" fill="none" stroke="currentColor" strokeWidth="1.1" />
          <rect x="12" y="9" width="40" height="5" fill="none" stroke="currentColor" strokeWidth="1" />
        </svg>
      );
    case 'cutting':
      return (
        <svg viewBox="0 0 64 40" className="h-10 w-16" aria-hidden="true">
          <line x1="8" y1="28" x2="56" y2="12" stroke="currentColor" strokeWidth="1.3" strokeDasharray="5 3" />
          <circle cx="16" cy="16" r="5" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="16" cy="28" r="5" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <line x1="21" y1="18" x2="48" y2="26" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      );
    case 'decoration':
      return (
        <svg viewBox="0 0 64 40" className="h-10 w-16" aria-hidden="true">
          <rect x="12" y="6" width="40" height="28" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <polygon points="32,12 41,26 23,26" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <line x1="12" y1="20" x2="52" y2="20" stroke="currentColor" strokeWidth="0.7" strokeDasharray="3 2" />
        </svg>
      );
    case 'sewing':
      return (
        <svg viewBox="0 0 64 40" className="h-10 w-16" aria-hidden="true">
          <line x1="8" y1="14" x2="56" y2="14" stroke="currentColor" strokeWidth="1.2" />
          <line x1="8" y1="20" x2="56" y2="20" stroke="currentColor" strokeWidth="1.2" strokeDasharray="5 3" />
          <polyline points="8,28 14,24 20,28 26,24 32,28 38,24 44,28 50,24 56,28" fill="none" stroke="currentColor" strokeWidth="1" />
        </svg>
      );
    case 'qc':
      return (
        <svg viewBox="0 0 64 40" className="h-10 w-16" aria-hidden="true">
          <circle cx="32" cy="20" r="13" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <polyline points="26,20 30,24 39,15" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 64 40" className="h-10 w-16" aria-hidden="true">
          <rect x="12" y="10" width="40" height="24" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <line x1="12" y1="18" x2="52" y2="18" stroke="currentColor" strokeWidth="1.1" />
          <line x1="32" y1="10" x2="32" y2="34" stroke="currentColor" strokeWidth="0.9" strokeDasharray="3 2" />
        </svg>
      );
  }
};

export const CapabilitiesPage: React.FC<CapabilitiesPageProps> = ({ contact, onNavigate }) => {
  return (
    <div className="view-enter bg-white text-black">
      {/* Header */}
      <section className="border-b border-[#E2E2E2]">
        <div className="mx-auto max-w-[1440px] px-6 py-16 lg:px-10 lg:py-20">
          <div className="text-xs font-medium tracking-[0.18em] text-[#666666] uppercase">
            Capabilities · Customization · Quality Control · Global Supply
          </div>
          <h1 className="text-balance font-display mt-4 max-w-4xl text-[clamp(2.2rem,4vw,3.6rem)] leading-[1.04] font-bold tracking-[-0.03em] text-black uppercase">
            Manufacturing, Customization &amp; Global Fulfillment
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[#444444]">
            From initial product development and fabric sourcing through precision cutting, panel-level printing &amp; embroidery, garment stitching, quality control, and export dispatch.
          </p>
          <OfficialContactBar contact={contact} className="mt-8" />
        </div>
      </section>

      {/* Corrected Exact 9-Stage Manufacturing & Quality Control Workflow */}
      <section id="quality" className="border-b border-[#262626] bg-black text-white">
        <div className="mx-auto max-w-[1440px] px-6 py-16 lg:px-10 lg:py-20">
          <div className="flex flex-col justify-between gap-4 border-b border-white/20 pb-6 md:flex-row md:items-end">
            <div>
              <div className="text-xs font-medium tracking-[0.16em] text-neutral-400 uppercase">
                Verified Production Sequence
              </div>
              <h2 className="font-display mt-1.5 text-3xl font-bold uppercase">
                Nine-Stage Manufacturing Workflow
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-neutral-400">
              Printing &amp; embroidery is executed at Stage 06—immediately after fabric cutting and before stitching assembly. Illustrative monochrome technical graphics shown pending authentic factory photography.
            </p>
          </div>

          {/* Horizontal Sequence Overview Ribbon */}
          <div className="mt-8 flex flex-wrap items-center gap-x-2.5 gap-y-2 border border-white/15 bg-[#0D0D0D] px-5 py-4 text-[11px] font-semibold tracking-[0.08em] text-neutral-200 uppercase">
            {MANUFACTURING_STAGES.map((stage, idx) => (
              <React.Fragment key={stage.number}>
                <span className={stage.key === 'decoration' ? 'text-white underline underline-offset-4' : ''}>
                  {stage.number}. {stage.shortLabel}
                </span>
                {idx < MANUFACTURING_STAGES.length - 1 && (
                  <span aria-hidden="true" className="text-neutral-500">
                    →
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>

          {/* Vertical / Grid Timeline of All 9 Stages */}
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {MANUFACTURING_STAGES.map((stage) => {
              const isHighlighted = stage.key === 'decoration';
              return (
                <article
                  key={stage.number}
                  className={`flex flex-col justify-between border p-6 ${
                    isHighlighted
                      ? 'border-white bg-white text-black'
                      : 'border-white/15 bg-[#101010] text-white'
                  }`}
                >
                  <div>
                    <div
                      className={`flex items-start justify-between gap-4 ${
                        isHighlighted ? 'text-black' : 'text-neutral-300'
                      }`}
                    >
                      <span
                        className={`font-mono text-xs tabular-nums ${
                          isHighlighted ? 'font-bold text-black' : 'text-neutral-400'
                        }`}
                      >
                        STAGE {stage.number}
                      </span>
                      <StageSchematicIcon stageKey={stage.key} />
                    </div>

                    <h3
                      className={`font-display mt-5 text-lg font-bold uppercase ${
                        isHighlighted ? 'text-black' : 'text-white'
                      }`}
                    >
                      {stage.title}
                    </h3>

                    <p
                      className={`mt-2 text-xs leading-relaxed ${
                        isHighlighted ? 'text-[#333333]' : 'text-neutral-300'
                      }`}
                    >
                      {stage.detail}
                    </p>

                    <ul
                      className={`mt-4 space-y-1.5 border-t pt-4 text-xs ${
                        isHighlighted
                          ? 'border-black/15 text-[#111111]'
                          : 'border-white/10 text-neutral-200'
                      }`}
                    >
                      {stage.bullets.map((bullet) => (
                        <li key={bullet} className="flex items-start gap-2">
                          <span aria-hidden="true" className="opacity-50">
                            ·
                          </span>
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {stage.highlight && (
                    <div className="mt-5 border-t border-black pt-3 text-[11px] font-bold tracking-[0.08em] text-black uppercase">
                      {stage.highlight}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Customization & Private Label (All 15 services) */}
      <section id="customization" className="mx-auto max-w-[1440px] px-6 py-16 lg:px-10 lg:py-20">
        <div className="flex flex-col justify-between gap-4 border-b border-black pb-5 sm:flex-row sm:items-end">
          <div>
            <div className="text-xs font-medium tracking-[0.16em] text-[#666666] uppercase">
              Private Label &amp; OEM / ODM
            </div>
            <h2 className="font-display mt-1.5 text-3xl font-bold uppercase">
              Customization Services
            </h2>
          </div>
          <div className="text-xs text-[#555555]">15 Configurable Service Modules</div>
        </div>

        <div className="mt-10 grid gap-px bg-[#E2E2E2] sm:grid-cols-2 lg:grid-cols-3">
          {CUSTOMIZATION_SERVICES.map((item) => (
            <div key={item.number} className="bg-white p-7">
              <div className="font-mono text-xs text-[#666666] tabular-nums">{item.number}</div>
              <h3 className="font-display mt-2.5 text-base font-bold text-black uppercase">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4A4A4A]">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Shipping & Global Supply */}
      <section id="shipping" className="border-t border-[#E2E2E2] bg-[#F2F2F2]">
        <div className="mx-auto max-w-[1440px] px-6 py-16 lg:px-10 lg:py-20">
          <div className="grid items-start gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="text-xs font-medium tracking-[0.16em] text-[#666666] uppercase">
                International Export &amp; Fulfillment
              </div>
              <h2 className="text-balance font-display mt-2 text-3xl font-bold tracking-[-0.02em] text-black uppercase">
                Global Apparel Supply Solutions
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#444444]">
                Shipping methods, delivery times, and DDP availability depend on destination country and order requirements. Exact freight schedules and trade terms are confirmed during quotation.
              </p>
              <button
                type="button"
                onClick={() => onNavigate({ view: 'contact' })}
                className="mt-8 inline-flex h-12 cursor-pointer items-center gap-2 bg-black px-7 text-xs font-semibold tracking-[0.14em] text-white uppercase transition-colors hover:bg-[#333333]"
              >
                Discuss Shipping &amp; Terms
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="divide-y divide-black/15 border-y border-black/15 lg:col-span-7">
              {SHIPPING_SOLUTIONS.map((sol, idx) => (
                <div key={sol.title} className="grid gap-2 py-5 sm:grid-cols-12 sm:gap-4">
                  <div className="font-mono text-xs text-[#666666] tabular-nums sm:col-span-1">
                    0{idx + 1}
                  </div>
                  <div className="font-display text-base font-bold text-black sm:col-span-4">
                    {sol.title}
                  </div>
                  <div className="text-sm leading-relaxed text-[#4A4A4A] sm:col-span-7">
                    {sol.detail}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
