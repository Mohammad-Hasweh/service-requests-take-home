import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "~": fileURLToPath(new URL("./src", import.meta.url)),
      // next-auth imports 'next/server' without .js extension, which fails
      // in Vitest's ESM resolver. Point it at the actual file.
      "next/server": path.resolve(
        fileURLToPath(new URL(".", import.meta.url)),
        "node_modules/next/server.js",
      ),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}", "src/**/*.test.{ts,tsx}"],
    server: {
      deps: {
        inline: ["next-auth"],
      },
    },
  },
});
