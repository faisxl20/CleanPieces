// Datos centrales de CleanPieces 2.0:
// 8 zonas progresivas, 7 herramientas, 3 modelos de robots, 5 máquinas industriales,
// 3 tipos de piezas especiales, 24 figuras en 5 colecciones temáticas, misiones y prestigio.

export const LEGO_PALETTE = [
  0xd92323, // 0: Rojo clásico
  0x1b5fd1, // 1: Azul cobalto
  0xf5c400, // 2: Amarillo LEGO
  0x1f8a4c, // 3: Verde bosque
  0xe86a17, // 4: Naranja vivo
  0xf2f0eb, // 5: Blanco ABS
  0x7c3aed, // 6: Violeta ladrillo
  0x0ea5a4, // 7: Turquesa
];

export const COLOR_NAMES = [
  'Rojo',
  'Azul',
  'Amarillo',
  'Verde',
  'Naranja',
  'Blanco',
  'Violeta',
  'Turquesa',
];

export const SPECIAL_BRICKS = {
  silver: {
    id: 'silver',
    name: 'Pieza Plateada',
    plural: 'Piezas Plateadas',
    color: 0xd8e2ec,
    emissive: 0x64748b,
    valueMult: 8,
    minRoomIndex: 1, // Desde Salón
    baseChance: 0.012,
    pityEveryVisual: 95, // Garantizada cada 95 ladrillos físicos recogidos desde Salón
    desc: 'Brillo metálico. Vale ×8 en caja y sirve para mejorar robots y maquinaria.',
  },
  gold: {
    id: 'gold',
    name: 'Pieza Dorada',
    plural: 'Piezas Doradas',
    color: 0xffd740,
    emissive: 0xb45309,
    valueMult: 20,
    minRoomIndex: 2, // Desde Juguetería
    baseChance: 0.0045,
    pityEveryVisual: 230,
    desc: 'Ladrillo cromado. Vale ×20 y desbloquea módulos industriales avanzados.',
  },
  rainbow: {
    id: 'rainbow',
    name: 'Pieza Arcoíris',
    plural: 'Piezas Arcoíris',
    color: 0xf472b6,
    emissive: 0x7c3aed,
    valueMult: 45,
    minRoomIndex: 4, // Desde Almacén Logístico
    baseChance: 0.0018,
    pityEveryVisual: 520,
    feverSeconds: 12,
    desc: 'Iridiscente. Vale ×45, activa 12s de Fiebre ×1.25 y potencia la reconstrucción.',
  },
};

export const ROOMS = [
  {
    id: 'habitacion',
    step: 'ZONA 01',
    name: 'Habitación',
    targetMinutes: '0–10 min',
    brickCount: 4800,
    visualCap: 4800,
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
    mechanicLabel: 'Inicio y recogida manual',
    figures: ['patito', 'coche', 'casa_arbol'],
  },
  {
    id: 'salon',
    step: 'ZONA 02',
    name: 'Salón',
    targetMinutes: '10–25 min',
    brickCount: 42000,
    visualCap: 12000,
    brickValue: 1.5,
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
    mechanicLabel: 'Barrido amplio y piezas plateadas',
    figures: ['perro_robot', 'barco_pirata', 'castillo'],
  },
  {
    id: 'jugueteria',
    step: 'ZONA 03',
    name: 'Juguetería',
    targetMinutes: '25–45 min',
    brickCount: 220000,
    visualCap: 18000,
    brickValue: 2.2,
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
    mechanicLabel: 'Robots compactos y piezas doradas',
    figures: ['trex', 'noria', 'cohete'],
  },
  {
    id: 'fabrica',
    step: 'ZONA 04',
    name: 'Fábrica de LEGO',
    targetMinutes: '45–70 min',
    brickCount: 1500000,
    visualCap: 22000,
    brickValue: 3.2,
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
    mechanicLabel: 'Tolvas, cintas y robot clasificador',
    figures: ['mecha', 'dragon', 'estacion'],
  },
  {
    id: 'almacen',
    step: 'ZONA 05',
    name: 'Almacén Logístico',
    targetMinutes: '70–100 min',
    brickCount: 4500000,
    visualCap: 24000,
    brickValue: 4.8,
    width: 32,
    depth: 26,
    height: 7.4,
    wallColor: 0xe5e0d5,
    lowerWallColor: 0x8f969e,
    floorColor: 0x6f757d,
    fogColor: 0xe0ddd5,
    fogDensity: 0.007,
    accentColor: 0xe86a17,
    ambient: 0xfff6e6,
    sunIntensity: 1.28,
    doorStyle: 'warehouse',
    colorZoneBonus: 0.3,
    mechanicLabel: 'Pasillos por color (+30% clasificación) y Cañón Magnético',
    figures: ['carretilla', 'buho', 'torre_reloj'],
  },
  {
    id: 'reciclaje',
    step: 'ZONA 06',
    name: 'Centro de Reciclaje',
    targetMinutes: '100–135 min',
    brickCount: 19000000,
    visualCap: 26000,
    brickValue: 7.0,
    width: 34,
    depth: 28,
    height: 7.6,
    wallColor: 0xdceae3,
    lowerWallColor: 0x5c7c6e,
    floorColor: 0x65736e,
    fogColor: 0xd4e6de,
    fogDensity: 0.0068,
    accentColor: 0x1f8a4c,
    ambient: 0xeafff5,
    sunIntensity: 1.3,
    doorStyle: 'recycle',
    specialChanceBonus: 0.45,
    mechanicLabel: 'Alta pureza (+45% piezas especiales) y Robot Industrial',
    figures: ['camion_reciclaje', 'grua_portica', 'satelite'],
  },
  {
    id: 'megafabrica',
    step: 'ZONA 07',
    name: 'Megafábrica',
    targetMinutes: '135–185 min',
    brickCount: 36000000,
    visualCap: 28000,
    brickValue: 10.0,
    width: 38,
    depth: 30,
    height: 8.8,
    wallColor: 0xcbd5e1,
    lowerWallColor: 0x334155,
    floorColor: 0x475569,
    fogColor: 0xc2d0e0,
    fogDensity: 0.006,
    accentColor: 0x0ea5a4,
    ambient: 0xe0f2fe,
    sunIntensity: 1.35,
    doorStyle: 'megafactory',
    automationBonus: 0.25,
    mechanicLabel: 'Sinergia industrial (+25% robots/máquinas) y Prestigio',
    figures: ['excavadora', 'turbina_lego', 'nave_nodriza'],
  },
  {
    id: 'ciudad',
    step: 'ZONA 08',
    name: 'Ciudad LEGO',
    targetMinutes: '185–240 min',
    brickCount: 42000000,
    visualCap: 30000,
    brickValue: 14.0,
    width: 44,
    depth: 36,
    height: 14.0,
    openSky: true,
    wallColor: 0x93c5fd,
    lowerWallColor: 0x64748b,
    floorColor: 0x525866,
    fogColor: 0xdbeeff,
    fogDensity: 0.0045,
    accentColor: 0xf5c400,
    ambient: 0xffffff,
    sunIntensity: 1.45,
    doorStyle: 'city',
    figureBonus: 0.5,
    mechanicLabel: 'Gran diorama al aire libre (+0.5× figuras) y salida monumental',
    figures: ['rascacielos', 'tren_alta_velocidad', 'observatorio'],
  },
];

