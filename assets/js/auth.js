/*auth js inicio de sesion y registro simulados con localstorage en produccion esto se haria contra un backend*/
(() => {
  const form = document.querySelector("main form");
  const msg = document.getElementById("msg");
  const pagina = document.body.dataset.pagina;

  //solo se aceptan rutas internas para evitar redirecciones hacia sitios externos
  let siguiente = new URLSearchParams(location.search).get("next");

  if (!siguiente || !siguiente.startsWith("/") || siguiente.startsWith("//")) {
    siguiente = AL.BASE + "index.html";
  }

  const error = (texto, campo) => {
    form.querySelectorAll("input").forEach(i => i.removeAttribute("aria-invalid"));

    if (campo) {
      const input = form.elements[campo];
      input.setAttribute("aria-invalid", "true");
      input.focus();
    }

    msg.className = "form-msg";
    msg.textContent = texto;
  };

  const correoValido = v => /^\S+@\S+\.\S+$/.test(v);

  //advertencia las contrasenas se guardan en claro y esto es solo para la maqueta
  const cuentasLocales = () => AL.leer("anilogue_cuentas", []);

  //lanza el confeti desde el boton y espera un momento para que se vea antes de cambiar de pagina
  const terminar = () => {
    AL.confeti(form.querySelector("[type=submit]"));
    setTimeout(() => {
      location.href = siguiente;
    }, 800);
  };

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));

    if (pagina === "login") {
      if (!correoValido(d.correo)) {
        return error("Escribe un correo válido.", "correo");
      }

      if (!d.clave) {
        return error("Escribe tu contraseña.", "clave");
      }

      const cuentas = [...await AL.datos("usuarios"), ...cuentasLocales()];
      const cuenta = cuentas.find(x => {
        return x.correo.toLowerCase() === d.correo.toLowerCase() && x.clave === d.clave;
      });

      if (!cuenta) {
        return error("Correo o contraseña incorrectos.");
      }

      AL.entrar({ nombre: cuenta.nombre, correo: cuenta.correo });
      terminar();
    } else {
      if (!d.nombre.trim()) {
        return error("Elige un nombre de usuario.", "nombre");
      }

      if (!correoValido(d.correo)) {
        return error("Escribe un correo válido.", "correo");
      }

      if (d.clave.length < 6) {
        return error("La contraseña debe tener al menos 6 caracteres.", "clave");
      }

      if (d.clave !== d.clave2) {
        return error("Las contraseñas no coinciden.", "clave2");
      }

      const cuentas = cuentasLocales();

      if (cuentas.some(x => x.correo.toLowerCase() === d.correo.toLowerCase())) {
        return error("Ya existe una cuenta con ese correo.", "correo");
      }

      cuentas.push({ nombre: d.nombre.trim(), correo: d.correo, clave: d.clave });
      AL.guardar("anilogue_cuentas", cuentas);
      AL.entrar({ nombre: d.nombre.trim(), correo: d.correo });
      terminar();
    }
  });

  document.querySelector("[data-olvido]")?.addEventListener("click", e => {
    e.preventDefault();
    msg.className = "form-msg ok";
    msg.textContent = "Demo. Aquí se enviaría un correo de recuperación.";
  });
})();
