import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { BRAND_LOGO_PATH, OFFICIAL_CONTACT } from '../data/catalogData';
import { AppRoute, CategorySlug, ContactConfig } from '../types/catalog';
import { trackEvent } from '../utils/analytics';
import { sanitizeExternalUrl } from './OfficialContactBar';

interface HeaderProps {
  route: AppRoute;
  contact?: ContactConfig;
  firstCategorySlug?: CategorySlug;
  onNavigate: (route: AppRoute) => void;
}

export const Header: React.FC<HeaderProps> = ({
  route,
  contact,
  firstCategorySlug = 'sportswear',
  onNavigate,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const whatsappUrl = sanitizeExternalUrl(contact?.whatsappLink, OFFICIAL_CONTACT.whatsappLink);
  const alibabaUrl = sanitizeExternalUrl(contact?.alibabaUrl, OFFICIAL_CONTACT.alibabaUrl);
  const email = (contact?.emailAddress || OFFICIAL_CONTACT.emailAddress).trim();
  const mailtoUrl = `mailto:${encodeURIComponent(email).replace(/%40/g, '@')}`;

  const navItems: { label: string; target: AppRoute; active: boolean }[] = [
    {
      label: 'Categories',
      target: { view: 'category', slug: firstCategorySlug },
      active: route.view === 'category' || route.view === 'product',
    },
    { label: 'About', target: { view: 'about' }, active: route.view === 'about' },
    {
      label: 'Capabilities',
      target: { view: 'capabilities' },
      active: route.view === 'capabilities',
    },
    {
      label: 'Flipbook',
      target: { view: 'flipbook', catalogId: 'master' },
      active: route.view === 'flipbook',
    },
    {
      label: 'Design Studio',
      target: { view: 'studio' },
      active: route.view === 'studio',
    },
    { label: 'Catalogs', target: { view: 'catalogs' }, active: route.view === 'catalogs' },
  ];

  const handleGo = (target: AppRoute) => {
    onNavigate(target);
    setMobileOpen(false);
  };

  return (
    <>
      {/* Non-sticky slim official contact line (scrolls away cleanly so mobile sticky cap stays low) */}
      <div className="border-b border-[#262626] bg-black text-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-6 gap-y-1 px-6 py-1.5 text-[11px] lg:px-10">
          <div className="hidden text-neutral-300 sm:block">
            Sialkot, Pakistan · Custom Apparel Manufacturing · Private Label
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-neutral-200">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => trackEvent('click_whatsapp', { label: 'Header' })}
              className="whitespace-nowrap hover:text-white hover:underline"
            >
              WhatsApp: {OFFICIAL_CONTACT.whatsappDisplay}
            </a>
            <span aria-hidden="true" className="text-neutral-600">·</span>
            <a
              href={mailtoUrl}
              onClick={() => trackEvent('click_email', { label: 'Header' })}
              className="whitespace-nowrap hover:text-white hover:underline"
            >
              {email}
            </a>
            <span aria-hidden="true" className="hidden text-neutral-600 md:inline">·</span>
            <a
              href={alibabaUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => trackEvent('click_alibaba', { label: 'Header' })}
              className="hidden whitespace-nowrap hover:text-white hover:underline md:inline"
            >
              Alibaba TrustPass
            </a>
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-[#E2E2E2] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-6 lg:px-10">
        {/* Zone 1: Single-line Brand wordmark */}
        <button
          type="button"
          onClick={() => handleGo({ view: 'home' })}
          className="flex shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
          aria-label="Mayrova Industries Home"
        >
          <img
            src={BRAND_LOGO_PATH}
            alt=""
            referrerPolicy="no-referrer"
            className="h-7 w-7 rounded-full border border-black/15 object-cover"
          />
          <span className="font-display text-sm font-bold tracking-[0.18em] text-black uppercase sm:text-[15px]">
            Mayrova Industries
          </span>
        </button>

        {/* Zone 2: 6 concise single-line text navigation links */}
        <nav className="hidden items-center gap-4 md:flex lg:gap-6" aria-label="Primary navigation">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleGo(item.target)}
              className={`shrink-0 cursor-pointer whitespace-nowrap border-b pb-0.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black ${
                item.active
                  ? 'border-black text-black'
                  : 'border-transparent text-[#444444] hover:border-black/40 hover:text-black'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={() => handleGo({ view: 'contact' })}
            className="hidden shrink-0 cursor-pointer whitespace-nowrap bg-black px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-white uppercase transition-colors hover:bg-[#333333] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black sm:inline-flex"
          >
            Request Quote
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center border border-black/15 text-black transition-colors hover:bg-[#F2F2F2] md:hidden"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile slide-down drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E2E2E2] bg-white px-6 py-5 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            <button
              type="button"
              onClick={() => handleGo({ view: 'home' })}
              className="flex h-11 items-center justify-between border-b border-[#F2F2F2] text-left text-sm font-medium text-black"
            >
              Home
            </button>
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleGo(item.target)}
                className="flex h-11 items-center justify-between border-b border-[#F2F2F2] text-left text-sm font-medium text-black"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleGo({ view: 'admin', section: 'overview' })}
              className="flex h-11 items-center justify-between border-b border-[#F2F2F2] text-left text-sm font-medium text-[#555555]"
            >
              Admin Control Center
            </button>
            <button
              type="button"
              onClick={() => handleGo({ view: 'contact' })}
              className="mt-4 flex h-12 w-full items-center justify-center bg-black text-xs font-semibold tracking-[0.14em] text-white uppercase"
            >
              Request a Quote
            </button>
            <div className="mt-4 flex flex-col gap-2 border-t border-[#E2E2E2] pt-4 text-xs">
              <a
                href={OFFICIAL_CONTACT.whatsappLink}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-black underline"
              >
                WhatsApp: {OFFICIAL_CONTACT.whatsappDisplay}
              </a>
              <a href={OFFICIAL_CONTACT.emailLink} className="text-[#333333] underline">
                {OFFICIAL_CONTACT.emailAddress}
              </a>
              <a
                href={OFFICIAL_CONTACT.alibabaUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[#333333] underline"
              >
                Alibaba TrustPass Profile
              </a>
            </div>
          </nav>
        </div>
      )}
      </header>
    </>
  );
};
