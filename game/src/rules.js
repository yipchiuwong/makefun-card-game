// Lantern Tide rules, kept pure so the table, the AI and the
// screenshot presets all judge a lane the same way.

import { SUITS } from "./cards.js";

export const LANES = [
  { suit: "ember", name: "Ember Channel" },
  { suit: "tide",  name: "Tide Channel" },
  { suit: "thorn", name: "Thorn Channel" },
];

export const START_LIGHT = 20;
export const LAST_ROUND = 8;

export function energyForRound(round) {
  return Math.min(2 + round, 7);
}

// Power one card brings to a lane: its printed power, +2 in its home
// channel, +2 when its suit beats the rival card opposite, +1 for a
// Star shining on any rival, +1 from a Banner in a neighbouring lane.
export function lanePower(card, laneIndex, rivalCard, neighbourCards) {
  if (!card) return 0;
  let power = card.power;
  if (card.suit === LANES[laneIndex].suit) power += 2;
  if (rivalCard) {
    if (SUITS[card.suit].beats === rivalCard.suit) power += 2;
    else if (card.suit === "star") power += 1;
  }
  for (const neighbour of neighbourCards) {
    if (neighbour && neighbour.ability === "banner") power += 1;
  }
  return power;
}

export function neighboursOf(laneIndex, placed) {
  return [placed[laneIndex - 1] ?? null, placed[laneIndex + 1] ?? null];
}

// Resolve one lane. Returns who takes damage and how much; an Aegis
// card softens a lost lane by 2, never below zero.
export function resolveLane(laneIndex, mine, theirs, myPlaced, theirPlaced) {
  const myPower = lanePower(mine, laneIndex, theirs, neighboursOf(laneIndex, myPlaced));
  const theirPower = lanePower(theirs, laneIndex, mine, neighboursOf(laneIndex, theirPlaced));
  const margin = myPower - theirPower;
  let damageToMe = 0;
  let damageToThem = 0;
  if (margin > 0) {
    damageToThem = margin;
    if (theirs && theirs.ability === "aegis") damageToThem = Math.max(0, damageToThem - 2);
  } else if (margin < 0) {
    damageToMe = -margin;
    if (mine && mine.ability === "aegis") damageToMe = Math.max(0, damageToMe - 2);
  }
  return { laneIndex, myPower, theirPower, margin, damageToMe, damageToThem };
}

export function resolveRound(myPlaced, theirPlaced) {
  return LANES.map((_, i) =>
    resolveLane(i, myPlaced[i], theirPlaced[i], myPlaced, theirPlaced));
}

// "win", "loss", "draw" or null while the duel goes on. After the last
// round the brighter lantern wins.
export function duelResult(myLight, theirLight, round) {
  if (theirLight <= 0 && myLight > 0) return "win";
  if (myLight <= 0 && theirLight > 0) return "loss";
  if (myLight <= 0 && theirLight <= 0) return myLight === theirLight ? "draw" : myLight > theirLight ? "win" : "loss";
  if (round > LAST_ROUND) {
    if (myLight === theirLight) return "draw";
    return myLight > theirLight ? "win" : "loss";
  }
  return null;
}
