import { datos, basica } from './datos.js';
import { iniciarTienda } from './interfaz-tienda.js';
import { menuCompra, paradas, toma } from './paradas.js';
import { catalogo as productos } from './compra.js';
import { avanceDe, cuadroEn, encuadreEscena, puntoEn, ubicarEtiquetas, paradaActiva,
  paradaDelMapa, prepararPista, seguirPunto, suavizarCuadro, columnasMapa,
  profundidadMedia, ubicarEtiquetasEnFilas, cuadroPorArrastre, escenario, encuadre, encuadreHorizontal, puntoParaToma, cuadroDeDemostracion, cuadroDeLlegada } from './modelo.js';
import { cargarCuadros, urlAlta, urlCuadro } from './cuadros.js';

const buscar = selector => document.querySelector(selector);
if (!basica) {
  document.title = 'Panem Club, demostración';
  for (const plantilla of document.querySelectorAll('template[data-propuesta]')) {
    plantilla.replaceWith(plantilla.content);
  }
} else {
  for (const plantilla of document.querySelectorAll('template[data-propuesta]')) plantilla.remove();
}
const viaje = buscar('#viaje');
const marco = buscar('#marco');
const lienzo = buscar('#camara');
const contexto = lienzo.getContext('2d');
const ambiente = buscar('#ambiente');
const contextoAmbiente = ambiente.getContext('2d');
const verViaje = buscar('#ver-viaje');
let vistaEscenario = escenario(marco.clientWidth, marco.clientHeight);
let demostracion;
let espera;
const mapa = buscar('#mapa');
const paradasMapa = paradas.filter(p => p.enMapa !== false);
const enlacesMapa = paradasMapa.map(p => {
  const enlace = document.createElement('a');
  enlace.href = '#' + p.id;
  enlace.textContent = p.nombre;
  return enlace;
});
const cabecera = buscar('header');
const menu = buscar('#menu-rapido');
const menuBoton = buscar('#menu-boton');
const menuAncho = matchMedia('(min-width: 1200px) and (orientation: landscape)');
const enlacesRapidos = [...menu.querySelectorAll('a')];
const cerrarMenu = buscar('#cerrar-menu');
cabecera.classList.add('con-menu');

function mostrarMenu(abierto, devolverFoco = false) {
  menuBoton.setAttribute('aria-expanded', String(abierto));
  menu.hidden = !abierto;
  if (devolverFoco) menuBoton.focus({ preventScroll: true });
}

function marcarMenu(id) {
  for (const enlace of enlacesRapidos) {
    if (enlace.hash === '#' + id) enlace.setAttribute('aria-current', 'location');
    else enlace.removeAttribute('aria-current');
  }
}

menuAncho.addEventListener('change', () => mostrarMenu(false));
menuBoton.hidden = false;
cerrarMenu.hidden = false;
mostrarMenu(false);
menuBoton.addEventListener('click', () => {
  const abrir = menu.hidden;
  mostrarMenu(abrir);
  if (abrir) cerrarMenu.focus({ preventScroll: true });
});
function descartarMenu() {
  mostrarMenu(false, true);
}
cerrarMenu.addEventListener('click', descartarMenu);
document.addEventListener('click', evento => {
  if (!menu.hidden && !menu.contains(evento.target) && !menuBoton.contains(evento.target)) {
    mostrarMenu(false);
  }
});
function retenerTab(evento, contenedor) {
  const opciones = [...contenedor.querySelectorAll(
    'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]',
  )].filter(elemento => elemento.tabIndex >= 0 && !elemento.closest('[inert]') &&
    elemento.getClientRects().length && getComputedStyle(elemento).visibility === 'visible');
  if (!opciones.length) return;
  const indice = opciones.indexOf(document.activeElement);
  if (indice < 0 || indice === (evento.shiftKey ? 0 : opciones.length - 1)) {
    evento.preventDefault();
    opciones[evento.shiftKey ? opciones.length - 1 : 0].focus();
  }
}
document.addEventListener('keydown', evento => {
  if (evento.key === 'Tab' && !menu.hidden) retenerTab(evento, menu);
  if (evento.key === 'Escape' && !menu.hidden) {
    evento.preventDefault();
    descartarMenu();
  }
});
const puntos = buscar('#puntos');
const detalle = buscar('#detalle');
const tarjeta = detalle.querySelector('.detalle');
const cerrar = detalle.querySelector('.cerrar');
const agregar = detalle.querySelector('.agregar');
const menuPrincipal = buscar('#menu-compra');
const menuMas = buscar('#menu-mas');
const cabeceraSecundaria = [...cabecera.children].filter(elemento => elemento !== menuPrincipal);
const fotoDestino = buscar('#foto-destino');
const caja = buscar('#caja > .caja');
const iconos = {
  pan: 'M3 15c0-5 4-8 9-8s9 3 9 8c0 3-3 4-9 4s-9-1-9-4Zm6-7-2 4m6-5-2 4m6-3-2 4',
  fiambres: 'M3 17v-5l12-7 6 7v5H3Zm0-5h18m-13 2h1m6 1h1',
  dulce: 'M4 15c0-4 3-7 8-7s8 3 8 7-3 3-8 3-8 1-8-3Zm4-3 2 2m3-3 2 2',
  bebida: 'M8 3h8l-1 18H9L8 3Zm1 8h6',
  mas: 'M4 12h2m5 0h2m5 0h2',
  torta: 'M4 18v-7h16v7H4Zm0-4c3 2 5-2 8 0s5 2 8 0M12 11V7m0-2V4',
  verduras: 'M14 8c3 0 4 3 2 5l-9 7c-2 1-4-1-3-3l6-8c1-1 2-2 4-1Zm1 0 1-5m1 6 4-3M9 13l2 2',
  sorpresas: 'M4 10h16v10H4Zm-1-4h18v4H3Zm9 0v14M12 6C6 6 6 2 9 3c2 0 3 3 3 3Zm0 0s1-3 3-3c3-1 3 3-3 3Z',
  bolsa: 'M5 8h14l2 12H3L5 8Zm4 2V7a3 3 0 1 1 6 0v3',
  club: 'M3 5h18v14H3Zm4 4h3m4 0h3M7 14h3m4 0h3',
};
function rotularCompra(control, nombre, simbolo) {
  const icono = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icono.setAttribute('viewBox', '0 0 24 24');
  icono.setAttribute('aria-hidden', 'true');
  const camino = document.createElementNS(icono.namespaceURI, 'path');
  camino.setAttribute('d', iconos[simbolo] ?? iconos.bolsa);
  icono.append(camino);
  const etiqueta = document.createElement('span');
  etiqueta.textContent = nombre;
  etiqueta.className = 'etiqueta-compra';
  control.append(icono, etiqueta);
}
const controlesCompra = new Map(menuCompra.map(opcion => {
  const control = boton('');
  rotularCompra(control, opcion.nombre, opcion.icono);
  control.dataset.destino = opcion.parada.id;
  control.setAttribute('aria-haspopup', 'dialog');
  if (opcion.parada.tipo === 'pedido') {
    control.id = 'bolsa';
    const cuenta = document.createElement('span');
    cuenta.className = 'cuenta-bolsa';
    cuenta.setAttribute('aria-hidden', 'true');
    control.append(cuenta);
  }
  control.addEventListener('click', () => viajarCompra(opcion));
  menuPrincipal.append(control);
  return [opcion, control];
}));
const opcionBolsa = menuCompra.find(opcion => opcion.parada.tipo === 'pedido');
for (const opcion of menuCompra) {
  const control = boton('');
  rotularCompra(control, opcion.nombre, opcion.icono);
  control.className = 'atajo-compra';
  control.dataset.destino = opcion.parada.id;
  control.setAttribute('aria-haspopup', 'dialog');
  control.addEventListener('click', () => {
    mostrarMenu(false, true);
    viajarCompra(opcion, menuBoton);
  });
  buscar('#menu-grupo-compra > div').append(control);
}
buscar('#menu-grupo-compra').hidden = false;
buscar('#titulo-menu-info').hidden = false;
const mas = boton('');
rotularCompra(mas, 'Más', 'mas');
mas.id = 'mas-compras';
mas.setAttribute('aria-controls', menuMas.id);
mas.setAttribute('aria-expanded', 'false');
const dulcesYTortas = boton('');
rotularCompra(dulcesYTortas, 'Dulces', 'dulce');
dulcesYTortas.id = 'dulces-y-tortas';
dulcesYTortas.setAttribute('aria-haspopup', 'dialog');
const opcionDulces = menuCompra.find(o => o.parada.id === 'dulces');
dulcesYTortas.addEventListener('click', () => viajarCompra(opcionDulces, dulcesYTortas));
function mostrarMas(abrir, devolver = false) {
  menuMas.hidden = !abrir;
  mas.setAttribute('aria-expanded', String(abrir));
  if (abrir) menuMas.firstElementChild.focus({ preventScroll: true });
  else if (devolver) mas.focus({ preventScroll: true });
}
for (const id of ['tortas', 'verduras', 'bebidas', 'bolsas']) {
  const opcion = menuCompra.find(o => o.parada.id === id);
  if (!opcion) continue;
  const control = boton('');
  rotularCompra(control, opcion.nombre, opcion.icono);
  control.dataset.destino = opcion.parada.id;
  control.addEventListener('click', () => {
    mostrarMas(false);
    viajarCompra(opcion, mas);
  });
  menuMas.append(control);
}
if (!basica) {
  const timbres = boton('');
  rotularCompra(timbres, 'Mi tarjeta', 'club');
  timbres.dataset.destino = 'club';
  timbres.addEventListener('click', () => {
    mostrarMas(false, true);
    elegirSeccion(paradaClub);
  });
  menuMas.append(timbres);
}
mas.addEventListener('click', () => {
  mostrarMenu(false);
  mostrarMas(menuMas.hidden, !menuMas.hidden);
});
menuBoton.addEventListener('click', () => mostrarMas(false));
menuAncho.addEventListener('change', () => mostrarMas(false));
document.addEventListener('click', evento => {
  if (!menuMas.hidden && !menuMas.contains(evento.target) && !mas.contains(evento.target)) mostrarMas(false);
});
document.addEventListener('keydown', evento => {
  if (evento.key === 'Escape' && !menuMas.hidden) mostrarMas(false, true);
});
menuPrincipal.insertBefore(dulcesYTortas, controlesCompra.get(opcionBolsa));
menuPrincipal.insertBefore(mas, controlesCompra.get(opcionBolsa));
const bolsaBoton = controlesCompra.get(opcionBolsa);
menuPrincipal.hidden = false;
menuPrincipal.style.setProperty('--opciones', controlesCompra.size);
marco.classList.add('con-compra');
const ayuda = buscar('#ayuda-puntos');
const irCatalogo = buscar('#ir-catalogo');
const calma = matchMedia('(prefers-reduced-motion: reduce)');
const secciones = new Map();
const controles = new Map();
const finales = new Map();
const luz = buscar('#luz');
const paradaPedido = paradas.find(p => p.tipo === 'pedido');
const paradaClub = paradas.find(p => p.id === 'club');
const catalogo = paradas.find(p => p.catalogoPrincipal) ??
  paradas.find(p => p.puntos?.some(punto => punto.producto));
