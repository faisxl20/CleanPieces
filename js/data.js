// Datos centrales de LegoClean v3: 100.000 piezas totales, escala ajustada para herramientas y figuras.

export const LEGO_PALETTE = [
  0xd92323, // Rojo clásico
  0x1b5fd1, // Azul cobalto
  0xf5c400, // Amarillo LEGO
  0x1f8a4c, // Verde bosque
  0xe86a17, // Naranja vivo
  0xf2f0eb, // Blanco ABS
  0x7c3aed, // Violeta ladrillo
  0x0ea5a4, // Turquesa
];

export const ROOMS = [
  {
    id: 'habitacion',
    step: 'SALA 01',
    name: 'Habitación',
    brickCount: 2500,
    brickValue: 1,
    width: 14,
    depth: 13,
    height: 3.8,
    wallColor: 0xf4ebd9,
    lowerWallColor: 0xe2d4ba,
    floorColor: 0xc99c6b,
    fogColor: 0xefe7d8,
    fogDensity: 0.014,
    accentColor: 0x3b82c4,
    ambient: 0xfff5e4,
    sunIntensity: 1.25,
    doorStyle: 'wood',
    figures: ['patito', 'coche', 'casa_arbol'],
  },
  {
    id: 'salon',
    step: 'SALA 02',
    name: 'Salón',
    brickCount: 10000,
    brickValue: 2,
    width: 18,
    depth: 15,
    height: 4.2,
    wallColor: 0xede7dc,
    lowerWallColor: 0xd8cec0,
    floorColor: 0x9b6b43,
    fogColor: 0xe8e0d2,
    fogDensity: 0.012,
    accentColor: 0x2f6f5e,
    ambient: 0xfff0dc,
    sunIntensity: 1.18,
    doorStyle: 'living',
    figures: ['perro_robot', 'barco_pirata', 'castillo'],
  },
  {
    id: 'jugueteria',
    step: 'SALA 03',
    name: 'Juguetería',
    brickCount: 27500,
    brickValue: 3,
    width: 22,
    depth: 19,
    height: 4.9,
    wallColor: 0xf8f6f0,
    lowerWallColor: 0xe6dfd2,
    floorColor: 0xe8e2d5,
    fogColor: 0xf0f4f8,
    fogDensity: 0.009,
    accentColor: 0xd92323,
    ambient: 0xf8fbff,
    sunIntensity: 1.3,
    doorStyle: 'store',
    figures: ['trex', 'noria', 'cohete'],
  },
  {
    id: 'fabrica',
    step: 'SALA 04',
    name: 'Fábrica de LEGO',
    brickCount: 60000,
    brickValue: 5,
    width: 28,
    depth: 24,
    height: 6.4,
    wallColor: 0xd7dce2,
    lowerWallColor: 0x9ca5b0,
    floorColor: 0x7b828c,
    fogColor: 0xd5dde6,
    fogDensity: 0.008,
    accentColor: 0xf5c400,
    ambient: 0xeef4ff,
    sunIntensity: 1.32,
    doorStyle: 'factory',
    figures: ['mecha', 'dragon', 'estacion'],
  },
];

