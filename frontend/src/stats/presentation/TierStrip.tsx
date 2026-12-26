import { findLevel, type Level } from "../../levels/domain/levels";
import { TIERS, tierStyle } from "../../levels/presentation/tiers";
import type { Entry } from "../../list/domain/entries";

const NO_TIER = "Sin tier";

/** Cuántos niveles hay de cada tier, del más difícil al más fácil. Solo los tiers que tienen alguno. */
export function countTiers(entries: Entry[], aredl: Level[]) {
  const tiers = Map.groupBy(entries, e => {
    const tier = findLevel(aredl, e)?.tier;
    return tier && tier in TIERS ? tier : NO_TIER;
  });
  return [...Object.keys(TIERS), NO_TIER].filter(t => tiers.has(t)).map(tier => ({ tier, count: tiers.get(tier)!.length }));
}

export const tierColor = (tier: string | undefined) => (tier === NO_TIER ? { background: "var(--muted)" } : tierStyle(tier));

/** Todos los niveles en una sola barra: cada tier ocupa según cuántos hay. */
export function TierStrip({ entries, aredl }: { entries: Entry[]; aredl: Level[] }) {
  const tiers = countTiers(entries, aredl);
  return (
    <>
      <div className="tier-strip" aria-hidden="true">
        {tiers.map(({ tier, count }) => <span key={tier} style={{ ...tierColor(tier), flexGrow: count }} title={`${tier}: ${count}`} />)}
      </div>
      <ul className="tier-legend">
        {tiers.map(({ tier, count }) => <li key={tier}><span style={tierColor(tier)} /><b>{count}</b> {tier}</li>)}
      </ul>
    </>
  );
}
