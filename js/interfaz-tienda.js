import { datos, basica } from './datos.js';
import { guardadoHasta, diaDeAtencion, estadoPortada, fechaChile, etiquetaRetiro, proximoDiaDeAtencion,
  propuestaDelDia, relojDePedido } from './pedido.js';
import fotosProductos from './fotos-productos.js';
import { articulos, avisoDiaCerrado, catalogo, sorpresas, formatos, clave, medida, subtotal, cantidadVisible,
  cambiarLinea, resumir, horarios, retiroSorpresa, fechaMinima, validarRetiro, textoFresco, requiereAnticipacion } from './compra.js';

const buscar = selector => document.querySelector(selector);
const moneda = new Intl.NumberFormat('es-CL');
const monto = valor => '$' + moneda.format(valor);
const precio = (valor, forma) => monto(valor) + ' / ' + formatos[forma].toLowerCase();
const detalleLinea = linea => textoFresco(linea.nombre, linea.forma, linea.cantidad) ?? (linea.nombre === 'Masa madre'
  ? linea.cantidad + (linea.cantidad === 1 ? ' unidad' : ' unidades') +
    (linea.corte === 'Rebanado' ? ', rebanada' : ', sin cortar')
  : linea.forma === 'kilo' ? cantidadVisible(linea.cantidad, linea.forma)
    : linea.cantidad + ' ' + ({
      unidad: ['unidad', 'unidades'], trozo: ['trozo', 'trozos'], entera: ['entera', 'enteras'],
    }[linea.forma]?.[linea.cantidad === 1 ? 0 : 1] ?? formatos[linea.forma].toLowerCase()));
const textoLinea = linea => linea.nombre + ' · ' + detalleLinea(linea) + ' · ' + monto(linea.subtotal);
const sumarDia = (dia, dias) => {
  const fecha = new Date(dia + 'T12:00:00Z');
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  return fecha.toISOString().slice(0, 10);
};
function fechaVisible(dia, hoy) {
  if (dia === hoy) return 'Hoy';
  if (dia === sumarDia(hoy, 1)) return 'Mañana';
  const texto = new Intl.DateTimeFormat('es-CL', { weekday: 'long', day: 'numeric', timeZone: 'UTC' })
    .format(new Date(dia + 'T12:00:00Z'));
  return texto[0].toUpperCase() + texto.slice(1);
}
const horaVisible = hora => hora.replace(/^0/, '');
const nota = () => nodo('p', 'Precios de ejemplo', 'precios-ejemplo');

export function crearDemostracion(esperar = setTimeout, cancelar = clearTimeout) {
  let procesando = false;
  let sellos = datos.club.sellosDeMuestra;
  let timbre = false;
  return {
    get procesando() { return procesando; },
    get sellos() { return sellos; },
    pagar(terminar) {
      if (procesando) return;
      procesando = true;
      const pendiente = esperar(() => {
        procesando = false;
        timbre = !basica && sellos === datos.club.sellosDeMuestra;
        terminar();
      }, 1500);
      return () => {
        cancelar(pendiente);
        procesando = false;
      };
    },
    timbrar() {
      if (!timbre || sellos !== datos.club.sellosDeMuestra) return false;
      timbre = false;
      sellos++;
      return true;
    },
    mostrarCompleta() { sellos = datos.club.meta; },
  };
}

function nodo(tipo, texto, clase) {
  const elemento = document.createElement(tipo);
  if (texto) elemento.textContent = texto;
  if (clase) elemento.className = clase;
  return elemento;
}

function boton(texto, etiqueta) {
  const control = nodo('button', texto);
  control.type = 'button';
  if (etiqueta) control.setAttribute('aria-label', etiqueta);
  return control;
}

