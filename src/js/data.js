/* ============================================================
   OCÉANIA — Données du jeu
   Toutes les espèces, îles, cannes, appâts, bateaux, voitures
   et maisons sont définis ici. Les textes sont en français.
   ============================================================ */
window.OC = window.OC || {};

OC.RARITY = {
  common:    { label: 'Commun',     weight: 60, color: '#3f7d9c', bg: '#e3f2f8', stars: 1 },
  uncommon:  { label: 'Peu commun', weight: 30, color: '#1d8a63', bg: '#e0f6ec', stars: 2 },
  rare:      { label: 'Rare',       weight: 12, color: '#2563c9', bg: '#e3edff', stars: 3 },
  epic:      { label: 'Épique',     weight: 5,  color: '#7a3fd0', bg: '#efe5ff', stars: 4 },
  legendary: { label: 'Légendaire', weight: 2,  color: '#b56a00', bg: '#fff1cc', stars: 5 },
  boss:      { label: 'Boss',       weight: 0,  color: '#c8322b', bg: '#ffe5df', stars: 6 }
};

OC.ECONOMY = {
  startMoney: 60,
  startFuel: 20,
  startWorms: 5,
  baseCooler: 8,
  castEnergy: 1.5,
  castFood: 1.0,
  travelEnergy: 3,
  bossEnergy: 8,
  fuelBasePrice: 2,
  hungerPerSecond: 0.055,
  starvationHealthPerSecond: 0.85,
  feculentBaseChance: 0.07,
  feculentBonusPerLevel: 0.015,
  feculentMaxChance: 0.20,
  feculentMultiplier: 3,
  bossRepeatRatio: 0.25
};

/* ------------------------------------------------------------------
   ÎLES
   ------------------------------------------------------------------ */
OC.ISLANDS = [
  {
    id: 'aube',
    name: "Île de l'Aube",
    spot: 'La Baie des Débuts',
    tagline: 'Des poissons rigolos pour bien commencer',
    desc: "Une plage dorée, une cabane et des poissons qui mordent à tous les coups (ou presque).",
    minBait: 1,
    map: { x: 160, y: 395 },
    theme: {
      style: 'palm', ambient: 'birds',
      sky: ['#ffb07c', '#ffd9ae', '#c9eef0'],
      sun: { x: 0.79, y: 0.29, r: 0.06, color: '#ffe58f', glow: 'rgba(255, 213, 130, 0.65)', moon: false },
      sea: ['#48bfcb', '#1a88a6', '#0b5378'],
      horizon: '#ffe8bf',
      far: '#c97a5d', cloud: '#fff2df', cloudAlpha: 0.7,
      coral: ['#ff8a70', '#ffc45c', '#7ad6c4'],
      particle: '#fff3c9'
    }
  },
  {
    id: 'recif',
    name: 'Récif de Corail',
    spot: 'Le Jardin Arc-en-Ciel',
    tagline: 'Des poissons colorés par dizaines',
    desc: "Un lagon transparent plein de coraux multicolores. Les poissons y sont plus vifs… et plus chers !",
    minBait: 2,
    map: { x: 335, y: 215 },
    theme: {
      style: 'lighthouse', ambient: 'sparkle',
      sky: ['#4fc3f0', '#9be4fb', '#e3f8ff'],
      sun: { x: 0.81, y: 0.2, r: 0.055, color: '#fff6c2', glow: 'rgba(255, 247, 194, 0.65)', moon: false },
      sea: ['#2ad0dc', '#0aa2c0', '#086d96'],
      horizon: '#e8fbff',
      far: '#5d9f8a', cloud: '#ffffff', cloudAlpha: 0.85,
      coral: ['#ff6f91', '#ffb347', '#6fe3c1', '#8b7bff'],
      particle: '#ffffff'
    }
  },
  {
    id: 'epave',
    name: 'Épave du Kraken',
    spot: "L'Épave Maudite",
    tagline: 'Un bateau fantôme et des poissons d\u2019acier',
    desc: "Une vieille épave échouée sous un ciel d'orage. Les poissons des ruines sont coriaces et rapportent gros.",
    minBait: 3,
    map: { x: 485, y: 445 },
    theme: {
      style: 'wreck', ambient: 'embers',
      sky: ['#345573', '#6f95aa', '#b4ccd2'],
      sun: { x: 0.72, y: 0.26, r: 0.05, color: '#f3ead0', glow: 'rgba(238, 232, 205, 0.35)', moon: false },
      sea: ['#3a8b9a', '#1b5d78', '#0b3750'],
      horizon: '#b9d2d4',
      far: '#395568', cloud: '#dbe6e8', cloudAlpha: 0.75,
      coral: ['#b06a4c', '#d8a75a', '#517b84'],
      particle: '#ffd27a'
    }
  },
  {
    id: 'fosse',
    name: 'Fosse Abyssale',
    spot: 'Les Profondeurs Bleues',
    tagline: 'Des créatures lumineuses venues du fond',
    desc: "La nuit tombe sur une mer presque noire. Ici vivent des poissons lumineux et le terrible Léviathan.",
    minBait: 4,
    map: { x: 700, y: 320 },
    theme: {
      style: 'spires', ambient: 'plankton',
      sky: ['#10153f', '#2a2a72', '#6b4a9e'],
      sun: { x: 0.8, y: 0.22, r: 0.06, color: '#e6edff', glow: 'rgba(198, 214, 255, 0.55)', moon: true },
      sea: ['#2c3f98', '#1a236c', '#070b34'],
      horizon: '#7b6fc9',
      far: '#1a1c4a', cloud: '#3b3f7d', cloudAlpha: 0.45,
      coral: ['#5ff5ff', '#a06bff', '#3b6bff'],
      particle: '#7ff7ff', stars: 70
    }
  },
  {
    id: 'etoiles',
    name: 'Île des Étoiles',
    spot: 'Le Lagon Céleste',
    tagline: 'Le trésor caché au bout de l\u2019océan',
    desc: "Une île qui flotte sous les étoiles, gardée par le Poisson-Dragon Céleste. Le paradis des pêcheurs légendaires.",
    minBait: 5,
    map: { x: 875, y: 125 },
    theme: {
      style: 'crystal', ambient: 'stars',
      sky: ['#17134d', '#462a8a', '#a34fa5'],
      sun: { x: 0.78, y: 0.22, r: 0.085, color: '#ffe6f4', glow: 'rgba(255, 202, 238, 0.5)', moon: true, ring: true },
      sea: ['#5a62d6', '#2e2f95', '#101044'],
      horizon: '#c78ae0',
      far: '#272160', cloud: '#6c4a9c', cloudAlpha: 0.4,
      coral: ['#ffd76a', '#7ff7ff', '#ff8ad8'],
      particle: '#ffe9a8', stars: 110
    }
  }
];

