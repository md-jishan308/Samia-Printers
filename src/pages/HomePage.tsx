import { ArrowRight, Calculator, Layers, ShieldCheck, Truck } from 'lucide-react';
import { HeroSection } from '../components/HeroSection';
import { PageRoute, PrintService } from '../data/printCatalog';

interface HomePageProps {
  services: PrintService[];
  brandLogoSrc?: string;
  onNavigate: (page: PageRoute, anchorId?: string) => void;
  onSelectServiceForOrder: (service: PrintService) => void;
}

const STUDIO_PROMISES = [
  {
    icon: Layers,
    title: 'In-House Design & Press',
    desc: 'Graphic layout, Bangla/English typography, and offset or digital printing handled under one roof in Andarkilla.',
  },
  {
    icon: ShieldCheck,
    title: 'Honest Transparent Pricing',
    desc: 'Upfront BDT starting rates and itemized finishing estimates with zero hidden plate or cutting surprises.',
  },
  {
    icon: Truck,
    title: 'Fast Chattogram Turnaround',
    desc: 'Same-day flex banners, 24–48 hour visiting cards, and reliable courier dispatch across Bangladesh.',
  },
];

export function HomePage({
  services,
  brandLogoSrc,
  onNavigate,
  onSelectServiceForOrder,
}: HomePageProps) {
  const featuredServices = services.slice(0, 6);

  return (
    <>
      <HeroSection brandLogoSrc={brandLogoSrc} onNavigate={onNavigate} />

      {/* Featured Categories Overview */}
      <section className="border-b border-[#D5DFE9] bg-[#F5F8FB] py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#1D4ED8]">
                Featured Print &amp; Design Categories
              </p>
              <h2
                className="mt-2 font-sans text-3xl font-bold tracking-tight text-[#0B111A] sm:text-4xl"
                style={{ textWrap: 'balance' }}
              >
                Built for brands, businesses &amp; events
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#475569]">
                Explore our signature print and graphic design categories. Open
                the dedicated Price Page for complete GSM specs or jump straight
                to the Order Page.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('pricing')}
              className="inline-flex items-center gap-2 self-start rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-xs font-semibold text-[#0B111A] transition-colors hover:border-[#94A3B8] hover:bg-[#F8FAFC] whitespace-nowrap"
            >
              <span>All Categories &amp; Full Price List</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-9 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredServices.map((service) => (
              <article
                key={service.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#D5DFE9] bg-white shadow-[0_2px_10px_rgba(11,17,26,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#94A3B8]"
              >
                <div className="aspect-[4/3] w-full overflow-hidden border-b border-[#E2E8F0] bg-[#EDF2F7]">
                  {service.imageSrc ? (
                    <img
                      src={service.imageSrc}
                      alt={service.title}
                      width={800}
                      height={600}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#EDF2F7] p-6 text-center text-[#0B111A]">
                      <Layers className="h-7 w-7 text-[#1D4ED8]" aria-hidden="true" />
                      <span className="text-sm font-semibold">{service.title}</span>
                    </div>
                  )}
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
                    <h3 className="mt-2 text-lg font-bold text-[#0B111A]">
                      {service.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                      {service.tagline}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4">
                    <div>
                      <span className="block text-[11px] text-[#64748B]">
                        Starting from
                      </span>
                      <span className="font-mono text-base font-bold text-[#0B111A] tabular-nums">
                        ৳{service.startingPriceBdt.toLocaleString('en-US')}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectServiceForOrder(service)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B111A] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E293B] whitespace-nowrap"
                    >
                      <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                      Order Now
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Studio Promise + Direct Page Routing Cards */}
      <section className="bg-[#EBF0F6] py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {STUDIO_PROMISES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-[#D5DFE9] bg-white p-6"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#DBEAFE] bg-[#EFF6FF] text-[#1D4ED8]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base font-bold text-[#0B111A]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="flex flex-col justify-between rounded-xl border border-[#D5DFE9] bg-white p-7">
              <div>
                <p className="text-xs font-semibold text-[#1D4ED8]">
                  Dedicated Price Page
                </p>
                <h3 className="mt-2 text-2xl font-bold text-[#0B111A]">
                  Compare All Categories &amp; Paper Specs
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                  View transparent starting BDT prices, 350–400 GSM board
                  details, standard print dimensions, and lamination options.
                </p>
              </div>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => onNavigate('pricing')}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-5 py-2.5 text-xs font-semibold text-[#0B111A] transition-colors hover:border-[#94A3B8] hover:bg-white"
                >
                  Open Price &amp; Catalog Page
                  <ArrowRight className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-[#BFDBFE] bg-gradient-to-br from-white to-[#EFF6FF] p-7">
              <div>
                <p className="text-xs font-semibold text-[#1D4ED8]">
                  Dedicated Order Page
                </p>
                <h3 className="mt-2 text-2xl font-bold text-[#0B111A]">
                  Calculate Quote or Submit Design Brief
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                  Configure quantity, paper stock, and finishing for an instant
                  estimate, or send your order memo and design brief directly to
                  WhatsApp.
                </p>
              </div>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => onNavigate('order')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0B111A] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#1E293B]"
                >
                  Open Order &amp; Quote Page
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
