/* Portal del curso: aplicación de una sola página, sin dependencias. */
"use strict";

const main = document.getElementById("contenido");
const estadoLab = document.getElementById("estado-lab");

let portal = null;     // nombre del proyecto y lista de cursos
let curso = null;      // curso abierto
let progreso = null;   // avance en el curso abierto
let simulacro = null;   // simulacro en curso, si lo hay
let reloj = null;

// ------------------------------------------------------------ utilidades

async function pedir(ruta, cuerpo) {
  const opciones = cuerpo === undefined ? {} : {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
  };
  const respuesta = await fetch(ruta, opciones);
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) throw new Error(datos.error || `Error ${respuesta.status}`);
  return datos;
}

const esc = (texto) => String(texto ?? "").replace(/[&<>"']/g, (c) => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
));

function fechaCorta(iso) {
  if (!iso) return "";
  const f = new Date(iso);
  return f.toLocaleDateString("es-CL", { day: "numeric", month: "long" }) +
    ", " + f.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" });
}

function barajar(lista) {
  const copia = lista.slice();
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

const ICONO_BIEN = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 10.5l3.2 3.2L15 6.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICONO_MAL = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6 6l8 8M14 6l-8 8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// Envía un cambio del curso abierto: el servidor guarda el avance de cada curso por separado.
const enviar = (ruta, cuerpo) => pedir(ruta, Object.assign({ curso: curso.id }, cuerpo));

const iguales = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

function ponerTitulo(texto) {
  const partes = [texto, curso && curso.titulo_corto, portal.titulo].filter(Boolean);
  document.title = [...new Set(partes)].join(" | ");
}

// La barra lleva al temario, simulacro y progreso del curso abierto. En la lista de cursos no hay curso abierto.
function marcarNav(cual) {
  const nav = document.querySelector(".barra-nav");
  const enCurso = cual !== "cursos" && Boolean(curso);
  nav.hidden = !enCurso;
  const etiqueta = document.querySelector(".barra-curso");
  etiqueta.hidden = !enCurso;
  if (enCurso) { etiqueta.textContent = curso.titulo_corto; etiqueta.href = inicioCurso(); }
  document.querySelectorAll(".barra-nav a").forEach((a) => {
    if (curso) a.href = { inicio: inicioCurso(), simulacro: `${inicioCurso()}/simulacro`, progreso: `${inicioCurso()}/progreso` }[a.dataset.nav];
    if (a.dataset.nav === cual) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
}

function agregarCopiar(raiz) {
  raiz.querySelectorAll("pre").forEach((pre) => {
    const caja = document.createElement("div");
    caja.className = "codigo";
    pre.replaceWith(caja);
    caja.appendChild(pre);
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "copiar";
    boton.textContent = "Copiar";
    boton.addEventListener("click", async () => {
      const texto = pre.querySelector("code").textContent.replace(/\n$/, "");
      try {
        await navigator.clipboard.writeText(texto);
        boton.textContent = "Copiado";
      } catch {
        boton.textContent = "No se pudo copiar";
      }
      setTimeout(() => { boton.textContent = "Copiar"; }, 1600);
    });
    caja.appendChild(boton);
  });
  raiz.querySelectorAll('a[href^="http"]').forEach((a) => { a.target = "_blank"; a.rel = "noopener"; });
}

// --------------------------------------------------------------- avance

function unidadHecha(mod, uni) {
  const clave = `${mod.id}/${uni.id}`;
  if (uni.tipo === "leccion") return Boolean(progreso.lecciones[clave]);
  if (uni.tipo === "cuestionario") return Boolean(progreso.cuestionarios[clave]);
  if (uni.tipo === "laboratorio") return uni.pasos.length > 0 && uni.pasos.every((p) => progreso.pasos[`${clave}/${p}`]);
  return false;
}

function unidadEmpezada(mod, uni) {
  if (uni.tipo !== "laboratorio") return false;
  return uni.pasos.some((p) => progreso.pasos[`${mod.id}/${uni.id}/${p}`]);
}

function avanceModulo(mod) {
  const hechas = mod.unidades.filter((u) => unidadHecha(mod, u)).length;
  return { hechas, total: mod.unidades.length };
}

function siguienteDe(mod, uni) {
  const i = mod.unidades.findIndex((u) => u.id === uni.id);
  if (i >= 0 && i + 1 < mod.unidades.length) return { mod, uni: mod.unidades[i + 1] };
  const disponibles = curso.modulos.filter((m) => m.disponible);
  const j = disponibles.findIndex((m) => m.id === mod.id);
  if (j >= 0 && j + 1 < disponibles.length) return { mod: disponibles[j + 1], uni: disponibles[j + 1].unidades[0] };
  return null;
}

function dondeSeguir() {
  for (const mod of curso.modulos.filter((m) => m.disponible)) {
    const uni = mod.unidades.find((u) => !unidadHecha(mod, u));
    if (uni) return { mod, uni };
  }
  return null;
}

const inicioCurso = () => `#/${curso.id}`;
const enlace = (mod, uni) => `${inicioCurso()}/m/${mod.id}/${uni.id}`;
const nombreTipo = { leccion: "Lección", laboratorio: "Laboratorio", cuestionario: "Cuestionario" };

// ---------------------------------------------------------------- inicio

function vistaInicio() {
  marcarNav("inicio");
  ponerTitulo("");
  const examen = curso.examen;
  const seguir = dondeSeguir();
  const empezado = Object.keys(progreso.lecciones).length + Object.keys(progreso.pasos).length > 0;

  const pesos = curso.dominios.map((d) => {
    const mods = curso.modulos.filter((m) => m.dominio === d.id);
    const total = mods.reduce((n, m) => n + m.unidades.length, 0);
    const hechas = mods.reduce((n, m) => n + avanceModulo(m).hechas, 0);
    const escritos = mods.filter((m) => m.disponible).length;
    return { ...d, total, hechas, mods: mods.length, escritos };
  });

  const pesoMayor = Math.max(...pesos.map((d) => d.peso));

  main.innerHTML = `
  <div class="inicio">
    <header class="portada">
      <h1>${esc(curso.titulo)}</h1>
      <p class="portada-bajada">${esc(curso.resumen)}</p>
      <p class="portada-examen">El examen ${esc(examen.codigo)} tiene ${esc(examen.preguntas)} preguntas, dura ${esc(examen.minutos)} minutos y se aprueba con ${esc(examen.aprobacion)} puntos.</p>
      <div class="seguir">
        ${seguir
          ? `<a class="boton" href="${enlace(seguir.mod, seguir.uni)}">${empezado ? "Continuar" : "Empezar"}: ${esc(seguir.uni.titulo)}</a>
             <p>Módulo ${seguir.mod.numero}, ${esc(seguir.mod.titulo)}</p>`
          : `<p>Terminaste todo lo disponible. Repasa con el <a href="${inicioCurso()}/simulacro">simulacro</a>.</p>`}
      </div>
    </header>

    <section class="seccion pesos" aria-labelledby="t-pesos">
      <h2 id="t-pesos">Cuánto pesa cada dominio en el examen</h2>
      <ul class="pesos-filas">
        ${pesos.map((d) => `<li>
          <span class="pesos-nombre">${esc(d.nombre)}</span>
          <span class="pesos-pista"><span class="pesos-tramo" style="width:${(d.peso / pesoMayor * 82).toFixed(1)}%"><span class="pesos-avance" style="width:${d.total ? (100 * d.hechas / d.total) : 0}%"></span></span><span class="pesos-cifra">${d.peso} %</span></span>
          <span class="pesos-estado">${d.escritos === 0 ? "Módulos aún no disponibles" : `${d.hechas} de ${d.total} unidades hechas`}</span>
        </li>`).join("")}
      </ul>
    </section>

    <section class="seccion temario" aria-labelledby="t-temario">
      <h2 id="t-temario">Temario</h2>
      <ol>
        ${curso.modulos.map((m) => {
          const dominio = curso.dominios.find((d) => d.id === m.dominio);
          const textoDominio = dominio ? `Dominio ${dominio.id}: ${esc(dominio.nombre)}` : "Fuera del examen";
          const cuerpo = `
            <span class="temario-numero"><span class="oculto-visual">Módulo </span>${m.numero}</span>
            <span><span class="temario-titulo">${esc(m.titulo)}</span><span class="temario-resumen">${esc(m.resumen)}</span></span>
            <span class="temario-dominio">${textoDominio}</span>`;
          if (!m.disponible) {
            return `<li class="pendiente"><div class="temario-fila">${cuerpo}<span class="temario-avance">Aún no disponible</span></div></li>`;
          }
          const a = avanceModulo(m);
          const destino = m.unidades.find((u) => !unidadHecha(m, u)) || m.unidades[0];
          return `<li><a class="temario-fila" href="${enlace(m, destino)}">${cuerpo}<span class="temario-avance ${a.hechas === a.total ? "completo" : ""}">${a.hechas === a.total ? "Completo" : `${a.hechas} de ${a.total} unidades`}</span></a></li>`;
        }).join("")}
      </ol>
    </section>
  </div>`;
}

// ---------------------------------------------------------------- unidad

function indiceModulo(mod, actual) {
  return `
  <nav class="indice" aria-label="Unidades del módulo"><div class="indice-fijo">
    <p class="indice-modulo">Módulo ${mod.numero}</p>
    <p class="indice-titulo">${esc(mod.titulo)}</p>
    <ol>
      ${mod.unidades.map((u) => {
        const clase = unidadHecha(mod, u) ? "hecha" : (unidadEmpezada(mod, u) ? "parcial" : "");
        const estado = clase === "hecha" ? "hecha" : (clase === "parcial" ? "empezada" : "pendiente");
        return `<li><a href="${enlace(mod, u)}" ${u.id === actual.id ? 'aria-current="page"' : ""}><span class="marca ${clase}" role="img" aria-label="${estado}"></span><span>${esc(u.titulo)}</span></a></li>`;
      }).join("")}
    </ol>
    <a class="indice-volver" href="${inicioCurso()}">Volver al temario</a>
  </div></nav>`;
}

async function vistaUnidad(modId, uniId) {
  marcarNav("inicio");
  const mod = curso.modulos.find((m) => m.id === modId);
  const uni = mod && mod.unidades.find((u) => u.id === uniId);
  if (!uni) return vistaNoExiste();
  const datos = await pedir(`/api/unidad/${curso.id}/${modId}/${uniId}`);
  ponerTitulo(datos.titulo);
  enviar("/api/progreso/ultima", { modulo: modId, unidad: uniId }).catch(() => {});

  const minutos = datos.minutos ? `, unos ${datos.minutos} minutos` : "";
  main.innerHTML = `
  <div class="unidad">
    ${indiceModulo(mod, uni)}
    <article class="lectura"><div class="lectura-interior">
      <h1>${esc(datos.titulo)}</h1>
      <p class="lectura-datos">${nombreTipo[datos.tipo]}${minutos}</p>
      ${datos.tipo === "laboratorio" ? "" : `<div class="cuerpo">${datos.html || ""}</div>`}
      <div id="zona"></div>
    </div></article>
  </div>`;
  const zona = document.getElementById("zona");
  if (datos.tipo === "leccion") pintarLeccion(zona, mod, uni);
  if (datos.tipo === "laboratorio") pintarLaboratorio(zona, mod, uni, datos);
  if (datos.tipo === "cuestionario") pintarCuestionario(zona, mod, uni, datos);
  agregarCopiar(main);
}

function refrescarIndice(mod, uni) {
  const viejo = main.querySelector(".indice");
  if (viejo) viejo.outerHTML = indiceModulo(mod, uni);
}

function pieSiguiente(mod, uni) {
  const sig = siguienteDe(mod, uni);
  if (!sig) return `<a class="boton secundario" href="${inicioCurso()}">Volver al temario</a>`;
  const otroModulo = sig.mod.id !== mod.id ? `Módulo ${sig.mod.numero}: ` : "";
  return `<a class="boton secundario" href="${enlace(sig.mod, sig.uni)}">Seguir con ${otroModulo}${esc(sig.uni.titulo)}</a>`;
}

function pintarLeccion(zona, mod, uni) {
  const clave = `${mod.id}/${uni.id}`;
  const pintar = () => {
    const leida = progreso.lecciones[clave];
    const sig = siguienteDe(mod, uni);
    zona.innerHTML = `<div class="pie-unidad">${leida
      ? `${pieSiguiente(mod, uni)}<p>Leída el ${fechaCorta(leida)}</p>`
      : `<button class="boton" type="button" id="leida">${sig ? "Marcar como leída y seguir" : "Marcar como leída"}</button>`}</div>`;
    const boton = document.getElementById("leida");
    if (boton) boton.addEventListener("click", async () => {
      boton.disabled = true;
      progreso = await enviar("/api/progreso/leccion", { modulo: mod.id, unidad: uni.id });
      if (sig) location.hash = enlace(sig.mod, sig.uni);
      else { pintar(); refrescarIndice(mod, uni); }
    });
  };
  pintar();
}

// ----------------------------------------------------------- laboratorio

// Un laboratorio se puede hacer con comandos o en la consola web (StackPort). La elección
// vale para todos los laboratorios y se guarda en este navegador.
const MODO_GUARDADO = "nube-desde-cero:modo-laboratorio";
let modoElegido = null;
function modoLaboratorio() {
  if (modoElegido) return modoElegido;
  try { return localStorage.getItem(MODO_GUARDADO) === "consola" ? "consola" : "comandos"; } catch { return "comandos"; }
}
function guardarModo(modo) {
  modoElegido = modo;
  try { localStorage.setItem(MODO_GUARDADO, modo); } catch { /* sin almacenamiento: dura hasta recargar */ }
}

const AVISO_TERMINAL = `<p class="paso-terminal">Este paso no tiene versión en la consola: hazlo en la terminal, con los comandos de abajo.</p>`;

function pintarLaboratorio(zona, mod, uni, datos) {
  const base = `${mod.id}/${uni.id}`;
  const destino = { floci: "Se comprueba en Floci", oficial: "Se comprueba en AWS Emulator" };
  const modo = datos.con_consola ? modoLaboratorio() : "comandos";
  const enConsola = modo === "consola";
  const selector = datos.con_consola ? `
    <div class="modo" role="group" aria-label="Cómo hacer este laboratorio">
      <button type="button" data-modo="comandos" aria-pressed="${!enConsola}">Con comandos</button>
      <button type="button" data-modo="consola" aria-pressed="${enConsola}">En la consola</button>
    </div>
    <p class="modo-nota">${enConsola
      ? `Los pasos se hacen en <a href="http://localhost:8080">StackPort</a>: los recursos se crean con el botón <strong>Create</strong> de cada servicio. El resultado y la verificación son los mismos que con comandos.`
      : `Los pasos se hacen en la terminal, dentro de la consola del laboratorio. También puedes hacerlos en la consola web.`}</p>
    ${enConsola ? `<p class="modo-nota" id="aviso-formularios" hidden><strong>A tu StackPort le faltan los formularios del curso.</strong> No verás los botones Create de los pasos. Con conexión a internet, ejecuta <code>bash lab.sh iniciar</code> para construirlo, o haz el laboratorio con comandos.</p>` : ""}` : "";

  zona.innerHTML = `
    ${selector}
    <div class="cuerpo">${(enConsola && datos.html_consola) || datos.html || ""}</div>
    <ol class="pasos">
      ${datos.pasos.map((p) => `
        <li class="paso" id="paso-${esc(p.id)}" data-paso="${esc(p.id)}">
          <h2>${esc(p.titulo)}</h2>
          <div class="cuerpo">${enConsola ? (p.html_consola || AVISO_TERMINAL + p.html) : p.html}</div>
          <div class="paso-accion"></div>
          <div class="paso-respuesta" aria-live="polite"></div>
        </li>`).join("")}
    </ol>
    <div class="cuerpo" id="cierre" hidden>${(enConsola && datos.cierre_consola) || datos.cierre || ""}</div>
    <div class="pie-unidad" id="pie-lab"></div>`;

  mostrarAvisoFormularios();
  zona.querySelectorAll(".modo button").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.modo === modo) return;
    guardarModo(b.dataset.modo);
    pintarLaboratorio(zona, mod, uni, datos);
    agregarCopiar(zona);
    zona.querySelector(`.modo button[data-modo="${b.dataset.modo}"]`).focus();
  }));

  const actualizar = () => {
    let todos = true;
    datos.pasos.forEach((p) => {
      const li = document.getElementById(`paso-${p.id}`);
      const hecho = progreso.pasos[`${base}/${p.id}`];
      li.classList.toggle("hecho", Boolean(hecho));
      if (!hecho) todos = false;
      const accion = li.querySelector(".paso-accion");
      if (p.verificable) {
        accion.innerHTML = `<button class="boton ${hecho ? "secundario" : ""}" type="button">${hecho ? "Verificar otra vez" : "Verificar paso"}</button>
          <p class="paso-destino">${hecho ? `Verificado el ${fechaCorta(hecho)}` : destino[p.objetivo] || ""}</p>`;
        accion.querySelector("button").addEventListener("click", (e) => verificar(p, li, e.currentTarget));
      } else if (hecho) {
        accion.innerHTML = `<p class="paso-destino">Marcado como hecho el ${fechaCorta(hecho)}</p>`;
      } else {
        accion.innerHTML = `<button class="boton" type="button">Marcar como hecho</button>`;
        accion.querySelector("button").addEventListener("click", async (e) => {
          e.currentTarget.disabled = true;
          progreso = await enviar("/api/progreso/paso", { modulo: mod.id, unidad: uni.id, paso: p.id });
          actualizar();
        });
      }
    });
    document.getElementById("cierre").hidden = !todos;
    document.getElementById("pie-lab").innerHTML = todos
      ? `${pieSiguiente(mod, uni)}<p>Laboratorio completo</p>`
      : `<p>Faltan ${datos.pasos.filter((p) => !progreso.pasos[`${base}/${p.id}`]).length} de ${datos.pasos.length} pasos</p>`;
    refrescarIndice(mod, uni);
  };

  async function verificar(paso, li, boton) {
    const salida = li.querySelector(".paso-respuesta");
    boton.disabled = true;
    boton.textContent = "Verificando";
    let r;
    try {
      r = await enviar("/api/verificar", { modulo: mod.id, unidad: uni.id, paso: paso.id });
    } catch (e) {
      r = { ok: false, mensaje: `El portal no pudo completar la verificación. ${e.message}` };
    }
    if (r.ok) progreso = await pedir(`/api/progreso/${curso.id}`);
    actualizar();
    salida.innerHTML = `<div class="respuesta ${r.ok ? "bien" : "mal"}">
      <p class="respuesta-veredicto">${r.ok ? ICONO_BIEN : ICONO_MAL}${r.ok ? "Verificado" : "Todavía no"}</p>
      <p>${esc(r.mensaje)}</p>
      ${r.detalle ? `<code data-origen="${paso.objetivo === "oficial" ? "aws-emulator" : "floci"}">${esc(r.detalle)}</code>` : ""}
    </div>`;
  }

  actualizar();
}

