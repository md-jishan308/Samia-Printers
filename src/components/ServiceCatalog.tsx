import { useMemo, useState } from 'react';
import { ArrowUpRight, Calculator, Layers, PenTool } from 'lucide-react';
import {
  PrintService,
  buildWhatsAppUrl,
  deriveCategoryTabs,
} from '../data/printCatalog';

interface ServiceCatalogProps {
  services: PrintService[];
  onConfigureService: (service: PrintService) => void;
}

function SpecimenArtwork({ type }: { type?: 'graphic-layout' | 'stationery-pad' }) {
  if (type === 'stationery-pad') {
    return (
      <div className="relative flex h-full w-full items-center justify-center bg-[#EBF0F6] p-6">
        <div className="relative w-full max-w-[230px] rounded-md border border-[#CBD5E1] bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
            <div>
              <div className="h-2.5 w-24 rounded-sm bg-[#0B111A]" />
              <div className="mt-1.5 h-1.5 w-16 rounded-sm bg-[#94A3B8]" />
            </div>
            <span className="font-mono text-[10px] font-semibold text-[#1D4ED8] tabular-nums">
              NO. 0428
            </span>
          </div>
          <div className="mt-3 space-y-2">
            <div className="flex justify-between gap-2">
              <div className="h-2 w-2/3 rounded-sm bg-[#E2E8F0]" />
              <div className="h-2 w-10 rounded-sm bg-[#E2E8F0]" />
            </div>
            <div className="flex justify-between gap-2">
              <div className="h-2 w-1/2 rounded-sm bg-[#E2E8F0]" />
              <div className="h-2 w-10 rounded-sm bg-[#E2E8F0]" />
            </div>
            <div className="flex justify-between gap-2">
              <div className="h-2 w-3/4 rounded-sm bg-[#E2E8F0]" />
              <div className="h-2 w-10 rounded-sm bg-[#E2E8F0]" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-dashed border-[#CBD5E1] pt-2">
            <span className="font-mono text-[9px] text-[#64748B]">100 GSM OFFSET</span>
            <div className="h-2 w-12 rounded-sm bg-[#1D4ED8]" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[#EBF0F6] p-6 text-[#0B111A]">
      <div className="relative flex w-full max-w-[240px] flex-col justify-between rounded-md border border-[#CBD5E1] bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between font-mono text-[10px] font-medium text-[#1D4ED8]">
          <span>CMYK · 300 DPI</span>
          <span>3MM BLEED</span>
        </div>
        <div className="my-4 grid grid-cols-4 gap-1.5">
          <div className="h-10 rounded-sm bg-[#00AEEF]" />
          <div className="h-10 rounded-sm bg-[#EC008C]" />
          <div className="h-10 rounded-sm bg-[#FFF200]" />
          <div className="h-10 rounded-sm bg-[#0B111A]" />
        </div>
        <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-2.5">
          <span className="text-sm font-semibold text-[#0B111A]">Pre-Press Grid</span>
          <PenTool className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

function ServiceCardMedia({ service }: { service: PrintService }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!service.imageSrc || imgFailed) {
    if (service.specimenType) {
      return <SpecimenArtwork type={service.specimenType} />;
    }
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#EBF0F6] p-6 text-center text-[#0B111A]">
        <Layers className="h-7 w-7 text-[#1D4ED8]" aria-hidden="true" />
        <p className="text-base font-semibold">{service.title}</p>
      </div>
    );
  }

  return (
    <img
      src={service.imageSrc}
      alt={service.title}
      width={800}
      height={600}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
    />
  );
}

export function ServiceCatalog({
  services,
  onConfigureService,
}: ServiceCatalogProps) {
  const [activeCategory, setActiveCategory] = useState<string>('all');

  const categoryTabs = useMemo(() => deriveCategoryTabs(services), [services]);
  const effectiveCategory = categoryTabs.some((t) => t.key === activeCategory)
    ? activeCategory
    : 'all';

  const filteredServices =
    effectiveCategory === 'all'
      ? services
      : services.filter((item) => item.category === effectiveCategory);

  return (
    <section
      id="services"
      className="border-b border-[#D5DFE9] bg-[#F5F8FB] py-14 sm:py-18"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#1D4ED8]">
              01. Design &amp; Print Price List
            </p>
            <h2
              className="mt-2 font-sans text-3xl font-bold tracking-tight text-[#0B111A] sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Every category with clear starting rates
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#475569]">
              Filter across visiting cards, posters, logos, banners, books, and
              packaging. Select any item to configure paper, quantity, and finish
              on the Order page.
            </p>
          </div>

          <p className="font-mono text-xs text-[#64748B] tabular-nums whitespace-nowrap">
            Showing {filteredServices.length} of {services.length} services
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter print and design categories"
          className="mt-8 flex flex-wrap items-center gap-1.5 rounded-xl border border-[#D5DFE9] bg-white p-1.5 shadow-xs"
        >
          {categoryTabs.map((tab) => {
            const isActive = effectiveCategory === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(tab.key)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                  isActive
                    ? 'bg-[#0B111A] text-white'
                    : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B111A]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Service Cards Grid */}
        <div className="mt-9 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
          {filteredServices.map((service) => {
            const directMessage = `Assalamu Alaikum Samia Computer & Printers, I would like to order ${service.title} (starting from ৳${service.startingPriceBdt} ${service.unitLabel}).`;

            return (
              <article
                key={service.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#D5DFE9] bg-white shadow-[0_2px_10px_rgba(11,17,26,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#94A3B8]"
              >
                <div className="aspect-[4/3] w-full overflow-hidden border-b border-[#E2E8F0] bg-[#EDF2F7]">
                  <ServiceCardMedia service={service} />
                </div>

                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-medium text-[#64748B]">
                      <span>{service.categoryLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {service.turnaround}
                      </span>
                    </div>

                    <h3 className="mt-2 text-xl font-bold text-[#0B111A]">
                      {service.title}
                    </h3>

                    <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                      {service.tagline}
                    </p>

                    <ul className="mt-4 space-y-1.5 border-t border-[#E2E8F0] pt-4 text-xs text-[#334155]">
                      {service.highlights.map((point) => (
                        <li key={point} className="flex items-start gap-2">
                          <span
                            className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#1D4ED8]"
                            aria-hidden="true"
                          />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 border-t border-[#E2E8F0] pt-4">
                    <div>
                      <span className="text-xs text-[#64748B]">Starting from</span>
                      <p className="font-mono text-xl font-bold text-[#0B111A] tabular-nums">
                        ৳{service.startingPriceBdt.toLocaleString('en-US')}{' '}
                        <span className="font-sans text-xs font-normal text-[#64748B]">
                          {service.unitLabel}
                        </span>
                      </p>
                    </div>

                    <div className="mt-4 flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onConfigureService(service)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0B111A] px-4 py-2.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#1E293B] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                      >
                        <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                        Order This Item
                      </button>

                      <a
                        href={buildWhatsAppUrl(directMessage)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#0B111A] transition-colors duration-150 hover:border-[#94A3B8] hover:bg-[#F8FAFC] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                      >
                        WhatsApp
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
