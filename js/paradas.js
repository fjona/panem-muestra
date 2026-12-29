import { datos, basica, verduleria } from './datos.js';
import { crearTramos } from './recorrido.js';
import * as referencia from './tramos.js';

const { tramos, montaje = {} } = referencia;
const recorrido = crearTramos(tramos, basica);
const [ancho, alto] = montaje.medidas?.v ?? [480, 848];

export const toma = { total: recorrido.total, archivo: recorrido.archivo, cortes: recorrido.cortes, ancho, alto,
  ancha: { carpeta: 'h', ancho: montaje.medidas?.h?.[0] ?? 848, alto: montaje.medidas?.h?.[1] ?? 480 } };
export const archivosAlta = new Set(montaje.altas);

const producto = (nombre, x, y, ex, ey, texto) => ({ nombre, x, y, ex, ey, texto, producto: true });
const fresco = (nombre, x, y, ex, ey, etiqueta = nombre) => {
  const ventas = verduleria.find(([, producto]) => producto === nombre)[3];
  const texto = Object.keys(ventas).map(forma => ({ kilo: 'Por kilo.', unidad: 'Por unidad.',
    entera: 'Entera o media.', mediaDocena: 'Media docena, docena o bandeja de 30.' })[forma]).filter(Boolean)[0];
  return { ...producto(nombre, x, y, ex, ey, texto), etiqueta };
};
const secciones = [
  { id: 'puerta', tramo: 'porton', tipo: 'portada', nombre: 'Puerta', llegada: 0, desvanecer: .75 },
  { id: 'patio', tipo: 'puntos', nombre: 'Patio', puntos: [
    { nombre: 'Dónde estamos', x: .37, y: .43, ex: .26, ey: .29, texto: datos.direccion,
      enlaces: [{ texto: 'Cómo llegar', url: datos.google.enlace }] },
    { nombre: 'Horario y contacto', x: .47, y: .375, ex: .69, ey: .20, texto: datos.horario + '\n' + datos.telefono,
      enlaces: [{ texto: datos.instagram, url: datos.instagramUrl }] },
    { nombre: 'Fruta fresca', x: .83, y: .60, ex: .69, ey: .70, ir: 'verduras', textoIr: 'Ver las verduras' },
  ] },
  { id: 'bebidas', tipo: 'puntos', nombre: 'Bebidas', grupo: 'Bebidas', accion: 'Ver bebidas y aguas', puntos: [] },
  { id: 'verduras', tipo: 'puntos', nombre: 'Verduras', grupo: 'Verduras', accion: 'Ver verduras', puntos: [
    fresco('Plátanos', .19, .54, .26, .47),
    { ...fresco('Naranjas', .65, .785, .86, .69), soloAncha: true },
    fresco('Sandía', .32, .72, .22, .82),
    fresco('Melones', .44, .70, .53, .85),
    fresco('Piñas', .64, .74, .56, .79),
    fresco('Tomates', .16, .59, .22, .67),
    { ...fresco('Huevos de color', .256, .404, .38, .29, 'Huevos'), sinRecorte: true },
  ] },
  { id: 'pasillo', tipo: 'puntos', nombre: 'Pasillo', puntos: [
    { ...producto('Galletón red velvet', .25, .61, .24, .73, 'Por unidad.'), etiqueta: 'Galletones' },
    { nombre: 'Mi bolsa', x: .445, y: .46, ex: .25, ey: .39, caja: true },
  ] },
  { id: 'pan', tipo: 'puntos', catalogoPrincipal: true, nombre: 'Vitrina', grupo: 'Pan', accion: 'Ver panes', puntos: [
    producto('Masa madre', .37, .47, .24, .33, 'Corteza crujiente y miga blanda.'),
    producto('Pan amasado', .72, .59, .78, .74, 'Para la once, calientito.'),
    producto('Ciabatta', .645, .43, .24, .83, 'Liviana y crujiente por fuera.'),
  ] },
  { id: 'amasado', tipo: 'puntos', nombre: 'Amasado', puntos: [
    { nombre: 'Quiénes somos', x: .40, y: .44, ex: .26, ey: .24, texto: 'Aquí va la historia que nos cuente Panem.' },
    { nombre: 'Nuestra masa', x: .56, y: .41, ex: .74, ey: .30, texto: 'Harina, agua, sal y levadura, trabajadas a mano.' },
  ] },
  { id: 'horno', tipo: 'control', texto: 'Tú lo doras.', etiqueta: 'Cuánto dorar el pan', nombre: 'Horno',
    llegada: .345, rango: [.345, .69], iluminar: .14,
    final: { texto: '¡Listo!', ir: 'pan', textoIr: 'Ver la vitrina' } },
  { id: 'fiambreria', tipo: 'puntos', nombre: 'Fiambrería', grupo: 'Fiambrería', accion: 'Ver fiambrería', puntos: [
    producto('Jamón', .50, .38, .66, .21, 'Por peso.'),
    producto('Salchichón', .35, .515, .25, .27, 'Por peso.'),
    producto('Queso', .80, .50, .78, .76, 'Por peso.'),
    producto('Mantequilla', .34, .68, .34, .81, 'Por unidad.'),
  ] },
  { id: 'dulces', tipo: 'puntos', nombre: 'Dulces', grupo: 'Dulces y empanadas', accion: 'Ver dulces y empanadas', puntos: [] },
  { id: 'tortas', tipo: 'puntos', nombre: 'Tortas', grupo: 'Pastelería', accion: 'Ver tortas y pasteles', puntos: [
    producto('Torta Amor', .69, .52, .72, .36, 'Por trozo o entera.'),
    producto('Pie de limón', .62, .72, .65, .83, 'Por trozo o entero.'),
  ] },
  { id: 'bolsas', tipo: 'puntos', nombre: 'Bolsas', llegada: .63, etiquetasEnFilas: true, foco: .5,
    puntos: datos.sorpresas.map((bolsa, indice) => {
      const x = [.165, .42, .74][indice];
      const y = [.665, .68, .70][indice];
      return { ...producto(bolsa.nombre, x, y, x, y), sorpresa: true, texto: bolsa.contenido };
    }) },
  { id: 'caja', tipo: 'pedido', nombre: 'Caja', llegada: .63 },
  { id: 'club', tipo: 'club', nombre: 'Club', llegada: .57, foco: .4 },
  { id: 'mesa', tipo: 'cierre', nombre: 'Mesa', lado: 'izquierda' },
];

