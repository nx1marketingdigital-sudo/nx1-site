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
  marketing_intelligence: 'M3 3v18h18 M7 16l4-5 3 3 5-7',
  contatos: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  acessos: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  equipe: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M23 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75',
  ajuda: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3 M12 17h.01',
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
  { chave: 'social', grupo: 'comercial', rotulo: 'Social Selling', abrir: () => telaSocial() },
  { chave: 'leads', grupo: 'comercial', rotulo: 'Leads do site', abrir: () => telaLeads() },
  { chave: 'marketing_intelligence', grupo: 'comercial', rotulo: 'Marketing Intelligence', abrir: () => telaMI() },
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
    TUTORIAIS[ativa] ? h('button', { type: 'button', class: 'nx-item tut-abre', onclick: () => iniciarTutorial(TUTORIAIS[ativa]) }, icone('ajuda'), h('span', { text: 'Tutorial desta tela' })) : null,
    h('div', { class: 'nx-pe' },
      h('div', { class: 'quem' }, h('strong', { text: (EST && EST.nome) || '' }), EST && EST.perfil === 'admin' ? 'Administrador' : 'Equipe comercial'),
      h('button', { type: 'button', class: 'nx-item', onclick: sair }, icone('sair'), h('span', { text: 'Sair' }))));
  const principal = h('main', { class: 'nx-main', id: 'principal' }, ...conteudo);
  raiz.replaceChildren(h('div', { class: 'nx' }, lateral, principal));
  const t = principal.querySelector('h1');
  if (t) foco(t);
}

// Tutorial guiado (igual ao do Marketing Intelligence): anel em volta do que está sendo explicado e uma janela com o passo.
const TUTORIAIS = {
  resumo: [
    { t: 'Resumo comercial', d: 'Esta tela mostra o que está com você hoje. Ela atualiza sozinha: quando o Alexandre entrega um lead ou você grava uma decisão ou anotação, os números mudam.' },
    { alvo: '.nx-kpis', t: 'Os quatro números', d: 'Meus leads: quantos leads do Social Selling estão com você. Com você agora: leads em que a próxima jogada é sua. Lembretes: anotações com data de hoje ou atrasadas. Pedidos do site sem raio-x: quem pediu e ainda não recebeu. Número em vermelho pede ação.' },
    { alvo: '.nx-grid', t: 'Etapas e lembretes', d: 'À esquerda, seus leads por etapa (na fila, abordado, em conversa, convite, reunião). À direita, seus lembretes por data. Para agir, abra o Social Selling.' },
    { alvo: '.nx-main section.nx-card:last-of-type', t: 'Pedidos do site', d: 'Pedidos de raio-x entregues a você. Os dados de contato ficam em Leads do site.' }
  ],
  social: [
    { t: 'Social Selling', d: 'Aqui estão só os leads entregues a você ou que você conquistou. Cada lead tem a conversa, o próximo passo e suas anotações. Nada daqui é enviado ao lead: você decide e age no Instagram.' },
    { alvo: '#painel-social .ss-abas', t: 'As quatro visões', d: 'Hoje: o que só você resolve agora. Conversas: leads que já responderam, com a conversa inteira. Leads: todos os seus, em quadro ou lista, com filtros. Resultados: como a frente está indo.' },
    { alvo: '#ss-busca', t: 'Busca', d: 'Procure por nome, cidade, assunto ou código. A tecla "/" leva você direto para cá.' },
    { alvo: '#ss-corpo', t: 'O conteúdo da visão', d: 'Clique no nome de um lead para abrir a ficha na lateral. Na ficha você vê a conversa, decide (retomar ou deixar parado) e guarda anotações.' },
    { t: 'Anotações e lembretes', d: 'Na ficha, escreva uma anotação e, se quiser, escolha uma data em "Lembrar em". No dia, ela aparece no seu Resumo. Anotações e decisões são só suas.' }
  ],
  leads: [
    { t: 'Leads do site', d: 'Aqui ficam os pedidos de raio-x que o Alexandre entregou a você ou que você conquistou. Só você vê os seus.' },
    { alvo: '.nx-kpis', t: 'Os números', d: 'Quantos pedidos você tem, quantos já receberam o raio-x, quantos ainda não e quantos estão parados e pedem atenção.' },
    { alvo: '.lc-card', t: 'Falar com o lead', d: 'Cada pedido traz o nome, a empresa e os botões de WhatsApp, e-mail e Instagram. Só entra quem aceitou ser contatado. Use o contato para falar com a pessoa e não repasse a ninguém.' },
    { alvo: '.nx-main section.nx-card:last-of-type', t: 'Seus pedidos', d: 'A lista com código, data, origem, perfil e a etapa do raio-x de cada pedido.' }
  ]
};

