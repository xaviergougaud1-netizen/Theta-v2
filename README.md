# Thêta — v3.1

Web-app personnelle, 100 % locale, hors ligne, installable sur Android.


## Nouveautés v3.65.0
**Agenda : la semaine tient sur un écran.** La grille se resserre à la hauteur du téléphone (toute la journée visible sans faire défiler), les titres passent sur plusieurs lignes, et les créneaux de classe restent en fond sans couper les colonnes. Pince à deux doigts pour agrandir (zoom propre à la vue Semaine). Les tâches de la semaine restent listées en dessous. Réglable : Réglages › Organisation de la journée › « Semaine sur un écran ».

## Nouveautés v3.64.0
**Bouton lien dans la barre.** Dans Réglages › Onglets et icônes, colle l'adresse d'une page : un bouton (nom et icône au choix) apparaît à côté de « Plus » et l'ouvre en un toucher. Sans adresse, rien ne change.

## Nouveautés v3.63.0
**Appli Android : les boutons du téléphone disparaissent dans Thêta.** Retour, accueil et applis récentes (◁ ○ □) sont masqués ; glisse le doigt depuis le bas de l'écran pour les revoir quelques secondes. Réglable : Réglages › 📱 Écran du téléphone. Rien ne change sur le web.

## Nouveautés v3.62.0
**Notes entre appareils : plus de blocage silencieux.** Sur Jour, Tâches et Notes, un bandeau « 🟡 3 modifications pas encore envoyées à tes autres appareils · Envoyer » apparaît quand la session Google est fermée, que l'accès Drive manque ou que Drive refuse ; un toucher relance l'envoi. L'indicateur n'affiche plus « ✓ Synchronisé » si les notes ne sont pas parties, et donne le jour si ce n'est pas aujourd'hui.
**Une erreur de Google Agenda ne bloque plus les notes** (agenda supprimé ou refusé, par exemple). « Autoriser » l'accès Drive envoie aussi les notes en attente. Changer l'identifiant Google oublie l'ancien fichier de synchro.

## Nouveautés v3.61.0
**« 🧭 Faire le point » sur les retards.** Au-dessus de « En retard » (écrans Jour et Tâches), un bouton montre les retards un par un, avec de gros choix : Fait, Aujourd'hui, Demain, un jour dans la semaine, Sans date, Supprimer, ou Passer. Chaque choix est enregistré tout de suite et « ↩ Annuler » revient en arrière, autant de fois que nécessaire. Sur l'écran Jour, les rappels en retard sont compris. Une tâche remise à aujourd'hui dont l'heure est passée perd son heure ; supprimer une tâche répétée demande confirmation.
**Boutons plus faciles à toucher.** La zone sensible des cases à cocher, de ↪, de ＋ et des titres repliables est plus grande que leur dessin.
**Textes.** Thêta te tutoie partout ; « 1 tâche faite sur 3 » remplace « 1 / 3 tâches accomplie ».

## Nouveautés v3.60.0
**Agenda : « Annuler » après un geste.** Après avoir déplacé (appui long + glisser) ou changé la durée (barre du bas) d'un événement ou d'une tâche, le message en bas propose « Annuler » pendant quelques secondes : l'élément reprend sa place et sa durée d'avant (et repart à la synchro).

