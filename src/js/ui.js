/* ============================================================
   OCÉANIA — Interface : HUD, navigation, vues, modales, effets
   ============================================================ */
(function () {
  const D = OC.DATA, E = OC.ECONOMY;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wait = ms => new Promise(res => setTimeout(res, ms));

  const NAV = [
    { id: 'peche', icon: '🎣', label: 'Pêche' },
    { id: 'carte', icon: '🗺️', label: 'Carte' },
    { id: 'boutique', icon: '🛒', label: 'Boutique' },
    { id: 'casino', icon: '🎰', label: 'Casino' },
    { id: 'maison', icon: '🏡', label: 'Maison' },
    { id: 'garage', icon: '🚗', label: 'Garage' }
  ];
  const ISLAND_ART = {
    aube: { emoji: '🏝️', color: '#7bd389' },
    recif: { emoji: '🐠', color: '#ff9d8a' },
    epave: { emoji: '⚓', color: '#8ea6b4' },
    fosse: { emoji: '🐙', color: '#7d7fe6' },
    etoiles: { emoji: '⭐', color: '#b993ff' }
  };
  const rarLabel = r => (OC.RARITY[r] || OC.RARITY.common).label;

  const UI = {
    currentView: 'peche',
    shopTab: 'cannes',
    _mapSelected: null,
    traveling: null,
    _casino: { fishUid: null, color: null, spinning: false, rotation: 0, result: null, spinTimer: null, tickTimer: null, bet: null },
    _modalOpen: false,
    _modalDismissible: false,
    _onModalClose: null,
    _lastMoney: null,
    _hudAcc: 0,
    _saveAcc: 0,
    _faintLock: false,
    _fx: { parts: [], running: false, last: 0, w: 0, h: 0 },

    /* ============================================================
       INITIALISATION
       ============================================================ */
    init() {
      this.navD = $('#navDesktop');
      this.navM = $('#navMobile');
      this.buildNav();
      this.modalRoot = $('#modalRoot');
      this.modalCard = $('#modalCard');
      this.fxCanvas = $('#fxCanvas');
      this.bindEvents();
      this._lastMoney = OC.State.state.money;
      this.updateAll();
      this.setView('peche', true);
      if (!OC.State.state.flags.welcomed) this.openWelcome();
    },

    buildNav() {
      const html = NAV.map(n => `<button type="button" class="nav-btn" data-view="${n.id}" title="${n.label}"><span class="nav-ico">${n.icon}</span><span class="nav-label">${n.label}</span></button>`).join('');
      this.navD.innerHTML = html;
      this.navM.innerHTML = html;
    },

    bindEvents() {
      this.navD.addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) this.setView(b.dataset.view); });
      this.navM.addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) this.setView(b.dataset.view); });
      $('#btnHelp').addEventListener('click', () => { OC.Audio.click(); this.openHelp(); });
      $('#btnSound').addEventListener('click', () => this.toggleSound());

      const sceneCard = $('#sceneCard');
      sceneCard.addEventListener('pointerdown', e => {
        if (e.target.closest('button, a, .no-tap')) return;
        if (document.body.classList.contains('modal-open')) return;
        OC.Audio.unlock();
        if (e.cancelable && e.pointerType !== 'mouse') e.preventDefault();
        OC.Fishing.userTap();
      });
      const actionBtn = $('#actionBtn');
      actionBtn.addEventListener('click', () => {
        OC.Audio.unlock();
        // S'il manque quelque chose pour pêcher, le gros bouton devient un raccourci vers la solution.
        if (OC.Fishing.phase === 'idle') {
          const reason = OC.Fishing.getBlockReason();
          if (reason) {
            OC.Audio.error();
            this.toast(reason.text, 'warn', reason.icon);
            if (reason.target === 'boutique' && reason.tab) this.shopTab = reason.tab;
            actionBtn.blur();
            this.setView(reason.target);
            return;
          }
        }
        OC.Fishing.userTap();
        actionBtn.blur();
      });
      $('#actionNotice').addEventListener('click', () => {
        const reason = OC.Fishing.getBlockReason();
        if (reason) $('#actionBtn').click();
      });

      $('#fishingSide').addEventListener('click', e => {
        const b = e.target.closest('[data-action]'); if (!b) return;
        const a = b.dataset.action;
        if (a === 'boss') { OC.Audio.click(); OC.Fishing.startBoss(); }
        else if (a === 'bait') { this.selectBait(b.dataset.bait); }
        else if (a === 'goto') { OC.Audio.nav(); if (b.dataset.tab) this.shopTab = b.dataset.tab; this.setView(b.dataset.view); }
      });
      $('#mapContent').addEventListener('click', e => this.onMapClick(e));
      $('#mapContent').addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const node = e.target.closest('.map-node');
        if (!node) return;
        e.preventDefault();
        this.selectDest(node.dataset.island);
      });
      $('#shopContent').addEventListener('click', e => this.onShopClick(e));
      $('#casinoContent').addEventListener('click', e => this.onCasinoClick(e));
      $('#homeContent').addEventListener('click', e => this.onHomeClick(e));
      $('#garageContent').addEventListener('click', e => this.onGarageClick(e));

      this.modalRoot.addEventListener('click', e => {
        if (e.target.matches('[data-modal-backdrop]')) { if (this._modalDismissible) this.closeModal(); return; }
        const b = e.target.closest('[data-modal-action]'); if (!b) return;
        this.onModalAction(b.dataset.modalAction);
      });

      document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
          if (this._modalOpen && this._modalDismissible) this.closeModal();
          return;
        }
        if (e.code === 'Space' || e.key === ' ') {
          if (this._modalOpen || this.currentView !== 'peche') return;
          const tag = (e.target.tagName || '').toLowerCase();
          if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
          e.preventDefault();
          if (e.repeat) return;
          OC.Audio.unlock();
          OC.Fishing.userTap();
        }
      });
      document.addEventListener('pointerdown', () => OC.Audio.unlock(), { once: true, passive: true });
      window.addEventListener('beforeunload', () => { try { if (!this.traveling) OC.State.save(); } catch (err) {} });
    },

    /* ============================================================
       NAVIGATION & BOUCLE
       ============================================================ */
    isBusy() {
      if (this.traveling) return 'Le bateau est en route !';
      if (this._casino.spinning) return 'La roulette tourne encore !';
      if (OC.Fishing.phase !== 'idle' && OC.Fishing.phase !== 'escaped') return 'Termine d’abord avec ce poisson !';
      return null;
    },

    setView(name, force) {
      if (!force && name !== this.currentView) {
        const busy = this.isBusy();
        if (busy) { this.toast(busy, 'warn', '⏳'); return; }
        OC.Audio.nav();
      }
      this.currentView = name;
      $$('.view').forEach(v => v.classList.toggle('active', v.dataset.view === name));
      $$('.nav-btn').forEach(b => {
        const on = b.dataset.view === name;
        b.classList.toggle('active', on);
        if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
      });
      if (name === 'peche') {
        this.updateHUD();
        this.updateFishingSide();
        this.updateFishingUI();
        OC.Scene.setActive(true);
      } else {
        OC.Scene.setActive(false);
      }
      this.renderView(name);
      const views = $('#views');
      if (views) views.scrollTop = 0;
      window.scrollTo(0, 0);
    },

    renderView(name) {
      if (name === 'peche') { this.updateFishingSide(); this.updateFishingUI(); return; }
      if (name === 'carte') this.renderMap();
      else if (name === 'boutique') this.renderShop();
      else if (name === 'casino') this.renderCasino();
      else if (name === 'maison') this.renderHome();
      else if (name === 'garage') this.renderGarage();
    },

    updateAll() {
      this.updateHUD();
      if (this.currentView === 'peche') {
        this.updateFishingSide();
        this.updateFishingUI();
      } else {
        this.renderView(this.currentView);
      }
      OC.Art.paint(document);
    },

    tick(dt) {
      if (document.hidden) return;
      this._hudAcc += dt;
      this._saveAcc += dt;
      const s = OC.State.state;
      if (this._hudAcc >= 0.2) {
        this._hudAcc = 0;
        this.updateHUD();
        // Alerte faim
        if (s.vitals.faim < 20 && !s.flags.lowFoodWarned) {
          s.flags.lowFoodWarned = true;
          this.toast("Ton estomac gargouille ! Mange à la Maison ou endors-toi.", 'warn', '🍄‍🟫');
        } else if (s.vitals.faim > 32 && s.flags.lowFoodWarned) {
          s.flags.lowFoodWarned = false;
        }
        // Si la vie remonte au-dessus du seuil, on rafraîchit l'avis de blocage
        if (this.currentView === 'peche' && OC.Fishing.phase === 'idle') this.updateFishingUI();
        // Évanouissement
        if (s.vitals.sante <= 0 && !this._faintLock) this.handleFaint();
      }
      if (this._saveAcc >= 6) {
        this._saveAcc = 0;
        if (!this._modalOpen && !this.traveling) OC.State.save();
      }
    },

    /* ============================================================
       HUD
       ============================================================ */
    updateHUD() {
      const s = OC.State.state;
      const isl = OC.State.island();
      const boat = OC.State.boat();
      const moneyEl = $('#hudMoney');
      if (moneyEl) moneyEl.textContent = OC.State.fmt(s.money);
      const placeEl = $('#hudPlace'); if (placeEl) placeEl.textContent = isl.name;
      const fuelEl = $('#hudFuel'); if (fuelEl) fuelEl.textContent = `${OC.State.fmtNum(s.fuel)} / ${boat.tank} L`;
      const fuelBar = $('#hudFuelBar'); if (fuelBar) fuelBar.style.width = OC.State.pct(s.fuel, boat.tank) + '%';
      const fuelPill = $('#hudFuelPill'); if (fuelPill) fuelPill.classList.toggle('low', s.fuel / boat.tank < 0.22);
      const soundBtn = $('#btnSound'); if (soundBtn) { soundBtn.textContent = s.settings.sound ? '🔊' : '🔇'; soundBtn.classList.toggle('muted', !s.settings.sound); soundBtn.setAttribute('aria-pressed', s.settings.sound ? 'true' : 'false'); }
      const max = OC.State.maxVitals();
      const map = { sante: ['#hudSanteBar', '#hudSanteTxt'], vie: ['#hudVieBar', '#hudVieTxt'], faim: ['#hudFaimBar', '#hudFaimTxt'] };
      for (const k of ['sante', 'vie', 'faim']) {
        const pct = OC.State.pct(s.vitals[k], max[k]);
        const bar = $(map[k][0]), txt = $(map[k][1]);
        if (bar) { bar.style.width = pct + '%'; bar.parentElement.parentElement.classList.toggle('low', pct < 25); }
        if (txt) txt.textContent = Math.round(pct) + ' %';
      }
      // Petit sursaut des pièces
      if (this._lastMoney !== null && s.money !== this._lastMoney) {
        const pill = $('#hudMoneyPill');
        if (pill) { pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump'); }
      }
      this._lastMoney = s.money;
    },

    coinPop() {
      const pill = $('#hudMoneyPill');
      if (!pill) return;
      pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump');
    },

    toggleSound() {
      const s = OC.State.state;
      s.settings.sound = !s.settings.sound;
      OC.State.save();
      this.updateHUD();
      if (s.settings.sound) { OC.Audio.unlock(); OC.Audio.click(); this.toast('Son activé !', 'info', '🔊'); }
      else this.toast('Son coupé.', 'info', '🔇');
    },

    /* ============================================================
       PÊCHE — OVERLAYS DE LA SCÈNE
       ============================================================ */
    updateFishingUI() {
      const F = OC.Fishing, s = OC.State.state, isl = OC.State.island();
      const phase = F.phase;
      const chip = $('#sceneIslandChip'), nameEl = $('#sceneIslandName');
      if (nameEl) nameEl.textContent = isl.name;
      if (chip) chip.dataset.island = isl.id;
      const tag = $('#phaseTag');
      const tags = {
        idle: ['Prêt à pêcher', 'idle'], casting: ['Lancer…', 'wait'], waiting: ['Attente…', 'wait'], bite: ['ÇA MORD !', 'bite'],
        fighting: [F.isBoss ? 'Combat de boss' : 'Combat !', 'fight'], bossIntro: ['BOSS', 'boss'], caught: ['Bien joué !', 'win'], escaped: ['Raté…', 'lose']
      };
      if (tag) {
        const [txt, cls] = tags[phase] || tags.idle;
        tag.textContent = txt; tag.className = 'scene-chip scene-phase ' + cls;
      }
      const hint = $('#sceneHint'); if (hint) hint.hidden = phase !== 'idle';

      // HUD de combat
      const hud = $('#fightHud');
      const showFight = phase === 'fighting';
      if (hud) hud.hidden = !showFight;
      // Bannière de boss
      const banner = $('#bossBanner');
      if (banner) {
        const showBoss = phase === 'bossIntro' && F.target;
        banner.hidden = !showBoss;
        if (showBoss) {
          $('#bossBannerTag').textContent = 'BOSS DE L’ÎLE';
          $('#bossBannerName').textContent = F.target.name;
          $('#bossBannerTitle').textContent = F.target.title;
          $('#bossBannerIntro').textContent = F.target.intro || '';
        }
      }

      // Bouton d'action
      const btn = $('#actionBtn'), ico = $('#actionIcon'), label = $('#actionLabel'), sub = $('#actionSub');
      if (btn) {
        btn.classList.remove('is-idle', 'is-wait', 'is-bite', 'is-fight', 'is-win', 'is-lose', 'is-boss');
        let icon = '🎣', main = 'Lancer la ligne', small = 'Espace ou clic', cls = 'is-idle', disabled = false;
        if (phase === 'idle') {
          const reason = F.getBlockReason();
          if (reason) {
            icon = reason.icon;
            main = reason.type === 'energy' ? 'Manger / Dormir' : 'Choisir un appât';
            small = reason.type === 'energy' ? 'Plus assez de vie pour pêcher' : 'Cet appât est trop petit ici';
            cls = 'is-idle blocked';
          }
        } else if (phase === 'casting') { icon = '🌀'; main = 'Lancer…'; small = 'La ligne vole vers l’eau'; cls = 'is-wait'; disabled = true; }
        else if (phase === 'waiting') { icon = '👀'; main = 'Patience…'; small = 'Attends que ça morde !'; cls = 'is-wait'; disabled = true; }
        else if (phase === 'bite') { icon = '⚡'; main = 'FERRER !'; small = 'Tape vite !'; cls = 'is-bite'; }
        else if (phase === 'fighting') { icon = '👆'; main = 'TAPER !'; small = F.isBoss ? 'Redresse la canne, même pendant « IL TIRE ! »' : 'Tape sur l’écran pour redresser la canne'; cls = 'is-fight'; }
        else if (phase === 'bossIntro') { icon = '👑'; main = 'Le boss arrive…'; small = F.target ? F.target.name : ''; cls = 'is-boss'; disabled = true; }
        else if (phase === 'caught') { icon = '🎉'; main = 'Bien joué !'; small = 'Prépare-toi pour la suite'; cls = 'is-win'; disabled = true; }
        else if (phase === 'escaped') { icon = '💦'; main = 'Raté…'; small = 'Ça arrive aux meilleurs pêcheurs !'; cls = 'is-lose'; disabled = true; }
        ico.textContent = icon; label.textContent = main; sub.textContent = small;
        btn.className = 'action-btn ' + cls;
        btn.disabled = disabled;
        btn.setAttribute('aria-label', main + ' — ' + small);
      }

      // Avis de blocage
      const notice = $('#actionNotice');
      if (notice) {
        const reason = phase === 'idle' ? F.getBlockReason() : null;
        notice.hidden = !reason;
        if (reason) {
          notice.dataset.target = reason.target; notice.dataset.tab = reason.tab || '';
          notice.className = 'action-notice no-tap ' + reason.type;
          $('#actionNoticeText').textContent = `${reason.icon} ${reason.text}`;
          $('#actionNoticeCta').textContent = 'Ouvrir →';
        }
      }
      this.updateFightHud();
    },

    updateFightHud() {
      const F = OC.Fishing;
      const hud = $('#fightHud');
      if (!hud) return;
      if (F.phase !== 'fighting' || !F.target) { hud.hidden = true; return; }
      hud.hidden = false;
      const nameEl = $('#fightName'), subEl = $('#fightSub');
      if (nameEl) nameEl.textContent = (F.isBoss ? '👑 ' : '') + F.target.name;
      if (subEl) subEl.textContent = (F.isBoss ? 'BOSS · ' : '') + rarLabel(F.isBoss ? 'boss' : F.target.rarity) + ' · ' + Math.ceil(F.stamina) + ' taps restants';
      const fishBar = $('#fishBar');
      if (fishBar) fishBar.style.width = OC.State.pct(F.stamina, F.maxStamina || 1) + '%';
      const gaugeBar = $('#gaugeBar'), gaugePct = $('#gaugePct'), meter = $('#gaugeMeter');
      if (gaugeBar) gaugeBar.style.width = clamp(F.gauge, 0, 100) + '%';
      if (gaugePct) gaugePct.textContent = Math.round(F.gauge) + ' %';
      if (meter) {
        meter.classList.toggle('low', F.gauge < 28);
        meter.classList.toggle('hot', !!F.charge);
      }
      const warn = $('#fightWarn'); if (warn) warn.hidden = !F.charge;
      const chargeTip = $('#chargeTip'); if (chargeTip) { chargeTip.hidden = !F.charge; }
    },

    updateFishingSide() {
      const root = $('#fishingSide');
      if (!root) return;
      const s = OC.State.state, isl = OC.State.island(), rod = OC.State.rod(), boat = OC.State.boat();
      const boss = OC.State.bossForIsland(isl.id);
      const first = boss && !s.defeated[boss.id];
      const reward = boss ? OC.State.bossReward(boss, first) : 0;
      const recommendedBefore = boss && rod.power < D.RODS[boss.recommendedRod].power;
      const recRod = boss ? D.RODS[boss.recommendedRod] : null;
      const cap = OC.State.coolerCapacity();
      const full = s.cooler.length >= cap;
      const bait = OC.State.bait();
      const chips = D.BAITS.map(b => {
        const stock = OC.State.baitStock(b.id);
        const out = stock <= 0;
        const sel = b.id === s.bait;
        const count = b.id === 'pain' ? '∞' : '×' + stock;
        return `<button type="button" class="bait-chip ${sel ? 'selected' : ''} ${out ? 'is-out' : ''}" data-action="bait" data-bait="${b.id}" ${out ? 'disabled' : ''} title="${esc(b.desc)}" aria-pressed="${sel}">
          <span class="bait-emoji" style="background:${b.color}33">${b.emoji}</span>
          <span class="bait-chip-txt"><b>${b.name}</b><small>Niv. ${b.level} · ${count}</small></span>
        </button>`;
      }).join('');
      const coolerItems = s.cooler.slice(0, 4).map(f => {
        const fdef = OC.State.fishById(f.fishId);
        return `<div class="cooler-mini-row"><span class="cooler-dot ${f.rarity}"></span><span class="cooler-name">${esc(f.name)}${f.feculent ? ' 🍞' : ''}</span><b>${OC.State.fmt(f.value)}</b></div>`;
      }).join('');
      const logItems = s.log.slice(0, 4).map(l => {
        const r = OC.RARITY[l.rarity] || OC.RARITY.common;
        return `<li><span class="log-dot" style="background:${r.color}"></span><span class="log-name">${esc(l.name)}${l.feculent ? ' 🍞' : ''}</span><span class="log-kg">${OC.State.fmtKg(l.kg)}</span><b style="color:${r.color}">${OC.State.fmt(l.value)}</b></li>`;
      }).join('');
      const bossStatus = boss && s.defeated[boss.id];
      const tapNeed = Math.ceil(boss ? boss.stamina / (0.9 * (1 + 0.35 * (rod.power - 1))) : 0);

      root.innerHTML = `
        <div class="side-stack">
          <section class="panel side-boss">
            <div class="panel-head"><h3>Boss de l’île</h3><span class="rarity-pill boss">Boss</span></div>
            <div class="boss-card">
              <div class="boss-art"><canvas data-boss="${boss.id}" data-w="126" data-h="92" style="width:126px;height:92px"></canvas></div>
              <div class="boss-info">
                <strong>${esc(boss.name)}</strong>
                <span class="boss-title">${esc(boss.title)}</span>
                <div class="boss-meta"><span>${'★'.repeat(Math.min(6, recRodIdx(boss) + 2))}</span><b>${OC.State.fmt(reward)}</b></div>
              </div>
            </div>
            <p class="boss-desc">${esc(boss.desc)}</p>
            <div class="boss-reco ${recommendedBefore ? 'warn' : 'ok'}">
              <span>Canne conseillée : <b>${esc(recRod.name)}</b></span>
              <em>${recommendedBefore ? 'La tienne est moins forte : il faudra taper plus longtemps !' : 'Ta canne est assez forte pour ce boss.'}</em>
            </div>
            <button type="button" class="btn btn-boss" data-action="boss">
              <span>${bossStatus ? '🔁 Refaire le boss' : '⚔️ Défier le boss'}</span>
              <small>−${E.bossEnergy} vie · ${bossStatus ? 'revanche : 25 % de la récompense' : `environ ${tapNeed} taps avec ta canne`}</small>
            </button>
            ${bossStatus ? '<div class="boss-done">🏆 Boss vaincu ! Chaque revanche rapporte encore 25 % de la récompense.</div>' : ''}
          </section>

          <section class="panel side-gear">
            <div class="panel-head"><h3>Mon matériel</h3><button type="button" class="mini-link" data-action="goto" data-view="boutique" data-tab="cannes">Améliorer</button></div>
            <div class="gear-row">
              <span class="gear-ico" style="background:${rod.shaft}26;border-color:${rod.shaft}55">🎣</span>
              <div class="gear-txt"><small>Canne équipée</small><strong>${esc(rod.name)}</strong></div>
              <span class="gear-power">×${OC.State.fmtNum(rod.power)}</span>
            </div>
            <div class="bait-block">
              <div class="bait-head"><small>Appât pour le prochain lancer</small><span class="bait-level">Niveau ${bait.level} · Valeur ×${OC.State.fmtNum(bait.valueMult)}</span></div>
              <div class="bait-chips">${chips}</div>
              <p class="bait-info">${bait.emoji} <b>${esc(bait.name)}</b> — ${esc(bait.desc)}</p>
            </div>
            <div class="boat-mini"><span>${boat.emoji}</span><div><small>Bateau</small><strong>${esc(boat.name)}</strong></div><em>⛽ ${boat.tank} L</em></div>
          </section>

          <section class="panel side-cooler">
            <div class="panel-head"><h3>Poissonnière</h3><span class="count-badge ${full ? 'full' : ''}">${s.cooler.length}/${cap}</span></div>
            ${s.cooler.length ? `<div class="cooler-mini">${coolerItems}${s.cooler.length > 4 ? `<div class="cooler-more">+ ${s.cooler.length - 4} autre${s.cooler.length - 4 > 1 ? 's' : ''} poisson${s.cooler.length - 4 > 1 ? 's' : ''}</div>` : ''}</div>` : `<p class="muted small">Ta poissonnière est vide. Garde un beau poisson pour le marché ou le casino !</p>`}
            <div class="cooler-actions">
              <button type="button" class="btn btn-soft btn-sm" data-action="goto" data-view="boutique" data-tab="marche">🧊 Marché</button>
              <button type="button" class="btn btn-soft btn-sm" data-action="goto" data-view="casino">🎰 Casino</button>
            </div>
          </section>

          <section class="panel side-log">
            <div class="panel-head"><h3>Dernières prises</h3><span class="muted small">Jour ${s.day}</span></div>
            ${logItems ? `<ul class="log-list">${logItems}</ul>` : '<p class="muted small">Tes plus belles prises s’afficheront ici.</p>'}
          </section>
        </div>`;
      OC.Art.paint(root);
    },

    selectBait(id) {
      const b = OC.State.baitById(id); if (!b) return;
      if (OC.State.baitStock(id) <= 0) { this.toast('Tu n’as plus de cet appât : passe à la boutique !', 'warn', '🪱'); OC.Audio.error(); return; }
      OC.State.state.bait = id;
      OC.State.save();
      OC.Audio.click();
      this.updateFishingSide();
      this.updateFishingUI();
      this.toast(`Appât sélectionné : ${b.name}`, 'info', b.emoji);
    },

    /* ============================================================
       TOASTS, MODALES, CONFETTIS
       ============================================================ */
    toast(text, type, icon) {
      const stack = $('#toastStack'); if (!stack) return;
      const el = document.createElement('div');
      el.className = 'toast ' + (type || 'info');
      el.innerHTML = `${icon ? `<span class="toast-ico">${icon}</span>` : ''}<span class="toast-txt">${esc(text)}</span>`;
      stack.appendChild(el);
      while (stack.children.length > 4) stack.firstElementChild.remove();
      setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 3600);
    },

    openModal(html, opts) {
      opts = opts || {};
      this._modalOpen = true;
      this._modalDismissible = !!opts.dismissible;
      this._onModalClose = opts.onClose || null;
      this.modalCard.className = 'modal-card ' + (opts.className || '');
      this.modalCard.innerHTML = html;
      this.modalRoot.hidden = false;
      this.modalRoot.classList.remove('open');
      document.body.classList.add('modal-open');
      OC.Art.paint(this.modalCard);
      requestAnimationFrame(() => this.modalRoot.classList.add('open'));
      setTimeout(() => {
        const focusEl = this.modalCard.querySelector('[data-autofocus]') || this.modalCard.querySelector('button');
        if (focusEl) focusEl.focus({ preventScroll: true });
      }, 60);
    },

    closeModal() {
      if (!this._modalOpen) return;
      const cb = this._onModalClose;
      this._modalOpen = false;
      this._onModalClose = null;
      this.modalRoot.classList.remove('open');
      this.modalRoot.hidden = true;
      this.modalCard.innerHTML = '';
      document.body.classList.remove('modal-open');
      if (cb) cb();
    },

    showCatchModal(rec) {
      const s = OC.State.state, cap = OC.State.coolerCapacity();
      const full = s.cooler.length >= cap;
      const r = OC.RARITY[rec.rarity] || OC.RARITY.common;
      const eyebrow = rec.feculent ? 'POISSON FÉCULENT !' : rec.rarity === 'legendary' ? 'PRISE LÉGENDAIRE !' : rec.rarity === 'epic' ? 'PRISE ÉPIQUE !' : rec.rarity === 'rare' ? 'BELLE PRISE RARE !' : 'BIEN JOUÉ !';
      const badges = [
        `<span class="rarity-pill ${rec.rarity}">${r.label}</span>`,
        rec.newRecord ? '<span class="badge gold">🏅 Nouveau record</span>' : '',
        rec.newSpecies ? '<span class="badge aqua">📖 Nouvelle espèce</span>' : '',
        rec.feculent ? '<span class="badge feculent">🍞 Féculent ×3</span>' : '',
        (rec.sizeLabel === 'Gros' || rec.sizeLabel === 'Monstre') ? `<span class="badge coral">💪 ${rec.sizeLabel}</span>` : ''
      ].join('');
      const html = `
        <div class="catch-modal rarity-${rec.rarity}">
          <div class="eyebrow">${eyebrow}</div>
          <h2 id="modalTitle">${esc(rec.name)}</h2>
          <div class="catch-art"><canvas data-fish="${rec.fishId}" data-w="250" data-h="160" style="width:250px;height:160px"></canvas></div>
          <div class="catch-badges">${badges}</div>
          <div class="catch-stats">
            <div><small>Poids</small><strong>${OC.State.fmtKg(rec.kg)}</strong></div>
            <div><small>Taille</small><strong>${rec.sizeLabel}</strong></div>
            <div class="value"><small>Valeur</small><strong>${OC.State.fmt(rec.value)}</strong></div>
          </div>
          ${rec.feculent ? '<p class="feculent-note">🍞 Poisson féculent rare : il vaut 3 fois plus cher que d’habitude !</p>' : ''}
          <div class="modal-actions">
            <button type="button" class="btn btn-primary btn-lg" data-modal-action="sell" data-autofocus>💰 Vendre · ${OC.State.fmt(rec.value)}</button>
            ${full
              ? '<div class="keep-disabled">Poissonnière pleine : vends-le ou fais de la place au marché.</div>'
              : `<button type="button" class="btn btn-soft btn-lg" data-modal-action="keep">🧊 Garder pour le casino <small>Poissonnière ${s.cooler.length + 1}/${cap}</small></button>`}
          </div>
        </div>`;
      this.openModal(html, { className: 'modal-catch', dismissible: false });
      if (rec.rarity === 'legendary' || rec.rarity === 'epic' || rec.feculent) {
        this.confetti({ count: rec.rarity === 'legendary' ? 130 : 70, colors: rec.feculent ? ['#ffd76a', '#ffedb0', '#ff9a3d', '#ffffff'] : ['#ffd76a', '#ff7b8a', '#6fe6ff', '#ffffff'] });
      }
    },

    showBossModal(info) {
      const s = OC.State.state;
      const b = info.boss;
      const html = `
        <div class="boss-modal">
          <div class="eyebrow">${info.first ? 'BOSS VAINCU !' : 'REVANCHE REMPORTÉE !'}</div>
          <div class="boss-modal-trophy">🏆</div>
          <h2 id="modalTitle">${esc(b.name)}</h2>
          <p class="boss-modal-sub">${esc(b.title)} · ${OC.State.fmtKg(info.kg)}</p>
          <div class="catch-art boss-win-art"><canvas data-boss="${b.id}" data-w="250" data-h="170" style="width:250px;height:170px"></canvas></div>
          <p class="boss-modal-text">${info.first ? 'Incroyable ! Tu as vaincu le boss de cette île pour la première fois.' : 'Tu l’as encore battu ! Quelle puissance !'}</p>
          <div class="reward-box"><small>Récompense ${info.first ? 'de victoire' : 'de revanche (25 %)'}</small><strong>+${OC.State.fmt(info.reward)}</strong></div>
          <div class="boss-progress">Boss vaincus : <b>${info.defeatedCount} / 5</b></div>
          <div class="modal-actions single"><button type="button" class="btn btn-primary btn-lg" data-modal-action="boss-close" data-autofocus>Continuer l’aventure</button></div>
        </div>`;
      this.openModal(html, { className: 'modal-boss', dismissible: false });
      this.confetti({ count: 150, colors: ['#ffd76a', '#ff6b57', '#6fe6ff', '#ffffff', '#b993ff'] });
      void s;
    },

    showFaintModal(info) {
      const html = `
        <div class="faint-modal">
          <div class="faint-emoji">😵‍💫</div>
          <div class="eyebrow">OUPS !</div>
          <h2 id="modalTitle">Tu as trop forcé…</h2>
          <p class="lead">Tu t’es évanoui d’épuisement. Heureusement, l’équipage t’a ramené à ta maison sur l’Île de l’Aube.</p>
          <div class="faint-box">${info.loss > 0 ? `Tu as fait tomber <b>${OC.State.fmt(info.loss)}</b> en tombant.` : 'Tu n’as rien perdu, juste ta dignité de pêcheur !'} Tes barres sont remontées un peu : mange et endors-toi vite.</div>
          <div class="modal-actions single"><button type="button" class="btn btn-primary btn-lg" data-modal-action="faint-close" data-autofocus>Ouf, ça va mieux !</button></div>
        </div>`;
      this.openModal(html, { className: 'modal-faint', dismissible: false });
    },

    openWelcome() {
      const giftIcons = [
        ['🎣', 'Pêche', 'Lance, ferrer, puis tape pour redresser la canne !'],
        ['🗺️', 'Explore', 'Fais le plein et navigue vers 5 îles mystérieuses.'],
        ['🎰', 'Casino', 'Parie tes poissons sur Rouge, Noir ou Vert (×8) !'],
        ['🏡', 'Vie', 'Voitures, maisons et barres Santé, Vie, Nourriture.']
      ];
      const html = `
        <div class="welcome-modal">
          <div class="welcome-logo"><span class="brand-mark big">🎣</span></div>
          <div class="eyebrow">BIENVENUE À BORD !</div>
          <h2 id="modalTitle">Océania</h2>
          <p class="lead">Pêche, explore les îles et deviens la légende des océans !</p>
          <div class="welcome-grid">
            ${giftIcons.map(g => `<div class="welcome-item"><span class="welcome-ico">${g[0]}</span><strong>${g[1]}</strong><p>${g[2]}</p></div>`).join('')}
          </div>
          <p class="welcome-gift">🎁 Offerts au départ : une canne 🎣, une barque 🛶, une voiture 🚗 et une maison 🛖 !</p>
          <div class="modal-actions single"><button type="button" class="btn btn-primary btn-xl" data-modal-action="welcome-close" data-autofocus>C’est parti ! 🚀</button></div>
        </div>`;
      this.openModal(html, {
        className: 'modal-welcome', dismissible: false,
        onClose: () => { OC.State.state.flags.welcomed = true; OC.State.save(); }
      });
    },

    openHelp() {
      const s = OC.State.state;
      const steps = D.HELP.map(h => `<div class="help-item"><span class="help-ico">${h.icon}</span><div><strong>${h.title}</strong><p>${h.text}</p></div></div>`).join('');
      const html = `
        <div class="help-modal">
          <div class="eyebrow">GUIDE DU PÊCHEUR</div>
          <h2 id="modalTitle">Comment jouer ?</h2>
          <div class="help-list">${steps}</div>
          <details class="help-details">
            <summary>📊 Ma partie en chiffres</summary>
            <div class="help-stats">
              <span>🎣 ${s.stats.casts} lancers</span><span>🐟 ${s.stats.catches} prises</span><span>🏆 ${s.stats.bosses} boss vaincus</span>
              <span>💰 ${OC.State.fmt(s.stats.earned)} gagnés</span><span>🎰 ${s.stats.casinoWins} victoires au casino</span><span>📖 ${Object.keys(s.discovered).length}/20 espèces découvertes</span>
            </div>
          </details>
          <p class="help-reset-note">Ta partie est sauvegardée automatiquement dans ce navigateur.</p>
          <div class="modal-actions">
            <button type="button" class="btn btn-primary btn-lg" data-modal-action="close" data-autofocus>Fermer</button>
            <button type="button" class="btn btn-danger-soft" data-modal-action="reset-ask">🔄 Recommencer une nouvelle partie</button>
          </div>
        </div>`;
      this.openModal(html, { className: 'modal-help', dismissible: true });
    },

    openResetConfirm() {
      const html = `
        <div class="confirm-modal">
          <div class="faint-emoji">🧹</div>
          <div class="eyebrow">TOUT RECOMMENCER ?</div>
          <h2 id="modalTitle">Nouvelle partie</h2>
          <p class="lead">Toute ta progression (pièces, poissons, cannes, îles, maisons, voitures) sera effacée. Cette action est définitive.</p>
          <div class="modal-actions">
            <button type="button" class="btn btn-danger" data-modal-action="reset-confirm">Oui, tout effacer</button>
            <button type="button" class="btn btn-soft" data-modal-action="close" data-autofocus>Annuler</button>
          </div>
        </div>`;
      this.openModal(html, { className: 'modal-confirm', dismissible: true });
    },

    resetGame() {
      this.cancelCasinoSpin();
      this._casino = { fishUid: null, color: null, spinning: false, rotation: 0, result: null, spinTimer: null, tickTimer: null, bet: null };
      this.traveling = null;
      OC.Fishing.forceIdle();
      OC.State.reset();
      this._mapSelected = null;
      this.shopTab = 'cannes';
      this._lastMoney = null;
      this._faintLock = false;
      this.closeModal();
      OC.Scene.islandId = null;
      OC.Scene.prevPhase = 'idle';
      this.updateAll();
      this.setView('peche', true);
      this.openWelcome();
    },

    onModalAction(action) {
      if (action === 'sell' || action === 'keep') {
        this.closeModal();
        OC.Fishing.resolveCatch(action);
      } else if (action === 'boss-close') {
        this.closeModal();
        OC.Fishing.resolveCatch('boss');
      } else if (action === 'welcome-close') {
        OC.Audio.click();
        this.closeModal();
      } else if (action === 'faint-close') {
        this.closeModal();
      } else if (action === 'close') {
        this.closeModal();
      } else if (action === 'reset-ask') {
        this.openResetConfirm();
      } else if (action === 'reset-confirm') {
        this.resetGame();
      }
    },

    handleFaint() {
      this._faintLock = true;
      this.cancelCasinoSpin();
      this.traveling = null;
      OC.Fishing.forceIdle();
      const info = OC.State.faint();
      OC.State.save();
      OC.Scene.islandId = null;
      OC.Audio.fail();
      this.updateAll();
      this.setView('peche', true);
      this.showFaintModal(info);
      setTimeout(() => { this._faintLock = false; }, 1000);
    },

    /* ---------- Confettis (canvas plein écran) ---------- */
    confetti(opts) {
      opts = opts || {};
      const fx = this._fx, cv = this.fxCanvas;
      if (!cv) return;
      const W = window.innerWidth, H = window.innerHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (fx.w !== W || fx.h !== H) { fx.w = W; fx.h = H; cv.width = W * dpr; cv.height = H * dpr; }
      const ctx = cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const colors = opts.colors || ['#ffd23f', '#ff6b57', '#6fe6ff', '#8adf7c', '#b993ff', '#ffffff'];
      const n = opts.count || 90;
      const burst = opts.burst;
      for (let i = 0; i < n; i++) {
        let x, y, vx, vy;
        if (burst) {
          x = burst.x; y = burst.y;
          const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.5;
          const sp = 180 + Math.random() * 520;
          vx = Math.cos(a) * sp; vy = Math.sin(a) * sp;
        } else {
          x = Math.random() * W; y = -20 - Math.random() * H * 0.25;
          vx = (Math.random() - 0.5) * 160; vy = 120 + Math.random() * 260;
        }
        fx.parts.push({
          x, y, vx, vy, g: 500 + Math.random() * 250, drag: 0.985,
          w: 7 + Math.random() * 8, h: 4 + Math.random() * 7,
          color: colors[Math.floor(Math.random() * colors.length)],
          rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 12,
          life: 2.0 + Math.random() * 1.4, maxLife: 3.4, shape: Math.random() < 0.25 ? 'circle' : 'rect'
        });
      }
      if (fx.parts.length > 450) fx.parts.splice(0, fx.parts.length - 450);
      if (!fx.running) {
        fx.running = true; fx.last = performance.now();
        const step = now => {
          const dt = Math.min(0.04, (now - fx.last) / 1000); fx.last = now;
          ctx.clearRect(0, 0, W, H);
          for (let i = fx.parts.length - 1; i >= 0; i--) {
            const p = fx.parts[i];
            p.life -= dt;
            if (p.life <= 0 || p.y > H + 40) { fx.parts.splice(i, 1); continue; }
            p.vy += p.g * dt; p.vx *= Math.pow(p.drag, dt * 60); p.vy *= Math.pow(p.drag, dt * 60 * 0.4);
            p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
            ctx.save();
            ctx.globalAlpha = Math.min(1, p.life / 0.5);
            ctx.translate(p.x, p.y); ctx.rotate(p.rot);
            ctx.fillStyle = p.color;
            if (p.shape === 'circle') { ctx.beginPath(); ctx.arc(0, 0, p.w * 0.45, 0, Math.PI * 2); ctx.fill(); }
            else { ctx.fillRect(-p.w / 2, -p.h / 2, p.w, Math.max(1.5, p.h * Math.abs(Math.cos(p.rot * 1.3)))); }
            ctx.restore();
          }
          if (fx.parts.length) requestAnimationFrame(step);
          else { fx.running = false; ctx.clearRect(0, 0, W, H); }
        };
        requestAnimationFrame(step);
      }
    },

    /* ============================================================
       VUE CARTE
       ============================================================ */
    renderMap() {
      const root = $('#mapContent'); if (!root) return;
      const s = OC.State.state, cur = OC.State.island(), boat = OC.State.boat(), car = OC.State.car();
      if (this._mapSelected === s.island) this._mapSelected = null;
      const selId = this._mapSelected;
      const tank = boat.tank;
      const price = OC.State.fuelPrice();
      const pct = OC.State.pct(s.fuel, tank);
      const missing = Math.max(0, Math.round((tank - s.fuel) * 10) / 10);
      const cost5 = missing > 0 ? OC.State.fuelCostFor(Math.min(5, missing)) : 0;
      const costFull = missing > 0 ? OC.State.fuelCostFor(missing) : 0;
      const can5 = missing > 0 && s.money >= OC.State.fuelCostFor(1);
      const canFull = missing > 0 && s.money >= costFull;
      const others = D.ISLANDS.filter(i => i.id !== cur.id);
      const row = D.TRAVEL[cur.id] || {};
      const minLeave = Math.min(...others.map(o => row[o.id] || 99));
      const stranded = cur.id !== 'aube' && (s.fuel < minLeave || s.money < Math.ceil(price));
      const hero = ISLAND_ART;

      // --- SVG de la carte ---
      let routesSvg = '', labelsSvg = '', nodesSvg = '';
      for (const o of others) {
        const a = cur.map, b = o.map;
        const dx = b.x - a.x, dy = b.y - a.y;
        const ctrl = { x: (a.x + b.x) / 2 - dy * 0.085, y: (a.y + b.y) / 2 + dx * 0.085 };
        const cost = OC.State.travelCost(cur.id, o.id);
        const tankOk = tank >= cost, fuelOk = s.fuel >= cost;
        const ccls = (o.id === selId ? 'selected ' : '') + (!tankOk ? 'no-tank' : (!fuelOk ? 'no-fuel' : 'ok'));
        routesSvg += `<path id="mapRoute-${o.id}" data-route="${o.id}" class="map-route ${ccls}" d="M ${a.x} ${a.y} Q ${ctrl.x} ${ctrl.y} ${b.x} ${b.y}" fill="none" />`;
        const lx = 0.25 * a.x + 0.5 * ctrl.x + 0.25 * b.x;
        const ly = 0.25 * a.y + 0.5 * ctrl.y + 0.25 * b.y;
        const lcol = !tankOk ? '#9a4a00' : (!fuelOk ? '#b3261e' : '#0b6b4f');
        labelsSvg += `<g class="route-label ${ccls.trim()}" data-route-label="${o.id}"><rect x="${lx - 23}" y="${ly - 12}" width="46" height="24" rx="12" fill="#fffdf6" stroke="rgba(13,43,69,.18)" stroke-width="1.5"/><text x="${lx}" y="${ly + 4.5}" text-anchor="middle" font-size="13" font-weight="800" fill="${lcol}" font-family="Nunito, sans-serif">${cost} L</text></g>`;
      }
      for (const o of D.ISLANDS) {
        const isCur = o.id === cur.id, isSel = o.id === selId;
        const art = hero[o.id];
        const boss = OC.State.bossForIsland(o.id);
        const done = boss && s.defeated[boss.id];
        nodesSvg += `<g class="map-node ${isCur ? 'current' : ''} ${isSel ? 'selected' : ''}" data-action="select-dest" data-island="${o.id}" transform="translate(${o.map.x}, ${o.map.y})" role="button" tabindex="0" aria-label="${esc(o.name)}">
          <ellipse cx="0" cy="25" rx="54" ry="16" fill="rgba(6,48,82,.2)"/>
          <path d="M -48 13 C -44 -10, -22 -24, 0 -24 C 26 -24, 46 -10, 50 13 C 30 30, -28 30, -48 13 Z" fill="${art.color}" stroke="#fffdf6" stroke-width="3.5"/>
          <path d="M -34 11 C -18 -2, 16 -4, 36 11 C 18 22, -18 22, -34 11 Z" fill="rgba(255,255,255,.22)"/>
          <text y="12" text-anchor="middle" font-size="38">${art.emoji}</text>
          ${done ? '<text x="-46" y="-12" font-size="21">🏆</text>' : ''}
          ${isCur ? `<g class="boat-bob"><text x="42" y="-28" text-anchor="middle" font-size="34">${boat.emoji}</text></g>` : ''}
          <rect x="-74" y="36" width="148" height="28" rx="14" fill="${isCur ? '#0d2b45' : '#fffdf6'}" stroke="rgba(13,43,69,.15)" stroke-width="1.5"/>
          <text y="55" text-anchor="middle" font-size="14.5" font-weight="800" fill="${isCur ? '#ffffff' : '#0d2b45'}" font-family="Fredoka, Nunito, sans-serif">${esc(o.name)}</text>
          <text y="84" text-anchor="middle" font-size="12" font-weight="800" fill="rgba(255,255,255,.95)" stroke="rgba(8,40,70,.45)" stroke-width="3" paint-order="stroke">${esc(o.spot)}</text>
        </g>`;
      }
      const curArt = hero[cur.id];
      const mapSvg = `
        <svg class="sea-map" viewBox="0 0 1000 620" role="img" aria-label="Carte des îles d'Océania">
          <defs>
            <linearGradient id="seaGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#9be8ea"/><stop offset="0.5" stop-color="#4cc0d6"/><stop offset="1" stop-color="#1b7fae"/>
            </linearGradient>
            <pattern id="seaDots" width="46" height="46" patternUnits="userSpaceOnUse">
              <circle cx="8" cy="8" r="2" fill="rgba(255,255,255,.18)"/>
            </pattern>
            <radialGradient id="mapGlow" cx="50%" cy="45%" r="65%">
              <stop offset="0" stop-color="rgba(255,255,255,.28)"/><stop offset="1" stop-color="rgba(255,255,255,0)"/>
            </radialGradient>
          </defs>
          <rect x="0" y="0" width="1000" height="620" rx="30" fill="url(#seaGrad)"/>
          <rect x="0" y="0" width="1000" height="620" rx="30" fill="url(#seaDots)"/>
          <rect x="0" y="0" width="1000" height="620" rx="30" fill="url(#mapGlow)"/>
          <g opacity="0.5" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="2" stroke-linecap="round">
            <path d="M 60 70 q 12 -10 24 0 t 24 0"/><path d="M 840 520 q 12 -10 24 0 t 24 0"/><path d="M 430 60 q 12 -10 24 0 t 24 0"/><path d="M 560 570 q 12 -10 24 0 t 24 0"/>
          </g>
          <g transform="translate(925,560)" opacity="0.85">
            <circle r="34" fill="rgba(255,253,246,.9)" stroke="rgba(13,43,69,.12)"/>
            <path d="M 0 -22 L 7 0 L 0 22 L -7 0 Z" fill="#ff6b57"/>
            <path d="M 0 -22 L 7 0 L 0 0 Z" fill="#0d2b45"/>
            <text x="0" y="-36" text-anchor="middle" font-size="12" font-weight="900" fill="#0d2b45">N</text>
          </g>
          ${routesSvg}
          ${nodesSvg}
          ${labelsSvg}
          <g id="boatMarker" transform="translate(${cur.map.x + 42}, ${cur.map.y - 30})">
            <g class="boat-bob"><text y="8" text-anchor="middle" font-size="38" filter="drop-shadow(0 4px 4px rgba(8,40,70,.35))">${boat.emoji}</text></g>
          </g>
        </svg>`;

      const destCards = others.map(o => {
        const cost = OC.State.travelCost(cur.id, o.id);
        const tankOk = tank >= cost, fuelOk = s.fuel >= cost;
        const can = tankOk && fuelOk && s.vitals.vie >= E.travelEnergy;
        const boss = OC.State.bossForIsland(o.id);
        const done = boss && s.defeated[boss.id];
        const art = hero[o.id];
        const sub = !tankOk ? `⛔ Réservoir ${tank} L trop petit` : (!fuelOk ? `⛽ Manque ${OC.State.fmtNum(cost - s.fuel)} L` : `${OC.State.fmtNum(s.fuel)} L → ${OC.State.fmtNum(s.fuel - cost)} L après le trajet`);
        return `<button type="button" class="dest-card ${o.id === selId ? 'selected' : ''} ${can ? '' : 'is-locked'}" data-action="select-dest" data-island="${o.id}">
          <span class="dest-ico" style="background:${art.color}33;border-color:${art.color}88">${art.emoji}</span>
          <span class="dest-info">
            <strong>${esc(o.name)}</strong>
            <small>${esc(o.tagline)}</small>
            <span class="tag-row">
              <span class="mini-tag">🪱 Appât niv. ${o.minBait}</span>
              <span class="mini-tag ${done ? 'done' : ''}">${done ? '🏆 Boss vaincu' : '👑 ' + esc(boss.name)}</span>
            </span>
          </span>
          <span class="dest-right"><span class="cost-pill ${can ? '' : 'off'}">${tankOk ? cost + ' L' : '⛔ ' + cost + ' L'}</span><small>${sub}</small></span>
        </button>`;
      }).join('');

      let departHtml;
      if (selId) {
        const o = OC.State.islandById(selId);
        const cost = OC.State.travelCost(cur.id, selId);
        const tankOk = tank >= cost, fuelOk = s.fuel >= cost, energyOk = s.vitals.vie >= E.travelEnergy;
        const can = tankOk && fuelOk && energyOk;
        const facts = [
          `<span class="${tankOk ? 'ok' : 'bad'}">${tankOk ? '✓' : '✗'} Réservoir ${tank} L ${tankOk ? '≥' : '<'} ${cost} L</span>`,
          `<span class="${fuelOk ? 'ok' : 'bad'}">${fuelOk ? '✓' : '✗'} Carburant : ${OC.State.fmtNum(s.fuel)} L ${fuelOk ? '≥' : '<'} ${cost} L</span>`,
          `<span class="${energyOk ? 'ok' : 'bad'}">${energyOk ? '✓' : '✗'} Vie : ${Math.ceil(s.vitals.vie)} ${energyOk ? '≥' : '<'} ${E.travelEnergy}</span>`
        ].join('');
        const hints = [];
        if (!tankOk) hints.push('<button type="button" class="btn btn-soft btn-sm" data-action="goto" data-view="boutique" data-tab="bateaux">🛥️ Voir les bateaux</button>');
        if (!fuelOk && tankOk) hints.push('<button type="button" class="btn btn-soft btn-sm" data-action="focus-station">⛽ Faire le plein</button>');
        if (!energyOk) hints.push('<button type="button" class="btn btn-soft btn-sm" data-action="goto" data-view="maison">🍄‍🟫 Manger / Dormir</button>');
        const art = hero[o.id];
        departHtml = `<div class="panel depart-panel">
          <div class="panel-head"><h3>Prêt pour le large ?</h3><span class="count-badge">${cost} L</span></div>
          <div class="depart-dest"><span class="dest-ico big" style="background:${art.color}33;border-color:${art.color}88">${art.emoji}</span><div><strong>${esc(o.name)}</strong><small>${esc(o.desc)}</small></div></div>
          <div class="depart-facts">${facts}</div>
          ${can
            ? `<button type="button" class="btn btn-primary btn-lg btn-block" data-action="travel" data-island="${o.id}">${boat.emoji} Partir vers ${esc(o.name)} · ${cost} L</button>`
            : `<div class="depart-warn">Il manque quelque chose pour partir :</div><div class="depart-hints">${hints.join('')}</div>`}
        </div>`;
      } else {
        departHtml = `<div class="panel depart-panel empty-depart"><span class="depart-empty-ico">🧭</span><strong>Choisis ta destination</strong><p>Touche une île sur la carte ou dans la liste pour préparer ton voyage.</p></div>`;
      }

      root.innerHTML = `
        <div class="page-head">
          <div><span class="eyebrow">CARTE MARITIME</span><h2>Cap sur les îles</h2><p>Fais le plein à la station, choisis une destination et navigue avec ton bateau. Plus ton réservoir est grand, plus tu vas loin !</p></div>
          <div class="page-head-badge"><span>${boat.emoji}</span><div><strong>${esc(boat.name)}</strong><small>Réservoir ${tank} L</small></div></div>
        </div>
        <div class="map-layout">
          <div class="map-main">
            <div class="panel map-card">
              <div class="map-svg-wrap"><div class="map-scroll" id="mapScroll">${mapSvg}</div>
                <div class="map-status" id="mapStatus" hidden></div>
                <div class="map-swipe-tip">↔ Glisse la carte</div>
              </div>
              <div class="map-legend"><span><i class="lg-dot ok"></i> Trajet possible</span><span><i class="lg-dot no-fuel"></i> Carburant insuffisant</span><span><i class="lg-dot no-tank"></i> Réservoir trop petit</span><span><i class="lg-dot selected"></i> Destination choisie</span></div>
            </div>
            <div class="panel dest-panel">
              <div class="panel-head"><h3>Destinations depuis ${esc(cur.name)}</h3><span class="muted small">${others.length} îles</span></div>
              <div class="dest-list">${destCards}</div>
            </div>
          </div>
          <div class="map-side">
            <div class="panel station-card" id="stationCard">
              <div class="panel-head"><h3>⛽ Station du port</h3><span class="price-tag">${OC.State.fmtPricePerLiter(price)}</span></div>
              <div class="fuel-row"><span class="fuel-big">${OC.State.fmtNum(s.fuel)} <small>/ ${tank} L</small></span><span class="fuel-pct">${Math.round(pct)} %</span></div>
              <div class="meter meter-fuel"><span style="width:${pct}%"></span></div>
              <p class="station-note">${car.fuelDiscount > 0 ? `${car.emoji} ${esc(car.name)} : carburant −${Math.round(car.fuelDiscount * 100)} % sur le prix.` : 'Astuce : une voiture comme le 4x4 Baroudeur réduit le prix du carburant.'}</p>
              ${missing <= 0
                ? '<div class="station-full">✅ Réservoir plein, prêt à partir !</div>'
                : `<div class="station-actions">
                    <button type="button" class="btn btn-soft" data-action="fuel" data-mode="5" ${can5 ? '' : 'disabled'}>+5 L · ${cost5} €</button>
                    <button type="button" class="btn btn-primary" data-action="fuel" data-mode="full" ${canFull ? '' : 'disabled'}>Plein · ${costFull} €</button>
                  </div>${!can5 ? '<div class="station-full bad">Pas assez de pièces : vends des poissons ou va au casino.</div>' : (missing < 5 ? `<div class="station-full">Il manque ${OC.State.fmtNum(missing)} L pour le plein.</div>` : '')}`}
              ${stranded ? `<button type="button" class="btn btn-assist btn-block" data-action="assist">🆘 Retour de secours gratuit à l’Île de l’Aube</button><p class="assist-note">Bloqué sans carburant ou sans pièces ? L’assistance te remorque gratuitement.</p>` : ''}
            </div>
            ${departHtml}
          </div>
        </div>`;
      OC.Art.paint(root);
      // Sur téléphone, la carte est plus large que l'écran : on la recentre sur l'île actuelle
      // (ou sur le milieu du trajet quand une destination est sélectionnée).
      const ms = document.getElementById('mapScroll');
      if (ms && ms.scrollWidth > ms.clientWidth + 4) {
        const selIsland = selId ? OC.State.islandById(selId) : null;
        const focusX = selIsland ? (cur.map.x + selIsland.map.x) / 2 : cur.map.x;
        ms.scrollLeft = clamp((focusX / 1000) * ms.scrollWidth - ms.clientWidth / 2, 0, ms.scrollWidth - ms.clientWidth);
      }
    },

    onMapClick(e) {
      const b = e.target.closest('[data-action]'); if (!b) return;
      const a = b.dataset.action;
      if (a === 'select-dest') { this.selectDest(b.dataset.island); }
      else if (a === 'fuel') { this.buyFuel(b.dataset.mode); }
      else if (a === 'travel') { this.travelTo(b.dataset.island); }
      else if (a === 'assist') { this.callAssist(); }
      else if (a === 'goto') { OC.Audio.nav(); if (b.dataset.tab) this.shopTab = b.dataset.tab; this.setView(b.dataset.view); }
      else if (a === 'focus-station') {
        const card = $('#stationCard'); if (card) { card.classList.remove('pulse'); void card.offsetWidth; card.classList.add('pulse'); card.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      }
    },

    selectDest(id) {
      if (this.isBusy()) { this.toast(this.isBusy(), 'warn', '⏳'); return; }
      if (!id || id === OC.State.state.island) return;
      this._mapSelected = id;
      OC.Audio.click();
      this.renderMap();
    },

    buyFuel(mode) {
      if (this.isBusy()) { this.toast(this.isBusy(), 'warn', '⏳'); return; }
      const res = OC.State.buyFuel(mode);
      if (!res.ok) { OC.Audio.error(); this.toast(res.msg, 'warn', '⛽'); return; }
      OC.State.save();
      OC.Audio.coin();
      this.toast(res.msg, 'success', '⛽');
      this.updateHUD();
      if (this.currentView === 'carte') this.renderMap();
    },

    callAssist() {
      if (this.isBusy()) return;
      const s = OC.State.state;
      if (s.island === 'aube') return;
      s.island = 'aube';
      s.vitals.vie = Math.max(0, s.vitals.vie - 0);
      OC.State.save();
      OC.Audio.arrive();
      this._mapSelected = null;
      this.updateAll();
      this.setView('peche', true);
      this.toast('L’assistance te remorque jusqu’à l’Île de l’Aube. Ouf !', 'info', '🆘');
    },

    travelTo(destId) {
      const busy = this.isBusy();
      if (busy) { this.toast(busy, 'warn', '⏳'); return; }
      const s = OC.State.state, cur = s.island, boat = OC.State.boat();
      const o = OC.State.islandById(destId);
      if (!o || destId === cur) return;
      const cost = OC.State.travelCost(cur, destId);
      if (boat.tank < cost) { OC.Audio.error(); this.toast(`Réservoir trop petit : il faut au moins ${cost} L pour ce trajet.`, 'warn', '⛽'); return; }
      if (s.fuel < cost) { OC.Audio.error(); this.toast(`Il manque ${OC.State.fmtNum(cost - s.fuel)} L de carburant pour partir.`, 'warn', '⛽'); return; }
      if (s.vitals.vie < E.travelEnergy) { OC.Audio.error(); this.toast('Tu n’as plus assez de vie pour naviguer. Mange ou endors-toi !', 'warn', '⚡'); return; }
      const path = document.getElementById('mapRoute-' + destId);
      const marker = document.getElementById('boatMarker');
      const wrap = $('#mapContent');
      const status = document.getElementById('mapStatus');
      if (!path || !marker) return;
      // Départ
      s.fuel = Math.round((s.fuel - cost) * 10) / 10;
      const eCost = E.travelEnergy * (s.vitals.faim < 20 ? 1.5 : 1);
      s.vitals.vie = Math.max(0, s.vitals.vie - eCost);
      s.vitals.faim = Math.max(0, s.vitals.faim - 1.5);
      OC.State.save();
      this.traveling = { from: cur, to: destId, start: performance.now(), dur: boat.duration };
      wrap.classList.add('traveling');
      if (status) {
        status.hidden = false;
        status.innerHTML = `<span class="map-status-ico">${boat.emoji}</span><div><strong>En route vers ${esc(o.name)}…</strong><small>${OC.State.fmtNum(s.fuel)} L de carburant restant</small></div>`;
      }
      OC.Audio.travel();
      this.updateHUD();
      const total = Math.max(1, path.getTotalLength());
      const scrollEl = document.getElementById('mapScroll');
      const maxScroll = scrollEl ? Math.max(0, scrollEl.scrollWidth - scrollEl.clientWidth) : 0;
      const t0 = performance.now();
      const step = now => {
        const tr = this.traveling;
        if (!tr || tr.to !== destId) return;
        const t = clamp((now - t0) / (tr.dur * 1000), 0, 1);
        const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const p = path.getPointAtLength(total * e);
        marker.setAttribute('transform', `translate(${p.x}, ${p.y - 6})`);
        // Sur téléphone, la carte glisse pour garder le bateau visible pendant le trajet.
        if (maxScroll > 0) {
          const targetScroll = clamp((p.x / 1000) * scrollEl.scrollWidth - scrollEl.clientWidth / 2, 0, maxScroll);
          scrollEl.scrollLeft = targetScroll;
        }
        if (t >= 1) this.arriveAt(destId);
        else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },

    arriveAt(destId) {
      this.traveling = null;
      const s = OC.State.state;
      const isl = OC.State.islandById(destId);
      if (!isl) return;
      s.island = destId;
      if (OC.State.bait().level < isl.minBait) {
        const best = OC.State.bestOwnedBait(isl.minBait);
        if (best) s.bait = best.id;
      }
      OC.State.save();
      this._mapSelected = null;
      OC.Audio.arrive();
      this.toast(`Bienvenue sur ${isl.name} !`, 'success', ISLAND_ART[isl.id].emoji);
      this.setView('peche', true);
    },

    /* ============================================================
       VUE BOUTIQUE
       ============================================================ */
    renderShop() {
      const root = $('#shopContent'); if (!root) return;
      const s = OC.State.state;
      const tab = this.shopTab || 'cannes';
      const tabs = [
        { id: 'cannes', icon: '🎣', label: 'Cannes' },
        { id: 'appats', icon: '🪱', label: 'Appâts' },
        { id: 'bateaux', icon: '🛥️', label: 'Bateaux' },
        { id: 'marche', icon: '🧊', label: 'Marché' }
      ];
      let body = '';
      if (tab === 'cannes') {
        const cur = OC.State.rod();
        body = `<div class="item-grid rod-grid">` + D.RODS.map((r, i) => {
          const owned = !!s.rods[r.id], active = s.rod === r.id, can = s.money >= r.price;
          const gain = Math.round((r.power / 1 - 1) * 100);
          const next = D.RODS[i + 1];
          const btn = active ? `<button type="button" class="btn btn-soft btn-block" disabled>Équipée ✓</button>`
            : owned ? `<button type="button" class="btn btn-primary btn-block" data-action="buy-rod" data-id="${r.id}">Équiper</button>`
            : can ? `<button type="button" class="btn btn-primary btn-block" data-action="buy-rod" data-id="${r.id}">Acheter · ${OC.State.fmt(r.price)}</button>`
            : `<button type="button" class="btn btn-locked btn-block" disabled>Il manque ${OC.State.fmt(r.price - s.money)}</button>`;
          return `<div class="item-card rod-card ${active ? 'active' : ''} ${owned ? 'owned' : ''}">
            <div class="item-top">
              <div class="item-art" style="background:linear-gradient(135deg, ${r.shaft}33, ${r.shaft}12);border-color:${r.shaft}66"><span class="item-emoji">🎣</span><span class="art-tier">${i + 1}</span></div>
              <div class="item-title"><strong>${esc(r.name)}</strong><span class="item-sub">Puissance ×${OC.State.fmtNum(r.power)}</span>
                <div class="stars-row">${'★'.repeat(Math.min(7, i + 1))}${'☆'.repeat(Math.max(0, 7 - (i + 1)))}</div>
              </div>
              ${active ? '<span class="owned-badge">Équipée</span>' : owned ? '<span class="owned-badge soft">Possédée</span>' : ''}
            </div>
            <p class="item-desc">${esc(r.desc)}</p>
            <div class="perk-row"><span class="perk">💪 +${gain} % de puissance</span>${r.glow ? '<span class="perk glow">✨ Effet lumineux</span>' : ''}${next ? `<span class="perk muted">Prochaine : ${esc(next.name)}</span>` : '<span class="perk gold">Canne ultime</span>'}</div>
            ${btn}
          </div>`;
        }).join('') + `</div>`;
      } else if (tab === 'appats') {
        body = `<div class="bait-shop-grid">` + D.BAITS.map(b => {
          const stock = OC.State.baitStock(b.id);
          const infinite = b.id === 'pain';
          const sel = s.bait === b.id;
          const can1 = s.money >= b.price, can5 = s.money >= b.price * 5;
          const isl = OC.State.island();
          const lockedHere = b.level < isl.minBait;
          return `<div class="item-card bait-card ${sel ? 'active' : ''} ${lockedHere ? 'is-locked-bait' : ''}">
            <div class="item-top">
              <div class="item-art" style="background:${b.color}2e;border-color:${b.color}77"><span class="item-emoji">${b.emoji}</span><span class="art-tier">Niv. ${b.level}</span></div>
              <div class="item-title"><strong>${esc(b.name)}</strong><span class="item-sub">Valeur des prises ×${OC.State.fmtNum(b.valueMult)}</span>
                <div class="stock-line">Stock : <b>${infinite ? '∞ illimité' : stock}</b>${sel ? ' · <span class="sel-here">Sélectionné</span>' : ''}</div>
              </div>
            </div>
            <p class="item-desc">${esc(b.desc)}</p>
            <div class="perk-row">${lockedHere ? `<span class="perk warn">🔒 Trop petit pour ${esc(isl.name)} (niveau ${isl.minBait} min)</span>` : `<span class="perk ok">✓ Utilisable sur ${esc(isl.name)}</span>`}<span class="perk">🎣 Poissons jusqu’au niveau ${b.level}</span></div>
            ${infinite
              ? (sel ? '<button type="button" class="btn btn-soft btn-block" disabled>Appât sélectionné ✓</button>' : '<button type="button" class="btn btn-primary btn-block" data-action="select-bait" data-id="pain">Choisir cet appât</button>')
              : `<div class="buy-row">
                  <button type="button" class="btn ${can1 ? 'btn-primary' : 'btn-locked'}" data-action="buy-bait" data-id="${b.id}" data-qty="1" ${can1 ? '' : 'disabled'}>+1 · ${OC.State.fmt(b.price)}</button>
                  <button type="button" class="btn ${can5 ? 'btn-soft' : 'btn-locked'}" data-action="buy-bait" data-id="${b.id}" data-qty="5" ${can5 ? '' : 'disabled'}>×5 · ${OC.State.fmt(b.price * 5)}</button>
                </div>
                ${stock > 0 && !sel ? `<button type="button" class="mini-link center" data-action="select-bait" data-id="${b.id}">Utiliser cet appât</button>` : ''}`}
          </div>`;
        }).join('') + `</div>`;
      } else if (tab === 'bateaux') {
        body = `<div class="item-grid boat-grid">` + D.BOATS.map((b, i) => {
          const owned = !!s.boats[b.id], active = s.boat === b.id, can = s.money >= b.price;
          const btn = active ? `<button type="button" class="btn btn-soft btn-block" disabled>Bateau actuel ✓</button>`
            : owned ? `<button type="button" class="btn btn-primary btn-block" data-action="buy-boat" data-id="${b.id}">Choisir ce bateau</button>`
            : can ? `<button type="button" class="btn btn-primary btn-block" data-action="buy-boat" data-id="${b.id}">Acheter · ${OC.State.fmt(b.price)}</button>`
            : `<button type="button" class="btn btn-locked btn-block" disabled>Il manque ${OC.State.fmt(b.price - s.money)}</button>`;
          return `<div class="item-card boat-card ${active ? 'active' : ''} ${owned ? 'owned' : ''}">
            <div class="item-top">
              <div class="item-art boat-art" style="background:linear-gradient(135deg, ${b.hull}38, ${b.stripe}44);border-color:${b.hull}80"><span class="item-emoji">${b.emoji}</span><span class="art-tier">${b.tank} L</span></div>
              <div class="item-title"><strong>${esc(b.name)}</strong><span class="item-sub">Réservoir ${b.tank} L · +${Math.round(b.valueBonus * 100)} % valeur</span>
                <div class="meter mini-meter-boat"><span style="width:${Math.min(100, b.tank / 220 * 100)}%"></span></div>
              </div>
              ${active ? '<span class="owned-badge">Actuel</span>' : owned ? '<span class="owned-badge soft">Possédé</span>' : ''}
            </div>
            <p class="item-desc">${esc(b.desc)}</p>
            <div class="perk-row"><span class="perk">⛽ ${b.tank} L</span><span class="perk">📈 +${Math.round(b.valueBonus * 100)} % sur les poissons</span><span class="perk">💨 Trajet ×${OC.State.fmtNum(2 / b.duration)}</span></div>
            ${btn}
          </div>`;
        }).join('') + `</div>
        <div class="info-strip">💡 Le réservoir limite les trajets : la <b>Barque</b> (20 L) atteint le Récif et l’Épave, le <b>Chalutier</b> (45 L) atteint la Fosse, la <b>Vedette</b> (80 L) atteint l’Île des Étoiles.</div>`;
      } else if (tab === 'marche') {
        const cap = OC.State.coolerCapacity();
        const total = s.cooler.reduce((a, f) => a + f.value, 0);
        if (!s.cooler.length) {
          body = `<div class="panel empty-state"><div class="empty-ico">🧊</div><h3>Ta poissonnière est vide</h3><p>Pêche un poisson, puis choisis « Garder pour le casino » pour le retrouver ici. Tu pourras le vendre au marché ou le parier à la roulette.</p><div class="empty-actions"><button type="button" class="btn btn-primary" data-action="goto" data-view="peche">🎣 Aller pêcher</button><button type="button" class="btn btn-soft" data-action="goto" data-view="casino">🎰 Voir le casino</button></div></div>`;
        } else {
          const rows = s.cooler.map(f => {
            const r = OC.RARITY[f.rarity] || OC.RARITY.common;
            return `<div class="market-row">
              <div class="market-art"><canvas data-fish="${f.fishId}" data-w="82" data-h="58" style="width:82px;height:58px"></canvas></div>
              <div class="market-info"><strong>${esc(f.name)} ${f.feculent ? '<span class="badge feculent sm">🍞 ×3</span>' : ''}</strong><span><span class="rarity-pill sm ${f.rarity}">${r.label}</span> ${OC.State.fmtKg(f.kg)} · ${f.sizeLabel}${f.newRecord ? ' · 🏅 record' : ''}</span></div>
              <div class="market-value">${OC.State.fmt(f.value)}</div>
              <div class="market-actions"><button type="button" class="btn btn-primary btn-sm" data-action="sell-fish" data-uid="${f.uid}">Vendre</button><button type="button" class="btn btn-soft btn-sm" data-action="goto" data-view="casino">🎰 Parier</button></div>
            </div>`;
          }).join('');
          body = `<div class="panel market-panel">
            <div class="market-head"><div><h3>🧊 Poissonnière <span class="count-badge">${s.cooler.length}/${cap}</span></h3><p class="muted small">Vends ici les poissons que tu as gardés. Tu peux aussi les parier au casino.</p></div><button type="button" class="btn btn-primary" data-action="sell-all" ${s.cooler.length ? '' : 'disabled'}>💰 Tout vendre · ${OC.State.fmt(total)}</button></div>
            <div class="market-list">${rows}</div>
          </div>`;
        }
      }
      root.innerHTML = `
        <div class="page-head">
          <div><span class="eyebrow">BOUTIQUE DU PORT</span><h2>Équipe-toi pour les grands fonds</h2><p>De meilleures cannes, de plus gros appâts et des bateaux plus puissants pour aller toujours plus loin.</p></div>
          <div class="page-head-badge money"><span>🪙</span><div><strong>${OC.State.fmt(s.money)}</strong><small>Pièces disponibles</small></div></div>
        </div>
        <div class="shop-tabs" role="tablist">${tabs.map(t => `<button type="button" role="tab" class="shop-tab ${tab === t.id ? 'active' : ''}" data-action="shop-tab" data-tab="${t.id}" aria-selected="${tab === t.id}"><span>${t.icon}</span>${t.label}</button>`).join('')}</div>
        <div class="shop-body">${body}</div>`;
      OC.Art.paint(root);
    },

    onShopClick(e) {
      const b = e.target.closest('[data-action]'); if (!b) return;
      const a = b.dataset.action;
      if (a === 'shop-tab') { this.shopTab = b.dataset.tab; OC.Audio.click(); this.renderShop(); }
      else if (a === 'buy-rod') this.buyRod(b.dataset.id);
      else if (a === 'buy-bait') this.buyBait(b.dataset.id, Number(b.dataset.qty) || 1);
      else if (a === 'select-bait') { this.selectBait(b.dataset.id); this.renderShop(); }
      else if (a === 'buy-boat') this.buyBoat(b.dataset.id);
      else if (a === 'sell-fish') this.sellFish(b.dataset.uid);
      else if (a === 'sell-all') this.sellAllFish();
      else if (a === 'goto') { OC.Audio.nav(); this.setView(b.dataset.view); }
    },

    buyRod(id) {
      const s = OC.State.state, r = OC.State.rodById(id); if (!r) return;
      if (s.rods[id]) { s.rod = id; OC.Audio.click(); OC.State.save(); this.toast(`${r.name} équipée !`, 'info', '🎣'); this.afterEquip(); return; }
      if (!OC.State.spend(r.price)) { OC.Audio.error(); this.toast('Pas assez de pièces pour cette canne.', 'warn', '🪙'); return; }
      s.rods[id] = true; s.rod = id;
      OC.State.save(); OC.Audio.buy();
      this.toast(`${r.name} achetée et équipée ! Puissance ×${OC.State.fmtNum(r.power)}`, 'success', '🎣');
      this.coinPop(); this.afterEquip();
    },

    buyBait(id, qty) {
      const s = OC.State.state, b = OC.State.baitById(id); if (!b || b.id === 'pain') return;
      const cost = b.price * qty;
      if (!OC.State.spend(cost)) { OC.Audio.error(); this.toast('Pas assez de pièces pour cet appât.', 'warn', '🪙'); return; }
      s.baits[id] = OC.State.baitStock(id) + qty;
      OC.State.save(); OC.Audio.buy();
      this.toast(`+${qty} ${b.name}${qty > 1 ? 's' : ''} !`, 'success', b.emoji);
      this.coinPop();
      this.updateHUD(); this.renderShop(); this.updateFishingSide();
    },

    buyBoat(id) {
      const s = OC.State.state, b = OC.State.boatById(id); if (!b) return;
      if (!s.boats[id]) {
        if (!OC.State.spend(b.price)) { OC.Audio.error(); this.toast('Pas assez de pièces pour ce bateau.', 'warn', '🪙'); return; }
        s.boats[id] = true;
        OC.State.save(); OC.Audio.buy(); this.coinPop();
        this.toast(`${b.name} acheté ! Réservoir : ${b.tank} L.`, 'success', b.emoji);
      } else {
        OC.Audio.click();
        this.toast(`${b.name} sélectionné.`, 'info', b.emoji);
      }
      s.boat = id;
      if (s.fuel > b.tank) { const lost = s.fuel - b.tank; s.fuel = b.tank; this.toast(`Réservoir plus petit : ${OC.State.fmtNum(lost)} L retirés.`, 'info', '⛽'); }
      OC.State.save();
      this.afterEquip();
    },

    afterEquip() {
      this.updateHUD();
      if (this.currentView === 'boutique') this.renderShop();
      else this.renderView(this.currentView);
      this.updateFishingSide();
      this.updateFishingUI();
    },

    sellFish(uid) {
      const s = OC.State.state;
      const i = s.cooler.findIndex(f => f.uid === uid); if (i < 0) return;
      const f = s.cooler.splice(i, 1)[0];
      const gain = OC.State.earn(f.value);
      OC.State.save(); OC.Audio.coin();
      this.toast(`${f.name} vendu : +${OC.State.fmt(gain)}`, 'success', '💰');
      this.coinPop();
      this.updateHUD(); this.renderShop();
    },

    sellAllFish() {
      const s = OC.State.state; if (!s.cooler.length) return;
      const total = s.cooler.reduce((a, f) => a + f.value, 0);
      const count = s.cooler.length;
      s.cooler = [];
      OC.State.earn(total);
      OC.State.save(); OC.Audio.coin();
      this.toast(`${count} poisson${count > 1 ? 's' : ''} vendu${count > 1 ? 's' : ''} : +${OC.State.fmt(total)} !`, 'success', '💰');
      this.coinPop();
      this.updateHUD(); this.renderShop();
    },

    /* ============================================================
       VUE CASINO — La Roulette des Poissons
       ============================================================ */
    _resetCasinoSelection() {
      const c = this._casino;
      if (!c.spinning) { c.fishUid = null; c.color = null; c.result = null; c.bet = null; }
    },

    buildWheelSvg(rotation) {
      const R = 136, C = 150, pockets = D.ROULETTE.pockets, cols = D.ROULETTE.colors;
      const polar = (deg, rad) => { const a = deg * Math.PI / 180; return [C + Math.sin(a) * rad, C - Math.cos(a) * rad]; };
      let paths = '', labels = '';
      for (let i = 0; i < pockets.length; i++) {
        const a0 = i * 24, a1 = a0 + 24, p0 = polar(a0, R), p1 = polar(a1, R), mid = a0 + 12, lp = polar(mid, 102);
        const p = pockets[i];
        paths += `<path d="M ${C} ${C} L ${p0[0].toFixed(2)} ${p0[1].toFixed(2)} A ${R} ${R} 0 0 1 ${p1[0].toFixed(2)} ${p1[1].toFixed(2)} Z" fill="${cols[p]}" stroke="#fff8e7" stroke-width="1.8"/>`;
        labels += `<text x="${lp[0].toFixed(1)}" y="${(lp[1] + 5).toFixed(1)}" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-size="17" font-weight="700" fill="#ffffff" opacity=".95">${p}</text>`;
        const dp = polar(mid, 125);
        paths += `<circle cx="${dp[0].toFixed(1)}" cy="${dp[1].toFixed(1)}" r="2.4" fill="rgba(255,255,255,.85)"/>`;
      }
      return `<div class="wheel" id="rouletteWheel" style="transform: rotate(${rotation}deg); transition: none;">
        <svg viewBox="0 0 300 300" role="img" aria-label="Roulette des poissons : 15 cases rouge, noire et verte">
          <circle cx="150" cy="150" r="146" fill="#ffcf5c"/>
          <circle cx="150" cy="150" r="142" fill="#fff6dc"/>
          ${paths}
          ${labels}
          <circle cx="150" cy="150" r="64" fill="#fff8e8" stroke="#ffcf5c" stroke-width="6"/>
        </svg>
      </div>`;
    },

    renderCasino() {
      const root = $('#casinoContent'); if (!root) return;
      const s = OC.State.state, c = this._casino, cap = OC.State.coolerCapacity();
      if (c.fishUid && !s.cooler.some(f => f.uid === c.fishUid)) c.fishUid = null;
      const fish = s.cooler.find(f => f.uid === c.fishUid) || null;
      const color = c.color;
      const mult = color ? D.ROULETTE.multipliers[color] : 0;
      const fishCards = s.cooler.map(f => {
        const r = OC.RARITY[f.rarity] || OC.RARITY.common;
        const sel = f.uid === c.fishUid;
        return `<button type="button" class="bet-fish ${sel ? 'selected' : ''}" data-action="bet-fish" data-uid="${f.uid}" ${c.spinning ? 'disabled' : ''} aria-pressed="${sel}">
          <span class="bet-art"><canvas data-fish="${f.fishId}" data-w="82" data-h="58" style="width:82px;height:58px"></canvas></span>
          <span class="bet-main"><strong>${esc(f.name)}${f.feculent ? ' 🍞' : ''}</strong><small><span class="rarity-dot" style="background:${r.color}"></span>${r.label} · ${OC.State.fmtKg(f.kg)}</small></span>
          <b class="bet-value">${OC.State.fmt(f.value)}</b>
        </button>`;
      }).join('');
      const colorBtns = ['R', 'N', 'V'].map(k => {
        const disabled = c.spinning ? 'disabled' : '';
        const sel = color === k;
        return `<button type="button" class="bet-color bet-${k} ${sel ? 'selected' : ''}" data-action="bet-color" data-color="${k}" ${disabled} aria-pressed="${sel}">
          <span class="bet-color-dot"></span><span class="bet-color-name">${D.ROULETTE.names[k]}</span><b>×${D.ROULETTE.multipliers[k]}</b>
        </button>`;
      }).join('');
      const canSpin = !!(fish && color) && !c.spinning;
      let potential = '<span class="muted">Choisis un poisson dans ta poissonnière et une couleur.</span>';
      if (fish && color) potential = `Gain potentiel : <b>${OC.State.fmt(Math.round(fish.value * mult))}</b> <small>(${OC.State.fmt(fish.value)} × ${mult})</small>`;
      else if (fish && !color) potential = `<b>${esc(fish.name)}</b> est prêt : choisis Rouge, Noir ou Vert !`;
      else if (!fish && color) potential = `Couleur <b>${D.ROULETTE.names[color]}</b> choisie : prends un poisson dans ta poissonnière.`;
      let resultHtml = '';
      if (c.result) {
        const r = c.result;
        if (r.type === 'win') {
          const jackpot = r.pocket === 'V';
          resultHtml = `<div class="roulette-result win ${jackpot ? 'jackpot' : ''}">
            <strong>${jackpot ? '🎉 JACKPOT VERT ! ×8' : `🎉 ${D.ROULETTE.names[r.pocket]} GAGNANT !`}</strong>
            <span>${esc(r.fishName)} (${OC.State.fmt(r.fishValue)}) × ${r.mult} = <b>+${OC.State.fmt(r.payout)}</b></span>
          </div>`;
        } else {
          resultHtml = `<div class="roulette-result lose">
            <strong>😅 ${D.ROULETTE.names[r.pocket]}… perdu !</strong>
            <span>Ton poisson ${esc(r.fishName)} (${OC.State.fmt(r.fishValue)}) n’a pas misé sur la bonne couleur. Retente ta chance !</span>
          </div>`;
        }
      } else if (c.spinning) {
        resultHtml = `<div class="roulette-result spinning"><strong>🎲 Rien ne va plus…</strong><span>La roulette tourne pour <b>${esc(c.bet ? c.bet.fishName : 'ton poisson')}</b> sur ${c.bet ? D.ROULETTE.names[c.bet.color] : ''} !</span></div>`;
      }
      root.innerHTML = `
        <div class="page-head">
          <div><span class="eyebrow">CASINO DES MARÉES</span><h2>La Roulette des Poissons</h2><p>Mise un poisson de ta poissonnière sur une couleur. Rouge ou Noir = ×2. Vert, la case rare = ×8 !</p></div>
          <div class="page-head-badge money"><span>🪙</span><div><strong>${OC.State.fmt(s.money)}</strong><small>Pièces disponibles</small></div></div>
        </div>
        <div class="casino-layout">
          <div class="panel roulette-panel">
            <div class="wheel-ring">
              <div class="wheel-pointer" aria-hidden="true"><span>▼</span></div>
              ${this.buildWheelSvg(c.rotation)}
              <div class="wheel-hub"><span>🎰</span></div>
            </div>
            <div id="rouletteResult">${resultHtml}</div>
            <div class="color-bets">${colorBtns}</div>
            <button type="button" class="btn btn-primary btn-lg btn-block spin-btn" data-action="spin" ${canSpin ? '' : 'disabled'}>${c.spinning ? 'La roulette tourne…' : '🎲 Lancer la roulette'}</button>
            <div class="potential-box" id="potentialBox">${potential}</div>
            <p class="roulette-hint">15 cases : 7 rouges, 7 noires, 1 verte. Une mauvaise couleur = poisson perdu. Les poissons féculents 🍞 valent déjà 3 fois plus cher !</p>
          </div>
          <div class="panel bet-panel">
            <div class="panel-head"><h3>Ta poissonnière</h3><span class="count-badge ${s.cooler.length >= cap ? 'full' : ''}">${s.cooler.length}/${cap}</span></div>
            ${s.cooler.length
              ? `<p class="muted small">Choisis le poisson à miser :</p><div class="bet-fish-list">${fishCards}</div>`
              : `<div class="empty-state small"><div class="empty-ico">🧊</div><h3>Aucun poisson à parier</h3><p>Pêche un poisson, puis choisis « Garder pour le casino » pour le parier ici.</p><div class="empty-actions"><button type="button" class="btn btn-primary" data-action="goto" data-view="peche">🎣 Aller pêcher</button></div></div>`}
            <div class="casino-tip"><b>💡 Astuce :</b> les poissons rares et féculents rapportent beaucoup plus quand ils gagnent. Le Vert est rare (1 chance sur 15) mais paie ×8 !</div>
          </div>
        </div>`;
      OC.Art.paint(root);
    },

    onCasinoClick(e) {
      const b = e.target.closest('[data-action]'); if (!b) return;
      const a = b.dataset.action, c = this._casino;
      if (a === 'bet-fish') {
        if (c.spinning) return;
        c.fishUid = b.dataset.uid; OC.Audio.click(); this.renderCasino();
      } else if (a === 'bet-color') {
        if (c.spinning) return;
        c.color = b.dataset.color; OC.Audio.click(); this.renderCasino();
      } else if (a === 'spin') {
        this.spinRoulette();
      } else if (a === 'goto') {
        OC.Audio.nav(); this.setView(b.dataset.view);
      }
    },

    spinRoulette() {
      const c = this._casino, s = OC.State.state;
      if (c.spinning) return;
      const fish = s.cooler.find(f => f.uid === c.fishUid);
      if (!fish || !c.color) { OC.Audio.error(); this.toast('Choisis un poisson et une couleur avant de lancer la roulette !', 'warn', '🎰'); return; }
      const wheel = document.getElementById('rouletteWheel');
      if (!wheel) return;
      const pockets = D.ROULETTE.pockets;
      const idx = Math.floor(Math.random() * pockets.length);
      const pocket = pockets[idx];
      const jitter = (Math.random() - 0.5) * 10;
      const curMod = ((c.rotation % 360) + 360) % 360;
      const targetMod = ((-(idx * 24 + 12) + jitter) % 360 + 360) % 360;
      let delta = targetMod - curMod; if (delta < 0) delta += 360;
      c.rotation += 360 * 6 + delta;
      c.spinning = true;
      c.result = null;
      c.bet = { fishUid: fish.uid, fishName: fish.name, fishValue: fish.value, color: c.color, idx, pocket };
      // Mise à jour directe du DOM pour lancer la transition CSS
      void wheel.offsetWidth;
      wheel.style.transition = 'transform 4.25s cubic-bezier(0.12, 0.72, 0.12, 1)';
      wheel.style.transform = `rotate(${c.rotation}deg)`;
      const spinBtn = this.modalRoot ? document.querySelector('.spin-btn') : null;
      if (spinBtn) { spinBtn.disabled = true; spinBtn.textContent = 'La roulette tourne…'; }
      $$('.bet-color, .bet-fish').forEach(b => { b.disabled = true; });
      const resEl = document.getElementById('rouletteResult');
      if (resEl) resEl.innerHTML = `<div class="roulette-result spinning"><strong>🎲 Rien ne va plus…</strong><span>La roulette tourne pour <b>${esc(fish.name)}</b> sur ${D.ROULETTE.names[c.color]} !</span></div>`;
      OC.Audio.click();
      // Petits tics qui ralentissent
      let delay = 60;
      const tick = () => {
        if (!c.spinning) return;
        OC.Audio.tick();
        delay = Math.min(240, delay * 1.055);
        c.tickTimer = setTimeout(tick, delay);
      };
      c.tickTimer = setTimeout(tick, delay);
      c.spinTimer = setTimeout(() => this.resolveRoulette(), 4350);
    },

    resolveRoulette() {
      const c = this._casino, s = OC.State.state;
      if (!c.spinning || !c.bet) return;
      clearTimeout(c.spinTimer); clearTimeout(c.tickTimer);
      c.spinning = false;
      const bet = c.bet, pocket = bet.pocket;
      const fishIdx = s.cooler.findIndex(f => f.uid === bet.fishUid);
      const fish = fishIdx >= 0 ? s.cooler.splice(fishIdx, 1)[0] : { name: bet.fishName, value: bet.fishValue, fishId: 'inconnu', rarity: 'common' };
      if (pocket === bet.color) {
        const mult = D.ROULETTE.multipliers[bet.color];
        const payout = Math.round(fish.value * mult);
        OC.State.earn(payout);
        s.stats.casinoWins++;
        c.result = { type: 'win', pocket, bet: bet.color, fishName: fish.name, fishValue: fish.value, payout, mult };
        OC.Audio.rouletteWin(mult);
        if (pocket === 'V' || payout >= 400) this.confetti({ count: pocket === 'V' ? 160 : 90, colors: pocket === 'V' ? ['#2fd08f', '#ffd76a', '#ffffff', '#6fe6ff'] : ['#ffd76a', '#ff6b57', '#6fe6ff', '#ffffff'] });
        this.toast(`${D.ROULETTE.names[pocket]} gagnant ! +${OC.State.fmt(payout)}`, 'success', '🎉');
        this.coinPop();
      } else {
        s.stats.casinoLosses++;
        c.result = { type: 'lose', pocket, bet: bet.color, fishName: fish.name, fishValue: fish.value };
        OC.Audio.rouletteLose();
        this.toast(`La roulette s’arrête sur ${D.ROULETTE.names[pocket]}. Pas de chance !`, 'warn', '🎰');
      }
      c.fishUid = null; c.color = null; c.bet = null;
      OC.State.save();
      this.updateHUD();
      if (this.currentView === 'casino') this.renderCasino();
    },

    cancelCasinoSpin() {
      const c = this._casino;
      if (c.spinTimer) clearTimeout(c.spinTimer);
      if (c.tickTimer) clearTimeout(c.tickTimer);
      c.spinTimer = null; c.tickTimer = null; c.spinning = false; c.bet = null;
    },

    /* ============================================================
       VUE MAISON
       ============================================================ */
    renderHome() {
      const root = $('#homeContent'); if (!root) return;
      const s = OC.State.state, house = OC.State.house();
      const max = OC.State.maxVitals();
      const isl = OC.State.island();
      const disc = D.FISH.filter(f => s.discovered[f.id]).length;
      const bossesDone = Object.values(D.BOSSES).filter(b => s.defeated[b.id]).length;
      const cheapestFish = s.cooler.length ? s.cooler.reduce((a, f) => (f.value < a.value ? f : a), s.cooler[0]) : null;
      const vitalBig = [
        { k: 'sante', label: 'Santé', icon: '❤️', cls: 'sante', hint: 'Si elle tombe à zéro, tu t’évanouis.' },
        { k: 'vie', label: 'Vie', icon: '⚡', cls: 'vie', hint: 'Chaque lancer, combat de boss et voyage en utilise.' },
        { k: 'faim', label: 'Nourriture', icon: '🍄‍🟫', cls: 'faim', hint: 'Si elle tombe à zéro, la santé baisse.' }
      ].map(v => {
        const pct = OC.State.pct(s.vitals[v.k], max[v.k]);
        return `<div class="vital-big ${v.cls} ${pct < 25 ? 'low' : ''}">
          <div class="vital-big-head"><span class="vital-big-ico">${v.icon}</span><div><strong>${v.label}</strong><small>${v.hint}</small></div><b>${Math.round(s.vitals[v.k])} / ${max[v.k]}</b></div>
          <div class="vital-bar big"><span style="width:${pct}%"></span></div>
        </div>`;
      }).join('');

      const meals = D.MEALS.map(m => {
        const price = OC.State.mealPrice(m);
        let available = true, why = '', detail = '';
        if (m.id === 'poisson') {
          if (!cheapestFish) { available = false; why = 'Aucun poisson dans la poissonnière'; }
          else detail = `Utilise : ${cheapestFish.name} (${OC.State.fmt(cheapestFish.value)})`;
        } else {
          if (s.money < price) { available = false; why = `Il manque ${OC.State.fmt(price - s.money)}`; }
          detail = `Prix : ${OC.State.fmt(price)}${house.mealDiscount > 0 ? ` <small>(−${Math.round(house.mealDiscount * 100)} %)</small>` : ''}`;
        }
        const full = m.id === 'champis' ? (s.vitals.faim >= max.faim - 1 && s.vitals.vie >= max.vie - 1) : (s.vitals.faim >= max.faim - 1 && s.vitals.vie >= max.vie - 1 && s.vitals.sante >= max.sante - 1);
        if (available && full) { available = false; why = 'Barres déjà pleines'; }
        return `<div class="meal-card ${available ? '' : 'is-off'}">
          <span class="meal-emoji">${m.emoji}</span>
          <div class="meal-main"><strong>${esc(m.name)}</strong><p>${esc(m.desc)}</p><div class="meal-bonus"><span>🍄‍🟫 +${m.faim}</span><span>⚡ +${m.vie}</span>${m.sante ? `<span>❤️ +${m.sante}</span>` : ''}</div><small class="meal-detail">${detail || ''}</small></div>
          <button type="button" class="btn ${m.id === 'poisson' ? 'btn-soft' : 'btn-primary'} btn-sm" data-action="eat" data-meal="${m.id}" ${available ? '' : 'disabled'}>${m.id === 'poisson' ? 'Cuisiner' : `Manger · ${OC.State.fmt(price)}`}</button>
        </div>`;
      }).join('');

      const houseCards = D.HOUSES.map(h => {
        const owned = !!s.houses[h.id], active = s.house === h.id, can = s.money >= h.price;
        const btn = active ? `<button type="button" class="btn btn-soft btn-block" disabled>Tu habites ici ✓</button>`
          : owned ? `<button type="button" class="btn btn-primary btn-block" data-action="buy-house" data-id="${h.id}">Habiter ici</button>`
          : can ? `<button type="button" class="btn btn-primary btn-block" data-action="buy-house" data-id="${h.id}">Acheter · ${OC.State.fmt(h.price)}</button>`
          : `<button type="button" class="btn btn-locked btn-block" disabled>Il manque ${OC.State.fmt(h.price - s.money)}</button>`;
        return `<div class="item-card house-card ${active ? 'active' : ''} ${owned ? 'owned' : ''}">
          <div class="house-art" style="background:linear-gradient(135deg, ${h.paint}3d, ${h.paint}12 60%, #fff8e8);border-color:${h.paint}66">
            <span class="house-emoji">${h.emoji}</span>
            ${active ? '<span class="owned-badge">Habitation actuelle</span>' : owned ? '<span class="owned-badge soft">Possédée</span>' : (h.price === 0 ? '<span class="owned-badge soft">Offerte</span>' : '')}
            <span class="house-number">${'★'.repeat(Math.min(5, D.HOUSES.indexOf(h) + 1))}</span>
          </div>
          <div class="house-body">
            <div class="item-head"><strong>${esc(h.name)}</strong>${owned ? '' : `<span class="price-tag">${OC.State.fmt(h.price)}</span>`}</div>
            <p class="item-desc">${esc(h.desc)}</p>
            <div class="perk-row">
              <span class="perk">🧊 ${h.cooler} places</span>
              <span class="perk">📈 +${Math.round(h.valueBonus * 100)} % valeur</span>
              <span class="perk">❤️ ${h.max.sante} / ⚡ ${h.max.vie} / 🍄‍🟫 ${h.max.faim}</span>
              ${h.mealDiscount > 0 ? `<span class="perk">🍲 Repas −${Math.round(h.mealDiscount * 100)} %</span>` : ''}
              ${h.feculentBonus > 0 ? `<span class="perk gold">🍞 +${Math.round(h.feculentBonus * 100)} % féculent</span>` : ''}
            </div>
            ${btn}
          </div>
        </div>`;
      }).join('');

      const collection = D.ISLANDS.map(isl2 => {
        const fishList = D.FISH.filter(f => f.island === isl2.id);
        const boss = OC.State.bossForIsland(isl2.id);
        return `<div class="coll-island">
          <div class="coll-island-head"><span>${ISLAND_ART[isl2.id].emoji} ${esc(isl2.name)}</span><small>${fishList.filter(f => s.discovered[f.id]).length}/${fishList.length}${s.defeated[boss.id] ? ' · 🏆 Boss vaincu' : ''}</small></div>
          <div class="coll-fish-row">
            ${fishList.map(f => {
              const known = !!s.discovered[f.id];
              const rec = s.records[f.id];
              return `<div class="coll-fish ${known ? '' : 'locked'}" title="${known ? esc(f.name) + (rec ? ' — record ' + OC.State.fmtKg(rec.kg) : '') : '???À découvrir'}">
                <canvas data-fish="${f.id}" data-w="70" data-h="50" style="width:70px;height:50px"></canvas>
                <span>${known ? esc(f.name) : '???'}</span>
              </div>`;
            }).join('')}
            <div class="coll-fish boss ${s.defeated[boss.id] ? '' : 'locked'}" title="${s.defeated[boss.id] ? esc(boss.name) : 'Boss à vaincre'}">
              <canvas data-boss="${boss.id}" data-w="70" data-h="50" style="width:70px;height:50px"></canvas>
              <span>${s.defeated[boss.id] ? '👑 ' + esc(boss.name) : '👑 ???'}</span>
            </div>
          </div>
        </div>`;
      }).join('');

      root.innerHTML = `
        <div class="page-head">
          <div><span class="eyebrow">MAISON & REPOS</span><h2>Ton coin de paradis</h2><p>Restaure tes barres, cuisine un petit plat et choisis la maison de tes rêves. Une maison est offerte au départ !</p></div>
          <div class="page-head-badge"><span>🗓️</span><div><strong>Jour ${s.day}</strong><small>${isl.id === 'aube' ? 'Tu es à la maison' : 'Tu es sur ' + esc(isl.name)}</small></div></div>
        </div>
        <div class="home-layout">
          <div class="home-main">
            <div class="panel home-hero" style="--hp:${house.paint}">
              <div class="home-hero-top">
                <div class="home-hero-title"><span class="eyebrow">HABITATION ACTUELLE</span><h3>${house.emoji} ${esc(house.name)}</h3><p>${esc(house.desc)}</p></div>
                <div class="home-illustration"><span class="home-sun"></span><span class="home-sea"></span><span class="home-house-emoji">${house.emoji}</span></div>
              </div>
              <div class="vitals-big">${vitalBig}</div>
              <div class="home-rest-row">
                <button type="button" class="btn btn-primary btn-lg" data-action="sleep">🛏️ Dormir jusqu’à demain <small>${isl.id === 'aube' ? 'Tout recharger' : 'Retour à l’Île de l’Aube'} · Jour ${s.day + 1}</small></button>
                <a class="rest-tip" href="#" data-action="scroll-meals">🍄‍🟫 Un petit creux ? Les repas sont juste en dessous.</a>
              </div>
            </div>
            <div class="panel meals-panel" id="mealsPanel">
              <div class="panel-head"><h3>🍄‍🟫 Cuisine & repas</h3><span class="muted small">${house.mealDiscount > 0 ? `Repas −${Math.round(house.mealDiscount * 100)} % grâce à ${esc(house.name)}` : 'Manger ne fait pas avancer le jour'}</span></div>
              <div class="meal-list">${meals}</div>
            </div>
            <div class="panel collection-panel">
              <div class="panel-head"><h3>📖 Mon carnet de pêche</h3><span class="count-badge">${disc}/20 espèces · ${bossesDone}/5 boss</span></div>
              <div class="coll-grid">${collection}</div>
              <div class="stats-row">
                <span>🎣 <b>${s.stats.casts}</b> lancers</span><span>🐟 <b>${s.stats.catches}</b> prises</span><span>💦 <b>${s.stats.escapes}</b> échappés</span><span>🏆 <b>${s.stats.bosses}</b> boss vaincus</span><span>⚖️ Record : <b>${OC.State.fmtKg(s.stats.biggestKg)}</b></span><span>💰 Total gagné : <b>${OC.State.fmt(s.stats.earned)}</b></span>
              </div>
            </div>
          </div>
          <div class="home-side">
            <div class="panel-head houses-head"><h3>🏘️ Choisis ta maison</h3><span class="muted small">5 maisons · 1 offerte</span></div>
            <div class="house-grid">${houseCards}</div>
          </div>
        </div>`;
      OC.Art.paint(root);
    },

    onHomeClick(e) {
      const b = e.target.closest('[data-action]'); if (!b) return;
      const a = b.dataset.action;
      if (a === 'sleep') { e.preventDefault(); this.doSleep(); }
      else if (a === 'eat') this.doEat(b.dataset.meal);
      else if (a === 'buy-house') this.buyHouse(b.dataset.id);
      else if (a === 'goto') { OC.Audio.nav(); if (b.dataset.tab) this.shopTab = b.dataset.tab; this.setView(b.dataset.view); }
      else if (a === 'scroll-meals') { e.preventDefault(); const el = $('#mealsPanel'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    },

    doSleep() {
      if (this.isBusy()) { this.toast(this.isBusy(), 'warn', '⏳'); return; }
      const res = OC.State.sleep();
      OC.State.save();
      OC.Scene.islandId = null;
      OC.Audio.sleep();
      this.toast(`Jour ${res.day} — Bien reposé${res.wasAway ? ' et de retour à la maison' : ''} ! Barres rechargées.`, 'success', '☀️');
      this.updateAll();
    },

    doEat(mealId) {
      const res = OC.State.eat(mealId);
      if (!res.ok) { OC.Audio.error(); this.toast(res.msg, 'warn', '🍽️'); return; }
      OC.State.save();
      OC.Audio.eat();
      this.toast(res.msg, 'success', '😋');
      this.updateAll();
    },

    buyHouse(id) {
      const s = OC.State.state, h = OC.State.houseById(id); if (!h) return;
      if (!s.houses[id]) {
        if (!OC.State.spend(h.price)) { OC.Audio.error(); this.toast('Pas assez de pièces pour cette maison.', 'warn', '🪙'); return; }
        s.houses[id] = true;
        OC.State.setHouse(id);
        OC.State.save(); OC.Audio.buy(); this.coinPop();
        this.toast(`Bienvenue dans ta nouvelle maison : ${h.name} !`, 'success', h.emoji);
      } else {
        OC.State.setHouse(id);
        OC.State.save(); OC.Audio.click();
        this.toast(`Tu habites maintenant : ${h.name}.`, 'info', h.emoji);
      }
      this.updateAll();
    },

    /* ============================================================
       VUE GARAGE
       ============================================================ */
    renderGarage() {
      const root = $('#garageContent'); if (!root) return;
      const s = OC.State.state, car = OC.State.car(), house = OC.State.house(), boat = OC.State.boat();
      const cars = D.CARS.map(c => {
        const owned = !!s.cars[c.id], active = s.car === c.id, can = s.money >= c.price;
        const btn = active ? `<button type="button" class="btn btn-soft btn-block" disabled>C’est ta voiture ✓</button>`
          : owned ? `<button type="button" class="btn btn-primary btn-block" data-action="buy-car" data-id="${c.id}">Conduire</button>`
          : can ? `<button type="button" class="btn btn-primary btn-block" data-action="buy-car" data-id="${c.id}">Acheter · ${OC.State.fmt(c.price)}</button>`
          : `<button type="button" class="btn btn-locked btn-block" disabled>Il manque ${OC.State.fmt(c.price - s.money)}</button>`;
        return `<div class="item-card car-card ${active ? 'active' : ''} ${owned ? 'owned' : ''}">
          <div class="car-art" style="background:linear-gradient(135deg, ${c.paint}40, ${c.paint}10 65%, #fff8e8);border-color:${c.paint}66">
            <span class="car-emoji">${c.emoji}</span>
            ${active ? '<span class="owned-badge">Voiture actuelle</span>' : owned ? '<span class="owned-badge soft">Possédée</span>' : (c.price === 0 ? '<span class="owned-badge soft">Offerte</span>' : '')}
            <span class="car-road"></span>
          </div>
          <div class="house-body">
            <div class="item-head"><strong>${esc(c.name)}</strong>${owned ? '' : `<span class="price-tag">${OC.State.fmt(c.price)}</span>`}</div>
            <p class="item-desc">${esc(c.desc)}</p>
            <div class="perk-row">
              ${c.valueBonus > 0 ? `<span class="perk">📈 +${Math.round(c.valueBonus * 100)} % valeur des poissons</span>` : ''}
              ${c.fuelDiscount > 0 ? `<span class="perk">⛽ −${Math.round(c.fuelDiscount * 100)} % prix du carburant</span>` : ''}
              ${c.feculentBonus > 0 ? `<span class="perk gold">🍞 +${Math.round(c.feculentBonus * 100)} % chance de féculent</span>` : ''}
              ${(c.valueBonus + c.fuelDiscount + c.feculentBonus) === 0 ? '<span class="perk muted">Aucun bonus : juste pour le style 😎</span>' : ''}
            </div>
            ${btn}
          </div>
        </div>`;
      }).join('');
      const totalBonus = Math.round((OC.State.valueMultiplier() - 1) * 100);
      root.innerHTML = `
        <div class="page-head">
          <div><span class="eyebrow">GARAGE</span><h2>Mes voitures</h2><p>Une voiture est offerte au départ. Les autres t’apportent des bonus : plus de valeur sur tes poissons, carburant moins cher et plus de chances de poissons féculents !</p></div>
          <div class="page-head-badge money"><span>🪙</span><div><strong>${OC.State.fmt(s.money)}</strong><small>Pièces disponibles</small></div></div>
        </div>
        <div class="panel garage-hero" style="--cp:${car.paint}">
          <div class="garage-scene">
            <span class="garage-sun"></span><span class="garage-road"></span>
            <span class="garage-car">${car.emoji}</span>
          </div>
          <div class="garage-info">
            <span class="eyebrow">VOITURE ACTUELLE</span>
            <h3>${esc(car.name)}</h3>
            <p>${esc(car.desc)}</p>
            <div class="perk-row">
              <span class="perk ${car.fuelDiscount > 0 ? 'ok' : 'muted'}">⛽ Carburant : ${OC.State.fmtPricePerLiter(OC.State.fuelPrice())}${car.fuelDiscount > 0 ? ` (−${Math.round(car.fuelDiscount * 100)} %)` : ''}</span>
              <span class="perk ${car.valueBonus > 0 ? 'ok' : 'muted'}">📈 Valeur des poissons : +${Math.round(car.valueBonus * 100)} %</span>
              <span class="perk ${car.feculentBonus > 0 ? 'gold' : 'muted'}">🍞 Chance de féculent : +${Math.round(car.feculentBonus * 100)} %</span>
            </div>
            <div class="bonus-summary">
              <strong>Bonus totaux actuels</strong>
              <span>📈 +${totalBonus} % valeur poissons <small>(voiture + maison + bateau)</small></span>
              <span>🚤 ${boat.emoji} ${esc(boat.name)} · 🏡 ${house.emoji} ${esc(house.name)}</span>
            </div>
          </div>
        </div>
        <div class="car-grid">${cars}</div>`;
      OC.Art.paint(root);
    },

    onGarageClick(e) {
      const b = e.target.closest('[data-action]'); if (!b) return;
      if (b.dataset.action === 'buy-car') this.buyCar(b.dataset.id);
    },

    buyCar(id) {
      const s = OC.State.state, c = OC.State.carById(id); if (!c) return;
      if (!s.cars[id]) {
        if (!OC.State.spend(c.price)) { OC.Audio.error(); this.toast('Pas assez de pièces pour cette voiture.', 'warn', '🪙'); return; }
        s.cars[id] = true;
        OC.State.save(); OC.Audio.buy(); this.coinPop();
        this.toast(`${c.name} achetée ! Elle est maintenant ta voiture.`, 'success', c.emoji);
      } else {
        OC.Audio.click();
        this.toast(`Tu conduis maintenant : ${c.name}.`, 'info', c.emoji);
      }
      s.car = id;
      OC.State.save();
      this.updateAll();
    }
  };

  function recRodIdx(boss) { return boss.recommendedRod || 0; }
  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  OC.UI = UI;
})();
