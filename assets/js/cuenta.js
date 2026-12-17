/*cuenta js controla mi perfil guardados colecciones y plan del finde y ajustes estas paginas requieren una sesion iniciada*/
(async () => {
  const u = AL.usuario();

  if (!u) {
    const siguiente = encodeURIComponent(location.pathname + location.search);
    location.href = AL.url("login", `?next=${siguiente}`);
    return;
  }

  const pagina = document.body.dataset.pagina;
  const contenedor = document.getElementById("cuenta");
  const esc = AL.esc;

  //tematicas que se ofrecen como chips cuando todavia no hay nada guardado
  const ETIQUETAS_BASE = ["Manga", "Cosplay", "Sanrio", "Papelería", "Figuras", "Torneo", "Ramen", "Clubes"];
  //cantidad de filtros visibles antes de pulsar ver mas filtros
  const FILTROS_VISIBLES = 4;

  //menu lateral en movil se muestra como un panel centrado
  const enlacesMenu = [["perfil", "Mi perfil"], ["guardados", "Guardados"], ["aportes", "Historial de aportes"], ["ajustes", "Ajustes"]]
    .map(([id, texto]) => {
      const actual = pagina === id ? 'aria-current="page"' : "";
      return `<a href="${AL.url(id)}" ${actual}>${texto}</a>`;
    });

  document.querySelector("[data-menu-cuenta]").innerHTML = enlacesMenu.join("");

  /*formulario en linea reutilizable para crear o renombrar una coleccion tiene el campo nombre de la coleccion y los botones cancelar y crear*/
  const formNombre = (valor, alAceptar, etiqueta = "Crear") => {
    const f = document.createElement("form");
    f.className = "nueva-form nueva-form--en-linea";
    f.innerHTML = `
      <div class="campo">
        <label for="nn">Nombre de la colección</label>
        <input id="nn" name="n" value="${esc(valor)}" maxlength="40" required>
      </div>
      <div class="acciones-form acciones-form--inicio">
        <button type="button" class="btn" data-c>${AL.ico("cerrar")}Cancelar</button>
        <button class="btn">${AL.ico("detalles")}${etiqueta}</button>
      </div>`;

    f.onsubmit = e => {
      e.preventDefault();
      const v = f.n.value.trim();
      if (v) {
        alAceptar(v);
      }
    };

    f.querySelector("[data-c]").onclick = () => f.remove();
    setTimeout(() => f.n.focus());
    return f;
  };

  const chipsHTML = (lista, seleccion, abierto = false) => {
    //los filtros seleccionados siempre se ven aunque la lista este plegada
    const botones = lista.map((t, i) => {
      const oculto = i >= FILTROS_VISIBLES && !abierto && !seleccion.has(t) ? "hidden" : "";
      return `
      <li ${oculto}>
        <button type="button" class="chip" data-t="${esc(t)}" aria-pressed="${seleccion.has(t)}">${esc(t)}</button>
      </li>`;
    }).join("");

    const extras = lista.length - FILTROS_VISIBLES;
    const masFiltros = extras > 0 ? `
      <li>
        <button type="button" class="link" data-mas-filtros aria-expanded="${abierto}">${abierto ? "Ver menos filtros" : `Ver ${extras} filtros más`}</button>
      </li>` : "";

    return `<ul class="chips" aria-label="Filtrar por temática">${botones}${masFiltros}</ul>`;
  };

  const alternarChip = (conjunto, t) => conjunto.has(t) ? conjunto.delete(t) : conjunto.add(t);

  /*mi perfil*/

  const MARCOS = [
    "var(--color-bg-avatar)",
    "var(--pink-400)",
    "var(--purple-500)",
    "var(--cyan-500)",
    "var(--yellow-300)"
  ];

  /*la persona mueve y acerca la foto y solo se guarda el cuadro elegido*/
  function recortar(archivo, alGuardar, alFallar) {
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onerror = () => {
      URL.revokeObjectURL(url);
      alFallar();
    };

    img.onload = () => {
      const LADO = 400;
      const dlg = document.createElement("dialog");
      dlg.className = "modal modal--recorte";
      dlg.setAttribute("aria-labelledby", "rc-t");
      dlg.innerHTML = `
        <div class="modal__caja">
          <h2 id="rc-t">Ajusta tu foto</h2>
          <p>Arrastra para moverla y usa la barra para acercar.</p>
          <div class="recorte" tabindex="0" aria-label="Mueve la foto con las flechas">
            <canvas width="${LADO}" height="${LADO}"></canvas>
          </div>
          <input class="recorte-zoom" type="range" min="1" max="4" step="0.01" value="1" aria-label="Acercar">
          <div class="acciones-form">
            <button class="btn" type="button" data-no>Cancelar</button>
            <button class="btn btn--accent" type="button" data-si>Guardar foto</button>
          </div>
        </div>`;
      document.body.append(dlg);

      const marco = dlg.querySelector(".recorte");
      const lienzo = dlg.querySelector("canvas");
      const ctx = lienzo.getContext("2d");
      const barra = dlg.querySelector(".recorte-zoom");
      const base = LADO / Math.min(img.naturalWidth, img.naturalHeight);
      const dedos = new Map();
      let zoom = 1;
      let x = 0;
      let y = 0;

      /*x y es el desplazamiento del centro y nunca deja huecos en el cuadro*/
      const dibujar = () => {
        const an = img.naturalWidth * base * zoom;
        const al = img.naturalHeight * base * zoom;
        const maxX = (an - LADO) / 2;
        const maxY = (al - LADO) / 2;
        x = Math.max(-maxX, Math.min(maxX, x));
        y = Math.max(-maxY, Math.min(maxY, y));
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, LADO, LADO);
        ctx.drawImage(img, (LADO - an) / 2 + x, (LADO - al) / 2 + y, an, al);
      };

      const acercar = valor => {
        const nuevo = Math.max(1, Math.min(4, valor));
        x *= nuevo / zoom;
        y *= nuevo / zoom;
        zoom = nuevo;
        barra.value = zoom;
        dibujar();
      };

      marco.onpointerdown = e => {
        marco.setPointerCapture(e.pointerId);
        dedos.set(e.pointerId, e);
      };

      /*un dedo mueve la foto y dos dedos la acercan*/
      marco.onpointermove = e => {
        const antes = dedos.get(e.pointerId);

        if (!antes) {
          return;
        }

        const otro = [...dedos].find(([id]) => id !== e.pointerId)?.[1];
        dedos.set(e.pointerId, e);

        if (otro) {
          const distancia = p => Math.hypot(p.clientX - otro.clientX, p.clientY - otro.clientY);
          acercar(zoom * distancia(e) / (distancia(antes) || 1));
          return;
        }

        const escala = LADO / marco.clientWidth;
        x += (e.clientX - antes.clientX) * escala;
        y += (e.clientY - antes.clientY) * escala;
        dibujar();
      };

      marco.onpointerup = marco.onpointercancel = e => dedos.delete(e.pointerId);

      marco.onkeydown = e => {
        const paso = {
          ArrowLeft: [-10, 0],
          ArrowRight: [10, 0],
          ArrowUp: [0, -10],
          ArrowDown: [0, 10]
        }[e.key];

        if (paso) {
          e.preventDefault();
          x += paso[0];
          y += paso[1];
          dibujar();
        }
      };

      barra.oninput = () => acercar(Number(barra.value));
      dlg.querySelector("[data-no]").onclick = () => dlg.close();

      dlg.querySelector("[data-si]").onclick = () => {
        alGuardar(lienzo.toDataURL("image/jpeg", .85));
        dlg.close();
      };

      dlg.onclose = () => {
        URL.revokeObjectURL(url);
        dlg.remove();
      };

      dlg.showModal();
      dibujar();
    };

    img.src = url;
  }

  function perfil() {
    const avatar = () => u.foto
      ? `<img class="avatar__foto" src="${u.foto}" alt="Tu foto de perfil">`
      : AL.ico("usuario");

    contenedor.innerHTML = `
      <h1>Mi perfil</h1>

      <div class="perfil-cab">
        <div class="avatar" id="av" style="--_marco:${u.marco || MARCOS[0]}">${avatar()}</div>
        <div class="perfil-cab__btns">
          <button class="btn" type="button" id="b-foto">Cambiar foto de perfil</button>
          <input type="file" id="f-foto" accept="image/*" hidden>
          <button class="btn" type="button" id="b-marco">Personalizar marco</button>
        </div>
      </div>

      <section class="card-form card-form--perfil" aria-labelledby="t-pass">
        <h2 id="t-pass">Cambiar contraseña</h2>
        <form id="f" novalidate>
          <div class="campo">
            <label for="n">Nombre</label>
            <input id="n" name="n" value="${esc(u.nombre)}" required>
          </div>
          <div class="campo">
            <label for="a">Contraseña actual</label>
            <input id="a" name="a" type="password" autocomplete="current-password">
          </div>
          <div class="campo">
            <label for="c1">Nueva contraseña</label>
            <input id="c1" name="c1" type="password" autocomplete="new-password" minlength="6">
          </div>
          <div class="campo">
            <label for="c2">Repetir nueva contraseña</label>
            <input id="c2" name="c2" type="password" autocomplete="new-password">
          </div>
          <p class="form-msg" role="status" id="m"></p>
          <button class="btn btn--accent btn--block" type="submit">Guardar cambios</button>
        </form>
      </section>`;

    const mensaje = document.getElementById("m");
    const f = document.getElementById("f");

    const msg = (texto, ok) => {
      mensaje.className = "form-msg" + (ok ? " ok" : "");
      mensaje.textContent = texto;
    };

    const persistir = () => AL.entrar(u);

    document.getElementById("b-foto").onclick = () => document.getElementById("f-foto").click();

    document.getElementById("f-foto").onchange = e => {
      const archivo = e.target.files[0];

      if (!archivo) {
        return;
      }

      e.target.value = "";

      recortar(archivo, foto => {
        const anterior = u.foto;
        u.foto = foto;

        try {
          persistir();
        } catch {
          u.foto = anterior;
          msg("La imagen es muy pesada.");
          return;
        }

        document.getElementById("av").innerHTML = avatar();
      }, () => msg("No se pudo abrir la imagen. Prueba con otra."));
    };

    document.getElementById("b-marco").onclick = () => {
      const siguiente = MARCOS[(MARCOS.indexOf(u.marco || MARCOS[0]) + 1) % MARCOS.length];
      u.marco = siguiente;
      document.getElementById("av").style.setProperty("--_marco", siguiente);
      persistir();
    };

    f.onsubmit = e => {
      e.preventDefault();

      if (!f.n.value.trim()) {
        return msg("El nombre no puede estar vacío.");
      }

      const cuentas = AL.leer("anilogue_cuentas", []);
      const cuenta = cuentas.find(x => x.correo === u.correo);

      if (f.c1.value || f.a.value) {
        if (!cuenta) {
          return msg("La cuenta demo no puede cambiar su contraseña.");
        }

        if (f.a.value !== cuenta.clave) {
          return msg("La contraseña actual no es correcta.");
        }

        if (f.c1.value.length < 6) {
          return msg("La nueva contraseña debe tener al menos 6 caracteres.");
        }

        if (f.c1.value !== f.c2.value) {
          return msg("Las contraseñas nuevas no coinciden.");
        }

        cuenta.clave = f.c1.value;
      }

      u.nombre = f.n.value.trim();

      if (cuenta) {
        cuenta.nombre = u.nombre;
        AL.guardar("anilogue_cuentas", cuentas);
      }

      persistir();
      msg("¡Cambios guardados!", true);
      AL.confeti(f.querySelector("[type=submit]"));
    };
  }

  /*guardados tiene dos vistas la lista de colecciones y el contenido de una coleccion*/

  async function guardados() {
    const colId = new URLSearchParams(location.search).get("col");

    const data = Object.fromEntries(await Promise.all(
      AL.TIPOS.map(async t => [t, (await AL.datos(t)).items])
    ));

    //chips activos del filtro de tematicas
    const seleccion = new Set();
    let filtrosAbiertos = false;

    const resolver = col => col.items
      .map(k => {
        const [t, i] = k.split(":");
        const it = data[t]?.find(x => x.id === i);
        return it && { ...it, _t: t };
      })
      .filter(Boolean);

    const filtrar = lista => lista.filter(i => !seleccion.size || i.etiquetas.some(t => seleccion.has(t)));

    //los chips salen de las tematicas de lo que la persona guardo de la mas frecuente a la menos
    const etiquetasDisponibles = () => {
      const cuenta = {};

      AL.colecciones().flatMap(resolver).forEach(i => {
        i.etiquetas.forEach(t => {
          cuenta[t] = (cuenta[t] || 0) + 1;
        });
      });

      const lista = Object.keys(cuenta)
        .sort((a, b) => cuenta[b] - cuenta[a] || a.localeCompare(b, "es"));

      //las tematicas seleccionadas siempre se mantienen visibles
      seleccion.forEach(t => {
        if (!lista.includes(t)) {
          lista.push(t);
        }
      });

      return lista.length ? lista : ETIQUETAS_BASE;
    };

    const vista = () => {
      const cols = AL.colecciones();
      const col = cols.find(c => c.id === colId);
      const chips = chipsHTML(etiquetasDisponibles(), seleccion, filtrosAbiertos);

      if (!colId || !col) {
        /*vista 1 lista de colecciones*/
        const tarjetas = cols
          .map(c => ({ c, n: filtrar(resolver(c)).length }))
          .filter(x => !seleccion.size || x.n);

        const htmlTarjetas = tarjetas.map(({ c, n }) => `
          <a class="col-card" href="?col=${encodeURIComponent(c.id)}">
            <strong>${esc(c.nombre)}</strong>
            <span>${n} elemento${n === 1 ? "" : "s"}</span>
          </a>`).join("");

        contenedor.innerHTML = `
          <h1>Guardados</h1>
          ${chips}
          <h2>Colecciones</h2>
          <div class="colecciones">${htmlTarjetas || "<p>Ninguna colección coincide con ese filtro.</p>"}</div>
          <div>
            <button class="btn" type="button" id="nueva">${AL.ico("detalles")}Nueva colección</button>
          </div>
          <div id="slot"></div>`;

        document.getElementById("nueva").onclick = () => {
          document.getElementById("slot").replaceChildren(formNombre("", valor => {
            cols.push({ id: `c${Date.now()}`, nombre: valor, items: [] });
            AL.guardar("anilogue_colecciones", cols);
            vista();
          }));
        };
      } else {
        /*vista 2 una coleccion con lugares en grilla y eventos en filas*/
        const its = filtrar(resolver(col));
        const lugares = its.filter(i => i._t !== "eventos");
        const eventos = its.filter(i => i._t === "eventos");

        const bloqueLugares = lugares.length ? `
          <div class="grid-cards" id="g-lugares">${lugares.map(i => AL.tarjeta(i, i._t)).join("")}</div>
          <div class="seccion__pie"><button class="link-mas" type="button">Ver más</button></div>` : "";

        const bloqueEventos = eventos.length ? `
          <div class="grid-cards grid-eventos" id="g-eventos">${eventos.map(e => AL.tarjetaEvento(e)).join("")}</div>
          <div class="seccion__pie"><button class="link-mas" type="button">Ver más</button></div>` : "";

        contenedor.innerHTML = `
          <div class="col-cab">
            <h1>${esc(col.nombre)}</h1>
            <div class="col-cab__acciones">
              <button class="btn" type="button" id="ren">Renombrar</button>
              <button class="btn" type="button" id="comp">Compartir</button>
            </div>
          </div>
          ${chips}
          <div><a class="link" href="guardados.html">Volver a guardados</a></div>
          <div id="slot"></div>
          <p class="form-msg ok" role="status" id="m"></p>
          ${bloqueLugares}
          ${bloqueEventos}
          ${its.length ? "" : "<p>Aún no hay nada aquí. ¡Guarda algo desde Detalles!</p>"}`;

        [["g-lugares", AL.INICIAL.otros], ["g-eventos", AL.INICIAL.eventos]].forEach(([id, n]) => {
          const grilla = document.getElementById(id);
          if (grilla) {
            AL.verMas(grilla, n, grilla.nextElementSibling.firstElementChild);
          }
        });

        document.getElementById("ren").onclick = () => {
          document.getElementById("slot").replaceChildren(formNombre(col.nombre, valor => {
            col.nombre = valor;
            AL.guardar("anilogue_colecciones", cols);
            vista();
          }, "Guardar"));
        };

        document.getElementById("comp").onclick = async () => {
          const aviso = document.getElementById("m");
          try {
            await navigator.clipboard.writeText(location.href);
            aviso.textContent = "Enlace copiado.";
          } catch {
            aviso.textContent = "Copia el enlace desde la barra del navegador.";
          }
        };
      }

      contenedor.querySelectorAll("[data-t]").forEach(boton => {
        boton.onclick = () => {
          alternarChip(seleccion, boton.dataset.t);
          vista();
        };
      });

      contenedor.querySelectorAll("[data-mas-filtros]").forEach(boton => {
        boton.onclick = () => {
          filtrosAbiertos = !filtrosAbiertos;
          vista();
        };
      });
    };

    document.addEventListener("guardados:cambio", vista);
    vista();
  }

  /*historial de aportes junta los aportes de ejemplo del json con los que la persona envio desde este navegador*/

  async function aportes() {
    let base = [];

    try {
      base = await fetch(`${AL.BASE}data/aportes.json`).then(r => r.ok ? r.json() : []);
    } catch {
      base = [];
    }

    //los aportes de ejemplo del json no se pueden borrar del archivo asi que se recuerdan como ocultos
    const ocultos = AL.leer("anilogue_aportes_borrados", []);

    const lista = [...base, ...AL.aportesLocales()]
      .filter(a => a.correo?.toLowerCase() === u.correo.toLowerCase() && !ocultos.includes(a.id))
      .sort((a, b) => (b.ts || Date.parse(b.fecha)) - (a.ts || Date.parse(a.fecha)));

    const fechaTxt = iso => {
      const [anio, mes, dia] = iso.split("-").map(Number);
      return `${dia} ${AL.MESES[mes - 1]} ${anio}`;
    };

    const tarjetas = lista.map(a => {
      const agregado = a.estado === "Agregado";
      const detalle = [a.tipo, a.categoria].filter(Boolean).join(" · ");
      const fotos = a.imagenes ? ` · ${a.imagenes} foto${a.imagenes === 1 ? "" : "s"}` : "";
      const destino = AL.url("detalle", `?tipo=${a.tipoItem}&id=${encodeURIComponent(a.itemId)}`);

      return `
        <li class="aporte-item">
          <div class="aporte-item__cab">
            <a class="aporte-item__nombre" href="${destino}">${esc(a.nombre)}</a>
            <span class="estado-aporte ${agregado ? "estado-aporte--agregado" : ""}">${esc(a.estado)}</span>
          </div>
          <p class="aporte-item__meta">${esc(detalle)}${fotos} · ${fechaTxt(a.fecha)}</p>
          ${a.texto ? `<p class="aporte-item__texto">${esc(a.texto)}</p>` : ""}
        </li>`;
    }).join("");

    contenedor.innerHTML = `
      <h1>Historial de aportes</h1>
      <p>Aquí ves todo lo que enviaste y en qué estado está cada aporte.</p>
      ${lista.length
        ? `<ul class="aportes-lista">${tarjetas}</ul>
          <div class="aportes-borrar">
            <button class="btn" type="button" data-borrar>${AL.ico("cerrar")}Borrar historial</button>
            <div class="aportes-borrar__confirmar" data-confirmar hidden>
              <p role="alert">¿Seguro que quieres borrar todo tu historial de aportes? Esta acción no se puede deshacer.</p>
              <div class="acciones-form acciones-form--inicio">
                <button class="btn" type="button" data-no>Cancelar</button>
                <button class="btn btn--primary" type="button" data-si>Sí, borrar</button>
              </div>
            </div>
          </div>`
        : "<p>Aún no enviaste aportes. Usa el botón Aporte en cualquier ficha para ayudar a la comunidad.</p>"}`;

    const pedir = contenedor.querySelector("[data-borrar]");
    const confirmar = contenedor.querySelector("[data-confirmar]");

    if (!pedir) {
      return;
    }

    pedir.onclick = () => {
      pedir.hidden = true;
      confirmar.hidden = false;
      confirmar.querySelector("[data-no]").focus();
    };

    confirmar.querySelector("[data-no]").onclick = () => {
      confirmar.hidden = true;
      pedir.hidden = false;
      pedir.focus();
    };

    confirmar.querySelector("[data-si]").onclick = () => {
      AL.guardar("anilogue_aportes_borrados", [...new Set([...ocultos, ...lista.map(a => a.id)])]);
      AL.guardar("anilogue_aportes", AL.aportesLocales().filter(a => a.correo?.toLowerCase() !== u.correo.toLowerCase()));
      aportes();
    };
  }

  /*ajustes y privacidad*/

  function ajustes() {
    const cols = AL.colecciones();

    const botones = cols.map((c, i) => {
      const publica = c.publica !== false;
      return `
        <button type="button" class="btn btn--col" data-i="${i}" aria-pressed="${publica}">
          <span>${esc(c.nombre)} · ${c.items.length}</span>
          ${publica ? AL.ico("check") : ""}
        </button>`;
    }).join("");

    contenedor.innerHTML = `
      <h1>Ajustes y privacidad</h1>
      <p>Marca con ✓ las colecciones que quieres hacer públicas.</p>
      <div class="ajustes-lista">${botones}</div>
      <div class="ajustes-acciones">
        <button class="btn btn--ajuste" type="button" data-accion="salir">Cerrar sesión</button>
        <button class="btn btn--ajuste" type="button" id="del">Eliminar cuenta</button>
      </div>`;

    contenedor.querySelectorAll("[data-i]").forEach(boton => {
      boton.onclick = () => {
        const c = cols[boton.dataset.i];
        c.publica = c.publica === false;
        AL.guardar("anilogue_colecciones", cols);
        ajustes();
      };
    });

    document.getElementById("del").onclick = () => {
      //se usa el confirm nativo porque es suficiente para la maqueta
      if (!confirm("¿Seguro que quieres eliminar tu cuenta? Esta acción no se puede deshacer.")) {
        return;
      }

      AL.guardar("anilogue_cuentas", AL.leer("anilogue_cuentas", []).filter(x => x.correo !== u.correo));
      localStorage.removeItem("anilogue_colecciones");
      AL.salir();
    };
  }

  ({ perfil, guardados, aportes, ajustes })[pagina]();
})();
