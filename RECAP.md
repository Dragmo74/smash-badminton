# Smash Badminton : récap pour Claude Code

> Lis ce récap puis `index.html` avant de modifier quoi que ce soit.
>
> Mis à jour le 5 décembre 2026 : mise à jour forcée de l'appli autonome (voir « Hors ligne »), matchs en 2 sets gagnants (voir « Ce que l'appli ajoute à la macro »), composition d'une manche à la main (voir « Matchs ») et, en équipes fixes, demi-finales et matchs de classement (voir « Finales »). Cet ajout touche la source de l'artefact : la version claude.ai n'a pas été republiée et ne l'a pas encore.
>
> Avant cela, le 29 novembre 2026. Ce dossier repart de la version publiée sur claude.ai le 5 novembre (« Smash », avec les équipes fixes), plus récente que l'archive `melee-badminton.zip`. Il y ajoute l'appli autonome installable (11 novembre), la formule « Fixes + tirage » (22 novembre) et la synchro entre appareils de l'appli autonome (29 novembre). L'artefact claude.ai a été republié le 29 novembre (version 8) avec la grande finale, puis le même jour (version 9) avec sa vignette : la source entre les marqueurs de `index.html` est de nouveau identique à la version publiée. Elle contient trois petits ajouts pour la synchro de l'appli autonome (voir « Synchro de l'appli autonome »), sans effet sur claude.ai.

## En bref

Appli web d'une seule page pour organiser un tournoi de badminton, à la mêlée (les équipes sont retirées au sort à chaque manche), en équipes fixes (les paires restent les mêmes toute la soirée) ou en « fixes + tirage » (des paires fixes et des joueurs retirés au sort, dans les mêmes manches). Elle tire les matchs, contrôle les scores, calcule les classements et crée les finales. Elle remplace une macro VBA Excel, et elle est pensée pour le téléphone, au bord du terrain.

Elle existe sous deux formes, à partir du même code :

- **Artefact claude.ai** (privé) : https://claude.ai/artifact/PCt7sBBY6uxEA6rWe5NV9E. Sauvegarde en ligne et synchro entre appareils.
- **Appli autonome** : ce dossier, en ligne à deux adresses depuis le 11 novembre 2026, https://smash-badminton.pages.dev/ (Cloudflare Pages) et https://dragmo74.github.io/smash-badminton/ (GitHub Pages). Elle s'installe sur l'écran d'accueil du téléphone et marche hors ligne. Le tournoi est enregistré sur l'appareil, et peut être synchronisé entre plusieurs appareils avec un code (depuis le 29 novembre 2026).

Un seul fichier HTML, avec le CSS et le JavaScript (sans framework) intégrés. Pas de dépendance, pas de build. Seules ressources externes : deux polices Google Fonts. Interface en français, à garder en français.

## Contenu du dossier

| Fichier | Rôle |
|---|---|
| `index.html` | L'appli. Ce qui se trouve entre les commentaires « Début / Fin de la source de l'artefact » est exactement ce qui est publié sur claude.ai (comparé le 29 novembre 2026, après la republication de la version 8 : identique à la version en ligne). L'enveloppe autour ne sert qu'à l'appli autonome : le head (manifeste, icônes, couleur de la barre du téléphone, mini-reset CSS que claude.ai ajoute lui-même) et, après la source, l'enregistrement du service worker et la mise à jour forcée. Le `<title>`, les `<link>` et le `<style>` de l'appli sont dans le body : c'est le format des artefacts, et les navigateurs les appliquent normalement. |
| `manifest.webmanifest` | Nom, couleurs et icônes de l'appli installée. |
| `sw.js` | Service worker : garde la page, les icônes et les polices pour l'usage hors ligne. Ne touche jamais au service de synchro. |
| `sync.js` | Synchro entre appareils de l'appli autonome : le client du service, et le bloc « Synchroniser » des réglages. Chargé avant le script de l'appli. |
| `functions/api/tournoi.js` | Le service de synchro : une fonction Cloudflare Pages, avec la base D1 `smash-badminton` liée sous le nom `DB`. |
| `icons/` | Icônes : PNG 192 et 512, PNG 512 plein cadre (« maskable », pour Android), PNG 180 (iPhone), SVG. |
| `outils/icones.js` | Redessine les icônes, sans dépendance : `node outils/icones.js`. |
| `serveur.js` | Petit serveur local, sans dépendance : `node serveur.js`, puis http://localhost:4173. Il fait aussi tourner le service de synchro, avec une base SQLite en mémoire (Node 22 ou plus). |
| `package.json` | Raccourcis `npm start`, `npm test` et `npm run icones`. Aucune dépendance. |
| `tests/check.js` | Vérifications Node : syntaxe du script, tirage, contrôle des scores, classement, finales, équipes fixes, simulations, fichiers de l'appli autonome. |
| `data/exemple.json` | Un état complet d'exemple (15 joueurs, 3 manches, la 3e à moitié saisie), au format actuel. |
| `.gitignore` | Liste blanche : seuls les fichiers de l'appli vont dans le dépôt public (voir « Appli autonome »). |
| `.nojekyll` | Fichier vide : GitHub Pages sert les fichiers tels quels, sans passer par Jekyll. |
| `thumb.png` | Vignette 1200 × 630 de l'artefact claude.ai (déclarée par `<link rel="artifact-thumbnail">` à côté du titre), dessinée le 29 novembre 2026 : logo, nom, les trois formules, un terrain avec un score. Aucune donnée de joueur. |
| `thumb.jpg` | La même vignette en JPEG (68 Ko), pour l'aperçu des liens de l'appli autonome (WhatsApp, Messenger…) : balises Open Graph dans l'en-tête de `index.html`, hors de la source de l'artefact. Les deux sites pointent vers https://smash-badminton.pages.dev/thumb.jpg. Ajouté le 2 décembre 2026. |
| `README.md` | Présentation du dépôt public, avec les deux adresses. |

## Les règles, reprises de la macro Excel

La macro (module VBA, feuilles JOUEURS, MATCHS, CLASSEMENT, FINALES, PARAMS) n'est pas jointe. Toutes ses règles sont reprises :

- Joueurs : prénom, sexe H/F, présent OUI/NON.
- Manches tirées au sort avec rotation optimisée, sans obligation de mixité.
- Doubles en priorité, un simple quand le nombre ne tombe pas juste, repos à tour de rôle.
- Impossible de lancer la manche suivante tant qu'un score manque ou est invalide.
- Victoire 3 points, défaite 0, égalité refusée.
- Classements général, hommes et femmes. Départage : points, puis différence de points (goal-average), puis points marqués, puis prénom.
- Finales directes en double : 1er + 4e contre 2e + 3e, chez les hommes et chez les femmes. La dernière version de la macro avait supprimé les demi-finales.
- Paramètres de la feuille PARAMS : 3 et 0 points, 4000 tentatives de rotation, égalité NON, poids partenaire 250, poids adversaire 35.

Boutons de la macro et équivalents dans l'appli :

