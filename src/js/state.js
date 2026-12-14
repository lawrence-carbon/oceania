/* ============================================================
   OCÉANIA — État de la partie, sauvegarde et calculs
   ============================================================ */
(function () {
  const D = OC.DATA;
  const E = OC.ECONOMY;
  const KEY = 'oceania_save_v2';
  let memoryFallback = null;

  function defaults() {
    return {
      version: 2,
      money: E.startMoney,
      fuel: E.startFuel,
      island: 'aube',
      day: 1,
      rods: { bambou: true },
      rod: 'bambou',
      baits: { ver: E.startWorms },
      bait: 'pain',
      boats: { barque: true },
      boat: 'barque',
      cars: { mini: true },
      car: 'mini',
      houses: { cabane: true },
      house: 'cabane',
      cooler: [],
      vitals: { sante: 100, vie: 100, faim: 100 },
      defeated: {},
      discovered: {},
      records: {},
      stats: { casts: 0, catches: 0, escapes: 0, earned: 0, casinoWins: 0, casinoLosses: 0, bosses: 0, biggestKg: 0 },
      log: [],
      settings: { sound: true },
      flags: { welcomed: false, lowFoodWarned: false },
      lastSaved: 0
    };
  }

  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }

  function merge(base, saved) {
    const out = Object.assign({}, base);
    if (!isObj(saved)) return out;
    for (const k of Object.keys(base)) {
      if (!(k in saved)) continue;
      if (isObj(base[k])) out[k] = Object.assign({}, base[k], isObj(saved[k]) ? saved[k] : {});
      else if (Array.isArray(base[k])) out[k] = Array.isArray(saved[k]) ? saved[k] : base[k];
      else if (typeof saved[k] === typeof base[k]) out[k] = saved[k];
    }
    // Les objets dictionnaires (inventaire, records…) acceptent les clés supplémentaires.
    for (const k of ['rods', 'baits', 'boats', 'cars', 'houses', 'defeated', 'discovered', 'records', 'vitals', 'stats', 'settings', 'flags']) {
      if (isObj(saved[k])) out[k] = Object.assign({}, out[k], saved[k]);
    }
    return out;
  }

  const API = {
    state: null,

    load() {
      let saved = null;
      try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = memoryFallback; }
      this.state = merge(defaults(), saved);
      this.sanitize();
      return this.state;
    },

    sanitize() {
      const s = this.state;
      // Articles de base toujours possédés
      s.rods.bambou = true; s.boats.barque = true; s.cars.mini = true; s.houses.cabane = true;
      // Identifiants valides
      if (!this.rodById(s.rod)) s.rod = 'bambou';
      if (!this.boatById(s.boat)) s.boat = 'barque';
      if (!this.carById(s.car)) s.car = 'mini';
      if (!this.houseById(s.house)) s.house = 'cabane';
      if (!this.islandById(s.island)) s.island = 'aube';
      if (!this.baitById(s.bait)) s.bait = 'pain';
      // Nombres propres
      s.money = Math.max(0, Math.round(Number(s.money) || 0));
      s.fuel = Math.max(0, Math.min(this.boat().tank, Math.round((Number(s.fuel) || 0) * 10) / 10));
      s.day = Math.max(1, Math.round(Number(s.day) || 1));
      for (const b of D.BAITS) {
        if (b.id === 'pain') continue;
        s.baits[b.id] = Math.max(0, Math.round(Number(s.baits[b.id]) || 0));
      }
      delete s.baits.pain;
      for (const k of ['sante', 'vie', 'faim']) {
        const m = this.maxVitals()[k];
        s.vitals[k] = Math.max(0, Math.min(m, Number(s.vitals[k]) || 0));
      }
      if (!Array.isArray(s.cooler)) s.cooler = [];
      s.cooler = s.cooler.filter(f => f && typeof f === 'object' && typeof f.value === 'number');
      if (s.cooler.length > this.coolerCapacity()) s.cooler.length = this.coolerCapacity();
      if (!Array.isArray(s.log)) s.log = [];
      s.stats = Object.assign(defaults().stats, s.stats || {});
    },

    save() {
      const s = this.state;
      s.lastSaved = Date.now();
      try { localStorage.setItem(KEY, JSON.stringify(s)); }
      catch (e) { memoryFallback = JSON.parse(JSON.stringify(s)); }
    },

    reset() {
      this.state = defaults();
      try { localStorage.removeItem(KEY); } catch (e) {}
      return this.state;
    },

    /* ---------- Catalogue ---------- */
    islandById(id) { return D.ISLANDS.find(i => i.id === id) || null; },
    fishById(id) { return D.FISH.find(f => f.id === id) || null; },
    rodById(id) { return D.RODS.find(r => r.id === id) || null; },
    baitById(id) { return D.BAITS.find(b => b.id === id) || null; },
    boatById(id) { return D.BOATS.find(b => b.id === id) || null; },
    carById(id) { return D.CARS.find(c => c.id === id) || null; },
    houseById(id) { return D.HOUSES.find(h => h.id === id) || null; },
    mealById(id) { return D.MEALS.find(m => m.id === id) || null; },

    island() { return this.islandById(this.state.island); },
    rod() { return this.rodById(this.state.rod); },
    bait() { return this.baitById(this.state.bait); },
    boat() { return this.boatById(this.state.boat); },
    car() { return this.carById(this.state.car); },
    house() { return this.houseById(this.state.house); },
    bossForIsland(islandId) {
      return Object.values(D.BOSSES).find(b => b.island === (islandId || this.state.island)) || null;
    },

    /* ---------- Valeurs dérivées ---------- */
    maxVitals() { return this.house().max; },
    coolerCapacity() { return this.house().cooler; },
    valueMultiplier() {
      return 1 + this.boat().valueBonus + this.car().valueBonus + this.house().valueBonus;
    },
    feculentBonus() {
      return this.house().feculentBonus + this.car().feculentBonus;
    },
    fuelPrice() {
      const p = E.fuelBasePrice * (1 - this.car().fuelDiscount);
      return Math.max(1, Math.round(p * 100) / 100);
    },
    mealPrice(meal) {
      if (!meal || !meal.price) return 0;
      return Math.max(1, Math.round(meal.price * (1 - this.house().mealDiscount)));
    },
    travelCost(fromId, toId) {
      return (D.TRAVEL[fromId] && D.TRAVEL[fromId][toId]) || 0;
    },
    travelTankOk(toId) {
      return this.boat().tank >= this.travelCost(this.state.island, toId);
    },
    bossReward(boss, first) {
      return Math.round(boss.value * this.valueMultiplier() * (first ? 1 : E.bossRepeatRatio));
    },
    pct(value, max) { return Math.max(0, Math.min(100, (value / max) * 100)); },

    /* ---------- Appâts ---------- */
    baitStock(id) {
      if (id === 'pain') return Infinity;
      return Math.max(0, Math.round(Number(this.state.baits[id]) || 0));
    },
    totalBaits() {
      let t = 0;
      for (const b of D.BAITS) {
        if (b.id === 'pain') continue;
        t += this.baitStock(b.id);
      }
      return t;
    },
    bestOwnedBait(minLevel) {
      let best = null;
      for (const b of D.BAITS) {
        if (minLevel && b.level < minLevel) continue;
        if (this.baitStock(b.id) > 0 && (!best || b.level > best.level)) best = b;
      }
      return best;
    },
    pickNextBaitAfterUse(minLevel) {
      // Si l'appât sélectionné est épuisé, on bascule sur le meilleur appât disponible.
      if (this.baitStock(this.state.bait) > 0) return;
      const next = this.bestOwnedBait(minLevel) || this.baitById('pain');
      this.state.bait = next.id;
    },
    eligibleFish(islandId, baitId) {
      const bait = this.baitById(baitId) || this.baitById('pain');
      const list = D.FISH.filter(f => f.island === islandId && f.baitReq <= bait.level);
      const weighted = list.map(f => {
        const edge = bait.level - f.baitReq;
        const weight = OC.RARITY[f.rarity].weight * (edge === 0 ? 2 : 1) * (1 + 0.08 * edge);
        return { fish: f, weight };
      });
      const total = weighted.reduce((a, b) => a + b.weight, 0);
      return { bait, weighted, total };
    },
    pickFish(islandId, baitId) {
      const { weighted, total } = this.eligibleFish(islandId, baitId);
      if (!weighted.length || total <= 0) return null;
      let r = Math.random() * total;
      for (const w of weighted) {
        r -= w.weight;
        if (r <= 0) return w.fish;
      }
      return weighted[weighted.length - 1].fish;
    },

    /* ---------- Capture d'un poisson ---------- */
    rollCatch(fish, baitId) {
      const s = this.state;
      const bait = this.baitById(baitId) || this.baitById('pain');
      const edge = Math.max(0, bait.level - fish.baitReq);
      const sizeExp = 1 / (1 + 0.18 * edge);
      const size = Math.max(0, Math.min(1, Math.pow(Math.random(), sizeExp)));
      const chance = Math.min(E.feculentMaxChance, E.feculentBaseChance + E.feculentBonusPerLevel * edge + this.feculentBonus());
      const feculent = Math.random() < chance;
      const kgRaw = fish.kg[0] + (fish.kg[1] - fish.kg[0]) * size;
      const kg = Math.round(kgRaw * 10) / 10;
      const value = Math.max(1, Math.round(fish.value * (0.78 + 0.5 * size) * bait.valueMult * (feculent ? E.feculentMultiplier : 1) * this.valueMultiplier()));
      const sizeLabel = size < 0.25 ? 'Petit' : size < 0.55 ? 'Beau' : size < 0.82 ? 'Gros' : 'Monstre';
      const newSpecies = !s.discovered[fish.id];
      const prev = s.records[fish.id];
      const newRecord = !prev || kg > prev.kg;
      s.discovered[fish.id] = true;
      if (newRecord) s.records[fish.id] = { kg, value };
      return {
        uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
        fishId: fish.id, name: fish.name, rarity: fish.rarity, shapes: fish.shape,
        island: fish.island, baitId: bait.id,
        kg, value, size, sizeLabel, feculent, newRecord, newSpecies,
        ts: Date.now()
      };
    },

    addLog(entry) {
      const s = this.state;
      s.log.unshift(Object.assign({ ts: Date.now() }, entry));
      if (s.log.length > 8) s.log.length = 8;
    },

    /* ---------- Pièces et dépenses ---------- */
    canAfford(n) { return this.state.money >= n; },
    spend(n) {
      if (!this.canAfford(n)) return false;
      this.state.money -= n;
      return true;
    },
    earn(n) {
      const amount = Math.max(0, Math.round(n));
      this.state.money += amount;
      this.state.stats.earned += amount;
      return amount;
    },

    /* ---------- Carburant ---------- */
    fuelCostFor(liters) {
      return Math.ceil(liters * this.fuelPrice() - 1e-9);
    },
    buyFuel(mode) {
      const s = this.state;
      const tank = this.boat().tank;
      const missing = Math.max(0, Math.round((tank - s.fuel) * 10) / 10);
      if (missing <= 0) return { ok: false, msg: 'Ton réservoir est déjà plein !' };
      let liters = mode === 'full' ? missing : Math.min(5, missing);
      let cost = this.fuelCostFor(liters);
      // Si on n'a pas assez pour 5 L, on prend ce qu'on peut (au moins 1 L).
      if (s.money < cost && mode !== 'full') {
        const affordable = Math.floor((s.money / this.fuelPrice()) * 10) / 10;
        if (affordable < 1) return { ok: false, msg: "Pas assez de pièces pour acheter du carburant." };
        liters = Math.min(liters, Math.floor(affordable));
        cost = this.fuelCostFor(liters);
      }
      if (s.money < cost) return { ok: false, msg: "Pas assez de pièces pour faire le plein." };
      s.money -= cost;
      s.fuel = Math.min(tank, Math.round((s.fuel + liters) * 10) / 10);
      return { ok: true, liters, cost, msg: `+${liters} L de carburant pour ${cost} €` };
    },

    /* ---------- Maison, repos, repas ---------- */
    setHouse(id) {
      const s = this.state;
      const oldMax = this.maxVitals();
      s.house = id;
      const newMax = this.maxVitals();
      for (const k of ['sante', 'vie', 'faim']) {
        const diff = newMax[k] - oldMax[k];
        if (diff > 0) s.vitals[k] = Math.min(newMax[k], s.vitals[k] + diff);
        s.vitals[k] = Math.min(newMax[k], s.vitals[k]);
      }
    },
    sleep() {
      const s = this.state;
      const max = this.maxVitals();
      const wasAway = s.island !== 'aube';
      s.island = 'aube';
      s.day += 1;
      s.vitals.sante = max.sante;
      s.vitals.vie = max.vie;
      s.vitals.faim = max.faim;
      s.flags.lowFoodWarned = false;
      return { day: s.day, wasAway };
    },
    eat(mealId) {
      const s = this.state;
      const meal = this.mealById(mealId);
      if (!meal) return { ok: false, msg: 'Repas inconnu.' };
      const max = this.maxVitals();
      if (meal.id === 'poisson') {
        if (!s.cooler.length) return { ok: false, msg: 'Ta poissonnière est vide : garde d’abord un poisson !' };
        let idx = 0;
        for (let i = 1; i < s.cooler.length; i++) if (s.cooler[i].value < s.cooler[idx].value) idx = i;
        const eaten = s.cooler.splice(idx, 1)[0];
        s.vitals.faim = Math.min(max.faim, s.vitals.faim + meal.faim);
        s.vitals.vie = Math.min(max.vie, s.vitals.vie + meal.vie);
        s.vitals.sante = Math.min(max.sante, s.vitals.sante + meal.sante);
        s.flags.lowFoodWarned = false;
        return { ok: true, msg: `${eaten.name} grillé : +${meal.faim} nourriture, +${meal.vie} vie, +${meal.sante} santé !`, usedFish: eaten };
      }
      const price = this.mealPrice(meal);
      if (s.money < price) return { ok: false, msg: "Pas assez de pièces pour ce repas." };
      s.money -= price;
      s.vitals.faim = Math.min(max.faim, s.vitals.faim + meal.faim);
      s.vitals.vie = Math.min(max.vie, s.vitals.vie + meal.vie);
      s.vitals.sante = Math.min(max.sante, s.vitals.sante + meal.sante);
      s.flags.lowFoodWarned = false;
      return { ok: true, cost: price, msg: `${meal.name} : +${meal.faim} nourriture, +${meal.vie} vie${meal.sante ? `, +${meal.sante} santé` : ''} !` };
    },
    faint() {
      const s = this.state;
      const max = this.maxVitals();
      const loss = Math.min(50, Math.floor(s.money * 0.1));
      s.money -= loss;
      s.island = 'aube';
      s.vitals.sante = Math.round(max.sante * 0.4);
      s.vitals.vie = Math.round(max.vie * 0.45);
      s.vitals.faim = Math.round(max.faim * 0.4);
      s.flags.lowFoodWarned = false;
      return { loss, max };
    },

    /* ---------- Horloge des barres (faim) ---------- */
    tickVitals(dt) {
      const s = this.state;
      const v = s.vitals;
      const max = this.maxVitals();
      let changed = false;
      if (v.faim > 0) {
        const before = v.faim;
        v.faim = Math.max(0, v.faim - E.hungerPerSecond * dt);
        if (v.faim !== before) changed = true;
      } else {
        const before = v.sante;
        v.sante = Math.max(0, v.sante - E.starvationHealthPerSecond * dt);
        if (v.sante !== before) changed = true;
      }
      // Sécurité : les valeurs restent dans les bornes de la maison active.
      for (const k of ['sante', 'vie', 'faim']) {
        if (v[k] > max[k]) { v[k] = max[k]; changed = true; }
      }
      return changed;
    },

    /* ---------- Aides d'affichage ---------- */
    fmt(n) {
      const v = Math.round(Number(n) || 0);
      return v.toLocaleString('fr-FR').replace(/\u202f/g, ' ') + ' €';
    },
    fmtNum(n) {
      return (Math.round(Number(n) * 10) / 10).toLocaleString('fr-FR', { maximumFractionDigits: 1 });
    },
    fmtKg(kg) {
      return (Math.round(Number(kg) * 10) / 10).toLocaleString('fr-FR', { maximumFractionDigits: kg >= 100 ? 0 : 1 }) + ' kg';
    },
    fmtPricePerLiter(p) {
      return p.toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(p) ? 0 : 1, maximumFractionDigits: 1 }) + ' €/L';
    },
    pctText(n) { return Math.round(n) + ' %'; }
  };

  OC.State = API;
})();
