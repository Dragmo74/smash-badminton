# Smash Badminton

Lis `RECAP.md` en entier avant de modifier quoi que ce soit : il décrit l'appli, ses règles, l'organisation du code, le format des données, l'hébergement et la synchro.

- Interface et textes en français.
- Après chaque changement : `node tests/check.js index.html` doit finir par « Tous les contrôles passent. » Ajoute des contrôles pour ce que tu changes dans la logique (entre `/* LOGIC-START */` et `/* LOGIC-END */`).
- Garde les marqueurs « Début / Fin de la source de l'artefact » de `index.html` : ce qui est entre les deux est aussi publié comme artefact claude.ai.
- Tout état lu passe par `normalizeState()`, qui doit continuer à lire les anciens tournois (ils vivent sur les téléphones et dans la base de synchro).
- Un envoi sur la branche `main` met à jour les deux sites en ligne (GitHub Pages et Cloudflare Pages). Pour essayer avant, pousse une autre branche : Cloudflare en fait un aperçu à `<branche>.smash-badminton.pages.dev`.
- Le dépôt est public et les deux sites publient tout ce qu'il contient : jamais de secret, de mot de passe ni de code de tournoi réel.
- Mets `RECAP.md` à jour quand tu changes le comportement, et note ce qui a été vérifié et ce qui ne l'a pas été.
