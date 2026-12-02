import {
  ArrowDownRight,
  Layers,
  Mail,
  MapPin,
  PenTool,
  Printer,
} from 'lucide-react';
import {
  BUSINESS_ADDRESS,
  BUSINESS_EMAIL,
  BUSINESS_NAME,
  BUSINESS_NAME_BN,
  DISPLAY_PHONE,
  OWNER_NAME,
  OWNER_NAME_BN,
  OWNER_ROLE,
  OWNER_ROLE_BN,
  PageRoute,
} from '../data/printCatalog';
import { BrandLogo } from './BrandLogo';

interface HeroSectionProps {
  brandLogoSrc?: string;
  onNavigate: (page: PageRoute) => void;
}

const RIBBON_ITEMS = [
  'SAMIA COMPUTER & PRINTERS',
  'SAKIBUL HASAN JISAN · DIRECTOR & GRAPHIC DESIGNER',
  '10,000+ DESIGNS CREATED',
  '100+ SATISFIED CLIENTS',
  'DESIGN · PACKAGING · OFFSET PRINTING',
  'ANDARKILLA, CHATTOGRAM',
];

// Subtle architectural pixel mosaic positions mirroring Pic 1's frosted white square field
const MOSAIC_TILES = [
  'col-start-2 row-start-1 bg-white/85',
  'col-start-3 row-start-1 bg-white/55',
  'col-start-4 row-start-1 bg-white/75',
  'col-start-6 row-start-1 bg-white/95 shadow-sm',
  'col-start-7 row-start-1 bg-white/90 shadow-sm',
  'col-start-1 row-start-2 bg-white/45',
  'col-start-2 row-start-2 bg-white/75',
  'col-start-4 row-start-2 bg-white/90 shadow-sm',
  'col-start-5 row-start-2 bg-white/65',
  'col-start-6 row-start-2 bg-white/95 shadow-sm',
  'col-start-7 row-start-2 bg-white/90 shadow-sm',
  'col-start-2 row-start-3 bg-white/80',
  'col-start-3 row-start-3 bg-white/60',
  'col-start-5 row-start-3 bg-white/85 shadow-sm',
  'col-start-6 row-start-3 bg-white/50',
  'col-start-1 row-start-4 bg-white/60',
  'col-start-3 row-start-4 bg-white/75',
  'col-start-4 row-start-4 bg-white/90',
  'col-start-6 row-start-4 bg-white/85 shadow-sm',
  'col-start-2 row-start-5 bg-white/55',
  'col-start-5 row-start-5 bg-white/75',
  'col-start-7 row-start-5 bg-white/65',
];

