// Lantern Tide — a card duel of three channels.
// You and the Keeper each guard a lantern of 20 light. Every round you
// spend energy to place cards in the Ember, Tide and Thorn channels;
// a card is stronger in its home channel and against the suit it
// beats. Win a channel and the margin burns the rival's lantern.
// Eight rounds, or the first lantern out, decides the duel.

import { SUITS, buildDeck, cardByName } from "./cards.js";
import { LANES, START_LIGHT, LAST_ROUND, energyForRound, lanePower, neighboursOf, resolveRound, duelResult } from "./rules.js";
import { keeperLean, keeperPlays } from "./ai.js";
import { el, cardElement, cardBackElement, emptySlotElement, lightMeter, energyPips } from "./render.js";
import { sounds, setMuted, isMuted } from "./sound.js";

const table = document.getElementById("table");
const status = document.getElementById("status");
const params = new URLSearchParams(location.search);

// A tiny seeded random so ?seed= deals the same duel twice.
function seededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
const random = seededRandom(Number(params.get("seed") ?? Date.now() % 100000));

let game = null;

// The table is laid out on a stage of at least 1240x800 logical px and
// scaled to the window, so cards can never be squeezed into each other.
function fit() {
  const scale = Math.min(window.innerHeight / 800, window.innerWidth / 1240);
  const root = document.documentElement.style;
  root.setProperty("--scale", String(scale));
  root.setProperty("--stage-w", `${window.innerWidth / scale}px`);
  root.setProperty("--stage-h", `${window.innerHeight / scale}px`);
}
fit();
window.addEventListener("resize", fit);

function freshGame() {
  const myDeck = buildDeck(random);
  const theirDeck = buildDeck(random);
  return {
    screen: "title",
    phase: "play",
    round: 1,
    myLight: START_LIGHT,
    theirLight: START_LIGHT,
    energy: energyForRound(1),
    myDeck, theirDeck,
    myHand: myDeck.splice(0, 5),
    theirHand: theirDeck.splice(0, 5),
    myPlaced: [null, null, null],
    theirPlaced: [null, null, null],
    selected: -1,
    message: "Pick a card, then a channel. Home channel +2, beating suit +2.",
    results: null,
    justPlayedId: -1,
    flippedId: -1,
    result: null,
  };
}

const HAND_LIMIT = 7;

function draw(hand, deck, count) {
  for (let i = 0; i < count && deck.length > 0 && hand.length < HAND_LIMIT; i++) {
    hand.push(deck.pop());
  }
}

function say(text) {
  game.message = text;
  status.textContent = text;
}

// Immediate riders: Surge, Mend and Spark fire as the card lands,
// whichever side played it. Returns a phrase for the message bar.
function applyRider(card, mine) {
  if (card.ability === "surge") {
    const hand = mine ? game.myHand : game.theirHand;
    const before = hand.length;
    draw(hand, mine ? game.myDeck : game.theirDeck, 1);
    return hand.length > before ? "Surge: a card is drawn." : "Surge: nothing to draw.";
  }
  if (card.ability === "mend") {
    const before = mine ? game.myLight : game.theirLight;
    const after = Math.min(START_LIGHT, before + 2);
    if (mine) game.myLight = after; else game.theirLight = after;
    if (after === before) return "Mend: the lantern is already full.";
    sounds.heal();
    return `Mend: ${after - before} light restored.`;
  }
  if (card.ability === "spark") {
    if (mine) game.theirLight -= 1; else game.myLight -= 1;
    return "Spark: 1 light burned.";
  }
  return "";
}

function checkEnd() {
  const result = duelResult(game.myLight, game.theirLight, game.round);
  if (!result) return false;
  game.result = result;
  game.screen = "end";
  if (result === "win") sounds.win();
  if (result === "loss") sounds.loss();
  return true;
}

function startDuel() {
  const keepScreen = "play";
  game = freshGame();
  game.screen = keepScreen;
  say("Round 1. The Keeper leans " + SUITS[keeperLean(game.theirHand)].name +
    " — counter it: Ember beats Thorn, Thorn beats Tide, Tide beats Ember.");
  render();
}

function playSelected(laneIndex) {
  if (game.screen !== "play" || game.phase !== "play") return;
  const card = game.myHand[game.selected];
  if (!card) return;
  if (game.myPlaced[laneIndex]) {
    say(`The ${LANES[laneIndex].name} already holds your card.`);
    render();
    return;
  }
  if (card.cost > game.energy) {
    say(`${card.name} costs ${card.cost}; you have ${game.energy} energy.`);
    render();
    return;
  }
  game.myHand.splice(game.selected, 1);
  game.selected = -1;
  game.energy -= card.cost;
  game.myPlaced[laneIndex] = card;
  game.justPlayedId = card.id;
  sounds.play();
  const rider = applyRider(card, true);
  say(`${card.name} holds the ${LANES[laneIndex].name}. ${rider}`.trim());
  checkEnd();
  render();
}

