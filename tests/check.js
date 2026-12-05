// Vérifications de Smash Badminton : syntaxe du script, logique pure (tirage, contrôle des scores, classement, finales,
// équipes fixes), simulations de tournois, et fichiers de l'appli autonome (manifeste, service worker, icônes).
// Usage : node tests/check.js index.html [sortie.json]
//   sortie.json (facultatif) : écrit un tournoi d'exemple (15 joueurs, 3 manches, la 3e à moitié saisie).
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const htmlPath = process.argv[2];
const outPath = process.argv[3];
if (!htmlPath) { console.log("Usage : node tests/check.js index.html [sortie.json]"); process.exit(2); }
const html = fs.readFileSync(htmlPath, "utf8");
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

// 1) Syntaxe du script complet
new vm.Script(script, { filename: "page.js" });
console.log("Syntaxe du script : OK");

// 2) Logique pure
const logic = script.split("/* LOGIC-START */")[1].split("/* LOGIC-END */")[0];
const L = new Function(logic + "\nreturn { emptyState, normalizeState, normName, parseRoster, planFormat, generateRound, computeStandings, buildFinals, scoreState, scoreProblem, finalSeeds, makeFinal, finalWinner, drawPairs, teamFormat, activeTeams, computeTeamStandings, hybridFormat, makeGrandFinal, grandKinds, grandStale, matchScore, scoreText, hasScore, isSetsMatch, swapInRound, removeRoundMatch, addRestSingle, swapTeamsInRound, addRestTeamMatch, finalKeys, syncSemis, semiStale, teamFinalPlaces };")();

// Générateur pseudo-aléatoire déterministe pour l'exemple
function mulberry(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log("ÉCHEC : " + msg); } };

// planFormat
const fmts = [];
for (let n = 2; n <= 17; n++) { const f = L.planFormat(n, 0, true); fmts.push(`${n}:${f.d}D+${f.s}S/${f.rest}R`); ok(4 * f.d + 2 * f.s + f.rest === n, "planFormat " + n); }
console.log("Formats sans limite :", fmts.join("  "));
const f3 = L.planFormat(14, 3, true);
ok(f3.d === 3 && f3.s === 0 && f3.rest === 2, "14 joueurs / 3 terrains");
console.log("14 joueurs sur 3 terrains :", JSON.stringify(f3));

// normName / parseRoster
ok(L.normName("  jean-baptiste   o'neil ") === "Jean-Baptiste O'Neil", "normName");
const parsed = L.parseRoster("Prénom\tSexe H/F\tActif OUI/NON\nPaul\tH\tOUI\nléa\tF\tNON\nHugo F\nInès, tom H; Zoé (F)\nMarie-France", "H");
console.log("Liste collée :", parsed.map(p => `${p.name}/${p.sex}${p.active ? "" : "/absente"}`).join(", "));
ok(parsed.length === 7, "parseRoster longueur");
ok(parsed[1].name === "Léa" && parsed[1].sex === "F" && parsed[1].active === false, "parseRoster Excel");
ok(parsed.find(p => p.name === "Marie-France").sex === "H", "Marie-France garde le sexe par défaut");

// Simulation : 15 joueurs, 12 manches, arrivée tardive après la manche 4
const rnd = mulberry(7);
let st = L.emptyState();
const names = [["Thomas", "H"], ["Nicolas", "H"], ["Hugo", "H"], ["Mathieu", "H"], ["Antoine", "H"], ["Lucas", "H"], ["Romain", "H"], ["Kévin", "H"],
  ["Camille", "F"], ["Léa", "F"], ["Manon", "F"], ["Chloé", "F"], ["Sarah", "F"], ["Inès", "F"], ["Julie", "F"]];
names.forEach(([n, s]) => st.players.push({ id: "p" + st.nextId++, name: n, sex: s, active: true }));
const level = {}; st.players.forEach(p => { level[p.id] = 1 + rnd() * 4; });
function playScore(m, r) {
  const sA = m.a.reduce((s, id) => s + level[id], 0) / m.a.length, sB = m.b.reduce((s, id) => s + level[id], 0) / m.b.length;
  const pA = 1 / (1 + Math.exp(-(sA - sB) * 0.9));
  const aWins = r() < pA;
  const close = r() < 0.18;
  let w = 21, l = close ? 19 + Math.floor(r() * 2) : 9 + Math.floor(r() * 10);
  if (close && l === 20) { w = 22; }
  m.sa = aWins ? w : l; m.sb = aWins ? l : w;
}
const simRnd = mulberry(99);
for (let k = 1; k <= 12; k++) {
  if (k === 5) st.players.push({ id: "p" + st.nextId++, name: "Yanis", sex: "H", active: true });
  const r = L.generateRound(st, simRnd);
  const ids = r.matches.flatMap(m => m.a.concat(m.b)).concat(r.rest);
  ok(new Set(ids).size === ids.length, "joueur en double dans la manche " + k);
  ok(ids.length === st.players.filter(p => p.active).length, "tout le monde placé manche " + k);
  r.matches.forEach(m => playScore(m, simRnd));
  st.rounds.push(r);
}
const partner = new Map(), rests = new Map(), played = new Map();
st.rounds.forEach(r => {
  r.rest.forEach(id => rests.set(id, (rests.get(id) || 0) + 1));
  r.matches.forEach(m => {
    m.a.concat(m.b).forEach(id => played.set(id, (played.get(id) || 0) + 1));
    [m.a, m.b].forEach(t => { if (t.length === 2) { const k = [t[0], t[1]].sort().join("|"); partner.set(k, (partner.get(k) || 0) + 1); } });
  });
});
const repeats = [...partner.values()].filter(c => c > 1).length;
const restVals = st.players.slice(0, 15).map(p => rests.get(p.id) || 0);
console.log(`12 manches / 15 puis 16 joueurs : ${partner.size} paires de partenaires différentes, ${repeats} paires répétées ; repos par joueur (présents dès le début) : ${restVals.join(" ")}`);
console.log("Matchs joués (Yanis arrivé à la manche 5) :", st.players.map(p => `${p.name} ${played.get(p.id) || 0}`).join(", "));
ok(Math.max(...restVals) - Math.min(...restVals) <= 1, "repos équilibrés");
const rows = L.computeStandings(st);
console.log("Tête du classement :", rows.slice(0, 5).map(x => `${x.rank}.${x.name} ${x.Pts}pts ${x.diff >= 0 ? "+" : ""}${x.diff} (${x.sex}${x.srank})`).join("  "));
ok(rows.every((x, i) => i === 0 || rows[i - 1].Pts >= x.Pts), "tri par points");
const fin = L.buildFinals(st);
const nm = id => st.players.find(p => p.id === id).name;
console.log("Finale hommes :", fin.H.a.map(nm).join(" & "), "contre", fin.H.b.map(nm).join(" & "));
const topH = rows.filter(x => x.sex === "H").slice(0, 4).map(x => x.id);
ok(fin.H.a[0] === topH[0] && fin.H.a[1] === topH[3] && fin.H.b[0] === topH[1] && fin.H.b[1] === topH[2], "finale 1+4 contre 2+3");
// Égalité refusée
ok(L.scoreState({ sa: 21, sb: 21 }, false) === "tie" && L.scoreState({ sa: 21, sb: null }, false) === "partial", "scoreState");
// Moins de 4 joueuses : finale en simple
const few = L.makeFinal([{ id: "a" }, { id: "b" }, { id: "c" }]);
ok(few.a.length === 1 && few.seedB[0] === 2, "finale en simple");
// Aller-retour normalizeState
const round = L.normalizeState(JSON.parse(JSON.stringify(st)));
ok(round.rounds.length === 12 && round.players.length === 16, "normalizeState");