const portada = paradas.find(p => p.tipo === 'portada');
let ayudaMostrada = false;
for (const parada of paradas) {
  const plantilla = ['portada', 'pedido', 'cierre'].includes(parada.tipo)
    ? marco.querySelector('section[data-tipo="' + parada.tipo + '"]') : null;
  const seccion = document.getElementById(parada.id) ?? plantilla ?? document.createElement('section');
  seccion.id = parada.id;
  seccion.dataset.tipo = parada.tipo;
  if (parada.lado) seccion.dataset.lado = parada.lado;
  seccion.setAttribute('aria-label', parada.nombre);
  marco.insertBefore(seccion, puntos);
  secciones.set(parada.id, seccion);
  if (!seccion.querySelector('.foto[data-src]')) {
    const foto = document.createElement('img');
    foto.className = 'foto';
    foto.alt = '';
    foto.loading = 'lazy';
    seccion.prepend(foto);
    foto.dataset.src = '';
  }
  seccion.querySelector('.foto[data-src]').dataset.src = parada.foto ?? urlCuadro(parada.cuadro);
  if (parada.accion) {
    const panel = document.createElement('div');
    panel.className = 'contenido llamada-catalogo';
    const encabezado = seccion.querySelector('.texto-parada');
    if (encabezado) {
      panel.append(encabezado.querySelector('h2'));
      encabezado.remove();
    }
    const aviso = [...new Set(productos.filter(item => item.grupo === parada.grupo && item.oferta)
      .map(item => item.nombre + ' · ' + item.oferta.texto))].join(' · ');
    if (aviso) {
      const texto = document.createElement('p');
      texto.className = 'aviso-oferta';
      texto.textContent = aviso;
      panel.append(texto);
    }
    const control = boton(parada.accion);
    control.id = ({ pan: 'ver-todo', verduras: 'ver-verduras' })[parada.id] ?? 'ver-' + parada.id;
    control.className = 'accion ver-grupo';
    control.addEventListener('click', () => abrirDetalle({ nombre: parada.accion, catalogo: true, grupoInicial: parada.grupo }, control));
    panel.append(control);
    seccion.append(panel);
  }
  if (parada.tipo === 'control' || parada.texto) {
    const contenido = seccion.querySelector('.control, .texto-parada') ?? document.createElement('div');
    contenido.className = parada.tipo === 'control' ? 'contenido control' : 'contenido texto-parada';
    const titulo = contenido.querySelector('h2') ?? document.createElement('h2');
    titulo.textContent = parada.texto ?? parada.nombre;
    contenido.replaceChildren(titulo);
    if (!contenido.isConnected) seccion.append(contenido);
    if (parada.tipo === 'control') {
      const control = document.createElement('input');
      Object.assign(control, { type: 'range', min: parada.desde, max: parada.hasta, value: parada.cuadro });
      control.setAttribute('aria-label', parada.etiqueta ?? titulo.textContent);
      control.addEventListener('input', () => {
        fijarCuadro(control, Number(control.value));
      });
      if (parada.arrastre) {
        const ayudaArrastre = document.createElement('p');
        ayudaArrastre.className = 'ayuda-arrastre';
        ayudaArrastre.textContent = parada.arrastre;
        contenido.append(ayudaArrastre);
      }
      contenido.append(control);
      controles.set(parada, control);
      if (parada.final) {
        const final = document.createElement('div');
        final.className = 'final-control';
        final.hidden = true;
        const aviso = document.createElement('strong');
        aviso.textContent = parada.final.texto;
        aviso.setAttribute('role', 'status');
        const ir = botonDeDestino(parada.final);
        final.append(aviso);
        if (ir) final.append(ir);
        contenido.append(final);
        finales.set(parada, final);
      }
    }
  }
}
for (const seccion of marco.querySelectorAll(':scope > section')) {
  if (!secciones.has(seccion.id)) seccion.hidden = true;
}
if (portada) {
  const inicio = [...secciones.values()].find(s => s.id === portada.id);
  const enlace = inicio.querySelector('.entrada a');
  const siguiente = paradas[paradas.indexOf(portada) + 1];
  if (enlace && siguiente) enlace.hash = siguiente.id;
  cabecera.querySelector('a').hash = portada.id;
}
if (catalogo) irCatalogo.hash = catalogo.id;
const botonesMapa = paradasMapa.map(p => {
  const control = boton('', p.nombre);
  const nombre = document.createElement('span');
  nombre.textContent = p.nombre;
  control.append(nombre);
  control.addEventListener('click', () => irA(p));
  return control;
});

let enMarcha = false;
let cuadro = 1;
let sentido = 1;
let solicitudAnterior = 1;
let escena;
let paradaMapa;
let cuadroManual;
let ajusteControl;
let arrastre;
let cuadroVisual = 1;
let tiempoAnterior;
let grupos = [];
let ultimoLayout;
let puntero = { x: 0, y: 0 };
let abierto;
let animacion = 0;
let trayecto;
let volando = false;
let sentidoScroll = 1;
let scrollPrevio = 0;
let dedos = 0;
let destinoVisual;
let fotoPreparada;
let restaurarCaja;

let seccionActual = portada;

let avanceMarcado = -1;

function marcarCompra(parada, avance) {
  seccionActual = parada;
  marcarMenu(parada?.id);
  for (const control of document.querySelectorAll('button[data-destino], #dulces-y-tortas')) {
    if ((control.dataset.destino ?? 'dulces') === parada?.id) control.setAttribute('aria-current', 'location');
    else control.removeAttribute('aria-current');
  }
  if (Math.abs(avance - avanceMarcado) < .004) return;
  avanceMarcado = avance;
  menuPrincipal.style.setProperty('--avance-compra', avance);
}

function elegirSeccion(parada, { conservarPanel = false, registrar = true, animar = true } = {}) {
  if (!parada) return;
  const anterior = seccionActual;
  interrumpir();
  if (!conservarPanel) cerrarDetalle(false, false);
  if (registrar && anterior !== parada) {
    const previo = { ...history.state, seccionPanem: anterior?.id, panelPanem: false };
    history.replaceState(previo, '');
    history.pushState({ seccionPanem: parada.id, panelPanem: true }, '');
    if (abierto) abierto.soloPanel = false;
  }
  clearTimeout(esperaPaso);
  clearTimeout(ajusteControl);
  ajusteControl = cuadroManual = tiempoAnterior = undefined;
  const avance = avanceDe(parada.cuadro);
  if (enMarcha) {
    destinoVisual = parada;
    fotoPreparada = new Image();
    const formato = vistaEscenario.ancha ? toma.ancha : toma;
    fotoPreparada.src = parada.alta && !vistaEscenario.ancha ? urlAlta(parada.id, formato) : urlCuadro(parada.cuadro, formato);
    scrollTo({ top: Math.round(avance * distancia()), behavior: 'instant' });
    scrollDeAjuste = scrollY;
    if (abierto) abierto.scroll = scrollY;
    cuadroVisual = parada.cuadro;
    avanceAnterior = avance;
    mostrarPosicion(false);
    if (animar && anterior !== parada && !calma.matches) {
      fundido?.cancel();
      fundido = buscar('#escenario').animate([
        { filter: 'blur(10px)', opacity: .65, transform: `perspective(700px) rotateY(${Math.sign(parada.cuadro - (anterior?.cuadro ?? 0)) * 8}deg)` },
        { filter: 'blur(0)', opacity: 1, transform: 'none' },
      ], { duration: 300, easing: 'ease-out' });
    }
    solicitar();
  } else secciones.get(parada.id).scrollIntoView({ behavior: 'instant' });
  marcarCompra(parada, avance);
}

