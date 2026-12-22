# NOTRE CAP

Application de planification de vie, de couple et d'objectifs pour **Espoire & Mawéna**. Installable sur smartphone (PWA), fonctionne hors connexion, synchronise vers Google Sheets via Google Apps Script. Première année : 2027.

HTML, CSS et JavaScript sans framework ni dépendance. Hébergement : GitHub Pages.

## Démarrage
1. Suivre `docs/GUIDE-INSTALLATION.md` (Google Sheet, script, codes, GitHub Pages).
2. Lire `docs/GUIDE-UTILISATEUR.md` (installation sur téléphone, parcours, privé/partagé/commun).

## Structure
```
index.html  manifest.json  service-worker.js  offline.html  .nojekyll
css/style.css
js/  app.js (démarrage, navigation, accueil, paramètres)   config.js (réglages publics)
     data.js (contenu du parcours)   storage.js (stockage chiffré)   sync.js (synchronisation)
     guided.js (modules guidés, roue de la vie)   crud.js (listes génériques)
     planning.js (objectifs, WOOP, budget, cycles, calendrier, habitudes, revues)
     mandala.js (Mandala 9×9)   dashboard.js (tableau de bord, projet de vie, années, exports)   ui.js
assets/icons/  assets/images/
google-apps-script/  Code.gs  Config.gs  Database.gs  Authentication.gs  README.md
modele-google-sheets/notre-cap-modele.xlsx
docs/
```

## Sécurité en bref
- Aucune donnée personnelle ni secret dans ce dépôt.
- Données locales chiffrées (AES-GCM, clé dérivée du code par PBKDF2, 150 000 itérations).
- Données privées chiffrées avant envoi : illisibles dans le Google Sheet.
- Le service worker ne met en cache que les fichiers de l'application.
