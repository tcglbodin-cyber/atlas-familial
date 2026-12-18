# Publication de l’arbre préchargé et des deux QR

Dépôt : https://github.com/tcglbodin-cyber/atlas-familial

Site : https://tcglbodin-cyber.github.io/atlas-familial/

L’utilisateur a confirmé la publication du lien familial et des deux QR dans le README public, après explication des conséquences : toute personne consultant le dépôt peut ouvrir et télécharger l’arbre préchargé. Les données restent hébergées sous forme chiffrée, mais la clé accessible dans le lien du README ne restreint plus leur consultation.

## Éléments à publier

Les sources, le référentiel national public, les icônes, le fichier chiffré `assets/arbre-precharge.enc.json`, sa configuration `config/default-tree.json` et les deux QR du README. `assets/qr-arbre-familial.png` ouvre directement l’arbre préchargé ; `assets/qr-app.png` ouvre l’entrée générale de l’outil. Le workflow construit `site/`, lance les tests et contrôle que le GEDCOM n’est pas publié en clair.

## Éléments privés

Ne jamais publier `.private/`, les fichiers GEDCOM personnels en clair ou un HTML personnel déchiffré. La sauvegarde du lien est conservée dans `.private/LIEN-PERSONNEL.txt` et `.private/default-access.json`. Le partage du lien complet et du QR familial est autorisé dans le README et `assets/qr-arbre-familial.png` ; ne pas le recopier dans des tests, workflows, tickets ou services tiers de QR code.

## Publication

1. Vérifier `npm test`, `npm run build` et `node scripts/audit-public.mjs`.
2. Vérifier les fichiers Git sélectionnés : aucun GEDCOM en clair, aucune sauvegarde privée. Le lien familial complet est autorisé uniquement dans le README et le QR familial. Décoder les deux images et vérifier leur correspondance exacte avec les liens cliquables associés.
3. Pousser sur la branche main du dépôt existant. La source GitHub Pages reste GitHub Actions.
4. Attendre la réussite de la construction et du déploiement.
5. Ouvrir le lien personnel complet pour vérifier l’arbre, les quatre branches et l’animation.

Sans lien personnel et sans copie locale déjà ouverte, la page demande l’accès et n’affiche aucune personne. « Mon arbre » retrouve le jeu préchargé après la consultation d’un autre GEDCOM. « Verrouiller » efface la copie locale du navigateur ; cela ne révoque pas le lien personnel.

L’affichage étroit peut être vérifié dans un navigateur de bureau. Un essai sur un smartphone physique et l’installation à l’écran d’accueil doivent être confirmés sur l’appareil concerné.
