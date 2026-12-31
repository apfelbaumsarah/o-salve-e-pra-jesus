// No repositório Vite, esta pasta fica em site/implantacao. Só escrevemos no dist da compilação.
import {
  copyFileSync,
  constants,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, join, basename, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const site = fileURLToPath(new URL('../', import.meta.url));
const read = (file) => readFileSync(file, 'utf8');
const digest = (text) => createHash('sha256').update(text).digest('hex').slice(0, 12);
const projeto = 'https://nqtbkvntwihznwlfxuyf.supabase.co';
// A versão vem do build privado. Confirme o pacote integral antes de abrir qualquer arquivo.
const versaoEquipe = '5586169db62fd1750eb2d19d9ac1be717587265cbe7760a23caecae57d689a1d';
export async function baixarEquipe() {
  const res = await fetch('https://salve-equipe.vercel.app/equipe-v2.json', {
    redirect: 'error', signal: AbortSignal.timeout(20000), cache:'no-store',
  });
  if (!res.ok) throw Error('Pacote da equipe indisponível. A versão atual será mantida.');
  return Buffer.from(await res.arrayBuffer());
}

function instalarEquipe(dist, pacote, chave) {
  if (!Buffer.isBuffer(pacote) || createHash('sha256').update(pacote).digest('hex') !== versaoEquipe)
    throw Error('Versão do painel ainda não conferida.');
  const itens=JSON.parse(pacote.toString('utf8'));
  for (const [arquivo, base64] of Object.entries(itens)) {
    if (!/^(?:index\.html|manifest\.webmanifest|[\w-]+\.(?:css|js|png)|assets\/(?:[\w-]+\/)*[\w.-]+)$/.test(arquivo))
      throw Error('Arquivo não previsto no painel.');
    const destino=join(dist,'admin',arquivo);
    mkdirSync(dirname(destino),{recursive:true});
    let bytes=Buffer.from(base64,'base64');
    if (arquivo==='index.html') {
      let html=bytes.toString('utf8');
      if (!html.includes('data-acessos="areas"') || !html.includes('data-email="pendente"') ||
          !html.includes('data-publica="__PUBLICA__"') || !html.includes('data-atendimentos="ativo"') || /admin\/anterior|versao=anterior|Somente leitura/i.test(html))
        throw Error('O painel deve estar configurado para a gestão da equipe.');
      html=html.replace('__URL__',projeto).replace('__PUBLICA__',chave);
      if (!chave) {
        html=html.replace('type="email"','disabled type="email"').replace('type="password"','disabled type="password"')
          .replace('Use o e-mail e a senha que você cadastrou no painel da Salve.','Prévia visual. Entre com sua conta apenas no site oficial.');
      }
      bytes=Buffer.from(html);
    }
    writeFileSync(destino,bytes,{flag:'wx'});
  }
  const html=read(join(dist,'admin/index.html'));
  for(const [,nome] of html.matchAll(/(?:src|href)="\/admin\/([^"?#]+)/g)) {
    if (!existsSync(join(dist,'admin',nome))) throw Error('Recurso do painel ausente: '+nome);
  }
}

// O Vite já criou dist/assets. Reuse pastas, mas nunca substitua arquivos do painel.
function copiarAssets(origem, destino) {
  mkdirSync(destino, { recursive: true });
  for (const entrada of readdirSync(origem, { withFileTypes: true })) {
    const nome = entrada.name;
    if (['.DS_Store', 'acoes', 'perfil.jpg', 'microfone.svg'].includes(nome)) continue;
    const de = join(origem, nome);
    const para = join(destino, nome);
    if (entrada.isDirectory()) copiarAssets(de, para);
    else if (entrada.isFile()) copyFileSync(de, para, constants.COPYFILE_EXCL);
    else throw Error('Tipo de arquivo inesperado: ' + de);
  }
}

// Filtra o tipo da chave antes de incluir qualquer valor no JS público.
// O servidor Supabase é responsável pela autenticação e pelas políticas de acesso.
function publica(chave) {
  if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(chave)) return true;
  try {
    if (!/^eyJ[\w-]+\.[\w-]+\.[\w-]+$/.test(chave)) return false;
    const dados = JSON.parse(Buffer.from(chave.split('.')[1], 'base64url').toString('utf8'));
    return dados.role === 'anon' && dados.ref === new URL(projeto).hostname.split('.')[0];
  } catch {
    return false;
  }
}

export function montar(dist, env, pacote) {
  const index = join(dist, 'index.html');
  const app = read(index);
  if (!app.includes('id="root"') || !app.includes('src="/assets/')) {
    throw Error('A compilação da galeria Vite não foi encontrada. Execute o build do aplicativo primeiro.');
  }
  const producao = env.VERCEL_ENV === 'production';
  const chave = env.VITE_SUPABASE_ANON_KEY?.trim() || '';
  const configLocal = read(join(site, 'pages/config.js'));
  if (!configLocal.includes("chavePublicavel: ''") || !configLocal.includes(projeto)) {
    throw Error('Confira a configuração local do Supabase. A chave deve ficar vazia no repositório.');
  }
  if (producao && (!publica(chave) || env.VITE_SUPABASE_URL?.trim().replace(/\/$/, '') !== projeto)) {
    throw Error('Confira o projeto e a chave pública do Supabase na Vercel antes de publicar.');
  }
  const config = producao
    ? configLocal.replace("chavePublicavel: ''", 'chavePublicavel: ' + JSON.stringify(chave))
    : configLocal;
  const loja = env.VITE_STORE_WHATSAPP_NUMBER?.replace(/\D/g, '') || '';
  if (loja && !/^\d{10,15}$/.test(loja)) throw Error('Confira o WhatsApp da loja.');
  const ajustarLoja = (conteudo) => (loja ? conteudo.replaceAll('5519983095193', loja) : conteudo);

  // A galeria dinâmica segue na SPA sem uma segunda entrada para o painel.
  mkdirSync(join(dist, 'galeria-dinamica'), { recursive: true });
  copyFileSync(index, join(dist, 'galeria-dinamica/index.html'));
  instalarEquipe(dist,pacote,producao?chave:'');
  mkdirSync(join(dist, 'pages'), { recursive: true });
  copiarAssets(join(site, 'assets'), join(dist, 'assets'));
  for (const name of ['app.js', 'styles.css', 'shared.js']) {
    copyFileSync(join(site, name), join(dist, name));
  }
  const versoes = new Map();
  for (const name of readdirSync(join(site, 'pages'))) {
    if (!/\.(css|js)$/.test(name)) continue;
    const arquivo = join('pages', name);
    const original = read(join(site, arquivo));
    const final = name === 'config.js' ? config : ajustarLoja(original);
    writeFileSync(join(dist, arquivo), final);
    if (original !== final) versoes.set(arquivo + '?v=' + digest(original), arquivo + '?v=' + digest(final));
  }
  const rotas = [
    '',
    'historia',
    'store',
    'oracao',
    'voluntarios',
    'arrecadacao',
    'coleta',
    'quero-servir',
    'cadastrovoluntario',
    'cadastro',
    'ao-vivo',
    'acenaecristo',
    'qrcode',
    'galeria',
    'galeria/salve-pra-jesus-1-edicao',
  ];
  const album = rotas.at(-1);
  for (let i = 1; i <= 13; i++) rotas.push(album + '/' + i);
  for (const rota of rotas) {
    let html = ajustarLoja(read(join(site, rota, 'index.html')));
    for (const [antes, depois] of versoes) html = html.replaceAll(antes, depois);
    mkdirSync(join(dist, rota), { recursive: true });
    writeFileSync(join(dist, rota, 'index.html'), html);
  }
  for (const file of [
    'admin/index.html',
    'galeria-dinamica/index.html',
    'cadastro/index.html',
    'assets/qr-cadastro.png',
    'pages/config.js',
  ]) {
    if (!existsSync(join(dist, file))) throw Error('Arquivo ausente: ' + file);
  }
  console.log('Site público e painel montados. Formulários em modo ' + (producao ? 'produção.' : 'prévia.'));
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  if (basename(site) !== 'site') throw Error('Este script deve ser executado dentro do projeto Vite.');
  montar(resolve(site, '../dist'), process.env, await baixarEquipe());
}
