// The deck of Lantern Tide: four suits told apart by colour and shape,
// each card carrying a cost, a power and one small ability.

export const SUITS = {
  ember: { name: "Ember", glyph: "▲", color: "#ff7a45", deep: "#7a2d12", beats: "thorn" },
  tide:  { name: "Tide",  glyph: "●", color: "#3ec6e0", deep: "#0d4a5c", beats: "ember" },
  thorn: { name: "Thorn", glyph: "◆", color: "#7ed957", deep: "#245c14", beats: "tide" },
  star:  { name: "Star",  glyph: "★", color: "#ffd166", deep: "#6e5210", beats: null },
};

export const ABILITIES = {
  none:   { name: "",       text: "" },
  aegis:  { name: "Aegis",  text: "If this lane is lost, take 2 less damage." },
  surge:  { name: "Surge",  text: "Draw a card when played." },
  mend:   { name: "Mend",   text: "Restore 2 lantern light when played." },
  spark:  { name: "Spark",  text: "Deal 1 damage to the rival when played." },
  banner: { name: "Banner", text: "Your neighbouring lanes gain +1 power." },
};

// name, suit, cost, power, ability — three copies of the cheap cards,
// two of the mid cards, one of each lantern-keeper.
const TEMPLATES = [
  ["Cinder Imp",      "ember", 1, 2, "spark"],
  ["Kiln Runner",     "ember", 2, 4, "none"],
  ["Ash Banneret",    "ember", 3, 5, "banner"],
  ["Magma Warden",    "ember", 4, 7, "aegis"],
  ["Puddle Sprite",   "tide",  1, 2, "surge"],
  ["Reef Herald",     "tide",  2, 4, "mend"],
  ["Undertow Knight", "tide",  3, 6, "none"],
  ["Deep Lantern",    "tide",  4, 7, "mend"],
  ["Briar Cub",       "thorn", 1, 3, "none"],
  ["Hedge Archer",    "thorn", 2, 4, "spark"],
  ["Rootwall Druid",  "thorn", 3, 5, "aegis"],
  ["Elder Treant",    "thorn", 4, 8, "none"],
  ["Wish Mote",       "star",  1, 2, "surge"],
  ["Comet Page",      "star",  2, 4, "banner"],
  ["Moon Cartographer", "star", 3, 5, "surge"],
  ["First Lantern",   "star",  5, 9, "mend"],
];

const COPIES = (cost) => (cost <= 1 ? 3 : cost <= 3 ? 2 : 1);

let nextId = 1;

export function makeCard(template) {
  const [name, suit, cost, power, ability] = template;
  return { id: nextId++, name, suit, cost, power, ability };
}

export function buildDeck(random) {
  const deck = [];
  for (const template of TEMPLATES) {
    for (let i = 0; i < COPIES(template[2]); i++) deck.push(makeCard(template));
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function cardByName(name) {
  const template = TEMPLATES.find((t) => t[0] === name);
  return template ? makeCard(template) : null;
}