function iniciarTutorial(passos) {
  if (!passos || !passos.length || document.getElementById('tut-fundo')) return;
  let i = 0;
  const fundo = h('div', { id: 'tut-fundo', class: 'tut-fundo' });
  const anel = h('div', { class: 'tut-anel', 'aria-hidden': 'true' });
  const jan = h('div', { class: 'tut-janela', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'tut-t' });
  const antes = document.activeElement;
  const fim = () => { document.removeEventListener('keydown', teclas, true); window.removeEventListener('resize', pinta); fundo.remove(); anel.remove(); jan.remove(); if (antes && antes.focus) antes.focus(); };
  const teclas = (e) => { if (e.key === 'Escape') { e.preventDefault(); fim(); } else if (e.key === 'ArrowRight') { e.preventDefault(); ir(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); ir(-1); } };
  const ir = (d) => { const n = i + d; if (n < 0) return; if (n >= passos.length) return fim(); i = n; desenha(); };
  const pinta = () => {
    const p = passos[i], alvo = p.alvo ? document.querySelector(p.alvo) : null;
    if (!alvo) { anel.hidden = true; jan.style.left = '50%'; jan.style.top = '50%'; jan.style.transform = 'translate(-50%,-50%)'; return; }
    const b = alvo.getBoundingClientRect(), m = 8;
    anel.hidden = false;
    anel.style.left = Math.max(4, b.left - m) + 'px'; anel.style.top = Math.max(4, b.top - m) + 'px';
    anel.style.width = Math.min(innerWidth - 8, b.width + m * 2) + 'px'; anel.style.height = Math.min(innerHeight - 8, b.height + m * 2) + 'px';
    jan.style.transform = 'none';
    const w = jan.offsetWidth, hh = jan.offsetHeight, abaixo = b.bottom + m + 14 + hh <= innerHeight, acima = b.top - m - 14 - hh >= 0;
    let y = abaixo ? b.bottom + m + 14 : acima ? b.top - m - 14 - hh : Math.max(12, innerHeight - hh - 12);
    let x = Math.min(Math.max(12, b.left), Math.max(12, innerWidth - w - 12));
    jan.style.left = x + 'px'; jan.style.top = Math.max(12, y) + 'px';
  };
  const desenha = () => {
    const p = passos[i], ultimo = i === passos.length - 1;
    const voltar = h('button', { type: 'button', class: 'tut-bt', text: 'Voltar', onclick: () => ir(-1) }); voltar.disabled = i === 0;
    const prox = h('button', { type: 'button', class: 'tut-bt forte', text: ultimo ? 'Concluir' : 'Próximo', onclick: () => ir(1) });
    jan.replaceChildren(
      h('p', { class: 'tut-pg', text: 'Passo ' + (i + 1) + ' de ' + passos.length }),
      h('h2', { id: 'tut-t', class: 'tut-t', text: p.t }), h('p', { class: 'tut-d', text: p.d }),
      h('div', { class: 'tut-acoes' }, h('button', { type: 'button', class: 'tut-bt txt', text: 'Fechar', onclick: fim }), h('span', { class: 'tut-esp' }), voltar, prox));
    const alvo = p.alvo ? document.querySelector(p.alvo) : null;
    if (alvo && alvo.scrollIntoView) alvo.scrollIntoView({ block: 'center', behavior: 'instant' });
    pinta(); prox.focus({ preventScroll: true });
  };
  document.body.append(fundo, anel, jan);
  document.addEventListener('keydown', teclas, true); window.addEventListener('resize', pinta);
  fundo.addEventListener('click', fim);
  desenha();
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
  let soc = null, ped = null;
  try {
    if (pode('social')) soc = await rpc('pc_social');
    if (pode('leads')) ped = await rpc('pc_leads_site');
  } catch (e) { return trataErro(e, telaResumo); }
  const leads = (soc && soc.leads) || [], decisoes = new Set(((soc && soc.decisoes) || []).map((d) => d.id)), notas = (soc && soc.notas) || [], pedidos = (ped && ped.itens) || [];
  const idDe = (c) => String(c).replace('#', 'n').replace(/[^\w.-]/g, '_');
  const hoje = new Date().toISOString().slice(0, 10);
  const decidir = leads.filter((l) => l.bola === (EST && EST.perfil === 'admin' ? 'voce' : 'equipe') && !decisoes.has(idDe(l.codigo)));
  const lembretes = notas.filter((n) => n.lembrar_em && !n.feito).sort((a, b) => String(a.lembrar_em).localeCompare(String(b.lembrar_em)));
  const venc = lembretes.filter((n) => String(n.lembrar_em) <= hoje);
  const ETAPAS = ['Na fila', 'Abordado, sem resposta', 'Em conversa', 'Convite enviado', 'Reunião', 'Saiu da fila', 'Pulado'];
  const por = {}; leads.forEach((l) => { por[l.etapa] = (por[l.etapa] || 0) + 1; });
  const maximo = Math.max(1, ...Object.values(por));
  const barras = ETAPAS.filter((e) => por[e]).map((e) => { const b = h('div', { class: 'nx-bar' }, h('span', { text: e }), h('span', { class: 'tr' }, h('i')), h('span', { class: 'v', text: String(por[e]) })); b.querySelector('i').style.width = Math.max(3, Math.round(por[e] / maximo * 100)) + '%'; return b; });
  const dm = (iso) => { const [a, m, d] = String(iso || '').slice(0, 10).split('-'); return d ? d + '/' + m + '/' + a : '—'; };
  const nomeDe = (c) => { const l = leads.find((x) => x.codigo === c); return l ? l.nome : c; };
  const semResposta = pedidos.filter((x) => x.etapa !== 'entregue').length;
  const kpi = (rot, num, cls) => h('div', { class: cls || 'nx-kpi' }, h('span', { class: 'rot', text: rot }), h('span', { class: 'num', text: String(num) }));
  const vazio = !leads.length && !pedidos.length;
  painel('resumo', cab('Resumo', 'O que está com você hoje: leads do Social Selling e pedidos do site.'),
    soc && soc.atualizado_em ? h('p', { class: 'nx-asof', text: 'Dados de ' + dataHora(soc.atualizado_em) + '. Entregas, decisões e anotações aparecem na hora.' }) : null,
    vazio ? h('section', { class: 'nx-card' }, h('p', { text: 'Nada entregue a você ainda. Quando o Alexandre entregar leads ou pedidos, o resumo aparece aqui.' })) : null,
    h('div', { class: 'nx-kpis' },
      pode('social') ? kpi('Meus leads', leads.length, 'nx-kpi destaque') : null,
      pode('social') ? kpi('Com você agora', decidir.length, decidir.length ? 'nx-kpi alerta' : 'nx-kpi') : null,
      pode('social') ? kpi('Lembretes de hoje ou atrasados', venc.length, venc.length ? 'nx-kpi alerta' : 'nx-kpi') : null,
      pode('leads') ? kpi('Pedidos do site sem raio-x', semResposta, semResposta ? 'nx-kpi alerta' : 'nx-kpi') : null),
    h('div', { class: 'nx-grid' },
      pode('social') ? h('section', { class: 'nx-card' }, h('h2', { text: 'Meus leads por etapa' }),
        barras.length ? h('div', { class: 'nx-bars' }, barras) : h('p', { class: 'suave', text: 'Nenhum lead entregue a você ainda.' })) : null,
      pode('social') ? h('section', { class: 'nx-card' }, h('h2', { text: 'Meus lembretes' }),
        lembretes.length ? h('ul', { class: 'linha-tempo' }, lembretes.slice(0, 8).map((n) => h('li', {}, h('span', { class: 'quando', text: dm(n.lembrar_em) }), h('strong', { text: nomeDe(n.codigo) }), h('span', { text: n.texto })))) : h('p', { class: 'suave', text: 'Nenhum lembrete aberto.' })) : null),
    pode('leads') ? h('section', { class: 'nx-card' }, h('h2', { text: 'Pedidos do site' }),
      h('p', { class: 'suave', text: pedidos.length ? pedidos.length + ' pedido(s) de raio-x com você; ' + (pedidos.length - semResposta) + ' com raio-x entregue.' : 'Nenhum pedido entregue a você ainda.' })) : null);
}

