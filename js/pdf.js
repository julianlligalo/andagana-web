/* PDF de una propiedad (ficha) y del catálogo, generados en el navegador (también en el celular).
   Usa jsPDF y qrcode-generator, que se cargan solo al tocar el botón.
   Diseño de impresión: logo, fotos, datos, características, precio, código, contacto,
   dirección web y código QR a la ficha. Sin menús ni botones. */
(function () {
  "use strict";
  const LIBS = {
    jspdf: "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",
    qr: "https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js"
  };
  const NAVY = [10, 26, 69], NAVY2 = [24, 50, 116], ORO = [200, 169, 107], ORO_CLARO = [240, 220, 172];
  const TINTA = [14, 22, 48], GRIS = [74, 86, 114], PLATA = [205, 211, 220], FONDO = [243, 245, 248];
  const M = 14, ANCHO = 182, PAG_AN = 210, PAG_AL = 297;

  // ---------- Carga de librerías e imágenes ----------
  const cargadas = {};
  function cargarScript(url) {
    if (!cargadas[url]) {
      cargadas[url] = new Promise((ok, mal) => {
        const s = document.createElement("script");
        s.src = url; s.async = true;
        s.onload = ok; s.onerror = () => { delete cargadas[url]; mal(new Error("No se pudo cargar " + url)); };
        document.head.appendChild(s);
      });
    }
    return cargadas[url];
  }
  const librerias = () => Promise.all([cargarScript(LIBS.jspdf), cargarScript(LIBS.qr)]);

  function cargarImagen(url) {
    return new Promise((ok, mal) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = () => mal(new Error("Imagen no disponible: " + url));
      img.src = url;
    });
  }
  async function esVertical(url) {
    try { const i = await cargarImagen(url); return i.naturalHeight > i.naturalWidth; } catch (e) { return false; }
  }
  // recorta la foto para llenar un recuadro (como object-fit: cover) y la comprime;
  // con "completa" la muestra entera, sobre un fondo desenfocado de la misma foto
  async function foto(url, anchoMm, altoMm, px, completa) {
    try {
      const img = await cargarImagen(url);
      const c = document.createElement("canvas");
      c.width = px; c.height = Math.round(px * altoMm / anchoMm);
      const ctx = c.getContext("2d");
      const esc = Math.max(c.width / img.naturalWidth, c.height / img.naturalHeight);
      const w = img.naturalWidth * esc, h = img.naturalHeight * esc;
      ctx.fillStyle = "#e4e8ee"; ctx.fillRect(0, 0, c.width, c.height);
      if (completa) {
        const mini = document.createElement("canvas"); mini.width = 24; mini.height = Math.max(1, Math.round(24 * c.height / c.width));
        const k = mini.width / c.width;
        mini.getContext("2d").drawImage(img, (c.width - w) / 2 * k, (c.height - h) / 2 * k, w * k, h * k);
        ctx.imageSmoothingQuality = "high"; ctx.drawImage(mini, 0, 0, c.width, c.height);
        ctx.fillStyle = "rgba(10,26,69,.6)"; ctx.fillRect(0, 0, c.width, c.height);
        const e2 = Math.min(c.width / img.naturalWidth, c.height / img.naturalHeight), w2 = img.naturalWidth * e2, h2 = img.naturalHeight * e2;
        ctx.drawImage(img, (c.width - w2) / 2, (c.height - h2) / 2, w2, h2);
      } else ctx.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h);
      return c.toDataURL("image/jpeg", 0.72);
    } catch (e) { return null; }
  }
  let logoCache = null;
  async function logo() {
    if (logoCache) return logoCache;
    try {
      const img = await cargarImagen("img/logo-icono.png");
      const c = document.createElement("canvas");
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0);
      logoCache = { data: c.toDataURL("image/jpeg", 0.92), prop: img.naturalWidth / img.naturalHeight };
    } catch (e) { logoCache = null; }
    return logoCache;
  }

  // ---------- Utilidades ----------
  const cfg = () => window.ANDAGANA || {};
  const base = () => new URL(".", location.href).href;
  const urlFicha = p => base() + "propiedad.html?id=" + encodeURIComponent(p.id);
  const webCorta = () => base().replace(/^https?:\/\//, "").replace(/\/$/, "");
  // jsPDF usa fuentes estándar: se cambian caracteres que no puede dibujar
  const limpio = s => String(s == null ? "" : s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^\x00-\xFF€–—•…]/gu, "").replace(/\s+/g, " ").trim();
  function fecha() {
    const meses = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
    const d = new Date();
    return d.getDate() + " de " + meses[d.getMonth()] + " de " + d.getFullYear();
  }
  function evento(datos) { if (window.AG_ANALITICA) window.AG_ANALITICA.evento("descarga_pdf", datos); }

  function qr(doc, texto, x, y, tam) {
    const q = window.qrcode(0, "M");
    q.addData(texto); q.make();
    const n = q.getModuleCount(), borde = 2, celda = tam / (n + borde * 2);
    doc.setFillColor(255, 255, 255); doc.rect(x, y, tam, tam, "F");
    doc.setFillColor(0, 0, 0);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (q.isDark(r, c)) doc.rect(x + (c + borde) * celda, y + (r + borde) * celda, celda + 0.02, celda + 0.02, "F");
    }
  }
  function texto(doc, t, x, y, o) {
    o = o || {};
    doc.setFont("helvetica", o.negrita ? "bold" : "normal");
    doc.setFontSize(o.tam || 10);
    doc.setTextColor.apply(doc, o.color || TINTA);
    if (o.ancho) {
      let lineas = doc.splitTextToSize(limpio(t), o.ancho);
      if (o.maxLineas && lineas.length > o.maxLineas) {
        lineas = lineas.slice(0, o.maxLineas);
        lineas[lineas.length - 1] = lineas[lineas.length - 1].replace(/\s*\S*$/, "") + "…";
      }
      doc.text(lineas, x, y, { align: o.alinear || "left", lineHeightFactor: o.interlineado || 1.25 });
      return lineas.length * (o.tam || 10) * 0.3528 * (o.interlineado || 1.25);
    }
    doc.text(limpio(t), x, y, { align: o.alinear || "left", charSpace: o.espaciado || 0 });
    return (o.tam || 10) * 0.3528 * 1.25;
  }

  // ---------- Partes comunes ----------
  function cabecera(doc, lg, derecha1, derecha2) {
    doc.setFillColor.apply(doc, NAVY); doc.rect(0, 0, PAG_AN, 24, "F");
    doc.setFillColor.apply(doc, ORO); doc.rect(0, 24, PAG_AN, 1.1, "F");
    doc.setFillColor(255, 255, 255); doc.roundedRect(M, 5, 14, 14, 2.5, 2.5, "F");
    if (lg) { const h = 11.5 / lg.prop; doc.addImage(lg.data, "JPEG", M + 1.25, 12 - h / 2, 11.5, h); }
    texto(doc, "ANDAGANA", M + 18, 12.6, { negrita: true, tam: 15, color: [255, 255, 255], espaciado: 0.6 });
    texto(doc, "CORPORACIÓN", M + 18, 17.4, { tam: 6.5, color: PLATA, espaciado: 1.6 });
    if (derecha1) texto(doc, derecha1, PAG_AN - M, 11, { tam: 7.5, color: PLATA, alinear: "right" });
    if (derecha2) texto(doc, derecha2, PAG_AN - M, 17.5, { negrita: true, tam: 12, color: ORO_CLARO, alinear: "right" });
  }

  // Créditos al pie de cada página: el año se actualiza solo; el nombre es un enlace a WhatsApp
  const WA_AUTOR = "https://wa.me/593982011648?text=" + encodeURIComponent("Hola, vi la página de Corporación Andagana y quiero información sobre una página web");
  function creditos(doc, y) {
    const cx = PAG_AN / 2, tam = 6.2;
    texto(doc, "© " + new Date().getFullYear() + " Corporación Andagana. Todos los derechos reservados.", cx, y, { tam: tam, color: PLATA, alinear: "center" });
    const a = "Diseño y desarrollo web: ", b = "Ing. Julián Lligalo, MBA";
    doc.setFont("helvetica", "normal"); doc.setFontSize(tam);
    const wa = doc.getTextWidth(a), wb = doc.getTextWidth(b), x0 = cx - (wa + wb) / 2, y2 = y + 2.9;
    texto(doc, a, x0, y2, { tam: tam, color: PLATA });
    texto(doc, b, x0 + wa, y2, { tam: tam, color: ORO_CLARO });
    doc.setDrawColor.apply(doc, ORO_CLARO); doc.setLineWidth(0.1); doc.line(x0 + wa, y2 + 0.5, x0 + wa + wb, y2 + 0.5);
    doc.link(x0 + wa, y2 - 2.2, wb, 3, { url: WA_AUTOR });
  }

  function pie(doc, p) {
    const c = cfg();
    const of = (c.oficinas || []).find(o => o.id === p.oficina) || (c.oficinas || [])[0] || {};
    const ct = window.AG.contactoDe(p);
    const y0 = 252;
    doc.setFillColor.apply(doc, ORO); doc.rect(0, y0 - 1.1, PAG_AN, 1.1, "F");
    doc.setFillColor.apply(doc, NAVY); doc.rect(0, y0, PAG_AN, PAG_AL - y0, "F");
    texto(doc, "¿Te interesa? Escríbenos o agenda tu visita", M, y0 + 8, { negrita: true, tam: 11, color: [255, 255, 255] });
    texto(doc, (ct.propio ? "WhatsApp: " : "WhatsApp " + ct.nombre + ": ") + (ct.visible || c.whatsappVisible || ""), M, y0 + 14.5, { tam: 9.5, color: ORO_CLARO, negrita: true });
    texto(doc, (of.direccion || ""), M, y0 + 19.5, { tam: 7.8, color: PLATA, ancho: 140, maxLineas: 1 });
    texto(doc, "Fotos y detalles: " + webCorta() + (p ? "/propiedad.html?id=" + p.id : ""), M, y0 + 24.5, { tam: 7.2, color: PLATA, ancho: 140, maxLineas: 1 });
    texto(doc, c.eslogan || "Financiamos oportunidades, entregamos hogares.", M, y0 + 30, { tam: 7.5, color: ORO, negrita: true });
    qr(doc, p ? urlFicha(p) : base(), PAG_AN - M - 25, y0 + 4, 25);
    texto(doc, "Escanea para ver la ficha", PAG_AN - M - 12.5, y0 + 32.5, { tam: 5.8, color: PLATA, alinear: "center" });
    doc.setDrawColor.apply(doc, NAVY2); doc.setLineWidth(0.2); doc.line(M, y0 + 34.6, PAG_AN - M, y0 + 34.6);
    creditos(doc, y0 + 37.8);
  }

  // ---------- Página de una propiedad ----------
  async function paginaPropiedad(doc, p, lg) {
    const AG = window.AG, c = cfg();
    cabecera(doc, lg, "FICHA DE PROPIEDAD", p.codigo ? "COD: " + p.codigo : "");
    let y = 33;
    y += texto(doc, p.titulo, M, y, { negrita: true, tam: 16, color: NAVY, ancho: ANCHO, maxLineas: 2, interlineado: 1.15 });
    texto(doc, AG.ubicacion(p) + (p.provincia ? " · " + p.provincia : "") + " · " + (p.subtipo || AG.nombreTipo(p.tipo)) + (p.operacion === "arriendo" ? " en arriendo" : " en venta"), M, y + 0.5, { tam: 9.5, color: GRIS });
    y += 4;

    // Fotos: principal + hasta 3 pequeñas
    const fotos = (p.fotos || []).map((_, i) => AG.foto(p, i));
    // con una o dos fotos y la principal vertical (p. ej. un plano de lotes), van enteras, más altas y lado a lado
    const completa = fotos.length <= 2 && fotos.length > 0 && await esVertical(fotos[0]);
    const doble = completa && fotos.length === 2, anchoP = doble ? (ANCHO - 2.5) / 2 : ANCHO;
    const altoP = completa ? 112 : 82;
    const principal = fotos[0] ? await foto(fotos[0], anchoP, altoP, completa && !doble ? 1600 : 1100, completa) : null;
    if (principal) doc.addImage(principal, "JPEG", M, y, anchoP, altoP);
    else { doc.setFillColor.apply(doc, FONDO); doc.rect(M, y, anchoP, altoP, "F"); }
    if (doble) {
      const segunda = await foto(fotos[1], anchoP, altoP, 1100, true);
      if (segunda) doc.addImage(segunda, "JPEG", M + anchoP + 2.5, y, anchoP, altoP);
    }
    y += altoP + 2.5;
    const extra = doble ? [] : fotos.slice(1, 4);
    if (extra.length) {
      const gap = 2.5, w = (ANCHO - gap * 2) / 3, h = 27;
      for (let i = 0; i < extra.length; i++) {
        const d = await foto(extra[i], w, h, 420);
        if (d) doc.addImage(d, "JPEG", M + i * (w + gap), y, w, h);
      }
      y += h + 6;
    } else y += 4;

    // Columna derecha: precio y asesoría
    const xd = 132, wd = PAG_AN - M - xd, yd = y;
    const especial = p.precioEspecial !== false && !AG.sinPrecio(p);
    doc.setFillColor.apply(doc, NAVY); doc.roundedRect(xd, yd, wd, 33, 3, 3, "F");
    texto(doc, especial ? "PRECIO ESPECIAL" : "PRECIO", xd + 5, yd + 7.5, { tam: 7.5, color: ORO_CLARO, negrita: true, espaciado: 0.8 });
    texto(doc, AG.precioPlano(p), xd + 5, yd + 17, { tam: AG.precioPlano(p).length > 13 ? 13 : 18, negrita: true, color: [255, 255, 255] });
    texto(doc, p.codigo ? "Código: " + p.codigo : "Sin código", xd + 5, yd + 26, { tam: 8.5, color: PLATA });
    let yr = yd + 37;
    if (p.financiamiento !== false) {
      doc.setFillColor.apply(doc, FONDO); doc.setDrawColor.apply(doc, ORO); doc.setLineWidth(0.4);
      doc.roundedRect(xd, yr, wd, 41, 3, 3, "FD");
      texto(doc, "Asesoría para tu financiamiento", xd + 4, yr + 6.5, { negrita: true, tam: 9, color: NAVY });
      texto(doc, "Te ayudamos a financiar tu propiedad – tasas desde el 8,5%*", xd + 4, yr + 11.5, { tam: 8, color: TINTA, ancho: wd - 8 });
      texto(doc, c.notaTasa || "", xd + 4, yr + 20, { tam: 5.9, color: GRIS, ancho: wd - 8, maxLineas: 7 });
      yr += 45;
    }

    // Columna izquierda: datos y características
    const wi = xd - M - 6;
    texto(doc, "Características", M, y + 3, { negrita: true, tam: 11, color: NAVY });
    let yi = y + 8;
    const area = AG.areaTerrenoTexto(p);
    const datos = [
      ["Área de terreno", area || "Consultar"],
      ["Construcción", p.areaConstruccion ? AG.m2(p.areaConstruccion) : (p.tipo === "terreno" ? "No aplica" : "—")],
      ["Tipo", (p.subtipo || AG.nombreTipo(p.tipo)) + (p.operacion === "arriendo" ? " · Arriendo" : "")]
    ];
    if (p.habitaciones) datos.push(["Habitaciones", String(p.habitaciones)]);
    if (p.banos) datos.push(["Baños", String(p.banos)]);
    datos.push(["Garaje", p.garaje ? (p.garajeDetalle || "Sí") : (p.tipo === "terreno" ? "No aplica" : "No")]);
    datos.push(["Servicios básicos", p.serviciosBasicos ? "Disponibles" : "Consultar"]);
    datos.push(["Vías de acceso", p.viasAcceso || "Consultar"]);
    const col = 3, wc = wi / col;
    datos.slice(0, 9).forEach((d, i) => {
      const cx = M + (i % col) * wc, cy = yi + Math.floor(i / col) * 11.5;
      texto(doc, d[0].toUpperCase(), cx, cy + 3, { tam: 6.3, color: GRIS, espaciado: 0.3 });
      texto(doc, d[1], cx, cy + 7.3, { tam: 8.6, negrita: true, color: TINTA, ancho: wc - 3, maxLineas: 1 });
    });
    yi += Math.ceil(Math.min(datos.length, 9) / col) * 11.5 + 1;
    const extras = (p.caracteristicas || []).slice(0, 8);
    if (extras.length) {
      doc.setDrawColor.apply(doc, PLATA); doc.setLineWidth(0.2); doc.line(M, yi, M + wi, yi);
      yi += 4.5;
      extras.forEach((t, i) => {
        const cx = M + (i % 2) * (wi / 2), cy = yi + Math.floor(i / 2) * 4.6;
        doc.setFillColor.apply(doc, ORO); doc.circle(cx + 1, cy - 1, 0.8, "F");
        texto(doc, t, cx + 3.5, cy, { tam: 8, color: TINTA, ancho: wi / 2 - 5, maxLineas: 1 });
      });
      yi += Math.ceil(extras.length / 2) * 4.6 + 2;
    }
    // Descripción: lo que quepa hasta el pie
    const limite = 246;
    if (p.descripcion && yi < limite - 10) {
      texto(doc, "Descripción", M, yi + 3, { negrita: true, tam: 10, color: NAVY });
      const lineas = Math.max(1, Math.floor((limite - (yi + 8)) / 3.9));
      texto(doc, p.descripcion, M, yi + 8, { tam: 8.6, color: GRIS, ancho: wi, maxLineas: lineas, interlineado: 1.3 });
    }
    pie(doc, p);
  }

  function nuevoDoc() {
    const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4", compress: true });
    doc.setProperties({ title: "Andagana Corporación", author: "Corporación Andagana", creator: "Corporación Andagana" });
    return doc;
  }
  function nombreArchivo(t) {
    return t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70) + ".pdf";
  }
  function ocupado(btn, txt) {
    if (!btn) return () => {};
    const antes = btn.innerHTML;
    btn.disabled = true; btn.classList.add("generando");
    btn.setAttribute("aria-busy", "true");
    const poner = t => { btn.textContent = t; };
    poner(txt);
    ocupado.poner = poner;
    return () => { btn.innerHTML = antes; btn.disabled = false; btn.classList.remove("generando"); btn.removeAttribute("aria-busy"); };
  }
  function error(e) {
    console.error(e);
    alert("No se pudo crear el PDF. Revisa tu conexión a internet e inténtalo otra vez.");
  }

  // ---------- Ficha ----------
  async function ficha(p, btn) {
    const listo = ocupado(btn, "Preparando PDF…");
    try {
      await librerias();
      const doc = nuevoDoc();
      await paginaPropiedad(doc, p, await logo());
      doc.save(nombreArchivo("andagana-" + (p.codigo || "") + "-" + p.titulo));
      evento({ tipo_pdf: "ficha", codigo_propiedad: p.codigo || "SIN CODIGO", propiedad_id: p.id });
    } catch (e) { error(e); } finally { listo(); }
  }

  // ---------- Catálogo ----------
  function portada(doc, lg, total, filtros) {
    const c = cfg();
    doc.setFillColor.apply(doc, NAVY); doc.rect(0, 0, PAG_AN, PAG_AL, "F");
    doc.setFillColor.apply(doc, NAVY2); doc.circle(PAG_AN + 10, -10, 95, "F");
    doc.setFillColor.apply(doc, NAVY); doc.circle(PAG_AN + 10, -10, 70, "F");
    doc.setFillColor.apply(doc, ORO); doc.rect(0, PAG_AL - 3, PAG_AN, 3, "F");
    doc.setFillColor(255, 255, 255); doc.roundedRect(PAG_AN / 2 - 22, 52, 44, 44, 7, 7, "F");
    if (lg) { const w = 36, h = w / lg.prop; doc.addImage(lg.data, "JPEG", PAG_AN / 2 - w / 2, 74 - h / 2, w, h); }
    texto(doc, "ANDAGANA", PAG_AN / 2, 116, { negrita: true, tam: 34, color: [255, 255, 255], alinear: "center", espaciado: 2 });
    texto(doc, "CORPORACIÓN", PAG_AN / 2, 125, { tam: 10, color: PLATA, alinear: "center", espaciado: 4 });
    doc.setFillColor.apply(doc, ORO); doc.rect(PAG_AN / 2 - 20, 133, 40, 0.8, "F");
    texto(doc, "Catálogo de propiedades", PAG_AN / 2, 148, { negrita: true, tam: 22, color: ORO_CLARO, alinear: "center" });
    texto(doc, total + (total === 1 ? " propiedad disponible" : " propiedades disponibles") + " · " + fecha(), PAG_AN / 2, 158, { tam: 11, color: [255, 255, 255], alinear: "center" });
    if (filtros) texto(doc, "Búsqueda: " + filtros, PAG_AN / 2, 166, { tam: 9.5, color: PLATA, alinear: "center", ancho: 160, maxLineas: 2 });
    texto(doc, "Te ayudamos a financiar tu propiedad – tasas desde el 8,5%*", PAG_AN / 2, 184, { negrita: true, tam: 11, color: [255, 255, 255], alinear: "center" });
    texto(doc, c.notaTasa || "", PAG_AN / 2, 190, { tam: 7, color: PLATA, alinear: "center", ancho: 150 });
    // oficinas
    let y = 212;
    (c.oficinas || []).forEach((o, i) => {
      const x = M + i * (ANCHO / 2);
      texto(doc, o.nombre, x, y, { negrita: true, tam: 10, color: ORO_CLARO });
      texto(doc, "WhatsApp: " + (o.telefonoVisible || o.telefono), x, y + 5.5, { tam: 9, color: [255, 255, 255] });
      texto(doc, o.direccion, x, y + 10.5, { tam: 7.8, color: PLATA, ancho: ANCHO / 2 - 8, maxLineas: 3 });
    });
    qr(doc, base(), PAG_AN / 2 - 13, 245, 26);
    texto(doc, webCorta(), PAG_AN / 2, 276, { tam: 8.5, color: [255, 255, 255], alinear: "center" });
    texto(doc, c.eslogan || "Financiamos oportunidades, entregamos hogares.", PAG_AN / 2, 284, { tam: 9, color: ORO, alinear: "center", negrita: true });
    creditos(doc, 288.6);
  }

  async function catalogo(lista, filtros, btn) {
    const listo = ocupado(btn, "Preparando catálogo…");
    try {
      await librerias();
      const doc = nuevoDoc();
      const lg = await logo();
      portada(doc, lg, lista.length, filtros);
      for (let i = 0; i < lista.length; i++) {
        if (ocupado.poner) ocupado.poner("Creando PDF… " + (i + 1) + " de " + lista.length);
        doc.addPage();
        await paginaPropiedad(doc, lista[i], lg);
        texto(doc, (i + 2) + " / " + (lista.length + 1), PAG_AN - M, 258.5, { tam: 6.5, color: GRIS, alinear: "right" });
      }
      doc.save("catalogo-andagana" + (filtros ? "-" + nombreArchivo(filtros).replace(/\.pdf$/, "") : "") + ".pdf");
      evento({ tipo_pdf: "catalogo", cantidad: lista.length, filtros: filtros || "sin filtros" });
    } catch (e) { error(e); } finally { listo(); }
  }

  window.AG_PDF = { ficha, catalogo };
})();
