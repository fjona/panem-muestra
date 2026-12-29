import { paradas, toma } from './paradas.js';
import { prepararPedido } from './pedido.js';

const limitar = (n, min, max) => Math.max(min, Math.min(max, n));
const fundido = 5;

export function crearRecorrido(paradas, ultimo) {
function paradaActiva(cuadro) {
  return paradas.find(({ desde, hasta }) => desde <= cuadro && cuadro <= hasta);
}

const mapa = paradas.filter(p => p.enMapa !== false);

function paradaDelMapa(cuadro) {
  const activa = paradaActiva(Math.round(cuadro));
  if (activa?.enMapa === false) return mapa.findLast(p => p.cuadro < activa.cuadro) ?? mapa[0];
  if (activa) return activa;
  return mapa.reduce((actual, parada) =>
    Math.abs(parada.cuadro - cuadro) < Math.abs(actual.cuadro - cuadro) ? parada : actual);
}

// Un descanso corto por parada: lo justo para detenerse sin alargar el recorrido.
const distancias = [0, 0];
for (let cuadro = 1; cuadro < ultimo; cuadro++) {
  const parada = paradaActiva(cuadro);
  const descanso = parada && (cuadro < parada.hasta || parada.desde === parada.hasta)
    ? 3 / Math.max(1, parada.hasta - parada.desde) : 0;
  distancias.push(distancias[cuadro] + 1 + descanso);
}
const total = distancias[ultimo];

function avanceDe(cuadro) {
  return distancias[cuadro] / total;
}

function cuadroEn(avance) {
  const distancia = limitar(avance, 0, 1) * total;
  const cuadro = distancias.findLastIndex(d => d <= distancia);
  if (cuadro === ultimo) return ultimo;
  return cuadro + (distancia - distancias[cuadro]) / (distancias[cuadro + 1] - distancias[cuadro]);
}

// Los giros y los fundidos entre escenas no son un lugar donde quedarse: devuelve el cuadro
// donde debe terminar la cámara si se suelta ahí, o undefined si ya está en una parada.
function cuadroDeLlegada(cuadro, sentido = 1) {
  for (let i = 1; i < paradas.length; i++) {
    const a = paradas[i - 1];
    const b = paradas[i];
    const margen = b.desde - a.hasta > 1 ? 0 : fundido;
    const desde = margen ? Math.min(a.hasta, Math.max(a.hasta - margen, a.cuadro + 2)) : a.hasta;
    const hasta = margen ? Math.min(b.desde + margen, b.cuadro) : b.desde;
    if (cuadro <= desde + .3 || cuadro >= hasta - .3) continue;
    const recorrido = (cuadro - desde) / (hasta - desde);
    const avanzar = sentido < 0 ? recorrido > (margen ? 1 : .85) : recorrido >= (margen ? 0 : .15);
    const borde = avanzar ? Math.min(hasta, b.hasta) : Math.max(desde, a.desde);
    const nitido = avanzar ? Math.max(borde, b.cuadro) : Math.min(borde, a.cuadro);
    // La foto nítida solo si está al lado; si no, basta con salir del giro sin devolver a la persona.
    return Math.abs(nitido - borde) <= 12 ? nitido : borde;
  }
}

  return { paradaActiva, paradaDelMapa, avanceDe, cuadroEn, cuadroDeLlegada };
}

export const { paradaActiva, paradaDelMapa, avanceDe, cuadroEn, cuadroDeLlegada } = crearRecorrido(paradas, toma.total);

export function escenario(ancho, alto, tomaAncha) {
  const ancha = Boolean(tomaAncha && ancho > alto);
  const w = ancha ? Math.min(ancho, alto * 2, (tomaAncha.ancho ?? toma.ancha.ancho) * 1.5) : ancho;
  return { ancha, x: (ancho - w) / 2, w, h: alto };
}

export function encuadreHorizontal(ancho, alto, formato, punto = { x: .5, y: .5 }) {
  const cubrir = Math.max(ancho / formato.ancho, alto / formato.alto);
  const escala = Math.min(cubrir, ancho / (.88 * formato.ancho), alto / (.88 * formato.alto), 1.5);
  const w = formato.ancho * escala;
  const h = formato.alto * escala;
  const origen = (ventana, imagen, foco) => {
    const exceso = imagen - ventana;
    if (exceso <= 0) return -exceso / 2;
    const maximo = imagen * .12;
    return -limitar(imagen * foco - ventana / 2, Math.max(0, exceso - maximo), Math.min(exceso, maximo));
  };
  return { x: origen(ancho, w, punto.x), y: origen(alto, h, punto.y), w, h };
}

