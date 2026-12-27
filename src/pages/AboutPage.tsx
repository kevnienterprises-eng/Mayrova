import React from 'react';
import { ArrowRight } from 'lucide-react';
import { OfficialContactBar } from '../components/OfficialContactBar';
import { BRAND_LOGO_PATH, CATEGORIES, OFFICIAL_CONTACT, TARGET_CUSTOMERS } from '../data/catalogData';
import { ApparelCategory, AppRoute, ContactConfig } from '../types/catalog';

interface AboutPageProps {
  contact: ContactConfig;
  categories?: ApparelCategory[];
  onNavigate: (route: AppRoute) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({
  contact,
  categories = CATEGORIES,
  onNavigate,
}) => {
  const totalItems = categories.reduce((sum, cat) => sum + cat.products.length, 0);
  const companyDetails = [
    ['Company Name', 'Mayrova Industries'],
    ['Business Type', 'Custom Apparel Manufacturer & Wholesale Supplier'],
    ['Location', 'Sialkot, Pakistan'],
    ['Business Model', 'B2B Custom Apparel Manufacturing, OEM, ODM, Private Label & Wholesale Supply'],
    ['WhatsApp Direct', OFFICIAL_CONTACT.whatsappDisplay],
    ['Business Email', contact.emailAddress || OFFICIAL_CONTACT.emailAddress],
    ['Alibaba TrustPass', contact.alibabaUrl || OFFICIAL_CONTACT.alibabaUrl],
    ['Product Divisions', `${categories.length} Core Apparel Categories (${totalItems} Catalog Silhouettes)`],
  ];

  return (
    <div className="view-enter bg-white text-black">
      {/* Editorial Intro Header */}
      <section className="border-b border-[#E2E2E2]">
        <div className="mx-auto max-w-[1440px] px-6 py-16 lg:px-10 lg:py-24">
          <div className="grid items-start gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="text-xs font-medium tracking-[0.18em] text-[#666666] uppercase">
                About Mayrova Industries · Sialkot, Pakistan
              </div>
              <h1 className="text-balance font-display mt-4 text-[clamp(2.2rem,4vw,3.6rem)] leading-[1.05] font-bold tracking-[-0.03em] text-black uppercase">
                Made to Your Vision
              </h1>
              <div className="mt-8 space-y-5 text-[16px] leading-[1.7] text-[#222222]">
                <p>
                  Mayrova Industries is a custom apparel manufacturing company specializing in the production of diverse clothing collections for international brands, wholesalers and businesses.
                </p>
                <p>
                  From sportswear and streetwear to equestrian apparel, workwear and combat sports clothing, we provide customized manufacturing solutions designed around our clients’ requirements.
                </p>
                <p>
                  Our focus is on product development, fabric selection, customized designs, private labeling and reliable manufacturing partnerships.
                </p>
              </div>

              <div className="mt-10 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'capabilities' })}
                  className="inline-flex h-12 cursor-pointer items-center gap-2 bg-black px-7 text-xs font-semibold tracking-[0.14em] text-white uppercase transition-colors hover:bg-[#333333]"
                >
                  Manufacturing &amp; QC
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'contact' })}
                  className="inline-flex h-12 cursor-pointer items-center border border-black px-7 text-xs font-semibold tracking-[0.14em] text-black uppercase transition-colors hover:bg-[#F2F2F2]"
                >
                  Contact Our Team
                </button>
              </div>
              <OfficialContactBar contact={contact} className="mt-6" compact />
            </div>

            <div className="border border-[#E2E2E2] bg-[#F2F2F2] p-8 lg:col-span-5">
              <div className="flex items-center gap-4 border-b border-black/15 pb-6">
                <img
                  src={BRAND_LOGO_PATH}
                  alt="Mayrova Industries emblem"
                  referrerPolicy="no-referrer"
                  className="h-16 w-16 rounded-full border border-black/15 object-cover"
                />
                <div>
                  <div className="font-display text-base font-bold tracking-[0.14em] uppercase">
                    Mayrova Industries
                  </div>
                  <div className="mt-1 text-xs text-[#555555]">
                    Your Vision. Our Manufacturing Expertise.
                  </div>
                </div>
              </div>

              <h2 className="mt-6 text-xs font-semibold tracking-[0.14em] text-[#555555] uppercase">
                Company Profile Sheet
              </h2>
              <dl className="mt-4 divide-y divide-black/10 text-sm">
                {companyDetails.map(([label, value]) => (
                  <div key={label} className="py-3">
                    <dt className="text-xs text-[#666666]">{label}</dt>
                    <dd className="mt-0.5 font-medium text-black">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* Target Customers */}
      <section className="border-b border-[#E2E2E2] bg-black text-white">
        <div className="mx-auto max-w-[1440px] px-6 py-16 lg:px-10 lg:py-20">
          <div className="text-xs font-medium tracking-[0.18em] text-neutral-400 uppercase">
            Who We Partner With
          </div>
          <h2 className="font-display mt-3 text-3xl font-bold tracking-[-0.02em] uppercase">
            Built for Global Apparel Buyers
          </h2>

          <div className="mt-10 grid gap-px bg-white/15 sm:grid-cols-2 lg:grid-cols-3">
            {TARGET_CUSTOMERS.map((buyer, idx) => (
              <div key={buyer} className="bg-black p-6">
                <div className="font-mono text-xs text-neutral-500 tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </div>
                <div className="font-display mt-2 text-lg font-semibold text-white">{buyer}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Seven Divisions quick directory */}
      <section className="mx-auto max-w-[1440px] px-6 py-16 lg:px-10">
        <h2 className="font-display text-2xl font-bold uppercase">Our Product Divisions</h2>
        <div className="mt-8 divide-y divide-[#E2E2E2] border-y border-[#E2E2E2]">
          {categories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => onNavigate({ view: 'category', slug: cat.slug })}
              className="flex w-full cursor-pointer items-center justify-between gap-4 py-5 text-left transition-colors hover:bg-[#F2F2F2] sm:px-3"
            >
              <div className="flex items-center gap-5">
                <span className="font-mono text-xs text-[#666666] tabular-nums">{cat.number}</span>
                <div>
                  <div className="font-display text-lg font-bold text-black uppercase">
                    {cat.name}
                  </div>
                  <div className="text-xs text-[#555555]">{cat.tagline}</div>
                </div>
              </div>
              <div className="hidden items-center gap-3 text-xs font-medium text-[#333333] sm:flex">
                <span className="tabular-nums">{cat.products.length} items</span>
                <ArrowRight className="h-4 w-4" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
