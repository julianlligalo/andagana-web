/* Página "Publica tu propiedad con nosotros" (captación de propietarios).
   El envío en dos pasos por WhatsApp está en js/formulario-wa.js. */
(function () {
  "use strict";
  window.AG.iniciarComun();

  window.FormularioWA({
    form: document.getElementById("form-publicar"),
    estado: document.getElementById("estado-envio"),
    errorGeneral: document.getElementById("error-general"),
    clave: "andagana_publicar",
    evento: "publicar_propiedad",   // eventos GA4: publicar_propiedad_paso_1 y publicar_propiedad_paso_2
    textos: {
      paso2: "Abre WhatsApp otra vez y envía el mismo mensaje a nuestro asesor, para que te contacte lo antes posible.",
      graciasTitulo: "¡Gracias! Recibimos los datos de tu propiedad",
      graciasTexto: "Un asesor de Corporación Andagana te contactará para conocer tu propiedad y explicarte las condiciones. Recuerda: las fotos y características solo se publican si firmas el <strong>encargo de comercialización</strong>.",
      otra: "Enviar otra propiedad",
      iconoGracias: "casa"
    },
    resumen: ({ valor }) => {
      const c = valor("canton"), s = valor("sector");
      return { tipo: valor("tipo"), lugar: s && s !== c ? s + ", " + c : c };
    },
    datosEvento: ({ valor }) => ({
      // nunca nombres ni celulares
      formulario: "publicar_propiedad",
      tipo_propiedad: valor("tipo"),
      canton: valor("canton"),
      operacion: valor("operacion"),
      exclusividad: valor("exclusividad") || "sin respuesta"
    }),
    armarMensaje: ({ valor, normalizarCelular, fechaHoy, texto }) => {
      const lineas = [];
      const dato = (etiqueta, v) => { if (v) lineas.push("• " + etiqueta + ": " + v); };
      const m2 = (v) => (v ? v.replace(/\s*m²?$/i, "") + " m²" : "");
      lineas.push("📢 *NUEVA PROPIEDAD PARA PUBLICAR*");
      lineas.push("📅 Fecha: " + fechaHoy());
      lineas.push("");
      lineas.push("👤 *PROPIETARIO*");
      dato("Nombre", valor("nombre"));
      dato("Celular/WhatsApp", normalizarCelular(valor("celular")));
      dato("Ciudad", valor("ciudad"));
      lineas.push("");
      lineas.push("🏠 *LA PROPIEDAD*");
      dato("Tipo", valor("tipo"));
      dato("Operación", valor("operacion"));
      dato("Cantón", valor("canton"));
      dato("Sector", valor("sector"));
      dato("Área de terreno", m2(valor("areaTerreno")));
      dato("Área de construcción", m2(valor("areaConstruccion")));
      dato("Precio esperado", valor("precio") ? "$" + valor("precio") : "");
      dato("¿Tiene escrituras?", valor("escrituras"));
      dato("¿Le interesa contrato de exclusividad?", valor("exclusividad"));
      if (valor("comentarios")) {
        lineas.push("");
        lineas.push("💬 *COMENTARIOS*");
        lineas.push(texto("comentarios"));
      }
      lineas.push("");
      lineas.push("✅ Autorizo a Corporación Andagana a usar estos datos para contactarme. Entiendo que las fotos y características de mi propiedad solo se publicarán si firmo el encargo de comercialización.");
      lineas.push("");
      lineas.push("📷 Si tengo fotos, las envío en este mismo chat.");
      return lineas.join("\n");
    }
  });
})();
