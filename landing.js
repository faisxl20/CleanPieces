// Navegación interactiva, galería ampliada de las 8 zonas y animaciones suaves al scroll.
// Completamente independiente del motor Three.js del videojuego.

const ZONES_INFO = [
  {
    num: 'ZONA 01',
    name: 'Habitación',
    img: './docs/media/gameplay-01-habitacion.jpg',
    short: 'Tu punto de partida: recoge los primeros ladrillos a mano entre la cama, el escritorio y la estantería.',
    detail: 'Aprende el bucle principal recogiendo piezas a mano, vendiéndolas en la Caja de Piezas o armando tus primeras figuras 3D bloque a bloque en la Mesa de Montaje para multiplicar ganancias.',
    mechanic: 'Recogida manual, tienda del taller y primeras figuras 3D',
    figures: 'Patito LEGO · Coche de Carreras · Casa del Árbol',
  },
  {
    num: 'ZONA 02',
    name: 'Salón',
    img: './docs/media/zona-02-salon.jpg',
    short: 'Un salón cálido con chimenea, sofá y ventanal donde estrenas el barrido en área y las piezas plateadas.',
    detail: 'Aumenta drásticamente el volumen de piezas repartidas por el suelo. Con el Cubo y la Escoba con recogedor barrerás montones enteros mientras empiezan a aparecer Piezas Plateadas (×8 valor).',
    mechanic: 'Barrido amplio en área y primeras Piezas Plateadas',
    figures: 'Perro Robot · Barco Pirata · Castillo Medieval',
  },
  {
    num: 'ZONA 03',
    name: 'Juguetería',
    img: './docs/media/gameplay-02-herramienta.jpg',
    short: 'Pasillos comerciales con góndolas de sets, escaparates luminosos y la llegada de tus primeros robots.',
    detail: 'Desbloquea la Aspiradora de mano, contrata tus primeros Robots Compactos y encuentra Piezas Doradas (×20 valor) para financiar módulos avanzados.',
    mechanic: 'Robots Compactos, aspirado en cono y Piezas Doradas',
    figures: 'T-Rex · Noria de Feria · Cohete Espacial',
  },
  {
    num: 'ZONA 04',
    name: 'Fábrica de LEGO',
    img: './docs/media/zona-04-fabrica.jpg',
    short: 'Nave industrial con cintas transportadoras, prensa de inyección, puente grúa y palés de producción.',
    detail: 'Introduce la automatización industrial real: instala Tolvas de Almacenamiento, Cintas Transportadoras y despliega Robots Clasificadores que separan colores con bonificación.',
    mechanic: 'Tolvas, Cintas Transportadoras y Robot Clasificador',
    figures: 'Mecha Gigante · Dragón Imperial · Estación Espacial',
  },
  {
    num: 'ZONA 05',
    name: 'Almacén Logístico',
    img: './docs/media/gameplay-03-industrial.jpg',
    short: 'Gran nave de estanterías altas, muelles de carga y pasillos con piezas agrupadas por color.',
    detail: 'Aprovecha el bono de clasificación por color (+30%), instala la Estación de Clasificación y desbloquea el Cañón Magnético de largo alcance con detección mejorada de piezas especiales.',
    mechanic: 'Pasillos por color (+30%), Estación de Clasificación y Cañón Magnético',
    figures: 'Carretilla Elevadora · Búho Mecánico · Torre del Reloj',
  },
  {
    num: 'ZONA 06',
    name: 'Centro de Reciclaje',
    img: './docs/media/zona-06-reciclaje.jpg',
    short: 'Planta eco-industrial con tolvas cromáticas, arco clasificador óptico y tubos neumáticos elevados.',
    detail: 'Zona de alta pureza con +45% de probabilidad de piezas especiales (incluidas Piezas Arcoíris con Fiebre temporal). Desbloquea el Robot Industrial, la Red de Succión y el Colector Conectado.',
    mechanic: 'Alta pureza (+45% especiales), Robot Industrial y Red de Succión',
    figures: 'Camión de Reciclaje · Grúa Pórtico · Satélite Orbital',
  },
  {
    num: 'ZONA 07',
    name: 'Megafábrica',
    img: './docs/media/gameplay-04-robots.jpg',
    short: 'Complejo de precisión con silos de polímero ABS, reactores con brazos robóticos y puente de control.',
    detail: 'Maximiza la sinergia industrial (+25% eficiencia de robots y maquinaria), instala la Prensa de Ensamblaje y desbloquea el sistema voluntario de Reconstrucción Industrial (Prestigio).',
    mechanic: 'Sinergia industrial (+25%), Prensa de Ensamblaje y Prestigio',
    figures: 'Excavadora Pesada · Reactor de Inyección · Nave Nodriza',
  },
  {
    num: 'ZONA 08',
    name: 'Ciudad LEGO',
    img: './docs/media/gameplay-05-ciudad.jpg',
    short: 'El gran diorama urbano a cielo abierto con edificios modulares, parque con fuente, nubes y monorraíl.',
    detail: 'El reto final de la campaña: millones de piezas repartidas por avenidas y plazas, con todas tus herramientas, robots, maquinaria y colecciones trabajando en conjunto (+0,5× pago en figuras).',
    mechanic: 'Diorama a cielo abierto (+0,5× figuras) y salida monumental',
    figures: 'Rascacielos Central · Tren Bala LEGO · Observatorio Estelar',
  },
];

