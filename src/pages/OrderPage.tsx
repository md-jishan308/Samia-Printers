import { ArrowLeft, Calculator, PenTool } from 'lucide-react';
import { DesignBriefForm } from '../components/DesignBriefForm';
import { QuoteBuilder } from '../components/QuoteBuilder';
import { CatalogData, PageRoute, PrintService } from '../data/printCatalog';

export type OrderTab = 'quote' | 'brief';

interface OrderPageProps {
  catalog: CatalogData;
  selectedService: PrintService;
  onChangeService: (service: PrintService) => void;
  activeTab: OrderTab;
  onChangeTab: (tab: OrderTab) => void;
  onNavigate: (page: PageRoute) => void;
}

export function OrderPage({
  catalog,
  selectedService,
  onChangeService,
  activeTab,
  onChangeTab,
  onNavigate,
}: OrderPageProps) {
  return (
    <div className="bg-[#EFF3F7]">
      {/* Dedicated Order Page Header Banner */}
      <section className="border-b border-[#D5DFE9] bg-gradient-to-b from-white to-[#EFF3F7] py-12 sm:py-14">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#1D4ED8]">
                Samia Computer &amp; Printers · Order &amp; Design Desk
              </p>
              <h1
                className="mt-2 font-sans text-3xl font-bold tracking-tight text-[#0B111A] sm:text-4xl"
                style={{ textWrap: 'balance' }}
              >
                Place Your Print Order or Design Brief
              </h1>
              <p className="mt-3 text-base leading-relaxed text-[#475569]">
                Use the live calculator to price your print run and send it to
                WhatsApp, or submit a custom graphic design and logo brief.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('pricing')}
              className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-xs font-semibold text-[#0B111A] transition-colors hover:border-[#94A3B8] hover:bg-[#F8FAFC] whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
              <span>Back to Price List</span>
            </button>
          </div>

          {/* Order Mode Switcher */}
          <div
            role="tablist"
            aria-label="Order options"
            className="mt-8 inline-flex flex-wrap gap-1.5 rounded-xl border border-[#D5DFE9] bg-white p-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'quote'}
              onClick={() => onChangeTab('quote')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'quote'
                  ? 'bg-[#0B111A] text-white'
                  : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B111A]'
              }`}
            >
              <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
              Print Order &amp; Quote Calculator
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'brief'}
              onClick={() => onChangeTab('brief')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'brief'
                  ? 'bg-[#0B111A] text-white'
                  : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B111A]'
              }`}
            >
              <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
              Custom Design Brief &amp; Artwork
            </button>
          </div>
        </div>
      </section>

      {/* Active Order Workspace */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          {activeTab === 'quote' ? (
            <QuoteBuilder
              catalog={catalog}
              selectedService={selectedService}
              onChangeService={onChangeService}
            />
          ) : (
            <DesignBriefForm services={catalog.services} />
          )}
        </div>
      </section>
    </div>
  );
}
