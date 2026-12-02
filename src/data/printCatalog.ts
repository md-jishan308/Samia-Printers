export type PageRoute = 'home' | 'pricing' | 'order' | 'admin';

export interface PrintService {
  id: string;
  category: string;
  categoryLabel: string;
  title: string;
  tagline: string;
  startingPriceBdt: number;
  unitLabel: string;
  turnaround: string;
  imageSrc?: string;
  specimenType?: 'graphic-layout' | 'stationery-pad';
  defaultPaperId: string;
  defaultSize: string;
  sizeOptions: string[];
  allowedPaperIds: string[];
  allowedFinishIds: string[];
  defaultFinishes: string[];
  quantityPresets: number[];
  baseUnitRateBdt: number;
  designFeeBdt: number;
  isDesignOnly?: boolean;
  highlights: string[];
}

export interface PaperStock {
  id: string;
  name: string;
  gsmOrWeight: string;
  finishFeel: string;
  recommendedFor: string;
  multiplier: number;
}

export interface FinishingOption {
  id: string;
  label: string;
  summary: string;
  recommendedGsm: string;
  adderFlatBdt: number;
  adderPerUnitBdt: number;
}

export interface PrintSizeSpec {
  id: string;
  name: string;
  inches: string;
  millimeters: string;
  category: string;
  useCase: string;
}

export interface CatalogData {
  brandLogoSrc?: string;
  services: PrintService[];
  papers: PaperStock[];
  finishes: FinishingOption[];
  sizes: PrintSizeSpec[];
}

export const BUSINESS_NAME = 'Samia Computer & Printers';
export const BUSINESS_NAME_BN = 'সামিয়া কম্পিউটার & প্রিন্টার্স';
export const OWNER_NAME = 'Sakibul Hasan Jisan';
export const OWNER_NAME_BN = 'সাকিবুল হাসান জিসান';
export const OWNER_ROLE = 'Director & Graphic Designer';
export const OWNER_ROLE_BN = 'পরিচালক / গ্রাফিক্স ডিজাইনার';
export const BUSINESS_EMAIL = 'samiaprintrs2015@gmail.com';
export const WHATSAPP_NUMBER = '8801945451308';
export const DISPLAY_PHONE = '01945-451308';
export const BUSINESS_ADDRESS = 'চেয়ারম্যান গলির শেষ মাথায়, আন্দরকিল্লা, কোতোয়ালি, চট্টগ্রাম';
export const BUSINESS_ADDRESS_EN = 'Chairman Goli End, Andarkilla, Kotowali, Chattogram';
export const BUSINESS_HOURS = 'Sat–Thu, 10:00 AM – 8:00 PM';
export const DEFAULT_BRAND_LOGO = '/assets/aistudio/Untitled-4_17bc92c8.png';

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function deriveCategoryTabs(
  services: PrintService[]
): { key: string; label: string }[] {
  const seen = new Map<string, string>();
  for (const item of services) {
    if (!seen.has(item.category)) {
      seen.set(item.category, item.categoryLabel);
    }
  }
  return [
    { key: 'all', label: 'All Services' },
    ...Array.from(seen.entries()).map(([key, label]) => ({ key, label })),
  ];
}

export const PAPER_STOCKS: PaperStock[] = [
  {
    id: 'art-card-350',
    name: '350 GSM Art Card',
    gsmOrWeight: '350 GSM',
    finishFeel: 'Smooth coated rigid board',
    recommendedFor: 'Visiting cards, tags, premium covers, invitations',
    multiplier: 1.0,
  },
  {
    id: 'textured-400',
    name: '400 GSM Imported Textured Board',
    gsmOrWeight: '400 GSM',
    finishFeel: 'Tactile linen / cotton weave',
    recommendedFor: 'Executive visiting cards, luxury folders, certificates',
    multiplier: 1.28,
  },
  {
    id: 'art-paper-150',
    name: '150 GSM Gloss / Matte Art Paper',
    gsmOrWeight: '150 GSM',
    finishFeel: 'Crisp coated sheet for vivid ink',
    recommendedFor: 'Posters, flyers, brochures, catalog inner pages',
    multiplier: 1.0,
  },
  {
    id: 'offset-100',
    name: '100 GSM Uncoated Offset Paper',
    gsmOrWeight: '100 GSM',
    finishFeel: 'Natural writable matte paper',
    recommendedFor: 'Letterheads, books, pads, office stationery',
    multiplier: 0.92,
  },
  {
    id: 'star-flex-340',
    name: '340 GSM Star Flex / PVC Vinyl',
    gsmOrWeight: '340 GSM',
    finishFeel: 'Weatherproof tear-resistant vinyl',
    recommendedFor: 'Outdoor shop banners, standees, event backdrops',
    multiplier: 1.12,
  },
  {
    id: 'kraft-box-300',
    name: '300 GSM Swedish / Kraft Board',
    gsmOrWeight: '300–350 GSM',
    finishFeel: 'High-strength folding carton board',
    recommendedFor: 'Retail product boxes, food sleeves, die-cut packaging',
    multiplier: 1.18,
  },
];

