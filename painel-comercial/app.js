'use strict';
// Painel Comercial NX1. Só texto entra na página por textContent: nada de innerHTML.
// A chave abaixo é a chave PÚBLICA do projeto (feita para ficar no navegador).
// Quem protege os dados é o banco: as tabelas são trancadas e só as funções pc_* respondem.
const SB_URL = 'https://ktvcqhxdbpbbfbikwcae.supabase.co';
const SB_KEY = 'sb_publishable_xLMnlQJM4nP9LngYLx10Aw_IQj6dv6P';

// Link de convite ou de "esqueci a senha" chega no endereço depois do #. Guardo antes de a biblioteca consumir.
const HASH = location.hash || '';
let PRECISA_SENHA = /[#&]type=(invite|recovery)\b/.test(HASH);
const LINK_VENCIDO = /error_code=otp_expired|error=access_denied/.test(HASH);

const sb = window.supabase.createClient(SB_URL, SB_KEY, {
  auth: { flowType: 'implicit', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});
const raiz = document.getElementById('app');

const ROT_STATUS = {
  em_conversa: 'Em conversa', convite_enviado: 'Convite enviado', convite_aceito: 'Convite aceito',
  reuniao_marcada: 'Reunião marcada', reuniao_feita: 'Reunião feita', sem_resposta: 'Sem resposta', recusou: 'Recusou',
};
const ROT_EVENTO = {
  toque_1: 'Primeiro comentário', toque_2: 'Segundo comentário', pulado: 'Pulado', saiu_da_fila: 'Saiu da fila',
  resposta_lead: 'O contato respondeu', resposta_nossa: 'Nossa resposta', convite: 'Convite',
  convite_nao_lido: 'Convite não lido', convite_aceito: 'Convite aceito', reuniao_marcada: 'Reunião marcada',
  reuniao_feita: 'Reunião feita', recusou: 'Recusou',
};
const CANAIS = [['instagram', 'Instagram'], ['whatsapp', 'WhatsApp'], ['facebook', 'Facebook'], ['outro', 'Outro']];
const ROT_CANAL = Object.fromEntries(CANAIS);
const SENHA_MIN = 12;

function h(tag, props, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat()) {
    if (f == null || f === false) continue;
    el.append(f.nodeType ? f : document.createTextNode(String(f)));
  }
  return el;
}


function modo(nome) { document.body.className = nome; }

const ICONES = {
  resumo: 'M3 3h7v9H3z M14 3h7v5h-7z M14 12h7v9h-7z M3 16h7v5H3z',
  contatos: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  acessos: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  equipe: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M23 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75',
  sair: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9',
  atividade: 'M22 12h-4l-3 9L9 3l-3 9H2',
  desempenho: 'M3 3v18h18 M7 14l4-4 4 4 5-6',
  jornada: 'M3 12h4l3-8 4 16 3-8h4',
  social: 'M21 12a8 8 0 0 1-11.5 7.2L4 21l1.8-5.5A8 8 0 1 1 21 12z',
  site: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M2 12h20 M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z',
  leads: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M19 8v6 M16 11h6',
  pendencias: 'M9 11l3 3L22 4 M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
};
function icone(nome) {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: '20', height: '20', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) s.setAttribute(k, v);
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', ICONES[nome] || '');
  s.append(p);
  return s;
}

// Telas do menu. Só aparece o que o servidor liberou para o perfil (est.permissoes).
const GRUPOS = [['operacao', 'Operação NX1'], ['comercial', 'Comercial']];
const TELAS = [
  { chave: 'desempenho', grupo: 'operacao', rotulo: 'Desempenho', abrir: () => telaDesempenho() },
  { chave: 'jornada', grupo: 'operacao', rotulo: 'Jornada', abrir: () => telaJornada() },
  { chave: 'pendencias', grupo: 'operacao', rotulo: 'Pendências', abrir: () => telaPendencias() },
  { chave: 'social', grupo: 'operacao', rotulo: 'Social Selling', abrir: () => telaSocial() },
  { chave: 'site', grupo: 'operacao', rotulo: 'Painel do site', abrir: () => telaSite() },
  { chave: 'leads', grupo: 'operacao', rotulo: 'Leads do site', abrir: () => telaLeads() },
  { chave: 'resumo', grupo: 'comercial', rotulo: 'Resumo comercial', abrir: () => telaResumo() },
  { chave: 'contatos', grupo: 'comercial', rotulo: 'Em conversa', abrir: () => telaLista() },
  { chave: 'atividade', grupo: 'comercial', rotulo: 'Atividade', abrir: () => telaAtividade() },
  { chave: 'equipe', grupo: 'comercial', rotulo: 'Equipe', abrir: () => telaEquipe() },
  { chave: 'acessos', grupo: 'comercial', rotulo: 'Acessos', abrir: () => telaAcessos() },
];
let EST = null;
function pode(chave) { return !!(EST && EST.permissoes && EST.permissoes.includes(chave)); }

// Moldura do painel: menu azul à esquerda e o conteúdo ao lado.
function painel(ativa, ...conteudo) {
  modo('painel');
  const menu = h('nav', { class: 'nx-menu', 'aria-label': 'Menu do painel' },
    GRUPOS.map(([g, nomeGrupo]) => {
      const itens = TELAS.filter((t) => t.grupo === g && pode(t.chave));
      if (!itens.length) return null;
      return h('div', { class: 'nx-grupo', role: 'group', 'aria-label': nomeGrupo },
        h('p', { class: 'nx-grupo-t', text: nomeGrupo }),
        itens.map((t) => h('button', { type: 'button', class: 'nx-item', 'aria-current': t.chave === ativa ? 'page' : null, onclick: t.abrir }, icone(t.chave), h('span', { text: t.rotulo }))));
    }));
  const lateral = h('aside', { class: 'nx-side' },
    h('img', { class: 'logo', src: 'logo.svg', alt: 'NX1 Marketing Digital' }), menu,
    h('div', { class: 'nx-pe' },
      h('div', { class: 'quem' }, h('strong', { text: (EST && EST.nome) || '' }), EST && EST.perfil === 'admin' ? 'Administrador' : 'Equipe comercial'),
      h('button', { type: 'button', class: 'nx-item', onclick: sair }, icone('sair'), h('span', { text: 'Sair' }))));
  const principal = h('main', { class: 'nx-main', id: 'principal' }, ...conteudo);
  raiz.replaceChildren(h('div', { class: 'nx' }, lateral, principal));
  const t = principal.querySelector('h1');
  if (t) foco(t);
}

function cab(titulo, sub) {
  return h('header', {}, h('h1', { class: 'nx-h1', text: titulo }), sub ? h('p', { class: 'nx-sub', text: sub }) : null);
}

function logo() {
  return h('img', { class: 'logo', src: 'logo.svg', alt: 'NX1 Marketing Digital' });
}

function cartao(classe, ...filhos) {
  return h('section', { class: 'cartao ' + (classe || '') }, ...filhos);
}

function foco(el) { if (el) { el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); } }

async function sair() {
  await sb.auth.signOut();
  EST = null;
  telaLogin();
}

async function rpc(nome, args) {
  const { data, error } = await sb.rpc(nome, args);
  if (error) {
    const e = new Error(error.message || 'erro');
    e.code = error.code; e.status = error.status;
    throw e;
  }
  return data;
}

function sessaoVenceu(e) { return e && (e.status === 401 || e.code === 'PGRST301' || e.code === 'PGRST303'); }

async function trataErro(e, tentarDeNovo) {
  if (sessaoVenceu(e)) { await sb.auth.signOut(); EST = null; return telaLogin('Sua sessão venceu. Entre de novo.'); }
  const titulo = h('h1', { class: 'nx-h1', text: 'Não deu certo' });
  const msg = e && e.code === '42501' ? 'Esta conta não tem acesso a esta tela. Se você entrou com outra conta em outra aba deste navegador, atualize a página (Cmd+Shift+R).' : 'Não foi possível carregar agora. Confira a internet e tente de novo.';
  const botoes = h('div', { class: 'acoes' }, tentarDeNovo ? h('button', { type: 'button', text: 'Tentar de novo', onclick: tentarDeNovo }) : null,
    EST ? null : h('button', { type: 'button', class: 'claro', text: 'Sair', onclick: sair }));
  if (EST) { painel(null, h('header', {}, titulo), h('section', { class: 'nx-card' }, h('p', { class: 'suave', text: msg }), botoes)); return; }
  modo('entrada');
  raiz.replaceChildren(logo(), cartao('estreito', h('h1', { text: 'Não deu certo' }), h('p', { class: 'suave', text: msg }), botoes));
}


// Campo de senha com olhinho para ver o que foi digitado
function campoSenha(input) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('width', '20'); svg.setAttribute('height', '20'); svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('fill', 'none'); svg.setAttribute('stroke', 'currentColor'); svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round'); svg.setAttribute('stroke-linejoin', 'round');
  const traco = (d) => { const e = document.createElementNS(ns, 'path'); e.setAttribute('d', d); return e; };
  const olho = traco('M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z');
  const pupila = document.createElementNS(ns, 'circle'); pupila.setAttribute('cx', '12'); pupila.setAttribute('cy', '12'); pupila.setAttribute('r', '3');
  const corte = traco('M3 3l18 18');
  svg.append(olho, pupila);
  const b = h('button', { type: 'button', class: 'ver-senha', 'aria-label': 'Mostrar senha', 'aria-pressed': 'false' }, svg);
  b.addEventListener('click', () => {
    const ver = input.type === 'password';
    input.type = ver ? 'text' : 'password';
    b.setAttribute('aria-label', ver ? 'Ocultar senha' : 'Mostrar senha'); b.setAttribute('aria-pressed', String(ver));
    if (ver) svg.append(corte); else corte.remove();
  });
  return h('div', { class: 'campo-senha' }, input, b);
}

// ---------- Entrada ----------
function telaLogin(aviso) {
  const email = h('input', { id: 'email', type: 'email', name: 'email', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', required: true });
  const senha = h('input', { id: 'senha', type: 'password', name: 'senha', autocomplete: 'current-password', required: true });
  const msg = h('p', { class: 'erro', role: 'alert', text: aviso || (LINK_VENCIDO ? 'Esse link venceu. Toque em "Esqueci minha senha" para receber outro.' : '') });
  const botao = h('button', { type: 'submit', text: 'Entrar' });
  const esqueci = h('button', { type: 'button', class: 'link', text: 'Esqueci minha senha' });
  const titulo = h('h1', { text: 'Painel Comercial' });
  const form = h('form', { class: 'cartao estreito', novalidate: true },
    h('div', {}, titulo, h('p', { class: 'suave', text: 'Entre com seu e-mail e sua senha.' })),
    h('label', {}, 'E-mail', email), h('label', {}, 'Senha', campoSenha(senha)), botao, msg, esqueci);
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (!email.value.trim() || !senha.value) { msg.textContent = 'Preencha e-mail e senha.'; return; }
    botao.disabled = true; botao.textContent = 'Conferindo…'; msg.textContent = '';
    const { error } = await sb.auth.signInWithPassword({ email: email.value.trim(), password: senha.value });
    if (error) { msg.textContent = 'E-mail ou senha incorretos.'; botao.disabled = false; botao.textContent = 'Entrar'; return; }
    iniciar();
  });
  esqueci.addEventListener('click', async () => {
    if (!email.value.trim()) { msg.textContent = 'Digite seu e-mail acima e toque de novo.'; return; }
    esqueci.disabled = true;
    await sb.auth.resetPasswordForEmail(email.value.trim(), { redirectTo: location.origin + location.pathname });
    msg.className = 'ok';
    msg.textContent = 'Se esse e-mail tiver acesso, o link chega em instantes. Olhe também o spam.';
    esqueci.disabled = false;
  });
  modo('entrada'); raiz.replaceChildren(logo(), form, h('footer', { text: 'Painel interno · acesso restrito' }));
  foco(titulo);
}