// Contrôle des scores : set de 21 points, 2 points d'écart, 30 au maximum
const R21 = { allowDraw: false, scoreFormat: 21 }, R15 = { allowDraw: false, scoreFormat: 15 }, LIBRE = { allowDraw: false, scoreFormat: 0 };
[[21, 19], [21, 0], [19, 21], [22, 20], [29, 27], [30, 28], [30, 29]].forEach(([a, b]) => ok(L.scoreProblem(a, b, R21) === "", `score ${a}-${b} accepté en 21 points`));
[[21, 20], [20, 18], [22, 19], [25, 20], [30, 27], [31, 29]].forEach(([a, b]) => ok(L.scoreProblem(a, b, R21) !== "", `score ${a}-${b} refusé en 21 points`));
ok(L.scoreProblem(15, 13, R15) === "" && L.scoreProblem(21, 20, R15) === "" && L.scoreProblem(22, 20, R15) !== "", "set de 15 points, 21 au maximum");
ok(L.scoreProblem(7, 3, LIBRE) === "" && L.scoreProblem(7, 7, LIBRE) !== "", "format libre : tout score avec un vainqueur");
ok(L.scoreState({ sa: 21, sb: 20 }, R21) === "bad" && L.scoreState({ sa: 22, sb: 20 }, R21) === "done", "scoreState signale un score impossible");
ok(L.finalWinner({ sa: 21, sb: 20 }, R21) === null && L.finalWinner({ sa: 22, sb: 20 }, R21) === "a", "pas de vainqueur de finale sur un score impossible");
// Un tournoi enregistré avant le contrôle des scores passe en « libre » si un de ses scores ne tient pas en 21 points
const ancien = sc => L.normalizeState({ players: [{ id: "p1", name: "A" }, { id: "p2", name: "B" }], rounds: [{ rest: [], matches: [{ court: 1, a: ["p1"], b: ["p2"], sa: sc[0], sb: sc[1] }] }], settings: { winPts: 3 } });
ok(ancien([11, 7]).settings.scoreFormat === 0 && ancien([21, 15]).settings.scoreFormat === 21, "ancien tournoi : format libre seulement si nécessaire");
console.log("Contrôle des scores : 21-19, 22-20 et 30-29 acceptés ; 21-20, 30-27 et 31-29 refusés.");

// 2 sets gagnants : le 3e set seulement à un set partout, chaque set contrôlé, pas de nul
const S2 = { allowDraw: false, scoreFormat: 21, setsToWin: 2 }, S1 = { allowDraw: false, scoreFormat: 21, setsToWin: 1 };
const E = [null, null], setsM = sets => ({ a: ["p1"], b: ["p2"], sa: null, sb: null, sets });
ok(L.isSetsMatch({ sa: null, sb: null }, S2) && !L.isSetsMatch({ sa: null, sb: null }, S1), "un match sans score suit le réglage");
ok(!L.isSetsMatch({ sa: 21, sb: 15 }, S2) && L.isSetsMatch(setsM([[21, 15], E, E]), S1), "un match commencé garde son format");
ok(L.scoreState({ sa: null, sb: null }, S2) === "empty" && L.scoreState(setsM([[21, 15], E, E]), S2) === "partial", "sets : vide, puis en cours");
const m20 = L.matchScore(setsM([[21, 15], [21, 18], E]), S2);
ok(m20.state === "done" && m20.win === "a" && m20.wa === 2 && m20.wb === 0 && m20.pa === 42 && m20.pb === 33, "sets : victoire 2–0, points cumulés");
ok(L.scoreState(setsM([[21, 15], [18, 21], E]), S2) === "partial", "sets : à 1–1, le 3e set manque");
const m21 = L.matchScore(setsM([[21, 5], [19, 21], [18, 21]]), S2);
ok(m21.state === "done" && m21.win === "b" && m21.pa === 58 && m21.pb === 47, "sets : 1–2, le vainqueur a marqué moins de points");
ok(L.scoreText(setsM([[21, 5], [19, 21], [18, 21]]), "b", S2) === "2–1 (5–21, 21–19, 21–18)", "sets : texte vu du vainqueur");
ok(L.scoreText(setsM([[21, 15], E, E]), "a", S2) === "21–15", "sets : texte d'un match en cours");
const mBad = L.matchScore(setsM([[21, 20], E, E]), S2);
ok(mBad.state === "bad" && mBad.problem.startsWith("1er set, 21–20"), "sets : set impossible signalé avec son numéro");
ok(L.matchScore(setsM([[21, 15], [21, 18], [21, 3]]), S2).state === "bad", "sets : 3e set en trop après 2–0");
ok(L.scoreState(setsM([[21, 21], E, E]), Object.assign({}, S2, { allowDraw: true })) === "bad", "sets : pas d'égalité dans un set");
ok(L.scoreState(setsM([E, [21, 15], [21, 15]]), S2) === "partial", "sets : le 1er set manque");
ok(L.scoreState(setsM([[7, 3], [2, 7], [7, 1]]), { allowDraw: false, scoreFormat: 0, setsToWin: 2 }) === "done", "sets en format libre");
ok(L.finalWinner(setsM([[21, 5], [19, 21], [18, 21]]), S2) === "b" && L.finalWinner(setsM([[21, 5], [19, 21], E]), S2) === null, "finale en sets");
ok(L.hasScore(setsM([[21, null], E, E])) && !L.hasScore(setsM([E, E, E])) && !L.hasScore({ sa: null, sb: null }), "hasScore");
// Classement : victoire au nombre de sets, points de tous les sets
const stS = L.normalizeState({ players: [{ id: "p1", name: "A" }, { id: "p2", name: "B" }], rounds: [{ rest: [], matches: [{ court: 1, a: ["p1"], b: ["p2"], sa: 3, sb: 4, sets: [[21, 5], [19, 21], [18, 21]] }] }] });
ok(stS.settings.setsToWin === 2, "ancien état sans réglage : 2 sets gagnants");
ok(stS.rounds[0].matches[0].sa === null && stS.rounds[0].matches[0].sets[2][1] === 21, "normalizeState garde les sets et vide sa / sb");
const rS = L.computeStandings(stS), rA = rS.find(x => x.id === "p1"), rB = rS.find(x => x.id === "p2");
ok(rB.V === 1 && rB.Pts === 3 && rA.D === 1 && rA.PM === 58 && rA.PE === 47 && rB.diff === -11 && rS[0].id === "p2", "classement en sets");
ok(rA.SG === 1 && rA.SP === 2 && rB.SG === 2 && rB.SP === 1, "sets gagnés et perdus au classement");
// Les sets s'affichent mais ne comptent pas : à points, différence et points marqués égaux, le prénom départage
const stSet = L.normalizeState({ players: ["Zoé", "Alix", "Bea", "Caro"].map((n, i) => ({ id: "p" + (i + 1), name: n })), rounds: [{ rest: [], matches: [
  { court: 1, a: ["p1"], b: ["p3"], sets: [[21, 10], [21, 11], [null, null]] },
  { court: 2, a: ["p2"], b: ["p4"], sets: [[21, 0], [0, 21], [21, 0]] }] }] });
