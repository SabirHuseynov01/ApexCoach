import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { resolve } from "node:path";

import react from "@vitejs/plugin-react";

import {
  defineConfig,
  normalizePath,
} from "vite";

const root = import.meta.dirname;

const name = "sample-telemetry.csv";

const samples = [
  resolve(root, "../samples"),
  resolve(root, "samples"),
  resolve(
      homedir(),
      "IdeaProjects/ApexCoach/samples",
  ),
];

const folder = samples.find(dir =>
    existsSync(resolve(dir, name)),
);

if (!folder) {
  throw new Error(
      "Place sample-telemetry.csv in apexcoach-front/samples/",
  );
}

export default defineConfig({
  plugins: [react()],

  devtools: {
    apply: "serve",
  },

  resolve: {
    alias: {
      "../../../samples": normalizePath(folder),
    },
  },

  server: {
    port: 5173,

    strictPort: true,

    watch: {
      ignored: [
        "**/src-tauri/**",
      ],
    },

    fs: {
      allow: [
        root,
        resolve(folder, name),
      ],
    },
  },
});