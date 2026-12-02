import type { CatalogData } from './data/printCatalog.ts';
import {
  cloneDefaultCatalog,
  computeOrderAmountFromCatalog,
  getZoneDeliveryFee,
  normalizeLoadedCatalog,
  sanitizeCatalogPayload,
  type ConfirmedOrderRecord,
} from './lib/catalogValidation.ts';

interface D1Result<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
  meta: {
    changes?: number;
  };
}

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  run<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = Record<string, unknown>>(
    statements: D1PreparedStatement[]
  ): Promise<D1Result<T>[]>;
}

interface Fetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

export interface Env {
  ASSETS: Fetcher;
  DB?: D1Database;
  ADMIN_PASSCODE?: string;
  SESSION_SECRET?: string;
  APP_URL?: string;
  PATHAO_BASE_URL?: string;
  PATHAO_COURIER_KEY?: string;
  PATHAO_COMMERCE_KEY?: string;
  PATHAO_CLIENT_ID?: string;
  PATHAO_CLIENT_SECRET?: string;
  PATHAO_USERNAME?: string;
  PATHAO_PASSWORD?: string;
  PATHAO_STORE_ID?: string;
  BKASH_BASE_URL?: string;
  BKASH_APP_KEY?: string;
  BKASH_APP_SECRET?: string;
  BKASH_USERNAME?: string;
  BKASH_PASSWORD?: string;
  BKASH_MERCHANT_NUMBER?: string;
}

interface OrderRow {
  order_id: string;
  created_at: string;
  customer_name: string;
  customer_phone: string;
  delivery_zone: string;
  delivery_address: string;
  service_title: string;
  quantity: number;
  items_total_bdt: number;
  delivery_fee_bdt: number;
  grand_total_bdt: number;
  payment_method: string;
  payment_status: string;
  bkash_trx_id: string | null;
  pathao_status: string;
  pathao_consignment_id: string | null;
}

const MAX_JSON_BYTES = 650_000;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

let schemaInitPromise: Promise<void> | null = null;
let pathaoCachedToken: { token: string; expiresAt: number } | null = null;
let bkashCachedToken: { idToken: string; expiresAt: number } | null = null;

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function toHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> | null {
  if (hex.length === 0 || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) {
    return null;
  }
  const out = new Uint8Array(new ArrayBuffer(hex.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9_-]+$/.test(str)) return null;
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

async function hashPasscode(passcode: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const iterations = 100_000;
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passcode),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return `pbkdf2$${iterations}$${toHex(salt)}$${toHex(new Uint8Array(derived))}`;
}

async function verifyPasscodeHash(
  passcode: string,
  storedHash: string
): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number(parts[1]);
  const salt = fromHex(parts[2]);
  const expected = fromHex(parts[3]);
  if (
    !Number.isInteger(iterations) ||
    iterations < 10_000 ||
    iterations > 300_000 ||
    !salt ||
    !expected
  ) {
    return false;
  }

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passcode),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    expected.length * 8
  );
  return timingSafeEqualBytes(new Uint8Array(derived), expected);
}

async function verifyEnvPasscode(
  passcode: string,
  envPasscode: string
): Promise<boolean> {
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(passcode)),
    crypto.subtle.digest('SHA-256', encoder.encode(envPasscode)),
  ]);
  return timingSafeEqualBytes(new Uint8Array(a), new Uint8Array(b));
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

async function issueAdminToken(signingSecret: string): Promise<string> {
  const payload = {
    role: 'owner',
    exp: Date.now() + 12 * 60 * 60 * 1000,
    nonce: randomHex(8),
  };
  const encoded = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey(signingSecret);
  const sigBuf = await crypto.subtle.sign('HMAC', key, encoder.encode(encoded));
  return `${encoded}.${toBase64Url(new Uint8Array(sigBuf))}`;
}

