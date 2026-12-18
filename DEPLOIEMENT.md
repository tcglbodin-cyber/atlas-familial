# Publication de l’arbre préchargé protégé

Dépôt : https://github.com/tcglbodin-cyber/atlas-familial

Site : https://tcglbodin-cyber.github.io/atlas-familial/

L’utilisateur a choisi un lien personnel protégé pour ouvrir directement son arbre sur PC et smartphone. Le dépôt et le site restent publics ; les données familiales sont chiffrées.

## Éléments à publier

Les sources, le référentiel national public, les icônes, le fichier chiffré `assets/arbre-precharge.enc.json` et sa configuration `config/default-tree.json`. Le workflow construit `site/`, lance les tests et contrôle que le GEDCOM n’est pas publié en clair.

## Éléments privés

Ne jamais publier `.private/`, les fichiers GEDCOM personnels en clair, un HTML personnel déchiffré, ni le lien complet contenant la clé. Le lien est conservé dans `.private/LIEN-PERSONNEL.txt` et `.private/default-access.json`. Il ne doit pas être copié dans un ticket, une PR, le README ou un outil tiers de QR code.

## Publication

1. Vérifier `npm test`, `npm run build` et `node scripts/audit-public.mjs`.
2. Vérifier les fichiers Git sélectionnés : aucune clé ni aucun GEDCOM en clair.
3. Pousser sur la branche main du dépôt existant. La source GitHub Pages reste GitHub Actions.
4. Attendre la réussite de la construction et du déploiement.
5. Ouvrir le lien personnel complet pour vérifier l’arbre, les quatre branches et l’animation.

Sans lien personnel et sans copie locale déjà ouverte, la page demande l’accès et n’affiche aucune personne. « Mon arbre » retrouve le jeu préchargé après la consultation d’un autre GEDCOM. « Verrouiller » efface la copie locale du navigateur ; cela ne révoque pas le lien personnel.

L’affichage étroit peut être vérifié dans un navigateur de bureau. Un essai sur un smartphone physique et l’installation à l’écran d’accueil doivent être confirmés sur l’appareil concerné.
