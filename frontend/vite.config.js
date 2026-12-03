import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// The backend port is configurable because it commonly needs to move off
// 5000 on macOS (AirPlay Receiver occupies 5000 on Monterey+). Set
// VITE_BACKEND_PORT in frontend/.env if your API runs on a non-default port
// — it MUST match backend/.env's PORT or every /api call will fail (403s /
// connection-refused errors) even though both servers appear to be running.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backendPort = env.VITE_BACKEND_PORT || 5001;

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        // Forward API calls to the Express backend during dev
        '/api': `http://localhost:${backendPort}`,
      },
    },
  };
});