function viajarCompra(opcion, origen = controlesCompra.get(opcion), seccionesCompra) {
  if (!opcion) return;
  cerrarDetalle(false, false);
  elegirSeccion(opcion.parada);
  const { parada, nombre, grupo } = opcion;
  buscar('#aviso-llegada').textContent = 'Llegaste a ' + nombre;
  abrirDetalle({
    nombre: seccionesCompra ? 'Dulces y tortas' : grupo ?? nombre, grupoInicial: grupo, secciones: seccionesCompra,
    catalogo: parada.tipo !== 'pedido', sorpresas: !grupo && parada.tipo !== 'pedido',
    caja: parada.tipo === 'pedido', compra: true, opcion,
  }, origen);
}

history.scrollRestoration = 'manual';
if (history.state?.panelPanem) {
  history.replaceState({ ...history.state, panelPanem: false }, '');
}
addEventListener('popstate', evento => {
  if (buscar('#salida-pedido').open || evento.state?.pedidoPanem) return;
  mostrarMenu(false);
  mostrarMas(false);
  const soloPanel = abierto?.soloPanel;
  cerrarDetalle(true, false);
  if (soloPanel) {
    history.replaceState({ ...evento.state, seccionPanem: seccionActual?.id }, '');
    return;
  }
  const parada = paradas.find(p => p.id === evento.state?.seccionPanem);
  if (parada) elegirSeccion(parada, { registrar: false });
});

let vistaPintada;
let vistaCanvas;
let encuadrePintado;
let ultimoCuadroPintado = 1;
let vuelo;
const turnos = new Set();
const cargador = buscar('#cargador');
const fotoInicial = buscar('#foto-inicial');
let cargaTerminada = false;
let cargaVisible = 0;
const mostrarCarga = setTimeout(() => {
  if (cargaTerminada || calma.matches) return;
  cargador.hidden = false;
  cargaVisible = performance.now();
}, 300);
const plazoCarga = setTimeout(() => finalizarCarga(true), 8000);

function formatoPreferido() {
  return toma.ancha && marco.clientWidth > marco.clientHeight ? toma.ancha : toma;
}

function prepararFotoInicial() {
  const formato = formatoPreferido();
  const ruta = formato === toma ? 'img/v/puerta.webp' : urlCuadro(portada.cuadro, formato);
  if (fotoInicial.getAttribute('src') !== ruta) fotoInicial.src = ruta;
}

function finalizarCarga(respaldo = false) {
  if (cargaTerminada) return;
  cargaTerminada = true;
  clearTimeout(mostrarCarga);
  clearTimeout(plazoCarga);
  if (respaldo) {
    prepararFotoInicial();
    fotoInicial.hidden = false;
  }
  if (cargaVisible) setTimeout(() => {
    cargador.classList.add('saliendo');
    setTimeout(() => { cargador.hidden = true; }, calma.matches ? 0 : 200);
  }, Math.max(0, 500 - (performance.now() - cargaVisible)));
}

function progresoPortada(fraccion, formato) {
  if (formato !== formatoPreferido() || cargaTerminada) return;
  if (fraccion === null || fraccion === 1) finalizarCarga(fraccion === null);
  if (fraccion === 1) setTimeout(() => cuadros?.bajarTodo(), 400);
  if (fraccion !== null) cargador.style.setProperty('--carga', fraccion * 100 + '%');
}

const cuadrosVerticales = cargarCuadros(solicitar, undefined, toma, undefined, turnos, progresoPortada);
const cuadrosAnchos = toma.ancha && cargarCuadros(solicitar, undefined, toma.ancha, undefined, turnos, progresoPortada);
let cuadros;

function fijarCuadro(control, numero) {
  cuadroManual = numero;
  control.value = numero;
  clearTimeout(ajusteControl);
  ajusteControl = setTimeout(() => {
    ajusteControl = undefined;
    solicitar();
  }, 140);
  solicitar();
}

function boton(texto, etiqueta) {
  const control = document.createElement('button');
  control.type = 'button';
  control.textContent = texto;
  if (etiqueta) control.setAttribute('aria-label', etiqueta);
  return control;
}

// En marcha se mide con el alto fijo del marco (100svh), no con innerHeight: la barra de direcciones
// del celular cambia innerHeight al deslizar sin redimensionar el marco, y el recorrido se congelaba.
// Los factores van con la altura de #viaje.en-marcha en estilos.css.
const horizontal = matchMedia('(orientation: landscape)');
function distancia() {
  if (enMarcha) return Math.max(1, Math.round(marco.clientHeight * (horizontal.matches ? 6.5 : 7)));
  return Math.max(1, document.documentElement.scrollHeight - innerHeight);
}

function solicitar() {
  if (enMarcha && !document.hidden && !animacion) animacion = requestAnimationFrame(actualizar);
}

function botonDeDestino(accion) {
  const destino = paradas.find(p => p.id === accion.ir);
  if (!destino) return;
  const ir = boton(accion.textoIr ?? destino.nombre);
  ir.className = 'accion';
  ir.addEventListener('click', () => {
    const indice = paradasMapa.indexOf(destino);
    (botonesMapa[indice] ?? cabecera.querySelector('a')).focus({ preventScroll: true });
    if (escena && cuadroManual === escena.hasta) {
      scrollTo(0, Math.round(avanceDe(cuadroManual) * distancia()));
    }
    irA(destino);
  });
  return ir;
}

function irA(parada, foco) {
  cerrarDetalle(false);
  if (!enMarcha) {
    const seccion = secciones.get(parada.id);
    seccion.scrollIntoView();
    if (foco) enfocarParada(foco);
    return;
  }
  const inicio = scrollY;
  const fin = Math.round(avanceDe(parada.cuadro) * distancia());
  const fraccion = Math.abs(fin - inicio) / distancia();
  cuadroManual = undefined;
  if (Math.abs(fin - inicio) < 2) {
    if (foco) enfocarParada(foco);
    esperarParada();
    solicitar();
    return;
  }
  trayecto = { inicio, fin, foco, duracion: 600 + 400 * Math.min(1, fraccion) };
  solicitar();
}

