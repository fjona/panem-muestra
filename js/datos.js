// Grupo, nombre, singular opcional y precios de ejemplo por formato.
export const verduleria = [
  ['Frutas', 'Paltas', 'palta', { kilo: 5500 }],
  ['Frutas', 'Limones', 'limón', { kilo: 1600 }],
  ['Frutas', 'Naranjas', 'naranja', { kilo: 1400 }],
  ['Frutas', 'Plátanos', 'plátano', { kilo: 1600 }],
  ['Frutas', 'Manzanas', 'manzana', { kilo: 1800 }],
  ['Frutas', 'Uvas', 'uva', { kilo: 2500 }],
  ['Frutas', 'Sandía', 'sandía', { entera: 5000, media: 2600 }],
  ['Frutas', 'Melones', 'melón', { unidad: 2500 }],
  ['Frutas', 'Piñas', 'piña', { unidad: 2900 }],
  ['Verduras', 'Tomates', 'tomate', { kilo: 1800 }],
  ['Verduras', 'Papas', 'papa', { kilo: 1300 }],
  ['Verduras', 'Cebollas', 'cebolla', { kilo: 1300 }],
  ['Verduras', 'Zanahorias', 'zanahoria', { kilo: 1200 }],
  ['Verduras', 'Lechugas', 'lechuga', { unidad: 1200 }],
  ['Verduras', 'Repollos', 'repollo', { unidad: 1600 }],
  ['Verduras', 'Brócolis', 'brócoli', { unidad: 1500 }],
  ['Verduras', 'Choclos', 'choclo', { unidad: 750 }],
  ['Verduras', 'Zapallos italianos', 'zapallo italiano', { unidad: 700 }],
  ['Verduras', 'Pimentones', 'pimentón', { unidad: 900 }],
  ['Verduras', 'Pepinos', 'pepino', { unidad: 650 }],
  ['Verduras', 'Cilantro', 'cilantro', { atado: 650 }],
  ['Verduras', 'Perejil', 'perejil', { atado: 650 }],
  ['Verduras', 'Espinaca', 'espinaca', { atado: 1100 }],
  ['Verduras', 'Acelga', 'acelga', { atado: 1100 }],
  ['Huevos', 'Huevos de color', 'huevo de color', { mediaDocena: 1700, docena: 3200, bandeja: 7500 }],
];

export const datos = {
  version: 'propuesta',
  "nombre": "Panem",
  "rubro": "Panadería y pastelería",
  "direccion": "Av. Quilín 3115, Macul",
  "horaApertura": "7:00",
  "horaCierre": "20:00", // Según su Instagram (29-12-2026). También abre sábado y domingo: por confirmar.
  primerRetiro: '7:30',
  ultimoRetiro: '18:00',
  horasDeGuarda: 2, // Sin pago previo, el pedido se cancela después.
  topeDeGuarda: '19:00', // Deja una hora antes del cierre para venderlo en el local.
  "diasCerrados": ["2027-01-01"], // Fechas de feriados por confirmar con el local.
  get horario() { return `Lunes a viernes, de ${this.horaApertura} a ${this.horaCierre}`; },
  "dias": [1, 2, 3, 4, 5],
  "telefono": "9 4659 8191",
  "whatsapp": "56946598191",
  "instagram": "@panem.cl",
  "instagramUrl": "https://www.instagram.com/panem.cl/",
  "google": {
    "nota": 4.7,
    "opiniones": 83,
    "enlace": "https://www.google.com/maps/place/Panem,+panader%C3%ADa+y+pasteler%C3%ADa/@-33.4850595,-70.6011664,17z/data=!4m6!3m5!1s0x9662d16323528843:0x1fceb184fef92a49!8m2!3d-33.4850595!4d-70.6011664!16s%2Fg%2F11v5bb9cqh"
  },
  "productos": {
    "Pan": [
      "Masa madre",
      "Dobladitas",
      "Ciabatta",
      "Pan amasado",
      "Galletón red velvet"
    ],
    "Pastelería": [
      "Pie de limón",
      "Torta Amor",
      "Torta holandesa"
    ],
    Verduras: verduleria.map(([, nombre]) => nombre),
    Fiambrería: ['Queso', 'Jamón', 'Salchichón', 'Mantequilla'],
    Bebidas: ['Agua sin gas', 'Agua con gas', 'Bebida cola', 'Bebida naranja', 'Bebida limón', 'Néctar de fruta'],
    'Dulces y empanadas': ['Empanada de pino', 'Empanada de queso', 'Tartaleta de frutas', 'Rollo de canela', 'Croissant'],
  },
  // Los pesos se configuran en gramos. Los demás formatos cuentan piezas.
  cantidades: {
    unidad: { minimo: 1, paso: 1, maximo: 30 },
    Verduras: { kilo: { minimo: 1000, paso: 500, maximo: 5000 } },
    Fiambrería: { kilo: { minimo: 200, paso: 50, maximo: 5000 } },
  },
  ofertas: [{ producto: 'Empanada de pino', precioAnterior: 2400, precioOferta: 2100, texto: 'Oferta de ejemplo' }],
  pedidoDeMuestra: '0001',
  pasarela: { activa: true, nombre: 'Pasarela del local' },
  ventas: {
    'Pan amasado': { unidad: 500 },
    Dobladitas: { unidad: 350 },
    Ciabatta: { unidad: 1500 },
    'Masa madre': { unidad: 3500 },
    'Pie de limón': { trozo: 2500, entera: 18900 },
    'Torta Amor': { trozo: 2900, entera: 24900 },
    'Torta holandesa': { trozo: 2900, entera: 24900 },
    'Galletón red velvet': { unidad: 1800 },
    'Agua sin gas': { unidad: 1000 },
    'Agua con gas': { unidad: 1100 },
    'Bebida cola': { unidad: 1500 },
    'Bebida naranja': { unidad: 1500 },
    'Bebida limón': { unidad: 1500 },
    'Néctar de fruta': { unidad: 1600 },
    Queso: { kilo: 9200 },
    Jamón: { kilo: 7800 },
    Salchichón: { kilo: 8600 },
    Mantequilla: { unidad: 2900 },
    'Empanada de pino': { unidad: 2400 },
    'Empanada de queso': { unidad: 1900 },
    'Tartaleta de frutas': { unidad: 2200 },
    'Rollo de canela': { unidad: 1800 },
    Croissant: { unidad: 1700 },
    ...Object.fromEntries(verduleria.map(([, nombre, , ventas]) => [nombre, ventas])),
  },
  sorpresas: [
    { nombre: 'Chica', precio: 2990, valor: 6000, cupos: 5, contenido: 'Puede traer pan y un pastel.' },
    { nombre: 'Mediana', precio: 4990, valor: 10000, cupos: 3, contenido: 'Puede traer varios panes, pasteles y verduras.' },
    { nombre: 'Grande', precio: 7990, valor: 16000, cupos: 2, contenido: 'Puede traer una selección de panes, pasteles y verduras para compartir.' },
  ],
  retiroSorpresas: '17:00 a 18:00',
  club: { meta: 10, premio: 'Pan amasado de regalo', sellosDeMuestra: 4 },
  "adicional": "Frutas y verduras"
};

export const basica = datos.version === 'basica' ||
  globalThis.name === 'basica';