function endTurn() {
  if (game.screen !== "play" || game.phase !== "play") return;
  game.phase = "reveal";
  game.selected = -1;
  // The Keeper commits without seeing your cards, so reading its lean
  // and countering it is the whole game.
  const plays = keeperPlays(game.theirHand, energyForRound(game.round), game.theirPlaced, [null, null, null]);
  say(plays.length ? "The Keeper answers…" : "The Keeper passes.");
  render();
  let step = 0;
  const revealNext = () => {
    if (step >= plays.length) { clash(); return; }
    const { card, laneIndex } = plays[step++];
    game.theirHand.splice(game.theirHand.indexOf(card), 1);
    game.theirPlaced[laneIndex] = card;
    game.flippedId = card.id;
    sounds.flip();
    const rider = applyRider(card, false);
    say(`Keeper plays ${card.name} in the ${LANES[laneIndex].name}. ${rider}`.trim());
    render();
    setTimeout(revealNext, 650);
  };
  setTimeout(revealNext, 500);
}

function clash() {
  game.phase = "clash";
  game.results = resolveRound(game.myPlaced, game.theirPlaced);
  let toMe = 0;
  let toThem = 0;
  for (const r of game.results) { toMe += r.damageToMe; toThem += r.damageToThem; }
  game.myLight -= toMe;
  game.theirLight -= toThem;
  sounds.clash();
  const parts = game.results.map((r) =>
    `${LANES[r.laneIndex].name.split(" ")[0]} ${r.myPower}–${r.theirPower}`);
  say(`Channels clash — ${parts.join(" · ")}. ` +
    (toThem ? `Keeper loses ${toThem} light. ` : "") +
    (toMe ? `You lose ${toMe} light.` : toThem ? "" : "No lantern dims."));
  render();
  if (checkEnd()) { setTimeout(render, 900); return; }
  game.phase = "between";
  render();
}

function nextRound() {
  if (game.phase !== "between") return;
  game.round += 1;
  if (checkEnd()) { render(); return; }
  game.myPlaced = [null, null, null];
  game.theirPlaced = [null, null, null];
  game.results = null;
  game.energy = energyForRound(game.round);
  draw(game.myHand, game.myDeck, 2);
  draw(game.theirHand, game.theirDeck, 2);
  game.phase = "play";
  say(`Round ${game.round} of ${LAST_ROUND}. The Keeper leans ` +
    `${SUITS[keeperLean(game.theirHand)].name}; ${game.energy} energy to spend.`);
  render();
}

/* ---------------- rendering ---------------- */

function laneVersus(i) {
  const mine = game.myPlaced[i];
  const theirs = game.theirPlaced[i];
  if (!mine && !theirs) return "— vs —";
  const myPower = lanePower(mine, i, theirs, neighboursOf(i, game.myPlaced));
  const theirPower = lanePower(theirs, i, mine, neighboursOf(i, game.theirPlaced));
  return `${myPower} vs ${theirPower}`;
}

function renderSeat(keeper) {
  const seat = el("section", keeper ? "seat" : "seat mine");
  const who = el("div", "who");
  if (keeper) {
    who.append(el("div", "name", "🕯 The Keeper"));
    const lean = keeperLean(game.theirHand);
    const leanCount = game.theirHand.filter((c) => c.suit === lean).length;
    who.append(el("div", "tell", lean
      ? `leans ${SUITS[lean].glyph} ${SUITS[lean].name} — ${leanCount} of ${game.theirHand.length} cards`
      : "its hand is empty"));
    who.append(lightMeter("LIGHT", game.theirLight, START_LIGHT));
    seat.append(who);
    const hand = el("div", "keeper-hand");
    for (let i = 0; i < game.theirHand.length; i++) hand.append(cardBackElement());
    seat.append(hand);
    seat.append(el("div", "deck-note", `${game.theirHand.length} cards\nin hand`));
  } else {
    who.append(el("div", "name", "🏮 You, the Lantern Keeper's rival"));
    who.append(el("div", "tell", "win channels, burn the Keeper's lantern to 0"));
    who.append(lightMeter("LIGHT", game.myLight, START_LIGHT));
    seat.append(who);
    const hand = el("div", game.myHand.length > 5 ? "hand crowded" : "hand");
    game.myHand.forEach((card, index) => {
      const node = cardElement(card, {
        selected: index === game.selected,
        dimmed: game.phase === "play" && card.cost > game.energy,
      });
      node.title = `Press ${index + 1} to pick`;
      node.addEventListener("click", () => {
        if (game.phase !== "play") return;
        game.selected = game.selected === index ? -1 : index;
        sounds.pick();
        if (game.selected >= 0) {
          say(`${card.name} picked — now click a channel (Q / W / E). ` +
            `Home channel ${SUITS[card.suit].name} gives +2.`);
        }
        render();
      });
      hand.append(node);
    });
    seat.append(hand);
    const side = el("div", "deck-note");
    side.append(energyPips(game.energy, energyForRound(game.round)));
    seat.append(side);
  }
  return seat;
}

