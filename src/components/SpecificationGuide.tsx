import { useState } from 'react';
import { FileCheck2 } from 'lucide-react';
import {
  FinishingOption,
  PageRoute,
  PaperStock,
  PrintSizeSpec,
} from '../data/printCatalog';

type SpecTab = 'papers' | 'sizes' | 'finishes';

interface SpecificationGuideProps {
  papers: PaperStock[];
  finishes: FinishingOption[];
  sizes: PrintSizeSpec[];
  onNavigate: (page: PageRoute) => void;
}

export function SpecificationGuide({
  papers,
  finishes,
  sizes,
  onNavigate,
}: SpecificationGuideProps) {
  const [activeTab, setActiveTab] = useState<SpecTab>('papers');

  return (
    <section
      id="specifications"
      className="border-b border-[#D5DFE9] bg-[#EBF0F6] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#1D4ED8]">
              02. Paper, Size &amp; Finishing Guide
            </p>
            <h2
              className="mt-2 font-sans text-3xl font-bold tracking-tight text-[#0B111A] sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Print specifications at a glance
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#475569]">
              Compare paper weights (GSM), standard sheet dimensions, and
              lamination or binding finishes before placing your print order.
            </p>
          </div>

          {/* 3-Tab Switcher */}
          <div
            role="tablist"
            aria-label="Specification categories"
            className="inline-flex self-start rounded-xl border border-[#D5DFE9] bg-white p-1"
          >
            {[
              { key: 'papers' as const, label: 'Paper & Media' },
              { key: 'sizes' as const, label: 'Print Sizes' },
              { key: 'finishes' as const, label: 'Finishing & Binding' },
            ].map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.key)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#0B111A] text-white'
                      : 'text-[#475569] hover:text-[#0B111A]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content Panel */}
        <div className="mt-8 overflow-hidden rounded-xl border border-[#D5DFE9] bg-white">
          {activeTab === 'papers' && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#0B111A]">
                    <th className="px-6 py-3.5">Stock Name</th>
                    <th className="px-6 py-3.5">Weight</th>
                    <th className="px-6 py-3.5">Surface &amp; Feel</th>
                    <th className="px-6 py-3.5">Best Suited For</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {papers.map((stock) => (
                    <tr key={stock.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-6 py-4 font-semibold text-[#0B111A]">
                        {stock.name}
                      </td>
                      <td className="px-6 py-4 font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums">
                        {stock.gsmOrWeight}
                      </td>
                      <td className="px-6 py-4 text-[#475569]">
                        {stock.finishFeel}
                      </td>
                      <td className="px-6 py-4 text-[#475569]">
                        {stock.recommendedFor}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'sizes' && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#0B111A]">
                    <th className="px-6 py-3.5">Format Name</th>
                    <th className="px-6 py-3.5">Inches / Feet</th>
                    <th className="px-6 py-3.5">Millimeters</th>
                    <th className="px-6 py-3.5">Category &amp; Use</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {sizes.map((size) => (
                    <tr key={size.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-6 py-4 font-semibold text-[#0B111A]">
                        {size.name}
                      </td>
                      <td className="px-6 py-4 font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums">
                        {size.inches}
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-[#64748B] tabular-nums">
                        {size.millimeters}
                      </td>
                      <td className="px-6 py-4 text-[#475569]">
                        <span className="font-medium text-[#0B111A]">
                          {size.category}
                        </span>{' '}
                        · {size.useCase}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'finishes' && (
            <div className="grid grid-cols-1 divide-y divide-[#E2E8F0] md:grid-cols-2 md:divide-x md:divide-y-0">
              {finishes.map((opt, idx) => (
                <div
                  key={opt.id}
                  className={`p-6 ${idx >= 2 ? 'md:border-t md:border-[#E2E8F0]' : ''}`}
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="text-lg font-bold text-[#0B111A]">
                      {opt.label}
                    </h3>
                    <span className="font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums">
                      {opt.recommendedGsm}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                    {opt.summary}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Press-Ready File Checklist */}
        <div className="mt-6 flex flex-col gap-4 rounded-xl border border-[#D5DFE9] bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-start gap-3">
            <FileCheck2
              className="mt-0.5 h-5 w-5 shrink-0 text-[#1D4ED8]"
              aria-hidden="true"
            />
            <div>
              <h3 className="text-sm font-semibold text-[#0B111A]">
                Sending print-ready artwork or need custom design?
              </h3>
              <p className="mt-0.5 text-xs text-[#475569]">
                Export PDF, AI, or CDR in CMYK color mode at 300 DPI with 3 mm
                bleed — or let our studio prepare the layout for you.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('order')}
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#0B111A] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E293B] whitespace-nowrap"
          >
            Go to Order Page
          </button>
        </div>
      </div>
    </section>
  );
}
