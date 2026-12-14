# Océania — Pêche & Aventure 🎣

Un jeu de pêche et d'aventure **jouable directement dans le navigateur**, construit à partir des idées notées par le fils : cannes de plus en plus fortes, appâts de plus en plus gros, poissons de plus en plus précieux, boss à battre en tapant sur l'écran, roulette des poissons, voitures, maisons et barres de santé, de vie et de nourriture.

Aucune installation compliquée, aucun compte, aucune dépendance : **HTML + CSS + JavaScript**, poissons dessinés en vectoriel dans le navigateur, bruitages synthétisés et polices intégrées.

![Aperçu de la pêche sur l'Île de l'Aube](captures/01-peche.jpg)

## Lancer le jeu

Le plus simple, dans ce dossier :

```bash
python3 server.py
```

Le jeu s'ouvre dans le navigateur sur `http://127.0.0.1:8765/`.

- Choisir un autre port : `python3 server.py 9000`
- Ne pas ouvrir le navigateur automatiquement : `python3 server.py --no-open`
- Sur téléphone ou tablette (même Wi-Fi) : ouvrir `http://<adresse-IP-de-l'ordinateur>:8765/`
- On peut aussi ouvrir `index.html` directement par double-clic, mais le petit serveur local est conseillé (sauvegarde et accès depuis un autre appareil).

## Les idées du carnet, dans le jeu

| Idée notée | Dans Océania |
|---|---|
| Des cannes à pêche de plus en plus fortes qui coûtent de l'argent | **7 cannes** à acheter et équiper : Bambou (offerte, ×1) → Fibre Verte → Carbone → Titane → Plasma → Légendaire → Dieux (×4). Plus la canne est forte, plus chaque tap redresse la canne et entame la force du poisson. |
| Des appâts de plus en plus gros pour attraper de plus gros poissons et gagner plus | **6 appâts** de niveau 1 à 6 (miette de pain illimitée, ver de terre, crevette, calamar, leurre doré, appât légendaire). Un appât de niveau N ouvre les poissons jusqu'au niveau N et augmente la valeur des prises. |
| Des bateaux pour aller plus loin, avec du carburant | **5 bateaux** : Barque de l'Aube offerte (20 L), Chalutier Côtier (45 L), Vedette des Vagues (80 L), Yacht Explorateur (130 L), Croiseur Légendaire (220 L). **5 îles** à parcourir, de 12 L à 72 L de carburant selon le trajet. Le réservoir limite les îles accessibles. |
| Parier ses poissons sur une couleur : rouge, noir ou vert, le vert rapporte plus | **La Roulette des Poissons** au Casino : 15 cases (7 rouges, 7 noires, 1 verte). Rouge ou Noir = **×2**, Vert = **×8**. Bonne couleur : le poisson est vendu avec le multiplicateur. Mauvaise couleur : le poisson est perdu. |
| « Et aussi sur les féculents, ça rapporte plus d'argent » | Interprété (la famille ne se rappelait plus du sens exact) en **poissons féculents rares** : environ 1 prise sur 14 est un poisson pané, pâtes, riz ou patate qui vaut **×3** ! Le bonus augmente avec les appâts adaptés, le Palais des Marées et le Bolide Doré. |
| Des boss à poisson à battre, plus compliqués à redresser : il faut taper sur l'écran, plus le poisson est fort plus il faut taper | **5 boss**, un par île : Mérou Mammouth, Raie Manta Royale, Requin-Marteau d'Argent, Léviathan Abyssal et Poisson-Dragon Céleste. Pendant le combat, il faut **taper sur l'écran** (ou cliquer / appuyer sur Espace) pour garder la jauge de redressement au-dessus de zéro. Le poisson tire plus fort par moments (« IL TIRE FORT ! »). Chaque boss a sa propre force, sa canne conseillée et sa récompense ; une revanche rapporte 25 % de plus. |
| Acheter des voitures et des maisons, avec une voiture gratuite et une maison gratuite | **5 voitures** (Mini-Bulle offerte, 4x4 Baroudeur, Coupé Flamme, Limousine Étoile, Bolide Doré) et **5 maisons** (Cabane du Pêcheur offerte, Villa des Dunes, Maison du Port, Penthouse Marina, Palais des Marées). Elles donnent de vrais bonus : valeur des poissons, prix du carburant, places dans la poissonnière, barres maximales, prix des repas, chance de poisson féculent. |
| Des barres de santé, de la vie et de la nourriture | **Trois barres** en haut de l'écran : ❤️ Santé, ⚡ Vie, 🍄‍🟫 Nourriture. Lancer, voyager et défier un boss coûtent de la Vie ; la Nourriture baisse avec le temps et les actions ; à zéro, la Santé baisse et on peut s'évanouir (retour à la maison avec une petite perte de pièces). On mange à la Maison et on dort pour tout recharger. |
| Parcourir des îles avec son bateau, plus on a de carburant plus on va loin | Carte maritime avec 5 îles, routes colorées selon le carburant et le réservoir, station à 2 €/L (réduite par certaines voitures), achat de +5 L ou plein complet, voyage animé en bateau, et **retour de secours gratuit** si l'on est bloqué sans argent ou sans carburant. |

