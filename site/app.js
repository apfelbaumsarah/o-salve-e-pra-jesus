const header = document.querySelector('.masthead');
const toggle = header.querySelector('.toggle');
const links = [...header.querySelectorAll('nav a')];
const sections = [...document.querySelectorAll('main > section')];
const tape = document.querySelector('.tape');
const words = tape.firstElementChild;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// A faixa acompanha a rolagem, sem rotação automática de conteúdo.
tape.prepend(words.cloneNode(true));
tape.append(words.cloneNode(true));
let activeSection;
function updatePage() {
  const section = sections.filter((s) => s.getBoundingClientRect().top < innerHeight * 0.34).pop();
  if (activeSection !== section) {
    activeSection = section;
    for (const link of links) {
      if (link.hash === '#' + section?.id || link.dataset.section === section?.id)
        link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  const shift = reducedMotion.matches ? 0 : Math.min(window.scrollY * 0.14, 200);
  tape.style.setProperty('--offset', -shift + 'px');
}
let scheduled = false;
function scheduleUpdate() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => {
    updatePage();
    scheduled = false;
  });
}
window.addEventListener('scroll', scheduleUpdate, { passive: true });
window.addEventListener('resize', scheduleUpdate);
reducedMotion.addEventListener('change', updatePage);
updatePage();

function onSwipe(element, move) {
  let start;
  element.addEventListener(
    'touchstart',
    (event) => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    },
    { passive: true },
  );
  element.addEventListener(
    'touchend',
    (event) => {
      if (!start) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - start.clientX;
      const dy = end.clientY - start.clientY;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx > 0 ? -1 : 1);
      start = null;
    },
    { passive: true },
  );
}

function bindControls(area, move) {
  area.querySelector('.previous').addEventListener('click', () => move(-1));
  area.querySelector('.next').addEventListener('click', () => move(1));
  area.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') move(-1);
    if (event.key === 'ArrowRight') move(1);
  });
  onSwipe(area, move);
}

const hero = document.querySelector('.hero');
const portraits = hero.querySelectorAll('.portrait');
let slide = 0;
bindControls(hero, (delta) => {
  slide = (slide + delta + portraits.length) % portraits.length;
  portraits.forEach((item, i) => item.classList.toggle('is-shown', i === slide));
  hero.style.setProperty('--slide', slide);
  hero.querySelector('.current').textContent = String(slide + 1).padStart(2, '0');
  hero.querySelector('.slide-status').textContent =
    'Foto ' + (slide + 1) + ' de ' + portraits.length + '. ' + portraits[slide].alt;
});

hero.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || reducedMotion.matches) return;
  const bounds = hero.getBoundingClientRect();
  hero.style.setProperty('--axis-x', (e.clientX / bounds.width - 0.5) * 20 + 'px');
  hero.style.setProperty('--axis-y', ((e.clientY - bounds.top) / bounds.height - 0.5) * 17 + 'px');
});
hero.addEventListener('pointerleave', () => {
  hero.style.removeProperty('--axis-x');
  hero.style.removeProperty('--axis-y');
});
const swatches = [...document.querySelectorAll('[data-select]')];
for (const button of swatches)
  button.addEventListener('click', () => {
    const tone = button.dataset.select;
    swatches.forEach((option) => option.setAttribute('aria-pressed', option === button));
    const image = document.querySelector('.product img');
    image.src = window.salveUrl('assets/loja/' + (tone === 'bege' ? 'branca-bege' : tone) + '.webp');
    image.alt = tone === 'bege' ? 'Camiseta bege à direita da branca' : 'Camiseta ' + tone + ' da Salve';
    document.querySelector('.store .pill').href = window.salveUrl('store/?cor=' + tone);
    if (!reducedMotion.matches)
      image.animate(
        [
          { opacity: 0.5, scale: '1.04' },
          { opacity: 1, scale: 1 },
        ],
        { duration: 360 },
      );
  });