/* ------------------------------------------------------------------
   POISSONS  (4 par île = 20 espèces)
   stamina = nombre de "taper" de base pour le vaincre
   pull    = vitesse à laquelle la canne redescent (par seconde)
   ------------------------------------------------------------------ */
OC.FISH = [
  /* ---------------- ÎLE DE L'AUBE ---------------- */
  {
    id: 'sardinelle', name: "Sardinelle d'Argent", island: 'aube', rarity: 'common',
    baitReq: 1, value: 6, stamina: 8, pull: 6.0, chargeMult: 1.8, chargeDur: 0.8, chargeEvery: 3.9,
    kg: [0.2, 0.6], shape: 'slim',
    colors: { body: '#b9d5e8', belly: '#f7fbff', fin: '#6e99b8', accent: '#3f82ad' },
    desc: "Petite, rapide, mais toujours partante pour un petit tour."
  },
  {
    id: 'clown', name: 'Poisson-Clown Rigolo', island: 'aube', rarity: 'common',
    baitReq: 1, value: 10, stamina: 10, pull: 6.8, chargeMult: 1.85, chargeDur: 0.85, chargeEvery: 3.8,
    kg: [0.3, 0.9], shape: 'round',
    colors: { body: '#ff7a2f', belly: '#ffd6a3', fin: '#ff9d4d', accent: '#ffffff', pattern: 'stripes' },
    desc: "Il fait des cabrioles dès qu'il voit un appât."
  },
  {
    id: 'dorade', name: 'Dorade Soleil', island: 'aube', rarity: 'uncommon',
    baitReq: 2, value: 24, stamina: 16, pull: 8.2, chargeMult: 1.9, chargeDur: 0.85, chargeEvery: 3.7,
    kg: [0.8, 2.2], shape: 'flat',
    colors: { body: '#ffc44d', belly: '#fff0c2', fin: '#ff9a3d', accent: '#e07a1f' },
    desc: "On dirait un petit soleil qui nage."
  },
  {
    id: 'bar', name: 'Bar des Dunes', island: 'aube', rarity: 'rare',
    baitReq: 3, value: 55, stamina: 26, pull: 10.2, chargeMult: 1.95, chargeDur: 0.9, chargeEvery: 3.6,
    kg: [1.5, 3.8], shape: 'slim',
    colors: { body: '#5aa7b5', belly: '#e9f6f7', fin: '#2d6d86', accent: '#ffcf6b', pattern: 'lines' },
    desc: "Un sacré combattant : il tire fort sur la ligne !"
  },

  /* ---------------- RÉCIF DE CORAIL ---------------- */
  {
    id: 'perroquet', name: 'Poisson-Perroquet', island: 'recif', rarity: 'common',
    baitReq: 2, value: 28, stamina: 22, pull: 8.8, chargeMult: 1.9, chargeDur: 0.85, chargeEvery: 3.7,
    kg: [0.6, 1.7], shape: 'round',
    colors: { body: '#2fd0b8', belly: '#c9fff2', fin: '#ff7da6', accent: '#ffd85a', pattern: 'scales' },
    desc: "Coloré comme un arc-en-ciel, il croque les coraux toute la journée."
  },
  {
    id: 'chirurgien', name: 'Chirurgien Bleu', island: 'recif', rarity: 'uncommon',
    baitReq: 2, value: 42, stamina: 28, pull: 10.0, chargeMult: 1.95, chargeDur: 0.9, chargeEvery: 3.6,
    kg: [0.5, 1.3], shape: 'flat',
    colors: { body: '#2f6be6', belly: '#9fc4ff', fin: '#0d2f8a', accent: '#ffd23f', pattern: 'lines' },
    desc: "Vif comme l'éclair, avec une queue jaune citron."
  },
  {
    id: 'murene', name: 'Murène Ruban', island: 'recif', rarity: 'rare',
    baitReq: 3, value: 85, stamina: 38, pull: 12.0, chargeMult: 2.0, chargeDur: 0.9, chargeEvery: 3.5,
    kg: [1.2, 3.2], shape: 'eel',
    colors: { body: '#57bd5a', belly: '#e9f7a8', fin: '#2a7c43', accent: '#ffe066' },
    desc: "Elle se tortille dans tous les sens pour échapper à l'hameçon."
  },
  {
    id: 'coffre', name: 'Poisson-Coffre Velu', island: 'recif', rarity: 'epic',
    baitReq: 4, value: 160, stamina: 48, pull: 13.5, chargeMult: 2.0, chargeDur: 0.95, chargeEvery: 3.5,
    kg: [2.5, 5.2], shape: 'round',
    colors: { body: '#ffd23f', belly: '#fff3b8', fin: '#2f2f45', accent: '#ffffff', pattern: 'spots' },
    desc: "Un vrai coffre-fort vivant : gros, rond et très précieux."
  },

  /* ---------------- ÉPAVE DU KRAKEN ---------------- */
  {
    id: 'platax', name: 'Platax des Ruines', island: 'epave', rarity: 'uncommon',
    baitReq: 3, value: 110, stamina: 42, pull: 11.5, chargeMult: 1.95, chargeDur: 0.9, chargeEvery: 3.6,
    kg: [1.5, 3.6], shape: 'flat',
    colors: { body: '#c3d3de', belly: '#f5f9fb', fin: '#63798c', accent: '#222b38', pattern: 'stripes' },
    desc: "Il rôde autour de l'épave en bandes argentées."
  },
  {
    id: 'barracuda', name: "Barracuda d'Écume", island: 'epave', rarity: 'rare',
    baitReq: 3, value: 190, stamina: 54, pull: 14.0, chargeMult: 2.0, chargeDur: 0.95, chargeEvery: 3.5,
    kg: [2.5, 6.2], shape: 'slim',
    colors: { body: '#7fb5c7', belly: '#f2fbff', fin: '#36657f', accent: '#d7f7ff', teeth: true },
    desc: "Long comme une flèche et deux fois plus rapide."
  },
  {
    id: 'lune', name: 'Poisson-Lune Fantôme', island: 'epave', rarity: 'epic',
    baitReq: 4, value: 360, stamina: 68, pull: 15.5, chargeMult: 2.0, chargeDur: 1.0, chargeEvery: 3.6,
    kg: [6, 13], shape: 'round',
    colors: { body: '#b9d9f2', belly: '#eefaff', fin: '#7ba8d6', accent: '#ffffff', glow: '#bfefff', pattern: 'spots', tallFins: true },
    desc: "Il brille d'une lueur blafarde et semble flotter dans l'eau."
  },
  {
    id: 'anguille', name: 'Anguille Électrique', island: 'epave', rarity: 'epic',
    baitReq: 5, value: 620, stamina: 78, pull: 17.5, chargeMult: 2.1, chargeDur: 1.0, chargeEvery: 3.4,
    kg: [3, 7], shape: 'eel',
    colors: { body: '#3f68c9', belly: '#fff3a8', fin: '#22357a', accent: '#ffe45c', glow: '#ffe45c' },
    desc: "Attention aux étincelles ! Elle envoie de petits coups de jus."
  },

  /* ---------------- FOSSE ABYSSALE ---------------- */
  {
    id: 'lanterne', name: 'Lanterne des Abysses', island: 'fosse', rarity: 'rare',
    baitReq: 4, value: 450, stamina: 70, pull: 15.5, chargeMult: 2.05, chargeDur: 1.0, chargeEvery: 3.5,
    kg: [1, 2.6], shape: 'round',
    colors: { body: '#253a7a', belly: '#3e5ca8', fin: '#1a2555', accent: '#7ff7ff', glow: '#7ff7ff', lure: true, pattern: 'spots' },
    desc: "Sa petite lampe attire les curieux… et les pêcheurs malins."
  },
  {
    id: 'vampire', name: 'Vampire des Abysses', island: 'fosse', rarity: 'epic',
    baitReq: 5, value: 900, stamina: 92, pull: 18.0, chargeMult: 2.1, chargeDur: 1.0, chargeEvery: 3.4,
    kg: [2.5, 5.5], shape: 'round',
    colors: { body: '#8c1f44', belly: '#d95b7c', fin: '#3d0d25', accent: '#ffd9e2', glow: '#ff4d6d', fangs: true, spiky: true },
    desc: "Il vit dans le noir total et n'a peur de rien."
  },
  {
    id: 'espadon', name: 'Espadon Spectral', island: 'fosse', rarity: 'epic',
    baitReq: 5, value: 1500, stamina: 108, pull: 20.0, chargeMult: 2.15, chargeDur: 1.0, chargeEvery: 3.4,
    kg: [20, 45], shape: 'sword',
    colors: { body: '#8fdfe8', belly: '#e8fdff', fin: '#3d97b8', accent: '#ffffff', glow: '#8ff8ff' },
    desc: "Son épée lumineuse fend les eaux profondes."
  },
  {
    id: 'voile', name: 'Poisson-Voile Royal', island: 'fosse', rarity: 'legendary',
    baitReq: 6, value: 2400, stamina: 125, pull: 23.0, chargeMult: 2.2, chargeDur: 1.05, chargeEvery: 3.3,
    kg: [8, 16], shape: 'sail',
    colors: { body: '#6f4be0', belly: '#f1d7ff', fin: '#ffd76a', accent: '#fff1a8', glow: '#ffd76a' },
    desc: "Sa grande voile dorée est un spectacle rare."
  },

  /* ---------------- ÎLE DES ÉTOILES ---------------- */
  {
    id: 'comete', name: 'Poisson-Comète', island: 'etoiles', rarity: 'rare',
    baitReq: 5, value: 1600, stamina: 105, pull: 19.0, chargeMult: 2.1, chargeDur: 1.0, chargeEvery: 3.4,
    kg: [2, 4.5], shape: 'slim',
    colors: { body: '#ffd45c', belly: '#fff7d6', fin: '#ff7dc4', accent: '#ffffff', glow: '#ffd76a', sparkle: true },
    desc: "Il laisse derrière lui une traînée de poussière d'étoiles."
  },
  {
    id: 'cristal', name: 'Poisson-Cristal', island: 'etoiles', rarity: 'epic',
    baitReq: 5, value: 2600, stamina: 122, pull: 21.0, chargeMult: 2.15, chargeDur: 1.0, chargeEvery: 3.3,
    kg: [3, 6.5], shape: 'crystal',
    colors: { body: '#82e9ff', belly: '#effeff', fin: '#4a9eff', accent: '#ffffff', glow: '#b8fbff' },
    desc: "Taillé comme un diamant, il chante quand il touche l'eau."
  },
  {
    id: 'dragonmer', name: 'Dragon des Mers', island: 'etoiles', rarity: 'epic',
    baitReq: 6, value: 4200, stamina: 142, pull: 23.5, chargeMult: 2.2, chargeDur: 1.05, chargeEvery: 3.3,
    kg: [10, 22], shape: 'dragon',
    colors: { body: '#2fc9b8', belly: '#d6fff5', fin: '#1a7d93', accent: '#ffd76a', glow: '#6fe6ff', whiskers: true },
    desc: "Un cousin du grand boss céleste. Sacrément puissant !"
  },
  {
    id: 'supreme', name: 'Poisson-Étoile Suprême', island: 'etoiles', rarity: 'legendary',
    baitReq: 6, value: 6500, stamina: 162, pull: 26.0, chargeMult: 2.25, chargeDur: 1.05, chargeEvery: 3.2,
    kg: [5, 9.5], shape: 'star',
    colors: { body: '#ff9ad5', belly: '#fff2bf', fin: '#6fe6ff', accent: '#ffffff', glow: '#fff2a8', sparkle: true },
    desc: "La prise la plus fabuleuse de tout l'océan. Presque un mythe !"
  }
];

