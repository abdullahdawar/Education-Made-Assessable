import { VitePWA } from "vite-plugin-pwa";
export default ({ mode }) => ({
  plugins: [
    mode.startsWith("founder-") && {
      name: "founder-offline",
      transformIndexHtml(html) {
        return html.replace(
          "<head>",
          `<head><meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; media-src blob:; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'">`,
        );
      },
    },
    !mode.startsWith("founder-") &&
      VitePWA({
        manifest: false,
        injectRegister: false,
        workbox: {
          ignoreURLParametersMatching: [/^demo$/],
          globPatterns: ["**/*.{html,js,css}"],
        },
      }),
  ],
});
