// Testa só a montagem. Não carrega o painel, nem acessa o Supabase.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { montar, baixarEquipe } from './montar.mjs';
const pacote = process.argv[2] ? readFileSync(process.argv[2]) : await baixarEquipe();

const pasta = mkdtempSync(join(tmpdir(), 'salve-teste-'));
let tmp;
const ref = 'nqtbkvntwihznwlfxuyf';
const mock = { VERCEL_ENV: 'production', VITE_SUPABASE_URL: 'https://' + ref + '.supabase.co' };
const fakeJwt = (role) =>
  ['eyJ0ZXN0IjoxfQ', Buffer.from(JSON.stringify({ role, ref })).toString('base64url'), 'simulado'].join('.');
const spa = '<div id="root"></div><script src="/assets/aplicativo.js"></script>';
const ler = (path) => readFileSync(join(tmp, path), 'utf8');
function preparar(chave, extras = {}, arquivo = 'aplicativo.js', pacoteTeste=pacote) {
  tmp = mkdtempSync(join(pasta, 'dist-'));
  mkdirSync(join(tmp, 'assets/fonts'), { recursive: true });
  writeFileSync(join(tmp, 'assets', arquivo), 'original');
  writeFileSync(join(tmp, 'assets/fonts/painel.woff2'), 'painel');
  writeFileSync(join(tmp, 'index.html'), spa);
  montar(tmp, { ...mock, VITE_SUPABASE_ANON_KEY: chave, ...extras }, pacoteTeste);
}
try {
  assert.throws(()=>preparar('sb_publishable_teste',{},'aplicativo.js',Buffer.from('troca')),/ainda não conferida/);
  assert.throws(() => preparar('', { VERCEL_ENV: 'preview' }, 'cadastro-a4.pdf'), { code: 'EEXIST' });
  assert.equal(ler('assets/cadastro-a4.pdf'), 'original');
  for (const chave of ['', 'sb_secret_teste', fakeJwt('service_role')]) {
    assert.throws(() => preparar(chave), /chave pública/);
  }
  assert.throws(
    () => preparar('sb_publishable_teste', { VITE_SUPABASE_URL: 'https://errado.invalid' }),
    /chave pública/,
  );
  for (const [modo, chave] of [
    ['preview', 'sb_publishable_teste'],
    ['production', 'sb_publishable_teste'],
    ['production', fakeJwt('anon')],
  ]) {
    preparar(chave, { VERCEL_ENV: modo });
    const ctx = { window: {} };
    runInNewContext(ler('pages/config.js'), ctx);
    const cfg = ctx.window.salveConfig;
    assert.equal(cfg.chavePublicavel, modo === 'production' ? chave : '');
    assert.deepEqual(Array.from(cfg.origens), [
      'https://www.salveprajesus.com',
      'https://www.salveprajesus.org',
    ]);
    assert.equal(ler('galeria-dinamica/index.html'), spa);
    assert.ok(!existsSync(join(tmp,'admin/anterior')));
    const painel=ler('admin/index.html');
    assert.match(painel,/Entrar no painel/);
    assert.doesNotMatch(painel,/Somente leitura|admin\/anterior|versao=anterior/);
    assert.match(painel,/data-acessos="areas"/);
    assert.match(painel,/data-atendimentos="ativo"/);
    assert.doesNotMatch(ler('admin/painel.js'),/Abrir admin anterior|Somente leitura|versao=anterior/);
    assert.ok(painel.includes('data-publica="'+(modo==='production'?chave:'')+'"'));
    assert.equal(painel.includes('disabled type="password"'),modo!=='production');
    assert.match(ler('admin/painel.js'),/Decisões por Cristo/);
    assert.equal(JSON.parse(ler('admin/manifest.webmanifest')).scope,'/admin/');
    for (const arquivo of ['atendimento-real.js','fichas-admin.js','conteudo.js','gestao.js']) assert.ok(existsSync(join(tmp,'admin',arquivo)));
    assert.equal(ler('assets/aplicativo.js'), 'original');
    assert.equal(ler('assets/fonts/painel.woff2'), 'painel');
    assert.match(ler('index.html'), /Vem conhecer a Cristo/);
    assert.ok(!existsSync(join(tmp, 'revisao')));
    for (const rota of ['oracao', 'cadastro', 'cadastrovoluntario', 'quero-servir', 'coleta']) {
      assert.match(ler(rota + '/index.html'), /pages\/config\.js\?v=[a-f0-9]{12}/);
    }
    assert.ok(existsSync(join(tmp, 'galeria/salve-pra-jesus-1-edicao/13/index.html')));
    assert.ok(existsSync(join(tmp, 'assets/cadastro-a4.pdf')));
  }
} finally {
  rmSync(pasta, { recursive: true, force: true });
}
console.log('Integração simulada aprovada.');
