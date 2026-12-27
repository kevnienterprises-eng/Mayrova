import React, { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Download, Palette } from 'lucide-react';
import { EditorialImage } from '../components/EditorialImage';
import { GarmentTechnicalFlat } from '../components/GarmentTechnicalFlat';
import { OfficialContactBar } from '../components/OfficialContactBar';
import { UniformEditorialPlate } from '../components/UniformEditorialPlate';
import { ALL_PRODUCTS, CATEGORIES } from '../data/catalogData';
import { ApparelCategory, AppRoute, CatalogProduct, ContactConfig } from '../types/catalog';
import { StudioConfigState } from '../types/studio';
import { downloadCatalogPdf } from '../utils/pdfGenerator';

const LazyProductViewer360 = lazy(() =>
  import('../components/ProductViewer360').then((m) => ({ default: m.ProductViewer360 })),
);

interface ProductDetailPageProps {
  productId: string;
  contact: ContactConfig;
  studioConfig: StudioConfigState;
  categories?: ApparelCategory[];
  products?: CatalogProduct[];
  onNavigate: (route: AppRoute) => void;
  onToast: (message: string) => void;
}

type GalleryTab = 'main' | '360' | 'front' | 'back' | 'fabric' | 'stitching';

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  productId,
  contact,
  studioConfig,
  categories = CATEGORIES,
  products = ALL_PRODUCTS,
  onNavigate,
  onToast,
}) => {
  const product = products.find((p) => p.id === productId);
  const category = product ? categories.find((c) => c.slug === product.categorySlug) : undefined;
  const [activeTab, setActiveTab] = useState<GalleryTab>('main');
  const [selectedColor, setSelectedColor] = useState(0);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    setActiveTab('main');
    setSelectedColor(0);
  }, [productId]);

  if (!product || !category) {
    return (
      <div className="mx-auto max-w-[1440px] px-6 py-24 text-center">
        <h1 className="font-display text-2xl font-bold uppercase">Product not found</h1>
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

  const activeSwatch = product.swatches[selectedColor] ?? product.swatches[0];
  const related = category.products.filter((p) => p.id !== product.id).slice(0, 3);

  const tabs: { id: GalleryTab; label: string }[] = [
    { id: 'main', label: 'Main Photo' },
    { id: '360', label: '360° View' },
    { id: 'front', label: 'Front View' },
    { id: 'back', label: 'Back View' },
    { id: 'fabric', label: 'Fabric Close-Up' },
    { id: 'stitching', label: 'Stitching Details' },
  ];

  const handleDownloadCatPdf = async () => {
    try {
      setDownloading(true);
      onToast(`Generating ${category.name} PDF catalog...`);
      const file = await downloadCatalogPdf(category.slug, contact);
      onToast(`Downloaded ${file}`);
    } catch {
      onToast('Could not generate PDF.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="view-enter bg-white text-black">
      {/* Breadcrumb bar */}
      <div className="border-b border-[#E2E2E2] bg-[#F2F2F2]">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-6 py-3 text-xs lg:px-10">
          <div className="flex items-center gap-2 text-[#555555]">
            <button
              type="button"
              onClick={() => onNavigate({ view: 'home' })}
              className="cursor-pointer hover:text-black hover:underline"
            >
              Catalog
            </button>
            <span aria-hidden="true">/</span>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'category', slug: category.slug })}
              className="cursor-pointer hover:text-black hover:underline"
            >
              {category.name}
            </button>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-black">{product.name}</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ view: 'category', slug: category.slug })}
            className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-black hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to {category.name}
          </button>
        </div>
      </div>

      {/* Main Contiguous PDP Layout */}
      <section className="mx-auto max-w-[1440px] px-6 py-12 lg:px-10 lg:py-16">
        <div className="grid items-start gap-12 lg:grid-cols-12">
          {/* Left Sticky Gallery */}
          <div className="lg:sticky lg:top-24 lg:col-span-6">
            {activeTab === '360' ? (
              <Suspense
                fallback={
                  <div className="flex aspect-[4/5] w-full items-center justify-center border border-[#E2E2E2] bg-[#F2F2F2] text-xs font-semibold tracking-[0.12em] text-[#555555] uppercase">
                    Loading 360° Viewer...
                  </div>
                }
              >
                <LazyProductViewer360
                  productName={`Custom ${product.name}`}
                  asset={studioConfig.productAssets[product.id]}
                  fallbackMainImageUrl={category.imageUrl}
                  fallbackAlt={`${category.name} editorial reference for ${product.name}`}
                  renderStandardView={(angle) => (
                    <GarmentTechnicalFlat
                      product={product}
                      mode={angle === 'back' ? 'back' : 'front'}
                      colorHex={activeSwatch.hex}
                    />
                  )}
                  onOpenAssetManager={() => onNavigate({ view: 'admin' })}
                />
              </Suspense>
            ) : (
              <div className="aspect-[4/5] w-full overflow-hidden border border-[#E2E2E2] bg-[#111111]">
                {activeTab === 'main' ? (
                  category.imageUrl ? (
                    <EditorialImage
                      src={category.imageUrl}
                      alt={`${category.name} editorial reference for ${product.name}`}
                      className="h-full w-full"
                      fallbackLabel={product.name}
                    />
                  ) : (
                    <UniformEditorialPlate className="h-full" />
                  )
                ) : (
                  <GarmentTechnicalFlat
                    product={product}
                    mode={activeTab}
                    colorHex={activeSwatch.hex}
                  />
                )}
              </div>
            )}

            {/* View Switcher Tabs */}
            <div className="mt-3 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`cursor-pointer border px-2 py-2.5 text-[11px] font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'border-black bg-black text-white'
                      : 'border-[#E2E2E2] bg-white text-[#333333] hover:border-black hover:text-black'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <p className="mt-2.5 text-[11px] text-[#666666]">
              Main Photo represents the {category.name} selective-color editorial line. The 360° View plays uploaded 24/36/72-frame image sequences when available, or falls back transparently to a standard multi-angle gallery.
            </p>
          </div>

          {/* Right Specification & Customization Sheet */}
          <div className="lg:col-span-6">
            <div className="flex items-center gap-2 text-xs text-[#666666]">
              <span className="font-mono tabular-nums">{product.code}</span>
              <span aria-hidden="true">·</span>
              <span>{category.name}</span>
              <span aria-hidden="true">·</span>
              <span>Custom Manufacturing</span>
            </div>

            <h1 className="text-balance font-display mt-3 text-3xl font-bold tracking-[-0.02em] text-black uppercase sm:text-4xl">
              Custom {product.name}
            </h1>

            <p className="mt-4 text-[15px] leading-relaxed text-[#333333]">
              {product.shortDescription}
            </p>

            {/* Color Customization Swatch Preview */}
            <div className="mt-8 border-t border-[#E2E2E2] pt-6">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold tracking-[0.12em] text-black uppercase">
                  Original Color Preview
                </span>
                <span className="text-[#555555]">{activeSwatch.name}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {product.swatches.map((sw, idx) => (
                  <button
                    key={sw.name}
                    type="button"
                    onClick={() => setSelectedColor(idx)}
                    className={`flex cursor-pointer items-center gap-2 border px-3 py-2 text-xs transition-colors ${
                      idx === selectedColor
                        ? 'border-black bg-[#F2F2F2] font-semibold text-black'
                        : 'border-[#E2E2E2] bg-white text-[#444444] hover:border-black/50'
                    }`}
                  >
                    <span
                      className="inline-block h-3.5 w-3.5 border border-black/25"
                      style={{ backgroundColor: sw.hex }}
                      aria-hidden="true"
                    />
                    {sw.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Primary CTA */}
            <div className="mt-8 flex flex-wrap gap-3 border-t border-[#E2E2E2] pt-6">
              <button
                type="button"
                onClick={() =>
                  onNavigate({
                    view: 'contact',
                    prefillCategory: category.name,
                    prefillProduct: `Custom ${product.name}`,
                    prefillColor: activeSwatch.name,
                  })
                }
                className="inline-flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap bg-black px-6 text-xs font-semibold tracking-[0.14em] text-white uppercase transition-colors hover:bg-[#333333] sm:flex-initial"
              >
                Request a Custom Quote
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ view: 'studio', categorySlug: category.slug })}
                className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 whitespace-nowrap border border-black bg-[#F2F2F2] px-6 text-xs font-semibold tracking-[0.12em] text-black uppercase transition-colors hover:bg-[#E5E5E5]"
              >
                <Palette className="h-4 w-4" />
                Customize in Studio
              </button>
              <button
                type="button"
                onClick={handleDownloadCatPdf}
                disabled={downloading}
                className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 whitespace-nowrap border border-black px-6 text-xs font-semibold tracking-[0.12em] text-black uppercase transition-colors hover:bg-[#F2F2F2] disabled:opacity-60"
              >
                <Download className="h-4 w-4" />
                {downloading ? 'Preparing...' : `Download ${category.name} Catalog`}
              </button>
            </div>
            <OfficialContactBar contact={contact} className="mt-4" compact />

            {/* Full Specification Matrix (strictly no invented technical claims) */}
            <div className="mt-10 border-t border-black pt-6">
              <h2 className="font-display text-sm font-bold tracking-[0.14em] text-black uppercase">
                Product Specification &amp; Customization Sheet
              </h2>
              <p className="mt-1 text-xs text-[#666666]">
                Technical specifications remain editable placeholders until confirmed in your client tech pack.
              </p>

              <dl className="mt-6 divide-y divide-[#E2E2E2] border-y border-[#E2E2E2] text-sm">
                {[
                  ['Available Fabric Options', product.fabricOptions],
                  ['GSM Options', product.gsmOptions],
                  ['Available Fit Options', product.fitOptions],
                  ['Printing & Embroidery', product.printingEmbroidery],
                  ['Custom Logo Options', product.customLogoOptions],
                  ['Size Customization', product.sizeCustomization],
                  ['Color Customization', product.colorCustomization],
                  ['Private Label Options', product.privateLabelOptions],
                ].map(([label, value]) => (
                  <div key={label} className="grid gap-1 py-3.5 sm:grid-cols-12 sm:gap-4">
                    <dt className="font-medium text-[#555555] sm:col-span-5">{label}</dt>
                    <dd className="text-black sm:col-span-7">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Standard Private Label Checklist */}
            <div className="mt-8 bg-[#F2F2F2] p-6">
              <h3 className="font-display text-xs font-bold tracking-[0.14em] text-black uppercase">
                Included Private Label Customization Scope
              </h3>
              <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-[#222222] sm:grid-cols-3">
                {[
                  'Custom Printing',
                  'Embroidery',
                  'Woven Labels',
                  'Neck Labels',
                  'Care Labels',
                  'Custom Packaging',
                ].map((item) => (
                  <li key={item} className="border-b border-black/10 pb-1.5">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Related products */}
      <section className="border-t border-[#E2E2E2] bg-[#F2F2F2]">
        <div className="mx-auto max-w-[1440px] px-6 py-14 lg:px-10">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold uppercase">
              More in {category.name}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'category', slug: category.slug })}
              className="cursor-pointer text-xs font-semibold tracking-[0.12em] text-black uppercase hover:underline"
            >
              View All
            </button>
          </div>
          <div className="mt-6 grid gap-6 sm:grid-cols-3">
            {related.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab('main');
                  setSelectedColor(0);
                  onNavigate({ view: 'product', productId: item.id });
                }}
                className="cursor-pointer border border-[#E2E2E2] bg-white p-6 text-left transition-colors hover:border-black"
              >
                <div className="font-mono text-[11px] text-[#666666] tabular-nums">{item.code}</div>
                <div className="font-display mt-2 text-lg font-bold text-black">{item.name}</div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#555555]">
                  {item.shortDescription}
                </p>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
