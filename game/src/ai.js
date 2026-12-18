// The Keeper, your rival. Its lean is shown on the table before you
// commit, so its hand can be read and countered; when it plays, it
// greedily takes the lane swing that hurts you most for its energy.

import { LANES, lanePower, neighboursOf } from "./rules.js";

// The suit the Keeper holds most of — the tell shown to the player.
export function keeperLean(hand) {
  const counts = {};
  for (const card of hand) counts[card.suit] = (counts[card.suit] ?? 0) + 1;
  let best = null;
  for (const [suit, count] of Object.entries(counts)) {
    if (!best || count > counts[best]) best = suit;
  }
  return best;
}

// Choose up to one card per empty lane within energy. `placed` is the
// Keeper's own lanes, `rivalPlaced` the player's visible cards.
// Returns a list of { card, laneIndex } in play order.
export function keeperPlays(hand, energy, placed, rivalPlaced) {
  const plays = [];
  const lanes = [...placed];
  let budget = energy;
  const pool = [...hand];
  for (;;) {
    let best = null;
    for (const card of pool) {
      if (card.cost > budget) continue;
      for (let lane = 0; lane < LANES.length; lane++) {
        if (lanes[lane]) continue;
        const mine = lanePower(card, lane, rivalPlaced[lane], neighboursOf(lane, lanes));
        const theirs = lanePower(rivalPlaced[lane], lane, card, neighboursOf(lane, rivalPlaced));
        // Value: winning the lane, the size of the swing, a cheap
        // Spark or Mend rider, and a small thrift bonus.
        let value = mine - theirs + (mine > theirs ? 3 : 0);
        if (card.ability === "spark" || card.ability === "mend") value += 1;
        if (card.ability === "banner") value += 1;
        value -= card.cost * 0.15;
        if (!best || value > best.value) best = { card, laneIndex: lane, value };
      }
    }
    if (!best || best.value <= -4) break;
    plays.push({ card: best.card, laneIndex: best.laneIndex });
    lanes[best.laneIndex] = best.card;
    budget -= best.card.cost;
    pool.splice(pool.indexOf(best.card), 1);
    if (lanes.every(Boolean)) break;
  }
  return plays;
}
