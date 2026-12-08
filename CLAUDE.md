# CLAUDE.md : Thêta

Organisateur personnel (tâches, rappels, agenda, notes). Un seul code pour le web (PWA, hors ligne) et l'appli Android (Capacitor).

## Comment répondre
- En français, en tutoyant, sans jargon inutile. Explications pas à pas seulement si je bloque.
- Avant une évolution : analyser, poser les questions utiles, proposer.
- Si une tâche risque d'être très coûteuse en tokens, le signaler avant et proposer plus économe.

## Organisation
- `index.html` : toute l'application (très gros fichier : chercher la fonction, ne pas le lire en entier).
- `natif.js` : tout ce qui est propre à Android. Ne fait rien sur le web.
- `sw.js` : hors ligne. `android-app/` : Capacitor, widget en Java (`native/`), `prepare-android.py`.
- `dev/PLAN.md`, `dev/PLAN-synchro-widget.md` : décisions et choix techniques. `dev/tests/` : tests.
- `README.md` : nouveautés par version (lire seulement le début). Sa partie installation est ancienne.

## Règles à ne jamais enfreindre
- **Dépôt public** : aucune donnée personnelle, aucun secret, jamais la clé de signature (elle est dans les secrets GitHub).
- Ne jamais perdre les données saisies (`theta_v2_state`, images `theta_v2_images`) : tout changement de format prévoit une migration.
- Ne pas changer l'identifiant de l'appli `fr.xaviergougaud.theta`.
- Dans `sw.js`, ne supprimer que les caches `theta-v2-*` (l'ancienne Thêta est à la même adresse).

## Branches
- Travailler sur `android` : chaque envoi fabrique l'APK (Releases).
- Rien sur `main` (le web) tant que je n'ai pas écrit « publie ».

## Après une modification
1. Changer `VERSION` dans `index.html` et `CACHE` dans `sw.js`.
2. Ajouter les nouveautés dans le README.
3. Vérifier la syntaxe, lancer les tests concernés (`node dev/tests/<nom>.test.js`, Playwright), vérifier en largeur téléphone.

## Ergonomie
- Ctrl+Z, raccourcis clavier, touche Retour du téléphone = écran précédent.
- Réglages en sections repliables. Pas de boutons en double.
