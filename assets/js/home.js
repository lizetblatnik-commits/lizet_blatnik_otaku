/*home js controla la pagina de inicio dibuja el carrusel y las filas de contenido definidas en data home json*/
(async () => {
  const hero = document.getElementById("hero");
  const contenedor = document.getElementById("secciones");

  try {
    const home = await AL.datos("home");

    /*carrusel cada slide muestra una imagen de fondo y una tarjeta a la izquierda con el logo y un texto que rota avanza solo cada 5 segundos y no se detiene nunca los puntos las flechas del teclado y el deslizamiento tactil permiten navegar a mano y el reloj se reinicia despues de cada cambio manual*/

    const INTERVALO = 5000;

    const diapositivas = home.slides.map((s, i) => {
      const fondo = s.imagen
        ? `<img src="${AL.BASE}${AL.esc(s.imagen)}" alt="">`
        : '<div class="placeholder" role="img" aria-label="Imagen pendiente"></div>';

      return `
        <div class="hero__slide ${i ? "" : "activo"}" role="group" aria-roledescription="diapositiva"
             aria-label="${i + 1} de ${home.slides.length}">
          ${fondo}
          <div class="hero__card">
            <img class="hero__logo" src="${AL.BASE}assets/logos/anilogue.svg" alt="" aria-hidden="true">
            <p>${AL.esc(s.texto)}</p>
          </div>
        </div>`;
    }).join("");

    const puntos = home.slides.map((_, i) => `
      <button type="button" aria-label="Ir a la diapositiva ${i + 1}" aria-current="${i === 0}"></button>`).join("");

    hero.innerHTML = `
      ${diapositivas}
      <div class="hero__dots">${puntos}</div>`;

    const slides = [...hero.querySelectorAll(".hero__slide")];
    const dots = [...hero.querySelectorAll(".hero__dots button")];

    let actual = 0;
    let temporizador = null;

    const ir = n => {
      actual = (n + slides.length) % slides.length;
      slides.forEach((sl, i) => {
        sl.classList.toggle("activo", i === actual);
        sl.setAttribute("aria-hidden", i !== actual);
      });
      dots.forEach((d, i) => d.setAttribute("aria-current", i === actual));
    };

    const detener = () => {
      clearInterval(temporizador);
      temporizador = null;
    };

    //arranca o reinicia el reloj del avance automatico
    const iniciar = () => {
      detener();
      if (slides.length > 1) {
        temporizador = setInterval(() => ir(actual + 1), INTERVALO);
      }
    };

    //cambio manual despues de navegar el reloj vuelve a contar desde cero
    const navegar = n => {
      ir(n);
      iniciar();
    };

    dots.forEach((d, i) => {
      d.onclick = () => navegar(i);
    });

    //no avanza mientras la pestana esta oculta
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        detener();
      } else {
        iniciar();
      }
    });

    hero.addEventListener("keydown", e => {
      if (e.key === "ArrowLeft") {
        navegar(actual - 1);
      }
      if (e.key === "ArrowRight") {
        navegar(actual + 1);
      }
    });

    //deslizamiento tactil con umbral de 40 pixeles
    let inicioX = null;

    hero.addEventListener("touchstart", e => {
      inicioX = e.touches[0].clientX;
    }, { passive: true });

    hero.addEventListener("touchend", e => {
      if (inicioX === null) {
        return;
      }
      const dx = e.changedTouches[0].clientX - inicioX;
      inicioX = null;
      if (Math.abs(dx) > 40) {
        navegar(actual + (dx < 0 ? 1 : -1));
      }
    });

    ir(0);
    iniciar();

    /*filas de contenido*/

    const categorias = [...new Set(home.secciones.map(s => s.categoria))];
    const datos = Object.fromEntries(await Promise.all(
      categorias.map(async c => [c, await AL.datos(c)])
    ));

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    contenedor.innerHTML = home.secciones.map((s, n) => {
      const items = datos[s.categoria].items;

      //los eventos muestran 2 tarjetas y el resto 4 antes de pulsar ver mas
      const inicial = AL.INICIAL[s.categoria] ?? AL.INICIAL.otros;
      let lista;

      if (s.modo === "finde") {
        //este fin de semana toma el sabado y el domingo proximos
        const [sabado, domingo] = AL.finDeSemana();
        lista = items.filter(e => {
          const f = AL.fechaObj(e);
          return f >= sabado && f <= domingo && f >= hoy;
        });

        //si no hay eventos ese fin de semana se muestran los proximos disponibles
        if (!lista.length) {
          lista = items
            .filter(e => AL.fechaObj(e) >= hoy)
            .sort((a, b) => AL.fechaObj(a) - AL.fechaObj(b))
            .slice(0, 4);
        }

        lista.sort((a, b) => AL.fechaObj(a) - AL.fechaObj(b) || a.hora.localeCompare(b.hora));
      } else {
        lista = items.filter(i => i.secciones?.includes(s.seccion));
      }

      return `
        <section class="seccion" aria-labelledby="s${n}">
          <h2 id="s${n}">${AL.esc(s.titulo)}</h2>
          <div class="grid-cards ${s.categoria === "eventos" ? "grid-eventos" : ""}" data-n="${inicial}">
            ${lista.map(i => AL.tarjeta(i, s.categoria)).join("")}
          </div>
          <div class="seccion__pie"><button class="link-mas" type="button">Ver más</button></div>
        </section>`;
    }).join("");

    contenedor.querySelectorAll(".grid-cards").forEach(grilla => {
      AL.verMas(grilla, +grilla.dataset.n, grilla.nextElementSibling.firstElementChild);
    });
  } catch (error) {
    contenedor.innerHTML = `<p role="alert">${AL.esc(error.message)}</p>`;
  }
})();
