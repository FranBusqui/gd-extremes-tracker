import type { CSSProperties } from "react";

/** Los tiers de la NLW con sus colores, del más difícil al más fácil. */
export const TIERS: Record<string, string> = {
  Unfathomable: "#c76e00",
  Nightmare: "#832828",
  Unreal: "#913869",
  Menacing: "#9452a2",
  Demonic: "#6d6ab0",
  Apocalyptic: "#528cb1",
  Monstrous: "#5bad96",
  Merciless: "#a7e58d",
  Excruciating: "#ffe599",
  Inexorable: "#ffc183",
  Catastrophic: "#ea6661",
  Terrifying: "#f19eea",
  Relentless: "#b087eb",
  Remorseless: "#9900ff",
  Extreme: "#ff00ff",
  Insane: "#ff0000",
  "Very Hard": "#ff9900",
  Hard: "#ffff00",
  Medium: "#00ff00",
  Easy: "#00ffff",
  Beginner: "#4a86e8",
  Fuck: "#000000", // así llama la NLW a los que no se pueden comparar con el resto
};

const ORDER = Object.keys(TIERS);

/** Para ordenar: 0 es el más difícil; null si no tiene un tier conocido. */
export function tierRank(tier: string | null | undefined) {
  const rank = ORDER.indexOf(tier ?? "");
  return rank < 0 ? null : rank;
}

/** Blanco o negro, el que mejor se lea sobre el color (luminancia relativa de WCAG). */
export function textOn(color: string) {
  const [r, g, b] = [1, 3, 5]
    .map(i => parseInt(color.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? "#000" : "#fff";
}

/** Variables CSS que usan la fila y la etiqueta. */
export function tierStyle(tier: string | null | undefined) {
  const color = TIERS[tier ?? ""];
  return color ? { "--tier": color, "--on-tier": textOn(color) } as CSSProperties : undefined;
}