## Aperçus

| Combat de boss | Roulette des poissons |
|---|---|
| ![Boss Raie Manta Royale](captures/02-boss.jpg) | ![Roulette des poissons](captures/03-casino.jpg) |

| Carte des îles | Maison et repos |
|---|---|
| ![Carte maritime](captures/04-carte.jpg) | ![Maison, barres et repas](captures/05-maison.jpg) |

| Garage | Sur téléphone |
|---|---|
| ![Garage et voitures](captures/06-garage.jpg) | ![Aperçu mobile](captures/07-mobile.jpg) |

## Comment jouer

### Commandes

| Action | Souris / tactile | Clavier |
|---|---|---|
| Lancer la ligne | Bouton **Lancer la ligne** ou toucher la scène | `Espace` |
| Ferrer le poisson | Taper dès que **ÇA MORD !** apparaît | `Espace` |
| Redresser la canne | **Taper sur l'écran de pêche** (ou le bouton **TAPER !**) | `Espace` (appuis répétés) |
| Changer d'onglet | Barre latérale (ordinateur) ou barre en bas (téléphone) | — |
| Fermer l'aide | Bouton **Fermer** | `Échap` |

### Le cycle d'une pêche

1. **Lancer** : choisir un appât adapté à l'île, puis lancer. Chaque lancer consomme 1 appât (sauf la miette de pain, illimitée), un peu de Vie et de Nourriture.
2. **Attendre** : le bouchon flotte, un poisson s'approche.
3. **Ferrer** : quand « ÇA MORD ! » s'affiche, taper dans les 2,4 secondes.
4. **Redresser** : taper sans arrêt pour remplir la jauge de redressement et vider la barre de force du poisson. La jauge descend toute seule, et plus vite quand le poisson tire fort. Si elle tombe à zéro, le poisson s'échappe.
5. **Vendre ou garder** : à la prise, on peut vendre tout de suite le poisson, ou le garder dans la poissonnière pour le marché ou la roulette du casino.

### Les barres

- **❤️ Santé** : ne baisse que si la Nourriture est à zéro. À 0, on s'évanouit et on se réveille à la maison.
- **⚡ Vie** : coûte 1,5 par lancer (2,25 si on a très faim), 3 par voyage, 8 par défi de boss. Plus de Vie = impossible de lancer, de voyager ou de défier un boss : il faut manger ou dormir.
- **🍄‍🟫 Nourriture** : baisse lentement en jouant, et un peu à chaque lancer ou voyage. En dessous de 20 %, les coûts en Vie augmentent.

À la **Maison**, on peut dormir (retour à l'Île de l'Aube, jour suivant, barres rechargées) ou cuisiner : brochette de champignons 🍄‍🟫, poisson grillé avec le poisson le moins cher de la poissonnière, ou Festin du Port. Les maisons plus confortables réduisent le prix des repas et augmentent le maximum des barres.

## Les îles

| Île | Appât minimum | Poissons (4 espèces) | Boss | Récompense du boss |
|---|---|---|---|---|
| 🏝️ Île de l'Aube — La Baie des Débuts | Pain (niv. 1) | Sardinelle d'Argent, Poisson-Clown Rigolo, Dorade Soleil, Bar des Dunes | Mérou Mammouth | 450 € |
| 🐠 Récif de Corail — Le Jardin Arc-en-Ciel | Ver de terre (niv. 2) | Poisson-Perroquet, Chirurgien Bleu, Murène Ruban, Poisson-Coffre Velu | Raie Manta Royale | 1 600 € |
| ⚓ Épave du Kraken — L'Épave Maudite | Crevette rose (niv. 3) | Platax des Ruines, Barracuda d'Écume, Poisson-Lune Fantôme, Anguille Électrique | Requin-Marteau d'Argent | 5 500 € |
| 🐙 Fosse Abyssale — Les Profondeurs Bleues | Calamar (niv. 4) | Lanterne des Abysses, Vampire des Abysses, Espadon Spectral, Poisson-Voile Royal | Léviathan Abyssal | 20 000 € |
| ⭐ Île des Étoiles — Le Lagon Céleste | Leurre doré (niv. 5) | Poisson-Comète, Poisson-Cristal, Dragon des Mers, Poisson-Étoile Suprême | Poisson-Dragon Céleste | 65 000 € |

Chaque île a son décor animé : aube sur la plage, phare et coraux, épave sous un ciel d'orage, pics rocheux sous la lune, île de cristal et planète à anneaux.

### Trajets en carburant (litres)

| Depuis / vers | Aube | Récif | Épave | Fosse | Étoiles |
|---|---|---|---|---|---|
| **Aube** | — | 12 | 20 | 36 | 72 |
| **Récif** | 12 | — | 12 | 26 | 60 |
| **Épave** | 20 | 12 | — | 24 | 52 |
| **Fosse** | 36 | 26 | 24 | — | 48 |
| **Étoiles** | 72 | 60 | 52 | 48 | — |