// ---------- Registro na ficha do lead (Social Selling) ----------
// A pessoa fala com o lead pelo próprio perfil e escreve aqui o que enviou, o que ouviu e em que pé está.
const REG_CANAIS = [['instagram_comentario', 'Comentário no Instagram'], ['instagram', 'Mensagem no Instagram'], ['facebook', 'Comentário no Facebook'], ['messenger', 'Messenger'], ['whatsapp', 'WhatsApp'], ['ligacao', 'Ligação'], ['outro', 'Outro']];
const REG_SITUACAO = [['em_conversa', 'Em conversa'], ['convite_enviado', 'Convite enviado'], ['reuniao_marcada', 'Reunião marcada'], ['reuniao_feita', 'Reunião feita'], ['sem_resposta', 'Sem resposta'], ['recusou', 'Recusou']];
const REG = {}; // o que está sendo escrito em cada ficha: a tela se redesenha a cada gravação
const TRAZER = { nome: '', perfil: '', setor: '', cidade: '', como: '' };
const hojeLocal = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
const opcoes = (lista, atual) => lista.map(([v, t]) => h('option', { value: v, text: t, selected: v === atual ? true : null }));
function erroRegistro(e) {
  if (e && e.code === '42501') return 'Esta função ou este lead não está liberado para você.';
  if (e && /data inválida/.test(e.message || '')) return 'Confira a data: até hoje e no máximo 60 dias atrás.';
  return 'Não foi possível salvar. Nada foi gravado; tente de novo.';
}
async function gravarRegistro(botao, msg, fazer, depois) {
  botao.disabled = true; msg.textContent = 'Salvando…';
  try { const r = await fazer(); depois(r); await SOCIAL.recarregar(); }
  catch (e) { if (sessaoVenceu(e)) return trataErro(e); msg.textContent = erroRegistro(e); botao.disabled = false; }
}
window.nxRegistro = (l) => {
  const g = REG[l.codigo] = REG[l.codigo] || { tipo: 'enviei', canal: 'instagram', texto: '', quando: '', aviso: '' }, saida = [];
  const foco = (n, k) => { n.dataset.foco = k + '-' + l.codigo; return n; };
  if (pode('registrar_contato')) {
    const msg = h('p', { class: 'ss-meta', role: 'status', text: g.aviso }); g.aviso = '';
    const tipo = foco(h('select', { 'aria-label': 'O que aconteceu' }, opcoes([['enviei', 'Eu enviei'], ['respondeu', 'O lead respondeu']], g.tipo)), 'rt');
    const canal = foco(h('select', { 'aria-label': 'Por onde' }, opcoes(REG_CANAIS, g.canal)), 'rc');
    const quando = foco(h('input', { type: 'date', max: hojeLocal(), 'aria-label': 'Quando' }), 'rq'); quando.value = g.quando || hojeLocal();
    const texto = foco(h('textarea', { maxlength: '2000', 'aria-label': 'Texto da mensagem', placeholder: 'Cole aqui a mensagem que você enviou ou a resposta do lead' }), 'rx'); texto.value = g.texto;
    tipo.addEventListener('change', () => { g.tipo = tipo.value; }); canal.addEventListener('change', () => { g.canal = canal.value; });
    quando.addEventListener('change', () => { g.quando = quando.value; }); texto.addEventListener('input', () => { g.texto = texto.value; });
    const b = h('button', { type: 'button', class: 'ss-bt forte', text: 'Registrar' });
    b.addEventListener('click', () => {
      if (!texto.value.trim()) { msg.textContent = 'Cole ou escreva o texto.'; texto.focus(); return; }
      gravarRegistro(b, msg, () => rpc('pc_social_registrar', { p_codigo: l.codigo, p_tipo: tipo.value, p_canal: canal.value, p_texto: texto.value, p_quando: quando.value || null }), () => { g.texto = ''; g.quando = ''; g.aviso = 'Registrado. O Alexandre já vê.'; });
    });
    saida.push(h('h4', { text: 'Registrar a conversa' }), h('div', { class: 'ss-form' }, h('div', {}, tipo, canal, quando), texto, h('div', {}, b, msg),
      h('p', { class: 'ss-meta', text: 'O painel não envia nada. Telefone, e-mail e CPF são retirados sozinhos; não escreva dado de saúde.' })));
  }
  if (pode('registrar_situacao')) {
    const msg = h('p', { class: 'ss-meta', role: 'status' });
    const sit = foco(h('select', { 'aria-label': 'Situação do lead' }, h('option', { value: '', text: 'Escolha…' }), opcoes(REG_SITUACAO)), 'rs');
    const b = h('button', { type: 'button', class: 'ss-bt', text: 'Marcar' });
    b.addEventListener('click', () => { if (!sit.value) { msg.textContent = 'Escolha a situação.'; return; } gravarRegistro(b, msg, () => rpc('pc_social_registrar', { p_codigo: l.codigo, p_tipo: 'situacao', p_situacao: sit.value }), () => {}); });
    saida.push(h('div', { class: 'ss-form' }, h('div', {}, h('label', {}, 'Situação', sit), b, msg)));
  }
  const meus = (l.registros || []).filter((r) => r.meu);
  if (meus.length) {
    const nome = (r) => (r.tipo === 'situacao' ? 'Situação: ' + (REG_SITUACAO.find((x) => x[0] === r.situacao) || ['', ''])[1] : (r.tipo === 'enviei' ? 'Enviei' : 'O lead respondeu') + ' · ' + (REG_CANAIS.find((x) => x[0] === r.canal) || ['', ''])[1]);
    saida.push(h('details', {}, h('summary', { class: 'ss-meta', text: 'O que você registrou (' + meus.length + ')' }), meus.map((r) => {
      const msg = h('span', { class: 'ss-meta' }), b = h('button', { type: 'button', class: 'ss-bt txt', text: 'Anular' });
      b.addEventListener('click', () => { if (!b.dataset.certeza) { b.dataset.certeza = '1'; b.textContent = 'Anular mesmo?'; return; } gravarRegistro(b, msg, () => rpc('pc_social_anular', { p_id: r.id }), () => {}); });
      return h('div', { class: 'ss-lin' }, h('div', {}, h('p', { text: dataBr(r.quando) + ' · ' + nome(r) + (r.anulado ? ' (anulado)' : '') })), r.anulado ? null : h('div', { class: 'ss-bts' }, b, msg));
    })));
  }
  return saida;
};
window.nxTrazer = () => {
  if (!pode('social_trazer') || (EST && EST.perfil === 'admin')) return '';
  const campo = (k, rot, ph, max) => { const i = h('input', { type: 'text', maxlength: String(max), placeholder: ph, 'aria-label': rot, autocomplete: 'off' }); i.value = TRAZER[k]; i.dataset.foco = 'tz-' + k; i.addEventListener('input', () => { TRAZER[k] = i.value; }); return i; };
  const msg = h('p', { class: 'ss-meta', role: 'status', text: TRAZER.aviso || '' }); TRAZER.aviso = '';
  const nome = campo('nome', 'Nome do negócio', 'Nome do negócio', 120), perfil = campo('perfil', 'Perfil no Instagram ou no Facebook', '@perfil ou link do Facebook', 200);
  const b = h('button', { type: 'button', class: 'ss-bt forte', text: 'Trazer este lead' });
  b.addEventListener('click', async () => {
    if (TRAZER.nome.trim().length < 2) { msg.textContent = 'Escreva o nome do negócio.'; nome.focus(); return; }
    b.disabled = true; msg.textContent = 'Conferindo…';
    try {
      const r = await rpc('pc_social_trazer', { p_nome: TRAZER.nome, p_perfil: TRAZER.perfil, p_setor: TRAZER.setor, p_cidade: TRAZER.cidade, p_como: TRAZER.como });
      if (!r.ok) { msg.textContent = r.motivo === 'limite' ? 'Você já trouxe 30 leads nas últimas 24 horas. Continue amanhã.' : 'Este perfil já está na base da NX1 e não foi cadastrado. Em caso de dúvida, fale com o Alexandre.'; b.disabled = false; return; }
      ['nome', 'perfil', 'setor', 'cidade', 'como'].forEach((k) => { TRAZER[k] = ''; }); TRAZER.aviso = 'Lead cadastrado em seu nome, com a data de hoje.'; await SOCIAL.recarregar();
    } catch (e) { if (sessaoVenceu(e)) return trataErro(e); msg.textContent = /perfil inválido/.test((e && e.message) || '') ? 'Escreva o @ do Instagram ou o link do Facebook.' : erroRegistro(e); b.disabled = false; }
  });
  return h('section', { class: 'ss-bloco' }, h('h3', { text: 'Trazer um lead' }), h('p', { class: 'ss-sub', text: 'Achou uma empresa por conta própria? Cadastre antes de falar com ela: fica guardado que foi você e quando.' }),
    h('div', { class: 'ss-form nx-trazer' }, nome, perfil, campo('setor', 'Ramo', 'Ramo (opcional)', 80), campo('cidade', 'Cidade', 'Cidade (opcional)', 80), campo('como', 'Como chegou até ela', 'Como chegou até ela (opcional)', 500), h('div', {}, b, msg)));
};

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