// 1. Menú móvil desplegable
const navToggle = document.getElementById('nav-toggle');
const mobileDrawer = document.getElementById('mobile-drawer');
if (navToggle && mobileDrawer) {
  navToggle.addEventListener('click', () => {
    const isOpen = mobileDrawer.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });
  mobileDrawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      mobileDrawer.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// 2. Modal Lightbox de las 8 zonas
const modal = document.getElementById('zone-modal');
const modalTitle = document.getElementById('zone-modal-title');
const modalImg = document.getElementById('zone-modal-img');
const modalDesc = document.getElementById('zone-modal-desc');
const modalMech = document.getElementById('zone-modal-mech');
const modalFigs = document.getElementById('zone-modal-figs');
const btnClose = document.getElementById('zone-modal-close');
const btnPrev = document.getElementById('zone-modal-prev');
const btnNext = document.getElementById('zone-modal-next');

let activeZoneIdx = 0;

function openZoneModal(idx) {
  activeZoneIdx = (idx + ZONES_INFO.length) % ZONES_INFO.length;
  const z = ZONES_INFO[activeZoneIdx];
  modalTitle.textContent = `${z.num} · ${z.name}`;
  modalImg.src = z.img;
  modalImg.alt = `Captura real de ${z.num} ${z.name} en CleanPieces`;
  modalDesc.textContent = z.detail;
  modalMech.textContent = z.mechanic;
  modalFigs.textContent = z.figures;
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  btnClose.focus();
}

function closeZoneModal() {
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

document.querySelectorAll('.zone-card[data-zone]').forEach((card) => {
  card.addEventListener('click', () => {
    openZoneModal(Number(card.dataset.zone));
  });
});

if (btnClose) btnClose.addEventListener('click', closeZoneModal);
if (btnPrev) btnPrev.addEventListener('click', () => openZoneModal(activeZoneIdx - 1));
if (btnNext) btnNext.addEventListener('click', () => openZoneModal(activeZoneIdx + 1));

if (modal) {
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeZoneModal();
  });
}

window.addEventListener('keydown', (e) => {
  if (!modal || !modal.classList.contains('open')) return;
  if (e.key === 'Escape') closeZoneModal();
  else if (e.key === 'ArrowLeft') openZoneModal(activeZoneIdx - 1);
  else if (e.key === 'ArrowRight') openZoneModal(activeZoneIdx + 1);
});

// 3. Animación suave de aparición al desplazarse (respeta prefers-reduced-motion)
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const revealEls = document.querySelectorAll('.reveal');
if (reduceMotion || typeof IntersectionObserver === 'undefined') {
  revealEls.forEach((el) => el.classList.add('visible'));
} else {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  revealEls.forEach((el) => io.observe(el));
}

// 4. Resaltar sección activa en el menú superior
const sections = document.querySelectorAll('main section[id]');
const navAnchors = document.querySelectorAll('.nav-links a[href^="#"]');
if (typeof IntersectionObserver !== 'undefined' && sections.length > 0) {
  const navObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          navAnchors.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${id}`));
        }
      }
    },
    { rootMargin: '-40% 0px -50% 0px' }
  );
  sections.forEach((s) => navObserver.observe(s));
}
