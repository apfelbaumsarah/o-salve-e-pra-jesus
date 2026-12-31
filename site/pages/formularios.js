(() => {
  const form = document.querySelector('.inscricao');
  const { instagramLocal, telefoneLocal, numeroValido, formatarTelefone, mascaraCelular } = globalThis.salveContatos;
  const kind = form.dataset.tipo;
  const cfg = window.salveConfig;
  // A prévia não recebe a chave de produção. Os dois domínios oficiais usam o mesmo projeto.
  const live =
    location.protocol === 'https:' &&
    cfg?.origens?.includes(location.origin) &&
    Boolean(cfg.chavePublicavel) &&
    cfg.projeto?.startsWith('https://');
  const instagram = form.elements.namedItem('instagram');
  if (instagram) {
    instagram.placeholder = '@nome, /nome ou link do perfil';
    instagram.addEventListener('blur', () => {
      const usuario = instagramLocal(instagram.value);
      if (usuario) instagram.value = '@' + usuario;
    });
  }
  const steps = [...form.querySelectorAll('.passo')];
  const shell = form.closest('.form-shell');
  const status = form.querySelector('.andamento');
  const error = form.querySelector('.form-error');
  const previous = form.querySelector('.form-back');
  const next = form.querySelector('[type=submit]');
  const reset = form.querySelector('[type=reset]');
  const warning = form.querySelector('.form-aviso');
  const review = form.querySelector('.form-preview');
  const done = shell.querySelector('.form-done');
  const phone = form.elements.namedItem('whatsapp');
  const telefone = form.elements.namedItem('phone');
  const mesmo = form.querySelector('[data-mesmo-numero]');
  if (mesmo) {
    const alternar = () => {
      phone.closest('label').hidden = phone.disabled = mesmo.checked;
      phone.autocomplete = 'off';
      telefone.placeholder = mesmo.checked ? '(00) 00000-0000' : 'Seu número com DDD';
    };
    mesmo.addEventListener('change', alternar);
    form.addEventListener('reset', () => queueMicrotask(alternar));
    form.addEventListener('formdata', ({ formData }) => {
      if (mesmo.checked) formData.set('whatsapp', formData.get('phone'));
    });
    alternar();
  }
  const names = kind === 'coleta'
    ? ['name', 'whatsapp']
    : ['name', 'whatsapp', 'phone', 'email', 'instagram'];
  const tables = {
    oracao: 'prayer_requests',
    cadastro: 'registrations',
    coleta: 'collection_signups',
    cadastrovoluntario: 'volunteers',
  };
  const itemList = [
    'Arroz',
    'Feijão',
    'Macarrão',
    'Óleo',
    'Café',
    'Açúcar',
    'Leite em pó',
    'Biscoitos',
    'Sardinha',
    'Molho de tomate',
    'Enlatados',
  ];
  let current = 0;
  let pending = false;

  for (const campo of [phone, telefone].filter(Boolean)) {
    campo.removeAttribute('maxlength');
    campo.addEventListener('input', () => {
      if (campo !== phone && !mesmo?.checked) return;
      const after = campo.value.length - campo.selectionStart;
      campo.value = mascaraCelular(campo.value);
      if (after) {
        const cursor = Math.max(0, campo.value.length - after);
        campo.setSelectionRange(cursor, cursor);
      }
    });
    campo.addEventListener('blur', () => {
      if (numeroValido(campo.value)) campo.value = formatarTelefone(telefoneLocal(campo.value));
    });
  }

  // A arrecadação só transfere os nomes dos alimentos da lista, nunca dados do doador.
  if (kind === 'coleta') {
    const selected = new Set(
      (new URLSearchParams(location.search).get('itens') || '').split(',').map((x) => x.trim()),
    );
    const items = itemList.filter((item) => selected.has(item));
    if (items.length) {
      form.querySelector('[value="Cesta básica"]').checked = true;
      if (!form.elements.notes.value) form.elements.notes.value = 'Alimentos: ' + items.join(', ') + '.';
    }
  }

  function show(step, focus = true) {
    current = step;
    clearErrors();
    const summary = step === steps.length;
    for (const [index, block] of steps.entries()) block.hidden = index !== step;
    status.hidden = summary || steps.length === 1;
    if (!summary) {
      status.querySelector('span').textContent = 'Etapa ' + (step + 1) + ' de ' + steps.length;
      status.querySelector('progress').value = step + 1;
    }
    previous.hidden = !step;
    previous.querySelector('span').textContent = summary ? 'Editar respostas' : 'Voltar';
    next.hidden = summary;
    reset.hidden = !summary;
    next.querySelector('span').textContent =
      step < steps.length - 1 ? 'Continuar' : live ? next.dataset.final : next.dataset.preview;
    warning.hidden = live || summary;
    review.hidden = !summary;
    if (focus) {
      const title = summary ? review.querySelector('h2') : steps[step].querySelector('legend');
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
      shell.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }

  function invalid(input, message) {
    const group = input.closest('.escolhas');
    if (group) group.querySelector('legend').after(error);
    else input.after(error);
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', [input.getAttribute('aria-describedby'), 'erro-campo'].filter(Boolean).join(' '));
    error.textContent = message;
    input.focus();
    input.scrollIntoView({ block: 'center', behavior: 'instant' });
    return false;
  }
  function clearErrors() {
    for (const input of form.querySelectorAll('[aria-invalid]')) {
      input.removeAttribute('aria-invalid');
      const descricao = input.getAttribute('aria-describedby')?.replace(/\s*erro-campo$/, '');
      if (descricao) input.setAttribute('aria-describedby', descricao);
      else input.removeAttribute('aria-describedby');
    }
    error.textContent = '';
    if (error.parentElement !== form) form.querySelector('.form-actions').before(error);
  }
  function validate(step) {
    clearErrors();
    for (const input of step.querySelectorAll('input,textarea')) {
      if (input.disabled) continue;
      if (input.required && !input.value.trim()) return invalid(input, 'Preencha este campo para continuar.');
      if (input.value.trim()) {
        const valor = input.value.trim();
        if (input === phone || input === telefone) {
          const celular = input === phone || mesmo?.checked;
          if (!numeroValido(valor, celular))
            return invalid(input, celular
              ? 'Informe o celular com DDD e nove dígitos, começando com 9.'
              : 'Informe o telefone com DDD e oito ou nove dígitos.');
          input.value = formatarTelefone(telefoneLocal(valor));
        }
        if (input === instagram) {
          const perfil = instagramLocal(valor);
          if (!perfil) return invalid(input, 'Use o nome de usuário ou o link do seu perfil do Instagram.');
          input.value = '@' + perfil;
        }
        if (input.type === 'email' && !/^[^@\s]+@[^@\s]+\.[^@.\s]+$/.test(valor))
          return invalid(input, 'Confira o endereço de e-mail.');
      }
      if (!input.validity.valid) {
        if (input.type === 'radio') return invalid(input, 'Escolha uma das respostas para continuar.');
        if (input.type === 'email') return invalid(input, 'Confira o endereço de e-mail.');
        if (input.name === 'age') return invalid(input, 'Informe a idade em anos completos.');
        return invalid(input, 'Confira este campo antes de continuar.');
      }
    }
    if (kind === 'coleta' && !step.querySelector('[name=talents]:checked'))
      return invalid(step.querySelector('[name=talents]'), 'Escolha pelo menos um item para doar.');
    return true;
  }
  function payload() {
    const data = new FormData(form);
    const get = (key) => String(data.get(key) ?? '').trim();
    const pick = (keys) => Object.fromEntries(keys.map((k) => [k, get(k)]));
    const contact = pick(names);
    if (mesmo?.checked) contact.whatsapp = contact.phone;
    if (kind === 'oracao') return { ...contact, request: get('request') };
    if (kind === 'cadastro')
      return {
        ...contact,
        ...pick(['city', 'neighborhood', 'prayer_request']),
        attends_church: get('attends_church') === 'true',
        has_bible: get('has_bible') === 'true',
        wants_updates: data.has('wants_updates'),
        accepted_jesus: get('decisao') === 'today',
        is_returning: get('decisao') === 'returning',
      };
    const talents = data.getAll('talents');
    if (kind === 'coleta') {
      const region = get('pickup_region'),
        notes = get('notes');
      return {
        ...contact,
        city: get('city'),
        talents,
        how_to_help: ['Coleta de doações'],
        pickup_region: region || null,
        notes: [region ? 'Região para coleta: ' + region : '', notes ? 'Observações: ' + notes : '']
          .filter(Boolean)
          .join(' | '),
      };
    }
    if (get('other_talent')) talents.push('[Outro] ' + get('other_talent'));
    return {
      ...contact,
      ...pick(['age', 'city', 'motivation', 'notes']),
      talents,
      how_to_help: data.getAll('how_to_help'),
      availability: data.getAll('availability'),
      logistics: data.getAll('logistics'),
    };
  }
  function buildReview() {
    const list = review.querySelector('dl');
    list.replaceChildren();
    const entries = new Map();
    for (const input of form.querySelectorAll('input,textarea')) {
      if (input.disabled || input === mesmo) continue;
      const choice = ['checkbox', 'radio'].includes(input.type);
      if (choice ? !input.checked : !input.value.trim()) continue;
      const legend = input.closest('.escolhas')?.querySelector('legend');
      const label = input.closest('label').querySelector('span').textContent.trim();
      const key = input === telefone && mesmo?.checked
        ? 'Telefone e WhatsApp com DDD'
        : (legend?.textContent || label).split('(')[0].trim();
      const value = choice ? (legend ? label : 'Sim') : input.value.trim();
      entries.set(key, [...(entries.get(key) || []), value]);
    }
    for (const [label, answers] of entries) {
      const title = document.createElement('dt'),
        description = document.createElement('dd');
      title.textContent = label;
      description.textContent = answers.join(', ');
      list.append(title, description);
    }
    show(steps.length);
  }
  async function send() {
    const body = payload();
    if (!live) {
      buildReview();
      return;
    }
    pending = true;
    previous.disabled = next.disabled = true;
    next.querySelector('span').textContent = 'Enviando…';
    const block = steps[current];
    block.disabled = true;
    try {
      const result = await fetch(new URL('/rest/v1/' + tables[kind], cfg.projeto), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: cfg.chavePublicavel,
          Prefer: 'return=minimal',
        },
        body: JSON.stringify([body]),
        credentials: 'omit',
        redirect: 'error',
        signal: AbortSignal.timeout(16000),
      });
      if (!result.ok) throw Error('Não confirmado');
      form.hidden = true;
      form.reset();
      done.hidden = false;
      done.querySelector('h2').focus({ preventScroll: true });
      shell.scrollIntoView({ block: 'start' });
    } catch {
      error.textContent = 'Não conseguimos confirmar o envio. Confira sua conexão e tente novamente.';
    } finally {
      pending = false;
      block.disabled = previous.disabled = next.disabled = false;
      next.querySelector('span').textContent = next.dataset.final;
    }
  }
  form.addEventListener('input', clearErrors);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (pending || current >= steps.length || !validate(steps[current])) return;
    if (current < steps.length - 1) show(current + 1);
    else send();
  });
  previous.addEventListener('click', () => {
    if (!pending) {
      review.querySelector('dl').replaceChildren();
      show(current - 1);
    }
  });
  form.addEventListener('reset', () => {
    review.querySelector('dl').replaceChildren();
    clearErrors();
    if (!form.hidden) show(0);
  });
  error.id = 'erro-campo';
  show(0, false);
  form.hidden = false;
})();
