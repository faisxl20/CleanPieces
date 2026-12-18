// Sistema de Misiones Principales, Secundarias y Desafíos breves de CleanPieces 2.0.

import { COLOR_NAMES, ROBOTS, MACHINERY } from './data.js';

export const MAIN_MISSIONS = [
  {
    id: 'm1_first_pieces',
    title: 'Primeros ladrillos',
    desc: 'Recoge 60 piezas del suelo y véndelas en la Caja de Piezas.',
    goal: 60,
    progress: (s) => Math.min(60, s.totalBricksCleaned),
    reward: { money: 80 },
  },
  {
    id: 'm2_first_tool',
    title: 'Mejor que a mano',
    desc: 'Compra el Cubo en la tienda física (E) del taller.',
    goal: 1,
    progress: (s) => (s.ownedTools.cubo ? 1 : 0),
    reward: { money: 120 },
  },
  {
    id: 'm3_first_figure',
    title: 'Manual de montaje',
    desc: 'Completa y vende tu primera figura 3D en la Mesa de Montaje.',
    goal: 1,
    progress: (s) => Math.min(1, s.figuresCompleted),
    reward: { money: 250, special: { silver: 1 } },
  },
  {
    id: 'm4_reach_salon',
    title: 'Rumbo al Salón',
    desc: 'Limpia la Habitación al 100% y cruza la puerta hacia el Salón.',
    goal: 1,
    progress: (s) => (s.maxRoomUnlocked >= 1 ? 1 : 0),
    reward: { money: 500, special: { silver: 2 } },
  },
  {
    id: 'm5_reach_jugueteria',
    title: 'Escaparate impecable',
    desc: 'Desbloquea la Juguetería (Zona 03) y compra la Aspiradora de mano.',
    goal: 2,
    progress: (s) => (s.maxRoomUnlocked >= 2 ? 1 : 0) + (s.ownedTools.aspiradora_mano ? 1 : 0),
    reward: { money: 2500, special: { silver: 2, gold: 1 } },
  },
  {
    id: 'm6_first_robot',
    title: 'Primer ayudante automático',
    desc: 'Compra al menos 1 Robot Compacto en la pestaña Robots de la tienda.',
    goal: 1,
    progress: (s) => Math.min(1, (s.robots && s.robots.compact && s.robots.compact.count) || 0),
    reward: { money: 4000, special: { silver: 3 } },
  },
  {
    id: 'm7_reach_fabrica',
    title: 'Línea de producción',
    desc: 'Alcanza la Fábrica de LEGO (Zona 04) e instala tu primera máquina industrial.',
    goal: 2,
    progress: (s) => {
      const hasMach = MACHINERY.some((m) => (s.machinery && s.machinery[m.id]) > 0) ? 1 : 0;
      return (s.maxRoomUnlocked >= 3 ? 1 : 0) + hasMach;
    },
    reward: { money: 15000, special: { gold: 2 } },
  },
  {
    id: 'm8_reach_almacen',
    title: 'Logística a gran escala',
    desc: 'Desbloquea el Almacén Logístico (Zona 05) y consigue el Cañón Magnético.',
    goal: 2,
    progress: (s) => (s.maxRoomUnlocked >= 4 ? 1 : 0) + (s.ownedTools.canon_magnetico ? 1 : 0),
    reward: { money: 65000, special: { gold: 3, rainbow: 1 } },
  },
  {
    id: 'm9_reach_reciclaje',
    title: 'Economía circular',
    desc: 'Alcanza el Centro de Reciclaje (Zona 06) y despliega un Robot Industrial.',
    goal: 2,
    progress: (s) =>
      (s.maxRoomUnlocked >= 5 ? 1 : 0) +
      Math.min(1, (s.robots && s.robots.industrial && s.robots.industrial.count) || 0),
    reward: { money: 220000, special: { gold: 4, rainbow: 2 } },
  },
  {
    id: 'm10_reach_megafabrica',
    title: 'Ingeniería de precisión',
    desc: 'Entra en la Megafábrica (Zona 07) y completa al menos 8 figuras distintas.',
    goal: 2,
    progress: (s) =>
      (s.maxRoomUnlocked >= 6 ? 1 : 0) +
      (Object.keys(s.completedFigures || {}).length >= 8 ? 1 : 0),
    reward: { money: 750000, special: { rainbow: 3 } },
  },
  {
    id: 'm11_ciudad_lego',
    title: 'Maestro de Ciudad LEGO',
    desc: 'Alcanza la Ciudad LEGO (Zona 08) y límpiala al 100% para completar la campaña.',
    goal: 2,
    progress: (s) => {
      const inCity = s.maxRoomUnlocked >= 7 ? 1 : 0;
      const cityDone = s.roomProgress && s.roomProgress.ciudad && s.roomProgress.ciudad.completed ? 1 : 0;
      return inCity + cityDone;
    },
    reward: { money: 2500000, special: { gold: 10, rainbow: 5 } },
  },
];