export const TOOLS = [
  {
    id: 'mano',
    name: 'Mano',
    shortDesc: 'Recoges piezas de una en una con precisión.',
    price: 0,
    baseCap: 20,
    baseReach: 3.0,
    baseRadius: 0.46,
    baseBatch: 1,
    baseCooldown: 0.13,
    mode: 'pick',
    upgrades: [
      { id: 'cap', name: 'Puño más firme', desc: '+12 de capacidad por nivel', costs: [30, 75, 160, 320], perLevel: 12, quickAvailable: true },
      { id: 'speed', name: 'Reflejos ágiles', desc: '+28% rapidez al recoger', costs: [35, 90, 190, 380], perLevel: 0.28, quickAvailable: true },
      { id: 'precision', name: 'Pinza de precisión', tag: 'Especial', desc: '+25% prob. de recoger 1 pieza cercana extra y +14% valor en caja', costs: [65, 160, 340, 650], perLevel: 0.25, quickAvailable: false },
    ],
  },
  {
    id: 'cubo',
    name: 'Cubo',
    shortDesc: 'Recoges un buen puñado de golpe.',
    price: 120,
    baseCap: 90,
    baseReach: 3.4,
    baseRadius: 1.05,
    baseBatch: 8,
    baseCooldown: 0.2,
    mode: 'scoop',
    upgrades: [
      { id: 'cap', name: 'Cubo hondo', desc: '+45 de capacidad por nivel', costs: [110, 260, 560, 1100], perLevel: 45, quickAvailable: true },
      { id: 'power', name: 'Borde ancho', desc: '+5 piezas por recogida y +18% área', costs: [130, 310, 680, 1350], perLevel: 5, quickAvailable: true },
      { id: 'sort', name: 'Rejilla clasificadora', tag: 'Especial', desc: '+15% dinero extra al vender piezas recogidas con el cubo', costs: [220, 520, 1100, 2100], perLevel: 0.15, quickAvailable: false },
    ],
  },
  {
    id: 'escoba',
    name: 'Escoba y recogedor',
    shortDesc: 'Barres montones enteros en área con rapidez.',
    price: 850,
    baseCap: 320,
    baseReach: 4.0,
    baseRadius: 1.75,
    baseBatch: 28,
    baseCooldown: 0.18,
    mode: 'sweep',
    upgrades: [
      { id: 'cap', name: 'Recogedor XL', desc: '+140 de capacidad por nivel', costs: [480, 1050, 2200, 4400], perLevel: 140, quickAvailable: true },
      { id: 'power', name: 'Cerdas dobles', desc: '+14 piezas por barrido y +20% área', costs: [560, 1250, 2600, 5200], perLevel: 14, quickAvailable: true },
      { id: 'momentum', name: 'Barrido fluido', tag: 'Especial', desc: '+10% velocidad al caminar barriendo y -15% pausa entre barridos', costs: [780, 1700, 3500, 6800], perLevel: 0.1, quickAvailable: false },
    ],
  },
  {
    id: 'aspiradora_mano',
    name: 'Aspiradora de mano',
    shortDesc: 'Aspira chorros de piezas a distancia en cono.',
    price: 4200,
    baseCap: 1100,
    baseReach: 5.8,
    baseRadius: 2.2,
    baseBatch: 34,
    baseCooldown: 0.065,
    mode: 'vacuum',
    upgrades: [
      { id: 'cap', name: 'Depósito reforzado', desc: '+450 de capacidad por nivel', costs: [1900, 4100, 8200, 15500], perLevel: 450, quickAvailable: true },
      { id: 'power', name: 'Turbina compacta', desc: '+18 piezas/ciclo y +20% alcance', costs: [2200, 4800, 9600, 18000], perLevel: 18, quickAvailable: true },
      { id: 'vortex', name: 'Boquilla ciclónica', tag: 'Especial', desc: 'Ensancha el cono de aspirado (+28% radio frontal por nivel)', costs: [3100, 6800, 13500, 25000], perLevel: 0.28, quickAvailable: false },
    ],
  },
  {
    id: 'aspiradora_industrial',
    name: 'Aspiradora industrial / Carro',
    shortDesc: 'Succión masiva capaz de tragar dunas de piezas.',
    price: 18000,
    baseCap: 3500,
    baseReach: 7.8,
    baseRadius: 3.4,
    baseBatch: 95,
    baseCooldown: 0.055,
    mode: 'industrial',
    upgrades: [
      { id: 'cap', name: 'Tolva de fábrica', desc: '+1.400 de capacidad por nivel', costs: [8500, 18000, 36000, 68000], perLevel: 1400, quickAvailable: true },
      { id: 'power', name: 'Motor ciclónico', desc: '+55 piezas/ciclo y +22% radio', costs: [9800, 21000, 42000, 78000], perLevel: 55, quickAvailable: true },
      { id: 'turbo_cart', name: 'Ruedas motorizadas', tag: 'Especial', desc: '+12% velocidad con el carro y succión lateral pasiva al moverte', costs: [12500, 26000, 52000, 95000], perLevel: 0.12, quickAvailable: false },
    ],
  },
];

