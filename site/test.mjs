import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const read = (file) => readFileSync(file, 'utf8');
const review = 'revisao/index.html';
const routes = Array.from(read(review).matchAll(/<option value="([^"]*)"/g), (match) => match[1]);
assert.equal(new Set(routes).size, 14, 'Verifique a lista de páginas da prévia');
const album = 'galeria/salve-pra-jesus-1-edicao/';
const documents = new Set([...routes, 'revisao/', 'quero-servir/'].map((route) => route + 'index.html'));
const ids = new Map();
let checked = 0;

function checkProfiles(file, source) {
  const accounts = new Set(['salveprajesus', 'acenaecristo']);
  for (const [, name] of source.matchAll(/(?:@|instagram\.com\/)([\w.]*\w)/gi)) {
    assert.ok(accounts.has(name.toLowerCase()), 'Confira o perfil ' + name + ' em ' + file);
  }
}
for (const file of ['app.js', 'shared.js', 'pages/cena.js', 'pages/cartaz.html']) {
  checkProfiles(file, read(file).replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, ''));
}

const photos = [...read('pages/fotos.js').matchAll(/'([0-9a-f-]{36})'/g)].map((match) => match[1]);
const logo = readFileSync('assets/salve.png').toString('base64');
assert.ok(read('assets/favicon.svg').includes('href="data:image/png;base64,' + logo + '"'), 'Confira a logo da aba');
assert.equal(photos.length, 610, 'Confira o número de fotos da primeira edição');
assert.equal(new Set(photos).size, photos.length, 'Há fotos repetidas');
for (let n = 1; n <= Math.ceil(photos.length / 50); n++) {
  const file = album + n + '/index.html';
  documents.add(file);
  assert.ok(read(file).includes('data-page="' + n + '"'), file);
}
for (const file of documents) {
  const html = read(file);
  assert.match(html, /<link rel="icon" href="(?:\.\.\/)*assets\/favicon\.svg\?v=salve\d+"/, file);
  const names = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  ids.set(file, new Set(names));
  assert.equal(ids.get(file).size, names.length, 'IDs repetidos em ' + file);
  if (file === review) continue;
  checkProfiles(file, html);
  assert.equal(html.match(/<h1\b/g)?.length, 1, 'Verifique o título em ' + file);
  assert.match(html, /href="(?:\.\.\/)*acenaecristo\/"/, file);
  const menu = html.match(/<nav id="menu"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  assert.match(menu, /href="(?:\.\.\/)*voluntarios\/">Voluntariado<\/a>/, file);
  assert.match(html, /class="serve-mobile" href="(?:\.\.\/)*voluntarios\/"/, file);
  assert.match(html, /<script src="(?:\.\.\/)*shared\.js"/, file);
  assert.match(html, /<script src="(?:\.\.\/)*pages\/sacola\.js"/, file);
  assert.equal(html.match(/\sdata-sacola-total\b/g)?.length, 1, file);
  const posters = [...html.matchAll(/data-poster="([a-z-]+)"/g)];
  assert.equal(posters.length, 4, 'Confira os quatro caminhos em Faça parte');
  for (const [, name] of posters) assert.ok(existsSync('assets/fotos/' + name + '.webp'), name);
}

// As cores na capa, nas fotos e na seleção devem conduzir ao mesmo pedido.
const shirt = read('store/index.html');
const select = (html, pattern) => [...html.matchAll(pattern)].map((match) => match[1]).sort();
const tones = select(shirt, /name="cor"\s+value="([^"]+)"/g);
assert.deepEqual(tones, ['bege', 'branca', 'marrom', 'preta']);
assert.deepEqual(tones, select(read('index.html'), /data-select="([^"]+)"/g));
assert.deepEqual(tones, select(shirt, /data-wear="([^"]+)"/g));
assert.deepEqual(tones, select(shirt, /data-tone="([^"]+)"/g));
assert.deepEqual(select(shirt, /name="tamanho"\s+value="([^"]+)"/g), ['G', 'GG', 'M', 'P']);
const cover = read('index.html');
const cena = read('acenaecristo/index.html');
// Conte cada seção compartilhada uma só vez e ignore as fotos de produto do catálogo.
const usedPhotos = new Map();
function recordPhoto(path, section) {
  if (['fotos/camiseta-costas.webp', 'fotos/loja.webp'].includes(path)) return;
  assert.ok(existsSync('assets/' + path), 'Falta a foto ' + path);
  assert.ok(!usedPhotos.has(path), path + ' em ' + section + ' e ' + usedPhotos.get(path));
  usedPhotos.set(path, section);
}
for (const route of routes) {
  const file = route + 'index.html';
  for (const path of select(read(file), /src="[^"]*assets\/((?:fotos|cena)\/[^"]+\.(?:jpg|webp))"/g)) {
    recordPhoto(path, file);
  }
}
for (const name of select(cover, /data-poster="([a-z-]+)"/g)) {
  recordPhoto('fotos/' + name + '.webp', 'menu Faça parte');
}
for (const file of ['styles.css', 'pages/store.css']) {
  for (const path of select(read(file), /url\([^)]*assets\/(fotos\/[^)]+\.webp)\)/g)) recordPhoto(path, file);
}
const announcement = cover.match(/<a\s+class="edition-open"[\s\S]*?<\/a>/)?.[0];
assert.match(announcement, /aria-controls="segunda-edicao"/);
assert.match(announcement, /A 2ª edição vem aí!/);
assert.match(announcement, /Ver cartaz/);
assert.match(cover, /href="assets\/segunda-edicao.png"\s+download=/);
assert.match(cover, /src="assets\/cena\/marca.svg"/);
assert.ok(cena.includes(read('assets/cena/marca.svg').trim()), 'Confira a marca no convite');
for (const file of ['rua.webp', 'comigo.svg']) {
  const base64 = readFileSync('assets/cena/' + file).toString('base64');
  assert.ok(cena.includes(base64), 'Arte ausente no convite offline em ' + file);
}
assert.deepEqual(select(cena, /name="formato"\s+value="([^"]+)"/g), ['feed', 'stories']);
assert.deepEqual(select(cena, /name="fundo"\s+value="([^"]+)"/g), ['branco', 'preto']);
const poster = readFileSync('assets/segunda-edicao.png');
assert.deepEqual([poster.readUInt32BE(16), poster.readUInt32BE(20)], [1080, 1920]);
assert.match(cena, /src="\.\.\/pages\/cena\.js\?v=[a-f0-9]+"/);
assert.ok(cena.includes('id="cena-address">Rua Sete de Setembro, 295 · Vila Industrial'));
assert.match(cena, /id="cena-map"\s+href="https:\/\/www\.google\.com\/maps\//);
assert.equal(cena.match(/src="\.\.\/assets\/cena\//g)?.length, 2);
assert.match(cena, /instagram\.com\/acenaecristo\//);
for (const html of [cover, cena]) {
  assert.match(html, /Você é a cena\. E a cena é Cristo!/);
  assert.doesNotMatch(html, /assets\/microfone.svg/);
}
const preview = cover.match(/<div id="fotos-capa"[^>]*>([\s\S]*?)<\/div>/)[1];
assert.equal(preview.match(/<img\b/g)?.length, 8);
assert.doesNotMatch(preview, /\shidden\b/);
assert.ok(cover.includes('href="' + album + '"'));
for (const page of ['voluntarios', 'arrecadacao']) {
  const hero = read(page + '/index.html').match(/<figure class="acao-foto">[\s\S]*?<\/figure>/)[0];
  assert.match(hero, /src="\.\.\/assets\/fotos\//);
}
assert.match(read('galeria/index.html'), /src="\.\.\/pages\/galeria\.js\?v=[a-f0-9]+"/);

const cadastro = read('qrcode/index.html');
assert.deepEqual(select(cadastro, /name="folha"\s+value="([^"]+)"/g), ['quatro', 'uma']);
assert.ok(cadastro.includes('data-copiar="https://www.salveprajesus.com/cadastro"'));
assert.ok(cadastro.includes('Mateus 11:28'));
for (const file of ['cadastro-a4.pdf', 'cadastro-quatro.pdf', 'cadastro-cartaz.png', 'qr-cadastro.png']) {
  assert.ok(cadastro.includes('href="../assets/' + file + '" download='), 'Baixar ' + file);
}
const registrationPoster = readFileSync('assets/cadastro-cartaz.png');
assert.deepEqual([registrationPoster.readUInt32BE(16), registrationPoster.readUInt32BE(20)], [2400, 3394]);
assert.match(cover, /festa do mundo/);
const story = read('historia/index.html');
assert.match(story, /O renascimento da Salve/);
assert.doesNotMatch(cover + story, /\bfunk\b/i);

function check(file, url) {
  if (!url || /^(?:[a-z]+:|\/\/)/i.test(url)) return;
  const [path, hash] = url.split('#');
  const local = path.split('?')[0];
  let target = local ? normalize(join(dirname(file), local)) : file;
  if (local.endsWith('/')) target = join(target, 'index.html');
  const message = file + ' → ' + url;
  assert.ok(!target.startsWith('../') && existsSync(target), message);
  if (hash && target.endsWith('.html')) assert.ok(ids.get(target)?.has(hash), message);
  checked++;
}

for (const file of documents) {
  const html = read(file);
  for (const [, url] of html.matchAll(/\s(?:href|src)="([^"]*)"/g)) check(file, url);
  for (const [, set] of html.matchAll(/\ssrcset="([^"]+)"/g)) {
    for (const item of set.split(',')) check(file, item.trim().split(/\s/)[0]);
  }
  for (const [, list] of html.matchAll(/\saria-(?:labelledby|controls)="([^"]+)"/g)) {
    for (const id of list.split(/\s+/)) check(file, '#' + id);
  }
}
const sheets = readdirSync('pages')
  .filter((path) => path.endsWith('.css'))
  .map((path) => 'pages/' + path);
for (const file of ['styles.css', ...sheets]) {
  for (const [, url] of read(file).matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) check(file, url);
}
assert.match(read('styles.css'), /--gold:\s*#cebd67/i);
assert.match(read('assets/lettering.svg'), /#cebd67/i);
console.log(
  documents.size,
  'documentos,',
  checked,
  'referências locais e',
  photos.length,
  'IDs de foto verificados.',
);
