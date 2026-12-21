// Cloudflare Pages Function: ponte entre o dashboard e o repositório privado do processo de venda.
// A equipa entra com um código pessoal (sem conta GitHub). A chave GitHub fica só aqui, como segredo.
// Variáveis no Cloudflare (Settings → Variables and Secrets), todas como "Secret":
//   GITHUB_TOKEN  chave fine-grained do RAFA180473, só iconiq-processo-venda, Issues: Read and write
//   PV_USERS      lista "Nome=código; Nome=código", por exemplo "Renato Santos=K7P2-9QXM; Joana Santos=..."
const REPO = 'RAFA180473/iconiq-processo-venda';
const ORIGINS = ['https://rafa180473.github.io'];
const ALLOWED = [
  /^user$/,
  new RegExp(`^repos/${REPO}$`, 'i'),
  new RegExp(`^repos/${REPO}/issues(/\\d+(/comments|/labels)?)?$`, 'i'),
];

function cors(req) {
  const o = req.headers.get('Origin') || '';
  const ok = ORIGINS.includes(o) || /^https:\/\/([a-z0-9-]+\.)?frota-iconiq-pt\.pages\.dev$/.test(o);
  return ok ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Headers': 'Content-Type, X-PV-Code',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, OPTIONS', 'Access-Control-Max-Age': '86400', Vary: 'Origin' } : {};
}
const json = (req, status, obj) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', ...cors(req) } });

function whoIs(env, code) {
  code = String(code || '').trim().toUpperCase();
  if (code.length < 6) return null;
  for (const part of String(env.PV_USERS || '').split(/[;\n]/)) {
    const i = part.lastIndexOf('=');
    if (i > 0 && part.slice(i + 1).trim().toUpperCase() === code) return part.slice(0, i).trim();
  }
  return null;
}

async function github(env, path, method, body) {
  return fetch('https://api.github.com/' + path, { method, body: body == null ? undefined : JSON.stringify(body),
    headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + env.GITHUB_TOKEN, 'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'frota-iconiq-pt-dashboard', ...(body == null ? {} : { 'Content-Type': 'application/json' }) } });
}

export async function onRequest({ request, env, params }) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(request) });
  if (!env.GITHUB_TOKEN || !env.PV_USERS) return json(request, 503, { message: 'Serviço por configurar no Cloudflare' });
  const nome = whoIs(env, request.headers.get('X-PV-Code'));
  if (!nome) return json(request, 401, { message: 'Código inválido' });

  const path = [].concat(params.path || []).join('/');
  const url = new URL(request.url);
  if (!ALLOWED.some((re) => re.test(path))) return json(request, 403, { message: 'Caminho não permitido' });
  if (path === 'user') return json(request, 200, { login: nome });

  const method = request.method;
  if (!['GET', 'POST', 'PATCH', 'PUT'].includes(method)) return json(request, 405, { message: 'Método não permitido' });
  let body = null;
  if (method !== 'GET') { try { body = await request.json(); } catch (e) { return json(request, 400, { message: 'Pedido inválido' }); } }

  // Quem fez o quê: a gravação vai com a chave do RAFA180473, por isso o nome fica escrito no texto.
  if (method === 'POST' && /\/comments$/.test(path) && body && body.body) body.body = `**${nome}:** ${body.body}`;
  if (method === 'POST' && /\/issues$/.test(path) && body) body.body = `${body.body || ''}\n\n_Processo aberto no dashboard por ${nome}._`;

  let before = null;
  if (method === 'PATCH' && /\/issues\/\d+$/.test(path) && body && 'body' in body) {
    const o = await github(env, path, 'GET'); if (o.ok) before = (await o.json()).body || '';
  }
  const r = await github(env, path + url.search, method, body);
  const text = await r.text();
  if (r.ok && before !== null && String(before).replace(/\r/g, '').trim() !== String(body.body || '').replace(/\r/g, '').trim()) {
    await github(env, path + '/comments', 'POST', { body: `_Ficha atualizada no dashboard por ${nome}._` });
  }
  return new Response(r.status === 204 ? null : text, { status: r.status, headers: { 'Content-Type': 'application/json', ...cors(request) } });
}