export function crearParadas(cantidades, corta = false) {
  const recorrido = crearTramos(cantidades, corta);
  return secciones.filter(p => !corta || !['club', 'bolsas'].includes(p.id)).map(p => {
    const tramo = p.tramo ?? p.id;
    const [desde, hasta] = p.rango ?? [0, 1];
    const cuadro = fraccion => recorrido.cuadro(tramo, fraccion);
    return { ...p, cuadro: cuadro(p.llegada ?? .5), desde: cuadro(desde), hasta: cuadro(hasta),
      alta: archivosAlta.has(p.id + '.webp'),
      desvanecerHasta: p.desvanecer === undefined ? undefined : cuadro(p.desvanecer),
      puntos: p.puntos?.map(punto => ({ ...punto, ancha: { ...punto,
        ...montaje.puntosHorizontales?.[p.id]?.[punto.nombre],
        ...(p.id === 'bolsas' ? {
          x: [.295, .44, .70][p.puntos.indexOf(punto)],
          y: [.77, .80, .80][p.puntos.indexOf(punto)],
        } : {}) } })) };
  });
}

export const paradas = crearParadas(tramos, basica);

export const cuadrosDeRespaldo = [...new Set([1, ...paradas.map(p => p.cuadro)])];

export const menuCompra = [
  ['pan', 'Pan', 'pan', 'Pan'],
  ['fiambreria', 'Fiambrería', 'fiambres', 'Fiambrería'],
  ['dulces', 'Dulces y empanadas', 'dulce', 'Dulces y empanadas'],
  ['tortas', 'Tortas', 'torta', 'Pastelería'],
  ['verduras', 'Verduras', 'verduras', 'Verduras'],
  ['bebidas', 'Bebidas', 'bebida', 'Bebidas'],
  ['bolsas', 'Sorpresas', 'sorpresas'],
  ['caja', 'Mi bolsa', 'bolsa'],
].flatMap(([id, nombre, icono, grupo]) => {
  const parada = paradas.find(p => p.id === id);
  return parada ? [{ nombre, icono, grupo, parada }] : [];
});

export const cuadrosIntermedios = paradas.slice(1).flatMap((parada, indice) => {
  const inicio = paradas[indice].cuadro;
  const distancia = parada.cuadro - inicio;
  return distancia < 25 ? [Math.round(inicio + distancia / 2)] :
    [1 / 3, 2 / 3].map(fraccion => Math.round(inicio + distancia * fraccion));
});