export const FINISHING_OPTIONS: FinishingOption[] = [
  {
    id: 'matte-lam',
    label: 'Matte Lamination',
    summary: 'Velvety anti-glare protective film on one or both sides',
    recommendedGsm: '170–400 GSM',
    adderFlatBdt: 150,
    adderPerUnitBdt: 1.5,
  },
  {
    id: 'gloss-lam',
    label: 'Gloss Lamination',
    summary: 'High-shine moisture-resistant coat for vibrant color punch',
    recommendedGsm: '150–350 GSM',
    adderFlatBdt: 140,
    adderPerUnitBdt: 1.2,
  },
  {
    id: 'spot-uv',
    label: 'Raised Spot UV',
    summary: 'Selective glossy UV highlight over logos or headlines',
    recommendedGsm: '350+ GSM',
    adderFlatBdt: 450,
    adderPerUnitBdt: 2.5,
  },
  {
    id: 'gold-foil',
    label: 'Gold / Silver Foil Stamp',
    summary: 'Hot metallic foil impression for luxury cards and book covers',
    recommendedGsm: '300–400 GSM',
    adderFlatBdt: 650,
    adderPerUnitBdt: 3.0,
  },
  {
    id: 'die-cut',
    label: 'Custom Die-Cut / Round Corners',
    summary: 'Precision shaped edges, sticker kiss-cuts, or rounded corners',
    recommendedGsm: 'All rigid & sticker stocks',
    adderFlatBdt: 350,
    adderPerUnitBdt: 1.5,
  },
  {
    id: 'perfect-bind',
    label: 'Perfect / Section Binding',
    summary: 'Square spine PUR glue or thread-sewn binding for books',
    recommendedGsm: '80–150 GSM inner + 300 GSM cover',
    adderFlatBdt: 300,
    adderPerUnitBdt: 18,
  },
];

export const PRINT_SIZES: PrintSizeSpec[] = [
  {
    id: 'size-vc',
    name: 'Standard Visiting Card',
    inches: '3.5" × 2.0"',
    millimeters: '89 × 51 mm',
    category: 'Visiting Cards',
    useCase: 'Pocket-ready standard corporate & personal cards',
  },
  {
    id: 'size-a5',
    name: 'A5 Handbill / Flyer',
    inches: '5.8" × 8.3"',
    millimeters: '148 × 210 mm',
    category: 'Flyers & Books',
    useCase: 'Compact flyers, prescription pads, pocket booklets',
  },
  {
    id: 'size-a4',
    name: 'A4 Letterhead / Catalog',
    inches: '8.3" × 11.7"',
    millimeters: '210 × 297 mm',
    category: 'Stationery & Catalogs',
    useCase: 'Corporate letterheads, company profiles, tri-fold menus',
  },
  {
    id: 'size-a3',
    name: 'A3 Wall Poster',
    inches: '11.7" × 16.5"',
    millimeters: '297 × 420 mm',
    category: 'Posters',
    useCase: 'Retail window promos, indoor notices, event charts',
  },
  {
    id: 'size-a2',
    name: 'A2 / Double Crown Poster',
    inches: '16.5" × 23.4"',
    millimeters: '420 × 594 mm',
    category: 'Posters',
    useCase: 'High-impact street posters, academy & campaign displays',
  },
  {
    id: 'size-standee',
    name: 'X-Banner / Roll-Up Standee',
    inches: '2.5 ft × 6.0 ft',
    millimeters: '762 × 1829 mm',
    category: 'Banners & Signage',
    useCase: 'Showrooms, trade fairs, seminar stage entrances',
  },
  {
    id: 'size-flex',
    name: 'Outdoor Signboard / Flex',
    inches: 'Custom (per sq. ft)',
    millimeters: 'Up to 10 ft seamless roll',
    category: 'Banners & Signage',
    useCase: 'Shopfront fasciae, event gates, highway hoardings',
  },
];