// Social Selling no site: a mesma tela do Painel Operação NX1 (arquivo social-site.js, gerado dela), com os leads da pessoa.
// O servidor entrega só os leads entregues a ela ou conquistados por ela (pc_social). Decisões e anotações são dela e só sobre os leads dela.
let SOCIAL = null;
async function carregarScript(src) {
  await new Promise((ok, mal) => { const t = document.createElement('script'); t.src = src; t.onload = ok; t.onerror = () => mal(new Error('Não consegui carregar a tela.')); document.head.append(t); });
}
async function telaSocial() {
  carregandoNoPainel('social');
  try {
    if (!SOCIAL) {
      if (!window.montaSocial) await carregarScript('social-site.js?v=2');
      const secao = h('section', { id: 'painel-social', class: 'nx-panel' });
      document.body.append(secao); // o script procura a seção pelo id enquanto monta
      const loja = {}, avisos = [];
      const guardar = (d) => { loja.social_leads = d.leads || []; loja.social_msgs = d.msgs || []; loja.social_busca = d.busca || []; loja.social_estado = d.estado || []; loja.social_decisoes = d.decisoes || []; loja.social_notas = d.notas || []; };
      const recarregar = async () => { guardar(await rpc('pc_social')); avisos.forEach((f) => f()); };
      const bancoDe = {
        doc: (caminho) => { const [, , col, id] = caminho.split('/'); return {
          set: async (o) => { if (col === 'social_decisoes') { await rpc('pc_social_decidir', { p_id: id, p_dados: o }); await recarregar(); } },
          update: async (o) => { if (col === 'social_notas' && o && o.feito) { await rpc('pc_social_nota_feito', { p_id: id }); await recarregar(); } },
          delete: async () => { await rpc(col === 'social_decisoes' ? 'pc_social_desfazer' : 'pc_social_nota_apagar', col === 'social_decisoes' ? { p_id: id } : { p_id: id }); await recarregar(); } }; },
        collection: () => ({ add: async (o) => { await rpc('pc_social_nota_add', { p_codigo: o.codigo, p_texto: o.texto, p_lembrar: o.lembrar_em || null }); await recarregar(); } }) };
      guardar(await rpc('pc_social'));
      window.montaSocial({ data: (n) => ({ status: 'ok', data: loja[n] || [] }), onData: (f) => avisos.push(f), calc: () => {} }, { admin: !!(EST && EST.perfil === 'admin'), use: async (k) => (k === 'db' ? bancoDe : null) });
      SOCIAL = { secao, guardar, avisos, recarregar };
    } else {
      SOCIAL.guardar(await rpc('pc_social'));
    }
  } catch (e) { return trataErro(e, telaSocial); }
  painel('social', SOCIAL.secao);
  SOCIAL.avisos.forEach((f) => f());
}

