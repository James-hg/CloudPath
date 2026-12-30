import { defineConfig } from "vite";
import { head } from "./demo/head";

// Vercel gives the address of the live site while it builds.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export default defineConfig(({ mode }) => ({
  server: { host: "127.0.0.1", proxy: { "/api": "http://127.0.0.1:17843" } },
  // The public demo has its own folder, so it never ends up in the Mac app.
  publicDir: mode === "web" ? "demo/public" : false,
  build: { outDir: mode === "web" ? "dist-web" : "dist" },
  plugins: [
    mode === "web" && {
      name: "demo-head",
      transformIndexHtml: (html: string) =>
        html.replace(
          "</head>",
          head(host ? "https://" + host : "") + "</head>",
        ),
    },
  ],
}));