export function HeroSection({ brandLogoSrc, onNavigate }: HeroSectionProps) {
  return (
    <section className="relative overflow-hidden bg-[radial-gradient(ellipse_at_68%_45%,#FFFFFF_0%,#EEF3F8_46%,#DCE5EF_100%)] text-[#0B111A]">
      {/* Architectural Top Micro-Columns (Pic 1 style) */}
      <div className="relative z-10 mx-auto max-w-7xl px-5 pt-6 sm:px-8">
        <div className="grid grid-cols-2 gap-6 border-b border-[#0B111A]/10 pb-5 text-[11px] leading-snug text-[#475569] sm:grid-cols-4">
          <div>
            <p className="font-bold text-[#0B111A]">Studio &amp; Press</p>
            <p className="mt-1 font-medium text-[#1E293B]">Andarkilla, Ctg</p>
            <p className="text-[#64748B]">Est. Since 2015</p>
          </div>
          <div>
            <p className="font-bold text-[#0B111A]">Scope</p>
            <p className="mt-1">1/ Brand Identity &amp; Logo</p>
            <p>2/ Graphic Design &amp; Packaging</p>
            <p>3/ Offset &amp; Digital Print</p>
          </div>
          <div>
            <p className="font-bold text-[#0B111A]">Track Record</p>
            <p className="mt-1 font-mono font-semibold text-[#0B111A] tabular-nums">
              10,000+ Designs Created
            </p>
            <p className="font-mono text-[#475569] tabular-nums">
              100+ Satisfied Clients
            </p>
          </div>
          <div className="sm:text-right">
            <p className="font-bold text-[#0B111A]">Director &amp; Design</p>
            <p className="mt-1 font-medium text-[#1E293B]">{OWNER_NAME}</p>
            <p className="text-[#64748B]">{OWNER_NAME_BN}</p>
          </div>
        </div>
      </div>

      {/* Main Hero Grid: Editorial Copy Left + Pic 1/2/3 PNG Manipulation Stage Right */}
      <div className="relative z-10 mx-auto max-w-7xl px-5 pt-8 pb-8 sm:px-8 lg:pt-10 lg:pb-0">
        <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Left Editorial Identity & CTA */}
          <div className="pb-4 lg:col-span-6 lg:pb-14">
            <div className="mb-5">
              <BrandLogo
                src={brandLogoSrc}
                className="h-16 w-auto sm:h-20"
              />
            </div>

            <h1
              className="max-w-xl font-sans font-bold tracking-tight text-[#0B111A] leading-[1.15]"
              style={{
                fontSize: 'clamp(1.85rem, 3.5vw, 2.95rem)',
                textWrap: 'balance',
              }}
            >
              সকল প্রকার ডিজাইন, প্যাকেজিং ও প্রিন্টিং এর অর্ডার নেওয়া হয়।
            </h1>

            <div className="my-5 h-px w-full max-w-md bg-[#0B111A]/12" />

            <div className="space-y-2.5">
              <p className="text-xs font-semibold tracking-[0.04em] text-[#1D4ED8]">
                {OWNER_NAME_BN} ({OWNER_NAME}) · {OWNER_ROLE_BN}
              </p>
              <p className="max-w-lg text-sm leading-relaxed text-[#334155] sm:text-base">
                <strong className="font-semibold text-[#0B111A]">
                  {BUSINESS_NAME_BN} ({BUSINESS_NAME})
                </strong>{' '}
                — ৩+ বছরের অফসেট প্রিন্টিং ও ১০,০০০+ গ্রাফিক্স ডিজাইনের অভিজ্ঞতা
                নিয়ে আপনার ব্যবসার ভিজিটিং কার্ড, পোস্টার, প্যাকেজিং বক্স, স্টিকার ও
                সকল প্রকার প্রিন্টিং সমাধান।
              </p>
            </div>

            {/* Clean Architectural Metrics Row (from Pic 3) */}
            <div className="mt-6 grid max-w-md grid-cols-3 gap-4 border-y border-[#0B111A]/10 py-3.5">
              <div>
                <p className="font-mono text-lg font-bold text-[#0B111A] tabular-nums sm:text-xl">
                  10,000+
                </p>
                <p className="text-[11px] font-medium text-[#475569]">
                  Designs Created
                </p>
              </div>
              <div>
                <p className="font-mono text-lg font-bold text-[#0B111A] tabular-nums sm:text-xl">
                  100+
                </p>
                <p className="text-[11px] font-medium text-[#475569]">
                  Satisfied Clients
                </p>
              </div>
              <div>
                <p className="font-mono text-lg font-bold text-[#0B111A] tabular-nums sm:text-xl">
                  3+ Yrs
                </p>
                <p className="text-[11px] font-medium text-[#475569]">
                  Offset Press
                </p>
              </div>
            </div>

            {/* Primary Dark Ink CTA + Price List Secondary CTA */}
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onNavigate('order')}
                className="group inline-flex min-h-[50px] items-center gap-4 rounded-xl bg-[#0B111A] px-5 py-3 text-xs font-bold tracking-[0.06em] text-white uppercase shadow-[0_10px_28px_rgba(11,17,26,0.16)] transition-all duration-150 hover:bg-[#1E293B] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              >
                <span>Order Your Print Now</span>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/15 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5">
                  <ArrowDownRight className="h-4 w-4 text-white" aria-hidden="true" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('pricing')}
                className="inline-flex min-h-[50px] items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white/85 px-5 py-3 text-xs font-semibold tracking-wide text-[#0B111A] transition-colors duration-150 hover:border-[#94A3B8] hover:bg-white whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              >
                <Layers className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                <span>Price &amp; Categories</span>
              </button>
            </div>

            {/* Address & Direct Press Contact */}
            <div className="mt-6 flex flex-col gap-2 text-xs text-[#475569]">
              <span className="inline-flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
                <span>{BUSINESS_ADDRESS}</span>
              </span>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <a
                  href={`tel:${DISPLAY_PHONE}`}
                  className="font-mono font-semibold text-[#0B111A] tabular-nums hover:text-[#1D4ED8]"
                >
                  {DISPLAY_PHONE}
                </a>
                <span aria-hidden="true" className="text-[#94A3B8]">
                  ·
                </span>
                <a
                  href={`mailto:${BUSINESS_EMAIL}`}
                  className="inline-flex items-center gap-1.5 hover:text-[#0B111A]"
                >
                  <Mail className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                  <span>{BUSINESS_EMAIL}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Right PNG Photo-Manipulation Stage (frosted pixel grid + PNG Logo + HD Cutout) */}
          <div className="relative flex flex-col items-center justify-end lg:col-span-6">
            <div className="relative flex w-full max-w-[580px] flex-col items-center pt-2">
              {/* Soft White Frosted Pixel Grid Backdrop */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-2 bottom-10 grid grid-cols-7 grid-rows-5 gap-2 opacity-90"
              >
                {MOSAIC_TILES.map((cls, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl border border-white/80 ${cls}`}
                  />
                ))}
              </div>

              {/* Subtle Studio Backlight Glow behind Cutout */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 top-14 bottom-12 z-10 rounded-full bg-[radial-gradient(circle_at_50%_42%,rgba(37,99,235,0.15),rgba(255,255,255,0.65)_48%,transparent_74%)] blur-xl"
              />

              {/* Centerpiece Wordmark Logo Floating Crisp Behind / Above Portrait */}
              <div className="relative z-10 mb-0 flex flex-col items-center text-center">
                <BrandLogo
                  src={brandLogoSrc}
                  className="h-20 w-auto drop-shadow-[0_10px_24px_rgba(15,23,42,0.08)] sm:h-24"
                />
              </div>

              {/* Sakibul Hasan Jisan Zoomed HD Transparent PNG Cutout + Icy Mist Bottom Blend */}
              <div className="relative z-20 -mt-3 flex w-full justify-center">
                <picture className="block w-[335px] sm:w-[400px] lg:w-[450px]">
                  <source
                    srcSet="/assets/aistudio/jisan_blazer_cutout.webp"
                    type="image/webp"
                  />
                  <img
                    src="/assets/aistudio/jisan_blazer_cutout.png"
                    alt={`${OWNER_NAME} — ${OWNER_ROLE} at ${BUSINESS_NAME}`}
                    width={1010}
                    height={1382}
                    fetchPriority="high"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-auto w-full select-none object-contain contrast-[1.03] saturate-[1.03] drop-shadow-[0_22px_42px_rgba(11,17,26,0.22)]"
                  />
                </picture>

                {/* Signature Icy-White Bottom Mist Feathering */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#E2EAF2] via-[#EDF2F7]/85 to-transparent"
                />
              </div>

              {/* Clean Grounded Attribution Strip over Mist */}
              <div className="relative z-30 -mt-14 mb-5 flex w-full max-w-[440px] flex-wrap items-center justify-between gap-3 rounded-xl border border-[#CBD5E1]/90 bg-white/95 px-4 py-3 shadow-sm backdrop-blur-sm">
                <div>
                  <p className="text-xs font-bold text-[#0B111A]">
                    {OWNER_NAME} · {OWNER_NAME_BN}
                  </p>
                  <p className="text-[11px] font-medium text-[#475569]">
                    {OWNER_ROLE} ({OWNER_ROLE_BN})
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-medium text-[#334155]">
                  <span className="inline-flex items-center gap-1">
                    <PenTool className="h-3 w-3 text-[#1D4ED8]" aria-hidden="true" />
                    Design
                  </span>
                  <span aria-hidden="true" className="text-[#CBD5E1]">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Printer className="h-3 w-3 text-[#1D4ED8]" aria-hidden="true" />
                    Offset Print
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Clean Cool-Silver Architectural Ticker Strip */}
      <div className="relative z-20 border-y border-[#D1DCE7] bg-white/80 py-3 overflow-hidden">
        <div className="animate-ticker flex w-max items-center gap-6 whitespace-nowrap text-[11px] font-semibold tracking-[0.14em] text-[#334155]">
          {[...RIBBON_ITEMS, ...RIBBON_ITEMS].map((label, idx) => (
            <span key={`${label}-${idx}`} className="inline-flex items-center gap-6">
              <span>{label}</span>
              <span aria-hidden="true" className="text-[#1D4ED8]">
                ◆
              </span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
