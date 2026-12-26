import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Download,
  MessageCircle,
  RotateCw,
  Send,
  Settings2,
  Share2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { GarmentMockupCanvas } from '../components/GarmentMockupCanvas';
import { OfficialContactBar } from '../components/OfficialContactBar';
import { ProductViewer360 } from '../components/ProductViewer360';
import { CATEGORIES, OFFICIAL_CONTACT } from '../data/catalogData';
import { LOGO_PLACEMENT_PRESETS } from '../data/studioData';
import { AppRoute, CategorySlug, ContactConfig } from '../types/catalog';
import {
  BrandingMethodId,
  GarmentAngle,
  LogoPlacementId,
  SavedDesignRecord,
  StudioConfigState,
  StudioLogoState,
  StudioQuoteRecord,
} from '../types/studio';
import {
  deleteSavedDesign,
  exportDesignPreviewPng,
  generateDesignReferenceId,
  getWeaveCssBackground,
  loadSavedDesigns,
  readValidatedImageFile,
  saveDesignRecord,
  saveStudioQuote,
} from '../utils/studioStorage';
import {
  syncInquiryToServer,
  syncSavedDesignToServer,
  trackEvent,
} from '../utils/analytics';

interface DesignStudioPageProps {
  studioConfig: StudioConfigState;
  contact: ContactConfig;
  initialCategory?: CategorySlug;
  onNavigate: (route: AppRoute) => void;
  onToast: (message: string) => void;
}

type LeftTab = 'product' | 'fabric' | 'colors' | 'logo';
type CenterView = GarmentAngle | '360';