// Marketing Intelligence no site: a mesma ferramenta do Painel Operação NX1 (arquivos mi-*.js, gerados dela).
// Cada pessoa tem os seus diagnósticos e oportunidades (pc_mi_listar, pc_mi_gravar), que só ela vê.
let MI = null;
async function telaMI() {
  carregandoNoPainel('marketing_intelligence');
  try {
    if (!MI) {
      for (const f of ['mi-dados1.js', 'mi-dados2.js', 'mi-app.js']) await carregarScript(f + '?v=1');
      const registros = await rpc('pc_mi_listar');
      const uid = EST && EST.user_id;
      const colecao = { get: async () => ({ docs: registros.map((d) => ({ data: () => d })) }),
        doc: (id) => ({ set: async (o) => { await rpc('pc_mi_gravar', { p_id: id, p_dados: o }); }, delete: async () => { await rpc('pc_mi_apagar', { p_id: id }); } }) };
      window.claude = { use: async (k) => {
        if (k === 'db') return { collection: () => colecao };
        if (k === 'user') return { id: async () => uid };
        if (k === 'downloads') return { save: async ({ filename, data }) => { const u = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])), a = document.createElement('a'); a.href = u; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(u), 9000); } };
        return null; } };
      const caixa = h('section', { id: 'painel-mi', class: 'nx-panel' });
      MI = { caixa, montada: false };
    }
    painel('marketing_intelligence', MI.caixa);
    if (!MI.montada) { MI.montada = true; window.nxMI(MI.caixa, { input: () => null, onInput: () => {} }); } // monta já dentro da página: a camada de avisos precisa dela
  } catch (e) { return trataErro(e, telaMI); }
}