export const TOOLS = [
  {
    id: 'mano',
    name: 'Mano',
    shortDesc: 'Precisión total. Duplica el hallazgo de piezas especiales al recoger a mano.',
    price: 0,
    baseCap: 20,
    baseReach: 3.0,
    baseRadius: 0.46,
    baseBatch: 1,
    baseCooldown: 0.13,
    mode: 'pick',
    specialFindMult: 2.0,
    upgrades: [
      { id: 'cap', name: 'Puño más firme', desc: '+12 de capacidad por nivel', costs: [30, 75, 160, 320, 700], perLevel: 12, quickAvailable: true },
      { id: 'speed', name: 'Reflejos ágiles', desc: '+28% rapidez al recoger', costs: [35, 90, 190, 380, 820], perLevel: 0.28, quickAvailable: true },
      { id: 'precision', name: 'Pinza de precisión', tag: 'Especial', desc: '+25% prob. de pieza extra, +14% valor en caja y +35% detección especial', costs: [65, 160, 340, 650, 1400], perLevel: 0.25, quickAvailable: false },
    ],
  },
  {
    id: 'cubo',
    name: 'Cubo',
    shortDesc: 'Recoge un buen puñado y clasifica colores con eficiencia.',
    price: 120,
    baseCap: 90,
    baseReach: 3.4,
    baseRadius: 1.05,
    baseBatch: 8,
    baseCooldown: 0.2,
    mode: 'scoop',
    colorMissionMult: 1.25,
    upgrades: [
      { id: 'cap', name: 'Cubo hondo', desc: '+45 de capacidad por nivel', costs: [110, 260, 560, 1100, 2400], perLevel: 45, quickAvailable: true },
      { id: 'power', name: 'Borde ancho', desc: '+5 piezas por recogida y +18% área', costs: [130, 310, 680, 1350, 2800], perLevel: 5, quickAvailable: true },
      { id: 'sort', name: 'Rejilla clasificadora', tag: 'Especial', desc: '+15% dinero extra en caja y +20% progreso en misiones de color', costs: [220, 520, 1100, 2100, 4200], perLevel: 0.15, quickAvailable: false },
    ],
  },
  {
    id: 'escoba',
    name: 'Escoba y recogedor',
    shortDesc: 'Barres montones enteros en área con rapidez.',
    price: 2200,
    baseCap: 220,
    baseReach: 4.0,
    baseRadius: 1.75,
    baseBatch: 14,
    baseCooldown: 0.22,
    mode: 'sweep',
    upgrades: [
      { id: 'cap', name: 'Recogedor XL', desc: '+110 de capacidad por nivel', costs: [1100, 2800, 6800, 15000, 32000], perLevel: 110, quickAvailable: true },
      { id: 'power', name: 'Cerdas dobles', desc: '+8 piezas por barrido y +20% área', costs: [1300, 3400, 8200, 18000, 38000], perLevel: 8, quickAvailable: true },
      { id: 'momentum', name: 'Barrido fluido', tag: 'Especial', desc: '+10% velocidad al barrer y -15% pausa entre barridos', costs: [1800, 4600, 11000, 24000, 50000], perLevel: 0.1, quickAvailable: false },
    ],
  },
  {
    id: 'aspiradora_mano',
    name: 'Aspiradora de mano',
    shortDesc: 'Aspira chorros de piezas a distancia en cono.',
    price: 18000,
    baseCap: 850,
    baseReach: 5.8,
    baseRadius: 2.2,
    baseBatch: 18,
    baseCooldown: 0.11,
    mode: 'vacuum',
    upgrades: [
      { id: 'cap', name: 'Depósito reforzado', desc: '+360 de capacidad por nivel', costs: [9500, 24000, 58000, 130000, 280000], perLevel: 360, quickAvailable: true },
      { id: 'power', name: 'Turbina compacta', desc: '+10 piezas/ciclo y +20% alcance', costs: [11500, 29000, 68000, 155000, 340000], perLevel: 10, quickAvailable: true },
      { id: 'vortex', name: 'Boquilla ciclónica', tag: 'Especial', desc: 'Ensancha el cono (+28% radio frontal por nivel)', costs: [16000, 40000, 95000, 210000, 460000], perLevel: 0.28, quickAvailable: false },
    ],
  },
  {
    id: 'aspiradora_industrial',
    name: 'Aspiradora industrial / Carro',
    shortDesc: 'Succión masiva capaz de tragar dunas de piezas.',
    price: 140000,
    baseCap: 3200,
    baseReach: 7.8,
    baseRadius: 3.4,
    baseBatch: 42,
    baseCooldown: 0.095,
    mode: 'industrial',
    upgrades: [
      { id: 'cap', name: 'Tolva de fábrica', desc: '+1.200 de capacidad por nivel', costs: [70000, 175000, 420000, 950000, 2100000], perLevel: 1200, quickAvailable: true },
      { id: 'power', name: 'Motor ciclónico', desc: '+26 piezas/ciclo y +22% radio', costs: [85000, 210000, 500000, 1150000, 2500000], perLevel: 26, quickAvailable: true },
      { id: 'turbo_cart', name: 'Ruedas motorizadas', tag: 'Especial', desc: '+12% velocidad con el carro y succión lateral pasiva al moverte', costs: [110000, 280000, 680000, 1550000, 3400000], perLevel: 0.12, quickAvailable: false },
    ],
  },
  {
    id: 'canon_magnetico',
    name: 'Cañón Magnético',
    shortDesc: 'Haz direccional largo con pulso magnético que atrae y clasifica piezas especiales.',
    price: 1200000,
    minRoomIndex: 4, // Almacén
    baseCap: 11000,
    baseReach: 11.0,
    baseRadius: 4.0,
    baseBatch: 95,
    baseCooldown: 0.085,
    mode: 'magnetic',
    specialFindMult: 1.45,
    upgrades: [
      { id: 'cap', name: 'Condensador de carga', desc: '+4.500 de capacidad por nivel', costs: [580000, 1450000, 3500000, 8200000, 18000000, 42000000, 95000000], perLevel: 4500, quickAvailable: true },
      { id: 'power', name: 'Bobina de largo alcance', desc: '+58 piezas/ciclo y +20% alcance', costs: [680000, 1700000, 4100000, 9600000, 21000000, 48000000, 110000000], perLevel: 58, quickAvailable: true },
      { id: 'pulse', name: 'Pulso clasificador', tag: 'Especial', desc: '+18% valor por clasificación automática y +25% detección de piezas especiales', costs: [900000, 2250000, 5400000, 12500000, 28000000, 62000000], perLevel: 0.18, quickAvailable: false },
    ],
  },
  {
    id: 'colector_orbital',
    name: 'Colector Conectado',
    shortDesc: 'Enlace neumático directo a tolvas: parte de lo recogido se vende al instante sin llenar mochila.',
    price: 14000000,
    minRoomIndex: 5, // Reciclaje / Megafábrica
    baseCap: 32000,
    baseReach: 13.5,
    baseRadius: 5.2,
    baseBatch: 210,
    baseCooldown: 0.075,
    mode: 'connected',
    baseAutoDeposit: 0.2,
    upgrades: [
      { id: 'cap', name: 'Depósito presurizado', desc: '+14.000 de capacidad por nivel', costs: [6500000, 16000000, 38000000, 88000000, 195000000, 420000000, 900000000], perLevel: 14000, quickAvailable: true },
      { id: 'power', name: 'Doble turbina industrial', desc: '+120 piezas/ciclo y +22% radio', costs: [7800000, 19000000, 45000000, 105000000, 230000000, 490000000, 1050000000], perLevel: 120, quickAvailable: true },
      { id: 'uplink', name: 'Enlace directo a tolva', tag: 'Especial', desc: '+8% adicional de piezas recogidas vendidas al instante con +12% valor', costs: [10000000, 25000000, 60000000, 140000000, 310000000, 680000000], perLevel: 0.08, quickAvailable: false },
    ],
  },
];

