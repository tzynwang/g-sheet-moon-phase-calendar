import variableCompress from "postcss-variable-compress";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  css: {
    postcss: {
      plugins: command === "build" ? [variableCompress()] : [],
    },
  },
  publicDir: "apps-script",
  plugins: [viteSingleFile()],
  server: { host: true },
}));