const prints = [
  [
    'taquaral',
    'Público na Concha Acústica do Taquaral',
    'Taquaral, Campinas',
    'abraco',
    'Um abraço entre duas mulheres',
  ],
  [
    'bastidores',
    'Equipe do Salve nos bastidores',
    'Nos bastidores',
    'fotografo',
    'Fotógrafo confere a câmera',
  ],
  ['aceno', 'Rapaz sorrindo e acenando para a câmera', 'No meio da galera', 'fe', 'Um rapaz levanta as mãos'],
  [
    'concha',
    'Concha Acústica sob o céu azul de Campinas',
    'Primeira edição',
    'instrumentista',
    'Músico de braços abertos no palco',
  ],
];
let print = 0;
const stack = document.querySelector('.print-stack');
function turnPrint(delta) {
  print = (print + delta + prints.length) % prints.length;
  const [cover, alt, legend, small, caption] = prints[print];
  const [one, two] = stack.querySelectorAll('img');
  one.src = 'assets/fotos/' + cover + '.webp';
  one.alt = alt;
  two.src = 'assets/fotos/' + small + '.webp';
  two.alt = caption;
  stack.querySelector('figcaption').textContent = legend;
  if (!reducedMotion.matches) {
    stack.querySelector('figure').animate(
      [
        { translate: '-14px 12px', opacity: 0.4, rotate: '-4deg' },
        { translate: '0', opacity: 1, rotate: '0deg' },
      ],
      { duration: 410 },
    );
    two.animate(
      [
        { translate: '23px -14px', opacity: 0.4, rotate: '10deg' },
        { translate: '0', opacity: 1, rotate: '0deg' },
      ],
      { duration: 480 },
    );
  }
}
stack.querySelector('figcaption').setAttribute('aria-live', 'polite');
stack.querySelector('.sticker').addEventListener('click', () => turnPrint(1));
onSwipe(stack, turnPrint);
const rail = document.querySelector('.mosaic');
const before = document.querySelector('.snap-controls .previous');
const after = document.querySelector('.snap-controls .next');
const gallery = [...rail.querySelectorAll('a')];
function updateRail() {
  before.disabled = rail.scrollLeft <= 1;
  after.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 1;
}
function advanceRail(delta) {
  const stops = gallery.map((link) => link.offsetLeft - gallery[0].offsetLeft);
  const left =
    delta > 0
      ? (stops.find((x) => x > rail.scrollLeft + 2) ?? rail.scrollWidth)
      : (stops.reverse().find((x) => x < rail.scrollLeft - 2) ?? 0);
  rail.scrollTo({ left, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
}
before.onclick = () => advanceRail(-1);
after.onclick = () => advanceRail(1);
rail.addEventListener('scroll', updateRail, { passive: true });
rail.addEventListener('keydown', (event) => {
  if (event.target !== rail || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  advanceRail(event.key === 'ArrowRight' ? 1 : -1);
});
window.addEventListener('resize', updateRail);
updateRail();
for (const dialog of document.querySelectorAll('dialog.viewer, dialog.film')) {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}

const viewer = document.querySelector('.viewer');
const viewImage = viewer.querySelector('img');
let photo = 0;
function displayPhoto(index) {
  photo = (index + gallery.length) % gallery.length;
  viewImage.src = gallery[photo].href;
  viewImage.alt = gallery[photo].querySelector('img').alt;
  viewer.querySelector('figcaption').textContent = photo + 1 + ' / ' + gallery.length + ' — ' + viewImage.alt;
}
gallery.forEach((link, index) => {
  link.insertAdjacentHTML('beforeend', '<svg class="icon" aria-hidden="true"><use href="#expand"/></svg>');
  link.setAttribute('aria-haspopup', 'dialog');
  link.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || !viewer.showModal) return;
    event.preventDefault();
    displayPhoto(index);
    viewer.showModal();
  });
});
bindControls(viewer, (delta) => displayPhoto(photo + delta));

const film = document.querySelector('.film');
const player = film.querySelector('.player');
let openedFromMenu = false;
document.querySelectorAll('.video-trigger').forEach((link) => {
  // O YouTube pode recusar o player incorporado em arquivos e endereços de IP locais.
  if (location.protocol === 'file:' || location.hostname === '127.0.0.1' || !film.showModal) {
    link.target = '_blank';
    link.rel = 'noopener';
    return;
  }
  link.setAttribute('aria-haspopup', 'dialog');
  link.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    openedFromMenu = header.classList.contains('menu-open');
    const iframe = document.createElement('iframe');
    iframe.title = 'Momentos da primeira edição de O Salve é pra Jesus';
    iframe.src = 'https://www.youtube.com/embed/d0HzDBlF0t4?autoplay=1&rel=0';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.allowFullscreen = true;
    player.append(iframe);
    film.showModal();
  });
});
film.addEventListener('close', () => {
  player.replaceChildren();
  if (openedFromMenu && toggle.offsetWidth) {
    toggle.focus({ preventScroll: true });
  }
});

// O cartaz só é carregado quando alguém pede para ver o anúncio.
const announcement = document.querySelector('#segunda-edicao');
const editionButton = document.querySelector('.edition-open');
if (announcement.showModal) {
  editionButton.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    announcement.querySelector('img').src = announcement.querySelector('.edition-art').href;
    announcement.showModal();
  });
  announcement.querySelector('button').onclick = () => announcement.close();
  announcement.onclick = (event) => {
    if (event.target === announcement) announcement.close();
  };
}
