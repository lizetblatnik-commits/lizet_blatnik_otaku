/*listado js controla las paginas de tiendas eventos restaurantes otros y buscar lee data categoria json y dibuja las filas destacadas los filtros el orden y los resultados*/
(async () => {
  const categoria = document.body.dataset.categoria;
  const contenedor = document.getElementById("listado");
  const esBusqueda = categoria === "todas";
  const esEventos = categoria === "eventos";

  //cantidad de filtros visibles antes de pulsar ver mas filtros
  const FILTROS_VISIBLES = 8;

  try {
    const consulta = (new URLSearchParams(location.search).get("q") || "").trim().toLowerCase();
    const categorias = esBusqueda ? AL.TIPOS : [categoria];
    const metas = await Promise.all(categorias.map(c => AL.datos(c)));

    //en la busqueda no hay metadatos propios asi que se arma un conjunto basico
    const meta = esBusqueda ? {
      titulo: "Resultados de búsqueda",
      subtitulo: consulta ? `Buscando «${consulta}»` : "Escribe algo en el buscador.",
      filtros: [],
      secciones: [],
      orden: [{ id: "nombre", texto: "De la A a la Z" }]
    } : metas[0];

    //cada item recuerda su tipo para poder dibujar la tarjeta correcta
    let items = metas.flatMap((m, i) => m.items.map(it => ({ ...it, _tipo: categorias[i] })));

    if (esBusqueda) {
      items = items.filter(it => {
        const texto = [it.nombre, it.descripcion, ...it.etiquetas].join(" ").toLowerCase();
        return consulta && texto.includes(consulta);
      });
    }

    document.title = `${meta.titulo} | Anilogue`;

    const estadoUI = {
      filtros: new Set(),
      orden: meta.orden[0].id,
      filtrosAbiertos: false
    };

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const tipoDe = it => it._tipo || categoria;

    /*estructura de la pagina*/

    //imagen junto al titulo es assets images titulo categoria si el archivo no existe
    //se ve el placeholder gris que queda debajo
    const espacioImagen = esBusqueda ? "" : `
      <div class="titulo-imagen" role="img" aria-label="Imagen de ${AL.esc(meta.titulo)}">
        <div class="placeholder"></div>
        <img src="${AL.imagen("titulo-" + categoria)}" alt="" onerror="this.remove()">
      </div>`;

    const chipsFiltro = meta.filtros.map((f, i) => `
      <li ${i >= FILTROS_VISIBLES ? "data-extra hidden" : ""}>
        <button type="button" class="chip" aria-pressed="false" data-filtro="${AL.esc(f)}">${AL.esc(f)}</button>
      </li>`).join("");

    const botonMasFiltros = meta.filtros.length > FILTROS_VISIBLES ? `
      <li>
        <button type="button" class="link" data-mas-filtros aria-expanded="false"></button>
      </li>` : "";

    const opcionesOrden = meta.orden.map(o => `
      <button type="button" class="dropdown__item" role="option" data-orden="${o.id}" data-cerrar
              aria-selected="${o.id === estadoUI.orden}">${AL.esc(o.texto)}</button>`).join("");

    contenedor.innerHTML = `
      <header class="page-title">
        <div class="page-title__texto">
          <h1>${AL.esc(meta.titulo)}</h1>
          <p>${AL.esc(meta.subtitulo)}</p>
        </div>
        ${espacioImagen}
      </header>

      <div class="stack" id="destacados"></div>

      <section class="seccion" aria-labelledby="t-todos">
        <h2 id="t-todos" ${esEventos || esBusqueda ? 'class="sr-only"' : ""}>Todos</h2>

        <div class="filtros-bloque">
          <ul class="chips" aria-label="Filtrar por temática" ${esBusqueda ? "hidden" : ""}>
            ${chipsFiltro}${botonMasFiltros}
          </ul>

          <div class="toolbar">
            <p class="resultados" role="status" id="resultados"></p>
            <div class="dropdown toolbar__fin" ${esBusqueda ? "hidden" : ""}>
              <button class="btn btn--orden" type="button" aria-expanded="false" aria-haspopup="listbox"
                      data-dropdown-toggle="menu-orden">
                <span>Ordenar por:</span>
                <span id="orden-txt">${AL.esc(meta.orden[0].texto)}</span>
                ${AL.ico("abajo")}
              </button>
              <div class="dropdown__panel" id="menu-orden" data-dropdown role="listbox" hidden>
                ${opcionesOrden}
              </div>
            </div>
          </div>
        </div>

        <div class="stack" id="resultado"></div>
      </section>`;

    /*piezas reutilizables de resultados*/

    const pieVerMas = '<div class="seccion__pie"><button class="link-mas" type="button">Ver más</button></div>';

    const seccionEventos = (titulo, lista, atributos = "") => `
      <section class="seccion" ${atributos}>
        <h2>${titulo}</h2>
        <div class="grid-cards grid-eventos">${lista.map(it => AL.tarjetaEvento(it)).join("")}</div>
        ${pieVerMas}
      </section>`;

    //grilla de tarjetas de lugar con su boton ver mas
    const grillaLugares = lista => `
      <div class="grid-cards">${lista.map(it => AL.tarjeta(it, tipoDe(it))).join("")}</div>
      ${pieVerMas}`;

    const seccionLugares = (titulo, lista) => `
      <section class="seccion">
        <h2>${titulo}</h2>
        ${grillaLugares(lista)}
      </section>`;

    //aplica ver mas a cada grilla los eventos muestran menos tarjetas por ser mas anchas
    const activarVerMas = raiz => {
      raiz.querySelectorAll(".grid-cards").forEach(grilla => {
        const cantidad = grilla.classList.contains("grid-eventos") ? AL.INICIAL.eventos : AL.INICIAL.todos;
        AL.verMas(grilla, cantidad, grilla.nextElementSibling.firstElementChild);
      });
    };

    /*criterios de orden*/

    const porNombre = (a, b) => a.nombre.localeCompare(b.nombre, "es");
    const porFecha = (a, b) => AL.fechaObj(a) - AL.fechaObj(b) || a.hora.localeCompare(b.hora);

    //los criterios no desempatan por nombre para que el orden original se conserve
    const orden = {
      abierto: (a, b) => AL.estado(b).abierto - AL.estado(a).abierto,
      nombre: porNombre,
      "nombre-desc": (a, b) => porNombre(b, a),
      fecha: porFecha,
      "fecha-desc": (a, b) => porFecha(b, a),
      gratis: (a, b) => a.precio - b.precio || porFecha(a, b)
    };

    /*filas destacadas como novedades o para fans de se vuelven a dibujar cada vez que cambia el orden*/

    function pintarDestacados() {
      document.getElementById("destacados").innerHTML = (meta.secciones || []).map((sec, n) => {
        const lista = items.filter(i => i.secciones?.includes(sec.seccion)).sort(orden[estadoUI.orden]);

        if (!lista.length) {
          return "";
        }

        return `
          <section class="seccion" aria-labelledby="d${n}">
            <h2 id="d${n}">${AL.esc(sec.titulo)}</h2>
            <div class="grid-cards">${lista.map(i => AL.tarjeta(i, categoria)).join("")}</div>
            ${pieVerMas}
          </section>`;
      }).join("");

      document.querySelectorAll("#destacados .grid-cards").forEach(grilla => {
        AL.verMas(grilla, AL.INICIAL.otros, grilla.nextElementSibling.firstElementChild);
      });
    }

    /*resultados*/

    //en la busqueda los eventos van en su propia seccion para conservar su formato horizontal
    function pintarBusqueda(salida, lista) {
      const eventos = lista.filter(it => tipoDe(it) === "eventos").sort(porFecha);
      const lugares = lista.filter(it => tipoDe(it) !== "eventos").sort(porNombre);

      salida.innerHTML =
        (eventos.length ? seccionEventos("Eventos", eventos) : "") +
        (lugares.length ? seccionLugares("Tiendas, restaurantes y otros", lugares) : "");

      activarVerMas(salida);
    }

    //en eventos se agrupa por cercania de la fecha
    function pintarEventos(salida, lista) {
      const dias = it => Math.round((AL.fechaObj(it) - hoy) / 864e5);

      const grupos = [
        ["Esta semana", x => dias(x) >= 0 && dias(x) <= 7],
        ["Este mes", x => dias(x) > 7 && dias(x) <= 30],
        ["Más adelante", x => dias(x) > 30]
      ];

      const pasados = lista.filter(x => dias(x) < 0);

      if (estadoUI.orden === "fecha-desc") {
        grupos.reverse();
      }

      const seccionesGrupo = grupos
        .map(([titulo, regla]) => ({ titulo, lista: lista.filter(regla) }))
        .filter(g => g.lista.length)
        .map(g => seccionEventos(g.titulo, g.lista))
        .join("");

      const bloquePasados = pasados.length ? `
        <div class="seccion__pie">
          <button class="btn" type="button" id="ver-pasados" aria-expanded="false">Ver eventos pasados</button>
        </div>
        ${seccionEventos("Eventos pasados", pasados, 'id="pasados" hidden')}` : "";

      salida.innerHTML = seccionesGrupo + bloquePasados;
      activarVerMas(salida);

      const botonPasados = document.getElementById("ver-pasados");

      if (botonPasados) {
        botonPasados.onclick = () => {
          const bloque = document.getElementById("pasados");
          bloque.hidden = !bloque.hidden;
          botonPasados.setAttribute("aria-expanded", !bloque.hidden);
          botonPasados.textContent = bloque.hidden ? "Ver eventos pasados" : "Ocultar eventos pasados";
        };
      }
    }

    //dibuja los resultados segun los filtros y el orden elegidos
    function pintar() {
      const lista = items.filter(it => {
        return !estadoUI.filtros.size || [...estadoUI.filtros].some(f => it.etiquetas.includes(f));
      });
      lista.sort(orden[estadoUI.orden]);

      const activos = [...estadoUI.filtros];
      const total = `${lista.length} resultado${lista.length === 1 ? "" : "s"}`;

      const quitables = activos.length
        ? activos.map(f => `<button type="button" class="chip" data-quitar="${AL.esc(f)}">${AL.esc(f)} ×</button>`).join(" ")
        : "ninguno";

      document.getElementById("resultados").innerHTML = esBusqueda
        ? total
        : `${total} · Filtros: ${quitables} · <button type="button" class="link" data-limpiar>Limpiar todo</button>`;

      pintarDestacados();

      const salida = document.getElementById("resultado");

      if (!lista.length) {
        salida.innerHTML = esBusqueda
          ? "<p>No encontramos resultados. Prueba con otra palabra 🌸</p>"
          : "<p>No encontramos resultados. Prueba con otros filtros 🌸</p>";
        return;
      }

      if (esBusqueda) {
        pintarBusqueda(salida, lista);
      } else if (esEventos) {
        pintarEventos(salida, lista);
      } else {
        salida.innerHTML = `<div class="seccion">${grillaLugares(lista)}</div>`;
        activarVerMas(salida);
      }
    }

    /*interaccion*/

    //sincroniza los chips mostrando siempre los seleccionados aunque la lista este plegada
    function sincronizar() {
      document.querySelectorAll("[data-filtro]").forEach(boton => {
        boton.setAttribute("aria-pressed", estadoUI.filtros.has(boton.dataset.filtro));
      });

      document.querySelectorAll("[data-extra]").forEach(li => {
        const boton = li.querySelector("[data-filtro]");
        li.hidden = !estadoUI.filtrosAbiertos && !estadoUI.filtros.has(boton.dataset.filtro);
      });

      const alternar = document.querySelector("[data-mas-filtros]");

      if (alternar) {
        const extras = meta.filtros.length - FILTROS_VISIBLES;
        alternar.textContent = estadoUI.filtrosAbiertos ? "Ver menos filtros" : `Ver ${extras} filtros más`;
        alternar.setAttribute("aria-expanded", estadoUI.filtrosAbiertos);
      }
    }

    contenedor.addEventListener("click", e => {
      const filtro = e.target.closest("[data-filtro]");
      const quitar = e.target.closest("[data-quitar]");
      const opcion = e.target.closest("[data-orden]");

      if (filtro) {
        const f = filtro.dataset.filtro;
        estadoUI.filtros.has(f) ? estadoUI.filtros.delete(f) : estadoUI.filtros.add(f);
      } else if (quitar) {
        estadoUI.filtros.delete(quitar.dataset.quitar);
      } else if (e.target.closest("[data-limpiar]")) {
        estadoUI.filtros.clear();
      } else if (e.target.closest("[data-mas-filtros]")) {
        estadoUI.filtrosAbiertos = !estadoUI.filtrosAbiertos;
      } else if (opcion) {
        estadoUI.orden = opcion.dataset.orden;
        document.getElementById("orden-txt").textContent = opcion.textContent;
        document.querySelectorAll("[data-orden]").forEach(x => x.setAttribute("aria-selected", x === opcion));
      } else {
        return;
      }

      sincronizar();
      pintar();
    });

    sincronizar();
    pintar();
  } catch (error) {
    contenedor.innerHTML = `<p role="alert">${AL.esc(error.message)}</p>`;
  }
})();
