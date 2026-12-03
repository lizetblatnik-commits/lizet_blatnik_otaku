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
          ${itemMenu("ajustes", "Ajustes y privacidad")}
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
    confeti, media, btnGuardar, btnDetalles, tarjeta, tarjetaEvento, tarjetaLugar, verMas
  };
})();