async function verifyAdminToken(
  token: string,
  signingSecret: string
): Promise<boolean> {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return false;

  const sigBytes = fromBase64Url(sig);
  if (!sigBytes) return false;

  const key = await importHmacKey(signingSecret);
  const validSig = await crypto.subtle.verify(
    'HMAC',
    key,
    sigBytes,
    encoder.encode(encoded)
  );
  if (!validSig) return false;

  const payloadBytes = fromBase64Url(encoded);
  if (!payloadBytes) return false;

  try {
    const payload = JSON.parse(decoder.decode(payloadBytes)) as {
      role?: string;
      exp?: number;
    };
    return (
      payload.role === 'owner' &&
      typeof payload.exp === 'number' &&
      Date.now() < payload.exp
    );
  } catch {
    return false;
  }
}

async function ensureSchema(db: D1Database): Promise<void> {
  if (!schemaInitPromise) {
    schemaInitPromise = db
      .batch([
        db.prepare(
          `CREATE TABLE IF NOT EXISTS app_settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL,
            updated_at TEXT NOT NULL
          )`
        ),
        db.prepare(
          `CREATE TABLE IF NOT EXISTS orders (
            order_id TEXT PRIMARY KEY,
            created_at TEXT NOT NULL,
            customer_name TEXT NOT NULL,
            customer_phone TEXT NOT NULL,
            delivery_zone TEXT NOT NULL,
            delivery_address TEXT NOT NULL,
            service_title TEXT NOT NULL,
            quantity INTEGER NOT NULL,
            items_total_bdt INTEGER NOT NULL,
            delivery_fee_bdt INTEGER NOT NULL,
            grand_total_bdt INTEGER NOT NULL,
            payment_method TEXT NOT NULL,
            payment_status TEXT NOT NULL,
            bkash_trx_id TEXT,
            pathao_status TEXT NOT NULL,
            pathao_consignment_id TEXT
          )`
        ),
        db.prepare(
          `CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC)`
        ),
      ])
      .then(() => undefined)
      .catch((err) => {
        schemaInitPromise = null;
        throw err;
      });
  }
  await schemaInitPromise;
}

async function getSetting(
  db: D1Database,
  key: string
): Promise<string | null> {
  const row = await db
    .prepare('SELECT value FROM app_settings WHERE key = ?')
    .bind(key)
    .first<{ value: string }>();
  return row && typeof row.value === 'string' ? row.value : null;
}

