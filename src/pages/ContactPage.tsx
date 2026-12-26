import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Copy, Mail, MessageCircle, Settings2, Trash2, Upload } from 'lucide-react';
import { sanitizeExternalUrl } from '../components/OfficialContactBar';
import { CATEGORIES, OFFICIAL_CONTACT } from '../data/catalogData';
import { ContactConfig, InquiryRecord } from '../types/catalog';
import { syncInquiryToServer } from '../utils/analytics';

interface ContactPageProps {
  contact: ContactConfig;
  onUpdateContact: (next: ContactConfig) => void;
  prefillCategory?: string;
  prefillProduct?: string;
  prefillColor?: string;
  onToast: (message: string) => void;
}

const INQUIRIES_STORAGE_KEY = 'mayrova_saved_inquiries_v1';

interface UploadedPreview {
  name: string;
  dataUrl: string;
}

export const ContactPage: React.FC<ContactPageProps> = ({
  contact,
  onUpdateContact,
  prefillCategory = '',
  prefillProduct = '',
  prefillColor = '',
  onToast,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState(prefillCategory || CATEGORIES[0].name);
  const [productDescription, setProductDescription] = useState(
    prefillProduct
      ? `${prefillProduct}${prefillColor ? ` — Preferred color: ${prefillColor}` : ''}`
      : '',
  );
  const [quantity, setQuantity] = useState('');
  const [destinationCountry, setDestinationCountry] = useState('');
  const [customizationRequirements, setCustomizationRequirements] = useState('');
  const [uploads, setUploads] = useState<UploadedPreview[]>([]);
  const [submittedRecord, setSubmittedRecord] = useState<InquiryRecord | null>(null);
  const [savedInquiries, setSavedInquiries] = useState<InquiryRecord[]>([]);

  const [editingChannels, setEditingChannels] = useState(false);
  const [draftWhatsapp, setDraftWhatsapp] = useState(contact.whatsappLink);
  const [draftEmail, setDraftEmail] = useState(contact.emailAddress);
  const [draftAlibaba, setDraftAlibaba] = useState(contact.alibabaUrl);
  const [draftWebsite, setDraftWebsite] = useState(contact.websiteUrl);

  useEffect(() => {
    if (prefillCategory) setCategory(prefillCategory);
    if (prefillProduct) {
      setProductDescription(
        `${prefillProduct}${prefillColor ? ` — Preferred color: ${prefillColor}` : ''}`,
      );
    }
  }, [prefillCategory, prefillProduct, prefillColor]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(INQUIRIES_STORAGE_KEY);
      if (raw) setSavedInquiries(JSON.parse(raw));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 5);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setUploads((prev) => [
            ...prev.slice(0, 4),
            { name: file.name, dataUrl: reader.result as string },
          ]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const buildSummaryText = (rec: InquiryRecord) =>
    [
      `MAYROVA INDUSTRIES — MANUFACTURING INQUIRY (${rec.id})`,
      `Name: ${rec.customerName}`,
      `Company: ${rec.companyName}`,
      `Email: ${rec.email}`,
      `Category: ${rec.category}`,
      `Product: ${rec.productDescription}`,
      `Order Quantity: ${rec.quantity}`,
      `Destination Country: ${rec.destinationCountry}`,
      `Customization: ${rec.customizationRequirements || 'Standard private label inquiry'}`,
      rec.referenceImageNames.length
        ? `Reference Files: ${rec.referenceImageNames.join(', ')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const record: InquiryRecord = {
      id: `RFQ-${String(Date.now()).slice(-6)}`,
      submittedAt: new Date().toLocaleString(),
      customerName: customerName.trim(),
      companyName: companyName.trim(),
      email: email.trim(),
      category,
      productDescription: productDescription.trim(),
      quantity: quantity.trim(),
      destinationCountry: destinationCountry.trim(),
      customizationRequirements: customizationRequirements.trim(),
      referenceImageNames: uploads.map((u) => u.name),
      source: 'contact-form',
      status: 'New',
    };
    const next = [record, ...savedInquiries].slice(0, 10);
    setSavedInquiries(next);
    setSubmittedRecord(record);
    try {
      localStorage.setItem(INQUIRIES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    syncInquiryToServer(record as unknown as Record<string, unknown>);
    onToast(`Inquiry ${record.id} submitted to Mayrova Industries.`);
  };

  const handleSaveChannels = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: ContactConfig = {
      whatsappLink: draftWhatsapp.trim(),
      emailAddress: draftEmail.trim(),
      alibabaUrl: draftAlibaba.trim(),
      websiteUrl: draftWebsite.trim(),
      phoneDisplay: draftWhatsapp.trim() || '[WHATSAPP BUSINESS NUMBER]',
    };
    onUpdateContact(cleaned);
    setEditingChannels(false);
    onToast('Contact channels updated for website & generated PDFs.');
  };

  const handleCopySummary = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast('Inquiry summary copied to clipboard.');
    } catch {
      onToast('Unable to copy automatically.');
    }
  };

  return (
    <div className="view-enter bg-white text-black">
      {/* Header */}
      <section className="border-b border-[#E2E2E2]">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-6 px-6 py-16 lg:flex-row lg:items-end lg:px-10">
          <div>
            <div className="text-xs font-medium tracking-[0.18em] text-[#666666] uppercase">
              Contact &amp; Customer Inquiry · Sialkot, Pakistan
            </div>
            <h1 className="text-balance font-display mt-4 text-[clamp(2.2rem,4vw,3.6rem)] leading-[1.04] font-bold tracking-[-0.03em] uppercase">
              Direct Manufacturing Desk
            </h1>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#444444]">
              Reach our team through WhatsApp, Email, or Alibaba, or submit a structured custom manufacturing quote request below.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDraftWhatsapp(contact.whatsappLink);
              setDraftEmail(contact.emailAddress);
              setDraftAlibaba(contact.alibabaUrl);
              setDraftWebsite(contact.websiteUrl);
              setEditingChannels((prev) => !prev);
            }}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap border border-black/25 px-4 text-xs font-semibold tracking-[0.1em] text-black uppercase hover:border-black"
          >
            <Settings2 className="h-3.5 w-3.5" />
            {editingChannels ? 'Close Link Setup' : 'Edit Live Contact Links'}
          </button>
        </div>
      </section>

      {/* Editable Live Contact Links Panel (replaces fake links with real configurable URLs) */}
      {editingChannels && (
        <section className="border-b border-[#E2E2E2] bg-[#F2F2F2]">
          <form
            onSubmit={handleSaveChannels}
            className="mx-auto grid max-w-[1440px] gap-4 px-6 py-8 sm:grid-cols-2 lg:grid-cols-5 lg:px-10"
          >
            <div>
              <label className="block text-[11px] font-semibold tracking-[0.1em] uppercase">
                WhatsApp URL
              </label>
              <input
                type="url"
                value={draftWhatsapp}
                onChange={(e) => setDraftWhatsapp(e.target.value)}
                placeholder="https://wa.me/92300..."
                className="mt-1.5 h-10 w-full border border-black/25 bg-white px-3 text-xs focus:border-black focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold tracking-[0.1em] uppercase">
                Business Email
              </label>
              <input
                type="email"
                value={draftEmail}
                onChange={(e) => setDraftEmail(e.target.value)}
                placeholder="sales@yourcompany.com"
                className="mt-1.5 h-10 w-full border border-black/25 bg-white px-3 text-xs focus:border-black focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold tracking-[0.1em] uppercase">
                Alibaba Profile URL
              </label>
              <input
                type="url"
                value={draftAlibaba}
                onChange={(e) => setDraftAlibaba(e.target.value)}
                placeholder="https://yourcompany.en.alibaba.com"
                className="mt-1.5 h-10 w-full border border-black/25 bg-white px-3 text-xs focus:border-black focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold tracking-[0.1em] uppercase">
                Website URL (for PDFs)
              </label>
              <input
                type="url"
                value={draftWebsite}
                onChange={(e) => setDraftWebsite(e.target.value)}
                placeholder="https://mayrovaindustries.com"
                className="mt-1.5 h-10 w-full border border-black/25 bg-white px-3 text-xs focus:border-black focus:outline-none"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="h-10 w-full cursor-pointer bg-black px-5 text-xs font-semibold tracking-[0.12em] text-white uppercase hover:bg-[#333333]"
              >
                Save Links
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Three Official Direct Channels */}
      <section className="border-b border-[#E2E2E2]">
        <div className="mx-auto grid max-w-[1440px] gap-px bg-[#E2E2E2] md:grid-cols-3">
          {/* WhatsApp */}
          <div className="flex flex-col justify-between bg-white p-8 lg:p-10">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-[0.16em] text-[#555555] uppercase">
                  WhatsApp Direct
                </span>
                <MessageCircle className="h-5 w-5 text-black" strokeWidth={1.5} />
              </div>
              <p className="mt-4 font-display text-lg font-bold text-black tabular-nums">
                {OFFICIAL_CONTACT.whatsappDisplay}
              </p>
              <p className="mt-1 break-all text-xs text-[#555555]">
                {sanitizeExternalUrl(contact.whatsappLink, OFFICIAL_CONTACT.whatsappLink)}
              </p>
            </div>
            <a
              href={sanitizeExternalUrl(contact.whatsappLink, OFFICIAL_CONTACT.whatsappLink)}
              target="_blank"
              rel="noreferrer"
              className="mt-8 inline-flex h-12 items-center justify-center gap-2 bg-black px-5 text-xs font-semibold tracking-[0.11em] text-white uppercase hover:bg-[#333333]"
            >
              Contact Us on WhatsApp
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>

          {/* Email */}
          <div className="flex flex-col justify-between bg-white p-8 lg:p-10">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-[0.16em] text-[#555555] uppercase">
                  Business Email
                </span>
                <Mail className="h-5 w-5 text-black" strokeWidth={1.5} />
              </div>
              <p className="mt-4 break-all font-display text-lg font-bold text-black">
                {contact.emailAddress || OFFICIAL_CONTACT.emailAddress}
              </p>
              <p className="mt-1 text-xs text-[#555555]">
                Opens your default email application
              </p>
            </div>
            <a
              href={`mailto:${contact.emailAddress || OFFICIAL_CONTACT.emailAddress}?subject=${encodeURIComponent(
                'Mayrova Industries — Custom Apparel Inquiry',
              )}`}
              className="mt-8 inline-flex h-12 items-center justify-center gap-2 bg-black px-5 text-xs font-semibold tracking-[0.11em] text-white uppercase hover:bg-[#333333]"
            >
              Send Us an Email
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>

          {/* Alibaba */}
          <div className="flex flex-col justify-between bg-white p-8 lg:p-10">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-[0.16em] text-[#555555] uppercase">
                  Alibaba TrustPass
                </span>
                <ArrowUpRight className="h-5 w-5 text-black" strokeWidth={1.5} />
              </div>
              <p className="mt-4 font-display text-lg font-bold text-black">
                Verified Profile Link
              </p>
              <p className="mt-1 break-all text-xs text-[#555555]">
                {sanitizeExternalUrl(contact.alibabaUrl, OFFICIAL_CONTACT.alibabaUrl)}
              </p>
            </div>
            <a
              href={sanitizeExternalUrl(contact.alibabaUrl, OFFICIAL_CONTACT.alibabaUrl)}
              target="_blank"
              rel="noreferrer"
              className="mt-8 inline-flex h-12 items-center justify-center gap-2 bg-black px-5 text-xs font-semibold tracking-[0.11em] text-white uppercase hover:bg-[#333333]"
            >
              Visit Our Alibaba Profile
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      {/* Request a Quote Form */}
      <section className="mx-auto max-w-[1440px] px-6 py-16 lg:px-10 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-bold uppercase">Request a Quote</h2>
            <p className="mt-2 text-sm text-[#555555]">
              Complete the specification sheet below to prepare a structured RFQ summary ready to copy, email, or send directly via WhatsApp.
            </p>

            {submittedRecord && (
              <div className="mt-6 border border-black bg-[#F2F2F2] p-6">
                <div className="flex items-center gap-2 text-xs font-bold tracking-[0.12em] uppercase">
                  <Check className="h-4 w-4" />
                  Inquiry Prepared · {submittedRecord.id}
                </div>
                <pre className="mt-3 overflow-x-auto whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[#222222]">
                  {buildSummaryText(submittedRecord)}
                </pre>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopySummary(buildSummaryText(submittedRecord))}
                    className="inline-flex h-10 cursor-pointer items-center gap-1.5 bg-black px-4 text-xs font-semibold tracking-[0.1em] text-white uppercase"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy RFQ Summary
                  </button>
                  {contact.emailAddress && (
                    <a
                      href={`mailto:${contact.emailAddress}?subject=${encodeURIComponent(
                        `RFQ ${submittedRecord.id} — ${submittedRecord.category}`,
                      )}&body=${encodeURIComponent(buildSummaryText(submittedRecord))}`}
                      className="inline-flex h-10 items-center gap-1.5 border border-black bg-white px-4 text-xs font-semibold tracking-[0.1em] text-black uppercase"
                    >
                      Open in Email
                    </a>
                  )}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="rfq-name" className="block text-xs font-semibold uppercase">
                    Customer Name *
                  </label>
                  <input
                    id="rfq-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full name"
                    className="mt-1.5 h-11 w-full border border-black/25 bg-white px-3.5 text-sm focus:border-black focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="rfq-company" className="block text-xs font-semibold uppercase">
                    Company Name *
                  </label>
                  <input
                    id="rfq-company"
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Brand or business name"
                    className="mt-1.5 h-11 w-full border border-black/25 bg-white px-3.5 text-sm focus:border-black focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="rfq-email" className="block text-xs font-semibold uppercase">
                    Email Address *
                  </label>
                  <input
                    id="rfq-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="buyer@brand.com"
                    className="mt-1.5 h-11 w-full border border-black/25 bg-white px-3.5 text-sm focus:border-black focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="rfq-category" className="block text-xs font-semibold uppercase">
                    Product Category *
                  </label>
                  <select
                    id="rfq-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1.5 h-11 w-full cursor-pointer border border-black/25 bg-white px-3.5 text-sm focus:border-black focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.slug} value={c.name}>
                        {c.number} — {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="rfq-product" className="block text-xs font-semibold uppercase">
                  Product Description *
                </label>
                <input
                  id="rfq-product"
                  type="text"
                  required
                  value={productDescription}
                  onChange={(e) => setProductDescription(e.target.value)}
                  placeholder="e.g., Custom Oversized Hoodie, Football Jerseys, Riding Breeches"
                  className="mt-1.5 h-11 w-full border border-black/25 bg-white px-3.5 text-sm focus:border-black focus:outline-none"
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="rfq-qty" className="block text-xs font-semibold uppercase">
                    Order Quantity *
                  </label>
                  <input
                    id="rfq-qty"
                    type="text"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="e.g., 250 pcs per style"
                    className="mt-1.5 h-11 w-full border border-black/25 bg-white px-3.5 text-sm focus:border-black focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="rfq-country" className="block text-xs font-semibold uppercase">
                    Destination Country *
                  </label>
                  <input
                    id="rfq-country"
                    type="text"
                    required
                    value={destinationCountry}
                    onChange={(e) => setDestinationCountry(e.target.value)}
                    placeholder="e.g., United Kingdom, Germany, USA"
                    className="mt-1.5 h-11 w-full border border-black/25 bg-white px-3.5 text-sm focus:border-black focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="rfq-custom" className="block text-xs font-semibold uppercase">
                  Customization Requirements
                </label>
                <textarea
                  id="rfq-custom"
                  rows={4}
                  value={customizationRequirements}
                  onChange={(e) => setCustomizationRequirements(e.target.value)}
                  placeholder="Fabric preference, target GSM, size chart, printing/embroidery, woven labels, neck tags, custom packaging..."
                  className="mt-1.5 w-full border border-black/25 bg-white p-3.5 text-sm focus:border-black focus:outline-none"
                />
              </div>

              {/* Upload Design / Reference Images */}
              <div>
                <label className="block text-xs font-semibold uppercase">
                  Upload Design / Reference Images
                </label>
                <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 border border-dashed border-black/35 bg-[#F8F8F8] px-4 py-6 text-xs font-medium text-[#333333] transition-colors hover:border-black hover:bg-[#F2F2F2]">
                  <Upload className="h-4 w-4" />
                  <span>Attach PNG, JPG, or reference images (up to 5 files)</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
                {uploads.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-3">
                    {uploads.map((u, idx) => (
                      <div key={`${u.name}-${idx}`} className="relative h-20 w-20 border border-black/20">
                        <img
                          src={u.dataUrl}
                          alt={u.name}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setUploads((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute top-1 right-1 flex h-5 w-5 cursor-pointer items-center justify-center bg-black text-white"
                          aria-label={`Remove ${u.name}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="inline-flex h-12 cursor-pointer items-center justify-center bg-black px-8 text-xs font-semibold tracking-[0.14em] text-white uppercase transition-colors hover:bg-[#333333]"
              >
                Submit Your Inquiry
              </button>
            </form>
          </div>

          {/* Right column: saved inquiry drafts & notes */}
          <div className="space-y-8 lg:col-span-5">
            <div className="border border-[#E2E2E2] bg-[#F2F2F2] p-7">
              <h3 className="font-display text-sm font-bold tracking-[0.12em] uppercase">
                Inquiry Checklist
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#333333]">
                <li>· Confirm category and target garment silhouettes</li>
                <li>· Share original colorway codes or reference images</li>
                <li>· Indicate preferred fabric &amp; GSM range (if known)</li>
                <li>· Specify branding: print, embroidery, woven/neck labels</li>
                <li>· Provide destination country for freight / DDP review</li>
              </ul>
            </div>

            {savedInquiries.length > 0 && (
              <div className="border border-[#E2E2E2] bg-white p-7">
                <h3 className="font-display text-sm font-bold tracking-[0.12em] uppercase">
                  Saved Inquiry History ({savedInquiries.length})
                </h3>
                <div className="mt-4 divide-y divide-[#EEEEEE]">
                  {savedInquiries.map((rec) => (
                    <div key={rec.id} className="py-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-semibold text-black">{rec.id}</span>
                        <span className="text-[#777777]">{rec.category}</span>
                      </div>
                      <div className="mt-1 font-medium text-[#222222]">{rec.productDescription}</div>
                      <div className="mt-0.5 text-[#666666]">
                        {rec.quantity} · {rec.destinationCountry}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