// ---------------------------------------------------------- cuestionario

function mezclarOpciones(p) {
  // Cambia el orden de las opciones en cada intento, para que no se aprenda la letra.
  const orden = barajar(p.opciones.map((_, i) => i));
  return Object.assign({}, p, {
    opciones: orden.map((i) => p.opciones[i]),
    correctas: p.correctas.map((c) => orden.indexOf(c)).sort((x, y) => x - y),
  });
}

function htmlPregunta(p, nombre) {
  const multiple = p.correctas.length > 1;
  return `
    <fieldset>
      <legend>${p.enunciado}</legend>
      ${p.opciones.map((o, i) => `
        <label class="opcion"><input type="${multiple ? "checkbox" : "radio"}" name="${nombre}" value="${i}"><span class="opcion-letra" aria-hidden="true">${"ABCDEFGH"[i]}</span><span class="opcion-texto">${o}</span><span class="opcion-sello"></span></label>`).join("")}
    </fieldset>`;
}

const elegidas = (contenedor) => [...contenedor.querySelectorAll("input:checked")].map((i) => Number(i.value)).sort((a, b) => a - b);

function pintarCuestionario(zona, mod, uni, original) {
  const datos = Object.assign({}, original, { preguntas: original.preguntas.map(mezclarOpciones) });
  const clave = `${mod.id}/${uni.id}`;
  const previo = progreso.cuestionarios[clave];
  let aciertos = 0;
  let respondidas = 0;

  zona.innerHTML = `
    ${previo ? `<p class="aviso">Mejor resultado hasta ahora: ${previo.mejor} de ${previo.total}, en ${previo.intentos} ${previo.intentos === 1 ? "intento" : "intentos"}.</p>` : ""}
    <ol class="preguntas">
      ${datos.preguntas.map((p, n) => `
        <li class="pregunta" data-n="${n}">
          ${htmlPregunta(p, `q${n}`)}
          <div class="paso-accion"><button class="boton" type="button" disabled>Responder</button></div>
          <div class="pregunta-salida" aria-live="polite"></div>
        </li>`).join("")}
    </ol>
    <div id="resultado"></div>`;

  zona.querySelectorAll(".pregunta").forEach((li) => {
    const p = datos.preguntas[Number(li.dataset.n)];
    const boton = li.querySelector("button");
    li.addEventListener("change", () => { boton.disabled = elegidas(li).length === 0; });
    boton.addEventListener("click", async () => {
      const marcadas = elegidas(li);
      const bien = iguales(marcadas, p.correctas);
      li.classList.add("respondida");
      li.querySelectorAll("input").forEach((input) => {
        input.disabled = true;
        const i = Number(input.value);
        const fila = input.parentElement;
        if (p.correctas.includes(i)) { fila.classList.add("correcta"); fila.querySelector(".opcion-sello").textContent = "Correcta"; }
        else if (marcadas.includes(i)) { fila.classList.add("elegida-mal"); fila.querySelector(".opcion-sello").textContent = "Tu respuesta"; }
      });
      li.querySelector(".paso-accion").remove();
      li.querySelector(".pregunta-salida").innerHTML =
        `<p class="veredicto ${bien ? "bien" : "mal"}">${bien ? ICONO_BIEN : ICONO_MAL}${bien ? "Correcto" : "Incorrecto"}</p><div class="explicacion">${p.explicacion}</div>`;
      respondidas += 1;
      if (bien) aciertos += 1;
      if (respondidas === datos.preguntas.length) {
        progreso = await enviar("/api/progreso/cuestionario", { modulo: mod.id, unidad: uni.id, aciertos, total: datos.preguntas.length });
        document.getElementById("resultado").innerHTML = `
          <div class="resultado">
            <p class="resultado-cifra">${aciertos} <small>de ${datos.preguntas.length} correctas</small></p>
            <div class="pie-unidad" style="border:0;margin-top:1rem;padding-top:0">
              ${pieSiguiente(mod, uni)}
              <button class="enlace-boton" type="button" id="repetir">Repetir el cuestionario</button>
            </div>
          </div>`;
        document.getElementById("repetir").addEventListener("click", () => { vistaUnidad(mod.id, uni.id).then(() => window.scrollTo(0, 0)); });
        refrescarIndice(mod, uni);
      }
    });
  });
}

