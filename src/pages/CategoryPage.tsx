import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Download, Search } from 'lucide-react';
import { EditorialImage } from '../components/EditorialImage';
import { OfficialContactBar } from '../components/OfficialContactBar';
import { UniformEditorialPlate } from '../components/UniformEditorialPlate';
import { CATEGORIES } from '../data/catalogData';
import { ApparelCategory, AppRoute, CategorySlug, ContactConfig } from '../types/catalog';
import { downloadCatalogPdf } from '../utils/pdfGenerator';

interface CategoryPageProps {
  slug: CategorySlug;
  contact: ContactConfig;
  categories?: ApparelCategory[];
  onNavigate: (route: AppRoute) => void;
  onToast: (message: string) => void;
}

export const CategoryPage: React.FC<CategoryPageProps> = ({
  slug,
  contact,
  categories = CATEGORIES,
  onNavigate,
  onToast,
}) => {
  const category = categories.find((c) => c.slug === slug);
  const [query, setQuery] = useState('');
  const [downloading, setDownloading] = useState(false);

  const filteredProducts = useMemo(() => {
    if (!category) return [];
    const q = query.trim().toLowerCase();
    if (!q) return category.products;
    return category.products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q),
    );
  }, [category, query]);

  if (!category) {
    return (
      <div className="mx-auto max-w-[1440px] px-6 py-24 text-center">
        <h1 className="font-display text-2xl font-bold uppercase">Category currently unavailable</h1>
        <p className="mt-2 text-sm text-[#555555]">
          This division is hidden or no longer listed in the active catalog.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ view: 'home' })}
          className="mt-6 cursor-pointer bg-black px-6 py-3 text-xs font-semibold tracking-[0.12em] text-white uppercase"
        >
          Return to Catalog
        </button>
      </div>
    );
  }

  const handleDownload = async () => {
    try {
      setDownloading(true);
      onToast(`Generating ${category.name} PDF catalog...`);
      const file = await downloadCatalogPdf(category.slug, contact);
      onToast(`Downloaded ${file}`);
    } catch {
      onToast('Could not generate PDF. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="view-enter bg-white text-black">
      {/* Category Switcher Bar */}
      <div className="border-b border-[#E2E2E2] bg-[#F2F2F2]">
        <div className="mx-auto flex max-w-[1440px] items-center gap-1 overflow-x-auto px-6 py-2.5 lg:px-10">
          {categories.map((c) => {
            const active = c.slug === category.slug;
            return (
              <button
                key={c.slug}
                type="button"
                onClick={() => {
                  setQuery('');
                  onNavigate({ view: 'category', slug: c.slug });
                }}
                className={`shrink-0 cursor-pointer whitespace-nowrap px-3.5 py-2 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-black text-white'
                    : 'text-[#444444] hover:bg-white hover:text-black'
                }`}
              >
                <span className="mr-1.5 font-mono text-[10px] opacity-70 tabular-nums">
                  {c.number}
                </span>
                {c.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Category Editorial Hero */}
      <section className="border-b border-[#E2E2E2]">
        <div className="mx-auto grid max-w-[1440px] items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-between px-6 py-12 lg:col-span-7 lg:px-10 lg:py-16">
            <div>
              <div className="text-xs font-medium tracking-[0.16em] text-[#666666] uppercase">
                Category {category.number} · {category.products.length} Custom Silhouettes
              </div>
              <h1 className="text-balance font-display mt-4 text-[clamp(2.2rem,4vw,3.6rem)] leading-[1.04] font-bold tracking-[-0.03em] text-black uppercase">
                {category.name}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#222222]">
                {category.tagline}
              </p>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#555555]">
                {category.description}
              </p>

              {/* Original Color Swatches */}
              <div className="mt-8 border-t border-[#E2E2E2] pt-6">
                <div className="text-[11px] font-medium tracking-[0.14em] text-[#666666] uppercase">
                  Reference Original Garment Colorways
                </div>
                <div className="mt-3 flex flex-wrap gap-4">
                  {category.swatches.map((sw) => (
                    <div key={sw.name} className="flex items-center gap-2 text-xs text-[#222222]">
                      <span
                        className="inline-block h-4 w-4 border border-black/20"
                        style={{ backgroundColor: sw.hex }}
                        aria-hidden="true"
                      />
                      <span>{sw.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleDownload}
                disabled={downloading}
                className="inline-flex h-12 cursor-pointer items-center gap-2 whitespace-nowrap bg-black px-6 text-xs font-semibold tracking-[0.12em] text-white uppercase transition-colors hover:bg-[#333333] disabled:opacity-60"
              >
                <Download className="h-4 w-4" />
                {downloading ? 'Preparing PDF...' : `Download ${category.name} Catalog`}
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ view: 'flipbook', catalogId: category.slug })}
                className="inline-flex h-12 cursor-pointer items-center gap-2 whitespace-nowrap border border-black px-6 text-xs font-semibold tracking-[0.12em] text-black uppercase transition-colors hover:bg-[#F2F2F2]"
              >
                <BookOpen className="h-4 w-4" />
                View Flipbook
              </button>
              <button
                type="button"
                onClick={() =>
                  onNavigate({
                    view: 'contact',
                    prefillCategory: category.name,
                    prefillProduct: `Custom ${category.name} Collection`,
                  })
                }
                className="inline-flex h-12 cursor-pointer items-center whitespace-nowrap px-3 text-xs font-semibold tracking-[0.12em] text-[#333333] uppercase underline-offset-4 hover:text-black hover:underline"
              >
                Request Category Quote
              </button>
            </div>
            <OfficialContactBar contact={contact} className="mt-6" compact />
          </div>

          <div className="bg-[#111111] lg:col-span-5">
            {category.imageUrl ? (
              <EditorialImage
                src={category.imageUrl}
                alt={category.imageAlt}
                className="aspect-[3/4] h-full w-full lg:aspect-auto lg:min-h-[540px]"
                fallbackLabel={category.name}
              />
            ) : (
              <UniformEditorialPlate className="h-full min-h-[460px]" />
            )}
          </div>
        </div>
      </section>

      {/* Product Gallery Grid */}
      <section className="mx-auto max-w-[1440px] px-6 py-16 lg:px-10">
        <div className="flex flex-col justify-between gap-5 border-b border-black pb-5 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-black uppercase">
              {category.name} Collection Index
            </h2>
            <p className="mt-1 text-xs text-[#666666]">
              Select any garment to inspect front/back flats, fabric details, stitching notes, and private label customization options.
            </p>
          </div>
          <div className="flex w-full items-center border-b border-black pb-1.5 sm:w-72">
            <Search className="mr-2.5 h-4 w-4 text-[#666666]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Filter ${category.name.toLowerCase()}...`}
              aria-label={`Filter ${category.name} products`}
              className="w-full bg-transparent text-sm text-black placeholder:text-[#777777] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => (
            <button
              key={product.id}
              type="button"
              onClick={() => onNavigate({ view: 'product', productId: product.id })}
              className="group flex cursor-pointer flex-col justify-between border border-[#E2E2E2] bg-white p-6 text-left transition-colors hover:border-black"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-[#666666]">
                  <span className="font-mono tabular-nums">{product.code}</span>
                  <span>{category.name}</span>
                </div>

                <h3 className="font-display mt-3 text-lg font-bold tracking-[-0.01em] text-black">
                  {product.name}
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-[#4A4A4A]">
                  {product.shortDescription}
                </p>

                <div className="mt-5 space-y-1.5 border-t border-[#EEEEEE] pt-4 text-xs">
                  <div className="flex justify-between gap-3">
                    <span className="text-[#777777]">Fabric</span>
                    <span className="truncate text-right font-medium text-[#222222]">
                      {product.fabricOptions.split(' (')[0]}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#777777]">GSM</span>
                    <span className="text-right text-[#222222]">Per selected fabric</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#777777]">Private Label</span>
                    <span className="text-right text-[#222222]">Available</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[#E2E2E2] pt-3.5">
                <div className="flex items-center gap-1.5">
                  {product.swatches.slice(0, 4).map((sw) => (
                    <span
                      key={sw.name}
                      className="inline-block h-3 w-3 border border-black/20"
                      style={{ backgroundColor: sw.hex }}
                      title={sw.name}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold tracking-[0.1em] text-black uppercase group-hover:underline">
                  View Spec
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>

        {filteredProducts.length === 0 && (
          <div className="mt-10 border border-[#E2E2E2] bg-[#F2F2F2] p-10 text-center text-sm text-[#444444]">
            No items in {category.name} match “{query}”.
          </div>
        )}
      </section>
    </div>
  );
};
