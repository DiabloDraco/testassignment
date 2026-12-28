import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const server = process.env.SERVER_URL ?? 'http://localhost:3000';

export default defineConfig({
  plugins: [react()],
  server: {
    // Веб ходит на свой же адрес, а Vite передаёт запросы серверу
    proxy: {
      // xfwd: сервер должен видеть адрес человека, а не Vite
      '/api': { target: server, xfwd: true },
      '/socket.io': { target: server, ws: true },
    },
  },
});