// ------------------------------------------------------------- simulacro

function armarSimulacro(banco, cantidad) {
  // Reparte las preguntas según el peso de cada dominio, hasta donde alcance el banco.
  const porDominio = {};
  curso.dominios.forEach((d) => { porDominio[d.id] = barajar(banco.filter((p) => p.dominio === d.id)); });
  let elegidas = [];
  curso.dominios.forEach((d) => {
    const cupo = Math.round(cantidad * d.peso / 100);
    elegidas = elegidas.concat(porDominio[d.id].splice(0, cupo));
  });
  const resto = barajar(Object.values(porDominio).flat());
  while (elegidas.length < cantidad && resto.length) elegidas.push(resto.pop());
  const preguntas = barajar(elegidas.slice(0, cantidad)).map(mezclarOpciones);
  // Como en el examen real, 15 de cada 65 preguntas no cuentan y no se identifican.
  const sinPuntaje = Math.round(cantidad * (curso.examen.no_puntuadas || 0) / curso.examen.preguntas);
  barajar(preguntas.map((_, i) => i)).slice(0, sinPuntaje).forEach((i) => { preguntas[i].noPuntua = true; });
  return preguntas;
}

// AWS no publica cómo convierte los aciertos en su escala de 100 a 1000. Esta conversión
// lineal es solo orientativa.
const puntajeEstimado = (aciertos, total) => (total ? Math.round(100 + 900 * aciertos / total) : 100);

