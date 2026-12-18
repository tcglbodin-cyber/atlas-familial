# Publication sur le compte GitHub

Le dépôt créé pour ce projet est **https://github.com/tcglbodin-cyber/atlas-familial**. Son nom doit être réutilisé pour la suite du projet, sans le redemander.

Le projet publiable est distribué séparément dans `atlas-familial-github-v0.4.0.zip`. Son contenu ne comprend aucun export personnel et il démarre avec une démonstration fictive.

## Dépôt et site

1. Utiliser le dépôt `tcglbodin-cyber/atlas-familial`, déjà créé.
2. Extraire l’archive publiable et déposer son contenu à la racine du dépôt. Le dossier `.github/workflows/` doit être inclus.
3. Dans les réglages du dépôt : **Settings → Pages → Build and deployment → Source → GitHub Actions**.
4. Dans **Actions**, lancer le workflow **Publier Atlas familial**, ou pousser un changement sur la branche `main`.
5. Attendre la réussite du déploiement. L’adresse réellement attribuée est indiquée par GitHub Pages et par le workflow.

L’adresse du site est `https://tcglbodin-cyber.github.io/atlas-familial/`. Elle devient utilisable après la réussite du workflow de déploiement. La source GitHub Pages a été réglée sur GitHub Actions.

## Ce qui peut être publié

Publier le contenu de l’archive GitHub fournie : sources, dépendances déclarées, icônes, référentiel géographique national public et démonstration fictive. Le workflow utilise uniquement `npm run build:public` et contrôle le contenu avant publication.

Les répertoires `dist/` et `.private/` du projet de travail sont exclus du dépôt. Ne pas utiliser la version personnelle préchargée comme fichier de déploiement public. Le site public permet d’importer son GEDCOM localement sur chaque appareil.

## Vérification après publication

- Le bandeau doit afficher `v0.4.0`.
- La page initiale doit annoncer `exemple-fictif.ged · 23 personnes · 11 familles`.
- Choisir « Origines animées » puis « Lire » doit animer les 22 origines fictives.
- Ouvrir la même adresse HTTPS sur le smartphone, puis importer le fichier sur cet appareil.
- Vérifier l’ajout à l’écran d’accueil et un rechargement hors ligne après le premier chargement complet.

Documentation : [workflows GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages), [installation d’une application web](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable).
