-- Mayrova Industries — Cloudflare D1 Initial Schema
-- Safe to run with: wrangler d1 migrations apply mayrova-db --local / --remote

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at_ms INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  category_slug TEXT NOT NULL,
  data_json TEXT NOT NULL,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  updated_at_ms INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_slug);

CREATE TABLE IF NOT EXISTS visitor_sessions (
  session_id TEXT PRIMARY KEY,
  first_seen_ms INTEGER NOT NULL,
  last_seen_ms INTEGER NOT NULL,
  last_path TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'Global / Unknown',
  in_studio INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_sessions_last_seen ON visitor_sessions(last_seen_ms);

CREATE TABLE IF NOT EXISTS analytics_events (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  session_id TEXT NOT NULL,
  path TEXT NOT NULL,
  label TEXT,
  meta TEXT,
  country TEXT NOT NULL DEFAULT 'Global / Unknown',
  timestamp TEXT NOT NULL,
  epoch_ms INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events_epoch ON analytics_events(epoch_ms);
CREATE INDEX IF NOT EXISTS idx_events_type ON analytics_events(type);

CREATE TABLE IF NOT EXISTS inquiries (
  id TEXT PRIMARY KEY,
  submitted_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'New',
  source TEXT NOT NULL DEFAULT 'contact-form',
  customer_name TEXT NOT NULL DEFAULT '',
  company_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  whatsapp_number TEXT,
  category TEXT NOT NULL DEFAULT '',
  product_description TEXT NOT NULL DEFAULT '',
  quantity TEXT NOT NULL DEFAULT '',
  destination_country TEXT NOT NULL DEFAULT '',
  design_ref_id TEXT,
  data_json TEXT NOT NULL,
  created_at_ms INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_inquiries_created ON inquiries(created_at_ms DESC);

CREATE TABLE IF NOT EXISTS saved_designs (
  reference_id TEXT PRIMARY KEY,
  category_slug TEXT NOT NULL,
  product_name TEXT NOT NULL,
  fabric_name TEXT NOT NULL,
  body_color_name TEXT NOT NULL,
  body_color_hex TEXT NOT NULL,
  data_json TEXT NOT NULL,
  created_at_ms INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_designs_created ON saved_designs(created_at_ms DESC);

CREATE TABLE IF NOT EXISTS custom_pdfs (
  catalog_id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  uploaded_at TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  storage_backend TEXT NOT NULL, -- 'r2' or 'd1'
  r2_key TEXT,
  data_base64 TEXT
);

CREATE TABLE IF NOT EXISTS uploaded_media (
  key TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  content_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  storage_backend TEXT NOT NULL, -- 'r2' or 'd1'
  r2_key TEXT,
  data_base64 TEXT,
  created_at_ms INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  created_at_ms INTEGER NOT NULL,
  expires_at_ms INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_exp ON admin_sessions(expires_at_ms);