async function vistaSimulacro() {
  marcarNav("simulacro");
  ponerTitulo("Simulacro");
  if (simulacro && !simulacro.terminado) return pintarExamen();

  // El simulacro usa solo preguntas de los dominios del examen; las del módulo de preparación no cuentan.
  const ids = curso.dominios.map((d) => d.id);
  const banco = (await pedir(`/api/banco/${curso.id}`)).filter((p) => ids.includes(p.dominio));
  const examen = curso.examen;
  const completo = banco.length >= examen.preguntas;
  const cantidad = Math.min(examen.preguntas, banco.length);
  const minutos = Math.max(5, Math.round(cantidad * examen.minutos / examen.preguntas));
  const porDominio = curso.dominios.map((d) => ({ ...d, hay: banco.filter((p) => p.dominio === d.id).length }));
  const historial = progreso.simulacros.slice().reverse();

  main.innerHTML = `
  <div class="pagina">
    <h1>Simulacro de examen</h1>
    <p>Funciona como el examen real: ${examen.preguntas} preguntas en ${examen.minutos} minutos, repartidas según el peso de cada dominio, sin ver las respuestas hasta el final.</p>
    <ul>
      ${examen.no_puntuadas ? `<li>${examen.no_puntuadas} preguntas no cuentan para el puntaje y no sabrás cuáles son, igual que en el examen. Responde todas como si contaran.</li>` : ""}
      <li>Una pregunta sin responder cuenta como incorrecta, y responder mal no resta. Nunca dejes una en blanco.</li>
      <li>Puedes marcar preguntas para revisarlas y moverte libremente. Antes de enviar verás cuáles quedaron sin responder o marcadas.</li>
      <li>Al final recibes un puntaje estimado entre 100 y 1000, que se aprueba con ${examen.aprobacion_puntaje}, y el resultado de cada dominio.</li>
    </ul>
    ${completo ? "" : `<div class="aviso"><p>Por ahora el banco tiene ${banco.length} preguntas, así que el simulacro no llega al largo del examen real. Crecerá a medida que se agreguen módulos.</p></div>`}
    <table>
      <thead><tr><th>Dominio</th><th>Peso en el examen</th><th>Preguntas en el banco</th></tr></thead>
      <tbody>${porDominio.map((d) => `<tr><td>${esc(d.nombre)}</td><td class="cifra">${d.peso} %</td><td class="cifra">${d.hay}</td></tr>`).join("")}</tbody>
    </table>
    ${cantidad > 0
      ? `<p><button class="boton" type="button" id="empezar">Empezar simulacro de ${cantidad} preguntas, ${minutos} minutos</button></p>`
      : `<p class="vacio">Todavía no hay preguntas disponibles.</p>`}
    <h2>Simulacros anteriores</h2>
    ${historial.length ? `
      <table>
        <thead><tr><th>Fecha</th><th>Puntaje estimado</th><th>Aciertos</th><th>Tiempo usado</th></tr></thead>
        <tbody>${historial.map((s) => `<tr><td>${fechaCorta(s.fecha)}</td><td class="cifra">${textoPuntaje(s)}</td><td class="cifra">${s.aciertos} de ${s.total}</td><td class="cifra">${s.minutos ?? ""} min</td></tr>`).join("")}</tbody>
      </table>` : `<p class="vacio">Aún no has hecho ninguno.</p>`}
  </div>`;

  const boton = document.getElementById("empezar");
  if (boton) boton.addEventListener("click", () => {
    simulacro = {
      curso: curso.id,
      preguntas: armarSimulacro(banco, cantidad),
      respuestas: {},
      marcadas: {},
      revisando: false,
      actual: 0,
      inicio: Date.now(),
      limite: Date.now() + minutos * 60000,
      minutos,
      terminado: false,
    };
    pintarExamen();
    window.scrollTo(0, 0);
  });
}

