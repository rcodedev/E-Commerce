import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.VITE_API_PROXY_TARGET || 'http://localhost:8080';

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/auth': { target, changeOrigin: true },
        '/customers': { target, changeOrigin: true },
        '/merchants': { target, changeOrigin: true },
        '/admin': { target, changeOrigin: true },
      },
    },
  };
});
