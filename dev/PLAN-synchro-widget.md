# Thêta Android : synchro automatique et widget (plan)

Plan écrit le 05/12/2026 (Opus), à exécuter étape par étape (Sonnet).
Point de départ : Thêta **3.46.1**, branche `android` (identique à `main` ce jour-là).
Plan précédent (appli Android, étapes 0 à 5, terminé) : `dev/PLAN.md`.

## Décisions prises par Xavier (05/12/2026)
- **Rythme de synchro** : à l'ouverture, au retour dans l'appli, puis à intervalle **réglable** (1, 2, 5 ou 10 min ; **2 min par défaut**), propre à chaque appareil.
- **Conflit** (même élément modifié sur deux appareils entre deux synchros) : **la version la plus récente gagne, l'autre est gardée 30 jours** dans « Versions remplacées » et se restaure en un toucher. Jamais de perte silencieuse.
- **Widget, contenu** : tâches en retard, tâches du jour, rappels du jour, événements du jour, **au choix pour chaque widget** (une seule partie ou plusieurs ensemble ; on peut poser plusieurs widgets).
- **Widget, actions** : toucher une ligne l'ouvre dans Thêta ; **✓ pour cocher** sans ouvrir Thêta ; boutons **＋ Ajouter** et **🎙️ Dicter**. Chaque bouton s'active ou non **pour chaque widget**.