## Nouveautés v3.59.0
**Widget : grille horaire.** Dans Réglages › 🧩 Widgets, « Affichage : Grille horaire » (par widget). Le widget montre une ligne par créneau (30 min ou 1 h) entre ton début et ta fin de journée : les événements, tâches avec heure et rappels en blocs colorés (titre à l'heure de début, bande qui se prolonge ensuite, « +1 » si deux se chevauchent), les événements sans heure sur une ligne « Journée ». **Toucher un créneau libre (＋)** ouvre Thêta sur « Nouvel événement » à ce jour et cette heure ; toucher un bloc ouvre Thêta sur l'élément. La grille s'ouvre sur l'heure actuelle (aujourd'hui) et suit les flèches ‹ › du widget. Les ✓/✕ ne sont pas dans la grille (reste en affichage Liste). Code : `ThetaWidgetGrille.java` (logique pure, testée hors Android).

## Nouveautés v3.58.0
**Widget : bouton 📅 « Nouvel événement ».** Dans l'en-tête du widget, à côté de ＋ et 🎙️ : ouvre Thêta sur la fiche « Nouvel événement » au prochain créneau libre d'aujourd'hui. Il se retire widget par widget dans Réglages › 🧩 Widgets (« 📅 Bouton Nouvel événement »).

## Nouveautés v3.57.0
**Appli Android : « Nouvel événement » au prochain créneau libre.** Appui long sur l'icône de Thêta › « Nouvel événement » : la fiche s'ouvre aujourd'hui, au prochain quart d'heure libre (après les événements qui se chevauchent), avec la durée par défaut. Le lien interne `widget/evenement` fait la même chose, prêt pour un futur bouton de widget.

## Nouveautés v3.56.0
**Agenda : zoom, glisser en semaine, durées habituelles.** Pince la grille horaire à deux doigts (Jour ou Semaine) pour zoomer ou dézoomer (50 à 300 %), centré entre tes doigts ; réglage aussi dans Réglages › « Zoom de l'agenda ». Dans la vue Semaine, tire (doigt : appui long d'abord) sur une colonne pour créer un événement, comme en vue Jour. Quand tu tapes le titre d'un nouvel événement déjà créé au moins 2 fois, la fin reprend la durée la plus fréquente (« ⏱ Durée habituelle ») tant que tu n'as pas réglé la fin toi-même.

## Nouveautés v3.55.0
**Agenda : créer en tirant, durées rapides, pas réglable.** Dans l'agenda Jour, tire sur un créneau libre (souris : tirer ; doigt : appui long puis tirer) : un cadre montre l'horaire et la durée, et la fiche « Nouvel événement » s'ouvre avec début et fin remplis. Dans la fiche d'un événement, des boutons 15 min · 30 min · 1 h · 2 h règlent la fin à partir du début. Nouveau réglage « Pas de l'agenda » (5, 15 ou 30 min) pour déplacer, tirer la durée et toucher un créneau.

## Nouveautés v3.54.0
**Agenda : l'heure suit ton doigt, la durée ne bouge plus toute seule.** Toucher un créneau libre de l'agenda Jour ouvre « Nouvel événement » à l'heure touchée (au quart d'heure), et non plus au début du créneau libre. Un nouvel événement dure **30 min** par défaut (réglable : Réglages › Organisation de la journée › « Durée par défaut d'un événement »), partout (agenda, saisie rapide, synchro Google). Poignée de durée : un simple toucher ne change plus rien (il faut tirer d'au moins 12 px), et elle n'apparaît que sur les créneaux assez hauts.

## Nouveautés v3.53.0
**Widget : jours suivants, masquer, annuler.** Deux flèches ‹ › dans l'en-tête du widget passent aux jours suivants (jusqu'à 6 jours à l'avance ; le widget revient sur aujourd'hui le lendemain) ; toucher le titre ouvre Thêta sur le jour affiché. Chaque ligne a maintenant un bouton : ✓ pour une tâche ou un rappel, ✕ pour un événement. **Deux touchers pour éviter les fausses manœuvres** : le premier affiche « Sûr ? » pendant 4 secondes, le second fait disparaître la ligne. Une barre « ↩ Annuler » reste ensuite 6 secondes en bas du widget. Un événement masqué ✕ disparaît seulement du widget, pour ce jour-là : il reste dans Thêta. Les ✓ sont toujours enregistrés par Thêta à sa prochaine ouverture. Les boutons se retirent par widget (Réglages › 🧩 Widgets).

## Nouveautés v3.52.1
**Widget : le ✓ coche vraiment.** Toucher ✓ dans le widget ouvrait Thêta au lieu de cocher : c'est corrigé (la ligne disparaît du widget, Thêta ne s'ouvre pas).