Avec la **Barque** (20 L), on atteint le Récif et l'Épave. Le **Chalutier** (45 L) ouvre la Fosse Abyssale. La **Vedette** (80 L) permet enfin d'atteindre l'Île des Étoiles. Les bateaux plus grands offrent en plus un bonus de valeur sur les poissons.

## Astuces de pêcheur

1. Au départ, on a 60 €, une canne en bambou, une barque, la Mini-Bulle et la Cabane du Pêcheur. Les **5 vers de terre** offerts sont plus efficaces que le pain : ne pas hésiter à les utiliser (bouton **Ver de terre** dans *Mon matériel*).
2. Le **Mérou Mammouth** de l'Île de l'Aube est battable avec la canne en bambou (environ 40 taps) : sa récompense de 450 € finance rapidement la Canne Fibre Verte (150 €) et de nouveaux appâts.
3. Une fois au Récif, la **Crevette rose** ouvre la Murène et le Poisson-Coffre ; le boss suivant demande la Canne Fibre Verte ou mieux.
4. Pour la Fosse, il faut au moins le **Calamar** (niveau 4) et de préférence la **Canne Titane** ou Plasma. Pour l'Île des Étoiles, prévoir le **Leurre doré** ou l'**Appât légendaire**.
5. Garder les plus beaux poissons (rares, épiques, féculents) pour la **roulette** : un Vert rapporte 8 fois la valeur du poisson. Le marché reste disponible pour vendre sans risque.
6. Si l'on est bloqué sans carburant ou sans pièces sur une île, la **Carte** propose un *Retour de secours gratuit* vers l'Île de l'Aube. On peut aussi toujours dormir à la maison.

## Sauvegarde

- La partie est **sauvegardée automatiquement** dans le navigateur (`localStorage`, clé `oceania_save_v2`) après chaque action importante et toutes les 6 secondes.
- Le bouton **❓ Aide** en haut à droite affiche le guide du pêcheur, les statistiques de la partie et le bouton **🔄 Recommencer une nouvelle partie**.
- La sauvegarde est propre à chaque navigateur et à chaque appareil.

## Structure du projet

```
quatrieme-jeu/
├── index.html              # page unique du jeu
├── server.py               # petit serveur local sans dépendance (port 8765 par défaut)
├── README.md
├── captures/               # captures d'écran (aperçus du README)
├── assets/fonts/           # polices Fredoka et Nunito intégrées (WOFF2, licence OFL)
└── src/
    ├── css/
    │   ├── fonts.css       # déclaration des polices locales
    │   ├── base.css        # variables, boutons, HUD, modales, toasts, animations
    │   ├── layout.css      # structure, scène de pêche, panneau latéral
    │   ├── views.css       # Carte, Boutique, Casino, Maison, Garage
    │   └── responsive.css  # adaptation 1440 → 360 px, mobile, mouvement réduit
    └── js/
        ├── data.js         # îles, 20 poissons, 5 boss, cannes, appâts, bateaux, voitures, maisons, trajets
        ├── state.js        # état de la partie, sauvegarde, calculs (valeurs, féculents, carburant…)
        ├── audio.js        # bruitages synthétisés (Web Audio API)
        ├── art.js          # poissons vectoriels dessinés en Canvas 2D
        ├── scene.js        # scène de pêche animée (ciel, mer, île, pêcheur, canne, ligne, poisson)
        ├── fishing.js      # machine à états de la pêche et des combats de boss
        ├── ui.js           # interface, navigation, vues, modales, confettis, roulette
        └── main.js         # démarrage et boucle principale
```

## Notes techniques

- **HTML, CSS et JavaScript classiques** : aucun build, aucun framework, aucune requête réseau à l'exécution.
- La scène de pêche, les 25 créatures marines et la roulette sont dessinées en **Canvas 2D / SVG** ; aucun fichier image n'est nécessaire.
- Les sons (lancer, toucher, fanfare de prise, roulette, boss…) sont générés en direct avec l'**API Web Audio** ; le bouton 🔈 permet de les couper.
- **Sauvegarde locale** et reprise automatique ; aucune donnée n'est envoyée sur Internet.
- **Responsive** : ordinateur (barre latérale, scène et panneau latéral), tablette (empilement), téléphone (barre de navigation fixe en bas, carte glissable, textes adaptés). Testé dans Chromium en 1440×900, ~1040 px, 390×740 et 360×640.
- Respect de `prefers-reduced-motion` pour les animations.

## Crédits

- Idées originales du jeu : le carnet du fils (pêche, cannes, appâts, boss, bateaux, carburant, roulette, voitures, maisons, barres, féculents).
- Réalisation et direction artistique : prototype **Océania**.
- Polices : *Fredoka* et *Nunito* (Google Fonts, licence SIL Open Font License 1.1), intégrées localement dans `assets/fonts/`.
