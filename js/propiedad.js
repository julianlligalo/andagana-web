/* Ficha de una propiedad: galería, características, mapa del sector, WhatsApp y PDF.
   Solo llegan aquí propiedades Disponibles y con autorización firmada (data/propiedades.js).
   Si el enlace es de una propiedad Separada, Vendida, sin autorización o que no existe,
   se muestra "Esta propiedad ya no está disponible" con 3 similares. */
(function () {
  "use strict";
  const { icono, m2, precioHTML, precioPlano, sinPrecio, areaTerrenoTexto, iconoTipo, nombreTipo, contactoDe, foto, esc, ubicacion, whatsappURL, tarjeta, iniciarComun } = window.AG;
  const TODAS = window.PROPIEDADES || [];
  const RETIRADAS = window.PROPIEDADES_RETIRADAS || [];
  const cfg = window.ANDAGANA || {};
  const id = new URLSearchParams(location.search).get("id");
  const p = TODAS.find(x => x.id === id);
  const raiz = document.getElementById("ficha");

  iniciarComun();

  // similares: mismo cantón, tipo y operación pesan más; luego destacadas
  function similares(ref, excluir) {
    return TODAS
      .filter(x => x.id !== excluir)
      .map(x => ({ x, s: ref ? (x.canton === ref.canton ? 2 : 0) + (x.tipo === ref.tipo ? 1.5 : 0) + (x.operacion === ref.operacion ? .5 : 0) + (ref.sector && x.sector === ref.sector ? 1 : 0) + (x.destacada ? .2 : 0) : (x.destacada ? 1 : 0) }))
      .sort((a, b) => b.s - a.s)
      .slice(0, 3)
      .map(o => o.x);
  }

  if (!p) {
    const ref = RETIRADAS.find(x => x.id === id) || null;
    const lista = similares(ref, id);
    const msg = "Hola Andagana Corporación, abrí el enlace de una propiedad que ya no está disponible" +
      (ref ? " (" + nombreTipo(ref.tipo).toLowerCase() + " en " + ref.canton + ")" : "") + ". ¿Me pueden mostrar opciones similares?";
    const wa = whatsappURL(null, msg);
    document.title = "Propiedad no disponible | Andagana Corporación";
    raiz.innerHTML =
      '<div class="no-disponible aparecer">' +
        '<span class="no-disponible-icono">' + icono(ref ? iconoTipo(ref.tipo) : "casa") + "</span>" +
        "<h1>Esta propiedad ya no está disponible</h1>" +
        "<p>Puede que ya se haya separado o vendido. Escríbenos y te mostramos opciones parecidas" + (ref && ref.canton ? " en " + esc(ref.canton) : "") + ".</p>" +
        '<div class="no-disponible-botones">' +
          '<a class="btn btn-wa" href="' + esc(wa) + '" target="_blank" rel="noopener">' + icono("whatsapp") + "Pedir opciones similares</a>" +
          '<a class="btn btn-borde-navy" href="index.html#propiedades">' + icono("volver") + "Ver todas las propiedades</a>" +
        "</div>" +
      "</div>" +
      (lista.length ? '<section class="relacionadas"><div class="seccion-titulo"><div><span class="eyebrow">Te pueden interesar</span><h2>Propiedades similares</h2></div></div><div class="grilla">' + lista.map(tarjeta).join("") + "</div></section>" : "");
    document.getElementById("wa-cabecera").href = wa;
    document.getElementById("wa-flotante").href = wa;
    if (window.AG_ANALITICA) window.AG_ANALITICA.evento("ver_propiedad_no_disponible", { propiedad_id: id || "", tipo_propiedad: ref ? ref.tipo : "", canton: ref ? ref.canton : "" });
    return;
  }

  document.title = p.titulo + " | Andagana Corporación";

  // Analítica: propiedad abierta (los clics de WhatsApp de esta página llevarán su código)
  window.AG_PROPIEDAD = p;
  if (window.AG_ANALITICA) {
    const datos = {
      codigo_propiedad: p.codigo || "SIN CODIGO",
      propiedad_id: p.id,
      tipo_propiedad: p.tipo,
      canton: p.canton,
      sector: p.sector || "",
      oficina: p.oficina || ""
    };
    if (p.precio != null) datos.precio = p.precio;
    window.AG_ANALITICA.evento("ver_propiedad", datos);
  }
  const wa = whatsappURL(p);
  const fotos = (p.fotos || []).map((_, i) => foto(p, i));
  const area = areaTerrenoTexto(p);
  const esTerreno = p.tipo === "terreno";
  const noAplica = esTerreno ? "No aplica" : "No especificado";
  const contacto = contactoDe(p);
  const conAsesoria = p.financiamiento !== false;

  // ---------- Características con iconos ----------
  const caract = [
    { ic: iconoTipo(p.tipo), t: "Tipo", v: (p.subtipo || nombreTipo(p.tipo)) + (p.operacion === "arriendo" ? " · Arriendo" : ""), ok: true },
    { ic: "garaje", t: "Garaje", v: p.garaje ? (p.garajeDetalle || "Sí") : (esTerreno ? "No aplica" : "No"), ok: !!p.garaje },
    { ic: "servicios", t: "Servicios básicos", v: p.serviciosBasicos ? "Disponibles" : "Consultar", ok: !!p.serviciosBasicos },
    { ic: "vias", t: "Vías de acceso", v: p.viasAcceso || "Consultar", ok: !!p.viasAcceso },
    { ic: "construccion", t: "Área de construcción", v: p.areaConstruccion ? m2(p.areaConstruccion) : noAplica, ok: !!p.areaConstruccion },
    { ic: "area", t: "Área de terreno", v: area || "Consultar", ok: !!area }
  ];
  if (p.habitaciones) caract.push({ ic: "cama", t: "Habitaciones", v: String(p.habitaciones), ok: true });
  if (p.banos) caract.push({ ic: "bano", t: "Baños", v: String(p.banos), ok: true });

  // ---------- Mapa: solo el sector, salvo que la propiedad tenga "coordenadas" (punto exacto autorizado) ----------
  const consultaMapa = [p.sector && p.sector !== p.canton ? p.sector : "", p.canton, p.provincia, "Ecuador"].filter(Boolean).join(", ");
  const mapaSrc = "https://maps.google.com/maps?q=" + (p.coordenadas ? p.coordenadas + "&z=16" : encodeURIComponent(consultaMapa) + "&z=14") + "&hl=es&output=embed";
  const mapaLink = p.coordenadas ? "https://www.google.com/maps?q=" + p.coordenadas : "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(consultaMapa);

  const relacionadas = similares(p, p.id);

  raiz.innerHTML =
    '<nav class="migas" aria-label="Ruta"><a href="index.html#propiedades">' + icono("volver") + "Propiedades</a><span>/</span><span>" + esc(p.canton) + "</span><span>/</span><span>" + esc(p.sector || "") + "</span></nav>" +
    '<div class="ficha-cabecera aparecer">' +
      "<div>" +
        '<div class="ficha-etiquetas">' +
        (conAsesoria ? '<span class="pill pill-plata">' + icono("banco") + "Asesoría para tu financiamiento</span>" : "") +
        (p.destacada ? '<span class="pill pill-dorado">★ Destacada</span>' : "") +
        '<span class="pill pill-navy">' + icono(iconoTipo(p.tipo)) + esc(nombreTipo(p.tipo)) + (p.operacion === "arriendo" ? " · Arriendo" : "") + "</span></div>" +
        "<h1>" + esc(p.titulo) + "</h1>" +
        '<div class="ficha-ubicacion">' + icono("ubicacion") + esc(ubicacion(p)) + (p.provincia ? " · " + esc(p.provincia) : "") + "</div>" +
      "</div>" +
    "</div>" +
    '<div class="ficha-grid">' +
      "<div>" +
        // Galería
        '<div class="galeria aparecer">' +
          '<div class="galeria-principal" id="g-principal">' +
            '<div class="fondo-desenfoque" id="g-fondo"></div>' +
            '<img id="g-img" alt="' + esc(p.titulo) + '">' +
            (fotos.length > 1 ? '<button class="galeria-flecha prev" id="g-prev" aria-label="Foto anterior">' + icono("flechaIzq") + "</button>" +
              '<button class="galeria-flecha next" id="g-next" aria-label="Foto siguiente">' + icono("flechaDer") + "</button>" : "") +
            '<span class="galeria-contador" id="g-contador"></span>' +
            '<button class="galeria-ampliar" id="g-ampliar">' + icono("ampliar") + "Ampliar</button>" +
          "</div>" +
          '<div class="galeria-miniaturas" id="g-minis">' +
            fotos.map((f, i) => '<button type="button" data-i="' + i + '" aria-label="Ver foto ' + (i + 1) + '"><img src="' + esc(f) + '" alt="" loading="lazy"></button>').join("") +
          "</div>" +
        "</div>" +
        // Características
        '<section class="bloque"><h2>Características</h2><div class="caracteristicas">' +
          caract.map(c => '<div class="caract' + (c.ok ? "" : " inactiva") + '"><span class="caract-icono">' + icono(c.ic) + "</span><div><small>" + c.t + "</small><strong>" + esc(c.v) + "</strong></div></div>").join("") +
        "</div>" +
        ((p.caracteristicas || []).length ? '<div class="extras">' + p.caracteristicas.map(t => "<span>" + icono("check") + esc(t) + "</span>").join("") + "</div>" : "") +
        "</section>" +
        // Descripción
        '<section class="bloque"><h2>Descripción</h2><p>' + esc(p.descripcion) + "</p></section>" +
        // Mapa del sector
        '<section class="bloque"><h2>Ubicación</h2>' +
          '<div class="mapa"><iframe src="' + esc(mapaSrc) + '" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="' + (p.coordenadas ? "Mapa de la propiedad en " : "Mapa del sector ") + esc(ubicacion(p)) + '"></iframe></div>' +
          (p.coordenadas
            ? '<a class="btn btn-navy mapa-llegar" href="' + esc(mapaLink) + '" target="_blank" rel="noopener" data-como-llegar>' + icono("mapa") + "Cómo llegar</a>"
            : '<div class="mapa-nota"><span>Ubicación referencial del sector. Te damos la ubicación exacta al agendar tu visita.</span><a href="' + esc(mapaLink) + '" target="_blank" rel="noopener">Abrir en Google Maps ↗</a></div>') +
        "</section>" +
      "</div>" +
      // Lateral de precio
      "<aside>" +
        '<div class="precio-caja aparecer">' +
          '<div class="etq">' + (p.precioEspecial !== false && !sinPrecio(p) ? "PRECIO ESPECIAL" : "PRECIO") + "</div>" +
          '<div class="monto">' + precioHTML(p, true) + "</div>" +
          '<div class="codigo">' + (p.codigo ? "COD: " + esc(p.codigo) : "SIN CÓDIGO") + "</div>" +
          '<div class="resumen">' +
            "<div><small>Terreno</small><strong>" + esc(area || "—") + "</strong></div>" +
            "<div><small>Construcción</small><strong>" + (p.areaConstruccion ? m2(p.areaConstruccion) : "—") + "</strong></div>" +
          "</div>" +
          (conAsesoria ? '<div class="fin">' + icono("banco") + "<div>Asesoría para tu financiamiento<span>Te ayudamos a financiar tu propiedad – tasas desde el 8,5%*</span></div></div>" : "") +
          '<a class="btn btn-wa btn-bloque" href="' + esc(wa) + '" target="_blank" rel="noopener">' + icono("whatsapp") + "Me interesa, escribir por WhatsApp</a>" +
          '<button type="button" class="btn btn-borde-navy btn-bloque btn-pdf" id="btn-pdf-ficha">' + icono("pdf") + "Descargar ficha en PDF</button>" +
          '<div class="tel">' + (contacto.visible ? (contacto.propio ? "WhatsApp" : "Atiende: " + esc(contacto.nombre)) + " · <strong>" + esc(contacto.visible) + "</strong>" : "") + "</div>" +
          (conAsesoria ? '<p class="nota-tasa-chica">' + esc(cfg.notaTasa || "") + "</p>" : "") +
        "</div>" +
      "</aside>" +
    "</div>" +
    (relacionadas.length ? '<section class="relacionadas"><div class="seccion-titulo"><div><span class="eyebrow">También te puede interesar</span><h2>Propiedades similares</h2></div></div><div class="grilla">' + relacionadas.map(tarjeta).join("") + "</div></section>" : "");

  document.getElementById("wa-cabecera").href = wa;
  document.getElementById("wa-flotante").href = wa;
  document.getElementById("btn-pdf-ficha").addEventListener("click", e => window.AG_PDF.ficha(p, e.currentTarget));
  document.body.classList.add("con-barra");
  document.getElementById("barra-movil").innerHTML =
    '<div class="bm-precio"><small>' + (p.precioEspecial !== false && !sinPrecio(p) ? "Precio especial" : "Precio") + " · " + (p.codigo ? "COD " + esc(p.codigo) : "Sin código") + "</small>" + esc(precioPlano(p)) + "</div>" +
    '<a class="btn btn-wa" href="' + esc(wa) + '" target="_blank" rel="noopener">' + icono("whatsapp") + "WhatsApp</a>";

  // ---------- Galería ----------
  let actual = 0;
  const gImg = document.getElementById("g-img");
  const gFondo = document.getElementById("g-fondo");
  const gContador = document.getElementById("g-contador");
  const minis = Array.from(document.querySelectorAll("#g-minis button"));
  const visor = document.getElementById("visor");
  const vImg = document.getElementById("visor-img");

  function mostrar(i) {
    actual = (i + fotos.length) % fotos.length;
    gImg.src = fotos[actual];
    gFondo.style.backgroundImage = 'url("' + fotos[actual] + '")';
    gContador.textContent = (actual + 1) + " / " + fotos.length;
    minis.forEach((b, j) => b.setAttribute("aria-current", j === actual));
    const m = minis[actual];
    if (m) m.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
    if (visor.classList.contains("abierto")) pintarVisor();
    // precarga la siguiente
    const sig = new Image(); sig.src = fotos[(actual + 1) % fotos.length];
  }
  function pintarVisor() {
    vImg.src = fotos[actual];
    document.getElementById("visor-contador").textContent = (actual + 1) + " / " + fotos.length;
  }
  function abrirVisor() { visor.classList.add("abierto"); pintarVisor(); document.body.style.overflow = "hidden"; }
  function cerrarVisor() { visor.classList.remove("abierto"); document.body.style.overflow = ""; }

  minis.forEach(b => b.addEventListener("click", () => mostrar(Number(b.dataset.i))));
  const prev = document.getElementById("g-prev"), next = document.getElementById("g-next");
  if (prev) prev.addEventListener("click", e => { e.stopPropagation(); mostrar(actual - 1); });
  if (next) next.addEventListener("click", e => { e.stopPropagation(); mostrar(actual + 1); });
  document.getElementById("g-principal").addEventListener("click", abrirVisor);

  const vc = document.getElementById("visor-cerrar"), vp = document.getElementById("visor-prev"), vn = document.getElementById("visor-next");
  vc.innerHTML = icono("cerrar"); vp.innerHTML = icono("flechaIzq"); vn.innerHTML = icono("flechaDer");
  vc.addEventListener("click", cerrarVisor);
  vp.addEventListener("click", () => mostrar(actual - 1));
  vn.addEventListener("click", () => mostrar(actual + 1));
  visor.addEventListener("click", e => { if (e.target === visor) cerrarVisor(); });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") cerrarVisor();
    if (e.key === "ArrowLeft") mostrar(actual - 1);
    if (e.key === "ArrowRight") mostrar(actual + 1);
  });

  // deslizar con el dedo
  function deslizar(el) {
    let x0 = null;
    el.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true });
    el.addEventListener("touchend", e => {
      if (x0 == null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) mostrar(actual + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }
  deslizar(document.getElementById("g-principal"));
  deslizar(visor);

  mostrar(0);
})();
