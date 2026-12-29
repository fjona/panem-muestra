export const ordenTramos = [
  'porton', 'patio', 'giro-bebidas', 'bebidas', 'giro-verduras', 'verduras', 'vuelta', 'puerta',
  'pasillo', 'giro-pan', 'pan', 'amasado', 'horno', 'pan-listo',
  'giro-fiambreria', 'fiambreria', 'giro-dulces', 'dulces', 'giro-tortas',
  'tortas', 'bolsas', 'caja', 'club', 'mesa',
];

export function crearTramos(cantidades, basica = false) {
  const escenas = new Map();
  const archivos = [0];
  const cortes = [];
  let original = 1;
  for (const nombre of ordenTramos) {
    const cantidad = cantidades[nombre];
    if (!Number.isInteger(cantidad) || cantidad < 1) throw new Error('Tramo sin cuadros: ' + nombre);
    if (!basica || !['bolsas', 'club'].includes(nombre)) {
      if (archivos.length > 1 && archivos.at(-1) + 1 !== original) cortes.push(archivos.length - .5);
      escenas.set(nombre, { inicio: archivos.length, cantidad });
      for (let i = 0; i < cantidad; i++) archivos.push(original + i);
    }
    original += cantidad;
  }
  return {
    total: archivos.length - 1, cortes,
    archivo: cuadro => archivos[cuadro],
    cuadro(nombre, fraccion) {
      const { inicio, cantidad } = escenas.get(nombre);
      return inicio + Math.round(fraccion * (cantidad - 1));
    },
  };
}
