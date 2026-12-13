import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// During development Vite forwards each /api path to the service that owns it.
const USER = 'http://localhost:8081';
const STATION = 'http://localhost:8082';
const BOOKING = 'http://localhost:8083';
const CHARGING = 'http://localhost:8084';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api/auth': USER,
      '/api/users': USER,
      '/api/vehicles': USER,
      '/api/stations': STATION,
      '/api/bookings': BOOKING,
      '/api/sessions': CHARGING,
      '/api/notifications': CHARGING,
    },
  },
});
