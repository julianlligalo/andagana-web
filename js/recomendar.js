/* Página "Recomienda y gana": arma el mensaje de la recomendación.
   El envío en dos pasos por WhatsApp está en js/formulario-wa.js. */
(function () {
  "use strict";
  window.AG.iniciarComun();

  window.FormularioWA({
    form: document.getElementById("form-recomendar"),
    estado: document.getElementById("estado-envio"),
    errorGeneral: document.getElementById("error-general"),
    clave: "andagana_recomendacion",
    evento: "recomendacion",      // eventos GA4: recomendacion_paso_1 y recomendacion_paso_2
    textos: {
      paso2: "Abre WhatsApp otra vez y envía el mismo mensaje a nuestro asesor, para que tu recomendación quede registrada a tu nombre.",
      graciasTitulo: "¡Gracias por tu recomendación!",
      graciasTexto: "Un asesor de Corporación Andagana revisará los datos, contactará al propietario y te escribirá para confirmar el monto de tu comisión. Recuerda: cobras hasta <strong>$500</strong> al firmarse la escritura de compraventa.",
      otra: "Recomendar otra propiedad",
      iconoGracias: "regalo"
    },
    validarExtra: ({ valor, normalizarCelular }, mostrarError) => {
      const f = document.getElementById("form-recomendar");
      if (normalizarCelular(valor("refCelular")) === normalizarCelular(valor("propCelular"))) {
        mostrarError(f.elements.propCelular.closest(".rec-campo"), "El celular del propietario no puede ser el mismo que el tuyo.");
        return f.elements.propCelular;
      }
      return null;
    },
    resumen: ({ valor }) => {
      const c = valor("canton"), s = valor("sector");
      return { tipo: valor("tipo"), lugar: s && s !== c ? s + ", " + c : c };
    },
    datosEvento: ({ valor }) => ({
      // nunca nombres ni celulares
      formulario: "recomendar",
      tipo_propiedad: valor("tipo"),
      canton: valor("canton"),
      operacion: valor("operacion"),
      propietario_informado: valor("propSabe") === "Sí" ? "si" : "no"
    }),
    armarMensaje: ({ valor, normalizarCelular, fechaHoy, texto }) => {
      const lineas = [];
      const dato = (etiqueta, v) => { if (v) lineas.push("• " + etiqueta + ": " + v); };
      const m2 = (v) => (v ? v.replace(/\s*m²?$/i, "") + " m²" : "");
      lineas.push("🏡 *NUEVA RECOMENDACIÓN DE PROPIEDAD*");
      lineas.push("📅 Fecha: " + fechaHoy());
      lineas.push("");
      lineas.push("👤 *QUIEN RECOMIENDA*");
      dato("Nombre", valor("refNombre"));
      dato("Celular/WhatsApp", normalizarCelular(valor("refCelular")));
      dato("Ciudad", valor("refCiudad"));
      lineas.push("");
      lineas.push("🔑 *PROPIETARIO*");
      dato("Nombre", valor("propNombre"));
      dato("Celular", normalizarCelular(valor("propCelular")));
      dato("¿Sabe que nos pasan su contacto?", valor("propSabe"));
      lineas.push("");
      lineas.push("🏠 *LA PROPIEDAD*");
      dato("Tipo", valor("tipo"));
      dato("Operación", valor("operacion"));
      dato("Cantón", valor("canton"));
      dato("Sector / dirección", valor("sector"));
      dato("Área de terreno", m2(valor("areaTerreno")));
      dato("Área de construcción", m2(valor("areaConstruccion")));
      dato("Precio que pide el dueño", valor("precio") ? "$" + valor("precio") : "");
      dato("¿Tiene escrituras?", valor("escrituras"));
      if (valor("comentarios")) {
        lineas.push("");
        lineas.push("💬 *COMENTARIOS*");
        lineas.push(texto("comentarios"));
      }
      lineas.push("");
      lineas.push("✅ Acepto el tratamiento de mis datos y que Corporación Andagana use estos datos solo para contactar al propietario sobre la venta de su propiedad.");
      lineas.push("");
      lineas.push("📷 Si tengo fotos de la propiedad, las envío en este mismo chat.");
      return lineas.join("\n");
    }
  });
})();