function telaSenha() {
  const nova = h('input', { id: 'nova', type: 'password', autocomplete: 'new-password', required: true, minlength: String(SENHA_MIN) });
  const repete = h('input', { id: 'repete', type: 'password', autocomplete: 'new-password', required: true });
  const msg = h('p', { class: 'erro', role: 'alert' });
  const botao = h('button', { type: 'submit', text: 'Salvar senha' });
  const titulo = h('h1', { text: 'Crie sua senha' });
  const form = h('form', { class: 'cartao estreito', novalidate: true },
    h('div', {}, titulo, h('p', { class: 'suave', text: 'Use ' + SENHA_MIN + ' caracteres ou mais. Só você sabe esta senha.' })),
    h('label', {}, 'Nova senha', campoSenha(nova)), h('label', {}, 'Repita a senha', campoSenha(repete)), botao, msg);
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (nova.value.length < SENHA_MIN) { msg.textContent = 'A senha precisa ter ' + SENHA_MIN + ' caracteres ou mais.'; return; }
    if (nova.value !== repete.value) { msg.textContent = 'As duas senhas não são iguais.'; return; }
    botao.disabled = true; botao.textContent = 'Salvando…'; msg.textContent = '';
    const { error } = await sb.auth.updateUser({ password: nova.value });
    if (error) { msg.textContent = 'Não foi possível salvar. Tente uma senha diferente.'; botao.disabled = false; botao.textContent = 'Salvar senha'; return; }
    PRECISA_SENHA = false;
    iniciar();
  });
  modo('entrada'); raiz.replaceChildren(logo(), form);
  foco(titulo);
}

function telaSemAcesso() {
  const titulo = h('h1', { text: 'Conta ainda não liberada' });
  modo('entrada'); raiz.replaceChildren(logo(), cartao('estreito', titulo,
    h('p', { class: 'suave', text: 'Seu e-mail entrou, mas o acesso ao painel ainda não foi liberado. Fale com o Alexandre.' }),
    h('button', { type: 'button', class: 'claro', text: 'Sair', onclick: sair })));
  foco(titulo);
}

// ---------- Termo ----------
function paragrafoTermo(txt, indice) {
  if (indice === 0) return h('h2', { text: txt });
  const m = /^(\d+\.\s[^.]+\.)\s([\s\S]*)$/.exec(txt);
  return m ? h('p', {}, h('strong', { text: m[1] + ' ' }), m[2]) : h('p', { text: txt });
}

async function telaTermo() {
  let t;
  try { t = await rpc('pc_termo_atual'); } catch (e) { return trataErro(e, telaTermo); }
  if (!t) return telaSemAcesso();
  const msg = h('p', { class: 'erro', role: 'alert' });
  const aceito = h('button', { type: 'button', text: 'Aceito' });
  const titulo = h('h1', { text: 'Antes de entrar' });
  aceito.addEventListener('click', async () => {
    aceito.disabled = true; aceito.textContent = 'Registrando…'; msg.textContent = '';
    try { await rpc('pc_aceitar_termo', { p_versao: t.versao }); } catch (e) {
      if (sessaoVenceu(e)) return trataErro(e);
      msg.textContent = 'Não foi possível registrar o aceite. Tente de novo.';
      aceito.disabled = false; aceito.textContent = 'Aceito'; return;
    }
    iniciar();
  });
  modo('entrada'); raiz.replaceChildren(logo(), cartao('', titulo,
    h('p', { class: 'suave', text: 'Leia com calma. Você só entra depois de aceitar. Versão ' + t.versao + '.' }),
    h('div', { class: 'termo', role: 'region', 'aria-label': 'Texto do termo', tabindex: '0' },
      String(t.texto).split(/\n\s*\n/).map((p, i) => paragrafoTermo(p.trim(), i))),
    h('div', { class: 'acoes' }, aceito, h('button', { type: 'button', class: 'claro', text: 'Não aceito (sair)', onclick: sair })),
    msg));
  foco(titulo);
}

// ---------- Apoio ----------
function dataBr(iso) { const [a, m, d] = String(iso).slice(0, 10).split('-'); return d + '/' + m + '/' + a; }
function dataHora(iso) { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }); }
function perfilIg(txt) {
  const u = String(txt || '').replace(/^@/, '');
  return /^[A-Za-z0-9._]{1,30}$/.test(u) ? 'https://instagram.com/' + u : null;
}
function linkSeguro(url) { return /^https?:\/\//i.test(String(url || '')) ? url : null; }
function carregandoNoPainel(ativa) { painel(ativa, h('p', { class: 'suave', text: 'Carregando…' })); }

// ---------- Operação NX1 (só administrador): fotografias lidas do banco ----------
let ESCONDIDO = true; // começa sempre escondido, como na Operação: dinheiro e percentuais viram bolinhas
const ACHA = /R\$\s?\d(?:[\d.,]*\d)?(?:\s?mil\b)?|\d(?:[\d.,]*\d)?\s?%/g;
function mk(t) { return ESCONDIDO ? String(t).replace(ACHA, (m) => (m.startsWith('R$') ? 'R$ •••••' : '•• %')) : String(t); }
const nf = new Intl.NumberFormat('pt-BR');
const brl = (v) => 'R$ ' + nf.format(Math.round(v));
const pct = (v) => new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 }).format(v);
const dm = (iso) => { const p = String(iso || '').slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] : 'sem data'; };
const CORES = ['#162947', '#2BB3A3', '#5C7FB8', '#8FD6CC', '#C9A24B', '#7A869A', '#3E5C8A', '#B7C3D6'];
const COR_FAROL = { verde: '#178A5F', amarelo: '#A9700B', vermelho: '#C8373D' };

function olho(redesenhar) {
  const b = h('button', { type: 'button', class: 'nx-olho' + (ESCONDIDO ? '' : ' aberto'), 'aria-pressed': String(!ESCONDIDO),
    text: ESCONDIDO ? 'Mostrar valores' : 'Ocultar valores' });
  b.addEventListener('click', () => { ESCONDIDO = !ESCONDIDO; redesenhar(); });
  return b;
}
function explica(txt) {
  return txt ? h('details', { class: 'nx-expl' }, h('summary', { text: 'Por quê?' }), h('p', { text: mk(txt) })) : null;
}
function pilula(txt, cls) { return h('span', { class: 'selo ' + cls, text: txt }); }
async function fotos(chaves) {
  const r = await rpc('pc_foto', { p_chaves: chaves });
  const f = {}; for (const c of chaves) f[c] = r && r[c] ? r[c].dados : null;
  return { f, r };
}
function dataFoto(r, chave) { return r && r[chave] && r[chave].fonte_em ? dataHora(r[chave].fonte_em) : 'sem data'; }
function falta(f, chaves) { return chaves.filter((c) => !f[c]); }
function semFoto(ativa, nomes) {
  painel(ativa, cab({ desempenho: 'Desempenho', pendencias: 'Pendências', jornada: 'Jornada', social: 'Social Selling', site: 'Painel do site', leads: 'Leads do site' }[ativa], null),
    h('section', { class: 'nx-card' }, h('p', { text: 'Ainda não há fotografia de: ' + nomes.join(', ') + '. A rotina que gera os números precisa rodar.' })));
}
function barraEmpilhada(partes) {
  const total = partes.reduce((s, p) => s + p.valor, 0) || 1;
  const caixa = h('div', { class: 'nx-stack', role: 'img', 'aria-label': 'Divisão: ' + partes.map((p) => mk(p.rotulo + ' ' + pct(p.valor / total))).join('; ') });
  partes.forEach((p, i) => { const d = h('div'); d.style.width = (p.valor / total * 100) + '%'; d.style.background = CORES[i % CORES.length]; caixa.append(d); });
  return caixa;
}
function valorInd(i) {
  if (i.unidade === 'brl') return brl(i.hoje);
  if (i.unidade === 'nota') return String(i.hoje).replace('.', ',');
  return String(i.hoje);
}
function metaInd(i) {
  if (i.meta == null) return 'sem meta fixa';
  return 'meta ' + (i.unidade === 'brl' ? brl(i.meta) : String(i.meta).replace('.', ','));
}
function cartaoIndicador(i) {
  const tem = i.meta != null && Number(i.meta) > 0 && i.sentido === 'maior';
  const ok = i.sentido === 'menor' ? Number(i.hoje) <= Number(i.meta) : (i.meta == null ? true : Number(i.hoje) >= Number(i.meta));
  const ratio = tem ? Math.min(1, Number(i.hoje) / Number(i.meta)) : null;
  let prog = null;
  if (ratio != null) { const t = h('div', { class: 'nx-prog', role: 'img', 'aria-label': 'Progresso até a meta' }); const b = h('i'); b.style.width = Math.max(2, ratio * 100) + '%'; t.append(b); prog = t; }
  return h('div', { class: 'nx-kpi' },
    h('span', { class: 'rot', text: i.rotulo }),
    h('span', { class: 'num' + (i.meta != null && !ok ? ' ruim' : ''), text: mk(valorInd(i)) }),
    h('span', { class: 'rot', text: mk(metaInd(i)) }), prog,
    h('span', { class: 'nota', text: mk(i.nota || '') }), explica(i.explica));
}
function graficoConversas(linhas) {
  const ns = 'http://www.w3.org/2000/svg';
  const W = 560, H = 190, mb = 26, mt = 12; const max = Math.max(1, ...linhas.map((l) => Number(l.conversas)));
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Conversas iniciadas por semana: ' + linhas.map((l) => dm(l.semana) + ' ' + l.conversas).join(', '));
  const bw = W / linhas.length;
  linhas.forEach((l, i) => {
    const v = Number(l.conversas); const alt = (H - mb - mt) * (v / max);
    const r = document.createElementNS(ns, 'rect');
    r.setAttribute('x', String(i * bw + bw * 0.15)); r.setAttribute('width', String(bw * 0.7));
    r.setAttribute('y', String(H - mb - alt)); r.setAttribute('height', String(Math.max(v ? alt : 2, 2))); r.setAttribute('rx', '4');
    r.setAttribute('fill', v ? '#2BB3A3' : '#E1E7F0');
    const t = document.createElementNS(ns, 'title'); t.textContent = 'Semana de ' + dm(l.semana) + ': ' + v; r.append(t); svg.append(r);
    if (v) { const x = document.createElementNS(ns, 'text'); x.setAttribute('x', String(i * bw + bw / 2)); x.setAttribute('y', String(H - mb - alt - 4)); x.setAttribute('text-anchor', 'middle'); x.setAttribute('font-size', '11'); x.setAttribute('fill', '#162947'); x.textContent = String(v); svg.append(x); }
    if (i % 4 === 0 || i === linhas.length - 1) { const x = document.createElementNS(ns, 'text'); x.setAttribute('x', String(i * bw + bw / 2)); x.setAttribute('y', String(H - 8)); x.setAttribute('text-anchor', 'middle'); x.setAttribute('font-size', '10.5'); x.setAttribute('fill', '#68758C'); x.textContent = dm(l.semana); svg.append(x); }
  });
  return h('div', { class: 'nx-chart' }, svg);
}