const rSet = L.computeStandings(stSet);
ok(rSet[0].name === "Alix" && rSet[0].SG === 2 && rSet[0].SP === 1 && rSet[1].name === "Zoé" && rSet[1].SP === 0, "les sets ne changent pas le classement");
ok(L.computeStandings(L.normalizeState({ players: [{ id: "p1", name: "A" }, { id: "p2", name: "B" }], rounds: [{ rest: [], matches: [{ court: 1, a: ["p1"], b: ["p2"], sa: 21, sb: 15 }] }], settings: { setsToWin: 1 } })).find(x => x.id === "p1").SG === 1, "un match en un set compte pour un set");
ok(L.normalizeState({ players: [{ id: "p1", name: "A" }, { id: "p2", name: "B" }], rounds: [{ rest: [], matches: [{ court: 1, a: ["p1"], b: ["p2"], sets: [[null, null]] }] }], settings: { setsToWin: 1 } }).rounds[0].matches[0].sets === undefined, "sets vides retirés");
ok(L.normalizeState({ settings: { setsToWin: 1 } }).settings.setsToWin === 1 && L.emptyState().settings.setsToWin === 2, "réglage setsToWin");
// Mélange : un match en un set et un en sets dans la même manche, équipes fixes
const stT = L.normalizeState({ players: ["A", "B", "C", "D", "E", "F", "G", "H"].map((n, i) => ({ id: "p" + (i + 1), name: n })), teams: [{ id: "t1", p: ["p1", "p2"] }, { id: "t2", p: ["p3", "p4"] }, { id: "t3", p: ["p5", "p6"] }, { id: "t4", p: ["p7", "p8"] }],
  rounds: [{ rest: [], matches: [{ court: 1, a: ["p1", "p2"], b: ["p3", "p4"], ta: "t1", tb: "t2", sets: [[15, 21], [21, 17], [21, 19]] }, { court: 2, a: ["p5", "p6"], b: ["p7", "p8"], ta: "t3", tb: "t4", sa: 21, sb: 10 }] }], settings: { teamMode: "fixed" } });
