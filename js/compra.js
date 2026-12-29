import { datos, basica, verduleria } from './datos.js';
import { fechaChile, horaChile, diaDeAtencion, prepararPedido, proximoDiaDeAtencion } from './pedido.js';

export const formatos = {
  unidad: 'Unidad', kilo: 'Kilo', entero: 'Entero', medio: 'Medio',
  trozo: 'Trozo', entera: 'Entera', media: 'Media', atado: 'Atado',
  mediaDocena: 'Media docena', docena: 'Docena', bandeja: 'Bandeja de 30',
};
const frescos = new Map(verduleria.map(([seccion, nombre, singular]) => [nombre, { seccion, singular }]));
export const requiereAnticipacion = (nombre, forma) => forma === 'entera' && !frescos.has(nombre);

export function textoFresco(nombre, forma, cantidad) {
  const fresco = frescos.get(nombre);
  if (!fresco) return;
  const plural = cantidad !== 1;
  if (forma === 'kilo') return cantidadVisible(cantidad, forma) + ' de ' + nombre.toLowerCase();
  if (forma === 'unidad') return cantidad + ' ' + (plural ? nombre.toLowerCase() : fresco.singular);
  const unidades = {
    entera: plural ? 'sandías enteras' : 'sandía entera', media: plural ? 'medias sandías' : 'media sandía',
    atado: (plural ? 'atados de ' : 'atado de ') + fresco.singular,
    mediaDocena: plural ? 'medias docenas de huevos de color' : 'media docena de huevos de color',
    docena: plural ? 'docenas de huevos de color' : 'docena de huevos de color',
    bandeja: plural ? 'bandejas de 30 huevos de color' : 'bandeja de 30 huevos de color',
  };
  return cantidad + ' ' + unidades[forma];
}
const ofertas = new Map(datos.ofertas.map(oferta => [oferta.producto, oferta]));
export const catalogo = Object.entries(datos.productos).flatMap(([grupo, nombres]) =>
  nombres.map(nombre => {
    const ventas = { ...datos.ventas[nombre] };
    const oferta = ofertas.get(nombre);
    const formatoOferta = Object.keys(ventas)[0];
    if (oferta) ventas[formatoOferta] = oferta.precioOferta;
    return { nombre, grupo, ventas, oferta, formatoOferta, subseccion: frescos.get(nombre)?.seccion };
  }));
export const sorpresas = (basica ? [] : datos.sorpresas).map(articulo => ({ ...articulo, sorpresa: true }));
export const articulos = new Map([...catalogo, ...sorpresas].map(a => [a.nombre, a]));
export const clave = (nombre, forma) => nombre + '|' + forma;
export const medida = (articulo, forma) => datos.cantidades[articulo?.grupo]?.[forma] ?? datos.cantidades.unidad;
export const subtotal = (precio, forma, cantidad) =>
  Math.round(precio * cantidad / (forma === 'kilo' ? 1000 : 1));

export function cantidadVisible(cantidad, forma) {
  if (forma !== 'kilo') return String(cantidad);
  return cantidad < 1000 ? cantidad + ' g' : (cantidad / 1000).toLocaleString('es-CL') + ' kg';
}

export function cambiarLinea(bolsa, nombre, forma, cantidad, corte) {
  const articulo = articulos.get(nombre);
  const precio = articulo?.sorpresa && forma === 'unidad' ? articulo.precio : articulo?.ventas?.[forma];
  if (precio === undefined || !Number.isInteger(cantidad)) return;
  const id = clave(nombre, forma);
  const { minimo, paso, maximo } = medida(articulo, forma);
  const unidades = Math.min(maximo, minimo + Math.max(0, Math.round((cantidad - minimo) / paso)) * paso);
  if (cantidad <= 0) bolsa.delete(id);
  else bolsa.set(id, { id, nombre, forma, cantidad: unidades, precio, sorpresa: articulo.sorpresa,
    oferta: forma === articulo.formatoOferta ? articulo.oferta : undefined,
    corte: corte ?? bolsa.get(id)?.corte });
}

export function resumir(bolsa) {
  const lineas = [...bolsa.values()].map(linea => ({
    ...linea, subtotal: subtotal(linea.precio, linea.forma, linea.cantidad),
  }));
  return {
    lineas, total: lineas.reduce((total, linea) => total + linea.subtotal, 0),
    sorpresa: lineas.some(linea => linea.sorpresa),
    peso: lineas.some(linea => linea.forma === 'kilo'),
    anticipacion: lineas.some(linea => requiereAnticipacion(linea.nombre, linea.forma)),
  };
}

export function horarios(dia, sorpresa, instante) {
  const hoy = fechaChile(instante);
  if (!dia || dia < hoy || !diaDeAtencion(dia) || (sorpresa && dia !== hoy)) return [];
  const horaActual = horaChile(instante);
  if (dia === hoy && horaActual >= datos.horaCierre) return [];
  const [primero, ultimo] = sorpresa ? datos.retiroSorpresas.split(' a ') : [datos.primerRetiro, datos.ultimoRetiro];
  const minutos = hora => {
    const [h, m, s = 0] = hora.split(':').map(Number);
    return h * 60 + m + s / 60;
  };
  const minimo = dia === hoy ? minutos(horaActual) + (sorpresa ? 0 : 60) : 0;
  const turnos = [];
  for (let turno = minutos(primero); turno <= minutos(ultimo); turno += 30) {
    if (turno < minimo) continue;
    turnos.push(String(Math.floor(turno / 60)).padStart(2, '0') + (turno % 60 ? ':30' : ':00'));
  }
  return turnos;
}

export function retiroSorpresa(instante) {
  const hoy = fechaChile(instante);
  const turnos = horarios(hoy, true, instante);
  return { hoy, disponible: turnos.length > 0, proximo: turnos.length ? '' : proximoDiaDeAtencion(instante) };
}

export function fechaMinima(resumen, instante) {
  const desde = fechaChile(instante, resumen.anticipacion ? 2 : 0);
  return horarios(desde, resumen.sorpresa, instante).length ? desde :
    proximoDiaDeAtencion(instante, datos.dias, desde);
}

export const avisoDiaCerrado = 'Ese día no atendemos. Elige de lunes a viernes.';

export function validarRetiro({ nombre, dia, hora }, resumen, instante) {
  const hoy = fechaChile(instante);
  const local = { nombre: datos.nombre };
  const errores = prepararPedido({ nombre, dia, telefono: '', productos: resumen.lineas }, hoy, local).errores ?? {};
  if (resumen.sorpresa && resumen.anticipacion) {
    errores.dia = 'La bolsa sorpresa se retira hoy. Pide la torta entera por separado.';
  } else if (dia && dia >= hoy && !diaDeAtencion(dia)) {
    errores.dia = avisoDiaCerrado;
    return errores;
  } else if (resumen.anticipacion && dia < fechaMinima(resumen, instante)) {
    errores.dia = 'Las tortas enteras se encargan con 2 días de anticipación.';
  }
  if (!horarios(dia, resumen.sorpresa, instante).includes(hora)) {
    errores.hora = 'Elige una hora de retiro disponible.';
  }
  return errores;
}