export const PRINT_SERVICES: PrintService[] = [
  {
    id: 'visiting-cards-pro',
    category: 'visiting-cards',
    categoryLabel: 'Visiting Cards',
    title: 'Executive Visiting Cards',
    tagline:
      'Double-sided offset or digital cards on crisp 350–400 GSM board with matte lamination, spot UV, or metallic foil.',
    startingPriceBdt: 450,
    unitLabel: 'per 100 pcs',
    turnaround: '24–48 hrs',
    imageSrc: '/src/assets/images/print_visiting_cards_1796197753093.jpg',
    defaultPaperId: 'art-card-350',
    defaultSize: '3.5" × 2.0" Standard',
    sizeOptions: ['3.5" × 2.0" Standard', '3.5" × 2.0" Rounded', '2.5" × 2.5" Square'],
    allowedPaperIds: ['art-card-350', 'textured-400'],
    allowedFinishIds: ['matte-lam', 'gloss-lam', 'spot-uv', 'gold-foil', 'die-cut'],
    defaultFinishes: ['matte-lam'],
    quantityPresets: [100, 250, 500, 1000],
    baseUnitRateBdt: 3.5,
    designFeeBdt: 400,
    highlights: ['Single or double-sided CMYK', 'Matte, velvet, or foil options', 'Sharp 3.5" × 2" trim'],
  },
  {
    id: 'posters-flyers-suite',
    category: 'posters',
    categoryLabel: 'Posters & Flyers',
    title: 'Posters, Flyers & Brochures',
    tagline:
      'High-saturation promotional posters, A4/A5 flyers, and folded restaurant or clinic brochures printed on 150 GSM art paper.',
    startingPriceBdt: 1200,
    unitLabel: 'per 100 pcs',
    turnaround: '2–3 days',
    imageSrc: '/src/assets/images/print_posters_flyers_1796197753721.jpg',
    defaultPaperId: 'art-paper-150',
    defaultSize: 'A3 (11.7" × 16.5")',
    sizeOptions: ['A5 (5.8" × 8.3")', 'A4 (8.3" × 11.7")', 'A3 (11.7" × 16.5")', 'A2 (16.5" × 23.4")'],
    allowedPaperIds: ['art-paper-150', 'art-card-350', 'offset-100'],
    allowedFinishIds: ['matte-lam', 'gloss-lam', 'die-cut'],
    defaultFinishes: ['gloss-lam'],
    quantityPresets: [100, 250, 500, 1000],
    baseUnitRateBdt: 11,
    designFeeBdt: 650,
    highlights: ['A5, A4, A3 & A2 formats', 'Bi-fold & tri-fold creasing', 'Crisp offset halftone fidelity'],
  },
  {
    id: 'logo-brand-identity',
    category: 'logos',
    categoryLabel: 'Logo & Branding',
    title: 'Logo & Brand Identity Suite',
    tagline:
      'Original vector logo concepts, color & typography guidelines, plus print-ready letterhead, envelope, and card templates.',
    startingPriceBdt: 2500,
    unitLabel: 'per brand kit',
    turnaround: '3–5 days',
    imageSrc: '/src/assets/images/design_logo_branding_1796197753261.jpg',
    defaultPaperId: 'textured-400',
    defaultSize: 'Full Vector (AI, SVG, PDF, PNG)',
    sizeOptions: ['Logo Only (AI, SVG, PNG)', 'Full Vector + Stationery Suite'],
    allowedPaperIds: [],
    allowedFinishIds: [],
    defaultFinishes: [],
    quantityPresets: [1, 2, 3],
    baseUnitRateBdt: 2500,
    designFeeBdt: 0,
    isDesignOnly: true,
    highlights: ['3 initial concept directions', 'Print & social vector exports', 'CMYK + Pantone color sheet'],
  },
  {
    id: 'banners-signage-flex',
    category: 'banners',
    categoryLabel: 'Banners & Signage',
    title: 'PVC Banners, Flex & Standees',
    tagline:
      'Weather-resistant large-format vinyl banners, aluminum roll-up standees, and backlit shopfront boards with brass eyelets.',
    startingPriceBdt: 45,
    unitLabel: 'per sq. ft',
    turnaround: 'Same day–24 hrs',
    imageSrc: '/src/assets/images/print_banners_signage_1796197757061.jpg',
    defaultPaperId: 'star-flex-340',
    defaultSize: '3 ft × 6 ft Roll-Up / Custom sq. ft',
    sizeOptions: ['2.5 ft × 6 ft X-Banner', '3 ft × 6 ft Roll-Up Standee', 'Custom Shopfront Flex (sq. ft)'],
    allowedPaperIds: ['star-flex-340'],
    allowedFinishIds: [],
    defaultFinishes: [],
    quantityPresets: [18, 36, 60, 100],
    baseUnitRateBdt: 45,
    designFeeBdt: 500,
    highlights: ['UV-stable outdoor ink', 'Aluminum standee hardware', 'Hemmed edges & grommets'],
  },
  {
    id: 'books-catalogs-print',
    category: 'books',
    categoryLabel: 'Books & Catalogs',
    title: 'Books, Profiles & Catalogs',
    tagline:
      'Academic books, annual reports, and product catalogs with crisp pagination, saddle-stitching, or PUR perfect binding.',
    startingPriceBdt: 120,
    unitLabel: 'per copy (min 50)',
    turnaround: '4–7 days',
    imageSrc: '/src/assets/images/print_books_catalogs_1796197752578.jpg',
    defaultPaperId: 'offset-100',
    defaultSize: 'A4 / Crown Octavo',
    sizeOptions: ['A5 Booklet', 'A4 Catalog', 'Crown Octavo Book'],
    allowedPaperIds: ['offset-100', 'art-paper-150', 'art-card-350'],
    allowedFinishIds: ['matte-lam', 'gloss-lam', 'perfect-bind'],
    defaultFinishes: ['matte-lam', 'perfect-bind'],
    quantityPresets: [50, 100, 250, 500],
    baseUnitRateBdt: 110,
    designFeeBdt: 1800,
    highlights: ['Cover + multi-page layout', 'Hardcover & PUR binding', '80–150 GSM inner options'],
  },
  {
    id: 'packaging-stickers-custom',
    category: 'packaging',
    categoryLabel: 'Packaging & Stickers',
    title: 'Custom Boxes & Die-Cut Stickers',
    tagline:
      'Branded folding cartons, food sleeves, waterproof vinyl stickers, and bottle labels tailored to your product dimensions.',
    startingPriceBdt: 1800,
    unitLabel: 'per 100 pcs',
    turnaround: '3–5 days',
    imageSrc: '/src/assets/images/print_packaging_stickers_1796197806639.jpg',
    defaultPaperId: 'kraft-box-300',
    defaultSize: 'Custom Dieline / 3" × 3" Label',
    sizeOptions: ['2" × 2" Die-Cut Sticker', '3" × 3" Product Label', 'Custom Folding Carton Box'],
    allowedPaperIds: ['kraft-box-300', 'art-card-350'],
    allowedFinishIds: ['matte-lam', 'gloss-lam', 'spot-uv', 'gold-foil', 'die-cut'],
    defaultFinishes: ['matte-lam', 'die-cut'],
    quantityPresets: [100, 250, 500, 1000],
    baseUnitRateBdt: 15,
    designFeeBdt: 850,
    highlights: ['Custom box dieline drafting', 'Waterproof matte vinyl labels', 'Food-safe board options'],
  },
  {
    id: 'graphic-design-layout',
    category: 'graphics',
    categoryLabel: 'Graphic Design',
    title: 'Graphic Design & Pre-Press Layout',
    tagline:
      'Dedicated graphic designers for social campaigns, menu boards, event banners, and press-ready CMYK artwork preparation.',
    startingPriceBdt: 800,
    unitLabel: 'per artwork',
    turnaround: '24–48 hrs',
    specimenType: 'graphic-layout',
    defaultPaperId: 'art-paper-150',
    defaultSize: 'Print & Digital Pack (300 DPI)',
    sizeOptions: ['Print-Ready CMYK File', 'Social + Print Bundle'],
    allowedPaperIds: [],
    allowedFinishIds: [],
    defaultFinishes: [],
    quantityPresets: [1, 3, 5, 10],
    baseUnitRateBdt: 800,
    designFeeBdt: 0,
    isDesignOnly: true,
    highlights: ['CMYK bleed & trim setup', 'Bilingual Bangla & English type', 'Source files included'],
  },
  {
    id: 'office-pads-memos',
    category: 'graphics',
    categoryLabel: 'Graphic Design',
    title: 'Letterheads, Pads & Cash Memos',
    tagline:
      'Custom-numbered carbonless invoice books, doctor prescription pads, and crisp 100 GSM corporate letterheads.',
    startingPriceBdt: 950,
    unitLabel: 'per 10 pads',
    turnaround: '2–4 days',
    specimenType: 'stationery-pad',
    defaultPaperId: 'offset-100',
    defaultSize: 'A4 / A5 Bound Pad',
    sizeOptions: ['A5 Memo / Rx Pad', 'A4 Letterhead / Invoice Book'],
    allowedPaperIds: ['offset-100'],
    allowedFinishIds: [],
    defaultFinishes: [],
    quantityPresets: [10, 20, 50, 100],
    baseUnitRateBdt: 95,
    designFeeBdt: 400,
    highlights: ['Sequential serial numbering', 'NCR duplicate/triplicate sheets', 'Perforated tear-off binding'],
  },
];

