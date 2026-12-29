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

function logo() {
  return h('img', { class: 'logo', src: 'logo.svg', alt: 'NX1 Marketing Digital' });
}

function cartao(classe, ...filhos) {
  return h('section', { class: 'cartao ' + (classe || '') }, ...filhos);
}

function foco(el) { if (el) { el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); } }

function cabecalho(nome) {
  return h('header', { class: 'topo' },
    h('div', {}, h('strong', { text: 'Painel Comercial NX1' }), h('div', { class: 'quem', text: nome ? 'Olá, ' + nome : '' })),
    h('button', { type: 'button', class: 'sair', text: 'Sair', onclick: sair }));
}

async function sair() {
  await sb.auth.signOut();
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
  if (sessaoVenceu(e)) { await sb.auth.signOut(); return telaLogin('Sua sessão venceu. Entre de novo.'); }
  const titulo = h('h1', { text: 'Não deu certo' });
  const msg = e && e.code === '42501' ? 'Você não tem acesso a isto.' : 'Não foi possível carregar agora. Confira a internet e tente de novo.';
  raiz.replaceChildren(logo(), cartao('estreito', titulo, h('p', { class: 'suave', text: msg }),
    h('div', { class: 'acoes' },
      tentarDeNovo ? h('button', { type: 'button', text: 'Tentar de novo', onclick: tentarDeNovo }) : null,
      h('button', { type: 'button', class: 'claro', text: 'Sair', onclick: sair }))));
  foco(titulo);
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
    h('label', {}, 'E-mail', email), h('label', {}, 'Senha', senha), botao, msg, esqueci);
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
  raiz.replaceChildren(logo(), form, h('footer', { text: 'Painel interno · acesso restrito' }));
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
    h('label', {}, 'Nova senha', nova), h('label', {}, 'Repita a senha', repete), botao, msg);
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
  raiz.replaceChildren(logo(), form);
  foco(titulo);
}