async function telaDesempenho() {
  carregandoNoPainel('desempenho');
  const CH = ['indicadores', 'receita', 'clinica', 'conversas'];
  let f, r;
  try { ({ f, r } = await fotos(CH)); } catch (e) { return trataErro(e, telaDesempenho); }
  const ausentes = falta(f, CH);
  if (ausentes.length) return semFoto('desempenho', ausentes);
  const redesenhar = () => telaDesempenhoCom(f, r);
  redesenhar();
}
function telaDesempenhoCom(f, r) {
  const redesenhar = () => telaDesempenhoCom(f, r);
  const rec = f.receita; const tot = rec.reduce((s, x) => s + Number(x.mrr), 0);
  const porDec = {}; rec.forEach((x) => { porDec[x.decisora] = (porDec[x.decisora] || 0) + Number(x.mrr); });
  const decs = Object.keys(porDec).map((d) => ({ decisora: d, mrr: porDec[d], share: porDec[d] / tot })).sort((a, b) => b.mrr - a.mrr);
  const maior = decs[0]; const contratoMaior = rec.filter((x) => x.decisora === maior.decisora).sort((a, b) => b.mrr - a.mrr)[0];
  const mrrInd = f.indicadores.find((x) => x.id === 'mrr');
  const falt = mrrInd ? Number(mrrInd.meta) - Number(mrrInd.hoje) : null;
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const dias = Math.max(0, Math.round((new Date(2027, 2, 31) - hoje) / 86400000));
  const fechados = f.clinica.filter((m) => m.fechado).sort((a, b) => (a.mes < b.mes ? -1 : 1));
  const cl = fechados[fechados.length - 1]; const vc = cl ? Number(cl.valor) : 0; const total = tot + vc;
  const ult = f.conversas[f.conversas.length - 1];

  const takeaway = h('p', { class: 'nx-sub' },
    'A maior decisora, ' + maior.decisora + ', é ', h('b', { text: mk(pct(maior.share)) }), ' do MRR e está em ' + (contratoMaior.farol || 'sem cor') + '. ',
    falt != null ? ['Faltam ', h('b', { text: mk(brl(falt)) }), ' para a meta de MRR e '] : 'Faltam ', h('b', { text: dias + ' dias' }), ' para o prazo, 31/03/2027.');

  const legReceita = rec.map((x, i) => h('div', { class: 'nx-leg' },
    h('span', { class: 'sw' }), h('span', { class: 'nm', text: x.contrato + ' · ' + x.decisora }),
    h('span', { class: 'ponto', title: 'Farol: ' + x.farol }), h('span', { class: 'v', text: mk(brl(x.mrr) + ' · ' + pct(x.mrr / tot)) })));
  legReceita.forEach((el, i) => { el.querySelector('.sw').style.background = CORES[i % CORES.length]; el.querySelector('.ponto').style.background = COR_FAROL[rec[i].farol] || '#7A869A'; });
  const explReceita = rec.map((x) => explica(x.explica) && h('div', { class: 'nx-sub2' }, h('strong', { text: x.contrato }), explica(x.explica)));

  const ind = (g) => f.indicadores.filter((x) => x.grupo === g);
  painel('desempenho',
    h('header', {}, olho(redesenhar), h('h1', { class: 'nx-h1', text: 'Desempenho' }), takeaway,
      h('p', { class: 'nx-asof', text: 'Fotografia do banco: indicadores e receita de ' + dataFoto(r, 'indicadores') + '; clínica de ' + dataFoto(r, 'clinica') + '; conversas de ' + dataFoto(r, 'conversas') + '. Número mais antigo traz a própria data.' })),
    h('h2', { class: 'nx-sec', text: 'Meta até 31/03/2027' }),
    h('div', { class: 'nx-kpis' }, ind('meta').map(cartaoIndicador)),
    h('div', { class: 'nx-grid' },
      h('section', { class: 'nx-card' }, h('h2', { text: 'Receita recorrente por contrato' }),
        h('p', { class: 'aviso-pequeno', text: mk('MRR contratado. Duas decisoras somam ' + pct(decs.slice(0, 2).reduce((s, d) => s + d.share, 0)) + ' da receita.') }),
        barraEmpilhada(rec.map((x) => ({ rotulo: x.contrato, valor: Number(x.mrr) }))), h('div', { class: 'nx-legs' }, legReceita),
        h('div', { class: 'nx-conc' }, decs.map((d) => h('div', {}, h('span', { class: 'rot', text: d.decisora }), h('strong', { text: mk(brl(d.mrr) + ' · ' + pct(d.share)) })))),
        explReceita),
      h('section', { class: 'nx-card' }, h('h2', { text: 'Conversas iniciadas por semana' }),
        h('p', { class: 'aviso-pequeno', text: 'Lead que respondeu, por semana. Última semana medida: ' + dm(ult.semana) + ' (dado de ' + dataFoto(r, 'conversas') + '). Prospecção ativa parada desde 01/12.' }),
        graficoConversas(f.conversas))),
    h('h2', { class: 'nx-sec', text: 'Renda total: NX1 + clínica' }),
    h('div', { class: 'nx-grid' },
      h('section', { class: 'nx-card' }, h('h2', { text: 'Renda do mês de referência' }),
        h('p', { class: 'aviso-pequeno', text: 'MRR contratado da NX1 somado ao último mês fechado da musicoterapia (CMA e Núcleo).' }),
        barraEmpilhada([{ rotulo: 'NX1', valor: tot }, { rotulo: 'Clínica', valor: vc }]),
        h('div', { class: 'nx-legs' },
          h('div', { class: 'nx-leg' }, h('span', { class: 'nm', text: 'NX1 · MRR contratado' }), h('span', { class: 'v', text: mk(brl(tot) + ' · ' + pct(tot / total)) })),
          h('div', { class: 'nx-leg' }, h('span', { class: 'nm', text: 'Clínica · ' + (cl ? cl.periodo : 'sem mês fechado') }), h('span', { class: 'v', text: mk(brl(vc) + ' · ' + pct(vc / total)) })),
          h('div', { class: 'nx-leg' }, h('strong', { class: 'nm', text: 'Total' }), h('strong', { class: 'v', text: mk(brl(total)) })))),
      h('section', { class: 'nx-card' }, h('h2', { text: 'Musicoterapia (CMA + Núcleo)' }),
        h('p', { class: 'aviso-pequeno', text: 'Conta feita sobre os registros próprios de atendimento e recibos. Dado de ' + dataFoto(r, 'clinica') + '.' }),
        f.clinica.map((m) => h('div', { class: 'nx-sub2' }, h('strong', { text: m.periodo }),
          h('p', { text: mk(m.horarios_pagos + ' horários pagos · ' + String(m.horas).replace('.', ',') + ' h · ' + brl(m.valor)) }),
          h('p', { class: 'aviso-pequeno', text: mk(m.situacao) }), explica(m.explica))))),
    h('h2', { class: 'nx-sec', text: 'Saúde da operação' }),
    h('div', { class: 'nx-kpis' }, ind('operacao').map(cartaoIndicador)),
    h('p', { class: 'aviso-pequeno', text: 'Ainda não estão aqui, e seguem na Operação no claude.ai: formulários do site, visitas e buscas do Google, Pixel. Entram na etapa seguinte.' }));
}


// ---------- Jornada (só administrador) ----------
const ETAPAS = [{ n: 1, t: 'Prospecção' }, { n: 2, t: 'Pré-venda' }, { n: 3, t: 'Onboarding' }, { n: 4, t: 'Entrega' }, { n: 5, t: 'Retenção e expansão' }];
const COR_FAROL2 = { verde: '#178A5F', amarelo: '#A9700B', vermelho: '#C8373D', pausado: '#7A869A', 'pré-venda': '#5C7FB8' };
async function telaJornada() {
  carregandoNoPainel('jornada');
  const CH = ['frentes', 'funil', 'oportunidades', 'indicadores'];
  let f, r;
  try { ({ f, r } = await fotos(CH)); } catch (e) { return trataErro(e, telaJornada); }
  const ausentes = falta(f, CH);
  if (ausentes.length) return semFoto('jornada', ausentes);
  telaJornadaCom(f, r);
}
function telaJornadaCom(f, r) {
  const redesenhar = () => telaJornadaCom(f, r);
  const frentes = f.frentes;
  const funil = f.funil.slice().sort((a, b) => a.ordem - b.ordem);
  const verdes = f.indicadores.find((x) => x.id === 'verdes');
  const colunas = ETAPAS.map((e) => {
    const nesta = frentes.filter((x) => Number(x.etapa_n) === e.n);
    const corpo = [];
    if (e.n === 1) funil.filter((x) => x.ordem <= 3).forEach((x) => corpo.push(h('div', { class: 'nx-stat' }, h('b', { text: String(x.valor) }), ' ' + x.etapa)));
    if (e.n === 5 && verdes) corpo.push(h('div', { class: 'nx-stat' }, h('b', { class: 'ruim', text: String(verdes.hoje) }), ' clientes em verde'));
    nesta.forEach((x) => {
      const ponto = h('span', { class: 'nx-dot', title: 'Farol: ' + x.farol }); ponto.style.background = COR_FAROL2[x.farol] || '#7A869A';
      corpo.push(h('div', { class: 'nx-fc' },
        h('div', { class: 't' }, ponto, h('strong', { text: x.frente })),
        h('div', { class: 'm', text: mk('Bola: ' + x.bola + ' · ' + x.dias + ' dias na etapa' + (Number(x.fee) > 0 ? ' · ' + brl(x.fee) + '/mês' : '')) }),
        h('div', { class: 'b', text: x.bloqueio }),
        h('div', { class: 'n', text: mk(x.novidade) }),
        explica(x.explica), x.estado_velho === 'sim' ? h('p', { class: 'aviso-pequeno', text: 'Bloco de estado velho: apurado em ' + dm(x.apurado) + '.' }) : null));
    });
    if (!corpo.length) corpo.push(h('p', { class: 'aviso-pequeno', text: 'Nenhuma frente aqui.' }));
    return h('div', { class: 'nx-col' },
      h('div', { class: 'nx-colh' }, h('span', { text: e.n + ' · ' + e.t }), h('span', { text: nesta.length + (nesta.length === 1 ? ' frente' : ' frentes') })), corpo);
  });

  const maxF = Math.max(1, ...funil.map((x) => Number(x.valor)));
  const colsFunil = funil.map((x, i) => {
    const b = h('i'); b.style.height = Math.max(2, Number(x.valor) / maxF * 100) + '%';
    b.style.background = x.ordem === 4 ? '#C8373D' : CORES[i % 2];
    return h('div', { class: 'nx-fcol' }, h('span', { text: x.etapa }), h('strong', { text: String(x.valor) }), h('div', { class: 'h' }, b), h('small', { text: x.janela }), explica(x.explica));
  });

  const maxD = Math.max(1, ...frentes.map((x) => Number(x.dias)));
  const dias = frentes.slice().sort((a, b) => b.dias - a.dias).map((x) => {
    const bi = h('i'); bi.style.width = Math.max(2, Number(x.dias) / maxD * 100) + '%';
    bi.style.background = x.bola === 'NX1' || x.bola === 'Alexandre' ? '#2BB3A3' : '#B7C3D6';
    return h('div', { class: 'nx-hbar' }, h('span', { text: x.frente }), h('div', { class: 'nx-prog' }, bi), h('strong', { text: x.dias + ' d' }));
  });

  const ops = f.oportunidades.map((o) => h('div', { class: 'nx-item-card' },
    h('div', { class: 'cab' }, pilula(o.situacao, SIT[o.situacao] || 'vazio'), h('span', { class: 'aviso-pequeno', text: o.cliente + ' · ' + o.etapa })),
    h('strong', { text: o.oportunidade }),
    o.valor_mes != null ? h('p', { class: 'aviso-pequeno', text: mk(brl(o.valor_mes) + ' por mês') }) : null,
    h('p', {}, h('strong', { text: 'Condição: ' }), mk(o.condicao)),
    h('p', {}, h('strong', { text: 'Próximo passo: ' }), mk(o.proximo_passo)), explica(o.explica)));

  painel('jornada',
    h('header', {}, olho(redesenhar), h('h1', { class: 'nx-h1', text: 'Jornada' }),
      h('p', { class: 'nx-sub', text: 'Onde cada frente está, de 1 a 5. O ponto mostra o farol; "bola" diz com quem está o próximo passo.' }),
      h('p', { class: 'nx-asof', text: 'Fotografia: frentes de ' + dataFoto(r, 'frentes') + '; funil de ' + dataFoto(r, 'funil') + ' (cada número traz a própria data de medição).' })),
    h('div', { class: 'nx-board' }, colunas),
    h('div', { class: 'nx-grid' },
      h('section', { class: 'nx-card' }, h('h2', { text: 'Funil comercial' }),
        h('p', { class: 'aviso-pequeno', text: 'Prospecção ativa parada desde 01/12. A queda está na reunião.' }), h('div', { class: 'nx-funil' }, colsFunil)),
      h('section', { class: 'nx-card' }, h('h2', { text: 'Dias na etapa atual' }),
        h('p', { class: 'aviso-pequeno', text: 'Em verde-água: a bola é da NX1 ou sua. Cinza: está fora.' }), dias)),
    h('h2', { class: 'nx-sec', text: 'Possibilidades na jornada' }),
    h('p', { class: 'aviso-pequeno', text: 'Regra da casa: só cliente verde recebe oferta de expansão.' }),
    h('div', { class: 'nx-itens' }, ops));
}

