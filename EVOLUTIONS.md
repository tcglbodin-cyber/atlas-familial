# Explorer « d’où nous venons »

Dépôt : https://github.com/tcglbodin-cyber/atlas-familial

La version 0.4 ajoute les repères familiaux communs à l’arbre et à l’animation, un accès direct au film et une liste de personnes complète. Les propositions suivantes restent à développer, par étapes, avec les composants existants.

| Proposition | Lecture proposée | Effort relatif |
|---|---|---|
| Carte par génération | Moi, parents, grands-parents, puis chaque génération : où sont leurs naissances connues ? Les quatre branches conservent leurs couleurs et symboles. | Faible : réutilise la carte et les filiations. |
| Frise des vies | Une ligne par personne, de la naissance au décès, avec unions et événements ; voir qui était contemporain et les générations qui se chevauchent. | Modéré : réutilise le SVG de la frise. |
| Récit des origines | Un bouton Suivant traverse quelques étapes documentées, avec cadrage de la carte, personnes et explications. | Faible pour une première version sans médias. |
| Métiers au fil des générations | Lire les professions documentées par branche et période, en gardant les libellés originaux et en indiquant les absences. | Modéré : les libellés doivent être rapprochés avec prudence. |
| Rubans entre territoires et générations | Un diagramme agrège les naissances connues par territoire, génération et branche, pour lire les convergences sans superposer tous les points. | Modéré ; plus de choix de comptage à expliquer. |

Priorité proposée : carte par génération, puis frise des vies, puis récit guidé. Les métiers apportent ensuite une lecture sociale, à partir des informations réellement renseignées. Ne pas déduire une classe sociale ou une migration précise du seul métier ou des lieux de naissance.

Toutes les vues doivent conserver une place aux informations manquantes : l’ascendance documentée n’est pas toute l’histoire des origines. Pour les rubans, préciser l’unité comptée et éviter de compter plusieurs fois une personne commune à plusieurs branches.

Inspirations : [StoryMapJS](https://storymap.knightlab.com/) pour le récit cartographique ; [D3 Sankey](https://github.com/d3/d3-sankey) pour les flux agrégés. Ces projets servent de références visuelles, sans nécessiter leur intégration immédiate.