function saltarA(parada, conservarHistorial = false) {
  interrumpir(conservarHistorial);
  cerrarDetalle(false);
  clearTimeout(esperaPaso);
  clearTimeout(ajusteControl);
  ajusteControl = cuadroManual = tiempoAnterior = undefined;
  scrollTo({ top: Math.round(avanceDe(parada.cuadro) * distancia()), behavior: 'instant' });
  scrollDeAjuste = scrollY;
  cuadroVisual = parada.cuadro;
  avanceAnterior = scrollY / distancia();
  if (cuadros) mostrarPosicion(false);
  fundido?.cancel();
  fundido = marco.querySelector('#escenario').animate(
    [{ opacity: .35 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
  solicitar();
}

let fundido;

function enfocarParada(parada) {
  const titulo = secciones.get(parada.id).querySelector('h2');
  titulo.tabIndex = -1;
  titulo.focus({ preventScroll: true });
}

function actualizar(tiempo) {
  animacion = 0;
  if (!enMarcha || document.hidden) return;
  if (distancia() !== distanciaAnterior) return;
  const seleccion = formatoPreferido() === toma.ancha ? cuadrosAnchos : cuadrosVerticales;
  if (seleccion !== cuadros) actualizarEscenario(seleccion);
  const estabaEnMapa = Boolean(trayecto && !trayecto.iman);
  if (trayecto) {
    trayecto.desde ??= tiempo;
    const t = Math.min(1, (tiempo - trayecto.desde) / trayecto.duracion);
    const suave = trayecto.iman || trayecto.paso ? t * (2 - t) : t * t * (3 - 2 * t);
    scrollTo(0, trayecto.inicio + (trayecto.fin - trayecto.inicio) * suave);
    if (t === 1) {
      const { foco } = trayecto;
      scrollDeAjuste = scrollY;
      trayecto = undefined;
      if (estabaEnMapa) cuadroVisual = cuadroEn(scrollY / distancia());
      if (foco) enfocarParada(foco);
      esperarParada();
    }
  }
  avanceAnterior = scrollY / distanciaAnterior;
  const objetivo = cuadroEn(avanceAnterior);
  const lapso = tiempoAnterior === undefined ? 16 : Math.max(1, tiempo - tiempoAnterior);
  const cuadroPrevio = cuadroVisual;
  cuadroVisual = estabaEnMapa ? objetivo : suavizarCuadro(cuadroVisual, objetivo, lapso);
  volando = Math.abs(cuadroVisual - cuadroPrevio) / lapso > .03;
  const moviendo = Boolean(trayecto) || cuadroVisual !== objetivo;
  if (!moviendo) volando = false;
  puntos.classList.toggle('volando', volando);
  tiempoAnterior = moviendo ? tiempo : undefined;
  mostrarPosicion(moviendo || ajusteControl !== undefined);
  const control = demostracion?.control;
  if (control && !trayecto && escena === control.parada) {
    control.inicio ??= tiempo;
    const numero = cuadroDeDemostracion(control.parada, tiempo - control.inicio);
    if (numero !== cuadroManual) {
      cuadroManual = numero;
      controles.get(escena).value = numero;
      mostrarPosicion(true);
    }
    if (numero < escena.hasta) solicitar();
    else {
      demostracion.control = undefined;
      programarSiguiente();
    }
  }
  if (moviendo) solicitar();
}

let entradaInicial = true;

function mostrarPosicion(moviendo) {
  const siguiente = cuadroVisual;
  cuadro = siguiente;
  const parada = paradaActiva(Math.round(cuadro));
  if (parada !== escena) {
    arrastre = undefined;
    if (escena?.tipo === 'control') cuadroManual = undefined;
    if (escena && abierto && !abierto.punto.compra) cerrarDetalle(false);
    if (escena?.puntos?.length) ayuda.hidden = true;
    escena = parada;
    if (parada?.etiquetasEnFilas) puntero = { x: 0, y: 0 };
    lienzo.classList.toggle('arrastrable', Boolean(parada?.arrastre));
    for (const [id, seccion] of secciones) seccion.hidden = id !== parada?.id;
    crearPuntos(parada);
    if (parada === paradaClub) tienda.entrarClub();
    if (controles.has(parada)) controles.get(parada).value = Math.round(cuadro);
  }
  verViaje.hidden = false;
  if (portada?.desvanecerHasta > portada.desde) {
    const seccion = secciones.get(portada.id);
    const opacidad = Math.max(0, Math.min(1, (portada.desvanecerHasta - cuadro) /
      (portada.desvanecerHasta - portada.desde)));
    const entrada = seccion.querySelector('.entrada');
    entrada.style.opacity = opacidad;
    seccion.style.setProperty('--visibilidad-entrada', opacidad);
    entrada.inert = opacidad === 0;
    seccion.hidden = opacidad === 0;
  }
  if (entradaInicial) {
    entradaInicial = false;
    if (portada && !calma.matches && cuadro <= portada.hasta) {
      marco.classList.add('animar-entrada');
      marco.querySelector('#escenario').addEventListener('animationend', () => {
        marco.classList.remove('animar-entrada');
      }, { once: true });
    }
  }
  const actual = paradaDelMapa(cuadro);
  marcarCompra(parada, avanceAnterior);
  if (actual !== paradaMapa) {
    paradaMapa = actual;
    const indice = paradasMapa.indexOf(actual);
    botonesMapa.forEach((control, i) => {
      control.classList.toggle('nombre-visible', Math.abs(i - indice) <= 1);
      if (paradasMapa[i] === actual) control.setAttribute('aria-current', 'step');
      else control.removeAttribute('aria-current');
    });
  }
  const numero = abierto?.punto.producto
    ? (escena?.alta && !abierto.punto.pista ? escena.cuadro : abierto.cuadro)
    : cuadroManual ?? Math.round(cuadro);
  if (controles.has(escena) && cuadroManual === undefined) controles.get(escena).value = numero;
  const progresoControl = controles.has(escena) ?
    Math.max(0, Math.min(1, (numero - escena.desde) / Math.max(1, escena.hasta - escena.desde))) : 0;
  if (escena?.desvanecerControl) {
    const contenido = controles.get(escena).parentElement;
    contenido.style.setProperty('--visibilidad-control',
      Math.max(0, 1 - progresoControl / escena.desvanecerControl));
  }
  luz.style.opacity = progresoControl * (escena?.iluminar ?? 0);
  if (finales.has(escena)) {
    const final = finales.get(escena);
    const oculto = progresoControl < 1;
    if (final.hidden !== oculto) {
      final.hidden = oculto;
      ultimoLayout = undefined;
    }
  }
  const alta = escena?.alta && numero === escena.cuadro && !moviendo ? escena.id : undefined;
  if (numero !== solicitudAnterior) sentido = Math.sign(numero - solicitudAnterior);
  solicitudAnterior = numero;
  cuadros.buscar(numero, sentido, alta);
  if (destinoVisual && numero !== destinoVisual.cuadro) {
    destinoVisual = undefined;
    fotoDestino.hidden = true;
  }
  const vistaDisponible = cuadros.imagen(numero, alta, true, ultimoCuadroPintado);
  const usarFoto = destinoVisual && vistaDisponible?.cuadro !== numero;
  const imagen = vistaDisponible?.imagen;
  if (usarFoto && fotoPreparada) {
    if (fotoDestino.src !== fotoPreparada.src) {
      fotoDestino.hidden = true;
      fotoDestino.src = fotoPreparada.src;
      fotoDestino.onload = () => solicitar();
    }
    const vista = vistaDeEscena();
    Object.assign(fotoDestino.style, {
      left: vista.x + 'px', top: vista.y + 'px', width: vista.w + 'px', height: vista.h + 'px',
    });
    fotoDestino.hidden = !fotoDestino.naturalWidth;
  } else fotoDestino.hidden = true;
  const { w: ancho, h: alto } = vistaEscenario;
  const densidad = Math.min(devicePixelRatio || 1, 2);
  const w = Math.round(ancho * densidad);
  const h = Math.round(alto * densidad);
  if (lienzo.width !== w || lienzo.height !== h) {
    lienzo.width = w;
    lienzo.height = h;
    vistaPintada = undefined;
  }
  // Disuelve el empalme cuando dos tramos visibles ya no son consecutivos.
  const corte = moviendo && !calma.matches && !abierto &&
    toma.cortes.find(borde => Math.abs(cuadro - borde) < 1.5);
  const anterior = corte && cuadros.imagen(Math.floor(corte));
  const posterior = corte && cuadros.imagen(Math.ceil(corte));
  const disolver = anterior && posterior && anterior.cuadro === Math.floor(corte) &&
    posterior.cuadro === Math.ceil(corte);
  if (!vistaDisponible?.alta) fundidoAlta = undefined;
  else if (fundidoAlta?.imagen !== imagen) fundidoAlta = { imagen, inicio: performance.now() };
  const mezcla = fundidoAlta ? Math.min(1, (performance.now() - fundidoAlta.inicio) / 200) : 1;
  if (imagen && (mezcla < 1 || disolver || imagen !== vistaPintada || encuadrePintado !== escena)) {
    const vista = vistaDeEscena();
    const escala = Math.max(w / ancho, h / alto);
    vistaCanvas = { x: vista.x * escala, y: vista.y * escala, w: vista.w * escala, h: vista.h * escala };
    contexto.clearRect(0, 0, w, h);
    const rect = [vistaCanvas.x, vistaCanvas.y, vistaCanvas.w, vistaCanvas.h];
    const base = mezcla < 1 && cuadros.imagen(numero)?.imagen;
    contexto.drawImage(disolver ? anterior.imagen : base || imagen, ...rect);
    if (base) {
      contexto.globalAlpha = mezcla;
      contexto.drawImage(imagen, ...rect);
      contexto.globalAlpha = 1;
      solicitar();
    }
    if (disolver) {
      contexto.globalAlpha = (cuadro - corte + 1.5) / 3;
      contexto.drawImage(posterior.imagen, ...rect);
      contexto.globalAlpha = 1;
    }
    encuadrePintado = escena;
    vistaPintada = disolver || base ? undefined : imagen;
  }
  if (!abierto?.punto.producto) profundidad();
  if (vistaDisponible) ultimoCuadroPintado = vistaDisponible.cuadro;
  moverPuntos(ultimoCuadroPintado, moviendo);
}

let fundidoAlta;

function crearPuntos(parada) {
  puntos.replaceChildren();
  grupos = [];
  ultimoLayout = undefined;
  puntos.hidden = !parada?.puntos?.length;
  if (puntos.hidden) return;
  if (!ayudaMostrada) {
    ayudaMostrada = true;
    ayuda.hidden = false;
  }
  for (const [i, original] of parada.puntos.entries()) {
    if (original.soloAncha && !vistaEscenario.ancha) continue;
    const punto = puntoParaToma(original, vistaEscenario.ancha);
    const circulo = document.createElement('span');
    const linea = document.createElement('span');
    const control = boton(punto.etiqueta ?? punto.nombre);
    circulo.className = 'dot';
    linea.className = 'linea';
    circulo.setAttribute('aria-hidden', 'true');
    linea.setAttribute('aria-hidden', 'true');
    control.className = 'punto';
    if (punto.sorpresa) {
      control.dataset.sorpresa = punto.nombre;
      const precio = document.createElement('small');
      precio.className = 'precio-punto';
      const cupos = document.createElement('small');
      cupos.className = 'cupos-punto';
      control.append(precio, cupos);
    }
    const grupo = document.createElement('div');
    grupo.className = 'grupo-punto';
    grupo.style.setProperty('--espera', i * 90 + 'ms');
    control.addEventListener('click', () => {
      ayuda.hidden = true;
      abrirDetalle(seguirPunto(punto, pista, ultimoCuadroPintado), control);
    });
    const pista = prepararPista(punto.pista);
    grupo.append(circulo, linea, control);
    puntos.append(grupo);
    grupos.push({ punto, pista, grupo, media: profundidadMedia(pista) });
  }
  tienda.actualizarOpcionesBolsas();
  ultimoLayout = undefined;
}

function profundidad() {
  const escala = 1.04;
  const x = -vistaEscenario.w * .02 + puntero.x;
  const y = -marco.clientHeight * .02 + puntero.y;
  const transform = vistaEscenario.ancha || escena?.tomaCompleta || escena?.id === 'bolsas' ? 'none' : 'translate(' + x + 'px,' + y + 'px) scale(' + escala + ')';
  if (lienzo.style.transform !== transform) lienzo.style.transform = transform;
}

function moverPuntos(numero, moviendo) {
  // En vuelo no se miden ni se muestran etiquetas: aparecen al frenar.
  if (!grupos.length || (volando && !ultimoLayout)) return;
  if (escena.etiquetasEnFilas) {
    if (ultimoLayout?.numero !== numero) posicionarPuntos(numero);
    return;
  }
  if (!ultimoLayout || (!moviendo && ultimoLayout.numero !== numero)) posicionarPuntos(numero);
  if (!ultimoLayout) return;
  const { vista, posiciones } = ultimoLayout;
  grupos.forEach(({ punto, pista, grupo, media }, i) => {
    const pieza = seguirPunto(punto, pista, numero);
    grupo.style.setProperty('--opacidad-punto', !punto.sinRecorte && pieza.z > media ? .55 : 1);
    const actual = puntoEn(pieza, vista);
    const dx = actual.x - posiciones[i].x + puntero.x;
    const dy = actual.y - posiciones[i].y + puntero.y;
    const transform = 'translate(' + dx + 'px,' + dy + 'px)';
    if (grupo.style.transform !== transform) grupo.style.transform = transform;
  });
}

function vistaDeEscena() {
  const { w, h, ancha } = vistaEscenario;
  if (ancha) {
    const punto = escena?.puntos?.[0];
    return encuadreHorizontal(w, h, toma.ancha, punto && puntoParaToma(punto, true));
  }
  const puntos = escena?.puntos?.map(p => puntoParaToma(p, ancha));
  const limites = vistaBaja() ? { arriba: cabecera.offsetHeight + 20, abajo: h - mapa.offsetHeight - 20 } : undefined;
  return encuadreEscena(w, h, puntos, escena?.foco, ancha ? toma.ancha : toma, limites, true);
}

function vistaBaja() {
  return marco.clientWidth > marco.clientHeight && marco.clientHeight < 480;
}

function posicionarPuntos(numero = cuadroManual ?? Math.round(cuadro)) {
  if (puntos.hidden || !escena?.puntos) return;
  const ancho = marco.clientWidth;
  const alto = marco.clientHeight;
  const marcoFoto = vistaDeEscena();
  const escala = vistaEscenario.ancha || escena.id === 'bolsas' ? 1 : 1.04;
  const margen = (escala - 1) / 2;
  const vista = { x: vistaEscenario.x + marcoFoto.x * escala - vistaEscenario.w * margen,
    y: marcoFoto.y * escala - alto * margen, w: marcoFoto.w * escala, h: marcoFoto.h * escala };
  const posiciones = grupos.map(({ punto, pista, grupo, media }) => {
    const pieza = seguirPunto(punto, pista, numero);
    grupo.style.setProperty('--opacidad-punto', !punto.sinRecorte && pieza.z > media ? .55 : 1);
    const posicion = puntoEn(pieza, vista);
    const preferida = puntoEn({ x: punto.ex, y: punto.ey }, vista);
    return { ...posicion, ex: preferida.x, ey: preferida.y };
  });
  const controles = [...puntos.querySelectorAll('button')];
  const tamanos = controles.map(b => ({ w: b.offsetWidth, h: b.offsetHeight }));
  const seccion = secciones.get(escena.id);
  const llamada = seccion.querySelector('.llamada-catalogo');
  const contenido = llamada ?? seccion.querySelector('.control, .texto-parada, .bolsas, .club');
  const tituloArriba = vistaBaja() && contenido?.classList.contains('texto-parada');
  const alturaTexto = escena.id === 'bolsas' && vistaEscenario.ancha ? 0 : contenido?.offsetHeight ?? 0;
  const limites = { izquierda: 10, derecha: ancho - 10,
    arriba: cabecera.offsetHeight + 9 + (tituloArriba ? alturaTexto : 0),
    abajo: alto - mapa.offsetHeight - (escena.id === 'bolsas' && vistaEscenario.ancha ? 5 : 12) -
      (tituloArriba ? 0 : alturaTexto) };
  if (llamada) limites.abajo = llamada.getBoundingClientRect().top - marco.getBoundingClientRect().top - 12;
  if (escena.id === 'bolsas' && contenido && !vistaEscenario.ancha && !vistaEscenario.horizontal) {
    limites.abajo = contenido.getBoundingClientRect().top - marco.getBoundingClientRect().top - 8;
  }
  const ubicar = escena.etiquetasEnFilas ? ubicarEtiquetasEnFilas : ubicarEtiquetas;
  const etiquetas = ubicar(posiciones, tamanos, limites) ??
    (llamada ? ubicarEtiquetasEnFilas(posiciones, tamanos, limites) :
      ubicar(posiciones, tamanos, { ...limites, abajo: alto - mapa.offsetHeight - 5 }));
  puntos.classList.toggle('lista-puntos', !etiquetas);
  if (!etiquetas) return;
  ultimoLayout = { numero, vista, posiciones };
  posiciones.forEach(({ x, y }, i) => {
    const { x: bx, y: by, w, h } = etiquetas[i];
    const finX = Math.max(bx, Math.min(x, bx + w));
    const finY = Math.max(by, Math.min(y, by + h));
    const [circulo, linea, control] = grupos[i].grupo.children;
    circulo.style.left = linea.style.left = x + 'px';
    circulo.style.top = linea.style.top = y + 'px';
    circulo.style.visibility = x < 8 || x > ancho - 8 || y < cabecera.offsetHeight + 5 || y > alto - mapa.offsetHeight - 8 ? 'hidden' : '';
    linea.style.visibility = circulo.style.visibility;
    linea.style.width = Math.hypot(finX - x, finY - y) + 'px';
    linea.style.transform = 'rotate(' + Math.atan2(finY - y, finX - x) + 'rad)';
    control.style.left = bx + 'px';
    control.style.top = by + 'px';
  });
}

function acercar(punto) {
  const { w: ancho, h: alto } = vistaEscenario;
  const { x, y } = puntoEn(punto, vistaDeEscena());
  const zoom = 1.7;
  const dx = Math.min(0, Math.max(ancho * (1 - zoom), ancho / 2 - x * zoom));
  const dy = Math.min(0, Math.max(alto * (1 - zoom), alto * .43 - y * zoom));
  lienzo.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + zoom + ')';
}

function abrirDetalle(punto, control) {
  tienda.revisarRetiro();
  trayecto = undefined;
  clearTimeout(esperaPaso);
  let soloPanel = abierto?.soloPanel ?? false;
  if (abierto) cerrarDetalle(false, false);
  if (!history.state?.panelPanem) {
    soloPanel = true;
    const estado = { ...history.state, panelPanem: true, reservaPanem: true };
    if (history.state?.reservaPanem) history.replaceState(estado, '');
    else history.pushState(estado, '');
  }
  abierto = { soloPanel, punto, control, cuadro: ultimoCuadroPintado, scroll: scrollY };
  detalle.classList.toggle('detalle-compra', Boolean(punto.compra));
  detalle.classList.toggle('detalle-caja', Boolean(punto.caja));
  detalle.dataset.lado = escena?.lado ?? 'derecha';
  detalle.hidden = false;
  puntos.inert = true;
  cabecera.inert = !punto.compra;
  for (const elemento of cabeceraSecundaria) elemento.inert = !punto.compra;
  mapa.inert = verViaje.inert = true;
  tarjeta.setAttribute('aria-modal', String(!punto.compra));
  for (const seccion of secciones.values()) seccion.inert = true;
  puntos.classList.add('detalle-abierto');
  puntos.classList.toggle('detalle-producto', Boolean(punto.producto));
  control.closest('.grupo-punto')?.classList.add('seleccionado');
  const acciones = tarjeta.querySelector('.enlaces-detalle');
  acciones.replaceChildren();
  for (const { texto, url } of punto.enlaces ?? []) {
    const enlace = document.createElement('a');
    enlace.className = 'accion';
    enlace.href = url;
    enlace.textContent = texto;
    acciones.append(enlace);
  }
  const ir = botonDeDestino(punto);
  if (ir) acciones.append(ir);
  acciones.hidden = !acciones.childElementCount;
  buscar('#titulo-detalle').textContent = punto.nombre;
  const descripcion = tarjeta.querySelector('p');
  descripcion.textContent = punto.texto ?? '';
  descripcion.hidden = !punto.texto;
  const contenido = buscar('#detalle-tienda');
  if (punto.caja) {
    const origen = caja.parentElement;
    restaurarCaja = () => origen.append(caja);
    contenido.classList.remove('catalogo-interactivo');
    contenido.replaceChildren(caja);
    contenido.hidden = false;
    agregar.hidden = true;
    tarjeta.setAttribute('aria-labelledby', 'titulo-caja');
    buscar('#titulo-detalle').hidden = true;
  } else if (punto.formulario) {
    contenido.replaceChildren(punto.formulario);
    contenido.hidden = false;
    punto.formulario.hidden = false;
    agregar.hidden = true;
  } else agregar.hidden = !tienda.ficha(punto, contenido);
  if (punto.producto && enMarcha && !vistaEscenario.ancha) {
    lienzo.classList.add('acercando');
    acercar(punto);
  }
  tarjeta.scrollTop = 0;
  cerrar.focus({ preventScroll: true });
  solicitar();
}

function cerrarDetalle(volver = true, retroceder = true) {
  if (!abierto) return;
  const { control, punto } = abierto;
  abierto = undefined;
  if (retroceder && history.state?.panelPanem) {
    history.replaceState({ ...history.state, panelPanem: false }, '');
  }
  restaurarCaja?.();
  restaurarCaja = undefined;
  buscar('#titulo-detalle').hidden = false;
  tarjeta.setAttribute('aria-labelledby', 'titulo-detalle');
  detalle.hidden = true;
  puntos.inert = false;
  cabecera.inert = mapa.inert = verViaje.inert = false;
  for (const elemento of cabeceraSecundaria) elemento.inert = false;
  for (const seccion of secciones.values()) seccion.inert = false;
  puntos.classList.remove('detalle-abierto', 'detalle-producto');
  control.closest('.grupo-punto')?.classList.remove('seleccionado');
  profundidad();
  if (lienzo.classList.contains('acercando')) {
    const quitarTransicion = () => {
      if (!abierto?.punto.producto) lienzo.classList.remove('acercando');
    };
    const transicion = lienzo.getAnimations().find(a => a.transitionProperty === 'transform');
    if (transicion) transicion.finished.then(quitarTransicion, quitarTransicion);
    else quitarTransicion();
  }
  if (volver && control.isConnected) {
    (control.closest('[hidden]') ? menuBoton : control).focus({ preventScroll: true });
  }
  programarLlegada();
  solicitar();
}

function volar(punto, alLlegar) {
  const anterior = vuelo;
  anterior?.cancel();
  const recorte = document.createElement('canvas');
  recorte.className = 'recorte';
  recorte.setAttribute('aria-hidden', 'true');
  recorte.width = recorte.height = 96;
  if (!vistaPintada) return alLlegar();
  const pos = puntoEn(punto, vistaCanvas);
  const lado = lienzo.width * .23;
  recorte.getContext('2d').drawImage(lienzo, pos.x - lado / 2, pos.y - lado / 2, lado, lado, 0, 0, 96, 96);
  const foto = lienzo.getBoundingClientRect();
  const marcoRect = marco.getBoundingClientRect();
  const bolsaRect = bolsaBoton.getBoundingClientRect();
  const inicioX = foto.left - marcoRect.left + pos.x * foto.width / lienzo.width - 39;
  const inicioY = foto.top - marcoRect.top + pos.y * foto.height / lienzo.height - 39;
  const dx = bolsaRect.left - marcoRect.left + bolsaRect.width / 2 - 39 - inicioX;
  const dy = bolsaRect.top - marcoRect.top + bolsaRect.height / 2 - 39 - inicioY;
  recorte.style.left = inicioX + 'px';
  recorte.style.top = inicioY + 'px';
  marco.append(recorte);
  const curva = Math.min(96, marco.clientWidth * .23);
  const pasos = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    return { transform: 'translate(' + (dx * t - curva * 4 * t * (1 - t)) + 'px,' +
      (dy * t - 35 * 4 * t * (1 - t)) + 'px) scale(' + (1 - .8 * t) + ')' };
  });
  vuelo = recorte.animate(pasos, { duration: 530, easing: 'ease-in-out' });
  vuelo.finished.then(() => {
    recorte.remove();
    alLlegar(recorte.toDataURL());
    bolsaBoton.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)' },
      { transform: 'scale(.91)' }, { transform: 'scale(1)' }], { duration: 300 });
  }, () => {
    recorte.remove();
    alLlegar(recorte.toDataURL());
  });
}