export const CHAR_UPGRADES = [
  {
    id: 'moveSpeed',
    name: 'Zapatillas antideslizantes',
    desc: '+16% velocidad al caminar en todas las salas.',
    costs: [90, 320, 1100, 3600, 11000],
    perLevel: 0.16,
    quickAvailable: true,
  },
  {
    id: 'buildSpeed',
    name: 'Manual ilustrado',
    desc: '+35% velocidad al armar figuras en la mesa.',
    costs: [110, 400, 1400, 4500, 13500],
    perLevel: 0.35,
    quickAvailable: true,
  },
  {
    id: 'reach',
    name: 'Brazos extensibles / Imán',
    desc: '+18% alcance y radio de recogida general.',
    costs: [130, 480, 1650, 5200, 16000],
    perLevel: 0.18,
    quickAvailable: true,
  },
  {
    id: 'boxBonus',
    name: 'Clasificación por color',
    tag: 'Taller',
    desc: '+15% de pago adicional al depositar piezas en la Caja.',
    costs: [240, 850, 2800, 8800, 24000],
    perLevel: 0.15,
    quickAvailable: false,
  },
  {
    id: 'figureBonus',
    name: 'Acabado de vitrina',
    tag: 'Taller',
    desc: '+0.25 al multiplicador de venta de figuras terminadas.',
    costs: [380, 1350, 4400, 14000],
    perLevel: 0.25,
    quickAvailable: false,
  },
  {
    id: 'doubleSnap',
    name: 'Encaje experto',
    tag: 'Taller',
    desc: '+8% de probabilidad por nivel de que cada pieza cuente doble al montar.',
    costs: [440, 1600, 5200, 16500],
    perLevel: 0.08,
    quickAvailable: false,
  },
];

export const FIGURES = {
  patito: {
    id: 'patito',
    roomId: 'habitacion',
    name: 'Patito LEGO',
    cost: 500,
    desc: 'Clásico patito amarillo de bloques. Ideal para arrancar con buen pago.',
  },
  coche: {
    id: 'coche',
    roomId: 'habitacion',
    name: 'Coche de Carreras',
    cost: 850,
    desc: 'Bólido rojo con alerón y cabina abierta. Gran equilibrio coste/pago.',
  },
  casa_arbol: {
    id: 'casa_arbol',
    roomId: 'habitacion',
    name: 'Casa del Árbol',
    cost: 1300,
    desc: 'Tronco alto, copa verde y caseta de madera. Máxima recompensa en la habitación.',
  },
  perro_robot: {
    id: 'perro_robot',
    roomId: 'salon',
    name: 'Perro Robot',
    cost: 2200,
    desc: 'Mascota mecánica articulada en gris, azul y visor brillante.',
  },
  barco_pirata: {
    id: 'barco_pirata',
    roomId: 'salon',
    name: 'Barco Pirata',
    cost: 3600,
    desc: 'Casco de madera, mástil central y velas desplegadas.',
  },
  castillo: {
    id: 'castillo',
    roomId: 'salon',
    name: 'Castillo Medieval',
    cost: 5400,
    desc: 'Fortaleza con cuatro torres almenadas, portón y estandartes.',
  },
  trex: {
    id: 'trex',
    roomId: 'jugueteria',
    name: 'T-Rex',
    cost: 6500,
    desc: 'Dinosaurio verde articulado con mandíbula abierta y cola larga.',
  },
  noria: {
    id: 'noria',
    roomId: 'jugueteria',
    name: 'Noria de Feria',
    cost: 10000,
    desc: 'Gran rueda multicolor sobre estructura metálica con cabinas.',
  },
  cohete: {
    id: 'cohete',
    roomId: 'jugueteria',
    name: 'Cohete Espacial',
    cost: 14500,
    desc: 'Lanzadera alta blanca y roja con propulsores laterales.',
  },
  mecha: {
    id: 'mecha',
    roomId: 'fabrica',
    name: 'Mecha Gigante',
    cost: 14000,
    desc: 'Exoesqueleto blindado con cabina central y hombreras pesadas.',
  },
  dragon: {
    id: 'dragon',
    roomId: 'fabrica',
    name: 'Dragón Imperial',
    cost: 22000,
    desc: 'Dragón carmesí y dorado con grandes alas desplegadas.',
  },
  estacion: {
    id: 'estacion',
    roomId: 'fabrica',
    name: 'Estación Espacial',
    cost: 32000,
    desc: 'Complejo orbital modular con paneles solares azules y torre central.',
  },
};