export const DesignStudioPage: React.FC<DesignStudioPageProps> = ({
  studioConfig,
  contact,
  initialCategory = 'streetwear',
  onNavigate,
  onToast,
}) => {
  const [categorySlug, setCategorySlug] = useState<CategorySlug>(initialCategory);
  const [leftTab, setLeftTab] = useState<LeftTab>('product');
  const [centerView, setCenterView] = useState<CenterView>('front');
  const [referenceId, setReferenceId] = useState<string>(() => generateDesignReferenceId());

  const categoryProducts = useMemo(
    () => studioConfig.products.filter((p) => p.categorySlug === categorySlug),
    [studioConfig.products, categorySlug],
  );
  const [productId, setProductId] = useState<string>(() => {
    const initialList = studioConfig.products.filter((p) => p.categorySlug === initialCategory);
    return initialList[0]?.id ?? studioConfig.products[0]?.id ?? '';
  });

  const activeProduct =
    categoryProducts.find((p) => p.id === productId) ??
    categoryProducts[0] ??
    studioConfig.products[0];

  const categoryFabrics = useMemo(() => {
    const list = studioConfig.fabrics.filter((f) => f.suitableCategories.includes(categorySlug));
    return list.length ? list : studioConfig.fabrics;
  }, [studioConfig.fabrics, categorySlug]);

  const [fabricId, setFabricId] = useState<string>(
    activeProduct?.defaultFabricId || categoryFabrics[0]?.id || '',
  );
  const activeFabric =
    studioConfig.fabrics.find((f) => f.id === fabricId) ?? categoryFabrics[0];

  const [gsm, setGsm] = useState<number>(activeFabric?.defaultGsm ?? 200);
  const [bodyColorHex, setBodyColorHex] = useState<string>(
    activeProduct?.defaultColorHex ?? '#1C2B42',
  );
  const [accentColorHex, setAccentColorHex] = useState<string>(
    activeProduct?.defaultAccentHex ?? '#1C2B42',
  );
  const [customColorTarget, setCustomColorTarget] = useState<'body' | 'accent'>('body');

  const [logo, setLogo] = useState<StudioLogoState | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [savedDesigns, setSavedDesigns] = useState<SavedDesignRecord[]>(() => loadSavedDesigns());
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);

  // Full 15-field Quote Modal
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [quotePreviewUrl, setQuotePreviewUrl] = useState<string>('');
  const [qName, setQName] = useState('');
  const [qCompany, setQCompany] = useState('');
  const [qEmail, setQEmail] = useState('');
  const [qWhatsapp, setQWhatsapp] = useState('');
  const [qQuantity, setQQuantity] = useState('');
  const [qSizes, setQSizes] = useState('');
  const [qCountry, setQCountry] = useState('');
  const [qNotes, setQNotes] = useState('');
  const [submittedQuote, setSubmittedQuote] = useState<StudioQuoteRecord | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);

  const activeCategory = CATEGORIES.find((c) => c.slug === categorySlug) ?? CATEGORIES[0];
  const bodyColorName =
    studioConfig.colors.find((c) => c.hex.toLowerCase() === bodyColorHex.toLowerCase())?.name ??
    'Custom HEX';
  const accentColorName =
    studioConfig.colors.find((c) => c.hex.toLowerCase() === accentColorHex.toLowerCase())?.name ??
    'Custom HEX';
  const placementLabel = logo
    ? LOGO_PLACEMENT_PRESETS.find((p) => p.id === logo.placementId)?.label ?? 'Custom'
    : 'None';
  const brandingMethod = studioConfig.brandingMethods.find(
    (m) => m.id === (logo?.brandingMethodId ?? 'embroidery'),
  );

  // Sync defaults when category changes
  const handleSelectCategory = (slug: CategorySlug) => {
    setCategorySlug(slug);
    const nextProducts = studioConfig.products.filter((p) => p.categorySlug === slug);
    const firstProd = nextProducts[0] ?? studioConfig.products[0];
    if (firstProd) {
      setProductId(firstProd.id);
      setBodyColorHex(firstProd.defaultColorHex);
      setAccentColorHex(firstProd.defaultAccentHex);
      const nextFab = studioConfig.fabrics.find((f) => f.id === firstProd.defaultFabricId);
      if (nextFab) {
        setFabricId(nextFab.id);
        setGsm(nextFab.defaultGsm);
      }
    }
    setReferenceId(generateDesignReferenceId());
  };

  const handleSelectProduct = (id: string) => {
    setProductId(id);
    const p = studioConfig.products.find((item) => item.id === id);
    if (p) {
      trackEvent('studio_product_select', { label: p.name, inStudio: true });
      setBodyColorHex(p.defaultColorHex);
      setAccentColorHex(p.defaultAccentHex);
      const f = studioConfig.fabrics.find((fab) => fab.id === p.defaultFabricId);
      if (f) {
        setFabricId(f.id);
        setGsm(f.defaultGsm);
      }
    }
    setReferenceId(generateDesignReferenceId());
  };

  useEffect(() => {
    if (activeFabric && !activeFabric.gsmOptions.includes(gsm)) {
      setGsm(activeFabric.defaultGsm);
    }
  }, [activeFabric, gsm]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    try {
      const validated = await readValidatedImageFile(file, true);
      const defaultPreset = LOGO_PLACEMENT_PRESETS[0];
      setLogo({
        name: validated.name,
        dataUrl: validated.dataUrl,
        mimeType: validated.mimeType,
        placementId: defaultPreset.id,
        angle: defaultPreset.angle,
        x: defaultPreset.x,
        y: defaultPreset.y,
        scale: defaultPreset.scale,
        rotation: 0,
        brandingMethodId: logo?.brandingMethodId ?? 'embroidery',
      });
      setCenterView(defaultPreset.angle);
      onToast(`Uploaded ${validated.name}`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Invalid logo file.');
    }
  };

  const handlePlacementChange = (placementId: LogoPlacementId) => {
    const preset = LOGO_PLACEMENT_PRESETS.find((p) => p.id === placementId);
    if (!preset || !logo) return;
    setLogo({
      ...logo,
      placementId: preset.id,
      angle: preset.angle,
      x: preset.x,
      y: preset.y,
      scale: preset.scale,
    });
    setCenterView(preset.angle);
  };

  const buildPreviewDataUrl = async (): Promise<string> => {
    const angleForExport: GarmentAngle = centerView === '360' ? 'front' : centerView;
    return exportDesignPreviewPng({
      referenceId,
      productName: activeProduct.name,
      categoryName: activeCategory.name,
      fabricName: activeFabric.name,
      gsm,
      bodyColorHex,
      bodyColorName,
      accentColorHex,
      angle: angleForExport,
      logo,
      svgElement: svgRef.current,
    });
  };

  const handleSaveDesign = async () => {
    const previewDataUrl = await buildPreviewDataUrl();
    const record: SavedDesignRecord = {
      referenceId,
      savedAt: new Date().toLocaleString(),
      categorySlug,
      categoryName: activeCategory.name,
      productId: activeProduct.id,
      productName: activeProduct.name,
      fabricId: activeFabric.id,
      fabricName: activeFabric.name,
      fabricComposition: activeFabric.composition,
      gsm,
      bodyColorName,
      bodyColorHex,
      accentColorName,
      accentColorHex,
      logoPlacementLabel: placementLabel,
      brandingMethodName: logo ? brandingMethod?.name ?? 'Embroidery' : 'None',
      logoFileName: logo?.name,
      previewDataUrl,
    };
    const next = saveDesignRecord(record);
    setSavedDesigns(next);
    syncSavedDesignToServer(record);
    trackEvent('studio_design_created', {
      label: record.productName,
      meta: `${record.fabricName} · ${record.bodyColorName}`,
      inStudio: true,
    });
    onToast(`Design ${referenceId} saved.`);
  };

  const handleDownloadPreview = async () => {
    onToast('Rendering design preview PNG...');
    const dataUrl = await buildPreviewDataUrl();
    if (!dataUrl) {
      onToast('Switch to Front/Back/Side view to export preview.');
      return;
    }
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `Mayrova-Design-${referenceId}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onToast(`Downloaded Mayrova-Design-${referenceId}.png`);
  };

  const buildSummaryText = () =>
    [
      `MAYROVA CUSTOM DESIGN STUDIO — ${referenceId}`,
      `Category: ${activeCategory.name}`,
      `Product: ${activeProduct.name}`,
      `Fabric: ${activeFabric.name} (${activeFabric.composition})`,
      `GSM: ${gsm} GSM`,
      `Primary Color: ${bodyColorName} (${bodyColorHex})`,
      `Accent Panel Color: ${accentColorName} (${accentColorHex})`,
      `Logo: ${logo ? logo.name : 'None'}`,
      `Logo Placement: ${placementLabel}`,
      `Branding Method: ${logo ? brandingMethod?.name : 'N/A'}`,
    ].join('\n');

  const handleShareDesign = async () => {
    const shareText = `${buildSummaryText()}\nCatalog: ${window.location.origin}${window.location.pathname}#/studio`;
    try {
      await navigator.clipboard.writeText(shareText);
      onToast(`Design summary (${referenceId}) copied to clipboard.`);
    } catch {
      onToast(`Reference ID: ${referenceId}`);
    }
  };

  const handleOpenQuoteModal = async () => {
    const preview = await buildPreviewDataUrl();
    setQuotePreviewUrl(preview);
    setSubmittedQuote(null);
    setQuoteModalOpen(true);
  };

  const handleSubmitStudioQuote = (e: React.FormEvent) => {
    e.preventDefault();
    const record: StudioQuoteRecord = {
      id: `RFQ-${String(Date.now()).slice(-6)}`,
      submittedAt: new Date().toLocaleString(),
      designRefId: referenceId,
      customerName: qName.trim(),
      companyName: qCompany.trim(),
      email: qEmail.trim(),
      whatsappNumber: qWhatsapp.trim(),
      category: activeCategory.name,
      productName: activeProduct.name,
      selectedFabric: `${activeFabric.name} (${activeFabric.composition})`,
      gsm: `${gsm} GSM`,
      color: `${bodyColorName} (${bodyColorHex}) / Accent: ${accentColorName} (${accentColorHex})`,
      logoPlacement: placementLabel,
      brandingMethod: logo ? brandingMethod?.name ?? 'Embroidery' : 'None',
      quantity: qQuantity.trim(),
      sizeBreakdown: qSizes.trim(),
      destinationCountry: qCountry.trim(),
      additionalRequirements: qNotes.trim(),
      previewDataUrl: quotePreviewUrl,
    };
    saveStudioQuote(record);
    syncInquiryToServer({
      id: record.id,
      submittedAt: record.submittedAt,
      customerName: record.customerName,
      companyName: record.companyName,
      email: record.email,
      whatsappNumber: record.whatsappNumber,
      category: record.category,
      productDescription: `${record.productName} — ${record.selectedFabric}, ${record.gsm}, ${record.color}`,
      quantity: record.quantity,
      sizeBreakdown: record.sizeBreakdown,
      destinationCountry: record.destinationCountry,
      customizationRequirements: record.additionalRequirements,
      designRefId: record.designRefId,
      selectedFabric: record.selectedFabric,
      gsm: record.gsm,
      color: record.color,
      logoPlacement: record.logoPlacement,
      brandingMethod: record.brandingMethod,
      previewDataUrl: record.previewDataUrl,
      source: 'design-studio',
      status: 'New',
      referenceImageNames: logo ? [logo.name] : [],
    });
    setSubmittedQuote(record);
    onToast(`Quotation request ${record.id} submitted with design ${referenceId}.`);
  };

  const whatsappInquiryUrl = `${OFFICIAL_CONTACT.whatsappLink}?text=${encodeURIComponent(
    buildSummaryText(),
  )}`;

  const linkedAsset = studioConfig.productAssets[activeProduct.id];

  return (
    <div className="view-enter bg-white text-black">
      {/* Studio Header */}
      <section className="border-b border-[#E2E2E2] bg-black text-white">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-4 px-6 py-8 sm:flex-row sm:items-end lg:px-10">
          <div>
            <div className="text-[11px] font-medium tracking-[0.18em] text-neutral-400 uppercase">
              Mayrova Industries · Interactive Configurator
            </div>
            <h1 className="font-display mt-2 text-2xl font-bold tracking-[-0.02em] uppercase sm:text-3xl">
              Custom Design Studio
            </h1>
            <p className="mt-1 text-xs tracking-[0.14em] text-neutral-300 uppercase">
              Design Your Own Apparel Collection.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSavedDrawer((s) => !s)}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 border border-white/30 px-4 text-xs font-semibold tracking-[0.1em] text-white uppercase hover:border-white"
            >
              <Bookmark className="h-3.5 w-3.5" />
              Saved Designs ({savedDesigns.length})
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'admin' })}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 border border-white/30 px-4 text-xs font-semibold tracking-[0.1em] text-white uppercase hover:border-white"
            >
              <Settings2 className="h-3.5 w-3.5" />
              Asset Manager
            </button>
          </div>
        </div>
      </section>

      {/* Saved Designs Drawer */}
      {showSavedDrawer && (
        <section className="border-b border-[#E2E2E2] bg-[#F2F2F2]">
          <div className="mx-auto max-w-[1440px] px-6 py-6 lg:px-10">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold tracking-[0.12em] uppercase">
                Saved Custom Designs ({savedDesigns.length})
              </h2>
              <button
                type="button"
                onClick={() => setShowSavedDrawer(false)}
                className="cursor-pointer text-xs font-semibold underline"
              >
                Close
              </button>
            </div>
            {savedDesigns.length === 0 ? (
              <p className="mt-3 text-xs text-[#555555]">
                No saved designs yet. Customize a garment and click “Save Design”.
              </p>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {savedDesigns.map((d) => (
                  <div key={d.referenceId} className="border border-black/15 bg-white p-3">
                    {d.previewDataUrl && (
                      <img
                        src={d.previewDataUrl}
                        alt={`${d.productName} ${d.referenceId}`}
                        className="mb-2 aspect-[5/4] w-full bg-[#F2F2F2] object-contain"
                      />
                    )}
                    <div className="flex items-center justify-between font-mono text-[10px] text-[#666666]">
                      <span>{d.referenceId}</span>
                      <button
                        type="button"
                        onClick={() => setSavedDesigns(deleteSavedDesign(d.referenceId))}
                        className="cursor-pointer text-black hover:underline"
                        aria-label={`Delete ${d.referenceId}`}
                      >
                        Remove
                      </button>
                    </div>
                    <div className="mt-1 text-xs font-bold">{d.productName}</div>
                    <div className="text-[11px] text-[#555555]">
                      {d.fabricName} · {d.gsm} GSM · {d.bodyColorName}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Three-Panel Desktop Studio Workspace */}
      <section className="mx-auto max-w-[1440px] px-6 py-8 lg:px-10">
        <div className="grid items-start gap-6 lg:grid-cols-12">
          {/* LEFT PANEL: Step-by-Step Configurator */}
          <div className="border border-[#E2E2E2] bg-white lg:col-span-4">
            {/* Step Tabs */}
            <div className="grid grid-cols-4 border-b border-[#E2E2E2] bg-[#F2F2F2]">
              {(
                [
                  ['product', '1. Item'],
                  ['fabric', '2. Fabric'],
                  ['colors', '3. Color'],
                  ['logo', '4. Logo'],
                ] as [LeftTab, string][]
              ).map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setLeftTab(tab)}
                  className={`cursor-pointer border-b-2 px-2 py-3 text-[11px] font-semibold tracking-[0.06em] uppercase transition-colors ${
                    leftTab === tab
                      ? 'border-black bg-white text-black'
                      : 'border-transparent text-[#555555] hover:text-black'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="max-h-[640px] overflow-y-auto p-5">
              {/* Step 1 & 2: Category & Product */}
              {leftTab === 'product' && (
                <div className="space-y-6">
                  <div>
                    <div className="text-[11px] font-bold tracking-[0.12em] text-[#555555] uppercase">
                      Step 1 · Select Product Category
                    </div>
                    <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                      {CATEGORIES.map((c) => (
                        <button
                          key={c.slug}
                          type="button"
                          onClick={() => handleSelectCategory(c.slug)}
                          className={`cursor-pointer border px-3 py-2 text-left text-xs font-medium transition-colors ${
                            categorySlug === c.slug
                              ? 'border-black bg-black text-white'
                              : 'border-[#E2E2E2] bg-white text-[#222222] hover:border-black'
                          }`}
                        >
                          <span className="mr-1.5 font-mono text-[10px] opacity-65">
                            {c.number}
                          </span>
                          {c.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold tracking-[0.12em] text-[#555555] uppercase">
                      Step 2 · Select Product Mockup
                    </div>
                    <div className="mt-2.5 space-y-2">
                      {categoryProducts.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleSelectProduct(p.id)}
                          className={`flex w-full cursor-pointer items-start justify-between gap-3 border p-3 text-left transition-colors ${
                            activeProduct.id === p.id
                              ? 'border-black bg-[#F2F2F2]'
                              : 'border-[#E2E2E2] bg-white hover:border-black/60'
                          }`}
                        >
                          <div>
                            <div className="text-sm font-semibold text-black">{p.name}</div>
                            <div className="mt-0.5 text-[11px] text-[#555555]">{p.notes}</div>
                          </div>
                          {activeProduct.id === p.id && <Check className="mt-0.5 h-4 w-4 shrink-0" />}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Step 3: Fabric Library & GSM */}
              {leftTab === 'fabric' && (
                <div className="space-y-5">
                  <div>
                    <div className="text-[11px] font-bold tracking-[0.12em] text-[#555555] uppercase">
                      Step 3 · {activeCategory.name} Fabric Library
                    </div>
                    <p className="mt-1 text-[11px] text-[#666666]">
                      Selecting a fabric updates the weave texture overlay on the live mockup.
                    </p>

                    <div className="mt-3 space-y-2">
                      {categoryFabrics.map((fab) => {
                        const selected = fab.id === activeFabric.id;
                        return (
                          <button
                            key={fab.id}
                            type="button"
                            onClick={() => {
                              setFabricId(fab.id);
                              setGsm(fab.defaultGsm);
                            }}
                            className={`flex w-full cursor-pointer items-center gap-3 border p-3 text-left transition-colors ${
                              selected
                                ? 'border-black bg-[#F2F2F2]'
                                : 'border-[#E2E2E2] bg-white hover:border-black/60'
                            }`}
                          >
                            <div
                              className="h-11 w-11 shrink-0 border border-black/20"
                              style={{
                                backgroundColor: bodyColorHex,
                                backgroundImage: getWeaveCssBackground(
                                  fab.weaveType,
                                  fab.textureImageDataUrl,
                                ),
                                backgroundSize: fab.textureImageDataUrl ? 'cover' : '8px 8px',
                              }}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-black">{fab.name}</div>
                              <div className="truncate text-[11px] text-[#555555]">
                                {fab.composition}
                              </div>
                              <div className="text-[10px] text-[#777777]">
                                {fab.stretchProperties}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* GSM Selector */}
                  <div className="border-t border-[#E2E2E2] pt-4">
                    <div className="text-[11px] font-bold tracking-[0.12em] text-[#555555] uppercase">
                      Select GSM Weight
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {activeFabric.gsmOptions.map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setGsm(g)}
                          className={`cursor-pointer border px-3.5 py-2 font-mono text-xs tabular-nums transition-colors ${
                            gsm === g
                              ? 'border-black bg-black font-semibold text-white'
                              : 'border-[#E2E2E2] bg-white text-[#222222] hover:border-black'
                          }`}
                        >
                          {g} GSM
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Step 4: Color Customization */}
              {leftTab === 'colors' && (
                <div className="space-y-5">
                  <div>
                    <div className="text-[11px] font-bold tracking-[0.12em] text-[#555555] uppercase">
                      Step 4 · Garment Color Target
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setCustomColorTarget('body')}
                        className={`cursor-pointer border px-3 py-2 text-xs font-semibold ${
                          customColorTarget === 'body'
                            ? 'border-black bg-black text-white'
                            : 'border-[#E2E2E2] text-[#333333]'
                        }`}
                      >
                        Primary Body
                      </button>
                      <button
                        type="button"
                        onClick={() => setCustomColorTarget('accent')}
                        className={`cursor-pointer border px-3 py-2 text-xs font-semibold ${
                          customColorTarget === 'accent'
                            ? 'border-black bg-black text-white'
                            : 'border-[#E2E2E2] text-[#333333]'
                        }`}
                      >
                        Panels / Trim
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold text-[#555555] uppercase">
                      Palette Swatches
                    </div>
                    <div className="mt-2.5 grid grid-cols-3 gap-2">
                      {studioConfig.colors.map((sw) => {
                        const activeHex =
                          customColorTarget === 'body' ? bodyColorHex : accentColorHex;
                        const selected = activeHex.toLowerCase() === sw.hex.toLowerCase();
                        return (
                          <button
                            key={sw.id}
                            type="button"
                            onClick={() =>
                              customColorTarget === 'body'
                                ? setBodyColorHex(sw.hex)
                                : setAccentColorHex(sw.hex)
                            }
                            className={`flex cursor-pointer items-center gap-2 border p-2 text-left text-xs ${
                              selected
                                ? 'border-black bg-[#F2F2F2] font-bold'
                                : 'border-[#E2E2E2] hover:border-black/60'
                            }`}
                          >
                            <span
                              className="inline-block h-4 w-4 shrink-0 border border-black/25"
                              style={{ backgroundColor: sw.hex }}
                            />
                            <span className="truncate">{sw.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Custom HEX Color */}
                  <div className="border-t border-[#E2E2E2] pt-4">
                    <label
                      htmlFor="custom-hex-picker"
                      className="block text-[11px] font-semibold text-[#555555] uppercase"
                    >
                      Custom HEX Color ({customColorTarget === 'body' ? 'Body' : 'Accent'})
                    </label>
                    <div className="mt-2 flex items-center gap-2.5">
                      <input
                        id="custom-hex-picker"
                        type="color"
                        value={customColorTarget === 'body' ? bodyColorHex : accentColorHex}
                        onChange={(e) =>
                          customColorTarget === 'body'
                            ? setBodyColorHex(e.target.value)
                            : setAccentColorHex(e.target.value)
                        }
                        className="h-10 w-14 cursor-pointer border border-black/25 bg-white p-0.5"
                      />
                      <input
                        type="text"
                        value={customColorTarget === 'body' ? bodyColorHex : accentColorHex}
                        onChange={(e) => {
                          const v = e.target.value;
                          if (/^#[0-9A-Fa-f]{0,6}$/.test(v)) {
                            if (customColorTarget === 'body') setBodyColorHex(v);
                            else setAccentColorHex(v);
                          }
                        }}
                        className="h-10 flex-1 border border-black/25 px-3 font-mono text-xs uppercase focus:border-black focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Step 5: Logo Upload & Placement */}
              {leftTab === 'logo' && (
                <div className="space-y-5">
                  <div>
                    <div className="text-[11px] font-bold tracking-[0.12em] text-[#555555] uppercase">
                      Step 5 · Logo Upload (PNG / JPG / Safe SVG)
                    </div>
                    <label className="mt-2.5 flex cursor-pointer items-center justify-center gap-2 border border-dashed border-black/35 bg-[#F8F8F8] px-4 py-5 text-xs font-medium text-black hover:border-black hover:bg-[#F2F2F2]">
                      <Upload className="h-4 w-4" />
                      <span>{logo ? 'Replace Uploaded Logo' : 'Upload Brand Logo'}</span>
                      <input
                        type="file"
                        accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
                        onChange={handleLogoUpload}
                        className="sr-only"
                      />
                    </label>
                    {uploadError && (
                      <p className="mt-2 text-xs text-red-700">{uploadError}</p>
                    )}
                    {logo && (
                      <div className="mt-2 flex items-center justify-between border border-[#E2E2E2] bg-[#F8F8F8] px-3 py-2 text-xs">
                        <span className="truncate font-medium">{logo.name}</span>
                        <button
                          type="button"
                          onClick={() => setLogo(null)}
                          className="inline-flex cursor-pointer items-center gap-1 text-black hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Placement Presets */}
                  <div className="border-t border-[#E2E2E2] pt-4">
                    <div className="text-[11px] font-semibold text-[#555555] uppercase">
                      Placement Options
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      {LOGO_PLACEMENT_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          disabled={!logo}
                          onClick={() => handlePlacementChange(preset.id)}
                          className={`cursor-pointer border px-2.5 py-2 text-left text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                            logo?.placementId === preset.id
                              ? 'border-black bg-black font-semibold text-white'
                              : 'border-[#E2E2E2] bg-white text-[#222222] hover:border-black'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Resize / Rotate / Position */}
                  {logo && (
                    <div className="space-y-3 border-t border-[#E2E2E2] pt-4 text-xs">
                      <label className="block">
                        <span className="flex justify-between font-medium">
                          <span>Logo Size</span>
                          <span className="font-mono tabular-nums">
                            {Math.round(logo.scale * 100)}%
                          </span>
                        </span>
                        <input
                          type="range"
                          min="0.25"
                          max="1.6"
                          step="0.05"
                          value={logo.scale}
                          onChange={(e) => setLogo({ ...logo, scale: Number(e.target.value) })}
                          className="mt-1 w-full accent-black"
                        />
                      </label>
                      <label className="block">
                        <span className="flex justify-between font-medium">
                          <span className="inline-flex items-center gap-1">
                            <RotateCw className="h-3 w-3" /> Rotation
                          </span>
                          <span className="font-mono tabular-nums">{logo.rotation}°</span>
                        </span>
                        <input
                          type="range"
                          min="-180"
                          max="180"
                          step="5"
                          value={logo.rotation}
                          onChange={(e) => setLogo({ ...logo, rotation: Number(e.target.value) })}
                          className="mt-1 w-full accent-black"
                        />
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        <label className="block">
                          <span className="flex justify-between">
                            <span>X Pos</span>
                            <span className="font-mono">{logo.x}%</span>
                          </span>
                          <input
                            type="range"
                            min="15"
                            max="85"
                            value={logo.x}
                            onChange={(e) =>
                              setLogo({
                                ...logo,
                                placementId: 'custom',
                                x: Number(e.target.value),
                              })
                            }
                            className="mt-1 w-full accent-black"
                          />
                        </label>
                        <label className="block">
                          <span className="flex justify-between">
                            <span>Y Pos</span>
                            <span className="font-mono">{logo.y}%</span>
                          </span>
                          <input
                            type="range"
                            min="12"
                            max="85"
                            value={logo.y}
                            onChange={(e) =>
                              setLogo({
                                ...logo,
                                placementId: 'custom',
                                y: Number(e.target.value),
                              })
                            }
                            className="mt-1 w-full accent-black"
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  {/* Branding Method */}
                  <div className="border-t border-[#E2E2E2] pt-4">
                    <div className="text-[11px] font-semibold text-[#555555] uppercase">
                      Branding Method (Visual Preview)
                    </div>
                    <div className="mt-2 space-y-1.5">
                      {studioConfig.brandingMethods.map((m) => {
                        const selected = (logo?.brandingMethodId ?? 'embroidery') === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() =>
                              logo && setLogo({ ...logo, brandingMethodId: m.id as BrandingMethodId })
                            }
                            className={`w-full cursor-pointer border px-3 py-2 text-left text-xs ${
                              selected
                                ? 'border-black bg-[#F2F2F2] font-semibold text-black'
                                : 'border-[#E2E2E2] text-[#333333] hover:border-black/60'
                            }`}
                          >
                            <div>{m.name}</div>
                            <div className="text-[10px] font-normal text-[#666666]">
                              {m.previewNote}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-2 text-[10px] text-[#777777]">
                      Note: Placement and branding styles are visual customization previews, not guaranteed final production output.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* CENTER PANEL: Live Garment Mockup & 360° Viewer */}
          <div className="lg:col-span-5">
            <div className="border border-[#E2E2E2] bg-white">
              {/* View Switcher Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E2E2] bg-[#F2F2F2] px-3 py-2">
                <div className="flex flex-wrap gap-1">
                  {(['front', 'back', 'left', 'right', '360'] as CenterView[]).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setCenterView(v)}
                      className={`cursor-pointer border px-3 py-1.5 text-[11px] font-semibold tracking-[0.08em] uppercase ${
                        centerView === v
                          ? 'border-black bg-black text-white'
                          : 'border-transparent bg-transparent text-[#444444] hover:border-black/30 hover:text-black'
                      }`}
                    >
                      {v === '360' ? '360° View' : v}
                    </button>
                  ))}
                </div>
                <span className="font-mono text-[10px] text-[#666666] tabular-nums">
                  {referenceId}
                </span>
              </div>

              {centerView === '360' ? (
                <ProductViewer360
                  productName={activeProduct.name}
                  asset={linkedAsset}
                  fallbackAlt={activeProduct.name}
                  onOpenAssetManager={() => onNavigate({ view: 'admin' })}
                  renderStandardView={(a) => (
                    <GarmentMockupCanvas
                      product={activeProduct}
                      fabric={activeFabric}
                      bodyColorHex={bodyColorHex}
                      accentColorHex={accentColorHex}
                      angle={a}
                      logo={logo}
                    />
                  )}
                />
              ) : (
                <GarmentMockupCanvas
                  product={activeProduct}
                  fabric={activeFabric}
                  bodyColorHex={bodyColorHex}
                  accentColorHex={accentColorHex}
                  angle={centerView}
                  logo={logo}
                  svgRef={svgRef}
                  onUpdateLogoPosition={
                    logo
                      ? (x, y) => setLogo({ ...logo, placementId: 'custom', x, y })
                      : undefined
                  }
                />
              )}

              <div className="border-t border-[#E2E2E2] bg-white px-4 py-2.5 text-[11px] text-[#555555]">
                {logo && centerView !== '360'
                  ? 'Drag your uploaded logo directly on the garment to fine-tune placement.'
                  : 'Original garment color and selected fabric weave texture update live.'}
              </div>
            </div>
          </div>

          {/* RIGHT PANEL: Summary & Actions */}
          <div className="space-y-4 lg:col-span-3">
            <div className="border border-black bg-white p-5">
              <div className="flex items-center justify-between border-b border-black pb-3">
                <h2 className="font-display text-xs font-bold tracking-[0.14em] uppercase">
                  Design Summary
                </h2>
                <span className="font-mono text-[11px] font-medium text-[#555555] tabular-nums">
                  {referenceId}
                </span>
              </div>

              <dl className="mt-4 divide-y divide-[#EEEEEE] text-xs">
                <div className="flex justify-between gap-2 py-2">
                  <dt className="text-[#666666]">Category</dt>
                  <dd className="text-right font-semibold">{activeCategory.name}</dd>
                </div>
                <div className="flex justify-between gap-2 py-2">
                  <dt className="text-[#666666]">Product</dt>
                  <dd className="text-right font-semibold">{activeProduct.name}</dd>
                </div>
                <div className="flex justify-between gap-2 py-2">
                  <dt className="text-[#666666]">Fabric</dt>
                  <dd className="text-right font-semibold">{activeFabric.name}</dd>
                </div>
                <div className="flex justify-between gap-2 py-2">
                  <dt className="text-[#666666]">GSM</dt>
                  <dd className="text-right font-mono font-semibold tabular-nums">{gsm} GSM</dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-2">
                  <dt className="text-[#666666]">Body Color</dt>
                  <dd className="flex items-center gap-1.5 font-medium">
                    <span
                      className="inline-block h-3.5 w-3.5 border border-black/25"
                      style={{ backgroundColor: bodyColorHex }}
                    />
                    {bodyColorName}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-2">
                  <dt className="text-[#666666]">Trim / Panel</dt>
                  <dd className="flex items-center gap-1.5 font-medium">
                    <span
                      className="inline-block h-3.5 w-3.5 border border-black/25"
                      style={{ backgroundColor: accentColorHex }}
                    />
                    {accentColorName}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 py-2">
                  <dt className="text-[#666666]">Logo</dt>
                  <dd className="max-w-[140px] truncate text-right font-medium">
                    {logo ? logo.name : 'None'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 py-2">
                  <dt className="text-[#666666]">Placement</dt>
                  <dd className="text-right font-medium">{placementLabel}</dd>
                </div>
                <div className="flex justify-between gap-2 py-2">
                  <dt className="text-[#666666]">Method</dt>
                  <dd className="text-right font-medium">
                    {logo ? brandingMethod?.name : '—'}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 space-y-2">
                <button
                  type="button"
                  onClick={handleOpenQuoteModal}
                  className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 bg-black text-xs font-semibold tracking-[0.12em] text-white uppercase hover:bg-[#333333]"
                >
                  <Send className="h-3.5 w-3.5" />
                  Request a Quote
                </button>
                <button
                  type="button"
                  onClick={handleSaveDesign}
                  className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 border border-black text-xs font-semibold tracking-[0.1em] text-black uppercase hover:bg-[#F2F2F2]"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  Save Design
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadPreview}
                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 border border-black/25 text-[11px] font-semibold uppercase hover:border-black"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Preview PNG
                  </button>
                  <button
                    type="button"
                    onClick={handleShareDesign}
                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 border border-black/25 text-[11px] font-semibold uppercase hover:border-black"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Share
                  </button>
                </div>
                <a
                  href={whatsappInquiryUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 w-full items-center justify-center gap-2 border border-black/25 bg-[#F2F2F2] text-xs font-semibold tracking-[0.1em] text-black uppercase hover:border-black"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp Inquiry
                </a>
              </div>
            </div>

            <div className="border border-[#E2E2E2] bg-[#F8F8F8] p-4 text-[11px] leading-relaxed text-[#555555]">
              Visual previews illustrate selected colorways, fabric weave direction, and branding placement before sample development. Final production specs are confirmed in your quotation.
            </div>
          </div>
        </div>

        {/* Official Contact Strip */}
        <div className="mt-10 border-t border-[#E2E2E2] pt-6">
          <OfficialContactBar contact={contact} compact />
        </div>
      </section>

      {/* Studio Quotation Request Modal (All 15 Requested Fields) */}
      {quoteModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Request a Custom Manufacturing Quotation"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto border border-black bg-white p-6 sm:p-8">
            <div className="flex items-start justify-between border-b border-black pb-4">
              <div>
                <div className="font-mono text-[11px] text-[#666666]">
                  DESIGN REFERENCE · {referenceId}
                </div>
                <h2 className="font-display mt-1 text-xl font-bold uppercase">
                  Request a Manufacturing Quotation
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setQuoteModalOpen(false)}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-black/20 hover:border-black"
                aria-label="Close quotation form"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {submittedQuote ? (
              <div className="mt-6 space-y-4">
                <div className="border border-black bg-[#F2F2F2] p-5">
                  <div className="text-xs font-bold uppercase">
                    Quotation Prepared · {submittedQuote.id}
                  </div>
                  <p className="mt-1 text-xs text-[#444444]">
                    Your design preview and full specification summary are saved locally. Send directly via WhatsApp or Email below.
                  </p>
                  <pre className="mt-3 whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-black">
                    {buildSummaryText()}
                    {`\nCustomer: ${submittedQuote.customerName} (${submittedQuote.companyName})\nEmail: ${submittedQuote.email}\nWhatsApp: ${submittedQuote.whatsappNumber}\nQuantity: ${submittedQuote.quantity}\nSize Breakdown: ${submittedQuote.sizeBreakdown}\nDestination: ${submittedQuote.destinationCountry}`}
                  </pre>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(buildSummaryText());
                      onToast('Copied RFQ summary.');
                    }}
                    className="inline-flex h-11 cursor-pointer items-center gap-2 bg-black px-5 text-xs font-semibold text-white uppercase"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy Summary
                  </button>
                  <a
                    href={`${OFFICIAL_CONTACT.whatsappLink}?text=${encodeURIComponent(
                      `${buildSummaryText()}\nQty: ${submittedQuote.quantity}\nSizes: ${submittedQuote.sizeBreakdown}\nCountry: ${submittedQuote.destinationCountry}`,
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-11 items-center gap-2 border border-black px-5 text-xs font-semibold uppercase"
                  >
                    Send on WhatsApp
                  </a>
                  <a
                    href={`mailto:${OFFICIAL_CONTACT.emailAddress}?subject=${encodeURIComponent(
                      `Design Studio RFQ ${submittedQuote.designRefId} — ${submittedQuote.productName}`,
                    )}&body=${encodeURIComponent(
                      `${buildSummaryText()}\nCustomer: ${submittedQuote.customerName}\nCompany: ${submittedQuote.companyName}\nQty: ${submittedQuote.quantity}\nSize Breakdown: ${submittedQuote.sizeBreakdown}\nCountry: ${submittedQuote.destinationCountry}\nNotes: ${submittedQuote.additionalRequirements}`,
                    )}`}
                    className="inline-flex h-11 items-center gap-2 border border-black px-5 text-xs font-semibold uppercase"
                  >
                    Send via Email
                  </a>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitStudioQuote} className="mt-6 space-y-4">
                {quotePreviewUrl && (
                  <div className="flex items-center gap-4 border border-[#E2E2E2] bg-[#F8F8F8] p-3">
                    <img
                      src={quotePreviewUrl}
                      alt="Attached design preview"
                      className="h-24 w-20 border border-black/15 object-contain bg-white"
                    />
                    <div className="text-xs">
                      <div className="font-bold uppercase">Attached Customization Preview</div>
                      <div className="mt-0.5 text-[#555555]">
                        {activeProduct.name} · {activeFabric.name} ({gsm} GSM) · {bodyColorName}
                      </div>
                      <div className="text-[#555555]">
                        Logo: {logo ? `${logo.name} (${placementLabel} / ${brandingMethod?.name})` : 'None'}
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <input required placeholder="Customer Name *" value={qName} onChange={(e) => setQName(e.target.value)} className="h-10 border border-black/25 px-3 text-xs focus:border-black focus:outline-none" />
                  <input required placeholder="Company Name *" value={qCompany} onChange={(e) => setQCompany(e.target.value)} className="h-10 border border-black/25 px-3 text-xs focus:border-black focus:outline-none" />
                  <input required type="email" placeholder="Email Address *" value={qEmail} onChange={(e) => setQEmail(e.target.value)} className="h-10 border border-black/25 px-3 text-xs focus:border-black focus:outline-none" />
                  <input required placeholder="WhatsApp Number *" value={qWhatsapp} onChange={(e) => setQWhatsapp(e.target.value)} className="h-10 border border-black/25 px-3 text-xs focus:border-black focus:outline-none" />
                  <input readOnly value={`${activeCategory.name} — ${activeProduct.name}`} className="h-10 border border-[#E2E2E2] bg-[#F2F2F2] px-3 text-xs text-[#333333]" />
                  <input readOnly value={`${activeFabric.name} (${gsm} GSM) · ${bodyColorName}`} className="h-10 border border-[#E2E2E2] bg-[#F2F2F2] px-3 text-xs text-[#333333]" />
                  <input required placeholder="Quantity * (e.g., 300 pcs)" value={qQuantity} onChange={(e) => setQQuantity(e.target.value)} className="h-10 border border-black/25 px-3 text-xs focus:border-black focus:outline-none" />
                  <input required placeholder="Size Breakdown * (e.g., S-XL ratio)" value={qSizes} onChange={(e) => setQSizes(e.target.value)} className="h-10 border border-black/25 px-3 text-xs focus:border-black focus:outline-none" />
                  <input required placeholder="Destination Country *" value={qCountry} onChange={(e) => setQCountry(e.target.value)} className="h-10 border border-black/25 px-3 text-xs sm:col-span-2 focus:border-black focus:outline-none" />
                </div>

                <textarea
                  rows={3}
                  placeholder="Additional requirements (labels, packaging, panel stitching, shipping preference)..."
                  value={qNotes}
                  onChange={(e) => setQNotes(e.target.value)}
                  className="w-full border border-black/25 p-3 text-xs focus:border-black focus:outline-none"
                />

                <div className="flex flex-wrap justify-end gap-2 border-t border-[#E2E2E2] pt-4">
                  <button
                    type="button"
                    onClick={() => setQuoteModalOpen(false)}
                    className="h-11 cursor-pointer border border-black/25 px-5 text-xs font-semibold uppercase"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-11 cursor-pointer bg-black px-6 text-xs font-semibold tracking-[0.12em] text-white uppercase hover:bg-[#333333]"
                  >
                    Submit Design Quotation
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
