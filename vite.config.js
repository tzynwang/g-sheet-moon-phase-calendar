import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// https://vite.dev/config/
export default defineConfig({
  publicDir: "apps-script",
  plugins: [viteSingleFile()],
  server: { host: true },
});