export function encuadre(ancho, alto, anchoImagen = toma.ancho, altoImagen = toma.alto, foco = .5) {
  const escala = Math.max(ancho / anchoImagen, alto / altoImagen);
  const w = anchoImagen * escala;
  const h = altoImagen * escala;
  return { x: (ancho - w) / 2, y: (alto - h) * foco, w, h };
}

export function encuadreEscena(ancho, alto, puntos = [], foco = .5, formato = toma, limitesY, mantenerCobertura = false) {
  const vista = encuadre(ancho, alto, formato.ancho, formato.alto, foco);
  const xs = puntos.map(p => p.x * vista.w).filter(Number.isFinite);
  if (!xs.length) return vista;
  // Reserva espacio para el círculo, la escala de cámara y el puntero.
  const izquierda = 16 + ancho * .02 - Math.min(...xs);
  const derecha = ancho * 1.02 - 16 - Math.max(...xs);
  if (izquierda <= derecha) vista.x = limitar(limitar(vista.x, izquierda, derecha), ancho - vista.w, 0);
  else if (mantenerCobertura) {
    vista.x = limitar(limitar(vista.x, 16 - xs[0], ancho - 16 - xs[0]), ancho - vista.w, 0);
  }
  if (limitesY && puntos.length) {
    const ys = puntos.map(p => p.y);
    const min = Math.min(...ys);
    const max = Math.max(...ys);
    const { arriba, abajo } = limitesY;
    if (mantenerCobertura) {
      const inicio = arriba - min * vista.h;
      const fin = abajo - max * vista.h;
      const principal = ys[0] * vista.h;
      const y = inicio <= fin ? limitar(vista.y, inicio, fin) : limitar(vista.y, arriba - principal, abajo - principal);
      vista.y = limitar(y, alto - vista.h, 0);
      return vista;
    }
    if ((max - min) * vista.h > abajo - arriba) {
      vista.h = (abajo - arriba) / (max - min);
      vista.w = vista.h * formato.ancho / formato.alto;
      vista.x = (ancho - vista.w) / 2;
    }
    vista.y = limitar(vista.y, arriba - min * vista.h, abajo - max * vista.h);
  }
  return vista;
}

export function puntoEn(punto, marco) {
  return { x: marco.x + marco.w * punto.x, y: marco.y + marco.h * punto.y };
}

function seCruzan(a, b, margen) {
  return a.x < b.x + b.w + margen && a.x + a.w + margen > b.x &&
    a.y < b.y + b.h + margen && a.y + a.h + margen > b.y;
}

export function ubicarEtiquetas(puntos, tamanos, limites) {
  const circulos = puntos.map(({ x, y }) => ({ x: x - 8, y: y - 8, w: 16, h: 16 }));
  const margen = 8;
  const opciones = puntos.map((p, i) => {
    const { w, h } = tamanos[i];
    const minX = limites.izquierda;
    const maxX = limites.derecha - w;
    const minY = limites.arriba;
    const maxY = limites.abajo - h;
    const candidatos = [];
    if (Number.isFinite(p.ex) && Number.isFinite(p.ey)) {
      const x = p.ex - w / 2;
      const y = p.ey - h / 2;
      if (x >= minX && x <= maxX && y >= minY && y <= maxY) candidatos.push({ x, y, w, h });
    }
    for (const dy of [-124, 98, -174, 146, -76, 52, -26]) {
      for (const dx of [-w / 2 - 26, -w / 2 + 26, -w / 2, -w - 18, 18]) {
        candidatos.push({ x: limitar(p.x + dx, minX, maxX), y: limitar(p.y + dy, minY, maxY), w, h });
      }
    }
    for (let y = minY; y <= maxY; y += 8) {
      for (let x = minX; x <= maxX; x += 8) candidatos.push({ x, y, w, h });
    }
    return candidatos.filter(r => maxX >= minX && maxY >= minY &&
      circulos.every(c => !seCruzan(r, c, margen)));
  });
  const colocadas = new Array(puntos.length);
  let intentos = 0;
  function colocar(libres, porEspacio) {
    if (!libres.length) return colocadas.slice();
    if (++intentos > 350) return null;
    const candidatos = porEspacio ? libres.reduce((a, b) => a.opciones.length <= b.opciones.length ? a : b) : libres[0];
    for (const opcion of candidatos.opciones) {
      colocadas[candidatos.i] = opcion;
      const restantes = libres.filter(l => l !== candidatos).map(l => ({
        i: l.i, opciones: l.opciones.filter(r => !seCruzan(r, opcion, margen)),
      }));
      if (restantes.every(l => l.opciones.length)) {
        const resultado = colocar(restantes, porEspacio);
        if (resultado) return resultado;
        if (intentos > 350) break;
      }
    }
    return null;
  }
  const libres = opciones.map((opciones, i) => ({ i, opciones }));
  const resultado = colocar(libres, false);
  if (resultado) return resultado;
  intentos = 0;
  return colocar(libres, true);
}

