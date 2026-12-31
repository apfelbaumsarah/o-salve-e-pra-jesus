(() => {
  const grid = document.querySelector('.album-grid');
  const photos = window.salveFotos;
  const key = 'salve.favoritas.1-edicao';
  const count = document.querySelector('[data-fav-count]');
  let persistent = true;
  function readFavorites() {
    try {
      const ids = JSON.parse(localStorage.getItem(key) || '[]');
      return new Set(Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : []);
    } catch {
      persistent = false;
      return new Set();
    }
  }
  let favorites = readFavorites();
  if (!grid || !photos?.length) {
    // A capa não precisa carregar a lista de 610 fotos.
    if (count) {
      const update = () => (count.textContent = readFavorites().size);
      update();
      window.addEventListener('pageshow', update);
      window.addEventListener('storage', update);
    }
    return;
  }
  const ids = photos.map((url) => url.split('/').pop());
  const all = photos.map((_, index) => index);
  const filters = document.querySelector('.album-filters');
  const allButton = filters.querySelector('.album-all');
  const savedButton = filters.querySelector('.album-bookmarks');
  const feedback = document.querySelector('.album-feedback');
  const empty = document.querySelector('.album-empty');
  const heart = document.querySelector('#album-heart').content.firstElementChild;
  let savedOnly = location.hash === '#favoritas';
  let saved = [];
  filters.hidden = false;

  const perPage = 50;
  const pageCount = Math.ceil(photos.length / perPage);
  const currentPage = Number(document.body.dataset.page) || 1;
  const start = (currentPage - 1) * perPage;
  const end = Math.min(start + perPage, photos.length);
  const pageUrl = (page) =>
    window.salveUrl('/galeria/salve-pra-jesus-1-edicao/' + (page > 1 ? page + '/' : ''));

  const bar = document.getElementById('album-pager').content.firstElementChild;
  bar.querySelector('.album-range').innerHTML =
    'Fotos <strong>' + (start + 1) + ' a ' + end + '</strong> de ' + photos.length;
  bar.querySelector('.album-select span').textContent = 'Página ' + currentPage + ' de ' + pageCount;
  const select = bar.querySelector('select');
  for (let number = 1; number <= pageCount; number++) {
    const option = new Option('Página ' + number, pageUrl(number), false, number === currentPage);
    select.add(option);
  }
  function setPageLink(selector, number) {
    const link = bar.querySelector(selector);
    if (number >= 1 && number <= pageCount) link.href = pageUrl(number);
    else {
      link.setAttribute('role', 'link');
      link.setAttribute('aria-disabled', 'true');
    }
  }
  setPageLink('.album-prev', currentPage - 1);
  setPageLink('.album-next', currentPage + 1);
  grid.before(bar.cloneNode(true));
  grid.after(bar.cloneNode(true));
  for (const menu of document.querySelectorAll('.album-select select')) {
    menu.selectedIndex = currentPage - 1;
    menu.addEventListener('change', () => location.assign(menu.value));
    window.addEventListener('pageshow', () => {
      menu.selectedIndex = currentPage - 1;
    });
  }

  // Cada imagem original pode ser grande. Só pedimos as fotos perto da área visível.
  const status = document.querySelector('.album-fallback');
  status.hidden = true;
  status.classList.add('album-offline');
  const observer =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            for (const { isIntersecting, target } of entries) {
              if (isIntersecting) {
                observer.unobserve(target);
                target.src = target.closest('a').href;
              }
            }
          },
          { rootMargin: '200px 0px' },
        )
      : null;

  const viewer = document.querySelector('.album-viewer');
  const stage = viewer.querySelector('.album-stage');
  const largePhoto = stage.querySelector('img');
  const loading = stage.querySelector('.album-loading');
  const previous = viewer.querySelector('.album-prev');
  const next = viewer.querySelector('.album-next');
  const caption = viewer.querySelector('figcaption');
  const download = viewer.querySelector('.album-save');
  const downloadStatus = viewer.querySelector('.album-save-status');
  const original = viewer.querySelector('.album-original');
  const viewerHeart = heart.cloneNode(true);
  viewer.querySelector('.album-toolbar').prepend(viewerHeart);
  let currentPhoto = start;
  let pendingDownload;

  function resetDownload() {
    pendingDownload?.abort();
    pendingDownload = null;
    download.removeAttribute('aria-disabled');
    downloadStatus.textContent = '';
  }

  function setHeart(button, index) {
    button.setAttribute('aria-pressed', favorites.has(ids[index]));
    button.setAttribute('aria-label', 'Foto ' + (index + 1) + ' como favorita');
  }
  function updateCount() {
    saved = all.filter((index) => favorites.has(ids[index]));
    count.textContent = saved.length;
  }
  function updateEmpty() {
    empty.hidden = !savedOnly || saved.length > 0;
    if (!persistent) feedback.classList.remove('sr');
  }
  function toggleFavorite(index) {
    const removing = favorites.has(ids[index]);
    const position = saved.indexOf(index);
    if (removing) favorites.delete(ids[index]);
    else favorites.add(ids[index]);
    if (persistent) {
      try {
        localStorage.setItem(key, JSON.stringify([...favorites]));
      } catch {
        persistent = false;
      }
    }
    updateCount();
    const notice = persistent ? '' : ' O navegador só guarda favoritas enquanto esta página estiver aberta.';
    feedback.textContent =
      'Foto ' + (index + 1) + (removing ? ' removida das favoritas.' : ' adicionada às favoritas.') + notice;
    const tile = grid.querySelector('[data-photo="' + index + '"]');
    if (savedOnly && removing) {
      tile.remove();
      updateEmpty();
      const replacement = saved[Math.min(position, saved.length - 1)];
      if (viewer.open) {
        if (replacement === undefined) viewer.close();
        else showPhoto(replacement);
      } else {
        const target =
          grid.querySelector('[data-photo="' + replacement + '"] button') || empty.querySelector('button');
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: 'nearest' });
      }
      status.hidden = !grid.querySelector('[data-failed]');
    } else {
      setHeart(tile.querySelector('button'), index);
      setHeart(viewerHeart, index);
    }
  }

  function move(delta) {
    const index = savedOnly ? saved[saved.indexOf(currentPhoto) + delta] : currentPhoto + delta;
    if (index !== undefined) showPhoto(index);
  }
  function showPhoto(index) {
    if (index < 0 || index >= photos.length) return;
    const hash = '#foto-' + (index + 1);
    if (!savedOnly && (index < start || index >= end)) {
      location.replace(pageUrl(Math.floor(index / perPage) + 1) + hash);
      return;
    }
    currentPhoto = index;
    resetDownload();
    const title = 'Foto ' + (index + 1) + ' de ' + photos.length;
    caption.textContent = title;
    previous.disabled = savedOnly ? index === saved[0] : index === 0;
    next.disabled = savedOnly ? index === saved[saved.length - 1] : index === photos.length - 1;
    setHeart(viewerHeart, index);
    loading.textContent = 'Carregando foto…';
    largePhoto.hidden = true;
    largePhoto.alt = 'O Salve é pra Jesus, 1ª edição. ' + title;
    largePhoto.src = photos[index];
    original.href = photos[index];
    download.href = photos[index];
    download.download = 'salve-pra-jesus-1-edicao-' + String(index + 1).padStart(3, '0') + '.webp';
    if (!viewer.open) viewer.showModal();
    if (!savedOnly) history.replaceState(null, '', hash);
  }

  function renderGallery() {
    observer?.disconnect();
    status.hidden = true;
    grid.replaceChildren();
    allButton.setAttribute('aria-pressed', !savedOnly);
    savedButton.setAttribute('aria-pressed', savedOnly);
    for (const bar of document.querySelectorAll('.album-bar')) bar.hidden = savedOnly;
    updateCount();
    updateEmpty();
    for (const index of savedOnly ? saved : all.slice(start, end)) {
      const tile = document.createElement('div');
      tile.dataset.photo = index;
      const like = heart.cloneNode(true);
      setHeart(like, index);
      like.addEventListener('click', () => toggleFavorite(index));
      const link = document.createElement('a');
      link.href = photos[index];
      link.target = '_blank';
      link.rel = 'noopener';
      link.setAttribute('aria-label', 'Abrir foto ' + (index + 1));
      link.setAttribute('aria-haspopup', 'dialog');
      link.dataset.number = String(index + 1).padStart(3, '0');
      const photo = new Image();
      photo.alt = '';
      photo.decoding = 'async';
      photo.onload = () => {
        delete link.dataset.failed;
        photo.classList.add('album-loaded');
        status.hidden = !grid.querySelector('[data-failed]');
      };
      photo.onerror = () => {
        link.dataset.failed = 'Foto ' + (index + 1) + ' indisponível';
        status.hidden = false;
      };
      link.addEventListener('click', (event) => {
        if (!viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        showPhoto(index);
      });
      link.prepend(photo);
      tile.append(link, like);
      grid.append(tile);
      if (observer) observer.observe(photo);
      else {
        photo.loading = 'lazy';
        photo.src = link.href;
      }
    }
  }
  function filterFavorites(only) {
    if (savedOnly === only) return;
    savedOnly = only;
    history.replaceState(null, '', only ? '#favoritas' : location.pathname + location.search);
    renderGallery();
    (only ? savedButton : allButton).focus({ preventScroll: true });
  }
  viewerHeart.addEventListener('click', () => toggleFavorite(currentPhoto));
  allButton.addEventListener('click', () => filterFavorites(false));
  empty.querySelector('button').addEventListener('click', () => filterFavorites(false));
  savedButton.addEventListener('click', () => filterFavorites(true));
  renderGallery();
  window.addEventListener('pageshow', (event) => {
    if (persistent && event.persisted) {
      favorites = readFavorites();
      renderGallery();
    }
  });

  window.addEventListener('online', () => {
    for (const link of grid.querySelectorAll('[data-failed]')) link.querySelector('img').src = link.href;
    if (viewer.open && largePhoto.hidden) showPhoto(currentPhoto);
  });

  largePhoto.onload = () => {
    loading.textContent = '';
    largePhoto.hidden = false;
  };
  largePhoto.onerror = () => {
    loading.textContent = 'Não foi possível carregar a foto. Tente abrir o original.';
  };
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  viewer.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') move(-1);
    if (event.key === 'ArrowRight') move(1);
  });
  viewer.querySelector('.close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', (event) => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', () => {
    resetDownload();
    if (!savedOnly) history.replaceState(null, '', location.pathname + location.search);
    const link = grid.querySelector('[data-photo="' + currentPhoto + '"] a') || empty.querySelector('button');
    link.focus({ preventScroll: true });
    link.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  });
  let touch;
  stage.addEventListener(
    'touchstart',
    (event) => {
      touch = event.touches.length === 1 ? event.touches[0] : null;
    },
    { passive: true },
  );
  stage.addEventListener(
    'touchend',
    (event) => {
      if (!touch) return;
      const dx = event.changedTouches[0].clientX - touch.clientX;
      const dy = event.changedTouches[0].clientY - touch.clientY;
      touch = null;
      if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.5)) {
        move(dx < 0 ? 1 : -1);
      }
    },
    { passive: true },
  );

  // O download de um arquivo remoto usa um Blob local para preservar o nome da foto.
  download.addEventListener('click', async (event) => {
    event.preventDefault();
    if (pendingDownload) return;
    const operation = new AbortController();
    pendingDownload = operation;
    download.setAttribute('aria-disabled', 'true');
    downloadStatus.textContent = 'Preparando download…';
    try {
      const response = await fetch(download.href, { signal: operation.signal });
      if (!response.ok) throw new Error('Foto indisponível');
      const blob = await response.blob();
      if (operation.signal.aborted) return;
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = download.download;
      viewer.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      downloadStatus.textContent = '';
    } catch {
      if (!operation.signal.aborted) downloadStatus.textContent = 'Use “Ver original” para salvar a foto.';
    } finally {
      if (pendingDownload === operation) {
        pendingDownload = null;
        download.removeAttribute('aria-disabled');
      }
    }
  });
  function followHash() {
    const match = location.hash.match(/^#foto-(\d+)$/);
    if (match && viewer.showModal) {
      filterFavorites(false);
      showPhoto(Number(match[1]) - 1);
    } else if (location.hash === '#favoritas') {
      if (viewer.open) viewer.close();
      filterFavorites(true);
    }
  }
  followHash();
  window.addEventListener('hashchange', followHash);
})();
