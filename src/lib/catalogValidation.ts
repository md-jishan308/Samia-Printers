import {
  DEFAULT_CATALOG,
  calculateQuoteEstimate,
  type CatalogData,
  type FinishingOption,
  type PaperStock,
  type PrintService,
  type PrintSizeSpec,
} from '../data/printCatalog.ts';

export interface ConfirmedOrderRecord {
  orderId: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  deliveryZone: string;
  deliveryAddress: string;
  serviceTitle: string;
  quantity: number;
  itemsTotalBdt: number;
  deliveryFeeBdt: number;
  grandTotalBdt: number;
  paymentMethod: 'bkash' | 'cod';
  paymentStatus: string;
  bkashTrxId?: string;
  pathaoStatus: string;
  pathaoConsignmentId?: string;
}

export function cloneDefaultCatalog(): CatalogData {
  return JSON.parse(JSON.stringify(DEFAULT_CATALOG)) as CatalogData;
}

export function isSafeImageSrc(src: unknown): src is string {
  if (typeof src !== 'string') return false;
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('/src/assets/')) {
    return !trimmed.includes('..');
  }
  if (trimmed.startsWith('https://')) {
    return trimmed.length <= 1024;
  }
  if (
    /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)
  ) {
    return trimmed.length <= 260_000;
  }
  return false;
}

export function sanitizeSlug(raw: string, fallback: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}

export function normalizeLoadedCatalog(
  raw: Partial<CatalogData> | null | undefined
): CatalogData {
  if (!raw || !Array.isArray(raw.services) || raw.services.length === 0) {
    return cloneDefaultCatalog();
  }
  const fallback = cloneDefaultCatalog();
  return {
    brandLogoSrc:
      isSafeImageSrc(raw.brandLogoSrc) &&
      raw.brandLogoSrc !== '/assets/aistudio/samia_logo.png'
        ? raw.brandLogoSrc
        : DEFAULT_CATALOG.brandLogoSrc,
    services: raw.services,
    papers: Array.isArray(raw.papers) ? raw.papers : fallback.papers,
    finishes: Array.isArray(raw.finishes) ? raw.finishes : fallback.finishes,
    sizes: Array.isArray(raw.sizes) ? raw.sizes : fallback.sizes,
  };
}

