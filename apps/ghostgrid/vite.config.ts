import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Shared skeleton code lives outside this folder; make it use this app's single copy of each library.
  resolve: { dedupe: ["react", "react-dom", "leaflet"] },
  server: { fs: { allow: ["../.."] } },
});
