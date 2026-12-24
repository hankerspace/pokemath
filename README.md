# Pokémath

**[Jouer à Pokémath](https://hankerspace.github.io/pokemath/)** · [Progression par classe](docs/progression.md) · [Déploiements](https://github.com/hankerspace/pokemath/actions/workflows/pages.yml)

Chenipan a 12 points de vie. Pikachu lui en retire 4 avec Éclair. Combien lui en reste-t-il ?

Dans Pokémath, chaque calcul fait avancer un combat. L'enfant choisit une réponse, voit les points de vie (PV) changer et peut capturer les 151 Pokémon de la première génération. Le jeu est en français et fonctionne entièrement dans le navigateur, sur ordinateur, tablette ou téléphone.

![Premier duel de Pokémath entre Pikachu et Chenipan](docs/combat.png)

## Faire une première partie

1. **Choisir la classe** avec la roue dentée. Le jeu démarre en CE1 pour proposer le calcul 12 − 4. En grande section, des cœurs permettent de compter dès le premier tour.
2. **Résoudre trois ou quatre défis** pour attaquer, soigner son Pokémon, puis achever le duel. Appuyer sur « Écouter » pour entendre la question ou sur « Un indice » pour voir comment raisonner.
3. **Capturer l'adversaire** en ramenant ses PV à zéro. Une bonne réponse donne une étoile. Même avec des indices, chaque victoire compte pour la collection.
4. **Ouvrir le Pokédex** pour retrouver un Pokémon par nom ou numéro. Un Pokémon capturé peut devenir le compagnon du joueur. Au premier tour, on peut aussi choisir un adversaire parmi les Pokémon accessibles.

## Aider les enfants qui apprennent à lire

Le bouton « Écouter » lit la question ou l'indice à voix haute. Pour les lire à chaque tour, activer **Réglages → Lecture auto**. Le jeu prononce « points de vie » pour PV et « trois quarts » pour 3/4. Écouter la question ne coûte aucune étoile et ne compte pas comme un indice.

La lecture utilise uniquement une [voix française locale du navigateur](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService). Si aucune voix n'est proposée, installer une voix française sur l'appareil, puis relancer le navigateur. Certains navigateurs exigent une première interaction avant la lecture automatique.

Après une première erreur, le choix essayé est barré. **Après deux réponses fausses**, les propositions disparaissent. Un dessin ou un calcul guide l'enfant. Il peut saisir sa réponse ou la construire avec les boutons − et +. Une pause de cinq secondes précède la validation, puis chaque nouvel essai en cas d'erreur. L'enfant conserve ses PV et peut toujours capturer son adversaire.

## Voir les attaques en action

Au premier tour, ouvre le Pokédex et choisis **Roucool** comme adversaire. Trouve la bonne réponse pour que **Pikachu lance Éclair**. Roucool riposte avec **Tornade**. Les PV diminuent à chaque impact. La flèche circulaire « Revoir les attaques » permet de recompter les coups sans modifier la partie.

Le Pokédex indique la capacité principale de chacun des 151 Pokémon. Selon le tour, un compagnon peut utiliser une autre attaque. Pikachu termine par exemple le duel avec Vive-Attaque. Métamorph utilise Morphing pour prendre l'apparence de son adversaire et copier ses attaques.

Le jeu associe 73 capacités offensives à 32 familles d'effets dessinés pour Pokémath. Les dégâts et le nombre d'attaques dépendent du problème de maths et du niveau de l'enfant. Avec la réduction des animations activée sur l'appareil, le nom de la capacité reste affiché et les PV changent directement.

## Régler les bruitages

Chaque attaque a son propre son. Le bruitage suit le mouvement et marque l'impact au moment où les PV diminuent, y compris pour les ripostes et chaque coup d'une série. En mode mouvement réduit, une série ne joue qu'un seul son.

Les bruitages sont activés au départ. Pour les couper, ouvre **Réglages → Effets sonores**. La coupure est immédiate et le navigateur garde ce choix. Le bouton « Écouter » et la lecture automatique restent indépendants.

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

## Une difficulté qui s'adapte

Chaque classe a **trois niveaux de calcul**. Pokémath garde les cinq dernières questions résolues dans chaque classe. À la fin du combat, il ajuste le niveau pour le duel suivant.

- **Quatre réussites sur cinq** dès le premier essai, sans demander d'indice, font monter d'un niveau.
- **Des erreurs sur deux questions différentes** font descendre d'un niveau. Plusieurs essais sur la même question comptent une seule fois.
- Dans les autres cas, l'enfant reste au même niveau. Un indice demandé sans erreur ne fait pas baisser le niveau. Écouter la question et prendre son temps ne coûtent rien.

Dès la deuxième question avec une erreur, un coup de pouce apparaît au tour suivant, même au niveau 1. L'enfant peut le voir et l'écouter. L'aide s'efface après deux réponses de suite réussies du premier coup sans demander d'indice.

Le niveau est visible dans **Réglages → Ma progression**. L'enfant conserve sa classe, ses captures et ses médailles. Il gagne une médaille en réussissant du premier coup sans demander d'indice au moins deux tours sur trois ou trois tours sur quatre.

Les [repères pédagogiques et les liens vers les programmes français](docs/progression.md) expliquent les choix d'exercices.

## Jouer hors connexion

Le fichier construit `dist/index.html` contient le code, les images, les bruitages et les polices. On peut le copier et l'ouvrir directement dans un navigateur. Les énoncés sont calculés localement. Le jeu n'utilise ni compte, ni serveur de jeu, ni appel à un service externe.

La sauvegarde utilise `localStorage`. Elle appartient au navigateur et à l'adresse utilisée. Une partie sur GitHub Pages et une partie ouverte depuis un fichier local ont des sauvegardes distinctes. Effacer les données du site efface la progression.

## Garder une copie ou changer d'appareil

1. Dans **Réglages → Sauvegarde**, choisir « Télécharger ma partie ». Conserver le fichier `pokemath-….json`.
2. Sur l'appareil de destination, ouvrir le même menu et choisir « Charger un fichier ».
3. Vérifier la classe, le tour, les Pokémon et les étoiles avant de sélectionner « Charger cette partie ». Il est possible de télécharger la partie actuelle avant de la remplacer.

La sauvegarde contient aussi les médailles, le compagnon, l'adversaire, les essais déjà faits et les derniers résultats par classe. Les anciennes parties reprennent au niveau correspondant aux médailles déjà gagnées. Le fichier est lu sur l'appareil. Un fichier incompatible laisse la partie intacte. Les préférences de lecture automatique et de bruitages restent propres au navigateur.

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

Le moteur de jeu se trouve dans [src/game.ts](src/game.ts). La liste des images et les noms français sont assemblés dans [src/team.ts](src/team.ts). Le [catalogue des attaques](src/moves.ts) associe chaque Pokémon à ses capacités. Les [effets de combat](src/effects.ts) sont dessinés dans un canevas HTML. L'interface utilise React, TypeScript et Vite.

## Publier sur GitHub Pages

Le [workflow de publication](.github/workflows/pages.yml) s'exécute à chaque envoi sur `main` et peut être relancé depuis GitHub Actions. Il teste le moteur, construit le jeu, joue les scénarios dans Chrome puis déploie uniquement le contenu de `dist/`. Dans les paramètres Pages du dépôt, la source de publication doit être **GitHub Actions**. Voir le [guide GitHub Pages](https://docs.github.com/fr/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Crédits

Pokémath est un projet éducatif indépendant, sans affiliation avec les créateurs de Pokémon. Les 151 illustrations ont été fournies pour le projet et encodées en WebP. Les noms français ont été recoupés avec la [liste de Poképédia](https://www.pokepedia.fr/index.php/Liste_des_Pok%C3%A9mon_de_la_premi%C3%A8re_g%C3%A9n%C3%A9ration). Les personnages, visuels et marques Pokémon appartiennent à leurs titulaires respectifs.

Les capacités ont été vérifiées dans les [données d'apprentissage de PokéAPI](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/pokemon_moves.csv) pour Rouge, Bleu et Jaune, avec les [noms français actuels](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/move_names.csv). Certaines s'apprennent par capsule ou avant l'évolution, comme [Charge pour Chrysacier](https://www.pokepedia.fr/Chrysacier/G%C3%A9n%C3%A9ration_1) et [Dard-Venin pour Coconfort](https://www.pokepedia.fr/Coconfort/G%C3%A9n%C3%A9ration_1).

Les 74 bruitages originaux ont été montés et mixés à partir d'effets créés avec Sound pour Pokémath. Ils sont regroupés dans [un fichier MP3](src/assets/attacks.mp3) et repérés dans [la liste des sons](src/soundCues.ts). Le [décor de prairie](docs/illustration.md) a été généré pour le jeu. Les polices Jersey 10 et Nunito sont embarquées avec leurs licences SIL Open Font License.