| Macro | Appli |
|---|---|
| LANCER TOURNOI | « Lancer le tournoi » |
| MANCHE SUIVANTE | « Lancer la manche N » |
| ACTUALISER CLASSEMENT | automatique |
| CRÉER FINALES | « Créer les finales » |
| AVANCER FINALES | supprimé (un seul match par finale) |
| EFFACER RÉSULTATS | « Nouveau tournoi » (garde les joueurs) |

Ce que l'appli ajoute à la macro :

- **Équipes fixes.** Une deuxième formule : les paires sont tirées au sort une fois (mixtes si on le demande) ou composées à la main, et chaque manche oppose des équipes qui ne se sont pas encore rencontrées.
- **Fixes + tirage.** Une troisième formule, demandée le 22 novembre 2026 : certains joueurs forment des paires fixes (par exemple des couples, ou des paires mixtes tirées au sort), les autres sont retirés au sort à chaque manche, et tout le monde joue dans les mêmes manches. Une paire fixe joue toujours ensemble, se repose au complet et ne joue jamais de simple ; le simple se joue entre joueurs du tirage. Le classement est individuel et les finales sont celles de la mêlée.
- **2 sets gagnants** (ajouté le 5 décembre 2026, réglage par défaut). Chaque match se saisit set par set ; le 3e set n'apparaît qu'à un set partout. Chaque set passe le contrôle des scores ; un set impossible, un set manquant ou un 3e set saisi après un 2–0 bloque la manche. Le vainqueur est celui qui gagne 2 sets, même s'il a marqué moins de points ; les points de tous les sets comptent dans la différence et les points marqués. Pas de match nul en sets (le réglage « Autoriser l'égalité » ne vaut que pour les matchs en un set). Le classement affiche les sets gagnés et perdus (colonne « Sets », détail d'une ligne, texte copié), à titre d'information : ils ne comptent pas dans le rang (ajouté le 5 décembre 2026, à la demande). Un match en un set compte pour un set, un nul pour aucun. Le réglage « Un set » revient à l'ancien fonctionnement. Un match déjà commencé garde son format quand on change le réglage : un tournoi en cours mélange alors les deux sans problème.
- **Contrôle des scores.** Un set se joue en 21, 15 ou 11 points, avec 2 points d'écart et un plafond (30, 21 ou 15). Un score impossible, par exemple 21–20, est signalé avec sa raison et bloque la manche. Le format « libre » accepte tout score qui a un vainqueur.
- **Formats de finale en mêlée.** Hommes et femmes (les deux finales de la macro) ; hommes, femmes, puis grande finale (ajouté le 29 novembre 2026, voir plus bas) ; double mixte (1er homme + 2e femme contre 2e homme + 1re femme) ; classement mixte (1er + 4e contre 2e + 3e, hommes et femmes confondus).
- **Grande finale.** Avec le format « Hommes, femmes, puis grande finale », une fois la finale hommes et la finale femmes jouées, l'onglet Finales propose de réunir leurs vainqueurs, au choix : mixte équilibré (le mieux classé des deux hommes avec la moins bien classée des deux femmes, contre l'autre paire, d'après les têtes de série des finales), mixte tiré au sort, ou hommes contre femmes. Si les deux finales se sont jouées en simple, seule « hommes contre femmes » est possible (un simple). Le vainqueur entre au palmarès. Si un score de finale est corrigé après coup, la grande finale est signalée et peut être refaite. En équipes fixes : la 1re équipe contre la 2e.
- **Finales en équipes fixes** (ajouté le 5 décembre 2026). Trois formats : « Finale directe » (1re contre 2e), « Demi-finales » (1re contre 4e, 2e contre 3e ; la finale se crée toute seule entre les vainqueurs) ou « Tous les matchs par places » (1re contre 2e, 3e contre 4e, 5e contre 6e… : la finale directe avec les matchs de classement, sans interrupteur à activer). Option « Matchs de classement » : le match pour la 3e place (3e contre 4e, ou les perdants des demies), puis 5e contre 6e, 7e contre 8e… ; avec un nombre impair d'équipes, la dernière ne joue pas. Moins de 4 équipes classées : finale directe. Si un score de demie est corrigé, la finale et la 3e place suivent tant qu'elles n'ont pas de score ; sinon elles sont signalées, avec « Refaire ce match ». Le classement surligne les 4 qualifiées en demi-finales. La mêlée et « fixes + tirage » gardent leurs formats.
- **Podium et classement final** (équipes fixes, ajouté le 5 décembre 2026). Dès que la finale a un vainqueur, un podium en 3D (2e, 1re, 3e) et, dessous, la « Suite du classement » (les équipes qui ne sont pas sur le podium, à leur place finale) s'affichent en haut de l'onglet Finales et de l'onglet Classement, et s'ajoutent au texte copié des résultats. La finale décide des places 1 et 2, le match pour la 3e place des places 3 et 4 (sans lui, les perdants des demies sont 3es ex aequo), chaque match de classement de ses deux places ; une place encore à jouer est marquée « à jouer » (une 3e place encore à jouer laisse ses équipes dans la liste). Le podium est sur une scène sombre, dans les deux thèmes : projecteurs, titre entre deux filets dorés, marches en or, argent et bronze (CSS 3D : face avant, dessus, côtés), médaille à ruban au-dessus de chaque place occupée, couronne pour les vainqueurs. Animations, sauf si l'appareil demande moins d'animations : les marches montent, les noms apparaissent, un reflet passe sur le métal (trois fois sur l'or), la médaille d'or se balance, les faisceaux bougent, des confettis tombent deux fois (18 morceaux placés et colorés en CSS, sans attribut `style`). Le texte copié des résultats garde le classement final complet. Pas de podium en mêlée ni en « fixes + tirage ».

## Ce que fait l'appli

Quatre onglets (cinq en équipes fixes et en « fixes + tirage ») et une fenêtre de réglages.

**Joueurs.** Ajout un par un avec bascule H/F, ou collage d'une liste : un prénom par ligne ou séparés par des virgules, « Léa F » pour préciser le sexe. Les colonnes Prénom / Sexe / Actif copiées depuis l'Excel marchent aussi (l'ID numérique est ignoré). Renommage sur place, changement de sexe, interrupteur « présent ». Un joueur ne peut être supprimé que s'il n'a jamais été tiré ; sinon on le marque absent. Prénoms normalisés (« jean-baptiste » devient « Jean-Baptiste »), doublons refusés. C’est aussi là qu’on choisit la formule, Mêlée, Équipes fixes ou Fixes + tirage, tant que le tournoi n’a pas commencé.

**Équipes** (seulement en équipes fixes). Tirage au sort des paires, avec l'option « Paires mixtes » (un homme et une femme quand c'est possible), ou composition à la main. Toucher deux joueurs les échange ; deux joueurs sans équipe touchés l'un après l'autre forment une équipe. Une fois le tournoi commencé, les équipes n'échangent plus leurs joueurs : on remplace un joueur par un joueur sans équipe.

En « fixes + tirage », le même onglet s'intitule « Paires fixes » : on y forme les paires en touchant deux joueurs au tirage, ou avec « + Paire mixte tirée au sort » (un homme et une femme pris au hasard parmi les joueurs au tirage). « Séparer » renvoie une paire au tirage. Les changements restent possibles en cours de tournoi, échanges compris (le classement est individuel). Si la manche en cours n'a pas encore de score, l'appli propose de refaire son tirage ; sinon, le changement compte à partir de la manche suivante. Une paire dont un joueur est absent ne joue pas : son partenaire passe au tirage pour la manche.

**Matchs.** Chaque match est un terrain de badminton dessiné à l'échelle (SVG, 13,40 × 6,10 m ; en simple, les couloirs de double sont grisés), avec les deux cases de score au milieu, ou en 2 sets gagnants une ligne de deux cases par set (la 3e ligne seulement à un set partout ; le gagnant de chaque set est en jaune). Entrée passe à la case suivante, set suivant compris. Dans la feuille de scores, un match en sets affiche les sets gagnés (2–1) et le détail des sets dessous. Le badge de l'onglet compte les scores manquants. Un score impossible affiche « À vérifier » et sa raison. Les puces du haut ouvrent une manche passée, ou « Tout » : la feuille de tous les scores, finales comprises. Avant de lancer la manche suivante ou les finales, une fenêtre récapitule les scores de la manche à valider. Une manche terminée est verrouillée ; « Corriger un score » la rouvre, « Terminer la correction » la referme. Tant qu'aucun score de la manche n'est saisi, on peut refaire le tirage, annuler la manche, ou la composer à la main (ajouté le 5 décembre 2026, pour reprendre une manche déjà annoncée au gymnase) : « Composer à la main » transforme les prénoms en boutons, et toucher deux joueurs les échange, sur les terrains ou au repos ; « Retirer ce match » met ses joueurs au repos, « Les faire jouer en simple » fait l'inverse avec deux joueurs au repos. Chaque changement peut être annulé. En équipes fixes (ajouté le même jour), on choisit les rencontres : toucher un joueur sélectionne son équipe, toucher une autre équipe les échange (sur les terrains ou au repos), « Retirer ce match » met les deux équipes au repos et « Les faire jouer l'une contre l'autre » fait l'inverse ; une équipe incomplète ne s'échange qu'avec une équipe de même taille. En « fixes + tirage », une paire fixe séparée perd son étiquette pour la manche. On peut aussi et si un joueur arrive ou part, un message propose de refaire le tirage.

**Classement.** Recalculé à chaque score. En mêlée : vues Mixte, Hommes et Femmes ; dans la vue mixte, chaque joueur porte aussi son rang par sexe (H1, F2…). En équipes fixes : classement des équipes. Les puces « Après la manche » montrent le classement tel qu'il était à une manche donnée, avec les places gagnées ou perdues depuis la manche précédente. Les qualifiés pour la finale sont en jaune. Toucher une ligne affiche tous les matchs du joueur ou de l'équipe. Un joueur parti en cours de soirée reste classé avec la mention « parti ».

**Finales.** En mêlée, le format se choisit le jour même, jusqu'à la création des finales. Avant création, un aperçu montre les affiches « si les finales commençaient maintenant ». La création n'est possible que quand tous les scores sont complets et possibles. Saisie sur un terrain avec les têtes de série, puis les vainqueurs s'affichent. Avec 2 ou 3 qualifiés d'un sexe, la finale se joue en simple (1er contre 2e) ; avec moins de 2, pas de finale. Une fois créées, les finales figent le tournoi ; on peut les annuler pour rejouer une manche ou changer de format.

**Partout.** Boutons pour copier le texte d'une manche, de tous les scores, du classement ou des résultats, à coller dans WhatsApp (si le presse-papier est refusé, une fenêtre affiche le texte à sélectionner). Les actions qui effacent proposent « Annuler » pendant quelques secondes. Les confirmations sont intégrées à la page (pas de `confirm()`). Palmarès des 30 derniers tournois. Thème clair ou sombre selon le réglage de l'appareil. Écran maintenu allumé pendant le tournoi (Wake Lock, si le navigateur l'accepte).

**Réglages.** Points pour gagner un set (21, 15, 11 ou libre) ; sets par match (un set, ou 2 sets gagnants) ; points de victoire et de défaite ; égalité autorisée et points du nul ; formule ; nombre de terrains (0 = sans limite ; au-delà, les joueurs ou les équipes en trop se reposent). En mêlée seulement : compléter avec un simple, poids partenaire et adversaire, essais par tirage. Plus « Nouveau tournoi » et « Effacer joueurs et résultats ».

## Organisation du code

Un seul `<script>` (IIFE, `"use strict"`) en deux parties. C'est le premier `<script>` de la page : `tests/check.js` s'appuie là-dessus.

**1. Logique pure**, entre `/* LOGIC-START */` et `/* LOGIC-END */`. Aucun accès au DOM : `tests/check.js` extrait ce bloc et le teste dans Node. Garde les marqueurs.

- `planFormat(n, courts, fill)` renvoie `{ d, s, rest }` : `floor(n / 4)` doubles, un simple si `fill` est vrai et qu'il reste au moins 2 joueurs, le tout plafonné par le nombre de terrains (les doubles d'abord).
- `generateRound(state, rnd)` : en équipes fixes, passe la main à `generateTeamRound`. En mêlée, choisit d'abord les repos (ceux qui ont le plus joué, puis les moins reposés, puis ceux dont le dernier repos est le plus ancien ; un retardataire joue donc en priorité), puis le simple (le joueur qui en a fait le moins, contre l'adversaire le moins rencontré), puis les doubles avec `bestDoubles`.
- `bestDoubles(ids, H, S, rnd)` essaie jusqu'à `tries` découpages aléatoires en groupes de 4 ; chaque groupe prend la meilleure de ses 3 répartitions en équipes. Coût : `partnerWeight × n²` pour un partenaire déjà eu `n` fois (+ `partnerWeight` si c'était à la manche précédente), `opponentWeight × n` pour un adversaire déjà rencontré `n` fois (+ `opponentWeight` si c'était à la manche précédente). Ensuite, recherche locale par échange de joueurs entre groupes. Arrêt dès que le coût tombe à 0.
- `pairHistory(state)` compte les partenaires, les adversaires, les matchs, les simples et les repos.
- Équipes fixes : `drawPairs(players, mixed, rnd)` tire les paires ; `activeTeams(state)` donne les équipes complètes dont les deux joueurs sont présents ; `teamFormat(T, courts)` renvoie `{ m, rest }` ; `generateTeamRound(state, rnd)` met au repos à tour de rôle, puis oppose des équipes qui ne se sont pas rencontrées. Quand toutes les équipes jouent, il propose d'abord les manches d'un tournoi toutes rondes (méthode du cercle) ; sinon `minCostMatching` cherche l'appariement de coût minimal. `teamHistory`, `computeTeamStandings`, `teamFinalSeeds` et `makeTeamFinal` sont les équivalents par équipe.
- Fixes + tirage : `generateRound` passe la main à `generateHybridRound(state, rnd)`. Les paires fixes complètes (`activeTeams`) jouent ensemble, les autres présents sont au tirage. `hybridFormat(T, P, courts, fill)` reprend `planFormat`, mais transforme le simple en repos s'il n'y a pas 2 joueurs au tirage pour le jouer ; `hybridRests(T, P, f)` liste combien de paires peuvent se reposer. Le repos suit les mêmes priorités qu'en mêlée, une paire comptant pour ses deux joueurs. `bestHybridDoubles` compose les doubles avec le coût de `bestDoubles` (`pairCosts`) : chaque côté du filet est une paire fixe ou deux joueurs du tirage, puis recherche locale par échange de paires ou de joueurs entre matchs. Pas de `rt` dans ces manches : les joueurs au repos sont dans `rest`.
- `scoreProblem(a, b, rules)` dit pourquoi un score complet est impossible (chaîne vide s'il est bon). `scoreState(match, rules)` renvoie `empty`, `partial`, `tie`, `bad` ou `done`. `rules` est `{ allowDraw, scoreFormat }` : on passe les réglages. Un score est un entier de 0 à 99.
- Sets : `matchScore(m, rules)` lit un score en entier : `state` (comme `scoreState`), `problem`, `win`, `pa` / `pb` (points marqués, tous sets confondus) et, en sets, `list`, `setWin`, `wa` / `wb`. `scoreState` et `finalWinner` passent par elle ; le classement prend le vainqueur dans `win`, pas en comparant les points. `isSetsMatch(m, rules)` : un match qui a des sets est en sets, un match qui a `sa` / `sb` est en un set, un match sans score suit `rules.setsToWin`. `hasScore(m)` dit si un chiffre est saisi (à utiliser au lieu de tester `sa` / `sb`). `scoreText(m, k, rules)` écrit le score vu du côté `k` (« 2–1 (21–17, 15–21, 23–21) »).
- `computeStandings(state)` renvoie des lignes `{ J, V, D, N, Pts, PM, PE, SG, SP, Rep, diff, rank, srank }` (SG / SP : sets gagnés et perdus, d'après `setsWon`, hors départage) triées par `rankCmp`. Seuls les matchs au score `done` comptent.
- Grande finale (format `grande`) : `buildFinals` crée la finale hommes et la finale femmes comme le format `sexes` ; `grandKinds(finals, rules)` dit quelles formules sont possibles (aucune tant qu'une finale n'a pas de vainqueur), `makeGrandFinal(finals, kind, rules, rnd)` compose la grande finale (`mixte`, `tirage` ou `hf`), `grandStale()` repère une grande finale qui ne réunit plus les vainqueurs.
- Finales en équipes fixes : `buildTeamFinals(state)` crée T (finale directe) ou S1 et S2 (demi-finales), P (3e place) et C1, C2… (5e place, 7e place…) selon `teamFinal` et `placeMatches` ; `seedA` / `seedB` y portent la place au classement. `syncSemis(finals, rules)` crée ou met à jour T et P d'après les demies tant qu'ils n'ont pas de score ; `semiStale` signale ceux qui sont déjà joués. `finalKeys(finals)` liste toutes les finales présentes, à utiliser partout au lieu d'une liste fixe. `teamFinalPlaces(state, rules)` donne le classement final (`place`, `sure`, `tie` pour chaque équipe). Pendant la saisie d'un score de finale, le podium n'est redessiné que si `podiumKey()` change (sinon son animation repartirait à chaque chiffre).
- `buildFinals(state)` renvoie `{ H, F, T, X, G }` selon la formule et le format : `finalSeeds(rows, sex)` et `makeFinal(seeds)` pour H, F et G (avec `generalSeeds`), `makeMixedFinal(h, f)` pour X, `makeTeamFinal` pour T. `finalWinner(final, rules)`.
- Composition à la main : `swapInRound(state, round, x, y)`, `removeRoundMatch(round, i)` et `addRestSingle(round, x, y)` modifient la dernière manche ; en équipes fixes, `swapTeamsInRound(state, round, x, y)` et `addRestTeamMatch(state, round, x, y)` déplacent des équipes entières (`teamRoundPlayers` remet les joueurs et le repos d'après `ta`, `tb` et `rt`), et `removeRoundMatch` met les deux équipes dans `rt`. L'appli ne les appelle que si `canCompose()` (aucun score, pas de finale).
- `normalizeState(raw)` nettoie tout état lu dans la base ou dans le stockage local (ce sont des données partagées, donc non fiables). Tout changement du format passe par là et doit continuer à lire les anciens états. Exemple : un tournoi enregistré avant le contrôle des scores passe en format « libre » si un de ses scores ne tient pas en 21 points.
- `parseRoster(text, defSex)`, `normName(s)` et `sexOf(s)` lisent les listes collées.

**2. Application** : état, sauvegarde, rendu, actions, écouteurs, démarrage.

- Les clics passent par un seul écouteur sur `document`, qui lit l'attribut `data-act`. Les événements `change`, `input`, `keydown` et `submit` sont aussi délégués.
- `render()` réécrit `#main` pour l'onglet courant (`VIEWS[tab]()`) et rétablit le focus. Pendant la saisie d'un score, pas de rendu complet : `patchCard()`, `patchRoundFooter()` et `renderChrome()` mettent à jour juste ce qu'il faut, pour ne pas fermer le clavier du téléphone.
- Les prénoms sont saisis par les utilisateurs : toujours les passer par `esc()` avant de les mettre dans du HTML.
- On masque avec l'attribut `hidden`, pas avec `style.display`.

## Format des données

Un seul objet d'état, enregistré tel quel :

```js
{
  v: 1,
  updatedAt: 1793818747000,  // ms ; toujours croissant : max(Date.now(), précédent + 1)
  exemple: false,            // true = tournoi d'exemple (bandeau + bouton « Commencer mon tournoi »)
  nextId: 16,
  players: [{ id: "p1", name: "Léa", sex: "F", active: true }],
  teams: [{ id: "t1", p: ["p1", "p4"] }],  // équipes fixes : deux joueurs au plus, un joueur dans une seule équipe ; vide en mêlée
  rounds: [{
    n: 1,
    rest: ["p7"],
    rt: ["t3"],              // équipes au repos (équipes fixes seulement)
    matches: [{ court: 1, a: ["p1", "p4"], b: ["p2", "p9"], sa: 21, sb: 17, ta: "t1", tb: "t2" }]
    // sa / sb à null tant que le score n'est pas saisi ; en simple, un seul id par équipe
    // ta / tb : l'équipe de chaque côté ; en équipes fixes les deux, en « fixes + tirage » seulement le côté d'une paire fixe
    // sets : [[21, 15], [18, 21], [null, null]] en 2 sets gagnants (sa et sb restent alors à null) ; absent si aucun set n'est saisi
  }],
  finals: null,  // ou { H, F, T, X, G, Z, grand, place, date: "2026-11-04", afterRound: 6 }, chacune Final ou null
  // équipes fixes en plus : S1, S2 (demi-finales), P (3e place), C1, C2… (matchs de classement) ; place : true si les matchs de classement sont demandés
  // Z : grande finale, avec kind "mixte" | "tirage" | "hf" ; grand : true pour le format « Hommes, femmes, puis grande finale »
  // H et F : par sexe ; X : double mixte ; G : classement mixte ; T : équipes fixes
  // Final = { a: [id, id], b: [id, id], seedA: [1, 4], seedB: [2, 3], sa, sb, sets? } ; pour T, ta et tb en plus
  history: [{ date: "2026-11-04", players: 15, rounds: 6, H: ["Hugo", "Lucas"], F: ["Léa", "Inès"], T: [], X: [], G: [], Z: [] }],
  // palmarès : 30 entrées au plus, prénoms figés au moment de l'archivage
  settings: {
    winPts: 3, lossPts: 0, drawPts: 1, allowDraw: false,
    courts: 0,  // 0 = sans limite
    fillSingles: true,
    partnerWeight: 250, opponentWeight: 35, tries: 4000,
    teamMode: "melee",     // ou "fixed", "hybrid" (fixes + tirage)
    mixedTeams: false,     // paires mixtes au tirage des équipes
    scoreFormat: 21,       // 21, 15, 11 ou 0 (libre) : points pour gagner un set
    setsToWin: 2,          // 1 = un set, 2 = 2 sets gagnants ; absent des états d'avant le 5 décembre 2026 : lu comme 2
    finalFormat: "sexes",  // ou "grande", "mixte", "general" (en mêlée)
    teamFinal: "finale",   // ou "demi", "places" (équipes fixes ; "places" = finale directe + matchs de classement)
    placeMatches: false    // matchs de classement (équipes fixes)
  }
}
```

## Sauvegarde et synchronisation

**En ligne, sur claude.ai.** La page déclare les capacités `{ db: {}, user: {} }` (contrat d'exécution 0.2.96). Tout l'état tient dans un seul document, `tournoi/etat`, obtenu par `await window.claude.use("db")` puis `db.doc("tournoi/etat")`.

- Lecture en direct avec `onSnapshot`. Écriture de l'état complet avec `set()`, regroupée : environ 700 ms après une modification, tout de suite pour les actions comme lancer une manche. Une seule écriture à la fois, nouvel essai automatique quand le réseau revient.
- En cas de conflit, le dernier qui écrit gagne, d'après `updatedAt`. Une mise à jour qui arrive pendant une saisie est prise en compte, mais l'écran ne se redessine qu'à la sortie du champ.
- Droits : règles par défaut (tous ceux qui ouvrent la page lisent ; on écrit à partir du niveau Contributeur). Si `user.can("data.write")` répond `false`, l'appli passe en lecture seule (bandeau, cases verrouillées). Un `set()` refusé avec `invalid_argument` y mène aussi.
- Le voyant en haut indique l'état : Connexion, Enregistrement, Enregistré, Sur cet appareil, Hors ligne, Lecture seule, Non enregistré.

**Sur l'appareil.** `localStorage["melee-badminton/v1"]` contient `{ state, pending, ui }` : la copie locale, l'indicateur « changements pas encore envoyés » et quelques préférences d'affichage. La clé a gardé l'ancien nom de l'appli : la renommer ferait perdre les tournois déjà enregistrés.

**Hors de claude.ai**, `window.claude` n'existe pas. L'appli autonome tourne seule sur l'appareil, sauf si le tournoi est synchronisé par code : `connect()` prend alors `window.smashSync` (fourni par `sync.js`), qui imite la base des artefacts. Voir « Synchro de l'appli autonome ». Pour prévisualiser avec des données en local, écrire `{ "state": <contenu de data/exemple.json>, "pending": false }` dans `localStorage["melee-badminton/v1"]` avant le chargement.

`window.claude.hot` (rechargement à chaud des artefacts) conserve l'onglet, le filtre et la manche affichés quand une nouvelle version arrive.

## Appli autonome

Tout ce qui lui est propre est en dehors de la source de l'artefact : l'enveloppe de `index.html`, `manifest.webmanifest`, `sw.js` et `icons/`. Rien de cela n'est publié sur claude.ai.

**En local.** `node serveur.js` puis http://localhost:4173. Le serveur ne sert que les fichiers de l'appli. `node serveur.js --reseau` écoute aussi sur le réseau local, pour un téléphone branché sur le même Wi-Fi ; mais en http hors localhost, le navigateur refuse le mode hors ligne et l'installation.

**En ligne.** L'appli est publiée à deux adresses, à partir du même dépôt GitHub :

- Dépôt public : https://github.com/Dragmo74/smash-badminton, branche `main`. Ce dossier en est la copie de travail (`origin`).
- GitHub Pages : https://dragmo74.github.io/smash-badminton/. Réglage du dépôt « Deploy from a branch », `main`, dossier racine.
- Cloudflare Pages : https://smash-badminton.pages.dev/. Projet `smash-badminton` relié au dépôt, branche de production `main`, aucune commande de build, dossier de sortie à la racine.

Depuis le 4 décembre 2026, le dépôt contient tout le projet : l'appli (`index.html`, `manifest.webmanifest`, `sw.js`, `sync.js`, `functions/`, `icons/`, `thumb.png`, `thumb.jpg`) et les fichiers de travail (ce récap, `CLAUDE.md`, `tests/`, `outils/`, `serveur.js`, `package.json`, `data/`), pour qu'une session Claude Code dans le cloud (claude.ai/code, depuis un téléphone) puisse reprendre le travail. Le dépôt est public, et les deux sites publient tout le dépôt : les fichiers de travail sont aussi lisibles à leur adresse (par exemple `/RECAP.md`). Ils ne contiennent rien de secret ; n'y mettez jamais de mot de passe, de jeton ni de code de tournoi réel. Le `.gitignore` est une liste blanche : un nouveau fichier ou dossier à la racine doit y être ajouté pour être versionné.

Pour publier une modification : lancer `node tests/check.js index.html`, puis `git add -A`, `git commit` et `git push`. Les deux sites se mettent à jour tout seuls en une minute environ. Les commits sont signés du nom Dragmo74 avec son adresse « noreply » GitHub (réglage local du dépôt), pour ne pas publier d'adresse personnelle. L'envoi passe par Git Credential Manager, déjà autorisé sur cette machine. Une session dans le cloud envoie avec les droits GitHub de son environnement. L'artefact claude.ai ne se met pas à jour tout seul : après un changement de la source entre les marqueurs, il faut le republier (voir « Si tu republies sur claude.ai »).

À savoir :

- Les deux adresses sont deux sites différents pour le navigateur : chacune a ses propres tournois. Mieux vaut en choisir une et s'y tenir.
- L'application GitHub « Cloudflare Workers and Pages » est installée sur le compte Dragmo74 pour ce seul dépôt, avec ses droits habituels (lecture et écriture sur le code, les déploiements, les vérifications, les pull requests et l'administration du dépôt). Elle se retire dans GitHub : Settings, Applications.
- Cloudflare renvoie la page de l'appli pour toute adresse inconnue (il n'y a pas de `404.html`) ; GitHub Pages renvoie une erreur 404.
- GitHub Pages laisse le navigateur garder les fichiers 10 minutes ; le service worker revalide à chaque chargement (`cache: "no-cache"`), donc une mise à jour arrive tout de suite. Tous les chemins sont relatifs : l'appli marche dans le sous-dossier de GitHub Pages comme à la racine chez Cloudflare.

**Sur le téléphone.** Ouvrir l'adresse, puis « Installer l'application » ou « Ajouter à l'écran d'accueil » dans le menu de Chrome (Android), ou Partager puis « Sur l'écran d'accueil » dans Safari (iPhone). L'appli s'ouvre alors en plein écran, avec son icône.

**Hors ligne.** `sw.js` garde la page, le manifeste, les icônes et les polices dès la première visite en ligne (à chaque chargement, la page envoie au service worker l'adresse de ses feuilles de style Google Fonts ; il les garde, avec les fichiers de police qu'elles citent). Pour les fichiers de l'appli, il demande d'abord le réseau, pour avoir la dernière version, et sert la copie en cache si le réseau est absent ou met plus de 3 secondes. Les polices viennent du cache. Changer la constante `APP` de `sw.js` vide l'ancien cache. Si un fichier est ajouté à l'appli, l'ajouter à la liste `SHELL`.

**Mise à jour forcée (depuis le 5 décembre 2026).** Un script de l'enveloppe, après la source, va chercher la page en ligne (`./`, sans cache du navigateur, à travers le service worker qui range au passage la nouvelle version) : 3 secondes après le démarrage, au retour dans l'appli, au retour du réseau et toutes les 5 minutes tant qu'elle est à l'écran. Il compare l'empreinte des scripts sans `src` et des `<style>` du body à celle de la page qui tourne (`window.smashVersion`). Si elle diffère, l'appli se recharge seule : tout de suite si l'écran est quitté, sinon après 4 secondes sans toucher l'écran, sans champ de saisie actif ni fenêtre (`#sheet`) ouverte, avec le message « Nouvelle version de l’appli : mise à jour… ». Le tournoi est enregistré à chaque modification, il ne bouge pas. Pas de numéro de version à changer à la main : toute publication sur `main` qui modifie un script ou le style de la page est reprise ainsi. Un changement de `sync.js` ou de `sw.js` seuls ne déclenche pas de rechargement (il arrive au prochain chargement). Garde-fou : au plus 2 rechargements de suite pour la même version (`sessionStorage`, clé `smash-maj-essais`). Le script reconnaît la page à son commentaire « Fin de la source de l'artefact » : le garder. Les appareils qui ont une version antérieure au 5 décembre doivent encore fermer et rouvrir l'appli une fois pour recevoir ce mécanisme.

**Données.** Le tournoi est dans le `localStorage` du navigateur du téléphone, pas dans le cache du service worker. Effacer les données du site efface le tournoi. Une fois installée, l'appli demande au navigateur un stockage persistant (`navigator.storage.persist()`).

## Synchro de l'appli autonome

Ajoutée le 29 novembre 2026, à la demande : utiliser le même tournoi sur le téléphone et sur l'ordinateur.

**Pour l'utilisateur.** Réglages › Sauvegarde (ou toucher le voyant « Sur cet appareil ») › « Synchroniser ce tournoi ». L'appli crée un code de 12 caractères (`K7QX-M2PA-9TRD`), envoie le tournoi et affiche le code, un lien et un QR code. Sur l'autre appareil : scanner le QR code, ouvrir le lien (`…/#synchro=K7QX-M2PA-9TRD`), ou « J'ai déjà un code ». Le tournoi qui était sur cet appareil est remplacé ; une copie reste dans `localStorage["melee-badminton/v1/avant-synchro"]`. « Arrêter la synchro sur cet appareil » garde une copie locale et ne supprime rien en ligne. Le voyant affiche « Enregistré » quand tout est en ligne, « Hors ligne » sans réseau : les scores restent alors sur l'appareil et partent au retour du réseau.

**Le service** (`functions/api/tournoi.js`, fonction Cloudflare Pages) :
- `POST /api/tournoi` `{ "action": "lire", "rev": 12 }` → `{ rev, data }`, `{ rev, inchange: true }` ou 404 ; `PUT /api/tournoi` `{ "data": … }` → `{ rev }`. Les lectures passent par POST pour que les anciens service workers, qui n'interceptent que les GET, ne s'en mêlent pas.
- Le code circule dans l'en-tête `Authorization: Bearer …`, jamais dans l'adresse. La base range chaque tournoi sous l'empreinte SHA-256 du code, jamais le code en clair.
- Base D1 `smash-badminton` (offre gratuite, emplacement automatique), table `tournois (id, rev, data, updated)` créée au premier appel. Elle est liée au projet Pages sous le nom `DB`, en production et en aperçu (Paramètres › Liaisons, pour chaque environnement). Sans liaison, le service répond 503 et l'appli affiche « Hors ligne ».
- CORS : GitHub Pages (`https://dragmo74.github.io`), `*.smash-badminton.pages.dev` et localhost. Le site GitHub Pages appelle `https://smash-badminton.pages.dev/api/tournoi` ; les autres adresses appellent `/api/tournoi` chez elles.
- 512 Ko au plus par tournoi.

**Le client** (`sync.js`, chargé dans l'enveloppe avant le script de l'appli) fournit `window.smashSync` : `use("db")` renvoie un document avec `onSnapshot()` (relevé toutes les 3 secondes quand la page est visible, et aussitôt au retour sur la page ou du réseau) et `set()` ; `use("user")` dit que l'on peut écrire. L'appli s'en sert exactement comme de la base des artefacts : même logique d'écriture groupée, de reprise et de conflits. Le code est gardé dans `localStorage["smash/synchro"]`. Le QR code est dessiné avec `qrcode-generator` 1.4.4, chargé depuis cdnjs à l'affichage (avec son empreinte d'intégrité) ; hors ligne, seuls le code et le lien s'affichent.

**Dans la source de l'artefact**, trois ajouts, sans effet sur claude.ai où `window.smashSync` n'existe pas : `connect()` prend `window.smashSync` quand `window.claude` manque ; `renderSettings()` insère `syncPanel()` dans la section Sauvegarde ; toucher le voyant ouvre ce bloc au lieu d'afficher un message.

**Déploiement.** Une branche autre que `main` donne un aperçu Cloudflare (`<branche>.smash-badminton.pages.dev`) avec son propre service, relié à la même base : c'est là que la synchro a été essayée avant la mise en ligne (branche `synchro`, gardée sur GitHub).

## Si tu republies sur claude.ai

- Publie seulement la source de l'artefact (entre les deux commentaires de `index.html`), sans doctype, html, head ni body : la plateforme les ajoute.
- Pour garder la même adresse, passe l'URL de l'artefact en `url` à l'outil Artifact, après l'avoir lu. Ne passe pas `capabilities` : la déclaration `{ db, user }` est alors conservée, alors qu'un objet vide la supprimerait.
- Lis d'abord la version en ligne et compare-la à ce dossier : elle peut avoir avancé entre-temps, et republier une version plus ancienne effacerait ces changements.
- La base garde son contenu d'une version à l'autre : `normalizeState()` doit pouvoir lire ce qui s'y trouve déjà.
- Contraintes de la page : scripts externes seulement depuis cdnjs, jsDelivr ou unpkg (version exacte) ; feuilles de style externes seulement Google Fonts ; aucune requête vers d'autres sites ; `alert()`, `confirm()`, `prompt()` et `window.print()` ne font rien ; pas de téléchargement de fichier sans la capacité `downloads`.
- Garde les deux thèmes (tokens CSS dans `:root`, redéfinis sous `prefers-color-scheme: dark` et sous `[data-theme="dark"]`) et les marges latérales `max(16px, env(safe-area-inset-left/right))`.

## Design

- Polices : Big Shoulders Display pour les titres et les scores, Atkinson Hyperlegible pour le texte.
- Couleurs : vert terrain `#2B7255`, jaune volant `#F2C230` (bouton principal, vainqueurs, qualifiés), bleu hommes `#2F5496` et violet femmes `#7A35A8` (d'après les couleurs du classement Excel), neutres légèrement verts.
- Icône de l'appli : le volant du logo, incliné, sur fond vert terrain.
- Mobile d'abord : barre d'onglets en bas sur téléphone, sous l'en-tête à partir de 900 px ; colonne de 760 px au plus ; terrains sur deux colonnes à partir de 660 px.
- Accessibilité : focus visible, `aria-current` sur les onglets et les manches, `prefers-reduced-motion` respecté, chiffres tabulaires.

## Tests

```bash
node tests/check.js index.html                    # syntaxe, logique, simulations, appli autonome
node tests/check.js index.html data/exemple.json  # pareil, et réécrit le tournoi d'exemple
```

Dernier passage, le 5 décembre 2026 : tout est vert.

- Mêlée, 12 manches simulées (15 joueurs, puis 16 avec un retardataire à la manche 5) : 88 paires de partenaires différentes, aucune répétée, et 0 ou 1 repos par joueur.
- Équipes fixes : 6 équipes se rencontrent toutes une fois en 5 manches ; 5 équipes aussi, avec un repos chacune ; 7 équipes sur 2 terrains ont 3 repos chacune en 7 manches.
- Fixes + tirage : 15 joueurs dont 3 paires fixes sur 9 manches (au plus 1 match d'écart entre joueurs, 27 paires du tirage, aucune répétée) ; 16 joueurs sur 3 terrains (0 d'écart) ; tout le monde en paires fixes (une paire au repos à tour de rôle). À chaque manche : tout le monde placé une fois, paire fixe ensemble et nommée, jamais en simple, au repos au complet. Format, message d'erreur, relecture de l'état, finales individuelles.
- Contrôle des scores, formats de finale, lecture d'un ancien état.
- Finales en équipes fixes (5 décembre 2026) : « tous les matchs par places » (1-2, 3-4, 5-6), finale directe seule ou avec 3e place et classement (7 équipes : la 7e sans match), demi-finales 1re-4e et 2e-3e avec classement à partir de la 5e, moins de 4 équipes en finale directe, finale et 3e place créées seulement quand les deux demies ont un vainqueur, qui suivent une demie corrigée, finale déjà commencée gardée et signalée, relecture de l'état.
- Composition à la main (5 décembre 2026) : en équipes fixes, échange d'équipes entre terrains et avec le repos, équipe incomplète refusée, match retiré (équipes au repos), deux équipes au repos qui jouent, relecture de l'état ; en mêlée, échanges entre terrains et avec le repos, échange impossible refusé, étiquette de paire fixe retirée puis remise, match retiré (terrains renumérotés), simple ajouté, au moins un match gardé.
- Classement final (5 décembre 2026) : avant les finales, les places du classement ; après, finale, 3e place et match pour la 5e place appliqués ; sans match pour la 3e place, perdants des demies 3es ex aequo.
- Sets au classement (5 décembre 2026) : sets gagnés et perdus comptés, un match en un set compte pour un set, et deux joueurs à égalité de points, de différence et de points marqués restent départagés par le prénom quels que soient leurs sets.
- 2 sets gagnants (5 décembre 2026) : format suivant le réglage ou le match déjà commencé, 2–0 et 2–1 terminés, 1–1 en attente, set impossible signalé avec son numéro, 3e set en trop, 1er set manquant, pas d'égalité dans un set, format libre, finale, texte du score, classement (vainqueur aux sets avec moins de points), relecture de l'état, réglage absent lu comme 2, équipes fixes avec un match en un set et un en sets dans la même manche.
- Grande finale : rien avant les vainqueurs, trois formules en double, mixte équilibré correct, tirage en paires homme + femme, hommes contre femmes, finale signalée quand un vainqueur change, relecture de l'état, simples (homme contre femme seulement).
- Appli autonome : marqueurs de la source, manifeste, tailles des icônes, liste des fichiers gardés hors ligne, ordre de chargement de `sync.js`.
- Service de synchro (avec SQLite en mémoire) : création, relecture, révisions, code inconnu ou mal formé, CORS pour GitHub Pages et refus des autres sites, taille maximale, base non reliée, code jamais stocké en clair.

## Vérifié dans le navigateur le 11 novembre 2026

Avec le navigateur intégré de Claude Code, sur http://localhost:4173, en format téléphone (375 × 812) et bureau, thèmes clair et sombre :

- Mêlée : collage de 11 joueurs, 5 manches, saisie au clavier avec passage à la case suivante par Entrée, refus de 21–20, fenêtre de validation, classement, finales hommes et femmes, palmarès.
- Équipes fixes : tirage des paires, 5 manches à 5 équipes (10 rencontres différentes, un repos chacune), classement par équipes, finale, feuille de tous les scores.
- Appli autonome : le service worker s'installe et met les fichiers en cache ; serveur arrêté, la page se recharge avec le tournoi en cours et ses polices.
- Mise à jour forcée (5 décembre 2026, Chromium au format téléphone, petit serveur local dont on change la page pendant que l'appli est ouverte) : pas de rechargement pendant une saisie ; rechargement seul 4 secondes après la sortie du champ ; aucun rechargement quand rien n'a changé ; rechargement immédiat quand l'écran est quitté ; une nouvelle visite reçoit la dernière version. Pas vérifié : sur un vrai téléphone (iPhone, Android), ni sur les sites en ligne.
- Pas de débordement horizontal, pas d'erreur dans la console.

Le 22 novembre 2026, même méthode, en format téléphone : formule « Fixes + tirage » avec 15 joueurs, deux paires mixtes tirées au sort et une formée à la main, 5 manches (paires fixes étiquetées sur les terrains, simple entre joueurs du tirage), « Séparer » une paire en cours de tournoi puis nouveau tirage de la manche, classement individuel, feuille de scores, finale en double mixte, réglages. La formule « Équipes fixes » a été relancée pour vérifier qu'elle n'a pas changé. Aucune erreur dans la console.

Le 29 novembre 2026, synchro de l'appli autonome : en local avec deux origines (localhost et 127.0.0.1, donc deux stockages), puis sur l'aperçu Cloudflare de la branche synchro, puis en production entre GitHub Pages et Cloudflare Pages. Vérifié : création d'un code avec QR code et lien, invitation par lien, code tapé en minuscules avec espaces, scores et nouvelle manche transmis dans les deux sens en moins de 4 secondes, code inconnu ou trop court refusé avec un message, arrêt de la synchro. Pas d'erreur dans la console, sauf le 404 attendu quand l'appli vérifie qu'un nouveau code est libre.

Le 29 novembre 2026, grande finale, en local au format téléphone : aperçu, création des finales, choix proposé dès que les deux finales ont un vainqueur, les trois formules, score et vainqueur de la grande finale, « Changer de formule » / « Effacer la grande finale », feuille de scores (ligne GF), palmarès après « Nouveau tournoi ».

Le 5 décembre 2026, 2 sets gagnants, en local (Chromium sans interface, format téléphone 375 px, thème clair) sur le tournoi d'exemple : saisie au clavier set par set avec Entrée (le 3e set apparaît à 1–1, puis le curseur passe au match suivant), set impossible signalé, 3e set caché après un 2–0, feuille de scores, réglages et message au changement de format, finale hommes en 3 sets (vainqueur et « Finale gagnée 2–1 (21–17, 15–21, 23–21) »), détail d'un joueur au classement. Pas de débordement horizontal, aucune erreur dans la console. Pas vérifié : thème sombre, bureau, vrai téléphone, textes copiés (le format du score passe par `scoreText`, contrôlé dans les tests), équipes fixes et « fixes + tirage » à l'écran.

Le 5 décembre 2026, composition à la main, même méthode : 18 joueurs, tirage de la manche 1 (4 doubles et un simple), puis « Composer à la main », « Retirer ce match » sur le simple, et 16 échanges pour obtenir une manche précise avec deux joueurs au repos ; la saisie des scores reprend après « Terminer ». Aucune erreur dans la console. Pas vérifié à l'écran : « Les faire jouer en simple », la formule « fixes + tirage ». En équipes fixes, avec 9 équipes : 16 touchers pour obtenir une manche précise (les deux joueurs de l'équipe touchée sont surlignés), « Retirer ce match » puis « Faire jouer les deux premières », sans erreur dans la console.

Le 5 décembre 2026, finales en équipes fixes, même méthode, avec 9 équipes et 3 manches en 2 sets gagnants : choix « Demi-finales » et « Matchs de classement », aperçu (demies, finale, 3e place, 5e et 7e places), création, saisie des demies (la finale et la 3e place apparaissent sans perdre le curseur), finale et vainqueur, demie corrigée après la finale (finale signalée, 3e place mise à jour), feuille de scores, 4 qualifiées surlignées au classement. Aucune erreur dans la console. Puis « Tous les matchs par places » : interrupteur masqué, aperçu et création (finale, 3e, 5e et 7e places). Pas vérifié à l'écran : « Refaire ce match », le texte copié des résultats.

Le 5 décembre 2026, colonne « Sets » du classement des équipes, au format téléphone (375 et 360 px) : la colonne est visible sans faire défiler le tableau (l'étiquette « Éq. » peut maintenant passer à la ligne sous le nom), détail d'une ligne avec les sets. Classement individuel (mêlée) pas regardé à l'écran.

Le 5 décembre 2026, podium, même méthode (9 équipes, demi-finales et matchs de classement) : pas de podium avant la finale, podium dès le score de la finale (sans perdre le curseur), « 3e place à jouer » puis remplie, classement final complet, podium aussi dans l'onglet Classement, thèmes clair et sombre. Aucune erreur dans la console. Puis en 3D (Chromium) : relief visible, noms dégagés du dessus des marches, podium non redessiné pendant la saisie d'un score qui ne change pas les places, avec et sans animations. Pas vérifié sur Safari (iPhone), où le rendu 3D peut différer un peu. Puis le nouveau podium (scène, médailles, couronne, confettis) et la liste sans les équipes du podium : vérifiés en Chromium au format téléphone, thèmes clair et sombre, avec et sans animations ; noms et « Équipe n » dégagés du dessus des marches ; aucune erreur. Pas vérifié sur Safari ni sur un vrai téléphone.

Le 11 novembre 2026, sur les deux sites en ligne : chaque fichier servi est identique au fichier local ; la page se charge au format téléphone, le service worker s'active et met en cache les 7 fichiers de l'appli et les 9 fichiers de polices ; aucune erreur dans la console. Les parcours complets (manches, classement, finales) n'ont été joués qu'en local, sur ces mêmes fichiers.

## Pas encore vérifié

- Le cas de deux personnes qui saisissent en même temps avec la synchro de l'appli autonome. Entre un vrai téléphone et un vrai ordinateur, l'utilisateur a confirmé le 29 novembre 2026 que la synchro fonctionne (appareils et navigateurs non précisés).
- Sur un vrai téléphone : clavier numérique et écran maintenu allumé. L'installation sur l'écran d'accueil, elle, a été confirmée par l'utilisateur le 11 novembre 2026 (téléphone et navigateur non précisés).
- Deux personnes qui saisissent des scores en même temps sur deux appareils, sur claude.ai.

## Limites connues et pistes

- **Synchro de l'appli autonome : le dernier qui écrit gagne.** Les appareils relèvent le tournoi toutes les 3 secondes. Si deux appareils saisissent un score dans ces 3 secondes, l'un peut effacer l'autre. Pour un seul organisateur qui passe du téléphone à l'ordinateur, aucun souci. Piste : envoyer seulement le score modifié, ou fusionner les deux versions côté service.
- **Codes de synchro.** Qui a le code voit et modifie le tournoi ; il n'y a pas de code en lecture seule. Les tournois synchronisés restent dans la base D1 tant qu'on ne les supprime pas (console D1 du tableau de bord Cloudflare). La base contient aussi deux tournois d'essai du 29 novembre, sans données réelles.
- **Pas de sauvegarde de secours dans l'appli autonome.** Sans synchro, le tournoi n'existe que sur l'appareil. Piste : exporter et importer un fichier (possible hors de claude.ai, où le téléchargement est libre).
- **Saisie à plusieurs sur claude.ai.** Tout l'état est un seul document, et le dernier qui écrit gagne. Si deux téléphones saisissent un score dans la même seconde, l'un peut effacer l'autre. Piste : un document par match, ou des `update()` ciblés (attention, `update()` remplace les tableaux en entier : il faudrait stocker les manches sous forme d'objets).
- **Export.** Seulement du texte à copier. Sur claude.ai, un export CSV ou Excel demanderait la capacité `downloads`.
- **Un seul tournoi à la fois**, plus le palmarès.
- **Pas d'option « doubles mixtes imposés » en mêlée** (la macro n'en avait pas non plus). Les paires mixtes n'existent qu'en équipes fixes et dans les paires fixes de « fixes + tirage » ; les paires du tirage ne sont pas forcément mixtes.
- **Fixes + tirage : quand le nombre de repos est impair**, seul un joueur du tirage peut se reposer (une paire fixe se repose au complet). Avec beaucoup de paires fixes et peu de joueurs au tirage, ce sont donc surtout eux qui se reposent ; le nombre de matchs joués reste équilibré à un près dans les essais.
