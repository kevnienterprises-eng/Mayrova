import React, { lazy, Suspense, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Download,
  FileText,
  MessageCircle,
  RotateCw,
  Search,
  Send,
  Settings2,
  Share2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { GarmentMockupCanvas } from '../components/GarmentMockupCanvas';
import { OfficialContactBar } from '../components/OfficialContactBar';
import { CATEGORIES, OFFICIAL_CONTACT } from '../data/catalogData';

const LazyGarmentViewer3D = lazy(() =>
  import('../components/GarmentViewer3D').then((m) => ({ default: m.GarmentViewer3D })),
);
const LazyProductViewer360 = lazy(() =>
  import('../components/ProductViewer360').then((m) => ({ default: m.ProductViewer360 })),
);
import { LOGO_PLACEMENT_PRESETS } from '../data/studioData';
import {
  DEFAULT_GSM_PRESETS,
  PANEL_LABELS,
  STOCK_ARTWORKS,
  STUDIO_PATTERNS,
  STUDIO_SUBCATEGORIES,
  buildDefaultPanelColors,
  getPatternLabel,
} from '../data/studioLibrary';
import { AppRoute, CategorySlug, ContactConfig } from '../types/catalog';
import {
  BrandingMethodId,
  GarmentAngle,
  LogoPlacementId,
  PanelColors,
  PanelKey,
  PatternStyleId,
  SavedDesignRecord,
  StudioConfigState,
  StudioLogoState,
  StudioProductTemplate,
  StudioQuoteRecord,
  StudioStockArtwork,
  StudioSubCategory,
} from '../types/studio';
import {
  syncInquiryToServer,
  syncSavedDesignToServer,
  trackEvent,
} from '../utils/analytics';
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

interface DesignStudioPageProps {
  studioConfig: StudioConfigState;
  contact: ContactConfig;
  initialCategory?: CategorySlug;
  onNavigate: (route: AppRoute) => void;
  onToast: (message: string) => void;
}

type LeftTab = 'product' | 'fabric' | 'colors' | 'logo' | 'tech';
type CenterView = '3d' | GarmentAngle | '360';

export const DesignStudioPage: React.FC<DesignStudioPageProps> = ({
  studioConfig,
  contact,
  initialCategory = 'gym-fitness-wear',
  onNavigate,
  onToast,
}) => {
  const [categorySlug, setCategorySlug] = useState<CategorySlug>(initialCategory);
  const [leftTab, setLeftTab] = useState<LeftTab>('product');
  const [centerView, setCenterView] = useState<CenterView>('3d');
  const [referenceId, setReferenceId] = useState<string>(() => generateDesignReferenceId());
  const [subSearch, setSubSearch] = useState('');
  const [artworkFilter, setArtworkFilter] = useState<'all' | StudioStockArtwork['category']>('all');

  const categorySubCategories = useMemo(
    () => STUDIO_SUBCATEGORIES.filter((s) => s.categorySlug === categorySlug),
    [categorySlug],
  );

  const filteredSubCategories = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    if (!q) return categorySubCategories;
    return STUDIO_SUBCATEGORIES.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.constructionNote.toLowerCase().includes(q) ||
        s.categorySlug.replace(/-/g, ' ').includes(q),
    );
  }, [subSearch, categorySubCategories]);

  const [subCategoryId, setSubCategoryId] = useState<string>(
    () =>
      STUDIO_SUBCATEGORIES.find((s) => s.categorySlug === initialCategory)?.id ??
      STUDIO_SUBCATEGORIES[0].id,
  );

  const activeSubCategory: StudioSubCategory =
    STUDIO_SUBCATEGORIES.find((s) => s.id === subCategoryId) ??
    categorySubCategories[0] ??
    STUDIO_SUBCATEGORIES[0];

  const categoryProducts = useMemo(
    () => studioConfig.products.filter((p) => p.categorySlug === categorySlug),
    [studioConfig.products, categorySlug],
  );

  const [productId, setProductId] = useState<string>(() => {
    const initialList = studioConfig.products.filter((p) => p.categorySlug === initialCategory);
    return initialList[0]?.id ?? studioConfig.products[0]?.id ?? '';
  });

  const baseActiveProduct: StudioProductTemplate =
    categoryProducts.find((p) => p.id === productId) ??
    categoryProducts[0] ??
    studioConfig.products[0];

  // Overlay active sub-category silhouette onto template so 3D and 2D match all 88 styles
  const activeProduct: StudioProductTemplate = useMemo(
    () => ({
      ...baseActiveProduct,
      silhouette: activeSubCategory.silhouette,
    }),
    [baseActiveProduct, activeSubCategory.silhouette],
  );

  const categoryFabrics = useMemo(() => {
    const list = studioConfig.fabrics.filter((f) => f.suitableCategories.includes(categorySlug));
    return list.length ? list : studioConfig.fabrics;
  }, [studioConfig.fabrics, categorySlug]);

  const [fabricId, setFabricId] = useState<string>(
    activeSubCategory.defaultFabricId || baseActiveProduct?.defaultFabricId || categoryFabrics[0]?.id || '',
  );
  const activeFabric =
    studioConfig.fabrics.find((f) => f.id === fabricId) ?? categoryFabrics[0] ?? studioConfig.fabrics[0];

  const [gsm, setGsm] = useState<number>(activeSubCategory.defaultGsm ?? activeFabric?.defaultGsm ?? 220);
  const [patternId, setPatternId] = useState<PatternStyleId>(activeSubCategory.defaultPatternId ?? 'solid');

  const [panels, setPanels] = useState<PanelColors>(() =>
    buildDefaultPanelColors(
      activeSubCategory.defaultColors?.body ?? baseActiveProduct?.defaultColorHex ?? '#1C2B42',
      activeSubCategory.defaultColors?.sidePanels ?? baseActiveProduct?.defaultAccentHex ?? '#141414',
      activeSubCategory.defaultColors,
    ),
  );
  const [activePanel, setActivePanel] = useState<PanelKey>('body');

  const [logo, setLogo] = useState<StudioLogoState | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDraggingLogo, setIsDraggingLogo] = useState(false);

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
  const [generatingPdf, setGeneratingPdf] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);

  const bodyColorHex = panels.body;
  const accentColorHex = panels.sidePanels;

  const activeCategory = CATEGORIES.find((c) => c.slug === categorySlug) ?? CATEGORIES[0];
  const bodyColorName =
    studioConfig.colors.find((c) => c.hex.toLowerCase() === bodyColorHex.toLowerCase())?.name ??
    'Custom HEX';
  const accentColorName =
    studioConfig.colors.find((c) => c.hex.toLowerCase() === accentColorHex.toLowerCase())?.name ??
    'Custom HEX';
  const patternName = getPatternLabel(patternId);
  const placementLabel = logo
    ? LOGO_PLACEMENT_PRESETS.find((p) => p.id === logo.placementId)?.label ?? 'Custom'
    : 'None';
  const brandingMethod = studioConfig.brandingMethods.find(
    (m) => m.id === (logo?.brandingMethodId ?? 'embroidery'),
  );
  const gsmPresets = studioConfig.gsmPresets ?? DEFAULT_GSM_PRESETS;
  const allStockArtworks = useMemo(
    () => [...(studioConfig.customArtworks ?? []), ...STOCK_ARTWORKS],
    [studioConfig.customArtworks],
  );
  const visibleArtworks = useMemo(
    () =>
      artworkFilter === 'all'
        ? allStockArtworks
        : allStockArtworks.filter((a) => a.category === artworkFilter),
    [allStockArtworks, artworkFilter],
  );

  const applySubCategory = (sub: StudioSubCategory) => {
    setCategorySlug(sub.categorySlug);
    setSubCategoryId(sub.id);
    const matchingProd =
      studioConfig.products.find(
        (p) => p.categorySlug === sub.categorySlug && p.silhouette === sub.silhouette,
      ) ?? studioConfig.products.find((p) => p.categorySlug === sub.categorySlug);
    if (matchingProd) setProductId(matchingProd.id);

    const nextFab = studioConfig.fabrics.find((f) => f.id === sub.defaultFabricId);
    if (nextFab) setFabricId(nextFab.id);
    setGsm(sub.defaultGsm);
    setPatternId(sub.defaultPatternId ?? 'solid');

    const baseBody =
      sub.defaultColors?.body ?? matchingProd?.defaultColorHex ?? '#1C2B42';
    const baseAccent =
      sub.defaultColors?.sidePanels ?? matchingProd?.defaultAccentHex ?? '#141414';
    setPanels(buildDefaultPanelColors(baseBody, baseAccent, sub.defaultColors));
    setReferenceId(generateDesignReferenceId());
    trackEvent('studio_product_select', { label: sub.name, meta: sub.categorySlug, inStudio: true });
  };

  const handleSelectCategory = (slug: CategorySlug) => {
    setCategorySlug(slug);
    setSubSearch('');
    const firstSub = STUDIO_SUBCATEGORIES.find((s) => s.categorySlug === slug);
    if (firstSub) {
      applySubCategory(firstSub);
      return;
    }
    const nextProducts = studioConfig.products.filter((p) => p.categorySlug === slug);
    const firstProd = nextProducts[0] ?? studioConfig.products[0];
    if (firstProd) {
      setProductId(firstProd.id);
      setPanels(buildDefaultPanelColors(firstProd.defaultColorHex, firstProd.defaultAccentHex));
      const nextFab = studioConfig.fabrics.find((f) => f.id === firstProd.defaultFabricId);
      if (nextFab) {
        setFabricId(nextFab.id);
        setGsm(nextFab.defaultGsm);
      }
    }
    setReferenceId(generateDesignReferenceId());
  };

  const handleSelectProductTemplate = (id: string) => {
    setProductId(id);
    const p = studioConfig.products.find((item) => item.id === id);
    if (p) {
      trackEvent('studio_product_select', { label: p.name, inStudio: true });
      setPanels(buildDefaultPanelColors(p.defaultColorHex, p.defaultAccentHex));
      const f = studioConfig.fabrics.find((fab) => fab.id === p.defaultFabricId);
      if (f) {
        setFabricId(f.id);
        setGsm(f.defaultGsm);
      }
    }
    setReferenceId(generateDesignReferenceId());
  };

  const updatePanelColor = (hex: string, colorName?: string) => {
    setPanels((prev) => ({ ...prev, [activePanel]: hex }));
    if (colorName) {
      trackEvent('studio_color_select', {
        label: colorName,
        meta: `${activePanel}:${hex}`,
        inStudio: true,
      });
    }
  };

  const handleLogoFile = async (file: File) => {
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
      onToast(`Applied artwork "${validated.name}".`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Invalid logo file.');
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await handleLogoFile(file);
  };

  const handleApplyStockArtwork = (art: StudioStockArtwork) => {
    const defaultPreset = logo
      ? LOGO_PLACEMENT_PRESETS.find((p) => p.id === logo.placementId) ?? LOGO_PLACEMENT_PRESETS[0]
      : LOGO_PLACEMENT_PRESETS[2] ?? LOGO_PLACEMENT_PRESETS[0];
    setLogo({
      name: art.name,
      dataUrl: art.svgDataUrl,
      mimeType: art.svgDataUrl.startsWith('data:image/svg') ? 'image/svg+xml' : 'image/png',
      placementId: logo?.placementId ?? defaultPreset.id,
      angle: logo?.angle ?? defaultPreset.angle,
      x: logo?.x ?? defaultPreset.x,
      y: logo?.y ?? defaultPreset.y,
      scale: logo?.scale ?? defaultPreset.scale,
      rotation: logo?.rotation ?? 0,
      brandingMethodId: logo?.brandingMethodId ?? 'sublimation',
    });
    onToast(`Applied stock artwork "${art.name}".`);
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
    if (centerView !== '3d') {
      setCenterView(preset.angle);
    }
  };

  const buildPreviewDataUrl = async (): Promise<string> => {
    const angleForExport: GarmentAngle =
      centerView === '360' || centerView === '3d' ? 'front' : centerView;
    return exportDesignPreviewPng({
      referenceId,
      productName: activeSubCategory.name,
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
      subCategoryName: activeSubCategory.name,
      productId: activeProduct.id,
      productName: activeProduct.name,
      fabricId: activeFabric.id,
      fabricName: activeFabric.name,
      fabricComposition: activeFabric.composition,
      gsm,
      patternId,
      patternName,
      bodyColorName,
      bodyColorHex,
      accentColorName,
      accentColorHex,
      panels,
      logoPlacementLabel: placementLabel,
      brandingMethodName: logo ? brandingMethod?.name ?? 'Embroidery' : 'None',
      logoFileName: logo?.name,
      previewDataUrl,
    };
    const next = saveDesignRecord(record);
    setSavedDesigns(next);
    syncSavedDesignToServer(record);
    trackEvent('studio_design_created', {
      label: activeSubCategory.name,
      meta: `${record.fabricName} · ${gsm} GSM · ${patternName}`,
      inStudio: true,
    });
    onToast(`Design ${referenceId} saved with Tech Pack specs.`);
  };

  const handleDownloadTechPack = async () => {
    setGeneratingPdf(true);
    try {
      const { downloadTechPackPdf } = await import('../utils/techPackPdf');
      await downloadTechPackPdf({
        referenceId,
        categoryName: activeCategory.name,
        subCategoryName: activeSubCategory.name,
        productName: activeProduct.name,
        silhouette: activeSubCategory.silhouette,
        fabricName: activeFabric.name,
        fabricComposition: activeFabric.composition,
        fabricStretch: activeFabric.stretchProperties,
        gsm,
        patternId,
        patternName,
        panels,
        moq: activeSubCategory.moq,
        constructionNote: activeSubCategory.constructionNote,
        logo,
        logoFileName: logo?.name,
        logoPlacementLabel: placementLabel,
        brandingMethodName: logo ? brandingMethod?.name ?? 'Embroidery' : 'None',
      });
      onToast(`Downloaded Mayrova-TechPack-${referenceId}.pdf`);
    } catch {
      onToast('Could not generate Tech Pack PDF.');
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handleDownloadPreview = async () => {
    onToast('Rendering design preview PNG...');
    const dataUrl = await buildPreviewDataUrl();
    if (!dataUrl) {
      onToast('Switch to Front/Back/Side view to export high-res garment PNG.');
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
      `MAYROVA 3D DESIGN STUDIO — ${referenceId}`,
      `Category: ${activeCategory.name}`,
      `Sub-Category: ${activeSubCategory.name}`,
      `Silhouette: ${activeProduct.name}`,
      `Fabric: ${activeFabric.name} (${activeFabric.composition})`,
      `Custom Weight: ${gsm} GSM`,
      `Pattern: ${patternName}`,
      `Panels: Body ${panels.body} | Sleeves ${panels.sleeves} | Collar ${panels.collar} | Side ${panels.sidePanels} | Waistband ${panels.waistband} | Piping ${panels.piping} | Stitching ${panels.stitching}`,
      `Artwork: ${logo ? logo.name : 'None'}`,
      `Placement: ${placementLabel}`,
      `Method: ${logo ? brandingMethod?.name : 'N/A'}`,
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
      productName: activeSubCategory.name,
      selectedFabric: `${activeFabric.name} (${activeFabric.composition})`,
      gsm: `${gsm} GSM`,
      color: `${bodyColorName} (${bodyColorHex}) / Pattern: ${patternName} / Side: ${accentColorHex}`,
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

  const linkedAsset = studioConfig.productAssets[baseActiveProduct?.id ?? ''];

  return (
    <div className="view-enter bg-white text-black">
      {/* Studio Header */}
      <section className="border-b border-[#E2E2E2] bg-black text-white">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-4 px-6 py-7 sm:flex-row sm:items-end lg:px-10">
          <div>
            <div className="text-[11px] font-medium tracking-[0.18em] text-neutral-400 uppercase">
              Mayrova Industries · Interactive 3D Apparel Configurator
            </div>
            <h1 className="font-display mt-1.5 text-2xl font-bold tracking-[-0.02em] uppercase sm:text-3xl">
              Custom Design Studio
            </h1>
            <p className="mt-1 text-xs tracking-[0.12em] text-neutral-300 uppercase">
              {STUDIO_SUBCATEGORIES.length} Sub-Categories · Multi-Panel 3D · Custom GSM · Tech Pack PDF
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
              onClick={() => onNavigate({ view: 'admin', section: 'assets' })}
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
                        alt={`${d.subCategoryName || d.productName} ${d.referenceId}`}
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
                    <div className="mt-1 text-xs font-bold">{d.subCategoryName || d.productName}</div>
                    <div className="text-[11px] text-[#555555]">
                      {d.fabricName} · {d.gsm} GSM · {d.patternName || 'Solid'}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void import('../utils/techPackPdf').then(({ downloadSavedDesignTechPack }) =>
                          downloadSavedDesignTechPack(d),
                        );
                      }}
                      className="mt-2 inline-flex h-8 w-full cursor-pointer items-center justify-center gap-1 border border-black text-[10px] font-semibold uppercase hover:bg-black hover:text-white"
                    >
                      <FileText className="h-3 w-3" />
                      Download Tech Pack PDF
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Three-Panel Desktop Studio Workspace */}
      <section className="mx-auto max-w-[1440px] px-6 py-7 lg:px-10">
        <div className="grid items-start gap-6 lg:grid-cols-12">
          {/* LEFT PANEL: 5-Tab Configurator */}
          <div className="border border-[#E2E2E2] bg-white lg:col-span-4">
            <div className="grid grid-cols-5 border-b border-[#E2E2E2] bg-[#F2F2F2]">
              {(
                [
                  ['product', '1. Item'],
                  ['fabric', '2. Fabric'],
                  ['colors', '3. Color'],
                  ['logo', '4. Art'],
                  ['tech', '5. Tech'],
                ] as [LeftTab, string][]
              ).map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setLeftTab(tab)}
                  className={`cursor-pointer border-b-2 px-1 py-3 text-[10px] font-semibold tracking-[0.04em] uppercase transition-colors ${
                    leftTab === tab
                      ? 'border-black bg-white text-black'
                      : 'border-transparent text-[#555555] hover:text-black'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="max-h-[680px] overflow-y-auto p-5">
              {/* TAB 1: Division + 88 Sub-Categories */}
              {leftTab === 'product' && (
                <div className="space-y-5">
                  <div>
                    <div className="text-[11px] font-bold tracking-[0.12em] text-[#555555] uppercase">
                      Division ({CATEGORIES.length} Core Categories)
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      {CATEGORIES.map((c) => (
                        <button
                          key={c.slug}
                          type="button"
                          onClick={() => handleSelectCategory(c.slug)}
                          className={`cursor-pointer border px-2.5 py-2 text-left text-[11px] font-medium transition-colors ${
                            categorySlug === c.slug
                              ? 'border-black bg-black text-white'
                              : 'border-[#E2E2E2] bg-white text-[#222222] hover:border-black'
                          }`}
                        >
                          <span className="mr-1 font-mono text-[10px] opacity-65">{c.number}</span>
                          {c.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Search across all 88 sub-categories */}
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-bold tracking-[0.12em] text-[#555555] uppercase">
                      <span>Sub-Categories ({filteredSubCategories.length})</span>
                      {subSearch && (
                        <button
                          type="button"
                          onClick={() => setSubSearch('')}
                          className="cursor-pointer font-normal underline"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="relative mt-2">
                      <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#777777]" />
                      <input
                        type="text"
                        value={subSearch}
                        onChange={(e) => setSubSearch(e.target.value)}
                        placeholder={`Search all ${STUDIO_SUBCATEGORIES.length} garments (e.g., rash guard, leggings)...`}
                        className="h-9 w-full border border-black/20 bg-[#FAFAFA] pr-3 pl-8 text-xs focus:border-black focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div className="mt-2.5 max-h-[280px] space-y-1.5 overflow-y-auto pr-1">
                      {filteredSubCategories.map((sub) => {
                        const selected = sub.id === activeSubCategory.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => applySubCategory(sub)}
                            className={`flex w-full cursor-pointer items-start justify-between gap-2 border p-2.5 text-left transition-colors ${
                              selected
                                ? 'border-black bg-[#F2F2F2]'
                                : 'border-[#E2E2E2] bg-white hover:border-black/60'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="truncate text-xs font-semibold text-black">
                                {sub.name}
                              </div>
                              <div className="mt-0.5 text-[10px] text-[#666666]">
                                {sub.recommendedGsmRange[0]}–{sub.recommendedGsmRange[1]} GSM · MOQ {sub.moq}
                              </div>
                            </div>
                            {selected && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
                          </button>
                        );
                      })}
                      {filteredSubCategories.length === 0 && (
                        <p className="py-4 text-center text-xs text-[#666666]">
                          No matching sub-categories found.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Base Silhouette Template Override */}
                  <div className="border-t border-[#E2E2E2] pt-4">
                    <div className="text-[10px] font-bold tracking-[0.12em] text-[#666666] uppercase">
                      Base 360° Asset Template
                    </div>
                    <select
                      value={baseActiveProduct?.id ?? ''}
                      onChange={(e) => handleSelectProductTemplate(e.target.value)}
                      className="mt-1.5 h-9 w-full cursor-pointer border border-black/20 bg-white px-2.5 text-xs focus:border-black focus:outline-none"
                    >
                      {categoryProducts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* TAB 2: Fabric Library & Custom GSM Engine */}
              {leftTab === 'fabric' && (
                <div className="space-y-5">
                  <div>
                    <div className="text-[11px] font-bold tracking-[0.12em] text-[#555555] uppercase">
                      {activeCategory.name} Fabric Library
                    </div>
                    <p className="mt-1 text-[11px] text-[#666666]">
                      Weave texture and bump depth update dynamically on the 3D garment.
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
                              trackEvent('studio_fabric_select', { label: fab.name, inStudio: true });
                            }}
                            className={`flex w-full cursor-pointer items-center gap-3 border p-2.5 text-left transition-colors ${
                              selected
                                ? 'border-black bg-[#F2F2F2]'
                                : 'border-[#E2E2E2] bg-white hover:border-black/60'
                            }`}
                          >
                            <div
                              className="h-10 w-10 shrink-0 border border-black/20"
                              style={{
                                backgroundColor: panels.body,
                                backgroundImage: getWeaveCssBackground(
                                  fab.weaveType,
                                  fab.textureImageDataUrl,
                                ),
                                backgroundSize: fab.textureImageDataUrl ? 'cover' : '8px 8px',
                              }}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-black">{fab.name}</div>
                              <div className="truncate text-[10px] text-[#555555]">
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

                  {/* Dynamic Custom GSM Engine (120-520 GSM) */}
                  <div className="border-t border-[#E2E2E2] pt-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold tracking-[0.12em] text-[#555555] uppercase">
                        Custom GSM Weight Engine
                      </span>
                      <span className="font-mono text-xs font-bold text-black tabular-nums">
                        {gsm} GSM
                      </span>
                    </div>
                    <p className="mt-1 text-[10px] text-[#666666]">
                      Recommended for {activeSubCategory.name}:{' '}
                      <span className="font-mono">
                        {activeSubCategory.recommendedGsmRange[0]}–{activeSubCategory.recommendedGsmRange[1]} GSM
                      </span>
                    </p>

                    <div className="mt-3 flex items-center gap-3">
                      <input
                        type="range"
                        min={120}
                        max={520}
                        step={5}
                        value={gsm}
                        onChange={(e) => setGsm(Number(e.target.value))}
                        className="flex-1 accent-black"
                        aria-label="Custom GSM slider"
                      />
                      <input
                        type="number"
                        min={120}
                        max={520}
                        value={gsm}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (Number.isFinite(v)) {
                            setGsm(Math.max(120, Math.min(520, Math.round(v))));
                          }
                        }}
                        className="h-9 w-20 border border-black/25 px-2 text-center font-mono text-xs focus:border-black focus:outline-none"
                        aria-label="Custom GSM input"
                      />
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-1.5">
                      {gsmPresets.map((preset) => (
                        <button
                          key={preset.gsm}
                          type="button"
                          onClick={() => setGsm(preset.gsm)}
                          className={`cursor-pointer border px-2 py-1.5 text-center transition-colors ${
                            gsm === preset.gsm
                              ? 'border-black bg-black text-white'
                              : 'border-[#E2E2E2] bg-white text-[#222222] hover:border-black'
                          }`}
                        >
                          <div className="text-[10px] font-semibold">{preset.label}</div>
                          <div className="font-mono text-[10px] opacity-80">{preset.gsm}g</div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: 8-Panel Color & 9 Surface Patterns */}
              {leftTab === 'colors' && (
                <div className="space-y-5">
                  <div>
                    <div className="text-[11px] font-bold tracking-[0.12em] text-[#555555] uppercase">
                      Select Target Panel (8 Zones)
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      {PANEL_LABELS.map((p) => {
                        const selected = activePanel === p.key;
                        return (
                          <button
                            key={p.key}
                            type="button"
                            onClick={() => setActivePanel(p.key)}
                            className={`flex cursor-pointer items-center justify-between gap-2 border px-2.5 py-2 text-[11px] font-semibold transition-colors ${
                              selected
                                ? 'border-black bg-black text-white'
                                : 'border-[#E2E2E2] bg-white text-[#222222] hover:border-black'
                            }`}
                          >
                            <span className="truncate">{p.label}</span>
                            <span
                              className="h-3.5 w-3.5 shrink-0 border border-white/40"
                              style={{ backgroundColor: panels[p.key] }}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold text-[#555555] uppercase">
                      Palette Swatches · {PANEL_LABELS.find((p) => p.key === activePanel)?.label}
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-1.5">
                      {studioConfig.colors.map((sw) => {
                        const activeHex = panels[activePanel];
                        const selected = activeHex.toLowerCase() === sw.hex.toLowerCase();
                        return (
                          <button
                            key={sw.id}
                            type="button"
                            onClick={() => updatePanelColor(sw.hex, sw.name)}
                            className={`flex cursor-pointer items-center gap-1.5 border p-1.5 text-left text-[11px] ${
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
                  <div className="border-t border-[#E2E2E2] pt-3">
                    <label
                      htmlFor="custom-panel-hex"
                      className="block text-[11px] font-semibold text-[#555555] uppercase"
                    >
                      Custom HEX ({PANEL_LABELS.find((p) => p.key === activePanel)?.label})
                    </label>
                    <div className="mt-1.5 flex items-center gap-2">
                      <input
                        id="custom-panel-hex"
                        type="color"
                        value={panels[activePanel]}
                        onChange={(e) => updatePanelColor(e.target.value)}
                        className="h-9 w-12 cursor-pointer border border-black/25 bg-white p-0.5"
                      />
                      <input
                        type="text"
                        value={panels[activePanel]}
                        onChange={(e) => {
                          const v = e.target.value;
                          if (/^#[0-9A-Fa-f]{0,6}$/.test(v)) {
                            setPanels((prev) => ({ ...prev, [activePanel]: v }));
                          }
                        }}
                        className="h-9 flex-1 border border-black/25 px-3 font-mono text-xs uppercase focus:border-black focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setPanels((prev) => ({
                            ...prev,
                            sleeves: prev.body,
                            sidePanels: prev.body,
                            collar: prev.body,
                            cuffs: prev.body,
                            waistband: prev.body,
                          }))
                        }
                        className="h-9 cursor-pointer border border-black/25 px-2.5 text-[10px] font-semibold uppercase hover:border-black"
                      >
                        Match All
                      </button>
                    </div>
                  </div>

                  {/* 9 Pattern Styles */}
                  <div className="border-t border-[#E2E2E2] pt-4">
                    <div className="text-[11px] font-bold tracking-[0.12em] text-[#555555] uppercase">
                      All-Over Surface Pattern (9 Styles)
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-1.5">
                      {STUDIO_PATTERNS.map((pat) => (
                        <button
                          key={pat.id}
                          type="button"
                          onClick={() => setPatternId(pat.id)}
                          title={pat.description}
                          className={`cursor-pointer border px-2 py-2 text-center text-[10px] font-semibold uppercase transition-colors ${
                            patternId === pat.id
                              ? 'border-black bg-black text-white'
                              : 'border-[#E2E2E2] bg-white text-[#222222] hover:border-black'
                          }`}
                        >
                          {pat.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: Artwork Upload, 12 Stock Artworks & Placement Engine */}
              {leftTab === 'logo' && (
                <div className="space-y-5">
                  <div>
                    <div className="text-[11px] font-bold tracking-[0.12em] text-[#555555] uppercase">
                      Upload Brand Artwork (PNG / JPG / Safe SVG)
                    </div>
                    <label
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingLogo(true);
                      }}
                      onDragLeave={() => setIsDraggingLogo(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDraggingLogo(false);
                        const file = e.dataTransfer.files?.[0];
                        if (file) void handleLogoFile(file);
                      }}
                      className={`mt-2 flex cursor-pointer flex-col items-center justify-center gap-1 border border-dashed px-4 py-4 text-center text-xs font-medium transition-colors ${
                        isDraggingLogo
                          ? 'border-black bg-black text-white'
                          : 'border-black/35 bg-[#F8F8F8] text-black hover:border-black hover:bg-[#F2F2F2]'
                      }`}
                    >
                      <Upload className="h-4 w-4" />
                      <span>{logo ? 'Drop or click to replace artwork' : 'Drop logo here or browse files'}</span>
                      <input
                        type="file"
                        accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
                        onChange={handleLogoUpload}
                        className="sr-only"
                      />
                    </label>
                    {uploadError && <p className="mt-1.5 text-xs text-red-700">{uploadError}</p>}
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

                  {/* Stock Reference Artworks */}
                  <div className="border-t border-[#E2E2E2] pt-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold tracking-[0.1em] text-[#555555] uppercase">
                        Stock Library ({visibleArtworks.length})
                      </span>
                      <select
                        value={artworkFilter}
                        onChange={(e) =>
                          setArtworkFilter(e.target.value as 'all' | StudioStockArtwork['category'])
                        }
                        className="border border-black/20 bg-white px-2 py-0.5 text-[10px] uppercase"
                      >
                        <option value="all">All</option>
                        <option value="emblem">Emblems</option>
                        <option value="sports">Sports</option>
                        <option value="combat">Combat</option>
                        <option value="numbers">Numbers</option>
                        <option value="lettering">Lettering</option>
                        <option value="streetwear">Streetwear</option>
                      </select>
                    </div>
                    <div className="mt-2 grid grid-cols-4 gap-1.5">
                      {visibleArtworks.map((art) => (
                        <button
                          key={art.id}
                          type="button"
                          title={art.name}
                          onClick={() => handleApplyStockArtwork(art)}
                          className={`flex aspect-square cursor-pointer flex-col items-center justify-center border p-1.5 transition-colors ${
                            logo?.name === art.name
                              ? 'border-black bg-black'
                              : 'border-[#E2E2E2] bg-[#1C1C1C] hover:border-black'
                          }`}
                        >
                          <img
                            src={art.svgDataUrl}
                            alt={art.name}
                            className="h-full w-full object-contain"
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 12+ Placement Zones */}
                  <div className="border-t border-[#E2E2E2] pt-3">
                    <div className="text-[11px] font-semibold text-[#555555] uppercase">
                      Placement Zones ({LOGO_PLACEMENT_PRESETS.length})
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      {LOGO_PLACEMENT_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          disabled={!logo}
                          onClick={() => handlePlacementChange(preset.id)}
                          className={`cursor-pointer border px-2 py-1.5 text-left text-[10px] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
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

                  {logo && (
                    <div className="space-y-2.5 border-t border-[#E2E2E2] pt-3 text-xs">
                      <label className="block">
                        <span className="flex justify-between font-medium">
                          <span>Scale</span>
                          <span className="font-mono tabular-nums">{Math.round(logo.scale * 100)}%</span>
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
                              setLogo({ ...logo, placementId: 'custom', x: Number(e.target.value) })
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
                              setLogo({ ...logo, placementId: 'custom', y: Number(e.target.value) })
                            }
                            className="mt-1 w-full accent-black"
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  {/* 6 Branding Methods */}
                  <div className="border-t border-[#E2E2E2] pt-3">
                    <div className="text-[11px] font-semibold text-[#555555] uppercase">
                      Branding Method ({studioConfig.brandingMethods.length})
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      {studioConfig.brandingMethods.map((m) => {
                        const selected = (logo?.brandingMethodId ?? 'embroidery') === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() =>
                              logo && setLogo({ ...logo, brandingMethodId: m.id as BrandingMethodId })
                            }
                            className={`cursor-pointer border px-2.5 py-2 text-left text-[10px] ${
                              selected
                                ? 'border-black bg-[#F2F2F2] font-bold text-black'
                                : 'border-[#E2E2E2] text-[#333333] hover:border-black/60'
                            }`}
                          >
                            {m.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: Live Tech Pack Preview */}
              {leftTab === 'tech' && (
                <div className="space-y-4 text-xs">
                  <div className="border-b border-black pb-2">
                    <div className="font-mono text-[10px] text-[#666666]">REF · {referenceId}</div>
                    <div className="font-display text-sm font-bold uppercase">
                      {activeSubCategory.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#555555]">
                      {activeSubCategory.constructionNote}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 text-[10px] font-bold tracking-[0.12em] text-[#666666] uppercase">
                      Bill of Materials · 8 Panels
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {PANEL_LABELS.map((p) => (
                        <div key={p.key} className="flex items-center gap-2 border border-[#E2E2E2] p-1.5">
                          <span
                            className="h-4 w-4 shrink-0 border border-black/25"
                            style={{ backgroundColor: panels[p.key] }}
                          />
                          <div className="min-w-0">
                            <div className="truncate text-[10px] font-semibold">{p.label}</div>
                            <div className="font-mono text-[9px] text-[#666666]">
                              {panels[p.key].toUpperCase()}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="divide-y divide-[#EEEEEE] border border-[#E2E2E2] px-3">
                    <div className="flex justify-between py-2">
                      <span className="text-[#666666]">Fabric</span>
                      <span className="font-semibold">{activeFabric.name}</span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-[#666666]">Custom GSM</span>
                      <span className="font-mono font-semibold">{gsm} GSM</span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-[#666666]">Pattern</span>
                      <span className="font-semibold">{patternName}</span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-[#666666]">Target MOQ</span>
                      <span className="font-semibold">{activeSubCategory.moq}</span>
                    </div>
                  </div>

                  <div className="border border-[#E2E2E2] p-3">
                    <div className="mb-2 text-[10px] font-bold tracking-[0.12em] text-[#666666] uppercase">
                      Sizing Matrix (XS–XXL)
                    </div>
                    <div className="grid grid-cols-6 gap-1 text-center font-mono text-[10px]">
                      {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((sz) => (
                        <div key={sz} className="border border-[#E2E2E2] bg-[#FAFAFA] py-1.5 font-semibold">
                          {sz}
                        </div>
                      ))}
                    </div>
                    <p className="mt-2 text-[10px] text-[#666666]">
                      Custom US/EU/UK grading and woven private label neck tags included in production tech pack.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={generatingPdf}
                    onClick={() => void handleDownloadTechPack()}
                    className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 bg-black text-xs font-semibold tracking-[0.1em] text-white uppercase hover:bg-[#333333] disabled:opacity-60"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    {generatingPdf ? 'Building PDF...' : 'Download Tech Pack PDF'}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* CENTER PANEL: Live 3D / 2D Flat / 360° Turntable */}
          <div className="lg:col-span-5">
            <div className="border border-[#E2E2E2] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E2E2] bg-[#F2F2F2] px-3 py-2">
                <div className="flex flex-wrap gap-1">
                  {(['3d', 'front', 'back', 'left', 'right', '360'] as CenterView[]).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setCenterView(v)}
                      className={`cursor-pointer border px-2.5 py-1.5 text-[10px] font-semibold tracking-[0.08em] uppercase ${
                        centerView === v
                          ? 'border-black bg-black text-white'
                          : 'border-transparent bg-transparent text-[#444444] hover:border-black/30 hover:text-black'
                      }`}
                    >
                      {v === '3d' ? '3D Live' : v === '360' ? '360° Photo' : v}
                    </button>
                  ))}
                </div>
                <span className="font-mono text-[10px] text-[#666666] tabular-nums">
                  {referenceId}
                </span>
              </div>

              {centerView === '3d' ? (
                <Suspense
                  fallback={
                    <div className="flex aspect-[4/3] w-full items-center justify-center border border-[#E2E2E2] bg-[#F2F2F2] text-xs font-semibold tracking-[0.12em] text-[#555555] uppercase">
                      Loading 3D Garment Viewer...
                    </div>
                  }
                >
                  <LazyGarmentViewer3D
                    product={activeProduct}
                    fabric={activeFabric}
                    gsm={gsm}
                    panels={panels}
                    patternId={patternId}
                    logo={logo}
                    model3dUrl={linkedAsset?.model3dUrl}
                    onFallbackTo2D={() => setCenterView('front')}
                  />
                </Suspense>
              ) : centerView === '360' ? (
                <Suspense
                  fallback={
                    <div className="flex aspect-[4/3] w-full items-center justify-center border border-[#E2E2E2] bg-[#F2F2F2] text-xs font-semibold tracking-[0.12em] text-[#555555] uppercase">
                      Loading 360° Viewer...
                    </div>
                  }
                >
                  <LazyProductViewer360
                    productName={activeSubCategory.name}
                    asset={linkedAsset}
                    fallbackAlt={activeSubCategory.name}
                    onOpenAssetManager={() => onNavigate({ view: 'admin', section: 'assets' })}
                    renderStandardView={(a) => (
                      <GarmentMockupCanvas
                        product={activeProduct}
                        fabric={activeFabric}
                        bodyColorHex={bodyColorHex}
                        accentColorHex={accentColorHex}
                        panelColors={panels}
                        patternId={patternId}
                        angle={a}
                        logo={logo}
                      />
                    )}
                  />
                </Suspense>
              ) : (
                <GarmentMockupCanvas
                  product={activeProduct}
                  fabric={activeFabric}
                  bodyColorHex={bodyColorHex}
                  accentColorHex={accentColorHex}
                  panelColors={panels}
                  patternId={patternId}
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
                {centerView === '3d'
                  ? 'Drag to orbit 360°, scroll to zoom, or snap angles. All 8 panels, weaves, GSM depth & patterns render live.'
                  : logo && centerView !== '360'
                    ? 'Drag your artwork directly on the flat technical garment to fine-tune placement.'
                    : 'Flat 2D vector view synchronized with all 8 panels and selected surface pattern.'}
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

              <dl className="mt-3 divide-y divide-[#EEEEEE] text-xs">
                <div className="flex justify-between gap-2 py-2">
                  <dt className="text-[#666666]">Category</dt>
                  <dd className="text-right font-semibold">{activeCategory.name}</dd>
                </div>
                <div className="flex justify-between gap-2 py-2">
                  <dt className="text-[#666666]">Sub-Category</dt>
                  <dd className="text-right font-semibold">{activeSubCategory.name}</dd>
                </div>
                <div className="flex justify-between gap-2 py-2">
                  <dt className="text-[#666666]">Fabric</dt>
                  <dd className="text-right font-semibold">{activeFabric.name}</dd>
                </div>
                <div className="flex justify-between gap-2 py-2">
                  <dt className="text-[#666666]">Weight</dt>
                  <dd className="text-right font-mono font-semibold tabular-nums">{gsm} GSM</dd>
                </div>
                <div className="flex justify-between gap-2 py-2">
                  <dt className="text-[#666666]">Pattern</dt>
                  <dd className="text-right font-semibold">{patternName}</dd>
                </div>
                <div className="py-2.5">
                  <dt className="mb-1.5 text-[#666666]">Panel HEX Palette</dt>
                  <dd className="grid grid-cols-4 gap-1.5">
                    {PANEL_LABELS.map((p) => (
                      <div key={p.key} title={`${p.label}: ${panels[p.key]}`} className="text-center">
                        <span
                          className="block h-5 w-full border border-black/25"
                          style={{ backgroundColor: panels[p.key] }}
                        />
                        <span className="mt-0.5 block truncate text-[8px] font-mono text-[#666666]">
                          {p.label.split(' ')[0]}
                        </span>
                      </div>
                    ))}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 py-2">
                  <dt className="text-[#666666]">Artwork</dt>
                  <dd className="max-w-[140px] truncate text-right font-medium">
                    {logo ? logo.name : 'None'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 py-2">
                  <dt className="text-[#666666]">Method</dt>
                  <dd className="text-right font-medium">{logo ? brandingMethod?.name : '—'}</dd>
                </div>
              </dl>

              <div className="mt-5 space-y-2">
                <button
                  type="button"
                  onClick={handleOpenQuoteModal}
                  className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 bg-black text-xs font-semibold tracking-[0.12em] text-white uppercase hover:bg-[#333333]"
                >
                  <Send className="h-3.5 w-3.5" />
                  Request Custom Quote
                </button>
                <button
                  type="button"
                  disabled={generatingPdf}
                  onClick={() => void handleDownloadTechPack()}
                  className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 border border-black bg-[#F2F2F2] text-xs font-semibold tracking-[0.08em] text-black uppercase hover:bg-black hover:text-white disabled:opacity-60"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {generatingPdf ? 'Generating PDF...' : 'Download Tech Pack PDF'}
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
                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 border border-black/25 text-[10px] font-semibold uppercase hover:border-black"
                  >
                    <Download className="h-3.5 w-3.5" />
                    PNG Mockup
                  </button>
                  <button
                    type="button"
                    onClick={handleShareDesign}
                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 border border-black/25 text-[10px] font-semibold uppercase hover:border-black"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Share
                  </button>
                </div>
                <a
                  href={whatsappInquiryUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 w-full items-center justify-center gap-2 border border-black/25 bg-[#F2F2F2] text-[11px] font-semibold tracking-[0.06em] text-black uppercase hover:border-black"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp (+92 307 9444770)
                </a>
              </div>
            </div>

            <div className="border border-[#E2E2E2] bg-[#F8F8F8] p-4 text-[11px] leading-relaxed text-[#555555]">
              Export a watermarked Tech Pack PDF containing front/back technical flats, all 8 panel HEX codes, fabric GSM, artwork specs, and sizing matrix ready for Sialkot sample development.
            </div>
          </div>
        </div>

        {/* Official Contact Strip */}
        <div className="mt-10 border-t border-[#E2E2E2] pt-6">
          <OfficialContactBar contact={contact} compact />
        </div>
      </section>

      {/* Studio Quotation Request Modal (All 15 Requested Fields Preserved) */}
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
                    Your design specification summary has been recorded. Send directly via WhatsApp or Email below.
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
                  <button
                    type="button"
                    onClick={() => void handleDownloadTechPack()}
                    className="inline-flex h-11 cursor-pointer items-center gap-2 border border-black px-5 text-xs font-semibold uppercase"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Tech Pack PDF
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
                      className="h-24 w-20 border border-black/15 bg-white object-contain"
                    />
                    <div className="text-xs">
                      <div className="font-bold uppercase">Attached Customization Preview</div>
                      <div className="mt-0.5 text-[#555555]">
                        {activeSubCategory.name} · {activeFabric.name} ({gsm} GSM) · {patternName}
                      </div>
                      <div className="text-[#555555]">
                        Artwork: {logo ? `${logo.name} (${placementLabel} / ${brandingMethod?.name})` : 'None'}
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <input required placeholder="Customer Name *" value={qName} onChange={(e) => setQName(e.target.value)} className="h-10 border border-black/25 px-3 text-xs focus:border-black focus:outline-none" />
                  <input required placeholder="Company Name *" value={qCompany} onChange={(e) => setQCompany(e.target.value)} className="h-10 border border-black/25 px-3 text-xs focus:border-black focus:outline-none" />
                  <input required type="email" placeholder="Email Address *" value={qEmail} onChange={(e) => setQEmail(e.target.value)} className="h-10 border border-black/25 px-3 text-xs focus:border-black focus:outline-none" />
                  <input required placeholder="WhatsApp Number *" value={qWhatsapp} onChange={(e) => setQWhatsapp(e.target.value)} className="h-10 border border-black/25 px-3 text-xs focus:border-black focus:outline-none" />
                  <input readOnly value={`${activeCategory.name} — ${activeSubCategory.name}`} className="h-10 border border-[#E2E2E2] bg-[#F2F2F2] px-3 text-xs text-[#333333]" />
                  <input readOnly value={`${activeFabric.name} (${gsm} GSM) · ${patternName}`} className="h-10 border border-[#E2E2E2] bg-[#F2F2F2] px-3 text-xs text-[#333333]" />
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
