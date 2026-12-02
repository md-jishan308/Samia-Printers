import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  CreditCard,
  Loader2,
  MessageCircle,
  RotateCcw,
  Truck,
} from 'lucide-react';
import {
  CatalogData,
  DEFAULT_CATALOG,
  PrintService,
  buildWhatsAppUrl,
  calculateQuoteEstimate,
} from '../data/printCatalog';

interface QuoteBuilderProps {
  catalog: CatalogData;
  selectedService: PrintService;
  onChangeService: (service: PrintService) => void;
}

type DeliveryZoneKey = 'pickup' | 'chattogram' | 'nationwide';
type PaymentMethodKey = 'bkash' | 'cod';

interface IntegrationStatus {
  pathaoCourierConfigured: boolean;
  pathaoCommerceConfigured: boolean;
  bkashConfigured: boolean;
  bkashMerchantNumber: string;
}

const DELIVERY_ZONES: { key: DeliveryZoneKey; label: string }[] = [
  { key: 'pickup', label: 'Andarkilla Press Pickup (৳0)' },
  { key: 'chattogram', label: 'Pathao Courier — Chattogram City' },
  { key: 'nationwide', label: 'Pathao Courier — Nationwide' },
];

export function QuoteBuilder({
  catalog,
  selectedService,
  onChangeService,
}: QuoteBuilderProps) {
  const availableSizeOptions = useMemo(() => {
    const opts = selectedService.sizeOptions?.filter(Boolean) || [];
    if (opts.length > 0) return opts;
    return [selectedService.defaultSize || 'Standard Size'];
  }, [selectedService]);

  const availablePapers = useMemo(() => {
    if (selectedService.allowedPaperIds && selectedService.allowedPaperIds.length > 0) {
      const filtered = catalog.papers.filter((p) =>
        selectedService.allowedPaperIds.includes(p.id)
      );
      if (filtered.length > 0) return filtered;
    }
    return catalog.papers.length > 0 ? catalog.papers : DEFAULT_CATALOG.papers;
  }, [catalog.papers, selectedService.allowedPaperIds]);

  const availableFinishes = useMemo(() => {
    if (selectedService.allowedFinishIds && selectedService.allowedFinishIds.length > 0) {
      const filtered = catalog.finishes.filter((f) =>
        selectedService.allowedFinishIds.includes(f.id)
      );
      if (filtered.length > 0) return filtered;
    }
    return catalog.finishes;
  }, [catalog.finishes, selectedService.allowedFinishIds]);

  const [quantity, setQuantity] = useState<number>(
    selectedService.quantityPresets[0] || 100
  );
  const [paperId, setPaperId] = useState<string>(
    availablePapers.find((p) => p.id === selectedService.defaultPaperId)?.id ||
      availablePapers[0]?.id ||
      ''
  );
  const [sizeText, setSizeText] = useState<string>(
    availableSizeOptions[0] || selectedService.defaultSize
  );
  const [customSizeMode, setCustomSizeMode] = useState<boolean>(false);
  const [selectedFinishIds, setSelectedFinishIds] = useState<string[]>(
    selectedService.defaultFinishes.filter((fid) =>
      availableFinishes.some((f) => f.id === fid)
    )
  );
  const [needsDesign, setNeedsDesign] = useState<boolean>(false);
  const [deliveryZone, setDeliveryZone] = useState<DeliveryZoneKey>('pickup');
  const [deliveryFeeBdt, setDeliveryFeeBdt] = useState<number>(0);
  const [deliveryEta, setDeliveryEta] = useState<string>(
    'Collect at Andarkilla, Chattogram'
  );
  const [notes, setNotes] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  // Checkout & Payment States (Pathao + bKash Payment Only)
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [deliveryAddress, setDeliveryAddress] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodKey>('bkash');
  const [bkashTrxId, setBkashTrxId] = useState<string>('');
  const [integrationStatus, setIntegrationStatus] =
    useState<IntegrationStatus>({
      pathaoCourierConfigured: false,
      pathaoCommerceConfigured: false,
      bkashConfigured: false,
      bkashMerchantNumber: '01945-451308',
    });
  const [bkashLoading, setBkashLoading] = useState<boolean>(false);
  const [checkoutError, setCheckoutError] = useState<string>('');

  useEffect(() => {
    setQuantity(selectedService.quantityPresets[0] || 100);
    const defaultPaperMatch =
      availablePapers.find((p) => p.id === selectedService.defaultPaperId)?.id ||
      availablePapers[0]?.id ||
      '';
    setPaperId(defaultPaperMatch);
    setSizeText(availableSizeOptions[0] || selectedService.defaultSize);
    setCustomSizeMode(false);
    setSelectedFinishIds(
      selectedService.defaultFinishes.filter((fid) =>
        availableFinishes.some((f) => f.id === fid)
      )
    );
    setNeedsDesign(false);
  }, [selectedService, availablePapers, availableSizeOptions, availableFinishes]);

  useEffect(() => {
    let active = true;
    fetch('/api/integrations/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: IntegrationStatus | null) => {
        if (active && data) {
          setIntegrationStatus(data);
        }
      })
      .catch(() => {
        // Keep default fallback gracefully
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const hashQuery = window.location.hash.split('?')[1];
    if (!hashQuery) return;
    const params = new URLSearchParams(hashQuery);
    const bkashStatus = params.get('bkashStatus');
    const paymentID = params.get('paymentID');
    if (bkashStatus === 'success' && paymentID) {
      setPaymentMethod('bkash');
      fetch('/api/bkash/execute-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentID }),
      })
        .then((res) => res.json())
        .then((data: { completed?: boolean; trxID?: string; error?: string }) => {
          if (data.completed && data.trxID) {
            setBkashTrxId(data.trxID);
          } else if (data.error) {
            setCheckoutError(data.error);
          }
        })
        .catch(() => {
          setCheckoutError('Unable to verify bKash payment callback.');
        });
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/pathao/price-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deliveryZone }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (data: { deliveryFeeBdt?: number; etaLabel?: string } | null) => {
          if (active && data && typeof data.deliveryFeeBdt === 'number') {
            setDeliveryFeeBdt(data.deliveryFeeBdt);
            if (data.etaLabel) setDeliveryEta(data.etaLabel);
          }
        }
      )
      .catch(() => {
        if (active) {
          setDeliveryFeeBdt(
            deliveryZone === 'pickup' ? 0 : deliveryZone === 'chattogram' ? 60 : 120
          );
        }
      });
    return () => {
      active = false;
    };
  }, [deliveryZone]);

  const activePaper = useMemo(
    () =>
      availablePapers.find((p) => p.id === paperId) ||
      availablePapers[0] ||
      DEFAULT_CATALOG.papers[0],
    [availablePapers, paperId]
  );

  const activeFinishes = useMemo(
    () => availableFinishes.filter((f) => selectedFinishIds.includes(f.id)),
    [availableFinishes, selectedFinishIds]
  );

  const estimate = useMemo(
    () =>
      calculateQuoteEstimate({
        service: selectedService,
        quantity,
        paper: activePaper,
        finishes: activeFinishes,
        needsDesign,
      }),
    [selectedService, quantity, activePaper, activeFinishes, needsDesign]
  );

  const grandTotalBdt = estimate.estimatedTotal + deliveryFeeBdt;

  const toggleFinish = (id: string) => {
    setSelectedFinishIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleReset = () => {
    setQuantity(selectedService.quantityPresets[0] || 100);
    setPaperId(
      availablePapers.find((p) => p.id === selectedService.defaultPaperId)?.id ||
        availablePapers[0]?.id ||
        ''
    );
    setSizeText(availableSizeOptions[0] || selectedService.defaultSize);
    setCustomSizeMode(false);
    setSelectedFinishIds(
      selectedService.defaultFinishes.filter((fid) =>
        availableFinishes.some((f) => f.id === fid)
      )
    );
    setNeedsDesign(false);
    setDeliveryZone('pickup');
    setCustomerName('');
    setCustomerPhone('');
    setDeliveryAddress('');
    setBkashTrxId('');
    setNotes('');
    setCheckoutError('');
  };

  const orderSummaryText = useMemo(() => {
    const finishSummary =
      activeFinishes.length > 0
        ? activeFinishes.map((f) => f.label).join(', ')
        : 'Standard Trim (No Extra Finishing)';

    const deliveryLabel =
      DELIVERY_ZONES.find((z) => z.key === deliveryZone)?.label || deliveryZone;

    const lines = [
      'Assalamu Alaikum Samia Computer & Printers,',
      'I would like to place / confirm this order memo:',
      '',
      ...(customerName.trim() ? [`• Customer: ${customerName.trim()}`] : []),
      ...(customerPhone.trim() ? [`• Mobile: ${customerPhone.trim()}`] : []),
      ...(deliveryZone !== 'pickup' && deliveryAddress.trim()
        ? [`• Delivery Address: ${deliveryAddress.trim()}`]
        : []),
      `• Service: ${selectedService.title}`,
      `• Quantity: ${quantity} (${selectedService.unitLabel})`,
      `• Size / Format: ${sizeText}`,
      ...(selectedService.isDesignOnly
        ? []
        : [
            `• Paper / Media: ${activePaper.name}`,
            `• Finishing: ${finishSummary}`,
            `• Artwork: ${
              needsDesign
                ? 'Need Samia Computer & Printers Graphic Design'
                : 'I have print-ready artwork'
            }`,
          ]),
      `• Delivery: ${deliveryLabel} (৳${deliveryFeeBdt})`,
      `• Payment Option: ${
        paymentMethod === 'bkash'
          ? bkashTrxId.trim()
            ? `bKash Payment (TrxID: ${bkashTrxId.trim()})`
            : 'bKash Payment'
          : 'Cash on Delivery (COD)'
      }`,
      `• Estimated Grand Total: ৳${grandTotalBdt.toLocaleString('en-US')}`,
      ...(notes.trim() ? [`• Notes: ${notes.trim()}`] : []),
    ];
    return lines.join('\n');
  }, [
    customerName,
    customerPhone,
    deliveryAddress,
    selectedService,
    quantity,
    sizeText,
    activePaper,
    activeFinishes,
    needsDesign,
    deliveryZone,
    deliveryFeeBdt,
    paymentMethod,
    bkashTrxId,
    grandTotalBdt,
    notes,
  ]);

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(orderSummaryText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  const handleStartBkashGateway = async () => {
    setCheckoutError('');
    setBkashLoading(true);
    try {
      const resp = await fetch('/api/bkash/create-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceId: selectedService.id,
          quantity,
          paperId,
          finishIds: selectedFinishIds,
          needsDesign,
          deliveryZone,
        }),
      });
      const data = (await resp.json()) as {
        gatewayReady?: boolean;
        bkashURL?: string;
        error?: string;
        message?: string;
      };
      if (!resp.ok) {
        setCheckoutError(data.error || 'Could not start bKash checkout.');
        return;
      }
      if (data.gatewayReady && data.bkashURL) {
        window.location.assign(data.bkashURL);
      } else if (data.message) {
        setCheckoutError(data.message);
      }
    } catch {
      setCheckoutError('Network error while connecting to bKash gateway.');
    } finally {
      setBkashLoading(false);
    }
  };

  const handleLogOrderBeforeWhatsApp = () => {
    const trimmedName = customerName.trim();
    const cleanedPhone = customerPhone.replace(/\s+/g, '');
    if (
      trimmedName.length < 2 ||
      !/^(?:\+?88)?01[3-9]\d{8}$/.test(cleanedPhone)
    ) {
      return;
    }
    if (deliveryZone !== 'pickup' && deliveryAddress.trim().length < 8) {
      return;
    }
    void fetch('/api/orders/confirm', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: trimmedName,
        customerPhone: cleanedPhone,
        deliveryZone,
        deliveryAddress: deliveryAddress.trim(),
        serviceId: selectedService.id,
        quantity,
        paperId,
        finishIds: selectedFinishIds,
        needsDesign,
        paymentMethod,
        bkashTrxId: bkashTrxId.trim(),
        notes: notes.trim(),
      }),
    }).catch(() => {
      // Non-blocking background log when opening WhatsApp
    });
  };

  return (
    <div
      id="quote-builder"
      className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12"
    >
      {/* Left Configuration + Customer Details & bKash Payment */}
      <div className="space-y-7 rounded-xl border border-[#D5DFE9] bg-white p-5 shadow-xs sm:p-8 lg:col-span-7">
        {/* Step 1: Service Selection */}
        <div>
          <label
            htmlFor="quote-service-select"
            className="block text-sm font-semibold text-[#0B111A]"
          >
            1. Print or Design Service
          </label>
          <select
            id="quote-service-select"
            value={selectedService.id}
            onChange={(e) => {
              const found = catalog.services.find((s) => s.id === e.target.value);
              if (found) onChangeService(found);
            }}
            className="mt-2 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-3 text-sm font-medium text-[#0B111A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
          >
            {catalog.services.map((item) => (
              <option key={item.id} value={item.id}>
                {item.categoryLabel} — {item.title} (From ৳
                {item.startingPriceBdt.toLocaleString('en-US')})
              </option>
            ))}
          </select>
        </div>

        {/* Step 2: Quantity */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[#0B111A]">
              2. Quantity ({selectedService.unitLabel})
            </span>
            <span className="font-mono text-xs text-[#64748B] tabular-nums">
              Selected: {quantity}
            </span>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {selectedService.quantityPresets.map((preset) => {
              const isActive = quantity === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setQuantity(preset)}
                  className={`rounded-lg border px-4 py-2 font-mono text-xs font-semibold tabular-nums transition-colors duration-150 ${
                    isActive
                      ? 'border-[#0B111A] bg-[#0B111A] text-white'
                      : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#334155] hover:border-[#94A3B8]'
                  }`}
                >
                  {preset}
                </button>
              );
            })}

            <div className="flex items-center gap-2 pl-1">
              <label htmlFor="custom-qty" className="text-xs text-[#64748B]">
                Custom:
              </label>
              <input
                id="custom-qty"
                type="number"
                min={1}
                max={50000}
                value={quantity}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setQuantity(Number.isNaN(val) ? 1 : Math.max(1, val));
                }}
                className="w-24 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 font-mono text-xs font-semibold text-[#0B111A] tabular-nums focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Step 3 & 4: Size & Paper Stock */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="quote-size-select"
              className="block text-sm font-semibold text-[#0B111A]"
            >
              3. Dimensions / Size
            </label>
            <select
              id="quote-size-select"
              value={
                !customSizeMode && availableSizeOptions.includes(sizeText)
                  ? sizeText
                  : '__custom__'
              }
              onChange={(e) => {
                if (e.target.value === '__custom__') {
                  setCustomSizeMode(true);
                } else {
                  setCustomSizeMode(false);
                  setSizeText(e.target.value);
                }
              }}
              className="mt-2 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0B111A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            >
              {availableSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
              <option value="__custom__">Custom Size...</option>
            </select>

            {(customSizeMode || !availableSizeOptions.includes(sizeText)) && (
              <input
                id="quote-size-input"
                type="text"
                value={sizeText}
                onChange={(e) => setSizeText(e.target.value)}
                placeholder="Enter custom dimensions..."
                className="mt-2 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2 text-xs text-[#0B111A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
              />
            )}
          </div>

          {!selectedService.isDesignOnly && (
            <div>
              <label
                htmlFor="quote-paper-select"
                className="block text-sm font-semibold text-[#0B111A]"
              >
                4. Paper / Media Stock
              </label>
              <select
                id="quote-paper-select"
                value={paperId}
                onChange={(e) => setPaperId(e.target.value)}
                className="mt-2 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0B111A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
              >
                {availablePapers.map((stock) => (
                  <option key={stock.id} value={stock.id}>
                    {stock.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Step 5: Finishing Treatments */}
        {!selectedService.isDesignOnly && availableFinishes.length > 0 && (
          <div>
            <span className="block text-sm font-semibold text-[#0B111A]">
              5. Finishing &amp; Lamination Options
            </span>
            <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {availableFinishes.map((finish) => {
                const checked = selectedFinishIds.includes(finish.id);
                return (
                  <label
                    key={finish.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors duration-150 ${
                      checked
                        ? 'border-[#1D4ED8] bg-[#EFF6FF]'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#CBD5E1]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleFinish(finish.id)}
                      className="mt-0.5 h-4 w-4 rounded border-[#CBD5E1] accent-[#0B111A]"
                    />
                    <div className="min-w-0">
                      <span className="block text-xs font-semibold text-[#0B111A]">
                        {finish.label}
                      </span>
                      <span className="mt-0.5 block text-[11px] leading-snug text-[#475569]">
                        {finish.summary}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 6: Graphic Design + Pathao Courier Delivery */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {!selectedService.isDesignOnly && (
            <div>
              <span className="block text-sm font-semibold text-[#0B111A]">
                6. Graphic Design Support
              </span>
              <div className="mt-2 grid grid-cols-2 gap-2 rounded-lg border border-[#D5DFE9] bg-[#F8FAFC] p-1">
                <button
                  type="button"
                  onClick={() => setNeedsDesign(false)}
                  className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                    !needsDesign
                      ? 'bg-[#0B111A] text-white'
                      : 'text-[#475569] hover:text-[#0B111A]'
                  }`}
                >
                  Have Ready File
                </button>
                <button
                  type="button"
                  onClick={() => setNeedsDesign(true)}
                  className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                    needsDesign
                      ? 'bg-[#0B111A] text-white'
                      : 'text-[#475569] hover:text-[#0B111A]'
                  }`}
                >
                  Design (+৳{selectedService.designFeeBdt})
                </button>
              </div>
            </div>
          )}

          <div className={selectedService.isDesignOnly ? 'sm:col-span-2' : ''}>
            <label
              htmlFor="quote-delivery"
              className="flex items-center gap-1.5 text-sm font-semibold text-[#0B111A]"
            >
              <Truck className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              <span>Pathao Courier / Pickup</span>
            </label>
            <select
              id="quote-delivery"
              value={deliveryZone}
              onChange={(e) =>
                setDeliveryZone(e.target.value as DeliveryZoneKey)
              }
              className="mt-2 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0B111A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            >
              {DELIVERY_ZONES.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-[11px] text-[#64748B]">{deliveryEta}</p>
          </div>
        </div>

        {/* Step 7: Customer Details & Payment Only (bKash / COD) */}
        <div className="space-y-4 border-t border-[#E2E8F0] pt-6">
          <h3 className="text-sm font-bold text-[#0B111A]">
            7. Customer Details &amp; Payment
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="checkout-name"
                className="block text-xs font-semibold text-[#334155]"
              >
                Your Name / Business
              </label>
              <input
                id="checkout-name"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g., Karim Enterprise"
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0B111A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="checkout-phone"
                className="block text-xs font-semibold text-[#334155]"
              >
                Mobile Number (BD)
              </label>
              <input
                id="checkout-phone"
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="018XXXXXXXX"
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 font-mono text-sm text-[#0B111A] placeholder:font-sans placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {deliveryZone !== 'pickup' && (
            <div>
              <label
                htmlFor="checkout-address"
                className="block text-xs font-semibold text-[#334155]"
              >
                Full Delivery Address (for Pathao Courier)
              </label>
              <input
                id="checkout-address"
                type="text"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="House, Road, Area (e.g., Nasirabad, Chattogram)"
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0B111A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
              />
            </div>
          )}

          {/* Payment Method Selector: bKash (Payment Only) vs Cash on Delivery */}
          <div>
            <span className="block text-xs font-semibold text-[#334155]">
              Payment Option
            </span>
            <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('bkash')}
                className={`flex items-center justify-between rounded-lg border px-4 py-3 text-left text-xs font-semibold transition-colors ${
                  paymentMethod === 'bkash'
                    ? 'border-[#E2136E] bg-[#FDF2F8] text-[#831843]'
                    : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#475569] hover:border-[#94A3B8]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-[#E2136E]" aria-hidden="true" />
                  <span>Pay with bKash</span>
                </span>
                <span className="font-mono text-[11px] font-bold text-[#BE185D]">
                  Payment
                </span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('cod')}
                className={`flex items-center justify-between rounded-lg border px-4 py-3 text-left text-xs font-semibold transition-colors ${
                  paymentMethod === 'cod'
                    ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#0B111A]'
                    : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#475569] hover:border-[#94A3B8]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                  <span>Cash on Delivery</span>
                </span>
                <span className="font-mono text-[11px] text-[#64748B]">COD</span>
              </button>
            </div>
          </div>

          {paymentMethod === 'bkash' && (
            <div className="space-y-3 rounded-lg border border-[#FBCFE8] bg-[#FDF2F8] p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#831843]">
                    bKash Payment Number:{' '}
                    <span className="font-mono text-[#E2136E] tabular-nums">
                      {integrationStatus.bkashMerchantNumber}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#9D174D]">
                    {integrationStatus.bkashConfigured
                      ? 'Pay online via bKash below, then send your ready order memo on WhatsApp.'
                      : 'Send payment to this bKash number or share screenshot directly on WhatsApp.'}
                  </p>
                </div>
                {integrationStatus.bkashConfigured && (
                  <button
                    type="button"
                    disabled={bkashLoading}
                    onClick={handleStartBkashGateway}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#E2136E] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#C90F60] disabled:opacity-60 whitespace-nowrap"
                  >
                    {bkashLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : null}
                    Pay with bKash (৳{grandTotalBdt.toLocaleString('en-US')})
                  </button>
                )}
              </div>

              <div>
                <label
                  htmlFor="bkash-trx-id"
                  className="block text-[11px] font-semibold text-[#831843]"
                >
                  bKash Transaction ID / TrxID (Optional)
                </label>
                <input
                  id="bkash-trx-id"
                  type="text"
                  value={bkashTrxId}
                  onChange={(e) => setBkashTrxId(e.target.value.toUpperCase())}
                  placeholder="e.g., BGH7X9K2M1"
                  className="mt-1 w-full rounded-lg border border-[#F9A8D4] bg-white px-3.5 py-2 font-mono text-xs text-[#0B111A] placeholder:font-sans placeholder:text-[#94A3B8] focus:border-[#E2136E] focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Optional Notes */}
          <div>
            <label
              htmlFor="quote-notes"
              className="block text-xs font-semibold text-[#334155]"
            >
              Job Notes (Colors, Deadline, Bangla/English Text)
            </label>
            <input
              id="quote-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Need gold foil on logo, delivery before Thursday..."
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0B111A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>

          {checkoutError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
            >
              {checkoutError}
            </p>
          )}
        </div>
      </div>

      {/* Right Side Live Order Memo */}
      <aside className="sticky top-22 rounded-xl border border-[#CBD5E1] bg-white p-5 text-[#0B111A] shadow-[0_8px_28px_rgba(11,17,26,0.06)] sm:p-8 lg:col-span-5">
        <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
          <div>
            <p className="text-xs font-semibold text-[#1D4ED8]">
              Live Order Memo
            </p>
            <h3 className="mt-1 text-xl font-bold text-[#0B111A]">
              {selectedService.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={handleReset}
            title="Reset configurator"
            aria-label="Reset quote options"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#CBD5E1] text-[#64748B] transition-colors hover:border-[#94A3B8] hover:text-[#0B111A]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <dl className="mt-5 space-y-3 text-sm">
          {(customerName.trim() || customerPhone.trim()) && (
            <div className="flex justify-between gap-4">
              <dt className="text-[#64748B]">Customer</dt>
              <dd className="text-right font-medium text-[#0B111A]">
                {[customerName.trim(), customerPhone.trim()]
                  .filter(Boolean)
                  .join(' · ')}
              </dd>
            </div>
          )}

          {deliveryZone !== 'pickup' && deliveryAddress.trim() && (
            <div className="flex justify-between gap-4">
              <dt className="text-[#64748B]">Address</dt>
              <dd className="text-right text-xs font-medium text-[#334155]">
                {deliveryAddress.trim()}
              </dd>
            </div>
          )}

          <div className="flex justify-between gap-4">
            <dt className="text-[#64748B]">Quantity</dt>
            <dd className="font-mono font-medium text-[#0B111A] tabular-nums">
              {quantity} ({selectedService.unitLabel})
            </dd>
          </div>

          <div className="flex justify-between gap-4">
            <dt className="text-[#64748B]">Size / Format</dt>
            <dd className="text-right font-medium text-[#0B111A]">{sizeText}</dd>
          </div>

          {!selectedService.isDesignOnly && (
            <div className="flex justify-between gap-4">
              <dt className="text-[#64748B]">Paper Stock</dt>
              <dd className="text-right font-medium text-[#0B111A]">
                {activePaper.name}
              </dd>
            </div>
          )}

          <div className="flex justify-between gap-4">
            <dt className="text-[#64748B]">Payment</dt>
            <dd className="text-right font-medium text-[#0B111A]">
              {paymentMethod === 'bkash'
                ? bkashTrxId.trim()
                  ? `bKash (${bkashTrxId.trim()})`
                  : 'bKash Payment'
                : 'Cash on Delivery'}
            </dd>
          </div>

          <div className="flex justify-between gap-4 border-t border-[#E2E8F0] pt-3">
            <dt className="text-[#64748B]">Base Print / Studio</dt>
            <dd className="font-mono font-medium text-[#0B111A] tabular-nums">
              ৳{estimate.printSubtotal.toLocaleString('en-US')}
            </dd>
          </div>

          {estimate.finishCost > 0 && (
            <div className="flex justify-between gap-4">
              <dt className="text-[#64748B]">
                Finishing ({activeFinishes.length})
              </dt>
              <dd className="font-mono font-medium text-[#0B111A] tabular-nums">
                +৳{estimate.finishCost.toLocaleString('en-US')}
              </dd>
            </div>
          )}

          {estimate.designCost > 0 && (
            <div className="flex justify-between gap-4">
              <dt className="text-[#64748B]">Graphic Design Fee</dt>
              <dd className="font-mono font-medium text-[#0B111A] tabular-nums">
                +৳{estimate.designCost.toLocaleString('en-US')}
              </dd>
            </div>
          )}

          <div className="flex justify-between gap-4">
            <dt className="text-[#64748B]">Pathao Courier Fee</dt>
            <dd className="font-mono font-medium text-[#0B111A] tabular-nums">
              {deliveryFeeBdt === 0
                ? 'Free'
                : `+৳${deliveryFeeBdt.toLocaleString('en-US')}`}
            </dd>
          </div>
        </dl>

        <div className="mt-6 rounded-lg border border-[#D5DFE9] bg-[#F4F7FA] p-4">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-xs font-semibold text-[#475569]">
              Estimated Grand Total
            </span>
            <span className="font-mono text-2xl font-bold text-[#0B111A] tabular-nums">
              ৳{grandTotalBdt.toLocaleString('en-US')}
            </span>
          </div>
          <p className="mt-1.5 font-mono text-[11px] text-[#64748B] tabular-nums">
            Approx. ৳{estimate.unitAverage.toLocaleString('en-US')} per unit ·
            Turnaround: {selectedService.turnaround}
          </p>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <a
            href={buildWhatsAppUrl(orderSummaryText)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleLogOrderBeforeWhatsApp}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#16A34A] px-5 py-3 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(22,163,74,0.22)] transition-colors hover:bg-[#15803D]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Send Order on WhatsApp
          </a>

          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-5 py-2 text-xs font-semibold text-[#334155] transition-colors hover:border-[#94A3B8] hover:text-[#0B111A]"
          >
            {copied ? (
              <>
                <Check
                  className="h-3.5 w-3.5 text-[#1D4ED8]"
                  aria-hidden="true"
                />
                Order Memo Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy Order Memo
              </>
            )}
          </button>
        </div>
      </aside>
    </div>
  );
}