export function iniciarTienda({ irClub, abrirFicha, verBolsa, elegirGrupo, alPagar }) {
  const demo = crearDemostracion();
  const bolsa = new Map();
  const diasSorpresa = new Map();
  const claveBolsa = 'panem:bolsa:' + (basica ? 'basica' : 'propuesta');
  try {
    const guardadas = JSON.parse(sessionStorage.getItem(claveBolsa) ?? '[]');
    if (Array.isArray(guardadas)) {
      for (const linea of guardadas) {
        if (!linea || !articulos.has(linea.nombre)) continue;
        const { nombre, forma, cantidad, corte, dia } = linea;
        cambiarLinea(bolsa, nombre, forma, cantidad, corte);
        const id = clave(nombre, forma);
        if (bolsa.get(id)?.sorpresa) diasSorpresa.set(id, dia);
      }
    }
  } catch {
    // La compra sigue disponible con una bolsa en memoria.
  }
  const ahoraPedido = relojDePedido(new URLSearchParams(location.search));
  let retiro = retiroSorpresa(ahoraPedido());
  let animarAlLlegar = false;
  let fechaAnterior = '';
  let conSorpresa = false;
  let horaElegida = '';
  let cambioDeDia = false;
  const confirmarDia = buscar('#confirmar-dia');
  function refrescarSaludo(instante = ahoraPedido()) {
    const propuesta = propuestaDelDia(instante);
    buscar('#titulo-puerta').textContent = estadoPortada(instante);
    const sugerencia = buscar('#sugerencia-portada');
    sugerencia.textContent = propuesta.titulo;
    sugerencia.hidden = false;
    buscar('#arma-tu-once').textContent = propuesta.titulo;
    const saludo = buscar('#saludo-directo');
    if (saludo) {
      const fecha = etiquetaRetiro(fechaMinima(resumenVigente(), instante), instante);
      const dia = fecha.replace(/^mañana /, 'mañana, ');
      const texto = (propuesta.saludo ?? propuesta.titulo) + '. Retiro ' + dia + '.';
      if (saludo.textContent !== texto) saludo.textContent = texto;
    }
  }

  let cantidadAnterior = 0;
  const miniaturas = new Map();
  const pedido = buscar('#pedido');
  const fecha = buscar('#dia');
  const hora = buscar('#hora');
  const chipsHora = buscar('#horas-retiro');
  const lista = buscar('#productos');
  const cabeza = buscar('#bolsa');
  const avance = buscar('#avance-club');
  const sellos = buscar('#sellos');
  const unirse = buscar('#unirse');
  const opcionesBolsas = buscar('#opciones-bolsas');
  const avisoSorpresa = buscar('#aviso-sorpresa');
  const camposPedido = [...pedido.querySelectorAll('.campos, .nota-pedido, .pie-pedido')];

  function avisoCierre() {
    if (!retiro.proximo) return 'Por hoy se acabaron.';
    const dia = fechaVisible(retiro.proximo, retiro.hoy).toLowerCase();
    return 'Por hoy se acabaron. Vuelven ' + (dia === 'mañana' ? dia : 'el ' + dia) +
      ' desde las ' + datos.retiroSorpresas.split(' ')[0] + '.';
  }

  function sorpresaVencida(linea) {
    return linea.sorpresa && (!retiro.disponible || diasSorpresa.get(linea.id) !== retiro.hoy);
  }

  function resumenVigente() {
    return resumir(new Map([...bolsa].filter(([, linea]) => !sorpresaVencida(linea))));
  }

  function revisarRetiro() {
    const ahora = ahoraPedido();
    refrescarSaludo(ahora);
    if (bolsa.size && fecha.value && !conSorpresa && fecha.value < fechaMinima(resumenVigente(), ahora)) {
      actualizarFecha(resumenVigente());
    }
    const siguiente = retiroSorpresa(ahora);
    if (siguiente.hoy === retiro.hoy && siguiente.disponible === retiro.disponible) return false;
    retiro = siguiente;
    actualizarOpcionesBolsas();
    actualizarBolsa();
    return true;
  }

  function actualizarHoras(resumen, instante = ahoraPedido()) {
    const horas = horarios(fecha.value, resumen.sorpresa, instante);
    const diaCerrado = fecha.value && !diaDeAtencion(fecha.value);
    const aviso = diaCerrado ? avisoDiaCerrado : 'Sin horarios disponibles';
    hora.replaceChildren(new Option(horas.length ? 'Elige una hora' : aviso, ''),
      ...horas.map(turno => new Option(turno, turno)));
    hora.value = horas.includes(horaElegida) ? horaElegida : (horas[0] ?? '');
    chipsHora.replaceChildren();
    for (const [titulo, turnos] of [
      ['En la mañana', horas.filter(turno => turno < '12:00')],
      ['En la tarde', horas.filter(turno => turno >= '12:00')],
    ]) {
      if (!turnos.length) continue;
      chipsHora.append(nodo('span', titulo), ...turnos.map(turno => {
        const chip = boton(horaVisible(turno));
        chip.value = turno;
        chip.setAttribute('aria-pressed', hora.value === turno);
        chip.addEventListener('click', () => {
          hora.value = turno;
          elegirHora();
        });
        return chip;
      }));
    }
    if (!horas.length) chipsHora.append(nodo('span', aviso));
    mostrarTurnoBolsa();
    const hoy = fechaChile(instante);
    const dias = [hoy, sumarDia(hoy, 1)].filter(dia => dia >= fecha.min && horarios(dia, resumen.sorpresa, instante).length);
    if (!dias.length && !resumen.sorpresa) dias.push(fecha.min);
    const diasContenedor = buscar('#dias-retiro');
    function elegirDia(dia) {
      fecha.value = dia;
      fecha.hidden = true;
      error('dia');
      error('hora');
      actualizarHoras(resumen);
      mostrarFechaPedido();
      diasContenedor.querySelector('[aria-pressed=true]')?.focus();
    }
    if (diaCerrado && !resumen.sorpresa) {
      const siguiente = proximoDiaDeAtencion(instante, datos.dias, fecha.value);
      if (siguiente) {
        const candidato = siguiente < fecha.min ? fecha.min : siguiente;
        const alternativa = boton('Elegir ' + etiquetaRetiro(candidato, instante));
        alternativa.addEventListener('click', () => elegirDia(candidato));
        chipsHora.append(alternativa);
      }
    }
    diasContenedor.replaceChildren(...dias.map(dia => {
      const chip = boton(fechaVisible(dia, hoy));
      chip.setAttribute('aria-pressed', fecha.value === dia);
      chip.addEventListener('click', () => elegirDia(dia));
      return chip;
    }));
    if (!resumen.sorpresa) {
      const otro = boton(dias.includes(fecha.value) ? 'Otro día' : fechaVisible(fecha.value, hoy));
      otro.setAttribute('aria-expanded', !fecha.hidden);
      otro.setAttribute('aria-pressed', !dias.includes(fecha.value));
      otro.addEventListener('click', () => {
        fecha.hidden = !fecha.hidden;
        otro.setAttribute('aria-expanded', !fecha.hidden);
        if (!fecha.hidden) fecha.focus();
      });
      diasContenedor.append(otro);
    }
  }

  function elegirHora() {
    horaElegida = hora.value;
    mostrarTurnoBolsa();
    error('hora');
    for (const chip of chipsHora.querySelectorAll('button')) {
      chip.setAttribute('aria-pressed', chip.value === hora.value);
    }
  }

  hora.addEventListener('change', elegirHora);

  function actualizarFecha(resumen) {
    const { sorpresa } = resumen;
    const ahora = ahoraPedido();
    const hoy = fechaChile(ahora);
    const minimo = fechaMinima(resumen, ahora);
    const diaAnterior = fecha.value;
    const eraSorpresa = conSorpresa;
    if (sorpresa && !conSorpresa) fechaAnterior = fecha.value;
    if (sorpresa) fecha.value = hoy;
    else if (conSorpresa || !fecha.value || fecha.value < minimo) {
      fecha.value = fechaAnterior >= minimo && conSorpresa ? fechaAnterior : minimo;
    }
    conSorpresa = sorpresa;
    fecha.min = sorpresa ? hoy : minimo;
    fecha.disabled = sorpresa;
    const ayuda = buscar('#ayuda-dia');
    ayuda.hidden = !sorpresa && !resumen.anticipacion;
    ayuda.textContent = sorpresa ? 'Retiras hoy · ' + datos.retiroSorpresas : 'Se encarga con 2 días';
    const diaAsignado = fecha.value;
    if (diaAnterior !== diaAsignado) horaElegida = '';
    if (!sorpresa && bolsa.size && diaAnterior && diaAnterior !== diaAsignado && !eraSorpresa &&
        !horarios(diaAnterior, false, ahora).length) cambioDeDia = true;
    mostrarFechaPedido(ahora);
    actualizarHoras(resumen, ahora);
  }

  function mostrarFechaPedido(instante = ahoraPedido()) {
    const etiqueta = etiquetaRetiro(fecha.value, instante);
    buscar('#fecha-pedido').textContent = etiqueta ? 'Retiro ' + etiqueta.replace(/^mañana /, 'mañana, ') : '';
    confirmarDia.hidden = !cambioDeDia;
    confirmarDia.textContent = 'Aceptar el cambio de retiro ' + etiqueta;
  }

  function mostrarTurnoBolsa() {
    const dia = etiquetaRetiro(fecha.value, ahoraPedido());
    buscar('#turno-bolsa').textContent = dia && hora.value
      ? 'Retiro: ' + dia + ' a las ' + horaVisible(hora.value) + ' · ' : '';
    buscar('#plazo-retiro').textContent = dia && hora.value
      ? 'Si pagas al retirar, lo guardamos hasta las ' + guardadoHasta(hora.value) + '. Después se cancela.' : '';
  }

  confirmarDia.addEventListener('click', () => {
    cambioDeDia = false;
    error('dia');
    mostrarFechaPedido();
  });

  function error(campo, mensaje = '') {
    buscar('#error-' + campo).textContent = mensaje;
    buscar('#' + campo).setAttribute('aria-invalid', Boolean(mensaje));
  }

  function actualizarPie(control, total) {
    const disponible = bolsa.size > 0;
    control.disabled = !disponible && !control.closest('.catalogo-secciones');
    const resumen = control.parentElement.querySelector('.resumen-directo');
    control.textContent = control.disabled ? 'Tu bolsa está vacía' : 'Ver mi bolsa' + (!resumen && total ? ' · ' + monto(total) : '');
    if (resumen) {
      const lineas = resumenVigente().lineas;
      resumen.querySelector('p').textContent = lineas.length
        ? lineas.length + (lineas.length === 1 ? ' producto · ' : ' productos · ') + monto(total)
        : 'Tu bolsa está vacía';
      resumen.querySelector('ul').replaceChildren(...lineas.map(linea =>
        nodo('li', linea.nombre + ' · ' + detalleLinea(linea))));
    }
  }

  function actualizarBolsa() {
    const enfocado = document.activeElement;
    for (const control of document.querySelectorAll('.catalogo-secciones .control-compra')) {
      control.dispatchEvent(new Event('bolsaactualizada'));
    }
    const todas = resumir(bolsa).lineas;
    try {
      if (todas.length) {
        const guardadas = todas.map(({ id, nombre, forma, cantidad, corte }) =>
          ({ nombre, forma, cantidad, corte, dia: diasSorpresa.get(id) }));
        sessionStorage.setItem(claveBolsa, JSON.stringify(guardadas));
      } else sessionStorage.removeItem(claveBolsa);
    } catch {
      // El almacenamiento de sesión puede estar bloqueado.
    }
    const resumen = resumenVigente();
    const vencidas = todas.length - resumen.lineas.length;
    if (todas.reduce((total, linea) => total + linea.cantidad, 0) > cantidadAnterior) {
      cabeza.classList.remove('bolsa-salto');
      void cabeza.offsetWidth;
      cabeza.classList.add('bolsa-salto');
    }
    cantidadAnterior = todas.reduce((total, linea) => total + linea.cantidad, 0);
    cabeza.querySelector('.cuenta-bolsa').textContent = bolsa.size || '';
    cabeza.setAttribute('aria-label', 'Tu bolsa, ' + bolsa.size + (bolsa.size === 1 ? ' línea' : ' líneas'));
    actualizarFecha(resumen);
    for (const campo of ['nombre', 'dia', 'hora']) error(campo);
    avisoSorpresa.hidden = !vencidas;
    const aviso = !vencidas ? '' : vencidas === 1
      ? 'Esta bolsa sorpresa ya no se puede retirar. Quítala de tu bolsa.'
      : 'Estas bolsas sorpresa ya no se pueden retirar. Quítalas de tu bolsa.';
    if (avisoSorpresa.textContent !== aviso) avisoSorpresa.textContent = aviso;
    for (const campo of camposPedido) campo.hidden = !resumen.lineas.length;
    lista.replaceChildren(...todas.map(linea => {
      const fila = nodo('li');
      const texto = nodo('div', '', 'texto-linea');
      texto.append(nodo('strong', linea.nombre), nodo('span', detalleLinea(linea)));
      if (linea.oferta) texto.append(nodo('small', linea.oferta.texto, 'cinta-oferta'));
      if (fotosProductos[linea.nombre] || miniaturas.has(linea.nombre)) {
        const foto = fotoDeProducto(linea.nombre, 'miniatura', miniaturas.get(linea.nombre));
        foto.alt = '';
        fila.append(foto);
      }
      fila.append(texto, nodo('strong', monto(linea.subtotal), 'precio-linea'));
      const botones = nodo('div', '', 'controles-linea');
      fila.append(botones);
      const vencida = sorpresaVencida(linea);
      const { minimo, paso, maximo } = medida(articulos.get(linea.nombre), linea.forma);
      const cambios = vencida ? [['Quitar', 'Quitar', 0]] : [
        ['−', 'Restar', linea.cantidad - paso],
        ['+', 'Sumar', linea.cantidad + paso],
        ['Quitar', 'Quitar', 0],
      ];
      for (const [simbolo, verbo, cantidad] of cambios) {
        const control = boton(simbolo, verbo + ' ' + linea.nombre + ' por ' + formatos[linea.forma].toLowerCase());
        control.className = verbo === 'Quitar' ? 'quitar-linea' :
          verbo === 'Sumar' ? 'redondo mas' : 'redondo';
        control.dataset.linea = linea.id;
        control.dataset.verbo = verbo;
        if (vencida) control.setAttribute('aria-describedby', avisoSorpresa.id);
        control.disabled = verbo !== 'Quitar' && (cantidad < minimo || cantidad > maximo);
        control.addEventListener('click', () => {
          if (verbo === 'Sumar' && linea.sorpresa && (revisarRetiro() || sorpresaVencida(linea))) return;
          cambiarLinea(bolsa, linea.nombre, linea.forma, cantidad);
          if (!cantidad) diasSorpresa.delete(linea.id);
          actualizarBolsa();
          const controles = [...lista.querySelectorAll('button:not(:disabled)')];
          const mismo = controles.find(b => b.dataset.linea === linea.id && b.dataset.verbo === verbo);
          (mismo ?? controles.find(b => b.dataset.linea === linea.id) ?? controles[0] ?? buscar('#ir-catalogo'))
            .focus({ preventScroll: true });
        });
        botones.append(control);
        if (verbo === 'Restar') botones.append(nodo('span', cantidadVisible(linea.cantidad, linea.forma)));
      }
      return fila;
    }));
    if (enfocado.dataset.linea && !enfocado.isConnected) {
      const controles = [...lista.querySelectorAll('button:not(:disabled)')];
      (controles.find(b => b.dataset.linea === enfocado.dataset.linea && b.dataset.verbo === enfocado.dataset.verbo) ??
        controles.find(b => b.dataset.linea === enfocado.dataset.linea) ?? controles[0] ?? buscar('#ir-catalogo'))
        .focus({ preventScroll: true });
    } else if (!resumen.lineas.length && camposPedido.some(campo => campo.contains(enfocado))) {
      lista.querySelector('button')?.focus({ preventScroll: true });
    }
    buscar('#total-bolsa').textContent = (resumen.peso ? 'Total aproximado ' : 'Total ') + monto(resumen.total);
    buscar('#peso-aproximado').hidden = !resumen.peso;
    pedido.hidden = !bolsa.size;
    buscar('#vacia').hidden = buscar('#ir-catalogo').hidden = Boolean(bolsa.size);
    const ver = buscar('#ver-mi-bolsa');
    if (ver) actualizarPie(ver, resumen.total);
    for (const control of document.querySelectorAll('[data-producto-catalogo]')) {
      const lineas = resumen.lineas.filter(linea => linea.nombre === control.dataset.productoCatalogo);
      control.textContent = lineas.map(detalleLinea).join(' · ');
      control.classList.toggle('insignia-cantidad', Boolean(lineas.length));
    }
    buscar('#aviso-bolsa').textContent = cabeza.getAttribute('aria-label');
  }

  function actualizarClub(animar = false) {
    if (basica) return;
    const visibles = demo.sellos;
    avance.textContent = visibles + '/' + datos.club.meta;
    avance.setAttribute('aria-label', 'Panem Club, ' + visibles + ' de ' + datos.club.meta + ' sellos');
    avance.hidden = false;
    sellos.hidden = false;
    sellos.replaceChildren(...Array.from({ length: datos.club.meta }, (_, indice) => {
      const puesto = nodo('li');
      if (indice < visibles) {
        const marca = nodo('img');
        marca.src = 'img/simbolo-crema.webp';
        marca.alt = 'Sello ' + (indice + 1);
        if (animar && indice === visibles - 1) marca.className = 'sello-nuevo';
        puesto.append(marca);
      } else {
        puesto.textContent = indice + 1;
        puesto.setAttribute('aria-label', 'Espacio ' + (indice + 1));
      }
      return puesto;
    }));
  }

  // El vuelo de las bolsas sorpresa conserva su punto de origen y su miniatura.
  function cambiar(nombre, cantidad, miniatura) {
    if (!articulos.get(nombre)?.sorpresa) return;
    revisarRetiro();
    if (!retiro.disponible) return;
    const id = clave(nombre, 'unidad');
    const actual = diasSorpresa.get(id) === retiro.hoy ? (bolsa.get(id)?.cantidad ?? 0) : 0;
    diasSorpresa.set(id, retiro.hoy);
    cambiarLinea(bolsa, nombre, 'unidad', actual + cantidad);
    if (miniatura) miniaturas.set(nombre, miniatura);
    actualizarBolsa();
  }

  function actualizarOpcionesBolsas() {
    if (basica) return;
    buscar('#retiro-sorpresas').textContent = retiro.disponible
      ? 'Retiras hoy, ' + datos.retiroSorpresas + '.' : avisoCierre();
    for (const aviso of document.querySelectorAll('[data-aviso-sorpresas]')) {
      aviso.hidden = retiro.disponible;
      const texto = retiro.disponible ? '' : avisoCierre();
      if (aviso.textContent !== texto) aviso.textContent = texto;
    }
    for (const articulo of sorpresas) {
      const control = opcionesBolsas.querySelector('[data-articulo="' + articulo.nombre + '"]');
      const precioActual = monto(articulo.precio) + (retiro.disponible ? ' · ' + disponibilidad(articulo) : '');
      control.textContent = articulo.nombre + ' · ' + precioActual;
      for (const punto of document.querySelectorAll('[data-sorpresa="' + articulo.nombre + '"]')) {
        punto.setAttribute('aria-label', control.textContent);
        punto.querySelector('.precio-punto').textContent = monto(articulo.precio);
        punto.querySelector('.cupos-punto').textContent = retiro.disponible ? disponibilidad(articulo) : '';
      }
      for (const fila of document.querySelectorAll('[data-sumar-sorpresa="' + articulo.nombre + '"]')) {
        fila.setAttribute('aria-disabled', String(!retiro.disponible));
        fila.setAttribute('aria-label', (retiro.disponible ? 'Sumar ' : '') + articulo.nombre + ', ' + precioActual);
        fila.querySelector('[data-precio-sorpresa]').textContent = precioActual;
        const hora = fila.querySelector('[data-hora-sorpresa]');
        hora.textContent = retiro.disponible ? 'Retiro hoy · ' + datos.retiroSorpresas : '';
        hora.hidden = !retiro.disponible;
        fila.querySelector('.redondo').hidden = !retiro.disponible;
      }
    }
    for (const control of document.querySelectorAll('[data-controles-sorpresa]')) {
      control.hidden = !retiro.disponible;
    }
    const fichaSorpresa = buscar('[data-ficha-sorpresa]');
    if (fichaSorpresa) {
      fichaSorpresa.textContent = retiro.disponible
        ? disponibilidad(articulos.get(fichaSorpresa.dataset.fichaSorpresa)) + ' · Retiras hoy · ' + datos.retiroSorpresas
        : avisoCierre();
      const accion = buscar('#detalle .agregar');
      accion.setAttribute('aria-disabled', String(!retiro.disponible));
      accion.setAttribute('aria-describedby', fichaSorpresa.id);
    }
  }

  function disponibilidad(articulo) {
    return 'Quedan ' + articulo.cupos;
  }

  function controles(articulo, editarEnLista = false, cabeceraPrecio) {
    const { nombre, ventas, oferta, formatoOferta } = articulo;
    const opciones = Object.keys(ventas);
    let forma = opciones[0];
    let unidades = medida(articulo, forma).minimo;
    let preparacion = 'Entero';
    const panel = nodo('div', '', 'control-compra' + (editarEnLista ? ' control-directo' : ''));
    const selector = nodo('div', '', 'selector-compra');
    const costo = nodo('p', '', 'precio-compra');
    const grupo = nodo('div', '', 'cantidades');
    const menos = boton('−', 'Restar ' + nombre);
    const mas = boton('+', 'Sumar ' + nombre);
    menos.className = 'redondo';
    mas.className = 'redondo mas';
    const cantidad = nodo('output');
    cantidad.setAttribute('aria-label', 'Cantidad de ' + nombre);
    const anticipacion = nodo('p', 'Se encarga con 2 días', 'precios-ejemplo');
    const total = nodo('output', '', 'subtotal-compra');
    const agregar = boton(editarEnLista ? 'Agregar' : 'Agregar a mi bolsa', 'Agregar a mi bolsa: ' + nombre);
    agregar.className = 'accion agregar-linea';
    const estado = nodo('span', '', 'estado-agregado');
    estado.setAttribute('role', 'status');
    const enBolsa = () => editarEnLista && !articulo.sorpresa && bolsa.get(clave(nombre, forma));
    let cantidadEnBolsa;

    function mostrar() {
      const { minimo, maximo } = medida(articulo, forma);
      cantidadEnBolsa = enBolsa()?.cantidad;
      costo.replaceChildren(precio(ventas[forma], forma));
      if (oferta && forma === formatoOferta) {
        costo.prepend(nodo('span', 'Oferta', 'cinta-oferta'), ' ',
          nodo('s', precio(oferta.precioAnterior, forma)), ' ');
      }
      const cantidadCompleta = textoFresco(nombre, forma, unidades) ?? (forma === 'kilo' ? cantidadVisible(unidades, forma) :
        detalleLinea({ nombre: '', forma, cantidad: unidades }));
      cantidad.value = editarEnLista && forma === 'kilo' ? cantidadVisible(unidades, forma) :
        editarEnLista && forma === 'unidad' ? unidades + ' un.' : cantidadCompleta;
      cantidad.setAttribute('aria-label', 'Cantidad de ' + nombre + ': ' + cantidadCompleta);
      total.value = 'Subtotal ' + monto(subtotal(ventas[forma], forma, unidades));
      total.hidden = editarEnLista && unidades < 2 * minimo;
      menos.disabled = !enBolsa() && unidades <= minimo;
      mas.disabled = unidades >= maximo;
      agregar.hidden = Boolean(enBolsa());
      anticipacion.hidden = !requiereAnticipacion(nombre, forma);
      for (const control of selector.children) control.setAttribute('aria-pressed', control.value === forma);
      estado.textContent = cantidadEnBolsa == null ? '' :
        '✓ En tu bolsa: ' + detalleLinea({ nombre, forma, cantidad: cantidadEnBolsa });
    }
    panel.addEventListener('bolsaactualizada', () => {
      const actual = enBolsa()?.cantidad;
      if (actual === cantidadEnBolsa) return;
      unidades = actual ?? medida(articulo, forma).minimo;
      mostrar();
    });
    for (const opcion of opciones) {
      const control = boton(formatos[opcion]);
      control.value = opcion;
      control.addEventListener('click', () => {
        if (forma === opcion) return;
        forma = opcion;
        unidades = enBolsa()?.cantidad ?? medida(articulo, forma).minimo;
        mostrar();
      });
      selector.append(control);
    }
    function ajustar(delta) {
      const linea = enBolsa();
      const { paso, minimo } = medida(articulo, forma);
      const siguiente = (linea?.cantidad ?? unidades) + paso * delta;
      if (linea) {
        cambiarLinea(bolsa, nombre, forma, siguiente < minimo ? 0 : siguiente, linea.preparacion);
        actualizarBolsa();
      }
      unidades = Math.max(minimo, siguiente);
      mostrar();
    }
    menos.addEventListener('click', () => ajustar(-1));
    mas.addEventListener('click', () => ajustar(1));
    agregar.addEventListener('click', () => {
      const anterior = bolsa.get(clave(nombre, forma))?.cantidad ?? 0;
      if (articulo.sorpresa) {
        cambiar(nombre, unidades);
        if (!retiro.disponible) return;
      } else {
        cambiarLinea(bolsa, nombre, forma, anterior + unidades, nombre === 'Masa madre' ? preparacion : undefined);
        actualizarBolsa();
      }
      if (enBolsa()) {
        unidades = enBolsa().cantidad;
        mostrar();
        menos.focus({ preventScroll: true });
      }
      if (!enBolsa()) estado.textContent = bolsa.get(clave(nombre, forma))?.cantidad === anterior
        ? 'Ya tienes la cantidad máxima.' : nombre + ' en tu bolsa.';
    });

    unidades = enBolsa()?.cantidad ?? unidades;
    grupo.append(menos, cantidad, mas);
    if (opciones.length > 1) panel.append(selector);
    const ajuste = nodo('div', '', 'ajuste-compra');
    ajuste.append(grupo, total);
    (cabeceraPrecio ?? panel).append(costo);
    panel.append(ajuste, anticipacion);
    if (nombre === 'Masa madre') {
      const corte = nodo('div', '', 'selector-compra');
      corte.setAttribute('role', 'group');
      corte.setAttribute('aria-label', 'Corte de masa madre');
      for (const [valor, etiqueta] of [['Entero', 'Sin cortar'], ['Rebanado', 'Rebanada']]) {
        const control = boton(etiqueta);
        control.value = valor;
        control.setAttribute('aria-pressed', valor === preparacion);
        control.addEventListener('click', () => {
          preparacion = valor;
          for (const opcion of corte.children) opcion.setAttribute('aria-pressed', opcion === control);
        });
        corte.append(control);
      }
      panel.append(corte);
    }
    panel.append(agregar, estado);
    mostrar();
    return panel;
  }

  function fotoDeProducto(nombre, clase, alternativa) {
    const archivo = fotosProductos[nombre];
    const origen = archivo ? 'img/productos/' + archivo : alternativa;
    if (!origen) return null;
    const foto = nodo('img', '', clase);
    foto.src = origen;
    foto.alt = '';
    foto.loading = 'lazy';
    foto.width = foto.height = 400;
    return foto;
  }

  function mostrarCatalogo(contenedor, grupoInicial, soloSorpresas, secciones) {
    const pestanas = nodo('div', '', 'selector-compra pestanas');
    pestanas.setAttribute('role', 'tablist');
    pestanas.setAttribute('aria-label', 'Productos');
    const grupos = Object.keys(datos.productos);
    const mover = grupos.map((grupo, indice) => {
      const tab = boton(grupo === 'Pastelería' ? 'Tortas' : grupo);
      tab.id = 'grupo-' + indice;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', 'filas-catalogo');
      pestanas.append(tab);
      tab.addEventListener('click', () => elegir(indice));
      return tab;
    });
    const filas = nodo('div');
    filas.id = 'filas-catalogo';
    filas.setAttribute('role', 'tabpanel');
    const pie = nodo('div', '', 'pie-catalogo');
    const ver = boton('Tu bolsa está vacía');
    ver.id = 'ver-mi-bolsa';
    ver.className = 'accion';
    ver.addEventListener('click', verBolsa);
    if (secciones) {
      const resumen = nodo('div', '', 'resumen-directo');
      resumen.append(nodo('p'), nodo('ul'));
      pie.append(resumen);
    }
    pie.append(ver);
    contenedor.classList.add('catalogo-interactivo');
    if (soloSorpresas) contenedor.classList.add('lista-sorpresas');
    else if (!secciones) contenedor.append(pestanas);
    contenedor.append(filas, pie);
    function refrescarCatalogo() {
      actualizarPie(ver, resumenVigente().total);
    }
    function filaProducto(item) {
      const fila = nodo('article', '', 'fila-catalogo');
      fila.dataset.articulo = item.nombre;
      const cabecera = nodo('div');
      cabecera.className = 'cabecera-producto';
      const foto = fotoDeProducto(item.nombre, 'recorte-catalogo');
      const nombres = nodo('span', '', 'nombre-catalogo');
      nombres.append(nodo('strong', item.nombre));
      const lineas = resumir(bolsa).lineas.filter(linea => linea.nombre === item.nombre);
      const marca = nodo('span', lineas.map(detalleLinea).join(' · '),
        'redondo mas' + (lineas.length ? ' insignia-cantidad' : ''));
      marca.dataset.productoCatalogo = item.nombre;
      if (foto) cabecera.append(foto);
      cabecera.append(nombres);
      if (!secciones) cabecera.append(marca);
      fila.append(cabecera, controles(item, Boolean(secciones), secciones ? nombres : undefined));
      return fila;
    }
    function productosDe(grupo) {
      const items = catalogo.filter(item => item.grupo === grupo);
      if (grupo !== 'Verduras') return items.map(filaProducto);
      return [...new Set(items.map(item => item.subseccion))].map(nombre => {
        const subgrupo = nodo('section', '', 'subgrupo-catalogo');
        subgrupo.append(nodo('h4', nombre), ...items.filter(item => item.subseccion === nombre).map(filaProducto));
        return subgrupo;
      });
    }
    function elegir(indice, navegar = true) {
      if (navegar) elegirGrupo(grupos[indice]);
      mover.forEach((tab, i) => {
        tab.setAttribute('aria-selected', i === indice);
        tab.tabIndex = i === indice ? 0 : -1;
      });
      filas.setAttribute('aria-labelledby', mover[indice].id);
      filas.replaceChildren(...productosDe(grupos[indice]));

      filas.scrollTop = 0;
      refrescarCatalogo();
    }
    pestanas.addEventListener('keydown', evento => {
      const indice = mover.indexOf(evento.target);
      const opciones = { ArrowLeft: indice - 1, ArrowRight: indice + 1, Home: 0, End: mover.length - 1 };
      if (!(evento.key in opciones)) return;
      evento.preventDefault();
      const siguiente = (opciones[evento.key] + mover.length) % mover.length;
      elegir(siguiente);
      mover[siguiente].focus();
    });
    if (secciones) {
      contenedor.classList.add('catalogo-secciones');
      const saltos = nodo('nav', '', 'saltos-catalogo');
      saltos.setAttribute('aria-label', 'Secciones del pedido');
      const buscarProducto = nodo('input');
      buscarProducto.type = 'search';
      buscarProducto.placeholder = 'Busca pan, queso, torta…';
      buscarProducto.setAttribute('aria-label', 'Buscar producto');
      const cabecera = nodo('div', '', 'cabecera-directo');
      cabecera.append(saltos, buscarProducto);
      contenedor.insertBefore(cabecera, filas);
      filas.append(nota());
      filas.removeAttribute('role');
      const destacados = catalogo.filter(item => item.oferta);
      const orden = destacados.length && secciones.includes('Pan') ? ['Ofertas', ...secciones] : secciones;
      const enlaces = [];
      function activar(salto, navegar = true) {
        if (navegar && filas.isConnected) elegirGrupo(enlaces.find(enlace => enlace.salto === salto).grupo);
        for (const enlace of enlaces) {
          if (enlace.salto === salto) enlace.salto.setAttribute('aria-current', 'true');
          else enlace.salto.removeAttribute('aria-current');
        }
      }
      for (const [indice, grupo] of orden.entries()) {
        const seccion = nodo('section', '', 'seccion-catalogo');
        const nombre = grupo === 'Pastelería' ? 'Tortas' : grupo === 'Bolsas sorpresa' ? 'Sorpresas' : grupo;
        const titulo = nodo('h3', nombre);
        titulo.id = 'seccion-compra-' + indice;
        titulo.tabIndex = -1;
        const salto = boton(nombre);
        salto.addEventListener('click', () => {
          activar(salto);
          titulo.focus({ preventScroll: true });
          clearTimeout(esperaScroll);
          desplazar(seccion);
          desplazamientoElegido = filas.scrollTop;
        });
        saltos.append(salto);
        enlaces.push({ salto, seccion, grupo });
        seccion.setAttribute('aria-labelledby', titulo.id);
        seccion.append(titulo);
        filas.append(seccion);
        if (grupo === 'Bolsas sorpresa') {
          const aviso = nodo('p', '', 'aviso-sorpresa');
          aviso.dataset.avisoSorpresas = '';
          aviso.setAttribute('role', 'status');
          seccion.append(aviso);
          for (const articulo of sorpresas) {
            const fila = filaProducto({ ...articulo, ventas: { unidad: articulo.precio } });
            fila.querySelector('.control-compra').dataset.controlesSorpresa = '';
            seccion.append(fila);
          }
          actualizarOpcionesBolsas();
        } else seccion.append(...(grupo === 'Ofertas' ? destacados.map(filaProducto) : productosDe(grupo)));
      }
      const inicial = enlaces.find(enlace => enlace.grupo === grupoInicial) ?? enlaces[0];
      activar(inicial.salto, false);
      function desplazar(seccion) {
        filas.scrollTop += seccion.getBoundingClientRect().top - filas.getBoundingClientRect().top - 12;
      }
      let esperaScroll;
      let desplazamientoElegido;
      requestAnimationFrame(() => {
        if (!filas.isConnected || inicial === enlaces[0] || desplazamientoElegido !== undefined) return;
        desplazar(inicial.seccion);
        desplazamientoElegido = filas.scrollTop;
      });
      filas.addEventListener('scroll', () => {
        clearTimeout(esperaScroll);
        if (filas.scrollTop === desplazamientoElegido) return;
        desplazamientoElegido = undefined;
        esperaScroll = setTimeout(() => {
          if (!filas.isConnected) return;
        const borde = filas.getBoundingClientRect().top;
        const visibles = enlaces.filter(({ seccion }) => !seccion.hidden);
        const alFinal = filas.scrollTop > 0 && filas.scrollHeight - filas.clientHeight - filas.scrollTop < 2;
        const activa = alFinal ? visibles.at(-1)
          : visibles.findLast(({ seccion }) => seccion.getBoundingClientRect().top <= borde + 24) ?? visibles[0];
          if (activa) activar(activa.salto);
        }, 130);
      }, { passive: true });
      const normalizar = texto => texto.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
      buscarProducto.addEventListener('input', () => {
        const consulta = normalizar(buscarProducto.value.trim());
        for (const fila of filas.querySelectorAll('[data-articulo]')) fila.hidden = !normalizar(fila.dataset.articulo).includes(consulta);
        for (const subgrupo of filas.querySelectorAll('.subgrupo-catalogo')) subgrupo.hidden = !subgrupo.querySelector('article:not([hidden])');
        for (const { salto, seccion } of enlaces) salto.hidden = seccion.hidden = !seccion.querySelector('article:not([hidden])');
        clearTimeout(esperaScroll);
        filas.scrollTop = 0;
        desplazamientoElegido = filas.scrollTop;
        const primero = enlaces.find(({ salto }) => !salto.hidden);
        if (primero) activar(primero.salto);
      });
      refrescarCatalogo();
      return;
    }
    if (!soloSorpresas) {
      contenedor.prepend(nota());
      elegir(Math.max(0, grupos.indexOf(grupoInicial)), false);
      return;
    }
    filas.removeAttribute('role');
    filas.setAttribute('aria-label', 'Bolsas sorpresa');
    mostrarSorpresas(filas);
    refrescarCatalogo();
  }

  function mostrarSorpresas(filas) {
    const aviso = nodo('p', '', 'aviso-sorpresa');
    aviso.id = 'aviso-lista-sorpresas';
    aviso.dataset.avisoSorpresas = '';
    aviso.setAttribute('role', 'status');
    filas.append(aviso);
    filas.append(...sorpresas.map(articulo => {
      const fila = nodo('article', '', 'fila-catalogo');
      const control = boton('', 'Sumar ' + articulo.nombre);
      control.className = 'cabecera-producto';
      control.dataset.sumarSorpresa = articulo.nombre;
      control.setAttribute('aria-describedby', aviso.id);
      const foto = nodo('span', '', 'recorte-catalogo recorte-marca');
      foto.setAttribute('aria-hidden', 'true');
      const nombres = nodo('span', '', 'nombre-catalogo');
      const precio = nodo('small');
      precio.dataset.precioSorpresa = '';
      const hora = nodo('small');
      hora.dataset.horaSorpresa = '';
      nombres.append(nodo('strong', articulo.nombre), precio, hora);
      const mas = nodo('span', '+', 'redondo mas');
      mas.dataset.productoCatalogo = articulo.nombre;
      control.append(foto, nombres, mas);
      control.addEventListener('click', () => cambiar(articulo.nombre, 1));
      fila.append(control);
      return fila;
    }));
    actualizarOpcionesBolsas();
    for (const control of filas.querySelectorAll('[data-producto-catalogo]')) {
      const linea = bolsa.get(clave(control.dataset.productoCatalogo, 'unidad'));
      if (!linea) continue;
      control.textContent = detalleLinea(linea);
      control.classList.add('insignia-cantidad');
    }
  }

  function ficha(punto, contenedor) {
    const accion = buscar('#detalle .agregar');
    accion.removeAttribute('aria-disabled');
    accion.removeAttribute('aria-describedby');
    contenedor.replaceChildren();
    contenedor.classList.toggle('catalogo-interactivo', Boolean(punto.catalogo));
    contenedor.classList.remove('lista-sorpresas', 'catalogo-secciones');
    const articulo = articulos.get(punto.nombre);
    contenedor.hidden = !punto.catalogo && !articulo;
    if (contenedor.hidden) return false;
    if (!punto.catalogo) contenedor.append(nota());
    if (punto.catalogo) {
      mostrarCatalogo(contenedor, punto.grupoInicial, punto.sorpresas, punto.secciones);
      if (punto.secciones) {
        const saludo = nodo('p', '', 'saludo-directo');
        saludo.id = 'saludo-directo';
        contenedor.querySelector('.cabecera-directo').prepend(saludo);
        if (punto.recomendacion) {
          const propuesta = nodo('details', '', 'propuesta-del-dia');
          propuesta.open = true;
          const sugerida = propuestaDelDia(ahoraPedido());
          propuesta.append(nodo('summary', sugerida.titulo));
          for (const nombre of sugerida.productos) {
            const producto = articulos.get(nombre);
            if (!producto) continue;
            propuesta.append(nodo('strong', nombre), controles(producto, true));
          }
          saludo.after(propuesta);
        }
        refrescarSaludo();
      }
    }
    else if (articulo.sorpresa) {
      const aviso = nodo('p');
      aviso.id = 'aviso-ficha-sorpresa';
      aviso.dataset.fichaSorpresa = articulo.nombre;
      aviso.setAttribute('role', 'status');
      contenedor.append(nodo('p', 'Vale unos ' + monto(articulo.valor)), aviso,
        nodo('p', 'Pan, pasteles y verduras del día que quedaron en la vitrina, siempre dentro de su fecha.'),
        nodo('p', '¿Alergias? Avísanos antes de retirar.'), nodo('p', monto(articulo.precio), 'total'));
      actualizarOpcionesBolsas();
    } else {
      const foto = fotoDeProducto(articulo.nombre, 'foto-ficha-producto');
      if (foto) contenedor.append(foto);
      contenedor.append(controles(articulo));
    }
    return Boolean(articulo?.sorpresa);
  }

  const dialogo = buscar('#salida-pedido');
  const titulo = buscar('#titulo-salida');
  const textoTitulo = buscar('#texto-salida');
  const paso = buscar('#paso-pago');
  const pago = buscar('#pago');
  const recibo = buscar('#recibo');
  const conversacion = buscar('#conversacion');
  const pagar = buscar('#pagar');
  const enviar = buscar('#enviar-pedido');
  const volver = buscar('#volver-pedido');
  const avisoAnulado = buscar('#aviso-pago-anulado');
  const abrirPago = pedido.querySelector('[value=pago]');
  const abrirChat = pedido.querySelector('[value=mensaje]');
  const nombrePasarela = datos.pasarela.nombre;
  const nombreEnFrase = nombrePasarela === 'Pasarela del local' ? 'la pasarela del local' : nombrePasarela;
  if (!datos.pasarela.activa) abrirPago.remove();
  let compra;
  let origen;
  let enviando = false;
  let irAlClub = false;
  let fasePago = '';
  let pasarelaVisibleDesde = 0;
  let medioRecibido;
  let esperaPago;
  let cancelarProceso;
  let cerrando = false;

  function mostrarLineas(selector) {
    buscar(selector).replaceChildren(...compra.lineas.map(linea => {
      const fila = nodo('li');
      const texto = nodo('span', '', 'texto-linea');
      texto.append(nodo('strong', linea.nombre), nodo('small', detalleLinea(linea)));
      fila.append(texto, nodo('strong', monto(linea.subtotal)));
      return fila;
    }));
  }

  function citaRetiro() {
    return compra.fechaVisible + ' a las ' + horaVisible(compra.hora);
  }

  function totalCompra() {
    return (compra.peso ? 'Total aproximado ' : 'Total ') + monto(compra.total);
  }

  function mostrarMedio() {
    const transferencia = pago.querySelector('[name=medio]:checked').value === 'transferencia';
    buscar('#tarjeta-demo').hidden = transferencia;
    buscar('#transferencia-demo').hidden = !transferencia;
    pagar.textContent = transferencia ? 'Ya transferí' : 'Pagar ' + monto(compra.total);
  }

  function abrirSalida(modo) {
    const esPago = modo === 'pago';
    avisoAnulado.textContent = '';
    fasePago = esPago ? 'salida' : '';
    dialogo.classList.remove('modo-pasarela');
    dialogo.classList.toggle('modo-chat', !esPago);
    paso.hidden = !esPago;
    pago.hidden = true;
    conversacion.hidden = esPago;
    recibo.hidden = true;
    textoTitulo.textContent = esPago ? 'Te llevamos a pagar' : 'Panem';
    buscar('.avatar-chat').hidden = buscar('.en-linea').hidden = esPago;
    buscar('#aviso-salida').textContent = esPago ? 'Demostración: no se cobra nada' :
      'Demostración: el mensaje no se envía';
    volver.disabled = false;
    volver.hidden = false;
    volver.textContent = esPago ? 'Volver a mi bolsa' : '←';
    volver.setAttribute('aria-label', 'Volver a mi bolsa');
    if (esPago) {
      buscar('#fecha-paso').textContent = buscar('#fecha-pago').textContent = 'Retiro ' + citaRetiro();
      titulo.setAttribute('aria-describedby', 'destino-pago total-paso');
      buscar('#destino-pago').textContent = 'Vas a ' + nombreEnFrase;
      buscar('#total-paso').textContent = totalCompra();
      buscar('#orden-pago').textContent = 'Pedido N.º ' + datos.pedidoDeMuestra;
      buscar('#total-pago').textContent = totalCompra();
      buscar('#aviso-peso-pago').hidden = !compra.peso;
      buscar('#monto-transferencia').textContent = monto(compra.total);
      pago.querySelectorAll('input, #pagar').forEach(control => { control.disabled = false; });
      buscar('#estado-pago').textContent = '';
      pago.querySelector('[value=tarjeta]').checked = true;
      mostrarMedio();
      esperaPago = setTimeout(() => {
        fasePago = 'pasarela';
        paso.hidden = true;
        pago.hidden = false;
        pasarelaVisibleDesde = performance.now();
        dialogo.classList.add('modo-pasarela');
        titulo.setAttribute('aria-describedby', 'aviso-salida');
        textoTitulo.textContent = 'Pago seguro';
        buscar('#aviso-salida').textContent = 'Esto es una muestra: no se cobra nada';
        buscar('.cuerpo-salida').scrollTop = 0;
        titulo.focus();
      }, 1500);
    } else {
      titulo.removeAttribute('aria-describedby');
      buscar('#borrador-pedido').textContent = [
        'Hola, soy ' + compra.nombre + '.', 'Retiro: ' + citaRetiro().replace(/^(?:el|mañana) /, ''),
        ...compra.lineas.map(textoLinea), compra.nota && 'Nota: ' + compra.nota,
        totalCompra(),
      ].filter(Boolean).join('\n');
      buscar('#mensaje-pedido').classList.remove('enviada');
      buscar('#mensaje-pedido').hidden = true;
      buscar('#componer-pedido').hidden = false;
      buscar('#cerrar-chat').hidden = true;
      buscar('#escribiendo').hidden = true;
      buscar('#respuesta-pedido').hidden = true;
      enviar.hidden = false;
      enviar.disabled = false;
    }
    history.pushState({ ...history.state, pedidoPanem: true }, '');
    dialogo.showModal();
    dialogo.scrollTop = 0;
    titulo.focus();
  }

  function cerrarSalida() {
    if (enviando || cerrando || !dialogo.open) return;
    if (fasePago === 'recibido') {
      mostrarRecibo();
      return;
    }
    cerrando = true;
    detenerPago();
    history.back();
  }

  function detenerPago() {
    clearTimeout(esperaPago);
    cancelarProceso?.();
    cancelarProceso = undefined;
  }

  volver.addEventListener('click', cerrarSalida);
  buscar('#anular-paso').addEventListener('click', cerrarSalida);
  buscar('#cerrar-recibo').addEventListener('click', cerrarSalida);
  dialogo.addEventListener('cancel', evento => {
    evento.preventDefault();
    cerrarSalida();
  });
  window.addEventListener('popstate', evento => {
    if (!dialogo.open || evento.state?.pedidoPanem) return;
    if (enviando || fasePago === 'recibido') {
      history.pushState({ ...evento.state, pedidoPanem: true }, '');
      if (fasePago === 'recibido') mostrarRecibo();
      return;
    }
    detenerPago();
    const anulado = Boolean(fasePago);
    fasePago = '';
    dialogo.close();
    cerrando = false;
    if (anulado) avisoAnulado.textContent = 'No se hizo el pago. Tu bolsa sigue aquí.';
    if (irAlClub) {
      irAlClub = false;
      irClub();
    } else (bolsa.size ? origen : buscar('#titulo-caja')).focus({ preventScroll: true });
  });

  pedido.addEventListener('input', evento => {
    const campo = evento.target.id;
    if (['nombre', 'dia', 'hora'].includes(campo)) error(campo);
    if (campo === 'hora') {
      horaElegida = hora.value;
      mostrarTurnoBolsa();
    }
    if (campo === 'dia') {
      actualizarHoras(resumenVigente());
      mostrarFechaPedido();
      error('hora');
    }
  });
  pedido.addEventListener('submit', evento => {
    evento.preventDefault();
    if (!bolsa.size || dialogo.open) return;
    if (revisarRetiro() && diasSorpresa.size) return;
    if (cambioDeDia) {
      confirmarDia.focus();
      return;
    }
    const resumen = resumenVigente();
    if (!resumen.lineas.length) return;
    const instante = ahoraPedido();
    const datosRetiro = { nombre: buscar('#nombre').value.trim(), dia: fecha.value, hora: hora.value };
    const errores = validarRetiro(datosRetiro, resumen, instante);
    actualizarHoras(resumen, instante);
    const campos = ['nombre', 'dia', 'hora'];
    campos.forEach(campo => error(campo, errores[campo]));
    const primero = campos.find(campo => errores[campo]);
    if (primero) {
      const campo = buscar('#' + primero);
      const destino = campo.disabled || campo.hidden ? buscar('#error-' + primero) : campo;
      if (destino !== campo) destino.tabIndex = -1;
      (destino.closest('label') ?? destino.closest('.campo-retiro')).scrollIntoView({ block: 'nearest' });
      destino.focus({ preventScroll: true });
      return;
    }
    compra = { ...resumen, ...datosRetiro, fechaVisible: etiquetaRetiro(datosRetiro.dia, instante), nota: buscar('#nota-pedido').value.trim() };
    origen = evento.submitter ?? (datos.pasarela.activa ? abrirPago : abrirChat);
    alPagar();
    abrirSalida(origen.value);
  });

  function terminar() {
    bolsa.clear();
    diasSorpresa.clear();
    horaElegida = '';
    cambioDeDia = false;
    miniaturas.clear();
    pedido.reset();
    actualizarBolsa();
    volver.disabled = false;
  }

  function retiroSigueDisponible() {
    const instante = ahoraPedido();
    if (horarios(compra.dia, compra.sorpresa, instante).includes(compra.hora) &&
        compra.dia >= fechaMinima(compra, instante)) return true;
    revisarRetiro();
    actualizarFecha(resumenVigente());
    error('hora', 'El turno elegido ya no está disponible. Revisa el retiro de tu pedido.');
    cerrarSalida();
    return false;
  }

  pago.addEventListener('change', mostrarMedio);
  pagar.addEventListener('click', () => {
    if (fasePago !== 'pasarela' || cerrando || performance.now() - pasarelaVisibleDesde < 600) return;
    if (!retiroSigueDisponible()) return;
    fasePago = 'procesando';
    const medio = pago.querySelector('[name=medio]:checked').value === 'tarjeta' ? 'Tarjeta' : 'Transferencia';
    const controles = pago.querySelectorAll('input, #pagar');
    const estado = buscar('#estado-pago');
    estado.textContent = 'Procesando…';
    pagar.textContent = 'Procesando…';
    estado.focus();
    controles.forEach(control => { control.disabled = true; });
    cancelarProceso = demo.pagar(() => {
      cancelarProceso = undefined;
      medioRecibido = medio;
      fasePago = 'recibido';
      dialogo.classList.add('pago-recibido');
      estado.textContent = pagar.textContent = '✓ Pago aprobado';
      esperaPago = setTimeout(mostrarRecibo, 1200);
    });
  });

  function mostrarRecibo() {
    if (fasePago !== 'recibido') return;
    detenerPago();
    fasePago = '';
    dialogo.classList.remove('modo-pasarela', 'pago-recibido');
    titulo.removeAttribute('aria-describedby');
    buscar('#numero-pedido').textContent = 'Pedido N.º ' + datos.pedidoDeMuestra;
    mostrarLineas('#lineas-recibo');
    buscar('#tipo-total-recibo').textContent = compra.peso ? 'Total aproximado' : 'Total';
    buscar('#total-recibo').textContent = monto(compra.total);
    buscar('#medio-recibo').textContent = 'Pagado ' + (medioRecibido === 'Tarjeta' ? 'con tarjeta' : 'por transferencia') + ' (muestra)';
    const cita = citaRetiro();
    buscar('#retiro-recibo').textContent = 'Te esperamos ' + cita;
    buscar('#nombre-recibo').textContent = 'A nombre de ' + compra.nombre;
    pago.hidden = true;
    recibo.hidden = false;
    terminar();
    textoTitulo.textContent = 'Listo';
    buscar('#aviso-salida').textContent = 'Esto es una muestra: no se cobra nada';
    volver.hidden = true;
    buscar('.cuerpo-salida').scrollTop = 0;
    buscar('#aprobado').focus();
  }
  buscar('#cerrar-chat').addEventListener('click', cerrarSalida);
  enviar.addEventListener('click', () => {
    if (enviando || enviar.hidden || !retiroSigueDisponible()) return;
    enviando = true;
    enviar.disabled = volver.disabled = true;
    const mensaje = buscar('#mensaje-pedido');
    mensaje.textContent = buscar('#borrador-pedido').textContent;
    const meta = nodo('span', new Intl.DateTimeFormat('es-CL', {
      hour: 'numeric', minute: '2-digit', timeZone: 'America/Santiago'
    }).format(ahoraPedido()), 'meta-mensaje');
    meta.append(nodo('span', '✓✓', 'vistos'));
    mensaje.append(meta);
    mensaje.hidden = false;
    mensaje.classList.add('enviada');
    buscar('#componer-pedido').hidden = true;
    buscar('#escribiendo').hidden = false;
    buscar('#escribiendo').scrollIntoView({ block: 'nearest' });
    setTimeout(() => {
      enviando = false;
      enviar.hidden = true;
      const respuesta = buscar('#respuesta-pedido');
      const cita = citaRetiro();
      respuesta.textContent = '¡Hola, ' + compra.nombre + '! Recibimos tu pedido. Te esperamos ' +
        cita + '. Lo guardamos hasta las ' + guardadoHasta(compra.hora) + '; después se cancela.';
      buscar('#escribiendo').hidden = true;
      buscar('#cerrar-chat').hidden = false;
      respuesta.hidden = false;
      terminar();
      respuesta.tabIndex = -1;
      respuesta.focus();
      buscar('#cerrar-chat').scrollIntoView({ block: 'nearest' });
    }, 1200);
  });
  if (!basica) {
    avance.addEventListener('click', irClub);
    buscar('#timbrar').addEventListener('click', () => {
      animarAlLlegar ||= demo.timbrar();
      irAlClub = true;
      cerrarSalida();
    });
    buscar('#tarjeta-completa').addEventListener('click', () => {
      demo.mostrarCompleta();
      actualizarClub();
      buscar('#premio-club').textContent = '¡Te ganaste un pan amasado!';
    });
    unirse.addEventListener('submit', evento => {
      evento.preventDefault();
      unirse.querySelector('[role=status]').textContent = 'Listo, ya eres del club';
    });

    opcionesBolsas.append(nota(), ...sorpresas.map(articulo => {
      const control = boton(articulo.nombre);
      control.dataset.articulo = articulo.nombre;
      control.addEventListener('click', () => abrirFicha({ nombre: articulo.nombre, texto: articulo.contenido }, control));
      return control;
    }));
    opcionesBolsas.hidden = false;
    buscar('#nota-puntos-bolsas').hidden = false;
    actualizarOpcionesBolsas();
    actualizarClub();
    const unirme = buscar('#abrir-unirse');
    unirme.hidden = false;
    unirse.querySelector('h3').remove();
    unirse.append(buscar('#aviso-club'));
    unirme.addEventListener('click', () => abrirFicha({ nombre: 'Únete con tu celular', formulario: unirse }, unirme));
    buscar('#tarjeta-completa').hidden = false;
  }
  actualizarBolsa();
  refrescarSaludo();
  setInterval(revisarRetiro, 1000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) revisarRetiro();
  });
  return { cambiar, ficha, revisarRetiro, actualizarOpcionesBolsas, entrarClub() {
    actualizarClub(animarAlLlegar);
    animarAlLlegar = false;
  } };
}
