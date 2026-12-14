/* ============================================================
   OCÉANIA — Démarrage et boucle principale
   ============================================================ */
(function () {
  let last = 0;
  let started = false;

  function boot() {
    if (started) return;
    started = true;
    OC.State.load();
    const canvas = document.getElementById('sceneCanvas');
    OC.Scene.init(canvas);
    OC.UI.init();

    last = performance.now();
    function loop(now) {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      // Les barres ne baissent pas pendant une fenêtre ouverte (popup de prise, aide…).
      const paused = document.body.classList.contains('modal-open');
      if (!document.hidden && !paused) {
        OC.State.tickVitals(dt);
      }
      // La scène et la pêche continuent même derrière une popup (animation de prise).
      OC.Scene.frame(dt);
      OC.Fishing.update(dt);
      OC.UI.tick(dt);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