export const DEFAULT_CATALOG: CatalogData = {
  brandLogoSrc: DEFAULT_BRAND_LOGO,
  services: PRINT_SERVICES,
  papers: PAPER_STOCKS,
  finishes: FINISHING_OPTIONS,
  sizes: PRINT_SIZES,
};

export interface QuoteEstimateInput {
  service: PrintService;
  quantity: number;
  paper: PaperStock;
  finishes: FinishingOption[];
  needsDesign: boolean;
}

export interface QuoteEstimateResult {
  printSubtotal: number;
  finishCost: number;
  designCost: number;
  estimatedTotal: number;
  unitAverage: number;
}

export function calculateQuoteEstimate({
  service,
  quantity,
  paper,
  finishes,
  needsDesign,
}: QuoteEstimateInput): QuoteEstimateResult {
  const safeQty = Math.max(1, quantity);

  let volumeDiscount = 1;
  if (!service.isDesignOnly) {
    if (safeQty >= 1000) volumeDiscount = 0.78;
    else if (safeQty >= 500) volumeDiscount = 0.86;
    else if (safeQty >= 250) volumeDiscount = 0.93;
  }

  const rawPrintCost = service.isDesignOnly
    ? service.baseUnitRateBdt * safeQty
    : safeQty * service.baseUnitRateBdt * paper.multiplier * volumeDiscount;

  const printSubtotal = Math.max(
    service.startingPriceBdt,
    Math.round(rawPrintCost / 10) * 10
  );

  const finishCost = service.isDesignOnly
    ? 0
    : finishes.reduce((sum, item) => {
        const unitPart =
          service.category === 'books'
            ? item.adderPerUnitBdt * safeQty
            : (item.adderPerUnitBdt * safeQty) / 2;
        return sum + Math.round((item.adderFlatBdt + unitPart) / 10) * 10;
      }, 0);

  const designCost = service.isDesignOnly ? 0 : needsDesign ? service.designFeeBdt : 0;

  const estimatedTotal = printSubtotal + finishCost + designCost;
  const unitAverage = Math.round(estimatedTotal / safeQty);

  return {
    printSubtotal,
    finishCost,
    designCost,
    estimatedTotal,
    unitAverage,
  };
}
