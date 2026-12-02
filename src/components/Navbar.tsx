import { useState } from 'react';
import { Menu, MessageCircle, X } from 'lucide-react';
import { BUSINESS_NAME, PageRoute, buildWhatsAppUrl } from '../data/printCatalog';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  currentPage: PageRoute;
  brandLogoSrc?: string;
  onNavigate: (page: PageRoute, anchorId?: string) => void;
}

export function Navbar({
  currentPage,
  brandLogoSrc,
  onNavigate,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const quickWhatsAppUrl = buildWhatsAppUrl(
    'Assalamu Alaikum Samia Computer & Printers, I would like to inquire about design, packaging & printing services.'
  );

  const navItems: { page: PageRoute; label: string; anchorId?: string }[] = [
    { page: 'home', label: 'Home' },
    { page: 'pricing', label: 'Price & Catalog' },
    { page: 'order', label: 'Order & Brief' },
    { page: 'admin', label: 'Admin' },
  ];

  const handleLinkClick = (page: PageRoute, anchorId?: string) => {
    setMobileOpen(false);
    onNavigate(page, anchorId);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#D5DFE9] bg-[#F5F8FB]/95 md:bg-[#F5F8FB]/88 md:backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-5 sm:px-8">
        {/* Zone 1: Transparent PNG Brand Logo + Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="inline-flex items-center gap-2.5 text-left text-base font-bold tracking-tight text-[#0B111A] whitespace-nowrap shrink-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] sm:text-lg"
        >
          <BrandLogo src={brandLogoSrc} className="h-8 w-auto" />
          <span>{BUSINESS_NAME}</span>
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#475569]"
        >
          {navItems.map((item) => {
            const isActive =
              item.anchorId === undefined && currentPage === item.page;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLinkClick(item.page, item.anchorId)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors duration-150 hover:text-[#0B111A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-sm ${
                  isActive
                    ? 'font-semibold text-[#0B111A] underline underline-offset-8 decoration-2 decoration-[#1D4ED8]'
                    : 'hover:underline underline-offset-8 decoration-[#94A3B8]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href={quickWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-2 rounded-lg bg-[#0B111A] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-[#1E293B] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Order on WhatsApp
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#CBD5E1] bg-white text-[#0B111A] md:hidden hover:bg-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#D5DFE9] bg-white px-5 py-4 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1.5">
            {navItems.map((item) => {
              const isActive =
                item.anchorId === undefined && currentPage === item.page;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleLinkClick(item.page, item.anchorId)}
                  className={`rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#EFF4FA] font-semibold text-[#0B111A]'
                      : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0B111A]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <a
              href={quickWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B111A] px-4 py-2.5 text-sm font-semibold text-white"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Order on WhatsApp
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
