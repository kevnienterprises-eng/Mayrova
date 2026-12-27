import React from 'react';
import { ArrowUpRight, Mail, MessageCircle } from 'lucide-react';
import { BRAND_LOGO_PATH, CATEGORIES, OFFICIAL_CONTACT } from '../data/catalogData';
import { sanitizeExternalUrl } from './OfficialContactBar';
import { ApparelCategory, AppRoute, ContactConfig } from '../types/catalog';
import { trackEvent } from '../utils/analytics';

interface FooterProps {
  contact: ContactConfig;
  categories?: ApparelCategory[];
  onNavigate: (route: AppRoute) => void;
}

export const Footer: React.FC<FooterProps> = ({
  contact,
  categories = CATEGORIES,
  onNavigate,
}) => {
  const whatsappUrl = sanitizeExternalUrl(contact.whatsappLink, OFFICIAL_CONTACT.whatsappLink);
  const alibabaUrl = sanitizeExternalUrl(contact.alibabaUrl, OFFICIAL_CONTACT.alibabaUrl);
  const email = (contact.emailAddress || OFFICIAL_CONTACT.emailAddress).trim();
  const mailtoUrl = `mailto:${encodeURIComponent(email).replace(/%40/g, '@')}`;

  return (
    <footer className="border-t border-[#262626] bg-black text-white">
      <div className="mx-auto max-w-[1440px] px-6 py-16 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Brand block */}
          <div className="lg:col-span-4">
            <div className="flex items-center gap-3">
              <img
                src={BRAND_LOGO_PATH}
                alt="Mayrova Industries emblem"
                referrerPolicy="no-referrer"
                className="h-9 w-9 rounded-full border border-white/25 object-cover"
              />
              <div>
                <div className="font-display text-sm font-bold tracking-[0.18em] uppercase">
                  Mayrova Industries
                </div>
                <div className="text-xs text-neutral-400">Sialkot, Pakistan</div>
              </div>
            </div>
            <p className="mt-5 font-display text-sm font-medium text-white">
              Your Vision. Our Manufacturing Expertise.
            </p>
            <p className="mt-1.5 text-xs tracking-[0.04em] text-neutral-400">
              Custom Apparel Manufacturing | Private Label | Worldwide Supply
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate({ view: 'contact' })}
                className="cursor-pointer whitespace-nowrap bg-white px-4 py-2.5 text-xs font-semibold tracking-[0.12em] text-black uppercase transition-colors hover:bg-neutral-200"
              >
                Request Quote
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ view: 'flipbook', catalogId: 'master' })}
                className="cursor-pointer whitespace-nowrap border border-white/30 px-4 py-2.5 text-xs font-semibold tracking-[0.12em] text-white uppercase transition-colors hover:border-white"
              >
                Open Flipbook
              </button>
            </div>
          </div>

          {/* 7 Categories */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold tracking-[0.16em] text-neutral-400 uppercase">
              Product Categories
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {categories.map((cat) => (
                <li key={cat.slug}>
                  <button
                    type="button"
                    onClick={() => onNavigate({ view: 'category', slug: cat.slug })}
                    className="cursor-pointer text-neutral-200 transition-colors hover:text-white hover:underline"
                  >
                    <span className="mr-2 font-mono text-xs text-neutral-500 tabular-nums">{cat.number}</span>
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Portfolio links */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold tracking-[0.16em] text-neutral-400 uppercase">
              Catalog Links
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-neutral-200">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'home' })}
                  className="cursor-pointer hover:text-white hover:underline"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'about' })}
                  className="cursor-pointer hover:text-white hover:underline"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'capabilities' })}
                  className="cursor-pointer hover:text-white hover:underline"
                >
                  Manufacturing &amp; QC
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'catalogs' })}
                  className="cursor-pointer hover:text-white hover:underline"
                >
                  PDF Catalogs (9)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'flipbook', catalogId: 'master' })}
                  className="cursor-pointer hover:text-white hover:underline"
                >
                  Interactive Flipbook
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'studio' })}
                  className="cursor-pointer font-medium text-white hover:underline"
                >
                  Custom Design Studio
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'admin', section: 'overview' })}
                  className="cursor-pointer text-neutral-300 hover:text-white hover:underline"
                >
                  Admin Control Center
                </button>
              </li>
            </ul>
          </div>

          {/* Official Direct Channels */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold tracking-[0.16em] text-neutral-400 uppercase">
              Official Contact
            </h3>
            <ul className="mt-4 space-y-3.5 text-sm">
              <li>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackEvent('click_whatsapp', { label: 'Footer' })}
                  className="flex items-start gap-2.5 text-neutral-200 transition-colors hover:text-white hover:underline"
                >
                  <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-white" />
                  <span>
                    <span className="block text-[11px] text-neutral-400 uppercase">WhatsApp</span>
                    <span className="font-medium tabular-nums">{OFFICIAL_CONTACT.whatsappDisplay}</span>
                  </span>
                </a>
              </li>
              <li>
                <a
                  href={mailtoUrl}
                  onClick={() => trackEvent('click_email', { label: 'Footer' })}
                  className="flex items-start gap-2.5 text-neutral-200 transition-colors hover:text-white hover:underline"
                >
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-white" />
                  <span>
                    <span className="block text-[11px] text-neutral-400 uppercase">Email</span>
                    <span className="break-all font-medium">{email}</span>
                  </span>
                </a>
              </li>
              <li>
                <a
                  href={alibabaUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackEvent('click_alibaba', { label: 'Footer' })}
                  className="flex items-start gap-2.5 text-neutral-200 transition-colors hover:text-white hover:underline"
                >
                  <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-white" />
                  <span>
                    <span className="block text-[11px] text-neutral-400 uppercase">Alibaba TrustPass</span>
                    <span className="break-all text-xs font-medium">{alibabaUrl}</span>
                  </span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#262626] pt-6 text-xs text-neutral-400 sm:flex-row sm:items-center">
          <div>© {new Date().getFullYear()} MAYROVA INDUSTRIES | OFFICIAL PRODUCT CATALOG | ALL RIGHTS RESERVED</div>
          <div>Sialkot, Pakistan · OEM · ODM · Private Label</div>
        </div>
      </div>
    </footer>
  );
};
