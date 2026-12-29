import { toma, archivosAlta, cuadrosDeRespaldo, cuadrosIntermedios } from './paradas.js';

export const urlCuadro = (numero, formato = toma) =>
  'img/' + (formato.carpeta ?? 'v') + '/' + String(toma.archivo(numero)).padStart(3, '0') + '.webp';

export const urlAlta = (id, formato = toma) =>
  'img/alta/' + id + (formato === toma ? '' : '-h') + '.webp';
const fijos = cuadrosDeRespaldo;
const protegidos = new Set([...fijos, ...cuadrosIntermedios]);
const maximo = protegidos.size + (globalThis.navigator?.deviceMemory >= 8 ? 28 : 16);
const ventana = [0, 1, -1, 2, 3, 4, -2, 5, 6, 7, 8, -3, 9, 10, 11, 12, 13, 14];
const maximoEnParalelo = 6;
const esperas = [1000, 3000, 8000];

export function pasoDeCarga(conexion) {
  return conexion?.saveData || ['slow-2g', '2g', '3g'].includes(conexion?.effectiveType) ? 3 : 1;
}

export function crearSelectorDeToma(vertical, ancha, ahorrarDatos) {
  let elegida;
  let buscarAncha;
  return apaisada => {
    if (ahorrarDatos && elegida) return elegida;
    if (ahorrarDatos) buscarAncha ??= apaisada;
    if (ancha && (ahorrarDatos ? buscarAncha : apaisada)) {
      const disponible = ancha.prepararPortada();
      if (disponible === undefined) return;
      elegida = disponible ? ancha : vertical;
    } else {
      elegida = vertical;
    }
    return elegida;
  };
}

export function planDeCarga(numero, sentido, alta, conexion) {
  const paso = pasoDeCarga(conexion);
  const offsets = [0, 1, 2, -1, 3, -2, 5, 8, 13, 21, 34];
  const bloque = n => Math.floor((n - 1) / paso);
  const primero = 1 + bloque(numero) * paso;
  const cercanos = offsets.map(offset => primero + offset * paso * sentido)
    .filter(n => n >= 1 && n <= toma.total)
    .map(n => fijos.find(fijo => bloque(fijo) === bloque(n)) ?? n);
  return [...new Set([1, ...(paso === 1 && alta ? [alta] : []), ...cercanos, ...fijos])];
}