export const BLESSINGS = [
  {
    id: 'bolsillos',
    name: 'Bolsillos sin Fondo',
    rarity: 'comun',
    rarityLabel: 'Común',
    weight: 10,
    desc: 'Duplica (×2) la capacidad máxima de tu herramienta actual y de todas las que compres.',
  },
  {
    id: 'maestro',
    name: 'Manos de Maestro Constructor',
    rarity: 'comun',
    rarityLabel: 'Común',
    weight: 10,
    desc: 'Duplica (×2) la velocidad de montaje al mantener E en la mesa.',
  },
  {
    id: 'botas',
    name: 'Botas Turbo',
    rarity: 'comun',
    rarityLabel: 'Común',
    weight: 10,
    desc: '+45% de velocidad de movimiento permanente en todas las salas.',
  },
  {
    id: 'iman',
    name: 'Imán de Plástico',
    rarity: 'comun',
    rarityLabel: 'Común',
    weight: 10,
    desc: '+50% de alcance y área de recogida en todas las herramientas.',
  },
  {
    id: 'descuento',
    name: 'Descuento de Fábrica',
    rarity: 'poco_comun',
    rarityLabel: 'Poco común',
    weight: 6,
    desc: 'Reduce un 30% el coste de todas las herramientas y mejoras el resto de la partida.',
  },
  {
    id: 'caja_oro',
    name: 'Caja de Oro',
    rarity: 'poco_comun',
    rarityLabel: 'Poco común',
    weight: 6,
    desc: 'Bono de dinero inmediato y +60% de valor en todas las piezas depositadas en la caja.',
  },
  {
    id: 'coleccionista',
    name: 'Comprador Coleccionista',
    rarity: 'poco_comun',
    rarityLabel: 'Poco común',
    weight: 6,
    desc: 'Las figuras terminadas suman +1.0 adicional a su multiplicador de venta (×3.5 base).',
  },
  {
    id: 'fantasma',
    name: 'Piezas Fantasma',
    rarity: 'rara',
    rarityLabel: 'Rara',
    weight: 3,
    desc: '30% de probabilidad de que cada pieza colocada durante el montaje cuente doble.',
  },
  {
    id: 'radar',
    name: 'Radar de la Última Pieza',
    rarity: 'rara',
    rarityLabel: 'Rara',
    weight: 3,
    desc: 'Cuando queda menos del 15% de piezas en una sala, emiten un haz de luz visible +25% a todo el dinero.',
  },
  {
    id: 'arquitecto',
    name: 'El Arquitecto Supremo',
    rarity: 'mitica',
    rarityLabel: 'Mítica',
    weight: 0,
    desc: 'Capacidad ×3, movimiento y montaje ×2, todo el dinero ×2, y las piezas cercanas vuelan solas al caminar.',
  },
];

export function rollBlessings() {
  const chosen = [];
  const mythic = BLESSINGS.find((b) => b.id === 'arquitecto');
  const pool = BLESSINGS.filter((b) => b.id !== 'arquitecto');

  if (Math.random() < 0.04) {
    chosen.push(mythic);
  }

  const available = [...pool];
  while (chosen.length < 3 && available.length > 0) {
    const totalW = available.reduce((s, b) => s + b.weight, 0);
    let r = Math.random() * totalW;
    let idx = 0;
    for (let i = 0; i < available.length; i++) {
      r -= available[i].weight;
      if (r <= 0) {
        idx = i;
        break;
      }
    }
    chosen.push(available.splice(idx, 1)[0]);
  }

  for (let i = chosen.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chosen[i], chosen[j]] = [chosen[j], chosen[i]];
  }
  return chosen;
}

