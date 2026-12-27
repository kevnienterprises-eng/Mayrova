# MAYROVA INDUSTRIES — Hostinger VPS + CloudPanel Deployment Guide

Production deployment guide for running **Mayrova Industries** (React + Vite frontend, Node.js + Express backend, SQLite WAL database, and persistent disk media storage) on **Hostinger VPS with CloudPanel**.

---

## 1. Prerequisites

- Hostinger VPS running Ubuntu 22.04 or 24.04 with **CloudPanel** installed.
- Domain pointed to the VPS IP (`A` record for `@` and `www`).
- **Node.js 24 LTS** (or the latest Node.js LTS supported by CloudPanel, e.g. Node 22 LTS).
- SSH access as the CloudPanel site user (`SITE_USER` below — replace with your actual site user created in CloudPanel).
- Build tools for native `better-sqlite3` (if prebuilt binaries are unavailable):
  ```bash
  sudo apt update && sudo apt install -y build-essential python3 sqlite3
  ```

---

## 2. Create the Site in CloudPanel

1. Log into CloudPanel → **Sites** → **+ Add Site** → **Create a Node.js Site**.
2. Set:
   - **Domain Name:** `yourdomain.com`
   - **Node.js Version:** `24` (or latest available LTS)
   - **App Port:** `3000`
3. CloudPanel creates a dedicated site user (referred to here as `SITE_USER`) and webroot at:
   `/home/SITE_USER/htdocs/yourdomain.com`

---

## 3. Configure Persistent Storage Outside Webroot

Keep all mutable data and uploads **outside** the code/build directory so redeployments never wipe customer records or uploaded assets:

```bash
sudo -u SITE_USER mkdir -p /home/SITE_USER/mayrova-data/{db,backups,uploads/pdfs,uploads/media/{360,angles,models,artwork,textures,references}}
chmod 750 /home/SITE_USER/mayrova-data
```

---

## 4. Upload Code & Configure `.env`

SSH into the server as `SITE_USER` and navigate to the site directory:

```bash
cd /home/SITE_USER/htdocs/yourdomain.com
git clone <YOUR_REPO_URL> .
# Or deploy via SFTP/rsync, keeping server/data/ if migrating existing JSON records
```

Create `.env` from `.env.example`:

```bash
cp .env.example .env
nano .env
```

Set all required production values:

```env
NODE_ENV=production
PORT=3000
DATA_DIR=/home/SITE_USER/mayrova-data
APP_URL="https://yourdomain.com"
ALLOWED_ORIGIN=https://yourdomain.com
ADMIN_ACCESS_KEY=<output of: openssl rand -hex 32>
PDF_OWNER_PASSWORD=<output of: openssl rand -hex 24>
```

> **Security:** Lock down `.env` permissions:
> ```bash
> chmod 600 .env
> ```
> If `ADMIN_ACCESS_KEY` is missing in production, all `/api/admin/*` endpoints automatically fail closed (`HTTP 503`).

---

## 5. Install Dependencies & Build

```bash
npm install
npm run lint
npm run build
```

This builds:
- `dist/` — Vite production frontend bundle (including copied editorial images)
- `dist-server/server.mjs` — compiled Express backend (`esbuild`, external native modules)

---

## 6. Start with PM2

Install PM2 globally if not already available (as root/sudo once):

```bash
sudo npm install -g pm2
```

Start the server as `SITE_USER`:

```bash
cd /home/SITE_USER/htdocs/yourdomain.com
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
```

Verify health:

```bash
curl http://127.0.0.1:3000/api/health
```

Expected response: `{"ok":true,"status":"up","uptimeSec":...}`

---

## 7. CloudPanel Nginx Reverse Proxy & Upload Size

In CloudPanel → **Sites** → `yourdomain.com` → **Vhost**, ensure the proxy forwards headers and allows large PDF/GLB uploads:

```nginx
client_max_body_size 30m;

location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-Host $host;
    proxy_cache_bypass $http_upgrade;
    proxy_read_timeout 120s;
}
```

Then enable **SSL/TLS** in CloudPanel → **SSL/TLS** → **New Let's Encrypt Certificate** and force HTTPS redirect.

---

## 8. Migrating Existing Data

### Legacy `server/data/mayrova-store.json`
On first boot, the server automatically:
1. Copies `server/data/mayrova-store.json` to `$DATA_DIR/backups/mayrova-store-<timestamp>.json` (never deleting the original).
2. Imports all `events`, `sessions`, `inquiries`, `savedDesigns`, and `settings` into SQLite (`$DATA_DIR/db/mayrova.sqlite`, WAL mode).
3. Copies any existing PDFs from `server/data/custom-pdfs/` to `$DATA_DIR/uploads/pdfs/`.

### Legacy Browser `localStorage` Studio Assets
If you previously uploaded 360° sequences, angle photos, GLB models, or stock artworks in browser preview:
1. Open the old Admin Asset Manager and click **Export JSON**.
2. Log into `/admin` on your live VPS site → **Studio Configurator** → click **Migrate Browser Studio Data to VPS** (or **Import JSON**).
3. All embedded images/models are extracted onto persistent VPS disk (`$DATA_DIR/uploads/media/`) and saved in SQLite.

---

## 9. Scheduled External Backups

Create `/home/SITE_USER/backup-mayrova.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail

DATA_DIR="/home/SITE_USER/mayrova-data"
BACKUP_DIR="/home/SITE_USER/mayrova-backups"
STAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"

# Safe online SQLite backup (WAL-consistent)
sqlite3 "$DATA_DIR/db/mayrova.sqlite" ".backup '$BACKUP_DIR/mayrova-$STAMP.sqlite'"

# Archive DB snapshot + uploaded PDFs/media
tar -czf "$BACKUP_DIR/mayrova-full-$STAMP.tar.gz" \
  -C "$BACKUP_DIR" "mayrova-$STAMP.sqlite" \
  -C "$DATA_DIR" uploads

rm -f "$BACKUP_DIR/mayrova-$STAMP.sqlite"

# Keep 14 days of local backups
find "$BACKUP_DIR" -name "mayrova-full-*.tar.gz" -mtime +14 -delete

# Recommended: sync to external off-site storage (rclone / S3 / Backblaze / SFTP)
# rclone copy "$BACKUP_DIR/mayrova-full-$STAMP.tar.gz" remote:mayrova-vps-backups/
```

Make executable and add a daily cron (`crontab -e` as `SITE_USER`):

```bash
chmod +x /home/SITE_USER/backup-mayrova.sh
0 3 * * * /home/SITE_USER/backup-mayrova.sh >> /home/SITE_USER/backup.log 2>&1
```

---

## 10. Updating & Rollback

```bash
cd /home/SITE_USER/htdocs/yourdomain.com
git pull
npm install
npm run lint
npm run build
pm2 reload mayrova-industries
```

Persistent records in `/home/SITE_USER/mayrova-data` are never touched by builds or reloads.
