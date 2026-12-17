/*logica compartida por todas las paginas a traves del objeto global al utilidades sesion colecciones cabecera y pie menus desplegables confeti menu guardar y cards*/
const AL = (() => {
  //base vale en index html y dentro de pages segun data base del body
  const BASE = document.body.dataset.base || "";

  const DIAS = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];

  const DIAS_TXT = {
    lunes: "Lunes",
    martes: "Martes",
    miercoles: "Miércoles",
    jueves: "Jueves",
    viernes: "Viernes",
    sabado: "Sábado",
    domingo: "Domingo"
  };

  const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const TIPOS = ["tiendas", "eventos", "restaurantes", "otros"];

  /*utilidades*/

  //escapa texto para insertarlo de forma segura dentro de html
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

  //ruta de un icono para usar streamline color basta con reemplazar el archivo svg
  const rutaIcono = nombre => `${BASE}assets/icons/${nombre}.svg`;

  const ico = (nombre, clase = "") => {
    return `<img class="icono ${clase}" src="${rutaIcono(nombre)}" alt="" aria-hidden="true">`;
  };

  const leer = (clave, defecto) => {
    try {
      return JSON.parse(localStorage.getItem(clave)) ?? defecto;
    } catch {
      return defecto;
    }
  };

  const guardar = (clave, valor) => localStorage.setItem(clave, JSON.stringify(valor));

  //ruta de una imagen estatica de assets images
  const imagen = nombre => `${BASE}assets/images/${nombre}.png`;

  const sinMovimiento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  //devuelve el sabado y el domingo del fin de semana proximo si hoy es domingo usa el actual
  function finDeSemana() {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const sabado = new Date(hoy);
    sabado.setDate(hoy.getDate() + (hoy.getDay() === 0 ? -1 : 6 - hoy.getDay()));

    const domingo = new Date(sabado);
    domingo.setDate(sabado.getDate() + 1);

    return [sabado, domingo];
  }

  const iso = d => {
    const mes = String(d.getMonth() + 1).padStart(2, "0");
    const dia = String(d.getDate()).padStart(2, "0");
    return `${d.getFullYear()}-${mes}-${dia}`;
  };

  /*carga un json y lo guarda en cache en los eventos si el item trae dias dias desde hoy o finde 0 sabado 1 domingo en lugar de fecha la fecha se calcula al cargar para que la demo nunca quede desactualizada con datos reales basta con escribir fecha con el formato 2026 12 05*/
  const _cache = {};

  const datos = nombre => _cache[nombre] ??= fetch(`${BASE}data/${nombre}.json`)
    .then(r => {
      if (!r.ok) {
        throw new Error(`No se pudo cargar ${nombre}.json (código ${r.status})`);
      }
      return r.json();
    })
    .then(d => {
      if (nombre === "eventos") {
        d.items.forEach(e => {
          if (e.fecha) {
            return;
          }

          const f = e.finde !== undefined ? new Date(finDeSemana()[e.finde]) : new Date();

          if (e.dias !== undefined) {
            f.setHours(0, 0, 0, 0);
            f.setDate(f.getDate() + e.dias);
          }

          e.fecha = iso(f);
        });
      }
      return d;
    });

  //cantidad de tarjetas que se muestran antes de pulsar ver mas
  const INICIAL = {
    eventos: 2,
    otros: 4,
    todos: 8
  };

  const url = (pagina, consulta = "") => `${BASE}pages/${pagina}.html${consulta}`;

  const fechaObj = it => {
    const [anio, mes, dia] = it.fecha.split("-").map(Number);
    return new Date(anio, mes - 1, dia);
  };

  const precioTxt = p => p === 0 ? "Gratis" : `Bs ${p}`;

  const aMin = t => {
    const [h, m] = t.split(":");
    return +h * 60 + +m;
  };

  //calcula si un lugar esta abierto ahora con la hora real y el horario del json
  function estado(it) {
    const ahora = new Date();
    const horario = it.horario?.[DIAS[ahora.getDay()]];

    if (!horario || horario === "cerrado") {
      return { abierto: false, texto: "Cerrado hoy", hoy: "Hoy: cerrado" };
    }

    const [abre, cierra] = horario.split("-");
    const minutos = ahora.getHours() * 60 + ahora.getMinutes();
    const abierto = minutos >= aMin(abre) && minutos < aMin(cierra);

    return {
      abierto,
      texto: abierto ? `Abierto ahora · cierra ${cierra}` : `Cerrado ahora · abre ${abre}`,
      hoy: `Hoy ${abre}–${cierra}`
    };
  }

  /*sesion se simula con localstorage en produccion esto iria contra un backend*/

  const usuario = () => leer("anilogue_usuario", null);

  const entrar = u => guardar("anilogue_usuario", u);

  function salir() {
    localStorage.removeItem("anilogue_usuario");
    location.href = BASE + "index.html";
  }

  /*colecciones de guardados cada coleccion guarda sus items como un texto que une el tipo y el id*/

  const clave = (tipo, id) => `${tipo}:${id}`;

  function colecciones() {
    let lista = leer("anilogue_colecciones", null);

    if (!lista) {
      lista = ["Plan del finde", "Visitar", "Cosplay"].map(nombre => ({
        id: nombre.toLowerCase().replace(/\s+/g, "-"),
        nombre,
        items: []
      }));
      guardar("anilogue_colecciones", lista);
    }

    return lista;
  }

  const estaGuardado = (tipo, id) => colecciones().some(c => c.items.includes(clave(tipo, id)));

  //actualiza texto estado e icono de todos los botones de guardar de la pagina
  function refrescarBotones() {
    document.querySelectorAll("[data-guardar]").forEach(boton => {
      const activo = estaGuardado(boton.dataset.tipo, boton.dataset.id);
      boton.setAttribute("aria-pressed", activo);
      boton.querySelector("span").textContent = activo ? "Guardado" : "Guardar";
      boton.querySelector("img").src = rutaIcono(activo ? "guardar-morado" : "guardar");
    });
  }

  /*afinidad con el usuario cuenta las etiquetas de todo lo guardado y las compara con las del elemento devuelve ideal medio o no*/
  async function afinidad(tipo, it) {
    const guardados = new Set(colecciones().flatMap(c => c.items));
    guardados.delete(clave(tipo, it.id));

    //sin sesion o sin guardados el resultado es neutral
    if (!usuario() || !guardados.size) {
      return "medio";
    }

    const todo = Object.fromEntries(await Promise.all(
      TIPOS.map(async t => [t, (await datos(t)).items])
    ));

    const cuenta = {};

    guardados.forEach(k => {
      const [t, i] = k.split(":");
      todo[t]?.find(x => x.id === i)?.etiquetas.forEach(e => {
        cuenta[e] = (cuenta[e] || 0) + 1;
      });
    });

    const max = Math.max(0, ...Object.values(cuenta));

    if (!max) {
      return "medio";
    }

    const puntaje = it.etiquetas.reduce((suma, e) => suma + (cuenta[e] || 0) / max, 0) / it.etiquetas.length;

    if (puntaje >= .6) {
      return "ideal";
    }

    return puntaje >= .25 ? "medio" : "no";
  }

  /*cabecera y pie*/

  //logo a color para la cabecera y logo de una sola tinta para el pie
  const logo = () => `<img class="logo__img" src="${BASE}assets/logos/anilogue.svg" alt="">`;
  const logoPie = () => `<img class="logo__img" src="${BASE}assets/logos/anilogue-pie.svg" alt="">`;

  function cabecera(el) {
    const u = usuario();
    const pagina = document.body.dataset.pagina;

    const enlaces = [
      ["tiendas", "Tiendas", "tienda"],
      ["eventos", "Eventos", "evento"],
      ["restaurantes", "Restaurantes", "restaurante"],
      ["otros", "Otros", "otros"]
    ].map(([id, texto, icono]) => {
      const esActual = pagina === id;
      const actual = esActual ? 'aria-current="page"' : "";

      //cada boton lleva dos iconos y el css muestra el morado en hover pulsado y pagina actual
      return `<a class="btn btn--nav" href="${url(id)}" ${actual}>${ico(icono, "icono--base")}${ico(icono + "-activo", "icono--resalte")}${texto}</a>`;
    });

    const enlacesSesion = [
      `<a class="btn btn--plain" href="${url("login")}">Iniciar sesión</a>`,
      `<a class="btn btn--plain" href="${url("registro")}">Crear Cuenta</a>`
    ];

    const avatar = u && u.foto
      ? `<img class="avatar__foto" src="${esc(u.foto)}" alt="">`
      : ico("usuario");

    const itemMenu = (destino, texto) => {
      const actual = pagina === destino ? 'aria-current="page"' : "";
      return `<a class="dropdown__item" href="${url(destino)}" ${actual}>${texto}</a>`;
    };

    const menuUsuario = u ? `
      <div class="dropdown">
        <button class="avatar" type="button" aria-label="Menú de usuario" aria-expanded="false"
                aria-haspopup="true" data-dropdown-toggle="menu-usuario"
                style="--_marco:${esc(u.marco || "var(--white-100)")}">${avatar}</button>
        <div class="dropdown__panel" id="menu-usuario" data-dropdown hidden>
          <div class="dropdown__item" role="presentation">
            <span>@${esc(u.nombre)}<small>${esc(u.correo)}</small></span>
          </div>
          ${itemMenu("perfil", "Mi perfil")}
          ${itemMenu("guardados", "Guardados")}
          ${itemMenu("aportes", "Historial de aportes")}
          ${itemMenu("ajustes", "Ajustes y privacidad")}
          <button class="dropdown__item" type="button" data-accion="compartir">Compartir</button>
          <button class="dropdown__item" type="button" data-accion="salir">Cerrar sesión</button>
        </div>
      </div>` : "";

    //menu de tres puntos para quien no inicio sesion con los botones de sesion
    const filasSesion = enlacesSesion
      .map(a => `<div class="dropdown__fila">${a}</div>`)
      .join("");

    const menuSesion = u ? "" : `
      <div class="dropdown menu-sesion">
        <button class="avatar" type="button" aria-label="Abrir menú de sesión" aria-expanded="false"
                aria-haspopup="true" data-dropdown-toggle="menu-sesion">${ico("mas")}</button>
        <div class="dropdown__panel" id="menu-sesion" data-dropdown hidden>${filasSesion}</div>
      </div>`;

    //el menu movil usa el mismo patron de dropdown y solo se ve en pantallas pequenas
    const filasMovil = [...enlaces, ...(u ? [] : enlacesSesion)]
      .map(a => `<div class="dropdown__fila">${a}</div>`)
      .join("");

    el.innerHTML = `
      <div class="site-header__inner container">
        <a class="logo" href="${BASE}index.html" aria-label="Anilogue, ir al inicio">${logo()}</a>
        <nav class="main-nav" aria-label="Navegación principal">
          <div class="main-nav__list">${enlaces.join("")}</div>
        </nav>
        <form class="search" role="search" action="${url("buscar")}">
          <input type="search" name="q" placeholder="Buscar…" aria-label="Buscar en Anilogue">
          <button type="submit" aria-label="Buscar">${ico("buscar")}</button>
        </form>
        ${menuSesion}
        ${menuUsuario}
        <div class="dropdown menu-movil">
          <button class="avatar" type="button" aria-label="Abrir menú" aria-expanded="false"
                  aria-haspopup="true" data-dropdown-toggle="menu-movil">${ico("mas")}</button>
          <div class="dropdown__panel" id="menu-movil" data-dropdown hidden>${filasMovil}</div>
        </div>
      </div>`;
  }

  function pie(el) {
    const redes = ["facebook", "instagram", "youtube", "linkedin"]
      .map(r => `<a href="#" aria-label="${r}">${ico(r)}</a>`)
      .join("");

    el.innerHTML = `
      <div class="site-footer__inner container">
        <div class="site-footer__marca">
          <a class="logo logo--grande logo--mono" href="${BASE}index.html" aria-label="Anilogue">${logoPie()}</a>
          <small class="site-footer__copia">© 2026 All Rights Reserved</small>
        </div>
        <div class="site-footer__texto">
          <h2>Anilogue</h2>
          <p>Tiendas, eventos, restaurantes y comunidad otaku de La Paz. Filtra por temática y guarda lo que te gusta.</p>
          <div class="redes">${redes}</div>
        </div>
      </div>`;
  }

  /*confeti una rafaga corta de piezas cyan amarillas y rosas que sale del boton pulsado no se muestra si la persona pidio reducir el movimiento*/
  function confeti(origen) {
    if (!origen || sinMovimiento()) {
      return;
    }

    const caja = origen.getBoundingClientRect();
    const x = caja.left + caja.width / 2;
    const y = caja.top + caja.height / 2;
    const colores = ["var(--confetti-cyan)", "var(--confetti-yellow)", "var(--confetti-pink)"];

    const capa = document.createElement("div");
    capa.className = "confeti";
    capa.setAttribute("aria-hidden", "true");
    document.body.append(capa);

    for (let i = 0; i < 24; i++) {
      const pieza = document.createElement("span");
      pieza.className = "confeti__pieza";
      pieza.style.left = `${x}px`;
      pieza.style.top = `${y}px`;
      pieza.style.background = colores[i % colores.length];

      //una de cada tres piezas es un circulo para dar variedad
      if (i % 3 === 0) {
        pieza.style.width = "8px";
        pieza.style.height = "8px";
        pieza.style.borderRadius = "50%";
      }

      capa.append(pieza);

      const angulo = Math.random() * Math.PI * 2;
      const fuerza = 40 + Math.random() * 70;
      const dx = Math.cos(angulo) * fuerza;
      const dy = Math.sin(angulo) * fuerza;
      const giro = (Math.random() - .5) * 720;

      pieza.animate([
        {
          transform: "translate(-50%, -50%) rotate(0deg)",
          opacity: 1
        },
        {
          transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${giro / 2}deg)`,
          opacity: 1,
          offset: .55
        },
        {
          transform: `translate(calc(-50% + ${dx * 1.15}px), calc(-50% + ${dy + 60}px)) rotate(${giro}deg)`,
          opacity: 0
        }
      ], {
        duration: 700 + Math.random() * 300,
        easing: "cubic-bezier(.2, .7, .3, 1)",
        fill: "forwards"
      });
    }

    setTimeout(() => capa.remove(), 1200);
  }

  /*menus desplegables se usa delegacion de eventos para que funcionen tambien con contenido dinamico*/

  function cerrarPanel(panel) {
    panel.hidden = true;
    document.querySelector(`[data-dropdown-toggle="${panel.id}"]`)?.setAttribute("aria-expanded", "false");
  }

  document.addEventListener("click", e => {
    const interruptor = e.target.closest("[data-dropdown-toggle]");
    const dentro = e.target.closest("[data-dropdown]");

    //cierra los demas paneles abiertos salvo aquel en el que se hizo clic
    document.querySelectorAll("[data-dropdown]:not([hidden])").forEach(panel => {
      const esElMismo = interruptor && panel.id === interruptor.dataset.dropdownToggle;
      if (panel !== dentro && !esElMismo) {
        cerrarPanel(panel);
      }
    });

    if (interruptor) {
      const panel = document.getElementById(interruptor.dataset.dropdownToggle);
      const abrir = panel.hidden;
      panel.hidden = !abrir;
      interruptor.setAttribute("aria-expanded", abrir);
    } else if (e.target.closest("[data-cerrar]") && dentro) {
      cerrarPanel(dentro);
    }

    if (e.target.closest("[data-accion='salir']")) {
      salir();
    }

    //compartir del menu de perfil reutiliza el modal de las cards pero con el enlace general de la pagina
    if (e.target.closest("[data-accion='compartir']")) {
      if (dentro) {
        cerrarPanel(dentro);
      }
      compartir({ titulo: "Anilogue", url: urlGeneral() });
    }

    //el composedpath se calcula al inicio del clic asi que sigue siendo valido
    //aunque el popover vuelva a dibujar su contenido durante el mismo evento
    const clicDentroDelPopover = popoverActivo && e.composedPath().includes(popoverActivo.caja);
    const disparador = e.target.closest("[data-guardar]");

    if (disparador) {
      const eraElMismo = popoverActivo && popoverActivo.disparador === disparador;
      cerrarGuardar();
      if (!eraElMismo) {
        abrirGuardar(disparador.dataset.tipo, disparador.dataset.id, disparador);
      }
    } else if (popoverActivo && !clicDentroDelPopover) {
      cerrarGuardar();
    }
  });

  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") {
      return;
    }

    if (popoverActivo) {
      cerrarGuardar(true);
      return;
    }

    document.querySelectorAll("[data-dropdown]:not([hidden])").forEach(panel => {
      cerrarPanel(panel);
      document.querySelector(`[data-dropdown-toggle="${panel.id}"]`)?.focus();
    });
  });

  /*popover guardar en aparece junto al boton de guardar se coloca debajo del boton y si no hay espacio pasa a mostrarse encima*/

  let popoverActivo = null;

  function cerrarGuardar(devolverFoco = false) {
    if (!popoverActivo) {
      return;
    }

    const { caja, disparador, reubicar } = popoverActivo;
    window.removeEventListener("resize", reubicar);
    caja.remove();
    disparador.setAttribute("aria-expanded", "false");
    popoverActivo = null;

    if (devolverFoco) {
      disparador.focus();
    }
  }

  function ubicarPopover(caja, disparador) {
    const margen = 8;
    const r = disparador.getBoundingClientRect();
    const ancho = caja.offsetWidth;
    const alto = caja.offsetHeight;

    const espacioAbajo = innerHeight - r.bottom;
    const abajo = espacioAbajo >= alto + margen * 2 || espacioAbajo >= r.top;

    //el borde izquierdo se alinea con el boton sin salirse de la pantalla
    const izquierda = Math.min(Math.max(margen, r.left), innerWidth - ancho - margen);
    const superior = abajo ? r.bottom + margen : r.top - alto - margen;

    //la flecha apunta al centro del boton
    const flecha = Math.min(Math.max(20, r.left + r.width / 2 - izquierda - 8), ancho - 36);

    caja.style.left = `${izquierda + scrollX}px`;
    caja.style.top = `${superior + scrollY}px`;
    caja.dataset.lado = abajo ? "abajo" : "arriba";
    caja.style.setProperty("--flecha-x", `${flecha}px`);
  }

  function abrirGuardar(tipo, id, disparador) {
    if (!usuario()) {
      const siguiente = encodeURIComponent(location.pathname + location.search);
      location.href = url("login", `?next=${siguiente}`);
      return;
    }

    const k = clave(tipo, id);
    const cols = colecciones();
    const seleccion = new Set(cols.filter(c => c.items.includes(k)).map(c => c.id));
    const estabaGuardado = seleccion.size > 0;

    const caja = document.createElement("div");
    caja.className = "popover";
    caja.setAttribute("role", "dialog");
    caja.setAttribute("aria-labelledby", "mg-t");
    caja.innerHTML = `
      <h2 id="mg-t">Guardar en…</h2>
      <ul class="lista-col"></ul>
      <button type="button" class="btn btn--block btn--entre" data-nueva>
        + Nueva colección ${ico("abajo")}
      </button>
      <div class="nueva-form" hidden>
        <div class="campo">
          <label for="mg-nom">Nombre de la colección</label>
          <input id="mg-nom" placeholder="Por ejemplo, Ruta otaku del sábado" maxlength="40">
        </div>
        <div class="acciones-form">
          <button type="button" class="btn" data-cancelar-nueva>${ico("cerrar")}Cancelar</button>
          <button type="button" class="btn" data-crear disabled>${ico("detalles")}Crear</button>
        </div>
      </div>
      <div class="acciones-form">
        <button type="button" class="btn btn--primary" data-ok></button>
      </div>`;
    document.body.append(caja);

    const reubicar = () => ubicarPopover(caja, disparador);
    popoverActivo = { caja, disparador, reubicar };
    window.addEventListener("resize", reubicar);
    disparador.setAttribute("aria-expanded", "true");

    const $ = selector => caja.querySelector(selector);
    const nombre = $("#mg-nom");

    const pintar = () => {
      $(".lista-col").innerHTML = cols.map(c => `
        <li>
          <button type="button" class="btn btn--col" aria-pressed="${seleccion.has(c.id)}" data-col="${c.id}">
            <span>${esc(c.nombre)} · ${c.items.length}</span>
            ${seleccion.has(c.id) ? ico("check", "icono--blanco") : ""}
          </button>
        </li>`).join("");

      const ok = $("[data-ok]");
      ok.textContent = seleccion.size || !estabaGuardado ? "Guardar" : "Quitar de guardados";

      //el boton queda deshabilitado hasta que se elija una coleccion
      ok.disabled = !seleccion.size && !estabaGuardado;
      reubicar();
    };

    caja.onclick = e => {
      const col = e.target.closest("[data-col]");

      if (col) {
        seleccion.has(col.dataset.col) ? seleccion.delete(col.dataset.col) : seleccion.add(col.dataset.col);
        pintar();
      }

      if (e.target.closest("[data-nueva]")) {
        $(".nueva-form").hidden = false;
        $("[data-nueva]").hidden = true;
        reubicar();
        nombre.focus();
      }

      if (e.target.closest("[data-cancelar-nueva]")) {
        $(".nueva-form").hidden = true;
        $("[data-nueva]").hidden = false;
        reubicar();
      }

      if (e.target.closest("[data-crear]")) {
        const nueva = { id: `c${Date.now()}`, nombre: nombre.value.trim(), items: [] };
        cols.push(nueva);
        seleccion.add(nueva.id);
        guardar("anilogue_colecciones", cols);
        nombre.value = "";
        $(".nueva-form").hidden = true;
        $("[data-nueva]").hidden = false;
        pintar();
      }

      if (e.target.closest("[data-ok]")) {
        const guardaAlgo = seleccion.size > 0;

        cols.forEach(c => {
          const posicion = c.items.indexOf(k);
          if (seleccion.has(c.id) && posicion < 0) {
            c.items.push(k);
          }
          if (!seleccion.has(c.id) && posicion >= 0) {
            c.items.splice(posicion, 1);
          }
        });

        guardar("anilogue_colecciones", cols);
        refrescarBotones();
        cerrarGuardar(true);

        //el confeti sale del boton de guardar solo cuando algo queda guardado
        if (guardaAlgo) {
          confeti(disparador);
        }

        document.dispatchEvent(new CustomEvent("guardados:cambio"));
      }
    };

    nombre.oninput = () => {
      $("[data-crear]").disabled = !nombre.value.trim();
    };

    //si el foco sale del popover hacia otro elemento de la pagina se cierra
    caja.addEventListener("focusout", e => {
      if (e.relatedTarget && !caja.contains(e.relatedTarget) && e.relatedTarget !== disparador) {
        cerrarGuardar();
      }
    });

    pintar();
    caja.querySelector("[data-col]")?.focus({ preventScroll: true });
    caja.scrollIntoView({ block: "nearest", behavior: sinMovimiento() ? "auto" : "smooth" });
  }


  /*modales comparten una base dialog nativo centrado con el fondo oscurecido al 25 por ciento y se cierran con escape o con la x*/

  function modal(clase, html, { cerrarFuera = true } = {}) {
    const dlg = document.createElement("dialog");
    dlg.className = `modal ${clase}`;
    dlg.innerHTML = `<div class="modal__caja">${html}</div>`;
    document.body.append(dlg);

    dlg.addEventListener("close", () => dlg.remove());

    //un clic en el area oscura cierra el modal salvo en el formulario de aportes para no perder lo escrito
    dlg.addEventListener("click", e => {
      if (cerrarFuera && e.target === dlg) {
        dlg.close();
      }
      if (e.target.closest("[data-modal-cerrar]")) {
        dlg.close();
      }
    });

    dlg.showModal();
    return dlg;
  }

  const botonCerrarModal = () => `
    <button class="btn btn--icono modal__x" type="button" data-modal-cerrar aria-label="Cerrar">${ico("cerrar")}</button>`;

  /*compartir las redes salen de simple icons y el enlace se copia con un clic*/

  const GLIFO = {
    whatsapp: "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z",
    facebook: "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z",
    x: "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z",
    telegram: "M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z",
    correo: "M4 6h16a1 1 0 0 1 1 1v.4l-9 6.1-9-6.1V7a1 1 0 0 1 1-1zM3 9.8l9 6.1 9-6.1V17a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z",
    mensajes: "M5 3h14a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H10l-5 4v-4a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z"
  };

  const REDES_COMPARTIR = [
    ["whatsapp", "WhatsApp", "#25D366", (u, t) => `https://wa.me/?text=${encodeURIComponent(`${t} ${u}`)}`],
    ["facebook", "Facebook", "#1877F2", u => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}`],
    ["x", "X", "#000000", (u, t) => `https://twitter.com/intent/tweet?url=${encodeURIComponent(u)}&text=${encodeURIComponent(t)}`],
    ["telegram", "Telegram", "#26A5E4", (u, t) => `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(t)}`],
    ["mensajes", "Mensajes", "#34A853", (u, t) => `sms:?&body=${encodeURIComponent(`${t} ${u}`)}`],
    ["correo", "Correo", "#771735", (u, t) => `mailto:?subject=${encodeURIComponent(t)}&body=${encodeURIComponent(u)}`]
  ];

  //enlace general de la pagina sin el index html final
  const urlGeneral = () => new URL(`${BASE}index.html`, location.href).href.replace(/index\.html$/, "");

  function compartir({ titulo = "Anilogue", url: enlace = location.href } = {}) {
    const redes = REDES_COMPARTIR.map(([id, nombre, color, armar]) => `
      <li>
        <a class="compartir__red" href="${esc(armar(enlace, titulo))}" target="_blank" rel="noopener">
          <span class="compartir__icono" style="--_red:${color}">
            <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="${GLIFO[id]}" fill="#fff"/></svg>
          </span>
          <span>${nombre}</span>
        </a>
      </li>`).join("");

    const dlg = modal("modal--compartir", `
      <div class="modal__cab">
        <h2 id="cp-t">Compartir</h2>
        ${botonCerrarModal()}
      </div>
      <ul class="compartir__redes">${redes}</ul>
      <div class="compartir__enlace">
        <input type="text" readonly value="${esc(enlace)}" aria-label="Enlace para compartir">
        <button class="btn btn--primary" type="button" data-copiar>Copiar</button>
      </div>
      <p class="sr-only" role="status" data-copiado></p>`);

    dlg.setAttribute("aria-labelledby", "cp-t");

    const campo = dlg.querySelector("input");
    const boton = dlg.querySelector("[data-copiar]");
    let reinicio;

    boton.onclick = async () => {
      let ok = true;

      try {
        await navigator.clipboard.writeText(enlace);
      } catch {
        //alternativa para navegadores sin acceso al portapapeles
        campo.select();
        ok = document.execCommand?.("copy") ?? false;
      }

      boton.textContent = ok ? "¡Copiado!" : "Copia el enlace";
      dlg.querySelector("[data-copiado]").textContent = ok ? "Enlace copiado" : "";
      clearTimeout(reinicio);
      reinicio = setTimeout(() => {
        boton.textContent = "Copiar";
      }, 2000);
    };

    campo.onfocus = () => campo.select();
    return dlg;
  }

  /*asistencia el json guarda la cantidad base de personas que iran y cada persona suma uno al marcar ir como no hay servidor la marca se guarda en este navegador*/

  const asistencias = () => leer("anilogue_asistencias", {});

  function voy(tipo, id) {
    const u = usuario();
    return !!u && (asistencias()[u.correo] || []).includes(clave(tipo, id));
  }

  const asistentesTxt = n => n === 1 ? "1 persona irá" : `${n.toLocaleString("es")} personas irán`;

  function refrescarAsistencia() {
    document.querySelectorAll("[data-asistentes]").forEach(el => {
      const { tipo, id, base } = el.dataset;
      el.textContent = asistentesTxt(+base + (voy(tipo, id) ? 1 : 0));
    });

    document.querySelectorAll("[data-ir]").forEach(boton => {
      boton.setAttribute("aria-pressed", voy(boton.dataset.tipo, boton.dataset.id));
    });
  }

  function alternarAsistencia(tipo, id, disparador) {
    const u = usuario();

    if (!u) {
      const siguiente = encodeURIComponent(location.pathname + location.search);
      location.href = url("login", `?next=${siguiente}`);
      return;
    }

    const todo = asistencias();
    const lista = new Set(todo[u.correo] || []);
    const k = clave(tipo, id);
    const marca = !lista.has(k);

    marca ? lista.add(k) : lista.delete(k);
    todo[u.correo] = [...lista];
    guardar("anilogue_asistencias", todo);
    refrescarAsistencia();

    if (marca) {
      confeti(disparador);
    }
  }

  /*aportes formulario en modal envia un correo con formsubmit que funciona desde un sitio estatico sin servidor la primera vez que se envia formsubmit manda un correo de activacion a esa direccion*/

  const APORTES_CORREO = "lizetblatnik@gmail.com";
  const APORTES_MAX_PALABRAS = 800;
  const APORTES_MAX_IMAGENES = 4;

  const TIPOS_APORTE = [
    ["corregir", "Corregir información", "¿Qué quieres corregir?", "Cuéntanos qué cambió", ["Horarios", "Dirección", "Etiquetas", "Redes", "Otro"]],
    ["sugerir", "Sugerir algo nuevo", "¿Qué quieres sugerir?", "Cuéntanos tu sugerencia", ["Actividad", "Producto o servicio", "Etiqueta", "Otro"]],
    ["fotos", "Agregar fotos", "", "Cuéntanos sobre las fotos (opcional)", []]
  ];

  const aportesLocales = () => leer("anilogue_aportes", []);

  const contarPalabras = t => (t.match(/\S+/g) || []).length;

  //corta el texto justo despues de la palabra numero max
  function recortarPalabras(t, max) {
    const palabras = [...t.matchAll(/\S+/g)];
    if (palabras.length <= max) {
      return t;
    }
    const ultima = palabras[max - 1];
    return t.slice(0, ultima.index + ultima[0].length);
  }

  //reduce las fotos para que el correo no pese demasiado
  async function comprimirImagen(archivo, indice) {
    try {
      const bmp = await createImageBitmap(archivo);
      const escala = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const lienzo = document.createElement("canvas");
      lienzo.width = Math.round(bmp.width * escala);
      lienzo.height = Math.round(bmp.height * escala);
      const ctx = lienzo.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, lienzo.width, lienzo.height);
      ctx.drawImage(bmp, 0, 0, lienzo.width, lienzo.height);
      const blob = await new Promise(ok => lienzo.toBlob(ok, "image/jpeg", .82));
      return blob ? { blob, nombre: `aporte-${indice}.jpg` } : { blob: archivo, nombre: archivo.name };
    } catch {
      return { blob: archivo, nombre: archivo.name };
    }
  }

  async function abrirAporte(tipo, id) {
    const u = usuario();
    const it = (await datos(tipo)).items.find(x => x.id === id);

    if (!it) {
      return;
    }

    const nombre = it.nombre || it.titulo;
    const siguiente = encodeURIComponent(location.pathname + location.search);

    //sin sesion en lugar del formulario se muestra la pantalla para iniciar sesion
    if (!u) {
      const dlg = modal("modal--aporte", `
        <div class="modal__cab">
          <h2 id="ap-t">Inicia sesión para aportar</h2>
          ${botonCerrarModal()}
        </div>
        <p>Necesitas una cuenta para aportar sobre <strong>${esc(nombre)}</strong>. Así podemos avisarte por correo cuando tu aporte sea agregado.</p>
        <div class="aporte__acciones aporte__acciones--columna">
          <a class="btn btn--primary btn--block" href="${url("login", `?next=${siguiente}`)}">Iniciar sesión</a>
          <a class="btn btn--block" href="${url("registro", `?next=${siguiente}`)}">Crear cuenta</a>
        </div>`);
      dlg.setAttribute("aria-labelledby", "ap-t");
      return;
    }

    const etiquetas = (it.etiquetas || []).slice(0, 3).join(" · ");

    const dlg = modal("modal--aporte", "", { cerrarFuera: false });
    dlg.setAttribute("aria-labelledby", "ap-t");
    const caja = dlg.querySelector(".modal__caja");

    const estado = {
      tipo: TIPOS_APORTE[0][0],
      categoria: TIPOS_APORTE[0][4][0],
      texto: "",
      enlace: "",
      imagenes: []
    };

    const formulario = () => {
      caja.innerHTML = `
        <div class="modal__cab">
          <h2 id="ap-t">Haz un aporte</h2>
          ${botonCerrarModal()}
        </div>
        <p class="aporte__ayuda">Ayuda a mantener la información al día para toda la comunidad.</p>

        <div class="aporte__sobre">
          <div class="aporte__sobre-img">${media(it)}</div>
          <div>
            <small>Aportas sobre</small>
            <strong>${esc(nombre)}</strong>
            <span>${esc(etiquetas)}</span>
          </div>
        </div>

        <form class="aporte__form" novalidate>
          <fieldset class="aporte__grupo">
            <legend>Tipo de aporte</legend>
            <div class="aporte__ops" data-ops-tipo></div>
          </fieldset>

          <fieldset class="aporte__grupo" data-grupo-cat>
            <legend data-leyenda-cat></legend>
            <div class="aporte__ops" data-ops-cat></div>
          </fieldset>

          <div class="campo">
            <label for="ap-texto" data-etiqueta-texto></label>
            <textarea id="ap-texto" rows="5" aria-describedby="ap-cuenta"></textarea>
            <p class="aporte__cuenta" id="ap-cuenta"></p>
          </div>

          <div class="aporte__drop" data-drop>
            <p>Arrastra fotos o pega un enlace (opcional)</p>
            <button class="btn" type="button" data-elegir>Elegir fotos</button>
            <input type="file" accept="image/*" multiple hidden data-archivos>
            <ul class="aporte__miniaturas" data-miniaturas></ul>
            <label class="sr-only" for="ap-enlace">Enlace (opcional)</label>
            <input id="ap-enlace" type="url" inputmode="url" placeholder="https://…" autocomplete="off">
          </div>

          <p class="aporte__aviso" role="alert" data-aviso hidden></p>
          <p class="form-msg" role="alert" data-error></p>
          <p class="aporte__nota">Revisamos cada aporte antes de publicarlo.</p>

          <div class="aporte__acciones">
            <button class="btn btn--primary" type="submit" data-enviar>Enviar aporte</button>
            <button class="btn" type="button" data-modal-cerrar>Cancelar</button>
          </div>
        </form>`;

      const $ = sel => caja.querySelector(sel);
      const form = $("form");
      const texto = $("#ap-texto");
      const enlace = $("#ap-enlace");
      const archivos = $("[data-archivos]");
      const error = $("[data-error]");
      const aviso = $("[data-aviso]");

      //mensaje de un solo uso por limite que se superó al intentar agregar mas imagenes
      let extraImagenes = "";

      const chips = (lista, actual, atributo) => lista.map(([valor, texto]) => `
        <button type="button" class="chip" ${atributo}="${esc(valor)}" aria-pressed="${valor === actual}">${esc(texto)}</button>`).join("");

      const pintarOpciones = () => {
        const def = TIPOS_APORTE.find(t => t[0] === estado.tipo);
        $("[data-ops-tipo]").innerHTML = chips(TIPOS_APORTE.map(t => [t[0], t[1]]), estado.tipo, "data-tipo-aporte");
        $("[data-grupo-cat]").hidden = !def[4].length;
        $("[data-leyenda-cat]").textContent = def[2];
        $("[data-ops-cat]").innerHTML = chips(def[4].map(c => [c, c]), estado.categoria, "data-cat");
        $("[data-etiqueta-texto]").textContent = def[3];
        texto.required = estado.tipo !== "fotos";
      };

      const pintarAvisos = () => {
        const mensajes = [];
        const palabras = contarPalabras(texto.value);

        $("#ap-cuenta").textContent = `${palabras} / ${APORTES_MAX_PALABRAS} palabras`;

        if (palabras >= APORTES_MAX_PALABRAS) {
          mensajes.push(`Llegaste al límite de ${APORTES_MAX_PALABRAS} palabras. No se puede escribir más.`);
        }

        if (estado.imagenes.length >= APORTES_MAX_IMAGENES) {
          mensajes.push(`Llegaste al límite de ${APORTES_MAX_IMAGENES} imágenes. Quita una si quieres cambiarla.`);
        }

        if (extraImagenes) {
          mensajes.push(extraImagenes);
        }

        aviso.textContent = mensajes.join(" ");
        aviso.hidden = !mensajes.length;
        $("[data-elegir]").disabled = estado.imagenes.length >= APORTES_MAX_IMAGENES;
      };

      const pintarMiniaturas = () => {
        $("[data-miniaturas]").innerHTML = estado.imagenes.map((im, i) => `
          <li>
            <img src="${im.vista}" alt="Imagen ${i + 1} para el aporte">
            <button type="button" class="aporte__quitar" data-quitar="${i}" aria-label="Quitar imagen ${i + 1}">${ico("cerrar")}</button>
          </li>`).join("");
        pintarAvisos();
      };

      const agregarArchivos = async lista => {
        const todas = [...lista];
        const imagenes = todas.filter(f => f.type.startsWith("image/"));
        const libres = APORTES_MAX_IMAGENES - estado.imagenes.length;
        const aceptadas = imagenes.slice(0, Math.max(0, libres));
        const notas = [];

        if (imagenes.length < todas.length) {
          notas.push("Solo se aceptan imágenes.");
        }

        if (imagenes.length > libres) {
          notas.push(`Solo caben ${APORTES_MAX_IMAGENES} imágenes en total; se descartaron ${imagenes.length - Math.max(0, libres)}.`);
        }

        extraImagenes = notas.join(" ");

        for (const archivo of aceptadas) {
          const { blob, nombre: nombreArchivo } = await comprimirImagen(archivo, estado.imagenes.length + 1);
          estado.imagenes.push({ blob, nombre: nombreArchivo, vista: URL.createObjectURL(blob) });
        }

        pintarMiniaturas();
      };

      texto.value = estado.texto;
      enlace.value = estado.enlace;
      pintarOpciones();
      pintarMiniaturas();

      caja.onclick = e => {
        const t = e.target.closest("[data-tipo-aporte]");
        const c = e.target.closest("[data-cat]");
        const q = e.target.closest("[data-quitar]");

        if (t) {
          estado.tipo = t.dataset.tipoAporte;
          estado.categoria = TIPOS_APORTE.find(x => x[0] === estado.tipo)[4][0] || "";
          pintarOpciones();
        }

        if (c) {
          estado.categoria = c.dataset.cat;
          pintarOpciones();
        }

        if (q) {
          const [quitada] = estado.imagenes.splice(+q.dataset.quitar, 1);
          URL.revokeObjectURL(quitada.vista);
          extraImagenes = "";
          pintarMiniaturas();
        }

        if (e.target.closest("[data-elegir]")) {
          archivos.click();
        }
      };

      texto.oninput = () => {
        //al pasar el limite el texto se corta en la palabra 800
        if (contarPalabras(texto.value) > APORTES_MAX_PALABRAS) {
          texto.value = recortarPalabras(texto.value, APORTES_MAX_PALABRAS);
        }
        estado.texto = texto.value;
        pintarAvisos();
      };

      enlace.oninput = () => {
        estado.enlace = enlace.value;
      };

      archivos.onchange = () => {
        agregarArchivos(archivos.files);
        archivos.value = "";
      };

      //arrastrar y soltar sobre la zona punteada
      const zona = $("[data-drop]");

      ["dragenter", "dragover"].forEach(ev => zona.addEventListener(ev, e => {
        e.preventDefault();
        zona.classList.add("aporte__drop--activa");
      }));

      ["dragleave", "drop"].forEach(ev => zona.addEventListener(ev, e => {
        e.preventDefault();
        zona.classList.remove("aporte__drop--activa");
      }));

      zona.addEventListener("drop", e => {
        agregarArchivos(e.dataTransfer.files);
      });

      //pegar una imagen del portapapeles o un enlace fuera de los campos de texto
      caja.addEventListener("paste", e => {
        const archivosPegados = e.clipboardData?.files;

        if (archivosPegados?.length) {
          e.preventDefault();
          agregarArchivos(archivosPegados);
          return;
        }

        const pegado = e.clipboardData?.getData("text")?.trim();
        const enCampo = e.target.closest("input, textarea");

        if (!enCampo && /^https?:\/\/\S+$/i.test(pegado || "")) {
          enlace.value = pegado;
          estado.enlace = pegado;
        }
      });

      form.onsubmit = async e => {
        e.preventDefault();
        error.textContent = "";
        enlace.removeAttribute("aria-invalid");
        texto.removeAttribute("aria-invalid");

        const palabras = contarPalabras(texto.value);
        const vinculo = enlace.value.trim();

        if (estado.tipo !== "fotos" && !palabras) {
          texto.setAttribute("aria-invalid", "true");
          texto.focus();
          error.textContent = "Cuéntanos un poco más para poder enviar tu aporte.";
          return;
        }

        if (vinculo && !/^https?:\/\/\S+\.\S+/i.test(vinculo)) {
          enlace.setAttribute("aria-invalid", "true");
          enlace.focus();
          error.textContent = "Escribe un enlace válido que empiece con http:// o https://.";
          return;
        }

        if (estado.tipo === "fotos" && !estado.imagenes.length && !vinculo) {
          error.textContent = "Agrega al menos una foto o pega un enlace.";
          return;
        }

        const boton = $("[data-enviar]");
        boton.disabled = true;
        boton.textContent = "Enviando…";

        const tipoTxt = TIPOS_APORTE.find(t => t[0] === estado.tipo)[1];
        const datosCorreo = new FormData();
        datosCorreo.append("_subject", `Nuevo aporte en Anilogue: ${nombre}`);
        datosCorreo.append("_template", "table");
        datosCorreo.append("_captcha", "false");
        datosCorreo.append("_replyto", u.correo);
        datosCorreo.append("Usuario", `@${u.nombre}`);
        datosCorreo.append("Correo del usuario", u.correo);
        datosCorreo.append("Aporte sobre", `${nombre} (${tipo}/${id})`);
        datosCorreo.append("Tipo de aporte", tipoTxt);
        datosCorreo.append("Qué quiere aportar", estado.categoria || "—");
        datosCorreo.append("Mensaje", texto.value.trim() || "—");
        datosCorreo.append("Enlace", vinculo || "—");
        datosCorreo.append("Imágenes adjuntas", String(estado.imagenes.length));
        datosCorreo.append("Página", location.href);
        estado.imagenes.forEach(im => datosCorreo.append("attachment", im.blob, im.nombre));

        try {
          const r = await fetch(`https://formsubmit.co/ajax/${APORTES_CORREO}`, {
            method: "POST",
            headers: { Accept: "application/json" },
            body: datosCorreo
          });
          const respuesta = await r.json().catch(() => ({}));

          if (!r.ok || String(respuesta.success) === "false") {
            throw new Error(respuesta.message || "falló el envío");
          }
        } catch {
          boton.disabled = false;
          boton.textContent = "Enviar aporte";
          error.textContent = "No pudimos enviar tu aporte. Revisa tu conexión e inténtalo de nuevo.";
          return;
        }

        //queda guardado en el historial de la persona como en revision
        const lista = aportesLocales();
        lista.push({
          id: `a${Date.now()}`,
          correo: u.correo,
          ts: Date.now(),
          fecha: iso(new Date()),
          tipoItem: tipo,
          itemId: id,
          nombre,
          tipo: tipoTxt,
          categoria: estado.categoria,
          texto: texto.value.trim(),
          imagenes: estado.imagenes.length,
          estado: "En revisión"
        });
        guardar("anilogue_aportes", lista);

        estado.imagenes.forEach(im => URL.revokeObjectURL(im.vista));
        gracias();
      };

      texto.focus({ preventScroll: true });
    };

    //pantalla de agradecimiento
    const gracias = () => {
      caja.innerHTML = `
        <div class="modal__cab">
          <h2 id="ap-t">¡Gracias por aportar!</h2>
          ${botonCerrarModal()}
        </div>
        <p>Tu aporte está en revisión. Si lo agregamos a la página, te avisaremos por correo electrónico a <strong>${esc(u.correo)}</strong>.</p>
        <div class="aporte__acciones aporte__acciones--columna">
          <button class="btn btn--primary btn--block" type="button" data-modal-cerrar>Volver a ${esc(nombre)}</button>
          <button class="btn btn--block" type="button" data-otro>Hacer otro aporte</button>
        </div>`;

      caja.onclick = e => {
        if (e.target.closest("[data-otro]")) {
          Object.assign(estado, { tipo: TIPOS_APORTE[0][0], categoria: TIPOS_APORTE[0][4][0], texto: "", enlace: "", imagenes: [] });
          formulario();
        }
      };

      confeti(caja.querySelector(".btn--primary"));
    };

    formulario();
  }

  //los botones de las cards usan delegacion de eventos para funcionar tambien con contenido dinamico
  document.addEventListener("click", e => {
    const botonCompartir = e.target.closest("[data-compartir]");
    const botonAporte = e.target.closest("[data-aporte]");
    const botonIr = e.target.closest("[data-ir]");

    if (botonCompartir) {
      compartir({ titulo: botonCompartir.dataset.titulo || "Anilogue", url: location.href });
    }

    if (botonAporte) {
      abrirAporte(botonAporte.dataset.tipo, botonAporte.dataset.id);
    }

    if (botonIr) {
      alternarAsistencia(botonIr.dataset.tipo, botonIr.dataset.id, botonIr);
    }
  });

  /*tarjetas reutilizables*/

  const media = it => {
    if (it.imagen) {
      return `<img src="${BASE}${esc(it.imagen)}" alt="${esc(it.nombre)}" loading="lazy">`;
    }
    return `<div class="placeholder" role="img" aria-label="Imagen pendiente de ${esc(it.nombre)}"></div>`;
  };

  const btnGuardar = (tipo, id) => {
    const activo = estaGuardado(tipo, id);
    return `
      <button class="btn" type="button" data-guardar data-tipo="${tipo}" data-id="${esc(id)}"
              aria-pressed="${activo}" aria-haspopup="dialog" aria-expanded="false">
        ${ico(activo ? "guardar-morado" : "guardar")}<span>${activo ? "Guardado" : "Guardar"}</span>
      </button>`;
  };

  const btnAporte = (tipo, id) => `
    <button class="btn" type="button" data-aporte data-tipo="${tipo}" data-id="${esc(id)}" aria-haspopup="dialog">
      ${ico("detalles")}<span>Aporte</span>
    </button>`;

  const btnIr = (tipo, id) => `
    <button class="btn" type="button" data-ir data-tipo="${tipo}" data-id="${esc(id)}" aria-pressed="${voy(tipo, id)}">
      ${ico("check")}<span>Iré</span>
    </button>`;

  const btnCompartir = (titulo = "Anilogue") => `
    <button class="btn btn--icono" type="button" data-compartir data-titulo="${esc(titulo)}" aria-haspopup="dialog" aria-label="Compartir">
      ${ico("compartir")}
    </button>`;

  const contadorAsistentes = (tipo, it) => `
    <p data-asistentes data-tipo="${tipo}" data-id="${esc(it.id)}" data-base="${+it.asistentes || 0}">${asistentesTxt((+it.asistentes || 0) + (voy(tipo, it.id) ? 1 : 0))}</p>`;

  const btnDetalles = (tipo, id) => {
    const destino = url("detalle", `?tipo=${tipo}&id=${encodeURIComponent(id)}`);
    return `<a class="btn" href="${destino}">${ico("detalles")}Detalles</a>`;
  };

  function tarjetaLugar(it, tipo) {
    const e = estado(it);
    const etiquetas = it.etiquetas
      .slice(0, 3)
      .map(t => `<li class="chip">${esc(t)}</li>`)
      .join("");

    return `
      <article class="card card--lugar">
        <div class="card__media">${media(it)}</div>
        <div class="card__cuerpo">
          <h3>${esc(it.nombre)}</h3>
          <ul class="chips">${etiquetas}</ul>
          <p class="estado ${e.abierto ? "estado--abierto" : ""}">${e.abierto ? "Abierto ahora" : "Cerrado ahora"}</p>
          <p class="card__meta">${e.hoy}</p>
          <div class="card__acciones">${btnGuardar(tipo, it.id)}${btnDetalles(tipo, it.id)}</div>
        </div>
      </article>`;
  }

  function tarjetaEvento(it) {
    const f = fechaObj(it);
    const dia = String(f.getDate()).padStart(2, "0");

    return `
      <article class="card card--evento">
        <div class="fecha" aria-hidden="true">
          <span class="fecha__dia">${dia}</span>
          <span class="fecha__mes">${MESES[f.getMonth()]}</span>
        </div>
        <div class="card__cuerpo">
          <h3>${esc(it.titulo)}</h3>
          <p class="card__meta">
            <time datetime="${it.fecha}T${it.hora}">${it.hora}</time> · ${precioTxt(it.precio)} · ${esc(it.zona)}
          </p>
        </div>
        <div class="card__acciones">${btnGuardar("eventos", it.id)}${btnDetalles("eventos", it.id)}</div>
      </article>`;
  }

  const tarjeta = (it, tipo) => tipo === "eventos" ? tarjetaEvento(it) : tarjetaLugar(it, tipo);

  //muestra solo los primeros n hijos de un contenedor y revela el resto con el boton
  function verMas(contenedor, n, boton) {
    const extra = [...contenedor.children].slice(n);
    extra.forEach(c => c.hidden = true);

    if (!extra.length) {
      boton.hidden = true;
      return;
    }

    boton.hidden = false;
    boton.onclick = () => {
      extra.forEach(c => c.hidden = false);
      boton.hidden = true;
    };
  }

  //al cargar el script se dibujan la cabecera y el pie en cada pagina
  document.querySelectorAll("[data-componente]").forEach(el => {
    (el.dataset.componente === "cabecera" ? cabecera : pie)(el);
  });

  return {
    INICIAL, BASE, imagen, DIAS, DIAS_TXT, MESES, TIPOS,
    finDeSemana, afinidad, esc, ico, leer, guardar, datos, url, fechaObj, precioTxt, estado,
    usuario, entrar, salir, colecciones, clave, estaGuardado, refrescarBotones, abrirGuardar,
    confeti, media, btnGuardar, btnAporte, btnIr, btnCompartir, contadorAsistentes, compartir, abrirAporte,
    aportesLocales, refrescarAsistencia, btnDetalles, tarjeta, tarjetaEvento, tarjetaLugar, verMas
  };
})();