async function telaPendencias() {
  carregandoNoPainel('pendencias');
  const CH = ['bloqueios', 'decisoes', 'oportunidades'];
  let f, r;
  try { ({ f, r } = await fotos(CH)); } catch (e) { return trataErro(e, telaPendencias); }
  const ausentes = falta(f, CH);
  if (ausentes.length) return semFoto('pendencias', ausentes);
  telaPendenciasCom(f, r);
}
const SEV = { vermelho: 'ruim', amarelo: 'aviso' };
const SIT = { travada: 'ruim', 'em risco': 'aviso', pronta: 'bom', 'em andamento': 'vazio' };
function telaPendenciasCom(f, r) {
  const redesenhar = () => telaPendenciasCom(f, r);
  const blq = f.bloqueios.slice().sort((a, b) => (a.sev === b.sev ? a.n - b.n : a.sev === 'vermelho' ? -1 : 1));
  const cBloq = blq.map((b) => h('div', { class: 'nx-item-card' },
    h('div', { class: 'cab' }, pilula(b.sev === 'vermelho' ? 'Vermelho' : 'Amarelo', SEV[b.sev] || 'vazio'), h('span', { class: 'aviso-pequeno', text: b.frente })),
    h('strong', { text: b.bloqueio }),
    h('p', { class: 'aviso-pequeno', text: 'Com ' + b.responsavel + ' · ' + (b.prazo ? 'prazo ' + dm(b.prazo) : 'sem prazo') + ' · ' + b.idade_dias + ' dia(s)' }),
    h('p', { text: mk(b.atual) }), explica(b.explica)));
  const cDec = f.decisoes.map((d) => h('div', { class: 'nx-item-card' },
    h('div', { class: 'cab' }, pilula('Aberta há ' + d.idade_dias + ' dia(s)', d.idade_dias > 30 ? 'ruim' : 'vazio'), h('span', { class: 'aviso-pequeno', text: d.prazo ? 'prazo ' + dm(d.prazo) : 'sem prazo' })),
    h('strong', { text: d.decisao }),
    h('p', {}, h('strong', { text: 'Recomendação: ' }), mk(d.recomendacao)),
    h('p', { text: mk(d.atual) }), explica(d.explica)));
  const cOp = f.oportunidades.map((o) => h('div', { class: 'nx-item-card' },
    h('div', { class: 'cab' }, pilula(o.situacao, SIT[o.situacao] || 'vazio'), h('span', { class: 'aviso-pequeno', text: o.cliente + ' · ' + o.etapa })),
    h('strong', { text: o.oportunidade }),
    o.valor_mes != null ? h('p', { class: 'aviso-pequeno', text: mk(brl(o.valor_mes) + ' por mês') }) : null,
    h('p', {}, h('strong', { text: 'Condição: ' }), mk(o.condicao)),
    h('p', {}, h('strong', { text: 'Próximo passo: ' }), mk(o.proximo_passo)),
    h('p', { text: mk(o.atual) }), explica(o.explica)));
  painel('pendencias',
    h('header', {}, olho(redesenhar), h('h1', { class: 'nx-h1', text: 'Pendências' }),
      h('p', { class: 'nx-sub', text: blq.filter((b) => b.sev === 'vermelho').length + ' bloqueio(s) em vermelho, ' + f.decisoes.length + ' decisão(ões) esperando você.' }),
      h('p', { class: 'nx-asof', text: 'Fotografia: bloqueios e decisões de ' + dataFoto(r, 'bloqueios') + '; possibilidades de ' + dataFoto(r, 'oportunidades') + '.' })),
    h('h2', { class: 'nx-sec', text: 'Bloqueios abertos' }), h('div', { class: 'nx-itens' }, cBloq),
    h('h2', { class: 'nx-sec', text: 'Decisões esperando o Alexandre' }), h('div', { class: 'nx-itens' }, cDec),
    h('h2', { class: 'nx-sec', text: 'Possibilidades na jornada' }), h('div', { class: 'nx-itens' }, cOp));
}

// ---------- Resumo ----------
async function telaResumo() {
  carregandoNoPainel('resumo');
  let r;
  try { r = await rpc('pc_resumo'); } catch (e) { return trataErro(e, telaResumo); }
  const por = r.por_status || {};
  const maximo = Math.max(1, ...Object.values(por).map(Number));
  const ordem = [...Object.keys(ROT_STATUS), 'sem_situacao'];
  const barras = ordem.filter((k) => por[k]).map((k) => h('div', { class: 'nx-bar' },
    h('span', { text: k === 'sem_situacao' ? 'Sem situação' : ROT_STATUS[k] }),
    h('span', { class: 'tr' }, h('i')),
    h('span', { class: 'v', text: String(por[k]) })));
  // largura pela API de estilo do navegador (permitida pela política de segurança; o atributo style no HTML não é)
  barras.forEach((b, n) => { b.querySelector('i').style.width = Math.max(3, Math.round((Number(por[ordem.filter((k) => por[k])[n]]) / maximo) * 100)) + '%'; });
  const recentes = (r.recentes || []).map((x) => h('li', {},
    h('span', { class: 'quando', text: dataHora(x.criado_em) }),
    h('strong', { text: x.negocio }),
    h('span', { text: x.tipo === 'status' ? 'Situação: ' + (ROT_STATUS[x.valor] || x.valor) : 'Contato por ' + (ROT_CANAL[x.valor] || x.valor) })));
  painel('resumo', cab('Resumo', 'O que está liberado para você hoje.'),
    h('div', { class: 'nx-kpis' },
      h('div', { class: 'nx-kpi destaque' }, h('span', { class: 'rot', text: 'Contatos liberados' }), h('span', { class: 'num', text: String(r.total) })),
      h('div', { class: Number(r.sem_contato) ? 'nx-kpi alerta' : 'nx-kpi' }, h('span', { class: 'rot', text: 'Ainda sem contato seu' }), h('span', { class: 'num', text: String(r.sem_contato) })),
      h('div', { class: 'nx-kpi' }, h('span', { class: 'rot', text: 'Reunião marcada' }), h('span', { class: 'num', text: String(por.reuniao_marcada || 0) }))),
    h('div', { class: 'nx-grid' },
      h('section', { class: 'nx-card' }, h('h2', { text: 'Contatos por situação' }),
        barras.length ? h('div', { class: 'nx-bars' }, barras) : h('p', { class: 'suave', text: 'Nenhum contato liberado ainda.' })),
      h('section', { class: 'nx-card' }, h('h2', { text: 'O que você registrou por último' }),
        recentes.length ? h('ul', { class: 'linha-tempo' }, recentes) : h('p', { class: 'suave', text: 'Você ainda não registrou nada.' }))));
}

// ---------- Lista ----------
async function telaLista() {
  carregandoNoPainel('contatos');
  let leads;
  try { leads = await rpc('pc_leads'); } catch (e) { return trataErro(e, telaLista); }
  const itens = (leads || []).map((l) => h('li', {},
    h('button', { type: 'button', class: 'lead', onclick: () => telaFicha(l.id) },
      h('strong', { text: l.negocio }),
      h('span', { class: 'linha' },
        l.instagram ? h('span', { text: l.instagram.startsWith('@') ? l.instagram : '@' + l.instagram }) : null,
        h('span', { class: l.status ? 'selo' : 'selo vazio', text: l.status ? (ROT_STATUS[l.status] || l.status) : 'Sem situação' }),
        l.fase ? h('span', { text: 'Fase: ' + l.fase }) : null,
        l.ultimo_contato ? h('span', { text: 'Último contato: ' + dataHora(l.ultimo_contato) }) : null),
      l.proximo_passo ? h('span', { class: 'linha', text: 'Próximo passo: ' + l.proximo_passo }) : null)));
  painel('contatos', cab('Em conversa', 'Contatos liberados para você no social selling.'),
    h('section', { class: 'nx-card' },
      itens.length ? h('ul', { class: 'lista' }, itens) : h('p', { text: 'Nenhum contato liberado para você ainda. Quando o Alexandre liberar, eles aparecem aqui.' })));
}

// ---------- Ficha ----------
async function copiar(texto, botao) {
  const antes = botao.textContent;
  try { await navigator.clipboard.writeText(texto); botao.textContent = 'Copiado ✓'; }
  catch (e) { botao.textContent = 'Não copiou: selecione e copie'; }
  setTimeout(() => { botao.textContent = antes; }, 2500);
}

const PARECE_DADO_PESSOAL = /(\+?\d[\d\s().-]{7,}\d)|[\w.+-]+@[\w-]+\.[A-Za-z]{2,}/;

