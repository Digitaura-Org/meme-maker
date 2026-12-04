/**
 * PM2 process for Contabo + aaPanel.
 * Start/reload from repo root:
 *   pm2 startOrReload deploy/ecosystem.config.cjs --update-env
 *
 * Also visible in aaPanel → PM2 Manager after first start.
 */
module.exports = {
  apps: [
    {
      name: "meme-maker-api",
      cwd: "./backend",
      script: "dist/server.js",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "512M",
      env: {
        NODE_ENV: "production",
      },
      error_file: "../logs/pm2-error.log",
      out_file: "../logs/pm2-out.log",
      merge_logs: true,
      time: true,
    },
  ],
};
