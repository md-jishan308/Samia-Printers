import { MessageCircle } from 'lucide-react';
import {
  BUSINESS_ADDRESS,
  BUSINESS_EMAIL,
  BUSINESS_HOURS,
  BUSINESS_NAME,
  DISPLAY_PHONE,
  PageRoute,
  buildWhatsAppUrl,
} from '../data/printCatalog';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  brandLogoSrc?: string;
  onNavigate: (page: PageRoute, anchorId?: string) => void;
}

export function Footer({ brandLogoSrc, onNavigate }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[#D5DFE9] bg-[#E8EEF5] text-[#334155]">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
        <div className="flex flex-col gap-8 border-b border-[#CBD5E1] pb-10 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-3 text-left text-lg font-bold tracking-tight text-[#0B111A]"
            >
              <BrandLogo src={brandLogoSrc} className="h-9 w-auto" />
              <span>{BUSINESS_NAME}</span>
            </button>
            <p className="mt-3 text-sm leading-relaxed text-[#475569]">
              সকল প্রকার ডিজাইন, প্যাকেজিং ও প্রিন্টিং স্টুডিও — {BUSINESS_ADDRESS}।
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            <div>
              <h3 className="text-xs font-bold text-[#0B111A]">Pages</h3>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('home')}
                    className="hover:text-[#0B111A]"
                  >
                    Home
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('pricing')}
                    className="hover:text-[#0B111A]"
                  >
                    Price &amp; Catalog
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('pricing', 'specifications')}
                    className="hover:text-[#0B111A]"
                  >
                    Specifications
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('order')}
                    className="hover:text-[#0B111A]"
                  >
                    Order &amp; Brief
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('admin')}
                    className="hover:text-[#0B111A]"
                  >
                    Owner Admin
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold text-[#0B111A]">Press Desk</h3>
              <ul className="mt-3 space-y-2 text-sm">
                <li className="font-mono font-semibold text-[#0B111A] tabular-nums">
                  <a href={`tel:${DISPLAY_PHONE}`} className="hover:text-[#1D4ED8]">
                    {DISPLAY_PHONE}
                  </a>
                </li>
                <li className="break-all text-xs">
                  <a
                    href={`mailto:${BUSINESS_EMAIL}`}
                    className="hover:text-[#0B111A]"
                  >
                    {BUSINESS_EMAIL}
                  </a>
                </li>
                <li className="text-xs leading-relaxed">{BUSINESS_ADDRESS}</li>
                <li className="text-xs">{BUSINESS_HOURS}</li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h3 className="text-xs font-bold text-[#0B111A]">Direct Order</h3>
              <a
                href={buildWhatsAppUrl(
                  'Assalamu Alaikum Samia Computer & Printers, I would like to discuss a print or packaging order.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#0B111A] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E293B] whitespace-nowrap"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Order on WhatsApp
              </a>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-3 text-xs text-[#64748B] sm:flex-row sm:items-center">
          <p>© {year} Samia Computer &amp; Printers. All rights reserved.</p>
          <p>Design · Packaging · Offset &amp; Digital Printing</p>
        </div>
      </div>
    </footer>
  );
}
