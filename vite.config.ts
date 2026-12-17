import fs from 'node:fs';
import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** 배포 빌드(dist)에서 MSW 서비스워커 파일을 지움. 목업은 개발 모드에서만 써요. */
const removeMockServiceWorker = (): Plugin => ({
  name: 'remove-mock-service-worker',
  apply: 'build',
  closeBundle() {
    fs.rmSync(path.resolve(__dirname, 'dist/mockServiceWorker.js'), { force: true });
  },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), removeMockServiceWorker()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
  },
});
