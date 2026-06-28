import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: { index: "src/index.ts" },
    format: ["esm"],
    dts: true,
    tsconfig: "tsconfig.build.json",
    external: ["react", "react-dom", "next"],
    banner: { js: '"use client";' },
    sourcemap: true,
    clean: true,
  },
  {
    entry: { server: "src/server.ts" },
    format: ["esm"],
    dts: true,
    tsconfig: "tsconfig.build.json",
    external: ["react", "react-dom", "next", "fs", "path"],
    sourcemap: true,
  },
]);
