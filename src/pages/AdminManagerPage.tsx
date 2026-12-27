import React, { useEffect, useState } from 'react';
import { Copy, Download, HardDrive, Plus, RefreshCw, RotateCcw, Shield, Trash2, Upload } from 'lucide-react';
import { ALL_PRODUCTS, CATEGORIES } from '../data/catalogData';
import { DEFAULT_STUDIO_CONFIG } from '../data/studioData';
import { CategorySlug } from '../types/catalog';
import { DEFAULT_GSM_PRESETS, STUDIO_PATTERNS } from '../data/studioLibrary';
import {
  FabricWeaveType,
  ProductAngleAsset,
  StudioConfigState,
  StudioFabric,
  StudioProductTemplate,
  StudioStockArtwork,
} from '../types/studio';
import {
  adminFetch,
  deleteAdminMedia,
  importLegacyStudioConfigToServer,
  listAdminMedia,
  MediaAssetItem,
  MediaCategory,
  replaceAdminMedia,
  uploadAdminMedia,
} from '../utils/adminApi';

interface AdminManagerPageProps {
  studioConfig: StudioConfigState;
  onUpdateConfig: (next: StudioConfigState) => void;
  onToast: (message: string) => void;
}

type AdminTab = 'assets' | 'fabrics' | 'products' | 'colors' | 'artworks' | 'media';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const AdminManagerPage: React.FC<AdminManagerPageProps> = ({
  studioConfig,
  onUpdateConfig,
  onToast,
}) => {
  const [tab, setTab] = useState<AdminTab>('assets');

  // Asset uploader state
  const allSelectableItems = [
    ...studioConfig.products.map((p) => ({ id: p.id, label: `[Studio] ${p.name}` })),
    ...ALL_PRODUCTS.map((p) => ({ id: p.id, label: `[Catalog ${p.code}] ${p.name}` })),
  ];
  const [selectedAssetTarget, setSelectedAssetTarget] = useState(
    allSelectableItems[0]?.id ?? '',
  );
  const [modelUrlInput, setModelUrlInput] = useState('');

  // Add fabric form
  const [fabName, setFabName] = useState('');
  const [fabComp, setFabComp] = useState('');
  const [fabGsm, setFabGsm] = useState('220, 260, 300');
  const [fabStretch, setFabStretch] = useState('');
  const [fabWeave, setFabWeave] = useState<FabricWeaveType>('jersey');
  const [fabCats, setFabCats] = useState<CategorySlug[]>(['streetwear']);
  const [fabTexture, setFabTexture] = useState<string | undefined>(undefined);

  // Add product form
  const [prodName, setProdName] = useState('');
  const [prodCat, setProdCat] = useState<CategorySlug>('streetwear');
  const [prodSilhouette, setProdSilhouette] =
    useState<StudioProductTemplate['silhouette']>('hoodie');
  const [prodNotes, setProdNotes] = useState('');

  // Add color form
  const [colName, setColName] = useState('');
  const [colHex, setColHex] = useState('#2E4057');

  // Artworks & GSM preset state
  const [artName, setArtName] = useState('');
  const [artCategory, setArtCategory] = useState<StudioStockArtwork['category']>('emblem');
  const [gsmLabel, setGsmLabel] = useState('');
  const [gsmValue, setGsmValue] = useState('220');

  // VPS upload & migration state
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [isMigrating, setIsMigrating] = useState(false);

  // VPS media library tab state
  const [mediaItems, setMediaItems] = useState<MediaAssetItem[]>([]);
  const [mediaFilter, setMediaFilter] = useState<'all' | MediaCategory>('all');
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaError, setMediaError] = useState('');

  const loadMediaLibrary = async (filter: 'all' | MediaCategory = mediaFilter) => {
    setMediaLoading(true);
    setMediaError('');
    try {
      const items = await listAdminMedia(filter === 'all' ? undefined : filter);
      setMediaItems(items);
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Unable to load VPS media library.');
    } finally {
      setMediaLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'media') {
      void loadMediaLibrary(mediaFilter);
    }
  }, [tab, mediaFilter]);

  const currentAsset: ProductAngleAsset = studioConfig.productAssets[selectedAssetTarget] ?? {
    productId: selectedAssetTarget,
    sequenceFrames: [],
    updatedAt: '',
  };

  const handleUploadSequence = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true }),
    );
    e.target.value = '';
    if (!files.length) return;
    if (files.length > 72) {
      onToast('Maximum 72 frames per product sequence.');
      return;
    }
    setIsUploading(true);
    try {
      const urls: string[] = [];
      for (let i = 0; i < files.length; i += 1) {
        setUploadStatus(`Uploading frame ${i + 1} / ${files.length}...`);
        const asset = await uploadAdminMedia({
          file: files[i],
          category: '360',
          productId: selectedAssetTarget,
          slot: `frame-${String(i + 1).padStart(2, '0')}`,
        });
        urls.push(asset.url);
      }
      const nextAsset: ProductAngleAsset = {
        ...currentAsset,
        productId: selectedAssetTarget,
        sequenceFrames: urls,
        updatedAt: new Date().toLocaleString(),
      };
      onUpdateConfig({
        ...studioConfig,
        productAssets: { ...studioConfig.productAssets, [selectedAssetTarget]: nextAsset },
      });
      onToast(`Uploaded ${urls.length}-frame 360° sequence to VPS storage.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to upload frames.');
    } finally {
      setIsUploading(false);
      setUploadStatus('');
    }
  };

  const handleUploadSingleAngle = async (
    angle: 'frontImageUrl' | 'backImageUrl' | 'leftImageUrl' | 'rightImageUrl',
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsUploading(true);
    setUploadStatus(`Uploading ${angle.replace('ImageUrl', '')} angle...`);
    try {
      const asset = await uploadAdminMedia({
        file,
        category: 'angles',
        productId: selectedAssetTarget,
        slot: angle,
      });
      const nextAsset: ProductAngleAsset = {
        ...currentAsset,
        productId: selectedAssetTarget,
        [angle]: asset.url,
        updatedAt: new Date().toLocaleString(),
      };
      onUpdateConfig({
        ...studioConfig,
        productAssets: { ...studioConfig.productAssets, [selectedAssetTarget]: nextAsset },
      });
      onToast('Angle photograph saved to VPS storage.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Invalid image file.');
    } finally {
      setIsUploading(false);
      setUploadStatus('');
    }
  };

  const handleSaveModelUrl = () => {
    const trimmed = modelUrlInput.trim();
    if (trimmed && !/^https?:\/\//i.test(trimmed) && !trimmed.startsWith('/')) {
      onToast('Please enter a valid http(s) or relative .glb/.gltf URL.');
      return;
    }
    const nextAsset: ProductAngleAsset = {
      ...currentAsset,
      productId: selectedAssetTarget,
      model3dUrl: trimmed || undefined,
      updatedAt: new Date().toLocaleString(),
    };
    onUpdateConfig({
      ...studioConfig,
      productAssets: { ...studioConfig.productAssets, [selectedAssetTarget]: nextAsset },
    });
    onToast(trimmed ? '3D GLB/GLTF model reference saved.' : '3D model reference cleared.');
  };

  const handleUploadGlbFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const ext = file.name.toLowerCase().split('.').pop() || '';
    if (!['glb', 'gltf'].includes(ext)) {
      onToast('Unsupported 3D file. Please upload a .glb or .gltf asset.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      onToast('3D model exceeds the 25 MB VPS upload limit.');
      return;
    }
    setIsUploading(true);
    setUploadStatus(`Uploading 3D model "${file.name}"...`);
    try {
      const asset = await uploadAdminMedia({
        file,
        category: 'models',
        productId: selectedAssetTarget,
        slot: 'model3d',
      });
      const nextAsset: ProductAngleAsset = {
        ...currentAsset,
        productId: selectedAssetTarget,
        model3dUrl: asset.url,
        model3dName: asset.originalName,
        updatedAt: new Date().toLocaleString(),
      };
      onUpdateConfig({
        ...studioConfig,
        productAssets: { ...studioConfig.productAssets, [selectedAssetTarget]: nextAsset },
      });
      setModelUrlInput(asset.url);
      onToast(`Saved 3D model "${asset.originalName}" to VPS storage.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to upload 3D model file.');
    } finally {
      setIsUploading(false);
      setUploadStatus('');
    }
  };

  const handleUploadCustomArtwork = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsUploading(true);
    setUploadStatus('Uploading custom artwork...');
    try {
      const asset = await uploadAdminMedia({
        file,
        category: 'artwork',
        slot: artCategory,
      });
      const item: StudioStockArtwork = {
        id: `custom-art-${Date.now()}`,
        name: artName.trim() || asset.originalName.replace(/\.[^.]+$/, ''),
        category: artCategory,
        svgDataUrl: asset.url,
        isCustom: true,
      };
      onUpdateConfig({
        ...studioConfig,
        customArtworks: [item, ...(studioConfig.customArtworks ?? [])],
      });
      setArtName('');
      onToast(`Saved stock artwork "${item.name}" to VPS storage.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Invalid artwork file.');
    } finally {
      setIsUploading(false);
      setUploadStatus('');
    }
  };

  const handleMigrateBrowserData = async () => {
    setIsMigrating(true);
    try {
      const normalized = await importLegacyStudioConfigToServer(studioConfig);
      onUpdateConfig(normalized);
      onToast('Migrated studio configuration and browser assets to VPS storage.');
      if (tab === 'media') {
        void loadMediaLibrary(mediaFilter);
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to migrate browser data to VPS.');
    } finally {
      setIsMigrating(false);
    }
  };

  const handleReplaceMediaItem = async (item: MediaAssetItem, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsUploading(true);
    setUploadStatus(`Replacing ${item.originalName}...`);
    try {
      await replaceAdminMedia(item.id, file);
      onToast(`Replaced "${item.originalName}".`);
      void loadMediaLibrary(mediaFilter);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to replace media file.');
    } finally {
      setIsUploading(false);
      setUploadStatus('');
    }
  };

  const handleDeleteMediaItem = async (item: MediaAssetItem) => {
    try {
      await deleteAdminMedia(item.id);
      setMediaItems((prev) => prev.filter((x) => x.id !== item.id));
      onToast(`Deleted "${item.originalName}" from VPS storage.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to delete media file.');
    }
  };

  const handleOpenPrivateMedia = async (item: MediaAssetItem) => {
    try {
      const res = await adminFetch(item.url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = item.originalName;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
    } catch {
      onToast('Unable to download private reference file.');
    }
  };

  const handleCopyMediaUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      onToast(`Copied URL: ${url}`);
    } catch {
      onToast('Could not copy URL automatically.');
    }
  };

  const handleAddGsmPreset = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Math.max(120, Math.min(520, Math.round(Number(gsmValue) || 220)));
    const label = gsmLabel.trim() || `${num}g Custom`;
    const base = studioConfig.gsmPresets ?? DEFAULT_GSM_PRESETS;
    onUpdateConfig({
      ...studioConfig,
      gsmPresets: [...base.filter((p) => p.gsm !== num), { label, gsm: num }].sort(
        (a, b) => a.gsm - b.gsm,
      ),
    });
    setGsmLabel('');
    onToast(`Saved GSM preset "${label}" (${num} GSM).`);
  };

  const handleAddFabric = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fabName.trim() || !fabCats.length) return;
    const gsms = fabGsm
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 50 && n < 1200);
    const parsedGsms = gsms.length ? gsms : [200];
    const newFab: StudioFabric = {
      id: `fab-${Date.now()}`,
      name: fabName.trim(),
      composition: fabComp.trim() || 'Custom composition',
      gsmOptions: parsedGsms,
      defaultGsm: parsedGsms[0],
      stretchProperties: fabStretch.trim() || 'Standard recovery',
      suitableCategories: fabCats,
      weaveType: fabWeave,
      textureImageDataUrl: fabTexture,
    };
    onUpdateConfig({ ...studioConfig, fabrics: [...studioConfig.fabrics, newFab] });
    setFabName('');
    setFabComp('');
    setFabStretch('');
    setFabTexture(undefined);
    onToast(`Added fabric "${newFab.name}".`);
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim()) return;
    const newProd: StudioProductTemplate = {
      id: `studio-custom-${Date.now()}`,
      name: prodName.trim(),
      categorySlug: prodCat,
      silhouette: prodSilhouette,
      hasAccentPanel: true,
      defaultFabricId: studioConfig.fabrics[0]?.id ?? 'cotton-single-jersey',
      defaultColorHex: '#1C2B42',
      defaultAccentHex: '#F6F6F3',
      notes: prodNotes.trim() || 'Custom admin-added studio template.',
    };
    onUpdateConfig({ ...studioConfig, products: [...studioConfig.products, newProd] });
    setProdName('');
    setProdNotes('');
    onToast(`Added studio product "${newProd.name}".`);
  };

  const handleAddColor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!colName.trim()) return;
    onUpdateConfig({
      ...studioConfig,
      colors: [
        ...studioConfig.colors,
        { id: `col-${Date.now()}`, name: colName.trim(), hex: colHex },
      ],
    });
    setColName('');
    onToast(`Added color swatch "${colName.trim()}".`);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(studioConfig, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mayrova-studio-config.json';
    a.click();
    URL.revokeObjectURL(url);
    onToast('Exported studio configuration JSON.');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as StudioConfigState;
      if (!Array.isArray(parsed.fabrics) || !Array.isArray(parsed.products)) {
        throw new Error('Invalid configuration format.');
      }
      setIsMigrating(true);
      const normalized = await importLegacyStudioConfigToServer(parsed);
      onUpdateConfig(normalized);
      onToast('Imported studio configuration and persisted assets to VPS.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not import configuration JSON.');
    } finally {
      setIsMigrating(false);
    }
  };

  return (
    <div className="view-enter bg-white text-black">
      <section className="border-b border-[#E2E2E2] bg-black text-white">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-4 px-6 py-10 sm:flex-row sm:items-end lg:px-10">
          <div>
            <div className="text-[11px] font-medium tracking-[0.18em] text-neutral-400 uppercase">
              Expandable Studio &amp; 360° Asset Management
            </div>
            <h1 className="font-display mt-2 text-2xl font-bold uppercase sm:text-3xl">
              Admin Asset Manager
            </h1>
            <p className="mt-1.5 max-w-xl text-xs text-neutral-300">
              Manage 24/36/72-frame 360° image sequences, angle photos, GLB/GLTF references, fabrics, products, and color swatches without rebuilding the site.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleMigrateBrowserData}
              disabled={isMigrating}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 bg-white px-4 text-xs font-semibold text-black uppercase hover:bg-neutral-200 disabled:opacity-60"
            >
              <HardDrive className="h-3.5 w-3.5" />
              {isMigrating ? 'Migrating...' : 'Migrate to VPS'}
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 border border-white/30 px-4 text-xs font-semibold uppercase hover:border-white"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </button>
            <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 border border-white/30 px-4 text-xs font-semibold uppercase hover:border-white">
              <Upload className="h-3.5 w-3.5" />
              Import JSON
              <input type="file" accept=".json" onChange={handleImportJson} className="sr-only" />
            </label>
            <button
              type="button"
              onClick={() => {
                onUpdateConfig(DEFAULT_STUDIO_CONFIG);
                onToast('Reset studio libraries to defaults.');
              }}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 border border-white/30 px-4 text-xs font-semibold uppercase hover:border-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-6 py-10 lg:px-10">
        {isUploading && uploadStatus && (
          <div className="mb-4 border border-black bg-[#F4F4F4] px-4 py-2.5 text-xs font-semibold uppercase">
            {uploadStatus}
          </div>
        )}
        {/* Tabs */}
        <div className="flex flex-wrap gap-1 border-b border-black pb-3">
          {(
            [
              ['assets', '360° Sequences & 3D'],
              ['fabrics', `Fabric Library (${studioConfig.fabrics.length})`],
              ['products', `Studio Products (${studioConfig.products.length})`],
              ['colors', `Color Palette (${studioConfig.colors.length})`],
              ['artworks', `Artworks & GSM (${(studioConfig.customArtworks ?? []).length})`],
              ['media', 'VPS Media Library'],
            ] as [AdminTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`cursor-pointer px-4 py-2 text-xs font-semibold uppercase ${
                tab === id ? 'bg-black text-white' : 'bg-[#F2F2F2] text-black hover:bg-[#E2E2E2]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* 360° Sequence & 3D Manager */}
        {tab === 'assets' && (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-5">
              <div>
                <label className="block text-xs font-bold uppercase">
                  Select Product (Studio or Catalog)
                </label>
                <select
                  value={selectedAssetTarget}
                  onChange={(e) => {
                    setSelectedAssetTarget(e.target.value);
                    setModelUrlInput(studioConfig.productAssets[e.target.value]?.model3dUrl ?? '');
                  }}
                  className="mt-2 h-11 w-full cursor-pointer border border-black/25 bg-white px-3 text-sm focus:border-black focus:outline-none"
                >
                  {allSelectableItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="border border-[#E2E2E2] bg-[#F8F8F8] p-5">
                <h3 className="text-xs font-bold uppercase">
                  Upload 360° Image Sequence (24 / 36 / 72 Frames)
                </h3>
                <p className="mt-1 text-[11px] text-[#555555]">
                  Files are sorted numerically by filename (e.g., frame-01.jpg ... frame-36.jpg).
                </p>
                <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 border border-dashed border-black/35 bg-white px-4 py-4 text-xs font-semibold hover:border-black">
                  <Upload className="h-4 w-4" />
                  Select Angle Sequence Images
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    multiple
                    onChange={handleUploadSequence}
                    className="sr-only"
                  />
                </label>
                {currentAsset.sequenceFrames.length > 0 && (
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="font-mono">
                      {currentAsset.sequenceFrames.length} frames loaded
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateConfig({
                          ...studioConfig,
                          productAssets: {
                            ...studioConfig.productAssets,
                            [selectedAssetTarget]: { ...currentAsset, sequenceFrames: [] },
                          },
                        })
                      }
                      className="cursor-pointer font-semibold underline"
                    >
                      Clear Sequence
                    </button>
                  </div>
                )}
              </div>

              <div className="border border-[#E2E2E2] bg-white p-5">
                <h3 className="text-xs font-bold uppercase">Individual Angle Photos</h3>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {(
                    [
                      ['frontImageUrl', 'Front Photo'],
                      ['backImageUrl', 'Back Photo'],
                      ['leftImageUrl', 'Left Side Photo'],
                      ['rightImageUrl', 'Right Side Photo'],
                    ] as const
                  ).map(([field, label]) => (
                    <label
                      key={field}
                      className="flex cursor-pointer items-center justify-center border border-black/20 px-3 py-2.5 text-[11px] font-medium hover:border-black"
                    >
                      {label}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(e) => handleUploadSingleAngle(field, e)}
                        className="sr-only"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="border border-[#E2E2E2] bg-white p-5">
                <h3 className="text-xs font-bold uppercase">Optional 3D Model (.GLB / .GLTF URL or File)</h3>
                <div className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={modelUrlInput}
                    onChange={(e) => setModelUrlInput(e.target.value)}
                    placeholder="https://cdn.example.com/model.glb"
                    className="h-10 flex-1 border border-black/25 px-3 text-xs focus:border-black focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSaveModelUrl}
                    className="h-10 cursor-pointer bg-black px-4 text-xs font-semibold text-white uppercase"
                  >
                    Save
                  </button>
                </div>
                <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 border border-dashed border-black/35 bg-[#F8F8F8] px-4 py-3 text-[11px] font-semibold hover:border-black">
                  <Upload className="h-3.5 w-3.5" />
                  Upload .GLB / .GLTF to VPS (Max 25 MB)
                  <input
                    type="file"
                    accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
                    onChange={handleUploadGlbFile}
                    className="sr-only"
                  />
                </label>
                {currentAsset.model3dUrl && (
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span className="truncate font-mono text-[#444444]">
                      Loaded: {currentAsset.model3dName || 'Custom 3D URL'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateConfig({
                          ...studioConfig,
                          productAssets: {
                            ...studioConfig.productAssets,
                            [selectedAssetTarget]: {
                              ...currentAsset,
                              model3dUrl: undefined,
                              model3dName: undefined,
                            },
                          },
                        })
                      }
                      className="cursor-pointer font-semibold underline"
                    >
                      Remove 3D
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="border border-[#E2E2E2] bg-[#F2F2F2] p-6 lg:col-span-7">
              <div className="text-xs font-bold uppercase">Loaded Frame Preview</div>
              {currentAsset.sequenceFrames.length > 0 ? (
                <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6">
                  {currentAsset.sequenceFrames.slice(0, 18).map((src, i) => (
                    <div key={i} className="relative border border-black/15 bg-white">
                      <img src={src} alt={`Frame ${i + 1}`} className="aspect-square w-full object-cover" />
                      <span className="absolute bottom-0.5 right-0.5 bg-black/75 px-1 font-mono text-[9px] text-white">
                        {i + 1}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-sm text-[#555555]">
                  No 360° sequence uploaded yet for this item. Select 24, 36, or 72 angle photographs on the left to enable drag-and-hover rotation in the product detail view and Design Studio.
                </p>
              )}
              <p className="mt-6 border-t border-black/10 pt-4 text-[11px] text-[#555555]">
                Persistent VPS Storage: Uploaded 360° frames, angle photos, .GLB/.GLTF models, textures, and artworks are stored on the server disk under <code className="font-mono">DATA_DIR</code> and tracked in SQLite. Use <strong>Migrate to VPS</strong> to transfer any earlier browser-local assets, or <strong>Export JSON</strong> for configuration backups.
              </p>
            </div>
          </div>
        )}

        {/* Fabric Library Manager */}
        {tab === 'fabrics' && (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <form onSubmit={handleAddFabric} className="space-y-4 border border-[#E2E2E2] bg-[#F8F8F8] p-6 lg:col-span-4">
              <h3 className="text-xs font-bold uppercase">Add Fabric Option</h3>
              <input required placeholder="Fabric Name *" value={fabName} onChange={(e) => setFabName(e.target.value)} className="h-10 w-full border border-black/25 bg-white px-3 text-xs" />
              <input placeholder="Composition (e.g., 100% Cotton)" value={fabComp} onChange={(e) => setFabComp(e.target.value)} className="h-10 w-full border border-black/25 bg-white px-3 text-xs" />
              <input placeholder="GSM Options (comma separated)" value={fabGsm} onChange={(e) => setFabGsm(e.target.value)} className="h-10 w-full border border-black/25 bg-white px-3 text-xs" />
              <input placeholder="Stretch Properties" value={fabStretch} onChange={(e) => setFabStretch(e.target.value)} className="h-10 w-full border border-black/25 bg-white px-3 text-xs" />
              <select value={fabWeave} onChange={(e) => setFabWeave(e.target.value as FabricWeaveType)} className="h-10 w-full border border-black/25 bg-white px-3 text-xs">
                {['jersey', 'fleece', 'terry', 'waffle', 'mesh', 'birdseye', 'interlock', 'compression', 'twill', 'canvas', 'poplin'].map((w) => (
                  <option key={w} value={w}>Weave: {w}</option>
                ))}
              </select>
              <div>
                <div className="mb-1.5 text-[11px] font-semibold uppercase">Suitable Categories</div>
                <div className="grid grid-cols-2 gap-1 text-[11px]">
                  {CATEGORIES.map((c) => {
                    const checked = fabCats.includes(c.slug);
                    return (
                      <label key={c.slug} className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setFabCats((prev) =>
                              checked ? prev.filter((x) => x !== c.slug) : [...prev, c.slug],
                            )
                          }
                        />
                        {c.name}
                      </label>
                    );
                  })}
                </div>
              </div>
              <label className="flex cursor-pointer items-center justify-center gap-2 border border-dashed border-black/35 bg-white px-3 py-3 text-xs">
                <Upload className="h-3.5 w-3.5" />
                {fabTexture ? 'Texture Uploaded' : 'Optional Texture Image'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (!f) return;
                    setIsUploading(true);
                    setUploadStatus('Uploading fabric texture...');
                    try {
                      const asset = await uploadAdminMedia({
                        file: f,
                        category: 'textures',
                        slot: 'fabric-texture',
                      });
                      setFabTexture(asset.url);
                      onToast(`Uploaded texture "${asset.originalName}".`);
                    } catch (err) {
                      onToast(err instanceof Error ? err.message : 'Invalid texture file.');
                    } finally {
                      setIsUploading(false);
                      setUploadStatus('');
                    }
                  }}
                  className="sr-only"
                />
              </label>
              <button type="submit" className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 bg-black text-xs font-semibold text-white uppercase">
                <Plus className="h-3.5 w-3.5" /> Add Fabric
              </button>
            </form>

            <div className="divide-y divide-[#E2E2E2] border border-[#E2E2E2] lg:col-span-8">
              {studioConfig.fabrics.map((fab) => (
                <div key={fab.id} className="flex items-center justify-between gap-4 p-4 text-xs">
                  <div>
                    <div className="font-bold text-black">{fab.name}</div>
                    <div className="text-[#555555]">
                      {fab.composition} · GSM: {fab.gsmOptions.join(', ')} · {fab.stretchProperties}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (studioConfig.fabrics.length <= 1) return;
                      onUpdateConfig({
                        ...studioConfig,
                        fabrics: studioConfig.fabrics.filter((x) => x.id !== fab.id),
                      });
                    }}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-black/15 hover:border-black"
                    aria-label={`Remove ${fab.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Studio Products Manager */}
        {tab === 'products' && (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <form onSubmit={handleAddProduct} className="space-y-4 border border-[#E2E2E2] bg-[#F8F8F8] p-6 lg:col-span-4">
              <h3 className="text-xs font-bold uppercase">Add Custom Studio Product</h3>
              <input required placeholder="Product Name *" value={prodName} onChange={(e) => setProdName(e.target.value)} className="h-10 w-full border border-black/25 bg-white px-3 text-xs" />
              <select value={prodCat} onChange={(e) => setProdCat(e.target.value as CategorySlug)} className="h-10 w-full border border-black/25 bg-white px-3 text-xs">
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.name}</option>
                ))}
              </select>
              <select value={prodSilhouette} onChange={(e) => setProdSilhouette(e.target.value as StudioProductTemplate['silhouette'])} className="h-10 w-full border border-black/25 bg-white px-3 text-xs">
                {['tee', 'polo', 'hoodie', 'sweatshirt', 'jacket', 'tracksuit', 'sports-bra', 'leggings', 'breeches', 'competition-shirt', 'rashguard', 'fight-shorts', 'workwear-jacket', 'uniform-shirt'].map((s) => (
                  <option key={s} value={s}>Silhouette: {s}</option>
                ))}
              </select>
              <textarea rows={2} placeholder="Short product note" value={prodNotes} onChange={(e) => setProdNotes(e.target.value)} className="w-full border border-black/25 bg-white p-3 text-xs" />
              <button type="submit" className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 bg-black text-xs font-semibold text-white uppercase">
                <Plus className="h-3.5 w-3.5" /> Add Product
              </button>
            </form>

            <div className="divide-y divide-[#E2E2E2] border border-[#E2E2E2] lg:col-span-8">
              {studioConfig.products.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-4 p-4 text-xs">
                  <div>
                    <div className="font-bold text-black">{p.name}</div>
                    <div className="text-[#555555]">
                      {p.categorySlug} · Silhouette: {p.silhouette}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (studioConfig.products.length <= 1) return;
                      onUpdateConfig({
                        ...studioConfig,
                        products: studioConfig.products.filter((x) => x.id !== p.id),
                      });
                    }}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-black/15 hover:border-black"
                    aria-label={`Remove ${p.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Color Palette Manager */}
        {tab === 'colors' && (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <form onSubmit={handleAddColor} className="space-y-4 border border-[#E2E2E2] bg-[#F8F8F8] p-6 lg:col-span-4">
              <h3 className="text-xs font-bold uppercase">Add Color Swatch</h3>
              <input required placeholder="Color Name *" value={colName} onChange={(e) => setColName(e.target.value)} className="h-10 w-full border border-black/25 bg-white px-3 text-xs" />
              <div className="flex items-center gap-2">
                <input type="color" value={colHex} onChange={(e) => setColHex(e.target.value)} className="h-10 w-14 border border-black/25 bg-white" />
                <input value={colHex} onChange={(e) => setColHex(e.target.value)} className="h-10 flex-1 border border-black/25 bg-white px-3 font-mono text-xs uppercase" />
              </div>
              <button type="submit" className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 bg-black text-xs font-semibold text-white uppercase">
                <Plus className="h-3.5 w-3.5" /> Add Color
              </button>
            </form>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-8">
              {studioConfig.colors.map((c) => (
                <div key={c.id} className="flex items-center justify-between border border-[#E2E2E2] p-3">
                  <div className="flex items-center gap-2.5 text-xs">
                    <span className="h-6 w-6 border border-black/20" style={{ backgroundColor: c.hex }} />
                    <div>
                      <div className="font-bold">{c.name}</div>
                      <div className="font-mono text-[10px] text-[#666666]">{c.hex}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (studioConfig.colors.length <= 2) return;
                      onUpdateConfig({
                        ...studioConfig,
                        colors: studioConfig.colors.filter((x) => x.id !== c.id),
                      });
                    }}
                    className="cursor-pointer p-1 hover:opacity-60"
                    aria-label={`Remove ${c.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Artworks, Patterns & GSM Presets Manager */}
        {tab === 'artworks' && (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <div className="space-y-3 border border-[#E2E2E2] bg-[#F8F8F8] p-6">
                <h3 className="text-xs font-bold uppercase">Upload Custom Stock Artwork</h3>
                <p className="text-[11px] text-[#555555]">
                  Add brand-safe PNG, JPG, or vector SVG artworks directly into the Design Studio stock gallery.
                </p>
                <input
                  placeholder="Artwork Title (e.g., Team Crest)"
                  value={artName}
                  onChange={(e) => setArtName(e.target.value)}
                  className="h-10 w-full border border-black/25 bg-white px-3 text-xs"
                />
                <select
                  value={artCategory}
                  onChange={(e) => setArtCategory(e.target.value as StudioStockArtwork['category'])}
                  className="h-10 w-full border border-black/25 bg-white px-3 text-xs"
                >
                  {['emblem', 'sports', 'combat', 'streetwear', 'numbers', 'lettering'].map((cat) => (
                    <option key={cat} value={cat}>Category: {cat}</option>
                  ))}
                </select>
                <label className="flex cursor-pointer items-center justify-center gap-2 border border-dashed border-black/40 bg-white px-4 py-4 text-xs font-semibold hover:border-black">
                  <Upload className="h-4 w-4" />
                  Select PNG / JPG / Safe SVG
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
                    onChange={handleUploadCustomArtwork}
                    className="sr-only"
                  />
                </label>
              </div>

              <form onSubmit={handleAddGsmPreset} className="space-y-3 border border-[#E2E2E2] bg-[#F8F8F8] p-6">
                <h3 className="text-xs font-bold uppercase">Manage GSM Quick Presets</h3>
                <input
                  placeholder="Preset Label (e.g., Heavy Interlock)"
                  value={gsmLabel}
                  onChange={(e) => setGsmLabel(e.target.value)}
                  className="h-10 w-full border border-black/25 bg-white px-3 text-xs"
                />
                <input
                  type="number"
                  min={120}
                  max={520}
                  required
                  value={gsmValue}
                  onChange={(e) => setGsmValue(e.target.value)}
                  className="h-10 w-full border border-black/25 bg-white px-3 font-mono text-xs"
                />
                <button
                  type="submit"
                  className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 bg-black text-xs font-semibold text-white uppercase"
                >
                  <Plus className="h-3.5 w-3.5" /> Add / Update Preset
                </button>
              </form>
            </div>

            <div className="space-y-6 lg:col-span-7">
              <div className="border border-[#E2E2E2] p-6">
                <h3 className="text-xs font-bold uppercase">
                  Admin Stock Artworks ({(studioConfig.customArtworks ?? []).length})
                </h3>
                {(studioConfig.customArtworks ?? []).length === 0 ? (
                  <p className="mt-3 text-xs text-[#666666]">
                    No custom artworks uploaded yet. The 12 built-in Mayrova reference artworks remain active.
                  </p>
                ) : (
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {(studioConfig.customArtworks ?? []).map((art) => (
                      <div key={art.id} className="border border-[#E2E2E2] bg-[#FAFAFA] p-3">
                        <div className="flex h-20 items-center justify-center bg-[#181818] p-2">
                          <img src={art.svgDataUrl} alt={art.name} className="max-h-full max-w-full object-contain" />
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <div className="truncate font-bold">{art.name}</div>
                            <div className="text-[10px] text-[#666666] uppercase">{art.category}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateConfig({
                                ...studioConfig,
                                customArtworks: (studioConfig.customArtworks ?? []).filter((a) => a.id !== art.id),
                              })
                            }
                            className="cursor-pointer p-1 hover:opacity-60"
                            aria-label={`Delete ${art.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border border-[#E2E2E2] p-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase">Active GSM Presets</h3>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateConfig({ ...studioConfig, gsmPresets: DEFAULT_GSM_PRESETS });
                      onToast('Restored default GSM presets.');
                    }}
                    className="cursor-pointer text-[11px] font-semibold underline"
                  >
                    Reset Defaults
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(studioConfig.gsmPresets ?? DEFAULT_GSM_PRESETS).map((preset) => (
                    <div key={preset.gsm} className="inline-flex items-center gap-2 border border-black/20 bg-[#F8F8F8] px-3 py-1.5 text-xs">
                      <span className="font-semibold">{preset.label}</span>
                      <span className="font-mono text-[#555555]">{preset.gsm} GSM</span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateConfig({
                            ...studioConfig,
                            gsmPresets: (studioConfig.gsmPresets ?? DEFAULT_GSM_PRESETS).filter(
                              (p) => p.gsm !== preset.gsm,
                            ),
                          })
                        }
                        className="cursor-pointer text-[#666666] hover:text-black"
                        aria-label={`Remove ${preset.gsm} GSM preset`}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border border-[#E2E2E2] p-6">
                <h3 className="text-xs font-bold uppercase">Built-in Surface Patterns ({STUDIO_PATTERNS.length})</h3>
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  {STUDIO_PATTERNS.map((pat) => (
                    <div key={pat.id} className="border border-[#E2E2E2] bg-[#FAFAFA] p-2.5 text-[11px]">
                      <div className="font-bold text-black">{pat.name}</div>
                      <div className="text-[#666666]">{pat.description}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VPS Media Library Manager */}
        {tab === 'media' && (
          <div className="mt-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border border-[#E2E2E2] bg-[#F8F8F8] p-4">
              <div className="flex flex-wrap items-center gap-3">
                <label className="text-xs font-bold uppercase" htmlFor="vps-media-filter">
                  Filter Category
                </label>
                <select
                  id="vps-media-filter"
                  value={mediaFilter}
                  onChange={(e) => setMediaFilter(e.target.value as 'all' | MediaCategory)}
                  className="h-9 cursor-pointer border border-black/25 bg-white px-3 text-xs font-medium"
                >
                  <option value="all">All Categories</option>
                  <option value="360">360° Sequences</option>
                  <option value="angles">Angle Photos</option>
                  <option value="models">3D Models (.GLB/.GLTF)</option>
                  <option value="artwork">Custom Artworks</option>
                  <option value="textures">Fabric Textures</option>
                  <option value="references">Customer References (Private)</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => void loadMediaLibrary(mediaFilter)}
                disabled={mediaLoading}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-black bg-white px-3.5 text-xs font-semibold uppercase hover:bg-black hover:text-white disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${mediaLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            {mediaError && (
              <div className="border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-900">
                {mediaError}
              </div>
            )}

            {mediaLoading ? (
              <p className="py-10 text-center text-xs text-[#666666] uppercase">
                Loading VPS media assets...
              </p>
            ) : mediaItems.length === 0 ? (
              <div className="border border-[#E2E2E2] bg-[#FAFAFA] p-10 text-center">
                <p className="text-sm font-medium text-black">No files found in this category.</p>
                <p className="mt-1 text-xs text-[#666666]">
                  Upload 360° frames, product angles, 3D models, textures, or custom artworks from the tabs above.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {mediaItems.map((item) => {
                  const isImage = item.mimeType.startsWith('image/');
                  return (
                    <div key={item.id} className="flex flex-col justify-between border border-[#E2E2E2] bg-white">
                      <div>
                        <div className="relative flex h-40 items-center justify-center overflow-hidden bg-[#F2F2F2]">
                          {isImage && item.isPublic ? (
                            <img
                              src={item.url}
                              alt={item.originalName}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <div className="flex flex-col items-center gap-2 px-4 text-center">
                              {!item.isPublic ? (
                                <Shield className="h-7 w-7 text-black" strokeWidth={1.5} />
                              ) : (
                                <HardDrive className="h-7 w-7 text-[#444444]" strokeWidth={1.5} />
                              )}
                              <span className="font-mono text-[11px] font-semibold uppercase text-[#333333]">
                                {item.isPublic ? item.mimeType : 'Private Upload'}
                              </span>
                            </div>
                          )}
                          <span className="absolute top-2 left-2 bg-black px-2 py-0.5 text-[10px] font-semibold text-white uppercase">
                            {item.category}
                          </span>
                          {!item.isPublic && (
                            <span className="absolute top-2 right-2 border border-black bg-white px-2 py-0.5 text-[10px] font-bold text-black uppercase">
                              Admin Only
                            </span>
                          )}
                        </div>
                        <div className="space-y-1 p-4 text-xs">
                          <div className="truncate font-bold text-black" title={item.originalName}>
                            {item.originalName}
                          </div>
                          <div className="font-mono text-[11px] text-[#555555]">
                            {formatBytes(item.sizeBytes)} · {item.createdAt}
                          </div>
                          {item.productId && (
                            <div className="truncate text-[11px] text-[#444444]">
                              Target: <span className="font-mono">{item.productId}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 border-t border-[#E2E2E2] bg-[#FAFAFA] p-3">
                        {item.isPublic ? (
                          <button
                            type="button"
                            onClick={() => void handleCopyMediaUrl(item.url)}
                            className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1 border border-black/25 bg-white px-2.5 text-[11px] font-semibold uppercase hover:border-black"
                          >
                            <Copy className="h-3 w-3" /> Copy URL
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleOpenPrivateMedia(item)}
                            className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1 border border-black/25 bg-white px-2.5 text-[11px] font-semibold uppercase hover:border-black"
                          >
                            <Download className="h-3 w-3" /> Download
                          </button>
                        )}
                        <label className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1 border border-black/25 bg-white px-2.5 text-[11px] font-semibold uppercase hover:border-black">
                          <Upload className="h-3 w-3" /> Replace
                          <input
                            type="file"
                            onChange={(e) => void handleReplaceMediaItem(item, e)}
                            className="sr-only"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => void handleDeleteMediaItem(item)}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-black/25 bg-white hover:border-black hover:bg-black hover:text-white"
                          aria-label={`Delete ${item.originalName}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
