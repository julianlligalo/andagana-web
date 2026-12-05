/* Carrusel de la portada.
   - Avanza solo cada 6 s (no avanza solo si el sistema pide "reducir movimiento").
   - Flechas, puntitos, deslizar con el dedo y flechas del teclado.
   - Se pausa con el mouse encima, al tocarlo o al usar el teclado dentro; luego sigue.
   - La primera imagen carga de inmediato; las demás (data-src) cuando la página termina de cargar.
   - Google Analytics: evento "clic_carrusel" con la diapositiva y el botón (ver js/analitica.js). */
(function () {
  "use strict";
  const raiz = document.querySelector(".carrusel");
  if (!raiz) return;

  const INTERVALO = 6000;
  const REANUDAR_TRAS_TOQUE = 9000;
  const movimientoReducido = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Solo las diapositivas visibles (la de Navidad se oculta fuera de temporada)
  const diapos = Array.from(raiz.querySelectorAll(".diapo")).filter(d => getComputedStyle(d).display !== "none");
  raiz.querySelectorAll(".diapo").forEach(d => { if (!diapos.includes(d)) d.remove(); });
  if (!diapos.length) return;

  const puntos = raiz.querySelector(".carrusel-puntos");
  const total = diapos.length;
  let actual = 0;
  let temporizador = null;
  let pausaHover = false, pausaFoco = false, pausaToque = null;

  function cargarImagenes(d) {
    if (!d) return;
    d.querySelectorAll("img[data-src]").forEach(img => { img.src = img.dataset.src; img.removeAttribute("data-src"); });
  }

  diapos.forEach((d, i) => {
    d.setAttribute("role", "group");
    d.setAttribute("aria-label", (i + 1) + " de " + total);
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", "Ir a la diapositiva " + (i + 1) + ": " + (d.querySelector(".diapo-titulo")?.textContent.replace(/\s+/g, " ").trim() || ""));
    b.addEventListener("click", () => { ir(i); reiniciar(); });
    puntos.appendChild(b);
  });

  function ir(n) {
    actual = (n + total) % total;
    diapos.forEach((d, i) => {
      const activa = i === actual;
      d.classList.toggle("activa", activa);
      d.setAttribute("aria-hidden", activa ? "false" : "true");
      if (activa) d.removeAttribute("inert"); else d.setAttribute("inert", "");
    });
    Array.from(puntos.children).forEach((b, i) => b.setAttribute("aria-current", i === actual ? "true" : "false"));
    cargarImagenes(diapos[actual]);
    cargarImagenes(diapos[(actual + 1) % total]); // la siguiente ya queda lista
  }

  const enPausa = () => pausaHover || pausaFoco || pausaToque !== null || document.hidden;
  function programar() {
    clearTimeout(temporizador);
    if (movimientoReducido || total < 2) return;
    temporizador = setTimeout(() => { if (!enPausa()) ir(actual + 1); programar(); }, INTERVALO);
  }
  const reiniciar = programar;

  raiz.querySelector(".carrusel-flecha.anterior").addEventListener("click", () => { ir(actual - 1); reiniciar(); });
  raiz.querySelector(".carrusel-flecha.siguiente").addEventListener("click", () => { ir(actual + 1); reiniciar(); });
  if (total < 2) raiz.querySelectorAll(".carrusel-flecha, .carrusel-puntos").forEach(e => { e.hidden = true; });

  // Pausa: mouse encima / foco del teclado dentro / toque (se reanuda unos segundos después)
  raiz.addEventListener("mouseenter", () => { pausaHover = true; });
  raiz.addEventListener("mouseleave", () => { pausaHover = false; reiniciar(); });
  raiz.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) pausaFoco = true; });
  raiz.addEventListener("focusout", (e) => { if (!raiz.contains(e.relatedTarget)) { pausaFoco = false; reiniciar(); } });
  function pausarPorToque() {
    clearTimeout(pausaToque);
    pausaToque = setTimeout(() => { pausaToque = null; reiniciar(); }, REANUDAR_TRAS_TOQUE);
  }

  // Deslizar con el dedo (o arrastrar con el mouse)
  let x0 = null, y0 = 0, t0 = 0;
  raiz.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch") pausarPorToque();
    if (e.button !== 0 || e.target.closest(".carrusel-flecha, .carrusel-puntos")) return;
    x0 = e.clientX; y0 = e.clientY; t0 = Date.now();
  });
  raiz.addEventListener("pointerup", (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3 && Date.now() - t0 < 900) {
      ir(actual + (dx < 0 ? 1 : -1));
      reiniciar();
      // evita que el deslizamiento cuente como clic en un botón
      const anular = (c) => { c.preventDefault(); c.stopPropagation(); };
      raiz.addEventListener("click", anular, { capture: true, once: true });
      setTimeout(() => raiz.removeEventListener("click", anular, true), 80);
    }
  });
  raiz.addEventListener("pointercancel", () => { x0 = null; });

  // Teclado: flechas izquierda/derecha cuando el foco está en el carrusel
  raiz.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { ir(actual - 1); reiniciar(); e.preventDefault(); }
    else if (e.key === "ArrowRight") { ir(actual + 1); reiniciar(); e.preventDefault(); }
  });

  document.addEventListener("visibilitychange", () => { if (!document.hidden) reiniciar(); });

  ir(0);
  programar();
  // el resto de las imágenes, cuando ya cargó lo importante
  const cargarTodo = () => setTimeout(() => diapos.forEach(cargarImagenes), 300);
  if (document.readyState === "complete") cargarTodo(); else window.addEventListener("load", cargarTodo);
})();
