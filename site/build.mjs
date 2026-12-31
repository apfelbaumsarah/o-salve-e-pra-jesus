import { formulario } from './pages/formulario.mjs';
// Gera arquivos estáticos com as mesmas rotas públicas do site existente.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const read = (f) => readFileSync(f, 'utf8');
const versioned = (file) =>
  file + '?v=' + createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 12);
// Incorpora a marca original para a aba funcionar sem carregar imagens externas ao SVG.
const marca = readFileSync('assets/salve.png').toString('base64');
writeFileSync('assets/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 384" width="384" height="384">
  <rect width="384" height="384" rx="48" fill="#101010"/>
  <image x="12" y="58" width="360" height="268" href="data:image/png;base64,${marca}"/>
</svg>
`);
const home = read('index.html');
for (const marker of [
  '<main id="principal">',
  '<footer>',
  '</footer>',
  'class="home"',
  '<link rel="stylesheet" href="styles.css" />',
  '<script src="app.js" defer></script>',
]) {
  if (!home.includes(marker)) throw Error('Confira a estrutura de index.html. Não foi encontrado ' + marker);
}
const header = home.slice(0, home.indexOf('<main id="principal">'));
const footer = home.slice(home.indexOf('<footer>'), home.indexOf('</footer>') + 9);
const album = 'galeria/salve-pra-jesus-1-edicao';
const forms = ['config', 'contatos', 'formularios'];
const routes = [
  [
    'acenaecristo',
    'A Cena é Cristo',
    'Você é a cena. E a cena é Cristo! Uma iniciativa da Salve na Lighthouse Igreja, em Campinas. Saiba como chegar e acompanhe os encontros.',
    'cena',
    ['cena'],
  ],
  [
    'historia',
    'A história da Salve',
    'Leia o testemunho da Salve e descubra como um encontro com Jesus transformou o propósito de uma festa e reuniu jovens em Campinas para adorar a Deus.',
    'editorial',
  ],
  [
    'ao-vivo',
    'Vídeos',
    'Assista aos momentos da primeira edição do Salve, na Concha Acústica do Taquaral, em Campinas.',
    'editorial',
    ['midia'],
  ],
  [
    'qrcode',
    'QR Code do Salve',
    'Leve o Salve pra rua. Baixe o cartaz com Mateus 11:28 e o QR Code de cadastro em A4 ou com quatro convites por folha.',
    'editorial',
    ['midia'],
  ],
  ['oracao', 'Pedido de oração', 'Envie seu pedido de oração para a equipe do Salve.', 'formularios', forms],
  [
    'cadastro',
    'Quero conhecer Jesus',
    'Conte onde você está na caminhada com Jesus e mantenha contato com o Salve.',
    'formularios',
    forms,
  ],
  [
    'voluntarios',
    'Voluntariado',
    'Conheça as equipes e as formas de servir nos encontros e ações do Salve.',
    'acoes',
    ['acoes'],
  ],
  [
    'cadastrovoluntario',
    'Cadastro de voluntários',
    'Conte como você gostaria de servir e quando pode ajudar a equipe do Salve.',
    'formularios',
    forms,
  ],
  [
    'quero-servir',
    'Quero servir',
    'Inscreva-se para servir nas ações do Salve em Campinas.',
    'formularios',
    forms,
    'cadastrovoluntario',
  ],
  [
    'arrecadacao',
    'Arrecadação de alimentos',
    'Confira os alimentos que compõem as cestas básicas e escolha como doar.',
    'acoes',
    ['acoes'],
  ],
  [
    'coleta',
    'Coleta de doações',
    'Combine a coleta de alimentos, roupas, cobertores e outros itens com a equipe do Salve.',
    'formularios',
    forms,
  ],
  [
    'store',
    'Salve Store',
    'Conheça a camiseta oficial do Salve, escolha a cor e o tamanho e faça seu pedido.',
    'store',
    ['store'],
  ],
  [
    'galeria',
    'Galeria',
    'Reviva os encontros do Salve em Campinas e encontre suas fotos.',
    'galeria',
    ['galeria'],
  ],
  ...Array.from({ length: 14 }, (_, n) => [
    album + (n ? '/' + n : ''),
    'Primeira edição · Fotos ' + (n || 1) + ' de 13',
    'Veja as fotos de 21 de abril de 2026 na Concha Acústica do Taquaral.',
    'galeria',
    ['fotos', 'galeria'],
    'album',
    n || 1,
  ]),
];
let count = 0;
for (const [route, title, description, style, scripts = [], source = route, page = 1] of routes) {
  const file = 'pages/' + source + '.html';
  const css = 'pages/' + style + '.css';
  const js = scripts.map((n) => 'pages/' + n + '.js');
  const missing = [file, css, ...js].filter((f) => !existsSync(f));
  if (missing.length) {
    throw Error('Arquivos ausentes: ' + missing.join(', '));
  }
  const section = route.split('/')[0];
  const prefix = '../'.repeat(route.split('/').length);
  const pageTitle = title + ' | O Salve é pra Jesus';
  const head = header
    .replace(/<title>.*?<\/title>/, '<title>' + pageTitle + '</title>')
    .replace(/((?:name="description"|property="og:description")\s+content=")[^"]+/, '$1' + description)
    .replace(/(property="og:description"\s+content=")[^"]+/, '$1' + description)
    .replace(/(property="og:title"\s+content=")[^"]+/, '$1' + pageTitle)
    .replace(
      '<link rel="stylesheet" href="styles.css" />',
      `<link rel="stylesheet" href="styles.css" />\n    <link rel="stylesheet" href="${versioned(css)}" />`,
    )
    .replace(
      '<script src="app.js" defer></script>',
      js.map((s) => '<script src="' + versioned(s) + '" defer></script>').join('\n    '),
    )
    .replace('class="home"', 'class="internal page-' + source + '" data-page="' + page + '"')
    .replace(' aria-current="location"', '')
    .replace('<a href="' + section + '/"', '<a aria-current="page" href="' + section + '/"')
    .replace(/ data-section="[^"]*"/g, '');
  const layout = (html) =>
    html
      .replaceAll('href="#inicio"', 'href="./"')
      .replaceAll('href="#participe"', 'href="./#participe"')
      .replace(
        /(href|src)="(?!https?:|#)([^"]+)"/g,
        (_, attr, target) => attr + '="' + prefix + target.replace(/^\.\//, '') + '"',
      );
  // As imagens embutidas mantêm o convite exportável até quando a prévia abre pelo arquivo local.
  const fragment =
    style === 'formularios'
      ? formulario(source, read(file))
      : read(file)
          .replace('<!--marca-cena-->', () => read('assets/cena/marca.svg').trim())
          .replace('<!--arte-cena-->', () => {
            const data = (file, type) =>
              'data:image/' + type + ';base64,' + readFileSync('assets/cena/' + file).toString('base64');
            return (
              '<img id="cena-rua" alt="" src="' +
              data('rua.webp', 'webp') +
              '" />' +
              '<img id="cena-comigo" alt="" src="' +
              data('comigo.svg', 'svg+xml') +
              '" />'
            );
          });
  const content = fragment.trim().replace(/(href|src|srcset)="\/(?!\/)/g, '$1="' + prefix);
  mkdirSync(route, { recursive: true });
  const html =
    layout(head) +
    '<main id="principal">\n' +
    content +
    '\n</main>\n' +
    layout(footer) +
    '\n  </body>\n</html>\n';
  writeFileSync(join(route, 'index.html'), html);
  count++;
}
console.log(count + ' páginas internas geradas.');