async function telaFicha(id, aviso) {
  carregandoNoPainel('contatos');
  let f;
  try { f = await rpc('pc_lead_ficha', { p_lead: id }); } catch (e) { return trataErro(e, () => telaFicha(id)); }
  const l = f.lead;
  const ig = perfilIg(l.instagram);

  const sugestoes = pode('ver_sugestoes') ? (f.sugestoes || []).map((s) => {
    const b = h('button', { type: 'button', class: 'claro', text: 'Copiar texto' });
    b.addEventListener('click', () => copiar(s.texto, b));
    return h('div', { class: 'sugestao' }, h('p', { text: s.texto }), h('div', {}, b));
  }) : [];
  const eventos = pode('ver_historico') ? (f.eventos || []).map((e) => h('li', {},
    h('span', { class: 'quando', text: dataBr(e.data) + (e.canal ? ' · ' + e.canal : '') + (e.direcao ? ' · ' + e.direcao : '') }),
    h('strong', { text: ROT_EVENTO[e.tipo] || String(e.tipo).replace(/_/g, ' ') }),
    e.texto ? h('span', { text: e.texto }) : null,
    linkSeguro(e.link) ? h('a', { href: e.link, target: '_blank', rel: 'noopener noreferrer', text: 'Abrir a publicação ↗' }) : null)) : [];
  const registros = (f.registros || []).map((r) => h('li', {},
    h('span', { class: 'quando', text: dataHora(r.criado_em) }),
    h('strong', { text: r.tipo === 'status' ? 'Situação: ' + (ROT_STATUS[r.valor] || r.valor) : 'Contato por ' + (ROT_CANAL[r.valor] || r.valor) }),
    r.texto ? h('span', { text: r.texto }) : null));

  let formSit = null;
  if (pode('registrar_situacao')) {
    const selSit = h('select', { id: 'sit' }, h('option', { value: '', text: 'Escolha…' }),
      Object.entries(ROT_STATUS).map(([v, t]) => h('option', { value: v, text: t })));
    const msgSit = h('p', { class: 'erro', role: 'alert' });
    const btnSit = h('button', { type: 'submit', text: 'Salvar situação' });
    formSit = h('form', { class: 'bloco', novalidate: true }, h('h3', { text: 'Marcar a situação' }),
      h('label', {}, 'Situação do contato', selSit), btnSit, msgSit);
    formSit.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (!selSit.value) { msgSit.textContent = 'Escolha a situação.'; return; }
      salvar(btnSit, msgSit, () => rpc('pc_registrar', { p_lead: id, p_tipo: 'status', p_valor: selSit.value, p_texto: null }), id);
    });
  }

  let formCont = null;
  if (pode('registrar_contato')) {
    const selCanal = h('select', { id: 'canal' }, CANAIS.map(([v, t]) => h('option', { value: v, text: t })));
    const txt = h('textarea', { id: 'txt', maxlength: '1000', placeholder: 'O que foi dito ou combinado, em poucas palavras.' });
    const msgCont = h('p', { class: 'erro', role: 'alert' });
    const btnCont = h('button', { type: 'submit', text: 'Registrar contato' });
    formCont = h('form', { class: 'bloco', novalidate: true }, h('h3', { text: 'Registrar um contato' }),
      h('label', {}, 'Por onde foi', selCanal), h('label', {}, 'Resumo', txt),
      h('p', { class: 'aviso-pequeno', text: 'Não escreva telefone, e-mail, documento nem dado de saúde.' }), btnCont, msgCont);
    formCont.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const texto = txt.value.trim();
      if (!texto) { msgCont.textContent = 'Escreva um resumo curto do contato.'; return; }
      if (PARECE_DADO_PESSOAL.test(texto)) { msgCont.textContent = 'Parece ter telefone ou e-mail. Tire e registre de novo.'; return; }
      salvar(btnCont, msgCont, () => rpc('pc_registrar', { p_lead: id, p_tipo: 'contato', p_valor: selCanal.value, p_texto: texto }), id);
    });
  }

  painel('contatos',
    h('div', { class: 'acoes' }, h('button', { type: 'button', class: 'claro', text: '← Voltar', onclick: telaLista })),
    cab(l.negocio, null),
    h('section', { class: 'nx-card' },
      h('p', { class: 'suave' },
        ig ? h('a', { href: ig, target: '_blank', rel: 'noopener noreferrer', text: l.instagram + ' ↗' }) : (l.instagram || ''),
        l.fase ? ' · Fase: ' + l.fase : ''),
      l.proximo_passo ? h('p', {}, h('strong', { text: 'Próximo passo: ' }), l.proximo_passo) : null,
      aviso ? h('p', { class: 'ok', role: 'status', text: aviso }) : null,
      sugestoes.length ? h('div', { class: 'bloco' }, h('h3', { text: 'Textos sugeridos (já revisados)' }), sugestoes,
        h('p', { class: 'aviso-pequeno', text: 'O painel não envia nada. Você copia e envia pelo seu perfil.' })) : null,
      pode('ver_historico') ? h('div', { class: 'bloco' }, h('h3', { text: 'A conversa até aqui' }),
        eventos.length ? h('ul', { class: 'linha-tempo' }, eventos) : h('p', { class: 'suave', text: 'Ainda sem eventos.' })) : null,
      registros.length ? h('div', { class: 'bloco' }, h('h3', { text: 'O que você registrou' }), h('ul', { class: 'linha-tempo' }, registros)) : null,
      formSit, formCont));
}

async function salvar(botao, msgEl, fazer, id) {
  const antes = botao.textContent;
  botao.disabled = true; botao.textContent = 'Salvando…'; msgEl.textContent = '';
  try { await fazer(); } catch (e) {
    if (sessaoVenceu(e)) return trataErro(e);
    msgEl.textContent = e && e.code === '42501' ? 'Esta função não está liberada para você.' : 'Não foi possível salvar. Tente de novo.';
    botao.disabled = false; botao.textContent = antes; return;
  }
  telaFicha(id, 'Salvo.');
}

// ---------- Administração: Acessos ----------
function chave(rotulo, descricao, ligada, onMudar, desligada) {
  const campo = h('input', { type: 'checkbox', class: 'liga', role: 'switch', 'aria-label': rotulo, checked: ligada ? true : null, disabled: desligada ? true : null });
  if (onMudar) campo.addEventListener('change', () => onMudar(campo));
  return h('div', { class: 'nx-chave' }, h('div', { class: 't' }, h('strong', { text: rotulo }), descricao ? h('span', { text: descricao }) : null), h('span', { class: 'alvo' }, campo));
}

async function telaAcessos() {
  carregandoNoPainel('acessos');
  let d;
  try { d = await rpc('pc_admin_acessos'); } catch (e) { return trataErro(e, telaAcessos); }
  const perfis = (d.perfis || []).filter((p) => p.chave !== 'admin');
  const livres = (d.recursos || []).filter((r) => !r.so_admin);
  const ligados = new Set((d.matriz || []).filter((m) => m.ativo).map((m) => m.perfil + '|' + m.recurso));
  const abertas = new Set();
  const aviso = h('p', { class: 'ok', role: 'status' });
  const msg = (txt, erro) => { aviso.className = erro ? 'erro' : 'ok'; aviso.textContent = txt; };
  const telasDe = (g) => livres.filter((r) => r.tipo === 'tela' && r.grupo === g);
  const funcoesDe = (t) => livres.filter((r) => r.tipo === 'funcao' && r.pai === t.chave);
  const soltas = livres.filter((r) => r.tipo === 'funcao' && !livres.some((t) => t.chave === r.pai));
  const cartoes = new Map();

  async function aplicar(p, lista, ativo, texto) {
    const sensiveis = ativo ? lista.filter((r) => r.aviso && !ligados.has(p.chave + '|' + r.chave)) : [];
    if (sensiveis.length && !window.confirm('Atenção: ' + sensiveis.map((r) => r.rotulo + ' (' + r.aviso.toLowerCase().replace(/\.$/, '') + ')').join('; ') + '.\n\nLiberar para ' + p.nome + ' mesmo assim?')) { redesenha(p); return; }
    msg('Salvando…');
    try {
      await rpc('pc_admin_definir_varios', { p_perfil: p.chave, p_recursos: lista.map((r) => r.chave), p_ativo: ativo });
      lista.forEach((r) => { const k = p.chave + '|' + r.chave; if (ativo) ligados.add(k); else ligados.delete(k); });
      msg('Salvo: ' + texto + (ativo ? ' liberado' : ' escondido') + ' para ' + p.nome + '.');
    } catch (e) {
      if (sessaoVenceu(e)) return trataErro(e);
      msg('Não foi possível salvar. Nada mudou.', true);
    }
    redesenha(p);
  }
  function linha(p, r, nivel) {
    const ligada = ligados.has(p.chave + '|' + r.chave);
    const rot = h('div', { class: 't' }, h('strong', { text: r.rotulo }),
      r.descricao ? h('span', { text: r.descricao }) : null,
      r.aviso ? h('span', { class: 'etq atencao', text: '⚠ ' + r.aviso }) : null,
      !r.pronto ? h('span', { class: 'etq breve', text: 'Ainda não está no painel online: fica pronto quando a tela chegar' }) : null);
    const campo = h('input', { type: 'checkbox', class: 'liga', role: 'switch', 'aria-label': r.rotulo + ' para ' + p.nome, checked: ligada ? true : null });
    campo.addEventListener('change', () => { campo.disabled = true; aplicar(p, [r], campo.checked, r.rotulo); });
    return h('div', { class: 'nx-chave' + (nivel ? ' filha' : '') }, rot, h('span', { class: 'alvo' }, campo));
  }
  function desenhaPerfil(p) {
    const todos = livres;
    const nLig = todos.filter((r) => ligados.has(p.chave + '|' + r.chave)).length;
    const grupos = GRUPOS.map(([g, nomeG]) => {
      const ts = telasDe(g); if (!ts.length) return null;
      return h('div', { class: 'nx-chaves' }, h('h3', { text: nomeG }),
        ts.map((t) => {
          const fs = funcoesDe(t), tudo = [t, ...fs], nT = tudo.filter((r) => ligados.has(p.chave + '|' + r.chave)).length, k = p.chave + '|' + t.chave;
          const corpo = h('div', { class: 'nx-aba' }, linha(p, t, 0), fs.length ? h('details', { class: 'nx-funcoes', open: abertas.has(k) ? true : null, ontoggle: (ev) => { if (ev.target.open) abertas.add(k); else abertas.delete(k); } },
            h('summary', { text: 'O que a pessoa pode fazer nesta aba (' + fs.filter((f) => ligados.has(p.chave + '|' + f.chave)).length + ' de ' + fs.length + ')' }),
            fs.map((f) => linha(p, f, 1)),
            h('div', { class: 'acoes-mini' },
              h('button', { type: 'button', class: 'claro mini', text: 'Marcar tudo desta aba', onclick: () => aplicar(p, tudo, true, t.rotulo + ' e as funções dela') }),
              h('button', { type: 'button', class: 'claro mini', text: 'Tirar tudo desta aba', onclick: () => aplicar(p, tudo, false, t.rotulo + ' e as funções dela') }))) : null);
          return corpo;
        }));
    });
    const avulsas = soltas.length ? h('div', { class: 'nx-chaves' }, h('h3', { text: 'Outras funções' }), soltas.map((f) => linha(p, f, 0))) : null;
    return h('section', { class: 'nx-card', 'data-perfil': p.chave },
      h('div', { class: 'nx-perfil-topo' },
        h('div', {}, h('h2', { text: 'Perfil: ' + p.nome }), p.descricao ? h('p', { class: 'suave', text: p.descricao }) : null,
          h('p', { class: 'contagem', text: nLig + ' de ' + todos.length + ' itens liberados' })),
        h('div', { class: 'acoes' },
          h('button', { type: 'button', text: 'Liberar tudo', onclick: () => aplicar(p, todos, true, 'tudo') }),
          h('button', { type: 'button', class: 'claro', text: 'Tirar tudo', onclick: () => { if (window.confirm('Esconder todas as abas e funções de ' + p.nome + '?')) aplicar(p, todos, false, 'tudo'); } }))),
      grupos, avulsas);
  }
  function redesenha(p) { const novo = desenhaPerfil(p); cartoes.get(p.chave).replaceWith(novo); cartoes.set(p.chave, novo); }
  perfis.forEach((p) => cartoes.set(p.chave, desenhaPerfil(p)));
  painel('acessos', cab('Acessos', 'Escolha, para cada perfil, quais abas aparecem e o que a pessoa pode fazer dentro de cada uma. A mudança vale na hora, no servidor, e não só na tela.'),
    h('div', { class: 'nx-grid um' }, [...cartoes.values()]), aviso,
    h('p', { class: 'aviso-pequeno', text: 'O administrador sempre vê tudo. As telas Acessos, Atividade e Equipe são só do administrador e não podem ser liberadas. Abas marcadas como "ainda não está no painel online" já guardam a escolha e passam a valer quando a tela chegar.' }));
}

// ---------- Administração: Equipe ----------
const VOLTA = 'https://nx1digital.com.br/painel-comercial/';
async function convidar(email, nome, perfil) {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) throw Object.assign(new Error('sessão'), { status: 401 });
  const r = await fetch(SB_URL + '/functions/v1/pc-convidar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + session.access_token },
    body: JSON.stringify({ email, nome, perfil }),
  });
  let corpo = {}; try { corpo = await r.json(); } catch (_) { /* sem corpo */ }
  if (r.status === 401) throw Object.assign(new Error('sessão'), { status: 401 });
  if (!r.ok) throw Object.assign(new Error(corpo.erro || 'falha'), { codigo: corpo.erro || 'falha' });
}
const MSG_CONVITE = {
  email_invalido: 'Esse e-mail não parece válido.', nome_invalido: 'Escreva o nome da pessoa (2 a 80 letras).',
  ja_existe: 'Já existe uma conta com esse e-mail. Use "Enviar link de nova senha" na lista abaixo.',
  limite_de_envio: 'O envio de e-mails atingiu o limite por agora. Tente de novo daqui a alguns minutos.',
  sem_acesso: 'Só o administrador convida pessoas.',
};