function renderLanes() {
  const lanes = el("section", "lanes");
  LANES.forEach((lane, i) => {
    const box = el("div", `lane lane-${lane.suit}`);
    const selectedCard = game.myHand[game.selected];
    const targetable = game.phase === "play" && selectedCard &&
      !game.myPlaced[i] && selectedCard.cost <= game.energy;
    if (targetable) box.classList.add("targetable");
    if (game.results) {
      const r = game.results[i];
      if (r.margin > 0) box.classList.add("clash-win");
      if (r.margin < 0) box.classList.add("clash-loss");
    }
    box.append(el("div", "lane-head", `${SUITS[lane.suit].glyph} ${lane.name.toUpperCase()}`));
    box.append(game.theirPlaced[i]
      ? cardElement(game.theirPlaced[i], { flipped: game.theirPlaced[i].id === game.flippedId })
      : emptySlotElement("Keeper's card lands here"));
    box.append(el("div", "lane-vs", laneVersus(i)));
    box.append(game.myPlaced[i]
      ? cardElement(game.myPlaced[i], { justPlayed: game.myPlaced[i].id === game.justPlayedId })
      : emptySlotElement(targetable ? "Click to play here" : "Your card lands here"));
    box.addEventListener("click", () => playSelected(i));
    lanes.append(box);
  });
  return lanes;
}

function renderHud() {
  const hud = el("header", "hud");
  const brand = el("div", "brand", "LANTERN TIDE");
  brand.append(el("small", "", "A CARD DUEL OF THREE CHANNELS"));
  hud.append(brand);
  const round = el("div", "round-box");
  round.innerHTML = `ROUND <b>${Math.min(game.round, LAST_ROUND)}</b> / ${LAST_ROUND}` +
    ` &nbsp;·&nbsp; YOU <b>${Math.max(0, game.myLight)}</b> — <b>${Math.max(0, game.theirLight)}</b> KEEPER`;
  hud.append(round);
  const mute = el("button", "ghost", isMuted() ? "🔇 Sound off" : "🔊 Sound on");
  mute.addEventListener("click", () => { setMuted(!isMuted()); render(); });
  hud.append(mute);
  return hud;
}

function renderFooter() {
  const footer = el("footer", "footer");
  footer.append(el("div", "message", game.message));
  footer.append(el("div", "keys-hint", "1–5 pick card · Q/W/E channel\nEnter ends the turn · M mute"));
  if (game.phase === "play") {
    const end = el("button", "", "End turn ▸");
    end.addEventListener("click", endTurn);
    footer.append(end);
  } else if (game.phase === "between") {
    const next = el("button", "", game.round >= LAST_ROUND ? "See the dawn ▸" : "Next round ▸");
    next.addEventListener("click", nextRound);
    footer.append(next);
  } else {
    const wait = el("button", "", "…");
    wait.disabled = true;
    footer.append(wait);
  }
  return footer;
}

function glyphRow() {
  const row = el("div", "glyphs");
  for (const suit of ["ember", "tide", "thorn", "star"]) {
    row.append(el("span", `g-${suit}`, SUITS[suit].glyph));
  }
  return row;
}

