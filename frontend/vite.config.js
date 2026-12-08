import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const apiTarget = env.VITE_API_BASE_URL || "http://localhost:8080";

  return {
    plugins: [react()],

    server: {
      port: 3000,
      strictPort: false,

      proxy: {
        // Spring Boot backend
        "/api": {
          target: apiTarget,
          changeOrigin: true,
        },

        "/actuator": {
          target: apiTarget,
          changeOrigin: true,
        },

        // FastAPI AI service
        "/ai-api": {
          target: "http://127.0.0.1:8000",
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/ai-api/, ""),
        },
      },
    },

    build: {
      outDir: "dist",
      sourcemap: false,
    },
  };
});