export const SECONDARY_MISSIONS = [
  {
    id: 's_red_500',
    title: 'Fiebre Roja',
    desc: 'Recoge 500 piezas de color Rojo.',
    goal: 500,
    progress: (s) => Math.min(500, (s.colorCleaned && s.colorCleaned[0]) || 0),
    reward: { money: 600, special: { silver: 2 } },
  },
  {
    id: 's_blue_1500',
    title: 'Marea Azul',
    desc: 'Recoge 1.500 piezas de color Azul.',
    goal: 1500,
    progress: (s) => Math.min(1500, (s.colorCleaned && s.colorCleaned[1]) || 0),
    reward: { money: 2200, special: { silver: 3, gold: 1 } },
  },
  {
    id: 's_hand_precision',
    title: 'Toque artesanal',
    desc: 'Recoge 120 piezas usando la Mano.',
    goal: 120,
    progress: (s) => Math.min(120, (s.toolCleaned && s.toolCleaned.mano) || 0),
    reward: { money: 450, special: { silver: 2 } },
  },
  {
    id: 's_broom_sweep',
    title: 'Barrido profesional',
    desc: 'Recoge 2.500 piezas con la Escoba y recogedor.',
    goal: 2500,
    progress: (s) => Math.min(2500, (s.toolCleaned && s.toolCleaned.escoba) || 0),
    reward: { money: 3200, special: { silver: 3 } },
  },
  {
    id: 's_robots_5000',
    title: 'Flota en marcha',
    desc: 'Deja que tus robots recolecten 5.000 piezas en total.',
    goal: 5000,
    progress: (s) => Math.min(5000, s.robotBricksCleaned || 0),
    reward: { money: 18000, special: { gold: 2 } },
  },
  {
    id: 's_robots_50000',
    title: 'Automatización total',
    desc: 'Alcanza 50.000 piezas recogidas por robots.',
    goal: 50000,
    progress: (s) => Math.min(50000, s.robotBricksCleaned || 0),
    reward: { money: 160000, special: { gold: 3, rainbow: 1 } },
  },
  {
    id: 's_figures_5',
    title: 'Constructor entusiasta',
    desc: 'Completa 5 figuras 3D en la Mesa de Montaje.',
    goal: 5,
    progress: (s) => Math.min(5, s.figuresCompleted || 0),
    reward: { money: 8500, special: { gold: 2 } },
  },
  {
    id: 's_figures_15',
    title: 'Coleccionista maestro',
    desc: 'Completa 15 figuras 3D en total.',
    goal: 15,
    progress: (s) => Math.min(15, s.figuresCompleted || 0),
    reward: { money: 120000, special: { gold: 4, rainbow: 2 } },
  },
  {
    id: 's_machinery_3',
    title: 'Planta conectada',
    desc: 'Instala al menos 3 tipos distintos de maquinaria industrial.',
    goal: 3,
    progress: (s) => MACHINERY.filter((m) => (s.machinery && s.machinery[m.id]) > 0).length,
    reward: { money: 55000, special: { gold: 3, rainbow: 1 } },
  },
  {
    id: 's_special_25',
    title: 'Buscador de tesoros',
    desc: 'Obtén 25 piezas especiales (Plateadas, Doradas o Arcoíris).',
    goal: 25,
    progress: (s) => {
      const st = s.specialStats || { silver: 0, gold: 0, rainbow: 0 };
      return Math.min(25, (st.silver || 0) + (st.gold || 0) + (st.rainbow || 0));
    },
    reward: { money: 45000, special: { rainbow: 2 } },
  },
];

export const CHALLENGE_TEMPLATES = [
  {
    id: 'ch_hand_precision',
    name: 'Desafío: Pinza de Oro',
    desc: 'Recoge 35 piezas usando únicamente la Mano en 45 segundos.',
    duration: 45,
    goal: 35,
    rule: 'tool',
    toolId: 'mano',
    minRoomIndex: 0,
    reward: (roomIdx) => ({ money: Math.round(350 * Math.pow(2.4, roomIdx)), special: { silver: 2 } }),
  },
  {
    id: 'ch_color_hunt',
    name: 'Desafío: Clasificación Exprés',
    desc: (colorIdx) => `Recoge 120 piezas de color ${COLOR_NAMES[colorIdx]} en 60 segundos.`,
    duration: 60,
    goal: 120,
    rule: 'color',
    minRoomIndex: 1,
    reward: (roomIdx) => ({ money: Math.round(700 * Math.pow(2.4, roomIdx)), special: { silver: 2, gold: roomIdx >= 2 ? 1 : 0 } }),
  },
  {
    id: 'ch_broom_blitz',
    name: 'Desafío: Barrido Relámpago',
    desc: 'Recoge 280 piezas con la Escoba y recogedor en 50 segundos.',
    duration: 50,
    goal: 280,
    rule: 'tool',
    toolId: 'escoba',
    minRoomIndex: 1,
    reward: (roomIdx) => ({ money: Math.round(900 * Math.pow(2.4, roomIdx)), special: { gold: 1 } }),
  },
  {
    id: 'ch_speed_clean',
    name: 'Desafío: Turno Intensivo',
    desc: 'Limpia el objetivo de piezas en 55 segundos con cualquier herramienta.',
    duration: 55,
    goal: 450,
    rule: 'any',
    minRoomIndex: 2,
    reward: (roomIdx) => ({ money: Math.round(1400 * Math.pow(2.4, roomIdx)), special: { gold: 1, rainbow: roomIdx >= 4 ? 1 : 0 } }),
  },
];

export function getActiveMainMission(state) {
  const done = (state.missions && state.missions.completedMain) || {};
  for (const m of MAIN_MISSIONS) {
    if (!done[m.id]) return m;
  }
  return null;
}

export function startChallengeInstance(template, roomIndex) {
  const colorIdx = template.rule === 'color' ? Math.floor(Math.random() * 5) : -1;
  const scaledGoal =
    template.rule === 'any'
      ? Math.round(template.goal * Math.pow(1.65, Math.max(0, roomIndex - 2)))
      : template.goal;

  return {
    id: template.id,
    name: template.name,
    desc: typeof template.desc === 'function' ? template.desc(colorIdx) : template.desc,
    rule: template.rule,
    toolId: template.toolId || null,
    colorIdx,
    goal: scaledGoal,
    current: 0,
    timeLeft: template.duration,
    duration: template.duration,
    reward: template.reward(roomIndex),
  };
}