function renderOverlay() {
  if (game.screen === "title") {
    const overlay = el("div", "overlay");
    overlay.append(glyphRow());
    overlay.append(el("h1", "", "LANTERN TIDE"));
    overlay.append(el("h2", "", "a card duel of three channels, against the Keeper of the harbour light"));
    const rules = el("div", "rules");
    rules.innerHTML =
      "Each lantern holds <b>20 light</b>. Every round, spend energy to place cards in the " +
      "<b>▲ Ember</b>, <b>● Tide</b> and <b>◆ Thorn</b> channels. A card gains <b>+2 in its home channel</b> " +
      "and <b>+2 against the suit it beats</b> (Ember beats Thorn, Thorn beats Tide, Tide beats Ember; " +
      "<b>★ Star</b> gains +1 against anything). Win a channel and the margin burns the rival's lantern. " +
      "The Keeper's lean is shown before you commit — read it, counter it. " +
      "First lantern out, or the brighter lantern after <b>8 rounds</b>, wins.";
    overlay.append(rules);
    const start = el("button", "big-button", "Light the lanterns ▸");
    start.addEventListener("click", startDuel);
    overlay.append(start);
    overlay.append(el("h2", "", "mouse or keys 1–5 + Q/W/E · Enter ends the turn"));
    return overlay;
  }
  if (game.screen === "end") {
    const won = game.result === "win";
    const overlay = el("div", won ? "overlay" : "overlay loss");
    if (won) {
      const colors = ["#ff7a45", "#3ec6e0", "#7ed957", "#ffd166", "#ffe9bb"];
      for (let i = 0; i < 70; i++) {
        const piece = el("div", "confetti");
        piece.style.left = `${(i * 37) % 100}%`;
        piece.style.background = colors[i % colors.length];
        piece.style.animationDuration = `${2.4 + (i % 7) * 0.35}s`;
        piece.style.animationDelay = `${(i % 11) * 0.14}s`;
        overlay.append(piece);
      }
    }
    overlay.append(glyphRow());
    overlay.append(el("h1", "", won ? "DAWN IS YOURS" : game.result === "draw" ? "TWO LANTERNS, EQUAL" : "THE LIGHT GOES OUT"));
    overlay.append(el("h2", "", won
      ? "The Keeper bows, and the harbour burns bright behind you."
      : game.result === "draw"
        ? "Neither lantern yields. The tide decides nothing tonight."
        : "The Keeper trims its wick and waits for you to try again."));
    overlay.append(el("div", "final-score",
      `Your lantern ${Math.max(0, game.myLight)} light — Keeper's lantern ${Math.max(0, game.theirLight)} light · round ${Math.min(game.round, LAST_ROUND)} of ${LAST_ROUND}`));
    const again = el("button", "big-button", "Duel again ▸");
    again.addEventListener("click", startDuel);
    overlay.append(again);
    return overlay;
  }
  return null;
}

function render() {
  table.replaceChildren(renderHud(), renderSeat(true), renderLanes(), renderSeat(false), renderFooter());
  const overlay = renderOverlay();
  if (overlay) {
    for (const child of table.children) child.inert = true;
    table.append(overlay);
  }
  game.justPlayedId = -1;
  game.flippedId = -1;
}

/* ---------------- input ---------------- */

document.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;   // leave browser shortcuts alone
  if (event.repeat) return;                                    // holding a key must not skip rounds
  const key = event.key.toLowerCase();
  // Enter/Space on a focused button is that button's own click.
  if ((key === "enter" || key === " ") && event.target instanceof HTMLButtonElement) return;
  if (key === "m") { setMuted(!isMuted()); render(); return; }
  if (game.screen !== "play") {
    if (key === "enter" || key === " ") startDuel();
    return;
  }
  if (key >= "1" && key <= "9") {
    const index = Number(key) - 1;
    if (game.phase === "play" && game.myHand[index]) {
      game.selected = game.selected === index ? -1 : index;
      sounds.pick();
      render();
    }
  } else if (key === "q") playSelected(0);
  else if (key === "w") playSelected(1);
  else if (key === "e") playSelected(2);
  else if (key === "enter") {
    if (game.phase === "play") endTurn();
    else if (game.phase === "between") nextRound();
  }
});

/* ---------------- screenshot presets ----------------
   ?shot=table|title|win|loss deals a fixed, honest mid-duel state
   through the same rendering code, so screenshots are real renders. */

function presetTable() {
  game = freshGame();
  game.screen = "play";
  game.round = 4;
  game.myLight = 14;
  game.theirLight = 11;
  game.energy = 3;
  game.myHand = ["Magma Warden", "Undertow Knight", "Wish Mote", "Hedge Archer", "Comet Page"].map(cardByName);
  game.theirHand = ["Kiln Runner", "Reef Herald", "Briar Cub", "Moon Cartographer"].map(cardByName);
  game.myPlaced = [cardByName("Ash Banneret"), cardByName("Deep Lantern"), null];
  game.theirPlaced = [cardByName("Rootwall Druid"), cardByName("Cinder Imp"), cardByName("Elder Treant")];
  game.selected = 1;
  say("Round 4 — you lead 14 to 11. Ash Banneret boosts its neighbours; " +
    "Undertow Knight is picked. One channel is still open.");
}

const shot = params.get("shot");
if (shot === "table") presetTable();
else if (shot === "win" || shot === "loss") {
  presetTable();
  game.screen = "end";
  game.result = shot;
  game.myLight = shot === "win" ? 9 : 0;
  game.theirLight = shot === "win" ? 0 : 7;
  game.round = 7;
} else {
  game = freshGame();
}
render();
