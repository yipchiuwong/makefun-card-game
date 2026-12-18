// DOM rendering for the table: cards, card backs, lantern meters.
// Every card shows its cost, power, suit shape and ability in words,
// so a screenshot reads at a glance.

import { SUITS, ABILITIES } from "./cards.js";

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function cardElement(card, options = {}) {
  const suit = SUITS[card.suit];
  const node = el("div", `card suit-${card.suit}`);
  node.style.setProperty("--suit", suit.color);
  node.style.setProperty("--suit-deep", suit.deep);
  if (options.selected) node.classList.add("selected");
  if (options.dimmed) node.classList.add("dimmed");
  if (options.justPlayed) node.classList.add("just-played");
  if (options.flipped) node.classList.add("flipped-in");

  const top = el("div", "card-top");
  top.append(el("span", "card-cost", String(card.cost)));
  top.append(el("span", "card-suit", `${suit.glyph} ${suit.name}`));
  top.append(el("span", "card-power", String(card.power)));
  node.append(top);

  node.append(el("div", "card-art", suit.glyph));
  node.append(el("div", "card-name", card.name));
  const ability = ABILITIES[card.ability];
  const abilityRow = el("div", ability.name ? "card-ability" : "card-ability ab-none");
  if (ability.name) {
    abilityRow.append(el("span", "ab-name", ability.name));
    abilityRow.append(el("span", "ab-text", ` — ${ability.text}`));
    node.title = `${card.name} — ${ability.name}: ${ability.text}`;
  } else {
    abilityRow.append(el("span", "ab-text", "No ability. Pure power."));
  }
  node.append(abilityRow);
  node.setAttribute("aria-label",
    `${card.name}, ${suit.name}, cost ${card.cost}, power ${card.power}. ${ability.text}`);
  return node;
}

export function cardBackElement() {
  const node = el("div", "card card-back");
  node.append(el("div", "back-lantern", "✦"));
  node.append(el("div", "back-word", "LANTERN TIDE"));
  return node;
}

export function emptySlotElement(label) {
  const node = el("div", "card empty-slot");
  node.append(el("div", "empty-label", label));
  return node;
}

// A lantern meter: a row of pips plus the number, so light totals
// survive being shrunk to thumbnail size.
export function lightMeter(label, light, max) {
  const wrap = el("div", "light-meter");
  wrap.append(el("span", "light-label", label));
  const pips = el("span", "light-pips");
  for (let i = 0; i < max; i++) {
    pips.append(el("span", i < light ? "pip lit" : "pip", "●"));
  }
  wrap.append(pips);
  wrap.append(el("span", "light-number", `${Math.max(0, light)} / ${max}`));
  return wrap;
}

export function energyPips(energy, maxEnergy) {
  const wrap = el("span", "energy-pips");
  for (let i = 0; i < maxEnergy; i++) {
    wrap.append(el("span", i < energy ? "energy lit" : "energy", "◆"));
  }
  wrap.append(el("span", "energy-number", `${energy} energy`));
  return wrap;
}
