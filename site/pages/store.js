(() => {
  const $ = (s) => document.querySelector(s);
  const all = (s) => [...document.querySelectorAll(s)];
  const photos = all('.look-thumbs button');
  const tones = all('[name=cor]');
  const label = (tone) => tone[0].toUpperCase() + tone.slice(1);
  const main = $('.look-open img');
  const zoom = $('.shop-zoom');
  const zoomStage = $('.zoom-stage');
  const compare = $('.compare');
  const share = $('.share-dialog');
  const less = $('.unit-control button:first-child');
  const more = $('.unit-control button:last-child');
  const direct = $('.direct');
  const preview = location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const params = new URLSearchParams(location.search);
  let tone = 'preta',
    quantity = 1,
    index = 0;
  const size = () => $('[name=tamanho]:checked')?.value;
  const two = (n) => String(n).padStart(2, '0');

  function update() {
    const units = quantity === 1 ? 'uma camiseta' : quantity + ' camisetas';
    const message =
      'Oi, vim pelo site! Gostaria de pedir ' +
      units +
      ' do Salve, cor ' +
      label(tone) +
      ', tamanho ' +
      size() +
      '.';
    direct.href = size() ? 'https://wa.me/5519983095193?text=' + encodeURIComponent(message) : '#shirt-name';
    $('.unit-control output').value = quantity;
    less.disabled = quantity <= 1;
    more.disabled = quantity >= 99;
    const path = 'store/?cor=' + tone;
    share.querySelector('input').value =
      location.protocol === 'file:' ? 'https://www.salveprajesus.com/' + path : window.salveUrl(path);
  }
  function selectPhoto(n, animate = true) {
    index = (n + photos.length) % photos.length;
    const thumb = photos[index],
      src = thumb.querySelector('img');
    if (thumb.dataset.tone) tone = thumb.dataset.tone;
    for (const radio of tones) radio.checked = radio.value === tone;
    $('.choose-tone legend span').textContent = label(tone);
    photos.forEach((button, i) => button.setAttribute('aria-pressed', i === index));
    $('.look-controls span').textContent = two(index + 1) + ' / ' + two(photos.length);
    main.src = src.src;
    main.alt = src.alt;
    $('.look-open').setAttribute('aria-label', 'Ampliar foto. ' + src.alt);
    if (animate && motion.matches)
      main.animate(
        [
          { opacity: 0.4, transform: 'scale(1.045)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        { duration: 420, easing: 'cubic-bezier(.22,.61,.36,1)' },
      );
    if (zoom.open) showZoom();
    update();
  }
  const photoIndex = (cor) => photos.findIndex((photo) => photo.dataset.tone === cor);
  function choose(cor) {
    const position = photoIndex(cor);
    selectPhoto(position < 0 ? 0 : position);
  }
  tones.forEach((input) => input.addEventListener('change', () => choose(input.value)));
  photos.forEach((el, n) => el.addEventListener('click', () => selectPhoto(n)));
  $('.choose-size').addEventListener('change', () => {
    $('.choose-size').classList.remove('missing');
    $('#shop-hint').textContent = '';
    update();
  });
  less.onclick = () => {
    quantity = Math.max(quantity - 1, 1);
    update();
  };
  more.onclick = () => {
    quantity = Math.min(quantity + 1, 99);
    update();
  };
  function canOrder() {
    if (size()) return true;
    $('#shop-hint').textContent = 'Escolha um tamanho pra continuar.';
    $('.choose-size').classList.add('missing');
    $('[name=tamanho]').focus({ preventScroll: true });
    $('.choose-size').scrollIntoView({ block: 'center' });
    return false;
  }
  direct.addEventListener('click', (e) => {
    if (!canOrder()) e.preventDefault();
  });
  $('.buy').addEventListener('click', () => {
    if (!canOrder()) return;
    window.sacola.adicionar({ cor: tone, tamanho: size(), quantidade: quantity });
    quantity = 1;
    update();
  });
  all('[data-wear]').forEach((button) =>
    button.addEventListener('click', () => {
      choose(button.dataset.wear);
      $('.look-open').focus({ preventScroll: true });
      // Aguarda o navegador concluir o deslocamento anterior antes de voltar à foto.
      requestAnimationFrame(() => window.scrollTo({ top: 0 }));
    }),
  );
  function wireGallery(frame, prev, next) {
    $(prev).onclick = () => selectPhoto(index - 1);
    $(next).onclick = () => selectPhoto(index + 1);
    $(frame).addEventListener('keydown', (e) => {
      if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
      e.preventDefault();
      selectPhoto(index + (e.key === 'ArrowRight' ? 1 : -1));
      if (photos.includes(e.target)) photos[index].focus({ preventScroll: true });
    });
  }
  wireGallery('.lookbook', '.look-prev', '.look-next');
  wireGallery('.shop-zoom', '.shop-zoom .previous', '.shop-zoom .next');
  for (const dlg of [zoom, compare, share]) {
    dlg.addEventListener('click', (e) => {
      const box = dlg.getBoundingClientRect();
      if (
        e.target === dlg &&
        (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
      )
        dlg.close();
    });
    dlg.querySelector('.close, .compare-top button').onclick = () => dlg.close();
  }
  let enlarged = false,
    x = 0,
    y = 0;
  const zoomImage = zoomStage.querySelector('img');
  function pan(dx, dy) {
    const limit = (len) => Math.max(0, zoomImage.offsetWidth - len / 2);
    const clamp = (n, max) => Math.min(max, Math.max(n, -max));
    x = clamp(dx, limit(zoomStage.clientWidth));
    y = clamp(dy, limit(zoomStage.clientHeight));
    zoomStage.style.setProperty('--x', x + 'px');
    zoomStage.style.setProperty('--y', y + 'px');
  }
  function focusZoom(enable, dx = 0, dy = 0) {
    enlarged = enable;
    zoomStage.classList.toggle('is-zoomed', enable);
    zoomStage.style.setProperty('--scale', enable ? 2 : 1);
    pan(dx, dy);
    $('.zoom-toggle').setAttribute('aria-pressed', enable);
    $('.zoom-toggle').textContent = enable ? 'Ver foto inteira' : 'Ampliar 2×';
  }
  function showZoom() {
    zoomImage.src = main.src;
    zoomImage.alt = main.alt;
    focusZoom(false);
  }
  $('.zoom-toggle').onclick = () => focusZoom(!enlarged);
  $('.look-open').onclick = $('.look-expand').onclick = () => {
    zoom.showModal();
    showZoom();
  };
  for (const target of [$('.look-open'), zoomStage]) {
    let start,
      dragged = false;
    target.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0) {
        start = null;
        return;
      }
      dragged = false;
      start = { x: e.clientX, y: e.clientY, px: x, py: y };
      target.setPointerCapture(e.pointerId);
    });
    target.addEventListener('pointermove', (e) => {
      if (!start) return;
      const dx = e.clientX - start.x,
        dy = e.clientY - start.y;
      if (zoom.open && enlarged) {
        if (Math.hypot(dx, dy) > 5) dragged = true;
        pan(start.px + dx, start.py + dy);
      }
    });
    target.addEventListener('pointercancel', () => {
      start = null;
    });
    target.addEventListener('pointerup', (e) => {
      if (!start) return;
      const dx = e.clientX - start.x,
        dy = e.clientY - start.y;
      if ((!zoom.open || !enlarged) && Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        selectPhoto(index + (dx > 0 ? -1 : 1));
        dragged = true;
      }
      start = null;
    });
    target.addEventListener(
      'click',
      (e) => {
        if (dragged && e.detail !== 0) {
          e.stopImmediatePropagation();
          dragged = false;
          return;
        }
        if (target === zoomStage) {
          if (enlarged) focusZoom(false);
          else
            focusZoom(
              true,
              (zoomStage.clientWidth / 2 - e.clientX) * 1.7,
              (zoomStage.clientHeight / 2 - e.clientY) * 1.7,
            );
        }
      },
      true,
    );
  }
  const panels = all('.compare-looks > div');
  function drawComparison() {
    for (const panel of panels) {
      const color = panel.querySelector('select').value;
      const src = photos[photoIndex(color)].querySelector('img');
      const img = panel.querySelector('img');
      img.src = src.src;
      img.alt = src.alt;
      img.dataset.tone = color;
      panel.querySelector('button').textContent = 'Escolher ' + color;
    }
  }
  for (const [i, panel] of panels.entries()) {
    const dial = panel.querySelector('select');
    tones.forEach((radio) => dial.add(new Option(label(radio.value), radio.value)));
    dial.onchange = () => {
      const other = panels[1 - i].querySelector('select');
      if (other.value === dial.value) other.value = other.value === 'preta' ? 'branca' : 'preta';
      drawComparison();
    };
    panel.querySelector('button').onclick = () => {
      choose(dial.value);
      compare.close();
    };
  }
  $('.compare-open').onclick = () => {
    panels[0].querySelector('select').value = tone;
    panels[1].querySelector('select').value = tone === 'preta' ? 'branca' : 'preta';
    drawComparison();
    compare.showModal();
  };
  $('.share-look').onclick = async () => {
    const url = share.querySelector('input').value;
    if (navigator.share && !preview) {
      try {
        await navigator.share({ title: 'Camiseta Salve · ' + label(tone), url });
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }
    share.querySelector('[role=status]').textContent =
      location.protocol === 'file:'
        ? 'O link abre a loja que já está publicada.'
        : preview
          ? 'Durante a prévia, o link só abre neste computador.'
          : '';
    share.showModal();
    share.querySelector('input').select();
  };
  $('.copy-look').onclick = async () => {
    const input = share.querySelector('input'),
      status = share.querySelector('[role=status]');
    try {
      await navigator.clipboard.writeText(input.value);
      status.textContent = 'Link copiado!';
    } catch {
      input.select();
      status.textContent = 'Copie o link selecionado.';
    }
  };
  selectPhoto(Math.max(0, photoIndex(params.get('cor'))), false);
  window.addEventListener('pageshow', () => selectPhoto(index, false));
})();