/* ------------------------------------------------------------------
   BOSS  (1 par île)
   ------------------------------------------------------------------ */
OC.BOSSES = {
  merou: {
    id: 'merou', island: 'aube', name: 'Mérou Mammouth', title: 'Le Titan de la Baie',
    value: 450, stamina: 36, pull: 11.0, chargeMult: 1.9, chargeDur: 1.0, chargeEvery: 4.2,
    kg: [16, 22], shape: 'round', recommendedRod: 0,
    colors: { body: '#7d8f4a', belly: '#f0e2b0', fin: '#4c5b30', accent: '#ffcf6b', pattern: 'spots', grumpy: true, huge: true },
    desc: "Énorme, grognon et très fort à la ligne. Prépare tes doigts !",
    intro: "Le Mérou Mammouth sort de sa grotte dans un nuage de bulles !"
  },
  raie: {
    id: 'raie', island: 'recif', name: 'Raie Manta Royale', title: 'La Reine du Récif',
    value: 1600, stamina: 66, pull: 15.0, chargeMult: 2.0, chargeDur: 1.0, chargeEvery: 4.0,
    kg: [42, 58], shape: 'ray', recommendedRod: 1,
    colors: { body: '#3d55c9', belly: '#e8f0ff', fin: '#6c8cff', accent: '#7ff7ff', glow: '#7ff7ff', pattern: 'spots' },
    desc: "Elle glisse dans le lagon comme un grand oiseau des mers.",
    intro: "Une ombre immense passe sous ta ligne… la Raie Manta Royale est là !"
  },
  requin: {
    id: 'requin', island: 'epave', name: "Requin-Marteau d'Argent", title: "Le Gardien de l'Épave",
    value: 5500, stamina: 100, pull: 19.0, chargeMult: 2.1, chargeDur: 1.0, chargeEvery: 3.8,
    kg: [65, 92], shape: 'shark', recommendedRod: 2,
    colors: { body: '#9db4c7', belly: '#eef4f8', fin: '#5f778c', accent: '#ffcf6b', glow: '#dff4ff', hammer: true },
    desc: "Son marteau étincelant protège l'épave depuis des années.",
    intro: "L'eau bouillonne près de l'épave… Le Requin-Marteau d'Argent arrive !"
  },
  leviat: {
    id: 'leviat', island: 'fosse', name: 'Léviathan Abyssal', title: 'Le Roi des Profondeurs',
    value: 20000, stamina: 155, pull: 24.0, chargeMult: 2.2, chargeDur: 1.05, chargeEvery: 3.5,
    kg: [120, 175], shape: 'serpent', recommendedRod: 3,
    colors: { body: '#2d2060', belly: '#7358cf', fin: '#181038', accent: '#5ff5ff', glow: '#5ff5ff', pattern: 'spots' },
    desc: "Un serpent de mer géant qui fait trembler la fosse entière.",
    intro: "La mer se soulève… Le Léviathan Abyssal déploie ses anneaux lumineux !"
  },
  dragon: {
    id: 'dragon', island: 'etoiles', name: 'Poisson-Dragon Céleste', title: 'Le Seigneur des Étoiles',
    value: 65000, stamina: 200, pull: 29.0, chargeMult: 2.3, chargeDur: 1.1, chargeEvery: 3.3,
    kg: [240, 320], shape: 'dragon', recommendedRod: 4,
    colors: { body: '#f2bb3f', belly: '#fff3c2', fin: '#6fe6ff', accent: '#ffffff', glow: '#6fe6ff', whiskers: true, pattern: 'stars' },
    desc: "Le boss ultime. Seuls les pêcheurs les plus rapides peuvent le vaincre !",
    intro: "Le ciel s'illumine… Le Poisson-Dragon Céleste sort du lagon céleste !"
  }
};

