/* Plays thousands of games with the app's real engine (src/state/gameStore.ts) and prints the balance figures.
 * node tools/simulate.mjs [games per table size] */
import { createServer } from "vite";

const GAMES = Number(process.argv[2] ?? 2000);
const queue = [];
globalThis.window = { setTimeout: (run) => queue.push(run), clearTimeout: () => {} };

const vite = await createServer({ configFile: false, server: { middlewareMode: true, ws: false }, appType: "custom", logLevel: "error" });
const { useGameStore: store, hasUsablePower, isPowerReady } = await vite.ssrLoadModule("/src/state/gameStore.ts");
const { getCharacter } = await vite.ssrLoadModule("/src/game/characters.ts");
const { characters } = await vite.ssrLoadModule("/src/data/characters.ts");
const { squares } = await vite.ssrLoadModule("/src/data/squares.ts");
const { actionCards } = await vite.ssrLoadModule("/src/data/cards.ts");
await vite.close();

const last = squares.length - 1;
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const quantile = (list, q) => [...list].sort((a, b) => a - b)[Math.floor(q * (list.length - 1))];
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;

/** What a sensible player does with a power button. */
function wantsPower(me, others) {
  const lead = Math.max(...others.map((p) => p.position));
  if (me.characterId === "carl") return me.position + 40 <= last;
  if (me.characterId === "jules" || me.characterId === "erwann") {
    const rival = others.find((p) => p.characterId === (me.characterId === "jules" ? "erwann" : "jules"));
    return rival && rival.position - me.position >= 8;
  }
  if (me.characterId === "corentin") return lead - me.position >= 20;
  return lead > me.position;
}

function play(ids) {
  queue.length = 0;
  store.getState().startGame(ids.map((id, i) => ({ id: `p${i}`, name: `J${i}`, characterId: id, position: 0, goulees: 0 })));
  const log = { turns: 0, events: 0, actions: 0, resets: 0, closeAt: 0, reachedAt: 0, titles: {} };
  for (let guard = 0; guard < 60000; guard++) {
    if (queue.length) { queue.shift()(); continue; }
    const s = store.getState();
    if (s.winnerId) return { ...log, players: s.players, winner: s.players.find((p) => p.id === s.winnerId).characterId };
    if (s.flavorReveal) { s.dismissFlavorReveal(); continue; }
    if (s.powerResult) { s.dismissPowerResult(); continue; }
    const others = s.players.filter((p) => p.id !== s.players[s.currentPlayerIndex].id && !p.isDead);
    if (s.pendingMalus) { s.chooseMalusTarget(pick(others).id); continue; }
    if (s.pendingPowerChoice) { s.choosePowerTarget(others.reduce((a, b) => (b.position > a.position ? b : a)).id); continue; }
    if (s.reveal) {
      if (s.reveal.kind === "event") log.events++;
      if (s.reveal.kind === "action") { log.actions++; log.titles[s.reveal.title] = (log.titles[s.reveal.title] ?? 0) + 1; }
      if (s.reveal.title.startsWith("Retour") || s.reveal.title.includes("Oublié")) log.resets++;
      s.dismissReveal();
      continue;
    }
    const me = s.players[s.currentPlayerIndex];
    const character = getCharacter(me.characterId);
    if (others.length && hasUsablePower(character, s.players) && isPowerReady(me, character) && wantsPower(me, others)) { s.usePower(); continue; }
    if (!log.closeAt && s.players.some((p) => p.position >= last - 12)) log.closeAt = log.turns;
    log.turns++;
    s.rollDie();
    queue.shift()(); // the dice settle
    // The turn the game would end on if passing the finish were enough.
    if (!log.reachedAt && me.position + store.getState().lastMoveTotal >= last) log.reachedAt = log.turns;
  }
  return { ...log, players: store.getState().players, winner: null };
}

const deal = (n) => [...characters].map((c) => [Math.random(), c.id]).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);
const stats = Object.fromEntries(characters.map((c) => [c.id, { games: 0, wins: 0, expected: 0, goulees: [] }]));
console.log(`${GAMES} parties par taille de table (${actionCards.length} cartes Action)`);
console.log("joueurs | tours mediane (10%-90%) | tours/joueur | tours apres 1er pion a 12 cases du but | goulees/joueur moy, max median | tours si depasser suffisait | evenements | actions | retours depart | sans fin");
for (const n of [2, 3, 4, 5, 6, 8, 10]) {
  const games = Array.from({ length: GAMES }, () => play(deal(n)));
  const done = games.filter((g) => g.winner);
  const turns = done.map((g) => g.turns);
  console.log([n, `${quantile(turns, 0.5)} (${quantile(turns, 0.1)}-${quantile(turns, 0.9)})`, (quantile(turns, 0.5) / n).toFixed(1), quantile(done.map((g) => g.turns - g.closeAt), 0.5),
    `${mean(done.flatMap((g) => g.players.map((p) => p.goulees))).toFixed(1)}, ${quantile(done.map((g) => Math.max(...g.players.map((p) => p.goulees))), 0.5)}`,
    quantile(done.map((g) => g.reachedAt || g.turns), 0.5), mean(done.map((g) => g.events)).toFixed(1), mean(done.map((g) => g.actions)).toFixed(1), mean(done.map((g) => g.resets)).toFixed(1), games.length - done.length].join(" | "));
  if (n < 4) continue;
  for (const g of done) for (const p of g.players) {
    const c = stats[p.characterId];
    c.games++; c.expected += 1 / n; c.wins += p.characterId === g.winner; c.goulees.push(p.goulees / (g.turns / n));
    if (p.isDead) c.dead = (c.dead ?? 0) + 1;
  }
}
console.log("\nVictoires par personnage, tables de 4 a 10 (1.00 = chance normale)");
for (const [id, c] of Object.entries(stats).sort((a, b) => b[1].wins / b[1].expected - a[1].wins / a[1].expected))
  console.log(id.padEnd(10), (c.wins / c.expected).toFixed(2), `+-${(2 * Math.sqrt(c.wins) / c.expected).toFixed(2)}`, `goulees/tour ${mean(c.goulees).toFixed(2)}`, c.dead ? `mort ${Math.round((100 * c.dead) / c.games)}%` : "");
