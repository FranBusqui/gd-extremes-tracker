import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // Relativa: la versión compilada funciona también dentro de una subcarpeta.
  base: "./",
  plugins: [react()],
  // Con globals, las pruebas no importan "vitest": en Windows ese import falla si la
  // terminal abre la carpeta como "c:\" en vez de "C:\", como hace VS Code.
  test: { globals: true },
});