function pintarReloj() {
  if (!simulacro || simulacro.terminado) return;
  const resta = Math.max(0, simulacro.limite - Date.now());
  const m = Math.floor(resta / 60000);
  const s = Math.floor((resta % 60000) / 1000);
  estadoLab.className = "barra-estado";
  estadoLab.innerHTML = `Tiempo restante <span class="barra-reloj">${m}:${String(s).padStart(2, "0")}</span>`;
  if (resta === 0) terminarSimulacro();
}

function burbujas(s) {
  return s.preguntas.map((q, i) => {
    const hecha = Boolean(s.respuestas[q.id]);
    const marcada = Boolean(s.marcadas[q.id]);
    const clases = [hecha ? "contestada" : "", marcada ? "marcada" : ""].join(" ").trim();
    const estado = `${hecha ? ", contestada" : ", sin contestar"}${marcada ? ", marcada para revisar" : ""}`;
    return `<li><button type="button" data-ir="${i}" class="${clases}" ${!s.revisando && i === s.actual ? 'aria-current="true"' : ""} aria-label="Pregunta ${i + 1}${estado}">${i + 1}</button></li>`;
  }).join("");
}

const LEYENDA = `<p class="navegador-leyenda"><span class="leyenda-item"><span class="muestra contestada" aria-hidden="true"></span>Contestada</span><span class="leyenda-item"><span class="muestra marcada" aria-hidden="true"></span>Marcada para revisar</span></p>`;

