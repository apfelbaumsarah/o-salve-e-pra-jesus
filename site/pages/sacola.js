(() => {
  const storageKey = 'salve:sacola:v1';
  const unitPrice = 90;
  const whatsapp = '5519983095193';
  const sizes = ['P', 'M', 'G', 'GG'];
  const colors = {
    preta: { name: 'Preta', photo: 'preta' },
    branca: { name: 'Branca', photo: 'branca' },
    marrom: { name: 'Marrom', photo: 'marrom' },
    bege: { name: 'Bege', photo: 'branca-bege' },
  };
  const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const price = (n) => money.format(n * unitPrice);
  const itemCount = (n) => (n === 1 ? '1 peça' : n + ' peças');
  const key = (item) => item.cor + '-' + item.tamanho;
  const items = new Map();
  let drawer;
  let localOnly = false;

  // Só persistimos a seleção de peças. O preço e os dados da loja vêm do catálogo.
  function include({ cor, tamanho, quantidade = 1 } = {}) {
    if (typeof cor !== 'string' || !Object.hasOwn(colors, cor) || !sizes.includes(tamanho)) return;
    if (!Number.isSafeInteger(quantidade) || quantidade < 1) return;
    const id = key({ cor, tamanho });
    const sum = (items.get(id)?.quantidade || 0) + quantidade;
    if (!Number.isSafeInteger(sum * unitPrice)) return;
    items.set(id, { cor, tamanho, quantidade: sum });
    return id;
  }

  function load() {
    if (localOnly) return;
    let stored;
    try {
      stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
    } catch (error) {
      if (!(error instanceof SyntaxError)) localOnly = true;
      stored = [];
    }
    items.clear();
    if (Array.isArray(stored)) {
      for (const item of stored) if (item) include(item);
    }
    refresh();
  }

  function save() {
    if (!localOnly) {
      try {
        if (items.size) localStorage.setItem(storageKey, JSON.stringify([...items.values()]));
        else localStorage.removeItem(storageKey);
      } catch {
        localOnly = true;
      }
    }
    refresh();
  }

  function orderUrl(quantity) {
    const lines = ['Oi, vim pelo site! Gostaria de pedir a camiseta oficial do Salve.', ''];
    for (const { cor, tamanho, quantidade } of items.values()) {
      lines.push(quantidade + ' × ' + colors[cor].name + ', tamanho ' + tamanho + ' — ' + price(quantidade));
    }
    lines.push(
      '',
      'Subtotal de ' + itemCount(quantity) + ' — ' + price(quantity),
      'Podem confirmar a disponibilidade e as opções de entrega?',
    );
    return 'https://wa.me/' + whatsapp + '?text=' + encodeURIComponent(lines.join('\n'));
  }

  function setup() {
    drawer = document.createElement('dialog');
    drawer.id = 'sacola';
    drawer.setAttribute('aria-labelledby', 'sacola-titulo');
    drawer.innerHTML = `
      <div class="sacola-painel">
        <div class="sacola-topo">
          <h2 id="sacola-titulo">Sua sacola</h2>
          <span class="sacola-contador" aria-hidden="true"></span>
          <button type="button" aria-label="Fechar sacola" class="sacola-fechar" autofocus>
            <svg class="icon" aria-hidden="true"><use href="#close"/></svg>
          </button>
        </div>
        <p class="sr sacola-aviso" role="status"></p>
        <ul class="sacola-lista" aria-label="Camisetas selecionadas"></ul>
        <div class="sacola-vazia" hidden>
          <div class="sacola-ilustra" aria-hidden="true">
            <img alt="" width="360" height="268">
          </div>
          <p>Sua sacola está vazia.</p>
          <a class="sacola-acao">
            Ver a coleção <svg class="icon" aria-hidden="true"><use href="#right"/></svg>
          </a>
        </div>
        <div class="sacola-resumo">
          <p><span>Subtotal</span><strong></strong></p>
          <a class="sacola-acao" target="_blank" rel="noopener noreferrer">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3.4 16.7a9.6 9.6 0 1 1 3.9 3.9l-5 1.1Z"/>
              <path fill="currentColor" stroke="none" d="M9.1 6.6c-.8-.4-1.3-.2-1.8.4-1.5 1.6-.6 4.3 1.6 6.7 2.6 3 6.1 4.1 7.5 2.9.8-.7 1.1-1.5 1-2-.1-.3-2.8-1.7-3.1-1.5-.3.2-.9 1.1-1.2 1.2-.6 0-3.2-2-3.7-3.3-.1-.4 1.1-2.6 1.4-2.9Z"/>
            </svg>
            Pedir pelo WhatsApp
            <svg class="icon" aria-hidden="true"><use href="#up-right"/></svg>
          </a>
          <p>Confirme disponibilidade, pagamento e entrega com a equipe do Salve pelo WhatsApp.</p>
        </div>
      </div>`;
    drawer.querySelector('.sacola-ilustra img').src = window.salveUrl('/assets/salve.png');
    const collection = drawer.querySelector('.sacola-vazia a');
    collection.href = window.salveUrl('/store/');
    // Voltar à coleção a partir da própria loja preserva as escolhas na página.
    if (location.pathname === collection.pathname) {
      collection.addEventListener('click', (event) => {
        if (event.metaKey || event.ctrlKey) return;
        event.preventDefault();
        fechar();
        window.scrollTo(0, 0);
      });
    }
    drawer.querySelector('.sacola-fechar').addEventListener('click', fechar);
    drawer.addEventListener('click', (event) => {
      if (event.target === drawer) fechar();
    });
    drawer.querySelector('.sacola-lista').addEventListener('click', edit);
    document.body.append(drawer);
    refresh();
  }

  function createRow({ cor, tamanho }) {
    const color = colors[cor];
    const description = color.name + ', tamanho ' + tamanho;
    const li = document.createElement('li');
    li.dataset.item = key({ cor, tamanho });
    li.innerHTML = `
      <a class="sacola-foto"><img alt="" width="100" height="132"></a>
      <div class="sacola-detalhes">
        <div class="sacola-linha"><strong>Camiseta Salve</strong><span class="sacola-preco"></span></div>
        <p>${color.name} · Tam. ${tamanho}</p>
        <div class="sacola-linha">
          <div class="sacola-quantidade" role="group" aria-label="Quantidade de camisetas ${description}">
            <button type="button" data-editar="menos" aria-label="Diminuir quantidade de ${description}">−</button>
            <span></span>
            <button type="button" data-editar="mais" aria-label="Aumentar quantidade de ${description}">+</button>
          </div>
          <button type="button" data-editar="remover" aria-label="Remover camiseta ${description}">Remover</button>
        </div>
      </div>`;
    const link = li.querySelector('a');
    link.href = window.salveUrl('/store/?cor=' + cor);
    link.setAttribute('aria-label', 'Ver camiseta ' + color.name.toLowerCase() + ' na loja');
    li.querySelector('img').src = window.salveUrl('/assets/loja/' + color.photo + '.webp');
    return li;
  }

  function refresh() {
    let total = 0;
    for (const item of items.values()) total += item.quantidade;
    for (const span of document.querySelectorAll('[data-sacola-total]')) span.textContent = total;
    for (const trigger of document.querySelectorAll('[data-sacola]')) {
      trigger.setAttribute('aria-label', 'Abrir sacola, ' + itemCount(total));
      trigger.setAttribute('aria-haspopup', 'dialog');
    }
    if (!drawer) return;
    const list = drawer.querySelector('.sacola-lista');
    const summary = drawer.querySelector('.sacola-resumo');
    const order = summary.querySelector('a');
    drawer.querySelector('.sacola-contador').textContent = total;
    drawer.querySelector('.sacola-aviso').textContent = total
      ? itemCount(total) + ' na sacola. Subtotal de ' + price(total)
      : 'Sua sacola está vazia.';
    drawer.querySelector('.sacola-vazia').hidden = !!total;
    list.hidden = summary.hidden = !total;
    if (total) {
      summary.querySelector('strong').textContent = price(total);
      order.href = orderUrl(total);
    } else order.removeAttribute('href');

    // Mantém os controles no lugar e com foco durante os ajustes de quantidade.
    for (const li of [...list.children]) {
      if (!items.has(li.dataset.item)) li.remove();
    }
    for (const [id, item] of items) {
      let li = list.querySelector('[data-item="' + id + '"]');
      if (!li) {
        li = createRow(item);
        list.append(li);
      }
      li.querySelector('.sacola-preco').textContent = price(item.quantidade);
      li.querySelector('.sacola-quantidade span').textContent = item.quantidade;
      li.querySelector('[data-editar="menos"]').disabled = item.quantidade === 1;
    }
  }

  function edit(event) {
    const button = event.target.closest('[data-editar]');
    if (!button) return;
    const row = button.closest('li');
    const id = row.dataset.item;
    const item = items.get(id);
    if (button.dataset.editar === 'remover') {
      const next = row.nextElementSibling || row.previousElementSibling;
      items.delete(id);
      save();
      (next?.querySelector('[data-editar="remover"]') || drawer.querySelector('.sacola-vazia a')).focus();
    } else {
      if (button.dataset.editar === 'mais') include({ ...item, quantidade: 1 });
      else if (item.quantidade > 1) item.quantidade--;
      save();
      if (button.disabled) row.querySelector('[data-editar="mais"]').focus();
    }
  }

  function abrir() {
    if (!drawer) setup();
    if (!drawer.open) drawer.showModal();
  }

  function fechar() {
    drawer?.close();
  }

  function adicionar(item) {
    const id = include(item);
    if (!id) return false;
    save();
    abrir();
    drawer
      .querySelector('[data-item="' + id + '"]')
      .scrollIntoView({ block: 'nearest', behavior: 'instant' });
    return true;
  }

  document.addEventListener('click', (event) => {
    if (!event.target.closest('[data-sacola]')) return;
    event.preventDefault();
    abrir();
  });
  window.addEventListener('storage', (event) => {
    if (event.key === storageKey || event.key === null) load();
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) load();
  });
  window.sacola = Object.freeze({ adicionar, abrir, fechar });
  load();
})();