/* ------------------------------------------------------------------
   CANNES À PÊCHE
   ------------------------------------------------------------------ */
OC.RODS = [
  { id: 'bambou',     name: 'Canne en Bambou',   price: 0,     power: 1.0,  shaft: '#c9934f', grip: '#7a4c22', glow: null,      desc: "Solide et fidèle, elle redresse les petits poissons." },
  { id: 'fibre',      name: 'Canne Fibre Verte', price: 150,   power: 1.3,  shaft: '#39b97c', grip: '#166b48', glow: null,      desc: "Plus légère, plus souple : parfaite pour le récif." },
  { id: 'carbone',    name: 'Canne Carbone',     price: 600,   power: 1.65, shaft: '#33465e', grip: '#ff6b57', glow: null,      desc: "Rigide et précise. Les gros poissons commencent à trembler." },
  { id: 'titane',     name: 'Canne Titane',      price: 2000,  power: 2.05, shaft: '#9ab7d9', grip: '#2c4a75', glow: '#dff4ff', desc: "Un métal incassable pour les combats qui durent." },
  { id: 'plasma',     name: 'Canne Plasma',      price: 6500,  power: 2.55, shaft: '#8a5cff', grip: '#2a1666', glow: '#5ff5ff', desc: "Elle crépite d'énergie à chaque coup de poignet." },
  { id: 'legendaire', name: 'Canne Légendaire',  price: 18000, power: 3.15, shaft: '#ffc83d', grip: '#8a4b12', glow: '#fff3c4', desc: "Une canne en or massif que les rois des mers respectent." },
  { id: 'dieux',      name: 'Canne des Dieux',   price: 48000, power: 4.0,  shaft: '#5ff5ff', grip: '#1a3f8a', glow: '#ffffff', desc: "La canne ultime. Un seul coup de poignet soulève les vagues !" }
];