function telaSemAcesso() {
  const titulo = h('h1', { text: 'Conta ainda não liberada' });
  raiz.replaceChildren(logo(), cartao('estreito', titulo,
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
  raiz.replaceChildren(logo(), cartao('', titulo,
    h('p', { class: 'suave', text: 'Leia com calma. Você só entra depois de aceitar. Versão ' + t.versao + '.' }),
    h('div', { class: 'termo', role: 'region', 'aria-label': 'Texto do termo', tabindex: '0' },
      String(t.texto).split(/\n\s*\n/).map((p, i) => paragrafoTermo(p.trim(), i))),
    h('div', { class: 'acoes' }, aceito, h('button', { type: 'button', class: 'claro', text: 'Não aceito (sair)', onclick: sair })),
    msg));
  foco(titulo);
}

// ---------- Lista ----------
function dataBr(iso) { const [a, m, d] = String(iso).slice(0, 10).split('-'); return d + '/' + m + '/' + a; }
function dataHora(iso) { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }); }
function perfilIg(txt) {
  const u = String(txt || '').replace(/^@/, '');
  return /^[A-Za-z0-9._]{1,30}$/.test(u) ? 'https://instagram.com/' + u : null;
}
function linkSeguro(url) { return /^https?:\/\//i.test(String(url || '')) ? url : null; }

async function telaLista(est) {
  let leads;
  try { leads = await rpc('pc_leads'); } catch (e) { return trataErro(e, () => telaLista(est)); }
  const titulo = h('h1', { text: 'Em conversa' });
  const itens = (leads || []).map((l) => h('li', {},
    h('button', { type: 'button', class: 'lead', onclick: () => telaFicha(l.id, est) },
      h('strong', { text: l.negocio }),
      h('span', { class: 'linha' },
        l.instagram ? h('span', { text: l.instagram.startsWith('@') ? l.instagram : '@' + l.instagram }) : null,
        h('span', { class: l.status ? 'selo' : 'selo vazio', text: l.status ? (ROT_STATUS[l.status] || l.status) : 'Sem situação' }),
        l.fase ? h('span', { text: 'Fase: ' + l.fase }) : null,
        l.ultimo_contato ? h('span', { text: 'Último contato: ' + dataHora(l.ultimo_contato) }) : null),
      l.proximo_passo ? h('span', { class: 'linha', text: 'Próximo passo: ' + l.proximo_passo }) : null)));
  raiz.replaceChildren(cabecalho(est && est.nome), cartao('', titulo,
    h('p', { class: 'suave', text: 'Contatos liberados para você no social selling.' }),
    itens.length ? h('ul', { class: 'lista' }, itens) : h('p', { text: 'Nenhum contato liberado para você ainda. Quando o Alexandre liberar, eles aparecem aqui.' })),
    h('footer', { text: 'Painel interno · confidencial' }));
  foco(titulo);
}

// ---------- Ficha ----------
async function copiar(texto, botao) {
  const antes = botao.textContent;
  try { await navigator.clipboard.writeText(texto); botao.textContent = 'Copiado ✓'; }
  catch (e) { botao.textContent = 'Não copiou: selecione e copie'; }
  setTimeout(() => { botao.textContent = antes; }, 2500);
}

const PARECE_DADO_PESSOAL = /(\+?\d[\d\s().-]{7,}\d)|[\w.+-]+@[\w-]+\.[A-Za-z]{2,}/;

async function telaFicha(id, est, aviso) {
  let f;
  try { f = await rpc('pc_lead_ficha', { p_lead: id }); } catch (e) { return trataErro(e, () => telaFicha(id, est)); }
  const l = f.lead;
  const ig = perfilIg(l.instagram);
  const titulo = h('h1', { text: l.negocio });

  const sugestoes = (f.sugestoes || []).map((s) => {
    const b = h('button', { type: 'button', class: 'claro', text: 'Copiar texto' });
    b.addEventListener('click', () => copiar(s.texto, b));
    return h('div', { class: 'sugestao' }, h('p', { text: s.texto }), h('div', {}, b));
  });
  const eventos = (f.eventos || []).map((e) => h('li', {},
    h('span', { class: 'quando', text: dataBr(e.data) + (e.canal ? ' · ' + e.canal : '') + (e.direcao ? ' · ' + e.direcao : '') }),
    h('strong', { text: ROT_EVENTO[e.tipo] || String(e.tipo).replace(/_/g, ' ') }),
    e.texto ? h('span', { text: e.texto }) : null,
    linkSeguro(e.link) ? h('a', { href: e.link, target: '_blank', rel: 'noopener noreferrer', text: 'Abrir a publicação ↗' }) : null));
  const registros = (f.registros || []).map((r) => h('li', {},
    h('span', { class: 'quando', text: dataHora(r.criado_em) }),
    h('strong', { text: r.tipo === 'status' ? 'Situação: ' + (ROT_STATUS[r.valor] || r.valor) : 'Contato por ' + (ROT_CANAL[r.valor] || r.valor) }),
    r.texto ? h('span', { text: r.texto }) : null));

  // Marcar situação
  const selSit = h('select', { id: 'sit' }, h('option', { value: '', text: 'Escolha…' }),
    Object.entries(ROT_STATUS).map(([v, t]) => h('option', { value: v, text: t })));
  const msgSit = h('p', { class: 'erro', role: 'alert' });
  const btnSit = h('button', { type: 'submit', text: 'Salvar situação' });
  const formSit = h('form', { class: 'bloco', novalidate: true }, h('h3', { text: 'Marcar a situação' }),
    h('label', {}, 'Situação do contato', selSit), btnSit, msgSit);
  formSit.addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (!selSit.value) { msgSit.textContent = 'Escolha a situação.'; return; }
    salvar(btnSit, msgSit, () => rpc('pc_registrar', { p_lead: id, p_tipo: 'status', p_valor: selSit.value, p_texto: null }), id, est);
  });

  // Registrar contato
  const selCanal = h('select', { id: 'canal' }, CANAIS.map(([v, t]) => h('option', { value: v, text: t })));
  const txt = h('textarea', { id: 'txt', maxlength: '1000', placeholder: 'O que foi dito ou combinado, em poucas palavras.' });
  const msgCont = h('p', { class: 'erro', role: 'alert' });
  const btnCont = h('button', { type: 'submit', text: 'Registrar contato' });
  const formCont = h('form', { class: 'bloco', novalidate: true }, h('h3', { text: 'Registrar um contato' }),
    h('label', {}, 'Por onde foi', selCanal), h('label', {}, 'Resumo', txt),
    h('p', { class: 'aviso-pequeno', text: 'Não escreva telefone, e-mail, documento nem dado de saúde.' }), btnCont, msgCont);
  formCont.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const texto = txt.value.trim();
    if (!texto) { msgCont.textContent = 'Escreva um resumo curto do contato.'; return; }
    if (PARECE_DADO_PESSOAL.test(texto)) { msgCont.textContent = 'Parece ter telefone ou e-mail. Tire e registre de novo.'; return; }
    salvar(btnCont, msgCont, () => rpc('pc_registrar', { p_lead: id, p_tipo: 'contato', p_valor: selCanal.value, p_texto: texto }), id, est);
  });

  raiz.replaceChildren(cabecalho(est && est.nome), cartao('',
    h('div', { class: 'acoes' }, h('button', { type: 'button', class: 'claro', text: '← Voltar', onclick: () => telaLista(est) })),
    titulo,
    h('p', { class: 'suave' },
      ig ? h('a', { href: ig, target: '_blank', rel: 'noopener noreferrer', text: l.instagram + ' ↗' }) : (l.instagram || ''),
      l.fase ? ' · Fase: ' + l.fase : ''),
    l.proximo_passo ? h('p', {}, h('strong', { text: 'Próximo passo: ' }), l.proximo_passo) : null,
    aviso ? h('p', { class: 'ok', role: 'status', text: aviso }) : null,
    sugestoes.length ? h('div', { class: 'bloco' }, h('h3', { text: 'Textos sugeridos (já revisados)' }), sugestoes,
      h('p', { class: 'aviso-pequeno', text: 'O painel não envia nada. Você copia e envia pelo seu perfil.' })) : null,
    h('div', { class: 'bloco' }, h('h3', { text: 'A conversa até aqui' }),
      eventos.length ? h('ul', { class: 'linha-tempo' }, eventos) : h('p', { class: 'suave', text: 'Ainda sem eventos.' })),
    registros.length ? h('div', { class: 'bloco' }, h('h3', { text: 'O que você registrou' }), h('ul', { class: 'linha-tempo' }, registros)) : null,
    formSit, formCont),
    h('footer', { text: 'Painel interno · confidencial' }));
  foco(titulo);
}

async function salvar(botao, msgEl, fazer, id, est) {
  const antes = botao.textContent;
  botao.disabled = true; botao.textContent = 'Salvando…'; msgEl.textContent = '';
  try { await fazer(); } catch (e) {
    if (sessaoVenceu(e)) return trataErro(e);
    msgEl.textContent = 'Não foi possível salvar. Tente de novo.';
    botao.disabled = false; botao.textContent = antes; return;
  }
  telaFicha(id, est, 'Salvo.');
}

// ---------- Partida ----------
let limpou = false;
async function iniciar() {
  const { data: { session } } = await sb.auth.getSession();
  if (!limpou) { limpou = true; if (HASH) history.replaceState(null, '', location.pathname + location.search); }
  if (!session) return telaLogin();
  if (PRECISA_SENHA) return telaSenha();
  let est;
  try { est = await rpc('pc_estado'); } catch (e) { return trataErro(e, iniciar); }
  if (!est || !est.ativo) return telaSemAcesso();
  if (!est.aceite_em_dia) return telaTermo();
  return telaLista(est);
}

sb.auth.onAuthStateChange((evento) => { if (evento === 'SIGNED_OUT') telaLogin(); });
iniciar();
