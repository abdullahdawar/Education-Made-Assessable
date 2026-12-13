import { VitePWA } from "vite-plugin-pwa";
export default {
  plugins: [
    VitePWA({
      manifest: false,
      injectRegister: false,
      workbox: { globPatterns: ["**/*.{html,js,css}"] },
    }),
  ],
};
