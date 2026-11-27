import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Generated reconstructions live in public/results and are served as static files at /results/...
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, open: true },
});