export function cargarCuadros(alCambiar, conexion = globalThis.navigator?.connection, formato = toma, alCargar = globalThis.fetch, turnos = new Set(), alCargarPortada) {
  const imagenes = new Map();
  const altas = new Map();
  const pendientes = new Set();
  const fallidos = new Map();
  const reintentos = new Set();
  const bajadas = new Map();
  let direccion = 1;
  let fondo = false;
  let enFondo = 0;
  let activo = false;
  let objetivo = 1;
  let cola = [];

  function activar() {
    if (activo) return;
    activo = true;
    globalThis.addEventListener?.('online', alVolverEnLinea);
  }

  function alVolverEnLinea() {
    for (const [clave, fallo] of fallidos) {
      if (pendientes.has(clave) || reintentos.has(clave)) continue;
      clearTimeout(fallo.temporizador);
      reintentos.add(clave);
    }
    avanzarCola();
  }

  function registrarFallo(clave) {
    const intentos = (fallidos.get(clave)?.intentos ?? 0) + 1;
    const fallo = { intentos };
    fallidos.set(clave, fallo);
    const espera = esperas[intentos - 1];
    if (espera === undefined) return;
    fallo.temporizador = setTimeout(() => {
      fallo.temporizador = undefined;
      reintentos.add(clave);
      avanzarCola();
    }, espera);
  }

  function masLejano() {
    let lejano;
    for (const n of imagenes.keys()) {
      if (!protegidos.has(n) && (lejano === undefined || Math.abs(n - objetivo) > Math.abs(lejano - objetivo))) lejano = n;
    }
    return lejano;
  }

  function liberar() {
    while (imagenes.size > maximo) {
      const lejano = masLejano();
      if (lejano === undefined) return;
      imagenes.get(lejano).close();
      imagenes.delete(lejano);
    }
  }

  // Cada cuadro se baja una sola vez; después solo se decodifica desde la memoria.
  function bajar(numero, opciones) {
    if (!bajadas.has(numero)) {
      const bajada = alCargar(urlCuadro(numero, formato), opciones).then(respuesta => {
        if (!respuesta.ok) throw new Error('Imagen no disponible');
        return respuesta.blob();
      });
      bajadas.set(numero, bajada);
      bajada.catch(() => bajadas.delete(numero));
    }
    return bajadas.get(numero);
  }

  function siguienteDeFondo() {
    let mejor;
    let costo = Infinity;
    for (let n = 1; n <= toma.total; n++) {
      if (bajadas.has(n) || n === 1) continue;
      const distancia = (n - objetivo) * direccion;
      const suyo = distancia >= 0 ? distancia : -distancia * 3;
      if (suyo < costo) { mejor = n; costo = suyo; }
    }
    return mejor;
  }

  function bajarDeFondo() {
    while (fondo && activo && enFondo < 4) {
      const numero = siguienteDeFondo();
      if (numero === undefined) { fondo = false; return; }
      enFondo++;
      bajar(numero, { priority: 'low' }).then(() => {
        enFondo--;
        bajarDeFondo();
      }, () => {
        enFondo--;
        setTimeout(bajarDeFondo, 3000);
      });
    }
  }

  async function cargar(clave, url, cache) {
    const turno = Symbol();
    turnos.add(turno);
    pendientes.add(clave);
    try {
      const opciones = { priority: clave === 1 ? 'high' : cuadrosIntermedios.includes(clave) ? 'low' : 'auto' };
      const alternativa = url.replace(/\.webp$/, '.avif');
      let avif;
      if (typeof clave === 'string' && archivosAlta.has(alternativa.split('/').at(-1))) {
        try {
          const respuesta = await alCargar(alternativa, opciones);
          if (respuesta.ok) avif = await createImageBitmap(await respuesta.blob());
        } catch { /* WebP de respaldo */ }
      }
      const guardada = typeof clave === 'number' && clave !== 1 ? await bajar(clave, opciones) : undefined;
      const respuesta = avif || guardada ? undefined : await alCargar(url, opciones);
      if (respuesta && !respuesta.ok) throw new Error('Imagen no disponible');
      let contenido = guardada;
      const longitud = Number(respuesta?.headers?.get('Content-Length'));
      if (clave === 1 && alCargarPortada && longitud > 0 && respuesta.body) {
        const lector = respuesta.body.getReader();
        const partes = [];
        let bytes = 0;
        for (;;) {
          const { done, value } = await lector.read();
          if (done) break;
          partes.push(value);
          bytes += value.byteLength;
          alCargarPortada(Math.min(bytes / longitud, .99), formato);
        }
        contenido = new Blob(partes);
      } else if (respuesta) contenido = await respuesta.blob();
      const imagen = avif ?? await createImageBitmap(contenido);
      if (clave === 1) alCargarPortada?.(1, formato);
      fallidos.delete(clave);
      cache.set(clave, imagen);
      if (cache === imagenes) liberar();
    } catch {
      if (clave === 1) alCargarPortada?.(null, formato);
      if (activo) registrarFallo(clave);
    } finally {
      pendientes.delete(clave);
      turnos.delete(turno);
      avanzarCola();
      alCambiar();
    }
  }

  function avanzarCola() {
    while (activo && (reintentos.size || cola.length) && turnos.size < maximoEnParalelo) {
      if (pendientes.has(1) && !fallidos.has(1) && cola[0] !== destinoPrioritario) break;
      const reintentar = reintentos.size > 0;
      const clave = reintentar ? reintentos.values().next().value : cola.shift();
      reintentos.delete(clave);
      const alta = typeof clave === 'string';
      const cache = alta ? altas : imagenes;
      if (!reintentar && !alta && !protegidos.has(clave) && imagenes.size >= maximo &&
          Math.abs(clave - objetivo) >= Math.abs(masLejano() - objetivo)) continue;
      if (!cache.has(clave) && !pendientes.has(clave) && (reintentar || !fallidos.has(clave))) {
        cargar(clave, alta ? urlAlta(clave, formato) : urlCuadro(clave, formato), cache);
      }
    }
  }

  let destinoPrioritario;
  return {
    pausar() {
      activo = false;
      globalThis.removeEventListener?.('online', alVolverEnLinea);
      for (const [clave, fallo] of fallidos) {
        clearTimeout(fallo.temporizador);
        if (fallo.intentos <= esperas.length) fallidos.delete(clave);
      }
      reintentos.clear();
      cola = [];
    },
    prepararPortada() {
      activar();
      cola = [1];
      avanzarCola();
      if (imagenes.has(1)) return true;
      if (fallidos.get(1)?.intentos > esperas.length) return false;
    },
    // Con buena conexión deja todo el recorrido en memoria para no esperar la red al moverse.
    bajarTodo() {
      if (pasoDeCarga(conexion) > 1) return;
      fondo = true;
      bajarDeFondo();
    },
    buscar(numero, sentido, alta, destino) {
      activar();
      direccion = sentido < 0 ? -1 : 1;
      objetivo = numero;
      destinoPrioritario = destino;
      const plan = planDeCarga(numero, sentido, alta, conexion);
      const muestras = destino === undefined ? cuadrosIntermedios : cuadrosIntermedios
        .filter(n => n >= Math.min(numero, destino) && n <= Math.max(numero, destino))
        .sort((a, b) => Math.abs(a - numero) - Math.abs(b - numero));
      const siguientes = sentido < 0 ? fijos.filter(n => n < numero).reverse() : fijos.filter(n => n > numero);
      const cercanos = bajadas.has(numero) && !fallidos.has(numero) && bajadas.size > 40 ?
        [...(alta ? [alta] : []), ...ventana.map(n => numero + n * direccion).filter(n => n >= 1 && n <= toma.total)] :
        plan.slice(0, 6);
      cola = [...new Set([...(destino === undefined ? [1] : [destino]), numero, ...cercanos,
        ...siguientes.slice(0, 2), ...(destino === undefined ? [] : muestras)])];
      avanzarCola();
    },
    imagen(numero, alta, conservarSiFalla = false, pintado) {
      if (alta && altas.has(alta)) return { imagen: altas.get(alta), cuadro: numero, alta: true };
      if (conservarSiFalla && fallidos.has(numero)) return undefined;
      if (imagenes.has(numero)) return { imagen: imagenes.get(numero), cuadro: numero };
      let mejor;
      // En movimiento se avanza desde lo ya pintado: nunca se muestra un cuadro anterior ni uno adelantado.
      if (Number.isInteger(numero) && Number.isInteger(pintado)) {
        const paso = numero < pintado ? 1 : -1;
        for (let n = numero; n !== pintado + paso; n += paso) {
          if (imagenes.has(n)) return { imagen: imagenes.get(n), cuadro: n };
        }
      }
      for (const n of imagenes.keys()) {
        if (mejor === undefined || Math.abs(n - numero) < Math.abs(mejor - numero) ||
            (Math.abs(n - numero) === Math.abs(mejor - numero) && n < mejor)) mejor = n;
      }
      return mejor === undefined ? undefined : { imagen: imagenes.get(mejor), cuadro: mejor };
    },
  };
}
