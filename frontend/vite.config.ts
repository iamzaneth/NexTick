import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const root = fileURLToPath(new URL('../', import.meta.url));

export default defineConfig(({ mode }) => {
  const keys = ['BACKEND_URL', 'TRADING_SYMBOLS', 'CANDLE_INTERVALS'];
  const env = loadEnv(mode, root, keys);
  for (const key of keys) {
    if (!env[key]?.trim()) {
      throw new Error(`Missing ${key} in the root .env`);
    }
  }
  const backend = env.BACKEND_URL.replace(/\/$/, '');

  return {
    plugins: [react()],
    // React Flow uses the compatibility runtime. React 19 provides the same compiler hook.
    resolve: {
      alias: { 'react-compiler-runtime': 'react/compiler-runtime' },
    },
    envDir: false,
    // Only these public values may enter the browser bundle.
    define: {
      'import.meta.env.VITE_API_URL': JSON.stringify(backend),
      'import.meta.env.VITE_API_HEALTH_URL': JSON.stringify(backend + '/health'),
      'import.meta.env.VITE_SOCKET_URL': JSON.stringify(backend),
      'import.meta.env.VITE_TRADING_SYMBOLS': JSON.stringify(env.TRADING_SYMBOLS),
      'import.meta.env.VITE_CANDLE_INTERVALS': JSON.stringify(env.CANDLE_INTERVALS),
    },
  };
});