/* ------------------------------------------------------------------
   APPÂTS
   ------------------------------------------------------------------ */
OC.BAITS = [
  { id: 'pain',        name: 'Miette de pain',    level: 1, price: 0,   valueMult: 1.0,  emoji: '🍞', color: '#d9a45b', desc: "Toujours disponible, gratuit et illimité. Attire les petits poissons." },
  { id: 'ver',         name: 'Ver de terre',      level: 2, price: 3,   valueMult: 1.05, emoji: '🪱', color: '#d97a6c', desc: "Le classique qui frétille. Débloque les poissons de niveau 2." },
  { id: 'crevette',    name: 'Crevette rose',     level: 3, price: 8,   valueMult: 1.12, emoji: '🦐', color: '#ff8a9a', desc: "Fraîche et parfumée. Débloque les poissons de niveau 3." },
  { id: 'calamar',     name: 'Calamar',           level: 4, price: 20,  valueMult: 1.20, emoji: '🦑', color: '#a98bff', desc: "Un appât de pro pour les eaux profondes (niveau 4)." },
  { id: 'dore',        name: 'Leurre doré',       level: 5, price: 45,  valueMult: 1.30, emoji: '🪙', color: '#ffc83d', desc: "Brille de mille feux : attire les poissons de niveau 5." },
  { id: 'legendaire',  name: 'Appât légendaire',  level: 6, price: 110, valueMult: 1.45, emoji: '🌟', color: '#6fe6ff', desc: "Le repas préféré des poissons légendaires (niveau 6)." }
];