async function telaEquipe() {
  carregandoNoPainel('equipe');
  let gente, acessos;
  try { [gente, acessos] = await Promise.all([rpc('pc_admin_equipe'), rpc('pc_admin_acessos')]); } catch (e) { return trataErro(e, telaEquipe); }
  const aviso = h('p', { class: 'ok', role: 'status' });
  const msg = (txt, ruim) => { aviso.className = ruim ? 'erro' : 'ok'; aviso.textContent = txt; };

  const fEmail = h('input', { type: 'email', required: true, autocomplete: 'off', maxlength: '120', placeholder: 'ana@exemplo.com' });
  const fNome = h('input', { type: 'text', required: true, autocomplete: 'off', maxlength: '80', placeholder: 'Nome da pessoa' });
  const fPerfil = h('select', { 'aria-label': 'Perfil' }, (acessos.perfis || []).filter((x) => x.chave !== 'admin')
    .map((x) => h('option', { value: x.chave, text: x.nome, selected: x.chave === 'comercial' ? true : null })));
  const enviar = h('button', { type: 'submit', text: 'Enviar convite' });
  const novo = h('form', { class: 'nx-card nx-novo', novalidate: true },
    h('h2', { text: 'Novo acesso' }),
    h('p', { class: 'suave', text: 'A pessoa recebe um e-mail, cria a própria senha e aceita o termo antes de ver qualquer dado. Você nunca vê a senha.' }),
    h('div', { class: 'nx-campos' }, h('label', {}, 'Nome', fNome), h('label', {}, 'E-mail', fEmail), h('label', {}, 'Perfil', fPerfil), enviar));
  novo.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    enviar.disabled = true; msg('Enviando o convite…');
    try {
      await convidar(fEmail.value, fNome.value, fPerfil.value);
      msg('Convite enviado para ' + fEmail.value.trim().toLowerCase() + '.');
      return telaEquipeComAviso('Convite enviado para ' + fEmail.value.trim().toLowerCase() + '.');
    } catch (e) {
      if (sessaoVenceu(e)) return trataErro(e);
      msg(MSG_CONVITE[e.codigo] || 'Não foi possível enviar o convite agora. Nada foi criado.', true);
      enviar.disabled = false;
    }
  });

  const cartoes = (gente || []).map((p) => {
    const eu = p.user_id === EST.user_id;
    const selPerfil = h('select', { 'aria-label': 'Perfil de ' + p.nome, disabled: eu ? true : null },
      (acessos.perfis || []).map((x) => h('option', { value: x.chave, text: x.nome, selected: x.chave === p.perfil ? true : null })));
    const ativo = chave(p.ativo ? 'Acesso ligado' : 'Acesso desligado', null, p.ativo, null, eu);
    const campo = ativo.querySelector('input');
    const gravar = async () => {
      campo.disabled = true; selPerfil.disabled = true; msg('');
      try {
        await rpc('pc_admin_usuario', { p_user: p.user_id, p_ativo: campo.checked, p_perfil: selPerfil.value });
        msg('Salvo para ' + p.nome + '.');
        ativo.querySelector('strong').textContent = campo.checked ? 'Acesso ligado' : 'Acesso desligado';
      } catch (e) {
        if (sessaoVenceu(e)) return trataErro(e);
        msg('Não foi possível salvar. Nada mudou.', true); return telaEquipe();
      }
      campo.disabled = false; selPerfil.disabled = false;
    };
    campo.addEventListener('change', gravar);
    selPerfil.addEventListener('change', gravar);
    const redef = h('button', { type: 'button', class: 'claro', text: 'Enviar link de nova senha' });
    redef.addEventListener('click', async () => {
      redef.disabled = true; msg('Enviando…');
      const { error } = await sb.auth.resetPasswordForEmail(p.email, { redirectTo: VOLTA });
      if (error) msg('Não foi possível enviar agora. Tente de novo em alguns minutos.', true);
      else msg('Link para criar nova senha enviado para ' + p.email + '. A senha antiga vale até a pessoa trocar.');
      redef.disabled = false;
    });
    return h('div', { class: 'nx-pessoa' },
      h('div', { class: 'cab' }, h('strong', { text: p.nome + (eu ? ' (você)' : '') }),
        h('span', { class: p.ativo ? 'selo bom' : 'selo ruim', text: p.ativo ? 'Ativa' : 'Desligada' })),
      h('div', { class: 'meta' }, h('span', { text: p.email }), h('span', { text: p.leads + ' contato(s) liberado(s)' }),
        h('span', { text: p.aceite_versao ? 'Termo v' + p.aceite_versao + ' aceito em ' + dataHora(p.aceite_em) : 'Termo ainda não aceito' })),
      h('div', { class: 'ctl' }, h('label', {}, 'Perfil', selPerfil), ativo, eu ? null : redef));
  });
  painel('equipe', cab('Equipe', 'Crie acessos, desligue, troque o perfil ou mande um link de nova senha.'), novo,
    h('section', { class: 'nx-card' }, h('h2', { text: 'Pessoas com acesso' }), cartoes.length ? cartoes : h('p', { class: 'suave', text: 'Ninguém cadastrado ainda.' })), aviso);
}
async function telaEquipeComAviso(txt) {
  await telaEquipe();
  const a = document.querySelector('[role="status"]'); if (a) { a.className = 'ok'; a.textContent = txt; }
}

// ---------- Administração: Atividade ----------
const ROT_EVT_ATIV = {
  entrou: 'Entrou no painel', viu_lista: 'Abriu a lista de contatos', abriu_contato: 'Abriu um contato',
  registrou_situacao: 'Marcou a situação', registrou_contato: 'Registrou contato', aceitou_termo: 'Aceitou o termo',
};
function aparelho(ua) {
  const u = String(ua || '');
  const so = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac OS X/.test(u) ? 'Mac' : /Linux/.test(u) ? 'Linux' : 'aparelho desconhecido';
  const nav = /Edg\//.test(u) ? 'Edge' : /Chrome\//.test(u) ? 'Chrome' : /Firefox\//.test(u) ? 'Firefox' : /Safari\//.test(u) ? 'Safari' : '';
  return nav ? so + ' · ' + nav : so;
}
function graficoDias(linhas) {
  const ns = 'http://www.w3.org/2000/svg';
  const W = 640, Hh = 200, mb = 26, mt = 14;
  const max = Math.max(1, ...linhas.map((l) => Math.max(Number(l.acessos), Number(l.acoes))));
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Hh); svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Acessos e ações por dia, últimos ' + linhas.length + ' dias');
  const bw = W / linhas.length;
  const barra = (i, off, v, cor, tit) => {
    const alt = (Hh - mb - mt) * (v / max);
    const r = document.createElementNS(ns, 'rect');
    r.setAttribute('x', String(i * bw + bw * (0.1 + off))); r.setAttribute('width', String(bw * 0.38));
    r.setAttribute('y', String(Hh - mb - Math.max(alt, v ? 3 : 1))); r.setAttribute('height', String(Math.max(alt, v ? 3 : 1)));
    r.setAttribute('rx', '2'); r.setAttribute('fill', v ? cor : '#E1E7F0');
    const t = document.createElementNS(ns, 'title'); t.textContent = tit; r.append(t); svg.append(r);
  };
  linhas.forEach((l, i) => {
    barra(i, 0, Number(l.acessos), '#2BB3A3', dm(l.dia) + ': ' + l.acessos + ' acesso(s)');
    barra(i, 0.4, Number(l.acoes), '#162947', dm(l.dia) + ': ' + l.acoes + ' ação(ões)');
    if (i % 5 === 0 || i === linhas.length - 1) {
      const x = document.createElementNS(ns, 'text'); x.setAttribute('x', String(i * bw + bw / 2)); x.setAttribute('y', String(Hh - 8));
      x.setAttribute('text-anchor', 'middle'); x.setAttribute('font-size', '10.5'); x.setAttribute('fill', '#68758C'); x.textContent = dm(l.dia); svg.append(x);
    }
  });
  return h('div', { class: 'nx-chart' }, svg);
}

async function telaAtividade(dias) {
  carregandoNoPainel('atividade');
  const d = dias || 30;
  let r;
  try { r = await rpc('pc_admin_atividade', { p_dias: d }); } catch (e) { return trataErro(e, () => telaAtividade(d)); }
  const soma = (c) => (r.por_dia || []).reduce((t, x) => t + Number(x[c]), 0);
  const sel = h('select', { 'aria-label': 'Período' }, [7, 30, 90].map((n) => h('option', { value: String(n), text: 'Últimos ' + n + ' dias', selected: n === d ? true : null })));
  sel.addEventListener('change', () => telaAtividade(Number(sel.value)));
  const total = Math.max(1, ...(r.por_evento || []).map((x) => Number(x.n)));
  const evs = (r.por_evento || []).map((x) => {
    const b = h('i'); b.style.width = Math.max(3, Number(x.n) / total * 100) + '%';
    return h('div', { class: 'nx-hbar' }, h('span', { text: ROT_EVT_ATIV[x.evento] || x.evento }), h('div', { class: 'nx-prog' }, b), h('strong', { text: String(x.n) }));
  });
  const pessoas = (r.por_pessoa || []).map((p) => h('tr', {},
    h('td', { text: p.nome + (p.ativo ? '' : ' (desligada)') }), h('td', { text: p.ultimo_acesso ? dataHora(p.ultimo_acesso) : 'nunca entrou' }),
    h('td', { text: p.ultimo_ip || '—' }), h('td', { class: 'n', text: String(p.acessos) }),
    h('td', { class: 'n', text: String(p.contatos_abertos) }), h('td', { class: 'n', text: String(p.registros) })));
  const lin = (r.recentes || []).map((x) => h('tr', {},
    h('td', { text: dataHora(x.quando) }), h('td', { text: x.nome }),
    h('td', { text: (ROT_EVT_ATIV[x.evento] || x.evento) + (x.detalhe ? ' · ' + x.detalhe : '') }),
    h('td', { text: x.ip || '—' }), h('td', { text: aparelho(x.aparelho) })));
  const tabela = (cab2, linhas, vazio) => linhas.length
    ? h('div', { class: 'nx-rolagem' }, h('table', { class: 'nx-tab' }, h('thead', {}, h('tr', {}, cab2.map((c) => h('th', { text: c })))), h('tbody', {}, linhas)))
    : h('p', { class: 'suave', text: vazio });
  painel('atividade',
    h('header', {}, h('label', { class: 'nx-periodo' }, 'Período', sel), h('h1', { class: 'nx-h1', text: 'Atividade' }),
      h('p', { class: 'nx-sub', text: 'Quem entrou, quando e o que fez no painel. O endereço de rede é o que o servidor viu; pode mudar de uma conexão para outra.' })),
    h('div', { class: 'nx-kpis' },
      h('div', { class: 'nx-kpi' }, h('span', { class: 'rot', text: 'Acessos' }), h('span', { class: 'num', text: String(soma('acessos')) })),
      h('div', { class: 'nx-kpi' }, h('span', { class: 'rot', text: 'Registros feitos' }), h('span', { class: 'num', text: String(soma('acoes')) })),
      h('div', { class: 'nx-kpi' }, h('span', { class: 'rot', text: 'Pessoas ativas no período' }), h('span', { class: 'num', text: String(new Set((r.recentes || []).map((x) => x.nome)).size) }))),
    h('section', { class: 'nx-card' }, h('h2', { text: 'Por dia' }),
      h('p', { class: 'aviso-pequeno', text: 'Verde: acessos. Azul-escuro: registros (situação ou contato).' }), graficoDias(r.por_dia || [])),
    h('div', { class: 'nx-grid' },
      h('section', { class: 'nx-card' }, h('h2', { text: 'O que mais acontece' }), evs.length ? evs : h('p', { class: 'suave', text: 'Sem atividade no período.' })),
      h('section', { class: 'nx-card' }, h('h2', { text: 'Por pessoa' }), tabela(['Pessoa', 'Último acesso', 'Último IP', 'Acessos', 'Contatos abertos', 'Registros'], pessoas, 'Ninguém cadastrado.'))),
    h('section', { class: 'nx-card' }, h('h2', { text: 'Últimos 60 eventos' }), tabela(['Quando', 'Pessoa', 'O que fez', 'IP', 'Aparelho'], lin, 'Nada registrado ainda.')));
}

