/* ============================================================
   OCÉANIA — Poisson-Art : les poissons sont dessinés en vectoriel
   avec Canvas 2D (aucune image externe).
   OC.Art.drawFishAt(ctx, def, x, y, size, opts)
   OC.Art.paint(root)  → remplit tous les <canvas data-fish/data-boss>
   ============================================================ */
(function () {
  const OUT = '#0d2b45';
  const TAU = Math.PI * 2;

  function ellipsePath(ctx, x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU);
  }
  function circlePath(ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.1, r), 0, TAU);
  }
  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
  function starPath(ctx, x, y, r1, r2, points, rot) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? r1 : r2;
      const a = (rot || -Math.PI / 2) + (i * Math.PI) / points;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  function hash(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = ((h << 5) - h + str.charCodeAt(i)) | 0;
    return Math.abs(h);
  }
  function rand(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }

  /* ---------- Helpers de style ---------- */
  function fillStroke(e, fill) {
    const { ctx } = e;
    ctx.fillStyle = fill;
    ctx.fill();
    if (e.sil) return;
    ctx.strokeStyle = e.outline;
    ctx.lineWidth = e.lw;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  function strokeOnly(e, fill, widthMul) {
    if (e.sil) return;
    const { ctx } = e;
    ctx.strokeStyle = fill;
    ctx.lineWidth = e.lw * (widthMul || 1);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  function drawEye(e, x, y, r, grumpy) {
    if (e.sil) return;
    const { ctx } = e;
    circlePath(ctx, x, y, r);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = e.outline;
    ctx.lineWidth = e.lw * 0.72;
    ctx.stroke();
    circlePath(ctx, x + r * 0.16, y + r * 0.06, r * 0.56);
    ctx.fillStyle = OUT;
    ctx.fill();
    circlePath(ctx, x + r * 0.36, y - r * 0.28, r * 0.22);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    if (grumpy) {
      ctx.beginPath();
      ctx.moveTo(x - r * 1.15, y - r * 1.15);
      ctx.lineTo(x + r * 1.1, y - r * 0.62);
      ctx.strokeStyle = e.outline;
      ctx.lineWidth = e.lw * 1.15;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  function drawPattern(e, kind, rx, ry, cx, cy, c) {
    if (!kind || e.sil) return;
    const { ctx, size } = e;
    ctx.save();
    ellipsePath(ctx, cx, cy, rx * 0.97, ry * 0.95);
    ctx.clip();
    if (kind === 'stripes') {
      ctx.fillStyle = c.accent || '#ffffff';
      for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.translate(cx + i * rx * 0.44, cy);
        ctx.rotate(-0.14);
        ctx.fillRect(-rx * 0.095, -ry * 1.4, rx * 0.19, ry * 2.8);
        ctx.restore();
      }
    } else if (kind === 'lines') {
      ctx.strokeStyle = c.accent || '#ffffff';
      ctx.globalAlpha *= 0.75;
      ctx.lineWidth = Math.max(1.1, size * 0.018);
      ctx.lineCap = 'round';
      for (let j = -1; j <= 1; j++) {
        ctx.beginPath();
        ctx.moveTo(cx - rx * 0.85, cy + j * ry * 0.4);
        ctx.quadraticCurveTo(cx, cy + j * ry * 0.4 - ry * 0.16, cx + rx * 0.95, cy + j * ry * 0.4 + ry * 0.04);
        ctx.stroke();
      }
    } else if (kind === 'spots') {
      const spots = [[-0.5, -0.25, 0.13], [0.25, 0.3, 0.11], [-0.08, 0.42, 0.085], [0.42, -0.32, 0.09], [-0.52, 0.32, 0.075], [0.02, -0.5, 0.07], [0.58, 0.25, 0.065]];
      ctx.fillStyle = c.accent || '#ffffff';
      ctx.globalAlpha *= 0.86;
      for (const s of spots) {
        circlePath(ctx, cx + s[0] * rx, cy + s[1] * ry, s[2] * Math.min(rx, ry) * 1.5);
        ctx.fill();
      }
    } else if (kind === 'scales') {
      ctx.strokeStyle = c.accent || '#ffffff';
      ctx.globalAlpha *= 0.55;
      ctx.lineWidth = Math.max(1, size * 0.014);
      const r = Math.max(3, rx * 0.16);
      for (let row = -2; row <= 2; row++) {
        for (let col = -4; col <= 4; col++) {
          const x = cx + col * r * 0.95 + (row % 2 ? r * 0.48 : 0);
          const y = cy + row * r * 0.72;
          ctx.beginPath();
          ctx.arc(x, y, r, 0.15 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
        }
      }
    } else if (kind === 'stars') {
      ctx.fillStyle = c.accent || '#ffffff';
      const pts = [[-0.45, -0.2, 0.16], [0.3, 0.22, 0.13], [-0.08, 0.42, 0.1], [0.42, -0.38, 0.1]];
      for (const s of pts) {
        starPath(ctx, cx + s[0] * rx, cy + s[1] * ry, s[2] * Math.min(rx, ry) * 1.8, s[2] * Math.min(rx, ry) * 0.8, 5);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function finTail(e, x, y, w, h) {
    const { ctx } = e;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - w * 0.55, y - h * 1.1, x - w, y - h);
    ctx.quadraticCurveTo(x - w * 0.62, y, x - w, y + h);
    ctx.quadraticCurveTo(x - w * 0.55, y + h * 1.1, x, y);
    ctx.closePath();
    fillStroke(e, e.fin);
  }

  function sparkle(e, x, y, r, color, alpha) {
    if (e.sil) return;
    const { ctx } = e;
    ctx.save();
    ctx.globalAlpha *= alpha == null ? 0.9 : alpha;
    ctx.fillStyle = color || e.accent;
    starPath(ctx, x, y, r, r * 0.3, 4);
    ctx.fill();
    ctx.restore();
  }

  /* ============================================================
     FORMES DE POISSONS
     ============================================================ */

  /* --- POISSON ROND (clown, perroquet, coffre, lune, lanterne, vampire, mérou) --- */
  function drawRound(e) {
    const { ctx, size, c } = e;
    const rx = size * 0.4, ry = size * 0.29;
    finTail(e, -rx * 0.8, 0, size * 0.25, size * 0.19);
    // Nageoire dorsale
    const dTop = c.tallFins ? 2.25 : (c.huge ? 1.8 : 1.55);
    ctx.beginPath();
    ctx.moveTo(-rx * 0.58, -ry * 0.7);
    ctx.quadraticCurveTo(-rx * 0.28, -ry * dTop, rx * 0.06, -ry * (dTop - 0.25));
    ctx.quadraticCurveTo(rx * 0.28, -ry * 1.18, rx * 0.44, -ry * 0.7);
    ctx.closePath();
    fillStroke(e, e.fin);
    if (c.tallFins) {
      ctx.beginPath();
      ctx.moveTo(-rx * 0.42, ry * 0.7);
      ctx.quadraticCurveTo(0, ry * 2.05, rx * 0.4, ry * 0.68);
      ctx.closePath();
      fillStroke(e, e.fin);
    }
    // Petites épines (vampire, etc.)
    if (c.spiky && !e.sil) {
      for (let i = -3; i <= 3; i++) {
        const bx = i * rx * 0.22;
        const by = -Math.sqrt(Math.max(0, 1 - (bx / rx) * (bx / rx))) * ry + 0.5;
        ctx.beginPath();
        ctx.moveTo(bx - rx * 0.09, by + 2);
        ctx.lineTo(bx - rx * 0.02, by - ry * 0.55);
        ctx.lineTo(bx + rx * 0.09, by + 2);
        ctx.closePath();
        fillStroke(e, e.fin);
      }
    }
    // Corps
    ellipsePath(ctx, 0, 0, rx, ry);
    fillStroke(e, e.body);
    if (!e.sil) {
      ctx.save();
      ellipsePath(ctx, 0, 0, rx, ry);
      ctx.clip();
      ellipsePath(ctx, rx * 0.08, ry * 0.46, rx * 0.9, ry * 0.65);
      ctx.fillStyle = c.belly || e.belly;
      ctx.fill();
      ctx.restore();
      drawPattern(e, c.pattern, rx, ry, 0, 0, c);
      ellipsePath(ctx, 0, 0, rx, ry);
      ctx.strokeStyle = e.outline;
      ctx.lineWidth = e.lw;
      ctx.stroke();
    }
    // Nageoire pectorale
    ctx.save();
    ctx.translate(rx * 0.1, ry * 0.28);
    ctx.rotate(0.5);
    ellipsePath(ctx, 0, 0, size * 0.08, size * 0.04);
    fillStroke(e, e.fin);
    ctx.restore();
    // Visage
    const eyeR = size * (c.huge ? 0.05 : 0.058);
    const ex = rx * (c.lure ? 0.42 : 0.48), ey = -ry * 0.22;
    drawEye(e, ex, ey, eyeR, c.grumpy);
    if (c.grumpy && !e.sil) {
      ctx.beginPath();
      ctx.moveTo(ex - eyeR * 1.2, ey - eyeR * 1.2);
      ctx.lineTo(ex + eyeR * 1.1, ey - eyeR * 0.6);
      ctx.strokeStyle = e.outline;
      ctx.lineWidth = e.lw * 1.2;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    if (!e.sil) {
      ctx.beginPath();
      ctx.moveTo(rx * 0.93, ry * 0.05);
      ctx.quadraticCurveTo(rx * 0.8, ry * 0.24, rx * 0.63, ry * 0.12);
      ctx.strokeStyle = e.outline;
      ctx.lineWidth = e.lw * 0.9;
      ctx.lineCap = 'round';
      ctx.stroke();
      // Jolies joues
      if (!c.huge && !c.fangs) {
        ctx.save();
        ctx.globalAlpha *= 0.28;
        circlePath(ctx, rx * 0.42, ry * 0.22, eyeR * 0.95);
        ctx.fillStyle = '#ff7b8f';
        ctx.fill();
        ctx.restore();
      }
    }
    if (c.fangs && !e.sil) {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 2; i++) {
        const fx = rx * 0.86 - i * rx * 0.17;
        ctx.beginPath();
        ctx.moveTo(fx - size * 0.018, ry * 0.17);
        ctx.lineTo(fx, ry * 0.17 + size * 0.075);
        ctx.lineTo(fx + size * 0.018, ry * 0.17);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (c.lure && !e.sil) {
      ctx.beginPath();
      ctx.moveTo(rx * 0.16, -ry * 0.9);
      ctx.quadraticCurveTo(rx * 0.3, -ry * 2.05, rx * 0.64, -ry * 1.78);
      ctx.strokeStyle = e.outline;
      ctx.lineWidth = Math.max(1.5, size * 0.02);
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.save();
      ctx.shadowColor = c.glow || e.accent;
      ctx.shadowBlur = size * 0.25;
      circlePath(ctx, rx * 0.64, -ry * 1.78, size * 0.068);
      ctx.fillStyle = c.glow || e.accent;
      ctx.fill();
      ctx.restore();
      circlePath(ctx, rx * 0.64, -ry * 1.78, size * 0.068);
      ctx.strokeStyle = e.outline;
      ctx.lineWidth = e.lw * 0.8;
      ctx.stroke();
    }
    if (c.glow && !e.sil) {
      ctx.save();
      ctx.globalAlpha *= 0.35;
      ctx.strokeStyle = c.glow;
      ctx.lineWidth = size * 0.035;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-rx * 0.45, -ry * 0.3);
      ctx.quadraticCurveTo(-rx * 0.1, -ry * 0.95, rx * 0.25, -ry * 0.62);
      ctx.stroke();
      ctx.restore();
    }
  }

  /* --- POISSON ALLONGÉ (sardinelle, bar, barracuda, comète) --- */
  function drawSlim(e, isSword) {
    const { ctx, size, c } = e;
    const rx = size * (isSword ? 0.37 : 0.44), ry = size * (isSword ? 0.16 : 0.155);
    finTail(e, -rx * 0.88, 0, size * 0.23, size * 0.15);
    // Dorsale
    ctx.beginPath();
    ctx.moveTo(-rx * 0.34, -ry * 0.86);
    ctx.quadraticCurveTo(-rx * 0.08, -ry * 2.25, rx * (isSword ? 0.18 : 0.25), -ry * 0.82);
    ctx.closePath();
    fillStroke(e, e.fin);
    // Corps
    ellipsePath(ctx, 0, 0, rx, ry);
    fillStroke(e, e.body);
    if (!e.sil) {
      ctx.save();
      ellipsePath(ctx, 0, 0, rx, ry);
      ctx.clip();
      ellipsePath(ctx, rx * 0.04, ry * 0.55, rx * 0.92, ry * 0.72);
      ctx.fillStyle = c.belly || e.belly;
      ctx.fill();
      ctx.restore();
      drawPattern(e, c.pattern, rx, ry, 0, 0, c);
      ellipsePath(ctx, 0, 0, rx, ry);
      ctx.strokeStyle = e.outline;
      ctx.lineWidth = e.lw;
      ctx.stroke();
    }
    // Nageoire pectorale
    ctx.save();
    ctx.translate(rx * 0.08, ry * 0.3);
    ctx.rotate(0.55);
    ellipsePath(ctx, 0, 0, size * 0.065, size * 0.03);
    fillStroke(e, e.fin);
    ctx.restore();
    drawEye(e, rx * 0.58, -ry * 0.2, size * 0.048);
    // Bouche
    if (!e.sil) {
      ctx.beginPath();
      ctx.moveTo(rx * 0.97, ry * 0.08);
      ctx.quadraticCurveTo(rx * 0.86, ry * 0.26, rx * 0.7, ry * 0.16);
      ctx.strokeStyle = e.outline;
      ctx.lineWidth = e.lw * 0.85;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    if (c.teeth && !e.sil) {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 4; i++) {
        const fx = rx * 0.92 - i * rx * 0.12;
        ctx.beginPath();
        ctx.moveTo(fx - size * 0.013, ry * 0.2);
        ctx.lineTo(fx, ry * 0.2 + size * 0.052);
        ctx.lineTo(fx + size * 0.013, ry * 0.2);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (isSword) {
      // Longue épée
      ctx.beginPath();
      ctx.moveTo(rx * 0.86, -ry * 0.34);
      ctx.lineTo(size * 0.55, -ry * 0.02);
      ctx.lineTo(rx * 0.86, ry * 0.34);
      ctx.closePath();
      fillStroke(e, e.fin);
    }
    if (c.sparkle && !e.sil) {
      const tw = 0.5 + 0.5 * Math.sin(e.time * 4 + 1);
      for (let i = 0; i < 4; i++) {
        sparkle(e, -rx * 0.92 - i * size * 0.085, (i % 2 ? -1 : 1) * size * 0.045 - i * 4, size * (0.032 + (i % 2) * 0.012) * (0.75 + 0.35 * tw), c.glow || e.accent, 0.85 - i * 0.17);
      }
      sparkle(e, rx * 0.15, ry * 0.05, size * 0.035 * (0.7 + 0.5 * tw), '#ffffff', 0.9);
    }
  }

  /* --- POISSON PLAT (dorade, chirurgien, platax) --- */
  function drawFlat(e) {
    const { ctx, size, c } = e;
    const rx = size * 0.35, ry = size * 0.33;
    finTail(e, -rx * 0.8, 0, size * 0.21, size * 0.2);
    // Dorsale et anale
    ctx.beginPath();
    ctx.moveTo(-rx * 0.34, -ry * 0.72);
    ctx.quadraticCurveTo(-rx * 0.02, -ry * 1.75, rx * 0.36, -ry * 0.68);
    ctx.closePath();
    fillStroke(e, e.fin);
    ctx.beginPath();
    ctx.moveTo(-rx * 0.34, ry * 0.72);
    ctx.quadraticCurveTo(-rx * 0.02, ry * 1.75, rx * 0.36, ry * 0.68);
    ctx.closePath();
    fillStroke(e, e.fin);
    // Corps en forme de disque
    ctx.beginPath();
    ctx.moveTo(rx * 1.0, 0);
    ctx.bezierCurveTo(rx * 0.95, -ry * 0.75, rx * 0.45, -ry * 1.02, 0, -ry);
    ctx.bezierCurveTo(-rx * 0.45, -ry * 0.98, -rx * 0.9, -ry * 0.5, -rx * 0.95, 0);
    ctx.bezierCurveTo(-rx * 0.9, ry * 0.5, -rx * 0.45, ry * 0.98, 0, ry);
    ctx.bezierCurveTo(rx * 0.45, ry * 1.02, rx * 0.95, ry * 0.75, rx * 1.0, 0);
    ctx.closePath();
    fillStroke(e, e.body);
    if (!e.sil) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(rx * 1.0, 0);
      ctx.bezierCurveTo(rx * 0.95, -ry * 0.75, rx * 0.45, -ry * 1.02, 0, -ry);
      ctx.bezierCurveTo(-rx * 0.45, -ry * 0.98, -rx * 0.9, -ry * 0.5, -rx * 0.95, 0);
      ctx.bezierCurveTo(-rx * 0.9, ry * 0.5, -rx * 0.45, ry * 0.98, 0, ry);
      ctx.bezierCurveTo(rx * 0.45, ry * 1.02, rx * 0.95, ry * 0.75, rx * 1.0, 0);
      ctx.closePath();
      ctx.clip();
      ellipsePath(ctx, rx * 0.08, ry * 0.5, rx * 0.9, ry * 0.58);
      ctx.fillStyle = c.belly || e.belly;
      ctx.fill();
      ctx.restore();
      drawPattern(e, c.pattern, rx, ry, 0, 0, c);
      ctx.beginPath();
      ctx.moveTo(rx * 1.0, 0);
      ctx.bezierCurveTo(rx * 0.95, -ry * 0.75, rx * 0.45, -ry * 1.02, 0, -ry);
      ctx.bezierCurveTo(-rx * 0.45, -ry * 0.98, -rx * 0.9, -ry * 0.5, -rx * 0.95, 0);
      ctx.bezierCurveTo(-rx * 0.9, ry * 0.5, -rx * 0.45, ry * 0.98, 0, ry);
      ctx.bezierCurveTo(rx * 0.45, ry * 1.02, rx * 0.95, ry * 0.75, rx * 1.0, 0);
      ctx.closePath();
      ctx.strokeStyle = e.outline;
      ctx.lineWidth = e.lw;
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(rx * 0.08, ry * 0.28);
    ctx.rotate(0.55);
    ellipsePath(ctx, 0, 0, size * 0.085, size * 0.035);
    fillStroke(e, e.fin);
    ctx.restore();
    drawEye(e, rx * 0.52, -ry * 0.18, size * 0.055);
    if (!e.sil) {
      ctx.beginPath();
      ctx.moveTo(rx * 0.92, ry * 0.1);
      ctx.quadraticCurveTo(rx * 0.8, ry * 0.27, rx * 0.64, ry * 0.16);
      ctx.strokeStyle = e.outline;
      ctx.lineWidth = e.lw * 0.85;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.save();
      ctx.globalAlpha *= 0.25;
      circlePath(ctx, rx * 0.46, ry * 0.24, size * 0.045);
      ctx.fillStyle = '#ff7b8f';
      ctx.fill();
      ctx.restore();
    }
  }

  /* --- POISSON-VOILE (grande voile dorée) --- */
  function drawSail(e) {
    const { ctx, size, c } = e;
    const rx = size * 0.35, ry = size * 0.19;
    // Grande voile
    ctx.beginPath();
    ctx.moveTo(-rx * 0.72, -ry * 0.7);
    ctx.bezierCurveTo(-rx * 0.8, -ry * 3.5, rx * 0.28, -ry * 3.45, rx * 0.58, -ry * 0.72);
    ctx.closePath();
    fillStroke(e, e.fin);
    if (!e.sil) {
      ctx.save();
      ctx.globalAlpha *= 0.65;
      ctx.strokeStyle = c.accent || '#ffffff';
      ctx.lineWidth = Math.max(1.2, size * 0.016);
      ctx.lineCap = 'round';
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(rx * 0.05 + i * rx * 0.12, -ry * 0.85);
        ctx.quadraticCurveTo(rx * 0.05 + i * rx * 0.24, -ry * 2.0, rx * 0.05 + i * rx * 0.42, -ry * 2.6 + Math.abs(i) * ry * 0.28);
        ctx.stroke();
      }
      ctx.restore();
    }
    finTail(e, -rx * 0.82, 0, size * 0.22, size * 0.2);
    // Nageoire sous le ventre
    ctx.beginPath();
    ctx.moveTo(-rx * 0.25, ry * 0.75);
    ctx.quadraticCurveTo(rx * 0.05, ry * 2.15, rx * 0.38, ry * 0.68);
    ctx.closePath();
    fillStroke(e, e.fin);
    // Corps
    ellipsePath(ctx, 0, 0, rx, ry);
    fillStroke(e, e.body);
    if (!e.sil) {
      ctx.save();
      ellipsePath(ctx, 0, 0, rx, ry);
      ctx.clip();
      ellipsePath(ctx, rx * 0.06, ry * 0.5, rx * 0.9, ry * 0.62);
      ctx.fillStyle = c.belly || e.belly;
      ctx.fill();
      ctx.restore();
      ellipsePath(ctx, 0, 0, rx, ry);
      ctx.strokeStyle = e.outline;
      ctx.lineWidth = e.lw;
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(rx * 0.08, ry * 0.25);
    ctx.rotate(0.5);
    ellipsePath(ctx, 0, 0, size * 0.08, size * 0.035);
    fillStroke(e, e.fin);
    ctx.restore();
    drawEye(e, rx * 0.52, -ry * 0.2, size * 0.052);
    if (!e.sil) {
      ctx.beginPath();
      ctx.moveTo(rx * 0.93, ry * 0.06);
      ctx.quadraticCurveTo(rx * 0.8, ry * 0.25, rx * 0.64, ry * 0.13);
      ctx.strokeStyle = e.outline;
      ctx.lineWidth = e.lw * 0.85;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  /* --- REQUIN (et requin-marteau) --- */
  function drawShark(e) {
    const { ctx, size, c } = e;
    const rx = size * 0.44, ry = size * 0.2;
    // Queue en croissant
    ctx.beginPath();
    ctx.moveTo(-rx * 0.84, 0);
    ctx.quadraticCurveTo(-rx * 1.18, -ry * 0.45, -rx * 1.36, -ry * 1.25);
    ctx.quadraticCurveTo(-rx * 1.02, -ry * 0.3, -rx * 0.92, -ry * 0.08);
    ctx.lineTo(-rx * 0.92, ry * 0.08);
    ctx.quadraticCurveTo(-rx * 1.02, ry * 0.3, -rx * 1.32, ry * 1.1);
    ctx.quadraticCurveTo(-rx * 1.16, ry * 0.42, -rx * 0.84, 0);
    ctx.closePath();
    fillStroke(e, e.fin);
    // Aileron dorsal
    ctx.beginPath();
    ctx.moveTo(-rx * 0.2, -ry * 0.8);
    ctx.quadraticCurveTo(-rx * 0.05, -ry * 2.1, rx * 0.1, -ry * 2.0);
    ctx.lineTo(rx * 0.34, -ry * 0.7);
    ctx.closePath();
    fillStroke(e, e.fin);
    // Aileron pectoral
    ctx.beginPath();
    ctx.moveTo(rx * 0.12, ry * 0.35);
    ctx.quadraticCurveTo(rx * 0.18, ry * 1.25, rx * 0.46, ry * 1.08);
    ctx.quadraticCurveTo(rx * 0.34, ry * 0.62, rx * 0.28, ry * 0.36);
    ctx.closePath();
    fillStroke(e, e.fin);
    const noseX = c.hammer ? rx * 0.72 : rx * 1.0;
    function bodyPath() {
      ctx.beginPath();
      ctx.moveTo(-rx * 0.92, 0);
      ctx.bezierCurveTo(-rx * 0.72, -ry * 0.88, rx * 0.22, -ry * 0.98, noseX, -ry * 0.1);
      ctx.bezierCurveTo(rx * 0.66, ry * 0.78, -rx * 0.3, ry * 0.84, -rx * 0.92, 0);
      ctx.closePath();
    }
    bodyPath();
    fillStroke(e, e.body);
    if (!e.sil) {
      ctx.save();
      bodyPath();
      ctx.clip();
      ellipsePath(ctx, 0, ry * 0.62, rx * 0.95, ry * 0.62);
      ctx.fillStyle = c.belly || e.belly;
      ctx.fill();
      ctx.restore();
      bodyPath();
      ctx.strokeStyle = e.outline;
      ctx.lineWidth = e.lw;
      ctx.stroke();
      // Ouïes
      ctx.strokeStyle = e.outline;
      ctx.globalAlpha *= 0.45;
      ctx.lineWidth = Math.max(1.3, size * 0.018);
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const gx = rx * 0.32 - i * rx * 0.11;
        ctx.beginPath();
        ctx.moveTo(gx, -ry * 0.25);
        ctx.quadraticCurveTo(gx + rx * 0.07, 0, gx, ry * 0.1);
        ctx.stroke();
      }
      ctx.globalAlpha /= 0.45;
    }
    if (c.hammer) {
      // Tête en marteau
      const bw = size * 0.095, bh = ry * 2.25;
      roundRectPath(ctx, rx * 0.62 - bw / 2, -bh / 2, bw, bh, bw * 0.46);
      fillStroke(e, e.body);
      if (!e.sil) {
        // reflet sur le marteau
        ctx.save();
        ctx.globalAlpha *= 0.35;
        roundRectPath(ctx, rx * 0.62 - bw * 0.2, -bh * 0.36, bw * 0.4, bh * 0.72, bw * 0.2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.restore();
        drawEye(e, rx * 0.62, -bh * 0.33, size * 0.042);
        ctx.save();
        ctx.translate(rx * 0.62, bh * 0.33);
        ctx.scale(1, -1);
        drawEye(e, 0, 0, size * 0.042);
        ctx.restore();
        ctx.beginPath();
        ctx.moveTo(rx * 0.2, ry * 0.28);
        ctx.quadraticCurveTo(rx * 0.42, ry * 0.42, rx * 0.6, ry * 0.2);
        ctx.strokeStyle = e.outline;
        ctx.lineWidth = e.lw * 0.85;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    } else {
      drawEye(e, rx * 0.46, -ry * 0.28, size * 0.046);
      if (!e.sil) {
        ctx.beginPath();
        ctx.moveTo(rx * 0.94, ry * 0.08);
        ctx.quadraticCurveTo(rx * 0.8, ry * 0.3, rx * 0.62, ry * 0.2);
        ctx.strokeStyle = e.outline;
        ctx.lineWidth = e.lw * 0.85;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 3; i++) {
          const fx = rx * 0.9 - i * rx * 0.11;
          ctx.beginPath();
          ctx.moveTo(fx - size * 0.015, ry * 0.21);
          ctx.lineTo(fx, ry * 0.21 + size * 0.055);
          ctx.lineTo(fx + size * 0.015, ry * 0.21);
          ctx.closePath();
          ctx.fill();
        }
      }
      // marque dorée sur le côté
      if (!e.sil && c.accent) {
        ctx.save();
        ctx.globalAlpha *= 0.8;
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = size * 0.026;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-rx * 0.35, -ry * 0.32);
        ctx.quadraticCurveTo(rx * 0.05, -ry * 0.52, rx * 0.38, -ry * 0.28);
        ctx.stroke();
        ctx.restore();
      }
    }
    if (c.glow && !e.sil) {
      sparkle(e, -rx * 0.4, -ry * 0.7, size * 0.035, c.glow, 0.7);
    }
  }

  /* --- RAIE MANTA (vue du dessus, tête vers la droite) --- */
  function drawRay(e) {
    const { ctx, size, c } = e;
    const rx = size * 0.15, ry = size * 0.12;
    const H = size * 0.58;
    // Queue
    if (!e.sil) {
      ctx.beginPath();
      ctx.moveTo(-rx * 0.6, 0);
      ctx.quadraticCurveTo(-size * 0.3, -size * 0.02, -size * 0.42, size * 0.07);
      ctx.quadraticCurveTo(-size * 0.56, size * 0.13, -size * 0.64, size * 0.08);
      ctx.strokeStyle = e.outline;
      ctx.lineWidth = Math.max(2.2, size * 0.045);
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = e.fin;
      ctx.lineWidth = Math.max(1.2, size * 0.024);
      ctx.stroke();
    }
    function wing(s) {
      ctx.beginPath();
      ctx.moveTo(rx * 0.86, s * ry * 0.28);
      ctx.bezierCurveTo(rx * 2.2, s * H * 0.58, -size * 0.12, s * H * 0.82, -size * 0.36, s * H * 0.56);
      ctx.bezierCurveTo(-size * 0.5, s * H * 0.36, -size * 0.42, s * H * 0.1, -rx * 0.86, s * ry * 0.14);
      ctx.closePath();
    }
    for (const s of [-1, 1]) {
      wing(s);
      fillStroke(e, e.body);
      if (!e.sil) {
        ctx.save();
        wing(s);
        ctx.clip();
        // reflet clair sur l'aile
        ctx.globalAlpha *= 0.28;
        ctx.strokeStyle = c.belly || e.belly;
        ctx.lineWidth = size * 0.05;
        ctx.beginPath();
        ctx.moveTo(rx * 0.55, s * ry * 0.5);
        ctx.quadraticCurveTo(-size * 0.05, s * H * 0.45, -size * 0.33, s * H * 0.46);
        ctx.stroke();
        ctx.restore();
      }
      // taches lumineuses
      if (!e.sil) {
        ctx.save();
        ctx.fillStyle = c.accent || '#ffffff';
        ctx.globalAlpha *= 0.85;
        const spots = s < 0
          ? [[-0.02, -0.22, 0.032], [-0.15, -0.3, 0.022], [0.12, -0.15, 0.02], [-0.26, -0.24, 0.014]]
          : [[-0.02, 0.22, 0.032], [-0.15, 0.3, 0.022], [0.12, 0.15, 0.02], [-0.26, 0.24, 0.014]];
        for (const p of spots) {
          circlePath(ctx, p[0] * size, p[1] * size, p[2] * size);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    // Corps central
    ctx.beginPath();
    ctx.moveTo(rx * 1.75, 0);
    ctx.quadraticCurveTo(rx * 1.25, -ry * 1.15, 0, -ry * 1.0);
    ctx.quadraticCurveTo(-rx * 1.05, -ry * 0.9, -rx * 1.05, 0);
    ctx.quadraticCurveTo(-rx * 1.05, ry * 0.9, 0, ry * 1.0);
    ctx.quadraticCurveTo(rx * 1.25, ry * 1.15, rx * 1.75, 0);
    ctx.closePath();
    fillStroke(e, e.body);
    if (!e.sil) {
      ctx.save();
      ellipsePath(ctx, rx * 0.25, 0, rx * 1.05, ry * 0.55);
      ctx.fillStyle = c.belly || e.belly;
      ctx.globalAlpha *= 0.35;
      ctx.fill();
      ctx.restore();
      // Cornes du diable (céphalofins)
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(rx * 1.3, s * ry * 0.5);
        ctx.quadraticCurveTo(rx * 1.75, s * ry * 0.9, rx * 2.1, s * ry * 0.75);
        ctx.quadraticCurveTo(rx * 1.7, s * ry * 1.25, rx * 1.05, s * ry * 0.82);
        ctx.closePath();
        fillStroke(e, e.fin);
        drawEye(e, rx * 0.92, s * ry * 0.6, size * 0.038);
      }
      ctx.beginPath();
      ctx.moveTo(rx * 1.62, 0);
      ctx.quadraticCurveTo(rx * 1.45, ry * 0.18, rx * 1.3, 0);
      ctx.strokeStyle = e.outline;
      ctx.lineWidth = e.lw * 0.8;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  /* --- CRISAL / POISSON-CRISTAL --- */
  function drawCrystal(e) {
    const { ctx, size, c } = e;
    const rx = size * 0.38, ry = size * 0.27;
    // Queue cristal
    ctx.beginPath();
    ctx.moveTo(-rx * 0.7, 0);
    ctx.lineTo(-rx * 1.18, -ry * 0.62);
    ctx.lineTo(-rx * 1.02, 0);
    ctx.lineTo(-rx * 1.2, ry * 0.62);
    ctx.closePath();
    fillStroke(e, e.fin);
    // Aileron supérieur
    ctx.beginPath();
    ctx.moveTo(-rx * 0.35, -ry * 0.8);
    ctx.lineTo(-rx * 0.05, -ry * 1.55);
    ctx.lineTo(rx * 0.3, -ry * 0.78);
    ctx.closePath();
    fillStroke(e, e.fin);
    // Aileron inférieur
    ctx.beginPath();
    ctx.moveTo(-rx * 0.2, ry * 0.8);
    ctx.lineTo(rx * 0.02, ry * 1.35);
    ctx.lineTo(rx * 0.3, ry * 0.72);
    ctx.closePath();
    fillStroke(e, e.fin);
    function bodyPath() {
      ctx.beginPath();
      ctx.moveTo(-rx * 0.78, 0);
      ctx.lineTo(-rx * 0.24, -ry);
      ctx.lineTo(rx * 0.46, -ry * 0.8);
      ctx.lineTo(rx * 0.98, 0);
      ctx.lineTo(rx * 0.46, ry * 0.8);
      ctx.lineTo(-rx * 0.24, ry);
      ctx.closePath();
    }
    bodyPath();
    fillStroke(e, e.body);
    if (!e.sil) {
      ctx.save();
      bodyPath();
      ctx.clip();
      // Facettes
      ctx.fillStyle = c.belly || '#ffffff';
      ctx.globalAlpha *= 0.38;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.78, 0);
      ctx.lineTo(-rx * 0.24, -ry);
      ctx.lineTo(rx * 0.46, -ry * 0.8);
      ctx.lineTo(rx * 0.98, 0);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha /= 0.38;
      ctx.strokeStyle = c.accent || '#ffffff';
      ctx.globalAlpha *= 0.55;
      ctx.lineWidth = Math.max(1.2, size * 0.016);
      ctx.beginPath();
      ctx.moveTo(-rx * 0.24, -ry); ctx.lineTo(rx * 0.08, 0); ctx.lineTo(-rx * 0.24, ry);
      ctx.moveTo(rx * 0.08, 0); ctx.lineTo(rx * 0.98, 0);
      ctx.moveTo(rx * 0.46, -ry * 0.8); ctx.lineTo(rx * 0.08, 0); ctx.lineTo(rx * 0.46, ry * 0.8);
      ctx.stroke();
      ctx.restore();
      bodyPath();
      ctx.strokeStyle = e.outline;
      ctx.lineWidth = e.lw;
      ctx.stroke();
    }
    drawEye(e, rx * 0.5, -ry * 0.16, size * 0.05);
    if (!e.sil) {
      ctx.beginPath();
      ctx.moveTo(rx * 0.9, ry * 0.1);
      ctx.lineTo(rx * 0.72, ry * 0.22);
      ctx.strokeStyle = e.outline;
      ctx.lineWidth = e.lw * 0.85;
      ctx.lineCap = 'round';
      ctx.stroke();
      const tw = 0.5 + 0.5 * Math.sin(e.time * 4);
      sparkle(e, -rx * 0.45, -ry * 0.95, size * 0.04 * (0.8 + 0.3 * tw), '#ffffff', 0.95);
      sparkle(e, rx * 0.7, -ry * 0.9, size * 0.03 * (0.8 + 0.3 * tw), c.glow || '#ffffff', 0.9);
      sparkle(e, -rx * 1.35, ry * 0.75, size * 0.028, c.accent || '#ffffff', 0.8);
    }
  }

  /* --- POISSON-ÉTOILE SUPRÊME --- */
  function drawStar(e) {
    const { ctx, size, c } = e;
    const R = size * 0.48;
    const t = 0.25 * Math.sin(e.time * 1.8);
    // Étoile-finition derrière
    ctx.save();
    ctx.rotate(t);
    starPath(ctx, 0, 0, R, R * 0.56, 5, -Math.PI / 2);
    fillStroke(e, e.fin);
    if (!e.sil) {
      ctx.globalAlpha *= 0.35;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.2, size * 0.018);
      starPath(ctx, 0, 0, R * 0.82, R * 0.5, 5, -Math.PI / 2);
      ctx.stroke();
    }
    ctx.restore();
    // Petite queue
    finTail(e, -R * 0.48, 0, size * 0.17, size * 0.14);
    const rx = R * 0.62, ry = R * 0.56;
    ellipsePath(ctx, 0, 0, rx, ry);
    fillStroke(e, e.body);
    if (!e.sil) {
      ctx.save();
      ellipsePath(ctx, 0, 0, rx, ry);
      ctx.clip();
      ellipsePath(ctx, 0, ry * 0.5, rx * 0.92, ry * 0.62);
      ctx.fillStyle = c.belly || e.belly;
      ctx.globalAlpha *= 0.85;
      ctx.fill();
      ctx.restore();
      ellipsePath(ctx, 0, 0, rx, ry);
      ctx.strokeStyle = e.outline;
      ctx.lineWidth = e.lw;
      ctx.stroke();
      // étoiles sur le corps
      ctx.save();
      ellipsePath(ctx, 0, 0, rx, ry);
      ctx.clip();
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha *= 0.8;
      const pts = [[-0.5, -0.25, 0.15], [0.28, -0.38, 0.12], [-0.1, 0.2, 0.1]];
      for (const p of pts) {
        starPath(ctx, p[0] * rx, p[1] * ry, p[2] * Math.min(rx, ry) * 1.7, p[2] * Math.min(rx, ry) * 0.7, 5);
        ctx.fill();
      }
      ctx.restore();
      // yeux
      drawEye(e, rx * 0.42, -ry * 0.16, size * 0.06);
      ctx.save();
      ctx.translate(-rx * 0.08, -ry * 0.16);
      drawEye(e, 0, 0, size * 0.06);
      ctx.restore();
      // sourire
      ctx.beginPath();
      ctx.moveTo(-rx * 0.08, ry * 0.18);
      ctx.quadraticCurveTo(rx * 0.2, ry * 0.44, rx * 0.45, ry * 0.2);
      ctx.strokeStyle = e.outline;
      ctx.lineWidth = e.lw * 0.9;
      ctx.lineCap = 'round';
      ctx.stroke();
      // joues
      ctx.save();
      ctx.globalAlpha *= 0.3;
      circlePath(ctx, rx * 0.2, ry * 0.16, size * 0.045);
      circlePath(ctx, -rx * 0.55, ry * 0.1, size * 0.04);
      ctx.fillStyle = '#ff6b9d';
      ctx.fill();
      ctx.restore();
      const tw = 0.5 + 0.5 * Math.sin(e.time * 5);
      sparkle(e, -R * 0.95, -R * 0.62, size * 0.045 * (0.8 + 0.3 * tw), c.glow || '#fff2a8', 0.95);
      sparkle(e, R * 0.82, -R * 0.78, size * 0.035 * (0.8 + 0.3 * tw), '#ffffff', 0.9);
      sparkle(e, R * 0.72, R * 0.74, size * 0.028, c.glow || '#fff2a8', 0.8);
    }
  }

  /* --- SERPENT / ANGUILLE / DRAGON (corps ondulé) --- */
  function drawWavy(e, variant) {
    const { ctx, size, c, time, def } = e;
    const seed = hash(def.id || variant);
    const baseAmp = variant === 'dragon' ? 0.105 : variant === 'serpent' ? 0.135 : 0.105;
    const waves = variant === 'eel' ? 1.05 : 1.2;
    const phase = variant === 'eel' ? 0.5 + Math.sin(time * 4.5) * 0.65 : (variant === 'dragon' ? 0.9 + Math.sin(time * 3.8) * 0.5 : 1.4 + Math.sin(time * 4.2) * 0.55) + (seed % 7) * 0.03;
    const tailX = -size * 0.5, headX = size * 0.34;
    const amp = size * baseAmp;
    const N = 30;
    const thickBase = size * (variant === 'eel' ? 0.082 : variant === 'serpent' ? 0.105 : 0.088);
    const center = u => {
      const x = tailX + (headX - tailX) * u;
      const env = 0.35 + 0.65 * u;
      return { x, y: Math.sin(u * Math.PI * 2 * waves + phase) * amp * env };
    };
    const half = u => thickBase * (0.16 + 0.84 * Math.pow(u, 0.72));
    const top = [], bot = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const p = center(u);
      top.push([p.x, p.y - half(u)]);
      bot.push([p.x, p.y + half(u)]);
    }
    // Aileron dorsal en pointes (serpent / dragon)
    if (!e.sil && (variant === 'serpent' || variant === 'dragon')) {
      ctx.fillStyle = e.fin;
      for (let i = 3; i < N - 2; i += 2) {
        const u = i / N, p = center(u), h = half(u);
        const spike = h * (variant === 'dragon' ? 0.95 : 0.7);
        ctx.beginPath();
        ctx.moveTo(p.x - size * 0.022, p.y - h * 0.82);
        ctx.lineTo(p.x - size * 0.006, p.y - h - spike);
        ctx.lineTo(p.x + size * 0.028, p.y - h * 0.82);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = e.outline;
        ctx.lineWidth = e.lw * 0.7;
        ctx.stroke();
      }
    }
    // Corps
    ctx.beginPath();
    ctx.moveTo(top[0][0], top[0][1]);
    for (let i = 1; i <= N; i++) ctx.lineTo(top[i][0], top[i][1]);
    for (let i = N; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]);
    ctx.closePath();
    fillStroke(e, e.body);
    if (!e.sil) {
      // Ventre clair
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(top[0][0], top[0][1]);
      for (let i = 1; i <= N; i++) ctx.lineTo(top[i][0], top[i][1]);
      for (let i = N; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]);
      ctx.closePath();
      ctx.clip();
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const u = i / N, p = center(u);
        const y = p.y + half(u) * 0.42;
        if (i === 0) ctx.moveTo(p.x, y); else ctx.lineTo(p.x, y);
      }
      for (let i = N; i >= 0; i--) {
        const u = i / N, p = center(u);
        ctx.lineTo(p.x, p.y + half(u) * 1.3);
      }
      ctx.closePath();
      ctx.fillStyle = c.belly || e.belly;
      ctx.globalAlpha *= 0.85;
      ctx.fill();
      ctx.restore();
      // contour
      ctx.beginPath();
      ctx.moveTo(top[0][0], top[0][1]);
      for (let i = 1; i <= N; i++) ctx.lineTo(top[i][0], top[i][1]);
      for (let i = N; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]);
      ctx.closePath();
      ctx.strokeStyle = e.outline;
      ctx.lineWidth = e.lw;
      ctx.lineJoin = 'round';
      ctx.stroke();
      // Taches lumineuses
      ctx.fillStyle = c.accent || '#ffffff';
      ctx.globalAlpha *= 0.9;
      for (let i = 4; i < N - 1; i += 4) {
        const u = i / N, p = center(u);
        circlePath(ctx, p.x, p.y - half(u) * 0.25, Math.max(1.6, half(u) * 0.34));
        ctx.fill();
      }
      ctx.globalAlpha /= 0.9;
    }
    // Tête
    const hp = center(1);
    const hx = hp.x + size * 0.055, hy = hp.y;
    const hrx = size * (variant === 'eel' ? 0.115 : 0.135), hry = size * (variant === 'eel' ? 0.085 : 0.1);
    ellipsePath(ctx, hx, hy, hrx, hry);
    fillStroke(e, e.body);
    if (!e.sil) {
      // museau clair
      ctx.save();
      ellipsePath(ctx, hx, hy, hrx, hry);
      ctx.clip();
      ellipsePath(ctx, hx + hrx * 0.35, hy + hry * 0.45, hrx * 0.8, hry * 0.55);
      ctx.fillStyle = c.belly || e.belly;
      ctx.globalAlpha *= 0.8;
      ctx.fill();
      ctx.restore();
      ellipsePath(ctx, hx, hy, hrx, hry);
      ctx.strokeStyle = e.outline;
      ctx.lineWidth = e.lw;
      ctx.stroke();
      // bouche
      ctx.beginPath();
      ctx.moveTo(hx + hrx * 0.92, hy + hry * 0.08);
      ctx.quadraticCurveTo(hx + hrx * 0.62, hy + hry * 0.52, hx + hrx * 0.28, hy + hry * 0.36);
      ctx.strokeStyle = e.outline;
      ctx.lineWidth = e.lw * 0.85;
      ctx.lineCap = 'round';
      ctx.stroke();
      // crocs pour le serpent et le dragon
      if (variant !== 'eel') {
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 2; i++) {
          const fx = hx + hrx * 0.72 - i * hrx * 0.26;
          ctx.beginPath();
          ctx.moveTo(fx - size * 0.012, hy + hry * 0.32);
          ctx.lineTo(fx, hy + hry * 0.32 + size * 0.04);
          ctx.lineTo(fx + size * 0.012, hy + hry * 0.32);
          ctx.closePath();
          ctx.fill();
        }
      }
      drawEye(e, hx + hrx * 0.28, hy - hry * 0.26, size * (variant === 'eel' ? 0.04 : 0.046));
      // Cornes / moustaches du dragon
      if (variant === 'dragon') {
        ctx.strokeStyle = e.outline;
        ctx.lineWidth = Math.max(2.2, size * 0.028);
        ctx.lineCap = 'round';
        // cornes
        ctx.beginPath();
        ctx.moveTo(hx - hrx * 0.15, hy - hry * 0.7);
        ctx.quadraticCurveTo(hx - hrx * 0.5, hy - hry * 2.1, hx - hrx * 0.05, hy - hry * 2.5);
        ctx.stroke();
        ctx.strokeStyle = e.fin;
        ctx.lineWidth = Math.max(1.2, size * 0.016);
        ctx.stroke();
        // moustaches
        ctx.strokeStyle = e.outline;
        ctx.lineWidth = Math.max(1.8, size * 0.02);
        ctx.beginPath();
        ctx.moveTo(hx + hrx * 0.8, hy + hry * 0.25);
        ctx.bezierCurveTo(hx + hrx * 1.6, hy + hry * 0.3, hx + hrx * 1.5, hy - hry * 0.8, hx + hrx * 2.1, hy - hry * 0.7);
        ctx.stroke();
        ctx.strokeStyle = e.accent || e.fin;
        ctx.lineWidth = Math.max(1.1, size * 0.012);
        ctx.stroke();
      }
      if (variant === 'serpent') {
        // crête lumineuse
        ctx.beginPath();
        ctx.moveTo(hx - hrx * 0.3, hy - hry * 0.72);
        ctx.quadraticCurveTo(hx - hrx * 0.7, hy - hry * 1.9, hx - hrx * 0.15, hy - hry * 2.2);
        ctx.strokeStyle = c.glow || c.accent || e.fin;
        ctx.lineWidth = Math.max(2, size * 0.032);
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }
  }

  /* ============================================================
     POINT D'ENTRÉE : dessin d'un poisson
     ============================================================ */
  function drawFishAt(ctx, def, x, y, size, opts) {
    opts = opts || {};
    if (!def || !def.colors) return;
    const c = def.colors;
    const sil = opts.silhouette || null;
    const lw = Math.max(1.15, size * 0.021);
    const baseTime = opts.time != null ? opts.time : 0;
    ctx.save();
    ctx.translate(x, y);
    if (opts.rot) ctx.rotate(opts.rot);
    const sc = opts.scale == null ? 1 : opts.scale;
    ctx.scale(sc * (opts.facing == null ? 1 : opts.facing), sc);
    if (opts.alpha != null) ctx.globalAlpha *= opts.alpha;
    const env = {
      ctx, def, size, c, sil, outline: sil || OUT, lw, time: baseTime,
      body: sil || c.body || '#4aa3c7',
      belly: sil || c.belly || '#e8f7ff',
      fin: sil || c.fin || c.body || '#2d7a9c',
      accent: sil || c.accent || '#ffffff'
    };
    if (!sil && c.glow && opts.glow !== false) {
      ctx.shadowColor = c.glow;
      ctx.shadowBlur = Math.min(46, size * 0.22);
    }
    switch (def.shape) {
      case 'slim': drawSlim(env, false); break;
      case 'sword': drawSlim(env, true); break;
      case 'flat': drawFlat(env); break;
      case 'sail': drawSail(env); break;
      case 'shark': drawShark(env); break;
      case 'ray': drawRay(env); break;
      case 'eel': drawWavy(env, 'eel'); break;
      case 'serpent': drawWavy(env, 'serpent'); break;
      case 'dragon': drawWavy(env, 'dragon'); break;
      case 'crystal': drawCrystal(env); break;
      case 'star': drawStar(env); break;
      case 'round':
      default: drawRound(env); break;
    }
    ctx.restore();
  }

  /* Tailles idéales par forme pour les portraits */
  function bestSize(shape, w, h) {
    switch (shape) {
      case 'slim': case 'sword': return Math.min(w * 0.94, h * 0.95);
      case 'flat': return Math.min(w * 0.84, h * 0.78);
      case 'sail': return Math.min(w * 0.84, h * 0.86);
      case 'shark': return Math.min(w * 0.82, h * 0.9);
      case 'ray': return Math.min(w * 0.82, h * 0.84);
      case 'eel': return Math.min(w * 0.9, h * 0.9);
      case 'serpent': return Math.min(w * 0.9, h * 0.84);
      case 'dragon': return Math.min(w * 0.9, h * 0.76);
      case 'crystal': return Math.min(w * 0.8, h * 0.86);
      case 'star': return Math.min(w * 0.8, h * 0.84);
      default: return Math.min(w * 0.84, h * 0.98);
    }
  }

  /* Remplit tous les canvas [data-fish] / [data-boss] d'un conteneur */
  function paint(root) {
    root = root || document;
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    root.querySelectorAll('canvas[data-fish], canvas[data-boss]').forEach(cv => {
      const id = cv.dataset.fish || cv.dataset.boss;
      const def = cv.dataset.boss ? OC.DATA.BOSSES[id] : OC.State.fishById(id);
      if (!def) return;
      const w = Number(cv.dataset.w) || 110;
      const h = Number(cv.dataset.h) || 80;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      const ctx = cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const isBoss = !!cv.dataset.boss;
      let size = bestSize(def.shape, w, h) * (isBoss ? 0.98 : 1);
      let cy = h / 2;
      // Cas particuliers : grandes nageoires ou lanterne lumineuse dépassent sinon du cadre.
      if (def.shape === 'round' && def.colors.tallFins) size *= 0.8;
      if (def.shape === 'round' && def.colors.lure) { size *= 0.82; cy = h * 0.6; }
      if (def.shape === 'sail') cy += h * 0.04;
      const seedTime = 0.7 + ((hash(def.id) % 100) / 100) * 1.3;
      drawFishAt(ctx, def, w / 2, cy, size, { facing: 1, time: seedTime, glow: isBoss });
    });
  }

  OC.Art = { drawFishAt, paint, bestSize };
})();
