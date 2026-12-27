import Database from 'better-sqlite3';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export interface StoragePaths {
  dataDir: string;
  dbDir: string;
  dbPath: string;
  backupsDir: string;
  pdfsDir: string;
  mediaDir: string;
}

export function resolveStoragePaths(): StoragePaths {
  const configured = (process.env.DATA_DIR || '').trim();
  const dataDir = configured
    ? path.resolve(configured)
    : path.resolve(process.cwd(), 'storage');
  const dbDir = path.join(dataDir, 'db');
  const backupsDir = path.join(dataDir, 'backups');
  const pdfsDir = path.join(dataDir, 'uploads', 'pdfs');
  const mediaDir = path.join(dataDir, 'uploads', 'media');

  return {
    dataDir,
    dbDir,
    dbPath: path.join(dbDir, 'mayrova.sqlite'),
    backupsDir,
    pdfsDir,
    mediaDir,
  };
}

export function ensureStorageDirs(paths: StoragePaths): void {
  const dirs = [
    paths.dataDir,
    paths.dbDir,
    paths.backupsDir,
    paths.pdfsDir,
    paths.mediaDir,
    path.join(paths.mediaDir, '360'),
    path.join(paths.mediaDir, 'angles'),
    path.join(paths.mediaDir, 'models'),
    path.join(paths.mediaDir, 'artwork'),
    path.join(paths.mediaDir, 'textures'),
    path.join(paths.mediaDir, 'references'),
  ];
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true, mode: 0o750 });
    }
  }
}

let dbInstance: Database.Database | null = null;
let cachedPaths: StoragePaths | null = null;

export function getStoragePaths(): StoragePaths {
  if (!cachedPaths) {
    cachedPaths = resolveStoragePaths();
    ensureStorageDirs(cachedPaths);
  }
  return cachedPaths;
}

