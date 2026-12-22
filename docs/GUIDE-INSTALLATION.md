# NOTRE CAP : guide d'installation pas à pas

Durée : environ 45 minutes. Il faut un compte GitHub et un compte Google (celui de l'un de vous deux suffit pour héberger le Google Sheet).

## Ce que vous allez mettre en place

```
Téléphones et ordinateurs  ──►  Site NOTRE CAP (GitHub Pages, HTTPS)
        │                              (fichiers publics, sans aucune donnée personnelle)
        ▼
 Stockage local chiffré sur chaque appareil  ◄── fonctionne sans connexion
        │ synchronisation (quand le réseau revient)
        ▼
 Google Apps Script (contrôle du code de chaque personne)  ──►  Google Sheet privé
```

Principes de sécurité :
- Le dépôt GitHub contient **uniquement le code** : jamais vos réponses.
- Chacun a un **code secret** (6 caractères minimum). Il chiffre les données sur l'appareil et protège l'accès au serveur.
- Les réponses **privées** sont chiffrées avant d'être envoyées : même la personne qui possède le Google Sheet ne peut pas les lire. Les réponses **partagées** et **communes** sont lisibles dans le Sheet par son propriétaire.
- Le Google Sheet n'est **jamais** rendu public.

---

## Étape 1 : créer le Google Sheet

1. Ouvrez [drive.google.com](https://drive.google.com), **Nouveau > Importer un fichier** et choisissez `modele-google-sheets/notre-cap-modele.xlsx` (ou, plus simple, créez un Google Sheet vide : le script crée tout seul les onglets).
2. Si vous avez importé le fichier : ouvrez-le, puis **Fichier > Enregistrer en tant que feuille de calcul Google**.
3. Nommez-le « NOTRE CAP, données ».
4. **Ne le partagez avec personne d'autre** que vous deux (si vous voulez que les deux puissent le consulter, partagez-le avec le compte Google de l'autre en « Éditeur »).

## Étape 2 : installer le script

1. Dans le Google Sheet : **Extensions > Apps Script**.
2. Supprimez le fichier `Code.gs` proposé par défaut, puis créez quatre fichiers (icône **+ > Script**) nommés exactement :
   `Config`, `Authentication`, `Database`, `Code`.
3. Collez dans chacun le contenu du fichier correspondant du dossier `google-apps-script/` (`Config.gs`, `Authentication.gs`, `Database.gs`, `Code.gs`).
4. Enregistrez (icône disquette).
5. Dans la liste de fonctions en haut, choisissez **installer**, puis **Exécuter**. Google demande une autorisation : *Examiner les autorisations*, votre compte, *Paramètres avancés*, *Accéder à … (non sécurisé)*, *Autoriser*. C'est normal : c'est votre propre script.
6. Revenez au Google Sheet (rechargez la page) : le menu **Notre Cap** apparaît, et 19 onglets ont été créés.

## Étape 3 : définir les deux codes secrets

1. Menu **Notre Cap > Définir le code d'Espoire** : Espoire choisit son code (6 caractères minimum, une courte phrase est idéale).
2. Menu **Notre Cap > Définir le code de Mawéna** : Mawéna choisit le sien.
3. Chacun doit faire cette saisie **seul·e** (ou en se tournant le dos !). Le code n'est jamais écrit dans le Sheet : seule son empreinte est stockée dans les Propriétés du script.
4. Contrôle : **Notre Cap > Voir l'état des codes**.

> Important : si un code est redéfini plus tard, les données privées déjà synchronisées de cette personne deviennent illisibles. Notez-le dans un endroit sûr, et faites régulièrement une sauvegarde JSON (Paramètres).

## Étape 4 : publier le script comme application web

1. Dans Apps Script : **Déployer > Nouveau déploiement**.
2. Roue dentée à côté de « Sélectionner le type » : **Application Web**.
3. Réglages :
   - **Description** : NOTRE CAP v1
   - **Exécuter en tant que** : **Moi**
   - **Qui a accès** : **Tout le monde**
   (l'accès aux données reste protégé par le code de chaque personne ; après 5 erreurs, le compte est bloqué 15 minutes)
4. **Déployer**, puis copiez l'**URL de l'application Web** (elle finit par `/exec`).
5. Test : collez cette URL dans un navigateur. Vous devez voir `{"ok":true,"service":"notre-cap",...}`.

> Si vous modifiez plus tard le script : **Déployer > Gérer les déploiements > crayon > Version : Nouvelle version > Déployer**. L'URL ne change pas.

## Étape 5 : mettre le site sur GitHub Pages

1. Sur [github.com](https://github.com) : **New repository**, nom `notre-cap`. Choisissez **Private** si votre offre GitHub le permet pour GitHub Pages, sinon **Public** (le dépôt ne contient aucune donnée personnelle).
2. **Décompressez le zip** sur votre ordinateur (GitHub ne le fait pas).
3. Dans le dépôt : **Add file > Upload files**. Glissez **tout le contenu** du dossier `notre-cap` (`index.html`, `manifest.json`, `service-worker.js`, `offline.html`, `css`, `js`, `assets`, `google-apps-script`, `docs`, `modele-google-sheets`, `README.md`, `.nojekyll`) pour que `index.html` soit à la racine du dépôt. **Commit changes**.
4. **Settings > Pages** : *Deploy from a branch*, branche `main`, dossier `/ (root)`, **Save**.
5. Après 1 à 2 minutes, le site est en ligne : `https://VOTRE-NOM.github.io/notre-cap/` (adresse affichée en haut de la page Pages). Il est servi en **HTTPS**, ce qui est nécessaire pour l'installation sur téléphone.

## Étape 6 : première connexion

1. Ouvrez l'adresse du site sur votre téléphone.
2. Touchez votre prénom, choisissez votre code (**le même que celui défini à l'étape 3**), confirmez, et collez l'**adresse du script** (étape 4, finissant par `/exec`).
3. Le badge en haut doit passer à « Synchronisé ». Sinon : Paramètres > Synchronisation > « Enregistrer et tester » (le message indique la cause : code différent, script non déployé en « Tout le monde », etc.).
4. L'autre personne fait de même sur son téléphone, avec son prénom et son code.

> Astuce : pour que personne n'ait à coller l'adresse, ouvrez `js/config.js` sur GitHub (crayon), collez l'URL dans `endpoint: ''`, **Commit changes**. L'URL du script n'est pas un secret : sans code valide, elle ne donne accès à rien.

## Étape 7 : installer sur le téléphone

Voir `docs/GUIDE-UTILISATEUR.md`, section « Installer l'application ».

## Checklist de recette (à faire une fois, à deux)

- [ ] Chacun crée son espace sur son téléphone et le badge indique « Synchronisé ».
- [ ] Mawéna écrit une réponse privée dans « Bilan » : Espoire ne la voit pas.
- [ ] Mawéna active « Partager ces réponses » : Espoire la voit dans « Partagé par Mawéna ».
- [ ] Un objectif commun créé par l'un apparaît chez l'autre après synchronisation.
- [ ] Mode avion : on ajoute une habitude, le badge indique « en attente » ; on rétablit le réseau : « Synchronisé ».
- [ ] Une fois l'application installée, elle s'ouvre sans réseau.
- [ ] Export JSON effectué et rangé en lieu sûr.

## Mettre à jour le site plus tard

Remplacez les fichiers modifiés dans le dépôt (**Add file > Upload files**, même nom). Dans `service-worker.js`, changez `VERSION` (par exemple `notre-cap-v1.0.1`) pour que les téléphones récupèrent la nouvelle version.

## Problèmes fréquents

| Symptôme | Cause probable |
|---|---|
| « Aucun code défini » | Étape 3 non faite pour cette personne. |
| « Code incorrect » côté serveur | Le code saisi sur le téléphone n'est pas celui défini dans le Sheet. |
| « Trop de tentatives » | Attendre 15 minutes (ou redéfinir le code, ce qui efface ses données privées déjà synchronisées). |
| Erreur de synchronisation | Script non déployé en « Tout le monde », ou ancienne URL après un nouveau déploiement. |
| Bouton « Installer » absent | Le site n'est pas en HTTPS, ou le navigateur ne le propose pas (voir iPhone). |
| Données privées illisibles après changement de code | Normal : le code est la clé. Restaurez une sauvegarde JSON. |