export function prepararPista(pista = {}) {
  return Object.entries(pista).map(([cuadro, posicion]) => [Number(cuadro), posicion])
    .sort(([a], [b]) => a - b);
}

export function profundidadMedia(pista) {
  const distancias = pista.map(([, posicion]) => posicion[2]).filter(Number.isFinite);
  return distancias.reduce((total, distancia) => total + distancia, 0) / distancias.length;
}

export function seguirPunto(punto, pista, cuadro) {
  if (!pista.length) return punto;
  const indice = pista.findIndex(([n]) => n >= cuadro);
  const [fin, [x, y, z]] = pista[indice < 0 ? pista.length - 1 : indice];
  if (indice <= 0) return { ...punto, x, y, ...(z === undefined ? {} : { z }) };
  const [inicio, [ox, oy, oz]] = pista[indice - 1];
  const t = (cuadro - inicio) / (fin - inicio);
  return { ...punto, x: ox + (x - ox) * t, y: oy + (y - oy) * t,
    ...(z === undefined || oz === undefined ? {} : { z: oz + (z - oz) * t }) };
}

// Conserva el orden vertical y acerca cada etiqueta a su punto sin saltos de fila.
export function ubicarEtiquetasEnFilas(puntos, tamanos, limites) {
  const margen = 8;
  const debajo = puntos.map((p, i) => {
    const { w, h } = tamanos[i];
    const y = p.y + margen + h <= limites.abajo || p.y <= limites.abajo - h + 4
      ? p.y + margen : p.y - margen - h;
    return {
      x: limitar(p.x - w / 2, limites.izquierda, limites.derecha - w),
      y: limitar(y, limites.arriba, limites.abajo - h),
      w, h,
    };
  });
  if (debajo.every((etiqueta, i) =>
    etiqueta.h <= limites.abajo - limites.arriba &&
    debajo.slice(0, i).every(otra => !seCruzan(etiqueta, otra, 2)))) return debajo;

  const altura = tamanos.reduce((total, { h }) => total + h + margen, -margen);
  if (altura > limites.abajo - limites.arriba ||
      tamanos.some(({ w }) => w > limites.derecha - limites.izquierda)) return null;
  let minimo = limites.arriba;
  let restante = altura;
  return puntos.map((p, i) => {
    const { w, h } = tamanos[i];
    const x = limitar(p.x - w / 2, limites.izquierda, limites.derecha - w);
    const y = limitar(p.y - h - 14, minimo, limites.abajo - restante);
    minimo = y + h + margen;
    restante -= h + margen;
    return { x, y, w, h };
  });
}

export function cuadroPorArrastre(parada, inicial, desplazamiento, ancho) {
  return limitar(Math.round(inicial + desplazamiento * (parada.hasta - parada.desde) / ancho),
    parada.desde, parada.hasta);
}

export function suavizarCuadro(actual, objetivo, ms) {
  const siguiente = objetivo + (actual - objetivo) * Math.exp(-Math.max(0, ms) / 70);
  return Math.abs(siguiente - objetivo) < .06 ? objetivo : siguiente;
}

export function columnasMapa(cantidad, ancho) {
  return Math.max(1, Math.min(cantidad, Math.floor(ancho / 49)));
}

export function cambiarBolsa(bolsa, producto, cambio) {
  const siguiente = new Map(bolsa);
  const cantidad = (siguiente.get(producto) ?? 0) + cambio;
  if (cantidad > 0) siguiente.set(producto, cantidad);
  else siguiente.delete(producto);
  return siguiente;
}

export function mensajeDeBolsa(bolsa, nombre, dia, hoy) {
  return prepararPedido({
    nombre, dia, telefono: '',
    productos: [...bolsa].map(([producto, cantidad]) => cantidad + ' × ' + producto),
  }, hoy);
}

export function puntoParaToma(punto, ancha) {
  if (!ancha || !punto.ancha) return punto;
  const { x, y, ex, ey, pista } = punto.ancha;
  return { ...punto, x, y, ex, ey, pista };
}

export function cuadroDeDemostracion(parada, ms) {
  return Math.round(parada.desde + (parada.hasta - parada.desde) * limitar(ms / 3000, 0, 1));
}