const tS = L.computeTeamStandings(stT);
ok(tS.find(x => x.id === "t1").V === 1 && tS.find(x => x.id === "t1").PM === 57 && tS.find(x => x.id === "t3").V === 1 && tS.find(x => x.id === "t3").PM === 21, "équipes fixes : sets et set unique dans la même manche");
// Composer une manche à la main : échanges sur les terrains et avec le repos ; en « fixes + tirage », l'étiquette de paire suit
const rc = { rest: ["p9"], matches: [{ court: 1, a: ["p1", "p2"], b: ["p3", "p4"], sa: null, sb: null }, { court: 2, a: ["p5", "p6"], b: ["p7", "p8"], sa: null, sb: null }] };
const stC = { settings: { teamMode: "melee" }, teams: [] };
ok(L.swapInRound(stC, rc, "p2", "p7") && rc.matches[0].a.join() === "p1,p7" && rc.matches[1].b.join() === "p2,p8", "échange entre deux terrains");
ok(L.swapInRound(stC, rc, "p9", "p1") && rc.rest.join() === "p1" && rc.matches[0].a[0] === "p9", "échange avec un joueur au repos");
ok(!L.swapInRound(stC, rc, "p1", "p1") && !L.swapInRound(stC, rc, "p1", "p99"), "échange impossible refusé");
const stH = { settings: { teamMode: "hybrid" }, teams: [{ id: "t1", p: ["p1", "p2"] }] };
const rh = { rest: [], matches: [{ court: 1, a: ["p1", "p2"], b: ["p3", "p4"], ta: "t1", sa: null, sb: null }] };
L.swapInRound(stH, rh, "p2", "p3");
ok(!rh.matches[0].ta && !rh.matches[0].tb, "fixes + tirage : paire séparée, étiquette retirée");
L.swapInRound(stH, rh, "p2", "p3");
ok(rh.matches[0].ta === "t1", "fixes + tirage : paire reformée, étiquette remise");
const rr = { rest: [], matches: [{ court: 1, a: ["p1", "p2"], b: ["p3", "p4"] }, { court: 2, a: ["p5"], b: ["p6"] }, { court: 3, a: ["p7"], b: ["p8"] }] };
ok(L.removeRoundMatch(rr, 1) && rr.rest.join() === "p5,p6" && rr.matches.map(m => m.court).join() === "1,2", "retirer un match : joueurs au repos, terrains renumérotés");
ok(L.addRestSingle(rr, "p5", "p6") && rr.rest.length === 0 && rr.matches[2].a[0] === "p5" && rr.matches[2].court === 3, "simple avec deux joueurs au repos");
ok(!L.addRestSingle(rr, "p5", "p6") && L.removeRoundMatch(rr, 0) && L.removeRoundMatch(rr, 0) && !L.removeRoundMatch(rr, 0), "au moins un match reste");
// Équipes fixes : échanger des équipes entières, retirer un match, faire jouer deux équipes au repos
const stF2 = { settings: { teamMode: "fixed" }, teams: [1, 2, 3, 4, 5, 6].map(i => ({ id: "t" + i, p: ["p" + (2 * i - 1), "p" + 2 * i] })).concat([{ id: "t7", p: ["p13"] }]) };
const rF = { rest: ["p9", "p10"], rt: ["t5"], matches: [{ court: 1, a: ["p1", "p2"], b: ["p3", "p4"], ta: "t1", tb: "t2", sa: null, sb: null }, { court: 2, a: ["p5", "p6"], b: ["p7", "p8"], ta: "t3", tb: "t4", sa: null, sb: null }] };
ok(L.swapTeamsInRound(stF2, rF, "t2", "t3") && rF.matches[0].tb === "t3" && rF.matches[0].b.join() === "p5,p6" && rF.matches[1].ta === "t2" && rF.matches[1].a.join() === "p3,p4", "équipes fixes : échange entre terrains");
ok(L.swapTeamsInRound(stF2, rF, "t5", "t1") && rF.rt.join() === "t1" && rF.rest.join() === "p1,p2" && rF.matches[0].ta === "t5" && rF.matches[0].a.join() === "p9,p10", "équipes fixes : échange avec l'équipe au repos");
ok(!L.swapTeamsInRound(stF2, rF, "t7", "t1") && !L.swapTeamsInRound(stF2, rF, "t1", "t9"), "équipes fixes : équipe incomplète ou inconnue refusée");
ok(L.removeRoundMatch(rF, 1) && rF.rt.join() === "t1,t2,t4" && rF.rest.length === 6 && rF.matches.length === 1, "équipes fixes : match retiré, équipes au repos");
ok(L.addRestTeamMatch(stF2, rF, "t1", "t2") && rF.rt.join() === "t4" && rF.rest.join() === "p7,p8" && rF.matches[1].ta === "t1" && rF.matches[1].b.join() === "p3,p4" && rF.matches[1].court === 2, "équipes fixes : deux équipes au repos jouent");
const nF = L.normalizeState({ players: Array.from({ length: 13 }, (_, i) => ({ id: "p" + (i + 1), name: "J" + (i + 1) })), teams: stF2.teams, rounds: [rF], settings: { teamMode: "fixed" } });
ok(nF.rounds[0].matches.length === 2 && nF.rounds[0].rt.join() === "t4", "équipes fixes : manche composée relue");
console.log("Composer à la main : échanges, match retiré, simple ajouté, étiquettes de paires fixes.");
console.log("2 sets gagnants : 2–0 et 2–1 terminés, 1–1 en attente du 3e set, set impossible ou 3e set en trop signalés, victoire au nombre de sets.");

// Formats de finale en mêlée : double mixte, classement mixte
const topF = rows.filter(x => x.sex === "F").slice(0, 4).map(x => x.id), top = rows.slice(0, 4).map(x => x.id);
const stF = JSON.parse(JSON.stringify(st));
stF.settings.finalFormat = "mixte";
const fx = L.buildFinals(stF);
ok(fx.X && !fx.H && !fx.F && fx.X.a[0] === topH[0] && fx.X.a[1] === topF[1] && fx.X.b[0] === topH[1] && fx.X.b[1] === topF[0], "double mixte : 1er homme + 2e femme contre 2e homme + 1re femme");
stF.settings.finalFormat = "general";
const fg = L.buildFinals(stF);
ok(fg.G && !fg.H && fg.G.a[0] === top[0] && fg.G.a[1] === top[3] && fg.G.b[0] === top[1] && fg.G.b[1] === top[2], "classement mixte : 1er + 4e contre 2e + 3e");
console.log("Finale double mixte :", fx.X.a.map(nm).join(" & "), "contre", fx.X.b.map(nm).join(" & "));

// Format « grande » : finale hommes, finale femmes, puis grande finale entre leurs vainqueurs
stF.settings.finalFormat = "grande";
const fgr = L.buildFinals(stF);
ok(fgr.H && fgr.F && !fgr.X && !fgr.G, "format grande : d'abord la finale hommes et la finale femmes");
const R21g = { allowDraw: false, scoreFormat: 21 };
const fin2 = { H: fgr.H, F: fgr.F, Z: null, grand: true };
ok(L.grandKinds(fin2, R21g).length === 0 && L.makeGrandFinal(fin2, "mixte", R21g) === null, "grande finale : pas avant les vainqueurs");
fin2.H = Object.assign({}, fgr.H, { sa: 15, sb: 21 });   // les têtes de série 2 et 3 gagnent chez les hommes
fin2.F = Object.assign({}, fgr.F, { sa: 21, sb: 17 });   // les têtes de série 1 et 4 gagnent chez les femmes
ok(L.grandKinds(fin2, R21g).join() === "mixte,tirage,hf", "grande finale : trois formules quand les deux finales sont en double");
const zM = L.makeGrandFinal(fin2, "mixte", R21g);
ok(zM.a[0] === fgr.H.b[0] && zM.a[1] === fgr.F.a[1] && zM.b[0] === fgr.H.b[1] && zM.b[1] === fgr.F.a[0], "grande finale mixte équilibrée : meilleur homme + 2e femme contre 2e homme + meilleure femme");
const zH = L.makeGrandFinal(fin2, "hf", R21g);
ok(zH.a.join() === fgr.H.b.join() && zH.b.join() === fgr.F.a.join(), "grande finale hommes contre femmes");
const zT = L.makeGrandFinal(fin2, "tirage", R21g, mulberry(3));
const sexIdx = id => stF.players.find(p => p.id === id).sex;
ok([zT.a, zT.b].every(s => s.length === 2 && sexIdx(s[0]) === "H" && sexIdx(s[1]) === "F") && new Set(zT.a.concat(zT.b)).size === 4, "grande finale tirée au sort : deux paires homme + femme parmi les vainqueurs");
fin2.Z = zM;
ok(!L.grandStale(fin2, R21g), "grande finale à jour");
fin2.H = Object.assign({}, fin2.H, { sa: 21, sb: 15 });
ok(L.grandStale(fin2, R21g), "grande finale signalée quand un vainqueur change");
const backZ = L.normalizeState(Object.assign(JSON.parse(JSON.stringify(stF)), { finals: Object.assign({}, fin2, { date: "2026-11-29" }) }));
ok(backZ.finals.grand === true && backZ.finals.Z && backZ.finals.Z.kind === "mixte", "normalizeState garde la grande finale et son format");
const fSingle = { H: { a: ["p1"], b: ["p2"], seedA: [1], seedB: [2], sa: 21, sb: 10 }, F: { a: ["p9"], b: ["p10"], seedA: [1], seedB: [2], sa: 21, sb: 12 } };
ok(L.grandKinds(fSingle, R21g).join() === "hf", "deux finales en simple : grande finale homme contre femme seulement");
console.log("Grande finale mixte équilibrée :", zM.a.map(nm).join(" & "), "contre", zM.b.map(nm).join(" & "));

