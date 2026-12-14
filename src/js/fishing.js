/* ============================================================
   OCÉANIA — Mécanique de pêche
   Machine à états : idle → casting → waiting → bite → fighting → caught
   ============================================================ */
(function () {
  const E = OC.ECONOMY;

  const Fishing = {
    CAST_TIME: 0.55,
    BITE_WINDOW: 2.4,
    BOSS_INTRO_TIME: 1.35,

    phase: 'idle', phaseTime: 0,
    waitTime: 2,
    target: null, isBoss: false, usedBait: null,
    stamina: 0, maxStamina: 0, gauge: 0,
    basePull: 0, chargeMult: 2, chargeDur: 0.9, chargeEvery: 3.8,
    charge: false, chargeTimer: 0, chargeCd: 0,
    kick: 0, tapCount: 0, lastTap: 0,
    escapeKind: '',
    pending: null,
    _timers: [],

    /* ---------- Blocages éventuels ---------- */
    getBlockReason() {
      const s = OC.State.state;
      const isl = OC.State.island();
      if (s.vitals.vie < E.castEnergy) {
        return { type: 'energy', target: 'maison', icon: '⚡', text: "Tu n'as plus assez de vie pour lancer. Mange ou endors-toi à la Maison !", cta: 'Aller manger' };
      }
      const elig = OC.State.eligibleFish(s.island, s.bait);
      if (!elig.weighted.length) {
        const bait = OC.DATA.BAITS.find(b => b.level === isl.minBait) || OC.DATA.BAITS[0];
        return { type: 'bait', target: 'boutique', tab: 'appats', icon: '🪱', text: `Appât trop petit pour ${isl.spot} ! Il faut au moins : ${bait.name} (niveau ${isl.minBait}).`, cta: 'Choisir un appât' };
      }
      return null;
    },

    /* ---------- Lancer ---------- */
    startCast() {
      if (this.phase !== 'idle') return false;
      const s = OC.State.state;
      const reason = this.getBlockReason();
      if (reason) {
        OC.Audio.error();
        OC.UI.toast(reason.text, 'warn', reason.icon);
        OC.UI.updateFishingUI();
        return false;
      }
      const isl = OC.State.island();
      const bait = OC.State.bait();
      const fish = OC.State.pickFish(s.island, s.bait);
      if (!fish) {
        OC.Audio.error();
        OC.UI.toast("Aucun poisson ne veut mordre ici avec cet appât.", 'warn', '🤔');
        return false;
      }
      const hungry = s.vitals.faim < 20;
      const energyCost = E.castEnergy * (hungry ? 1.5 : 1);
      // Consommation de l'appât
      if (s.bait !== 'pain') {
        s.baits[s.bait] = Math.max(0, OC.State.baitStock(s.bait) - 1);
      }
      this.usedBait = s.bait;
      OC.State.pickNextBaitAfterUse(isl.minBait);
      s.vitals.vie = Math.max(0, s.vitals.vie - energyCost);
      s.vitals.faim = Math.max(0, s.vitals.faim - E.castFood);
      s.stats.casts++;
      OC.State.save();

      this.target = fish;
      this.isBoss = false;
      this.phase = 'casting';
      this.phaseTime = 0;
      this.waitTime = 1.45 + Math.random() * 2.35 - Math.min(0.55, bait.level * 0.075);
      this.stamina = 0; this.maxStamina = 0; this.gauge = 0;
      this.charge = false; this.kick = 0; this.tapCount = 0; this.escapeKind = '';
      this.pending = null;
      OC.Audio.cast();
      OC.UI.updateFishingUI();
      OC.UI.updateFishingSide();
      OC.UI.updateHUD();
      return true;
    },

    /* ---------- Défi du boss ---------- */
    startBoss() {
      if (document.body.classList.contains('modal-open')) return;
      if (this.phase !== 'idle') { OC.UI.toast('Termine d’abord avec ce poisson avant de défier le boss !', 'info', '⏳'); return; }
      const s = OC.State.state;
      const boss = OC.State.bossForIsland(s.island);
      if (!boss) return;
      if (s.vitals.vie < E.bossEnergy) {
        OC.Audio.error();
        OC.UI.toast(`Il faut ${E.bossEnergy} de vie pour défier ${boss.name}. Mange ou endors-toi !`, 'warn', '⚡');
        return;
      }
      s.vitals.vie = Math.max(0, s.vitals.vie - E.bossEnergy);
      s.vitals.faim = Math.max(0, s.vitals.faim - 1);
      OC.State.save();
      this.target = boss;
      this.isBoss = true;
      this.phase = 'bossIntro';
      this.phaseTime = 0;
      this.stamina = boss.stamina; this.maxStamina = boss.stamina;
      this.gauge = 56;
      this.basePull = boss.pull; this.chargeMult = boss.chargeMult; this.chargeDur = boss.chargeDur; this.chargeEvery = boss.chargeEvery;
      this.charge = false; this.chargeTimer = 0; this.chargeCd = 1.5;
      this.kick = 0; this.tapCount = 0; this.escapeKind = ''; this.pending = null;
      OC.Audio.bossIntro();
      OC.UI.updateFishingUI();
      OC.UI.updateFishingSide();
      OC.UI.updateHUD();
    },

    /* ---------- Taper / toucher ---------- */
    userTap() {
      if (document.body.classList.contains('modal-open')) return;
      if (this.phase === 'idle') { this.startCast(); return; }
      if (this.phase === 'bite') { this.hook(); return; }
      if (this.phase === 'fighting') { this.addTap(); return; }
    },

    addTap() {
      if (this.phase !== 'fighting') return;
      const now = performance.now();
      if (now - this.lastTap < 28) return;
      this.lastTap = now;
      const rod = OC.State.rod();
      const lift = 6.0 * rod.power;
      const dmg = 0.9 * (1 + 0.35 * (rod.power - 1));
      this.gauge = Math.min(100, this.gauge + lift);
      this.stamina = Math.max(0, this.stamina - dmg);
      this.kick = 1;
      this.tapCount++;
      const S = OC.Scene;
      const p = S.fightBobberPos ? S.fightBobberPos() : { x: 0, y: 0 };
      S.tapFx(p.x, p.y, this.tapCount);
      S.addShake(this.isBoss ? 1.1 : 0.55);
      OC.Audio.tap(this.tapCount);
      OC.UI.updateFightHud();
      if (this.stamina <= 0) this.catchSuccess();
    },

    hook() {
      if (this.phase !== 'bite') return;
      this.beginFight();
    },

    beginFight() {
      const t = this.target;
      if (!t) return;
      this.phase = 'fighting';
      this.phaseTime = 0;
      this.gauge = this.isBoss ? 58 : 54;
      this.maxStamina = t.stamina;
      this.stamina = t.stamina;
      this.basePull = t.pull;
      this.chargeMult = t.chargeMult || 2;
      this.chargeDur = t.chargeDur || 0.95;
      this.chargeEvery = t.chargeEvery || 3.8;
      this.charge = false;
      this.chargeTimer = 0;
      this.chargeCd = 1.45 + Math.random() * 0.7;
      this.tapCount = 0;
      this.kick = 0.6;
      OC.Audio.hook();
      OC.UI.updateFishingUI();
      OC.UI.updateFightHud();
    },

    /* ---------- Fin de combat ---------- */
    catchSuccess() {
      const s = OC.State.state;
      this.charge = false;
      this.kick = 1;
      this.phase = 'caught';
      this.phaseTime = 0;
      s.stats.catches++;
      this.clearTimers();
      if (this.isBoss) {
        const boss = this.target;
        const first = !s.defeated[boss.id];
        if (first) s.stats.bosses++;
        const reward = OC.State.bossReward(boss, first);
        s.defeated[boss.id] = true;
        const info = {
          boss, first, reward,
          kg: Math.round((boss.kg[0] + boss.kg[1]) / 2),
          defeatedCount: Object.keys(s.defeated).filter(k => s.defeated[k]).length
        };
        OC.State.earn(reward);
        OC.State.addLog({ name: boss.name, value: reward, rarity: 'boss', kg: info.kg, feculent: false, boss: true });
        OC.State.save();
        this.pending = { isBoss: true, info };
        OC.Scene.addShake(9);
        OC.Scene.sparkleBurst(OC.Scene.W * 0.58, OC.Scene.H * 0.4, 26, '#ffd76a');
        OC.Audio.bossWin();
        this._timers.push(setTimeout(() => {
          if (this.pending && this.pending.isBoss) OC.UI.showBossModal(info);
        }, 560));
      } else {
        const fish = this.target;
        const rec = OC.State.rollCatch(fish, this.usedBait);
        if (rec.kg > s.stats.biggestKg) s.stats.biggestKg = rec.kg;
        OC.State.addLog({ name: rec.name, value: rec.value, rarity: rec.rarity, kg: rec.kg, feculent: rec.feculent });
        OC.State.save();
        this.pending = { isBoss: false, record: rec };
        OC.Scene.addShake(rec.rarity === 'legendary' ? 7 : 4);
        OC.Audio.catchFish(rec.rarity);
        const delay = (rec.rarity === 'epic' || rec.rarity === 'legendary' || rec.feculent) ? 560 : 400;
        if (rec.rarity === 'legendary') {
          OC.Scene.sparkleBurst(OC.Scene.W * 0.58, OC.Scene.H * 0.4, 22, '#ffd76a');
        }
        this._timers.push(setTimeout(() => {
          if (this.pending && this.pending.record && this.pending.record.uid === rec.uid) OC.UI.showCatchModal(rec);
        }, delay));
      }
      OC.UI.updateFishingUI();
      OC.UI.updateHUD();
    },

    escapeFight() {
      if (this.phase !== 'fighting') return;
      this.phase = 'escaped';
      this.phaseTime = 0;
      this.escapeKind = 'fight';
      this.charge = false;
      this.gauge = 0;
      OC.State.state.stats.escapes++;
      OC.State.save();
      OC.Audio.fail();
      OC.UI.toast("Le poisson s'est échappé ! Tape plus vite pour garder la canne redressée.", 'warn', '💦');
      OC.UI.updateFishingUI();
    },

    escapeMiss() {
      this.phase = 'escaped';
      this.phaseTime = 0;
      this.escapeKind = 'miss';
      this.charge = false;
      OC.State.state.stats.escapes++;
      OC.State.save();
      OC.Audio.miss();
      OC.UI.toast("Raté ! Il faut taper dès que « ÇA MORD ! » apparaît.", 'warn', '⏱️');
      OC.UI.updateFishingUI();
    },

    /* ---------- Choix vendre / garder (ou fermer le modal boss) ---------- */
    resolveCatch(mode) {
      const p = this.pending;
      if (p && !p.isBoss && p.record) {
        const rec = p.record;
        const s = OC.State.state;
        if (mode === 'sell') {
          const gain = OC.State.earn(rec.value);
          OC.Audio.coin();
          OC.UI.toast(`${rec.name} vendu : +${gain} €`, 'success', '💰');
          OC.UI.coinPop();
        } else if (mode === 'keep') {
          if (s.cooler.length < OC.State.coolerCapacity()) {
            s.cooler.push(rec);
            OC.Audio.click();
            OC.UI.toast(`${rec.name} est gardé au frais !`, 'success', '🧊');
          } else {
            const gain = OC.State.earn(rec.value);
            OC.Audio.coin();
            OC.UI.toast(`Poissonnière pleine : ${rec.name} vendu pour ${gain} € !`, 'info', '💰');
            OC.UI.coinPop();
          }
        }
      }
      this.pending = null;
      this.phase = 'idle';
      this.phaseTime = 0;
      this.target = null;
      this.isBoss = false;
      this.gauge = 0; this.stamina = 0; this.maxStamina = 0;
      this.charge = false; this.kick = 0; this.escapeKind = '';
      this.clearTimers();
      OC.State.save();
      OC.UI.updateAll();
    },

    forceIdle() {
      this.clearTimers();
      this.pending = null;
      this.phase = 'idle';
      this.phaseTime = 0;
      this.target = null;
      this.isBoss = false;
      this.gauge = 0; this.stamina = 0; this.maxStamina = 0;
      this.charge = false; this.kick = 0; this.escapeKind = '';
    },

    clearTimers() {
      for (const id of this._timers) clearTimeout(id);
      this._timers = [];
    },

    /* ---------- Boucle ---------- */
    update(dt) {
      dt = Math.min(0.05, dt || 0.016);
      if (this.kick > 0) this.kick *= Math.pow(0.0009, dt);
      if (this.kick < 0.01) this.kick = 0;

      switch (this.phase) {
        case 'casting':
          this.phaseTime += dt;
          if (this.phaseTime >= this.CAST_TIME) {
            this.phase = 'waiting';
            this.phaseTime = 0;
            OC.UI.updateFishingUI();
          }
          break;
        case 'waiting':
          this.phaseTime += dt;
          if (this.phaseTime >= this.waitTime) {
            this.phase = 'bite';
            this.phaseTime = 0;
            OC.Audio.bite();
            OC.UI.updateFishingUI();
          }
          break;
        case 'bite':
          this.phaseTime += dt;
          if (this.phaseTime >= this.BITE_WINDOW) this.escapeMiss();
          break;
        case 'bossIntro':
          this.phaseTime += dt;
          if (this.phaseTime >= this.BOSS_INTRO_TIME) {
            this.beginFight();
          }
          break;
        case 'fighting': {
          this.phaseTime += dt;
          // Cycle de charge : le poisson tire plus fort pendant quelques instants.
          if (this.charge) {
            this.chargeTimer -= dt;
            if (this.chargeTimer <= 0) {
              this.charge = false;
              this.chargeCd = this.chargeEvery + Math.random() * 0.9;
            }
          } else {
            this.chargeCd -= dt;
            if (this.chargeCd <= 0 && this.stamina > 0) {
              this.charge = true;
              this.chargeTimer = this.chargeDur;
              OC.Audio.charge();
            }
          }
          const decay = this.basePull * (this.charge ? this.chargeMult : 1);
          this.gauge = Math.max(0, this.gauge - decay * dt);
          if (this.gauge <= 0) { this.escapeFight(); break; }
          OC.UI.updateFightHud();
          break;
        }
        case 'caught':
          this.phaseTime += dt;
          break;
        case 'escaped':
          this.phaseTime += dt;
          if (this.phaseTime >= 0.95) {
            this.phase = 'idle';
            this.phaseTime = 0;
            this.target = null;
            this.isBoss = false;
            this.escapeKind = '';
            OC.UI.updateFishingUI();
            OC.UI.updateFishingSide();
          }
          break;
        default:
          break;
      }
    }
  };

  OC.Fishing = Fishing;
})();
