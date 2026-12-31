(() => {
  const poster = document.querySelector('.poster');
  if (poster && location.protocol !== 'file:' && location.hostname !== '127.0.0.1') {
    poster.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey) return;
      event.preventDefault();
      const player = document.createElement('iframe');
      player.title = 'Momentos da primeira edição de O Salve é pra Jesus';
      player.src = 'https://www.youtube.com/embed/d0HzDBlF0t4?autoplay=1&rel=0';
      player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      player.allowFullscreen = true;
      player.referrerPolicy = 'strict-origin-when-cross-origin';
      poster.replaceWith(player);
      player.focus({ preventScroll: true });
    });
  }

  document.querySelector('[data-imprimir]')?.addEventListener('click', () => window.print());
  const button = document.querySelector('[data-copiar], [data-compartilhar]');
  const status = document.querySelector('.copiado');
  const artwork = document.querySelector('.qr-arte');
  if (artwork) {
    // Ao salvar pelo diálogo de impressão, o cartaz deve abrir o cadastro oficial.
    const preview = artwork.href;
    window.addEventListener('beforeprint', () => (artwork.href = button.dataset.copiar));
    window.addEventListener('afterprint', () => (artwork.href = preview));
  }
  button.addEventListener('click', async () => {
    const url = button.dataset.copiar || button.dataset.compartilhar;
    if (button.dataset.compartilhar && navigator.share) {
      try {
        await navigator.share({ title: 'O Salve é pra Jesus · Primeira edição', url });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = 'Link copiado!';
    } catch {
      const input = document.createElement('input');
      input.type = 'text';
      input.readOnly = true;
      input.value = url;
      input.setAttribute('aria-label', 'Link para copiar');
      status.replaceChildren('Copie este link ', input);
      input.select();
    }
  });
})();