async function telaSocial() {
  carregandoNoPainel('social');
  let f, r;
  try { ({ f, r } = await fotos(['social'])); } catch (e) { return trataErro(e, telaSocial); }
  if (!f.social) return semFoto('social', ['social']);
  const d = f.social;
  const etapas = ['Na fila', 'Abordado, sem resposta', 'Em conversa', 'Convite enviado', 'Saiu da fila', 'Pulado'];
  const por = (pub, et) => d.etapas.filter((x) => x.publico === pub && x.etapa === et).reduce((s, x) => s + Number(x.n), 0);
  const pubs = [...new Set(d.etapas.map((x) => x.publico))];
  const maxE = Math.max(1, ...etapas.map((et) => pubs.reduce((s, p) => s + por(p, et), 0)));
  const linhas = etapas.map((et) => {
    const total = pubs.reduce((s, p) => s + por(p, et), 0);
    const bi = h('i'); bi.style.width = Math.max(2, total / maxE * 100) + '%'; bi.style.background = '#2BB3A3';
    return h('div', { class: 'nx-hbar' }, h('span', { text: et }), h('div', { class: 'nx-prog' }, bi),
      h('strong', { text: String(total) }), h('small', { text: pubs.map((p) => p + ': ' + por(p, et)).join(' · ') }));
  });
  const maxS = Math.max(1, ...d.semanal.map((x) => x.nossa + x.lead));
  const colunas = d.semanal.map((x) => {
    const a = h('i'); a.style.height = (x.nossa / maxS * 100) + '%'; a.style.background = '#162947';
    const b = h('i'); b.style.height = (x.lead / maxS * 100) + '%'; b.style.background = '#2BB3A3';
    const [, m, dd] = x.semana.split('-');
    return h('div', { class: 'nx-fcol', title: 'Semana de ' + dd + '/' + m + ': ' + x.nossa + ' nossas, ' + x.lead + ' do lead' },
      h('span', { text: dd + '/' + m }), h('strong', { text: String(x.nossa + x.lead) }), h('div', { class: 'h' }, b, a));
  });
  painel('social',
    h('header', {}, h('h1', { class: 'nx-h1', text: 'Social Selling' }),
      h('p', { class: 'nx-sub', text: 'Resumo da prospecção pelo Instagram. Só totais: nomes, perfis e conversas ficam no funil oficial.' }),
      h('p', { class: 'nx-asof', text: 'Fotografia de ' + dataFoto(r, 'social') + '.' })),
    h('section', { class: 'nx-card' }, h('h2', { text: 'Situação' }), h('p', { text: d.estado })),
    h('div', { class: 'nx-kpis' },
      h('div', { class: 'nx-kpi' }, h('span', { class: 'rot', text: 'Contas na lista' }), h('span', { class: 'num', text: String(d.total) })),
      h('div', { class: 'nx-kpi' }, h('span', { class: 'rot', text: 'Responderam' }), h('span', { class: 'num', text: String(d.respondeu) })),
      h('div', { class: 'nx-kpi' }, h('span', { class: 'rot', text: 'Convites enviados' }), h('span', { class: 'num', text: String(d.convidado) })),
      h('div', { class: 'nx-kpi' }, h('span', { class: 'rot', text: 'Reuniões feitas' }), h('span', { class: 'num', text: String(d.reuniao_feita) }))),
    h('section', { class: 'nx-card' }, h('h2', { text: 'Contas por etapa' }), linhas),
    h('section', { class: 'nx-card' }, h('h2', { text: 'Mensagens por semana' }),
      h('p', { class: 'aviso-pequeno', text: 'Azul-escuro: nossas. Verde-água: do lead. Semanas sem mensagem não aparecem.' }), h('div', { class: 'nx-funil nx-semanal' }, colunas)));
}

// ---------- Site (Google, visitas, Pixel) ----------
function graficoDuplo(linhas, rotA, rotB, corA, corB, aria) {
  const ns = 'http://www.w3.org/2000/svg';
  const W = 640, Hh = 190, mb = 26, mt = 12;
  const max = Math.max(1, ...linhas.map((l) => Math.max(l.a, l.b)));
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Hh); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', aria);
  const bw = W / linhas.length;
  const barra = (i, off, v, cor, tit) => {
    const alt = (Hh - mb - mt) * (v / max); const al = Math.max(alt, v ? 3 : 1);
    const r = document.createElementNS(ns, 'rect');
    r.setAttribute('x', String(i * bw + bw * (0.08 + off))); r.setAttribute('width', String(bw * 0.4));
    r.setAttribute('y', String(Hh - mb - al)); r.setAttribute('height', String(al)); r.setAttribute('rx', '2'); r.setAttribute('fill', v ? cor : '#E1E7F0');
    const t = document.createElementNS(ns, 'title'); t.textContent = tit; r.append(t); svg.append(r);
  };
  linhas.forEach((l, i) => {
    barra(i, 0, l.a, corA, dm(l.dia) + ': ' + l.a + ' ' + rotA);
    barra(i, 0.42, l.b, corB, dm(l.dia) + ': ' + l.b + ' ' + rotB);
    if (i % 7 === 0 || i === linhas.length - 1) {
      const x = document.createElementNS(ns, 'text'); x.setAttribute('x', String(i * bw + bw / 2)); x.setAttribute('y', String(Hh - 8));
      x.setAttribute('text-anchor', 'middle'); x.setAttribute('font-size', '10.5'); x.setAttribute('fill', '#68758C'); x.textContent = dm(l.dia); svg.append(x);
    }
  });
  return h('div', { class: 'nx-chart' }, svg);
}
function tabelaSimples(cols, linhas) {
  return h('div', { class: 'nx-rolagem' }, h('table', { class: 'nx-tab' },
    h('thead', {}, h('tr', {}, cols.map((c, i) => h('th', { class: i ? 'n' : '', text: c })))),
    h('tbody', {}, linhas.map((l) => h('tr', {}, l.map((v, i) => h('td', { class: i ? 'n' : '', text: String(v) })))))));
}
function kpiSimples(rot, num, nota) {
  return h('div', { class: 'nx-kpi' }, h('span', { class: 'rot', text: rot }), h('span', { class: 'num', text: num }), nota ? h('span', { class: 'nota', text: nota }) : null);
}
function grupoOrigem(canal, origem) {
  const o = String(origem || '').toLowerCase();
  if (o === '(direct)') return 'Direto';
  if (o === 'google') return 'Google';
  if (o.indexOf('facebook') >= 0) return 'Facebook';
  if (o === 'ig' || o.indexOf('instagram') >= 0) return 'Instagram';
  if (o === 'bio') return 'Link da bio';
  if (o.indexOf('whatsapp') >= 0 || o === 'wa') return 'WhatsApp';
  return 'Outros';
}
async function telaSite() {
  carregandoNoPainel('site');
  let f, r;
  try { ({ f, r } = await fotos(['site'])); } catch (e) { return trataErro(e, telaSite); }
  if (!f.site) return semFoto('site', ['site']);
  const g = f.site.google, px = f.site.pixel, ga = f.site.ga;
  const n0 = (v) => String(Math.round(Number(v)));
  const n1 = (v) => Number(v).toFixed(1).replace('.', ',');
  const pc = (v) => (Number(v) * 100).toFixed(1).replace('.', ',') + '%';
  const soma = (arr, c) => arr.reduce((t, x) => t + Number(x[c]), 0);

  // Google
  const dia = g.diario;
  const cl = soma(dia, 'clicks'), im = soma(dia, 'impressions');
  const posMedia = im ? dia.reduce((t, x) => t + Number(x.position) * Number(x.impressions), 0) / im : 0;
  const ult7 = dia.slice(-7), ant7 = dia.slice(-14, -7);
  const v7 = (c) => soma(ult7, c), a7 = (c) => soma(ant7, c);
  const delta = (c) => { const d = v7(c) - a7(c); return (d > 0 ? '+' : '') + d + ' contra os 7 dias antes'; };
  const periodo7 = dm(ult7[0].date) + ' a ' + dm(ult7[ult7.length - 1].date);

  // Pixel
  const ev = (arr, nome) => soma(arr.filter((x) => x.evento === nome), 'eventos');
  const dias = [...new Set(px.eventos.map((x) => x.data))].sort();
  const cel = (arr, d, nome) => soma(arr.filter((x) => x.data === d && x.evento === nome), 'eventos');
  const linhasPx = dias.map((d) => [dm(d),
    cel(px.eventos, d, 'PageView') + ' (' + cel(px.servidor, d, 'PageView') + ')',
    cel(px.eventos, d, 'Contact') + ' (' + cel(px.servidor, d, 'Contact') + ')',
    cel(px.eventos, d, 'Lead') + ' (' + cel(px.servidor, d, 'Lead') + ')']);

  // Visitas (GA4)
  const org = ga.origens;
  const vis = soma(org, 'sessoes'), eng = soma(org, 'engajadas');
  const gr = {}; org.forEach((x) => { const k = grupoOrigem(x.canal, x.origem); gr[k] = (gr[k] || 0) + Number(x.sessoes); });
  const grupos = Object.keys(gr).sort((a, b) => gr[b] - gr[a]);
  const maxG = Math.max(1, ...grupos.map((k) => gr[k]));
  const barrasOrigem = grupos.map((k) => {
    const bi = h('i'); bi.style.width = Math.max(2, gr[k] / maxG * 100) + '%'; bi.style.background = k === 'Google' ? '#2BB3A3' : '#162947';
    return h('div', { class: 'nx-hbar' }, h('span', { text: k }), h('div', { class: 'nx-prog' }, bi), h('strong', { text: String(gr[k]) }), h('small', { text: pc(gr[k] / vis) }));
  });
  const porDia = {}; org.forEach((x) => { const p = porDia[x.data] || (porDia[x.data] = { dia: x.data, a: 0, b: 0 }); p.a += Number(x.sessoes); p.b += Number(x.engajadas); });
  const serieVis = Object.values(porDia).sort((a, b) => (a.dia < b.dia ? -1 : 1));
  const foraGoogle = vis ? (vis - (gr.Google || 0)) / vis : 0;
  const semAdequado = (t) => String(t).replace('State of ', '');
  const cidadesTab = ga.cidades.slice(0, 12).map((c) => [c.cidade + ' (' + semAdequado(c.estado) + ')', c.sessoes, c.usuarios]);

  const takeaway = h('p', { class: 'nx-sub' }, 'Nos últimos 90 dias o Google mostrou o site ', h('b', { text: n0(im) }), ' vezes e levou ', h('b', { text: n0(cl) }),
    ' cliques. As visitas medidas pelo GA4 somam ', h('b', { text: n0(vis) }), ', e só ', h('b', { text: pc(1 - foraGoogle) }), ' vêm do Google.');

  painel('site',
    h('header', {}, h('h1', { class: 'nx-h1', text: 'Site' }), takeaway,
      h('p', { class: 'nx-asof', text: 'Fotografia de ' + dataFoto(r, 'site') + '. O Google atrasa 2 a 3 dias; o GA4 mede desde 20/11/2026; o Pixel, só os últimos 7 dias. Só totais, sem dado de pessoa.' })),

    h('h2', { class: 'nx-sec', text: 'Google (buscas), 90 dias' }),
    h('div', { class: 'nx-kpis' },
      kpiSimples('Aparições', n0(im), 'Últimos 7 dias com dado (' + periodo7 + '): ' + v7('impressions') + ' · ' + delta('impressions')),
      kpiSimples('Cliques', n0(cl), 'Últimos 7: ' + v7('clicks') + ' · ' + delta('clicks')),
      kpiSimples('Taxa de clique', im ? pc(cl / im) : '0%', 'Cliques divididos por aparições'),
      kpiSimples('Posição média', n1(posMedia), 'Média ponderada. Até 10 é a 1ª página.')),
    h('section', { class: 'nx-card' }, h('h2', { text: 'Aparições e cliques por dia' }),
      h('p', { class: 'aviso-pequeno', text: 'Azul-escuro: aparições. Verde-água: cliques.' }),
      graficoDuplo(dia.map((x) => ({ dia: x.date, a: Number(x.impressions), b: Number(x.clicks) })), 'aparição(ões)', 'clique(s)', '#162947', '#2BB3A3', 'Aparições e cliques por dia no Google, últimos 90 dias')),
    h('section', { class: 'nx-card' }, h('h2', { text: 'O que as pessoas buscam' }),
      h('p', { class: 'aviso-pequeno', text: 'Quase tudo é busca pela marca (“nx”). Busca por serviço aparece, mas na posição 70 a 85.' }),
      tabelaSimples(['Busca', 'Cliques', 'Aparições', 'Posição'], g.consultas.map((x) => [x.query, x.clicks, x.impressions, n1(x.position)]))),
    h('section', { class: 'nx-card' }, h('h2', { text: 'Páginas que aparecem' }),
      tabelaSimples(['Página', 'Cliques', 'Aparições', 'Posição'], g.paginas.map((x) => [x.page.replace('https://nx1digital.com.br', '') || '/', x.clicks, x.impressions, n1(x.position)]))),
    h('section', { class: 'nx-card' }, h('h2', { text: 'Aparelho' }),
      tabelaSimples(['Aparelho', 'Cliques', 'Aparições', 'Posição'], g.dispositivos.map((x) => [x.device === 'MOBILE' ? 'Celular' : (x.device === 'DESKTOP' ? 'Computador' : x.device), x.clicks, x.impressions, n1(x.position)]))),

    h('h2', { class: 'nx-sec', text: 'Visitas (GA4), desde 20/11/2026' }),
    h('div', { class: 'nx-kpis' },
      kpiSimples('Visitas', n0(vis), 'Sessões medidas'),
      kpiSimples('Visitas que engajaram', pc(vis ? eng / vis : 0), 'Ficaram tempo ou viram mais de uma página'),
      kpiSimples('Fora do Google', pc(foraGoogle), 'Direto, redes sociais, link da bio e outros'),
      kpiSimples('Fora do Brasil', n0(ga.fora_brasil_sessoes), 'Sessões; muita é robô ou servidor de rede social')),
    h('div', { class: 'nx-grid' },
      h('section', { class: 'nx-card' }, h('h2', { text: 'De onde vêm' }), barrasOrigem),
      h('section', { class: 'nx-card' }, h('h2', { text: 'Visitas por dia' }),
        h('p', { class: 'aviso-pequeno', text: 'Azul-escuro: visitas. Verde-água: as que engajaram.' }),
        graficoDuplo(serieVis, 'visita(s)', 'engajada(s)', '#162947', '#2BB3A3', 'Visitas por dia no site'))),
    h('section', { class: 'nx-card' }, h('h2', { text: 'Cidades no Brasil (12 maiores)' }),
      h('p', { class: 'aviso-pequeno', text: 'Podem entrar acessos da própria equipe.' }),
      tabelaSimples(['Cidade', 'Visitas', 'Pessoas'], cidadesTab)),
    h('section', { class: 'nx-card' }, h('h2', { text: 'Por onde entram' }),
      tabelaSimples(['Página', 'Visitas', 'Pessoas', 'Engajaram'], ga.entradas.slice(0, 12).map((x) => [x.pagina, x.sessoes, x.usuarios, x.engajadas]))),

    h('h2', { class: 'nx-sec', text: 'Pixel da Meta, 7 dias' }),
    h('div', { class: 'nx-kpis' },
      kpiSimples('Páginas vistas', n0(ev(px.eventos, 'PageView')), n0(ev(px.servidor, 'PageView')) + ' chegaram também pelo servidor'),
      kpiSimples('Cliques em contato', n0(ev(px.eventos, 'Contact')), n0(ev(px.servidor, 'Contact')) + ' pelo servidor'),
      kpiSimples('Leads', n0(ev(px.eventos, 'Lead')), n0(ev(px.servidor, 'Lead')) + ' pelo servidor')),
    h('section', { class: 'nx-card' }, h('h2', { text: 'Eventos por dia' }),
      h('p', { class: 'aviso-pequeno', text: 'Cada célula traz o total e, entre parênteses, quantos vieram pelo servidor. Dias sem evento não aparecem. Pode haver teste da própria equipe.' }),
      tabelaSimples(['Dia', 'Página vista', 'Contato', 'Lead'], linhasPx)));
}