cerrar.addEventListener('click', () => cerrarDetalle());
detalle.querySelector('.fondo-detalle').addEventListener('click', evento => {
  cerrarDetalle();
  // Un toque sobre el menú que quedó detrás del velo también elige esa sección.
  document.elementFromPoint(evento.clientX, evento.clientY)?.closest('#menu-compra button, #marco > header button')?.click();
});
agregar.addEventListener('click', () => {
  tienda.revisarRetiro();
  if (!abierto || agregar.disabled || agregar.getAttribute('aria-disabled') === 'true') return;
  const seleccion = abierto;
  if (!enMarcha) {
    tienda.cambiar(seleccion.punto.nombre, 1);
    cerrarDetalle();
    return;
  }
  agregar.disabled = true;
  volar(seleccion.punto, miniatura => {
    agregar.disabled = false;
    tienda.cambiar(seleccion.punto.nombre, 1, miniatura);
    if (abierto === seleccion) cerrarDetalle();
  });
});
irCatalogo.addEventListener('click', evento => {
  evento.preventDefault();
  abrirPedidoDirecto(irCatalogo);
});
for (const enlace of document.querySelectorAll('header a, .entrada a')) {
  enlace.addEventListener('click', evento => {
    const destino = paradas.find(p => '#' + p.id === enlace.hash);
    if (!destino) return;
    const rapido = menu.contains(enlace);
    if (rapido) mostrarMenu(false, !menuAncho.matches);
    if (!enMarcha) {
      if (rapido) marcarMenu(destino.id);
      return;
    }
    evento.preventDefault();
    if (rapido) {
      saltarA(destino);
      if (destino.id === 'patio') {
        const [direccion, horario] = destino.puntos;
        abrirDetalle({ nombre: enlace.textContent, texto: direccion.texto + '\n' + horario.texto,
          enlaces: [...direccion.enlaces, ...horario.enlaces] }, menuAncho.matches ? enlace : menuBoton);
      } else if (destino === paradaClub) enfocarParada(destino);
    }
    else irA(destino);
  });
}

