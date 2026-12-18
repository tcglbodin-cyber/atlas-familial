# Atlas familial

Dépôt de référence : https://github.com/tcglbodin-cyber/atlas-familial

Site : https://tcglbodin-cyber.github.io/atlas-familial/

Utiliser ce dépôt pour la suite du projet, sans en redemander l’adresse. La construction publique contient le fichier chiffré `assets/arbre-precharge.enc.json` et sa configuration `config/default-tree.json`. Après avoir choisi un lien personnel protégé, l’utilisateur a explicitement confirmé la publication des deux QR dans le README public, en sachant que toute personne consultant GitHub pourrait ouvrir son arbre. Ce consentement remplace l’interdiction antérieure de publier le lien familial et son QR. Ne jamais ajouter un GEDCOM personnel en clair ou un HTML personnel déchiffré au dépôt.

La sauvegarde du lien et de la clé reste dans `.private/default-access.json` et `.private/LIEN-PERSONNEL.txt`, exclus de Git. Les seuls emplacements de partage public autorisés sont le lien familial dans le README et son QR `assets/qr-arbre-familial.png`. Ne pas recopier la clé dans des tests, workflows, tickets ou services tiers de QR. La clé reste dans le fragment du lien ; le navigateur l’utilise pour ouvrir le fichier chiffré. L’accès à l’arbre est désormais public malgré le chiffrement du fichier.

Le README affiche deux QR cliquables avec leurs usages : d’abord `assets/qr-arbre-familial.png` pour ouvrir les 358 personnes préchargées, puis `assets/qr-app.png` pour l’entrée générale de l’outil et l’import de son propre GEDCOM. Générer localement le QR familial avec `npm run qr -- --personal`, puis copier `.private/qr-arbre-personnel.png` vers `assets/qr-arbre-familial.png`. Le lien cliquable associé doit correspondre exactement au contenu du QR. `npm run check:qr` vérifie le QR général ; décoder également le QR familial et le comparer au lien du README lors d’une mise à jour.

L’application doit ouvrir l’arbre préchargé par défaut avec ce lien sur PC et smartphone, sans dépendre d’un serveur sur le PC. « Ouvrir un GEDCOM » reste disponible pour la session ; « Mon arbre » retrouve l’arbre préchargé. Les autres fichiers ne doivent pas remplacer durablement cet arbre par défaut.

Pour les proches, fournir le premier QR et le lien familial complet : ouverture directe de l’arbre préchargé, sans GEDCOM ni saisie de clé. Le second QR est l’entrée générale de l’outil ; ne pas le présenter comme l’accès familial direct. Les fichiers de sauvegarde `.private/` ne doivent pas être publiés.

Les quatre repères demandés sont Bodin bleu ●, Gallais ambre ◆, Danlos corail ■, Neige violet ▲. Un rattachement peut être multiple. Les branches désignent des liens d’ascendance documentés et non un classement fondé uniquement sur le patronyme.
