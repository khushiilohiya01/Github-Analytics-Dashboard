import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    // In development, pass API requests on to the Express server
    proxy: {
      "/api": "http://localhost:5000",
    },
  },
  // Only read by Vitest. The build bundles what main.jsx imports, so test files never reach it.
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.js",
  },
});