## Nouveautés v3.52.0
**Cocher ✓ depuis le widget.** Chaque tâche et chaque rappel du widget a un bouton ✓ : la ligne disparaît aussitôt, sans ouvrir Thêta (petit message « ✓ Fait »). À la prochaine ouverture de Thêta (ou au retour dans l'appli), les éléments cochés sont enregistrés : la tâche est faite (une tâche répétée crée la suivante), le rappel est fait pour ce jour-là (un rappel quotidien revient le lendemain et ne sonne plus aujourd'hui), puis tout part vers tes autres appareils à la synchro. Un seul message récapitulatif : « ✓ 2 éléments cochés depuis le widget ». Le bouton ✓ se retire widget par widget dans Réglages › 🧩 Widgets.

## Nouveautés v3.51.0
**Widget paramétrable, avec ＋ et 🎙️.** Chaque widget Thêta a ses propres réglages : Réglages › 🧩 Widgets (dans l'appli), ou directement depuis le widget (⚙ dans son en-tête, ou appui long › ✏️ sur Android 12 et plus). On y choisit les parties affichées (En retard, Rappels, Événements, Tâches : une seule ou plusieurs) et leur ordre (flèches ↑ ↓), un titre (« Agenda »…), le fond (sombre, clair ou transparent) et les boutons ＋ Ajouter et 🎙️ Dicter, avec un aperçu en direct. Pour un widget par partie, pose plusieurs widgets. Un réglage « Par défaut » vaut pour les nouveaux widgets. Ces réglages restent propres au téléphone.

## Nouveautés v3.50.0
**Widget « Thêta · Aujourd'hui » (appli Android).** Appui long sur l'écran d'accueil › Widgets › Thêta : un widget (4 × 2 cases, redimensionnable) montre la journée en cours : en retard, rappels, événements (sans les masqués) et tâches, chacun avec sa pastille de couleur et son heure. Toucher une ligne ouvre Thêta sur l'écran Jour, la ligne entourée ; toucher le titre ouvre Jour. Il se met à jour quelques secondes après chaque modification ou synchro, et passe tout seul au nouveau jour après minuit, même sans ouvrir Thêta (les 7 prochains jours sont déjà calculés). Fond sombre, lisible en mode clair comme en mode sombre.

## Nouveautés v3.49.1
**Indicateur de synchro : « ☁️ Hors ligne » fiable dans l'appli.** Le navigateur intégré d'Android signale mal la perte de réseau (mode avion) : l'indicateur s'appuie maintenant aussi sur l'échec réel de la synchro, et se rafraîchit à chaque tour du minuteur. Une synchro automatique qui échoue faute de réseau n'affiche plus de message d'erreur « Failed to fetch ».

## Nouveautés v3.49.0
**Synchro automatique dans l'appli.** Thêta se synchronise (Agenda + Drive) à l'ouverture, au retour dans l'appli, après chaque modification et toutes les 1, 2, 5 ou 10 minutes tant qu'elle est ouverte : Plus › Google Agenda › Options › « Synchro automatique : toutes les » (2 min par défaut, propre à l'appareil, web compris). Dans l'appli Android, la session Google (1 h) est renouvelée toute seule, au démarrage comme en cours d'utilisation, et le minuteur s'arrête quand l'appli passe en arrière-plan. Pas de synchro pendant qu'une fiche est ouverte ou qu'on tape un texte. Nouvel indicateur sous la date de l'écran Jour : « ✓ Synchronisé · 14:32 », « ↻ Synchro… », « ☁️ Hors ligne » ou « 🟡 Session Google à rouvrir » (toucher pour synchroniser). Il remplace le bandeau « Synchro en pause ».

## Nouveautés v3.48.0
**Plus de doublons dans Google Agenda.** Avant de créer une tâche, un rappel ou un événement dans l'agenda, Thêta cherche s'il y existe déjà (identifiant Thêta `moId`) : si oui, il le met à jour au lieu d'en créer un second, et supprime les doublons éventuels. Les événements créés dans Thêta portent désormais cet identifiant. Effet : un rappel créé hors ligne sur un appareil, puis reçu par un autre avant l'envoi à Google, ne donne plus deux « 🔔 ». Les doublons déjà présents ne sont pas nettoyés.

## Nouveautés v3.47.2
**Synchro : la version gagnante ne se fait plus écraser par Google Agenda.** Quand deux appareils modifiaient la même tâche, l'appareil qui avait déjà envoyé sa version à l'agenda la laissait là ; l'autre appareil la relisait ensuite depuis l'agenda et revenait à la version perdante (« Essai B partout » alors que « Essai A » était plus récent). Désormais la version gagnante est renvoyée à l'agenda juste après la fusion.

## Nouveautés v3.47.1
**Appli Android : mise à jour plus fiable.** Une erreur de GitHub (réseau, limite d'appels) ne bloque plus la recherche pendant 3 heures : seule une réponse correcte compte comme « vérifié ». Nouveau bouton « ⬆️ Chercher une mise à jour » dans Réglages › Mise à jour de l'appli (ignore la limite de 3 h et le « Plus tard », dit « à jour » ou affiche le bandeau), avec la version installée et l'heure de la dernière recherche.

## Nouveautés v3.47.0
**Synchro entre appareils sans écrasement.** Plus de synchro automatique pendant qu'une fiche est ouverte ou qu'un texte est en cours de saisie (elle est reportée à la fermeture), et une version reçue met à jour l'élément sur place : une modification en cours n'est plus perdue. Quand le même élément a été modifié sur deux appareils entre deux synchros, la plus récente gagne et l'autre est gardée 30 jours : Plus › Google Agenda › « 🗂️ Versions remplacées » (Restaurer ou Oublier ; copies propres à l'appareil). Plan : `dev/PLAN-synchro-widget.md`.

## Nouveautés v3.46.1
**Appli Android** : la recherche de nouvelle version se fait au plus toutes les 3 heures, au lancement et au retour dans l'appli (au lieu d'une fois par jour).

## Nouveautés v3.46.0
**Appli Android : confort natif.** La dictée 🎙️ passe par le moteur vocal d'Android (plugin `@capacitor-community/speech-recognition`, même code de dictée qu'en web). Thêta apparaît dans « Partager » des autres applis pour les textes, liens et photos (plugin `@capgo/capacitor-share-target`), avec la même fiche « Ranger » que la version web. Un appui long sur l'icône propose Dicter, Nouvelle tâche et Ajouter… (plugin `@capawesome/capacitor-app-shortcuts`). Version web : message « micro refusé » qui n'est plus écrasé par « Je n'ai rien entendu ».

