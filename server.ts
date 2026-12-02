import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, {
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import {
  DEFAULT_CATALOG,
  calculateQuoteEstimate,
  type CatalogData,
  type FinishingOption,
  type PaperStock,
  type PrintService,
  type PrintSizeSpec,
} from './src/data/printCatalog.ts';

const PORT = 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Ephemeral fallback signing key when SESSION_SECRET isn't set
const SESSION_SIGNING_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

interface ConfirmedOrderRecord {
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

interface PersistedStore {
  adminCredentialHash: string | null;
  catalog: CatalogData;
  orders: ConfirmedOrderRecord[];
}

function cloneDefaultCatalog(): CatalogData {
  return JSON.parse(JSON.stringify(DEFAULT_CATALOG)) as CatalogData;
}

function loadStore(): PersistedStore {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (
      STORE_PATH.startsWith(DATA_DIR + path.sep) &&
      fs.existsSync(STORE_PATH)
    ) {
      const parsed = JSON.parse(
        fs.readFileSync(STORE_PATH, 'utf8')
      ) as Partial<PersistedStore>;
      if (parsed && parsed.catalog && Array.isArray(parsed.catalog.services)) {
        return {
          adminCredentialHash:
            typeof parsed.adminCredentialHash === 'string'
              ? parsed.adminCredentialHash
              : null,
          catalog: {
            brandLogoSrc:
              isSafeImageSrc(parsed.catalog.brandLogoSrc) &&
              parsed.catalog.brandLogoSrc !== '/assets/aistudio/samia_logo.png'
                ? parsed.catalog.brandLogoSrc
                : DEFAULT_CATALOG.brandLogoSrc,
            services: parsed.catalog.services,
            papers: Array.isArray(parsed.catalog.papers)
              ? parsed.catalog.papers
              : cloneDefaultCatalog().papers,
            finishes: Array.isArray(parsed.catalog.finishes)
              ? parsed.catalog.finishes
              : cloneDefaultCatalog().finishes,
            sizes: Array.isArray(parsed.catalog.sizes)
              ? parsed.catalog.sizes
              : cloneDefaultCatalog().sizes,
          },
          orders: Array.isArray(parsed.orders) ? parsed.orders : [],
        };
      }
    }
  } catch {
    // Fall back cleanly to default store
  }

  return {
    adminCredentialHash: null,
    catalog: cloneDefaultCatalog(),
    orders: [],
  };
}

let store: PersistedStore = loadStore();

function saveStore(): void {
  if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = path.resolve(DATA_DIR, `store.${process.pid}.tmp`);
  if (!tmpPath.startsWith(DATA_DIR + path.sep)) return;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

// Scrypt password hashing & verification
function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyScryptPasscode(passcode: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(passcode, salt, 64);
  const expected = Buffer.from(keyHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function verifyEnvPasscode(passcode: string, envPasscode: string): boolean {
  const a = crypto.createHash('sha256').update(passcode).digest();
  const b = crypto.createHash('sha256').update(envPasscode).digest();
  return crypto.timingSafeEqual(a, b);
}

function issueAdminToken(): string {
  const payload = {
    role: 'owner',
    exp: Date.now() + 12 * 60 * 60 * 1000,
    nonce: crypto.randomBytes(8).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return false;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as { role?: string; exp?: number };
    return (
      payload.role === 'owner' &&
      typeof payload.exp === 'number' &&
      Date.now() < payload.exp
    );
  } catch {
    return false;
  }
}

function requireAdminAuth(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const authHeader = String(req.headers.authorization || '');
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : '';
  if (!token || !verifyAdminToken(token)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  next();
}

function isSafeImageSrc(src: unknown): src is string {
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

function sanitizeSlug(raw: string, fallback: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}

function getZoneDeliveryFee(deliveryZone: string): number {
  if (deliveryZone === 'pickup') return 0;
  if (deliveryZone === 'chattogram') return 60;
  return 120;
}

function computeOrderAmountFromCatalog(input: {
  serviceId: string;
  quantity: number;
  paperId: string;
  finishIds: string[];
  needsDesign: boolean;
}): {
  service: PrintService;
  itemsTotal: number;
} | null {
  const service = store.catalog.services.find((s) => s.id === input.serviceId);
  if (!service) return null;

  const paper =
    store.catalog.papers.find((p) => p.id === input.paperId) ||
    store.catalog.papers[0] ||
    DEFAULT_CATALOG.papers[0];

  const finishes = store.catalog.finishes.filter((f) =>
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

let pathaoCachedToken: { token: string; expiresAt: number } | null = null;
let bkashCachedToken: { idToken: string; expiresAt: number } | null = null;

function hasPathaoCourierConfig(): boolean {
  return Boolean(
    process.env.PATHAO_COURIER_KEY &&
      process.env.PATHAO_CLIENT_ID &&
      process.env.PATHAO_CLIENT_SECRET &&
      process.env.PATHAO_USERNAME &&
      process.env.PATHAO_PASSWORD
  );
}

function hasPathaoCommerceConfig(): boolean {
  return Boolean(
    process.env.PATHAO_COMMERCE_KEY &&
      process.env.PATHAO_STORE_ID &&
      hasPathaoCourierConfig()
  );
}

function hasBkashConfig(): boolean {
  return Boolean(
    process.env.BKASH_APP_KEY &&
      process.env.BKASH_APP_SECRET &&
      process.env.BKASH_USERNAME &&
      process.env.BKASH_PASSWORD
  );
}

async function getPathaoAccessToken(): Promise<string | null> {
  if (!hasPathaoCourierConfig()) return null;
  if (pathaoCachedToken && Date.now() < pathaoCachedToken.expiresAt) {
    return pathaoCachedToken.token;
  }

  const baseUrl = (
    process.env.PATHAO_BASE_URL || 'https://api-hermes.pathao.com'
  ).replace(/\/$/, '');

  const resp = await fetch(`${baseUrl}/aladdin/api/v1/issue-token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-Pathao-Courier-Key': process.env.PATHAO_COURIER_KEY || '',
    },
    body: JSON.stringify({
      client_id: process.env.PATHAO_CLIENT_ID,
      client_secret: process.env.PATHAO_CLIENT_SECRET,
      username: process.env.PATHAO_USERNAME,
      password: process.env.PATHAO_PASSWORD,
      grant_type: 'password',
    }),
  });

  if (!resp.ok) {
    throw new Error('Failed to authenticate with Pathao Courier API');
  }

  const data = (await resp.json()) as {
    access_token?: string;
    expires_in?: number;
  };
  if (!data.access_token) {
    throw new Error('Pathao token response missing access_token');
  }

  const ttlMs = Math.max(60, (data.expires_in ?? 3600) - 120) * 1000;
  pathaoCachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + ttlMs,
  };
  return data.access_token;
}

async function getBkashGrantToken(): Promise<string | null> {
  if (!hasBkashConfig()) return null;
  if (bkashCachedToken && Date.now() < bkashCachedToken.expiresAt) {
    return bkashCachedToken.idToken;
  }

  const baseUrl = (
    process.env.BKASH_BASE_URL || 'https://tokenized.pay.bka.sh/v1.2.0-beta'
  ).replace(/\/$/, '');

  const resp = await fetch(`${baseUrl}/tokenized/checkout/token/grant`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      username: process.env.BKASH_USERNAME || '',
      password: process.env.BKASH_PASSWORD || '',
    },
    body: JSON.stringify({
      app_key: process.env.BKASH_APP_KEY,
      app_secret: process.env.BKASH_APP_SECRET,
    }),
  });

  if (!resp.ok) {
    throw new Error('Failed to obtain bKash grant token');
  }

  const data = (await resp.json()) as {
    id_token?: string;
    expires_in?: number;
  };
  if (!data.id_token) {
    throw new Error('bKash token response missing id_token');
  }

  const ttlMs = Math.max(60, (data.expires_in ?? 3600) - 120) * 1000;
  bkashCachedToken = {
    idToken: data.id_token,
    expiresAt: Date.now() + ttlMs,
  };
  return data.id_token;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '600kb' }));

  // Public Catalog Endpoint
  app.get('/api/catalog', (_req: Request, res: Response) => {
    res.json(store.catalog);
  });

  // Owner Admin Auth State
  app.get('/api/admin/auth-state', (_req: Request, res: Response) => {
    const envPasscodeActive = Boolean(
      process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0
    );
    res.json({
      setupRequired: !envPasscodeActive && !store.adminCredentialHash,
      envPasscodeActive,
    });
  });

  // First-Run One-Time Owner Passcode Setup (locked once claimed or env set)
  app.post('/api/admin/setup', (req: Request, res: Response) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode.length > 0 || store.adminCredentialHash) {
      res.status(409).json({ error: 'Owner passcode is already configured.' });
      return;
    }

    const passcode = String(
      (req.body as { passcode?: string }).passcode || ''
    ).trim();
    if (passcode.length < 6 || passcode.length > 64) {
      res
        .status(400)
        .json({ error: 'Passcode must be between 6 and 64 characters.' });
      return;
    }

    store.adminCredentialHash = hashPasscode(passcode);
    saveStore();
    res.status(201).json({ token: issueAdminToken() });
  });

  // Owner Admin Login
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const passcode = String(
      (req.body as { passcode?: string }).passcode || ''
    ).trim();
    if (!passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }

    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    let valid = false;
    if (envPasscode.length > 0) {
      valid = verifyEnvPasscode(passcode, envPasscode);
    } else if (store.adminCredentialHash) {
      valid = verifyScryptPasscode(passcode, store.adminCredentialHash);
    } else {
      res.status(409).json({
        error: 'No owner passcode has been set yet. Complete initial setup first.',
      });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'Invalid owner passcode.' });
      return;
    }

    res.json({ token: issueAdminToken() });
  });

  // Admin: Update Catalog (Services, Papers, Finishes, Sizes)
  app.put(
    '/api/admin/catalog',
    requireAdminAuth,
    (req: Request, res: Response) => {
      try {
        const body = req.body as Partial<CatalogData>;
        if (!Array.isArray(body.services) || body.services.length === 0) {
          res
            .status(400)
            .json({ error: 'At least one product category/service is required.' });
          return;
        }

        const sanitizedPapers: PaperStock[] = Array.isArray(body.papers)
          ? body.papers
              .map((p, idx) => ({
                id: sanitizeSlug(String(p.id || p.name || ''), `paper-${idx + 1}`),
                name: String(p.name || '').trim().slice(0, 80),
                gsmOrWeight: String(p.gsmOrWeight || '300 GSM').trim().slice(0, 32),
                finishFeel: String(p.finishFeel || 'Standard finish').trim().slice(0, 90),
                recommendedFor: String(p.recommendedFor || 'General print').trim().slice(0, 120),
                multiplier: Math.max(0.5, Math.min(5, Number(p.multiplier) || 1)),
              }))
              .filter((p) => p.name.length > 0)
          : store.catalog.papers;

        const sanitizedFinishes: FinishingOption[] = Array.isArray(body.finishes)
          ? body.finishes
              .map((f, idx) => ({
                id: sanitizeSlug(String(f.id || f.label || ''), `finish-${idx + 1}`),
                label: String(f.label || '').trim().slice(0, 60),
                summary: String(f.summary || 'Custom finishing').trim().slice(0, 120),
                recommendedGsm: String(f.recommendedGsm || 'All stocks').trim().slice(0, 40),
                adderFlatBdt: Math.max(0, Math.min(50000, Number(f.adderFlatBdt) || 0)),
                adderPerUnitBdt: Math.max(0, Math.min(5000, Number(f.adderPerUnitBdt) || 0)),
              }))
              .filter((f) => f.label.length > 0)
          : store.catalog.finishes;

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
          : store.catalog.sizes;

        const sanitizedServices: PrintService[] = body.services.map((s, idx) => {
          const title = String(s.title || `Custom Service ${idx + 1}`)
            .trim()
            .slice(0, 80);
          const categoryLabel = String(s.categoryLabel || title)
            .trim()
            .slice(0, 45);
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
            ? s.sizeOptions
                .map((sz) => String(sz).trim().slice(0, 60))
                .filter(Boolean)
            : [];

          const defaultSize =
            String(s.defaultSize || sizeOptions[0] || 'Standard Size')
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
            ? s.highlights
                .map((h) => String(h).trim().slice(0, 90))
                .filter(Boolean)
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
              s.specimenType === 'graphic-layout' ||
              s.specimenType === 'stationery-pad'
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
              highlights.length > 0 ? highlights : ['Custom print & design specification'],
          };
        });

        const nextBrandLogoSrc =
          body.brandLogoSrc === ''
            ? DEFAULT_CATALOG.brandLogoSrc
            : isSafeImageSrc(body.brandLogoSrc)
              ? body.brandLogoSrc.trim()
              : store.catalog.brandLogoSrc || DEFAULT_CATALOG.brandLogoSrc;

        store.catalog = {
          brandLogoSrc: nextBrandLogoSrc,
          services: sanitizedServices,
          papers: sanitizedPapers,
          finishes: sanitizedFinishes,
          sizes: sanitizedSizes,
        };
        saveStore();
        res.json(store.catalog);
      } catch {
        res.status(400).json({ error: 'Invalid catalog payload.' });
      }
    }
  );

  // Admin: Reset Catalog back to Factory Defaults
  app.post(
    '/api/admin/reset-catalog',
    requireAdminAuth,
    (_req: Request, res: Response) => {
      store.catalog = cloneDefaultCatalog();
      saveStore();
      res.json(store.catalog);
    }
  );

  // Admin: View Confirmed Orders
  app.get(
    '/api/admin/orders',
    requireAdminAuth,
    (_req: Request, res: Response) => {
      res.json({ orders: [...store.orders].reverse() });
    }
  );

  // Integration readiness status (booleans only, never returns keys)
  app.get('/api/integrations/status', (_req: Request, res: Response) => {
    res.json({
      pathaoCourierConfigured: hasPathaoCourierConfig(),
      pathaoCommerceConfigured: hasPathaoCommerceConfig(),
      bkashConfigured: hasBkashConfig(),
      bkashMerchantNumber: process.env.BKASH_MERCHANT_NUMBER || '01945-451308',
    });
  });

  // Pathao Courier delivery price-plan endpoint
  app.post('/api/pathao/price-plan', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        deliveryZone?: string;
        cityId?: number;
        zoneId?: number;
      };
      const zone =
        body.deliveryZone === 'pickup' ||
        body.deliveryZone === 'chattogram' ||
        body.deliveryZone === 'nationwide'
          ? body.deliveryZone
          : 'chattogram';

      if (zone === 'pickup') {
        res.json({
          deliveryFeeBdt: 0,
          source: 'press_pickup',
          etaLabel: 'Collect at Andarkilla, Chattogram',
        });
        return;
      }

      if (hasPathaoCourierConfig() && process.env.PATHAO_STORE_ID) {
        const token = await getPathaoAccessToken();
        const baseUrl = (
          process.env.PATHAO_BASE_URL || 'https://api-hermes.pathao.com'
        ).replace(/\/$/, '');

        const recipientCity =
          typeof body.cityId === 'number' && body.cityId > 0
            ? body.cityId
            : zone === 'chattogram'
              ? 2
              : 1;
        const recipientZone =
          typeof body.zoneId === 'number' && body.zoneId > 0 ? body.zoneId : 1;

        const priceResp = await fetch(
          `${baseUrl}/aladdin/api/v1/merchant/price-plan`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
              'X-Pathao-Courier-Key': process.env.PATHAO_COURIER_KEY || '',
            },
            body: JSON.stringify({
              store_id: Number(process.env.PATHAO_STORE_ID),
              item_type: 2,
              delivery_type: 48,
              item_weight: 0.5,
              recipient_city: recipientCity,
              recipient_zone: recipientZone,
            }),
          }
        );

        if (priceResp.ok) {
          const priceData = (await priceResp.json()) as {
            data?: { final_price?: number; price?: number };
          };
          const fee =
            priceData.data?.final_price ??
            priceData.data?.price ??
            getZoneDeliveryFee(zone);
          res.json({
            deliveryFeeBdt: Math.round(fee),
            source: 'pathao_live',
            etaLabel:
              zone === 'chattogram'
                ? 'Pathao Chattogram (24–48 hrs)'
                : 'Pathao Nationwide (2–4 days)',
          });
          return;
        }
      }

      res.json({
        deliveryFeeBdt: getZoneDeliveryFee(zone),
        source: 'pathao_zone_rate',
        etaLabel:
          zone === 'chattogram'
            ? 'Pathao Chattogram City (24–48 hrs)'
            : 'Pathao Nationwide Courier (2–4 days)',
      });
    } catch {
      res.status(500).json({ error: 'Unable to calculate Pathao delivery rate.' });
    }
  });

  // bKash Tokenized Checkout create-payment
  app.post('/api/bkash/create-payment', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        serviceId?: string;
        quantity?: number;
        paperId?: string;
        finishIds?: string[];
        needsDesign?: boolean;
        deliveryZone?: string;
      };

      const computed = computeOrderAmountFromCatalog({
        serviceId: String(body.serviceId || ''),
        quantity: Number(body.quantity || 1),
        paperId: String(body.paperId || 'art-card-350'),
        finishIds: Array.isArray(body.finishIds) ? body.finishIds : [],
        needsDesign: Boolean(body.needsDesign),
      });

      if (!computed) {
        res.status(400).json({ error: 'Invalid service selection.' });
        return;
      }

      const zone =
        body.deliveryZone === 'pickup' ||
        body.deliveryZone === 'chattogram' ||
        body.deliveryZone === 'nationwide'
          ? body.deliveryZone
          : 'pickup';
      const grandTotal = computed.itemsTotal + getZoneDeliveryFee(zone);

      if (!hasBkashConfig()) {
        res.json({
          gatewayReady: false,
          amountBdt: grandTotal,
          merchantNumber: process.env.BKASH_MERCHANT_NUMBER || '01945-451308',
          message:
            'Send payment via bKash to the merchant number and enter your TrxID to confirm.',
        });
        return;
      }

      const idToken = await getBkashGrantToken();
      const baseUrl = (
        process.env.BKASH_BASE_URL || 'https://tokenized.pay.bka.sh/v1.2.0-beta'
      ).replace(/\/$/, '');
      const appOrigin = (
        process.env.APP_URL || `https://${req.get('host')}`
      ).replace(/\/$/, '');
      const merchantInvoiceNumber = `SCP-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

      const createResp = await fetch(`${baseUrl}/tokenized/checkout/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: idToken || '',
          'X-APP-Key': process.env.BKASH_APP_KEY || '',
        },
        body: JSON.stringify({
          mode: '0011',
          payerReference: merchantInvoiceNumber,
          callbackURL: `${appOrigin}/api/bkash/callback`,
          amount: String(grandTotal),
          currency: 'BDT',
          intent: 'sale',
          merchantInvoiceNumber,
        }),
      });

      const createData = (await createResp.json()) as {
        bkashURL?: string;
        paymentID?: string;
        statusMessage?: string;
      };

      if (
        !createResp.ok ||
        !createData.bkashURL ||
        !createData.bkashURL.startsWith('https://')
      ) {
        res.status(502).json({
          error: createData.statusMessage || 'bKash gateway initialization failed.',
        });
        return;
      }

      res.json({
        gatewayReady: true,
        paymentID: createData.paymentID,
        bkashURL: createData.bkashURL,
        amountBdt: grandTotal,
      });
    } catch {
      res.status(500).json({ error: 'Failed to start bKash payment.' });
    }
  });

  // bKash Callback Redirect (relative redirect only)
  app.get('/api/bkash/callback', (req: Request, res: Response) => {
    const paymentID = String(req.query.paymentID || '').replace(
      /[^A-Za-z0-9_-]/g,
      ''
    );
    const status = String(req.query.status || '').replace(/[^A-Za-z0-9_-]/g, '');
    res.redirect(
      `/#order?bkashStatus=${encodeURIComponent(status)}&paymentID=${encodeURIComponent(paymentID)}`
    );
  });

  // bKash Execute Payment
  app.post('/api/bkash/execute-payment', async (req: Request, res: Response) => {
    try {
      const paymentID = String((req.body as { paymentID?: string }).paymentID || '').trim();
      if (!/^[A-Za-z0-9_-]{6,64}$/.test(paymentID)) {
        res.status(400).json({ error: 'Invalid paymentID format.' });
        return;
      }

      if (!hasBkashConfig()) {
        res.status(400).json({ error: 'bKash API credentials are not configured.' });
        return;
      }

      const idToken = await getBkashGrantToken();
      const baseUrl = (
        process.env.BKASH_BASE_URL || 'https://tokenized.pay.bka.sh/v1.2.0-beta'
      ).replace(/\/$/, '');

      const execResp = await fetch(`${baseUrl}/tokenized/checkout/execute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: idToken || '',
          'X-APP-Key': process.env.BKASH_APP_KEY || '',
        },
        body: JSON.stringify({ paymentID }),
      });

      const execData = (await execResp.json()) as {
        trxID?: string;
        transactionStatus?: string;
        statusMessage?: string;
      };

      if (!execResp.ok || execData.transactionStatus !== 'Completed') {
        res.status(400).json({
          error: execData.statusMessage || 'bKash payment execution was not completed.',
        });
        return;
      }

      res.json({
        completed: true,
        trxID: execData.trxID,
        transactionStatus: execData.transactionStatus,
      });
    } catch {
      res.status(500).json({ error: 'Unable to execute bKash payment.' });
    }
  });

  // Order Confirmation + Pathao Commerce / Courier Consignment Creation
  app.post('/api/orders/confirm', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        customerName?: string;
        customerPhone?: string;
        deliveryZone?: string;
        deliveryAddress?: string;
        serviceId?: string;
        quantity?: number;
        paperId?: string;
        finishIds?: string[];
        needsDesign?: boolean;
        paymentMethod?: string;
        bkashTrxId?: string;
        notes?: string;
      };

      const customerName = String(body.customerName || '').trim();
      const customerPhone = String(body.customerPhone || '').replace(/\s+/g, '');
      const deliveryZone =
        body.deliveryZone === 'pickup' ||
        body.deliveryZone === 'chattogram' ||
        body.deliveryZone === 'nationwide'
          ? body.deliveryZone
          : 'pickup';
      const deliveryAddress = String(body.deliveryAddress || '').trim();
      const paymentMethod = body.paymentMethod === 'bkash' ? 'bkash' : 'cod';
      const bkashTrxId = String(body.bkashTrxId || '').trim();

      if (customerName.length < 2 || customerName.length > 100) {
        res.status(400).json({ error: 'Please enter a valid customer or business name.' });
        return;
      }

      if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(customerPhone)) {
        res.status(400).json({
          error: 'Please enter a valid 11-digit Bangladesh mobile number.',
        });
        return;
      }

      if (deliveryZone !== 'pickup' && deliveryAddress.length < 8) {
        res.status(400).json({
          error: 'Please enter a full delivery address for Pathao Courier.',
        });
        return;
      }

      if (
        paymentMethod === 'bkash' &&
        bkashTrxId.length > 0 &&
        !/^[A-Za-z0-9]{6,32}$/.test(bkashTrxId)
      ) {
        res.status(400).json({
          error: 'bKash Transaction ID (TrxID) must be 6–32 alphanumeric characters.',
        });
        return;
      }

      const computed = computeOrderAmountFromCatalog({
        serviceId: String(body.serviceId || ''),
        quantity: Number(body.quantity || 1),
        paperId: String(body.paperId || 'art-card-350'),
        finishIds: Array.isArray(body.finishIds) ? body.finishIds : [],
        needsDesign: Boolean(body.needsDesign),
      });

      if (!computed) {
        res.status(400).json({ error: 'Selected print service was not found.' });
        return;
      }

      const deliveryFeeBdt = getZoneDeliveryFee(deliveryZone);
      const grandTotalBdt = computed.itemsTotal + deliveryFeeBdt;
      const orderId = `SCP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

      let pathaoStatus =
        deliveryZone === 'pickup'
          ? 'Ready for Andarkilla Press Pickup'
          : 'Queued for Pathao Commerce Dispatch';
      let pathaoConsignmentId: string | undefined;

      if (deliveryZone !== 'pickup' && hasPathaoCommerceConfig()) {
        try {
          const token = await getPathaoAccessToken();
          const baseUrl = (
            process.env.PATHAO_BASE_URL || 'https://api-hermes.pathao.com'
          ).replace(/\/$/, '');

          const pathaoResp = await fetch(`${baseUrl}/aladdin/api/v1/orders`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
              Authorization: `Bearer ${token}`,
              'X-Pathao-Courier-Key': process.env.PATHAO_COURIER_KEY || '',
              'X-Pathao-Commerce-Key': process.env.PATHAO_COMMERCE_KEY || '',
            },
            body: JSON.stringify({
              store_id: Number(process.env.PATHAO_STORE_ID),
              merchant_order_id: orderId,
              recipient_name: customerName,
              recipient_phone: customerPhone.replace(/^\+?88/, ''),
              recipient_address: deliveryAddress,
              recipient_city: deliveryZone === 'chattogram' ? 2 : 1,
              recipient_zone: 1,
              delivery_type: 48,
              item_type: 2,
              item_quantity: 1,
              item_weight: 0.5,
              amount_to_collect: paymentMethod === 'cod' ? grandTotalBdt : 0,
              item_description: `${computed.service.title} (${body.quantity})`,
              special_instruction: String(body.notes || '').slice(0, 180),
            }),
          });

          if (pathaoResp.ok) {
            const pathaoData = (await pathaoResp.json()) as {
              data?: { consignment_id?: string };
            };
            if (pathaoData.data?.consignment_id) {
              pathaoConsignmentId = pathaoData.data.consignment_id;
              pathaoStatus = 'Confirmed with Pathao Commerce';
            }
          }
        } catch {
          // Keep order confirmed locally if upstream Pathao endpoint is unreachable
        }
      }

      const record: ConfirmedOrderRecord = {
        orderId,
        createdAt: new Date().toISOString(),
        customerName,
        customerPhone,
        deliveryZone,
        deliveryAddress:
          deliveryZone === 'pickup' ? 'Andarkilla, Chattogram' : deliveryAddress,
        serviceTitle: computed.service.title,
        quantity: Math.max(1, Math.floor(Number(body.quantity || 1))),
        itemsTotalBdt: computed.itemsTotal,
        deliveryFeeBdt,
        grandTotalBdt,
        paymentMethod,
        paymentStatus:
          paymentMethod === 'bkash'
            ? bkashTrxId
              ? `bKash Paid (${bkashTrxId})`
              : 'bKash Payment (Via WhatsApp)'
            : 'Cash on Delivery (Pathao COD)',
        bkashTrxId:
          paymentMethod === 'bkash' && bkashTrxId ? bkashTrxId : undefined,
        pathaoStatus,
        pathaoConsignmentId,
      };

      store.orders.push(record);
      if (store.orders.length > 200) {
        store.orders = store.orders.slice(-200);
      }
      saveStore();
      res.status(201).json(record);
    } catch {
      res.status(500).json({ error: 'Unable to confirm order right now.' });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '365d',
        immutable: true,
      })
    );
    app.use(
      '/src/assets',
      express.static(path.join(distDir, 'src/assets'), {
        maxAge: '365d',
        immutable: true,
      })
    );
    app.use(express.static(distDir, { maxAge: '1h' }));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Samia Computer & Printers server running on port ${PORT}`);
  });
}

startServer();
