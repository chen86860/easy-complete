import { defineConfig } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    // Every marketing and docs page is static, so prerender them to HTML at
    // build time and serve them directly from Cloudflare Workers Assets.
    tanstackStart({
      prerender: {
        enabled: true,
        crawlLinks: true,
        filter: ({ path }) =>
          !path.includes("#") && (path === "/" || !path.endsWith("/")),
      },
    }),
    react(),
    tailwindcss(),
  ],
});
