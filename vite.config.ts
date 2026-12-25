import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  plugins: [
    react(), tailwindcss(),
    VitePWA({
      registerType: "prompt",
      manifest: {
        id: "./", name: "Life App", short_name: "Life", lang: "ru",
        start_url: "./", scope: "./", display: "standalone",
        theme_color: "#3858e9", background_color: "#fcfcfc",
        icons: [
          {src:"life-192.png",sizes:"192x192",type:"image/png",purpose:"any"},
          {src:"life-512.png",sizes:"512x512",type:"image/png",purpose:"any"},
          {src:"life-maskable-512.png",sizes:"512x512",type:"image/png",purpose:"maskable"},
        ],
      },
      workbox: { clientsClaim: true, navigateFallback: "index.html", globPatterns: ["**/*.{js,css,html,svg,png,woff2,webmanifest}"] },
    }),
  ],
});