## Nouveautés v3.45.0
**Appli Android : Google dans l'appli.** La connexion à Google (Agenda et Drive) passe par la fenêtre de compte d'Android (plugin `@capgo/capacitor-social-login`), puisque Google refuse sa fenêtre web dans une appli. La synchro Agenda + Drive fonctionne ensuite comme sur le web, et la session est renouvelée au retour dans l'appli. Nouveau réglage « Qui sonne pour les rappels ? » (Thêta, Google Agenda ou les deux), partagé entre appareils : « Thêta seulement » envoie les rappels à Google Agenda sans alerte, pour éviter la double sonnerie. Prérequis : un identifiant OAuth « Android » (paquet `fr.xaviergougaud.theta` + empreinte SHA-1 de la clé) dans le même projet Google Cloud que l'identifiant web.

## Nouveautés v3.44.0
**Appli Android : tes données et les mises à jour.** Au premier lancement, un écran propose de récupérer la sauvegarde `.json` exportée depuis la version web (ou de commencer à vide). « Exporter » ouvre la feuille de partage d'Android (Drive, Fichiers, e-mail…), l'export PDF des notes est masqué dans l'appli. Une fois par jour, Thêta regarde s'il existe une nouvelle version de l'APK et affiche un bandeau « Télécharger ». L'appli et la version web ne se synchronisent pas encore (étape 4).

