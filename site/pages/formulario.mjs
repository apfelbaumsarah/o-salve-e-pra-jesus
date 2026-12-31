// As quatro páginas usam a mesma experiência de preenchimento, com campos e mensagens próprias.
const tipos = {
  oracao: {
    tag: 'Pedido de oração',
    headline: 'Vamos orar',
    brush: 'por você',
    photo: 'prece',
    intro: 'Pode ser um pedido ou um agradecimento. Escreva do seu jeito. A gente ora com você.',
    action: 'Enviar pedido',
    prompt: 'Revisar pedido',
    finished: 'Pedido recebido.',
    message: 'A equipe do Salve vai orar por você.',
  },
  cadastro: {
    tag: 'Caminhe com o Salve',
    headline: 'Quero conhecer',
    brush: 'Jesus',
    photo: 'jovens',
    intro: 'Conte um pouco da sua história pra gente saber como caminhar com você.',
    action: 'Enviar meu Salve',
    prompt: 'Revisar cadastro',
    finished: 'Recebemos seu Salve!',
    message: 'Agora a equipe do Salve pode entrar em contato com você.',
  },
  cadastrovoluntario: {
    tag: 'Voluntariado',
    headline: 'Quero',
    brush: 'servir',
    photo: 'equipe',
    intro: 'Tem lugar pra você na equipe. Conte o que gosta de fazer e quando pode ajudar.',
    action: 'Quero ser voluntário',
    prompt: 'Revisar inscrição',
    finished: 'Inscrição recebida!',
    message: 'A equipe vai te chamar no WhatsApp para combinar os próximos passos.',
  },
  coleta: {
    tag: 'Coleta de doações',
    headline: 'Quero',
    brush: 'doar',
    photo: 'acolhimento',
    intro: 'Escolha o que quer doar. A gente combina a entrega ou a coleta pelo WhatsApp.',
    action: 'Solicitar coleta',
    prompt: 'Revisar doação',
    finished: 'Solicitação recebida!',
    message: 'A equipe vai te chamar no WhatsApp para combinar os detalhes da doação.',
  },
};

// Desenhos das letras em uma grade de 100 unidades, com a largura própria de cada pincelada.
const letras = {
  ' ': [23, ''],
  a: [
    70,
    'M1 94L6 78L1 72L5 64L14 62L42 1L46 3L49 0L58 4L63 57L68 59L65 68L62 70L66 98L57 95L56 99L47 95L45 74L27 77L16 98L10 96L9 99ZM34 61L45 59L43 37Z',
  ],
  c: [
    65,
    'M52 35C43 24 51 11 37 23C18 38 13 91 27 81Q44 70 49 55L55 59L56 56L62 63C46 102 6 117 1 74C-3 35 25 -8 46 1Q78 11 52 35Z',
  ],
  d: [
    67,
    'M1 14C36 -10 66 -3 65 36C65 62 44 89 14 99L7 94L4 95L4 30L0 26ZM25 24L23 75Q51 54 44 25Q39 15 25 24Z',
  ],
  e: [
    59,
    'M1 11Q31 2 54 3L53 7L58 10L56 17Q38 19 23 24L21 46L50 39L47 44L52 48L50 53L20 63L19 80L55 71L52 75L57 86L8 99L0 92L2 66L0 56L5 51L6 28L2 25Z',
  ],
  i: [27, 'M4 5L15 1L16 4L23 3L20 92L17 96L13 94L8 99L2 96Z'],
  j: [
    75,
    'M19 15Q43 5 70 3L73 12L69 16L71 20L64 21C62 69 62 96 30 99Q5 102 0 74L7 78L6 70L13 76L14 72C46 107 42 41 44 26L21 31L23 26L16 23Z',
  ],
  o: [
    68,
    'M21 9C42 -10 66 4 65 37C64 84 23 126 3 80Q-7 44 18 10ZM39 19C26 23 12 83 24 80C37 78 59 19 39 19Z',
  ],
  p: [
    63,
    'M1 16C25 -2 61 -4 61 24Q64 48 21 67L20 94L17 98L14 95L7 99L2 95L5 32L2 33L4 28L0 24ZM23 27L22 49Q66 10 23 27Z',
  ],
  r: [
    67,
    'M1 12C35 -6 69 0 61 29Q58 43 34 56L65 90L61 90L63 96L58 94L57 99L49 97L21 69L19 96L14 94L11 99L1 94L5 29L1 28L3 22L0 20ZM24 24L23 45C51 30 53 12 24 24Z',
  ],
  s: [
    68,
    'M49 33Q59 9 37 24Q12 42 27 44C71 57 68 79 47 92Q23 106 0 93L3 90L1 86L5 81L4 77C22 82 55 73 38 69C18 60 -15 52 8 25Q54 -23 64 19Q65 28 52 34Z',
  ],
  u: [68, 'M4 5L14 8L19 4L23 8C18 37 11 86 25 79Q42 70 45 4L53 1L62 5C65 56 42 122 9 92Q-5 82 4 5Z'],
  v: [70, 'M1 7L9 2L13 7L19 4L22 68Q42 28 49 1L55 4L58 0L66 7C63 22 39 81 25 98L20 95L17 99L7 93Z'],
};