/* ------------------------------------------------------------------
   BATEAUX
   ------------------------------------------------------------------ */
OC.BOATS = [
  { id: 'barque',    name: "Barque de l'Aube",    price: 0,     tank: 20,  valueBonus: 0,    duration: 2.0, emoji: '🛶', hull: '#9c6238', stripe: '#f5c26b', deck: '#e9be84', desc: "Offerte au départ. Réservoir 20 L : de quoi explorer les premières îles." },
  { id: 'chalutier', name: 'Chalutier Côtier',    price: 1500,  tank: 45,  valueBonus: 0.05, duration: 1.8, emoji: '⛵', hull: '#1e6f8f', stripe: '#f4f1e4', deck: '#d9b27a', desc: "Réservoir 45 L : atteins la Fosse Abyssale. +5 % sur la valeur des prises." },
  { id: 'vedette',   name: 'Vedette des Vagues',  price: 6500,  tank: 80,  valueBonus: 0.10, duration: 1.5, emoji: '🚤', hull: '#e64f3c', stripe: '#fff3d6', deck: '#f6ddc0', desc: "Réservoir 80 L : file jusqu'à l'Île des Étoiles ! +10 % sur les prises." },
  { id: 'yacht',     name: 'Yacht Explorateur',   price: 22000, tank: 130, valueBonus: 0.16, duration: 1.3, emoji: '🛥️', hull: '#f4f0e4', stripe: '#d4a437', deck: '#e8d5b5', desc: "Réservoir 130 L et grand confort. +16 % sur la valeur des prises." },
  { id: 'croiseur',  name: 'Croiseur Légendaire', price: 75000, tank: 220, valueBonus: 0.25, duration: 1.1, emoji: '🛳️', hull: '#33256e', stripe: '#5ff5ff', deck: '#5b4aa0', desc: "Le roi des océans : 220 L de réservoir et +25 % sur toutes les prises." }
];