// Équipes fixes : tirage des paires, rencontres, repos, classement et finale
const roster = names.map(([n, s], i) => ({ id: "p" + (i + 1), name: n, sex: s, active: true }));
const mixed = L.drawPairs(roster, true, mulberry(5));
const sexOfId = id => roster.find(p => p.id === id).sex;
ok(mixed.pairs.length === 7 && mixed.left.length === 1 && mixed.pairs.every(p => sexOfId(p[0]) !== sexOfId(p[1])), "paires mixtes : 7 paires homme-femme, 1 joueur sans équipe");
const tf5 = L.teamFormat(5, 0), tf7 = L.teamFormat(7, 2);
ok(tf5.m === 2 && tf5.rest === 1 && tf7.m === 2 && tf7.rest === 3, "teamFormat");
function fixedSim(nTeams, nRounds, courts, seed) {
  const r = mulberry(seed), s = L.emptyState();
  s.settings.teamMode = "fixed";
  s.settings.courts = courts;
  names.slice(0, nTeams * 2).forEach(([n, sx]) => s.players.push({ id: "p" + s.nextId++, name: n, sex: sx, active: true }));
  s.teams = L.drawPairs(s.players, false, r).pairs.map((p, i) => ({ id: "t" + (i + 1), p }));
  for (let k = 1; k <= nRounds; k++) {
    const rd = L.generateRound(s, r);
    const ids = rd.matches.flatMap(m => m.a.concat(m.b)).concat(rd.rest);
    ok(new Set(ids).size === ids.length && ids.length === nTeams * 2, `équipes fixes : tout le monde placé une fois, manche ${k}`);
    ok(rd.matches.every(m => m.ta && m.tb && m.ta !== m.tb), `équipes fixes : matchs entre deux équipes, manche ${k}`);
    rd.matches.forEach(m => playScore(m, r));
    s.rounds.push(rd);
  }
  const meet = new Map(), rest = new Map(s.teams.map(t => [t.id, 0]));
  s.rounds.forEach(rd => {
    (rd.rt || []).forEach(t => rest.set(t, rest.get(t) + 1));
    rd.matches.forEach(m => { const k = [m.ta, m.tb].sort().join("|"); meet.set(k, (meet.get(k) || 0) + 1); });
  });
  return { s, meet, rest: [...rest.values()] };
}
const six = fixedSim(6, 5, 0, 11);
ok(six.meet.size === 15 && [...six.meet.values()].every(c => c === 1) && six.rest.every(c => c === 0), "6 équipes : toutes se rencontrent une fois en 5 manches");
const five = fixedSim(5, 5, 0, 12);
ok(five.meet.size === 10 && [...five.meet.values()].every(c => c === 1) && five.rest.every(c => c === 1), "5 équipes : toutes se rencontrent une fois, un repos chacune");
const seven = fixedSim(7, 7, 2, 13);
ok(Math.max(...seven.rest) - Math.min(...seven.rest) <= 1 && seven.s.rounds.every(rd => rd.matches.length === 2), "7 équipes sur 2 terrains : repos équilibrés");
console.log(`Équipes fixes : 6 équipes, 5 manches, ${six.meet.size} rencontres différentes ; 5 équipes, repos ${five.rest.join(" ")} ; 7 équipes sur 2 terrains, repos ${seven.rest.join(" ")}`);
const trows = L.computeTeamStandings(six.s);
ok(trows.length === 6 && trows.every((x, i) => i === 0 || trows[i - 1].Pts >= x.Pts) && trows.every(x => x.J === 5), "classement par équipes");
const tfin = L.buildFinals(six.s);
ok(tfin.T && !tfin.H && !tfin.F && tfin.T.ta === trows[0].id && tfin.T.tb === trows[1].id, "finale : 1re équipe contre 2e");
console.log("Finale par équipes :", trows[0].name, "contre", trows[1].name);
// Finales en équipes fixes : demi-finales, finale créée d'après les vainqueurs, matchs de classement
const nine = fixedSim(7, 4, 0, 21), nrows = L.computeTeamStandings(nine.s), nid = i => nrows[i].id;
const withF = (tf, pm) => Object.assign({}, nine.s, { settings: Object.assign({}, nine.s.settings, { teamFinal: tf, placeMatches: pm }) });
const fd = L.buildFinals(withF("finale", false));
ok(fd.T && fd.T.ta === nid(0) && !fd.S1 && !fd.P && L.finalKeys(fd).join() === "T", "finale directe seule");
const fdp = L.buildFinals(withF("finale", true));
ok(fdp.P.ta === nid(2) && fdp.P.tb === nid(3) && fdp.C1.ta === nid(4) && fdp.C1.tb === nid(5) && fdp.C1.seedA[0] === 5 && !fdp.C2, "finale directe + classement (7 équipes) : 3e-4e, 5e-6e, la 7e sans match");
const fpl = L.buildFinals(withF("places", false));
ok(fpl.T.ta === nid(0) && fpl.T.tb === nid(1) && fpl.P.ta === nid(2) && fpl.P.tb === nid(3) && fpl.C1.ta === nid(4) && fpl.C1.tb === nid(5) && !fpl.S1, "tous les matchs par places : 1-2, 3-4, 5-6");
ok(L.normalizeState({ settings: { teamFinal: "places" } }).settings.teamFinal === "places" && L.normalizeState({ settings: { teamFinal: "x" } }).settings.teamFinal === "finale", "réglage teamFinal");
const fsd = L.buildFinals(withF("demi", true));
ok(!fsd.T && fsd.S1.ta === nid(0) && fsd.S1.tb === nid(3) && fsd.S1.seedB[0] === 4 && fsd.S2.ta === nid(1) && fsd.S2.tb === nid(2) && fsd.C1.ta === nid(4) && !fsd.C2 && !fsd.P, "demi-finales : 1re-4e, 2e-3e, classement à partir de la 5e");
ok(L.buildFinals(withF("demi", false)).C1 === undefined, "demi-finales sans classement");
const few3 = fixedSim(3, 3, 0, 5);
ok(L.buildFinals(Object.assign({}, few3.s, { settings: Object.assign({}, few3.s.settings, { teamFinal: "demi" }) })).T, "moins de 4 équipes : finale directe");
const FS = Object.assign({ place: true }, JSON.parse(JSON.stringify(fsd)));
ok(!L.syncSemis(FS, S2) && !FS.T, "pas de finale tant que les demies ne sont pas jouées");
FS.S1.sets = [[21, 10], [21, 12], [null, null]];
FS.S2.sets = [[15, 21], [21, 19], [18, 21]];
ok(L.syncSemis(FS, S2) && FS.T.ta === nid(0) && FS.T.tb === nid(2) && FS.T.seedB[0] === 3 && FS.P.ta === nid(1) && FS.P.tb === nid(3), "finale entre les vainqueurs, 3e place entre les perdants");
FS.S1.sets = [[10, 21], [12, 21], [null, null]];
ok(L.syncSemis(FS, S2) && FS.T.ta === nid(2) && FS.T.tb === nid(3), "demie corrigée : la finale sans score suit");
FS.T.sets = [[21, 5], [null, null], [null, null]];
FS.S1.sets = [[21, 10], [21, 12], [null, null]];
L.syncSemis(FS, S2);
ok(FS.T.tb === nid(3) && L.semiStale(FS, S2, "T") && !L.semiStale(FS, S2, "P"), "finale déjà commencée : gardée et signalée");
const backFS = L.normalizeState(Object.assign({}, nine.s, { finals: Object.assign({ date: "2026-12-05", afterRound: 4 }, FS) }));
ok(backFS.finals.S1 && backFS.finals.S2 && backFS.finals.T && backFS.finals.P && backFS.finals.C1 && backFS.finals.place && backFS.finals.C1.seedA[0] === 5 && backFS.finals.S1.seedB[0] === 4, "finales par équipes relues");
ok(L.normalizeState(Object.assign({}, nine.s, { finals: { S1: fsd.S1, S2: fsd.S2, date: "x" } })).finals.S2.tb === nid(2), "demi-finales seules relues");
// Classement final : places décidées par la finale, la 3e place et les matchs de classement
const win = (m, k) => { m.sets = k === "a" ? [[21, 10], [21, 10], [null, null]] : [[10, 21], [10, 21], [null, null]]; };
const stP = Object.assign({}, withF("demi", true), { finals: Object.assign({ place: true }, JSON.parse(JSON.stringify(fsd))) });
let pl0 = L.teamFinalPlaces(stP, S2);
ok(pl0.length === 7 && pl0.every(x => x.place === x.seed) && !pl0[0].sure && pl0[6].sure, "classement final : avant les finales, les places du classement");
win(stP.finals.S1, "b"); win(stP.finals.S2, "a"); L.syncSemis(stP.finals, S2);
win(stP.finals.T, "b"); win(stP.finals.P, "a"); win(stP.finals.C1, "b");
pl0 = L.teamFinalPlaces(stP, S2);
const placeOf = id => pl0.find(x => x.id === id).place;
ok(placeOf(nid(3)) === 1 && placeOf(nid(1)) === 2 && placeOf(nid(0)) === 3 && placeOf(nid(2)) === 4 && placeOf(nid(5)) === 5 && placeOf(nid(4)) === 6 && placeOf(nid(6)) === 7 && pl0.slice(0, 6).every(x => x.sure), "classement final : finale, 3e place et match pour la 5e place");
const stQ = Object.assign({}, withF("demi", false), { finals: JSON.parse(JSON.stringify(L.buildFinals(withF("demi", false)))) });
win(stQ.finals.S1, "a"); win(stQ.finals.S2, "a"); L.syncSemis(stQ.finals, S2); win(stQ.finals.T, "a");
const plQ = L.teamFinalPlaces(stQ, S2);
ok(plQ[0].id === nid(0) && plQ[1].id === nid(1) && plQ[2].place === 3 && plQ[3].place === 3 && plQ[2].tie && plQ[3].tie, "classement final : sans 3e place, perdants des demies 3es ex aequo");
console.log("Finales par équipes : finale directe, demi-finales, 3e place et matchs de classement.");
const backT = L.normalizeState(JSON.parse(JSON.stringify(six.s)));
ok(backT.teams.length === 6 && backT.settings.teamMode === "fixed" && backT.rounds[0].matches[0].ta === six.s.rounds[0].matches[0].ta && L.activeTeams(backT).length === 6, "normalizeState garde les équipes");