// ---------- Leads do site (pedidos de raio-x, perfil, momento) ----------
async function telaLeads() {
  carregandoNoPainel('leads');
  let f, r;
  try { ({ f, r } = await fotos(['leads'])); } catch (e) { return trataErro(e, telaLeads); }
  if (!f.leads) return semFoto('leads', ['leads']);
  const d = f.leads, p = d.pedidos;
  const n = (v) => String(Number(v));
  const barras = (itens, cor) => {
    const max = Math.max(1, ...itens.map((x) => x.n));
    return itens.map((x) => {
      const bi = h('i'); bi.style.width = Math.max(x.n ? 2 : 0, x.n / max * 100) + '%'; bi.style.background = cor(x);
      return h('div', { class: 'nx-hbar' }, h('span', { text: x.rot }), h('div', { class: 'nx-prog' }, bi), h('strong', { text: String(x.n) }), h('small', { text: x.nota || '' }));
    });
  };
  const rotRaiox = { recebido: 'Pedido recebido · na fila da rotina', producao: 'Em produção · coleta e revisão', pronto: 'Pronto · esperando a sua aprovação', entregue: 'Entregue · enviado ao cliente', parado: 'Parado · precisa de você' };
  const corPerfil = { Ideal: '#1F9D73', 'Intermediário': '#E39B22', 'A evitar': '#E0525C', 'Sem dados': '#8A94A8' };
  const notaPerfil = { Ideal: 'nota 70 ou mais · buscar ativamente', 'Intermediário': '45 a 69 · caso a caso', 'A evitar': 'abaixo de 45 · não priorizar', 'Sem dados': 'sem ramo, faturamento nem urgência' };
  const corMomento = { Frio: '#4C7BD9', Morno: '#E39B22', Quente: '#E0525C', Cliente: '#2BB3A3', Perdido: '#8A94A8' };
  const ultimo = p.ultimo ? p.ultimo.split('-').reverse().slice(0, 2).join('/') : null;
  const resumo = p.total
    ? 'Chegaram ' + p.total + (p.total === 1 ? ' pedido' : ' pedidos') + ' de raio-x pelo site' + (ultimo ? ', o mais recente em ' + ultimo : '') + '. Respondidos: ' + p.respondidos + '. Sem resposta: ' + p.nao_respondidos + '.'
    : 'Ainda não chegou pedido de cliente pelo formulário do site.';
  painel('leads',
    h('header', {}, h('h1', { class: 'nx-h1', text: 'Leads do site' }),
      h('p', { class: 'nx-sub', text: resumo }),
      h('p', { class: 'nx-asof', text: 'Fotografia de ' + dataFoto(r, 'leads') + '. Só totais: nome, empresa, telefone e e-mail ficam na planilha do formulário e na plataforma. Testes ficam de fora.' })),
    h('div', { class: 'nx-kpis' },
      kpiSimples('Pedidos de raio-x', n(p.total), p.testes ? '+ ' + p.testes + (p.testes === 1 ? ' teste fora da conta' : ' testes fora da conta') : 'sem testes'),
      kpiSimples('Não respondidos', n(p.nao_respondidos), 'ainda sem o raio-x'),
      kpiSimples('Respondidos', n(p.respondidos), 'raio-x entregue'),
      kpiSimples('Parados ou atrasados', n(p.parados + p.atrasados), 'atraso = passou de 12 h na hora da fotografia')),
    h('section', { class: 'nx-card' }, h('h2', { text: 'Caminho do raio-x' }),
      barras(d.etapas_raiox.map((x) => ({ rot: rotRaiox[x.etapa] || x.etapa, n: x.n })), (x) => (x.rot.indexOf('Parado') === 0 ? '#E0525C' : '#2BB3A3'))),
    h('section', { class: 'nx-card' }, h('h2', { text: 'Perfil do cliente (ideal)' }),
      h('p', { class: 'aviso-pequeno', text: 'O quanto a empresa se parece com o cliente que a NX1 busca, pelo que respondeu no formulário. Régua de 0 a 100: ideal 70 ou mais, intermediário 45 a 69, a evitar abaixo de 45.' }),
      barras(d.perfil.map((x) => ({ rot: x.perfil, n: x.n, nota: notaPerfil[x.perfil] })), (x) => corPerfil[x.rot])),
    h('section', { class: 'nx-card' }, h('h2', { text: 'Momento do contato (Kanban)' }),
      h('p', { class: 'aviso-pequeno', text: 'Etapa de cada contato no quadro da plataforma. Frio: ainda sem conversa. Morno: em conversa. Quente: reunião ou proposta.' }),
      barras(d.kanban.map((x) => ({ rot: x.etapa === x.momento ? x.etapa : x.etapa + ' · ' + x.momento, n: x.n, momento: x.momento })), (x) => corMomento[x.momento])),
    h('section', { class: 'nx-card' }, h('h2', { text: 'De onde vieram' }),
      h('p', { class: 'aviso-pequeno', text: 'Pela etiqueta do link ou pela página em que a pessoa entrou.' }),
      d.origem.length ? barras(d.origem.map((x) => ({ rot: x.origem, n: x.n })), () => '#2BB3A3') : h('p', { text: 'Ainda sem formulários para separar por origem.' })),
    h('section', { class: 'nx-card' }, h('h2', { text: 'Perguntas do formulário' }),
      d.perguntas.base
        ? [h('p', { class: 'aviso-pequeno', text: 'Quantos pedidos responderam cada pergunta, entre ' + d.perguntas.base + '. O formulário da página inicial não faz todas.' }),
          tabelaSimples(['Pergunta', 'Respostas'], d.perguntas.campos.map((x) => [x.rotulo, x.n + ' de ' + d.perguntas.base]))]
        : h('p', { text: 'Aparece quando chegar o primeiro pedido de cliente.' })));
}

// ---------- Partida ----------
let limpou = false;
function primeiraTela() {
  const t = TELAS.find((x) => pode(x.chave));
  if (t) return t.abrir();
  painel(null, cab('Sem telas liberadas', 'Seu acesso está ativo, mas nenhuma tela foi liberada para o seu perfil ainda. Fale com o Alexandre.'));
}
async function iniciar() {
  const { data: { session } } = await sb.auth.getSession();
  if (!limpou) { limpou = true; if (HASH) history.replaceState(null, '', location.pathname + location.search); }
  if (!session) { EST = null; return telaLogin(); }
  if (PRECISA_SENHA) return telaSenha();
  let est;
  try { est = await rpc('pc_estado'); } catch (e) { return trataErro(e, iniciar); }
  if (!est || !est.ativo) { EST = null; return telaSemAcesso(); }
  est.user_id = session.user && session.user.id;
  EST = est;
  if (!est.liberado) return telaTermo();
  return primeiraTela();
}

// Duas abas no mesmo navegador dividem a mesma sessão: se outra aba entrar com outra conta,
// esta aba passa a falar como a conta nova. Quando isso acontece, recomeça com a conta certa.
sb.auth.onAuthStateChange((evento, sessao) => {
  if (evento === 'SIGNED_OUT') { EST = null; telaLogin(); return; }
  if (sessao && sessao.user && EST && EST.user_id && sessao.user.id !== EST.user_id) { EST = null; setTimeout(iniciar, 0); }
});
iniciar();
