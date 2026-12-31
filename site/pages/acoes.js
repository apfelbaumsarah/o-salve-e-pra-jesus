(() => {
  const list = document.querySelector('#mantimentos');
  if (!list) return;

  const inputs = [...list.querySelectorAll('input[type="checkbox"]')];
  const summary = list.querySelector('#lista-resumo');
  const clear = list.querySelector('#lista-limpar');
  const pickupLinks = document.querySelectorAll('[data-link-coleta]');
  const originalText = summary.textContent;

  function updateList() {
    const selection = inputs.filter((item) => item.checked).map((item) => item.value);
    const count = selection.length;
    const url = new URL(window.salveUrl('/coleta/'), document.baseURI);
    if (count) url.searchParams.set('itens', selection.join(', '));
    for (const link of pickupLinks) link.href = url.href;
    clear.hidden = !count;
    const label = count === 1 ? '1 item selecionado' : count + ' itens selecionados';
    summary.textContent = count ? label + '. Sua lista vai aparecer no formulário de coleta.' : originalText;
  }

  list.addEventListener('change', updateList);
  clear.addEventListener('click', () => {
    for (const input of inputs) input.checked = false;
    updateList();
    inputs[0].focus({ preventScroll: true });
  });
  window.addEventListener('pageshow', updateList);
  updateList();
})();