function interrumpir() {
  if (trayecto?.iman) programarLlegada();
  trayecto = undefined;
  if (!demostracion) return;
  clearTimeout(espera);
  demostracion = undefined;
  verViaje.textContent = 'Ver el viaje';
  solicitar();
}

function programarLlegada() {
  clearTimeout(esperaPaso);
  esperaPaso = setTimeout(terminarGiro, 80);
}

// Nadie queda detenido en un giro borroso: al soltar, la cámara lo completa hacia donde iba.
function terminarGiro() {
  if (!enMarcha || trayecto || demostracion || document.hidden || abierto || dedos || arrastre) return;
  const actual = cuadroEn(scrollY / distancia());
  const llegada = cuadroDeLlegada(actual, sentidoScroll);
  if (llegada === undefined) return;
  const fin = Math.round(avanceDe(llegada) * distancia());
  if (Math.abs(fin - scrollY) < 2) return;
  if (calma.matches) {
    scrollDeAjuste = fin;
    scrollTo({ top: fin, behavior: 'instant' });
  } else {
    trayecto = { inicio: scrollY, fin, iman: true,
      duracion: Math.max(260, Math.min(600, 220 + 14 * Math.abs(llegada - actual))) };
  }
  solicitar();
}

// Un gesto, una sección: con el dedo, la rueda o el teclado se llega a la parada vecina y ahí se detiene.
// Las paradas están a menos de una pantalla entre sí; con la inercia del navegador se pasaban varias de largo.
let gesto;
let rueda = { tiempo: -Infinity, delta: 0, suma: 0 };

function paradaVecina(direccion, desde = scrollY) {
  const tope = parada => avanceDe(parada.cuadro) * distancia();
  return direccion > 0 ? paradas.find(p => tope(p) > desde + 3) : paradas.findLast(p => tope(p) < desde - 3);
}

function pasarA(fin) {
  const cuadros = Math.abs(cuadroEn(fin / distancia()) - cuadroEn(scrollY / distancia()));
  clearTimeout(esperaPaso);
  cuadroManual = undefined;
  // Si el dedo ya dejó la imagen en la sección no hay viaje que hacer: el gesto siguiente debe contar.
  if (calma.matches || Math.abs(fin - scrollY) < 2) {
    scrollTo({ top: fin, behavior: 'instant' });
    scrollDeAjuste = scrollY;
  } else trayecto = { inicio: scrollY, fin, paso: true, duracion: Math.min(1300, 300 + 24 * cuadros) };
  solicitar();
}

function pasarSeccion(direccion, desde) {
  const parada = paradaVecina(direccion, desde);
  if (parada) pasarA(Math.round(avanceDe(parada.cuadro) * distancia()));
  return Boolean(parada);
}