function pintarExamen() {
  const s = simulacro;
  if (s.revisando) return pintarRevision();
  const p = s.preguntas[s.actual];
  const total = s.preguntas.length;
  clearInterval(reloj);
  reloj = setInterval(pintarReloj, 1000);
  pintarReloj();

  main.innerHTML = `
  <div class="examen">
    <div class="examen-hoja">
      <p class="examen-cuenta">Pregunta ${s.actual + 1} de ${total}${p.correctas.length > 1 ? `. Elige ${p.correctas.length}.` : ""}</p>
      <div class="pregunta">${htmlPregunta(p, "sim")}</div>
      <p class="examen-marcar"><button class="enlace-boton" type="button" id="marcar" aria-pressed="${s.marcadas[p.id] ? "true" : "false"}">${s.marcadas[p.id] ? "Quitar la marca de revisión" : "Marcar para revisar"}</button></p>
      <div class="examen-mover">
        <button class="boton secundario" type="button" id="anterior" ${s.actual === 0 ? "disabled" : ""}>Anterior</button>
        ${s.actual + 1 < total
          ? `<button class="boton" type="button" id="siguiente">Siguiente</button>`
          : `<button class="boton" type="button" id="terminar">Revisar antes de enviar</button>`}
      </div>
    </div>
    <aside class="navegador" aria-label="Hoja de respuestas"><div class="navegador-fijo">
      <p>${Object.keys(s.respuestas).length} de ${total} contestadas</p>
      <ol>${burbujas(s)}</ol>
      ${LEYENDA}
      <button class="enlace-boton" type="button" id="terminar-lado">Revisar y enviar</button>
    </div></aside>
  </div>`;

  const caja = main.querySelector(".pregunta");
  (s.respuestas[p.id] || []).forEach((i) => { caja.querySelector(`input[value="${i}"]`).checked = true; });
  caja.addEventListener("change", () => {
    const marcadas = elegidas(caja);
    if (marcadas.length) s.respuestas[p.id] = marcadas; else delete s.respuestas[p.id];
    main.querySelector(".navegador p").textContent = `${Object.keys(s.respuestas).length} de ${total} contestadas`;
    main.querySelector(`[data-ir="${s.actual}"]`).classList.toggle("contestada", marcadas.length > 0);
  });
  document.getElementById("marcar").addEventListener("click", () => {
    if (s.marcadas[p.id]) delete s.marcadas[p.id]; else s.marcadas[p.id] = true;
    pintarExamen();
    document.getElementById("marcar").focus();
  });
  const ir = (n) => { s.actual = n; s.revisando = false; pintarExamen(); window.scrollTo(0, 0); };
  main.querySelectorAll("[data-ir]").forEach((b) => b.addEventListener("click", () => ir(Number(b.dataset.ir))));
  document.getElementById("anterior").addEventListener("click", () => ir(s.actual - 1));
  const sig = document.getElementById("siguiente");
  if (sig) sig.addEventListener("click", () => ir(s.actual + 1));
  const revisar = () => { s.revisando = true; pintarExamen(); window.scrollTo(0, 0); };
  const fin = document.getElementById("terminar");
  if (fin) fin.addEventListener("click", revisar);
  document.getElementById("terminar-lado").addEventListener("click", revisar);
}

function pintarRevision() {
  const s = simulacro;
  const total = s.preguntas.length;
  const numeros = (filtro) => s.preguntas.map((q, i) => (filtro(q) ? i : -1)).filter((i) => i >= 0);
  const enBlanco = numeros((q) => !s.respuestas[q.id]);
  const marcadas = numeros((q) => s.marcadas[q.id]);
  const lista = (idx) => idx.map((i) => `<button class="enlace-boton" type="button" data-ir="${i}">${i + 1}</button>`).join(" ");

  main.innerHTML = `
  <div class="examen">
    <div class="examen-hoja">
      <h1 class="revision-titulo">Revisión antes de enviar</h1>
      <p>Contestaste ${total - enBlanco.length} de ${total} preguntas. El tiempo sigue corriendo.</p>
      <h2>Sin contestar: ${enBlanco.length}</h2>
      ${enBlanco.length ? `<p>Cuentan como incorrectas. Responder mal no resta puntos. ${lista(enBlanco)}</p>` : `<p class="vacio">Ninguna.</p>`}
      <h2>Marcadas para revisar: ${marcadas.length}</h2>
      ${marcadas.length ? `<p>${lista(marcadas)}</p>` : `<p class="vacio">Ninguna.</p>`}
      <div class="examen-mover">
        <button class="boton secundario" type="button" id="volver">Volver al examen</button>
        <button class="boton" type="button" id="enviar">Enviar el examen</button>
      </div>
      <p class="paso-destino">Después de enviar ya no podrás cambiar respuestas.</p>
    </div>
    <aside class="navegador" aria-label="Hoja de respuestas"><div class="navegador-fijo">
      <p>${total - enBlanco.length} de ${total} contestadas</p>
      <ol>${burbujas(s)}</ol>
      ${LEYENDA}
    </div></aside>
  </div>`;
  const ir = (n) => { s.actual = n; s.revisando = false; pintarExamen(); window.scrollTo(0, 0); };
  main.querySelectorAll("[data-ir]").forEach((b) => b.addEventListener("click", () => ir(Number(b.dataset.ir))));
  document.getElementById("volver").addEventListener("click", () => ir(s.actual));
  document.getElementById("enviar").addEventListener("click", () => terminarSimulacro());
}

function textoPuntaje(registro) {
  if (registro.puntaje) return `${registro.puntaje} de 1000`;
  return `${Math.round(100 * registro.aciertos / registro.total)} %`;
}