// 3) Tournoi d'exemple : 15 joueurs, manches 1 et 2 jouées, manche 3 à moitié saisie
const exRnd = mulberry(2026);
let ex = L.emptyState();
names.forEach(([n, s]) => ex.players.push({ id: "p" + ex.nextId++, name: n, sex: s, active: true }));
for (let k = 1; k <= 3; k++) {
  const r = L.generateRound(ex, exRnd);
  r.matches.forEach((m, i) => { if (k < 3 || i < 2) playScore(m, exRnd); });
  ex.rounds.push(r);
}
ex.exemple = true;
ex.updatedAt = Date.now();
ex = L.normalizeState(ex);
if (outPath) fs.writeFileSync(outPath, JSON.stringify(ex));
console.log(`Exemple : ${ex.players.length} joueurs, ${ex.rounds.length} manches, manche 3 = ${ex.rounds[2].matches.map(m => (m.a.length === 1 ? "simple" : "double") + (m.sa == null ? " à saisir" : ` ${m.sa}-${m.sb}`)).join(", ")} ; repos : ${ex.rounds.map(r => r.rest.map(id => ex.players.find(p => p.id === id).name).join("/") || "-").join(", ")} ; ${Buffer.byteLength(JSON.stringify(ex))} octets`);

// Formule « fixes + tirage » : des paires fixes, les autres joueurs retirés au sort, tous dans les mêmes manches
const fmtStr = f => `${f.d}D+${f.s}S/${f.rest}R`;
ok(fmtStr(L.hybridFormat(7, 0, 0, true)) === "3D+0S/2R", "7 paires fixes, personne au tirage : pas de simple, une paire au repos");
ok(fmtStr(L.hybridFormat(2, 10, 0, true)) === "3D+1S/0R", "2 paires fixes et 10 au tirage : le simple se joue entre joueurs du tirage");
const tiny = L.hybridFormat(1, 1, 0, true);
ok(tiny.d + tiny.s === 0, "1 paire fixe et 1 joueur au tirage : rien à jouer");
function hybridSim(nH, nF, pairs, nRounds, courts, seed) {
  const r = mulberry(seed), s = L.emptyState();
  s.settings.teamMode = "hybrid";
  s.settings.courts = courts;
  names.filter(x => x[1] === "H").slice(0, nH).concat(names.filter(x => x[1] === "F").slice(0, nF))
    .forEach(([n, sx]) => s.players.push({ id: "p" + s.nextId++, name: n, sex: sx, active: true }));
  const hs = s.players.filter(p => p.sex === "H"), fs = s.players.filter(p => p.sex === "F");
  for (let i = 0; i < pairs; i++) s.teams.push({ id: "t" + (i + 1), p: [hs[i].id, fs[i].id] });
  const teamOf = new Map();
  s.teams.forEach(t => t.p.forEach(id => teamOf.set(id, t.id)));
  const drawn = new Map(), played = new Map();
  for (let k = 1; k <= nRounds; k++) {
    const rd = L.generateRound(s, r);
    const ids = rd.matches.flatMap(m => m.a.concat(m.b)).concat(rd.rest);
    ok(new Set(ids).size === ids.length && ids.length === s.players.length, `fixes + tirage : tout le monde placé une fois, manche ${k}`);
    rd.matches.forEach(m => {
      ok(m.a.length === 2 || (!teamOf.has(m.a[0]) && !teamOf.has(m.b[0])), `fixes + tirage : pas de simple pour une paire fixe, manche ${k}`);
      ["a", "b"].forEach(side => {
        const ps = m[side], tag = m["t" + side];
        ok(tag ? ps.every(id => teamOf.get(id) === tag) : ps.every(id => !teamOf.has(id)), `fixes + tirage : paire fixe ensemble et nommée, manche ${k}`);
        if (ps.length === 2 && !tag) { const key = ps.slice().sort().join("|"); drawn.set(key, (drawn.get(key) || 0) + 1); }
      });
      m.a.concat(m.b).forEach(id => played.set(id, (played.get(id) || 0) + 1));
      playScore(m, r);
    });
    s.teams.forEach(t => ok(rd.rest.includes(t.p[0]) === rd.rest.includes(t.p[1]), `fixes + tirage : paire fixe au repos au complet, manche ${k}`));
    s.rounds.push(rd);
  }
  const pv = s.players.map(p => played.get(p.id) || 0);
  return { s, spread: Math.max(...pv) - Math.min(...pv), repeats: [...drawn.values()].filter(c => c > 1).length, drawnPairs: drawn.size };
}
const hy1 = hybridSim(8, 7, 3, 9, 0, 21);
ok(hy1.spread <= 1 && hy1.repeats === 0, "15 joueurs dont 3 paires fixes : matchs équilibrés, pas de paire du tirage répétée");
const hy2 = hybridSim(8, 8, 3, 10, 3, 22);
ok(hy2.spread <= 1, "16 joueurs dont 3 paires fixes sur 3 terrains : repos équilibrés");
const hy3 = hybridSim(7, 7, 7, 7, 0, 23);
ok(hy3.spread === 0 && hy3.drawnPairs === 0, "tout le monde en paires fixes : une paire au repos à tour de rôle");
console.log(`Fixes + tirage : 15 joueurs dont 3 paires fixes, 9 manches, écart de matchs ${hy1.spread}, ${hy1.drawnPairs} paires du tirage dont ${hy1.repeats} répétées ; 16 joueurs sur 3 terrains, écart ${hy2.spread}`);
let tinyErr = "";
try {
  const t2 = L.emptyState();
  t2.settings.teamMode = "hybrid";
  t2.players = [{ id: "p1", name: "A", sex: "H", active: true }, { id: "p2", name: "B", sex: "F", active: true }, { id: "p3", name: "C", sex: "H", active: true }];
  t2.teams = [{ id: "t1", p: ["p1", "p2"] }];
  L.generateRound(t2, mulberry(1));
} catch (e) { tinyErr = e.message; }
ok(/paire fixe ne joue pas de simple/.test(tinyErr), "fixes + tirage : message clair quand il n'y a rien à jouer");
const backH = L.normalizeState(JSON.parse(JSON.stringify(hy1.s)));
ok(backH.settings.teamMode === "hybrid" && backH.teams.length === 3, "normalizeState garde la formule et les paires fixes");
ok(backH.rounds.every((rd, i) => rd.matches.every((m, j) => m.ta === hy1.s.rounds[i].matches[j].ta && m.tb === hy1.s.rounds[i].matches[j].tb)), "normalizeState garde les paires fixes d'un seul côté du filet");
const fh = L.buildFinals(hy1.s);
ok(fh.H && fh.F && !fh.T, "fixes + tirage : finales individuelles, comme en mêlée");

