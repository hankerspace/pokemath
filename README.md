# Pokémath

**[Jouer à Pokémath](https://hankerspace.github.io/pokemath/)** · [Progression par classe](docs/progression.md) · [Déploiements](https://github.com/hankerspace/pokemath/actions/workflows/pages.yml)

Chenipan a 12 points de vie. Pikachu lui en retire 4 avec Charge. Combien lui en reste-t-il ?

Dans Pokémath, chaque calcul fait avancer un combat. L'enfant choisit une réponse, voit les points de vie (PV) changer et peut capturer les 151 Pokémon de la première génération. Le jeu est en français et fonctionne entièrement dans le navigateur, sur ordinateur, tablette ou téléphone.

![Premier duel de Pokémath entre Pikachu et Chenipan](docs/combat.png)

## Faire une première partie

1. **Choisir la classe** avec la roue dentée. Le jeu démarre en CE1 pour proposer le calcul 12 − 4. En grande section, des cœurs permettent de compter dès le premier tour.
2. **Résoudre trois ou quatre défis** pour attaquer, soigner son Pokémon, puis achever le duel. Une erreur laisse le temps de réessayer sans perdre de PV. Le bouton « Un indice » montre une façon de raisonner.
3. **Capturer l'adversaire** en ramenant ses PV à zéro. Une bonne réponse donne une étoile. Même avec des indices, chaque victoire compte pour la collection.
4. **Ouvrir le Pokédex** pour retrouver un Pokémon par nom ou numéro. Un Pokémon capturé peut devenir le compagnon du joueur. Au premier tour, on peut aussi choisir un adversaire parmi les Pokémon accessibles.

## Débloquer les six groupes

Les 25 premiers Pokémon sont accessibles dès le départ. Pikachu, le n° 025, est le premier compagnon. Pour ouvrir les groupes suivants, il faut **gagner un duel** dans la classe correspondante ou une classe supérieure. Choisir la classe dans le menu ne suffit pas.

| Classe | Âge indicatif | Nouveau groupe | Total accessible | Défis du jeu |
| --- | --- | --- | ---: | --- |
| Grande section | 5–6 ans | 001 à 025 | 25 | Compter, réunir ou retirer des cœurs |
| CP | 6–7 ans | 026 à 040 | 40 | Ajouter, retirer, compter des groupes égaux |
| CE1 | 7–8 ans | 041 à 070 | 70 | Calculer des PV, additionner des coups identiques |
| CE2 | 8–9 ans | 071 à 100 | 100 | Mobiliser les tables, combiner deux opérations |
| CM1 | 9–10 ans | 101 à 130 | 130 | Trouver une fraction unitaire, interpréter un reste |
| CM2 | 10–11 ans | 131 à 151 | 151 | Prendre plusieurs parts d'une quantité, résoudre en plusieurs étapes |

Le plafond de la classe s'applique aussi aux compagnons. Par exemple, après une victoire en CM2, les 151 Pokémon deviennent accessibles. En revenant au CP, seuls les 40 premiers restent jouables. Les captures suivantes restent enregistrées et redeviennent disponibles dans une classe adaptée.

Chaque classe comporte **trois niveaux de calcul**. L'enfant gagne une médaille s'il réussit du premier coup, sans indice, au moins deux tours sur trois ou trois tours sur quatre. Deux médailles débloquent le deuxième niveau et quatre le troisième. Changer de classe relance le combat. Les niveaux acquis restent mémorisés séparément.

Les [repères pédagogiques et les liens vers les programmes français](docs/progression.md) expliquent les choix d'exercices. Pour les enfants qui ne lisent pas encore, un adulte peut lire les consignes à voix haute.

## Jouer hors connexion

Le fichier construit `dist/index.html` contient le code, les images et les polices. On peut le copier et l'ouvrir directement dans un navigateur. Les énoncés sont calculés localement. Le jeu n'utilise ni compte, ni serveur de jeu, ni appel à un service externe.

La sauvegarde utilise `localStorage`. Elle appartient au navigateur et à l'adresse utilisée. Une partie sur GitHub Pages et une partie ouverte depuis un fichier local ont des sauvegardes distinctes. Effacer les données du site efface la progression.

## Développer et vérifier

Utiliser Node.js 24 ou supérieur et npm.

```sh
npm ci
npm run dev
```

| Commande | Fonction |
| --- | --- |
| `npm test` | Vérifie les calculs, les limites par classe, les captures et la progression. |
| `npm run build` | Vérifie les types et produit le fichier autonome. |
| `npm run test:ui` | Joue dans le fichier construit avec Playwright et Google Chrome, réseau coupé. |
| `npm run preview` | Sert la version construite en local. |

Le moteur de jeu se trouve dans [src/game.ts](src/game.ts). La liste des images et les noms français sont assemblés dans [src/team.ts](src/team.ts). L'interface utilise React, TypeScript et Vite.

## Publier sur GitHub Pages

Le [workflow de publication](.github/workflows/pages.yml) s'exécute à chaque envoi sur `main` et peut être relancé depuis GitHub Actions. Il teste le moteur, construit le jeu, joue les scénarios dans Chrome puis déploie uniquement le contenu de `dist/`. Dans les paramètres Pages du dépôt, la source de publication doit être **GitHub Actions**. Voir le [guide GitHub Pages](https://docs.github.com/fr/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Crédits

Pokémath est un projet éducatif indépendant, sans affiliation avec les créateurs de Pokémon. Les 151 illustrations ont été fournies pour le projet et encodées en WebP. Les noms français ont été recoupés avec la [liste de Poképédia](https://www.pokepedia.fr/index.php/Liste_des_Pok%C3%A9mon_de_la_premi%C3%A8re_g%C3%A9n%C3%A9ration). Les personnages, visuels et marques Pokémon appartiennent à leurs titulaires respectifs.

Le [décor de prairie](docs/illustration.md) a été généré pour le jeu. Les polices Jersey 10 et Nunito sont embarquées avec leurs licences SIL Open Font License.
