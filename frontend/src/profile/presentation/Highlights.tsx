import { sortGoals, started } from "../../goals/domain/goals";
import { findLevel, placeIn, type Lists } from "../../levels/domain/levels";
import { position, positions } from "../../levels/presentation/position";
import { ProgressBar } from "../../levels/presentation/ProgressBar";
import { TierBadge } from "../../levels/presentation/TierBadge";
import { tierStyle } from "../../levels/presentation/tiers";
import { byAredl } from "../../list/domain/entries";
import { TierStrip } from "../../stats/presentation/TierStrip";
import type { Profile } from "../application/ports";

/** Lo primero que se ve de un jugador: su nivel más difícil, el que está jugando y cómo se reparten por tier. */
export function Highlights({ profile: { entries, goals }, lists }: { profile: Profile; lists: Lists }) {
  const hardest = byAredl(entries, lists).find(e => placeIn(lists, e) !== undefined);
  if (!hardest) return null;
  const goal = sortGoals(goals).find(started);
  const tier = findLevel(lists.aredl, hardest)?.tier;
  const goalLevel = goal && findLevel(lists.aredl, goal);

  return (
    <section className="highlights" aria-label="Lo más destacado">
      <div className="hardest" style={tierStyle(tier)}>
        <h2>Su nivel más difícil</h2>
        <p className="title">{hardest.name}</p>
        <p className="facts">
          <TierBadge tier={tier} />
          <span>{positions(lists, hardest)}</span>
          {hardest.attempts !== null && <span>{hardest.attempts.toLocaleString("es")} {hardest.attempts === 1 ? "intento" : "intentos"}</span>}
          {hardest.video && <a href={hardest.video} target="_blank" rel="noreferrer">Ver video</a>}
        </p>
        <ProgressBar percent={hardest.worstFail} completed />
      </div>
      {goal && <div className="playing" style={tierStyle(goalLevel?.tier)}>
        <h2>Está jugando</h2>
        <p className="title">{goal.name}</p>
        <p className="facts">
          <TierBadge tier={goalLevel?.tier} />
          {goalLevel && <span>AREDL {position(goalLevel)}</span>}
          <span>{(goal.progress ?? 0).toLocaleString("es")} %</span>
        </p>
        <ProgressBar percent={goal.progress} />
      </div>}
      <div className="tiers">
        <h2>Sus niveles por tier</h2>
        <TierStrip entries={entries} aredl={lists.aredl} />
      </div>
    </section>
  );
}