async function terminarSimulacro() {
  const s = simulacro;
  if (!s || s.terminado) return;
  s.terminado = true;
  clearInterval(reloj);
  actualizarEstado();

  const porDominio = {};
  curso.dominios.forEach((d) => { porDominio[d.id] = { aciertos: 0, total: 0 }; });
  let aciertos = 0, puntuables = 0, aciertosPuntuables = 0;
  s.preguntas.forEach((p) => {
    const bien = iguales(s.respuestas[p.id] || [], p.correctas);
    p.bien = bien;
    if (bien) aciertos += 1;
    if (p.noPuntua) return;
    puntuables += 1;
    porDominio[p.dominio].total += 1;
    if (bien) { aciertosPuntuables += 1; porDominio[p.dominio].aciertos += 1; }
  });
  const usados = Math.max(1, Math.round((Date.now() - s.inicio) / 60000));
  const total = s.preguntas.length;
  const examen = curso.examen;
  const puntaje = puntajeEstimado(aciertosPuntuables, puntuables);
  const aprueba = puntaje >= examen.aprobacion_puntaje;
  try {
    progreso = await enviar("/api/progreso/simulacro", { aciertos: aciertosPuntuables, total: puntuables, minutos: usados, por_dominio: porDominio, puntaje });
  } catch { /* el resultado se muestra igual */ }

  const falladas = s.preguntas.filter((p) => !p.bien);
  const icono = aprueba ? ICONO_BIEN : ICONO_MAL;
  main.innerHTML = `
  <div class="pagina">
    <h1>Resultado del simulacro</h1>
    <p class="resultado-cifra">${puntaje} <small>puntaje estimado de 1000, en ${usados} min</small></p>
    <p class="veredicto ${aprueba ? "bien" : "mal"}">${icono}${aprueba ? "Aprobado" : "No aprobado"}: se aprueba con ${examen.aprobacion_puntaje}</p>
    <p>Contaron ${puntuables} de las ${total} preguntas, igual que en el examen; acertaste ${aciertosPuntuables} de ellas. Las otras ${total - puntuables} no puntuaban y aparecen señaladas en el repaso. En total respondiste bien ${aciertos} de ${total}.</p>
    <p>AWS no publica cómo convierte los aciertos en su escala, así que este puntaje es una estimación lineal. Para llegar al examen con margen, apunta a 800 o más en varios simulacros seguidos.</p>
    <h2>Resultado por dominio</h2>
    <table>
      <thead><tr><th>Dominio</th><th>Aciertos</th><th>Clasificación</th></tr></thead>
      <tbody>${curso.dominios.map((d) => {
        const r = porDominio[d.id];
        const cumple = r.total && puntajeEstimado(r.aciertos, r.total) >= examen.aprobacion_puntaje;
        return `<tr><td>${esc(d.nombre)}</td><td class="cifra">${r.total ? `${r.aciertos} de ${r.total}` : "Sin preguntas"}</td><td>${r.total ? (cumple ? "Cumple las competencias" : "<strong>Necesita mejorar</strong>") : ""}</td></tr>`;
      }).join("")}</tbody>
    </table>
    <h2>${falladas.length ? `Preguntas para repasar: ${falladas.length}` : "No fallaste ninguna"}</h2>
    <ol class="repaso">
      ${falladas.map((p) => {
        const tuyas = s.respuestas[p.id] || [];
        return `<li>
          ${p.noPuntua ? `<p class="paso-destino">Esta pregunta no puntuaba.</p>` : ""}
          <div class="enunciado">${p.enunciado}</div>
          <ul>${p.opciones.map((o, i) => `<li class="${p.correctas.includes(i) ? "opcion-ok" : ""}">${p.correctas.includes(i) ? "<strong>" : ""}${o.replace(/^<p>|<\/p>$/g, "")}${p.correctas.includes(i) ? "</strong> (correcta)" : ""}${tuyas.includes(i) && !p.correctas.includes(i) ? " (tu respuesta)" : ""}</li>`).join("")}</ul>
          ${tuyas.length ? "" : `<p class="vacio">No la contestaste.</p>`}
          <div class="explicacion">${p.explicacion}</div>
        </li>`;
      }).join("")}
    </ol>
    <div class="pie-unidad"><button class="boton" type="button" id="otro">Hacer otro simulacro</button><a class="boton secundario" href="${inicioCurso()}/progreso">Ver mi progreso</a></div>
  </div>`;
  document.getElementById("otro").addEventListener("click", () => { simulacro = null; vistaSimulacro(); window.scrollTo(0, 0); });
  window.scrollTo(0, 0);
}

// -------------------------------------------------------------- progreso

function vistaProgreso() {
  marcarNav("progreso");
  ponerTitulo("Progreso");
  const disponibles = curso.modulos.filter((m) => m.disponible);
  const cuestionarios = [];
  disponibles.forEach((m) => m.unidades.filter((u) => u.tipo === "cuestionario").forEach((u) => {
    cuestionarios.push({ m, u, r: progreso.cuestionarios[`${m.id}/${u.id}`] });
  }));
  const sims = progreso.simulacros.slice().reverse();

  main.innerHTML = `
  <div class="pagina ancha">
    <h1>Tu progreso</h1>
    <h2>Por módulo</h2>
    <table>
      <thead><tr><th>Módulo</th><th>Lecciones</th><th>Pasos de laboratorio</th><th>Cuestionario</th></tr></thead>
      <tbody>${disponibles.map((m) => {
        const lecciones = m.unidades.filter((u) => u.tipo === "leccion");
        const leidas = lecciones.filter((u) => progreso.lecciones[`${m.id}/${u.id}`]).length;
        let pasos = 0, hechos = 0;
        m.unidades.filter((u) => u.tipo === "laboratorio").forEach((u) => u.pasos.forEach((p) => {
          pasos += 1; if (progreso.pasos[`${m.id}/${u.id}/${p}`]) hechos += 1;
        }));
        const q = cuestionarios.find((c) => c.m.id === m.id);
        return `<tr><td><a href="${enlace(m, m.unidades[0])}">${m.numero}. ${esc(m.titulo)}</a></td>
          <td class="cifra">${leidas} de ${lecciones.length}</td>
          <td class="cifra">${pasos ? `${hechos} de ${pasos}` : "Sin laboratorio"}</td>
          <td class="cifra">${q && q.r ? `${q.r.mejor} de ${q.r.total}` : "Sin intentos"}</td></tr>`;
      }).join("")}</tbody>
    </table>
    <h2>Simulacros</h2>
    ${sims.length ? `
      <table>
        <thead><tr><th>Fecha</th><th>Puntaje estimado</th>${curso.dominios.map((d) => `<th>${esc(d.nombre)}</th>`).join("")}</tr></thead>
        <tbody>${sims.map((s) => `<tr><td>${fechaCorta(s.fecha)}</td><td class="cifra">${textoPuntaje(s)}</td>${curso.dominios.map((d) => {
          const r = (s.por_dominio || {})[d.id];
          return `<td class="cifra">${r && r.total ? `${r.aciertos} de ${r.total}` : ""}</td>`;
        }).join("")}</tr>`).join("")}</tbody>
      </table>` : `<p class="vacio">Aún no has hecho ningún simulacro. <a href="${inicioCurso()}/simulacro">Hacer el primero</a></p>`}
    <h2>Empezar de nuevo</h2>
    <p>Borra las lecciones leídas, los pasos verificados y los resultados de este curso. No toca otros cursos ni los recursos del laboratorio.</p>
    <p><button class="boton secundario" type="button" id="reiniciar">Borrar mi progreso</button></p>
  </div>`;
  document.getElementById("reiniciar").addEventListener("click", async () => {
    if (!window.confirm("Se borrará todo tu progreso en este curso. ¿Continuar?")) return;
    progreso = await enviar("/api/progreso/reiniciar", { confirmar: "REINICIAR" });
    vistaProgreso();
  });
}

