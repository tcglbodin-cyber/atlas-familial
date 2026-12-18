# Atlas familial

Dépôt de référence : https://github.com/tcglbodin-cyber/atlas-familial

Site : https://tcglbodin-cyber.github.io/atlas-familial/

Utiliser ce dépôt pour la suite du projet, sans en redemander l’adresse. L’utilisateur a choisi un arbre préchargé protégé : la construction publique peut contenir le fichier chiffré `assets/arbre-precharge.enc.json` et sa configuration `config/default-tree.json`. Ne jamais publier un GEDCOM personnel en clair, un HTML personnel déchiffré, ou une clé d’accès.

Le lien personnel et la clé sont conservés dans `.private/default-access.json` et `.private/LIEN-PERSONNEL.txt`, exclus de Git. Ne pas les copier dans la documentation publique, les tests, le workflow, un outil tiers de QR code ou une requête réseau. La clé reste dans le fragment du lien personnel ; seul le navigateur l’utilise pour ouvrir le fichier chiffré.

Le README doit afficher un QR code vers l’adresse publique du site, sans clé. Le QR personnel, généré localement avec `npm run qr -- --personal`, reste dans `.private/qr-arbre-personnel.png`. Ne jamais publier ce QR personnel, même si sa clé n’est pas lisible en texte dans l’image. `npm run check:qr` vérifie le contenu exact du QR public.

L’application doit ouvrir l’arbre préchargé par défaut avec ce lien sur PC et smartphone, sans dépendre d’un serveur sur le PC. « Ouvrir un GEDCOM » reste disponible pour la session ; « Mon arbre » retrouve l’arbre préchargé. Les autres fichiers ne doivent pas remplacer durablement cet arbre par défaut.

Pour les proches, fournir uniquement le lien familial complet et le QR personnel qui l’encode : ouverture directe de l’arbre préchargé, sans GEDCOM ni saisie de clé. Le QR public de découverte affiché sur GitHub ne doit pas être présenté comme le QR familial à partager. La protection choisie reste applicable.

Les quatre repères demandés sont Bodin bleu ●, Gallais ambre ◆, Danlos corail ■, Neige violet ▲. Un rattachement peut être multiple. Les branches désignent des liens d’ascendance documentés et non un classement fondé uniquement sur le patronyme.
