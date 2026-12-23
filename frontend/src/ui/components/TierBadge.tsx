import { tierStyle } from "../tiers";

export function TierBadge({ tier }: { tier: string | null | undefined }) {
  const style = tierStyle(tier);
  return style && <span className="tier" style={style}>{tier}</span>;
}