// Leads do site: cada pessoa vê só os pedidos de raio-x entregues a ela ou conquistados por ela (o servidor filtra em pc_leads_site).
async function telaLeads() {
  carregandoNoPainel('leads');
  let d;
  try { d = await rpc('pc_leads_site'); } catch (e) { return trataErro(e, telaLeads); }
  const it = (d && d.itens) || [];
  const dm = (iso) => { const [a, m, dd] = String(iso || '').slice(0, 10).split('-'); return dd ? dd + '/' + m + '/' + a : '—'; };
  const ROT = { recebido: 'Recebido · na fila da rotina', producao: 'Em produção', pronto: 'Pronto · esperando aprovação', entregue: 'Entregue', parado: 'Parado' };
  const MOMENTO = { Novo: 'Frio', 'Em contato': 'Morno', 'Raio-x pedido': 'Frio', 'Raio-x em produção': 'Frio', 'Raio-x enviado': 'Morno', 'Reunião': 'Quente', Proposta: 'Quente', Ganho: 'Cliente', Perdido: 'Perdido' };
  const COR = { Ideal: '#1F9D73', 'Intermediário': '#E39B22', 'A evitar': '#E0525C', 'Sem dados': '#8A94A8' };
  const conta = (f) => { const m = new Map(); it.forEach((x) => { const k = f(x) || 'Sem informação'; m.set(k, (m.get(k) || 0) + 1); }); return [...m.entries()].sort((a, b) => b[1] - a[1]); };
  const barras = (pares, cor) => { const max = Math.max(1, ...pares.map((p) => p[1])); return pares.map(([r, n]) => { const bi = h('i'); bi.style.width = Math.max(n ? 2 : 0, n / max * 100) + '%'; bi.style.background = cor ? cor(r) : '#2BB3A3'; return h('div', { class: 'nx-hbar' }, h('span', { text: r }), h('div', { class: 'nx-prog' }, bi), h('strong', { text: String(n) })); }); };
  const n = (f) => it.filter(f).length;
  if (!it.length) {
    return painel('leads', cab('Leads do site', 'Os pedidos de raio-x entregues a você ou que você conquistou.'),
      h('section', { class: 'nx-card' }, h('p', { text: 'Nenhum pedido entregue a você ainda. Quando o Alexandre entregar, eles aparecem aqui.' })));
  }
  const comContato = it.filter((x) => x.contato);
  const soDigitos = (t) => String(t || '').replace(/\D/g, '');
  const link = (rot, href) => h('a', { class: 'lc-link', href, target: '_blank', rel: 'noopener noreferrer', text: rot });
  const cartaoContato = (x) => {
    const c = x.contato, f = soDigitos(c.whatsapp), wa = f.length >= 10 && f.length <= 11 ? '55' + f : f;
    const ig = String(c.instagram || '').replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/$/, '');
    const email = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(c.email || '') ? c.email : null;
    return h('div', { class: 'lc-card' },
      h('div', { class: 'lc-topo' }, h('strong', { text: c.nome || 'Sem nome' }), h('span', { class: 'suave', text: [c.empresa, c.cidade].filter(Boolean).join(' · ') })),
      h('div', { class: 'lc-acoes' },
        wa.length >= 12 ? link('WhatsApp ' + (c.whatsapp || ''), 'https://wa.me/' + wa) : null,
        email ? link('E-mail ' + email, 'mailto:' + email) : null,
        /^[A-Za-z0-9._]{1,30}$/.test(ig) ? link('Instagram @' + ig, 'https://www.instagram.com/' + ig + '/') : null),
      h('p', { class: 'aviso-pequeno', text: 'Pedido ' + x.codigo + ' · ' + dm(x.data) + ' · ' + (ROT[x.etapa] || x.etapa || '—') + (c.consentimento_em ? ' · aceitou ser contatado em ' + dm(c.consentimento_em) : '') }));
  };
  painel('leads', cab('Leads do site', 'Os pedidos de raio-x entregues a você ou que você conquistou. Os dados de contato são só seus: use para falar com o lead e não repasse.'),
    d.atualizado_em ? h('p', { class: 'nx-asof', text: 'Dados de ' + dataHora(d.atualizado_em) + '.' }) : null,
    h('div', { class: 'nx-kpis' },
      kpiSimples('Meus pedidos', String(it.length), 'de raio-x'),
      kpiSimples('Respondidos', String(n((x) => x.etapa === 'entregue')), 'raio-x entregue'),
      kpiSimples('Não respondidos', String(n((x) => x.etapa !== 'entregue')), 'ainda sem o raio-x'),
      kpiSimples('Parados', String(n((x) => x.etapa === 'parado')), 'precisam de atenção')),
    h('section', { class: 'nx-card' }, h('h2', { text: 'Falar com o lead' }), comContato.length ? comContato.slice(0, 60).map(cartaoContato) : h('p', { class: 'suave', text: 'Os contatos ainda não chegaram para estes pedidos. Eles entram na próxima atualização das 7h.' })),
    h('section', { class: 'nx-card' }, h('h2', { text: 'Caminho do raio-x' }), barras(conta((x) => ROT[x.etapa] || x.etapa))),
    h('section', { class: 'nx-card' }, h('h2', { text: 'Perfil do cliente (ideal)' }), barras(conta((x) => x.perfil), (r) => COR[r])),
    h('section', { class: 'nx-card' }, h('h2', { text: 'Momento do contato' }), barras(conta((x) => (x.etapa_kb || 'Novo') + (MOMENTO[x.etapa_kb] ? ' · ' + MOMENTO[x.etapa_kb] : '')))),
    h('section', { class: 'nx-card' }, h('h2', { text: 'De onde vieram' }), barras(conta((x) => x.origem))),
    h('section', { class: 'nx-card' }, h('h2', { text: 'Meus pedidos' }),
      tabelaSimples(['Pedido', 'Data', 'Origem', 'Perfil', 'Etapa do raio-x'], it.slice(0, 60).map((x) => [x.codigo, dm(x.data), x.origem || '—', x.perfil || '—', ROT[x.etapa] || x.etapa || '—'])),
      it.length > 60 ? h('p', { class: 'aviso-pequeno', text: 'Mostrando os 60 mais recentes de ' + it.length + '.' }) : null));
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