export const CHAR_UPGRADES = [
  {
    id: 'moveSpeed',
    name: 'Zapatillas antideslizantes',
    desc: '+14% velocidad al caminar en todas las salas.',
    costs: [90, 320, 1100, 3600, 11000, 38000, 140000],
    perLevel: 0.14,
    quickAvailable: true,
  },
  {
    id: 'buildSpeed',
    name: 'Manual ilustrado',
    desc: '+35% velocidad al armar figuras en la mesa.',
    costs: [110, 400, 1400, 4500, 13500, 48000, 180000],
    perLevel: 0.35,
    quickAvailable: true,
  },
  {
    id: 'reach',
    name: 'Brazos extensibles / Imán',
    desc: '+16% alcance y radio de recogida general.',
    costs: [130, 480, 1650, 5200, 16000, 55000, 210000],
    perLevel: 0.16,
    quickAvailable: true,
  },
  {
    id: 'boxBonus',
    name: 'Clasificación por color',
    tag: 'Taller',
    desc: '+15% de pago adicional al depositar piezas en la Caja.',
    costs: [240, 850, 2800, 8800, 24000, 85000, 320000],
    perLevel: 0.15,
    quickAvailable: false,
  },
  {
    id: 'figureBonus',
    name: 'Acabado de vitrina',
    tag: 'Taller',
    desc: '+0.25 al multiplicador de venta de figuras terminadas.',
    costs: [380, 1350, 4400, 14000, 48000, 180000],
    perLevel: 0.25,
    quickAvailable: false,
  },
  {
    id: 'doubleSnap',
    name: 'Encaje experto',
    tag: 'Taller',
    desc: '+8% de probabilidad por nivel de que cada pieza cuente doble al montar.',
    costs: [440, 1600, 5200, 16500, 55000, 210000],
    perLevel: 0.08,
    quickAvailable: false,
  },
  {
    id: 'specialSense',
    name: 'Escáner de piezas raras',
    tag: 'Taller',
    desc: '+22% aparición de piezas Plateadas, Doradas y Arcoíris.',
    costs: [1200, 4500, 16000, 58000, 220000, 950000, 4200000],
    perLevel: 0.22,
    quickAvailable: false,
  },
  {
    id: 'logisticsNet',
    name: 'Red Logística Global',
    tag: 'Industrial',
    desc: '+14% eficiencia de robots y maquinaria y +12% velocidad de montaje.',
    costs: [180000, 950000, 4800000, 24000000, 110000000, 480000000],
    perLevel: 0.14,
    quickAvailable: false,
  },
];

