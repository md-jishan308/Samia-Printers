import { ArrowRight } from 'lucide-react';
import { ServiceCatalog } from '../components/ServiceCatalog';
import { SpecificationGuide } from '../components/SpecificationGuide';
import { CatalogData, PageRoute, PrintService } from '../data/printCatalog';

interface PricingPageProps {
  catalog: CatalogData;
  onNavigate: (page: PageRoute) => void;
  onSelectServiceForOrder: (service: PrintService) => void;
}

export function PricingPage({
  catalog,
  onNavigate,
  onSelectServiceForOrder,
}: PricingPageProps) {
  return (
    <div className="bg-[#EFF3F7]">
      {/* Dedicated Price Page Header Banner */}
      <section className="border-b border-[#D5DFE9] bg-gradient-to-b from-white to-[#EFF3F7] py-12 sm:py-14">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 sm:px-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#1D4ED8]">
              Samia Computer &amp; Printers · Price &amp; Specifications
            </p>
            <h1
              className="mt-2 font-sans text-3xl font-bold tracking-tight text-[#0B111A] sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Services, BDT Price List &amp; Print Specs
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[#475569]">
              Browse transparent starting prices across all graphic design and
              printing categories, compare GSM paper stocks, and select any item
              to configure your order.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('order')}
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg bg-[#0B111A] px-5 py-3 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#1E293B] whitespace-nowrap"
          >
            <span>Open Order Calculator</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      <ServiceCatalog
        services={catalog.services}
        onConfigureService={onSelectServiceForOrder}
      />
      <SpecificationGuide
        papers={catalog.papers}
        finishes={catalog.finishes}
        sizes={catalog.sizes}
        onNavigate={onNavigate}
      />
    </div>
  );
}