/* ------------------------------------------------------------------
   VOITURES  (une voiture gratuite au départ)
   ------------------------------------------------------------------ */
OC.CARS = [
  { id: 'mini',      name: 'Mini-Bulle',       price: 0,     valueBonus: 0,    fuelDiscount: 0,    feculentBonus: 0,    emoji: '🚗', paint: '#58c9c2', desc: "Petite, mignonne et offerte avec la maison. Elle roule à merveille !" },
  { id: 'quatre',    name: '4x4 Baroudeur',    price: 1400,  valueBonus: 0,    fuelDiscount: 0.20, feculentBonus: 0,    emoji: '🚙', paint: '#e07a3f', desc: "Il grimpe partout et consomme moins : carburant -20 %." },
  { id: 'coupe',     name: 'Coupé Flamme',     price: 4800,  valueBonus: 0.10, fuelDiscount: 0,    feculentBonus: 0,    emoji: '🏎️', paint: '#e94c4c', desc: "Rapide comme le vent : +10 % sur la valeur de tes poissons." },
  { id: 'limousine', name: 'Limousine Étoile', price: 14000, valueBonus: 0.15, fuelDiscount: 0.20, feculentBonus: 0,    emoji: '🚘', paint: '#4b5bd6', desc: "Tout le monde te regarde : +15 % valeur et carburant -20 %." },
  { id: 'bolide',    name: 'Bolide Doré',      price: 42000, valueBonus: 0.25, fuelDiscount: 0.30, feculentBonus: 0.10, emoji: '🚀', paint: '#d4a437', desc: "La voiture de rêve : +25 % valeur, carburant -30 %, +10 % de chance de poisson féculent." }
];

/* ------------------------------------------------------------------
   MAISONS  (une maison gratuite au départ)
   ------------------------------------------------------------------ */
OC.HOUSES = [
  { id: 'cabane',    name: 'Cabane du Pêcheur', price: 0,     cooler: 8,  max: { sante: 100, vie: 100, faim: 100 }, valueBonus: 0,    mealDiscount: 0,    feculentBonus: 0,    emoji: '🛖', paint: '#d99a5b', desc: "Ta première maison, offerte ! 8 places dans la poissonnière." },
  { id: 'villa',     name: 'Villa des Dunes',   price: 2500,  cooler: 10, max: { sante: 110, vie: 110, faim: 110 }, valueBonus: 0.05, mealDiscount: 0.10, feculentBonus: 0,    emoji: '🏡', paint: '#f08a5d', desc: "Barres max +10, poissonnière 10 places, +5 % valeur, repas -10 %." },
  { id: 'port',      name: 'Maison du Port',    price: 8000,  cooler: 14, max: { sante: 120, vie: 120, faim: 120 }, valueBonus: 0.10, mealDiscount: 0.20, feculentBonus: 0,    emoji: '🏠', paint: '#3fa7c9', desc: "Barres max +20, poissonnière 14 places, +10 % valeur, repas -20 %." },
  { id: 'penthouse', name: 'Penthouse Marina',  price: 25000, cooler: 18, max: { sante: 130, vie: 130, faim: 130 }, valueBonus: 0.18, mealDiscount: 0.30, feculentBonus: 0.05, emoji: '🏙️', paint: '#7a5cd6', desc: "Barres max +30, poissonnière 18 places, +18 % valeur, repas -30 %, +5 % féculent." },
  { id: 'palais',    name: 'Palais des Marées', price: 65000, cooler: 24, max: { sante: 140, vie: 140, faim: 140 }, valueBonus: 0.30, mealDiscount: 0.50, feculentBonus: 0.10, emoji: '🏰', paint: '#e6b23c', desc: "Barres max +40, poissonnière 24 places, +30 % valeur, repas -50 %, +10 % féculent." }
];