export const ROBOTS = [
  {
    id: 'compact',
    name: 'Robot Compacto',
    role: 'Recolector ligero de proximidad',
    desc: 'Rover ágil con pinza frontal. Recoge montones pequeños y los deposita en la caja.',
    minRoomIndex: 2, // Juguetería
    maxUnits: 4,
    unitCosts: [3200, 7500, 18000, 42000],
    specialCost: { silver: 0 },
    baseSpeed: 2.8,
    baseCap: 45,
    baseRange: 5.5,
    baseCycleSec: 2.2,
    valueMult: 1.0,
    color: 0xf5c400,
    accent: 0x1b5fd1,
    upgrades: [
      { id: 'speed', name: 'Servos rápidos', desc: '+22% velocidad de desplazamiento', costs: [2200, 6200, 17000, 45000], perLevel: 0.22 },
      { id: 'cap', name: 'Cesta ampliada', desc: '+40 piezas por viaje', costs: [2400, 6800, 19000, 52000], perLevel: 40 },
      { id: 'range', name: 'Radar de suelo', desc: '+25% radio de búsqueda', costs: [2000, 5500, 15000, 40000], perLevel: 0.25 },
      { id: 'efficiency', name: 'Pinza doble', desc: '+18% valor y rapidez de recogida', costs: [3000, 8500, 24000, 65000], perLevel: 0.18, specialReq: { silver: 2 } },
    ],
  },
  {
    id: 'sorter',
    name: 'Robot Clasificador',
    role: 'Separador óptico por color',
    desc: 'Escanea y separa piezas por color al recogerlas: +35% valor y detecta piezas especiales.',
    minRoomIndex: 3, // Fábrica
    maxUnits: 4,
    unitCosts: [28000, 72000, 185000, 460000],
    specialCost: { silver: 3 },
    baseSpeed: 3.3,
    baseCap: 180,
    baseRange: 9.0,
    baseCycleSec: 1.8,
    valueMult: 1.35,
    color: 0x1f8a4c,
    accent: 0xf2f0eb,
    upgrades: [
      { id: 'speed', name: 'Ruedas omnidireccionales', desc: '+24% velocidad', costs: [18000, 52000, 145000, 380000], perLevel: 0.24 },
      { id: 'cap', name: 'Compartimentos múltiples', desc: '+140 piezas por viaje', costs: [21000, 60000, 165000, 440000], perLevel: 140 },
      { id: 'range', name: 'Láser de largo alcance', desc: '+28% radio de rastreo', costs: [16000, 45000, 125000, 330000], perLevel: 0.28 },
      { id: 'efficiency', name: 'Clasificación cromática', desc: '+22% valor extra y +15% piezas especiales', costs: [26000, 75000, 210000, 560000], perLevel: 0.22, specialReq: { gold: 1 } },
    ],
  },
  {
    id: 'industrial',
    name: 'Robot Industrial',
    role: 'Unidad pesada conectada a transporte',
    desc: 'Traga grandes dunas y descarga directo en cintas y tolvas con altísima capacidad.',
    minRoomIndex: 5, // Centro de Reciclaje
    maxUnits: 4,
    unitCosts: [340000, 880000, 2200000, 5600000],
    specialCost: { gold: 3 },
    baseSpeed: 3.6,
    baseCap: 850,
    baseRange: 14.0,
    baseCycleSec: 1.4,
    valueMult: 1.6,
    color: 0xe86a17,
    accent: 0x252a33,
    upgrades: [
      { id: 'speed', name: 'Tracción pesada turbo', desc: '+25% velocidad de ciclo', costs: [220000, 620000, 1650000, 4200000], perLevel: 0.25 },
      { id: 'cap', name: 'Contenedor de gran volumen', desc: '+650 piezas por viaje', costs: [250000, 700000, 1850000, 4800000], perLevel: 650 },
      { id: 'range', name: 'Cobertura de nave completa', desc: '+30% alcance operativo', costs: [190000, 540000, 1450000, 3700000], perLevel: 0.3 },
      { id: 'efficiency', name: 'Acoplamiento neumático', desc: '+25% valor y descarga instantánea', costs: [310000, 880000, 2400000, 6200000], perLevel: 0.25, specialReq: { rainbow: 1 } },
    ],
  },
];

export const MACHINERY = [
  {
    id: 'hopper',
    name: 'Tolva de Almacenamiento',
    minRoomIndex: 3, // Fábrica
    desc: 'Amplía +25% la capacidad de robots y añade +10% de bono de volumen al vender piezas.',
    costs: [16000, 65000, 280000, 1400000, 7500000, 42000000, 210000000],
    specialReq: [null, { silver: 2 }, { silver: 4 }, { gold: 2 }, { gold: 4 }, { rainbow: 1 }, { rainbow: 2 }],
    perLevelBonus: 0.1,
    perLevelRobotCap: 0.25,
  },
  {
    id: 'conveyor',
    name: 'Cinta Transportadora',
    minRoomIndex: 3, // Fábrica
    desc: 'Conecta los robots directo a la caja: +24% velocidad de entrega y +8% valor en ventas.',
    costs: [24000, 95000, 420000, 2100000, 11000000, 60000000, 290000000],
    specialReq: [null, { silver: 2 }, { gold: 1 }, { gold: 3 }, { rainbow: 1 }, { rainbow: 2 }, { rainbow: 3 }],
    perLevelRobotSpeed: 0.24,
    perLevelValue: 0.08,
  },
  {
    id: 'sorter_station',
    name: 'Estación de Clasificación',
    minRoomIndex: 4, // Almacén
    desc: 'Separa piezas por color y material: +12% valor global y +15% probabilidad de piezas especiales.',
    costs: [95000, 420000, 1900000, 9500000, 48000000, 220000000, 850000000],
    specialReq: [{ silver: 3 }, { gold: 1 }, { gold: 3 }, { rainbow: 1 }, { rainbow: 2 }, { rainbow: 3 }, { rainbow: 4 }],
    perLevelValue: 0.12,
    perLevelSpecial: 0.15,
  },
  {
    id: 'suction_net',
    name: 'Red de Succión Conectada',
    minRoomIndex: 5, // Reciclaje
    desc: 'Boquillas industriales que aspiran piezas reales del suelo periódicamente hacia la tolva.',
    costs: [380000, 1800000, 8500000, 42000000, 190000000, 780000000],
    specialReq: [{ gold: 2 }, { gold: 4 }, { rainbow: 1 }, { rainbow: 2 }, { rainbow: 3 }, { rainbow: 5 }],
    bricksPerSec: [45, 130, 320, 750, 1600, 3200],
  },
  {
    id: 'assembly_press',
    name: 'Prensa de Ensamblaje',
    minRoomIndex: 6, // Megafábrica
    desc: 'Asiste el montaje en mesa (+30% velocidad, +0.20× pago de figuras y auto-encaje suave).',
    costs: [1400000, 6800000, 32000000, 150000000, 620000000],
    specialReq: [{ gold: 3 }, { rainbow: 1 }, { rainbow: 2 }, { rainbow: 4 }, { rainbow: 6 }],
    perLevelBuildSpeed: 0.3,
    perLevelFigureMult: 0.2,
  },
];

