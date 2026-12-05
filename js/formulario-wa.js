/* Formularios que se envían por WhatsApp en dos pasos ("Recomienda y gana" y "Publica tu propiedad").
   Paso 1 -> WhatsApp principal (593992674556)
   Paso 2 -> copia al asesor (593982011648)
   No se guarda nada en un servidor: los datos solo viajan en el mensaje de WhatsApp.
   El estado del envío se recuerda en esta pestaña (sessionStorage) para que, al volver
   de WhatsApp, la página muestre el paso 2 aunque el navegador la haya recargado.

   Uso: window.FormularioWA({ form, estado, errorGeneral, clave, evento, armarMensaje, resumen, datosEvento, validarExtra, textos }) */
(function () {
  "use strict";

  window.FormularioWA = function (o) {
    const { icono, esc } = window.AG;
    const cfg = window.ANDAGANA || {};
    const NUMERO_PASO1 = cfg.whatsapp || "593992674556";
    const NUMERO_PASO2 = cfg.whatsappReferidos || "593982011648";
    const form = o.form, estado = o.estado, errorGeneral = o.errorGeneral;
    const T = o.textos;

    // ---------- Utilidades ----------
    const valor = (n) => {
      const el = form.elements[n];
      if (!el) return "";
      if (el instanceof RadioNodeList) return el.value || "";
      if (el.type === "checkbox") return el.checked;
      return (el.value || "").trim().replace(/\s+/g, " ");
    };
    const soloDigitos = (s) => String(s || "").replace(/\D/g, "");
    // acepta "099 267 4556", "099-267-4556", "+593 99 267 4556" y lo deja como 0992674556
    function normalizarCelular(s) {
      let d = soloDigitos(s);
      if (d.startsWith("593") && d.length === 12) d = "0" + d.slice(3);
      return d;
    }
    const celularValido = (s) => /^09\d{8}$/.test(normalizarCelular(s));
    const miles = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    function fechaHoy() {
      const d = new Date();
      const dos = (x) => String(x).padStart(2, "0");
      return dos(d.getDate()) + "/" + dos(d.getMonth() + 1) + "/" + d.getFullYear() + " " + dos(d.getHours()) + ":" + dos(d.getMinutes());
    }
    function evento(nombre, datos) {
      if (window.AG_ANALITICA) window.AG_ANALITICA.evento(nombre, datos);
    }
    const ayudas = { valor, normalizarCelular, fechaHoy, texto: (n) => (form.elements[n] ? form.elements[n].value.trim() : "") };

    // ---------- Ayudas mientras se escribe ----------
    form.querySelectorAll("[data-numero]").forEach((el) => {
      el.addEventListener("input", () => {
        if (el.hasAttribute("data-miles")) {
          const d = soloDigitos(el.value).replace(/^0+(?=\d)/, "");
          el.value = d ? miles(d) : "";
        } else {
          el.value = el.value.replace(/[^\d.,]/g, "");
        }
      });
    });
    form.querySelectorAll("[data-celular]").forEach((el) => {
      el.addEventListener("input", () => { el.value = el.value.replace(/[^\d\s+-]/g, ""); });
      el.addEventListener("blur", () => {
        const n = normalizarCelular(el.value);
        if (/^09\d{8}$/.test(n)) el.value = n.replace(/^(\d{3})(\d{3})(\d{4})$/, "$1 $2 $3");
        if (el.closest(".rec-campo").classList.contains("con-error")) validarCampo(el);
      });
    });
    form.addEventListener("input", (e) => {
      const campo = e.target.closest(".rec-campo, .rec-consentimiento");
      if (campo && campo.classList.contains("con-error")) {
        const el = e.target;
        if (el.type === "radio" || el.type === "checkbox") limpiarError(campo);
        else validarCampo(el);
      }
    });

    // ---------- Validación ----------
    function mostrarError(campo, texto) {
      campo.classList.add("con-error");
      let m = campo.querySelector(".rec-error");
      if (!m) {
        m = document.createElement("p");
        m.className = "rec-error";
        campo.appendChild(m);
      }
      m.textContent = texto;
      const input = campo.querySelector("input, textarea");
      if (input) input.setAttribute("aria-invalid", "true");
    }
    function limpiarError(campo) {
      campo.classList.remove("con-error");
      const m = campo.querySelector(".rec-error");
      if (m) m.remove();
      campo.querySelectorAll("[aria-invalid]").forEach((i) => i.removeAttribute("aria-invalid"));
    }
    function validarCampo(el) {
      const campo = el.closest(".rec-campo");
      const v = el.value.trim();
      if (el.required && !v) { mostrarError(campo, "Este dato es obligatorio."); return false; }
      if (el.hasAttribute("data-celular") && v && !celularValido(v)) {
        mostrarError(campo, "Escribe un celular de 10 dígitos que empiece con 09. Ej.: 0991234567");
        return false;
      }
      if (el.hasAttribute("data-nombre-completo") && v && v.split(/\s+/).length < 2) {
        mostrarError(campo, "Escribe nombre y apellido.");
        return false;
      }
      limpiarError(campo);
      return true;
    }
    function validar() {
      let primero = null;
      const marcar = (el) => { if (!primero) primero = el; };
      form.querySelectorAll("input[required], input[data-celular]").forEach((el) => { if (!validarCampo(el)) marcar(el); });
      form.querySelectorAll("[data-requerido]").forEach((campo) => {
        const n = campo.getAttribute("data-requerido");
        if (!valor(n)) {
          mostrarError(campo, campo.classList.contains("rec-consentimiento") ? "Necesitamos tu autorización para enviar el formulario." : "Elige una opción.");
          marcar(campo.querySelector("input"));
        } else limpiarError(campo);
      });
      if (!primero && o.validarExtra) {
        const el = o.validarExtra(ayudas, mostrarError);
        if (el) primero = el;
      }
      if (primero) {
        const n = form.querySelectorAll(".con-error").length;
        errorGeneral.textContent = n === 1 ? "Revisa el dato marcado en rojo." : "Revisa los " + n + " datos marcados en rojo.";
        errorGeneral.hidden = false;
        primero.closest(".rec-campo, .rec-consentimiento").scrollIntoView({ behavior: "smooth", block: "center" });
        setTimeout(() => primero.focus({ preventScroll: true }), 350);
        return false;
      }
      errorGeneral.hidden = true;
      return true;
    }

    const urlWA = (numero, msg) => "https://wa.me/" + numero + "?text=" + encodeURIComponent(msg);
    function abrirWhatsApp(url) {
      const v = window.open(url, "_blank");
      if (v) { try { v.opener = null; } catch (e) { /* */ } }
      else window.location.href = url; // si el navegador bloquea la ventana nueva
    }

    // ---------- Estado del envío (paso 1 -> paso 2 -> gracias) ----------
    function guardar(s) { try { sessionStorage.setItem(o.clave, JSON.stringify(s)); } catch (e) { /* modo privado */ } }
    function leer() { try { return JSON.parse(sessionStorage.getItem(o.clave)); } catch (e) { return null; } }
    function borrar() { try { sessionStorage.removeItem(o.clave); } catch (e) { /* */ } }
    let actual = null;

    const notaFotos = '<p class="rec-fotos">' + icono("camara") + "Si tienes fotos de la propiedad, envíalas en el mismo chat de WhatsApp.</p>";

    function pintar() {
      if (!actual) {
        estado.hidden = true;
        form.hidden = false;
        return;
      }
      form.hidden = true;
      estado.hidden = false;
      const resumen = '<p class="rec-resumen">' + esc(actual.tipo) + " en " + esc(actual.lugar) + "</p>";
      if (actual.paso === 2) {
        estado.innerHTML =
          '<div class="rec-estado-tarjeta">' +
            '<ol class="rec-progreso" aria-label="Progreso del envío">' +
              '<li class="hecho">' + icono("check") + "Paso 1</li>" +
              '<li class="actual"><span>2</span>Paso 2</li>' +
            "</ol>" +
            '<h3><span class="ok">✅</span> Paso 1 listo. Paso 2: envía una copia a nuestro asesor</h3>' +
            resumen +
            "<p>" + T.paso2 + "</p>" +
            '<a class="btn btn-wa btn-bloque" id="btn-paso2" href="' + urlWA(NUMERO_PASO2, actual.mensaje) + '" target="_blank" rel="noopener">' +
              icono("whatsapp") + "Enviar copia al asesor</a>" +
            notaFotos +
            '<div class="rec-estado-pie">' +
              '<button type="button" class="enlace-sutil" id="btn-repetir1">¿No se abrió WhatsApp? Volver a abrir el paso 1</button>' +
              '<button type="button" class="enlace-sutil" id="btn-editar">Corregir los datos</button>' +
            "</div>" +
          "</div>";
        document.getElementById("btn-paso2").addEventListener("click", () => {
          evento(o.evento + "_paso_2", Object.assign({ paso: 2 }, actual.datosEvento));
          actual.paso = 3;
          guardar(actual);
          setTimeout(pintar, 400);
        });
        document.getElementById("btn-repetir1").addEventListener("click", () => abrirWhatsApp(urlWA(NUMERO_PASO1, actual.mensaje)));
        document.getElementById("btn-editar").addEventListener("click", () => {
          actual = null;
          borrar();
          pintar();
          form.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      } else {
        estado.innerHTML =
          '<div class="rec-estado-tarjeta gracias">' +
            '<span class="rec-gracias-icono">' + icono(T.iconoGracias || "regalo") + "</span>" +
            "<h3>" + T.graciasTitulo + "</h3>" +
            resumen +
            "<p>" + T.graciasTexto + "</p>" +
            notaFotos +
            '<div class="rec-estado-botones">' +
              '<button type="button" class="btn btn-oro" id="btn-otra">' + icono("chat") + T.otra + "</button>" +
              '<a class="btn btn-borde-navy" href="index.html#propiedades">' + icono("casa") + "Ver propiedades</a>" +
            "</div>" +
            '<button type="button" class="enlace-sutil" id="btn-repetir2">¿No se abrió WhatsApp? Volver a enviar la copia al asesor</button>' +
          "</div>";
        document.getElementById("btn-otra").addEventListener("click", () => {
          actual = null;
          borrar();
          form.reset();
          pintar();
          form.scrollIntoView({ behavior: "smooth", block: "start" });
        });
        document.getElementById("btn-repetir2").addEventListener("click", () => abrirWhatsApp(urlWA(NUMERO_PASO2, actual.mensaje)));
      }
      estado.scrollIntoView({ behavior: "smooth", block: "start" });
      estado.focus({ preventScroll: true });
    }

    // ---------- Paso 1 ----------
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validar()) return;
      const mensaje = o.armarMensaje(ayudas);
      const r = o.resumen(ayudas);
      actual = { paso: 2, mensaje: mensaje, tipo: r.tipo, lugar: r.lugar, datosEvento: o.datosEvento(ayudas) };
      evento(o.evento + "_paso_1", Object.assign({ paso: 1 }, actual.datosEvento));
      abrirWhatsApp(urlWA(NUMERO_PASO1, mensaje));
      guardar(actual);
      // se muestra al volver de WhatsApp (o enseguida, si WhatsApp se abrió en otra pestaña)
      setTimeout(pintar, 300);
    });

    // al volver a la página (recargada o desde el historial), continuar donde se quedó
    actual = leer();
    if (actual && actual.mensaje) pintar(); else actual = null;
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) { actual = leer(); if (actual && actual.mensaje) pintar(); }
    });
  };
})();