function initSchema(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS analytics_events (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      session_id TEXT NOT NULL,
      path TEXT NOT NULL,
      label TEXT,
      meta TEXT,
      country TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      epoch_ms INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_events_epoch ON analytics_events(epoch_ms);
    CREATE INDEX IF NOT EXISTS idx_events_type ON analytics_events(type);

    CREATE TABLE IF NOT EXISTS visitor_sessions (
      session_id TEXT PRIMARY KEY,
      first_seen_ms INTEGER NOT NULL,
      last_seen_ms INTEGER NOT NULL,
      last_path TEXT NOT NULL,
      country TEXT NOT NULL,
      in_studio INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_last_seen ON visitor_sessions(last_seen_ms);

    CREATE TABLE IF NOT EXISTS inquiries (
      id TEXT PRIMARY KEY,
      status TEXT NOT NULL,
      source TEXT NOT NULL,
      submitted_at TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      company_name TEXT NOT NULL,
      email TEXT NOT NULL,
      whatsapp_number TEXT,
      category TEXT NOT NULL,
      product_description TEXT NOT NULL,
      quantity TEXT NOT NULL,
      destination_country TEXT NOT NULL,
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

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at_ms INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      token_hash TEXT PRIMARY KEY,
      created_at_ms INTEGER NOT NULL,
      expires_at_ms INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_admin_sessions_exp ON admin_sessions(expires_at_ms);

    CREATE TABLE IF NOT EXISTS media_assets (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      original_name TEXT NOT NULL,
      stored_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      product_id TEXT,
      slot TEXT,
      is_public INTEGER NOT NULL DEFAULT 1,
      created_at_ms INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_media_category ON media_assets(category, created_at_ms DESC);
  `);
}

function migrateLegacyJsonIfPresent(db: Database.Database, paths: StoragePaths): void {
  const alreadyMigrated = db
    .prepare('SELECT value FROM schema_meta WHERE key = ?')
    .get('json_migrated_v1') as { value: string } | undefined;
  if (alreadyMigrated) return;

  const candidates = [
    path.resolve(process.cwd(), 'server', 'data', 'mayrova-store.json'),
    path.join(paths.dataDir, 'mayrova-store.json'),
  ];
  const sourcePath = candidates.find((p) => fs.existsSync(p));
  if (!sourcePath) {
    db.prepare('INSERT OR REPLACE INTO schema_meta (key, value) VALUES (?, ?)').run(
      'json_migrated_v1',
      `no-legacy-json:${new Date().toISOString()}`,
    );
    return;
  }

  // Always create a timestamped backup BEFORE migration and never delete the source file.
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(paths.backupsDir, `mayrova-store-${stamp}.json`);
  fs.copyFileSync(sourcePath, backupPath);

  try {
    const raw = fs.readFileSync(sourcePath, 'utf8');
    const parsed = JSON.parse(raw) as {
      events?: Array<Record<string, unknown>>;
      sessions?: Record<string, Record<string, unknown>>;
      inquiries?: Array<Record<string, unknown>>;
      savedDesigns?: Array<Record<string, unknown>>;
      settings?: Record<string, unknown>;
    };

    const runImport = db.transaction(() => {
      const insertEvent = db.prepare(`
        INSERT OR IGNORE INTO analytics_events
          (id, type, session_id, path, label, meta, country, timestamp, epoch_ms)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const ev of Array.isArray(parsed.events) ? parsed.events : []) {
        insertEvent.run(
          String(ev.id || `evt-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`),
          String(ev.type || 'pageview'),
          String(ev.sessionId || 'legacy'),
          String(ev.path || '#/'),
          ev.label ? String(ev.label) : null,
          ev.meta ? String(ev.meta) : null,
          String(ev.country || 'Unknown'),
          String(ev.timestamp || new Date().toISOString()),
          Number(ev.epochMs) || Date.now(),
        );
      }

      const insertSession = db.prepare(`
        INSERT OR IGNORE INTO visitor_sessions
          (session_id, first_seen_ms, last_seen_ms, last_path, country, in_studio)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      if (parsed.sessions && typeof parsed.sessions === 'object') {
        for (const s of Object.values(parsed.sessions)) {
          insertSession.run(
            String(s.sessionId || 'legacy'),
            Number(s.firstSeenMs) || Date.now(),
            Number(s.lastSeenMs) || Date.now(),
            String(s.lastPath || '#/'),
            String(s.country || 'Unknown'),
            s.inStudio ? 1 : 0,
          );
        }
      }

      const insertInquiry = db.prepare(`
        INSERT OR IGNORE INTO inquiries
          (id, status, source, submitted_at, customer_name, company_name, email, whatsapp_number,
           category, product_description, quantity, destination_country, design_ref_id, data_json, created_at_ms)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const inq of Array.isArray(parsed.inquiries) ? parsed.inquiries : []) {
        insertInquiry.run(
          String(inq.id || `RFQ-${Date.now()}`),
          String(inq.status || 'New'),
          String(inq.source || 'contact-form'),
          String(inq.submittedAt || new Date().toLocaleString()),
          String(inq.customerName || ''),
          String(inq.companyName || ''),
          String(inq.email || ''),
          inq.whatsappNumber ? String(inq.whatsappNumber) : null,
          String(inq.category || ''),
          String(inq.productDescription || ''),
          String(inq.quantity || ''),
          String(inq.destinationCountry || ''),
          inq.designRefId ? String(inq.designRefId) : null,
          JSON.stringify(inq),
          Date.now(),
        );
      }

      const insertDesign = db.prepare(`
        INSERT OR IGNORE INTO saved_designs
          (reference_id, category_slug, product_name, fabric_name, body_color_name, body_color_hex, data_json, created_at_ms)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const d of Array.isArray(parsed.savedDesigns) ? parsed.savedDesigns : []) {
        insertDesign.run(
          String(d.referenceId || `MYR-${Date.now()}`),
          String(d.categorySlug || 'gym-fitness-wear'),
          String(d.productName || ''),
          String(d.fabricName || ''),
          String(d.bodyColorName || ''),
          String(d.bodyColorHex || '#141414'),
          JSON.stringify(d),
          Date.now(),
        );
      }

      if (parsed.settings && typeof parsed.settings === 'object') {
        db.prepare(`
          INSERT OR IGNORE INTO settings (key, value_json, updated_at_ms)
          VALUES (?, ?, ?)
        `).run('admin_settings', JSON.stringify(parsed.settings), Date.now());
      }

      // Copy any existing custom PDFs safely into persistent uploads/pdfs/ without deleting originals
      const legacyPdfDir = path.resolve(process.cwd(), 'server', 'data', 'custom-pdfs');
      if (fs.existsSync(legacyPdfDir)) {
        for (const entry of fs.readdirSync(legacyPdfDir)) {
          if (!entry.toLowerCase().endsWith('.pdf')) continue;
          const src = path.join(legacyPdfDir, entry);
          const dst = path.join(paths.pdfsDir, entry);
          if (fs.statSync(src).isFile() && !fs.existsSync(dst)) {
            fs.copyFileSync(src, dst);
          }
        }
      }

      db.prepare('INSERT OR REPLACE INTO schema_meta (key, value) VALUES (?, ?)').run(
        'json_migrated_v1',
        `${new Date().toISOString()} (backup: ${path.basename(backupPath)})`,
      );
    });

    runImport();
    console.log(`[Mayrova DB] Migrated legacy JSON store from ${sourcePath}. Backup saved to ${backupPath}`);
  } catch (err) {
    console.error('[Mayrova DB] Failed to migrate legacy JSON (original preserved):', err);
    throw err;
  }
}

export function getDb(): Database.Database {
  if (dbInstance) return dbInstance;
  const paths = getStoragePaths();
  const db = new Database(paths.dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');
  initSchema(db);
  migrateLegacyJsonIfPresent(db, paths);
  dbInstance = db;
  return db;
}

export function closeDatabase(): void {
  if (!dbInstance) return;
  try {
    dbInstance.pragma('wal_checkpoint(TRUNCATE)');
    dbInstance.close();
  } catch (err) {
    console.error('[Mayrova DB] Error closing SQLite cleanly:', err);
  } finally {
    dbInstance = null;
  }
}

// Persistent SHA-256 hashed admin session tokens (survive server restarts)
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function sha256Hex(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

export function createAdminSession(): string {
  const db = getDb();
  const rawToken = crypto.randomBytes(32).toString('hex');
  const hash = sha256Hex(rawToken);
  const now = Date.now();
  db.prepare('DELETE FROM admin_sessions WHERE expires_at_ms < ?').run(now);
  db.prepare('INSERT INTO admin_sessions (token_hash, created_at_ms, expires_at_ms) VALUES (?, ?, ?)').run(
    hash,
    now,
    now + SESSION_TTL_MS,
  );
  return rawToken;
}

export function verifyAdminSession(rawToken: string): boolean {
  if (!rawToken || rawToken.length < 16) return false;
  const db = getDb();
  const hash = sha256Hex(rawToken);
  const row = db
    .prepare('SELECT expires_at_ms FROM admin_sessions WHERE token_hash = ?')
    .get(hash) as { expires_at_ms: number } | undefined;
  if (!row) return false;
  if (row.expires_at_ms <= Date.now()) {
    db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(hash);
    return false;
  }
  return true;
}

export function revokeAdminSession(rawToken: string): void {
  if (!rawToken) return;
  const db = getDb();
  db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(sha256Hex(rawToken));
}

// Scrypt password hashing for optional non-production first-run bootstrap setup
export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasswordScrypt(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(keyHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}