async function setSetting(
  db: D1Database,
  key: string,
  value: string
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO app_settings (key, value, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET
         value = excluded.value,
         updated_at = excluded.updated_at`
    )
    .bind(key, value, new Date().toISOString())
    .run();
}

async function getSigningSecret(env: Env, db: D1Database): Promise<string> {
  const configured = (env.SESSION_SECRET || '').trim();
  if (configured.length >= 16) {
    return configured;
  }

  const generated = randomHex(32);
  await db
    .prepare(
      `INSERT INTO app_settings (key, value, updated_at)
       VALUES ('ephemeral_session_secret', ?, ?)
       ON CONFLICT(key) DO NOTHING`
    )
    .bind(generated, new Date().toISOString())
    .run();

  const stored = await getSetting(db, 'ephemeral_session_secret');
  return stored || generated;
}

async function loadCatalogFromD1(db: D1Database): Promise<CatalogData> {
  const raw = await getSetting(db, 'catalog');
  if (!raw) return cloneDefaultCatalog();
  try {
    const parsed = JSON.parse(raw) as Partial<CatalogData>;
    return normalizeLoadedCatalog(parsed);
  } catch {
    return cloneDefaultCatalog();
  }
}

async function readJsonBody<T>(
  request: Request
): Promise<{ ok: true; body: T } | { ok: false; response: Response }> {
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_JSON_BYTES) {
    return {
      ok: false,
      response: jsonResponse({ error: 'Request payload is too large.' }, 413),
    };
  }
  const text = await request.text();
  if (text.length > MAX_JSON_BYTES) {
    return {
      ok: false,
      response: jsonResponse({ error: 'Request payload is too large.' }, 413),
    };
  }
  if (!text.trim()) {
    return { ok: true, body: {} as T };
  }
  try {
    return { ok: true, body: JSON.parse(text) as T };
  } catch {
    return {
      ok: false,
      response: jsonResponse({ error: 'Invalid JSON request body.' }, 400),
    };
  }
}

async function requireAdminAuth(
  request: Request,
  env: Env,
  db: D1Database
): Promise<Response | null> {
  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : '';
  if (!token) {
    return jsonResponse({ error: 'Owner authentication required.' }, 401);
  }
  const signingSecret = await getSigningSecret(env, db);
  const valid = await verifyAdminToken(token, signingSecret);
  if (!valid) {
    return jsonResponse({ error: 'Owner authentication required.' }, 401);
  }
  return null;
}

function hasPathaoCourierConfig(env: Env): boolean {
  return Boolean(
    env.PATHAO_COURIER_KEY &&
      env.PATHAO_CLIENT_ID &&
      env.PATHAO_CLIENT_SECRET &&
      env.PATHAO_USERNAME &&
      env.PATHAO_PASSWORD
  );
}

function hasPathaoCommerceConfig(env: Env): boolean {
  return Boolean(
    env.PATHAO_COMMERCE_KEY &&
      env.PATHAO_STORE_ID &&
      hasPathaoCourierConfig(env)
  );
}

function hasBkashConfig(env: Env): boolean {
  return Boolean(
    env.BKASH_APP_KEY &&
      env.BKASH_APP_SECRET &&
      env.BKASH_USERNAME &&
      env.BKASH_PASSWORD
  );
}

async function getPathaoAccessToken(env: Env): Promise<string | null> {
  if (!hasPathaoCourierConfig(env)) return null;
  if (pathaoCachedToken && Date.now() < pathaoCachedToken.expiresAt) {
    return pathaoCachedToken.token;
  }

  const baseUrl = (
    env.PATHAO_BASE_URL || 'https://api-hermes.pathao.com'
  ).replace(/\/$/, '');

  const resp = await fetch(`${baseUrl}/aladdin/api/v1/issue-token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-Pathao-Courier-Key': env.PATHAO_COURIER_KEY || '',
    },
    body: JSON.stringify({
      client_id: env.PATHAO_CLIENT_ID,
      client_secret: env.PATHAO_CLIENT_SECRET,
      username: env.PATHAO_USERNAME,
      password: env.PATHAO_PASSWORD,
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

async function getBkashGrantToken(env: Env): Promise<string | null> {
  if (!hasBkashConfig(env)) return null;
  if (bkashCachedToken && Date.now() < bkashCachedToken.expiresAt) {
    return bkashCachedToken.idToken;
  }

  const baseUrl = (
    env.BKASH_BASE_URL || 'https://tokenized.pay.bka.sh/v1.2.0-beta'
  ).replace(/\/$/, '');

  const resp = await fetch(`${baseUrl}/tokenized/checkout/token/grant`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      username: env.BKASH_USERNAME || '',
      password: env.BKASH_PASSWORD || '',
    },
    body: JSON.stringify({
      app_key: env.BKASH_APP_KEY,
      app_secret: env.BKASH_APP_SECRET,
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

async function handleApiRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const { pathname, searchParams } = url;
  const method = request.method.toUpperCase();

  if (!env.DB) {
    return jsonResponse(
      {
        error:
          'Cloudflare D1 database binding "DB" is missing. Attach a D1 database in wrangler.jsonc or Cloudflare Dashboard.',
      },
      500
    );
  }

  const db = env.DB;
  await ensureSchema(db);

  // Public Catalog
  if (pathname === '/api/catalog' && method === 'GET') {
    const catalog = await loadCatalogFromD1(db);
    return jsonResponse(catalog);
  }

  // Owner Admin Auth State
  if (pathname === '/api/admin/auth-state' && method === 'GET') {
    const envPasscodeActive = Boolean(
      env.ADMIN_PASSCODE && env.ADMIN_PASSCODE.trim().length > 0
    );
    const storedHash = envPasscodeActive
      ? null
      : await getSetting(db, 'admin_credential_hash');
    return jsonResponse({
      setupRequired: !envPasscodeActive && !storedHash,
      envPasscodeActive,
    });
  }

  // First-Run One-Time Owner Passcode Setup
  if (pathname === '/api/admin/setup' && method === 'POST') {
    const envPasscode = (env.ADMIN_PASSCODE || '').trim();
    if (envPasscode.length > 0) {
      return jsonResponse(
        { error: 'Owner passcode is already configured.' },
        409
      );
    }

    const existingHash = await getSetting(db, 'admin_credential_hash');
    if (existingHash) {
      return jsonResponse(
        { error: 'Owner passcode is already configured.' },
        409
      );
    }

    const parsed = await readJsonBody<{ passcode?: string }>(request);
    if (!parsed.ok) return parsed.response;

    const passcode = String(parsed.body.passcode || '').trim();
    if (passcode.length < 6 || passcode.length > 64) {
      return jsonResponse(
        { error: 'Passcode must be between 6 and 64 characters.' },
        400
      );
    }

    const hashed = await hashPasscode(passcode);
    const insertResult = await db
      .prepare(
        `INSERT INTO app_settings (key, value, updated_at)
         VALUES ('admin_credential_hash', ?, ?)
         ON CONFLICT(key) DO NOTHING`
      )
      .bind(hashed, new Date().toISOString())
      .run();

    if ((insertResult.meta.changes ?? 0) === 0) {
      return jsonResponse(
        { error: 'Owner passcode is already configured.' },
        409
      );
    }

    const signingSecret = await getSigningSecret(env, db);
    const token = await issueAdminToken(signingSecret);
    return jsonResponse({ token }, 201);
  }

  // Owner Admin Login
  if (pathname === '/api/admin/login' && method === 'POST') {
    const parsed = await readJsonBody<{ passcode?: string }>(request);
    if (!parsed.ok) return parsed.response;

    const passcode = String(parsed.body.passcode || '').trim();
    if (!passcode) {
      return jsonResponse({ error: 'Passcode is required.' }, 400);
    }

    const envPasscode = (env.ADMIN_PASSCODE || '').trim();
    let valid = false;

    if (envPasscode.length > 0) {
      valid = await verifyEnvPasscode(passcode, envPasscode);
    } else {
      const storedHash = await getSetting(db, 'admin_credential_hash');
      if (!storedHash) {
        return jsonResponse(
          {
            error:
              'No owner passcode has been set yet. Complete initial setup first.',
          },
          409
        );
      }
      valid = await verifyPasscodeHash(passcode, storedHash);
    }

    if (!valid) {
      return jsonResponse({ error: 'Invalid owner passcode.' }, 401);
    }

    const signingSecret = await getSigningSecret(env, db);
    const token = await issueAdminToken(signingSecret);
    return jsonResponse({ token });
  }

  // Admin: Update Catalog
  if (pathname === '/api/admin/catalog' && method === 'PUT') {
    const authErr = await requireAdminAuth(request, env, db);
    if (authErr) return authErr;

    const parsed = await readJsonBody<Partial<CatalogData>>(request);
    if (!parsed.ok) return parsed.response;

    const currentCatalog = await loadCatalogFromD1(db);
    const sanitized = sanitizeCatalogPayload(parsed.body, currentCatalog);
    if (!sanitized.ok) {
      return jsonResponse({ error: sanitized.error }, 400);
    }

    await setSetting(db, 'catalog', JSON.stringify(sanitized.catalog));
    return jsonResponse(sanitized.catalog);
  }

  // Admin: Reset Catalog
  if (pathname === '/api/admin/reset-catalog' && method === 'POST') {
    const authErr = await requireAdminAuth(request, env, db);
    if (authErr) return authErr;

    const defaultCatalog = cloneDefaultCatalog();
    await setSetting(db, 'catalog', JSON.stringify(defaultCatalog));
    return jsonResponse(defaultCatalog);
  }

  // Admin: List Confirmed Orders
  if (pathname === '/api/admin/orders' && method === 'GET') {
    const authErr = await requireAdminAuth(request, env, db);
    if (authErr) return authErr;

    const rows = await db
      .prepare(
        `SELECT order_id, created_at, customer_name, customer_phone,
                delivery_zone, delivery_address, service_title, quantity,
                items_total_bdt, delivery_fee_bdt, grand_total_bdt,
                payment_method, payment_status, bkash_trx_id,
                pathao_status, pathao_consignment_id
         FROM orders
         ORDER BY created_at DESC
         LIMIT 200`
      )
      .all<OrderRow>();

    const orders: ConfirmedOrderRecord[] = (rows.results || []).map((row) => ({
      orderId: row.order_id,
      createdAt: row.created_at,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      deliveryZone: row.delivery_zone,
      deliveryAddress: row.delivery_address,
      serviceTitle: row.service_title,
      quantity: row.quantity,
      itemsTotalBdt: row.items_total_bdt,
      deliveryFeeBdt: row.delivery_fee_bdt,
      grandTotalBdt: row.grand_total_bdt,
      paymentMethod: row.payment_method === 'bkash' ? 'bkash' : 'cod',
      paymentStatus: row.payment_status,
      bkashTrxId: row.bkash_trx_id || undefined,
      pathaoStatus: row.pathao_status,
      pathaoConsignmentId: row.pathao_consignment_id || undefined,
    }));

    return jsonResponse({ orders });
  }

  // Integration Readiness Status
  if (pathname === '/api/integrations/status' && method === 'GET') {
    return jsonResponse({
      pathaoCourierConfigured: hasPathaoCourierConfig(env),
      pathaoCommerceConfigured: hasPathaoCommerceConfig(env),
      bkashConfigured: hasBkashConfig(env),
      bkashMerchantNumber: env.BKASH_MERCHANT_NUMBER || '01945-451308',
    });
  }

  // Pathao Delivery Price Plan
  if (pathname === '/api/pathao/price-plan' && method === 'POST') {
    try {
      const parsed = await readJsonBody<{
        deliveryZone?: string;
        cityId?: number;
        zoneId?: number;
      }>(request);
      if (!parsed.ok) return parsed.response;

      const body = parsed.body;
      const zone =
        body.deliveryZone === 'pickup' ||
        body.deliveryZone === 'chattogram' ||
        body.deliveryZone === 'nationwide'
          ? body.deliveryZone
          : 'chattogram';

      if (zone === 'pickup') {
        return jsonResponse({
          deliveryFeeBdt: 0,
          source: 'press_pickup',
          etaLabel: 'Collect at Andarkilla, Chattogram',
        });
      }

      if (hasPathaoCourierConfig(env) && env.PATHAO_STORE_ID) {
        const token = await getPathaoAccessToken(env);
        const baseUrl = (
          env.PATHAO_BASE_URL || 'https://api-hermes.pathao.com'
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
              'X-Pathao-Courier-Key': env.PATHAO_COURIER_KEY || '',
            },
            body: JSON.stringify({
              store_id: Number(env.PATHAO_STORE_ID),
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
          return jsonResponse({
            deliveryFeeBdt: Math.round(fee),
            source: 'pathao_live',
            etaLabel:
              zone === 'chattogram'
                ? 'Pathao Chattogram (24–48 hrs)'
                : 'Pathao Nationwide (2–4 days)',
          });
        }
      }

      return jsonResponse({
        deliveryFeeBdt: getZoneDeliveryFee(zone),
        source: 'pathao_zone_rate',
        etaLabel:
          zone === 'chattogram'
            ? 'Pathao Chattogram City (24–48 hrs)'
            : 'Pathao Nationwide Courier (2–4 days)',
      });
    } catch {
      return jsonResponse(
        { error: 'Unable to calculate Pathao delivery rate.' },
        500
      );
    }
  }

  // bKash Tokenized Checkout Create Payment
  if (pathname === '/api/bkash/create-payment' && method === 'POST') {
    try {
      const parsed = await readJsonBody<{
        serviceId?: string;
        quantity?: number;
        paperId?: string;
        finishIds?: string[];
        needsDesign?: boolean;
        deliveryZone?: string;
      }>(request);
      if (!parsed.ok) return parsed.response;

      const body = parsed.body;
      const catalog = await loadCatalogFromD1(db);
      const computed = computeOrderAmountFromCatalog(catalog, {
        serviceId: String(body.serviceId || ''),
        quantity: Number(body.quantity || 1),
        paperId: String(body.paperId || 'art-card-350'),
        finishIds: Array.isArray(body.finishIds) ? body.finishIds : [],
        needsDesign: Boolean(body.needsDesign),
      });

      if (!computed) {
        return jsonResponse({ error: 'Invalid service selection.' }, 400);
      }

      const zone =
        body.deliveryZone === 'pickup' ||
        body.deliveryZone === 'chattogram' ||
        body.deliveryZone === 'nationwide'
          ? body.deliveryZone
          : 'pickup';
      const grandTotal = computed.itemsTotal + getZoneDeliveryFee(zone);

      if (!hasBkashConfig(env)) {
        return jsonResponse({
          gatewayReady: false,
          amountBdt: grandTotal,
          merchantNumber: env.BKASH_MERCHANT_NUMBER || '01945-451308',
          message:
            'Send payment via bKash to the merchant number and enter your TrxID to confirm.',
        });
      }

      const idToken = await getBkashGrantToken(env);
      const baseUrl = (
        env.BKASH_BASE_URL || 'https://tokenized.pay.bka.sh/v1.2.0-beta'
      ).replace(/\/$/, '');
      const appOrigin = (env.APP_URL || url.origin).replace(/\/$/, '');
      const merchantInvoiceNumber = `SCP-${randomHex(4).toUpperCase()}`;

      const createResp = await fetch(`${baseUrl}/tokenized/checkout/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: idToken || '',
          'X-APP-Key': env.BKASH_APP_KEY || '',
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
        return jsonResponse(
          {
            error:
              createData.statusMessage || 'bKash gateway initialization failed.',
          },
          502
        );
      }

      return jsonResponse({
        gatewayReady: true,
        paymentID: createData.paymentID,
        bkashURL: createData.bkashURL,
        amountBdt: grandTotal,
      });
    } catch {
      return jsonResponse({ error: 'Failed to start bKash payment.' }, 500);
    }
  }

  // bKash Callback Redirect
  if (pathname === '/api/bkash/callback' && method === 'GET') {
    const paymentID = String(searchParams.get('paymentID') || '').replace(
      /[^A-Za-z0-9_-]/g,
      ''
    );
    const status = String(searchParams.get('status') || '').replace(
      /[^A-Za-z0-9_-]/g,
      ''
    );
    const redirectTarget = new URL(
      `/#order?bkashStatus=${encodeURIComponent(status)}&paymentID=${encodeURIComponent(paymentID)}`,
      url.origin
    );
    return Response.redirect(redirectTarget.toString(), 302);
  }

  // bKash Execute Payment
  if (pathname === '/api/bkash/execute-payment' && method === 'POST') {
    try {
      const parsed = await readJsonBody<{ paymentID?: string }>(request);
      if (!parsed.ok) return parsed.response;

      const paymentID = String(parsed.body.paymentID || '').trim();
      if (!/^[A-Za-z0-9_-]{6,64}$/.test(paymentID)) {
        return jsonResponse({ error: 'Invalid paymentID format.' }, 400);
      }

      if (!hasBkashConfig(env)) {
        return jsonResponse(
          { error: 'bKash API credentials are not configured.' },
          400
        );
      }

      const idToken = await getBkashGrantToken(env);
      const baseUrl = (
        env.BKASH_BASE_URL || 'https://tokenized.pay.bka.sh/v1.2.0-beta'
      ).replace(/\/$/, '');

      const execResp = await fetch(`${baseUrl}/tokenized/checkout/execute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: idToken || '',
          'X-APP-Key': env.BKASH_APP_KEY || '',
        },
        body: JSON.stringify({ paymentID }),
      });

      const execData = (await execResp.json()) as {
        trxID?: string;
        transactionStatus?: string;
        statusMessage?: string;
      };

      if (!execResp.ok || execData.transactionStatus !== 'Completed') {
        return jsonResponse(
          {
            error:
              execData.statusMessage ||
              'bKash payment execution was not completed.',
          },
          400
        );
      }

      return jsonResponse({
        completed: true,
        trxID: execData.trxID,
        transactionStatus: execData.transactionStatus,
      });
    } catch {
      return jsonResponse({ error: 'Unable to execute bKash payment.' }, 500);
    }
  }

  // Order Confirmation + Pathao Commerce Dispatch
  if (pathname === '/api/orders/confirm' && method === 'POST') {
    try {
      const parsed = await readJsonBody<{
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
      }>(request);
      if (!parsed.ok) return parsed.response;

      const body = parsed.body;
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
        return jsonResponse(
          { error: 'Please enter a valid customer or business name.' },
          400
        );
      }

      if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(customerPhone)) {
        return jsonResponse(
          { error: 'Please enter a valid 11-digit Bangladesh mobile number.' },
          400
        );
      }

      if (deliveryZone !== 'pickup' && deliveryAddress.length < 8) {
        return jsonResponse(
          { error: 'Please enter a full delivery address for Pathao Courier.' },
          400
        );
      }

      if (
        paymentMethod === 'bkash' &&
        bkashTrxId.length > 0 &&
        !/^[A-Za-z0-9]{6,32}$/.test(bkashTrxId)
      ) {
        return jsonResponse(
          {
            error:
              'bKash Transaction ID (TrxID) must be 6–32 alphanumeric characters.',
          },
          400
        );
      }

      const catalog = await loadCatalogFromD1(db);
      const computed = computeOrderAmountFromCatalog(catalog, {
        serviceId: String(body.serviceId || ''),
        quantity: Number(body.quantity || 1),
        paperId: String(body.paperId || 'art-card-350'),
        finishIds: Array.isArray(body.finishIds) ? body.finishIds : [],
        needsDesign: Boolean(body.needsDesign),
      });

      if (!computed) {
        return jsonResponse(
          { error: 'Selected print service was not found.' },
          400
        );
      }

      const deliveryFeeBdt = getZoneDeliveryFee(deliveryZone);
      const grandTotalBdt = computed.itemsTotal + deliveryFeeBdt;
      const orderId = `SCP-${randomHex(3).toUpperCase()}`;

      let pathaoStatus =
        deliveryZone === 'pickup'
          ? 'Ready for Andarkilla Press Pickup'
          : 'Queued for Pathao Commerce Dispatch';
      let pathaoConsignmentId: string | undefined;

      if (deliveryZone !== 'pickup' && hasPathaoCommerceConfig(env)) {
        try {
          const token = await getPathaoAccessToken(env);
          const baseUrl = (
            env.PATHAO_BASE_URL || 'https://api-hermes.pathao.com'
          ).replace(/\/$/, '');

          const pathaoResp = await fetch(`${baseUrl}/aladdin/api/v1/orders`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
              Authorization: `Bearer ${token}`,
              'X-Pathao-Courier-Key': env.PATHAO_COURIER_KEY || '',
              'X-Pathao-Commerce-Key': env.PATHAO_COMMERCE_KEY || '',
            },
            body: JSON.stringify({
              store_id: Number(env.PATHAO_STORE_ID),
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
          // Keep order confirmed locally in D1 if upstream Pathao endpoint is unreachable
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

      await db
        .prepare(
          `INSERT INTO orders (
             order_id, created_at, customer_name, customer_phone,
             delivery_zone, delivery_address, service_title, quantity,
             items_total_bdt, delivery_fee_bdt, grand_total_bdt,
             payment_method, payment_status, bkash_trx_id,
             pathao_status, pathao_consignment_id
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          record.orderId,
          record.createdAt,
          record.customerName,
          record.customerPhone,
          record.deliveryZone,
          record.deliveryAddress,
          record.serviceTitle,
          record.quantity,
          record.itemsTotalBdt,
          record.deliveryFeeBdt,
          record.grandTotalBdt,
          record.paymentMethod,
          record.paymentStatus,
          record.bkashTrxId || null,
          record.pathaoStatus,
          record.pathaoConsignmentId || null
        )
        .run();

      return jsonResponse(record, 201);
    } catch {
      return jsonResponse(
        { error: 'Unable to confirm order right now.' },
        500
      );
    }
  }

  return jsonResponse({ error: 'API route not found.' }, 404);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApiRequest(request, env);
      } catch {
        return jsonResponse(
          { error: 'Internal server error processing API request.' },
          500
        );
      }
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('Static assets binding unavailable.', { status: 500 });
  },
};