## Nouveautés v3.43.0
**Appli Android : agir depuis la notification.** Chaque rappel a trois boutons : « ✓ Fait » (coche le rappel comme dans Thêta), « ⏰ Dans 10 min » et « ⏰ Dans 1 h » (une notification de plus, le rappel n'est pas modifié). Toucher la notification ouvre Thêta sur Jour, le rappel mis en évidence. Sans effet sur la version web.

## Nouveautés v3.42.0
- **Rappels natifs (appli Android)** : les rappels sont programmés dans Android (30 prochains jours, 200 au plus) et sonnent appli fermée, sans Internet ni Google. Réglages › 🔔 Rappels de l'appli : sonneries, avance (0 à 30 min), heure des rappels sans heure (8 h par défaut, vide = aucune), test dans 1 minute, état des autorisations. Réglages `rapOn`, `rapLead`, `rapNoTime`, propres à chaque appareil. Aucun effet sur le web.

## Nouveautés v3.41.0
- **Appli Android (socle)** : dossier `android-app/` (Capacitor) et `natif.js`. L'APK est fabriqué par GitHub Actions (branche `android`) et publié dans Releases. Le bouton Retour d'Android revient à l'écran précédent, puis quitte depuis Jour. Rien ne change sur le web. Plan : `dev/PLAN.md`.

## Nouveautés v3.40.1
- **Synchro depuis un ordinateur** : la session Google (1 h) se renouvelle maintenant au clic de souris sur la barre d'onglets (avant, seul le toucher au doigt marchait : à la souris, le navigateur bloquait la fenêtre Google, et Thêta abandonnait jusqu'au rechargement). Bandeau « 🟡 Synchro en pause » sur l'écran Jour quand la session est expirée, ou quand l'accès Drive manque (notes et tâches sans date ne passent que par Drive) ; un clic relance la synchro.

## Nouveautés v3.40
- **Vignettes personnalisables** : Réglages › « 🏷️ Vignettes des notes ». Crée, renomme, recolore (toucher la pastille) ou supprime tes vignettes (C1, C2, C3 au départ), puis attribue-les aux dossiers et sous-dossiers de ton choix (les sous-dossiers héritent du parent). Même choix dans la fiche d'un dossier. Réglage `badges` (synchronisé avec Drive), `badges` sur le dossier, `cyc` (ids) sur la note. Remplace l'interrupteur « Vignettes de cycle » de la v3.39 (le dossier Travail garde C1, C2, C3).

## Nouveautés v3.39.1
- Notes : le bouton « Déplacer » 📁↗ est aligné en haut avec le ＋, même quand la note a des sous-éléments ou des photos.