function recorridoLibre() {
  return enMarcha && !abierto && !document.querySelector('dialog[open]');
}

// Las listas con desplazamiento propio se mueven solas mientras les quede contenido.
function mueveOtraCosa(elemento, direccion) {
  for (let e = elemento; e && e !== marco; e = e.parentElement) {
    if (e.scrollHeight <= e.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(e).overflowY)) continue;
    if (direccion > 0 ? e.scrollTop + e.clientHeight < e.scrollHeight - 1 : e.scrollTop > 0) return true;
  }
  return false;
}

function moverGesto(evento) {
  if (!gesto) return;
  if (evento.touches.length !== 1) {
    if (!gesto.vertical) gesto = undefined;
    return;
  }
  const { clientX, clientY } = evento.touches[0];
  const dy = gesto.y - clientY;
  if (!gesto.vertical) {
    if (!dy && clientX === gesto.x) return;
    if (Math.abs(clientX - gesto.x) > Math.abs(dy) || mueveOtraCosa(evento.target, dy)) {
      gesto = undefined;
      return;
    }
    gesto.vertical = true;
  }
  if (evento.cancelable) evento.preventDefault();
  gesto.dy = dy;
  if (gesto.enVuelo) return;
  const vecina = paradaVecina(dy, gesto.scroll);
  if (!vecina) return;
  const tope = Math.round(avanceDe(vecina.cuadro) * distancia());
  scrollTo({ top: dy > 0 ? Math.min(tope, gesto.scroll + dy) : Math.max(tope, gesto.scroll + dy), behavior: 'instant' });
}

function soltarGesto() {
  const { vertical, enVuelo, dy, scroll } = gesto;
  gesto = undefined;
  if (!vertical || enVuelo || !recorridoLibre()) return;
  if (Math.abs(dy) < 24) pasarA(scroll);
  else pasarSeccion(dy, scroll);
}

function contarDedos(evento) {
  dedos = evento.touches.length;
  if (dedos) return;
  if (gesto) soltarGesto();
  programarLlegada();
}

// Declara en el marco que el gesto puede cancelarse; quien lo mueve es el elemento tocado.
marco.addEventListener('touchmove', () => {}, { passive: false });
marco.addEventListener('wheel', evento => {
  const { deltaY, deltaMode, timeStamp } = evento;
  if (evento.ctrlKey || !recorridoLibre() || Math.abs(evento.deltaX) >= Math.abs(deltaY) ||
      mueveOtraCosa(evento.target, deltaY)) return;
  evento.preventDefault();
  const delta = deltaY * (deltaMode ? 40 : 1);
  // La inercia del panel táctil va decreciendo: no cuenta como un gesto nuevo.
  const nuevo = timeStamp - rueda.tiempo > 250 || delta * rueda.delta < 0 ||
    Math.abs(delta) >= 50 && Math.abs(delta) >= Math.abs(rueda.delta);
  rueda = { tiempo: timeStamp, delta, suma: nuevo ? delta : rueda.suma + (rueda.suma ? delta : 0) };
  if (trayecto?.paso) rueda.suma = 0;
  else if (Math.abs(rueda.suma) >= 20) {
    rueda.suma = 0;
    pasarSeccion(delta);
  }
}, { passive: false });

// La etiqueta tocada puede salir de la página a mitad del gesto: su fin solo le llega a ella.
addEventListener('touchstart', evento => {
  contarDedos(evento);
  if (dedos > 1) {
    if (!gesto?.vertical) gesto = undefined;
  } else if (recorridoLibre() && marco.contains(evento.target) && !evento.target.closest('input:not([type="range"]), textarea, select')) {
    const { clientX: x, clientY: y } = evento.touches[0];
    // Si la sección anterior ya casi llegó, el gesto parte desde ella en vez de perderse.
    if (trayecto?.paso && performance.now() - trayecto.desde > trayecto.duracion * .7) {
      scrollTo({ top: trayecto.fin, behavior: 'instant' });
      scrollDeAjuste = scrollY;
      trayecto = undefined;
      solicitar();
    }
    gesto = { x, y, dy: 0, scroll: scrollY, enVuelo: Boolean(trayecto?.paso) };
    evento.target.addEventListener('touchmove', moverGesto, { passive: false });
  } else gesto = undefined;
  for (const tipo of ['touchend', 'touchcancel']) evento.target.addEventListener(tipo, contarDedos, { passive: true });
}, { passive: true });
for (const tipo of ['touchend', 'touchcancel']) addEventListener(tipo, contarDedos, { passive: true });

function esperarParada() {
  if (!demostracion) return;
  const parada = paradas[demostracion.indice];
  if (parada.tipo === 'control') {
    demostracion.control = { parada };
    solicitar();
  } else programarSiguiente();
}

function programarSiguiente() {
  espera = setTimeout(() => {
    const siguiente = paradas[++demostracion.indice];
    if (siguiente) irA(siguiente);
    else interrumpir();
  }, 2200);
}

verViaje.addEventListener('click', () => {
  if (!menuAncho.matches) mostrarMenu(false, true);
  if (demostracion) {
    interrumpir();
    return;
  }
  demostracion = { indice: 0 };
  verViaje.textContent = 'Pausar';
  irA(portada ?? paradas[0]);
});

