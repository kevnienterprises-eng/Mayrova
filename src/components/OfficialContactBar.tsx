import React from 'react';
import { ArrowUpRight, Mail, MessageCircle } from 'lucide-react';
import { OFFICIAL_CONTACT } from '../data/catalogData';
import { ContactConfig } from '../types/catalog';
import { trackEvent } from '../utils/analytics';

interface OfficialContactBarProps {
  contact?: ContactConfig;
  theme?: 'light' | 'dark';
  compact?: boolean;
  className?: string;
}

export function sanitizeExternalUrl(url: string | undefined, fallback: string): string {
  const candidate = (url || '').trim();
  if (!candidate) return fallback;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export const OfficialContactBar: React.FC<OfficialContactBarProps> = ({
  contact,
  theme = 'light',
  compact = false,
  className = '',
}) => {
  const whatsappUrl = sanitizeExternalUrl(contact?.whatsappLink, OFFICIAL_CONTACT.whatsappLink);
  const alibabaUrl = sanitizeExternalUrl(contact?.alibabaUrl, OFFICIAL_CONTACT.alibabaUrl);
  const email = (contact?.emailAddress || OFFICIAL_CONTACT.emailAddress).trim();
  const mailtoUrl = `mailto:${encodeURIComponent(email).replace(/%40/g, '@')}`;

  const isDark = theme === 'dark';

  const btnPrimary = isDark
    ? 'bg-white text-black hover:bg-neutral-200 border border-white'
    : 'bg-black text-white hover:bg-[#333333] border border-black';

  const btnSecondary = isDark
    ? 'bg-transparent text-white border border-white/35 hover:border-white'
    : 'bg-white text-black border border-black/30 hover:border-black';

  const heightCls = compact ? 'h-10 px-4 text-[11px]' : 'h-12 px-5 text-xs';

  return (
    <div className={`flex flex-wrap items-center gap-2.5 ${className}`}>
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noreferrer"
        onClick={() => trackEvent('click_whatsapp', { label: 'OfficialContactBar' })}
        className={`inline-flex ${heightCls} shrink-0 items-center justify-center gap-2 whitespace-nowrap font-semibold tracking-[0.11em] uppercase transition-colors ${btnPrimary}`}
      >
        <MessageCircle className="h-3.5 w-3.5 shrink-0" />
        Contact Us on WhatsApp
      </a>
      <a
        href={mailtoUrl}
        onClick={() => trackEvent('click_email', { label: 'OfficialContactBar' })}
        className={`inline-flex ${heightCls} shrink-0 items-center justify-center gap-2 whitespace-nowrap font-semibold tracking-[0.11em] uppercase transition-colors ${btnSecondary}`}
      >
        <Mail className="h-3.5 w-3.5 shrink-0" />
        Send Us an Email
      </a>
      <a
        href={alibabaUrl}
        target="_blank"
        rel="noreferrer"
        onClick={() => trackEvent('click_alibaba', { label: 'OfficialContactBar' })}
        className={`inline-flex ${heightCls} shrink-0 items-center justify-center gap-2 whitespace-nowrap font-semibold tracking-[0.11em] uppercase transition-colors ${btnSecondary}`}
      >
        Visit Our Alibaba Profile
        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
      </a>
    </div>
  );
};