## Nouveautés v3.39
- **Vignettes de cycle sur les notes** : ⋯ du dossier › « 🏷️ Vignettes de cycle (C1, C2, C3) » (activé d'office pour le dossier Travail, sous-dossiers compris). Dans la fiche d'une note, « Cycle(s) concerné(s) » : C1, C2, C3, ou « Tous ». Les vignettes s'affichent sous la note ; filtre Tous / C1 / C2 / C3 en haut de la liste ; la recherche trouve « C2 ». Champ `cyc` sur la note, `cycles` sur le dossier.

## Nouveautés v3.38
- **Événements informatifs** : dans la fiche d'un événement avec heure (y compris ceux des agendas en lecture seule), « ℹ️ Informatif » pour celui-ci ou pour tous ceux du même nom. Il reste affiché (bordure en pointillés) mais ne bloque plus le créneau : tâches et 💡 suggestions peuvent y passer. Les événements créés dans Thêta sont envoyés à Google Agenda comme « Disponible ». « 🕐 Bloque le créneau » annule. Réglages `infEv` et `infTitles`, propres à chaque appareil.

## Nouveautés v3.37
- **＋ sous chaque liste** (Tâches : sous chaque groupe, Notes : sous la liste du dossier) : réglage « Sous les listes », activé par défaut. Sous « Aujourd'hui » et « Demain », la tâche reçoit déjà la date. Sur Jour et Agenda, le ＋ reste en haut. Réglages › Bouton ＋ : Sous les listes, En haut, Flottant, Caché (`plusMode`).
- **Appui long** sur 🎙️ ou sur Jour : menu Ajouter ; sur Tâches, Notes, Agenda : nouvelle tâche, note ou événement.
- **Raccourcis de l'icône de l'appli** (appui long sur l'icône) : Nouvelle tâche, Nouvelle note, Nouvel événement, Aujourd'hui (`?new=tache|note|evenement`). Android les met à jour seul sous un jour environ.

## Nouveautés v3.36
- **Bouton ＋ réglable** : Réglages › Bouton ＋ (ajouter) — Caché, En haut (petit ＋ à droite du titre, par défaut) ou Flottant (au-dessus du micro). Il ouvre le menu Ajouter : tâche, événement, rappel, note. Réglage `plusMode`, propre à chaque appareil.

## Nouveautés v3.35
- **Micro dans la barre de navigation**, à gauche (« Dicter ») ; il dicte selon l'écran affiché. Plus de bouton ＋ flottant sur Jour, Tâches, Notes et Agenda (il reste dans Rappels, Habitudes et Bibliothèques, seul moyen d'y ajouter) ; ✏️ dans Notes pour écrire une note.
- **Événement → tâche** : « ✅ Changer en tâche » dans la fiche (titre, date, heure, durée, lieu et notes repris ; Annuler possible).
- **Masquer un événement** à la journée ou sur plusieurs jours : 👁 sur sa ligne ou « 🙈 Masquer » dans sa fiche, pour celui-ci ou tous ceux du même nom ; 👁 en haut de l'agenda pour les revoir (estompés) et les réafficher. Réglages `hidEv` et `hidTitles` ; les masqués comptent toujours pour le temps libre et la décharge.
- **Listes repliables** (Jour : rappels, tâches, en retard, ce mois-ci, accompli ; Tâches : chaque groupe) : toucher le titre ; mémorisé (`fold`).
- **Tâches compactes** (par défaut) et **taille du texte** (4 crans) dans Réglages › Apparence. Zoom CSS sur `#main` et `#sheet`, annulé sur les frises horaires pour garder le glissement juste.
- **Agenda** : tirer la barre du bas d'un événement ou d'une tâche pour changer la durée ; en déplaçant, l'horaire s'affiche et s'aimante au quart d'heure.
- Bilan de la semaine retiré.

## Nouveautés v3.34
- **Tâches : « 📅 Quel jour ? »** remplace la date limite, les propositions « Quand la faire ? » et l'échéance. Un seul jour où faire la tâche : Aujourd'hui, Demain, Mercredi, Dimanche (toujours le prochain, jamais le jour même), Jour choisi, Un mois ou Sans date. Les anciennes dates limites restent enregistrées et peuvent être retirées depuis la fiche.

## Nouveautés v3.33
- **Copier vers plusieurs dates** : dans « Copier l'événement », « 📅 Plusieurs dates » ouvre un mini-calendrier ; coche les jours (l'original est entouré), une copie est créée pour chacun.
- **Réglage des suggestions 💡** : Réglages › Organisation de la journée › « 💡 Suggestions dans les créneaux libres » (écran Jour).

