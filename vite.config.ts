import { defineConfig, type Plugin } from "vitest/config";
import react from "@vitejs/plugin-react";

/**
 * Lists every built file in precache.json, so the service worker (public/sw.js) can store the
 * whole app on first visit and run offline (Brief §24; AC8).
 */
function precacheList(): Plugin {
  return {
    name: "punctus-precache",
    apply: "build",
    generateBundle(_options, bundle) {
      const files = Object.keys(bundle).filter((f) => !f.endsWith(".map"));
      this.emitFile({
        type: "asset",
        fileName: "precache.json",
        source: JSON.stringify(["./", ...files.map((f) => `./${f}`)]),
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), precacheList()],
  test: {
    include: ["src/**/*.test.ts", "tests/unit/**/*.test.ts"],
    environment: "node",
  },
});
