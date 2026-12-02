CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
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
);

CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC);