## Fiche d'identité du widget
- **Rôle** : voir d'un coup d'œil ce qui reste à faire aujourd'hui, et le cocher, sans ouvrir Thêta.
- **Quand** : à chaque déverrouillage du téléphone.
- **Où** : écran d'accueil Android (appli Thêta installée). Rien sur le web.
- **Écran n° 1** : la liste du jour (titre « Aujourd'hui · sam. 5 déc. »).
- **Ce qu'il ne fait pas** : modifier ou créer un élément (il ouvre Thêta pour ça), afficher la semaine (c'est l'écran Agenda), synchroniser avec Google (c'est Thêta, à l'ouverture).

## Constat (ce qui existe, ce qui manque)
### Synchro
- `sync(interactive)` (index.html) : 1. suppressions, 2-3 bis. envoi des événements, tâches et rappels à Google Agenda, 4. réception depuis Google, 5. `driveSync()` : fichier `Thêta - synchro.json` sur Drive, fusion élément par élément par `mergeRemote()` (le plus récent `updatedAt` gagne, suppressions par `S.tomb`), puis réécriture du fichier.
- Déclencheurs actuels : au démarrage, toutes les **2 min 30** (`setInterval` dans `init()`), au `visibilitychange`, et 1,5 s après chaque `save()` (`queueSync`). **Tous exigent `tokValid()`** : jeton Google encore valide.
- Dans l'appli, le jeton vient de `natifGoogleToken()` (natif.js) et dure **50 min**. Il n'est renouvelé qu'au retour dans l'appli (`gRenouveler`, appStateChange). Donc :
  - **démarrage à froid avec jeton expiré → aucune synchro** jusqu'à un retour dans l'appli ;
  - **appli restée ouverte plus de 50 min → le minuteur s'arrête** sans prévenir.
- `visibilitychange` n'est pas fiable dans la WebView Android : dans l'appli, se fier à `App.addListener('appStateChange')`.

### Deux risques réels trouvés dans le code (à corriger avant d'augmenter la fréquence)
1. **Écrasement pendant l'édition** : quand la version distante gagne, `mergeRemote()` remplace l'objet (`w={...r}`). Or les fiches (`taskSheet(x)`, etc.) gardent une référence à l'ancien objet : si une synchro passe pendant qu'une fiche est ouverte, « Enregistrer » écrit dans un objet détaché et **la modification est perdue**. Seul le minuteur vérifie `!sheetOpen` ; `queueSync`, `visibilitychange` et le retour dans l'appli ne le font pas.
2. **Doublons dans Google Agenda** : un rappel reçu par Drive sans `gid` (l'envoi à Google a échoué sur l'autre appareil) est remis en `pending` par l'étape 3 bis, puis envoyé ; l'autre appareil l'envoie aussi quand il retrouve le réseau → **deux événements « 🔔 » dans l'agenda**. Même risque, plus rare, pour les tâches et les événements créés dans Thêta.
3. (Mineur) Deux appareils qui écrivent le fichier Drive au même moment : l'un écrase l'écriture de l'autre, mais rien n'est perdu (chaque appareil garde ses éléments et les renvoie à la synchro suivante). On le garde tel quel, on le teste.

### Widget
- Rien n'existe. `prepare-android.py` régénère déjà `MainActivity.java` en entier (connexion Google) et patche le manifeste : c'est là qu'on branche le widget.
- Les calculs « du jour » existent en JS : `eventsOn(d)` (sans les masqués), `remOccurs(r,d)`, `remDone(r,d)`, filtres des tâches de l'écran Jour. Le widget ne recalcule rien en Java : **natif.js lui donne des listes toutes prêtes**, jour par jour.

## Choix techniques
- **Un point d'entrée unique** `autoSync(raison)` dans index.html : toutes les synchros automatiques (web et appli) y passent. Il décide : hors ligne, fiche ouverte, synchro en cours, jeton à renouveler.
- **Pas de synchro automatique pendant qu'une fiche est ouverte** ou qu'un champ de texte a le focus : elle est reportée à la fermeture de la fiche (`closeSheet`/`hideSheet`). En plus, `mergeRemote()` met à jour **l'objet existant** (`Object.assign` après avoir retiré les clés absentes) au lieu de le remplacer : double sécurité.
- **Versions remplacées** : stockées sur l'appareil seulement, clé `localStorage` `theta_v2_remplacees` (hors de `S`, donc ni synchronisées ni exportées), 30 jours, 300 au plus.
- **Anti-doublon Google** : avant chaque création (`POST`) d'une tâche, d'un rappel ou d'un événement créé dans Thêta, chercher dans l'agenda `privateExtendedProperty=moId=<id>` ; s'il existe, le reprendre (`PATCH`) au lieu d'en créer un autre. Les événements créés dans Thêta reçoivent `extendedProperties.private = {moType:'event', moId}` (l'importation, étape 4 de `sync`, ne doit **pas** les ignorer : seuls `task` et `reminder` sont sautés).
- **Widget = un petit plugin Capacitor maison `ThetaWidget`** (Java) plutôt que `@capacitor/preferences` : un seul appel `setData()` écrit les données ET redessine les widgets ; Preferences demanderait en plus un second mécanisme pour prévenir le widget. Même stockage (SharedPreferences, fichier `theta_widget`), aucune dépendance npm en plus.
- **Fichiers Java et XML dans `android-app/native/`** (dans le dépôt, lisibles et modifiables), **copiés** par `prepare-android.py` dans le projet `android/` régénéré. Pas de Java écrit dans des chaînes Python (sauf `MainActivity`, déjà là).
- **Liste défilante** : `RemoteViewsCompat.setRemoteAdapter(…, RemoteCollectionItems)` d'androidx.core (déjà inclus par Capacitor 7 ; vérifier la version dans `android/variables.gradle`, il faut core ≥ 1.8). Pas de `RemoteViewsService` à écrire.
- **Clics du widget** : un `PendingIntent` modèle (`FLAG_MUTABLE`) vers une activité invisible `ThetaWidgetActivity` (thème `@android:style/Theme.NoDisplay`, `excludeFromRecents`), qui selon l'extra : ouvre Thêta (`MainActivity`, `ACTION_VIEW`, uri `fr.xaviergougaud.theta://widget/...`), ou range un « ✓ » dans la file d'attente et redessine le widget, puis se ferme. Une activité, et non un BroadcastReceiver : Android 12+ interdit d'ouvrir une activité depuis un receiver.
- **Ouverture de Thêta depuis le widget** : `App.addListener('appUrlOpen')` et `App.getLaunchUrl()` (plugin `@capacitor/app` déjà installé). **Vérifier dans `node_modules/@capacitor/app/android`** que l'URL est bien transmise pour un intent explicite `ACTION_VIEW` ; sinon ajouter un `intent-filter` (scheme `fr.xaviergougaud.theta`) à `MainActivity` dans prepare-android.py.
- **Jour qui change** : natif.js écrit les listes des **7 prochains jours** ; le widget prend la date du téléphone. Mise à jour : `updatePeriodMillis` 30 min + une alarme (non exacte) à minuit + 1 min. Au-delà de 7 jours sans ouvrir Thêta : « Ouvre Thêta pour mettre à jour ».
- **Coût** : 0 €. Appels Google gratuits (quelques centaines par jour, très loin des quotas).

## Règles pour tout le chantier
- Petites retouches ciblées (`Edit`), jamais de réécriture de index.html. `node --check` sur natif.js et sur le script extrait d'index.html.
- **Une étape = une version** : `VERSION` (index.html) + `CACHE` (sw.js) + ligne « Nouveautés » dans le README + case cochée ici. Push **seulement sur `android`** (l'APK se construit tout seul) ; vérifier que le workflow GitHub Actions passe au vert (`gh api repos/xaviergougaud1-netizen/Theta-v2/actions/runs?branch=android&per_page=1`), lire le journal s'il échoue.
- **Rien sur `main` sans « publie »** de Xavier. ⚠ Les étapes 1, 2 et 3 modifient aussi la synchro **du web** : elles ne protègent vraiment que quand **les deux côtés** ont la nouvelle version. Après validation de l'étape 3 sur le téléphone, demander à Xavier s'il veut publier (`git push origin android:main` si `main` n'a pas divergé).
- **Ne jamais changer la clé de signature** ni les secrets GitHub. Ne jamais committer `android-app/android/` ni `android-app/www/`.
- **Aucune migration du format `S`**. Les nouveaux réglages ont une valeur par défaut dans `defaults().settings` (ou sont lus avec repli `?? valeur`). Les réglages propres à l'appareil (`syncEvery`, `widgets`) **ne vont pas** dans `SYNC_PREFS`.
- Tests Playwright à la largeur d'un téléphone (390 px), **avec des données** (une copie de sauvegarde réaliste dans le bloc-notes, jamais publiée) et **sans données** (premier lancement). Faux `window.Capacitor` avec faux plugins (`App`, `LocalNotifications`, `SocialLogin`, `ThetaWidget`) qui enregistrent les appels. Faux Google : `page.route()` sur `googleapis.com` (Agenda + Drive en mémoire, partagés entre deux pages pour simuler deux appareils).
- Vérifier à chaque étape que **le web ne change pas** de comportement (sans `window.Capacitor`) hormis ce que l'étape vise.
- Si une étape se révèle plus délicate que prévu (fusion, file d'actions), le dire et proposer de repasser sur Opus pour cette étape seulement.

---

## Étape 1 · Synchro sans écrasement + « Versions remplacées » (v3.47.0, web et appli) ✅ fait le 05/12/2026
Fichier : index.html. Tests : `node dev/tests/etape1.test.js` (faux Google partagé : `dev/tests/faux-google.js`, réutilisable aux étapes suivantes).
- [x] `autoSyncOk()` : faux si `sheetOpen`, si `document.activeElement` est un `INPUT`/`TEXTAREA` (hors recherche), si `syncing` ou hors ligne. `queueSync()`, le minuteur et `visibilitychange` passent par ce test ; si refusé à cause d'une fiche, poser `syncLater=true`, et relancer `queueSync()` 800 ms après la fermeture de la fiche (`hideSheet`).
- [x] `mergeRemote()` : quand la version distante gagne et qu'un objet local existe, **mettre à jour l'objet local en place** (supprimer ses clés absentes du distant, puis `Object.assign`), au lieu de `w={...r}`. Garder `sync`/`syncErr` comme aujourd'hui.
- [x] Détection de conflit dans `mergeRemote()` : soit `T = S.settings.lastDriveSync || 0`. Si **les deux** versions ont changé depuis `T` (`l.updatedAt > T` et `r.updatedAt > T`) et diffèrent (`recKey`), la perdante est copiée dans `theta_v2_remplacees` : `{c: collection, id, titre, at: Date.now(), quand: updatedAt de la perdante, de: 'cet appareil' | 'autre appareil', rec: copie}`. Idem quand une **suppression** l'emporte sur une modification faite depuis `T` (la version modifiée est gardée).
- [x] Ajouter `appV: VERSION` dans `syncPayload()` (lu par personne pour l'instant, sert au diagnostic).
- [x] Plus › Google Agenda › Sauvegarde Google Drive : ligne « 🗂️ Versions remplacées (N) » (masquée si 0) → fiche : liste (icône du type, titre, « remplacée le … · venait de … »), bouton **Restaurer** (remet la copie à sa place, `updatedAt = now`, retire la pierre tombale `S.tomb[c+':'+id]` si elle existe, `save()`, toast « Restauré : … ») et **Oublier**. Purge automatique au-delà de 30 jours / 300 entrées.
- **Tests (Playwright, 2 pages + faux Drive commun)** : même tâche modifiée sur A puis B → B gagne, la version A est dans « Versions remplacées » de l'appareil qui a perdu sa version ; Restaurer → la version A revient sur les deux après synchro. Suppression sur A + modification sur B → copie gardée. Fiche ouverte sur A pendant qu'une synchro reçoit une modification de la même tâche → aucune synchro avant fermeture, puis « Enregistrer » garde la saisie et la synchro suivante l'envoie. Premier lancement vide qui se synchronise → récupère tout, n'efface rien sur Drive. Rechargement avec données : rien ne change.
- Corrigé en v3.47.1/3.47.2 (retours de test) : la recherche de mise à jour de l'appli (bouton dans Réglages) et **les tâches datées qui passent aussi par Google Agenda** : l'agenda gardait la version perdante et l'autre appareil la relisait. La gagnante est maintenant renvoyée à l'agenda (`needPush`). Test : `dev/tests/etape1-agenda.test.js`.
- **Xavier teste (téléphone + ordi)** :
  1. Sur l'ordi, renomme une tâche « Essai A ». Sans synchroniser le téléphone, renomme la même tâche « Essai B » sur le téléphone.
  2. Synchronise l'ordi, puis le téléphone : la tâche s'appelle « Essai B » partout.
  3. **Sur l'appareil qui a synchronisé en second** (ici le téléphone, celui qui a vu les deux versions) : Plus › Google Agenda › 🗂️ Versions remplacées : « Essai A » y est. Touche Restaurer : après synchro, « Essai A » revient aussi sur l'ordi. (La copie n'est gardée que sur l'appareil qui détecte le conflit.)
  4. Ouvre une tâche dans l'appli, attends 3 minutes fiche ouverte, enregistre : ta saisie est bien là.

## Étape 2 · Plus de doublons dans Google Agenda (v3.48.0, web et appli) ✅ fait le 05/12/2026
Fichier : index.html (fonction `sync`). Tests : `node dev/tests/etape2.test.js`.
- [x] `gCreate(cal, moId, body)` (cherche par `moId`, met à jour ou crée) : `GET /calendars/{cal}/events?privateExtendedProperty=moId%3D{id}&showDeleted=false&maxResults=5` ; renvoie le premier `id` trouvé ou `null`.
- [x] Avant chaque `POST` des étapes 2 (événements créés dans Thêta), 3 (tâches) et 3 bis (rappels) : si `gFindByMoId` trouve l'événement, faire un `PATCH` dessus et garder ce `gid`. S'il en trouve plusieurs, garder le premier et supprimer les autres (ce sont des doublons créés par Thêta).
- [x] `gEventBody(e)` : pour un événement créé dans Thêta (`source==='local'` ou sans `gid`), ajouter `extendedProperties:{private:{moType:'event',moId:e.id}}`. Vérifier que l'étape 4 (réception) ne saute que `task` et `reminder`.
- **Tests (faux Agenda)** : rappel arrivé par Drive sans `gid` sur B pendant que A l'a déjà créé → B le retrouve et ne crée rien (1 seul événement dans le faux agenda) ; idem tâche ; événement créé dans Thêta puis reçu par l'autre appareil → 1 seul ; deux doublons existants → il en reste un. Synchro normale inchangée (créations, modifications, suppressions).
- **Xavier teste** :
  1. Mode avion sur le téléphone, crée un rappel « Doublon ? » pour demain 9 h dans l'appli.
  2. Sur l'ordi, synchronise (le rappel n'y est pas encore : normal). Retire le mode avion, ouvre l'appli, attends la synchro, puis resynchronise l'ordi.
  3. Dans Google Agenda : **un seul** « 🔔 Doublon ? » demain à 9 h.

## Étape 3 · Synchro automatique dans l'appli (v3.49.0) ✅ fait le 05/12/2026
Fichiers : index.html (petites retouches), natif.js. Tests : `node dev/tests/etape3.test.js` (horloge simulée).
- [x] Réglage `syncEvery` (minutes : 1, 2, 5, 10 ; défaut **2**), propre à l'appareil (pas dans `SYNC_PREFS`), dans Plus › Google Agenda › Options, sous « Synchro automatique ». Le minuteur d'`init()` (aujourd'hui 150 000 ms fixes) suit ce réglage, web compris : `setTimeout` relancé à chaque tour, pour prendre en compte un changement sans recharger.
- [x] `autoSync(raison)` dans index.html (raisons : `ouverture`, `retour`, `minuteur`, `reseau`, `modif`) : conditions de l'étape 1 + `S.settings.clientId && S.settings.autoSync`. Si `tokValid()` → `sync(false)`. Sinon, **dans l'appli seulement** (`window.THETA_NATIVE`) : renouveler la session (`getToken(true,true)`, au plus une fois toutes les 10 min, arrêt jusqu'au prochain retour si « Connexion annulée ») puis `sync(false)`. Sur le web, sans jeton : ne rien faire (le bandeau 🟡 existant reste). Écart minimal de 20 s entre deux synchros automatiques, sauf `modif`.
- [x] Événement `online` → `autoSync('reseau')`.
- [x] natif.js : remplacer `gRenouveler` par des appels à `autoSync` : au démarrage (2 s après `load`), à `appStateChange` actif (`retour`). Dans l'appli, **arrêter le minuteur quand l'appli passe en arrière-plan** et le relancer au retour (la WebView peut garder des minuteurs).
- [x] Indicateur discret sur l'écran Jour, sous la date (masqué si Google n'est pas configuré) : « ✓ Synchronisé · 14:32 », « ↻ Synchro… », « ☁️ Hors ligne », « 🟡 Session Google à rouvrir » (toucher → `getToken(true,true)` + synchro). Il remplace le bandeau existant quand celui-ci ne signale qu'une session expirée (garder le bandeau « accès Drive manquant »).
- **Tests (faux Capacitor + faux Google)** : démarrage à froid avec jeton expiré → 1 renouvellement puis 1 synchro ; appli ouverte 60 min (horloge simulée `page.clock`) → synchros régulières, renouvellement à l'expiration ; `appStateChange` arrière-plan → plus de synchro ; retour → 1 synchro ; `syncEvery` 1, 2, 5, 10 ; fiche ouverte → reportée ; hors ligne → aucune requête ; « Connexion annulée » → pas de boucle. Web : minuteur suit `syncEvery`, pas de renouvellement sans geste.
- **Xavier teste** :
  1. Plus › Google Agenda › Options : choisis « toutes les 1 min ».
  2. Sur l'ordi, crée une tâche « Synchro auto » pour aujourd'hui. Sur le téléphone, appli ouverte sur Jour, sans rien toucher : elle apparaît en moins de 2 minutes ; l'indicateur affiche l'heure.
  3. Ferme l'appli (glisse-la hors des applis récentes). Crée « Synchro 2 » sur l'ordi. Rouvre l'appli : elle apparaît en quelques secondes.
  4. Laisse l'appli en arrière-plan plus d'une heure, reviens : l'indicateur repasse à « ✓ Synchronisé » sans que tu aies touché « Synchroniser ».
  5. Mode avion : l'indicateur dit « ☁️ Hors ligne » ; retire-le : synchro seule.
  6. Remets le réglage sur 2 min.
- ➜ **Après validation : proposer « publie »** (les étapes 1 à 3 protègent aussi le web).

## Étape 4 · Widget du jour, en lecture (v3.50.0) ✅
Fichiers : natif.js, `android-app/native/` (nouveau), `android-app/prepare-android.py`.
- [x] `android-app/native/java/fr/xaviergougaud/theta/` :
  - `ThetaWidgetPlugin.java` : plugin Capacitor `ThetaWidget`, méthodes `setData({json})` (écrit `data` dans les SharedPreferences `theta_widget`, puis redessine tous les widgets) et `getWidgetIds()`.
  - `ThetaWidgetProvider.java` (`AppWidgetProvider`) : `onUpdate` dessine chaque widget ; programme l'alarme de minuit + 1 min ; titre « Aujourd'hui · sam. 5 déc. » (locale française), liste par `RemoteViewsCompat.setRemoteAdapter` ; ligne : pastille de couleur (retard rouge, tâche, rappel 🔔, événement) + heure + titre ; état vide « Rien de prévu aujourd'hui 🎉 » ; en bas, petit « mis à jour à 14:32 ». Données absentes pour aujourd'hui → « Ouvre Thêta pour mettre à jour ».
  - `ThetaWidgetActivity.java` (invisible) : extra `go` = `open` → démarre `MainActivity` avec `ACTION_VIEW` + uri `fr.xaviergougaud.theta://widget/open?k=tache|rappel|evt&id=…&day=…`, puis `finish()`.
- [x] `android-app/native/res/` : `layout/theta_widget.xml`, `layout/theta_widget_row.xml`, `xml/theta_widget_info.xml` (taille par défaut 4 × 2 cases, redimensionnable, `updatePeriodMillis` 1 800 000, `previewLayout`), `drawable/theta_widget_bg.xml` (fond sombre arrondi aux couleurs de Thêta, 90 % opaque). Textes de l'interface en français.
- [x] `prepare-android.py` : copier `native/java` et `native/res` dans `android/app/src/main/` ; déclarer le `<receiver>` (avec `APPWIDGET_UPDATE` et l'action d'alarme) et l'`<activity>` invisible dans le manifeste ; dans `MainActivity`, ajouter `onCreate` avec `registerPlugin(ThetaWidgetPlugin.class)` **avant** `super.onCreate`. Arrêt net (`sys.exit` avec message) si un motif attendu manque, comme le reste du script. Ne rien changer à la signature.
- [x] natif.js : `widgetData()` (fonction pure, testable) → `{v:1, gen: ISO, days: {'AAAA-MM-JJ': {retard:[…], taches:[…], rappels:[…], evts:[…]}}}` pour aujourd'hui + 6 jours, en réutilisant les calculs de l'écran Jour (`eventsOn(d)` sans les masqués, `remOccurs`/`remDone`, tâches non faites datées du jour, retard = date passée non faite, seulement pour aujourd'hui). Chaque ligne : `{k, id, t (titre ≤ 80 car.), h (heure ou ''), fin (heure de fin pour les événements)}`. 40 lignes au plus par partie et par jour.
- [x] `envoyerWidget()` : appelle `ThetaWidget.setData` seulement si le JSON a changé ; déclenchée 2 s après chaque `save()` (même accroche que les rappels), au démarrage, après chaque synchro, au passage en arrière-plan, et au changement de jour.
- [x] natif.js : `appUrlOpen` + `getLaunchUrl()` → `widget/open` : écran Jour sur le bon jour, ligne mise en évidence (généraliser `surligner()` aux tâches et événements).
- **Tests** : Playwright avec faux `ThetaWidget` : contenu de `widgetData()` (rappel quotidien, semaine, jours choisis, rappel fait aujourd'hui exclu, tâche faite exclue, retard seulement aujourd'hui, événement masqué exclu, événement sur plusieurs jours, 0 élément, plus de 40) ; `setData` pas rappelé si rien n'a changé ; `appUrlOpen` ouvre Jour et surligne. Sur le web : `widgetData` jamais appelé. Le workflow Android passe au vert (c'est le test de compilation Java).
- **Xavier teste** :
  1. Installe l'APK 3.50.0 par-dessus (le bandeau « Nouvelle version » de Thêta).
  2. Appui long sur l'écran d'accueil › Widgets › Thêta › pose « Thêta · Aujourd'hui ». Agrandis-le à ta convenance.
  3. Il montre les tâches, rappels et événements du jour. Touche une tâche : Thêta s'ouvre sur Jour, la tâche entourée.
  4. Dans Thêta, ajoute une tâche pour aujourd'hui, reviens à l'accueil : elle est dans le widget (quelques secondes).
  5. Le lendemain matin, sans ouvrir Thêta : le widget montre le nouveau jour.
  6. Mode sombre et mode clair du téléphone : texte lisible.

Notes de réalisation (v3.50.0) :
- Liste en `RemoteViewsService` (API d'Android, pas `RemoteViewsCompat` : la bibliothèque androidx n'est pas joignable ici pour vérifier) ; 2 types de lignes : titre de partie (« En retard · 2 ») et ligne (pastille ● de couleur, heure, titre). L'adresse de la liste contient la date : Android la recrée au changement de jour.
- Pied « Mis à jour à 14:32 » : heure du dernier envoi ; envoi seulement si le contenu change, ou au passage en arrière-plan s'il date de plus de 15 min.
- Retard : date « jj/mm » dans la colonne de l'heure ; rappels en retard préfixés 🔔.
- Vérification Java hors SDK : javac avec android-all 15 (Robolectric) + Capacitor core 7.6.11 + petits substituts (androidx, social login, R tiré des XML) ; `prepare-android.py` essayé deux fois de suite sur un faux projet (idempotent).
- Test `etape3` : la page rechargée voit parfois un localStorage vide (course de Chromium sur file://, déjà présente avant) → fonction `recharger()` dans le test.

## Étape 5 · Widget paramétrable, ＋ et 🎙️ (v3.51.0) ✅
Fichiers : natif.js, index.html (Réglages, petit crochet), `android-app/native/`, prepare-android.py.
- [x] Réglage par widget, propre à l'appareil : `S.settings.widgets = {[idWidget]: {parts:['retard','taches','rappels','evts'], ordre, titre:'', fond:'sombre'|'clair'|'transparent', chk:true, plus:true, micro:true}}` + `S.settings.widgetDefaut` (même forme) pour les nouveaux widgets. Envoyé au plugin par `ThetaWidget.setConfigs({json})` (SharedPreferences `theta_widget`, clé `configs`) ; un widget sans réglage prend `widgetDefaut` (par défaut : les 4 parties, ✓, ＋ et 🎙️).
- [x] Réglages › 🧩 Widgets (section repliable, seulement dans l'appli) : « Par défaut » puis un bloc par widget posé (`getWidgetIds()`), nommé par son titre ou « Widget 1, 2… » : cases des parties (au moins une), ordre des parties (flèches ↑ ↓ au doigt), titre libre (vide = « Aujourd'hui »), fond, cases ✓ / ＋ / 🎙️. Aperçu en direct au-dessus des options (HTML qui imite le widget). Aide : « Pour un widget par partie, pose plusieurs widgets et choisis une partie dans chacun. »
- [x] Ouvrir ces réglages depuis le widget : `theta_widget_info.xml` avec `android:configure` = `ThetaWidgetActivity` et `widgetFeatures="reconfigurable|configuration_optional"` (Android 12+ : appui long sur le widget › ✏️ Paramètres). L'activité renvoie `RESULT_OK` + `EXTRA_APPWIDGET_ID` puis ouvre `fr.xaviergougaud.theta://widget/reglages?id=N` → Thêta ouvre directement le bloc de ce widget. Ajouter aussi une petite ⚙ dans l'en-tête du widget (Android 11 et moins n'ont pas l'appui long).
- [x] En-tête du widget : boutons ＋ et 🎙️ (selon le réglage) → `widget/ajouter` et `widget/dicter` → réutiliser `raccourci()` de natif.js (`A.quickAdd()`, `A.mic`).
- [x] Provider : ne dessine que les parties choisies, dans l'ordre choisi, avec un petit intertitre par partie quand il y en a plusieurs ; fond selon le réglage.
- **Tests** : configurations seule partie / plusieurs / ordre inversé ; deux widgets aux réglages différents (faux `getWidgetIds` → [11, 12]) ; widget inconnu → défaut ; uris `widget/reglages`, `widget/ajouter`, `widget/dicter` ; réglages hors de `SYNC_PREFS` (ne partent pas sur Drive) ; rechargement : réglages conservés. Workflow au vert.
- **Xavier teste** :
  1. Pose un 2e widget Thêta. Appui long dessus › ✏️ (ou ⚙) : Thêta s'ouvre sur ses réglages.
  2. Garde seulement « Événements », titre « Agenda », fond transparent : le widget change en quelques secondes.
  3. Sur le 1er widget, garde « Tâches en retard » et « Tâches du jour », retire 🎙️.
  4. Touche ＋ sur un widget : menu Ajouter. Touche 🎙️ : la dictée démarre.

Notes de réalisation (v3.51.0) :
- Réglages stockés `{ordre:[4 parties], parts:[choisies], titre, fond, chk, plus, micro}` ; Java : `ThetaWidgetCfg` (lecture, repli sur « defaut »). L'en-tête du widget : zone titre (ouvre Jour), ＋, 🎙️, ⚙ (toujours là).
- Configuration : activité séparée `ThetaWidgetConfig` (exportée, filtre APPWIDGET_CONFIGURE) ; `ThetaWidgetActivity` reste non exportée (elle servira au ✓ de l'étape 6). Avant Android 12, poser le widget ouvre ses réglages dans Thêta (le widget est quand même ajouté).
- Dans natif.js, `C` désigne Capacitor : index.html expose ses gestionnaires « change » en `window.THETA_C` (seul changement d'index.html avec VERSION).
- Fond transparent : voile noir à 25 % pour garder le texte lisible.
- Tests : `recharger()` mis en commun dans `faux-google.js` (course du localStorage au rechargement).

## Étape 6 · Cocher ✓ depuis le widget (v3.52.0) ✅
Étape délicate (file d'actions appliquée plus tard) : relire l'étape 2 de `dev/PLAN.md` (actions des notifications), même principe.
- [x] Ligne du widget : bouton ✓ (si `chk`), pas sur les événements. Clic → `ThetaWidgetActivity` avec `go=fait` + `k`, `id`, `day` : ajoute `{k,id,day,at}` à la file `actions` (SharedPreferences `theta_widget`), retire la ligne des données en cache (elle disparaît aussitôt), redessine, `finish()` sans ouvrir Thêta.
- [x] Plugin : `takeActions()` rend la file **et la vide** dans la même opération (synchronisée).
- [x] natif.js : au démarrage et à chaque retour, `takeActions()` puis, pour chaque action, **seulement si pas déjà fait** : tâche → `A.toggleTask(id)` (gère les tâches répétées ; ne pas laisser le toast « Annuler » proposer d'annuler 5 actions d'un coup : un seul toast récapitulatif « ✓ 3 éléments cochés depuis le widget ») ; rappel → même chemin que le « ✓ Fait » des notifications (`A.toggleRem(id,{dataset:{v:day}})`). Élément supprimé entre-temps → ignoré. Puis `save()` (→ synchro, rappels natifs replanifiés, widget réécrit).
- [x] Aide dans Réglages › 🧩 Widgets : « Un élément coché depuis le widget est enregistré à la prochaine ouverture de Thêta (puis envoyé à tes autres appareils). »
- **Tests** : file avec tâche simple, tâche répétée, rappel unique, rappel quotidien (le bon `day`), même action deux fois → appliquée une fois, élément supprimé → ignoré, élément déjà coché dans Thêta → rien ; file vide → rien ; notifications natives replanifiées sans le rappel coché. Workflow au vert.
- **Xavier teste** :
  1. Coche ✓ une tâche dans le widget : elle disparaît du widget, Thêta ne s'ouvre pas.
  2. Coche ✓ un rappel quotidien.
  3. Ouvre Thêta : toast « ✓ 2 éléments cochés depuis le widget » ; la tâche est faite, le rappel est fait aujourd'hui et revient demain.
  4. Sur l'ordi, après synchro : la tâche est faite aussi.
  5. Le rappel coché ne sonne plus aujourd'hui.

Notes de réalisation (v3.52.0) :
- Le ✓ passe par `ThetaWidgetActivity` (non exportée, `go=fait`) → `ThetaWidgetProvider.cocher()` : file `actions` + retrait de la ligne (`retirer()`, fonction pure : tâche de tous les jours, rappel du seul jour coché), le tout sous un verrou ; `prendre()` lit et vide la file sous le même verrou.
- natif.js `appliquerActions()` : au démarrage (avant le premier envoi au widget) et à chaque retour ; toasts de `toggleTask` coupés le temps du traitement, puis un seul message ; ensuite le widget est réécrit depuis l'état de Thêta.
- Réglage « ✓ Cocher depuis le widget » par widget (champ `chk`, prévu dès l'étape 5).
- v3.52.1 : le ✓ ouvrait Thêta. Cause : à la fusion (`Intent.fillIn`), Android garde les extras du **modèle** ; le modèle portait `go=open`, qui écrasait le `go=fait` du bouton. Le modèle n'a plus d'extras (vérifié avec le vrai `Intent` d'android-all).

## Étape 7 · Widget : jours suivants, masquer, annuler (v3.53.0) ✅
- ‹ › dans l'en-tête (diffusion `NAV` vers le provider ; décalage 0 à 6 par widget, remis à 0 le lendemain ; ▶ seulement si Thêta a envoyé le jour suivant) ; le titre ouvre Thêta sur le jour affiché (`widget/open?day=`).
- ✓ (tâche, rappel) et ✕ (événement) en **deux touchers** : 1er toucher = « arme » la ligne 4 s (« Sûr ? » orange, préférence `arm`) ; 2e toucher = `confirmer()` : la ligne est cachée (liste `retires`), tâche/rappel entrent dans la file `actions` de Thêta (inchangé), `dernier` mémorise l'action 6 s pour la barre « ↩ Annuler » (`annuler()` retire la ligne cachée ET l'entrée de la file, tant que Thêta ne l'a pas prise).
- Événement masqué : **seulement dans le widget** et pour ce jour-là (clé `evt|id|jour`) ; Thêta n'est pas modifié (pas de `hidEv`). Tâche : cachée sur tous les jours (même id) ; rappel : ce jour-là.
- Redessin à la fin des délais : `Handler` (processus) + alarme de secours `RAFRAICHIR`. `prendre()` (Thêta ouvert) vide la file et oublie les tâches/rappels cachés (Thêta les a appliqués) mais garde les événements masqués ; purge des entrées passées.
- Vérifié hors appareil : compilation javac + logique pure (filtre, purge, annulation, titres) sur la JVM ; le comportement réel des PendingIntent/alarmes se teste sur le téléphone.

## Après chaque étape
- Cocher la case ici, ligne « Nouveautés » dans le README, `VERSION` + `CACHE`.
- Catalogue « Mes créations » (fiche Thêta, partie « Appli Android ») : nouvelle version.
- Fin de chantier : mettre à jour le skill outils-xavier (section 3, Thêta) : `android-app/native/` (fichiers Java du widget copiés par prepare-android.py), plugin maison `ThetaWidget`, `autoSync()` point d'entrée unique de la synchro, `theta_v2_remplacees`.

## Idées pour plus tard (hors plan)
- Bouton « Chercher les doublons » dans Google Agenda (nettoyer ceux créés avant l'étape 2).
- Synchro en arrière-plan appli fermée (WorkManager) : le widget serait à jour même sans ouvrir Thêta. Délicat : la connexion Google native ne marche qu'appli ouverte.
- Widget « Prochain rappel » 2 × 1 (une seule ligne, grande).
