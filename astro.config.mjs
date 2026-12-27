// @ts-check
import { defineConfig, fontProviders } from "astro/config";

// https://astro.build/config
export default defineConfig({
  site: "https://av32000.dev",
  output: "static",

  build: { format: "file" },

  compressHTML: true,

  prefetch: {
    prefetchAll: true,
    defaultStrategy: "hover",
  },

  fonts: [
    {
      provider: fontProviders.google(),
      name: "Comfortaa",
      cssVariable: "--font-comfortaa",
      weights: ["300 700"],
      styles: ["normal"],
      subsets: ["latin", "latin-ext"],
      fallbacks: ["Arial", "Helvetica", "sans-serif"],
    },
  ],
});
