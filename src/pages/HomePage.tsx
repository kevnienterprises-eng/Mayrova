import React, { useState } from 'react';
import { ArrowRight, BookOpen, Download, Search } from 'lucide-react';
import { EditorialImage } from '../components/EditorialImage';
import { OfficialContactBar } from '../components/OfficialContactBar';
import { UniformEditorialPlate } from '../components/UniformEditorialPlate';
import {
  ALL_PRODUCTS,
  CATEGORIES,
  CORE_SERVICES,
  getTotalProductCount,
} from '../data/catalogData';
import { ApparelCategory, AppRoute, CatalogProduct, ContactConfig } from '../types/catalog';
import { downloadCatalogPdf } from '../utils/pdfGenerator';

interface HomePageProps {
  contact: ContactConfig;
  categories?: ApparelCategory[];
  products?: CatalogProduct[];
  onNavigate: (route: AppRoute) => void;
  onToast: (message: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  contact,
  categories = CATEGORIES,
  products = ALL_PRODUCTS,
  onNavigate,
  onToast,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [downloadingMaster, setDownloadingMaster] = useState(false);

  const trimmed = searchQuery.trim().toLowerCase();
  const matchingProducts = trimmed
    ? products
        .filter(
          (p) =>
            p.name.toLowerCase().includes(trimmed) ||
            p.categoryName.toLowerCase().includes(trimmed) ||
            p.shortDescription.toLowerCase().includes(trimmed),
        )
        .slice(0, 8)
    : [];

  const handleDownloadMaster = async () => {
    try {
      setDownloadingMaster(true);
      onToast('Generating Complete Master Apparel Catalog PDF...');
      const filename = await downloadCatalogPdf('master', contact);
      onToast(`Downloaded ${filename}`);
    } catch {
      onToast('Could not generate PDF. Please try again.');
    } finally {
      setDownloadingMaster(false);
    }
  };

  return (
    <div className="view-enter bg-white text-black">
      {/* Split-Screen Editorial Hero */}
      <section className="border-b border-[#E2E2E2]">
        <div className="mx-auto grid max-w-[1440px] items-stretch lg:grid-cols-12">
          {/* Left Typographic Column */}
          <div className="flex flex-col justify-between px-6 py-12 sm:py-16 lg:col-span-6 lg:px-10 lg:py-20">
            <div>
              <div className="text-xs font-medium tracking-[0.18em] text-[#555555] uppercase">
                Sialkot, Pakistan · OEM / ODM / Private Label
              </div>

              <h1 className="text-balance font-display mt-6 text-[clamp(2.4rem,4.4vw,4.1rem)] leading-[1.03] font-bold tracking-[-0.03em] text-black uppercase">
                Custom Apparel Manufacturing
              </h1>

              <p className="mt-5 font-display text-xl font-medium tracking-[-0.01em] text-[#111111]">
                Your Vision. Our Manufacturing Expertise.
              </p>

              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[#444444]">
                Premium custom apparel manufacturing solutions for global clothing brands, wholesalers, and private label businesses across seven specialized divisions.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3">
                <a
                  href="#collections"
                  className="inline-flex h-12 items-center gap-2 whitespace-nowrap bg-black px-7 text-xs font-semibold tracking-[0.14em] text-white uppercase transition-colors hover:bg-[#333333]"
                >
                  Explore Collections
                  <ArrowRight className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'contact' })}
                  className="inline-flex h-12 cursor-pointer items-center whitespace-nowrap border border-black px-7 text-xs font-semibold tracking-[0.14em] text-black uppercase transition-colors hover:bg-[#F2F2F2]"
                >
                  Request a Quote
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'contact' })}
                  className="inline-flex h-12 cursor-pointer items-center whitespace-nowrap px-3 text-xs font-semibold tracking-[0.14em] text-[#333333] uppercase underline-offset-4 hover:text-black hover:underline"
                >
                  Contact Our Team
                </button>
              </div>
            </div>

            {/* Quiet catalog search bar */}
            <div className="relative mt-12 max-w-lg border-t border-[#E2E2E2] pt-6">
              <label htmlFor="home-catalog-search" className="sr-only">
                Search product categories and garments
              </label>
              <div className="flex items-center border-b border-black pb-2">
                <Search className="mr-3 h-4 w-4 shrink-0 text-[#555555]" />
                <input
                  id="home-catalog-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search ${getTotalProductCount()} apparel items across 8 divisions`}
                  className="w-full bg-transparent text-sm text-black placeholder:text-[#777777] focus:outline-none"
                />
              </div>

              {matchingProducts.length > 0 && (
                <div className="absolute right-0 left-0 z-20 mt-2 border border-black/15 bg-white shadow-xl">
                  <ul className="divide-y divide-[#EEEEEE]">
                    {matchingProducts.map((p) => (
                      <li key={p.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            onNavigate({ view: 'product', productId: p.id });
                          }}
                          className="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-sm transition-colors hover:bg-[#F2F2F2]"
                        >
                          <div>
                            <div className="font-medium text-black">{p.name}</div>
                            <div className="text-xs text-[#666666]">
                              {p.categoryName} · {p.code}
                            </div>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 text-[#555555]" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {trimmed && matchingProducts.length === 0 && (
                <div className="absolute right-0 left-0 z-20 mt-2 border border-black/15 bg-white px-4 py-3 text-xs text-[#555555] shadow-md">
                  No garments matched “{searchQuery}”.
                </div>
              )}
            </div>
          </div>

          {/* Right Selective-Color Editorial Showcase Mosaic (7 photos + Uniform Wear plate) */}
          <div className="grid grid-cols-2 gap-0.5 bg-black sm:grid-cols-4 lg:col-span-6">
            {categories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() => onNavigate({ view: 'category', slug: cat.slug })}
                className="group relative flex aspect-[3/4] cursor-pointer flex-col overflow-hidden bg-[#141414] text-left focus-visible:outline-2 focus-visible:outline-white lg:aspect-auto lg:h-full"
                aria-label={`Explore ${cat.name}`}
              >
                {cat.imageUrl ? (
                  <EditorialImage
                    src={cat.imageUrl}
                    alt={cat.imageAlt}
                    className="h-full w-full"
                    imgClassName="group-hover:scale-[1.04]"
                    fallbackLabel={cat.name}
                  />
                ) : (
                  <div className="flex h-full w-full flex-col justify-between bg-[#1B2A41] p-3 text-white">
                    <div className="grid grid-cols-2 gap-1">
                      {cat.swatches.slice(0, 4).map((sw) => (
                        <span
                          key={sw.name}
                          className="block h-10 border border-white/15"
                          style={{ backgroundColor: sw.hex }}
                        />
                      ))}
                    </div>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-3 pt-10 pb-3 text-white">
                  <div className="font-mono text-[10px] tracking-[0.14em] text-neutral-300 tabular-nums">
                    {cat.number}
                  </div>
                  <div className="text-xs font-semibold tracking-[0.06em] uppercase sm:text-[13px]">
                    {cat.name}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Full-Width Capabilities Strip directly below hero */}
      <section className="border-b border-[#E2E2E2] bg-[#F2F2F2]">
        <div className="mx-auto max-w-[1440px] px-6 py-10 lg:px-10">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
            {CORE_SERVICES.map((service, idx) => (
              <div key={service.title} className="space-y-1.5">
                <div className="font-mono text-[11px] text-[#666666] tabular-nums">
                  0{idx + 1}
                </div>
                <h2 className="font-display text-sm font-semibold text-black">
                  {service.title}
                </h2>
                <p className="text-xs leading-relaxed text-[#4A4A4A]">{service.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Eight Product Categories Editorial Index */}
      <section id="collections" className="mx-auto max-w-[1440px] px-6 py-20 lg:px-10">
        <div className="flex flex-col justify-between gap-6 border-b border-black pb-6 md:flex-row md:items-end">
          <div>
            <div className="text-xs font-medium tracking-[0.16em] text-[#555555] uppercase">
              Product Divisions · Selective-Color Editorial Collection
            </div>
            <h2 className="text-balance font-display mt-2 text-3xl font-bold tracking-[-0.02em] text-black uppercase sm:text-4xl">
              Eight Manufacturing Categories
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#444444]">
            Every garment is presented in its natural original color against a monochrome studio environment—keeping fabric texture, construction, and tone as the primary focus.
          </p>
        </div>

        <div className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => (
            <article key={cat.slug} className="group flex flex-col">
              {cat.slug === 'uniform-wear' ? (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate({ view: 'category', slug: cat.slug })}
                    className="block w-full cursor-pointer overflow-hidden border border-[#E2E2E2] bg-[#F2F2F2] text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
                  >
                    <UniformEditorialPlate compact className="aspect-[3/4] w-full" />
                  </button>
                  <div className="mt-4 flex flex-1 flex-col justify-between border-t border-black pt-3.5">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#666666]">
                        <span>
                          <span className="font-mono tabular-nums">{cat.number}</span>
                          <span className="mx-2" aria-hidden="true">·</span>
                          {cat.products.length} items
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-[#333333]">
                          <span
                            className="inline-block h-2.5 w-2.5 border border-black/20"
                            style={{ backgroundColor: cat.accentHex }}
                            aria-hidden="true"
                          />
                          {cat.primaryColorLabel}
                        </span>
                      </div>
                      <h3 className="font-display mt-2 text-xl font-bold tracking-[-0.015em] text-black uppercase">
                        <button
                          type="button"
                          onClick={() => onNavigate({ view: 'category', slug: cat.slug })}
                          className="cursor-pointer text-left hover:underline"
                        >
                          {cat.name}
                        </button>
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#4A4A4A]">
                        {cat.tagline}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-[#E5E5E5] pt-3">
                      <button
                        type="button"
                        onClick={() => onNavigate({ view: 'category', slug: cat.slug })}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold tracking-[0.12em] text-black uppercase hover:underline"
                      >
                        View Collection
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate({ view: 'flipbook', catalogId: cat.slug })}
                        className="cursor-pointer text-xs text-[#555555] hover:text-black hover:underline"
                      >
                        Open Flipbook
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate({ view: 'category', slug: cat.slug })}
                    className="block w-full cursor-pointer overflow-hidden bg-[#111111] text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
                  >
                    {cat.imageUrl && (
                      <EditorialImage
                        src={cat.imageUrl}
                        alt={cat.imageAlt}
                        className="aspect-[3/4] w-full"
                        imgClassName="group-hover:scale-[1.03]"
                        fallbackLabel={cat.name}
                      />
                    )}
                  </button>

                  <div className="mt-4 flex flex-1 flex-col justify-between border-t border-black pt-3.5">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#666666]">
                        <span>
                          <span className="font-mono tabular-nums">{cat.number}</span>
                          <span className="mx-2" aria-hidden="true">·</span>
                          {cat.products.length} items
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-[#333333]">
                          <span
                            className="inline-block h-2.5 w-2.5 border border-black/20"
                            style={{ backgroundColor: cat.accentHex }}
                            aria-hidden="true"
                          />
                          {cat.primaryColorLabel}
                        </span>
                      </div>
                      <h3 className="font-display mt-2 text-xl font-bold tracking-[-0.015em] text-black uppercase">
                        <button
                          type="button"
                          onClick={() => onNavigate({ view: 'category', slug: cat.slug })}
                          className="cursor-pointer text-left hover:underline"
                        >
                          {cat.name}
                        </button>
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#4A4A4A]">
                        {cat.tagline}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#E5E5E5] pt-3">
                      <button
                        type="button"
                        onClick={() => onNavigate({ view: 'category', slug: cat.slug })}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold tracking-[0.12em] text-black uppercase hover:underline"
                      >
                        View Collection
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate({ view: 'flipbook', catalogId: cat.slug })}
                        className="cursor-pointer text-xs text-[#555555] hover:text-black hover:underline"
                      >
                        Open Flipbook
                      </button>
                    </div>
                  </div>
                </>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* Custom Apparel Design Studio & 360° Product Viewer Band */}
      <section className="border-t border-[#E2E2E2] bg-[#F2F2F2]">
        <div className="mx-auto max-w-[1440px] px-6 py-20 lg:px-10">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="text-xs font-medium tracking-[0.18em] text-[#555555] uppercase">
                Custom Design Studio · Interactive 360° Preview
              </div>
              <h2 className="text-balance font-display mt-3 text-3xl font-bold tracking-[-0.02em] text-black uppercase sm:text-4xl">
                Design Your Own Apparel Collection.
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#333333]">
                Configure silhouettes across all seven manufacturing categories, select GSM fabric options and weaves, apply custom body and accent colors, position your brand logo, inspect multi-angle previews, and submit a complete quotation request with an attached design preview PNG.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'studio' })}
                  className="inline-flex h-12 cursor-pointer items-center gap-2 whitespace-nowrap bg-black px-7 text-xs font-semibold tracking-[0.14em] text-white uppercase transition-colors hover:bg-[#333333]"
                >
                  Open Design Studio
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'admin' })}
                  className="inline-flex h-12 cursor-pointer items-center whitespace-nowrap border border-black bg-white px-6 text-xs font-semibold tracking-[0.12em] text-black uppercase transition-colors hover:bg-[#E8E8E8]"
                >
                  Manage 360° Assets
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:col-span-5">
              {[
                {
                  index: '01',
                  title: '360° Product Viewer',
                  detail: '24, 36, or 72-frame sequences plus optional GLB/GLTF 3D model slots.',
                },
                {
                  index: '02',
                  title: 'Fabric & GSM Library',
                  detail: 'Category-specific knits, fleece, technical weaves, and texture overlays.',
                },
                {
                  index: '03',
                  title: 'Color & Panel Control',
                  detail: '12 curated swatches plus custom HEX color picker preserving garment color.',
                },
                {
                  index: '04',
                  title: 'Logo & Quote Export',
                  detail: 'Safe PNG/JPG/SVG upload, 11 placements, PNG snapshot, and quote attachment.',
                },
              ].map((item) => (
                <div
                  key={item.index}
                  className="border border-[#D8D8D8] bg-white p-5"
                >
                  <div className="font-mono text-[11px] text-[#666666] tabular-nums">
                    {item.index}
                  </div>
                  <div className="font-display mt-2 text-sm font-bold text-black uppercase">
                    {item.title}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#4A4A4A]">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Flipbook & 8 Downloadable PDFs Band */}
      <section className="border-t border-[#262626] bg-black text-white">
        <div className="mx-auto max-w-[1440px] px-6 py-20 lg:px-10">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="text-xs font-medium tracking-[0.18em] text-neutral-400 uppercase">
                Digital Portfolio &amp; Downloads
              </div>
              <h2 className="text-balance font-display mt-3 text-3xl font-bold tracking-[-0.02em] uppercase sm:text-4xl">
                Nine PDF Catalogs &amp; Interactive Flipbook
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-neutral-300">
                Browse the complete master portfolio or any of the eight dedicated category editions including Gym &amp; Fitness Wear with realistic page turning, mobile-ready navigation, and protected printable PDF downloads featuring clickable contact links.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'flipbook', catalogId: 'master' })}
                  className="inline-flex h-12 cursor-pointer items-center gap-2 whitespace-nowrap bg-white px-6 text-xs font-semibold tracking-[0.12em] text-black uppercase transition-colors hover:bg-neutral-200"
                >
                  <BookOpen className="h-4 w-4" />
                  Launch Master Flipbook
                </button>
                <button
                  type="button"
                  disabled={downloadingMaster}
                  onClick={handleDownloadMaster}
                  className="inline-flex h-12 cursor-pointer items-center gap-2 whitespace-nowrap border border-white/35 px-6 text-xs font-semibold tracking-[0.12em] text-white uppercase transition-colors hover:border-white disabled:opacity-60"
                >
                  <Download className="h-4 w-4" />
                  {downloadingMaster ? 'Preparing PDF...' : 'Download Master PDF'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'catalogs' })}
                  className="inline-flex h-12 cursor-pointer items-center whitespace-nowrap px-3 text-xs font-semibold tracking-[0.12em] text-neutral-300 uppercase underline-offset-4 hover:text-white hover:underline"
                >
                  Browse All 9 Catalogs
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-6">
              {categories.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => onNavigate({ view: 'flipbook', catalogId: cat.slug })}
                  className="group cursor-pointer border border-white/15 bg-[#121212] p-4 text-left transition-colors hover:border-white/60"
                >
                  <div className="font-mono text-[10px] text-neutral-500 tabular-nums">
                    PDF {cat.number}
                  </div>
                  <div className="mt-2 font-display text-sm font-semibold text-white">
                    {cat.name}
                  </div>
                  <div className="mt-4 h-1 w-full" style={{ backgroundColor: cat.accentHex }} />
                </button>
              ))}
              <button
                type="button"
                onClick={() => onNavigate({ view: 'catalogs' })}
                className="cursor-pointer border border-white bg-white p-4 text-left text-black transition-colors hover:bg-neutral-200"
              >
                <div className="font-mono text-[10px] text-neutral-600 tabular-nums">PDF 09</div>
                <div className="mt-2 font-display text-sm font-bold uppercase">Master Book</div>
                <div className="mt-4 text-[11px] font-medium text-neutral-700">
                  {products.length || getTotalProductCount()} Items · All Divisions
                </div>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Editorial Closing Band */}
      <section className="bg-[#F2F2F2]">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-8 px-6 py-16 lg:flex-row lg:items-center lg:px-10">
          <div className="max-w-2xl">
            <div className="text-xs font-medium tracking-[0.16em] text-[#555555] uppercase">
              Made to Your Vision
            </div>
            <h2 className="text-balance font-display mt-2 text-2xl font-bold tracking-[-0.02em] text-black uppercase sm:text-3xl">
              Start a Custom Manufacturing Inquiry
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#444444]">
              Share your product category, reference images, estimated order quantity, and customization specifications through our direct inquiry desk or official channels below.
            </p>
            <OfficialContactBar contact={contact} className="mt-6" />
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ view: 'contact' })}
              className="inline-flex h-12 cursor-pointer items-center gap-2 whitespace-nowrap bg-black px-7 text-xs font-semibold tracking-[0.14em] text-white uppercase transition-colors hover:bg-[#333333]"
            >
              Submit an Inquiry
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'capabilities' })}
              className="inline-flex h-12 cursor-pointer items-center whitespace-nowrap border border-black/30 bg-white px-6 text-xs font-semibold tracking-[0.14em] text-black uppercase transition-colors hover:border-black"
            >
              Manufacturing Process
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
