import React, { useState } from 'react';
import { BookOpen, Download, ShieldCheck } from 'lucide-react';
import { EditorialImage } from '../components/EditorialImage';
import { OfficialContactBar } from '../components/OfficialContactBar';
import { UniformEditorialPlate } from '../components/UniformEditorialPlate';
import { CATEGORIES } from '../data/catalogData';
import { ApparelCategory, AppRoute, CatalogId, ContactConfig } from '../types/catalog';
import { downloadCatalogPdf } from '../utils/pdfGenerator';

interface CatalogsLibraryPageProps {
  contact: ContactConfig;
  categories?: ApparelCategory[];
  onNavigate: (route: AppRoute) => void;
  onToast: (message: string) => void;
}

export const CatalogsLibraryPage: React.FC<CatalogsLibraryPageProps> = ({
  contact,
  categories = CATEGORIES,
  onNavigate,
  onToast,
}) => {
  const totalProducts = categories.reduce((sum, cat) => sum + cat.products.length, 0);
  const [busyId, setBusyId] = useState<CatalogId | null>(null);
  const [recipientName, setRecipientName] = useState('');

  const handleDownload = async (id: CatalogId, label: string) => {
    try {
      setBusyId(id);
      const stampNote = recipientName.trim() ? ` for ${recipientName.trim()}` : '';
      onToast(`Generating protected ${label} PDF${stampNote}...`);
      const filename = await downloadCatalogPdf(id, contact, recipientName);
      onToast(`Downloaded ${filename}`);
    } catch {
      onToast('Could not generate protected PDF. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="view-enter bg-white text-black">
      <section className="border-b border-[#E2E2E2]">
        <div className="mx-auto max-w-[1440px] px-6 py-16 lg:px-10 lg:py-20">
          <div className="text-xs font-medium tracking-[0.18em] text-[#666666] uppercase">
            Protected Digital Download Library · Official A4 Editions
          </div>
          <h1 className="text-balance font-display mt-4 max-w-4xl text-[clamp(2.2rem,4vw,3.6rem)] leading-[1.04] font-bold tracking-[-0.03em] uppercase">
            Nine Brand-Protected PDF Catalogs
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[#444444]">
            Every downloaded PDF includes permanent diagonal Mayrova Industries watermarks, embedded ownership metadata, clickable contact links, copyright footers, and server-applied permission restrictions against editing, copying, and modification.
          </p>

          {/* Optional Personalized Copy Stamp */}
          <div className="mt-8 max-w-xl border border-[#E2E2E2] bg-[#F2F2F2] p-5">
            <label
              htmlFor="pdf-recipient-name"
              className="flex items-center gap-2 text-xs font-semibold tracking-[0.1em] text-black uppercase"
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              Optional Personalized Copy Watermark
            </label>
            <input
              id="pdf-recipient-name"
              type="text"
              maxLength={60}
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              placeholder="Enter customer or company name (optional)"
              className="mt-2.5 h-10 w-full border border-black/25 bg-white px-3.5 text-sm text-black placeholder:text-[#777777] focus:border-black focus:outline-none"
            />
            <p className="mt-2 text-[11px] text-[#555555]">
              {recipientName.trim()
                ? `Downloaded PDFs will be stamped: “OFFICIAL COPY – PREPARED FOR ${recipientName.trim().toUpperCase()}”.`
                : 'Leave blank for a standard official copy, or enter a recipient name to stamp every page.'}
            </p>
          </div>

          <OfficialContactBar contact={contact} className="mt-8" compact />
        </div>
      </section>

      {/* Master Catalog Feature */}
      <section className="border-b border-[#262626] bg-black text-white">
        <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-6 py-14 lg:grid-cols-12 lg:px-10">
          <div className="lg:col-span-7">
            <div className="font-mono text-xs text-neutral-400 tabular-nums">
              EDITION 09 · COMPLETE MASTER PDF
            </div>
            <h2 className="font-display mt-2 text-3xl font-bold uppercase">
              Mayrova Industries — Complete Master Apparel Catalog
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-300">
              Combines all active apparel categories ({categories.length} divisions, {totalProducts} garments), selective-color photography, customization matrix, corrected 9-stage manufacturing workflow, global supply solutions, official clickable contact links, and permanent brand protection.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={busyId === 'master'}
                onClick={() => handleDownload('master', 'Complete Master Catalog')}
                className="inline-flex h-12 cursor-pointer items-center gap-2 bg-white px-7 text-xs font-semibold tracking-[0.12em] text-black uppercase transition-colors hover:bg-neutral-200 disabled:opacity-60"
              >
                <Download className="h-4 w-4" />
                {busyId === 'master' ? 'Generating PDF...' : 'Download Complete Master Catalog'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ view: 'flipbook', catalogId: 'master' })}
                className="inline-flex h-12 cursor-pointer items-center gap-2 border border-white/35 px-6 text-xs font-semibold tracking-[0.12em] text-white uppercase hover:border-white"
              >
                <BookOpen className="h-4 w-4" />
                Open in Flipbook
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1 sm:grid-cols-8 lg:col-span-5">
            {categories.map((cat) => (
              <div
                key={cat.slug}
                className="flex h-28 flex-col justify-between border border-white/15 bg-[#121212] p-2"
              >
                <span className="font-mono text-[9px] text-neutral-500 tabular-nums">
                  {cat.number}
                </span>
                <span className="h-1.5 w-full" style={{ backgroundColor: cat.accentHex }} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Individual Category PDFs */}
      <section className="mx-auto max-w-[1440px] px-6 py-16 lg:px-10">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <div key={cat.slug} className="flex flex-col border border-[#E2E2E2] bg-white">
              <div className="aspect-[4/3] overflow-hidden bg-[#111111]">
                {cat.imageUrl ? (
                  <EditorialImage
                    src={cat.imageUrl}
                    alt={cat.imageAlt}
                    className="h-full w-full"
                    fallbackLabel={cat.name}
                  />
                ) : (
                  <UniformEditorialPlate compact className="h-full" />
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="font-mono text-xs text-[#666666] tabular-nums">
                    PDF {cat.number} · {cat.products.length} Items
                  </div>
                  <h3 className="font-display mt-2 text-lg font-bold text-black uppercase">
                    {cat.name} Catalog
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4A4A4A]">{cat.tagline}</p>
                </div>

                <div className="mt-6 flex flex-wrap gap-2 border-t border-[#EEEEEE] pt-4">
                  <button
                    type="button"
                    disabled={busyId === cat.slug}
                    onClick={() => handleDownload(cat.slug, `${cat.name} Catalog`)}
                    className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap bg-black px-3 text-[11px] font-semibold tracking-[0.08em] text-white uppercase hover:bg-[#333333] disabled:opacity-60"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {busyId === cat.slug ? 'Building...' : `Download ${cat.name} Catalog`}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate({ view: 'flipbook', catalogId: cat.slug })}
                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap border border-black/25 px-4 text-[11px] font-semibold tracking-[0.1em] text-black uppercase hover:border-black"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Flipbook
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <p className="mt-10 border-t border-[#E2E2E2] pt-5 text-xs text-[#666666]">
          Catalog Protection Notice: Permanent watermarks, embedded ownership metadata, and permission restrictions deter unauthorized editing, copying, and redistribution. While screenshots or physical photographs cannot be technically blocked, every official PDF preserves visible Mayrova Industries identity on every page.
        </p>
      </section>
    </div>
  );
};