addEventListener('wheel', () => { if (!trayecto?.paso) interrumpir(); }, { passive: true });
addEventListener('pointerdown', evento => {
  if (!trayecto?.paso && !verViaje.contains(evento.target) && !menuBoton.contains(evento.target)) interrumpir();
});
addEventListener('keydown', evento => {
  if (evento.defaultPrevented || buscar('#salida-pedido').open) return;
  if (evento.key === 'Escape' && abierto) cerrarDetalle();
  if (abierto && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(evento.key) &&
      !tarjeta.contains(evento.target) && !menuPrincipal.contains(evento.target)) evento.preventDefault();
  if (evento.key === 'Tab' && abierto && menu.hidden) retenerTab(evento, tarjeta);
  if (demostracion && !(evento.target === verViaje && ['Enter', ' '].includes(evento.key))) interrumpir();
  if (!['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(evento.key)) return;
  if (evento.target.closest('input, button, a, summary')) return;
  const paso = { ArrowDown: 1, PageDown: 1, ' ': evento.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[evento.key];
  if (paso && recorridoLibre() && !evento.ctrlKey && !evento.metaKey && !evento.altKey) {
    evento.preventDefault();
    if (!trayecto?.paso) pasarSeccion(paso);
    return;
  }
  interrumpir();
});
let distanciaAnterior;
let avanceAnterior = 0;
let scrollDeAjuste;
let esperaPaso;
addEventListener('scroll', () => {
  if (!enMarcha && !abierto) {
    const actual = paradas.findLast(parada => secciones.get(parada.id).getBoundingClientRect().top <= innerHeight / 2);
    marcarCompra(actual, scrollY / distancia());
  }
  if (enMarcha && distancia() !== distanciaAnterior) return;
  const ajuste = scrollY === scrollDeAjuste;
  scrollDeAjuste = undefined;
  if (enMarcha && abierto) {
    if (scrollY !== abierto.scroll) scrollTo(0, abierto.scroll);
    return;
  }
  if (!trayecto && !ajuste) cuadroManual = undefined;
  if (scrollY !== scrollPrevio && !ajuste) sentidoScroll = Math.sign(scrollY - scrollPrevio);
  scrollPrevio = scrollY;
  if (enMarcha && !trayecto) programarLlegada();
  solicitar();
}, { passive: true });
lienzo.addEventListener('pointerdown', evento => {
  if (!escena?.arrastre || !evento.isPrimary || evento.button !== 0 || abierto) return;
  arrastre = { id: evento.pointerId, x: evento.clientX, y: evento.clientY,
    cuadro: cuadroManual ?? Math.round(cuadro), parada: escena, activo: false };
  lienzo.setPointerCapture(evento.pointerId);
});
lienzo.addEventListener('pointermove', evento => {
  if (arrastre?.id !== evento.pointerId) return;
  const dx = evento.clientX - arrastre.x;
  const dy = evento.clientY - arrastre.y;
  if (!arrastre.activo) {
    if (Math.abs(dy) >= 8 && Math.abs(dy) >= Math.abs(dx)) {
      arrastre = undefined;
      return;
    }
    if (Math.abs(dx) < 8) return;
    arrastre.activo = true;
  }
  const { parada } = arrastre;
  fijarCuadro(controles.get(parada), cuadroPorArrastre(parada, arrastre.cuadro, dx, vistaEscenario.w));
});
for (const tipo of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  lienzo.addEventListener(tipo, evento => {
    if (arrastre?.id === evento.pointerId) arrastre = undefined;
  });
}
new ResizeObserver(() => {
  const nuevaDistancia = distancia();
  if (enMarcha && distanciaAnterior && nuevaDistancia !== distanciaAnterior) {
    const factor = nuevaDistancia / distanciaAnterior;
    const destino = Math.round(avanceAnterior * nuevaDistancia);
    if (trayecto) {
      trayecto.inicio *= factor;
      trayecto.fin *= factor;
    }
    if (destino !== scrollY) {
      scrollDeAjuste = destino;
      scrollTo(0, destino);
    }
  }
  distanciaAnterior = nuevaDistancia;
  programarLlegada();
  actualizarEscenario();
  solicitar();
}).observe(marco);

function actualizarEscenario(nuevosCuadros = cuadros) {
  const ancha = nuevosCuadros === cuadrosAnchos && Boolean(cuadrosAnchos);
  vistaEscenario = escenario(marco.clientWidth, marco.clientHeight, ancha && toma.ancha);
  if (nuevosCuadros !== cuadros) {
    cuadros?.pausar();
    cuadros = nuevosCuadros;
    if (cargaTerminada) cuadros.bajarTodo();
    puntero = { x: 0, y: 0 };
    const indice = abierto ? grupos.findIndex(({ grupo }) => grupo.contains(abierto.control)) : -1;
    crearPuntos(escena);
    if (indice >= 0) {
      const { grupo, punto, pista } = grupos[indice];
      abierto.control = grupo.querySelector('.punto');
      abierto.punto = seguirPunto(punto, pista, abierto.cuadro);
      grupo.classList.add('seleccionado');
    }
  }
  marco.classList.toggle('toma-ancha', vistaEscenario.ancha);
  marco.style.setProperty('--escena-x', vistaEscenario.x + 'px');
  marco.style.setProperty('--escena-ancho', vistaEscenario.w + 'px');
  vistaPintada = undefined;

  const compacto = enMarcha && !menuAncho.matches;
  const columnas = enMarcha ? paradasMapa.length : columnasMapa(paradasMapa.length, marco.clientWidth - 10);
  mapa.classList.toggle('mapa-compacto', compacto);
  mapa.style.setProperty('--columnas', columnas);
  mapa.classList.toggle('mapa-envuelto', columnas < paradasMapa.length);
  marco.style.setProperty('--filas-mapa', Math.ceil(paradasMapa.length / columnas));
  ultimoLayout = undefined;
  if (abierto?.punto.producto && !ancha) acercar(abierto.punto);
  else lienzo.style.transform = '';
}
document.fonts.ready.then(() => {
  ultimoLayout = undefined;
  solicitar();
});
marco.addEventListener('pointermove', evento => {
  if (!enMarcha || vistaEscenario.ancha || evento.pointerType !== 'mouse' || escena?.etiquetasEnFilas || arrastre) return;
  const rect = marco.getBoundingClientRect();
  puntero = {
    x: Math.max(-8, Math.min(8, ((evento.clientX - rect.left) / rect.width - .5) * 16)),
    y: Math.max(-8, Math.min(8, ((evento.clientY - rect.top) / rect.height - .5) * 16)),
  };
  solicitar();
});
marco.addEventListener('pointerleave', () => {
  puntero = { x: 0, y: 0 };
  solicitar();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    interrumpir();
    cancelAnimationFrame(animacion);
    animacion = 0;
  } else solicitar();
});

function adaptar() {
  const siguiente = Boolean(contexto && window.createImageBitmap);
  const visible = escena;
  if (siguiente !== enMarcha) {
    cerrarDetalle(false);
    interrumpir();
    vuelo?.cancel();
  }
  enMarcha = siguiente;
  if (!enMarcha) {
    finalizarCarga();
    for (const foto of marco.querySelectorAll('.foto[data-src]:not([src])')) foto.src = foto.dataset.src;
    entradaInicial = false;
    marco.classList.remove('animar-entrada');
  }
  if (!enMarcha && portada) {
    const entrada = secciones.get(portada.id).querySelector('.entrada');
    entrada.style.opacity = '';
    entrada.inert = false;
  }
  viaje.classList.toggle('en-marcha', enMarcha);
  if (!enMarcha) interrumpir();
  distanciaAnterior = enMarcha ? distancia() : undefined;
  verViaje.hidden = !enMarcha;
  for (const control of controles.values()) control.hidden = !enMarcha;
  for (const ayudaArrastre of marco.querySelectorAll('.ayuda-arrastre')) ayudaArrastre.hidden = !enMarcha;
  mapa.replaceChildren(...(enMarcha ? botonesMapa : enlacesMapa));
  escena = null;
  paradaMapa = null;
  for (const seccion of secciones.values()) seccion.hidden = enMarcha;
  puntos.hidden = true;
  if (enMarcha) {
    if (visible) scrollTo(0, avanceDe(visible.cuadro) * distancia());
    avanceAnterior = scrollY / distanciaAnterior;
    cuadroVisual = cuadroEn(avanceAnterior);
    solicitar();
  } else {
    if (visible) secciones.get(visible.id).scrollIntoView();
  }
}

for (const parada of paradas.filter(p => p.puntos?.some(punto => punto.producto))) {
  const seccion = secciones.get(parada.id);
  if (parada.id === 'bolsas') continue;
  const lista = seccion.querySelector('.catalogo') ?? document.createElement('ul');
  if (!lista.isConnected) {
    lista.className = 'catalogo contenido estatico';
    seccion.append(lista);
  }
  lista.replaceChildren(...parada.puntos.filter(punto => punto.producto).map(punto => {
    const item = document.createElement('li');
    const control = boton(punto.nombre);
    control.addEventListener('click', () => abrirDetalle(punto, control));
    item.append(control);
    return item;
  }));
}
buscar('#direccion').textContent = datos.direccion;
buscar('#horario').textContent = datos.horario;
const notaGoogle = buscar('#nota-google');
if (notaGoogle && datos.google) {
  notaGoogle.textContent = new Intl.NumberFormat('es-CL').format(datos.google.nota) +
    ' · ' + datos.google.opiniones + ' opiniones en Google';
}
for (const enlace of marco.querySelectorAll('a.google')) {
  if (datos.google?.enlace) enlace.href = datos.google.enlace;
}
const instagram = buscar('#instagram');
if (instagram && datos.instagramUrl) {
  instagram.href = datos.instagramUrl;
  instagram.textContent = datos.instagram;
}
for (const enlace of marco.querySelectorAll('a[aria-disabled="true"]')) {
  enlace.addEventListener('click', evento => evento.preventDefault());
}
const tienda = iniciarTienda({
  verBolsa() {
    viajarCompra(opcionBolsa, abierto?.control ?? controlesCompra.get(opcionBolsa));
  },
  alPagar() {
    elegirSeccion(paradaPedido, { conservarPanel: true, registrar: false });
  },
  elegirGrupo(grupo) {
    const id = grupo === 'Bolsas sorpresa' ? 'bolsas' : grupo === 'Ofertas' ? 'pan' : undefined;
    const opcion = menuCompra.find(o => id ? o.parada.id === id : o.grupo === grupo);
    if (opcion && opcion.parada !== seccionActual) elegirSeccion(opcion.parada, { conservarPanel: true });
  },
  irClub: () => {
    elegirSeccion(paradaClub);
    if (!enMarcha) tienda.entrarClub();
  },
  abrirFicha: abrirDetalle,
});
const seccionesDirectas = ['Pan', 'Fiambrería', 'Dulces y empanadas', 'Pastelería', 'Verduras', 'Bebidas'];
if (!basica) seccionesDirectas.push('Bolsas sorpresa');
function abrirPedidoDirecto(control) {
  interrumpir();
  cerrarDetalle(false, false);
  abrirDetalle({ nombre: 'Pedir directo', catalogo: true, compra: true, secciones: seccionesDirectas, recomendacion: control.id === 'arma-tu-once',
    grupoInicial: seccionActual?.id === 'bolsas' ? 'Bolsas sorpresa' :
      menuCompra.find(o => o.parada === seccionActual)?.grupo }, control);
}
for (const control of [buscar('#pedir-directo'), buscar('#pedir-directo-barra'), buscar('#arma-tu-once')]) {
  control.hidden = false;
  control.addEventListener('click', () => abrirPedidoDirecto(control));
}
const pedirDirectoMenu = buscar('#pedir-directo-menu');
pedirDirectoMenu.hidden = false;
pedirDirectoMenu.addEventListener('click', () => {
  mostrarMenu(false, true);
  abrirPedidoDirecto(menuBoton);
});
const observarBarra = new ResizeObserver(() => {
  marco.style.setProperty('--alto-barra', menuPrincipal.offsetHeight + 'px');
  ultimoLayout = undefined;
  solicitar();
});
observarBarra.observe(menuPrincipal);
const viewport = window.visualViewport;
function ajustarTeclado() {
  const campo = document.activeElement?.matches('input:not([type="range"], [type="checkbox"]), textarea');
  const reduccion = viewport ? innerHeight - viewport.height : 0;
  const abierto = Boolean(campo && reduccion > 120 && viewport.scale === 1);
  marco.classList.toggle('con-teclado', abierto);
  marco.style.setProperty('--teclado', (abierto ? reduccion : 0) + 'px');
}
viewport?.addEventListener('resize', ajustarTeclado);
document.addEventListener('focusin', ajustarTeclado);
document.addEventListener('focusout', () => requestAnimationFrame(ajustarTeclado));
calma.addEventListener('change', adaptar);
adaptar();
fotoInicial.fetchPriority = 'low';
prepararFotoInicial();
