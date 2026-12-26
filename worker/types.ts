export interface Env {
  /** Cloudflare D1 database binding for persistent app data, analytics, and sessions */
  DB: D1Database;
  /** Cloudflare Workers Static Assets binding serving Vite build output from ./dist */
  ASSETS: Fetcher;
  /** Optional Cloudflare R2 bucket binding for uploaded product images & custom PDFs.
   *  When omitted, small uploads gracefully fall back to D1 so deployment works without R2. */
  R2_BUCKET?: R2Bucket;
  /** Secret administrator access key set via `wrangler secret put ADMIN_ACCESS_KEY` */
  ADMIN_ACCESS_KEY?: string;
  /** Secret PDF owner password set via `wrangler secret put PDF_OWNER_PASSWORD` */
  PDF_OWNER_PASSWORD?: string;
}
