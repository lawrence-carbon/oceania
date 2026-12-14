/* ============================================================
   OCÉANIA — Scène de pêche animée (Canvas 2D)
   Ciel, île, mer, poissons, bateau, pêcheur, canne, ligne, bulles…
   ============================================================ */
(function () {
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  function makeRng(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }
  function rgba(hex, a) {
    if (!hex) return `rgba(255,255,255,${a})`;
    if (hex.startsWith('rgb')) return hex;
    let h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
  }
  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  const Scene = {
    canvas: null, ctx: null, W: 0, H: 0, dpr: 1,
    time: 0, ready: false, active: false,
    islandId: null, theme: null,
    clouds: [], stars: [], fogStars: [], sparkles: [], ambient: [], decor: [],
    particles: [], floaters: [], rings: [],
    shake: 0, prevPhase: 'idle', prevIsland: null,
    castFrom: null, castTo: null, catchOrigin: null, escapePos: null, lastBob: null,
    rod: null, bob: null, home: null,
    shootTimer: 4, shoot: null,
    reducedMotion: false,
    OUT: '#0d2b45',

    init(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const rnd = makeRng(4242);
      for (let i = 0; i < 8; i++) {
        this.clouds.push({ x: rnd(), y: 0.08 + rnd() * 0.46, s: 0.65 + rnd() * 0.9, v: 0.003 + rnd() * 0.005, seed: Math.floor(rnd() * 1000) });
      }
      for (let i = 0; i < 120; i++) {
        this.stars.push({ x: rnd(), y: rnd() * 0.87, r: 0.6 + rnd() * 1.8, ph: rnd() * TAU, sp: 0.6 + rnd() * 1.8 });
      }
      for (let i = 0; i < 70; i++) {
        this.sparkles.push({ x: rnd(), y: 0.05 + rnd() * 0.9, ph: rnd() * TAU, sp: 0.7 + rnd() * 2.2, s: 0.5 + rnd() * 1.1 });
      }
      if (window.ResizeObserver) {
        this._ro = new ResizeObserver(() => this.resize());
        this._ro.observe(canvas.parentElement || canvas);
      }
      window.addEventListener('resize', () => this.resize());
      this.resize(true);
    },

    resize(force) {
      if (!this.canvas) return;
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return;
      const W = Math.round(rect.width), H = Math.round(rect.height);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (!force && W === this.W && H === this.H && dpr === this.dpr) return;
      this.W = W; this.H = H; this.dpr = dpr;
      this.canvas.width = Math.round(W * dpr);
      this.canvas.height = Math.round(H * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ready = true;
    },

    setActive(v) {
      this.active = v;
      if (v) {
        this.resize(true);
        this.setTheme(true);
      }
    },

    setTheme(force) {
      const isl = OC.State.island();
      if (!force && this.islandId === isl.id) return;
      if (this.islandId !== isl.id) {
        this.sceneTime = 0;
        this.particles.length = 0; this.floaters.length = 0; this.rings.length = 0;
        this.shoot = null; this.shootTimer = 3 + Math.random() * 4;
      }
      this.islandId = isl.id;
      this.theme = isl.theme;
      this.buildAmbient();
    },

    buildAmbient() {
      const isl = OC.State.island();
      const rnd = makeRng(isl.id.split('').reduce((a, ch) => a + ch.charCodeAt(0) * 17, 7));
      const defs = OC.DATA.FISH.filter(f => f.island === isl.id);
      const n = 5;
      this.ambient = [];
      for (let i = 0; i < n; i++) {
        const def = defs[Math.floor(rnd() * defs.length)] || defs[0];
        const dir = rnd() > 0.45 ? 1 : -1;
        this.ambient.push({
          def, dir,
          x: rnd(), y: 0.16 + rnd() * 0.7,
          depth: rnd(), speed: (0.012 + rnd() * 0.022) * dir,
          size: 0.05 + rnd() * 0.05, phase: rnd() * TAU
        });
      }
    },

    /* ============================================================
       MISE À JOUR
       ============================================================ */
    frame(dt) {
      if (!this.ready) return;
      if (!this.active) return;
      dt = Math.min(0.05, dt || 0.016);
      this.time += dt;
      this.setTheme();
      this.update(dt);
      this.draw();
    },

    update(dt) {
      const F = OC.Fishing;
      const isl = OC.State.island();
      this.theme = isl.theme;
      this.home = this.homePos();
      this.rod = this.rodGeometry();
      // Transitions de phase
      if (F.phase !== this.prevPhase) {
        const prev = this.prevPhase, now = F.phase;
        if (now === 'casting') {
          this.castFrom = this.rod ? { x: this.rod.tip.x, y: this.rod.tip.y } : null;
          this.catchOrigin = null;
        }
        if (prev === 'casting' && (now === 'waiting' || now === 'bite')) {
          this.splash(this.home.x, this.home.y, 12, 1);
          this.addRing(this.home.x, this.home.y, 8, 60, 0.6, rgba('#ffffff', 0.55));
        }
        if (now === 'bite') {
          this.splash(this.home.x, this.home.y, 7, 0.8);
        }
        if (now === 'fighting') {
          this.splash(this.home.x, this.home.y, 16, 1.25);
          this.addRing(this.home.x, this.home.y, 10, 85, 0.65, rgba('#ffffff', 0.6));
          this.addShake(F.isBoss ? 10 : 4);
        }
        if (now === 'caught') {
          this.catchOrigin = this.lastBob ? { x: this.lastBob.x, y: this.lastBob.y } : { x: this.home.x, y: this.home.y };
          this.splash(this.catchOrigin.x, this.catchOrigin.y, 26, 1.5);
          this.addRing(this.catchOrigin.x, this.catchOrigin.y, 12, 120, 0.8, rgba('#ffffff', 0.7));
          this.sparkleBurst(this.catchOrigin.x, this.catchOrigin.y - 10, F.isBoss ? 24 : 14);
        }
        if (now === 'escaped') {
          const p = this.lastBob || this.home;
          this.escapePos = { x: p.x, y: p.y };
          this.splash(p.x, p.y, 16, 1.15);
          this.addRing(p.x, p.y, 10, 90, 0.7, rgba('#ffffff', 0.4));
        }
        if (now === 'bossIntro') {
          this.addShake(8);
          this.addRing(this.home.x, this.home.y, 12, 150, 1.1, rgba(this.theme.accent || '#ffffff', 0.6));
        }
        this.prevPhase = now;
      }

      // Secousse
      if (this.shake > 0.05) this.shake *= Math.pow(0.002, dt); else this.shake = 0;
      if (F.phase === 'fighting' && F.charge) {
        this.shake = Math.max(this.shake, this.reducedMotion ? 0 : (F.isBoss ? 4.5 : 2.5));
      }
      if (F.phase === 'bossIntro') this.shake = Math.max(this.shake, 2.5);

      // Nuages
      for (const c of this.clouds) {
        c.x += c.v * dt;
        if (c.x > 1.25) c.x = -0.3;
      }
      // Étoile filante
      const amb = this.theme.ambient;
      if (amb === 'stars' || amb === 'plankton') {
        this.shootTimer -= dt;
        if (this.shootTimer <= 0 && !this.shoot) {
          this.shoot = { x: 0.15 + Math.random() * 0.5, y: 0.05 + Math.random() * 0.22, t: 0, dur: 0.9, ang: -0.3 + Math.random() * 0.25 };
          this.shootTimer = 5 + Math.random() * 7;
        }
        if (this.shoot) {
          this.shoot.t += dt;
          if (this.shoot.t > this.shoot.dur) this.shoot = null;
        }
      }
      // Poisson ambiants
      for (const f of this.ambient) {
        f.x += f.speed * dt;
        if (f.x > 1.18) f.x = -0.18;
        if (f.x < -0.18) f.x = 1.18;
      }
      // Particules
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) { this.particles.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vy += p.g * dt;
        if (p.drag) { p.vx *= Math.pow(p.drag, dt * 60); p.vy *= Math.pow(p.drag, dt * 60); }
        p.rot += p.vr * dt;
      }
      for (let i = this.floaters.length - 1; i >= 0; i--) {
        const f = this.floaters[i];
        f.life -= dt;
        if (f.life <= 0) { this.floaters.splice(i, 1); continue; }
        f.y += f.vy * dt; f.vy *= Math.pow(0.93, dt * 60);
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= dt;
        if (r.life <= 0) { this.rings.splice(i, 1); continue; }
        r.r = lerp(r.r0, r.maxR, easeOut(1 - r.life / r.maxLife));
      }
      // Empreinte du bouchon
      if (F.phase === 'fighting') {
        const b = this.fightBobberPos();
        this.lastBob = { x: b.x, y: b.y };
      } else if (F.phase === 'bite' || F.phase === 'waiting') {
        const b = this.bobberPos();
        this.lastBob = { x: b.x, y: b.y };
      }
    },

    /* ============================================================
       GÉOMÉTRIE
       ============================================================ */
    homePos() {
      const W = this.W, H = this.H;
      const horizonY = H * 0.42;
      return { x: W * 0.68, y: horizonY + (H - horizonY) * 0.46, horizonY };
    },

    rodGeometry() {
      const W = this.W, H = this.H, F = OC.Fishing;
      const topY = H * 0.83;
      const ch = H * 0.205;
      const cx = W * 0.182;
      const feetY = topY + 4;
      const pivot = { x: cx + ch * 0.4, y: feetY - ch * 0.56 };
      const L = Math.min(W * 0.45, H * 0.64);
      let elev = 48;
      let droop = 0;
      switch (F.phase) {
        case 'casting': {
          const t = clamp(F.phaseTime / F.CAST_TIME, 0, 1);
          elev = 48 + 26 * Math.sin(Math.PI * t) - 5 * t;
          break;
        }
        case 'waiting': elev = 45 + Math.sin(this.time * 1.3) * 1.2; break;
        case 'bite': elev = 47 + Math.sin(this.time * 22) * 2.4; break;
        case 'fighting': {
          const g = clamp(F.gauge, 0, 100) / 100;
          elev = 8 + 56 * g + F.kick * 7 + (F.charge ? Math.sin(this.time * 31) * 1.8 : 0);
          droop = (1 - g) * H * 0.055;
          break;
        }
        case 'bossIntro': elev = 57; break;
        case 'caught': elev = 63; break;
        case 'escaped': elev = 41; break;
        default: elev = 48 + Math.sin(this.time * 1.2) * 1.5;
      }
      const a = -elev * Math.PI / 180;
      const tip = { x: pivot.x + Math.cos(a) * L, y: pivot.y + Math.sin(a) * L + droop };
      const ctrl = { x: pivot.x + Math.cos(a - 0.16) * L * 0.55, y: pivot.y + Math.sin(a - 0.16) * L * 0.55 };
      const rod = OC.State.rod();
      return { pivot, tip, ctrl, L, elev, ch, cx, feetY, topY, rod };
    },

    qPoint(p0, p1, p2, t) {
      const u = 1 - t;
      return { x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x, y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y };
    },

    bobberPos() {
      const home = this.homePos();
      const F = OC.Fishing;
      let y = home.y + Math.sin(this.time * 2.4) * 3;
      let x = home.x + Math.sin(this.time * 1.1) * 2;
      if (F.phase === 'bite') {
        y += 7 + Math.abs(Math.sin(this.time * 17)) * 7;
        x += Math.sin(this.time * 21) * 4;
      } else if (F.phase === 'casting') {
        const t = clamp(F.phaseTime / F.CAST_TIME, 0, 1);
        const from = this.castFrom || { x: home.x, y: home.y - 80 };
        const ctrl = { x: (from.x + home.x) / 2, y: Math.min(from.y, home.y) - this.H * 0.26 };
        const p = this.qPoint(from, ctrl, { x: home.x, y: home.y - 2 }, easeInOut(t));
        return { x: p.x, y: p.y, inAir: t < 0.97 };
      }
      return { x, y };
    },

    fightPos() {
      const W = this.W, H = this.H, F = OC.Fishing;
      const home = this.homePos();
      const prog = F.maxStamina ? 1 - F.stamina / F.maxStamina : 0;
      const isBoss = F.isBoss;
      let fx = home.x + W * (isBoss ? 0.02 : 0.035) - prog * W * (isBoss ? 0.06 : 0.105);
      let fy = home.y + H * (isBoss ? 0.075 : 0.03);
      fx += Math.sin(this.time * 10.5) * W * 0.012 + (F.charge ? Math.sin(this.time * 27) * W * 0.01 : 0);
      fy += Math.sin(this.time * 8.6 + 1) * H * 0.013;
      if (F.phase === 'caught') {
        const origin = this.catchOrigin || { x: fx, y: fy };
        const t = clamp(F.phaseTime / 1.25, 0, 1);
        const e = easeOut(t);
        const endX = W * 0.57, endY = this.homePos().horizonY * 0.96;
        const midX = (origin.x + endX) / 2 + W * 0.04;
        const midY = Math.min(origin.y, endY) - H * 0.3;
        const p = this.qPoint(origin, { x: midX, y: midY }, { x: endX, y: endY }, e);
        return { x: p.x, y: p.y, rot: lerp(0.15, -0.25, e) + Math.sin(t * 9) * 0.08, leap: true, t };
      }
      if (F.phase === 'escaped') {
        return { x: (this.escapePos || home).x, y: (this.escapePos || home).y, rot: 0 };
      }
      if (F.phase === 'bossIntro') {
        const t = clamp(F.phaseTime / F.BOSS_INTRO_TIME, 0, 1);
        fy += (1 - easeOut(t)) * H * 0.34;
        fx += Math.sin(this.time * 16) * W * 0.006;
        return { x: fx, y: fy, rot: Math.sin(this.time * 7) * 0.05 + (1 - t) * 0.15, emerge: 1 - easeOut(t) };
      }
      return { x: fx, y: fy, rot: Math.sin(this.time * 9.2) * 0.15 + (F.charge ? Math.sin(this.time * 24) * 0.08 : 0) };
    },

    fightBobberPos() {
      const F = OC.Fishing;
      const fp = this.fightPos();
      const size = this.fishSize();
      const facing = -1;
      // La bouche du poisson (qui regarde vers la gauche) sert de point d'accroche.
      return { x: fp.x + facing * size * 0.34, y: fp.y + (F.phase === 'bossIntro' ? 0 : size * 0.015) };
    },

    fishSize() {
      const W = this.W, H = this.H, F = OC.Fishing;
      if (!F.target) return Math.min(W * 0.15, H * 0.17);
      const def = F.target;
      if (F.isBoss) {
        const base = Math.min(W * 0.44, H * 0.52);
        return def.shape === 'ray' || def.shape === 'serpent' ? base * 0.9 : base;
      }
      let s = Math.min(W * 0.18, H * 0.18);
      if (def.shape === 'ray') s *= 1.15;
      if (def.rarity === 'legendary') s *= 1.12;
      if (def.shape === 'dragon' || def.shape === 'serpent') s *= 0.9;
      return s;
    },

    /* ============================================================
       EFFETS
       ============================================================ */
    addShake(n) { this.shake = Math.max(this.shake, this.reducedMotion ? 0 : n); },

    addRing(x, y, r0, maxR, life, color) {
      this.rings.push({ x, y, r: r0, r0, maxR, life, maxLife: life, color: color || 'rgba(255,255,255,.5)' });
    },

    splash(x, y, n, power) {
      power = power || 1;
      this.addRing(x, y, 4, 44 * power, 0.55, 'rgba(255,255,255,.55)');
      this.addRing(x, y + 2, 2, 70 * power, 0.8, 'rgba(255,255,255,.25)');
      const count = Math.round(n * (this.reducedMotion ? 0.4 : 1));
      for (let i = 0; i < count; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.1;
        const sp = (70 + Math.random() * 180) * power;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 14, y: y + (Math.random() - 0.5) * 3,
          vx: Math.cos(a) * sp * 0.8, vy: Math.sin(a) * sp,
          g: 520, r: 1.6 + Math.random() * 2.8, life: 0.45 + Math.random() * 0.4, maxLife: 0.85,
          color: Math.random() < 0.65 ? 'rgba(255,255,255,.92)' : (this.theme ? rgba(this.theme.horizon, 0.9) : 'rgba(200,240,255,.9)'),
          type: 'drop', rot: 0, vr: 0
        });
      }
      // embruns
      for (let i = 0; i < 5; i++) {
        this.particles.push({
          x: x + (Math.random() - 0.5) * 26, y: y - Math.random() * 6,
          vx: (Math.random() - 0.5) * 40, vy: -35 - Math.random() * 50,
          g: 40, r: 6 + Math.random() * 9, life: 0.35 + Math.random() * 0.25, maxLife: 0.6,
          color: 'rgba(255,255,255,.35)', type: 'puff', rot: 0, vr: 0, drag: 0.96
        });
      }
    },

    sparkleBurst(x, y, n, color) {
      const col = color || (this.theme && this.theme.accent) || '#ffe38a';
      const count = Math.round(n * (this.reducedMotion ? 0.4 : 1));
      for (let i = 0; i < count; i++) {
        const a = Math.random() * TAU, sp = 40 + Math.random() * 160;
        this.particles.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
          g: 60, r: 2.2 + Math.random() * 3.4, life: 0.6 + Math.random() * 0.7, maxLife: 1.3,
          color: Math.random() < 0.5 ? col : '#ffffff', type: 'star', rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 8, drag: 0.95
        });
      }
    },

    tapFx(x, y, step) {
      this.addRing(x, y, 6, 34, 0.32, 'rgba(255,255,255,.55)');
      const col = (this.theme && this.theme.accent) || '#ffe38a';
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * TAU, sp = 30 + Math.random() * 70;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 16, y: y + (Math.random() - 0.5) * 8,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 35, g: 180,
          r: 2 + Math.random() * 2, life: 0.28 + Math.random() * 0.2, maxLife: 0.5,
          color: i === 0 ? col : '#ffffff', type: 'drop', rot: 0, vr: 0
        });
      }
      if (step % 2 === 0) {
        this.floaters.push({ x: x + (Math.random() - 0.5) * 30, y: y - 26, vy: -52, text: '+' + Math.min(9, 1 + Math.floor(step / 4)), color: '#ffffff', life: 0.55, maxLife: 0.55, size: 15 });
      }
    },

    /* ============================================================
       DESSIN
       ============================================================ */
    draw() {
      const ctx = this.ctx, W = this.W, H = this.H;
      if (!W || !H || !this.theme) return;
      const isl = OC.State.island();
      this.theme = isl.theme;
      const th = this.theme;
      ctx.save();
      // Secousse
      if (this.shake > 0.1) {
        ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      }
      ctx.clearRect(-20, -20, W + 40, H + 40);
      const horizonY = H * 0.42;
      this.home = this.homePos();
      this.rod = this.rodGeometry();

      this.drawSky(ctx, W, H, horizonY, th);
      this.drawFarIsland(ctx, W, H, horizonY, th, isl);
      this.drawSea(ctx, W, H, horizonY, th);
      this.drawSeabed(ctx, W, H, horizonY, th);
      this.drawAmbientFish(ctx, W, H, horizonY, th);
      this.drawFishingAction(ctx, W, H, horizonY, th);
      this.drawBoatAndAngler(ctx, W, H, horizonY, th);
      this.drawLineAndRod(ctx, W, H, horizonY, th);
      this.drawBobberAndBadges(ctx, W, H, horizonY, th);
      this.drawParticles(ctx, W, H);
      ctx.restore();
      // Léger vignettage pour la profondeur
      const vg = ctx.createRadialGradient(W * 0.55, H * 0.48, Math.min(W, H) * 0.3, W * 0.55, H * 0.48, Math.max(W, H) * 0.78);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, th.stars > 30 ? 'rgba(2,4,25,.32)' : 'rgba(5,35,60,.16)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
    },

    /* ---------- CIEL ---------- */
    drawSky(ctx, W, H, horizonY, th) {
      const g = ctx.createLinearGradient(0, 0, 0, horizonY + 26);
      g.addColorStop(0, th.sky[0]);
      g.addColorStop(0.58, th.sky[1]);
      g.addColorStop(1, th.sky[2]);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, horizonY + 28);
      // Étoiles
      if (th.stars) {
        for (const s of this.stars.slice(0, th.stars)) {
          const a = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(this.time * s.sp + s.ph));
          ctx.globalAlpha = a;
          ctx.fillStyle = '#fff7dc';
          ctx.beginPath();
          ctx.arc(s.x * W, s.y * horizonY, s.r, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      // Étoile filante
      if (this.shoot) {
        const sh = this.shoot, t = sh.t / sh.dur;
        const x = (sh.x + t * 0.28) * W, y = (sh.y + t * 0.1) * horizonY;
        const len = 90 * (1 - t * 0.4);
        const dx = Math.cos(sh.ang) * len, dy = Math.sin(sh.ang) * len;
        const gr = ctx.createLinearGradient(x, y, x - dx, y - dy);
        gr.addColorStop(0, `rgba(255,248,220,${Math.sin(Math.PI * t) * 0.95})`);
        gr.addColorStop(1, 'rgba(255,248,220,0)');
        ctx.strokeStyle = gr; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - dx, y - dy); ctx.stroke();
      }
      // Soleil / lune / planète
      const sun = th.sun;
      const sx = sun.x * W, sy = sun.y * H, sr = sun.r * H * 1.25;
      const glow = ctx.createRadialGradient(sx, sy, sr * 0.4, sx, sy, sr * 5.2);
      glow.addColorStop(0, sun.glow);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(sx, sy, sr * 5.2, 0, TAU); ctx.fill();
      if (sun.ring && !this.reducedMotion) {
        ctx.save();
        ctx.translate(sx, sy); ctx.rotate(-0.32);
        ctx.strokeStyle = 'rgba(255, 226, 246, 0.55)';
        ctx.lineWidth = Math.max(2, sr * 0.16);
        ctx.beginPath(); ctx.ellipse(0, 0, sr * 2.1, sr * 0.55, 0, 0, TAU); ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = sun.color;
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill();
      if (sun.moon) {
        ctx.fillStyle = 'rgba(160,150,210,0.22)';
        ctx.beginPath(); ctx.arc(sx - sr * 0.3, sy - sr * 0.2, sr * 0.22, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(sx + sr * 0.28, sy + sr * 0.3, sr * 0.16, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(sx + sr * 0.05, sy - sr * 0.45, sr * 0.11, 0, TAU); ctx.fill();
      }
      // Nuages
      for (const c of this.clouds) {
        this.drawCloud(ctx, c.x * W, c.y * H, c.s * H * 0.11, th.cloud, th.cloudAlpha);
      }
      // Oiseaux
      if (th.ambient === 'birds' || th.style === 'lighthouse' || th.style === 'wreck') {
        const col = th.style === 'wreck' ? 'rgba(30,48,64,.65)' : 'rgba(50,75,95,.55)';
        for (let i = 0; i < 3; i++) {
          const bx = ((this.time * (12 + i * 4) + i * 140 + 80) % (W + 120)) - 60;
          const by = horizonY * (0.26 + i * 0.1) + Math.sin(this.time * 1.4 + i) * 8;
          const bs = H * 0.011 * (1 + i * 0.12);
          const flap = Math.sin(this.time * 6 + i * 2) * bs * 0.5;
          ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.4, bs * 0.32); ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(bx - bs * 1.6, by - flap);
          ctx.quadraticCurveTo(bx - bs * 0.7, by - bs * 0.7, bx, by);
          ctx.quadraticCurveTo(bx + bs * 0.7, by - bs * 0.7, bx + bs * 1.6, by - flap);
          ctx.stroke();
        }
      }
      // Brume lumineuse à l'horizon
      const hz = ctx.createLinearGradient(0, horizonY - 46, 0, horizonY + 12);
      hz.addColorStop(0, rgba(th.horizon, 0));
      hz.addColorStop(1, rgba(th.horizon, 0.5));
      ctx.fillStyle = hz;
      ctx.fillRect(0, horizonY - 46, W, 58);
    },

    drawCloud(ctx, x, y, s, color, alpha) {
      if (x < -s * 4 || x > this.W + s * 4) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, s * 0.62, 0, TAU);
      ctx.arc(x + s * 0.75, y - s * 0.22, s * 0.78, 0, TAU);
      ctx.arc(x + s * 1.55, y, s * 0.56, 0, TAU);
      ctx.arc(x + s * 0.8, y + s * 0.22, s * 0.62, 0, TAU);
      roundRect(ctx, x - s * 0.5, y, s * 2.5, s * 0.55, s * 0.27);
      ctx.fill();
      ctx.restore();
    },

    /* ---------- ÎLE LOINTAINE ---------- */
    drawFarIsland(ctx, W, H, hy, th, isl) {
      const style = th.style;
      const s = H / 540;
      const far = th.far;
      ctx.save();
      ctx.globalAlpha = 0.94;
      ctx.fillStyle = far;
      const bx = W * 0.745;
      if (style === 'palm') {
        // îlot
        ctx.beginPath();
        ctx.ellipse(bx, hy + 3 * s, W * 0.135, H * 0.036, 0, Math.PI, TAU);
        ctx.fill();
        ctx.fillRect(bx - W * 0.135, hy, W * 0.27, 4 * s);
        // cocotier
        ctx.strokeStyle = far; ctx.lineWidth = 6 * s; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(bx + 20 * s, hy); ctx.quadraticCurveTo(bx + 42 * s, hy - 46 * s, bx + 20 * s, hy - 86 * s); ctx.stroke();
        ctx.lineWidth = 4 * s;
        const topX = bx + 20 * s, topY = hy - 86 * s;
        for (let i = 0; i < 5; i++) {
          const a = -2.7 + i * 0.62;
          ctx.beginPath(); ctx.moveTo(topX, topY);
          ctx.quadraticCurveTo(topX + Math.cos(a) * 34 * s, topY + Math.sin(a) * 34 * s - 8 * s, topX + Math.cos(a) * 58 * s, topY + Math.sin(a) * 34 * s + 16 * s);
          ctx.stroke();
        }
        // petite cabane
        ctx.fillRect(bx - 56 * s, hy - 22 * s, 24 * s, 22 * s);
        ctx.beginPath(); ctx.moveTo(bx - 62 * s, hy - 22 * s); ctx.lineTo(bx - 44 * s, hy - 38 * s); ctx.lineTo(bx - 26 * s, hy - 22 * s); ctx.closePath(); ctx.fill();
        ctx.fillStyle = rgba(th.accent, 0.9);
        ctx.fillRect(bx - 47 * s, hy - 15 * s, 5 * s, 6 * s);
      } else if (style === 'lighthouse') {
        ctx.beginPath();
        ctx.ellipse(bx, hy + 2 * s, W * 0.12, H * 0.04, 0, Math.PI, TAU);
        ctx.fill();
        // phare
        const lx = bx + 26 * s, base = hy - 2 * s;
        ctx.beginPath();
        ctx.moveTo(lx - 13 * s, base); ctx.lineTo(lx - 8 * s, base - 92 * s); ctx.lineTo(lx + 8 * s, base - 92 * s); ctx.lineTo(lx + 13 * s, base); ctx.closePath();
        ctx.fill();
        // bandes claires
        ctx.fillStyle = 'rgba(255,255,255,0.82)';
        ctx.beginPath();
        ctx.moveTo(lx - 11.5 * s, base - 26 * s); ctx.lineTo(lx - 10 * s, base - 44 * s); ctx.lineTo(lx + 10 * s, base - 44 * s); ctx.lineTo(lx + 11.5 * s, base - 26 * s); ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(lx - 9 * s, base - 64 * s); ctx.lineTo(lx - 8 * s, base - 80 * s); ctx.lineTo(lx + 8 * s, base - 80 * s); ctx.lineTo(lx + 9 * s, base - 64 * s); ctx.closePath(); ctx.fill();
        ctx.fillStyle = far;
        ctx.fillRect(lx - 12 * s, base - 98 * s, 24 * s, 6 * s);
        ctx.fillStyle = rgba(th.accent, 0.95);
        ctx.fillRect(lx - 7 * s, base - 110 * s, 14 * s, 12 * s);
        ctx.fillStyle = far;
        ctx.beginPath(); ctx.moveTo(lx - 11 * s, base - 110 * s); ctx.lineTo(lx, base - 124 * s); ctx.lineTo(lx + 11 * s, base - 110 * s); ctx.closePath(); ctx.fill();
        // faisceau
        const beam = ctx.createLinearGradient(lx, base - 104 * s, lx - 180 * s, base - 136 * s);
        beam.addColorStop(0, rgba(th.accent, 0.32)); beam.addColorStop(1, rgba(th.accent, 0));
        ctx.fillStyle = beam;
        ctx.beginPath(); ctx.moveTo(lx - 6 * s, base - 106 * s); ctx.lineTo(lx - 210 * s, base - 156 * s); ctx.lineTo(lx - 210 * s, base - 86 * s); ctx.closePath(); ctx.fill();
        // palmier
        ctx.strokeStyle = far; ctx.lineWidth = 4.5 * s; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(bx - 42 * s, hy); ctx.quadraticCurveTo(bx - 30 * s, hy - 34 * s, bx - 48 * s, hy - 58 * s); ctx.stroke();
        ctx.lineWidth = 3 * s;
        for (let i = 0; i < 4; i++) {
          const a = -2.6 + i * 0.72;
          ctx.beginPath(); ctx.moveTo(bx - 48 * s, hy - 58 * s); ctx.quadraticCurveTo(bx - 48 * s + Math.cos(a) * 24 * s, hy - 58 * s + Math.sin(a) * 24 * s - 5 * s, bx - 48 * s + Math.cos(a) * 38 * s, hy - 58 * s + Math.sin(a) * 24 * s + 10 * s); ctx.stroke();
        }
      } else if (style === 'wreck') {
        // récifs
        ctx.beginPath(); ctx.ellipse(bx, hy + 3 * s, W * 0.14, H * 0.03, 0, Math.PI, TAU); ctx.fill();
        ctx.fillRect(bx - W * 0.14, hy, W * 0.28, 4 * s);
        // coque penchée
        ctx.save();
        ctx.translate(bx, hy); ctx.rotate(-0.17);
        ctx.beginPath();
        ctx.moveTo(-58 * s, -4 * s); ctx.quadraticCurveTo(-48 * s, -34 * s, 42 * s, -30 * s); ctx.lineTo(72 * s, -42 * s); ctx.lineTo(58 * s, -8 * s); ctx.quadraticCurveTo(12 * s, 4 * s, -58 * s, -4 * s); ctx.closePath(); ctx.fill();
        // mât cassé
        ctx.lineWidth = 5 * s; ctx.strokeStyle = far; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-6 * s, -28 * s); ctx.lineTo(-2 * s, -86 * s); ctx.stroke();
        ctx.lineWidth = 3 * s;
        ctx.beginPath(); ctx.moveTo(-2 * s, -84 * s); ctx.lineTo(34 * s, -66 * s); ctx.stroke();
        // voile déchirée
        ctx.fillStyle = 'rgba(240,236,220,0.55)';
        ctx.beginPath(); ctx.moveTo(-2 * s, -82 * s); ctx.quadraticCurveTo(26 * s, -70 * s, 32 * s, -54 * s); ctx.lineTo(22 * s, -48 * s); ctx.lineTo(26 * s, -40 * s); ctx.lineTo(8 * s, -40 * s); ctx.lineTo(10 * s, -48 * s); ctx.lineTo(-2 * s, -44 * s); ctx.closePath(); ctx.fill();
        ctx.restore();
        // rochers
        ctx.fillStyle = far;
        ctx.beginPath(); ctx.moveTo(bx - 90 * s, hy + 2 * s); ctx.lineTo(bx - 70 * s, hy - 24 * s); ctx.lineTo(bx - 52 * s, hy - 8 * s); ctx.lineTo(bx - 40 * s, hy + 2 * s); ctx.closePath(); ctx.fill();
      } else if (style === 'spires') {
        // pics rocheux
        const spires = [[-70, 54, 24], [-28, 92, 30], [16, 64, 22], [58, 106, 34], [100, 48, 20]];
        for (const [dx, hgt, wd] of spires) {
          const x = bx + dx * s, hh = hgt * s, ww = wd * s;
          ctx.beginPath();
          ctx.moveTo(x - ww, hy + 2 * s);
          ctx.lineTo(x - ww * 0.35, hy - hh * 0.72);
          ctx.lineTo(x - ww * 0.1, hy - hh);
          ctx.lineTo(x + ww * 0.3, hy - hh * 0.6);
          ctx.lineTo(x + ww, hy + 2 * s);
          ctx.closePath(); ctx.fill();
        }
        // lueurs
        for (let i = 0; i < 4; i++) {
          const gx = bx + (-46 + i * 32) * s, gy = hy - (26 + (i % 2) * 26) * s;
          ctx.fillStyle = rgba(th.accent, 0.45 + 0.35 * Math.sin(this.time * 2 + i));
          ctx.beginPath(); ctx.arc(gx, gy, 2.4 * s, 0, TAU); ctx.fill();
        }
      } else if (style === 'crystal') {
        // île flottante
        const fy = hy - 24 * s;
        ctx.beginPath();
        ctx.moveTo(bx - 92 * s, fy);
        ctx.quadraticCurveTo(bx - 60 * s, fy + 26 * s, bx - 20 * s, fy + 12 * s);
        ctx.quadraticCurveTo(bx, fy + 44 * s, bx + 26 * s, fy + 12 * s);
        ctx.quadraticCurveTo(bx + 62 * s, fy + 24 * s, bx + 92 * s, fy);
        ctx.quadraticCurveTo(bx + 40 * s, fy - 22 * s, bx, fy - 24 * s);
        ctx.quadraticCurveTo(bx - 42 * s, fy - 20 * s, bx - 92 * s, fy);
        ctx.closePath(); ctx.fill();
        // cristaux
        const cr = [[-54, 54, 16], [-20, 82, 22], [18, 62, 18], [52, 44, 14]];
        for (const [dx, hgt, wd] of cr) {
          ctx.fillStyle = rgba(th.accent, 0.78);
          const x = bx + dx * s, hh = hgt * s, ww = wd * s;
          ctx.beginPath();
          ctx.moveTo(x - ww * 0.55, fy - 12 * s); ctx.lineTo(x, fy - 12 * s - hh); ctx.lineTo(x + ww * 0.55, fy - 12 * s); ctx.lineTo(x, fy - 2 * s); ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.beginPath(); ctx.moveTo(x - ww * 0.55, fy - 12 * s); ctx.lineTo(x, fy - 12 * s - hh); ctx.lineTo(x, fy - 8 * s); ctx.closePath(); ctx.fill();
        }
        // reflet dans l'eau
        ctx.fillStyle = rgba(th.horizon, 0.18);
        ctx.beginPath(); ctx.ellipse(bx, hy + 16 * s, 70 * s, 8 * s, 0, 0, TAU); ctx.fill();
      }
      ctx.restore();
    },

    /* ---------- MER ---------- */
    drawSea(ctx, W, H, hy, th) {
      const g = ctx.createLinearGradient(0, hy, 0, H);
      g.addColorStop(0, th.sea[0]);
      g.addColorStop(0.42, th.sea[1]);
      g.addColorStop(1, th.sea[2]);
      ctx.fillStyle = g;
      ctx.fillRect(0, hy, W, H - hy);
      // bande lumineuse à l'horizon
      const hl = ctx.createLinearGradient(0, hy, 0, hy + 26);
      hl.addColorStop(0, rgba(th.horizon, 0.85));
      hl.addColorStop(1, rgba(th.horizon, 0));
      ctx.fillStyle = hl;
      ctx.fillRect(0, hy, W, 26);
      // reflet du soleil / de la lune
      const sx = th.sun.x * W;
      ctx.save();
      for (let i = 0; i < 11; i++) {
        const y = hy + 7 + i * (H - hy) * 0.05;
        const wob = Math.sin(this.time * 1.6 + i * 1.25) * (5 + i * 2.2);
        const w = W * (0.065 - i * 0.0045) * (0.8 + 0.2 * Math.sin(this.time * 2.2 + i));
        ctx.fillStyle = rgba(th.sun.color, Math.max(0.03, 0.32 - i * 0.028));
        ctx.beginPath();
        ctx.ellipse(sx + wob, y, Math.max(6, w), Math.max(1.6, 3.4 - i * 0.2), 0, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
      // vagues
      const deep = H - hy;
      for (let l = 0; l < 6; l++) {
        const yb = hy + deep * (0.09 + l * 0.135);
        const amp = 2.5 + l * 1.7;
        const step = 16 + l * 5;
        ctx.beginPath();
        for (let x = -10; x <= W + 10; x += step) {
          const y = yb + Math.sin(x * 0.017 + this.time * (0.9 + l * 0.18) + l * 1.3) * amp + Math.sin(x * 0.04 - this.time * 0.6) * amp * 0.3;
          if (x === -10) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(255,255,255,${(th.stars ? 0.10 : 0.15) - l * 0.014})`;
        ctx.lineWidth = 1.4 + l * 0.18;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      // scintillements
      for (const sp of this.sparkles) {
        const y = hy + 16 + sp.y * (deep - 30);
        const x = sp.x * W;
        const a = 0.25 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(this.time * sp.sp + sp.ph), 2);
        const r = 1.5 * sp.s;
        ctx.strokeStyle = rgba(th.particle || '#ffffff', a);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x - r * 2.2, y); ctx.lineTo(x + r * 2.2, y);
        ctx.moveTo(x, y - r); ctx.lineTo(x, y + r);
        ctx.stroke();
      }
    },

    /* ---------- FOND MARIN ---------- */
    drawSeabed(ctx, W, H, hy, th) {
      const style = th.style;
      const bottom = H;
      ctx.save();
      ctx.globalAlpha = th.stars ? 0.85 : 0.7;
      // rochers / sable au fond à droite
      ctx.fillStyle = rgba(th.coral[2] || '#2e6b80', 0.35);
      ctx.beginPath();
      ctx.moveTo(W * 0.44, bottom);
      ctx.quadraticCurveTo(W * 0.52, bottom - H * 0.055, W * 0.64, bottom - H * 0.03);
      ctx.quadraticCurveTo(W * 0.76, bottom - H * 0.06, W * 0.88, bottom - H * 0.028);
      ctx.quadraticCurveTo(W * 0.96, bottom - H * 0.045, W, bottom - H * 0.02);
      ctx.lineTo(W, bottom + 4); ctx.closePath(); ctx.fill();
      // algues
      for (let i = 0; i < 6; i++) {
        const x = W * (0.48 + i * 0.092) + Math.sin(i * 3.1) * W * 0.02;
        const hgt = H * (0.065 + (i % 3) * 0.024);
        const sway = Math.sin(this.time * 1.5 + i * 1.4) * W * 0.012;
        ctx.strokeStyle = rgba(th.coral[i % th.coral.length], 0.55);
        ctx.lineWidth = 5 + (i % 2) * 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, bottom);
        ctx.bezierCurveTo(x - sway, bottom - hgt * 0.4, x + sway, bottom - hgt * 0.7, x + sway * 0.6, bottom - hgt);
        ctx.stroke();
      }
      if (style === 'lighthouse' || style === 'palm') {
        // coraux colorés
        for (let i = 0; i < 4; i++) {
          const x = W * (0.54 + i * 0.11);
          const r = H * (0.022 + (i % 2) * 0.008);
          const col = th.coral[i % th.coral.length];
          ctx.fillStyle = rgba(col, 0.6);
          ctx.beginPath(); ctx.arc(x, bottom - r * 0.4, r, Math.PI, TAU); ctx.fill();
          ctx.beginPath(); ctx.arc(x - r * 0.9, bottom - r * 0.1, r * 0.72, Math.PI, TAU); ctx.fill();
          ctx.beginPath(); ctx.arc(x + r * 0.9, bottom - r * 0.15, r * 0.8, Math.PI, TAU); ctx.fill();
          ctx.fillRect(x - 2, bottom - r * 0.7, 4, r * 0.8);
        }
      } else if (style === 'wreck') {
        // barils et planches engloutis
        ctx.fillStyle = rgba('#3a2a24', 0.55);
        roundRect(ctx, W * 0.58, bottom - H * 0.03, W * 0.045, H * 0.04, 4); ctx.fill();
        ctx.strokeStyle = rgba(th.coral[1], 0.55); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(W * 0.72, bottom); ctx.lineTo(W * 0.78, bottom - H * 0.045); ctx.stroke();
      } else if (style === 'spires' || style === 'crystal') {
        // cristaux lumineux
        for (let i = 0; i < 5; i++) {
          const x = W * (0.5 + i * 0.1), hh = H * (0.03 + (i % 2) * 0.022);
          ctx.fillStyle = rgba(th.coral[i % th.coral.length], 0.5 + 0.2 * Math.sin(this.time * 2 + i));
          ctx.beginPath(); ctx.moveTo(x - 7, bottom); ctx.lineTo(x, bottom - hh); ctx.lineTo(x + 7, bottom); ctx.closePath(); ctx.fill();
        }
      }
      ctx.restore();
      // Petites bulles montantes
      if (!this.reducedMotion) {
        ctx.save();
        for (let i = 0; i < 5; i++) {
          const sp = 10 + i * 3;
          const bx = W * (0.52 + ((i * 0.137) % 0.4));
          const prog = ((this.time * sp + i * 91) % (H - hy - 40));
          const by = H - 10 - prog;
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(bx + Math.sin(this.time + i) * 6, by, 2.5 + (i % 3) * 1.4, 0, TAU); ctx.stroke();
        }
        ctx.restore();
      }
      // Voile sombre en bas pour faire ressortir le bateau
      const fg = ctx.createLinearGradient(0, H * 0.72, 0, H);
      fg.addColorStop(0, 'rgba(4,25,45,0)');
      fg.addColorStop(1, th.stars ? 'rgba(4,6,30,.5)' : 'rgba(4,30,50,.28)');
      ctx.fillStyle = fg;
      ctx.fillRect(0, H * 0.72, W, H * 0.28);
    },

    /* ---------- POISSONS AMBIANTS ---------- */
    drawAmbientFish(ctx, W, H, hy, th) {
      const deep = H - hy;
      const sil = th.stars ? 'rgba(120, 215, 255, 0.25)' : 'rgba(6, 45, 75, 0.25)';
      for (const f of this.ambient) {
        const x = f.x * W;
        const y = hy + deep * (0.22 + f.depth * 0.68);
        const size = Math.max(30, f.size * W + 22);
        const wob = Math.sin(this.time * 1.5 + f.phase) * 3;
        const bob = Math.sin(this.time * 0.9 + f.phase) * 3;
        OC.Art.drawFishAt(ctx, f.def, x, y + bob, size, {
          facing: f.dir > 0 ? 1 : -1, alpha: 1, silhouette: sil, time: this.time, glow: false
        });
        if (th.stars) {
          // petite lueur nocturne
          ctx.save();
          ctx.globalAlpha = 0.15;
          ctx.fillStyle = th.accent;
          ctx.beginPath(); ctx.ellipse(x, y + bob, size * 0.45, size * 0.16, 0, 0, TAU); ctx.fill();
          ctx.restore();
        }
        void wob;
      }
    },

    /* ---------- ACTION DE PÊCHE (poisson accroché, sauts) ---------- */
    drawFishingAction(ctx, W, H, hy, th) {
      const F = OC.Fishing;
      if (!this.home) return;
      const home = this.home;
      const phase = F.phase;
      // approche / bouchon
      if ((phase === 'waiting' || phase === 'bite') && F.target) {
        const total = Math.max(0.6, F.waitTime || 2);
        const prog = phase === 'bite' ? 1 : clamp(F.phaseTime / total, 0, 1);
        if (prog > 0.12) {
          const appear = clamp((prog - 0.12) / 0.55, 0, 1);
          const def = F.target;
          const size = F.isBoss ? Math.min(W * 0.3, H * 0.34) * (0.6 + appear * 0.4) : Math.min(W * 0.14, H * 0.15) * (0.65 + appear * 0.35);
          const fx = home.x + (1 - easeOut(appear)) * W * 0.24 + (phase === 'bite' ? Math.sin(this.time * 20) * 5 : 0);
          const fy = home.y + H * 0.04 + (phase === 'bite' ? 4 + Math.sin(this.time * 18) * 5 : Math.sin(this.time * 2.2) * 4);
          ctx.save();
          ctx.globalAlpha = 0.42 + appear * 0.4;
          OC.Art.drawFishAt(ctx, def, fx, fy, size, {
            facing: -1, silhouette: th.stars ? 'rgba(6,10,45,0.6)' : 'rgba(5,45,70,0.55)', time: this.time, rot: Math.sin(this.time * 5) * 0.05
          });
          ctx.restore();
        }
      }
      // combat (poisson normal ou boss)
      if ((phase === 'fighting' || phase === 'bossIntro' || phase === 'caught' || (phase === 'escaped' && F.escapeKind === 'fight')) && F.target) {
        const def = F.target;
        const fp = this.fightPos();
        const size = this.fishSize();
        let alpha = 1;
        if (phase === 'escaped') alpha = clamp(1 - F.phaseTime / 0.75, 0, 1) * 0.8;
        const isHuge = F.isBoss;
        // ombre / halo sous le poisson
        ctx.save();
        ctx.globalAlpha = 0.28 * alpha;
        ctx.fillStyle = th.stars ? '#0a0c38' : '#08334f';
        ctx.beginPath();
        ctx.ellipse(fp.x, fp.y + size * 0.16, size * 0.42, size * 0.11, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
        // éclaboussures autour du poisson
        if (phase === 'fighting' || phase === 'bossIntro') {
          const intensity = F.charge ? 1.5 : 1;
          for (let i = 0; i < 2; i++) {
            const rr = (size * (0.22 + 0.1 * i)) * (1 + 0.07 * Math.sin(this.time * 12 + i * 2));
            ctx.strokeStyle = `rgba(255,255,255,${(F.charge ? 0.5 : 0.32) - i * 0.1})`;
            ctx.lineWidth = 2.2 - i * 0.5;
            ctx.beginPath();
            ctx.ellipse(fp.x + Math.sin(this.time * 9 + i) * 8, fp.y + size * (isHuge ? 0.14 : 0.08), rr * 1.25, rr * 0.34, 0, 0, TAU);
            ctx.stroke();
          }
          if (!this.reducedMotion) {
            for (let i = 0; i < (F.charge ? 3 : 1); i++) {
              ctx.fillStyle = 'rgba(255,255,255,0.75)';
              ctx.beginPath();
              ctx.arc(fp.x + Math.sin(this.time * 13 + i * 2.1) * size * 0.3, fp.y - Math.abs(Math.sin(this.time * 5 + i)) * size * 0.22, 2.2 + (i % 2), 0, TAU);
              ctx.fill();
            }
          }
          void intensity;
        }
        const facing = -1;
        OC.Art.drawFishAt(ctx, def, fp.x, fp.y, size, {
          facing, rot: fp.rot || 0, alpha, time: this.time,
          glow: true
        });
        // reflet de l'éclat du leurre pour les boss
        if (isHuge && phase === 'fighting' && F.charge && !this.reducedMotion) {
          ctx.save();
          ctx.globalAlpha = 0.35 + 0.2 * Math.sin(this.time * 20);
          ctx.strokeStyle = (def.colors && def.colors.glow) || '#ffffff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(fp.x, fp.y, size * 0.44, size * 0.34, 0, 0, TAU);
          ctx.stroke();
          ctx.restore();
        }
      }
    },

    /* ---------- BATEAU + PÊCHEUR ---------- */
    drawBoatAndAngler(ctx, W, H, hy, th) {
      const boat = OC.State.boat();
      const rodG = this.rod;
      const topY = rodG.topY;
      const s = H / 540;
      const unit = Math.min(1.15, Math.max(0.72, H / 540));
      const F = OC.Fishing;
      ctx.save();
      // ---- coque / proue ----
      const bowX = W * 0.4;
      const hull = ctx.createLinearGradient(0, topY, 0, H);
      hull.addColorStop(0, boat.hull);
      hull.addColorStop(1, shade(boat.hull, -0.25));
      ctx.beginPath();
      ctx.moveTo(0, topY - 3);
      ctx.lineTo(W * 0.37, topY - 3);
      ctx.quadraticCurveTo(bowX, topY, bowX + W * 0.025, topY + H * 0.065);
      ctx.quadraticCurveTo(bowX + W * 0.01, H * 0.96, W * 0.36, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fillStyle = hull; ctx.fill();
      ctx.strokeStyle = this.OUT; ctx.lineWidth = 3.2 * unit; ctx.lineJoin = 'round'; ctx.stroke();
      // bande colorée de la coque
      ctx.beginPath();
      ctx.moveTo(W * 0.34, topY + H * 0.055);
      ctx.quadraticCurveTo(W * 0.39, topY + H * 0.065, W * 0.405, topY + H * 0.1);
      ctx.quadraticCurveTo(W * 0.4, H * 0.8, W * 0.35, H * 0.95);
      ctx.strokeStyle = boat.stripe; ctx.lineWidth = 7 * unit; ctx.lineCap = 'round'; ctx.stroke();
      // reflet clair sur la coque
      ctx.beginPath();
      ctx.moveTo(W * 0.395, topY + H * 0.085);
      ctx.quadraticCurveTo(W * 0.405, H * 0.5, W * 0.37, H * 0.9);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 3 * unit; ctx.lineCap = 'round'; ctx.stroke();
      // ---- pont ----
      ctx.beginPath();
      ctx.moveTo(0, topY + 4 * unit);
      ctx.lineTo(W * 0.345, topY + 4 * unit);
      ctx.quadraticCurveTo(W * 0.385, topY + 6 * unit, W * 0.39, topY + H * 0.06);
      ctx.quadraticCurveTo(W * 0.385, H * 0.94, W * 0.35, H * 0.975);
      ctx.lineTo(0, H * 0.975);
      ctx.closePath();
      const deckG = ctx.createLinearGradient(0, topY, 0, H);
      deckG.addColorStop(0, lighten(boat.deck, 0.12));
      deckG.addColorStop(1, shade(boat.deck, -0.12));
      ctx.fillStyle = deckG; ctx.fill();
      // lames de pont
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, topY + 4 * unit);
      ctx.lineTo(W * 0.345, topY + 4 * unit);
      ctx.quadraticCurveTo(W * 0.385, topY + 6 * unit, W * 0.39, topY + H * 0.06);
      ctx.quadraticCurveTo(W * 0.385, H * 0.94, W * 0.35, H * 0.975);
      ctx.lineTo(0, H * 0.975);
      ctx.closePath();
      ctx.clip();
      ctx.strokeStyle = 'rgba(40, 28, 15, 0.16)';
      ctx.lineWidth = 1.5 * unit;
      for (let y = topY + 22 * unit; y < H; y += 17 * unit) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W * 0.42, y + 3 * unit); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      for (let x = W * 0.08; x < W * 0.4; x += W * 0.095) {
        ctx.beginPath(); ctx.moveTo(x, topY); ctx.lineTo(x + 4 * unit, H); ctx.stroke();
      }
      ctx.restore();
      // rebord du pont
      ctx.beginPath();
      ctx.moveTo(W * 0.345, topY + 4 * unit);
      ctx.quadraticCurveTo(W * 0.385, topY + 6 * unit, W * 0.39, topY + H * 0.06);
      ctx.quadraticCurveTo(W * 0.385, H * 0.94, W * 0.35, H * 0.975);
      ctx.strokeStyle = this.OUT; ctx.lineWidth = 2.6 * unit; ctx.lineCap = 'round'; ctx.stroke();
      // corde enroulée & bouée de sauvetage
      ctx.save();
      ctx.translate(W * 0.335, topY + H * 0.105);
      ctx.strokeStyle = '#f4e3c2'; ctx.lineWidth = 4.5 * unit;
      ctx.beginPath(); ctx.arc(0, 0, 11 * unit, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(40,25,10,0.3)'; ctx.lineWidth = 1.4 * unit;
      ctx.beginPath(); ctx.arc(0, 0, 8 * unit, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#ff6b57'; ctx.beginPath(); ctx.arc(0, 0, 11 * unit, -0.5, 0.5); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
      // petit drapeau de bateau
      ctx.save();
      ctx.translate(W * 0.035, topY + 6 * unit);
      ctx.strokeStyle = this.OUT; ctx.lineWidth = 3.2 * unit; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -44 * unit); ctx.stroke();
      ctx.fillStyle = boat.stripe;
      ctx.beginPath(); ctx.moveTo(0, -44 * unit); ctx.quadraticCurveTo(18 * unit, -39 * unit + Math.sin(this.time * 4) * 3 * unit, 32 * unit, -35 * unit); ctx.quadraticCurveTo(16 * unit, -28 * unit, 0, -26 * unit); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = this.OUT; ctx.lineWidth = 2 * unit; ctx.stroke();
      ctx.restore();

      // ---- pêcheur ----
      const ch = rodG.ch, cx = rodG.cx, feetY = rodG.feetY;
      const kick = (F.phase === 'fighting' ? F.kick : 0);
      const lean = (F.phase === 'fighting' ? (0.5 - clamp(F.gauge, 0, 100) / 100) * 7 * unit : 0) - kick * 3 * unit;
      ctx.save();
      ctx.translate(cx + lean, feetY);
      const sh = ch; // hauteur du personnage
      // ombre sur le pont
      ctx.fillStyle = 'rgba(30,20,10,0.22)';
      ctx.beginPath(); ctx.ellipse(0, 2, sh * 0.26, sh * 0.055, 0, 0, TAU); ctx.fill();
      // jambes
      ctx.strokeStyle = this.OUT; ctx.lineWidth = 3 * unit;
      for (const sgn of [-1, 1]) {
        roundRect(ctx, sgn * sh * 0.1 - sh * 0.055, -sh * 0.34, sh * 0.11, sh * 0.32, sh * 0.05);
        ctx.fillStyle = '#274468'; ctx.fill(); ctx.stroke();
        // bottes
        roundRect(ctx, sgn * sh * 0.1 - sh * 0.065, -sh * 0.06, sh * 0.15, sh * 0.07, sh * 0.03);
        ctx.fillStyle = '#ffcf3d'; ctx.fill(); ctx.stroke();
      }
      // corps (ciré corail)
      const shoulderY = -sh * 0.62;
      ctx.beginPath();
      ctx.moveTo(-sh * 0.17, -sh * 0.3);
      ctx.quadraticCurveTo(-sh * 0.2, -sh * 0.56, -sh * 0.12, -sh * 0.62);
      ctx.quadraticCurveTo(0, -sh * 0.68, sh * 0.14, -sh * 0.62);
      ctx.quadraticCurveTo(sh * 0.21, -sh * 0.5, sh * 0.17, -sh * 0.3);
      ctx.closePath();
      const coat = ctx.createLinearGradient(0, shoulderY, 0, -sh * 0.3);
      coat.addColorStop(0, '#ff8066'); coat.addColorStop(1, '#ef5a45');
      ctx.fillStyle = coat; ctx.fill();
      ctx.strokeStyle = this.OUT; ctx.lineWidth = 3 * unit; ctx.lineJoin = 'round'; ctx.stroke();
      // bande réfléchissante
      ctx.beginPath(); ctx.moveTo(-sh * 0.155, -sh * 0.42); ctx.lineTo(sh * 0.165, -sh * 0.42);
      ctx.strokeStyle = 'rgba(255,240,190,0.9)'; ctx.lineWidth = 4 * unit; ctx.stroke();
      // bras arrière (posé sur la hanche)
      ctx.beginPath();
      ctx.moveTo(-sh * 0.13, -sh * 0.58);
      ctx.quadraticCurveTo(-sh * 0.28, -sh * 0.5, -sh * 0.22, -sh * 0.36);
      ctx.strokeStyle = this.OUT; ctx.lineWidth = 13 * unit; ctx.lineCap = 'round'; ctx.stroke();
      ctx.strokeStyle = '#ef5a45'; ctx.lineWidth = 8 * unit; ctx.stroke();
      // tête
      const headX = sh * 0.02, headY = -sh * 0.82, hr = sh * 0.175;
      // cou
      ctx.strokeStyle = '#e7a77f'; ctx.lineWidth = 10 * unit; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -sh * 0.6); ctx.lineTo(headX, -sh * 0.71); ctx.stroke();
      // visage
      ctx.beginPath(); ctx.arc(headX, headY, hr, 0, TAU);
      ctx.fillStyle = '#f7c79f'; ctx.fill();
      ctx.strokeStyle = this.OUT; ctx.lineWidth = 3 * unit; ctx.stroke();
      // oreille
      ctx.beginPath(); ctx.arc(headX - hr * 0.15, headY + hr * 0.05, hr * 0.18, 0, TAU);
      ctx.fillStyle = '#f0b48a'; ctx.fill();
      // œil & sourire (de profil, tourné vers la droite)
      ctx.fillStyle = this.OUT;
      ctx.beginPath(); ctx.arc(headX + hr * 0.42, headY - hr * 0.04, hr * 0.105, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(headX + hr * 0.46, headY - hr * 0.08, hr * 0.035, 0, TAU); ctx.fill();
      ctx.strokeStyle = this.OUT; ctx.lineWidth = 2.2 * unit; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(headX + hr * 0.42, headY + hr * 0.36); ctx.quadraticCurveTo(headX + hr * 0.62, headY + hr * 0.5, headX + hr * 0.8, headY + hr * 0.3); ctx.stroke();
      // joue rosée
      ctx.fillStyle = 'rgba(255,120,120,0.28)';
      ctx.beginPath(); ctx.arc(headX + hr * 0.28, headY + hr * 0.3, hr * 0.22, 0, TAU); ctx.fill();
      // chapeau de paille
      const hatY = headY - hr * 0.58;
      ctx.beginPath(); ctx.ellipse(headX, hatY, hr * 1.75, hr * 0.36, -0.08, 0, TAU);
      ctx.fillStyle = '#ffe39a'; ctx.fill(); ctx.strokeStyle = this.OUT; ctx.lineWidth = 3 * unit; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(headX - hr * 0.9, hatY - 2 * unit);
      ctx.quadraticCurveTo(headX - hr * 0.72, hatY - hr * 0.95, headX, hatY - hr * 0.98);
      ctx.quadraticCurveTo(headX + hr * 0.72, hatY - hr * 0.95, headX + hr * 0.9, hatY - 2 * unit);
      ctx.closePath();
      ctx.fillStyle = '#ffd76a'; ctx.fill(); ctx.stroke();
      // ruban du chapeau
      ctx.beginPath(); ctx.moveTo(headX - hr * 0.86, hatY - hr * 0.16); ctx.quadraticCurveTo(headX, hatY - hr * 0.02, headX + hr * 0.86, hatY - hr * 0.16);
      ctx.strokeStyle = '#ff6b57'; ctx.lineWidth = 4.5 * unit; ctx.stroke();
      ctx.restore();

      // bras avant : de l'épaule à la main (pivot de la canne)
      ctx.save();
      const shoulder = { x: cx + lean + ch * 0.11, y: feetY - ch * 0.55 };
      const hand = { x: rodG.pivot.x - 3 * unit, y: rodG.pivot.y - 2 * unit };
      ctx.strokeStyle = this.OUT; ctx.lineWidth = 14 * unit; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(shoulder.x, shoulder.y); ctx.lineTo(hand.x, hand.y); ctx.stroke();
      ctx.strokeStyle = '#f26a53'; ctx.lineWidth = 8.5 * unit;
      ctx.beginPath(); ctx.moveTo(shoulder.x, shoulder.y); ctx.lineTo(hand.x, hand.y); ctx.stroke();
      // main
      ctx.beginPath(); ctx.arc(hand.x, hand.y, 8.5 * unit, 0, TAU);
      ctx.fillStyle = '#f7c79f'; ctx.fill(); ctx.strokeStyle = this.OUT; ctx.lineWidth = 2.6 * unit; ctx.stroke();
      ctx.restore();
      ctx.restore();
    },

    /* ---------- LIGNE ET CANNE ---------- */
    drawLineAndRod(ctx, W, H, hy, th) {
      const rodG = this.rod;
      if (!rodG) return;
      const F = OC.Fishing;
      const phase = F.phase;
      const home = this.home;
      const s = H / 540, unit = Math.min(1.15, Math.max(0.72, H / 540));
      const tip = rodG.tip;
      const bob = this.bobberPos();
      let anchor = null, sag = 0, slack = false;
      if (phase === 'casting') {
        anchor = { x: bob.x, y: bob.y }; sag = 6 * unit;
      } else if (phase === 'waiting') {
        anchor = { x: bob.x, y: bob.y }; sag = 22 * unit;
      } else if (phase === 'bite') {
        anchor = { x: bob.x, y: bob.y }; sag = 10 * unit;
      } else if (phase === 'bossIntro') {
        anchor = this.fightBobberPos(); sag = 0;
      } else if (phase === 'fighting') {
        anchor = this.fightBobberPos(); sag = F.charge ? -2 : 2;
      } else if (phase === 'caught') {
        const fp = this.fightPos();
        anchor = { x: fp.x - this.fishSize() * 0.32, y: fp.y + 4 }; sag = 0;
      } else if (phase === 'escaped') {
        const p = F.escapeKind === 'fight' ? (this.escapePos || home) : this.bobberPos();
        anchor = { x: p.x, y: p.y }; sag = 48 * unit; slack = true;
      }
      // Ligne
      if (anchor) {
        const mx = (tip.x + anchor.x) / 2, my = (tip.y + anchor.y) / 2 + sag;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(10, 30, 50, 0.35)';
        ctx.lineWidth = 3.2 * unit;
        ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.quadraticCurveTo(mx, my, anchor.x, anchor.y); ctx.stroke();
        ctx.strokeStyle = slack ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.92)';
        ctx.lineWidth = 1.7 * unit;
        ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.quadraticCurveTo(mx, my, anchor.x, anchor.y); ctx.stroke();
        if (phase === 'fighting' && F.charge) {
          // ligne qui vibre
          ctx.strokeStyle = rgba((th.accent || '#ffe38a'), 0.8);
          ctx.lineWidth = 2.2 * unit;
          const j = Math.sin(this.time * 40) * 3;
          ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.quadraticCurveTo(mx + j, my - j, anchor.x, anchor.y); ctx.stroke();
        }
        ctx.restore();
      }
      // Canne
      const rod = rodG.rod;
      ctx.save();
      ctx.lineCap = 'round';
      const p0 = rodG.pivot, p1 = rodG.ctrl, p2 = rodG.tip;
      // ombre portée
      ctx.strokeStyle = 'rgba(8, 25, 45, 0.25)';
      ctx.lineWidth = 8.5 * unit;
      ctx.beginPath(); ctx.moveTo(p0.x + 2, p0.y + 3); ctx.quadraticCurveTo(p1.x + 2, p1.y + 3, p2.x + 2, p2.y + 3); ctx.stroke();
      // contour
      ctx.strokeStyle = this.OUT;
      ctx.lineWidth = 7.4 * unit;
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y); ctx.stroke();
      // hampe
      if (rod.glow) { ctx.save(); ctx.shadowColor = rod.glow; ctx.shadowBlur = 14 * unit; }
      ctx.strokeStyle = rod.shaft;
      ctx.lineWidth = 4.4 * unit;
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y); ctx.stroke();
      if (rod.glow) ctx.restore();
      // reflet
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.3 * unit;
      ctx.beginPath(); ctx.moveTo(p0.x - 1, p0.y - 1.5); ctx.quadraticCurveTo(p1.x - 1, p1.y - 1.5, p2.x - 1, p2.y - 1.5); ctx.stroke();
      // poignée
      const g1 = this.qPoint(p0, p1, p2, 0.13);
      ctx.strokeStyle = this.OUT; ctx.lineWidth = 10 * unit;
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(g1.x, g1.y); ctx.stroke();
      ctx.strokeStyle = rod.grip; ctx.lineWidth = 6.4 * unit;
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(g1.x, g1.y); ctx.stroke();
      // moulinet
      const rp = this.qPoint(p0, p1, p2, 0.2);
      ctx.beginPath(); ctx.arc(rp.x, rp.y, 6.2 * unit, 0, TAU);
      ctx.fillStyle = '#f7f1e3'; ctx.fill(); ctx.strokeStyle = this.OUT; ctx.lineWidth = 2.4 * unit; ctx.stroke();
      ctx.beginPath(); ctx.arc(rp.x, rp.y, 2.2 * unit, 0, TAU); ctx.fillStyle = rod.grip; ctx.fill();
      // petit anneau au bout
      ctx.beginPath(); ctx.arc(p2.x, p2.y, 3 * unit, 0, TAU);
      ctx.fillStyle = rod.shaft; ctx.fill(); ctx.strokeStyle = this.OUT; ctx.lineWidth = 1.8 * unit; ctx.stroke();

      // Ligne pendante quand on ne pêche pas
      if (phase === 'idle') {
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.4 * unit;
        const sw = Math.sin(this.time * 1.6) * 4 * unit;
        ctx.beginPath(); ctx.moveTo(p2.x, p2.y); ctx.quadraticCurveTo(p2.x + sw, p2.y + 18 * unit, p2.x + sw * 1.4, p2.y + 34 * unit); ctx.stroke();
        // petit bouchon suspendu
        ctx.beginPath(); ctx.arc(p2.x + sw * 1.4, p2.y + 38 * unit, 4.6 * unit, 0, TAU);
        ctx.fillStyle = '#ff6b57'; ctx.fill(); ctx.strokeStyle = this.OUT; ctx.lineWidth = 1.8 * unit; ctx.stroke();
      }
      ctx.restore();
    },

    /* ---------- BOUCHON, ALERTES, POISSONS VOLANTS ---------- */
    drawBobberAndBadges(ctx, W, H, hy, th) {
      const F = OC.Fishing;
      const phase = F.phase;
      const unit = Math.min(1.15, Math.max(0.72, H / 540));
      if (phase === 'casting' || phase === 'waiting' || phase === 'bite') {
        const b = this.bobberPos();
        // ondulations
        if (!b.inAir) {
          ctx.save();
          for (let i = 0; i < 2; i++) {
            const t = ((this.time * 0.75 + i * 0.5) % 1);
            ctx.strokeStyle = `rgba(255,255,255,${0.42 * (1 - t)})`;
            ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.ellipse(b.x, b.y + 3, 8 + t * 36, 2.5 + t * 10, 0, 0, TAU); ctx.stroke();
          }
          ctx.restore();
        }
        // bouchon
        this.drawBobber(ctx, b.x, b.y, unit, phase === 'bite');
        if (phase === 'bite') {
          // bulle "!"
          const pop = clamp(F.phaseTime / 0.16, 0, 1);
          const by = b.y - 46 * unit - Math.sin(this.time * 10) * 3 * unit;
          const sc = 0.7 + 0.3 * easeOut(pop) + (F.phaseTime > F.BITE_WINDOW - 0.6 ? Math.sin(this.time * 24) * 0.05 : 0);
          ctx.save();
          ctx.translate(b.x + 22 * unit, by);
          ctx.scale(sc, sc);
          ctx.fillStyle = '#fffdf5';
          ctx.strokeStyle = this.OUT; ctx.lineWidth = 3.4 * unit;
          ctx.beginPath();
          ctx.arc(0, 0, 21 * unit, 0, TAU); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-8 * unit, 16 * unit); ctx.lineTo(-14 * unit, 32 * unit); ctx.lineTo(2 * unit, 19 * unit); ctx.closePath();
          ctx.fillStyle = '#fffdf5'; ctx.fill(); ctx.strokeStyle = this.OUT; ctx.lineWidth = 3 * unit; ctx.stroke();
          ctx.fillStyle = '#ff5a45';
          ctx.font = `800 ${Math.round(30 * unit)}px Fredoka, "Trebuchet MS", sans-serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('!', 0, 2 * unit);
          ctx.restore();
          // mini compte à rebours en anneau
          const remain = clamp(1 - F.phaseTime / F.BITE_WINDOW, 0, 1);
          ctx.save();
          ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3.5 * unit;
          ctx.beginPath(); ctx.arc(b.x, b.y - 2 * unit, 27 * unit, 0, TAU); ctx.stroke();
          ctx.strokeStyle = remain > 0.35 ? '#ffd23f' : '#ff5a45'; ctx.lineWidth = 4 * unit; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(b.x, b.y - 2 * unit, 27 * unit, -Math.PI / 2, -Math.PI / 2 + TAU * remain); ctx.stroke();
          ctx.restore();
        }
      } else if (phase === 'fighting' || phase === 'bossIntro') {
        // annexeau autour du point d'accroche
        const p = this.fightBobberPos();
        ctx.save();
        const pulse = 0.6 + 0.4 * Math.sin(this.time * 14);
        ctx.strokeStyle = rgba(th.accent || '#fff', 0.8 * pulse);
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(p.x, p.y, (11 + (F.charge ? 5 * Math.abs(Math.sin(this.time * 20)) : 0)) * unit, 0, TAU); ctx.stroke();
        ctx.restore();
      } else if (phase === 'caught' && F.target) {
        // étoiles autour du poisson qui saute
        const fp = this.fightPos();
        if (!this.reducedMotion) {
          ctx.save();
          for (let i = 0; i < 6; i++) {
            const a = this.time * 2.2 + i * TAU / 6;
            const rr = this.fishSize() * 0.55 + Math.sin(this.time * 6 + i) * 8;
            const sx = fp.x + Math.cos(a) * rr, sy = fp.y + Math.sin(a) * rr * 0.6;
            ctx.fillStyle = i % 2 ? (th.accent || '#ffe38a') : '#ffffff';
            ctx.beginPath();
            for (let k = 0; k < 8; k++) {
              const r = k % 2 === 0 ? 8 : 3;
              const ang = k * Math.PI / 4;
              if (k === 0) ctx.moveTo(sx + Math.cos(ang) * r, sy + Math.sin(ang) * r);
              else ctx.lineTo(sx + Math.cos(ang) * r, sy + Math.sin(ang) * r);
            }
            ctx.closePath(); ctx.fill();
          }
          ctx.restore();
        }
      }
      // Ondulations des effets
      for (const r of this.rings) {
        ctx.save();
        const a = clamp(r.life / r.maxLife, 0, 1);
        ctx.globalAlpha = a * 0.9;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2.2 + a * 1.6;
        ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.36, 0, 0, TAU); ctx.stroke();
        ctx.restore();
      }
    },

    drawBobber(ctx, x, y, unit, biting) {
      ctx.save();
      ctx.translate(x, y);
      if (biting) ctx.rotate(Math.sin(this.time * 22) * 0.25);
      // tige
      ctx.strokeStyle = this.OUT; ctx.lineWidth = 2.6 * unit; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -14 * unit); ctx.lineTo(0, -24 * unit); ctx.stroke();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.arc(0, -25 * unit, 3.6 * unit, 0, TAU); ctx.fill();
      ctx.strokeStyle = this.OUT; ctx.lineWidth = 1.6 * unit; ctx.stroke();
      // corps
      ctx.beginPath(); ctx.arc(0, -10 * unit, 10 * unit, Math.PI, TAU); ctx.closePath();
      ctx.fillStyle = '#ff5a45'; ctx.fill(); ctx.strokeStyle = this.OUT; ctx.lineWidth = 2.6 * unit; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -10 * unit, 10 * unit, 0, Math.PI); ctx.closePath();
      ctx.fillStyle = '#fffdf4'; ctx.fill(); ctx.stroke();
      // reflet
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.ellipse(-3.5 * unit, -15 * unit, 2.6 * unit, 1.6 * unit, -0.4, 0, TAU); ctx.fill();
      ctx.restore();
    },

    /* ---------- PARTICULES & TEXTES FLOTTANTS ---------- */
    drawParticles(ctx, W, H) {
      for (const p of this.particles) {
        const a = clamp(p.life / p.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        if (p.type === 'star') {
          ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          const r = p.r * (0.7 + 0.3 * Math.sin(p.life * 20));
          ctx.beginPath();
          for (let k = 0; k < 8; k++) {
            const rr = k % 2 === 0 ? r * 1.8 : r * 0.7;
            const ang = k * Math.PI / 4;
            if (k === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
            else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
          }
          ctx.closePath(); ctx.fill();
        } else if (p.type === 'puff') {
          ctx.globalAlpha = a * 0.55;
          ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.6 - a * 0.6), 0, TAU); ctx.fill();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.5 + 0.5 * a), 0, TAU); ctx.fill();
        }
        ctx.restore();
      }
      for (const f of this.floaters) {
        const a = clamp(f.life / f.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = Math.min(1, a * 1.8);
        ctx.font = `700 ${f.size}px Fredoka, "Trebuchet MS", sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,35,60,0.65)';
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color || '#ffffff';
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }
    }
  };

  /* ---------- Utilitaires couleurs ---------- */
  function hexToRgb(hex) {
    if (!hex || !hex.startsWith('#')) return null;
    let h = hex.slice(1);
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function shade(hex, amt) {
    const c = hexToRgb(hex); if (!c) return hex;
    const f = v => Math.max(0, Math.min(255, Math.round(v + (amt < 0 ? v * amt : (255 - v) * amt))));
    return `rgb(${f(c[0])}, ${f(c[1])}, ${f(c[2])})`;
  }
  function lighten(hex, amt) { return shade(hex, amt); }

  OC.Scene = Scene;
})();
