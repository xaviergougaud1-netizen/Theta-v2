# Thêta Android : rappels natifs (plan)

Plan écrit le 04/12/2026 (Opus), à exécuter étape par étape (Sonnet).
Point de départ : Thêta V2 **3.40.1**, dépôt `xaviergougaud1-netizen/Theta-v2`.

## Décisions prises par Xavier
- **Voie** : une vraie appli Android (Capacitor) qui embarque Thêta. Pas de serveur, pas de Play Store.
- **Google dans l'appli** : plus tard (étape 4). La v1 de l'appli apporte d'abord les rappels.

## Fiche d'identité de l'appli Android
- **Rôle** : Thêta sur le téléphone, avec des rappels qui sonnent appli fermée, sans Internet ni Google.
- **Quand** : toute la journée, au téléphone.
- **Où** : téléphone Android seulement. La version web (github.io) reste pour les ordinateurs.
- **Écran n° 1** : l'écran Jour, comme la version web.
- **Ce qu'elle ne fait pas** : rien de plus que la version web, sauf les fonctions natives (rappels, puis partage et dictée).

## Ce qui existe aujourd'hui (constat)
- Rappels : `S.reminders` (titre, date, heure, répétition : aucune, jour, semaine, mois, année, dernier jour ouvré, jours choisis, toutes les 2 semaines). `remOccurs(r, jour)` dit si un rappel tombe un jour donné ; `remDone(r, jour)` s'il est fait.
- Notification web : `checkReminders()` toutes les 30 s, **seulement appli ouverte** ou en arrière-plan récent.
- Appli fermée : un rappel ne sonne que s'il est envoyé dans Google Agenda (`gsync`, alerte `popup` à 0 min). Cela dépend de la session Google, qui expire au bout d'1 h.
- Aucun fichier Capacitor dans Theta-v2. L'ancien essai visait `mon-organisateur` (3.7.7, retiré) : on repart de zéro.
- `index.html` fait 320 Ko (seuil d'alerte : 150 Ko). Le code natif ira donc dans **un fichier à part**, `natif.js`, pour ne pas grossir index.html.

## Choix techniques
- **Un seul code** : le même `index.html` sert au web et à l'appli. `natif.js` est chargé partout mais **ne fait rien sur le web** (`window.Capacitor?.isNativePlatform()` est faux).
- **Pas d'Android Studio** : l'APK est fabriqué par **GitHub Actions** (gratuit pour un dépôt public) à chaque envoi sur la branche `android`, puis publié en « Release » à télécharger sur le téléphone.
- **Dossier `android-app/`** à la racine du dépôt : `package.json`, `capacitor.config.json`, projet `android/`, script qui copie `index.html`, `natif.js`, `manifest.json` et les icônes dans `android-app/www/`. Le site github.io n'en dépend pas.
- **Identifiant** : `fr.xaviergougaud.theta`. Il est **définitif** : il ne change plus après la première installation.
- **Signature** : une clé fixe (keystore) rangée dans les **secrets GitHub**, jamais dans le dépôt (public). Sans la même clé, une mise à jour refuse de s'installer, et il faut désinstaller, donc perdre les données. Xavier garde une copie de la clé (Drive).
- **Versions** : une seule constante, `VERSION` dans index.html. `versionName` = VERSION, `versionCode` calculé (3.41.0 → 34100). Le service worker est désactivé dans l'appli (les fichiers sont embarqués).
- **Plugins** : `@capacitor/local-notifications` (rappels), `@capacitor/app` (bouton Retour, retour au premier plan). Plus tard : connexion Google native, partage entrant, dictée.
- **Coût** : 0 €. Le Play Store (25 € une fois) n'est pas nécessaire.

## Règles de sécurité pour tout le chantier
- Travailler sur la branche `android`. Rien sur `main` sans « publie ». Le site web ne doit jamais casser : banc d'essai du web avant chaque fusion.
- Ne pas toucher au format des données (`S`) : **aucune migration**. Les rappels natifs se calculent à partir de `S.reminders`.
- Planification **idempotente** : à chaque recalcul, annuler tout ce que Thêta a planifié puis replanifier. Jamais de doublon, jamais de rappel supprimé qui sonne encore.
- Si le plugin échoue (permission refusée, erreur), Thêta continue normalement et l'écrit dans Réglages, sans planter.
- Une seule conversation modifie Thêta pendant le chantier. Avant chaque envoi, vérifier la dernière version sur GitHub.

---

## Étape 0 · Socle : une appli qui s'ouvre (Sonnet)
- [x] Demander l’accès en écriture au dépôt (Xavier doit écrire lui-même : « Je t'autorise à modifier et publier le dépôt Theta-v2 »).
- [x] Branche `android`. Dossier `android-app/` : Capacitor 7, `capacitor.config.json` (appId, appName « Thêta », webDir `www`), script de copie, icônes de l'appli tirées de `icon-512.png` et `icon-maskable-512.png`.
- [x] Dans index.html : ne pas enregistrer le service worker quand `window.Capacitor?.isNativePlatform()` ; charger `natif.js` (vide pour l'instant, sauf le bouton Retour : `App.addListener('backButton')` → `history.back()`, quitter seulement depuis l'écran Jour).
- [x] Clé de signature : Claude la génère dans son espace de travail, puis donne à Xavier **un pas à pas** pour créer 4 secrets GitHub (`KEYSTORE_B64`, `KEYSTORE_PASS`, `KEY_ALIAS`, `KEY_PASS`) et ranger la clé sur son Drive. La clé n'est écrite nulle part ailleurs ; la supprimer de l'espace de travail ensuite.
- [x] Workflow `.github/workflows/android.yml` : Node + JDK 21, `npx cap sync android`, `./gradlew assembleRelease` signé, APK nommé `Theta-<VERSION>.apk`, publié en Release.
- [x] VERSION 3.41.0 (index.html, CACHE de sw.js, README).
- **Tests** : `node --check` ; banc d'essai web (Playwright, largeur téléphone) : rien ne change sur le web ; le workflow passe au vert.
- **Xavier** : installer l'APK (autoriser « sources inconnues » pour le navigateur), ouvrir Thêta, tester le bouton Retour.

## Étape 1 · Rappels natifs (Sonnet)
- [x] `natif.js` : au démarrage de l'appli, demander la permission de notifier (Android 13+) et vérifier les **alarmes exactes** (Android 12+ ; sinon, bouton qui ouvre le réglage système).
- [x] Canal Android « Rappels » (son et vibration, importance haute).
- [x] `planifierRappels()` : pour les **30 prochains jours** (plafond 200 notifications), chaque rappel avec heure, non fait, dont `remOccurs(r, jour)` est vrai → une notification à `jour + heure − avance`. Identifiant entier stable tiré de `r.id + jour`. `allowWhileIdle: true`.
- [x] Rappels **sans heure** : une notification à l'heure choisie dans Réglages (par défaut 8 h 00), ou aucune.
- [x] Recalcul : à l'ouverture, au retour au premier plan, et après chaque `save()` qui touche `S.reminders` (accroche dans `save()`, retardée de 1 s pour regrouper).
- [x] Désactiver `checkReminders()` dans l'appli, pour ne pas notifier deux fois.
- [x] Réglages › 🔔 Rappels (section repliable, seulement dans l'appli) : activer, avance (0, 5, 10, 15 min), heure des rappels sans heure, « Tester dans 1 minute », état (permission, alarmes exactes, nombre de rappels planifiés), conseil batterie (« Ne pas optimiser Thêta »).
- **Tests** : faux `window.Capacitor` dans Playwright qui enregistre les notifications planifiées. Cas : chaque type de répétition, rappel fait aujourd'hui, rappel supprimé, rappel modifié, changement d'heure (28/03/2027 et 31/10/2027), 0 rappel, plus de 200. Vérifier que le web ne planifie rien.
- **Xavier** (liste à cocher sur le téléphone) : rappel dans 2 min appli fermée, écran verrouillé ; après un redémarrage du téléphone ; mode Ne pas déranger ; rappel quotidien le lendemain.

## Étape 2 · Agir depuis la notification (Sonnet)
- [x] Boutons de la notification : « ✓ Fait », « ⏰ Dans 10 min », « ⏰ Dans 1 h ».
- [x] « Fait » → même effet que cocher dans Thêta (`lastDone` ou `done`), enregistré, puis replanification. « Reporter » → une notification unique de plus, sans toucher au rappel.
- [x] Toucher la notification ouvre Thêta sur l'écran Jour, le rappel mis en évidence.
- [x] Vérifier qu'une action faite appli fermée est bien prise en compte à l'ouverture suivante (file d'actions en attente).
- **Tests** : actions simulées avec le faux plugin, sur un rappel unique et sur un rappel répété.

## Étape 3 · Passer ses données dans l'appli, et les mises à jour (Sonnet)
- [x] L'appli a sa propre mémoire, séparée de la version web du téléphone : premier lancement → écran « Récupérer tes données » (importer la sauvegarde `.json` exportée depuis la version web). Vérifier que l'export contient bien les photos (IndexedDB `theta_v2_images`) ; sinon, les ajouter à l'export.
- [x] Export depuis l'appli par la feuille de partage Android (`@capacitor/filesystem` + `@capacitor/share`), puisqu'un téléchargement web ne marche pas dans l'appli.
- [x] Vérification de mise à jour : à l'ouverture (une fois par jour, si réseau), comparer `VERSION` avec la dernière Release ; bandeau « Nouvelle version : télécharger » qui ouvre la page de l'APK.
- **Tests** : premier lancement vide, import d'une vraie sauvegarde puis rechargement, export puis import.
- ⚠ Tant que l'étape 4 n'est pas faite, téléphone (appli) et ordinateurs (web) **ne se synchronisent pas** : le dire clairement à Xavier, dans Réglages aussi.

## Étape 4 · Google dans l'appli (repasser sur Opus)
Étape délicate : connexion, jetons, risque de doublons dans l'agenda.
- [x] Choisir et tester un plugin de connexion Google native qui rend un jeton d'accès (Agenda et Drive) ; créer le client OAuth Android (empreinte SHA-1 de la clé de l'étape 0) dans la console Google, avec un pas à pas pour Xavier.
- [x] Brancher ce jeton sur le `gTok` existant : la synchro (Agenda + Drive) marche ensuite sans changement.
- [x] Éviter le **double son** : réglage « Qui sonne pour les rappels ? » (l'appli Thêta, ou Google Agenda). Si c'est l'appli, les rappels envoyés à Google Agenda le sont sans alerte (`overrides: []`).
- **Tests** : deux appareils simulés (appli et web) avec Drive factice ; rappel créé d'un côté, modifié de l'autre.

##
- Plugin retenu : `@capgo/capacitor-social-login` ~7.20 (mode online, MainActivity modifiée par prepare-android.py). Empreinte SHA-1 de la clé : `D9:71:C6:42:6A:AC:F1:2F:D9:25:BC:51:3B:D2:03:B4:FC:D4:E0:2D`.

Étape 5 · Confort natif (Sonnet, au choix ensuite)
- [x] Partager vers Thêta depuis une autre appli (intent Android, remplace le `share_target`).
- [x] Dictée 🎙️ fiable (la reconnaissance vocale du navigateur marche mal dans l'appli : plugin natif).
- [x] Raccourcis de l'icône (Nouvelle tâche, Note…) (écran allumé : pas nécessaire pour l'instant).

## Après chaque étape
- Cocher la case ici, ligne « Nouveautés » dans le README, numéro de version, catalogue « Mes créations » (fiche Thêta : partie « Appli Android »).
- En fin de chantier : mettre à jour les skills outils-xavier (section 3, Thêta) avec l'arborescence `android-app/` et la règle de la clé de signature.
