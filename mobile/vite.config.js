import { VitePWA } from "vite-plugin-pwa";
export default {
  plugins: [
    VitePWA({
      manifest: false,
      injectRegister: false,
      workbox: {
        ignoreURLParametersMatching: [/^demo$/],
        globPatterns: ["**/*.{html,js,css}"],
      },
    }),
  ],
};
