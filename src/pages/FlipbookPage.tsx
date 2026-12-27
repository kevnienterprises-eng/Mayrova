import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
} from 'lucide-react';
import { EditorialImage } from '../components/EditorialImage';
import { OfficialContactBar } from '../components/OfficialContactBar';
import { UniformEditorialPlate } from '../components/UniformEditorialPlate';
import {
  BRAND_LOGO_PATH,
  CATEGORIES,
  CUSTOMIZATION_SERVICES,
  MANUFACTURING_STAGES,
  SHIPPING_SOLUTIONS,
} from '../data/catalogData';
import { ApparelCategory, AppRoute, CatalogId, ContactConfig } from '../types/catalog';
import { downloadCatalogPdf } from '../utils/pdfGenerator';

interface FlipbookPageProps {
  initialCatalogId: CatalogId;
  contact: ContactConfig;
  categories?: ApparelCategory[];
  onNavigate: (route: AppRoute) => void;
  onToast: (message: string) => void;
}

interface FlipPage {
  id: string;
  label: string;
  render: () => React.ReactNode;
}

function buildPages(
  catalogId: CatalogId,
  categories: ApparelCategory[],
  onNavigate: (route: AppRoute) => void,
): { title: string; subtitle: string; pages: FlipPage[] } {
  const isMaster = catalogId === 'master';
  const targetCategories: ApparelCategory[] = isMaster
    ? categories
    : categories.filter((c) => c.slug === catalogId);
  const title = isMaster
    ? 'Complete Master Apparel Catalog'
    : `${targetCategories[0]?.name ?? 'Apparel'} Catalog`;
  const subtitle = isMaster
    ? 'All Eight Divisions · OEM / ODM / Private Label'
    : targetCategories[0]?.tagline ?? '';

  const pages: FlipPage[] = [];

  // Cover Page
  pages.push({
    id: 'cover',
    label: 'Cover',
    render: () => (
      <div className="flex h-full flex-col justify-between bg-black p-6 text-white sm:p-8">
        <div className="flex items-center justify-between border-b border-white/20 pb-4">
          <div className="flex items-center gap-2.5">
            <img
              src={BRAND_LOGO_PATH}
              alt=""
              referrerPolicy="no-referrer"
              className="h-7 w-7 rounded-full border border-white/25 object-cover"
            />
            <span className="font-display text-xs font-bold tracking-[0.16em] uppercase">
              Mayrova Industries
            </span>
          </div>
          <span className="text-[10px] tracking-[0.14em] text-neutral-400 uppercase">
            Sialkot, Pakistan
          </span>
        </div>

        <div className="my-auto py-6">
          <div className="text-[10px] tracking-[0.18em] text-neutral-400 uppercase">
            {isMaster ? 'Master Portfolio Edition' : `Division ${targetCategories[0]?.number}`}
          </div>
          <h2 className="font-display mt-3 text-2xl font-bold leading-tight tracking-[-0.02em] uppercase sm:text-3xl">
            {title}
          </h2>
          <p className="mt-3 text-xs leading-relaxed text-neutral-300 sm:text-sm">{subtitle}</p>
        </div>

        <div className="border-t border-white/20 pt-4 text-[10px] tracking-[0.14em] text-neutral-300 uppercase">
          Your Vision. Our Manufacturing Expertise.
        </div>
      </div>
    ),
  });

  // Contents / Overview Page
  pages.push({
    id: 'overview',
    label: 'Overview',
    render: () => (
      <div className="flex h-full flex-col justify-between bg-white p-6 text-black sm:p-8">
        <div>
          <div className="border-b border-black pb-2 text-[10px] font-semibold tracking-[0.16em] text-[#555555] uppercase">
            About Mayrova Industries
          </div>
          <h3 className="font-display mt-4 text-xl font-bold uppercase">
            Custom Apparel Manufacturing
          </h3>
          <p className="mt-3 text-xs leading-relaxed text-[#333333]">
            Mayrova Industries produces customized clothing collections for international brands, wholesalers, and private label businesses from Sialkot, Pakistan.
          </p>

          <div className="mt-5 divide-y divide-[#E2E2E2] border-y border-[#E2E2E2] text-xs">
            {targetCategories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() => onNavigate({ view: 'category', slug: cat.slug })}
                className="flex w-full cursor-pointer items-center justify-between py-2.5 text-left hover:text-black hover:underline"
              >
                <span>
                  <span className="mr-2 font-mono text-[10px] text-[#777777] tabular-nums">
                    {cat.number}
                  </span>
                  <span className="font-semibold">{cat.name}</span>
                </span>
                <span className="text-[11px] text-[#666666] tabular-nums">
                  {cat.products.length} items
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="text-[10px] text-[#777777]">
          Click any division to inspect full specification pages.
        </div>
      </div>
    ),
  });

  // Category Visual & Product Pages
  targetCategories.forEach((cat) => {
    pages.push({
      id: `${cat.slug}-photo`,
      label: `${cat.name} Photo`,
      render: () => (
        <div className="relative flex h-full flex-col bg-[#111111]">
          {cat.imageUrl ? (
            <EditorialImage
              src={cat.imageUrl}
              alt={cat.imageAlt}
              className="h-full w-full flex-1"
              fallbackLabel={cat.name}
            />
          ) : (
            <UniformEditorialPlate compact className="h-full flex-1" />
          )}
          <div className="bg-gradient-to-t from-black/90 via-black/45 to-transparent p-5 text-white">
            <div className="font-mono text-[10px] tracking-[0.14em] text-neutral-300 tabular-nums">
              DIVISION {cat.number}
            </div>
            <div className="font-display text-lg font-bold uppercase">{cat.name}</div>
            <div className="mt-1 text-[11px] text-neutral-200">{cat.editorialNote}</div>
          </div>
        </div>
      ),
    });

    pages.push({
      id: `${cat.slug}-specs`,
      label: `${cat.name} Index`,
      render: () => (
        <div className="flex h-full flex-col justify-between bg-white p-6 text-black sm:p-7">
          <div>
            <div className="flex items-center justify-between border-b border-black pb-2">
              <span className="text-[10px] font-bold tracking-[0.14em] uppercase">
                {cat.number} · {cat.name}
              </span>
              <span className="font-mono text-[10px] text-[#666666] tabular-nums">
                {cat.products.length} items
              </span>
            </div>

            <div className="mt-3 divide-y divide-[#EEEEEE]">
              {cat.products.slice(0, 9).map((prod) => (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => onNavigate({ view: 'product', productId: prod.id })}
                  className="flex w-full cursor-pointer items-center justify-between py-2 text-left text-xs hover:bg-[#F2F2F2]"
                >
                  <span className="font-medium text-black">{prod.name}</span>
                  <span className="font-mono text-[10px] text-[#777777] tabular-nums">
                    {prod.code}
                  </span>
                </button>
              ))}
              {cat.products.length > 9 && (
                <div className="pt-2 text-[11px] text-[#666666]">
                  + {cat.products.length - 9} more items in {cat.name} category page
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-[#E2E2E2] pt-3">
            <div className="flex gap-1.5">
              {cat.swatches.slice(0, 5).map((sw) => (
                <span
                  key={sw.name}
                  className="inline-block h-3.5 w-3.5 border border-black/20"
                  style={{ backgroundColor: sw.hex }}
                  title={sw.name}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'category', slug: cat.slug })}
              className="inline-flex cursor-pointer items-center gap-1 text-[10px] font-semibold tracking-[0.12em] uppercase hover:underline"
            >
              Open Category
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      ),
    });
  });

  // Customization page
  pages.push({
    id: 'customization',
    label: 'Customization',
    render: () => (
      <div className="flex h-full flex-col justify-between bg-[#F2F2F2] p-6 text-black sm:p-7">
        <div>
          <div className="border-b border-black pb-2 text-[10px] font-bold tracking-[0.14em] uppercase">
            Customization &amp; Private Label
          </div>
          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-[11px]">
            {CUSTOMIZATION_SERVICES.map((s) => (
              <div key={s.number} className="border-b border-black/10 pb-1.5">
                <span className="mr-1.5 font-mono text-[9px] text-[#666666] tabular-nums">
                  {s.number}
                </span>
                <span className="font-semibold">{s.title}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="text-[10px] text-[#555555]">
          OEM · ODM · Private label packaging configured per order.
        </div>
      </div>
    ),
  });

  // Workflow & Back cover
  pages.push({
    id: 'back',
    label: 'Contact',
    render: () => (
      <div className="flex h-full flex-col justify-between bg-black p-6 text-white sm:p-8">
        <div>
          <div className="border-b border-white/20 pb-2 text-[10px] tracking-[0.16em] text-neutral-400 uppercase">
            Global Apparel Supply
          </div>
          <h3 className="font-display mt-4 text-xl font-bold uppercase">
            Start a Custom Inquiry
          </h3>
          <ul className="mt-4 space-y-1.5 text-[11px] text-neutral-300">
            {SHIPPING_SOLUTIONS.map((s) => (
              <li key={s.title}>· {s.title}</li>
            ))}
          </ul>
          <div className="mt-4 border-t border-white/15 pt-3 text-[10px] text-neutral-400">
            {MANUFACTURING_STAGES.length} quality-controlled stages from development to dispatch.
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate({ view: 'contact' })}
          className="w-full cursor-pointer bg-white py-3 text-center text-[11px] font-bold tracking-[0.14em] text-black uppercase transition-colors hover:bg-neutral-200"
        >
          Request a Quote
        </button>
      </div>
    ),
  });

  return { title, subtitle, pages };
}

export const FlipbookPage: React.FC<FlipbookPageProps> = ({
  initialCatalogId,
  contact,
  categories = CATEGORIES,
  onNavigate,
  onToast,
}) => {
  const [catalogId, setCatalogId] = useState<CatalogId>(initialCatalogId);
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [mobilePageIndex, setMobilePageIndex] = useState(0);
  const [turnDir, setTurnDir] = useState<'next' | 'prev'>('next');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    setCatalogId(initialCatalogId);
    setSpreadIndex(0);
    setMobilePageIndex(0);
  }, [initialCatalogId]);

  const { title, pages } = useMemo(
    () => buildPages(catalogId, categories, onNavigate),
    [catalogId, categories, onNavigate],
  );

  // Pair pages into 2-page desktop spreads
  const spreads = useMemo(() => {
    const list: [FlipPage, FlipPage | null][] = [];
    for (let i = 0; i < pages.length; i += 2) {
      list.push([pages[i], pages[i + 1] ?? null]);
    }
    return list;
  }, [pages]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setTurnDir('next');
        setSpreadIndex((s) => Math.min(spreads.length - 1, s + 1));
        setMobilePageIndex((p) => Math.min(pages.length - 1, p + 1));
      } else if (e.key === 'ArrowLeft') {
        setTurnDir('prev');
        setSpreadIndex((s) => Math.max(0, s - 1));
        setMobilePageIndex((p) => Math.max(0, p - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [spreads.length, pages.length]);

  const currentSpread = spreads[spreadIndex] ?? spreads[0];
  const currentMobilePage = pages[mobilePageIndex] ?? pages[0];

  const handleCopyShareLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}#/flipbook/${catalogId}`;
    try {
      await navigator.clipboard.writeText(url);
      onToast('Shareable flipbook link copied.');
    } catch {
      onToast(url);
    }
  };

  const handleDownloadPdf = async () => {
    try {
      setDownloading(true);
      onToast('Generating printable PDF catalog...');
      const file = await downloadCatalogPdf(catalogId, contact);
      onToast(`Downloaded ${file}`);
    } catch {
      onToast('Could not generate PDF.');
    } finally {
      setDownloading(false);
    }
  };

  const selectCatalog = (id: CatalogId) => {
    setCatalogId(id);
    setSpreadIndex(0);
    setMobilePageIndex(0);
    onNavigate({ view: 'flipbook', catalogId: id });
  };

  return (
    <div className="view-enter min-h-[calc(100vh-4rem)] bg-[#EAEAEA] text-black">
      {/* Toolbar */}
      <div className="border-b border-black/10 bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-6 py-4 lg:px-10">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate({ view: 'catalogs' })}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#555555] hover:text-black"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All 8 Catalogs
            </button>
            <div className="hidden h-4 w-px bg-black/15 sm:block" />
            <div>
              <h1 className="font-display text-sm font-bold tracking-[0.06em] uppercase sm:text-base">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="flipbook-select" className="sr-only">
              Select Catalog
            </label>
            <select
              id="flipbook-select"
              value={catalogId}
              onChange={(e) => selectCatalog(e.target.value as CatalogId)}
              className="h-9 cursor-pointer border border-black/25 bg-white px-3 text-xs font-medium text-black focus:border-black focus:outline-none"
            >
              <option value="master">Complete Master Catalog</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.number} — {c.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-black/25 bg-white px-3.5 text-xs font-medium text-black hover:border-black"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy URL
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloading}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 bg-black px-4 text-xs font-semibold tracking-[0.1em] text-white uppercase hover:bg-[#333333] disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" />
              {downloading ? 'Preparing...' : 'Download PDF'}
            </button>
          </div>
        </div>
      </div>

      {/* Desktop 2-Page Spread Stage */}
      <div className="mx-auto max-w-[1220px] px-6 py-10">
        <div className="flipbook-stage hidden md:block">
          <div
            key={`${catalogId}-${spreadIndex}`}
            className={`sheet-shadow mx-auto grid h-[540px] w-full max-w-[960px] grid-cols-2 border border-black/15 bg-white ${
              turnDir === 'next' ? 'flipbook-leaf-enter-next' : 'flipbook-leaf-enter-prev'
            }`}
          >
            {/* Left Page */}
            <div className="relative h-full overflow-hidden border-r border-black/10">
              {currentSpread[0].render()}
              <div className="spine-shadow-left pointer-events-none absolute inset-y-0 right-0 w-10" />
            </div>

            {/* Right Page */}
            <div className="relative h-full overflow-hidden">
              {currentSpread[1] ? (
                currentSpread[1].render()
              ) : (
                <div className="flex h-full items-center justify-center bg-[#F6F6F6] text-xs tracking-[0.16em] text-[#999999] uppercase">
                  End of Edition
                </div>
              )}
              <div className="spine-shadow-right pointer-events-none absolute inset-y-0 left-0 w-10" />
            </div>
          </div>
        </div>

        {/* Mobile Single-Page View */}
        <div className="md:hidden">
          <div
            key={`${catalogId}-m-${mobilePageIndex}`}
            className={`sheet-shadow mx-auto h-[500px] w-full max-w-[400px] overflow-hidden border border-black/15 bg-white ${
              turnDir === 'next' ? 'flipbook-leaf-enter-next' : 'flipbook-leaf-enter-prev'
            }`}
          >
            {currentMobilePage.render()}
          </div>
        </div>

        {/* Controls */}
        <div className="mx-auto mt-6 flex max-w-[960px] items-center justify-between gap-4">
          <button
            type="button"
            disabled={spreadIndex === 0 && mobilePageIndex === 0}
            onClick={() => {
              setTurnDir('prev');
              setSpreadIndex((s) => Math.max(0, s - 1));
              setMobilePageIndex((p) => Math.max(0, p - 1));
            }}
            className="inline-flex h-11 cursor-pointer items-center gap-1.5 border border-black/30 bg-white px-5 text-xs font-semibold tracking-[0.1em] text-black uppercase transition-colors hover:border-black disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </button>

          <div className="hidden font-mono text-xs text-[#444444] tabular-nums md:block">
            Spread {spreadIndex + 1} / {spreads.length} · Pages {spreadIndex * 2 + 1}–
            {Math.min(pages.length, spreadIndex * 2 + 2)} of {pages.length}
          </div>
          <div className="font-mono text-xs text-[#444444] tabular-nums md:hidden">
            Page {mobilePageIndex + 1} / {pages.length}
          </div>

          <button
            type="button"
            disabled={
              spreadIndex >= spreads.length - 1 && mobilePageIndex >= pages.length - 1
            }
            onClick={() => {
              setTurnDir('next');
              setSpreadIndex((s) => Math.min(spreads.length - 1, s + 1));
              setMobilePageIndex((p) => Math.min(pages.length - 1, p + 1));
            }}
            className="inline-flex h-11 cursor-pointer items-center gap-1.5 bg-black px-5 text-xs font-semibold tracking-[0.1em] text-white uppercase transition-colors hover:bg-[#333333] disabled:cursor-not-allowed disabled:opacity-35"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Spread Thumbnails Strip */}
        <div className="mx-auto mt-6 hidden max-w-[960px] gap-2 overflow-x-auto pb-2 md:flex">
          {spreads.map((sp, idx) => (
            <button
              key={sp[0].id}
              type="button"
              onClick={() => {
                setTurnDir(idx >= spreadIndex ? 'next' : 'prev');
                setSpreadIndex(idx);
                setMobilePageIndex(idx * 2);
              }}
              className={`shrink-0 cursor-pointer border px-3 py-2 text-left text-[11px] transition-colors ${
                idx === spreadIndex
                  ? 'border-black bg-black text-white'
                  : 'border-black/15 bg-white text-[#444444] hover:border-black'
              }`}
            >
              <div className="font-mono text-[9px] opacity-70 tabular-nums">
                {String(idx * 2 + 1).padStart(2, '0')}–
                {String(Math.min(pages.length, idx * 2 + 2)).padStart(2, '0')}
              </div>
              <div className="truncate font-medium">{sp[0].label}</div>
            </button>
          ))}
        </div>

        {/* Official Contact & Copyright Footer inside Flipbook */}
        <div className="mx-auto mt-8 flex max-w-[960px] flex-col items-start justify-between gap-4 border-t border-black/15 pt-6 sm:flex-row sm:items-center">
          <div className="text-[11px] text-[#444444]">
            © MAYROVA INDUSTRIES | OFFICIAL PRODUCT CATALOG | ALL RIGHTS RESERVED
          </div>
          <OfficialContactBar contact={contact} compact />
        </div>
      </div>
    </div>
  );
};
