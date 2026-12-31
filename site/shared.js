// Resolve as rotas a partir do diretório do site, inclusive em subpastas e no disco.
(() => {
  const root = new URL('./', document.currentScript.src);
  window.salveUrl = (path) => {
    const target = new URL(path.replace(/^\//, ''), root);
    if (target.protocol === 'file:' && target.pathname.endsWith('/')) target.pathname += 'index.html';
    return target.href;
  };
  if (location.protocol === 'file:') {
    for (const anchor of document.links) {
      if (
        !anchor.getAttribute('href')?.startsWith('#') &&
        anchor.protocol === 'file:' &&
        anchor.pathname.endsWith('/')
      ) {
        anchor.pathname += 'index.html';
      }
    }
  }
  const header = document.querySelector('.masthead');
  const toggle = header.querySelector('.toggle');
  const links = header.querySelectorAll('nav a');
  document.querySelector('#year').textContent = new Date().getFullYear();
  const scroll = () => {
    const height = document.documentElement.scrollHeight - window.innerHeight;
    header.style.setProperty(
      '--progress',
      height > 0 ? Math.min(1, Math.max(0, window.scrollY / height)) : 0,
    );
    header.classList.toggle('scrolled', window.scrollY > 48);
  };
  scroll();
  window.addEventListener('scroll', scroll, { passive: true });
  window.addEventListener('resize', scroll);
  window.addEventListener('load', scroll);
  function setMenu(open) {
    header.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  }

  toggle.addEventListener('click', () => {
    const open = !header.classList.contains('menu-open');
    setMenu(open);
    if (open) links[0].focus({ preventScroll: true });
  });
  document.addEventListener('click', (event) => {
    if (!header.contains(event.target) || event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('focusin', (event) => {
    if (!header.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && header.classList.contains('menu-open')) {
      setMenu(false);
      toggle.focus({ preventScroll: true });
    }
  });
  matchMedia('(max-width: 840px)').addEventListener('change', () => setMenu(false));

  // Atalhos de participação disponíveis em todas as páginas, a partir dos links do rodapé.
  const participate = header.querySelector('.join');
  const targets = [...document.querySelectorAll('.foot-links [data-poster]')];
  if (!targets.length || !window.HTMLDialogElement?.prototype.showModal) return;
  let choices;
  function createChoices() {
    const dialog = document.createElement('dialog');
    dialog.className = 'join-menu';
    dialog.setAttribute('aria-labelledby', 'participar-titulo');
    dialog.innerHTML = `
      <div class="join-panel">
        <div class="join-photo" aria-hidden="true"></div>
        <div class="join-list">
          <div class="join-heading">
            <h2 id="participar-titulo">Faça parte<span>.</span></h2>
            <button type="button" aria-label="Fechar opções" autofocus><svg class="icon" aria-hidden="true"><use href="#close"/></svg></button>
          </div>
        </div>
      </div>`;
    const list = dialog.querySelector('.join-list');
    const photo = dialog.querySelector('.join-photo');
    for (const [index, source] of targets.entries()) {
      const link = source.cloneNode(true);
      const image = new Image();
      image.alt = '';
      image.src = window.salveUrl('assets/fotos/' + source.dataset.poster + '.webp');
      photo.append(image);
      // A miniatura identifica a ação em telas que não têm espaço para o painel de fotos.
      link.prepend(image.cloneNode());
      link.insertAdjacentHTML(
        'beforeend',
        '<svg class="icon" aria-hidden="true"><use href="#up-right"/></svg>',
      );
      const activate = () =>
        [...photo.children].forEach((child, i) => child.classList.toggle('is-active', i === index));
      if (!index) activate();
      link.addEventListener('pointerenter', activate);
      link.addEventListener('focus', activate);
      list.append(link);
    }
    dialog.querySelector('button').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
    document.body.append(dialog);
    return dialog;
  }
  participate.setAttribute('aria-haspopup', 'dialog');
  participate.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    choices ??= createChoices();
    choices.showModal();
  });
})();