function pincel(texto) {
  const palavra = texto.toLowerCase();
  if ([...palavra].some((letra) => letra !== 'ê' && !letras[letra])) {
    return `<br><span style="color:var(--gold)">${texto}.</span>`;
  }
  let x = 0;
  const caminhos = [...palavra].map((letra, i) => {
    const [largura, d] = letras[letra === 'ê' ? 'e' : letra];
    const acento = letra === 'ê' ? '<path d="M2 -6L25 -25L33 -24L54 -12L48 -5L31 -11L10 1Z"/>' : '';
    const trecho = d
      ? `<g transform="translate(${x} ${i % 2 ? 1 : 0}) rotate(${i % 2 ? 1 : -1})"><path d="${d}"/>${acento}</g>`
      : '';
    x += largura;
    return trecho;
  });
  return `<span class="sr">${texto}.</span>
    <svg aria-hidden="true" class="form-lettering" viewBox="0 -30 ${x + 34} 166">
      <defs>
        <filter id="pincel" x="-6%" y="-15%" width="112%" height="130%">
          <feTurbulence type="fractalNoise" baseFrequency=".3 .52" numOctaves="3" seed="15" result="grao"/>
          <feDisplacementMap in="SourceGraphic" in2="grao" scale="4" xChannelSelector="R" yChannelSelector="G"/>
        </filter>
      </defs>
      <g fill="currentColor" fill-rule="evenodd" filter="url(#pincel)" transform="translate(25) skewX(-12)">
        ${caminhos.join('')}
        <path transform="translate(${x - 2} 79)" d="m0 16 2-13 12-3 5 7-3 10-11 3Z"/>
        <path transform="translate(${x * 0.09}) scale(${x * 0.0086} 1)" d="M0 115Q54 97 95 111L91 111L100 115L96 115L100 119Q46 110 0 129L3 124L0 124L4 119L1 119ZM12 128Q61 110 92 119Q48 115 12 131ZM3 111Q32 103 60 105Q31 105 3 113Z"/>
      </g>
    </svg>`;
}

export function formulario(key, fields) {
  const data = tipos[key];
  const count = fields.match(/class="passo"/g).length;
  const external = 'https://www.salveprajesus.com/' + key;
  return `<section class="form-area" aria-labelledby="titulo">
  <div class="form-lead">
    <img src="/assets/fotos/${data.photo}.webp" alt="" fetchpriority="high">
    <div>
     <p class="kicker">${data.tag}</p>
     <h1 id="titulo">${data.headline} ${pincel(data.brush)}</h1>
     <p>${data.intro}</p>
    </div>
  </div>
  <div class="paper form-content">
    <div class="form-shell">
      <form class="inscricao" data-tipo="${key}" method="post" novalidate hidden>
        <div class="andamento" ${count > 1 ? '' : 'hidden'}>
          <span aria-live="polite">Etapa 1 de ${count}</span>
          <progress max="${count}" value="1" aria-label="Etapas"></progress>
        </div>
        ${fields}
        <div class="form-preview" hidden>
          <p class="kicker">Prévia do site</p><h2 tabindex="-1">Confira seus dados</h2>
          <p>Você está testando o formulário. Nada foi enviado ou salvo.</p>
          <dl></dl>
          <a class="text-link" href="${external}" target="_blank" rel="noopener">Abrir formulário oficial <svg class="icon" aria-hidden="true"><use href="#up-right"/></svg></a>
        </div>
        <span class="form-error" role="alert"></span>
        <div class="form-actions">
          <button type="button" class="form-back" hidden><svg class="icon" aria-hidden="true"><use href="#right"/></svg><span>Voltar</span></button>
          <button type="submit" class="pill" data-final="${data.action}" data-preview="${data.prompt}"><span>Continuar</span><svg class="icon" aria-hidden="true"><use href="#right"/></svg></button>
          <button type="reset" class="form-reset" hidden>Limpar dados</button>
        </div>
        <p class="form-aviso" hidden>Prévia sem envio. <a href="${external}" target="_blank" rel="noopener">Ir ao formulário oficial</a></p>
      </form>
      <div class="form-done" hidden>
        <svg class="icon" aria-hidden="true"><use href="#burst"/></svg>
        <h2 tabindex="-1">${data.finished}</h2>
        <p>${data.message}</p>
        <a href="/" class="pill dark">Voltar ao início<svg class="icon" aria-hidden="true"><use href="#up-right"/></svg></a>
      </div>
      <noscript><p>Ative o JavaScript para preencher o formulário.</p><a class="text-link" href="${external}">Acessar o site oficial</a></noscript>
    </div>
  </div>
 </section>`;
}
