import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3001,
      // Allow all hostnames and IPs
      allowedHosts: [
        'localhost',
        '127.0.0.1',
        '192.168.1.4',
        'desktop-iuk6nql.local',
        'DESKTOP-IUK6NQL.local',
        '.local',
      ],
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Configure HMR to work from any host (LAN IP or localhost)
      hmr: process.env.DISABLE_HMR === 'true' 
        ? false 
        : {
            host: process.env.HMR_HOST || 'localhost',
            port: 3001,
            protocol: 'ws',
          },
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
