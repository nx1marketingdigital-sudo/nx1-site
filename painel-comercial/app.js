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
const GRUPOS = [['comercial', 'Comercial']];
const TELAS = [
  { chave: 'resumo', grupo: 'comercial', rotulo: 'Resumo comercial', abrir: () => telaResumo() },
  { chave: 'contatos', grupo: 'comercial', rotulo: 'Em conversa', abrir: () => telaLista() },
  { chave: 'social', grupo: 'comercial', rotulo: 'Social Selling', abrir: () => telaSocial() },
  { chave: 'leads', grupo: 'comercial', rotulo: 'Leads do site', abrir: () => telaLeads() },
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
  painel(ativa, cab({ resumo: 'Resumo comercial', contatos: 'Em conversa', social: 'Social Selling', leads: 'Leads do site' }[ativa], null),
    h('section', { class: 'nx-card' }, h('p', { text: 'Ainda não há fotografia de: ' + nomes.join(', ') + '. A rotina que gera os números precisa rodar.' })));
}
function kpiSimples(rot, num, nota) {
  return h('div', { class: 'nx-kpi' }, h('span', { class: 'rot', text: rot }), h('span', { class: 'num', text: num }), nota ? h('span', { class: 'nota', text: nota }) : null);
}
function tabelaSimples(cols, linhas) {
  return h('div', { class: 'nx-rolagem' }, h('table', { class: 'nx-tab' },
    h('thead', {}, h('tr', {}, cols.map((c, i) => h('th', { class: i ? 'n' : '', text: c })))),
    h('tbody', {}, linhas.map((l) => h('tr', {}, l.map((v, i) => h('td', { class: i ? 'n' : '', text: String(v) })))))));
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

// Social Selling no site: cada pessoa vê só os leads entregues a ela ou que ela conquistou (o servidor filtra em pc_social).
// Mesmas quatro visões do painel Operação NX1: Hoje, Conversas, Leads, Resultados. Só leitura.
let SOC = { visao: 'hoje', busca: '', etapa: '' };
async function telaSocial(codigo) {
  carregandoNoPainel('social');
  let d;
  try { d = await rpc('pc_social'); } catch (e) { return trataErro(e, () => telaSocial(codigo)); }
  const leads = (d && d.leads) || [], msgs = (d && d.msgs) || [];
  const dm = (iso) => { const [a, m, dd] = String(iso || '').slice(0, 10).split('-'); return dd ? dd + '/' + m + '/' + a : '—'; };
  const msgsDe = (c) => msgs.filter((m) => m.codigo === c).sort((a, b) => String(a.data).localeCompare(String(b.data)) || a.ordem - b.ordem);
  const BOLA = { voce: 'Sua vez', lead: 'Esperando o lead', iris: 'Com a Íris', ninguem: 'Sem ação' };
  const selo = (t, cls) => h('span', { class: 'selo ' + (cls || ''), text: t });
  const sub = 'Os leads entregues a você ou que você conquistou. Só leitura: mexer na etapa é com o administrador.';
  if (codigo) {
    const l = leads.find((x) => x.codigo === codigo);
    if (!l) return telaSocial();
    const ms = msgsDe(codigo);
    const linhaMsg = (m) => h('li', { class: 'msg ' + (m.quem === 'Lead' ? 'lead' : 'nx1') },
      h('span', { class: 'linha' }, h('strong', { text: m.quem === 'Lead' ? 'Lead' : 'NX1' }), h('span', { text: m.tipo }), h('span', { text: dm(m.data) })),
      m.texto ? h('p', { text: m.texto }) : null, m.nota ? h('p', { class: 'aviso-pequeno', text: m.nota }) : null,
      m.link && /^https:\/\//.test(m.link) ? h('a', { href: m.link, target: '_blank', rel: 'noopener noreferrer', text: 'Abrir a publicação' }) : null);
    const par = (r, v) => v ? h('p', {}, h('strong', { text: r + ': ' }), String(v)) : null;
    painel('social', cab(l.nome, [l.setor, l.cidade].filter(Boolean).join(' · ')),
      h('p', {}, h('button', { type: 'button', class: 'claro mini', onclick: () => telaSocial(), text: '← Voltar' })),
      h('section', { class: 'nx-card' }, h('h2', { text: 'Ficha' }),
        h('p', {}, selo(l.etapa || 'Sem etapa'), ' ', selo(BOLA[l.bola] || '', 'vazio')),
        par('Instagram', l.instagram), par('Responsável', l.dono), par('Porte', l.porte), par('Gancho', l.gancho),
        par('Próximo passo', l.passo), par('Motivo', l.motivo), par('Lote', l.lote), par('Último contato', l.ultimo ? dm(l.ultimo) : ''),
        l.perfil && /^https:\/\//.test(l.perfil) ? h('p', {}, h('a', { href: l.perfil, target: '_blank', rel: 'noopener noreferrer', text: 'Abrir o perfil' })) : null,
        l.site && /^https?:\/\//.test(l.site) ? h('p', {}, h('a', { href: l.site, target: '_blank', rel: 'noopener noreferrer', text: 'Abrir o site' })) : null),
      h('section', { class: 'nx-card' }, h('h2', { text: 'Conversa (' + ms.length + ')' }),
        ms.length ? h('ul', { class: 'lista' }, ms.map(linhaMsg)) : h('p', { class: 'suave', text: 'Ainda sem mensagens.' })));
    return;
  }
  const abre = (l) => h('li', {}, h('button', { type: 'button', class: 'lead', onclick: () => telaSocial(l.codigo) },
    h('strong', { text: l.nome }),
    h('span', { class: 'linha' }, selo(l.etapa || 'Sem etapa'), selo(BOLA[l.bola] || '', 'vazio'), l.setor ? h('span', { text: l.setor }) : null, l.ultimo ? h('span', { text: 'Último: ' + dm(l.ultimo) }) : null),
    l.passo ? h('span', { class: 'linha', text: 'Próximo passo: ' + l.passo }) : null));
  const lista = (itens, vazio) => itens.length ? h('ul', { class: 'lista' }, itens.slice(0, 60).map(abre)) : h('p', { class: 'suave', text: vazio });
  const n = (f) => leads.filter(f).length;
  const VIS = [['hoje', 'Hoje'], ['conversas', 'Conversas'], ['leads', 'Leads'], ['resultados', 'Resultados']];
  const abas = h('div', { class: 'abas', role: 'tablist' }, VIS.map(([v, r]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(SOC.visao === v), class: SOC.visao === v ? 'mini' : 'claro mini', onclick: () => { SOC.visao = v; telaSocial(); }, text: r })));
  let corpo;
  if (!leads.length) corpo = h('section', { class: 'nx-card' }, h('p', { text: 'Nenhum lead entregue a você ainda. Quando o Alexandre entregar, eles aparecem aqui.' }));
  else if (SOC.visao === 'hoje') {
    const sua = leads.filter((l) => l.bola === 'voce'), conv = leads.filter((l) => l.etapa === 'Em conversa' || l.etapa === 'Convite enviado');
    corpo = [h('section', { class: 'nx-card' }, h('h2', { text: 'Sua vez (' + sua.length + ')' }), lista(sua, 'Nada esperando por você agora.')),
      h('section', { class: 'nx-card' }, h('h2', { text: 'Em conversa ou com convite (' + conv.length + ')' }), lista(conv, 'Nenhum lead em conversa.'))];
  } else if (SOC.visao === 'conversas') {
    const com = leads.filter((l) => msgsDe(l.codigo).some((m) => m.quem === 'Lead' || m.tipo === 'Mensagem no privado')).sort((a, b) => String(b.ultimo).localeCompare(String(a.ultimo)));
    corpo = h('section', { class: 'nx-card' }, h('h2', { text: 'Conversas com resposta ou no privado (' + com.length + ')' }), lista(com, 'Nenhuma conversa ainda.'));
  } else if (SOC.visao === 'leads') {
    const q = SOC.busca.trim().toLowerCase();
    const et = [...new Set(leads.map((l) => l.etapa).filter(Boolean))];
    const campo = h('input', { type: 'search', placeholder: 'Buscar por nome ou código', 'aria-label': 'Buscar lead', value: SOC.busca });
    const sel = h('select', { 'aria-label': 'Etapa' }, h('option', { value: '', text: 'Todas as etapas' }), et.map((e) => h('option', { value: e, text: e })));
    sel.value = SOC.etapa;
    const alvo = h('div', {});
    const desenha = () => { const v = leads.filter((l) => (!SOC.etapa || l.etapa === SOC.etapa) && (!q && !SOC.busca ? true : (l.nome + ' ' + l.codigo).toLowerCase().includes(SOC.busca.trim().toLowerCase()))); alvo.replaceChildren(h('p', { class: 'aviso-pequeno', text: v.length + ' de ' + leads.length + ' leads' + (v.length > 60 ? ' (mostrando 60; use a busca)' : '') }), lista(v, 'Nenhum lead com esse filtro.')); };
    campo.addEventListener('input', () => { SOC.busca = campo.value; desenha(); }); sel.addEventListener('change', () => { SOC.etapa = sel.value; desenha(); });
    desenha();
    corpo = h('section', { class: 'nx-card' }, h('div', { class: 'linha' }, campo, sel), alvo);
  } else {
    const et = ['Na fila', 'Abordado, sem resposta', 'Em conversa', 'Convite enviado', 'Saiu da fila', 'Pulado'], mx = Math.max(1, ...et.map((e) => n((l) => l.etapa === e)));
    corpo = [h('div', { class: 'nx-kpis' },
      h('div', { class: 'nx-kpi' }, h('span', { class: 'rot', text: 'Meus leads' }), h('span', { class: 'num', text: String(leads.length) })),
      h('div', { class: 'nx-kpi' }, h('span', { class: 'rot', text: 'Responderam' }), h('span', { class: 'num', text: String(n((l) => l.respondeu)) })),
      h('div', { class: 'nx-kpi' }, h('span', { class: 'rot', text: 'Convites enviados' }), h('span', { class: 'num', text: String(n((l) => l.convidado)) })),
      h('div', { class: 'nx-kpi' }, h('span', { class: 'rot', text: 'Reuniões feitas' }), h('span', { class: 'num', text: String(n((l) => l.reuniao_feita)) }))),
      h('section', { class: 'nx-card' }, h('h2', { text: 'Leads por etapa' }), et.map((e) => { const t = n((l) => l.etapa === e), bi = h('i'); bi.style.width = Math.max(2, t / mx * 100) + '%'; bi.style.background = '#2BB3A3'; return h('div', { class: 'nx-hbar' }, h('span', { text: e }), h('div', { class: 'nx-prog' }, bi), h('strong', { text: String(t) })); }))];
  }
  painel('social', cab('Social Selling', sub), abas, corpo, d && d.atualizado_em ? h('p', { class: 'nx-asof', text: 'Dados de ' + dataHora(d.atualizado_em) + '.' }) : null);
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
