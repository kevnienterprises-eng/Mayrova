import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  Eye,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ALL_PRODUCTS, CATEGORIES } from '../../data/catalogData';
import { AdminManagedSettings } from '../../types/admin';
import {
  CatalogId,
  CatalogProduct,
  CategorySlug,
  InquiryRecord,
  InquiryStatus,
} from '../../types/catalog';
import { adminFetch, uploadAdminMedia } from '../../utils/adminApi';

interface AdminCatalogAndPdfPanelProps {
  mode: 'inquiries' | 'catalog' | 'pdf' | 'settings';
  inquiries: InquiryRecord[];
  settings: AdminManagedSettings;
  onSaveSettings: (next: Partial<AdminManagedSettings>) => Promise<void>;
  onRefresh: () => void;
  onToast: (msg: string) => void;
}

const STATUS_OPTIONS: InquiryStatus[] = ['New', 'In Review', 'Quoted', 'Contacted'];

export const AdminCatalogAndPdfPanel: React.FC<AdminCatalogAndPdfPanelProps> = ({
  mode,
  inquiries,
  settings,
  onSaveSettings,
  onRefresh,
  onToast,
}) => {
  // Inquiry state
  const [statusFilter, setStatusFilter] = useState<'All' | InquiryStatus>('All');
  const [selectedInquiry, setSelectedInquiry] = useState<InquiryRecord | null>(null);

  // Product Manager state
  const [catFilter, setCatFilter] = useState<'all' | CategorySlug>('all');
  const [editingProduct, setEditingProduct] = useState<CatalogProduct | null>(null);

  // Watermark draft state
  const [wmDraft, setWmDraft] = useState(settings.watermark);
  // Contact & Trade draft state
  const [contactDraft, setContactDraft] = useState(settings.contact);
  const [tradeDraft, setTradeDraft] = useState(settings.trade);

  // Sync merged product list
  const mergedProducts: CatalogProduct[] = (() => {
    const deleted = new Set(settings.deletedProductIds ?? []);
    const overrideMap = new Map(settings.productOverrides.map((p) => [p.id, p]));
    const base = ALL_PRODUCTS.filter((p) => !deleted.has(p.id)).map((p) => overrideMap.get(p.id) ?? p);
    const customOnly = settings.productOverrides.filter(
      (p) => !deleted.has(p.id) && !ALL_PRODUCTS.some((b) => b.id === p.id),
    );
    return [...base, ...customOnly];
  })();

  const handleStatusChange = async (id: string, status: InquiryStatus) => {
    try {
      const res = await adminFetch(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        onToast(`Inquiry ${id} updated to ${status}.`);
        onRefresh();
      } else {
        onToast('Could not update inquiry status.');
      }
    } catch {
      onToast('Unable to reach server to update inquiry status.');
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    try {
      const res = await adminFetch(`/api/admin/inquiries/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (res.ok) {
        if (selectedInquiry?.id === id) setSelectedInquiry(null);
        onToast(`Removed inquiry ${id}.`);
        onRefresh();
      }
    } catch {
      onToast('Unable to reach server to remove inquiry.');
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await adminFetch('/api/admin/inquiries/export');
      if (!res.ok) {
        onToast('Could not export leads CSV.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Mayrova-Industries-Leads.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onToast('Exported leads CSV.');
    } catch {
      onToast('Unable to reach server to export leads CSV.');
    }
  };

  const handleToggleCategory = async (slug: CategorySlug) => {
    const next = settings.categoryControls.map((c) =>
      c.slug === slug ? { ...c, enabled: !c.enabled } : c,
    );
    await onSaveSettings({ categoryControls: next });
    onToast('Category visibility updated.');
  };

  const handleMoveCategory = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= settings.categoryControls.length) return;
    const copy = [...settings.categoryControls];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    await onSaveSettings({ categoryControls: copy.map((c, i) => ({ ...c, sortOrder: i })) });
    onToast('Category display order updated.');
  };

  const handleSaveProduct = async () => {
    if (!editingProduct || !editingProduct.name.trim()) {
      onToast('Product title is required.');
      return;
    }
    const catObj = CATEGORIES.find((c) => c.slug === editingProduct.categorySlug);
    const finalized: CatalogProduct = {
      ...editingProduct,
      categoryName: catObj?.name ?? editingProduct.categoryName,
    };
    const rest = settings.productOverrides.filter((p) => p.id !== finalized.id);
    const deleted = settings.deletedProductIds.filter((id) => id !== finalized.id);
    await onSaveSettings({ productOverrides: [finalized, ...rest], deletedProductIds: deleted });
    setEditingProduct(null);
    onToast(`Saved ${finalized.name}.`);
  };

  const handleDuplicateProduct = async (p: CatalogProduct) => {
    const dup: CatalogProduct = {
      ...p,
      id: `${p.id}-copy-${Date.now().toString(36)}`,
      code: `${p.code}-COPY`,
      name: `${p.name} (Copy)`,
      isCustom: true,
    };
    await onSaveSettings({ productOverrides: [dup, ...settings.productOverrides] });
    onToast(`Duplicated ${p.name}.`);
  };

  const handleDeleteProduct = async (p: CatalogProduct) => {
    const rest = settings.productOverrides.filter((o) => o.id !== p.id);
    const deleted = Array.from(new Set([...settings.deletedProductIds, p.id]));
    await onSaveSettings({ productOverrides: rest, deletedProductIds: deleted });
    onToast(`Removed ${p.name}.`);
  };

  const handleProductImageUpload = async (
    slot: 'mainUrl' | 'frontUrl' | 'backUrl' | 'closeupUrl' | 'stitchingUrl',
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editingProduct) return;
    try {
      const asset = await uploadAdminMedia({
        file,
        category: 'angles',
        productId: editingProduct.id,
        slot,
      });
      setEditingProduct({
        ...editingProduct,
        customImages: { ...(editingProduct.customImages ?? {}), [slot]: asset.url },
      });
      onToast(`Uploaded ${slot.replace('Url', '')} image to VPS storage.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Invalid image.');
    }
  };

  const handlePdfUpload = async (catalogId: CatalogId, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      onToast('Please upload a valid .pdf file.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      onToast('PDF file must be 15 MB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      try {
        const res = await adminFetch(`/api/admin/pdf-upload/${encodeURIComponent(catalogId)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dataUrl: reader.result, filename: file.name }),
        });
        if (res.ok) {
          onToast(`Uploaded custom PDF for ${catalogId} to VPS storage.`);
          onRefresh();
        } else {
          const err = await res.json().catch(() => ({}));
          onToast(err.error || 'PDF upload failed.');
        }
      } catch {
        onToast('Unable to reach server to upload PDF.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRevertPdf = async (catalogId: CatalogId) => {
    try {
      const res = await adminFetch(`/api/admin/pdf-upload/${encodeURIComponent(catalogId)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        onToast(`Reverted ${catalogId} to dynamically generated protected PDF.`);
        onRefresh();
      }
    } catch {
      onToast('Unable to reach server to revert PDF.');
    }
  };

  // === MODULE 3: INQUIRIES & LEAD MANAGEMENT ===
  if (mode === 'inquiries') {
    const filtered = inquiries.filter((i) =>
      statusFilter === 'All' ? true : (i.status || 'New') === statusFilter,
    );
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black pb-4">
          <div>
            <div className="text-[11px] font-medium tracking-[0.16em] text-[#666666] uppercase">
              B2B Quotation Desk
            </div>
            <h2 className="font-display mt-1 text-2xl font-bold uppercase">
              Inquiries &amp; Lead Management ({inquiries.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-10 cursor-pointer items-center gap-2 bg-black px-5 text-[11px] font-semibold tracking-[0.1em] text-white uppercase hover:bg-[#333333]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV / Excel
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['All', ...STATUS_OPTIONS] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`cursor-pointer border px-3 py-1.5 text-[11px] font-semibold uppercase ${
                statusFilter === s
                  ? 'border-black bg-black text-white'
                  : 'border-[#D8D8D8] bg-white text-[#333333] hover:border-black'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto border border-[#E2E2E2] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-black bg-[#F2F2F2] text-[10px] tracking-[0.1em] text-[#333333] uppercase">
              <tr>
                <th className="px-4 py-3">RFQ ID</th>
                <th className="px-4 py-3">Customer / Company</th>
                <th className="px-4 py-3">Category / Qty</th>
                <th className="px-4 py-3">Country</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEEEEE]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-[#666666]">
                    No RFQs match this filter yet.
                  </td>
                </tr>
              ) : (
                filtered.map((rec) => (
                  <tr key={rec.id} className="hover:bg-[#FAFAFA]">
                    <td className="px-4 py-3 font-mono font-semibold text-black">
                      <div>{rec.id}</div>
                      {rec.designRefId && (
                        <div className="text-[10px] text-[#666666]">{rec.designRefId}</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-black">{rec.customerName}</div>
                      <div className="text-[#555555]">{rec.companyName} · {rec.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-black">{rec.category}</div>
                      <div className="text-[#555555]">Qty: {rec.quantity}</div>
                    </td>
                    <td className="px-4 py-3 text-[#333333]">{rec.destinationCountry}</td>
                    <td className="px-4 py-3">
                      <select
                        value={rec.status || 'New'}
                        onChange={(e) => handleStatusChange(rec.id, e.target.value as InquiryStatus)}
                        className="border border-black/25 bg-white px-2 py-1 text-[11px] font-semibold uppercase"
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedInquiry(rec)}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-black/25 hover:bg-black hover:text-white"
                          aria-label="Inspect lead"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteInquiry(rec.id)}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-black/25 hover:bg-black hover:text-white"
                          aria-label="Delete lead"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {selectedInquiry && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-black bg-white p-6">
              <div className="flex items-start justify-between border-b border-black pb-3">
                <div>
                  <div className="font-mono text-[11px] text-[#666666]">{selectedInquiry.id}</div>
                  <h3 className="font-display text-lg font-bold uppercase">{selectedInquiry.companyName}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedInquiry(null)}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-black/25 hover:bg-black hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {selectedInquiry.previewDataUrl && (
                <div className="mt-4 border border-[#E2E2E2] bg-[#F2F2F2] p-2">
                  <img
                    src={selectedInquiry.previewDataUrl}
                    alt="Attached studio mockup"
                    className="max-h-72 w-full object-contain"
                  />
                </div>
              )}
              <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
                <div><dt className="text-[#666666]">Name</dt><dd className="font-semibold">{selectedInquiry.customerName}</dd></div>
                <div><dt className="text-[#666666]">Email</dt><dd className="font-semibold">{selectedInquiry.email}</dd></div>
                <div><dt className="text-[#666666]">WhatsApp</dt><dd className="font-semibold">{selectedInquiry.whatsappNumber || '—'}</dd></div>
                <div><dt className="text-[#666666]">Country</dt><dd className="font-semibold">{selectedInquiry.destinationCountry}</dd></div>
                <div><dt className="text-[#666666]">Category</dt><dd className="font-semibold">{selectedInquiry.category}</dd></div>
                <div><dt className="text-[#666666]">Quantity</dt><dd className="font-semibold">{selectedInquiry.quantity}</dd></div>
                <div className="sm:col-span-2"><dt className="text-[#666666]">Product / Specs</dt><dd className="font-medium">{selectedInquiry.productDescription}</dd></div>
                <div className="sm:col-span-2"><dt className="text-[#666666]">Notes</dt><dd>{selectedInquiry.customizationRequirements || '—'}</dd></div>
              </dl>
            </div>
          </div>
        )}
      </div>
    );
  }

  // === MODULE 4: PRODUCTS & 8 CATEGORIES ===
  if (mode === 'catalog') {
    const visibleProducts = mergedProducts.filter((p) =>
      catFilter === 'all' ? true : p.categorySlug === catFilter,
    );

    const startNewProduct = () => {
      setEditingProduct({
        id: `custom-${Date.now().toString(36)}`,
        code: `MYR-${mergedProducts.length + 1}`,
        name: '',
        categorySlug: 'gym-fitness-wear',
        categoryName: 'Gym & Fitness Wear',
        shortDescription: '',
        fabricOptions: 'Nylon-Elastane Seamless / Polyester Spandex',
        gsmOptions: '140–340 GSM',
        fitOptions: 'Custom / Athletic / Oversized',
        printingEmbroidery: 'Embroidery · Screen Print · Sublimation · DTF · Silicone',
        customLogoOptions: 'Chest, back, sleeve, waistband',
        sizeCustomization: 'XS – XXL / Custom Size Chart',
        colorCustomization: 'Custom Pantone & Original Natural Colors',
        privateLabelOptions: 'Woven labels · Neck tags · Custom packaging',
        garmentType: 'tee',
        swatches: [{ name: 'Olive Green', hex: '#4B5A3E' }, { name: 'Black', hex: '#141414' }],
        isCustom: true,
      });
    };

    return (
      <div className="space-y-8">
        <div className="border-b border-black pb-4">
          <div className="text-[11px] font-medium tracking-[0.16em] text-[#666666] uppercase">
            Storefront Hierarchy
          </div>
          <h2 className="font-display mt-1 text-2xl font-bold uppercase">
            8 Categories &amp; Product Catalog Manager
          </h2>
        </div>

        {/* 8 Category Controls */}
        <div className="border border-[#E2E2E2] bg-white p-6">
          <h3 className="font-display text-xs font-bold tracking-[0.14em] uppercase">
            Category Visibility &amp; Sort Order (8 Divisions)
          </h3>
          <div className="mt-4 divide-y divide-[#EEEEEE]">
            {settings.categoryControls.map((ctrl, idx) => {
              const cat = CATEGORIES.find((c) => c.slug === ctrl.slug);
              if (!cat) return null;
              return (
                <div key={ctrl.slug} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[#666666]">{String(idx + 1).padStart(2, '0')}</span>
                    <span className="inline-block h-3 w-3 border border-black/20" style={{ backgroundColor: cat.accentHex }} />
                    <span className="font-semibold text-black">{cat.name}</span>
                    <span className="text-[#777777]">
                      ({mergedProducts.filter((p) => p.categorySlug === cat.slug).length} items)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleMoveCategory(idx, -1)}
                      disabled={idx === 0}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center border border-black/20 disabled:opacity-30"
                      aria-label="Move category up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveCategory(idx, 1)}
                      disabled={idx === settings.categoryControls.length - 1}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center border border-black/20 disabled:opacity-30"
                      aria-label="Move category down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleCategory(ctrl.slug)}
                      className={`h-7 cursor-pointer border px-3 text-[10px] font-semibold uppercase ${
                        ctrl.enabled
                          ? 'border-black bg-black text-white'
                          : 'border-[#CCCCCC] bg-white text-[#666666]'
                      }`}
                    >
                      {ctrl.enabled ? 'Enabled' : 'Hidden'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Product Manager */}
        <div className="border border-[#E2E2E2] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEEEEE] pb-4">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="font-display text-xs font-bold tracking-[0.14em] uppercase">
                Products ({visibleProducts.length})
              </h3>
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value as 'all' | CategorySlug)}
                className="border border-black/25 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="all">All 8 Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={startNewProduct}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 bg-black px-4 text-[11px] font-semibold tracking-[0.1em] text-white uppercase hover:bg-[#333333]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Product
            </button>
          </div>

          <div className="mt-4 max-h-[460px] overflow-y-auto divide-y divide-[#EEEEEE]">
            {visibleProducts.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-[#666666]">{p.code}</span>
                    <span className="font-semibold text-black">{p.name}</span>
                  </div>
                  <div className="text-[11px] text-[#666666]">
                    {p.categoryName} · {p.gsmOptions}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingProduct(p)}
                    className="h-7 cursor-pointer border border-black/25 px-2.5 text-[10px] font-semibold uppercase hover:border-black"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicateProduct(p)}
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center border border-black/25 hover:border-black"
                    aria-label="Duplicate product"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteProduct(p)}
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center border border-black/25 hover:bg-black hover:text-white"
                    aria-label="Delete product"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Product Edit Modal */}
        {editingProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-black bg-white p-6">
              <div className="flex items-center justify-between border-b border-black pb-3">
                <h3 className="font-display text-base font-bold uppercase">
                  {editingProduct.name ? `Edit ${editingProduct.name}` : 'New Catalog Product'}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-black/25"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="font-semibold uppercase">Product Title</span>
                  <input
                    value={editingProduct.name}
                    onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                    className="w-full border border-black/25 px-3 py-2"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold uppercase">SKU / Code</span>
                  <input
                    value={editingProduct.code}
                    onChange={(e) => setEditingProduct({ ...editingProduct, code: e.target.value })}
                    className="w-full border border-black/25 px-3 py-2"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold uppercase">Category</span>
                  <select
                    value={editingProduct.categorySlug}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, categorySlug: e.target.value as CategorySlug })
                    }
                    className="w-full border border-black/25 bg-white px-3 py-2"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.slug} value={c.slug}>{c.name}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold uppercase">Base GSM</span>
                  <input
                    value={editingProduct.gsmOptions}
                    onChange={(e) => setEditingProduct({ ...editingProduct, gsmOptions: e.target.value })}
                    className="w-full border border-black/25 px-3 py-2"
                  />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="font-semibold uppercase">Fabrics</span>
                  <input
                    value={editingProduct.fabricOptions}
                    onChange={(e) => setEditingProduct({ ...editingProduct, fabricOptions: e.target.value })}
                    className="w-full border border-black/25 px-3 py-2"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold uppercase">Available Sizes</span>
                  <input
                    value={editingProduct.sizeCustomization}
                    onChange={(e) => setEditingProduct({ ...editingProduct, sizeCustomization: e.target.value })}
                    className="w-full border border-black/25 px-3 py-2"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold uppercase">Customization Options</span>
                  <input
                    value={editingProduct.printingEmbroidery}
                    onChange={(e) => setEditingProduct({ ...editingProduct, printingEmbroidery: e.target.value })}
                    className="w-full border border-black/25 px-3 py-2"
                  />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="font-semibold uppercase">Short Description</span>
                  <textarea
                    rows={2}
                    value={editingProduct.shortDescription}
                    onChange={(e) => setEditingProduct({ ...editingProduct, shortDescription: e.target.value })}
                    className="w-full border border-black/25 px-3 py-2"
                  />
                </label>
              </div>

              <div className="mt-5 border-t border-[#E2E2E2] pt-4">
                <div className="text-[11px] font-semibold uppercase">Product Image Slots</div>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {(
                    [
                      ['mainUrl', 'Main Shot'],
                      ['frontUrl', 'Front View'],
                      ['backUrl', 'Back View'],
                      ['closeupUrl', 'Close-Up'],
                      ['stitchingUrl', 'Stitching'],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex cursor-pointer flex-col items-center justify-center border border-dashed border-black/35 p-2.5 text-center text-[10px] hover:border-black"
                    >
                      <Upload className="mb-1 h-3.5 w-3.5" />
                      <span>{label}</span>
                      {editingProduct.customImages?.[key] && (
                        <span className="mt-0.5 font-semibold text-black">Loaded</span>
                      )}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={(e) => handleProductImageUpload(key, e)}
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="h-10 cursor-pointer border border-black/25 px-5 text-xs font-semibold uppercase"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveProduct}
                  className="h-10 cursor-pointer bg-black px-6 text-xs font-semibold uppercase text-white hover:bg-[#333333]"
                >
                  Save Product
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // === MODULE 7: PDF CATALOG & WATERMARK SECURITY CONTROLLER ===
  if (mode === 'pdf') {
    const allCatalogIds: { id: CatalogId; label: string }[] = [
      ...CATEGORIES.map((c) => ({ id: c.slug, label: `${c.number}. ${c.name} Catalog` })),
      { id: 'master', label: '09. Comprehensive Master PDF Catalog' },
    ];

    return (
      <div className="space-y-8">
        <div className="border-b border-black pb-4">
          <div className="text-[11px] font-medium tracking-[0.16em] text-[#666666] uppercase">
            Brand Ownership &amp; Document Protection
          </div>
          <h2 className="font-display mt-1 text-2xl font-bold uppercase">
            PDF Catalog &amp; Watermark Security Controller
          </h2>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 border border-[#E2E2E2] bg-white p-6 text-xs lg:col-span-7">
            <label className="flex items-center justify-between border-b border-[#EEEEEE] pb-3">
              <span className="font-semibold uppercase">Permanent Diagonal Watermark</span>
              <input
                type="checkbox"
                checked={wmDraft.enabled}
                onChange={(e) => setWmDraft({ ...wmDraft, enabled: e.target.checked })}
                className="h-4 w-4 accent-black"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="font-semibold uppercase">Primary Watermark Text</span>
                <input
                  value={wmDraft.primaryText}
                  onChange={(e) => setWmDraft({ ...wmDraft, primaryText: e.target.value })}
                  className="w-full border border-black/25 px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold uppercase">Secondary Copyright Text</span>
                <input
                  value={wmDraft.secondaryText}
                  onChange={(e) => setWmDraft({ ...wmDraft, secondaryText: e.target.value })}
                  className="w-full border border-black/25 px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold uppercase">Opacity ({Math.round(wmDraft.opacity * 100)}%)</span>
                <input
                  type="range"
                  min={0.03}
                  max={0.35}
                  step={0.01}
                  value={wmDraft.opacity}
                  onChange={(e) => setWmDraft({ ...wmDraft, opacity: Number(e.target.value) })}
                  className="w-full accent-black"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold uppercase">Diagonal Angle ({wmDraft.angle}°)</span>
                <input
                  type="range"
                  min={0}
                  max={60}
                  step={1}
                  value={wmDraft.angle}
                  onChange={(e) => setWmDraft({ ...wmDraft, angle: Number(e.target.value) })}
                  className="w-full accent-black"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold uppercase">Font Size ({wmDraft.fontSize}pt)</span>
                <input
                  type="range"
                  min={14}
                  max={40}
                  step={1}
                  value={wmDraft.fontSize}
                  onChange={(e) => setWmDraft({ ...wmDraft, fontSize: Number(e.target.value) })}
                  className="w-full accent-black"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold uppercase">Repeat Pattern</span>
                <select
                  value={wmDraft.repeatPattern}
                  onChange={(e) =>
                    setWmDraft({
                      ...wmDraft,
                      repeatPattern: e.target.value as AdminManagedSettings['watermark']['repeatPattern'],
                    })
                  }
                  className="w-full border border-black/25 bg-white px-3 py-2"
                >
                  <option value="triple-row">Triple Diagonal Row</option>
                  <option value="diagonal-grid">Dense Diagonal Grid</option>
                  <option value="center-single">Center Single Stamp</option>
                </select>
              </label>
            </div>
            <label className="block space-y-1">
              <span className="font-semibold uppercase">Footer Copyright Notice</span>
              <input
                value={wmDraft.footerText}
                onChange={(e) => setWmDraft({ ...wmDraft, footerText: e.target.value })}
                className="w-full border border-black/25 px-3 py-2"
              />
            </label>

            <div className="grid gap-2 border-t border-[#EEEEEE] pt-3 sm:grid-cols-3">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={wmDraft.disableTextCopy}
                  onChange={(e) => setWmDraft({ ...wmDraft, disableTextCopy: e.target.checked })}
                  className="accent-black"
                />
                <span>Disable Text Copy</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={wmDraft.disableContentExtraction}
                  onChange={(e) =>
                    setWmDraft({ ...wmDraft, disableContentExtraction: e.target.checked })
                  }
                  className="accent-black"
                />
                <span>Disable Extraction</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={wmDraft.applyOwnerPassword}
                  onChange={(e) => setWmDraft({ ...wmDraft, applyOwnerPassword: e.target.checked })}
                  className="accent-black"
                />
                <span>Apply Owner Password</span>
              </label>
            </div>

            <button
              type="button"
              onClick={async () => {
                await onSaveSettings({ watermark: wmDraft });
                onToast('PDF watermark & security rules saved.');
              }}
              className="inline-flex h-10 cursor-pointer items-center gap-2 bg-black px-6 text-xs font-semibold uppercase text-white hover:bg-[#333333]"
            >
              <ShieldCheck className="h-4 w-4" />
              Save Watermark Settings
            </button>
          </div>

          {/* Live Preview Plate */}
          <div className="relative flex min-h-[300px] flex-col justify-between overflow-hidden border border-black bg-white p-6 lg:col-span-5">
            <div className="text-[10px] font-semibold tracking-[0.14em] text-[#666666] uppercase">
              Live A4 Watermark Preview
            </div>
            {wmDraft.enabled && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-around">
                {(wmDraft.repeatPattern === 'center-single' ? [0] : wmDraft.repeatPattern === 'diagonal-grid' ? [0, 1, 2, 3] : [0, 1, 2]).map((idx) => (
                  <div
                    key={idx}
                    style={{
                      opacity: wmDraft.opacity * 2.2,
                      transform: `rotate(-${wmDraft.angle}deg)`,
                      fontSize: Math.min(20, wmDraft.fontSize * 0.65),
                    }}
                    className="text-center font-display font-bold tracking-[0.12em] text-black uppercase"
                  >
                    <div>{wmDraft.primaryText}</div>
                    <div className="text-[9px] font-normal tracking-[0.08em]">
                      {wmDraft.secondaryText}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="border-t border-[#CCCCCC] pt-2 text-[9px] font-semibold text-[#333333]">
              {wmDraft.footerText}
            </div>
          </div>
        </div>

        {/* Upload / Replace 9 PDF Catalogs */}
        <div className="border border-[#E2E2E2] bg-white p-6">
          <h3 className="font-display text-xs font-bold tracking-[0.14em] uppercase">
            Upload or Replace Catalog PDFs (8 Categories + Master)
          </h3>
          <div className="mt-4 divide-y divide-[#EEEEEE] text-xs">
            {allCatalogIds.map((cat) => {
              const custom = settings.customPdfs[cat.id];
              return (
                <div key={cat.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <div className="font-semibold text-black">{cat.label}</div>
                    <div className="text-[11px] text-[#666666]">
                      {custom
                        ? `Custom PDF uploaded: ${custom.filename} (${Math.round(custom.sizeBytes / 1024)} KB)`
                        : 'Using live dynamically generated watermarked PDF'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-black px-3 text-[10px] font-semibold uppercase hover:bg-black hover:text-white">
                      <Upload className="h-3 w-3" />
                      Upload PDF
                      <input
                        type="file"
                        accept="application/pdf"
                        className="sr-only"
                        onChange={(e) => handlePdfUpload(cat.id, e)}
                      />
                    </label>
                    {custom && (
                      <button
                        type="button"
                        onClick={() => handleRevertPdf(cat.id)}
                        className="inline-flex h-8 cursor-pointer items-center gap-1 border border-black/25 px-2.5 text-[10px] font-semibold uppercase hover:border-black"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Revert
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // === MODULE 8: CONTACT & GLOBAL TRADE INFO ===
  return (
    <div className="space-y-8">
      <div className="border-b border-black pb-4">
        <div className="text-[11px] font-medium tracking-[0.16em] text-[#666666] uppercase">
          Official Channels &amp; Export Policies
        </div>
        <h2 className="font-display mt-1 text-2xl font-bold uppercase">
          Contact &amp; Global Trade Info Settings
        </h2>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 border border-[#E2E2E2] bg-white p-6 text-xs">
          <h3 className="font-display text-xs font-bold tracking-[0.14em] uppercase">
            Official Contact Links
          </h3>
          <label className="block space-y-1">
            <span className="font-semibold uppercase">WhatsApp Display Number</span>
            <input
              value={contactDraft.phoneDisplay}
              onChange={(e) => setContactDraft({ ...contactDraft, phoneDisplay: e.target.value })}
              className="w-full border border-black/25 px-3 py-2"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold uppercase">WhatsApp Direct Link</span>
            <input
              value={contactDraft.whatsappLink}
              onChange={(e) => setContactDraft({ ...contactDraft, whatsappLink: e.target.value })}
              className="w-full border border-black/25 px-3 py-2"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold uppercase">Business Email</span>
            <input
              value={contactDraft.emailAddress}
              onChange={(e) => setContactDraft({ ...contactDraft, emailAddress: e.target.value })}
              className="w-full border border-black/25 px-3 py-2"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold uppercase">Alibaba TrustPass URL</span>
            <input
              value={contactDraft.alibabaUrl}
              onChange={(e) => setContactDraft({ ...contactDraft, alibabaUrl: e.target.value })}
              className="w-full border border-black/25 px-3 py-2"
            />
          </label>
        </div>

        <div className="space-y-4 border border-[#E2E2E2] bg-white p-6 text-xs">
          <h3 className="font-display text-xs font-bold tracking-[0.14em] uppercase">
            Inquiry Routing &amp; DDP Shipping Copy
          </h3>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={tradeDraft.requireCompanyName}
                onChange={(e) => setTradeDraft({ ...tradeDraft, requireCompanyName: e.target.checked })}
                className="accent-black"
              />
              <span>Require Company Name</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={tradeDraft.requireWhatsappNumber}
                onChange={(e) => setTradeDraft({ ...tradeDraft, requireWhatsappNumber: e.target.checked })}
                className="accent-black"
              />
              <span>Require WhatsApp Number</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={tradeDraft.requireDestinationCountry}
                onChange={(e) => setTradeDraft({ ...tradeDraft, requireDestinationCountry: e.target.checked })}
                className="accent-black"
              />
              <span>Require Destination Country</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={tradeDraft.enableReferenceUploads}
                onChange={(e) => setTradeDraft({ ...tradeDraft, enableReferenceUploads: e.target.checked })}
                className="accent-black"
              />
              <span>Enable Reference Uploads</span>
            </label>
          </div>
          <label className="block space-y-1">
            <span className="font-semibold uppercase">Inquiry Routing Note</span>
            <input
              value={tradeDraft.inquiryRoutingNote}
              onChange={(e) => setTradeDraft({ ...tradeDraft, inquiryRoutingNote: e.target.value })}
              className="w-full border border-black/25 px-3 py-2"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold uppercase">Shipping Summary</span>
            <textarea
              rows={2}
              value={tradeDraft.shippingSummary}
              onChange={(e) => setTradeDraft({ ...tradeDraft, shippingSummary: e.target.value })}
              className="w-full border border-black/25 px-3 py-2"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold uppercase">DDP Availability Text</span>
            <textarea
              rows={2}
              value={tradeDraft.ddpAvailabilityText}
              onChange={(e) => setTradeDraft({ ...tradeDraft, ddpAvailabilityText: e.target.value })}
              className="w-full border border-black/25 px-3 py-2"
            />
          </label>
        </div>
      </div>

      <button
        type="button"
        onClick={async () => {
          await onSaveSettings({ contact: contactDraft, trade: tradeDraft });
          onToast('Contact & global trade settings updated.');
        }}
        className="h-11 cursor-pointer bg-black px-8 text-xs font-semibold tracking-[0.12em] uppercase text-white hover:bg-[#333333]"
      >
        Save Contact &amp; Trade Settings
      </button>
    </div>
  );
};
