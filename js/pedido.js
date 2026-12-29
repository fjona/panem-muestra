import { datos } from './datos.js';

function formatoLocal(opciones) {
  try {
    return new Intl.DateTimeFormat('sv-SE', { ...opciones, timeZone: 'America/Santiago' });
  } catch {
    return new Intl.DateTimeFormat('sv-SE', opciones);
  }
}

const formatoChile = formatoLocal({ year: 'numeric', month: '2-digit', day: '2-digit' });
const relojChile = formatoLocal({ hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
// Hasta cuándo se guarda un pedido que se paga al retirar.
export function guardadoHasta(hora, local = datos) {
  const minutos = texto => { const [h, m] = texto.split(':').map(Number); return h * 60 + m; };
  const fin = Math.min(minutos(hora) + local.horasDeGuarda * 60, minutos(local.topeDeGuarda));
  return Math.floor(fin / 60) + ':' + String(fin % 60).padStart(2, '0');
}

export const horaChile = instante => relojChile.format(instante);

export function fechaChile(instante, dias = 0) {
  return sumarDia(formatoChile.format(instante), dias);
}

export function relojDePedido(consulta, leerAhora = () => new Date()) {
  const hora = consulta.get('hora');
  const partes = /^(\d{1,2})(?::([0-5]\d))?$/.exec(hora ?? '');
  if (!partes || Number(partes[1]) > 23) return leerAhora;

  const dia = consulta.get('dia');
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(dia ?? '') ? new Date(dia + 'T00:00:00Z') : null;
  const fechaValida = fecha && Number.isFinite(+fecha) && fecha.toISOString().slice(0, 10) === dia;
  const base = fechaValida ? dia : fechaChile(leerAhora());
  const objetivo = Date.parse(base + 'T' + partes[1].padStart(2, '0') + ':' + (partes[2] ?? '00') + ':00Z');
  const estimado = new Date(objetivo);
  const local = Date.parse(fechaChile(estimado) + 'T' + horaChile(estimado) + 'Z');
  return () => new Date(objetivo + (objetivo - local));
}

export function sumarDia(fecha, dias) {
  const calendario = new Date(fecha + 'T00:00:00Z');
  calendario.setUTCDate(calendario.getUTCDate() + dias);
  return calendario.toISOString().slice(0, 10);
}

export function diaDeAtencion(fecha, dias = datos.dias, cerrados = datos.diasCerrados) {
  return !cerrados.includes(fecha) && (!dias || dias.includes(new Date(fecha + 'T00:00:00Z').getUTCDay()));
}

export function proximoDiaDeAtencion(instante, dias = datos.dias, desde = fechaChile(instante)) {
  for (let salto = 1; salto <= 7 + datos.diasCerrados.length; salto++) {
    const fecha = sumarDia(desde, salto);
    if (diaDeAtencion(fecha, dias)) return fecha;
  }
  return '';
}

const calendarioVisible = new Intl.DateTimeFormat('es-CL', {
  weekday: 'long', day: 'numeric', timeZone: 'UTC',
});

export function etiquetaRetiro(dia, instante) {
  if (!dia) return '';
  const calendario = calendarioVisible.format(new Date(dia + 'T12:00:00Z'));
  if (dia === fechaChile(instante)) return 'hoy';
  if (retiroEsManana(dia, instante)) return 'mañana ' + calendario;
  return 'el ' + calendario;
}

function retiroEsManana(dia, instante) {
  return dia === fechaChile(instante, 1) && diaDeAtencion(fechaChile(instante));
}

export function estadoPortada(instante) {
  const hora = horaChile(instante);
  const atiende = diaDeAtencion(fechaChile(instante));
  const apertura = datos.horaApertura.padStart(5, '0');
  if (atiende && hora >= apertura && hora < datos.horaCierre) return 'Pasa, está abierto.';
  if (atiende && hora < apertura) return 'Abrimos a las ' + datos.horaApertura.replace(/^0/, '') + '.';
  const siguiente = proximoDiaDeAtencion(instante);
  if (retiroEsManana(siguiente, instante)) return 'Ya cerramos. Pide ahora y retira mañana.';
  const dia = calendarioVisible.formatToParts(new Date(siguiente + 'T12:00:00Z')).find(p => p.type === 'weekday').value;
  return 'Hoy está cerrado. Pide ahora y retira el ' + dia + '.';
}

export function propuestaDelDia(instante) {
  const hora = horaChile(instante);
  const hoy = fechaChile(instante);
  const atiende = diaDeAtencion(hoy);
  const cerrado = hora >= datos.horaCierre;
  // Un pedido necesita una hora: desde aquí ya no alcanza el último retiro de hoy.
  const sinRetiroHoy = hora > String(parseInt(datos.ultimoRetiro) - 1).padStart(2, '0') + datos.ultimoRetiro.slice(-3) + ':00';
  if (!atiende || cerrado || sinRetiroHoy) {
    const siguiente = proximoDiaDeAtencion(instante);
    const destino = retiroEsManana(siguiente, instante) ? 'para mañana' :
      'para el ' + calendarioVisible.formatToParts(new Date(siguiente + 'T12:00:00Z')).find(p => p.type === 'weekday').value;
    return {
      titulo: 'Deja listo tu desayuno',
      saludo: (atiende && cerrado ? 'Ya cerramos por hoy. ' : '') + 'Deja listo tu desayuno ' + destino,
      productos: ['Pan amasado', 'Mantequilla', 'Queso'],
    };
  }
  if (hora < '12:00') return { titulo: 'Arma tu desayuno', productos: ['Pan amasado', 'Mantequilla', 'Paltas'] };
  if (hora < '16:00') return { titulo: 'Lleva pan para el almuerzo', productos: ['Pan amasado', 'Jamón', 'Queso'] };
  return { titulo: 'Arma tu once', productos: ['Pan amasado', 'Mantequilla', 'Jamón', 'Queso'] };
}

export function prepararPedido({ nombre, telefono, dia, productos }, hoy, local = datos) {
  const errores = {};
  const cliente = nombre.trim();
  if (!cliente) errores.nombre = 'Escribe tu nombre.';
  const calendario = /^\d{4}-\d{2}-\d{2}$/.test(dia) ? new Date(dia + 'T00:00:00Z') : null;
  if (!calendario || !Number.isFinite(+calendario) || calendario.toISOString().slice(0, 10) !== dia) {
    errores.dia = 'Elige una fecha válida.';
  } else if (dia < hoy) {
    errores.dia = 'Elige hoy o una fecha posterior.';
  } else if (!diaDeAtencion(dia, local.dias ?? null, local.diasCerrados ?? [])) {
    errores.dia = 'Ese día ' + local.nombre + ' no atiende';
  }
  if (!productos.length) errores.productos = 'Marca al menos un producto.';
  if (Object.keys(errores).length) return { errores };

  const mensaje = [
    'Hola, ' + local.nombre + '. Quisiera encargar para retirar en el local.',
    'Nombre: ' + cliente,
    'Día: ' + dia.split('-').reverse().join('/'),
  ];
  if (telefono.trim()) mensaje.push('Teléfono: ' + telefono.trim());
  mensaje.push('Productos:', ...productos.map(producto => '• ' + producto));
  return { mensaje: mensaje.join('\n') };
}