export function sanitizeCatalogPayload(
  body: Partial<CatalogData>,
  currentCatalog: CatalogData
): { ok: true; catalog: CatalogData } | { ok: false; error: string } {
  if (!Array.isArray(body.services) || body.services.length === 0) {
    return {
      ok: false,
      error: 'At least one product category/service is required.',
    };
  }

  const sanitizedPapers: PaperStock[] = Array.isArray(body.papers)
    ? body.papers
        .map((p, idx) => ({
          id: sanitizeSlug(String(p.id || p.name || ''), `paper-${idx + 1}`),
          name: String(p.name || '').trim().slice(0, 80),
          gsmOrWeight: String(p.gsmOrWeight || '300 GSM').trim().slice(0, 32),
          finishFeel: String(p.finishFeel || 'Standard finish').trim().slice(0, 90),
          recommendedFor: String(p.recommendedFor || 'General print')
            .trim()
            .slice(0, 120),
          multiplier: Math.max(0.5, Math.min(5, Number(p.multiplier) || 1)),
        }))
        .filter((p) => p.name.length > 0)
    : currentCatalog.papers;

  const sanitizedFinishes: FinishingOption[] = Array.isArray(body.finishes)
    ? body.finishes
        .map((f, idx) => ({
          id: sanitizeSlug(String(f.id || f.label || ''), `finish-${idx + 1}`),
          label: String(f.label || '').trim().slice(0, 60),
          summary: String(f.summary || 'Custom finishing').trim().slice(0, 120),
          recommendedGsm: String(f.recommendedGsm || 'All stocks').trim().slice(0, 40),
          adderFlatBdt: Math.max(0, Math.min(50000, Number(f.adderFlatBdt) || 0)),
          adderPerUnitBdt: Math.max(
            0,
            Math.min(5000, Number(f.adderPerUnitBdt) || 0)
          ),
        }))
        .filter((f) => f.label.length > 0)
    : currentCatalog.finishes;

  const sanitizedSizes: PrintSizeSpec[] = Array.isArray(body.sizes)
    ? body.sizes
        .map((s, idx) => ({
          id: sanitizeSlug(String(s.id || s.name || ''), `size-${idx + 1}`),
          name: String(s.name || '').trim().slice(0, 60),
          inches: String(s.inches || '').trim().slice(0, 40),
          millimeters: String(s.millimeters || '').trim().slice(0, 40),
          category: String(s.category || 'Custom').trim().slice(0, 40),
          useCase: String(s.useCase || '').trim().slice(0, 120),
        }))
        .filter((s) => s.name.length > 0)
    : currentCatalog.sizes;

  const sanitizedServices: PrintService[] = body.services.map((s, idx) => {
    const title = String(s.title || `Custom Service ${idx + 1}`)
      .trim()
      .slice(0, 80);
    const categoryLabel = String(s.categoryLabel || title).trim().slice(0, 45);
    const category = sanitizeSlug(
      String(s.category || categoryLabel),
      `category-${idx + 1}`
    );
    const quantityPresets = Array.isArray(s.quantityPresets)
      ? s.quantityPresets
          .map((q) => Math.max(1, Math.min(50000, Math.round(Number(q)))))
          .filter((q) => Number.isFinite(q) && q > 0)
      : [100, 250, 500];

    const sizeOptions = Array.isArray(s.sizeOptions)
      ? s.sizeOptions.map((sz) => String(sz).trim().slice(0, 60)).filter(Boolean)
      : [];

    const defaultSize = String(
      s.defaultSize || sizeOptions[0] || 'Standard Size'
    )
      .trim()
      .slice(0, 60);

    const allowedPaperIds = Array.isArray(s.allowedPaperIds)
      ? s.allowedPaperIds.map((pid) => String(pid))
      : [];

    const allowedFinishIds = Array.isArray(s.allowedFinishIds)
      ? s.allowedFinishIds.map((fid) => String(fid))
      : [];

    const defaultFinishes = Array.isArray(s.defaultFinishes)
      ? s.defaultFinishes.map((fid) => String(fid))
      : [];

    const defaultPaperId = String(
      s.defaultPaperId ||
        allowedPaperIds[0] ||
        sanitizedPapers[0]?.id ||
        'art-card-350'
    );

    const highlights = Array.isArray(s.highlights)
      ? s.highlights.map((h) => String(h).trim().slice(0, 90)).filter(Boolean)
      : [];

    const startingPriceBdt = Math.max(
      1,
      Math.min(1_000_000, Math.round(Number(s.startingPriceBdt) || 100))
    );

    return {
      id: sanitizeSlug(String(s.id || title), `service-${idx + 1}`),
      category,
      categoryLabel,
      title,
      tagline: String(s.tagline || '').trim().slice(0, 220),
      startingPriceBdt,
      unitLabel: String(s.unitLabel || 'per 100 pcs').trim().slice(0, 40),
      turnaround: String(s.turnaround || '2–3 days').trim().slice(0, 32),
      imageSrc: isSafeImageSrc(s.imageSrc) ? s.imageSrc.trim() : undefined,
      specimenType:
        s.specimenType === 'graphic-layout' || s.specimenType === 'stationery-pad'
          ? s.specimenType
          : undefined,
      defaultPaperId,
      defaultSize,
      sizeOptions: sizeOptions.length > 0 ? sizeOptions : [defaultSize],
      allowedPaperIds,
      allowedFinishIds,
      defaultFinishes,
      quantityPresets: quantityPresets.length > 0 ? quantityPresets : [100],
      baseUnitRateBdt: Math.max(
        1,
        Math.min(1_000_000, Number(s.baseUnitRateBdt) || startingPriceBdt / 100)
      ),
      designFeeBdt: Math.max(
        0,
        Math.min(100_000, Math.round(Number(s.designFeeBdt) || 0))
      ),
      isDesignOnly: Boolean(s.isDesignOnly),
      highlights:
        highlights.length > 0
          ? highlights
          : ['Custom print & design specification'],
    };
  });

  const nextBrandLogoSrc =
    body.brandLogoSrc === ''
      ? DEFAULT_CATALOG.brandLogoSrc
      : isSafeImageSrc(body.brandLogoSrc)
        ? body.brandLogoSrc.trim()
        : currentCatalog.brandLogoSrc || DEFAULT_CATALOG.brandLogoSrc;

  return {
    ok: true,
    catalog: {
      brandLogoSrc: nextBrandLogoSrc,
      services: sanitizedServices,
      papers: sanitizedPapers,
      finishes: sanitizedFinishes,
      sizes: sanitizedSizes,
    },
  };
}

export function getZoneDeliveryFee(deliveryZone: string): number {
  if (deliveryZone === 'pickup') return 0;
  if (deliveryZone === 'chattogram') return 60;
  return 120;
}

export function computeOrderAmountFromCatalog(
  catalog: CatalogData,
  input: {
    serviceId: string;
    quantity: number;
    paperId: string;
    finishIds: string[];
    needsDesign: boolean;
  }
): {
  service: PrintService;
  itemsTotal: number;
} | null {
  const service = catalog.services.find((s) => s.id === input.serviceId);
  if (!service) return null;

  const paper =
    catalog.papers.find((p) => p.id === input.paperId) ||
    catalog.papers[0] ||
    DEFAULT_CATALOG.papers[0];

  const finishes = catalog.finishes.filter((f) =>
    input.finishIds.includes(f.id)
  );

  const safeQty = Math.min(50000, Math.max(1, Math.floor(input.quantity)));
  const estimate = calculateQuoteEstimate({
    service,
    quantity: safeQty,
    paper,
    finishes,
    needsDesign: Boolean(input.needsDesign),
  });

  return { service, itemsTotal: estimate.estimatedTotal };
}