function vistaNoExiste() {
  ponerTitulo("No existe");
  main.innerHTML = `<div class="pagina"><h1>Esa página no existe</h1><p><a href="#/">Volver al inicio</a></p></div>`;
}

// ---------------------------------------------------------------- cursos

// Portada de la plataforma: el catálogo de cursos, aunque por ahora haya uno solo.
async function vistaCursos() {
  curso = null;
  marcarNav("cursos");
  ponerTitulo("");
  const filas = await Promise.all(portal.cursos.map(async (c) => {
    const [estructura, avance] = await Promise.all([pedir(`/api/curso/${c.id}`), pedir(`/api/progreso/${c.id}`)]);
    const anterior = { curso, progreso };
    curso = estructura; progreso = avance;
    const disponibles = estructura.modulos.filter((m) => m.disponible);
    const total = disponibles.reduce((n, m) => n + m.unidades.length, 0);
    const hechas = disponibles.reduce((n, m) => n + avanceModulo(m).hechas, 0);
    ({ curso, progreso } = anterior);
    return { c, total, hechas };
  }));
  main.innerHTML = `
  <div class="inicio">
    <header class="portada">
      <h1>${esc(portal.titulo)}</h1>
      <p class="portada-bajada">${esc(portal.descripcion)}</p>
      <p class="portada-examen">Todos los cursos usan el mismo laboratorio: Floci y AWS Emulator responden como AWS. Los recursos se crean y se revisan en StackPort, la consola web. Cada curso guarda su propio avance.</p>
    </header>
    <section class="seccion temario cursos" aria-labelledby="titulo-cursos">
      <h2 id="titulo-cursos">Cursos</h2>
      <ol>
        ${filas.map(({ c, total, hechas }) => `<li><a class="temario-fila" href="#/${esc(c.id)}">
          <span><span class="temario-titulo">${esc(c.titulo)}</span><span class="temario-resumen">${esc(c.resumen)}</span></span>
          <span class="temario-dominio">${c.examen && c.examen.codigo ? `Examen ${esc(c.examen.codigo)}` : ""}</span>
          <span class="temario-avance ${total && hechas === total ? "completo" : ""}">${!total ? "Aún no disponible" : hechas ? `${hechas} de ${total} unidades` : `${total} unidades`}</span>
        </a></li>`).join("")}
      </ol>
    </section>
  </div>`;
}

async function abrirCurso(cid) {
  if (curso && curso.id === cid) return;
  [curso, progreso] = await Promise.all([pedir(`/api/curso/${cid}`), pedir(`/api/progreso/${cid}`)]);
}

// ---------------------------------------------------------------- estado

// true o false según lo que anotó lab.sh; null cuando no se sabe, y entonces no se avisa.
let conFormularios = null;
function mostrarAvisoFormularios() {
  const aviso = document.getElementById("aviso-formularios");
  if (aviso) aviso.hidden = conFormularios !== false;
}

async function actualizarEstado() {
  if (simulacro && !simulacro.terminado) return;
  try {
    const e = await pedir("/api/estado");
    if (simulacro && !simulacro.terminado) return;
    conFormularios = e.formularios;
    mostrarAvisoFormularios();
    // Con todo en orden la barra queda limpia; solo se avisa cuando algo falla.
    if (e.floci) {
      estadoLab.className = "barra-estado";
      estadoLab.textContent = [
        !e.oficial && "AWS Emulator no responde",
        e.formularios === false && "StackPort sin formularios",
      ].filter(Boolean).join(" · ");
    } else {
      estadoLab.className = "barra-estado abajo";
      estadoLab.innerHTML = `<span class="punto"></span>Floci no responde. Ejecuta bash lab.sh iniciar`;
    }
  } catch {
    estadoLab.className = "barra-estado abajo";
    estadoLab.innerHTML = `<span class="punto"></span>El portal no responde`;
  }
}

// ----------------------------------------------------------------- rutas

const RUTAS_ANTIGUAS = ["m", "simulacro", "progreso"];

async function navegar() {
  let partes = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  const ids = portal.cursos.map((c) => c.id);
  // El inicio es siempre el catálogo de cursos. Los enlaces de la versión de un solo curso
  // (#/m/..., #/simulacro, #/progreso) llevan al primer curso.
  if (RUTAS_ANTIGUAS.includes(partes[0]) && !ids.includes(partes[0]) && ids.length) {
    partes = [ids[0], ...partes];
    history.replaceState(null, "", `#/${partes.join("/")}`);
  }
  const enSimulacro = simulacro && partes[0] === simulacro.curso && partes[1] === "simulacro";
  if (simulacro && !simulacro.terminado && !enSimulacro) {
    if (!window.confirm("Hay un simulacro en curso. Si sales, se pierde. ¿Salir?")) {
      history.replaceState(null, "", `#/${simulacro.curso}/simulacro`);
      return;
    }
    simulacro = null;
    clearInterval(reloj);
    actualizarEstado();
  }
  try {
    if (partes.length === 0) await vistaCursos();
    else if (!ids.includes(partes[0])) { curso = null; marcarNav("cursos"); vistaNoExiste(); }
    else {
      await abrirCurso(partes[0]);
      const resto = partes.slice(1);
      if (resto.length === 0) vistaInicio();
      else if (resto[0] === "m" && resto.length === 3) await vistaUnidad(resto[1], resto[2]);
      else if (resto[0] === "simulacro" && resto.length === 1) await vistaSimulacro();
      else if (resto[0] === "progreso" && resto.length === 1) vistaProgreso();
      else vistaNoExiste();
    }
  } catch (e) {
    main.innerHTML = `<div class="error-carga"><h1>No se pudo cargar</h1><p>${esc(e.message)}</p><p><a href="#/">Volver al inicio</a></p></div>`;
  }
  if (!(simulacro && !simulacro.terminado)) window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
}

async function iniciar() {
  try {
    portal = await pedir("/api/portal");
  } catch (e) {
    main.innerHTML = `<div class="error-carga"><h1>El portal no pudo cargar los cursos</h1><p>${esc(e.message)}</p></div>`;
    return;
  }
  document.querySelector(".barra-titulo").textContent = portal.titulo_corto;
  window.addEventListener("hashchange", navegar);
  await navegar();
  actualizarEstado();
  setInterval(actualizarEstado, 30000);
}

iniciar();