export const COLLECTIONS = [
  {
    id: 'animales',
    name: 'Animales y Criaturas',
    icon: '🐾',
    figures: ['patito', 'perro_robot', 'trex', 'dragon', 'buho'],
    rewardDesc: '+25% velocidad de recogida en todas las herramientas y +15% valor en caja.',
    bonus: { pickupSpeed: 0.25, boxValue: 0.15 },
  },
  {
    id: 'vehiculos',
    name: 'Vehículos',
    icon: '🚗',
    figures: ['coche', 'barco_pirata', 'carretilla', 'camion_reciclaje', 'tren_alta_velocidad'],
    rewardDesc: '+20% velocidad de movimiento del jugador y +25% velocidad de todos los robots.',
    bonus: { moveSpeed: 0.2, robotSpeed: 0.25 },
  },
  {
    id: 'edificios',
    name: 'Edificios y Arquitectura',
    icon: '🏰',
    figures: ['casa_arbol', 'castillo', 'torre_reloj', 'rascacielos', 'observatorio'],
    rewardDesc: '+0.60 al multiplicador de venta de todas las figuras construidas.',
    bonus: { figureMult: 0.6 },
  },
  {
    id: 'maquinas',
    name: 'Máquinas e Ingeniería',
    icon: '⚙️',
    figures: ['noria', 'mecha', 'grua_portica', 'excavadora', 'turbina_lego'],
    rewardDesc: '+35% eficiencia global de robots y maquinaria industrial.',
    bonus: { automationEff: 0.35 },
  },
  {
    id: 'espacio',
    name: 'Construcciones Espaciales',
    icon: '🚀',
    figures: ['cohete', 'estacion', 'satelite', 'nave_nodriza'],
    rewardDesc: '+40% aparición y valor de piezas Plateadas, Doradas y Arcoíris.',
    bonus: { specialBonus: 0.4 },
  },
];

export const FIGURES = {
  // --- 12 FIGURAS ORIGINALES (CONSERVADAS) ---
  patito: { id: 'patito', roomId: 'habitacion', collectionId: 'animales', name: 'Patito LEGO', cost: 500, desc: 'Clásico patito amarillo de bloques. Ideal para arrancar con buen pago.' },
  coche: { id: 'coche', roomId: 'habitacion', collectionId: 'vehiculos', name: 'Coche de Carreras', cost: 850, desc: 'Bólido rojo con alerón y cabina abierta. Gran equilibrio coste/pago.' },
  casa_arbol: { id: 'casa_arbol', roomId: 'habitacion', collectionId: 'edificios', name: 'Casa del Árbol', cost: 1300, desc: 'Tronco alto, copa verde y caseta de madera. Máxima recompensa en la habitación.' },

  perro_robot: { id: 'perro_robot', roomId: 'salon', collectionId: 'animales', name: 'Perro Robot', cost: 2200, desc: 'Mascota mecánica articulada en gris, azul y visor brillante.' },
  barco_pirata: { id: 'barco_pirata', roomId: 'salon', collectionId: 'vehiculos', name: 'Barco Pirata', cost: 3600, desc: 'Casco de madera, mástil central y velas desplegadas.' },
  castillo: { id: 'castillo', roomId: 'salon', collectionId: 'edificios', name: 'Castillo Medieval', cost: 5400, desc: 'Fortaleza con cuatro torres almenadas, portón y estandartes.' },

  trex: { id: 'trex', roomId: 'jugueteria', collectionId: 'animales', name: 'T-Rex', cost: 6500, desc: 'Dinosaurio verde articulado con mandíbula abierta y cola larga.' },
  noria: { id: 'noria', roomId: 'jugueteria', collectionId: 'maquinas', name: 'Noria de Feria', cost: 10000, desc: 'Gran rueda multicolor sobre estructura metálica con cabinas.' },
  cohete: { id: 'cohete', roomId: 'jugueteria', collectionId: 'espacio', name: 'Cohete Espacial', cost: 14500, desc: 'Lanzadera alta blanca y roja con propulsores laterales.' },

  mecha: { id: 'mecha', roomId: 'fabrica', collectionId: 'maquinas', name: 'Mecha Gigante', cost: 14000, desc: 'Exoesqueleto blindado con cabina central y hombreras pesadas.' },
  dragon: { id: 'dragon', roomId: 'fabrica', collectionId: 'animales', name: 'Dragón Imperial', cost: 22000, desc: 'Dragón carmesí y dorado con grandes alas desplegadas.' },
  estacion: { id: 'estacion', roomId: 'fabrica', collectionId: 'espacio', name: 'Estación Espacial', cost: 32000, desc: 'Complejo orbital modular con paneles solares azules y torre central.' },

  // --- 12 NUEVAS FIGURAS PARA LAS 4 ZONAS ADICIONALES ---
  carretilla: { id: 'carretilla', roomId: 'almacen', collectionId: 'vehiculos', name: 'Carretilla Elevadora', cost: 26000, desc: 'Montacargas amarillo con mástil telescópico, horquillas y palé de carga.' },
  buho: { id: 'buho', roomId: 'almacen', collectionId: 'animales', name: 'Búho Mecánico', cost: 42000, desc: 'Ave articulada de bloques marrones, dorados y grandes ojos ámbar.' },
  torre_reloj: { id: 'torre_reloj', roomId: 'almacen', collectionId: 'edificios', name: 'Torre del Reloj', cost: 64000, desc: 'Campanario clásico con esfera luminosa y chapitel puntiagudo.' },

  camion_reciclaje: { id: 'camion_reciclaje', roomId: 'reciclaje', collectionId: 'vehiculos', name: 'Camión de Reciclaje', cost: 52000, desc: 'Vehículo verde y blanco con compactadora trasera y luces de aviso.' },
  grua_portica: { id: 'grua_portica', roomId: 'reciclaje', collectionId: 'maquinas', name: 'Grúa Pórtico', cost: 84000, desc: 'Puente grúa amarillo sobre pórtico azul con gancho suspendido.' },
  satelite: { id: 'satelite', roomId: 'reciclaje', collectionId: 'espacio', name: 'Satélite Orbital', cost: 125000, desc: 'Módulo dorado con antena parabólica y doble ala fotovoltaica.' },

  excavadora: { id: 'excavadora', roomId: 'megafabrica', collectionId: 'maquinas', name: 'Excavadora Pesada', cost: 110000, desc: 'Orugas negras, cabina giratoria amarilla y brazo articulado con pala.' },
  turbina_lego: { id: 'turbina_lego', roomId: 'megafabrica', collectionId: 'maquinas', name: 'Reactor de Inyección', cost: 175000, desc: 'Núcleo energético modular con bobinas cian y anillos estabilizadores.' },
  nave_nodriza: { id: 'nave_nodriza', roomId: 'megafabrica', collectionId: 'espacio', name: 'Nave Nodriza', cost: 250000, desc: 'Crucero estelar con puente panorámico, alerones y propulsores gemelos.' },

  rascacielos: { id: 'rascacielos', roomId: 'ciudad', collectionId: 'edificios', name: 'Rascacielos Central', cost: 220000, desc: 'Torre moderna de cristal cian, terrazas verdes y antena de comunicaciones.' },
  tren_alta_velocidad: { id: 'tren_alta_velocidad', roomId: 'ciudad', collectionId: 'vehiculos', name: 'Tren Bala LEGO', cost: 340000, desc: 'Locomotora aerodinámica blanca y roja con vagón panorámico.' },
  observatorio: { id: 'observatorio', roomId: 'ciudad', collectionId: 'edificios', name: 'Observatorio Estelar', cost: 480000, desc: 'Cúpula astronómica blanca con telescopio refractario y terraza circular.' },
};