// 4) Appli autonome : enveloppe autour de la source de l'artefact, manifeste, service worker, icônes
const dir = path.dirname(path.resolve(htmlPath));
if (fs.existsSync(path.join(dir, "manifest.webmanifest"))) {
  const b = html.indexOf("<!-- ===== Début de la source de l'artefact"), e = html.indexOf("<!-- ===== Fin de la source de l'artefact");
  ok(b > 0 && e > b, "marqueurs de la source de l'artefact");
  const src = html.slice(b, e);
  ok(src.includes("/* LOGIC-START */") && !/serviceWorker|manifest\.webmanifest/.test(src), "rien de l'appli autonome dans la source de l'artefact");
  ok(html.slice(0, b).includes('<link rel="manifest" href="manifest.webmanifest">') && html.slice(e).includes('serviceWorker.register("sw.js")'), "l'enveloppe déclare le manifeste et le service worker");
  const man = JSON.parse(fs.readFileSync(path.join(dir, "manifest.webmanifest"), "utf8"));
  ok(man.name && man.short_name && man.start_url && man.display === "standalone", "manifeste : nom, adresse de départ, affichage");
  const pngSizes = new Set();
  man.icons.forEach(i => {
    const file = path.join(dir, i.src);
    ok(fs.existsSync(file), "icône du manifeste absente : " + i.src);
    if (i.type !== "image/png" || !fs.existsSync(file)) return;
    const png = fs.readFileSync(file), size = png.readUInt32BE(16) + "x" + png.readUInt32BE(20);
    ok(i.sizes === size, `${i.src} fait ${size}, le manifeste annonce ${i.sizes}`);
    pngSizes.add(size);
  });
  ok(pngSizes.has("192x192") && pngSizes.has("512x512"), "icônes PNG 192 et 512, nécessaires à l'installation");
  const sw = fs.readFileSync(path.join(dir, "sw.js"), "utf8");
  new vm.Script(sw, { filename: "sw.js" });
  const shell = JSON.parse(sw.match(/const SHELL = (\[[\s\S]*?\]);/)[1]);
  shell.forEach(u => ok(u === "./" || fs.existsSync(path.join(dir, u)), "fichier à garder hors ligne absent : " + u));
  man.icons.forEach(i => ok(shell.includes(i.src), "icône non gardée hors ligne : " + i.src));
  console.log(`Appli autonome : manifeste « ${man.name} », ${man.icons.length} icônes, ${shell.length} fichiers gardés hors ligne.`);
  // Mise à jour forcée : script de l'enveloppe, qui reconnaît la page par le marqueur de fin et compare l'empreinte des scripts et styles
  const after = html.slice(e), maj = (after.match(/<script>\s*\/\* Mise à jour forcée[\s\S]*?<\/script>/) || [""])[0];
  ok(maj && maj.includes('querySelectorAll("script:not([src]), body style")') && maj.includes('"Fin de la source de l"'), "l'enveloppe contient la mise à jour forcée");
  if (maj) new vm.Script(maj.replace(/^<script>|<\/script>$/g, ""), { filename: "mise-a-jour" });
  ok(!/smash-maj|smashVersion/.test(src), "la mise à jour forcée reste hors de la source de l'artefact");
  ok(/pathname\.includes\("\/api\/"\)\) return;/.test(sw), "le service worker laisse passer le service de synchro");
  new vm.Script(fs.readFileSync(path.join(dir, "sync.js"), "utf8"), { filename: "sync.js" });
  ok(html.indexOf('<script src="sync.js"></script>') < html.indexOf("<script>\n(function"), "sync.js se charge avant le script de l'appli");
}