## Nouveautés v3.32
- **Copier un événement** : dans la fiche d'un événement, « 📄 Copier à une autre date » ouvre une copie (titre, horaire, lieu, notes, agenda) : choisis la date (raccourcis +1 jour, +1 semaine, +2 semaines), change l'horaire si besoin, enregistre. Marche aussi pour les événements en lecture seule.
- **Agenda › Jour allégé** : plus de suggestions 💡 ni de « Rafale » dans les créneaux libres (elles restent sur l'écran Jour).

## Nouveautés v3.31
- **Tâches datées depuis un lien** : `…/Theta-v2/?add=TEXTE&type=tache&date=demain` ouvre « Reçu de Claude » avec « ✅ Tâche » présélectionné et la date remplie (`demain`, `aujourdhui`, `apres-demain` ou `AAAA-MM-JJ`) ; une tâche par ligne. La date reste modifiable dans la fiche.

## Nouveautés v3.30
- **Lien « Ajouter à Thêta »** : `…/Theta-v2/?add=TEXTE&dossier=NOM` ouvre la fiche « Reçu de Claude », préremplie, avec le dossier présélectionné (ou proposé à la création s'il n'existe pas).
- **Une note par ligne** : à la réception d'un texte de plusieurs lignes, choix entre une note par ligne ou une seule note.
- **Dossiers projet** (⋯ du dossier › 🧩 Dossier projet) : chaque note a un statut « À faire » ou « En cours » (toucher l'étiquette pour changer), les notes en cours passent en tête, et « 🤖 Envoyer à Claude » partage la liste triée.

## Nouveautés v3.1
- Écran Jour : semaine dans le bandeau du haut, « Ma journée » de 8 h à 20 h avec événements et créneaux libres (toucher un créneau pour y créer une tâche ou un événement), glisser fluide entre les jours, bloc « Ce mois-ci » séparé.
- Tâches : échéance « un mois » (ex. « préparer les bulletins en novembre »), photos, sous-étapes visibles avec ＋ et ✕ rapides.
- Notes : sous-dossiers visibles sur chaque dossier, sous-éléments visibles et modifiables directement, réorganisation fluide.
- Rappels : chaque mois, dernier jour ouvré du mois, chaque année, certains jours de la semaine, toutes les 2 semaines.
- Bibliothèque : recherche d'un livre par titre ou par genre (couverture et auteur remplis automatiquement).
- Lieux : suggestions d'adresses Google Maps (clé API à renseigner dans Plus › Google).
- Recherche et synchronisation déplacées dans le menu Plus ; journal retiré ; hauteur de la barre de navigation réglable.

## Nouveautés v3
- **Écran Jour** : frise des 7 prochains jours (glisser du doigt ou toucher un jour) ; tâches et rappels faits passent dans « Accompli », décochables ; vacances scolaires affichées.
- **🎙️ Thêta écoute** partout : Jour (tri automatique), Tâches (tout devient tâche), Notes (chaque phrase devient un élément du dossier).
- **📝 Notes** (ex-Todo) : 📸 photo directe, 🖼️ galerie, sous-éléments à cocher.
- **Tâches** : sous-étapes, répétition (chaque jour, lun → ven, chaque semaine, chaque mois).
- **🔍 Recherche** dans tout Thêta (loupe en haut de chaque écran).
- **Agenda** : lieu cliquable vers Google Maps ; vacances scolaires (Réglages › Organisation › zone).
- **Bibliothèques** : photos, scan du code-barres d'un livre ; prêts groupés par personne, par type ou par date.
- **Réglages** : choix de la police.
- **Google** : rappels envoyés dans Google Agenda avec alerte (le téléphone sonne même Thêta fermée) ; sauvegarde automatique quotidienne sur Google Drive (activer « Google Drive API » dans la console Google, puis Plus › Google Agenda › Autoriser Google Drive).
- **Partager vers Thêta** : depuis n'importe quelle app, bouton Partager › Thêta (après réinstallation de l'app sur l'écran d'accueil).

## Fichiers à mettre dans le dépôt GitHub

| Fichier | Rôle |
|---|---|
| `index.html` | Toute l'application |
| `manifest.json` | Nom, icônes, raccourcis (installation sur l'écran d'accueil) |
| `sw.js` | Fonctionnement hors ligne |
| `icon-192.png`, `icon-512.png` | Icônes (exigées par Android pour l'installation) |

Les cinq fichiers vont à la racine du dépôt `mon-organisateur` (le nom du dépôt peut rester tel quel ; pour une adresse en `/theta/`, renommer le dépôt en `theta`), GitHub Pages activé sur la branche `main`.
Adresse : `https://xaviergougaud1-netizen.github.io/mon-organisateur/`

**Mise à jour future** : remplacer `index.html` et changer le numéro `CACHE` en haut de `sw.js` (ex. `theta-v2.1.1`).

## Installer sur le téléphone

1. Ouvrir l'adresse dans Chrome sur Android.
2. Menu ⋮ › **Installer l'application** (ou « Ajouter à l'écran d'accueil »).
3. Un appui long sur l'icône propose les raccourcis : Aujourd'hui, Tâches, Agenda.

## Brancher Google Agenda (une seule fois, ~10 min)

1. https://console.cloud.google.com → créer un projet « Thêta ».
2. **API et services › Bibliothèque** → activer **Google Calendar API**.
3. **Écran de consentement OAuth** → Externe → nom de l'app + ton e-mail.
   Dans **Audience / Utilisateurs test**, ajouter `xavier.gougaud1@gmail.com`.
4. **Identifiants › Créer des identifiants › ID client OAuth** → type **Application Web**.
   Origines JavaScript autorisées : `https://xaviergougaud1-netizen.github.io`
5. Copier l'ID client (`…apps.googleusercontent.com`).
6. Dans l'app : **Plus › Google Agenda** → coller l'identifiant → **Se connecter à Google**.
   Si Google affiche « application non validée » : *Paramètres avancés › Accéder à Thêta*.
7. Cocher les agendas à importer (Principal, Famille, Todoist sont cochés d'office s'ils existent) et choisir l'agenda par défaut.

### Fonctionnement de la synchro
- **App → Google** : événements créés/modifiés/supprimés, et tâches datées (préfixe ✅, ✔️ une fois faites).
- **Google → App** : événements des agendas cochés, de J-30 à J+120 ; modifications et suppressions répercutées.
- Une tâche déplacée dans Google Agenda change aussi de date dans l'app.
- La session Google dure 1 h : la synchro est automatique pendant ce temps, ensuite un appui sur 🔄 la rouvre.
- Agendas en lecture seule (souvent Todoist) : importés mais non modifiables (🔒).

## Notes vocales : comment l'app range

Le micro 🎙️ est sur l'écran **Jour**. Touche-le, parle (aussi longtemps que tu veux), touche ⏹ : les propositions de rangement apparaissent juste en dessous. ⌨️ permet d'écrire au lieu de dicter. L'historique est dans **Plus › Notes**.

L'analyse se fait **sur le téléphone** (aucun envoi). Chaque note est découpée (dire « à la ligne », ou utiliser « puis », « ensuite »), puis chaque morceau est proposé avec son type ; tu valides ou corriges d'un geste.

| Tu dis… | L'app propose |
|---|---|
| « Conseil de cycle jeudi 17h » | 📅 Agenda, jeudi 17:00–18:00 |
| « Acheter des feutres pour la classe » | 📁 Todo › Travail › Achat pour la classe |
| « Pour le conseil des maîtres : parler de la kermesse » | 📁 Todo › Conseil des maîtres |
| « Rappelle-moi d'appeler maman demain soir » | 🔔 Rappel, demain 19:00 |
| « Corriger les évaluations vendredi, urgent » | 📋 Tâche, vendredi, priorité haute |
| « Arroser les plantes tous les lundis » | 🔔 Rappel chaque semaine |
| « Film à voir : Dune, conseillé par Julie » | 💡 Idée › Film |
| « J'ai prêté la BD Astérix à Paul » | 📚 Prêt à Paul |
| « Repeindre le portail » | 📁 Todo › Travaux |

Mots reconnus : aujourd'hui, demain, après-demain, ce soir, lundi…dimanche, le 12, le 12 octobre, 12/10, dans 3 jours, la semaine prochaine, 14h, 14h30, de 9h à 11h, midi, pendant 1h, urgent, pas urgent… Le nom de n'importe quel dossier Todo que tu crées est aussi reconnu.

## Fond d'écran
**Plus › Réglages › Fond d'écran** : quatre fonds zen dessinés dans l'app (Brume, Aube, Lac, Jardin), fonctionnant hors ligne, ou **📷 Depuis le téléphone** pour choisir n'importe quelle photo de ta galerie. Deux curseurs : *Voile* (atténue l'image pour la lisibilité) et *Flou*. La photo choisie est incluse dans l'export de sauvegarde.

## Données
- Tout reste dans Chrome sur le téléphone ; images dans IndexedDB (plusieurs centaines de Mo possibles).
- **Réglages › Exporter** : fichier `.json` complet (avec images). À faire régulièrement ; un bandeau le rappelle tous les 14 jours.
- **Réglages › Importer** pour restaurer ou passer sur un autre téléphone.

## Limites
- Notifications de rappel : seulement quand l'app est ouverte ou récemment en arrière-plan.
- Dictée : Chrome Android, avec connexion internet (service de reconnaissance Google).
- Synchro Google : nécessite internet ; hors ligne, les changements attendent (« ⏳ à synchroniser »).