export const BLESSINGS = [
  { id: 'bolsillos', name: 'Bolsillos sin Fondo', rarity: 'comun', rarityLabel: 'Común', weight: 10, desc: 'Duplica (×2) la capacidad máxima de tu herramienta actual y de todas las que compres.' },
  { id: 'maestro', name: 'Manos de Maestro Constructor', rarity: 'comun', rarityLabel: 'Común', weight: 10, desc: 'Duplica (×2) la velocidad de montaje al mantener E en la mesa.' },
  { id: 'botas', name: 'Botas Turbo', rarity: 'comun', rarityLabel: 'Común', weight: 10, desc: '+45% de velocidad de movimiento permanente en todas las salas.' },
  { id: 'iman', name: 'Imán de Plástico', rarity: 'comun', rarityLabel: 'Común', weight: 10, desc: '+50% de alcance y área de recogida en todas las herramientas.' },
  { id: 'descuento', name: 'Descuento de Fábrica', rarity: 'poco_comun', rarityLabel: 'Poco común', weight: 6, desc: 'Reduce un 30% el coste de todas las herramientas, robots y mejoras.' },
  { id: 'caja_oro', name: 'Caja de Oro', rarity: 'poco_comun', rarityLabel: 'Poco común', weight: 6, desc: 'Bono de dinero inmediato y +60% de valor en todas las piezas depositadas en la caja.' },
  { id: 'coleccionista', name: 'Comprador Coleccionista', rarity: 'poco_comun', rarityLabel: 'Poco común', weight: 6, desc: 'Las figuras terminadas suman +1.0 adicional a su multiplicador de venta (×3.5 base).' },
  { id: 'fantasma', name: 'Piezas Fantasma', rarity: 'rara', rarityLabel: 'Rara', weight: 3, desc: '30% de probabilidad de que cada pieza colocada durante el montaje cuente doble.' },
  { id: 'radar', name: 'Radar de la Última Pieza', rarity: 'rara', rarityLabel: 'Rara', weight: 3, desc: 'Cuando queda menos del 15% de piezas en una sala, emiten un haz de luz +25% a todo el dinero.' },
  { id: 'arquitecto', name: 'El Arquitecto Supremo', rarity: 'mitica', rarityLabel: 'Mítica', weight: 0, desc: 'Capacidad ×3, movimiento y montaje ×2, todo el dinero ×2, y las piezas cercanas vuelan solas.' },
];