// 5) Service de synchro (functions/api/tournoi.js), avec SQLite en mémoire à la place de D1
async function apiTests() {
  const file = path.join(path.dirname(path.resolve(htmlPath)), "functions", "api", "tournoi.js");
  if (!fs.existsSync(file)) return;
  let DatabaseSync;
  try { process.removeAllListeners("warning"); ({ DatabaseSync } = require("node:sqlite")); }
  catch (e) { console.log("Service de synchro : non testé (node:sqlite absent de cette version de Node)."); return; }
  const sqlite = new DatabaseSync(":memory:");
  const DB = { prepare(sql) { const st = sqlite.prepare(sql); let args = []; const q = { bind(...a) { args = a; return q; }, async first() { return st.get(...args) || null; }, async run() { st.run(...args); return {}; } }; return q; } };
  const { onRequest } = await import("data:text/javascript;charset=utf-8," + encodeURIComponent(fs.readFileSync(file, "utf8")));
  const CODE = "K7QX-M2PA-9TRD";
  const send = async (method, body, opts) => {
    const o = opts || {};
    const headers = { "Content-Type": "application/json", Origin: o.origin || "https://smash-badminton.pages.dev" };
    if (o.code !== null) headers.Authorization = "Bearer " + (o.code || CODE);
    const r = await onRequest({ request: new Request("https://smash-badminton.pages.dev/api/tournoi", { method, headers, body: body == null ? undefined : (typeof body === "string" ? body : JSON.stringify(body)) }), env: o.env || { DB } });
    let data = null;
    try { data = await r.json(); } catch (e) { data = null; }
    return { status: r.status, data, acao: r.headers.get("Access-Control-Allow-Origin") };
  };
  const pre = await onRequest({ request: new Request("https://smash-badminton.pages.dev/api/tournoi", { method: "OPTIONS", headers: { Origin: "https://dragmo74.github.io" } }), env: { DB } });
  ok(pre.status === 204 && pre.headers.get("Access-Control-Allow-Origin") === "https://dragmo74.github.io" && /Authorization/.test(pre.headers.get("Access-Control-Allow-Headers")), "synchro : GitHub Pages autorisé à appeler le service");
  ok((await send("POST", { action: "lire" }, { origin: "https://exemple.com" })).acao === null, "synchro : autres sites refusés");
  ok((await send("POST", { action: "lire" }, { code: null })).status === 401 && (await send("POST", { action: "lire" }, { code: "ABC" })).status === 401, "synchro : code absent ou mal formé refusé");
  ok((await send("POST", { action: "lire" })).status === 404, "synchro : code inconnu");
  const w1 = await send("PUT", { data: { players: [{ id: "p1", name: "Léa" }], updatedAt: 5 } });
  const w2 = await send("PUT", { data: { players: [{ id: "p1", name: "Léa" }, { id: "p2", name: "Hugo" }], updatedAt: 6 } });
  ok(w1.status === 200 && w1.data.rev === 1 && w2.data.rev === 2, "synchro : écritures numérotées");
  const r1 = await send("POST", { action: "lire" }, { code: "k7qx m2pa 9trd" });
  ok(r1.status === 200 && r1.data.rev === 2 && r1.data.data.players.length === 2 && r1.data.data.updatedAt === 6, "synchro : relecture, code tapé en minuscules avec espaces");
  ok((await send("POST", { action: "lire", rev: 2 })).data.inchange === true, "synchro : rien de neuf depuis la révision 2");
  ok((await send("POST", { action: "lire" }, { code: "K7QX-M2PA-9TRE" })).status === 404, "synchro : un autre code ne voit pas ce tournoi");
  ok((await send("PUT", "{ pas du json")).status === 400 && (await send("PUT", { data: [] })).status === 400, "synchro : requête illisible refusée");
  ok((await send("PUT", { data: { x: "a".repeat(600 * 1024) } })).status === 413, "synchro : tournoi trop gros refusé");
  ok((await send("POST", { action: "lire" }, { env: {} })).status === 503, "synchro : base non reliée signalée");
  const stored = sqlite.prepare("SELECT id FROM tournois").all();
  ok(stored.length === 1 && /^[0-9a-f]{64}$/.test(stored[0].id) && !JSON.stringify(stored).includes("K7QX"), "synchro : le code n'est pas stocké en clair");
  console.log("Service de synchro : création, relecture, révisions, codes refusés, CORS, taille, base absente.");
}

apiTests().catch(e => { fails++; console.log("ÉCHEC : service de synchro : " + (e && e.message)); }).then(() => {
  console.log(fails ? `${fails} échec(s)` : "Tous les contrôles passent.");
  process.exit(fails ? 1 : 0);
});
