import { defineConfig } from 'vite';
const host = process.env.HOST || '127.0.0.1';
const proxyHost = host === '0.0.0.0' ? '127.0.0.1' : host.includes(':') ? `[${host === '::' ? '::1' : host}]` : host;
export default defineConfig({
  server: { proxy: { '/api': `http://${proxyHost}:${process.env.PORT || 3001}` } },
  build: { outDir: 'dist' }
});