export function rollBlessings() {
  const chosen = [];
  const mythic = BLESSINGS.find((b) => b.id === 'arquitecto');
  const pool = BLESSINGS.filter((b) => b.id !== 'arquitecto');

  if (Math.random() < 0.04) chosen.push(mythic);

  const available = [...pool];
  while (chosen.length < 3 && available.length > 0) {
    const totalW = available.reduce((s, b) => s + b.weight, 0);
    let r = Math.random() * totalW;
    let idx = 0;
    for (let i = 0; i < available.length; i++) {
      r -= available[i].weight;
      if (r <= 0) { idx = i; break; }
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
        for (let z = z0; z <= z1; z++) put(x, y, z, c);
      }
    }
  };

  const Y = 0xf5c400, O = 0xe86a17, R = 0xd92323, B = 0x1b5fd1, G = 0x1f8a4c;
  const W = 0xf2f0eb, K = 0x252a33, BR = 0x7c4a26, GR = 0x9aa2ad, DG = 0x565e69, GD = 0xf0b429, CY = 0x22c7e5, PU = 0x7c3aed;

  switch (figureId) {
    // 12 originales
    case 'patito':
      box(-1, -1, 0, 0, -1, 1, O); box(1, 1, 0, 0, -1, 1, O);
      box(-2, 2, 1, 3, -2, 2, Y); box(-1, 1, 2, 3, -3, -3, Y); box(-1, 1, 4, 4, -3, -3, Y);
      box(-1, 1, 4, 6, 1, 3, Y); put(-1, 5, 3, K); put(1, 5, 3, K); box(-1, 1, 4, 4, 4, 5, O);
      break;
    case 'coche':
      box(-3, -2, 0, 1, -3, -2, K); box(2, 3, 0, 1, -3, -2, K);
      box(-3, -2, 0, 1, 2, 3, K); box(2, 3, 0, 1, 2, 3, K);
      box(-2, 2, 1, 2, -4, 4, R); box(-2, 2, 1, 1, 5, 5, R);
      box(-1, 1, 3, 3, -1, 1, CY); box(-1, 1, 3, 4, -2, -1, W);
      put(-2, 3, -4, K); put(2, 3, -4, K); box(-3, 3, 4, 4, -4, -4, Y);
      break;
    case 'casa_arbol':
      box(-1, 1, 0, 4, -1, 1, BR); box(-3, 3, 5, 5, -3, 3, 0xa86f3e);
      box(-2, 2, 6, 8, -2, 2, BR); box(-1, 1, 6, 7, 2, 2, Y);
      box(-3, 3, 9, 9, -2, 2, R); box(-2, 2, 10, 10, -1, 1, R);
      box(-4, -3, 6, 8, -2, 2, G); box(3, 4, 6, 8, -2, 2, G); box(-3, 3, 7, 9, -4, -3, G);
      break;
    case 'perro_robot':
      box(-2, -2, 0, 2, -3, -2, DG); box(2, 2, 0, 2, -3, -2, DG);
      box(-2, -2, 0, 2, 2, 3, DG); box(2, 2, 0, 2, 2, 3, DG);
      box(-2, 2, 3, 5, -3, 3, GR); box(-1, 1, 4, 5, -1, 1, B);
      box(0, 0, 5, 7, -4, -4, Y); box(-2, 2, 5, 7, 3, 5, GR);
      box(-1, 1, 6, 6, 6, 6, CY); put(-2, 8, 4, B); put(2, 8, 4, B);
      break;
    case 'barco_pirata':
      box(-2, 2, 0, 0, -5, 5, BR); box(-3, 3, 1, 2, -6, 6, BR); box(-2, 2, 1, 1, 7, 7, Y);
      box(-3, 3, 3, 3, -6, -4, 0x5c3418); box(0, 0, 2, 10, 0, 0, DG);
      box(-3, 3, 4, 8, 1, 1, W); box(-1, 1, 6, 7, 1, 1, K); box(0, 2, 10, 10, 0, 0, R);
      break;
    case 'castillo':
      box(-4, 4, 0, 4, -4, -4, GR); box(-4, 4, 0, 4, 4, 4, GR);
      box(-4, -4, 0, 4, -4, 4, GR); box(4, 4, 0, 4, -4, 4, GR);
      box(-1, 1, 0, 2, 4, 4, BR);
      for (const sx of [-4, 4]) {
        for (const sz of [-4, 4]) {
          box(sx - (sx > 0 ? 1 : 0), sx + (sx < 0 ? 1 : 0), 0, 7, sz - (sz > 0 ? 1 : 0), sz + (sz < 0 ? 1 : 0), DG);
          put(sx, 8, sz, B);
        }
      }
      box(-2, 2, 0, 8, -2, 2, GR); box(-1, 1, 9, 10, -1, 1, R);
      break;
    case 'trex':
      box(-2, -1, 0, 3, -1, 0, G); box(1, 2, 0, 3, -1, 0, G);
      box(-2, -1, 0, 0, 1, 1, W); box(1, 2, 0, 0, 1, 1, W);
      box(-2, 2, 3, 6, -2, 2, G); box(-1, 1, 4, 5, -5, -3, G); box(0, 0, 5, 5, -7, -6, G);
      put(-2, 5, 3, G); put(2, 5, 3, G); box(-1, 1, 6, 8, 1, 3, G);
      box(-2, 2, 8, 10, 2, 6, G); box(-1, 1, 8, 8, 5, 6, W); put(-2, 10, 4, Y); put(2, 10, 4, Y);
      break;
    case 'noria':
      box(-4, 4, 0, 0, -2, 2, DG);
      for (let y = 1; y <= 6; y++) {
        put(-3 + Math.floor(y / 2), y, -2, GR); put(3 - Math.floor(y / 2), y, -2, GR);
        put(-3 + Math.floor(y / 2), y, 2, GR); put(3 - Math.floor(y / 2), y, 2, GR);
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
      box(-1, 1, 0, 1, -1, 1, O); box(-1, 1, 2, 10, -1, 1, W);
      box(-1, 1, 4, 4, -1, 1, K); box(-1, 1, 7, 7, -1, 1, B);
      put(0, 8, 1, CY); box(-1, 1, 11, 11, -1, 1, R); put(0, 12, 0, R); put(0, 13, 0, W);
      break;
    case 'mecha':
      box(-3, -1, 0, 4, -1, 1, DG); box(1, 3, 0, 4, -1, 1, DG);
      box(-3, -1, 0, 0, 2, 2, B); box(1, 3, 0, 0, 2, 2, B);
      box(-3, 3, 5, 9, -2, 2, B); box(-1, 1, 6, 8, 2, 2, CY);
      box(-5, -4, 7, 10, -1, 1, Y); box(4, 5, 7, 10, -1, 1, Y);
      box(-5, -4, 3, 6, 0, 1, GR); box(4, 5, 3, 6, 0, 1, GR);
      box(-1, 1, 10, 11, -1, 1, W); put(0, 11, 1, R);
      break;
    case 'dragon':
      box(-2, 2, 0, 2, -2, 2, R); box(-1, 1, 2, 4, -5, -2, R); box(0, 0, 3, 4, -7, -6, GD);
      box(-1, 1, 3, 7, 2, 3, R); box(-2, 2, 7, 9, 3, 6, R);
      put(-2, 10, 3, GD); put(2, 10, 3, GD); put(-1, 8, 6, Y); put(1, 8, 6, Y);
      for (let w = 2; w <= 6; w++) {
        box(-w, -w, 4 + Math.floor((w - 2) / 2), 6 + Math.floor((w - 2) / 2), -1, 1, w % 2 === 0 ? R : GD);
        box(w, w, 4 + Math.floor((w - 2) / 2), 6 + Math.floor((w - 2) / 2), -1, 1, w % 2 === 0 ? R : GD);
      }
      break;
    case 'estacion':
      box(-1, 1, 0, 1, -1, 1, DG); box(-2, 2, 2, 7, -2, 2, W); box(-1, 1, 8, 9, -1, 1, CY);
      put(0, 10, 0, GD); put(0, 11, 0, GD); box(-4, 4, 4, 5, 0, 0, GR); box(0, 0, 4, 5, -4, 4, GR);
      box(-7, -4, 3, 6, -1, 1, B); box(4, 7, 3, 6, -1, 1, B);
      box(-7, -4, 4, 5, 0, 0, GD); box(4, 7, 4, 5, 0, 0, GD);
      break;

    // --- 12 NUEVAS FIGURAS ---
    case 'carretilla':
      box(-3, -2, 0, 1, -3, -2, K); box(2, 3, 0, 1, -3, -2, K);
      box(-3, -2, 0, 1, 1, 2, K); box(2, 3, 0, 1, 1, 2, K);
      box(-2, 2, 1, 3, -3, 2, Y); box(-2, 2, 2, 3, -4, -3, DG);
      box(-2, -2, 4, 7, -2, 1, K); box(2, 2, 4, 7, -2, 1, K); box(-2, 2, 7, 7, -2, 1, K);
      box(-2, -2, 1, 9, 3, 3, DG); box(2, 2, 1, 9, 3, 3, DG);
      box(-2, -2, 1, 1, 4, 6, GR); box(2, 2, 1, 1, 4, 6, GR);
      box(-2, 2, 2, 2, 4, 6, BR); box(-1, 1, 3, 5, 4, 6, B);
      break;
    case 'buho':
      box(-2, -1, 0, 0, 0, 1, O); box(1, 2, 0, 0, 0, 1, O);
      box(-2, 2, 1, 5, -2, 2, BR); box(-1, 1, 2, 4, 2, 2, W);
      box(-3, -3, 2, 5, -1, 1, DG); box(3, 3, 2, 5, -1, 1, DG);
      box(-2, 2, 6, 8, -2, 2, BR);
      put(-1, 7, 2, GD); put(1, 7, 2, GD); put(0, 6, 3, O);
      put(-2, 9, 0, DG); put(2, 9, 0, DG);
      break;
    case 'torre_reloj':
      box(-3, 3, 0, 1, -3, 3, DG);
      box(-2, 2, 2, 7, -2, 2, BR);
      box(-2, 2, 8, 10, -2, 2, GR);
      box(-1, 1, 8, 10, 2, 2, W); put(0, 9, 2, K);
      box(-1, 1, 8, 10, -2, -2, W); put(0, 9, -2, K);
      box(-2, 2, 11, 11, -2, 2, GD);
      box(-1, 1, 12, 13, -1, 1, B); put(0, 14, 0, GD);
      break;
    case 'camion_reciclaje':
      box(-3, -2, 0, 1, -4, -3, K); box(2, 3, 0, 1, -4, -3, K);
      box(-3, -2, 0, 1, 2, 3, K); box(2, 3, 0, 1, 2, 3, K);
      box(-2, 2, 1, 2, -5, 4, DG);
      box(-2, 2, 2, 5, 2, 4, W); box(-2, 2, 4, 4, 4, 4, CY);
      box(-2, 2, 2, 6, -5, 1, G); box(-1, 1, 6, 6, -3, 0, Y);
      box(-2, 2, 3, 5, -6, -5, G);
      break;
    case 'grua_portica':
      box(-5, -4, 0, 8, -2, 2, B); box(4, 5, 0, 8, -2, 2, B);
      box(-5, 5, 8, 9, -1, 1, Y);
      box(-1, 1, 7, 8, -1, 1, DG);
      box(0, 0, 4, 7, 0, 0, K);
      box(-1, 1, 3, 3, -1, 1, R);
      box(-2, 2, 0, 2, -1, 1, O);
      break;
    case 'satelite':
      box(-1, 1, 3, 6, -1, 1, GD);
      box(-1, 1, 4, 5, 2, 2, W); put(0, 5, 3, CY);
      box(-6, -2, 4, 5, 0, 0, B); box(2, 6, 4, 5, 0, 0, B);
      box(-6, -2, 3, 6, 0, 0, B); box(2, 6, 3, 6, 0, 0, B);
      box(-1, 1, 0, 2, -1, 1, DG); put(0, 7, 0, R); put(0, 8, 0, W);
      break;
    case 'excavadora':
      box(-3, -2, 0, 1, -4, 3, K); box(2, 3, 0, 1, -4, 3, K);
      box(-2, 2, 1, 2, -3, 2, DG);
      box(-2, 2, 3, 5, -3, 2, Y);
      box(-2, 0, 5, 7, 0, 2, CY); box(-2, 0, 7, 7, 0, 2, Y);
      box(1, 2, 4, 8, 2, 3, Y); box(1, 2, 8, 9, 3, 5, Y);
      box(1, 2, 5, 8, 5, 6, Y); box(0, 3, 2, 4, 5, 7, DG);
      break;
    case 'turbina_lego':
      box(-3, 3, 0, 1, -3, 3, DG);
      box(-2, 2, 2, 8, -2, 2, GR);
      box(-1, 1, 3, 7, -1, 1, CY);
      box(-3, 3, 3, 3, -3, 3, Y); box(-3, 3, 6, 6, -3, 3, Y);
      box(-2, 2, 9, 10, -2, 2, B); box(-1, 1, 11, 11, -1, 1, CY);
      break;
    case 'nave_nodriza':
      box(-2, 2, 2, 4, -6, 6, W);
      box(-1, 1, 5, 6, -2, 2, CY);
      box(-6, -2, 2, 3, -4, 1, B); box(2, 6, 2, 3, -4, 1, B);
      box(-7, -6, 2, 4, -4, -1, R); box(6, 7, 2, 4, -4, -1, R);
      box(-2, -1, 2, 3, -7, -7, O); box(1, 2, 2, 3, -7, -7, O);
      box(-1, 1, 0, 1, -3, 3, DG);
      break;
    case 'rascacielos':
      box(-3, 3, 0, 1, -3, 3, DG);
      box(-2, 2, 2, 11, -2, 2, CY);
      for (let y = 2; y <= 11; y += 2) {
        box(-2, 2, y, y, -2, 2, W);
      }
      box(-1, 1, 12, 13, -1, 1, B);
      put(0, 14, 0, R); put(0, 15, 0, W);
      break;
    case 'tren_alta_velocidad':
      box(-2, 2, 0, 0, -6, 6, DG);
      box(-2, 2, 1, 3, -6, 5, W);
      box(-2, 2, 2, 2, -6, 5, R);
      box(-1, 1, 3, 3, 5, 6, CY);
      box(-2, 2, 1, 2, 6, 7, W);
      box(-1, 1, 4, 4, -4, 3, GR);
      break;
    case 'observatorio':
      box(-3, 3, 0, 4, -3, 3, W);
      box(-3, 3, 4, 4, -3, 3, B);
      box(-2, 2, 5, 7, -2, 2, W);
      box(-1, 1, 8, 8, -1, 1, W);
      box(0, 0, 6, 9, 2, 4, DG);
      put(0, 9, 5, CY);
      box(-1, 1, 0, 2, 3, 3, BR);
      break;
    default:
      box(-1, 1, 0, 2, -1, 1, Y);
  }

  return Array.from(map.values()).sort((a, b) => a.y - b.y || a.x - b.x || a.z - b.z);
}
