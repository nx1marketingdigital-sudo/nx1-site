// Social Selling no Painel Comercial: gerado de social-selling.js (Painel Operação NX1) por gerar_social_site.py. Não edite à mão.
// Os dados e as gravações vêm do servidor (pc_social e funções), já filtrados para a pessoa que entrou.
window.montaSocial = function (dash, claude) {

const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const cx = (tag, cls, ...filhos) => { const e = el(tag, cls); e.append(...filhos.filter(f => f != null && f !== false)); return e; };
const bt = (cls, txt, fn) => { const b = el('button', cls, txt); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; };
const dia = s => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; };
const hojeISO = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
const emDias = s => Math.round((Date.parse(String(s).slice(0, 10)) - Date.parse(hojeISO())) / 864e5);
const faz = s => { if (!s) return 'sem contato'; const n = -emDias(s); return n <= 0 ? 'hoje' : n === 1 ? 'ontem' : 'há ' + n + ' dias'; };
const semana = s => ['domingo','segunda','terça','quarta','quinta','sexta','sábado'][new Date(Date.parse(s)).getUTCDay()];
const semAcento = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const plural = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);
const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '–';
const link = (rot, href) => { if (!/^https?:\/\//.test(String(href || ''))) return null; const a = el('a', 'ss-bt', rot); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; };
const dados = n => { const d = dash.data(n); return d.status === 'ok' && d.data ? d.data : []; };
const ETAPAS = [['Na fila',''],['Abordado, sem resposta','abordado'],['Em conversa','conversa'],['Convite enviado','convite'],['Reunião','reuniao'],['Pulado',''],['Saiu da fila','']];
const tagEtapa = e => el('span', 'ss-tag ' + (ETAPAS.find(x => x[0] === e) || [0, ''])[1], e);
const BOLA = {voce: 'Você decide', iris: 'Íris', lead: 'Esperando o lead responder', ninguem: 'Sem ação prevista', equipe: 'Com o vendedor'};
// No painel do comercial, a pessoa vê só os leads dela: a bola "equipe" é dela, e quem fala com o lead é ela, não a Íris.
const EQUIPE = typeof claude !== 'undefined' && claude.admin === false;
const rotBola = l => l.bola === 'equipe' ? (EQUIPE ? 'Com você' : 'Com ' + (l.vendedor || 'o vendedor')) : BOLA[l.bola] || '';

document.getElementById('painel-social').innerHTML = `
<div class="ss-topo"><h2>Social Selling NX1</h2><div class="ss-estado"><span class="ss-chip" id="ss-chip" data-source="social_estado"></span><span id="ss-medido" data-source="social_estado" data-field="gerado_em" data-row="0"></span></div></div>
<div class="ss-barra">
<div class="ss-abas" role="tablist" aria-label="Visões do Social Selling">
<button type="button" role="tab" id="ss-a-hoje" data-v="hoje" aria-controls="ss-corpo">Hoje <span class="ss-n" id="ss-n-hoje"></span></button>
<button type="button" role="tab" id="ss-a-conversas" data-v="conversas" aria-controls="ss-corpo">Conversas <span class="ss-n" id="ss-n-conversas"></span></button>
<button type="button" role="tab" id="ss-a-leads" data-v="leads" aria-controls="ss-corpo">Leads</button>
<button type="button" role="tab" id="ss-a-resultados" data-v="resultados" aria-controls="ss-corpo">Resultados</button>
</div>
<div class="ss-procura"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
<input id="ss-busca" type="search" placeholder="Nome, cidade ou conversa" aria-label="Procurar em leads, conversas e anotações" autocomplete="off"><button type="button" id="ss-limpa" aria-label="Limpar a busca" hidden>×</button></div>
</div>
<p class="ss-erro" id="ss-erro" role="alert" hidden></p>
<div id="ss-corpo" role="tabpanel"></div>`;


const painel = document.getElementById('painel-social'), corpo = document.getElementById('ss-corpo');
let visao = 'hoje', procura = '', escolhido = null, noConversas = 'Todas', modo = 'quadro', fora = false, ordem = ['ultimo', -1], limite = 40;
const filtro = {publico: '', etapa: '', setor: '', cidade: '', acao: '', bola: ''}, limites = {}, rascunhos = {};
// A plataforma recarrega a página sozinha logo depois de abrir. Sem isto ele perderia a visão, a busca e a anotação pela metade.
const CHAVE = 'nx1-social-selling';
let naGaveta = null, deOnde = null;
try { const g = JSON.parse(sessionStorage.getItem(CHAVE) || 'null'); if (g && Date.now() - g.em < 36e5) { visao = ['hoje', 'conversas', 'leads', 'resultados'].includes(g.visao) ? g.visao : 'hoje'; procura = g.procura || ''; escolhido = g.escolhido; noConversas = ['Todas', 'Empresas', 'Médicos', 'Decidir'].includes(g.noConversas) ? g.noConversas : 'Todas'; modo = ['quadro', 'lista', 'achados'].includes(g.modo) ? g.modo : 'quadro'; Object.assign(filtro, g.filtro); Object.assign(rascunhos, g.rascunhos); naGaveta = g.naGaveta || null; document.getElementById('ss-busca').value = g.campo || ''; } } catch (e) {}
let reabrir = naGaveta;
const lembrar = () => { try { sessionStorage.setItem(CHAVE, JSON.stringify({em: Date.now(), visao, procura, campo: document.getElementById('ss-busca').value, escolhido, noConversas, modo, filtro, rascunhos, naGaveta})); } catch (e) {} };

// ---- O que o Alexandre grava ----
const idDe = c => String(c).replace('#', 'n').replace(/[^\w.-]/g, '_');
const chaveBusca = b => 'busca-' + idDe(String(b.perfil || b.nome).replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/$/, ''));
// Decisão sobre lead já cumprida vale só até a próxima leitura dos dados: se a vez voltar a ser dele, a pergunta reaparece.
const decisao = id => { const lido = Date.parse((dados('social_estado')[0] || {}).gerado_em) || 0; return dados('social_decisoes').find(d => d.id === id && (!EQUIPE || d.decisao === 'parar') && (d.estado !== 'feito' || id.startsWith('busca-') || Date.parse(d.fechado_em || d.em) >= lido)); };
const notasDe = c => dados('social_notas').filter(n => n.codigo === c).sort((a, b) => String(b.em).localeCompare(String(a.em)));
const avisar = t => { const e = document.getElementById('ss-erro'); e.textContent = t || ''; e.hidden = !t; };
const gravar = async (fn, botao) => {
  if (botao) botao.disabled = true;
  try { const db = await claude.use('db'); if (!db) throw new Error('sem banco'); await fn(db); avisar(''); return true; }
  catch (e) { avisar('Não consegui gravar agora. Nada foi salvo; tente de novo em instantes.'); if (botao) botao.disabled = false; return false; }
};
const decidir = (lista, escolha, botao) => gravar(db => Promise.all(lista.map(p => db.doc('data/team/social_decisoes/' + p.id).set({codigo: p.codigo, nome: p.nome, perfil: p.perfil || '', decisao: escolha, em: new Date().toISOString(), estado: 'aberto'}))), botao);
const desfazer = (d, botao) => gravar(db => db.doc('data/team/social_decisoes/' + d.id).delete(), botao);
const ROTULO = {retomar: 'Retomar', parar: 'Deixar parado', aprovar: 'Entrar na fila', recusar: 'Não usar'};
const pendencias = () => [
  ...dados('social_leads').filter(l => l.bola === (EQUIPE ? 'equipe' : 'voce')).map(l => ({id: idDe(l.codigo), codigo: l.codigo, nome: l.nome, perfil: l.perfil, meta: [l.setor, l.ultimo ? 'último contato ' + faz(l.ultimo) : 'ainda sem contato'].filter(Boolean).join(' · '), texto: l.passo, sim: 'retomar', nao: 'parar', lead: l})),
  ...dados('social_busca').filter(b => /^PODE/.test(b.situacao) && !b.na_fila).map(b => ({id: chaveBusca(b), codigo: '', nome: b.nome, perfil: b.perfil, meta: [b.setor, b.cidade, 'achado no Google'].filter(Boolean).join(' · '), texto: b.sinal, sim: 'aprovar', nao: 'recusar', achado: b}))
];
const abertas = () => pendencias().filter(p => !decisao(p.id));
const lembretes = () => dados('social_notas').filter(n => n.lembrar_em && !n.feito).sort((a, b) => a.lembrar_em.localeCompare(b.lembrar_em));

// ---- Peças que se repetem ----
const leadDe = c => dados('social_leads').find(l => l.codigo === c);
const msgsDe = c => dados('social_msgs').filter(m => m.codigo === c);
const nomeBt = (l, txt) => { const b = bt('ss-nomebt', txt || l.nome, () => abrirFicha(l.codigo, b)); b.dataset.lead = l.codigo; return b; };
const botoesDecisao = (p, naFicha) => EQUIPE && p.lead ? (() => { const a = bt('ss-bt forte', 'Abrir e registrar', () => abrirFicha(p.codigo, a)), b = bt('ss-bt', ROTULO.parar, () => decidir([p], 'parar', b)); a.dataset.lead = p.codigo; b.setAttribute('aria-label', ROTULO.parar + ': ' + p.nome); return cx('div', 'ss-bts', naFicha ? null : a, b); })() : cx('div', 'ss-bts', ...[p.sim, p.nao].map((k, i) => { const b = bt('ss-bt' + (i ? '' : ' forte'), ROTULO[k], () => decidir([p], k, b)); b.setAttribute('aria-label', ROTULO[k] + ': ' + p.nome); return b; }));
const decidido = d => { const b = bt('ss-bt txt', 'Desfazer', () => desfazer(d, b)); b.setAttribute('aria-label', 'Desfazer a decisão sobre ' + d.nome); return cx('div', 'ss-bts', el('span', 'ss-tag conversa', ROTULO[d.decisao] || d.decisao), d.estado === 'feito' ? el('span', 'ss-meta', 'Feito pela Íris' + (d.nota ? ': ' + d.nota : '')) : b); };
const fio = ms => cx('div', 'ss-fio', ...ms.map(m => {
  const b = el('div', 'ss-msg ' + (m.quem === 'Lead' ? 'lead' : 'nossa'));
  b.append(el('small', '', [m.quem === 'Lead' ? 'Lead' : 'NX1', m.tipo, dia(m.data)].join(' · ')), el('p', m.texto ? '' : 'sem', m.texto || 'O texto não foi guardado no registro.'));
  if (m.nota) b.appendChild(el('small', '', m.nota));
  if (/^https:\/\//.test(m.link || '')) { const a = el('a', '', 'Abrir o post ↗'); a.href = m.link; a.target = '_blank'; a.rel = 'noopener'; b.appendChild(a); }
  return b;
}));
const ficha2 = pares => { const dl = el('dl', 'ss-dados'); pares.filter(p => p[1]).forEach(([a, b]) => dl.append(el('dt', '', a), el('dd', '', b))); return dl; };
const cartaoNota = (n, comNome) => {
  const quando = n.lembrar_em ? (n.feito ? 'lembrete concluído' : 'lembrar ' + (emDias(n.lembrar_em) < 0 ? 'desde ' : 'em ') + dia(n.lembrar_em)) : '';
  const l = leadDe(n.codigo), esq = el('div'); if (comNome && l) esq.appendChild(nomeBt(l));
  esq.append(el('p', '', n.texto), el('small', '', ['anotado em ' + dia(n.em), quando].filter(Boolean).join(' · ')));
  const acoes = el('div', 'ss-bts');
  if (n.lembrar_em && !n.feito) { const f = bt('ss-bt', 'Feito', () => gravar(db => db.doc('data/team/social_notas/' + n.id).update({feito: true}), f)); acoes.appendChild(f); }
  if (!comNome) { const x = bt('ss-bt txt', 'Apagar', () => { if (x.dataset.certeza) gravar(db => db.doc('data/team/social_notas/' + n.id).delete(), x); else { x.dataset.certeza = '1'; x.textContent = 'Apagar mesmo?'; } }); acoes.appendChild(x); }
  return cx('div', 'ss-nota', esq, acoes);
};
const formNota = codigo => {
  const r = rascunhos[codigo] = rascunhos[codigo] || {texto: '', data: ''};
  const t = el('textarea'); t.placeholder = 'Ex.: conheço o sócio, falar do evento de janeiro'; t.setAttribute('aria-label', 'Nova anotação'); t.value = r.texto; t.dataset.foco = 'nota-' + codigo;
  const d = el('input'); d.type = 'date'; d.min = hojeISO(); d.value = r.data; d.dataset.foco = 'data-' + codigo;
  const s = bt('ss-bt forte', 'Guardar', async () => {
    const texto = t.value.trim(); if (!texto) { t.focus(); return; }
    if (d.value && !d.validity.valid) { avisar('A data do lembrete precisa ser de hoje em diante.'); return; }
    const data = d.value; rascunhos[codigo] = {texto: '', data: ''}; // limpa antes: gravar já redesenha a ficha
    if (!await gravar(db => db.collection('data/team/social_notas').add({codigo, texto: texto.slice(0, 2000), em: new Date().toISOString(), ...(data ? {lembrar_em: data} : {})}), s)) rascunhos[codigo] = {texto, data};
    desenhar();
  });
  t.addEventListener('input', () => { rascunhos[codigo].texto = t.value; lembrar(); }); d.addEventListener('change', () => { rascunhos[codigo].data = d.value; lembrar(); });
  return cx('div', 'ss-form', t, cx('div', '', cx('label', '', 'Lembrar em', d), s));
};
const montarFicha = l => {
  const f = el('div', 'ss-ficha'), ms = msgsDe(l.codigo), p = pendencias().find(x => x.id === idDe(l.codigo)), d = p && decisao(p.id), nt = notasDe(l.codigo);
  f.append(cx('div', 'ss-cab', tagEtapa(l.etapa), el('span', 'ss-tag', l.publico), !EQUIPE && l.vendedor && el('span', 'ss-tag convite', 'Com ' + l.vendedor)), cx('div', '', el('h3', '', l.nome), el('p', 'ss-meta', [l.setor, l.cidade, l.ultimo ? 'último contato ' + dia(l.ultimo) + ' (' + faz(l.ultimo) + ')' : 'ainda sem contato'].filter(Boolean).join(' · '))));
  const passo = cx('div', 'ss-passo' + (p && !d ? ' voce' : ''), el('b', '', 'Próximo passo · ' + (d ? 'Decidido por você' : rotBola(l))), l.passo);
  if (p) passo.appendChild(d ? decidido(d) : botoesDecisao(p, true)); f.appendChild(passo);
  const falar = null;
  let op = null; if (['Convite enviado', 'Reunião'].includes(l.etapa) && window.nxOportunidade) { op = bt('ss-bt', 'Abrir oportunidade', () => { fecharFicha(false); window.nxOportunidade({empresa: l.nome, instagram: l.instagram || '', segmento: l.setor || '', cidade: l.cidade || ''}); }); op.title = 'Abre a ficha desta empresa no Marketing Intelligence'; }
  f.appendChild(cx('div', 'ss-bts', link('Instagram ' + (l.instagram || '') + ' ↗', l.perfil), link('Site ↗', l.site), falar, op));
  f.appendChild(el('h4', '', ms.length ? 'Conversa (' + plural(ms.length, 'mensagem', 'mensagens') + ')' : 'Conversa'));
  const curta = ms.length > 6 && !limites['fio' + l.codigo]; if (curta) f.appendChild(cx('div', '', bt('ss-bt', 'Ver as ' + (ms.length - 5) + ' mensagens anteriores', () => { limites['fio' + l.codigo] = 1; desenhar(); })));
  f.appendChild(ms.length ? fio(curta ? ms.slice(-5) : ms) : el('p', 'ss-vazio', 'Nada foi escrito para este lead ainda.'));
  if (window.nxRegistro) f.append(...window.nxRegistro(l)); // só no painel do comercial: registrar o que enviou e o que o lead respondeu
  f.append(el('h4', '', 'Suas anotações'), ...(EQUIPE ? [el('p', 'ss-meta', 'O Alexandre também lê estas anotações.')] : []), ...nt.map(n => cartaoNota(n)), formNota(l.codigo));
  f.append(el('h4', '', 'Dados'), ficha2([['Dono(a)', l.dono], ['Porte', l.porte], ['Assunto para puxar', l.gancho], ['Motivo', l.motivo], ['Lista', l.lote], ['Vendedor', !EQUIPE && l.vendedor], ['Quem trouxe', l.trazido && l.trazido.por + (l.trazido.em ? ', em ' + dia(l.trazido.em) : '')], ['Código no funil', l.codigo]]));
  return f;
};
const montarAchado = b => {
  const f = el('div', 'ss-ficha'), p = pendencias().find(x => x.id === chaveBusca(b)), d = p && decisao(p.id), resto = String(b.situacao).split(':').slice(1).join(':').trim();
  f.append(cx('div', 'ss-cab', el('span', 'ss-tag', 'Achado no Google'), el('span', 'ss-tag', 'Sinal ' + b.forca)), cx('div', '', el('h3', '', b.nome), el('p', 'ss-meta', [b.setor, b.cidade].filter(Boolean).join(' · '))));
  if (p) f.appendChild(cx('div', 'ss-passo' + (d ? '' : ' voce'), el('b', '', d ? 'Decidido por você' : 'Você decide'), 'Entrar na fila aprova só o nome. O primeiro contato é um comentário em post recente, sem oferta.', d ? decidido(d) : botoesDecisao(p)));
  f.appendChild(cx('div', 'ss-bts', link('Instagram ↗', b.perfil), link('Site ↗', b.site), b.fonte !== b.site && link('Onde foi visto ↗', b.fonte)));
  f.appendChild(ficha2([['O que chamou atenção', b.sinal], ['Situação', situacaoCurta(b) + (resto ? ': ' + resto : '')], ['Dono(a)', b.dono], ['Último post', b.ultimo_post === 'privado' ? 'perfil fechado' : dia(b.ultimo_post)], ['Observação', b.obs], ['Visto em', dia(b.visto_em)], ['Código no funil', b.na_fila]]));
  return f;
};
const situacaoCurta = b => { const cab = String(b.situacao).split(':')[0], d = decisao(chaveBusca(b)); return b.na_fila ? 'Na fila, aprovado' : /^PODE/.test(cab) ? (d ? ROTULO[d.decisao] : 'Você decide') : /^FALTA/.test(cab) ? 'Falta o Instagram' : cab.charAt(0) + cab.slice(1).toLowerCase(); };

// ---- Ficha na lateral: a mesma para qualquer lugar da tela ----
const gaveta = el('div', 'ss-gaveta'); gaveta.id = 'ss-gaveta'; gaveta.setAttribute('role', 'dialog'); gaveta.setAttribute('aria-label', 'Ficha do lead'); gaveta.popover = 'manual';
const gTopo = el('header', '', 'Ficha'), gFecha = bt('ss-bt', 'Fechar', () => fecharFicha(true)), gCorpo = el('div'); gTopo.appendChild(gFecha); gaveta.append(gTopo, gCorpo); painel.appendChild(gaveta);
const visivel = () => { try { return gaveta.matches(':popover-open'); } catch (e) { return false; } };
const pintarGaveta = () => { if (!naGaveta) return; const x = naGaveta.achado ? dados('social_busca').find(b => chaveBusca(b) === naGaveta.achado) : leadDe(naGaveta.codigo); if (x) comFoco(gCorpo, () => gCorpo.replaceChildren(naGaveta.achado ? montarAchado(x) : montarFicha(x))); };
const mostrar = (alvo, origem) => { naGaveta = alvo; deOnde = origem || null; pintarGaveta(); if (!visivel()) try { gaveta.showPopover(); } catch (e) {} gaveta.scrollTop = 0; gFecha.focus({preventScroll: true}); lembrar(); };
const abrirFicha = (codigo, origem) => mostrar({codigo}, origem);
function fecharFicha(devolve) { if (visivel()) gaveta.hidePopover(); naGaveta = null; lembrar(); if (devolve && deOnde && deOnde.isConnected) deOnde.focus({preventScroll: true}); }
document.addEventListener('pointerdown', e => { if (visivel() && !gaveta.contains(e.target) && !(e.target.closest && e.target.closest('[data-lead]'))) fecharFicha(false); });
document.addEventListener('keydown', e => {
  if (painel.hidden || !painel.isConnected) return;
  if (e.key === 'Escape' && visivel()) { fecharFicha(true); return; }
  if (e.key === '/' && !e.metaKey && !e.ctrlKey && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName) && !(e.target || {}).isContentEditable) { e.preventDefault(); document.getElementById('ss-busca').focus(); }
});
// Redesenhar não pode apagar o que ele está digitando nem perder o lugar do teclado.
const comFoco = (onde, fn) => { const a = document.activeElement, k = a && onde.contains(a) && a.dataset.foco, p = k && a.selectionStart; fn(); if (!k) return; const n = onde.querySelector('[data-foco="' + CSS.escape(k) + '"]'); if (n) { n.focus({preventScroll: true}); if (p != null) try { n.setSelectionRange(p, p); } catch (e) {} } };

// ---- Hoje ----
const irParaLeads = f => { Object.keys(filtro).forEach(k => { filtro[k] = ''; }); Object.assign(filtro, f); modo = 'lista'; limite = 40; trocar('leads'); };
const funil = () => {
  const R = dados('social_resumo'); const c = el('div', 'ss-funil'); c.id = 'ss-funil'; c.dataset.source = 'social_resumo';
  const nota = [() => 'empresas e médicos', r => pct(r[1].n, r[0].n) + ' das listas', r => pct(r[2].n, r[1].n) + ' dos abordados', r => pct(r[3].n, r[2].n) + ' de quem respondeu', () => 'meta: 1 por semana'];
  const vai = [{}, {bola: 'abordados'}, {bola: 'responderam'}, {bola: 'convidados'}, {etapa: 'Reunião'}];
  R.forEach((r, k) => { const n = el('b', '', String(r.n)); n.dataset.field = 'n'; n.dataset.row = k; const b = bt('', null, () => irParaLeads(vai[k])); b.append(el('span', '', r.item), n, el('small', '', nota[k](R))); c.appendChild(b); });
  return c;
};
const verHoje = () => {
  const E = dados('social_estado')[0] || {}, L = dados('social_leads'), ab = abertas(), feitas = dados('social_decisoes').filter(d => d.estado !== 'feito' && (!EQUIPE || (d.decisao === 'parar' && leadDe(d.codigo)))), lem = lembretes(), vencidos = lem.filter(n => emDias(n.lembrar_em) <= 0), futuros = lem.filter(n => emDias(n.lembrar_em) > 0);
  const A = el('div', 'ss-col'), B = el('div', 'ss-col');
  const voce = cx('section', 'ss-bloco', cx('h3', '', EQUIPE ? 'Com você agora' : 'Só você resolve'), el('p', 'ss-sub', EQUIPE ? 'Fale com o lead pelo seu próprio perfil e registre aqui o que enviou e o que ele respondeu.' : 'Um clique grava a decisão. A Íris cumpre na primeira rodada em que estiver ligada.')); voce.id = 'ss-voce'; voce.dataset.source = 'social_leads social_busca social_decisoes';
  if (E.pausada && claude.admin) voce.appendChild(cx('div', 'ss-lin', cx('div', '', el('span', 'ss-nomebt', 'Religar a frente' + (E.volta_em ? ' na ' + semana(E.volta_em) + ', ' + dia(E.volta_em).slice(0, 5) : '')), el('p', '', 'As rotinas da Íris estão desligadas. Quem liga é você, no agendador do Mac mini. Sem isso nada sai, mesmo com tudo decidido aqui.'))));
  // Várias perguntas iguais viram uma só, com a opção de abrir nome por nome.
  const grupos = new Map(); ab.forEach(p => { const k = p.lead ? p.texto : p.id; grupos.set(k, [...(grupos.get(k) || []), p]); });
  [...grupos.values()].sort((a, b) => a.length - b.length).forEach(g => {
    if (EQUIPE || g.length < 3) { g.forEach(p => { const n = p.lead ? nomeBt(p.lead) : bt('ss-nomebt', p.nome, () => mostrar({achado: p.id}, n)); n.dataset.lead = p.id; voce.appendChild(cx('div', 'ss-lin', cx('div', '', n, el('p', 'ss-meta', p.meta), el('p', '', p.texto)), botoesDecisao(p))); }); return; }
    const todos = cx('div', 'ss-bts', ...['retomar', 'parar'].map((k, i) => { const b = bt('ss-bt' + (i ? '' : ' forte'), k === 'retomar' ? 'Retomar os ' + g.length : 'Deixar parados', () => decidir(g, k, b)); return b; }));
    const cada = el('details'); cada.open = !!limites.grupo; cada.addEventListener('toggle', () => { limites.grupo = cada.open; });
    cada.append(el('summary', 'ss-meta', 'Decidir um por um'), ...g.map(p => cx('div', 'ss-lin', cx('div', '', nomeBt(p.lead), el('p', 'ss-meta', p.meta)), botoesDecisao(p)))); cada.style.flexBasis = '100%';
    voce.appendChild(cx('div', 'ss-lin', cx('div', '', el('span', 'ss-nomebt', g.length + ' médicos já conversaram com você e estão sem plano'), el('p', '', 'O plano de janeiro não trata dos médicos. Retomar é, no máximo, um comentário em post novo de cada um.')), todos, cada));
  });
  if (!ab.length && (EQUIPE || !E.pausada)) voce.appendChild(el('p', 'ss-vazio', 'Nada esperando você agora.'));
  A.appendChild(voce);
  if (vencidos.length || futuros.length) { const s = cx('section', 'ss-bloco', cx('h3', '', 'Lembretes'), el('p', 'ss-sub', vencidos.length ? plural(vencidos.length, 'para hoje', 'para hoje') : 'Nenhum para hoje. Os próximos:'), cx('div', 'ss-fio', ...[...vencidos, ...futuros].map(n => cartaoNota(n, true)))); s.id = 'ss-lembretes'; s.dataset.source = 'social_notas'; A.appendChild(s); }
  if (feitas.length) { const s = cx('section', 'ss-bloco', cx('h3', '', EQUIPE ? 'Você deixou parado' : 'Decidido, esperando a Íris'), el('p', 'ss-sub', EQUIPE ? 'Desfaça para o lead voltar à sua lista.' : 'Dá para desfazer enquanto ela não cumpriu.'), ...feitas.map(d => cx('div', 'ss-lin', cx('div', '', el('b', 'ss-nomebt', d.nome), el('p', 'ss-meta', 'decidido em ' + dia(d.em))), decidido(d)))); s.id = 'ss-decididas'; s.dataset.source = 'social_decisoes'; A.appendChild(s); }
  const ordemAcao = ['Conferir a caixa', '2º comentário', '1º comentário', 'Conferir o perfil de novo', 'Lote 2, depois do Lote 1', 'Achados aprovados, depois do Lote 2'], ac = [...new Set(L.filter(l => l.bola === 'iris').map(l => l.acao))].sort((a, b) => ordemAcao.indexOf(a) - ordemAcao.indexOf(b));
  const iris = cx('section', 'ss-bloco', el('h3', '', 'A Íris faz' + (E.pausada && E.volta_em ? ', a partir de ' + dia(E.volta_em).slice(0, 5) : '')), el('p', 'ss-sub', 'Nesta ordem, até 6 comentários por dia. Clique para ver os nomes.'), ...ac.map(a => { const b = bt('ss-acao', null, () => irParaLeads({acao: a})); b.append(el('span', '', a), el('b', '', String(L.filter(l => l.acao === a && l.bola === 'iris').length))); return b; })); iris.id = 'ss-iris'; iris.dataset.source = 'social_leads'; if (!EQUIPE) B.appendChild(iris);
  if (window.nxTrazer) B.append(window.nxTrazer());
  const esp = L.filter(l => l.bola === 'lead').sort((a, b) => String(b.ultimo).localeCompare(String(a.ultimo)));
  const s = cx('section', 'ss-bloco', el('h3', '', 'Esperando o lead'), el('p', 'ss-sub', 'Nada a fazer até a pessoa escrever.'), ...esp.map(l => cx('div', 'ss-lin', cx('div', '', nomeBt(l), el('p', 'ss-meta', l.etapa + ' · ' + faz(l.ultimo))))), !esp.length && el('p', 'ss-vazio', 'Ninguém nesta situação.')); s.id = 'ss-esperando'; s.dataset.source = 'social_leads'; B.appendChild(s);
  return [cx('div', 'ss-hoje', A, B)];
};

// ---- Conversas ----
const ultimaFala = l => { const m = msgsDe(l.codigo).filter(x => x.tipo !== 'Resposta automática do lead' && x.texto).pop(); return m ? (m.quem === 'Lead' ? '' : 'NX1: ') + m.texto.replace(/@alexandre\.oliveira\.sousa\s*/g, '') : 'Texto não guardado'; };
const verConversas = () => {
  const todos = dados('social_leads').filter(l => l.respondeu && l.etapa !== 'Saiu da fila').sort((a, b) => String(b.ultimo).localeCompare(String(a.ultimo))), ab = new Set(abertas().map(p => p.codigo));
  const F = {'Todas': () => true, 'Empresas': l => l.publico !== 'Médicos', 'Médicos': l => l.publico === 'Médicos', 'Decidir': l => ab.has(l.codigo)};
  const v = todos.filter(F[noConversas]); if (!v.some(l => l.codigo === escolhido)) escolhido = v[0] && v[0].codigo;
  const seg = segmento(Object.keys(F), noConversas, n => { noConversas = n; desenhar(); }, n => todos.filter(F[n]).length, 'conv');
  const largo = () => window.matchMedia('(min-width:64.01rem)').matches;
  const lst = cx('div', 'ss-rolo', ...v.map(l => { const b = bt('ss-conv', null, () => { escolhido = l.codigo; if (largo()) { desenhar(); const r = corpo.querySelector('.ss-caixa>.ss-rolo'); if (r) r.scrollTop = 0; } else abrirFicha(l.codigo, b); }); b.dataset.foco = 'c-' + l.codigo; b.dataset.lead = l.codigo; b.setAttribute('aria-current', String(largo() && l.codigo === escolhido)); b.append(cx('span', '', el('b', '', l.nome), el('small', '', faz(l.ultimo))), el('em', '', ultimaFala(l)), cx('span', 'ss-cab', cx('span', 'ss-cab', tagEtapa(l.etapa), ab.has(l.codigo) && el('span', 'ss-tag voce', EQUIPE ? 'Com você' : 'Você decide')))); return b; }), !v.length && el('p', 'ss-vazio', 'Nenhuma conversa neste filtro.'));
  lst.id = 'ss-lista-conversas'; const l = leadDe(escolhido), dir = el('div', 'ss-rolo'); if (l) dir.appendChild(montarFicha(l));
  const c = cx('div', 'ss-caixa', cx('div', 'ss-lado', cx('div', 'ss-filtros', seg), lst), dir); c.id = 'ss-conversas'; c.dataset.source = 'social_leads social_msgs'; return [c];
};
const segmento = (nomes, atual, muda, conta, chave) => { const s = el('div', 'ss-seg'); if (chave === 'modo') s.style.flexWrap = 'wrap'; s.setAttribute('role', 'group'); nomes.forEach(n => { const b = bt('', n, () => muda(n)); b.dataset.foco = chave + '-' + n; if (conta) b.appendChild(el('span', 'ss-n', String(conta(n)))); b.setAttribute('aria-pressed', String(n === atual)); s.appendChild(b); }); return s; };

// ---- Leads ----
const PASSOU = {abordados: ['Já abordados', l => l.comentado], responderam: ['Responderam', l => l.respondeu], convidados: ['Receberam convite', l => l.convidado]};
const setorDe = l => String(l.setor || '').split('(')[0].trim();
const cidadeDe = l => String(l.cidade || '').split('/')[0].trim();
const passa = (l, menos) => (menos === 'publico' || !filtro.publico || l.publico === filtro.publico) && (menos === 'etapa' || !filtro.etapa || l.etapa === filtro.etapa) && (menos === 'setor' || !filtro.setor || setorDe(l) === filtro.setor) && (menos === 'cidade' || !filtro.cidade || cidadeDe(l) === filtro.cidade) && (!filtro.acao || (l.acao === filtro.acao && l.bola === 'iris')) && (!filtro.bola || PASSOU[filtro.bola][1](l));
const escolha = (k, titulo, valor) => { const s = el('select', 'dash-select'), L = dados('social_leads').filter(l => passa(l, k)), c = {}; L.forEach(l => { const x = valor(l); if (x) c[x] = (c[x] || 0) + 1; }); if (filtro[k] && !c[filtro[k]]) c[filtro[k]] = 0; const nomes = k === 'etapa' ? ETAPAS.map(e => e[0]).filter(e => e in c) : Object.keys(c).sort((a, b) => a.localeCompare(b, 'pt-BR')); s.append(new Option(titulo, ''), ...nomes.map(n => new Option(n + ' (' + c[n] + ')', n))); s.value = filtro[k]; s.setAttribute('aria-label', titulo); s.dataset.foco = 'f-' + k; s.addEventListener('change', () => { filtro[k] = s.value; limite = 40; desenhar(); }); return s; };
const cartao = l => { const b = bt('ss-ct', null, () => abrirFicha(l.codigo, b)); b.dataset.lead = l.codigo; b.append(el('b', '', l.nome), el('small', '', [l.setor, cidadeDe(l)].filter(Boolean).join(' · ')), el('small', '', l.ultimo ? 'último contato ' + faz(l.ultimo) : 'ainda sem contato')); if (l.bola === (EQUIPE ? 'equipe' : 'voce') && !decisao(idDe(l.codigo))) b.appendChild(el('span', 'ss-tag voce', EQUIPE ? 'Com você' : 'Você decide')); if (!EQUIPE && l.vendedor) b.appendChild(el('span', 'ss-tag convite', 'Com ' + l.vendedor)); return b; };
const verLeads = () => {
  const L = dados('social_leads'), B = dados('social_busca'), v = L.filter(l => passa(l)), saida = [];
  const nomes = {quadro: 'Quadro', lista: 'Lista', achados: 'Achados'}, seg = segmento(Object.values(nomes), nomes[modo], n => { modo = Object.keys(nomes).find(k => nomes[k] === n); desenhar(); }, n => n === 'Achados' ? B.length : v.length, 'modo');
  const barra = cx('div', 'ss-filtros', seg);
  if (modo !== 'achados') {
    barra.append(escolha('publico', 'Todos os públicos', l => l.publico), escolha('etapa', 'Todas as etapas', l => l.etapa), escolha('setor', 'Todos os setores', setorDe), escolha('cidade', 'Todas as cidades', cidadeDe));
    const extra = filtro.acao ? 'Íris: ' + filtro.acao : filtro.bola ? PASSOU[filtro.bola][0] : '';
    if (extra) barra.appendChild(el('span', 'ss-tag convite', extra));
    if (Object.values(filtro).some(Boolean)) barra.appendChild(bt('ss-bt txt', 'Limpar filtros', () => { Object.keys(filtro).forEach(k => { filtro[k] = ''; }); desenhar(); }));
  }
  saida.push(barra);
  if (modo === 'achados') {
    const E = dados('social_estado')[0] || {}, s = cx('section', 'ss-bloco', el('h3', '', 'Empresas achadas no Google'), el('p', 'ss-sub', plural(E.buscas || 0, 'busca feita', 'buscas feitas') + ', US$ ' + Number(E.custo_usd || 0).toFixed(2).replace('.', ',') + ' até agora.'), ...[...B].sort((a, b) => /^PODE/.test(b.situacao) - /^PODE/.test(a.situacao)).map(b => { const k = chaveBusca(b), n = bt('ss-nomebt', b.nome, () => mostrar({achado: k}, n)); n.dataset.lead = k; const p = pendencias().find(x => x.id === k), d = decisao(k), curta = situacaoCurta(b); return cx('div', 'ss-lin', cx('div', '', n, el('p', 'ss-meta', [b.setor, b.cidade, 'sinal ' + b.forca].filter(Boolean).join(' · ')), el('p', '', b.sinal)), p && !d ? botoesDecisao(p) : d ? decidido(d) : el('span', 'ss-tag' + (b.na_fila ? ' conversa' : ''), curta)); }));
    s.id = 'ss-achados'; s.dataset.source = 'social_busca'; saida.push(s); return saida;
  }
  if (!v.length) { saida.push(el('p', 'ss-vazio', 'Nenhum lead com estes filtros.')); return saida; }
  if (modo === 'quadro') {
    const cols = ETAPAS.map(e => e[0]).filter(e => fora || !['Pulado', 'Saiu da fila'].includes(e) || filtro.etapa === e), q = el('div', 'ss-quadro2'); q.id = 'ss-quadro'; q.dataset.source = 'social_leads';
    cols.forEach(e => { const d = v.filter(l => l.etapa === e).sort((a, b) => String(b.ultimo || '').localeCompare(String(a.ultimo || ''))), max = limites[e] || 8, p = cx('section', 'ss-pilha', cx('h3', '', e, el('span', 'ss-n', String(d.length))), ...d.slice(0, max).map(cartao)); if (d.length > max) p.appendChild(bt('ss-bt', 'Mais ' + Math.min(20, d.length - max), () => { limites[e] = max + 20; desenhar(); })); if (!d.length) p.appendChild(el('p', 'ss-vazio', e === 'Reunião' ? 'Nenhuma ainda.' : 'Ninguém aqui.')); q.appendChild(p); });
    const escondidos = v.filter(l => ['Pulado', 'Saiu da fila'].includes(l.etapa)).length; saida.push(q); if (escondidos && !filtro.etapa) saida.push(cx('div', '', bt('ss-bt', fora ? 'Esconder quem saiu' : 'Mostrar quem foi pulado ou saiu (' + escondidos + ')', () => { fora = !fora; desenhar(); }))); return saida;
  }
  const COL = [['nome', 'Nome'], ['etapa', 'Etapa'], ['ultimo', 'Último contato'], ['passo', 'Próximo passo']], [k, s] = ordem, vale = l => k === 'etapa' ? ETAPAS.findIndex(e => e[0] === l.etapa) : String(l[k] || '');
  const ord = [...v].sort((a, b) => { const x = vale(a), y = vale(b); return s * (typeof x === 'number' ? x - y : x.localeCompare(y, 'pt-BR')); });
  const tr = el('tr'); COL.forEach(([c, n]) => { const th = el('th'), b = bt('', n + (c === k ? (s > 0 ? ' ↑' : ' ↓') : ''), () => { ordem = [c, c === k ? -s : c === 'ultimo' ? -1 : 1]; desenhar(); }); b.dataset.foco = 'o-' + c; th.setAttribute('aria-sort', c === k ? (s > 0 ? 'ascending' : 'descending') : 'none'); th.appendChild(b); tr.appendChild(th); });
  const tb = cx('tbody', '', ...ord.slice(0, limite).map(l => { const r = el('tr'); r.dataset.abre = '1'; r.dataset.lead = l.codigo; const n = nomeBt(l); r.append(cx('td', '', n, el('small', '', [l.setor, l.cidade].filter(Boolean).join(' · '))), cx('td', '', tagEtapa(l.etapa)), cx('td', '', l.ultimo ? faz(l.ultimo) : 'sem contato'), el('td', '', l.passo)); r.addEventListener('click', e => { if (!e.target.closest('button')) abrirFicha(l.codigo, n); }); return r; }));
  const t = cx('table', 'ss-tab lst', cx('thead', '', tr), tb), bl = cx('div', 'ss-bloco', t); bl.id = 'ss-todos'; bl.dataset.source = 'social_leads'; saida.push(bl);
  if (ord.length > limite) saida.push(cx('div', '', bt('ss-bt', 'Mostrar mais ' + Math.min(40, ord.length - limite), () => { limite += 40; desenhar(); }))); return saida;
};

// ---- Resultados ----
const verResultados = () => {
  const P = dados('social_publicos'), M = dados('social_meses'), T = dados('social_tamanho'), E = dados('social_estado')[0] || {}, nm = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  const cel = (n, campo, k, extra) => { const td = el('td', 'num'), s = el('span', '', String(n)); s.dataset.field = campo; s.dataset.row = k; td.appendChild(s); if (extra) td.appendChild(el('small', '', extra)); return td; };
  const cabeca = ns => cx('thead', '', cx('tr', '', ...ns.map((n, i) => el('th', i ? 'num' : '', n))));
  const t1 = cx('table', 'ss-tab', cabeca(['Público', 'Abordados', 'Responderam', 'Convites', 'Reuniões']), cx('tbody', '', ...P.map((p, k) => cx('tr', '', el('td', '', p.publico), cel(p.abordados, 'abordados', k), cel(p.responderam, 'responderam', k, pct(p.responderam, p.abordados)), cel(p.convites, 'convites', k, pct(p.convites, p.responderam)), cel(p.reunioes, 'reunioes', k))))); t1.dataset.source = 'social_publicos';
  const t2 = cx('table', 'ss-tab', cabeca(['Primeiro comentário', 'Contas', 'Responderam']), cx('tbody', '', ...T.map((p, k) => cx('tr', '', el('td', '', p.grupo), cel(p.contas, 'contas', k), cel(p.responderam, 'responderam', k, p.contas ? pct(p.responderam, p.contas) : 'sem dados ainda'))))); t2.dataset.source = 'social_tamanho';
  const max = Math.max(1, ...M.map(m => m.enviados)), g = el('div', 'ss-meses'); g.dataset.source = 'social_meses'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Enviados e respostas em cada mês');
  M.forEach((m, k) => { const par = el('div', 'ss-par'); [['enviados', ''], ['respostas', 'r']].forEach(([c, cls]) => { const n = el('span', '', String(m[c])); n.dataset.field = c; n.dataset.row = k; const i = el('i'); i.style.height = m[c] / max * 85 + '%'; par.appendChild(cx('div', cls, n, i)); }); g.appendChild(cx('div', 'ss-mes', par, nm[+m.mes.slice(5) - 1] + '/' + m.mes.slice(2, 4))); });
  const parados = M.filter(m => !m.enviados).length, R = dados('social_resumo');
  const b1 = cx('section', 'ss-bloco', el('h3', '', 'Empresas ou médicos: quem responde mais'), el('p', 'ss-sub', 'A porcentagem compara com a coluna anterior.'), t1);
  const b2 = cx('section', 'ss-bloco', el('h3', '', 'Ritmo mês a mês'), cx('div', 'ss-leg', cx('span', '', el('i'), 'Enviados pela NX1'), cx('span', 'r', el('i'), 'Respostas de pessoas')), g, parados > 0 && el('p', 'ss-sub', plural(parados, 'mês sem nenhum envio', 'meses sem nenhum envio') + ' no período.'));
  const b3 = cx('section', 'ss-bloco', el('h3', '', 'Comentário curto ou longo, nas empresas'), el('p', 'ss-sub', 'Teste de 04 a 15/01/2027. Continua se mais de 15% das contas responderem. São poucas contas: é pista, não prova.'), t2);
  const b4 = cx('section', 'ss-bloco', el('h3', '', 'Como ler os números'), el('p', 'ss-vazio', 'Abordado recebeu ao menos um comentário ou mensagem nossa. Respondeu é uma pessoa que escreveu de volta: curtida e resposta automática não contam. Convite é o chamado, no privado, para uma conversa de 20 minutos.'), el('p', 'ss-vazio', 'Em ' + (E.mensagens_sem_texto || 0) + ' registros antigos só ficou guardado que a mensagem existiu. Outras ' + (E.caixa_fora || 0) + ' mensagens de fora das listas não entram aqui.'));
  return [R.length ? funil() : null, cx('div', 'ss-duas', cx('div', 'ss-col', b1, b3), cx('div', 'ss-col', b2, b4))].filter(Boolean);
};

// ---- Busca única: nomes, conversas, anotações e achados ----
const marcado = (texto, q) => { const s = String(texto), i = [...s].map(c => semAcento(c)[0] || ' ').join('').indexOf(q), a = [...s]; if (i < 0) return [s.length > 130 ? s.slice(0, 130) + '…' : s]; const de = Math.max(0, i - 45), n = [...q].length; return [(de ? '…' : '') + a.slice(de, i).join(''), el('mark', 'ss-achou', a.slice(i, i + n).join('')), a.slice(i + n, i + n + 80).join('') + (a.length > i + n + 80 ? '…' : '')]; };
const verBusca = frase => {
  const r = [], palavras = frase.split(/\s+/), tem = s => palavras.every(p => s.includes(p));
  dados('social_leads').forEach(l => {
    const tudo = semAcento([l.nome, l.instagram, l.codigo, l.dono, l.setor, l.cidade, l.passo, l.gancho, ...msgsDe(l.codigo).map(x => x.texto), ...notasDe(l.codigo).map(x => x.texto)].join(' ')); if (!tem(tudo)) return;
    const q = tudo.includes(frase) ? frase : palavras[0], campos = [l.nome, l.instagram, l.codigo, l.dono, l.setor, l.cidade, l.passo, l.gancho], k = campos.findIndex(c => semAcento(c).includes(q)), m = msgsDe(l.codigo).filter(x => semAcento(x.texto).includes(q)).pop(), n = notasDe(l.codigo).find(x => semAcento(x.texto).includes(q));
    const b = nomeBt(l); if (k === 0) b.replaceChildren(...marcado(l.nome, q));
    const p = k > 0 ? cx('p', '', ['', '', 'Código ', 'Dono(a): ', '', '', 'Próximo passo: ', 'Assunto: '][k], ...marcado(campos[k], q)) : k < 0 && (m || n) ? cx('p', '', m ? (m.quem === 'Lead' ? 'O lead escreveu: ' : 'A NX1 escreveu: ') : 'Sua anotação: ', ...marcado((m || n).texto, q)) : null;
    r.push([k === 0 ? 0 : k > 0 ? 1 : 2, l.ultimo || '', cx('div', 'ss-lin', cx('div', '', b, el('p', 'ss-meta', [l.setor, l.cidade, l.ultimo && 'último contato ' + faz(l.ultimo)].filter(Boolean).join(' · ')), p), tagEtapa(l.etapa))]);
  });
  dados('social_busca').filter(b => !b.na_fila && tem(semAcento([b.nome, b.setor, b.cidade, b.dono, b.sinal, b.obs].join(' ')))).forEach(b => { const k = chaveBusca(b), n = bt('ss-nomebt', b.nome, () => mostrar({achado: k}, n)); n.dataset.lead = k; r.push([tem(semAcento(b.nome)) ? 0 : 3, '', cx('div', 'ss-lin', cx('div', '', n, el('p', 'ss-meta', [b.setor, b.cidade].filter(Boolean).join(' · ')), el('p', '', b.sinal)), el('span', 'ss-tag', 'Achado no Google'))]); });
  r.sort((a, b) => a[0] - b[0] || b[1].localeCompare(a[1]));
  const s = cx('section', 'ss-bloco', el('h3', '', r.length ? plural(r.length, 'resultado', 'resultados') : 'Nada encontrado'), el('p', 'ss-sub', r.length ? 'Clique no nome para abrir a ficha.' : 'Tente só uma parte do nome, a cidade ou uma palavra da conversa.'), ...r.slice(0, 40).map(x => x[2]), r.length > 40 && el('p', 'ss-vazio', 'Mostrando 40. Escreva mais para afinar.')); s.id = 'ss-resultado'; s.dataset.source = 'social_leads social_msgs social_busca social_notas'; return [s];
};

// ---- Desenho ----
const VISOES = {hoje: verHoje, conversas: verConversas, leads: verLeads, resultados: verResultados};
const desenhar = () => {
  const E = dados('social_estado')[0], S = dash.data('social_leads'), chip = document.getElementById('ss-chip');
  if (EQUIPE) { chip.hidden = true; } // a pausa é da Íris; quem fala com estes leads é a própria pessoa
  else if (E) {
    const n = E.volta_em ? emDias(E.volta_em) : null, passou = E.pausada && n != null && n < 0;
    chip.className = 'ss-chip' + (!E.pausada ? ' on' : passou ? ' mau' : ''); chip.title = E.estado;
    chip.textContent = !E.pausada ? 'Em andamento' : n == null ? 'Pausada' : passou ? 'Pausada: a volta era em ' + dia(E.volta_em).slice(0, 5) : n === 0 ? 'Pausada: volta hoje' : 'Pausada: volta em ' + plural(n, 'dia', 'dias') + ', ' + semana(E.volta_em) + ' ' + dia(E.volta_em).slice(0, 5);
    const velho = -emDias(E.gerado_em); document.getElementById('ss-medido').textContent = 'Dados de ' + (velho <= 0 ? 'hoje' : dia(E.gerado_em)) + ', ' + String(E.gerado_em).slice(11, 16).replace(':', 'h');
  }
  const nh = abertas().length + lembretes().filter(n => emDias(n.lembrar_em) <= 0).length, a = document.getElementById('ss-n-hoje'); a.textContent = nh; a.hidden = !nh; a.classList.toggle('urg', nh > 0);
  const nc = dados('social_leads').filter(l => l.respondeu && l.etapa !== 'Saiu da fila').length, c = document.getElementById('ss-n-conversas'); c.textContent = nc; c.hidden = !nc;
  document.querySelectorAll('.ss-abas button').forEach(b => { const on = b.dataset.v === visao && !procura; b.setAttribute('aria-selected', String(on)); });
  document.getElementById('ss-limpa').hidden = !procura; corpo.setAttribute('aria-label', procura ? 'Resultado da busca' : visao);
  if (S.status !== 'ok') { corpo.replaceChildren(el('p', 'ss-vazio', S.status === 'error' ? 'Não consegui ler os leads agora. Recarregue a página.' : 'Lendo os leads…')); return; }
  const rol = corpo.querySelector('#ss-lista-conversas'), y = rol && rol.scrollTop, fx = corpo.querySelector('.ss-caixa>.ss-rolo'), yf = fx && fx.scrollTop, qd = corpo.querySelector('#ss-quadro'), xq = qd && qd.scrollLeft;
  corpo.style.cssText = 'display:flex;flex-direction:column;gap:18px;min-width:0';
  comFoco(corpo, () => corpo.replaceChildren(...(procura ? verBusca(procura) : VISOES[visao]())));
  const r2 = corpo.querySelector('#ss-lista-conversas'), f2 = corpo.querySelector('.ss-caixa>.ss-rolo'), q2 = corpo.querySelector('#ss-quadro'); if (r2 && y) r2.scrollTop = y; if (f2 && yf) f2.scrollTop = yf; if (q2 && xq) q2.scrollLeft = xq;
  if (visivel()) pintarGaveta();
  else if (reabrir && !painel.hidden) { const r = reabrir; reabrir = null; mostrar(r); }
  lembrar();
};
function trocar(v) { visao = v; procura = ''; document.getElementById('ss-busca').value = ''; desenhar(); if (painel.getBoundingClientRect().top < -40) painel.scrollIntoView(); }
document.querySelectorAll('.ss-abas button').forEach(b => {
  b.addEventListener('click', () => trocar(b.dataset.v));
  b.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!d) return; const t = [...document.querySelectorAll('.ss-abas button')], n = t[(t.indexOf(b) + d + t.length) % t.length]; n.focus(); trocar(n.dataset.v); });
});
const campo = document.getElementById('ss-busca');
campo.addEventListener('input', () => { const q = semAcento(campo.value.trim()); procura = q.length > 1 ? q : ''; desenhar(); });
campo.addEventListener('keydown', e => { if (e.key === 'Escape') { campo.value = ''; procura = ''; desenhar(); } });
document.getElementById('ss-limpa').addEventListener('click', () => { campo.value = ''; procura = ''; desenhar(); campo.focus(); });
new MutationObserver(() => { if (painel.hidden && visivel()) fecharFicha(false); }).observe(painel, {attributeFilter: ['hidden']});
dash.onData(desenhar);
};