/* ------------------------------------------------------------------
   ROUTES MARITIMES (carburant en litres, sans échelle)
   ------------------------------------------------------------------ */
OC.TRAVEL = {
  aube:   { recif: 12, epave: 20, fosse: 36, etoiles: 72 },
  recif:  { aube: 12,  epave: 12, fosse: 26, etoiles: 60 },
  epave:  { aube: 20,  recif: 12, fosse: 24, etoiles: 52 },
  fosse:  { aube: 36,  recif: 26, epave: 24, etoiles: 48 },
  etoiles:{ aube: 72,  recif: 60, epave: 52, fosse: 48 }
};

/* ------------------------------------------------------------------
   ROULETTE DES POISSONS
   15 cases : 7 rouges, 7 noires, 1 verte.
   ------------------------------------------------------------------ */
OC.ROULETTE = {
  // R = rouge, N = noire, V = verte
  pockets: ['R', 'N', 'R', 'N', 'R', 'N', 'R', 'N', 'R', 'N', 'R', 'N', 'R', 'N', 'V'],
  multipliers: { R: 2, N: 2, V: 8 },
  names: { R: 'ROUGE', N: 'NOIR', V: 'VERT' },
  colors: { R: '#e84a4a', N: '#22314d', V: '#1fa86b' }
};

/* ------------------------------------------------------------------
   REPAS / CUISINE
   ------------------------------------------------------------------ */
OC.MEALS = [
  { id: 'champis', name: 'Brochette de champignons', emoji: '🍄‍🟫', price: 15, faim: 32, vie: 8,  sante: 0,  desc: "Grillés au feu de bois, un régal réconfortant." },
  { id: 'poisson', name: 'Poisson grillé du jour',   emoji: '🐟', price: 0,  faim: 48, vie: 10, sante: 12, desc: "Cuisiné avec le poisson le moins cher de ta poissonnière." },
  { id: 'repas',   name: 'Festin du Port',           emoji: '🍲', price: 45, faim: 70, vie: 22, sante: 18, desc: "Un grand plat complet qui recharge presque tout." }
];

OC.HELP = [
  { icon: '🎣', title: 'Lancer et ferrer', text: "Appuie sur « Lancer la ligne » (ou Espace). Quand « ÇA MORD ! » apparaît, tape vite pour ferrer le poisson." },
  { icon: '👆', title: 'Redresser la canne', text: "Pendant le combat, tape sur l'écran (ou Espace) pour redresser la canne. Plus le poisson est fort, plus il faut taper. Si la jauge de redressement tombe à zéro, il s'échappe !" },
  { icon: '🪱', title: 'Appâts et cannes', text: "Les gros appâts attirent les poissons des niveaux supérieurs. Les meilleures cannes redressent plus vite et attrapent les boss." },
  { icon: '🛥️', title: 'Îles et carburant', text: "Va au port pour faire le plein et partir vers d'autres îles. Ton réservoir limite la distance : améliore ton bateau pour aller plus loin." },
  { icon: '🎰', title: 'Roulette des poissons', text: "Garde de beaux poissons dans ta poissonnière et parie-les sur Rouge (×2), Noir (×2) ou Vert (×8) au casino. Bonne couleur = pièces ; mauvaise couleur = poisson perdu." },
  { icon: '🍄‍🟫', title: 'Santé, Vie, Nourriture', text: "Chaque lancer coûte de la Vie et un peu de Nourriture. Mange à la Maison ou endors-toi pour tout recharger. Si la Nourriture tombe à zéro, la Santé baisse." }
];

/* Regroupement pratique pour les autres modules (UI, état, art…) */
OC.DATA = {
  RARITY: OC.RARITY,
  ECONOMY: OC.ECONOMY,
  ISLANDS: OC.ISLANDS,
  FISH: OC.FISH,
  BOSSES: OC.BOSSES,
  RODS: OC.RODS,
  BAITS: OC.BAITS,
  BOATS: OC.BOATS,
  CARS: OC.CARS,
  HOUSES: OC.HOUSES,
  TRAVEL: OC.TRAVEL,
  ROULETTE: OC.ROULETTE,
  MEALS: OC.MEALS,
  HELP: OC.HELP
};
