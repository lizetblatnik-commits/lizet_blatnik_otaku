/*ficha de una tienda evento restaurante o club se abre con pages detalle html tipo id*/
(async () => {
  const params = new URLSearchParams(location.search);
  const tipo = params.get("tipo");
  const id = params.get("id");
  const aviso = document.getElementById("estado");
  const contenedor = document.getElementById("detalle");

  try {
    if (!AL.TIPOS.includes(tipo) || !id) {
      aviso.textContent = "Elige un lugar o evento desde la agenda.";
      return;
    }

    const it = (await AL.datos(tipo)).items.find(x => x.id === id);

    if (!it) {
      aviso.textContent = "No se encontró lo que buscas.";
      return;
    }

    document.title = `${it.nombre} | Anilogue`;

    const esc = AL.esc;
    const esEvento = tipo === "eventos";
    const pieVerMas = '<div class="seccion__pie"><button class="link-mas" type="button">Ver más</button></div>';

    /*bloques reutilizables*/

    const horarios = () => {
      const e = AL.estado(it);
      const dias = ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"];

      const filas = dias.map(d => {
        const horario = it.horario[d] === "cerrado" ? "Cerrado" : it.horario[d].replace("-", "–");
        return `<div><dt>${AL.DIAS_TXT[d]}</dt><dd>${horario}</dd></div>`;
      }).join("");

      return `
        <section class="seccion">
          <h2>Horarios</h2>
          <p><strong>${e.hoy.replace("Hoy ", "Hoy: ")}</strong></p>
          <dl class="horarios">${filas}</dl>
        </section>`;
    };

    //google maps usa coordenados direccion o zona segun json
    const lugar = () => {
      const consulta = it.ubicacion || `${it.direccion}, ${it.zona}, La Paz, Bolivia`;
      const buscar = encodeURIComponent(consulta);

      return `
        <section class="seccion">
          <h2>Lugar</h2>
          <p>${esc(it.direccion)} · ${esc(it.zona)} ·
            <a href="https://www.google.com/maps/search/?api=1&query=${buscar}" target="_blank" rel="noopener">Cómo llegar</a>
          </p>
          <div class="mapa">
            <iframe title="Mapa de ${esc(it.nombre || it.titulo)}"
                    src="https://www.google.com/maps?q=${buscar}&output=embed"
                    loading="lazy" allowfullscreen referrerpolicy="no-referrer-when-downgrade"></iframe>
          </div>
        </section>`;
    };

    //lista de filas moradas con enlace true muestra un link en lugar del precio como en las actividades
    const lista = (titulo, arr, icono, enlace = false) => {
      const filas = arr.map(a => {
        const derecha = enlace
          ? `<a class="link" href="${esc(a.enlace || "#")}">link</a>`
          : `<span class="fila__precio">${a.precio === 0 ? "Gratis" : "Bs " + a.precio}</span>`;

        return `
          <div class="fila">
            <div class="fila__thumb"><img src="${AL.BASE}assets/icons/${icono}.svg" alt=""></div>
            <div class="fila__texto">
              <strong>${esc(a.nombre)}</strong>
              <span>${esc(a.descripcion)}</span>
            </div>
            ${derecha}
          </div>`;
      }).join("");

      return `
        <section class="seccion">
          <h2>${titulo}</h2>
          <div class="filas" data-vermas="4">${filas}</div>
          ${pieVerMas}
        </section>`;
    };

    /*cabecera de la ficha*/

    let textoEstado;
    let fecha;

    if (esEvento) {
      fecha = AL.fechaObj(it);
      const hoy = new Date();
      hoy.setHours(0, 0, 0, 0);
      const dias = Math.round((fecha - hoy) / 864e5);

      if (dias < 0) {
        textoEstado = "Evento finalizado";
      } else if (dias === 0) {
        textoEstado = "¡Es hoy!";
      } else {
        textoEstado = `Próximo · faltan ${dias} día${dias === 1 ? "" : "s"}`;
      }
    } else {
      textoEstado = AL.estado(it).texto;
    }

    let secciones = "";

    if (tipo === "tiendas") {
      secciones = horarios() + lugar() + lista("Catálogo", it.catalogo, "icono-catalogo");
    }

    if (tipo === "restaurantes") {
      secciones = horarios() + lugar() + lista("Menú destacado", it.menu, "icono-menu-destacado");
    }

    if (esEvento) {
      const dia = String(fecha.getDate()).padStart(2, "0");

      const fechaHora = `
        <section class="seccion">
          <h2>Fecha y hora</h2>
          <div class="fecha-hora">
            <div class="fecha" aria-hidden="true">
              <span class="fecha__dia">${dia}</span>
              <span class="fecha__mes">${AL.MESES[fecha.getMonth()]}</span>
            </div>
            <p>${AL.DIAS_TXT[AL.DIAS[fecha.getDay()]]}, ${it.hora}–${it.horaFin} · ${AL.precioTxt(it.precio)}</p>
          </div>
        </section>`;

      secciones = fechaHora + lugar() + lista("Actividades", it.actividades, "icono-actividades", true);
    }

    if (tipo === "otros") {
      const eventos = (await AL.datos("eventos")).items.filter(e => it.eventosIds.includes(e.id));

      const proximas = eventos.length ? `
        <section class="seccion">
          <h2>Próximas actividades</h2>
          <div class="grid-cards grid-eventos" data-vermas="${AL.INICIAL.eventos}">
            ${eventos.map(e => AL.tarjetaEvento(e)).join("")}
          </div>
          ${pieVerMas}
        </section>` : "";

      secciones = proximas + lista("Qué ofrecen", it.servicios, "icono-que-ofrecen") + horarios() + lugar();
    }

    contenedor.innerHTML = `
      <div class="detalle__barra">
        <button class="btn btn--volver" type="button" data-volver>${AL.ico("volver")}Volver</button>
        <button class="btn" type="button" data-fotos>Ver fotos y videos</button>
      </div>

      <div>
        <div class="detalle__cabecera">
          <div class="detalle__media">${AL.media(it)}</div>
          <div class="detalle__banner">
            <ul class="chips">${it.etiquetas.map(t => `<li class="chip">${esc(t)}</li>`).join("")}</ul>
            <h1>${esc(it.nombre)}</h1>
            <p>${esc(textoEstado)}</p>
            ${AL.contadorAsistentes(tipo, it)}
          </div>
        </div>
        <div class="detalle__intro">
          <p>${esc(it.descripcion)}</p>
          <div class="detalle__acciones">
            ${AL.btnGuardar(tipo, id)}
            ${AL.btnAporte(tipo, id)}
            ${AL.btnIr(tipo, id)}
            ${AL.btnCompartir(it.nombre || it.titulo)}
          </div>
        </div>
      </div>

      <!--espacio para la imagen de afinidad los archivos son afinidad ideal afinidad medio y afinidad no-->
      <div class="afinidad-imagen" id="afinidad" data-nivel="medio"></div>

      ${secciones}`;

    aviso.hidden = true;
    contenedor.hidden = false;

    contenedor.querySelectorAll("[data-vermas]").forEach(grupo => {
      AL.verMas(grupo, +grupo.dataset.vermas, grupo.nextElementSibling.firstElementChild);
    });

    contenedor.querySelector("[data-volver]").onclick = () => {
      if (history.length > 1) {
        history.back();
      } else {
        location.href = AL.BASE + "index.html";
      }
    };

    /*afinidad hay tres estados posibles segun lo que la persona tiene guardado*/

    const TEXTOS = {
      ideal: "Ideal para ti",
      medio: "Más o menos para ti",
      no: "No es para ti"
    };

    const espacioAfinidad = document.getElementById("afinidad");

    async function pintarAfinidad() {
      const nivel = await AL.afinidad(tipo, it);
      espacioAfinidad.dataset.nivel = nivel;
      espacioAfinidad.setAttribute("role", "img");
      espacioAfinidad.setAttribute("aria-label", TEXTOS[nivel]);

      //si existe la imagen del nivel se muestra si no queda el placeholder gris
      espacioAfinidad.innerHTML = `
        <div class="placeholder"></div>
        <img src="${AL.imagen("afinidad-" + nivel)}" alt="" onerror="this.remove()">
        <span class="afinidad-imagen__txt">${TEXTOS[nivel]}</span>`;
    }

    pintarAfinidad();

    //la afinidad se recalcula cada vez que se guarda o se quita algo
    document.addEventListener("guardados:cambio", pintarAfinidad);

    /*galeria a pantalla completa el dialogo es translucido y desenfoca la pagina se dibuja una sola vez y despues solo se actualizan la imagen el contador y las miniaturas*/

    //sin fotos propias se usan las imagenes placeholder del proyecto empezando por la de la ficha
    const PLACEHOLDERS = {
      tiendas: ["tienda", 14],
      eventos: ["evento", 17],
      restaurantes: ["restaurante", 12],
      otros: ["otro", 12]
    };

    const placeholdersGaleria = () => {
      const [prefijo, total] = PLACEHOLDERS[tipo];
      const inicio = +(/-(\d+)\.png$/.exec(it.imagen || "")?.[1] || 1);
      return Array.from({ length: 8 }, (_, k) => `assets/images/card-${prefijo}-${(inicio - 1 + k) % total + 1}.png`);
    };

    const fotos = it.fotos?.length ? it.fotos : placeholdersGaleria();

    const imagen = f => f ? `<img src="${AL.BASE}${esc(f)}" alt="">` : '<div class="placeholder"></div>';

    const flecha = direccion => {
      const trazo = direccion === "prev" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7";
      return `<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
        <path d="${trazo}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;
    };

    contenedor.querySelector("[data-fotos]").onclick = () => {
      let actual = 0;
      let dlg = document.getElementById("galeria");

      if (!dlg) {
        dlg = document.createElement("dialog");
        dlg.id = "galeria";
        dlg.className = "galeria-dlg";
        dlg.setAttribute("aria-label", "Galería de fotos y videos");
        document.body.append(dlg);
      }

      dlg.innerHTML = `
        <div class="galeria">
          <div class="galeria__top">
            <button class="btn" type="button" data-x>${AL.ico("cerrar")}Cerrar</button>
            <span class="galeria__contador" aria-live="polite"></span>
          </div>
          <div class="galeria__centro">
            <button class="galeria__flecha" type="button" data-prev aria-label="Anterior">${flecha("prev")}</button>
            <div class="galeria__img"></div>
            <button class="galeria__flecha" type="button" data-next aria-label="Siguiente">${flecha("next")}</button>
          </div>
          <div class="galeria__thumbs">
            ${fotos.map((f, i) => `
              <button type="button" data-i="${i}" aria-label="Foto ${i + 1}">${imagen(f)}</button>`).join("")}
          </div>
        </div>`;

      const marco = dlg.querySelector(".galeria__img");
      const contador = dlg.querySelector(".galeria__contador");
      const miniaturas = [...dlg.querySelectorAll("[data-i]")];

      const mostrar = n => {
        actual = (n + fotos.length) % fotos.length;
        marco.innerHTML = imagen(fotos[actual]);
        contador.textContent = `${actual + 1} / ${fotos.length}`;
        miniaturas.forEach((m, i) => m.setAttribute("aria-current", i === actual));
        miniaturas[actual].scrollIntoView({ block: "nearest", inline: "center" });
      };

      dlg.onclick = e => {
        const miniatura = e.target.closest("[data-i]");

        if (e.target.closest("[data-x]")) {
          dlg.close();
        } else if (e.target.closest("[data-prev]")) {
          mostrar(actual - 1);
        } else if (e.target.closest("[data-next]")) {
          mostrar(actual + 1);
        } else if (miniatura) {
          mostrar(+miniatura.dataset.i);
        } else if (e.target === dlg || e.target.classList.contains("galeria")) {
          //un clic en el area desenfocada tambien cierra la galeria
          dlg.close();
        }
      };

      dlg.onkeydown = e => {
        if (e.key === "ArrowLeft") {
          mostrar(actual - 1);
        }
        if (e.key === "ArrowRight") {
          mostrar(actual + 1);
        }
      };

      mostrar(0);
      dlg.showModal();
    };
  } catch (error) {
    aviso.textContent = error.message;
  }
})();
