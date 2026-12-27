module.exports = {
  apps: [
    {
      name: 'mayrova-industries',
      script: './dist-server/server.mjs',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      kill_timeout: 10000,
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
      // Production secrets (ADMIN_ACCESS_KEY, PDF_OWNER_PASSWORD, DATA_DIR, ALLOWED_ORIGIN)
      // are loaded automatically from .env by dotenv inside dist-server/server.mjs.
    },
  ],
};
