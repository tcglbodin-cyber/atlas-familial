# Atlas familial

Explorateur GEDCOM pour ordinateur et smartphone : arbre interactif Topola, carte Leaflet, chronologie et animation des origines par filiation. Version 0.5.0.

Dépôt de référence : [tcglbodin-cyber/atlas-familial](https://github.com/tcglbodin-cyber/atlas-familial). Site : [Atlas familial](https://tcglbodin-cyber.github.io/atlas-familial/).

## Deux accès par QR code

### 1. Ouvrir notre arbre familial déjà chargé

[![QR familial — ouvrir directement les 358 personnes de notre arbre](assets/qr-arbre-familial.png)](https://tcglbodin-cyber.github.io/atlas-familial/?arbre=c04ea8cb06798f09a36f#cle=V-LsNnucWU8UqsuUEGmAZrK3cWCHolZBKHi8sNjUQ_Y)

**Pour la famille et les proches :** ce QR code et le [lien familial direct](https://tcglbodin-cyber.github.io/atlas-familial/?arbre=c04ea8cb06798f09a36f#cle=V-LsNnucWU8UqsuUEGmAZrK3cWCHolZBKHi8sNjUQ_Y) ouvrent Atlas familial avec notre arbre de **358 personnes déjà préchargé**, sur PC ou smartphone. Aucun GEDCOM à fournir, aucune clé à saisir, aucun compte GitHub nécessaire. Le PC du propriétaire peut être éteint.

### 2. Ouvrir l’outil pour consulter un autre GEDCOM

[![QR général — ouvrir l’outil Atlas familial](assets/qr-app.png)](https://tcglbodin-cyber.github.io/atlas-familial/)

**Pour utiliser l’outil avec son propre arbre :** ce QR ouvre l’entrée générale d’Atlas familial. Choisir « Ouvrir un GEDCOM » pour consulter son fichier. Lors d’une première visite, ce QR général seul ne déverrouille pas l’arbre familial ; utiliser le premier QR pour l’ouvrir directement. Si l’arbre a déjà été mémorisé sur cet appareil, il peut se rouvrir automatiquement.

Charger un autre GEDCOM reste facultatif et limité à la session : cela ne remplace ni notre arbre préchargé, ni les données des autres visiteurs. L’application fonctionne dans un navigateur ; l’ajout à l’écran d’accueil est décrit ci-dessous.

**Accès à l’arbre familial :** le premier QR et son lien donnent accès à l’arbre. Leur présence dans ce README public permet à toute personne consultant le dépôt de l’ouvrir et de télécharger son GEDCOM.

## Utiliser l’application

L’application est livrée avec un **arbre familial préchargé et chiffré**. Le lien personnel ouvre directement cet arbre sur PC ou smartphone, sans importer de fichier et sans laisser le PC allumé. L’adresse publique seule demande le lien personnel lors de la première visite. Après ouverture, le navigateur peut conserver l’arbre sur cet appareil.

« Mon arbre » retrouve toujours l’arbre préchargé. « Ouvrir un GEDCOM » permet de consulter un autre fichier pour la session ; il ne remplace pas durablement l’arbre initial. « Verrouiller » efface la copie locale de l’arbre et retire la clé de l’adresse courante. Le lien personnel reste valide et doit être conservé à part.

Les personnes, professions, événements et notes restent consultables. Un double clic sur une personne de l’arbre ouvre sa fiche. Choisir la vue principale échange les trois panneaux. Le lieu de naissance sélectionné est coloré et nommé sur la carte, même hors de la période choisie. Les autres noms de communes apparaissent selon l’espace disponible ; le bouton « Lieux » en donne la liste complète.

Les barres chronologiques comptent les actes à année précise. Un clic sur un segment donne les actes ; les dates imprécises et absentes restent accessibles séparément.

## Film des origines

1. Choisir une personne. La liste donne toujours accès à tout l’arbre ; « Ma référence » revient à la référence familiale.
2. Cliquer sur « ▶ Animer les origines » dans le bandeau, ou sur « Origines animées » dans la carte.
3. Cliquer sur « Lire », ou choisir directement une année.
4. Utiliser Pause, Recommencer, la vitesse et « Cadrer les origines ».

Chaque point représente une origine ancestrale documentée par une naissance. Il suit une chaîne de filiation vers la personne choisie. Les origines apparaissent à leurs dates connues. Les trajets relient des lieux de naissance ; ils **ne reconstituent pas des migrations réelles ni les résidences annuelles**. Les étapes manquantes et les dates estimées sont signalées ; les personnes non positionnables restent listées.

L’animation porte sur l’ascendance complète de la personne choisie et utilise sa propre période. Le curseur est reporté sur la frise. Revenir au mode « Événements » restaure le contexte précédent.

Les mêmes codes familiaux sont utilisés dans l’arbre, la liste et l’animation : Bodin bleu ●, Gallais ambre ◆, Danlos corail ■, Neige violet ▲. Pour un autre GEDCOM, les branches sont calculées depuis les grands-parents de la référence. Le rattachement repose sur une ascendance commune documentée, pas sur le seul patronyme. Les personnes reliées à plusieurs branches portent plusieurs symboles et un marqueur partagé ; le total du film compte chaque ancêtre une seule fois.

Le choix « Régions d’origine » permet de retrouver la coloration géographique sans changer d’année. Le filtre « Ascendance affichée » concerne les événements affichés ; il ne retire plus les autres personnes du sélecteur. Choisir une personne extérieure à cette ascendance enlève ce filtre.

## Fichiers et confidentialité

- Le GEDCOM reste hébergé sous forme chiffrée. Le QR familial et le lien de ce README donnent cependant la clé d’accès à tous les visiteurs du dépôt ; cet arbre est donc consultable publiquement. Aucun GEDCOM en clair n’est ajouté aux fichiers du dépôt.
- Toute personne possédant le lien familial complet peut ouvrir et télécharger l’arbre. Le chiffrement du fichier ne restreint pas cet accès lorsque le lien et le QR sont publics. Aucun service externe de QR code ne reçoit le lien.
- L’arbre ouvert peut être mémorisé localement dans le navigateur. Les GEDCOM alternatifs restent limités à la session.
- Aucun nom, événement, lieu GEDCOM ou fichier n’est envoyé à une API de géocodage. Le rapprochement avec le référentiel national public se fait localement.
- Le premier chargement télécharge environ 8 Mo de fond géographique public ; il peut ensuite être réutilisé hors ligne.
- Le même lien personnel retrouve l’arbre préchargé sur chaque appareil. Les modifications d’un fichier local ne sont pas automatiquement synchronisées.
- Un navigateur récent est nécessaire. L’import conserve le fichier d’origine téléchargeable ; l’application sert à consulter, sans modifier l’arbre chez son fournisseur.

## PC et smartphone

Publier le site sur GitHub Pages donne une même adresse HTTPS utilisable depuis un PC ou un smartphone. Sur Android ou un navigateur de bureau compatible, utiliser « Installer l’application » lorsque proposé. Sur iPhone, utiliser le menu de partage du navigateur puis « Sur l’écran d’accueil ».

L’installation, les commandes tactiles et le fonctionnement hors ligne dépendent du navigateur. Les interfaces sont adaptées aux écrans étroits. Le serveur local `127.0.0.1` sert aux essais sur le PC ; ce n’est pas une adresse Internet pour le téléphone.

## Développer

Node.js 24 ou plus récent et npm :

```sh
npm ci --ignore-scripts
npm test
npm run build:public
npm start
```

Le serveur de la distribution publique sert `site/`. Dans le projet de travail comportant une version personnelle, utiliser `node scripts/serve.mjs --public` pour servir la version publiable.

La construction publique utilise `config/default-tree.json` et `assets/arbre-precharge.enc.json`, sans avoir besoin du GEDCOM en clair ni de la clé. `assets/geography.json.gz` contient un référentiel national public. Les tests utilisent uniquement des données fictives. Sans configuration d’arbre préchargé, la construction propose une démonstration fictive.

## Préparer ou mettre à jour l’arbre protégé

Le propriétaire prépare le fichier exclusivement sur son appareil :

```sh
node scripts/protect-tree.mjs --source chemin/vers/arbre.ged --root identifiant-de-reference
npm run build
node scripts/audit-public.mjs
```

L’option `--locations analyse.json` permet de reprendre des rapprochements géographiques locaux. Le script réutilise la clé existante et génère un nonce aléatoire neuf à chaque chiffrement AES-256-GCM. La copie de sauvegarde de la clé et du lien est écrite dans `.private/`, exclu de Git. Le fichier chiffré et sa configuration sont publiés ; le README et le QR familial contiennent également le lien complet lorsque le propriétaire autorise cet accès public. Le fragment `#cle=…` du lien est traité par le navigateur et n’est pas envoyé au serveur HTTP. Conserver une sauvegarde privée du lien.


## Publier sur GitHub Pages

Le workflow `.github/workflows/pages.yml` construit et publie le dossier `site/`, avec contrôle de l’absence de GEDCOM en clair et, lors des vérifications locales, de l’absence de clé. Voir [DEPLOIEMENT.md](DEPLOIEMENT.md).

## Mettre à jour les QR codes

`npm run qr` régénère le QR public ; `npm run check:qr` le décode et vérifie son adresse exacte. Ce contrôle est aussi exécuté par GitHub Actions. Aucun service externe de QR code n’est utilisé.

Sur l’appareil du propriétaire, `npm run qr -- --personal` crée et vérifie le QR d’accès familial dans `.private/qr-arbre-personnel.png`, à partir du lien déjà enregistré. Ce fichier donne accès à l’arbre. Sur autorisation explicite du propriétaire de rendre cet accès public, la copie publiée dans `assets/qr-arbre-familial.png` correspond au premier QR de ce README.

## Sources réutilisées

- [Topola 4.1.0](https://github.com/PeWu/topola) : lecture GEDCOM et dessin généalogique.
- [Leaflet 1.9.4](https://github.com/Leaflet/Leaflet) et [D3](https://github.com/d3).
- geo.api.gouv.fr : noms, codes INSEE, codes postaux et centres communaux.
- IGN/Admin Express et INSEE 2018 via [france-geojson](https://github.com/gregoiredavid/france-geojson), Licence ouverte ; Natural Earth 2017 pour le contour de France.

Les limites communales sont un référentiel simplifié ; elles ne restituent pas les frontières historiques. Les mentions des dépendances sont dans `THIRD-PARTY-NOTICES.txt`.