export function generateFigureBlueprint(figureId) {
  const map = new Map();
  const put = (x, y, z, c) => {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rz = Math.round(z);
    if (ry < 0) return;
    map.set(`${rx},${ry},${rz}`, { x: rx, y: ry, z: rz, c });
  };
  const box = (x0, x1, y0, y1, z0, z1, c) => {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        for (let z = z0; z <= z1; z++) {
          put(x, y, z, c);
        }
      }
    }
  };

  const Y = 0xf5c400, O = 0xe86a17, R = 0xd92323, B = 0x1b5fd1, G = 0x1f8a4c;
  const W = 0xf2f0eb, K = 0x252a33, BR = 0x7c4a26, GR = 0x9aa2ad, DG = 0x565e69, GD = 0xf0b429, CY = 0x22c7e5;

  switch (figureId) {
    case 'patito':
      box(-1, -1, 0, 0, -1, 1, O);
      box(1, 1, 0, 0, -1, 1, O);
      box(-2, 2, 1, 3, -2, 2, Y);
      box(-1, 1, 2, 3, -3, -3, Y);
      box(-1, 1, 4, 4, -3, -3, Y);
      box(-1, 1, 4, 6, 1, 3, Y);
      put(-1, 5, 3, K); put(1, 5, 3, K);
      box(-1, 1, 4, 4, 4, 5, O);
      break;
    case 'coche':
      box(-3, -2, 0, 1, -3, -2, K); box(2, 3, 0, 1, -3, -2, K);
      box(-3, -2, 0, 1, 2, 3, K); box(2, 3, 0, 1, 2, 3, K);
      box(-2, 2, 1, 2, -4, 4, R);
      box(-2, 2, 1, 1, 5, 5, R);
      box(-1, 1, 3, 3, -1, 1, CY);
      box(-1, 1, 3, 4, -2, -1, W);
      put(-2, 3, -4, K); put(2, 3, -4, K);
      box(-3, 3, 4, 4, -4, -4, Y);
      break;
    case 'casa_arbol':
      box(-1, 1, 0, 4, -1, 1, BR);
      box(-3, 3, 5, 5, -3, 3, 0xa86f3e);
      box(-2, 2, 6, 8, -2, 2, BR);
      box(-1, 1, 6, 7, 2, 2, Y);
      box(-3, 3, 9, 9, -2, 2, R);
      box(-2, 2, 10, 10, -1, 1, R);
      box(-4, -3, 6, 8, -2, 2, G);
      box(3, 4, 6, 8, -2, 2, G);
      box(-3, 3, 7, 9, -4, -3, G);
      break;
    case 'perro_robot':
      box(-2, -2, 0, 2, -3, -2, DG); box(2, 2, 0, 2, -3, -2, DG);
      box(-2, -2, 0, 2, 2, 3, DG); box(2, 2, 0, 2, 2, 3, DG);
      box(-2, 2, 3, 5, -3, 3, GR);
      box(-1, 1, 4, 5, -1, 1, B);
      box(0, 0, 5, 7, -4, -4, Y);
      box(-2, 2, 5, 7, 3, 5, GR);
      box(-1, 1, 6, 6, 6, 6, CY);
      put(-2, 8, 4, B); put(2, 8, 4, B);
      break;
    case 'barco_pirata':
      box(-2, 2, 0, 0, -5, 5, BR);
      box(-3, 3, 1, 2, -6, 6, BR);
      box(-2, 2, 1, 1, 7, 7, Y);
      box(-3, 3, 3, 3, -6, -4, 0x5c3418);
      box(0, 0, 2, 10, 0, 0, DG);
      box(-3, 3, 4, 8, 1, 1, W);
      box(-1, 1, 6, 7, 1, 1, K);
      box(0, 2, 10, 10, 0, 0, R);
      break;
    case 'castillo':
      box(-4, 4, 0, 4, -4, -4, GR);
      box(-4, 4, 0, 4, 4, 4, GR);
      box(-4, -4, 0, 4, -4, 4, GR);
      box(4, 4, 0, 4, -4, 4, GR);
      box(-1, 1, 0, 2, 4, 4, BR);
      for (const sx of [-4, 4]) {
        for (const sz of [-4, 4]) {
          box(sx - (sx > 0 ? 1 : 0), sx + (sx < 0 ? 1 : 0), 0, 7, sz - (sz > 0 ? 1 : 0), sz + (sz < 0 ? 1 : 0), DG);
          put(sx, 8, sz, B);
        }
      }
      box(-2, 2, 0, 8, -2, 2, GR);
      box(-1, 1, 9, 10, -1, 1, R);
      break;
    case 'trex':
      box(-2, -1, 0, 3, -1, 0, G); box(1, 2, 0, 3, -1, 0, G);
      box(-2, -1, 0, 0, 1, 1, W); box(1, 2, 0, 0, 1, 1, W);
      box(-2, 2, 3, 6, -2, 2, G);
      box(-1, 1, 4, 5, -5, -3, G);
      box(0, 0, 5, 5, -7, -6, G);
      put(-2, 5, 3, G); put(2, 5, 3, G);
      box(-1, 1, 6, 8, 1, 3, G);
      box(-2, 2, 8, 10, 2, 6, G);
      box(-1, 1, 8, 8, 5, 6, W);
      put(-2, 10, 4, Y); put(2, 10, 4, Y);
      break;
    case 'noria':
      box(-4, 4, 0, 0, -2, 2, DG);
      for (let y = 1; y <= 6; y++) {
        put(-3 + Math.floor(y / 2), y, -2, GR);
        put(3 - Math.floor(y / 2), y, -2, GR);
        put(-3 + Math.floor(y / 2), y, 2, GR);
        put(3 - Math.floor(y / 2), y, 2, GR);
      }
      box(0, 0, 6, 6, -2, 2, Y);
      const cabCols = [R, B, Y, G, O, CY];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const rx = Math.round(Math.cos(a) * 4);
        const ry = Math.round(6 + Math.sin(a) * 4);
        put(rx, ry, -1, W); put(rx, ry, 1, W);
        if (i % 2 === 0) box(rx, rx, ry - 1, ry, 0, 0, cabCols[(i / 2) % cabCols.length]);
      }
      break;
    case 'cohete':
      box(-3, -2, 0, 3, 0, 0, R); box(2, 3, 0, 3, 0, 0, R);
      box(0, 0, 0, 3, -3, -2, R); box(0, 0, 0, 3, 2, 3, R);
      box(-1, 1, 0, 1, -1, 1, O);
      box(-1, 1, 2, 10, -1, 1, W);
      box(-1, 1, 4, 4, -1, 1, K);
      box(-1, 1, 7, 7, -1, 1, B);
      put(0, 8, 1, CY);
      box(-1, 1, 11, 11, -1, 1, R);
      put(0, 12, 0, R); put(0, 13, 0, W);
      break;
    case 'mecha':
      box(-3, -1, 0, 4, -1, 1, DG);
      box(1, 3, 0, 4, -1, 1, DG);
      box(-3, -1, 0, 0, 2, 2, B); box(1, 3, 0, 0, 2, 2, B);
      box(-3, 3, 5, 9, -2, 2, B);
      box(-1, 1, 6, 8, 2, 2, CY);
      box(-5, -4, 7, 10, -1, 1, Y);
      box(4, 5, 7, 10, -1, 1, Y);
      box(-5, -4, 3, 6, 0, 1, GR);
      box(4, 5, 3, 6, 0, 1, GR);
      box(-1, 1, 10, 11, -1, 1, W);
      put(0, 11, 1, R);
      break;
    case 'dragon':
      box(-2, 2, 0, 2, -2, 2, R);
      box(-1, 1, 2, 4, -5, -2, R);
      box(0, 0, 3, 4, -7, -6, GD);
      box(-1, 1, 3, 7, 2, 3, R);
      box(-2, 2, 7, 9, 3, 6, R);
      put(-2, 10, 3, GD); put(2, 10, 3, GD);
      put(-1, 8, 6, Y); put(1, 8, 6, Y);
      for (let w = 2; w <= 6; w++) {
        box(-w, -w, 4 + Math.floor((w - 2) / 2), 6 + Math.floor((w - 2) / 2), -1, 1, w % 2 === 0 ? R : GD);
        box(w, w, 4 + Math.floor((w - 2) / 2), 6 + Math.floor((w - 2) / 2), -1, 1, w % 2 === 0 ? R : GD);
      }
      break;
    case 'estacion':
      box(-1, 1, 0, 1, -1, 1, DG);
      box(-2, 2, 2, 7, -2, 2, W);
      box(-1, 1, 8, 9, -1, 1, CY);
      put(0, 10, 0, GD); put(0, 11, 0, GD);
      box(-4, 4, 4, 5, 0, 0, GR);
      box(0, 0, 4, 5, -4, 4, GR);
      box(-7, -4, 3, 6, -1, 1, B);
      box(4, 7, 3, 6, -1, 1, B);
      box(-7, -4, 4, 5, 0, 0, GD);
      box(4, 7, 4, 5, 0, 0, GD);
      break;
    default:
      box(-1, 1, 0, 2, -1, 1, Y);
  }

  return Array.from(map.values()).sort((a, b) => a.y - b.y || a.x - b.x || a.z - b.z);
}
