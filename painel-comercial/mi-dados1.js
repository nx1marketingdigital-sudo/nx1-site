/* Gerado por build_painel.py a partir de src/. Não editar aqui. */
(function(){
/* NX1 Marketing Intelligence — motor de cálculo.
   Funções puras, sem tela. Entrada: { a: respostas, unk: marcadas "não sei", hyp: hipóteses, pre: pré-requisitos }.
   Convenção: null = desconhecido. Nenhum valor desconhecido vira zero em silêncio. */
const Motor = (() => {
  const DIAS = 30.4;
  const n = v => (typeof v === 'number' && isFinite(v)) ? v : null;
  const pos = v => (n(v) !== null && v > 0) ? v : null;
  const div = (x, y) => (x === null || y === null || y === 0) ? null : x / y;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const menor = arr => { const k = arr.filter(v => v !== null); return k.length ? Math.min(...k) : null; };

  /* Referências da casa: agentes/_skills/agente-verba/references/benchmarks.md (17/06/2026).
     Ordem de grandeza, nunca medição auditada. cpl: [baixo, base, alto] da faixa típica no Meta. conv: contato -> cliente (%). */
  const REF = {
    saude:    { nome: 'clínica e saúde local', cpl: [20, 27.5, 35], conv: [5.25, 8, 18] },
    estetica: { nome: 'estética (injetáveis)', cpl: [25, 42.5, 60], conv: [5.25, 8, 18] },
    cirurgia: { nome: 'estética de alto ticket (cirurgia)', cpl: [120, 160, 200], conv: [5.25, 8, 18] },
    imoveis:  { nome: 'imóveis', cpl: [25, 42.5, 60], conv: [1.5, 2.75, 4] },
    prof:     { nome: 'serviços profissionais', cpl: [15, 30, 45], conv: [5.25, 8, 18] },
    local:    { nome: 'serviços locais e comércio', cpl: [15, 25, 35], conv: [5.25, 8, 18] }
  };

  /* Profissões regulamentadas. "\b" não funciona com acento, por isso o texto é normalizado antes. */
  const REG = [
    { id: 'CFP', saude: true, re: /psicolog|psicoterap|neuropsic/, nome: 'psicologia', regras: ['O Código de Ética do psicólogo não permite previsão taxativa de resultado, preço usado como propaganda nem divulgação sensacionalista.', 'Identifique o profissional com nome completo e número do CRP em toda peça.'] },
    { id: 'CFO', saude: true, re: /odonto|dentist|dental|implante dent|ortodon/, nome: 'odontologia', regras: ['Antes e depois é vedado pelo Código de Ética Odontológica, e isso inclui o "durante".', 'Brinde, premiação e sorteio são infração ética (Resolução CFO 271/2025).'] },
    { id: 'COFFITO', saude: true, re: /fisioterap|terapia ocupacional|terapeuta ocupacional/, nome: 'fisioterapia e terapia ocupacional', regras: ['Imagem de paciente, inclusive antes e depois, só com autorização formal prévia (Resolução COFFITO 532/2021).'] },
    { id: 'CFBM', saude: true, re: /biomedic/, nome: 'biomedicina', regras: ['Pacote, promoção e desconto são vedados (Resolução CFBM 330/2020).', 'Antes e depois exige termo assinado e as legendas obrigatórias da norma.'] },
    { id: 'CFN', saude: true, re: /nutricion|nutrolog.*nutri/, nome: 'nutrição', regras: ['Confirme no conselho as regras sobre imagem corporal, antes e depois e promoção de consulta.'] },
    { id: 'COFEN', saude: true, re: /enferm/, nome: 'enfermagem', regras: ['Confirme no conselho as regras sobre imagem de paciente e identificação profissional.'] },
    { id: 'CFFa', saude: true, re: /fonoaud/, nome: 'fonoaudiologia', regras: ['Confirme no conselho as regras sobre imagem de paciente e promessa de resultado.'] },
    { id: 'CFMV', saude: false, re: /veterinar/, nome: 'medicina veterinária', regras: ['Confirme no conselho as regras sobre divulgação de preço, promoção e imagem de procedimento.'] },
    { id: 'CFM', saude: true, re: /medic[oai]|medicina|dermatolog|cardiolog|ginecolog|ortoped|psiquiatr|pediatr|oftalmolog|urolog|endocrin|cirurgi|nutrolog|neurolog|gastro|oncolog|mastolog|otorrino|geriatr|reumatolog/, nome: 'medicina', regras: ['Garantir, prometer ou insinuar bom resultado é vedado (Resolução CFM 2.336/2023, art. 11, XII).', 'Antes e depois isolado em rede social não atende ao formato do art. 14 da mesma resolução.', 'Nome, CRM e, quando houver, RQE precisam aparecer na publicidade.'] },
    { id: 'conselho da profissão', saude: true, re: /clinica|consultorio|saude|terapeut|terapia|estetic|harmoniza|paciente|laborator|hospital/, nome: 'saúde ou estética', regras: ['Identifique qual conselho fiscaliza o profissional responsável e confira a norma de publicidade dele antes de criar anúncio.'] },
    { id: 'OAB', saude: false, re: /advoca|advogad|juridic/, nome: 'advocacia', regras: ['A publicidade é informativa e sóbria: não pode captar clientela nem prometer resultado (Provimento OAB 205/2021).'] },
    { id: 'CFC', saude: false, re: /contab|contador/, nome: 'contabilidade', regras: ['Confirme no conselho as regras sobre comparação com concorrentes e divulgação de honorários.'] },
    { id: 'CRECI', saude: false, re: /imobiliari|corretor(a)? de imove|imoveis/, nome: 'corretagem de imóveis', regras: ['O número do CRECI precisa aparecer em todo anúncio.'] }
  ];
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  function regulado(a) {
    if (a.regulamentada === 'nao') return null;
    const t = norm([a.segmento, a.produto, a.nome].join(' '));
    let r = REG.find(x => x.re.test(t));
    if (!r && a.modelo === 'clinica') r = REG.find(x => x.id === 'conselho da profissão');
    if (!r && a.regulamentada === 'sim') return { id: 'conselho da profissão', saude: false, nome: 'profissão regulamentada', regras: ['Confira a norma de publicidade do conselho antes de criar qualquer anúncio.'] };
    return r ? { id: r.id, saude: r.saude, nome: r.nome, regras: r.regras } : null;
  }

  function referencia(a) {
    const t = norm([a.segmento, a.produto].join(' ')), reg = regulado(a);
    if (/cirurgia plastica|cirurgiao plastic|lipoaspir|mamoplast/.test(t)) return REF.cirurgia;
    if (/imobiliari|imoveis|corretor/.test(t)) return REF.imoveis;
    if (a.modelo === 'ecommerce' || a.modelo === 'infoprodutor') return null;
    if (/botox|estetic|harmoniza|preenchimento/.test(t)) return REF.estetica;
    if (reg && reg.saude || a.modelo === 'clinica') return REF.saude;
    if (a.modelo === 'liberal') return REF.prof;
    if (a.modelo === 'local' || a.modelo === 'servicos') return REF.local;
    return null;
  }

  function calcular(d) {
    const u = d.unk || {}, bruto = d.a || {}, h = d.hyp || {}, a = {};
    for (const k in bruto) if (!u[k]) a[k] = bruto[k];
    const avisos = [], faltam = [];
    const num = k => n(a[k]);
    const nunca = a.jaAnunciou === 'nunca';

    /* ---------- finanças ---------- */
    const tri = [num('fatM1'), num('fatM2'), num('fatM3')];
    const triOk = tri.every(v => v !== null);
    const mediaTri = triOk ? (tri[0] + tri[1] + tri[2]) / 3 : null;
    const fat = pos(a.fat) ?? pos(mediaTri);
    const fatOrigem = pos(a.fat) ? 'informado' : (fat ? 'média dos três últimos meses' : null);
    const tendencia = triOk && tri[0] > 0 ? tri[2] / tri[0] - 1 : null;
    if (pos(a.fat) && mediaTri && Math.abs(mediaTri / a.fat - 1) > 0.2) avisos.push('O faturamento médio informado difere em mais de 20% da média dos três últimos meses.');

    let mc = null, mcOrigem = null;
    const mcCalc = fat && num('custoVar') !== null ? 1 - a.custoVar / fat : null;
    if (num('margem') !== null) { mc = a.margem / 100; mcOrigem = 'informada'; }
    else if (mcCalc !== null) { mc = mcCalc; mcOrigem = 'calculada: faturamento menos custos variáveis'; }
    if (num('margem') !== null && mcCalc !== null && Math.abs(mc - mcCalc) > 0.05) avisos.push(`A margem informada (${Math.round(mc * 100)}%) não bate com os custos variáveis, que indicam ${Math.round(mcCalc * 100)}%. O cálculo usou a informada.`);

    const lucroCalc = fat && mc !== null && num('custoFixo') !== null ? fat * mc - a.custoFixo : null;
    const lucro = num('lucro') ?? lucroCalc;
    const lucroOrigem = num('lucro') !== null ? 'informado' : (lucroCalc !== null ? 'calculado: margem menos custo fixo' : null);
    if (num('lucro') !== null && lucroCalc !== null && fat && Math.abs(lucro - lucroCalc) > fat * 0.1) avisos.push('O lucro informado não bate com faturamento, margem e custo fixo. Confira os três com o cliente.');

    /* ---------- ticket e LTV ---------- */
    const ticketCalc = fat && pos(a.vendasMes) ? fat / a.vendasMes : null;
    const ticket = ticketCalc ?? pos(a.ticketInf) ?? pos(a.preco);
    const ticketOrigem = ticketCalc ? 'calculado: faturamento dividido pelas vendas' : pos(a.ticketInf) ? 'informado' : ticket ? 'preço médio usado no lugar do ticket' : null;
    if (ticketCalc && pos(a.ticketInf) && Math.abs(ticketCalc / a.ticketInf - 1) > 0.2) avisos.push('O ticket informado difere em mais de 20% do calculado (faturamento dividido por vendas). O cálculo usou o calculado.');

    const relac = pos(a.relacMeses), freq = pos(a.freqMes);
    const repete = a.recompra === 'sim' || a.recompra === 'asvezes';
    const ltvCalc = ticket && repete && freq && relac ? ticket * Math.max(1, freq * relac) : null;
    let ltv = pos(a.receitaCliente) ?? ltvCalc ?? ticket;
    const ltvOrigem = pos(a.receitaCliente) ? 'informado' : ltvCalc ? 'calculado: ticket × compras por mês × meses de relacionamento' : ticket ? 'só a primeira compra (recompra não medida)' : null;
    if (pos(a.receitaCliente) && ltvCalc && Math.abs(ltvCalc / a.receitaCliente - 1) > 0.3) avisos.push('A receita acumulada por cliente informada difere em mais de 30% da calculada por ticket, frequência e tempo de relacionamento.');
    if (ltv && ticket && ltv < ticket) { ltv = ticket; avisos.push('A receita acumulada informada era menor que uma compra. O cálculo usou o ticket médio.'); }
    const recorrente = !!(repete && relac && relac >= 2 && ltv && ticket && ltv > ticket * 1.01);
    const R = recorrente ? Math.max(2, Math.round(relac)) : 1;
    const receitaMensalCliente = recorrente ? ltv / R : null;
    /* Receita de um cliente no mês de idade i (0 = mês em que entrou). A soma é sempre o LTV considerado. */
    const primeira = !ltv ? null : recorrente ? (freq && freq >= 1 ? ltv / R : Math.min(ticket, ltv)) : ticket;
    const receitaIdade = i => !ltv ? 0 : !recorrente ? (i === 0 ? ticket : 0) : i === 0 ? primeira : i < R ? (ltv - primeira) / (R - 1) : 0;
    const ltvConta = recorrente ? ltv : ticket;
    if (!recorrente && ltv && ticket && ltv > ticket * 1.01) avisos.push('Existe receita futura por cliente, mas falta o tempo de relacionamento ou a recompra. Por prudência, as projeções contam só a primeira compra.');
    const margemLtv = ltvConta && mc !== null ? ltvConta * mc : null;
    const margemPrimeira = primeira && mc !== null ? primeira * mc : null;

    /* ---------- funil atual ---------- */
    const contatos = pos(a.contatos);
    const convObs = contatos && num('contatosClientes') !== null ? a.contatosClientes / contatos
      : contatos && num('vendasProp') !== null ? a.vendasProp / contatos : null;
    const txAgenda = contatos && num('agend') !== null ? a.agend / contatos : null;
    const txComp = num('comparec') !== null ? a.comparec / 100 : null;
    const compareceram = pos(a.agend) ? a.agend * (txComp ?? 1) : null;
    const txFecha = compareceram && num('vendasProp') !== null ? a.vendasProp / compareceram : null;
    if (txFecha !== null && txFecha > 1) avisos.push('Há mais vendas do que comparecimentos. Confira agendamentos, comparecimento e vendas.');
    if (contatos && num('contatosClientes') !== null && num('vendasProp') !== null && a.contatosClientes !== a.vendasProp) avisos.push('O número de contatos que viram clientes (etapa 4) difere das vendas vindas de propostas (etapa 6). O cálculo usou o da etapa 4.');
    const funil = [
      ['Impressões', nunca ? null : num('impressoes')], ['Cliques', nunca ? null : num('cliques')], ['Contatos (leads)', contatos],
      ['Contatos qualificados', num('qualificados')], ['Agendamentos ou propostas', num('agend')],
      ['Comparecimentos', txComp !== null && compareceram ? Math.round(compareceram) : null],
      ['Clientes conquistados', num('contatosClientes') ?? num('vendasProp')]
    ].map(([nome, v]) => ({ nome, v }));

    /* ---------- histórico de anúncios ---------- */
    let hist = null;
    if (a.jaAnunciou === 'sim' || a.jaAnunciou === 'parou') {
      const inv = pos(a.investe), cli = pos(a.clientesAds), leads = pos(a.leadsAds);
      const cpl = inv && leads ? inv / leads : pos(a.cplInf);
      const outros = num('outrosCustosMkt');
      const cacMidia = inv && cli ? inv / cli : null;
      const cacCompleto = inv && cli && outros !== null ? (inv + outros) / cli : null;
      const cac = cacCompleto ?? cacMidia ?? pos(a.cacInf);
      const conv = leads && cli ? cli / leads : null;
      const receitaAds = cli && ticket ? cli * ticket : null;
      const roas = receitaAds && inv ? receitaAds / inv : pos(a.roasInf);
      const roi = receitaAds && mc !== null && inv && outros !== null ? (receitaAds * mc - inv - outros) / (inv + outros) : null;
      hist = {
        inv, cli, leads, cpl, cplOrigem: inv && leads ? 'calculado: investimento dividido por contatos' : cpl ? 'informado' : null, conv,
        cac, cacTipo: cacCompleto !== null ? 'CAC completo' : cacMidia !== null ? 'CAC de mídia' : cac ? 'CAC simplificado' : null,
        cacNota: cacCompleto !== null ? 'anúncios, gestão e custo comercial' : cacMidia !== null ? 'só o valor dos anúncios' : cac ? 'informado pelo cliente, sem abertura de custos' : null,
        roas, roasOrigem: receitaAds && inv ? 'calculado sobre a primeira compra' : roas ? 'informado' : null, roi,
        cpa: cpl && txAgenda ? cpl / txAgenda : null, custoTotal: inv !== null ? inv + (outros ?? 0) : null
      };
      if (conv !== null && conv > 1) avisos.push('Há mais clientes vindos de anúncios do que contatos vindos de anúncios. Confira os dois números.');
      if (pos(a.cplInf) && inv && leads && Math.abs(cpl / a.cplInf - 1) > 0.2) avisos.push('O CPL informado difere em mais de 20% do calculado. O cálculo usou o calculado.');
    }
    /* Churn: medido quando o cliente informa quantos param; senão, estimado pelo tempo de relacionamento. */
    const cancel = num('cancelMes'), ativos = pos(a.atende);
    const churn = cancel !== null && ativos ? cancel / ativos : recorrente && relac ? 1 / relac : null, churnEst = !(cancel !== null && ativos) && churn !== null;
    const mktSobreFat = hist && hist.custoTotal && fat ? hist.custoTotal / fat : nunca && fat ? 0 : null;
    const medido = !!(hist && hist.conv !== null && hist.leads >= 30 && hist.cpl);

    /* Zero informado é dado, não campo vazio: nesse caso a referência de mercado não entra no lugar dele. */
    const adZero = !!hist && num('clientesAds') === 0 && !!hist.leads && (hist.leads >= 30 || !convObs);
    const convZero = !medido && (adZero || convObs === 0);
    const zeroDe = convZero ? (adZero ? hist.leads : contatos) : null;

    /* ---------- hipóteses ---------- */
    const ref = referencia(a);
    const sug = { cplFonte: null, convFonte: null };
    if (hist && hist.cpl) { sug.cpl = [hist.cpl * 0.8, hist.cpl, hist.cpl * 1.3]; sug.cplFonte = 'histórico do cliente, com variação de 20% para baixo e 30% para cima'; }
    else if (ref) { sug.cpl = ref.cpl; sug.cplFonte = `faixa de referência da NX1 para ${ref.nome}`; }
    if (medido) { sug.conv = [hist.conv * 80, hist.conv * 100, Math.min(95, hist.conv * 120)]; sug.convFonte = 'histórico dos anúncios do cliente, com variação de 20%'; }
    else if (convZero) { sug.convFonte = null; }
    else if (convObs) {
      /* Quem chega por indicação já confia; quem chega por anúncio ainda não. Por isso a taxa observada não é usada cheia. */
      const teto = ref ? ref.conv[2] : 100, base = Math.min(convObs * 60, teto);
      sug.conv = [base * 0.65, base, Math.max(base, Math.min(convObs * 100, teto))];
      sug.convFonte = ref && convObs * 60 > teto ? `teto da faixa de referência (${teto}%), porque a taxa atual vem de contatos que já conhecem o negócio` : '60% da taxa atual, porque quem vem de anúncio ainda não conhece o negócio';
    } else if (ref) { sug.conv = ref.conv; sug.convFonte = `faixa de referência da NX1 para ${ref.nome}, partindo do piso`; }
    const esc = (k, i) => pos(h[k]) ?? (sug[k.startsWith('cpl') ? 'cpl' : 'conv'] || [])[i] ?? null;
    let cplLo = esc('cplLo', 0), cplBase = esc('cplBase', 1), cplHi = esc('cplHi', 2);
    let cvLo = esc('convLo', 0), cvBase = esc('convBase', 1), cvHi = esc('convHi', 2);
    if (cplBase) { cplLo = Math.min(cplLo ?? cplBase, cplBase); cplHi = Math.max(cplHi ?? cplBase, cplBase); }
    if (cvBase) { cvBase = Math.min(100, cvBase); cvLo = Math.min(cvLo ?? cvBase, cvBase); cvHi = Math.min(100, Math.max(cvHi ?? cvBase, cvBase)); }
    const imposto = (n(h.imposto) ?? 12.15) / 100;
    const encarece = (n(h.encarece) ?? 15) / 100;
    const horizonte = pos(h.retorno) ?? 3;
    const razao = pos(h.razao) ?? 3;
    const gestao = [n(h.gestaoC), n(h.gestaoI), n(h.gestaoA)];
    const gestaoInformada = gestao.some(v => v !== null);
    const gInd = i => gestao[i] ?? gestao.find(v => v !== null) ?? 0;
    const H = { cplLo, cplBase, cplHi, cvLo, cvBase, cvHi, imposto, encarece, horizonte, razao, gestao: [gInd(0), gInd(1), gInd(2)], gestaoInformada, sug, prontas: !!(cplBase && cvBase) };
    if (convZero && cvBase) avisos.push('Nenhum contato informado virou cliente, mas há uma conversão digitada em Planejamento de investimento. Os cenários usam a digitada.');
    const conv = cvBase ? cvBase / 100 : null;

    /* ---------- limite econômico por cliente ---------- */
    let margemNoPrazo = null;
    if (margemLtv !== null) { margemNoPrazo = 0; for (let i = 0; i < Math.max(1, Math.round(horizonte)); i++) margemNoPrazo += receitaIdade(i) * mc; }
    const cacMax = margemLtv !== null && margemLtv > 0 ? Math.min(margemNoPrazo, margemLtv / razao) : margemLtv !== null ? 0 : null;
    const cacQuebra = margemLtv;
    const cplMax = cacQuebra !== null && conv ? cacQuebra * conv / (1 + imposto) : null;
    const cplSust = cacMax !== null && conv ? cacMax * conv / (1 + imposto) : null;
    const payback = cac => {
      if (cac === null || mc === null || !ltvConta) return null;
      let ac = 0;
      for (let i = 0; i < R; i++) { const m = receitaIdade(i) * mc; if (m > 0 && ac + m >= cac) return i === 0 ? { meses: 1, primeira: true, mes1: !!(recorrente && freq && freq > 1) } : { meses: i + 1 }; ac += m; }
      return { nunca: true };
    };

    /* ---------- capacidade operacional ---------- */
    const livre = num('capMax') !== null && num('atende') !== null ? Math.max(0, a.capMax - a.atende) : null;
    const vagas = menor([num('vagas'), livre, num('limiteCresc')]);
    if (num('vagas') !== null && livre !== null && Math.abs(a.vagas - livre) > Math.max(1, a.capMax * 0.1)) avisos.push('As vagas informadas não batem com capacidade máxima menos atendimentos atuais. O cálculo usou o menor número.');
    const ocupacao = pos(a.capMax) && num('atende') !== null ? a.atende / a.capMax : null;
    const prazo = pos(a.prazoMeta);
    /* Cliente recorrente ocupa a vaga por meses. O ritmo máximo preenche as vagas em dois meses, a duração da campanha de teste;
       depois disso a projeção reduz a verba ao necessário para repor quem sai. */
    const mesesEncher = recorrente ? 2 : 1;
    /* Quanto da vaga um cliente antigo usa por mês: quem volta a cada quatro meses usa 0,25. */
    const uso = recorrente ? Math.min(1, freq ?? 1) : 0;
    const capMes = vagas === null ? null : vagas / (1 + uso);

    /* ---------- meta ---------- */
    const metaFat = pos(a.metaFat) ?? pos(a.metaFat6);
    const prazoFat = pos(a.metaFat) ? (prazo ?? 6) : 6;
    if (pos(a.metaFat) && pos(a.metaFat6) && prazo === 6 && a.metaFat !== a.metaFat6) avisos.push('A meta de faturamento da etapa 2 difere da etapa 8 para o mesmo prazo. O cálculo usou a da etapa 8.');
    const gap = metaFat && fat ? Math.max(0, metaFat - fat) : null;
    let metaCli = pos(a.metaClientes), metaOrigem = metaCli ? 'informada' : null;
    let cliParaFat = null;
    if (gap !== null && ticket) {
      if (recorrente) { let s = 0; for (let i = 0; i < Math.min(R, Math.round(prazoFat)); i++) s += receitaIdade(i); cliParaFat = s ? gap / s : null; }
      else cliParaFat = gap / ticket;
    }
    if (!metaCli && cliParaFat) { metaCli = cliParaFat; metaOrigem = 'calculada a partir da meta de faturamento'; }
    const leadsMeta = metaCli && conv ? metaCli / conv : null;

    /* ---------- capacidade financeira (investimento total por mês) ---------- */
    const declarado = pos(a.limiteMax) ?? menor([pos(a.verbaDisp)]) ?? pos(a.investMes) ?? pos(a.confort);
    const zeroDeclarado = declarado === null && [a.limiteMax, a.verbaDisp, a.investMes].some(v => v === 0);
    const reserva = num('mesesSust');
    let capFin = zeroDeclarado ? 0 : declarado, capFinNota = declarado !== null ? 'valor máximo declarado pelo cliente' : zeroDeclarado ? 'cliente declarou não ter verba' : null;
    if (capFin && lucro !== null && (reserva === null || reserva < 3) && lucro < capFin) {
      capFin = Math.max(0, lucro);
      capFinNota = lucro > 0 ? 'reduzida ao lucro mensal, porque a reserva não cobre três meses sem retorno' : 'zerada, porque não há lucro mensal nem reserva para três meses';
    }
    const desejado = pos(a.investMes) ?? pos(a.confort) ?? pos(a.verbaDisp);
    const conforto = pos(a.confort) ?? desejado;

    /* ---------- limites em valor de mídia ---------- */
    const midiaDe = (total, g) => total === null ? null : Math.max(0, (total - g) / (1 + imposto));
    const mMeta = leadsMeta && cplBase ? leadsMeta * cplBase : null;
    const mOp = capMes !== null && conv && cplBase ? capMes / conv * cplBase : null;
    const mFin = midiaDe(capFin, H.gestao[2]);
    const leadsTeste = conv ? Math.max(30, Math.ceil(1 / conv)) : null;
    const mTeste = leadsTeste && cplBase ? Math.ceil(leadsTeste * cplBase / 10 - 1e-9) * 10 : null;
    /* Mídia a partir da qual a margem cobre o custo fixo de gestão. */
    const folga = cacQuebra !== null && conv && cplBase ? cacQuebra * conv / cplBase - (1 + imposto) : null;
    const mDilui = folga === null ? null : folga <= 0 ? Infinity : H.gestao[1] / folga;

    /* ---------- cenários ---------- */
    const custoTotal = (m, g) => m * (1 + imposto) + g;
    function projetar(m, cpl, taxa, g, limite) {
      const leads = m / cpl; let cli = leads * taxa, cortado = false;
      if (limite !== null && cli > limite) { cortado = cli > limite * 1.05; cli = limite; }
      const total = custoTotal(m, g);
      const rec1 = primeira !== null ? cli * primeira : null, recL = ltvConta !== null ? cli * ltvConta : null;
      const mg1 = rec1 !== null && mc !== null ? rec1 * mc : null, mgL = recL !== null && mc !== null ? recL * mc : null;
      return { leads, cli, cortado, total, cacMidia: cli ? m / cli : null, cacCompleto: cli ? total / cli : null, rec1, recL, mg1, mgL, res1: mg1 === null ? null : mg1 - total, resL: mgL === null ? null : mgL - total };
    }
    let cen = null, simulado = null;
    if (H.prontas) {
      let opLim = capMes, tetoOp = mOp, tetoFin = mFin;
      if (vagas === 0) { simulado = 'capacidade'; tetoOp = null; opLim = null; }
      if (capFin === 0 || (mFin !== null && mFin <= 0)) { simulado = simulado || 'caixa'; tetoFin = null; }
      const alvoMeta = mMeta ? Math.max(mMeta * 1.5, mTeste * 1.5) : null;
      let A = menor([tetoOp === null ? null : tetoOp * (1 + encarece), tetoFin, alvoMeta]);
      const provisorio = A === null; if (provisorio) A = mTeste * 3;
      let C = Math.min(mTeste, A), I, juntos = false;
      if (A < mTeste) { C = A * 0.7; I = A * 0.85; juntos = 'abaixo'; }
      else if (C >= A * 0.8) { A = Math.max(A, C); I = (C + A) / 2; juntos = 'perto'; }
      else {
        const alvo = menor([mMeta, midiaDe(conforto, H.gestao[1]), tetoOp]);
        const lo = C + (A - C) * 0.25, hi = C + (A - C) * 0.75;
        I = clamp(alvo ?? (C + A) / 2, lo, hi);
      }
      const red = v => v >= 100 ? Math.floor(v / 10) * 10 : Math.floor(v);
      const nomes = ['Conservador', 'Intermediário', 'Agressivo'], ids = ['conservador', 'intermediario', 'agressivo'];
      cen = [C, I, A].map((v, i) => {
        const m = red(v), k = i === 2 ? 1 + encarece : 1, g = H.gestao[i];
        const base = projetar(m, cplBase * k, conv, g, opLim);
        return { id: ids[i], nome: nomes[i], midia: m, diario: m / DIAS, gestao: g, imposto: m * imposto, cpl: cplBase * k, conv, base,
          pior: projetar(m, cplHi * k, cvLo / 100, g, opLim), melhor: projetar(m, cplLo * k, cvHi / 100, g, opLim),
          abaixoTeste: m < mTeste * 0.95, payback: payback(base.cacCompleto) };
      });
      cen.provisorio = provisorio; cen.juntos = juntos;
      cen.limitante = provisorio ? null : A === tetoFin ? 'caixa' : A === alvoMeta ? 'meta' : 'capacidade';
      cen.forEach(c => { c.saude = saude(c); c.proj = simular(c, opLim); });
    }
    function saude(c) {
      const x = c.base.cacCompleto;
      if (x === null || cacQuebra === null) return 'indefinido';
      return x > cacQuebra ? 'perde' : x > cacMax ? 'aperta' : 'fecha';
    }
    /* Doze meses, somente o que os anúncios acrescentam. Clientes recorrentes ocupam vaga até o fim do relacionamento. */
    function simular(c, opLim) {
      const roda = p => {
        const ent = [], out = []; let ac = { midia: 0, custo: 0, receita: 0, margem: 0, resultado: 0, clientes: 0 };
        for (let t = 0; t < 12; t++) {
          let ativos = 0; if (recorrente) ent.forEach((q, i) => { if (t - i < R) ativos += q * uso; });
          let nov = p.cli, parte = 1;
          if (recorrente && vagas !== null && opLim !== null) { nov = Math.min(nov, Math.max(0, vagas - ativos)); parte = p.cli ? nov / p.cli : 1; }
          ent.push(nov);
          let rec = null; if (ltvConta !== null) { rec = 0; ent.forEach((q, i) => rec += q * receitaIdade(t - i)); }
          const midia = c.midia * parte, custo = custoTotal(midia, c.gestao), mg = rec !== null && mc !== null ? rec * mc : null;
          ac = { midia: ac.midia + midia, custo: ac.custo + custo, receita: rec === null ? null : ac.receita + rec, margem: mg === null ? null : ac.margem + mg, resultado: mg === null ? null : ac.resultado + mg - custo, clientes: ac.clientes + nov };
          out.push({ ...ac, novos: nov, midiaMes: midia });
        }
        return out;
      };
      return { base: roda(c.base), pior: roda(c.pior), melhor: roda(c.melhor) };
    }

    /* ---------- dados que faltam ---------- */
    const chave = [
      [fat, 'faturamento mensal'], [mc, 'margem de contribuição ou custo variável'], [ticket, 'ticket médio'],
      [ltvOrigem && !/só a primeira/.test(ltvOrigem) || a.recompra === 'nao' ? 1 : null, 'recompra e tempo de relacionamento'],
      [convObs ?? (hist && hist.conv), 'quantos contatos viram clientes'], [nunca || (hist && hist.cpl) ? 1 : null, 'histórico de anúncios'],
      [vagas, 'capacidade de atendimento'], [capFin, 'verba disponível'], [metaCli, 'meta de clientes ou de faturamento'], [lucro, 'lucro ou custo fixo']
    ];
    chave.forEach(([v, nome]) => { if (v === null || v === undefined) faltam.push(nome); });
    const precisao = { tem: chave.length - faltam.length, de: chave.length };

    /* ---------- veredito ---------- */
    const pisoConv = ref ? ref.conv[0] / 100 : 0.05;
    const convBaixa = convObs !== null && contatos >= 30 && convObs < pisoConv;
    const rastreia = a.rastreia === 'sim';
    const processoOk = a.followup !== 'nao' && a.processo !== 'nao' && a.tempoResp !== 'dia_seguinte';
    let ver, escolha = null;
    const V = (id, titulo, motivo, i) => { ver = { id, titulo, motivo }; escolha = i; };
    const $ = v => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
    const semVaga = () => V('estruturar', 'Estruturar antes de anunciar: a agenda está cheia', 'Não há vaga para receber cliente novo. Anunciar agora geraria contato que o negócio não consegue atender.', null);
    const semMargem = () => V('nao', 'Não investir agora: a venda não deixa margem', 'Os custos variáveis consomem toda a receita. Cada cliente novo aumentaria o prejuízo.', null);
    if (convZero && !H.prontas && mc !== null && mc <= 0) semMargem();
    else if (convZero && !H.prontas && vagas === 0) semVaga();
    else if (convZero && !H.prontas) V('estruturar', 'Vender para os contatos atuais antes de anunciar', `Nenhum dos ${zeroDe.toLocaleString('pt-BR')} contatos por mês informados virou cliente.${zeroDe < 30 ? ' A amostra é pequena e não prova que a conversão seja zero, mas também não permite projetar vendas.' : ''} Comece pelo atendimento e pela oferta.`, null);
    else if (!H.prontas) V('incompleto', 'Falta definir custo por contato e conversão', 'Sem uma hipótese de custo por contato (CPL) e de conversão não há como dimensionar a verba. Preencha as duas em Planejamento de investimento.', null);
    else if (mc === null || !ticket) V('incompleto', 'Faltam margem e ticket para recomendar um valor', 'Sem ticket médio e margem de contribuição não se sabe quanto cada cliente pode custar. A faixa mostrada é provisória.', null);
    else if (mc <= 0) semMargem();
    else if (vagas === 0) semVaga();
    else if (capFin === 0 || (mFin !== null && mFin <= 0)) V('nao', 'Não investir agora: o caixa não comporta', capFin === 0 ? 'Não há verba mensal, ou não há lucro nem reserva para sustentar três meses sem retorno.' : 'O custo de gestão sozinho já usa toda a verba disponível, e não sobra valor para os anúncios.', null);
    else if (cen.every(c => c.saude === 'perde')) {
      if (cen.every(c => c.melhor.cacCompleto === null || c.melhor.cacCompleto > cacQuebra)) V('nao', 'Não investir agora: a conta não fecha', `Mesmo na hipótese favorável, conquistar um cliente custaria mais do que a margem que ele deixa (${$(cacQuebra)}).`, null);
      else if (folga > 0) V('condicional', 'Testar com cautela: a verba dilui pouco o custo fixo', `Os anúncios se pagam, mas a gestão pesa. Só a partir de ${$(mDilui)} por mês em anúncios a margem cobre todos os custos.`, 0);
      else V('condicional', 'Testar com limite de perda definido', `Na hipótese central a conta não fecha. Ela só fecha se o contato custar até ${$(cplMax)}. O teste existe para descobrir isso gastando pouco.`, 0);
    }
    else if (convBaixa) V('estruturar', 'Corrigir a conversão antes de aumentar os contatos', `Hoje ${(convObs * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% dos contatos viram clientes. Mais anúncios ampliariam essa perda. Comece pelo atendimento.`, null);
    else if (!medido || !rastreia) V('testar', nunca ? 'Começar por um teste medido' : 'Voltar ao teste, agora medindo o resultado', nunca ? 'O negócio nunca anunciou, então custo por contato e conversão são hipóteses. O teste troca hipótese por dado real.' : 'Há histórico de anúncios, mas não dá para ligar campanha a cliente com segurança. Antes de aumentar a verba, é preciso medir.', 0);
    else if (cen[2].saude === 'fecha' && a.escala === 'sim' && a.estrutura === 'sim' && a.equipe !== 'nao' && processoOk && (reserva ?? 0) >= 3 && lucro !== null && lucro > 0) V('escalar', 'Há base para acelerar por etapas', 'O histórico é medido, o custo por cliente cabe na margem, há vaga, estrutura e reserva. Suba do intermediário ao agressivo conforme os indicadores se mantiverem.', 2);
    else if (cen[1].saude !== 'perde') V('consistente', 'Investir de forma constante e otimizar', 'O histórico é medido e o custo por cliente cabe na margem. Ainda falta alguma condição para acelerar com segurança.', 1);
    else V('testar', 'Manter a verba baixa e melhorar os números', 'O histórico é medido, mas o custo por cliente só cabe na margem com verba menor.', 0);
    if (escolha !== null && cen[escolha].saude === 'perde' && ver.id === 'testar') {
      ver.motivo += ` Na projeção central, este cenário custa mais do que a margem que gera: trate a diferença como custo do teste.`;
    }
    const rec = escolha === null ? null : cen[escolha];
    const maxSust = H.prontas && !simulado ? menor([mFin, mOp === null ? null : mOp * (1 + encarece)]) : simulado || (convZero && ver.id !== 'incompleto') ? 0 : null;
    const orc = { teste: mTeste, leadsTeste, rec: rec ? rec.midia : ['nao', 'estruturar'].includes(ver.id) ? 0 : null, recTotal: rec ? rec.base.total : null, max: maxSust, meta: mMeta, op: vagas === 0 ? 0 : mOp, fin: mFin, dilui: mDilui, plenoAprendizado: cplBase ? cplBase * 50 / 7 * DIAS : null,
      cabeTeste: maxSust === null || mTeste === null ? null : maxSust >= mTeste };

    const r = { a, nunca, fat, fatOrigem, tendencia, mc, mcOrigem, lucro, lucroOrigem, ticket, ticketOrigem, ltv, ltvOrigem, ltvConta, recorrente, relac: R, receitaMensalCliente, margemLtv, margemPrimeira,
      contatos, convObs, txAgenda, txComp, txFecha, churn, churnEst, funil, hist, medido, mktSobreFat, ref, H, cacMax, cacQuebra, cplMax, cplSust, margemNoPrazo, payback,
      vagas, ocupacao, capMes, mesesEncher, metaFat, prazoFat, gap, metaCli, metaOrigem, cliParaFat, leadsMeta, capFin, capFinNota, declarado, desejado, conforto, reserva,
      orc, cen, simulado, ver, rec, escolha, avisos, faltam, precisao, convBaixa, convZero, zeroDe, pisoConv, reg: regulado(a), processoOk };
    r.canal = canalDominante(a);
    r.gargalos = gargalos(r);
    return r;
  }

  const CANAIS = { indicacao: 'indicações', instagram: 'Instagram orgânico', pago: 'tráfego pago', google: 'Google', prospeccao: 'prospecção ativa', parcerias: 'parcerias', outros: 'outros canais' };
  function canalDominante(a) {
    const p = [['indicacao', a.pctInd], ['instagram', a.pctInsta], ['google', a.pctGoogle], ['pago', a.pctPago], ['outros', a.pctOutros]].filter(x => n(x[1]) !== null);
    if (p.length) { const m = p.reduce((x, y) => y[1] > x[1] ? y : x); return m[1] > 0 ? { id: m[0], nome: CANAIS[m[0]], pct: m[1], concentra: m[1] >= 60 } : null; }
    const c = a.canais || []; return c.length === 1 ? { id: c[0], nome: CANAIS[c[0]], pct: null, concentra: true } : null;
  }

  /* Cada gargalo carrega o dado que o sustenta. Sem dado, não entra na lista. */
  function gargalos(r) {
    const a = r.a, g = [], P = v => (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%', N = v => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 }), $ = v => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
    const add = (area, peso, titulo, prova, acao) => g.push({ area, peso, titulo, prova, acao });
    if (r.mc !== null && r.mc <= 0) add('financeiro', 3, 'A venda não deixa margem', `A margem de contribuição é ${P(r.mc)}.`, 'Rever preço e custos variáveis antes de buscar mais clientes.');
    if (r.lucro !== null && r.lucro <= 0) add('financeiro', 3, 'O negócio opera sem lucro', `O resultado mensal é ${$(r.lucro)}.`, 'Definir com o cliente de onde sai o dinheiro do teste e o valor máximo que ele aceita perder.');
    if (r.vagas === 0) add('operacao', 3, 'Não há vaga para cliente novo', r.ocupacao !== null ? `A ocupação está em ${P(r.ocupacao)}.` : 'O cliente informou zero vaga.', 'Abrir horário, contratar ou aumentar o ticket antes de anunciar.');
    else if (r.ocupacao !== null && r.ocupacao >= 0.85) add('operacao', 2, 'A capacidade está perto do limite', `A ocupação está em ${P(r.ocupacao)}, com ${N(r.vagas)} vagas.`, 'Planejar a ampliação junto com a campanha, para não parar no meio.');
    if (a.equipe === 'nao' || a.estrutura === 'nao') add('operacao', 2, 'Equipe ou estrutura não suporta mais demanda', 'O cliente respondeu que hoje não há equipe ou estrutura suficiente.', 'Definir quem atende e onde, antes de aumentar os contatos.');
    if (r.convBaixa) add('comercial', 3, 'Muitos contatos e poucas vendas', `De ${N(r.contatos)} contatos por mês, ${P(r.convObs)} viram clientes. O piso de referência é ${P(r.pisoConv)}.`, 'Rever atendimento, oferta e qualificação antes de comprar mais contatos.');
    else if (r.convZero) add('comercial', 3, 'Nenhum contato virou cliente', `De ${N(r.zeroDe)} contatos por mês informados, nenhum comprou.`, 'Rever atendimento, oferta e qualificação até sair a primeira venda.');
    if (r.leadsMeta && r.contatos && !r.convBaixa && r.leadsMeta > r.contatos * 0.5) add('demanda', 2, 'Faltam contatos para a meta', `Chegam ${N(r.contatos)} contatos por mês. A meta pede mais ${N(Math.ceil(r.leadsMeta))}, na conversão considerada.`, 'Revisar posicionamento e abrir uma fonte de demanda que se possa controlar.');
    if (a.tempoResp === 'dia_seguinte') add('comercial', 3, 'A resposta demora demais', 'O contato espera até o dia seguinte ou mais.', 'Combinar resposta em minutos no horário comercial e mensagem automática fora dele.');
    else if (a.tempoResp === 'mesmo_dia') add('comercial', 2, 'A resposta poderia ser mais rápida', 'O contato é respondido no mesmo dia, mas não na primeira hora.', 'Trazer a primeira resposta para menos de uma hora.');
    if (a.followup === 'nao') add('comercial', 2, 'Ninguém retoma quem não fechou', 'O cliente informou que não há retomada de contato.', 'Criar uma sequência simples de retorno no 2º, no 5º e no 10º dia.');
    if (a.crm === 'nao') add('medicao', 1, 'Os contatos não ficam registrados', 'Não há CRM nem planilha de acompanhamento.', 'Registrar origem, etapa e desfecho de cada contato.');
    if (r.txComp !== null && r.txComp < 0.7) add('comercial', 2, 'Muita gente agenda e não comparece', `O comparecimento é de ${P(r.txComp)}. O usual fica entre 70% e 80%.`, 'Confirmar por mensagem na véspera e no dia.');
    if (r.txFecha !== null && r.txFecha < 0.3) add('comercial', 2, 'Poucas propostas viram venda', `O fechamento é de ${P(r.txFecha)}. O usual fica entre 30% e 50%.`, 'Rever a apresentação da oferta, as objeções e as condições de pagamento.');
    if (r.hist && a.rastreia !== 'sim') add('medicao', 2, 'Não se sabe qual campanha gera cliente', a.rastreia === 'parcial' ? 'O cliente só identifica a origem em parte dos casos.' : a.rastreia === 'nao' ? 'O cliente não consegue ligar campanha a venda.' : 'A pergunta ficou sem resposta.', 'Perguntar a origem em todo atendimento e instalar a medição antes de subir verba.');
    if (r.hist && r.hist.cac && r.cacQuebra !== null && r.hist.cac > r.cacQuebra) add('financeiro', 3, 'O cliente custa mais do que deixa', `O ${r.hist.cacTipo} é ${$(r.hist.cac)} e a margem por cliente é ${$(r.cacQuebra)}.`, 'Parar de aumentar a verba até corrigir custo por contato, conversão ou ticket.');
    if (r.canal && r.canal.concentra) add('demanda', 1, `Dependência de ${r.canal.nome}`, r.canal.pct !== null ? `${N(r.canal.pct)}% dos clientes vêm desse canal.` : 'É o único canal citado.', 'Abrir um segundo canal sem abandonar o que funciona.');
    if (r.tendencia !== null && r.tendencia <= -0.15) add('financeiro', 2, 'O faturamento está caindo', `Queda de ${P(-r.tendencia)} entre o primeiro e o último dos três meses.`, 'Entender a causa da queda antes de atribuir a solução aos anúncios.');
    return g.sort((x, y) => y.peso - x.peso);
  }

  return { calcular, REF, CANAIS, DIAS, regulado, norm };
})();


/* Perguntas da entrevista. t: txt, area, din (R$), num, pct, um (uma opção), mul (várias). */
const SN = [['sim', 'Sim'], ['nao', 'Não']], SPN = [['sim', 'Sim'], ['parcial', 'Em parte'], ['nao', 'Não']];
const anunciou = a => a.jaAnunciou === 'sim' || a.jaAnunciou === 'parou';
const repete = a => a.recompra === 'sim' || a.recompra === 'asvezes';
const ETAPAS = [
  { nome: 'Negócio', titulo: 'Identificação do negócio', g: [
    { t: 'Quem é o cliente', f: [
      { k: 'nome', q: 'Nome da empresa ou do profissional', t: 'txt', obr: 1 },
      { k: 'modelo', q: 'Modelo de negócio', t: 'um', o: [['local', 'Empresa local'], ['clinica', 'Clínica ou consultório'], ['liberal', 'Profissional liberal'], ['ecommerce', 'E-commerce'], ['servicos', 'Prestador de serviços'], ['infoprodutor', 'Infoprodutor'], ['outro', 'Outro']] },
      { k: 'segmento', q: 'Segmento de atuação', t: 'txt', d: 'Por exemplo: psicologia, odontologia, oficina mecânica, moda feminina.' }] },
    { t: 'Onde e há quanto tempo', f: [
      { k: 'cidade', q: 'Cidade e região atendida', t: 'txt' },
      { k: 'anos', q: 'Há quanto tempo está no mercado?', t: 'num', un: 'anos' },
      { k: 'regulamentada', q: 'A profissão tem conselho que regula a publicidade?', t: 'um', o: [['auto', 'Identificar pelo segmento'], ['sim', 'Sim'], ['nao', 'Não']], d: 'Psicologia, medicina, odontologia, advocacia e outras têm regras próprias.' }] },
    { t: 'O que vende e para quem', f: [
      { k: 'produto', q: 'Qual é o principal produto ou serviço?', t: 'txt' },
      { k: 'publico', q: 'Qual é o público-alvo?', t: 'area' }] },
    { t: 'Diferencial e objetivo', f: [
      { k: 'diferencial', q: 'Qual é o principal diferencial competitivo?', t: 'area', d: 'O motivo pelo qual o cliente escolhe este negócio, e não o concorrente.' },
      { k: 'objetivo', q: 'Qual é o principal objetivo de crescimento?', t: 'area' }] }] },
  { nome: 'Finanças', titulo: 'Situação financeira', g: [
    { t: 'Faturamento', f: [
      { k: 'fat', q: 'Qual é o faturamento médio mensal?', t: 'din' },
      { k: 'fatM1', q: 'Faturamento de três meses atrás', t: 'din' }, { k: 'fatM2', q: 'Faturamento de dois meses atrás', t: 'din' }, { k: 'fatM3', q: 'Faturamento do último mês', t: 'din' }] },
    { t: 'Meta e custo fixo', f: [
      { k: 'metaFat6', q: 'Qual é a meta de faturamento mensal para daqui a seis meses?', t: 'din' },
      { k: 'custoFixo', q: 'Qual é o custo fixo mensal?', t: 'din', d: 'Aluguel, salários, sistemas: o que se paga mesmo sem vender.' }] },
    { t: 'Margem e lucro', d: 'Basta um dos dois primeiros. Com custo variável e faturamento, a margem é calculada.', f: [
      { k: 'custoVar', q: 'Qual é o custo variável médio por mês?', t: 'din', d: 'O que só existe quando há venda: produto, comissão, taxa de cartão, imposto sobre a venda.' },
      { k: 'margem', q: 'Qual é a margem de contribuição?', t: 'pct', d: 'Quanto sobra de cada R$ 100 vendidos, depois dos custos variáveis.' },
      { k: 'lucro', q: 'Qual é o lucro operacional aproximado por mês?', t: 'din', neg: 1, d: 'Se houver prejuízo, use o sinal de menos.' }] },
    { t: 'Fôlego de caixa', f: [
      { k: 'verbaDisp', q: 'Qual valor está disponível para marketing por mês?', t: 'din' },
      { k: 'mesesSust', q: 'Por quantos meses consegue sustentar esse investimento sem depender de retorno?', t: 'num', un: 'meses' }] }] },
  { nome: 'Ticket', titulo: 'Produto e ticket médio', g: [
    { t: 'Preço e volume', f: [
      { k: 'preco', q: 'Qual é o preço médio do produto ou serviço?', t: 'din' },
      { k: 'vendasMes', q: 'Quantas vendas faz por mês?', t: 'num', un: 'vendas', d: 'Conte cada compra, sessão ou contrato. Faturamento dividido por vendas dá o ticket médio.' },
      { k: 'ticketInf', q: 'Qual é o ticket médio que o cliente conhece?', t: 'din' }] },
    { t: 'Linha de produtos', f: [
      { k: 'variosProdutos', q: 'Existem diferentes produtos ou serviços?', t: 'um', o: SN },
      { k: 'maiorMargem', q: 'Qual deles apresenta a maior margem?', t: 'txt' }] },
    { t: 'Recompra e relacionamento', f: [
      { k: 'recompra', q: 'O cliente costuma comprar novamente?', t: 'um', o: [['sim', 'Sim'], ['asvezes', 'Às vezes'], ['nao', 'Não']] },
      { k: 'freqMes', q: 'Quantas vezes o mesmo cliente compra por mês, em média?', t: 'num', un: 'por mês', se: repete, d: 'Uma vez a cada dois meses é 0,5. Uma vez por ano é 0,08.' },
      { k: 'relacMeses', q: 'Quanto tempo o cliente permanece comprando?', t: 'num', un: 'meses', se: repete },
      { k: 'receitaCliente', q: 'Qual é a receita acumulada média por cliente?', t: 'din', se: repete, d: 'Tudo o que ele gasta durante o relacionamento. Em branco, o sistema calcula.' },
      { k: 'cancelMes', q: 'Quantos clientes param de comprar por mês?', t: 'num', un: 'clientes', se: repete, d: 'Com esse número o sistema mede o churn. Sem ele, faz uma estimativa pelo tempo de relacionamento.' }] }] },
  { nome: 'Aquisição', titulo: 'Aquisição de clientes', g: [
    { t: 'De onde vêm os clientes', f: [
      { k: 'canais', q: 'Quais canais trazem clientes hoje?', t: 'mul', o: [['instagram', 'Instagram orgânico'], ['indicacao', 'Indicações'], ['pago', 'Tráfego pago'], ['google', 'Google'], ['prospeccao', 'Prospecção ativa'], ['parcerias', 'Parcerias'], ['outros', 'Outros canais']] }] },
    { t: 'Peso de cada canal', d: 'Se o cliente não mede, use a estimativa dele. A soma deve dar 100%.', f: [
      { k: 'pctInd', q: 'Indicação', t: 'pct' }, { k: 'pctInsta', q: 'Instagram orgânico', t: 'pct' }, { k: 'pctGoogle', q: 'Google', t: 'pct' }, { k: 'pctPago', q: 'Tráfego pago', t: 'pct' }, { k: 'pctOutros', q: 'Outros canais', t: 'pct' }] },
    { t: 'Volume de contatos', f: [
      { k: 'clientesNovos', q: 'Quantos clientes novos chegam por mês?', t: 'num', un: 'clientes' },
      { k: 'contatos', q: 'Quantos contatos comerciais recebe por mês?', t: 'num', un: 'contatos', d: 'Mensagens, ligações e formulários de quem ainda não é cliente.' },
      { k: 'contatosClientes', q: 'Quantos desses contatos se tornam clientes?', t: 'num', un: 'clientes' },
      { k: 'processo', q: 'Existe um processo de acompanhamento comercial?', t: 'um', o: SPN }] }] },
  { nome: 'Marketing', titulo: 'Histórico de marketing', g: [
    { t: 'Experiência com anúncios', f: [
      { k: 'jaAnunciou', q: 'Já investiu em anúncios?', t: 'um', o: [['sim', 'Sim, anuncia hoje'], ['parou', 'Já anunciou e parou'], ['nunca', 'Nunca anunciou']] },
      { k: 'plataforma', q: 'Quais plataformas usa ou usou?', t: 'mul', se: anunciou, o: [['meta', 'Instagram e Facebook'], ['googleads', 'Google'], ['tiktok', 'TikTok'], ['linkedin', 'LinkedIn'], ['outra', 'Outra']] },
      { k: 'gestor', q: 'Qual agência ou profissional administra as campanhas?', t: 'txt', se: anunciou }] },
    { t: 'Números dos anúncios', se: anunciou, d: 'Valores de um mês típico. Com eles o sistema calcula CPL, CAC e ROAS.', f: [
      { k: 'investe', q: 'Quanto investe em anúncios por mês?', t: 'din', d: 'Só o valor pago às plataformas.' },
      { k: 'leadsAds', q: 'Quantos contatos os anúncios geram por mês?', t: 'num', un: 'contatos' },
      { k: 'clientesAds', q: 'Quantos clientes vieram dos anúncios por mês?', t: 'num', un: 'clientes' },
      { k: 'outrosCustosMkt', q: 'Quanto gasta por mês com gestão, ferramentas, comissão e equipe comercial ligados aos anúncios?', t: 'din', d: 'Com esse valor o sistema calcula o CAC completo. Sem ele, mostra só o CAC de mídia.' }] },
    { t: 'O que o cliente já mede', se: anunciou, d: 'Preencha só o que o cliente souber. Quando houver números para calcular, o cálculo prevalece.', f: [
      { k: 'cplInf', q: 'CPL (custo por contato) conhecido', t: 'din' }, { k: 'cacInf', q: 'CAC (custo por cliente) conhecido', t: 'din' },
      { k: 'roasInf', q: 'ROAS (receita para cada R$ 1 em anúncios) conhecido', t: 'num', un: 'vezes' },
      { k: 'rastreia', q: 'Consegue identificar quais campanhas geram clientes?', t: 'um', o: SPN }] },
    { t: 'Alcance dos anúncios', se: anunciou, d: 'Opcional. Preenche o começo do funil no dashboard.', f: [
      { k: 'impressoes', q: 'Impressões por mês', t: 'num', un: 'vezes' }, { k: 'cliques', q: 'Cliques por mês', t: 'num', un: 'cliques' }] }] },
  { nome: 'Comercial', titulo: 'Processo comercial e conversão', g: [
    { t: 'Atendimento', f: [
      { k: 'quemAtende', q: 'Quem atende os contatos?', t: 'txt' },
      { k: 'tempoResp', q: 'Quanto tempo demora para responder?', t: 'um', o: [['minutos', 'Até 5 minutos'], ['hora', 'Até 1 hora'], ['mesmo_dia', 'No mesmo dia'], ['dia_seguinte', 'No dia seguinte ou mais']] },
      { k: 'followup', q: 'Existe follow-up (retomada de quem não fechou)?', t: 'um', o: SPN },
      { k: 'crm', q: 'Existe CRM (registro dos contatos)?', t: 'um', o: [['sim', 'Sim'], ['parcial', 'Planilha ou caderno'], ['nao', 'Não']] }] },
    { t: 'Do contato à venda', d: 'Números de um mês típico.', f: [
      { k: 'qualificados', q: 'Quantos contatos têm perfil de cliente?', t: 'num', un: 'contatos' },
      { k: 'agend', q: 'Quantos contatos viram agendamentos ou propostas?', t: 'num', un: 'por mês' },
      { k: 'comparec', q: 'Qual é a taxa de comparecimento?', t: 'pct', d: 'Deixe em branco se o negócio não trabalha com hora marcada.' },
      { k: 'vendasProp', q: 'Quantos agendamentos ou propostas viram vendas?', t: 'num', un: 'por mês' }] },
    { t: 'Perdas', f: [
      { k: 'motivos', q: 'Quais são os principais motivos de perda?', t: 'mul', o: [['preco', 'Preço'], ['demora', 'Demora na resposta'], ['sumiu', 'O contato some'], ['concorrente', 'Fecha com concorrente'], ['perfil', 'Contato sem perfil'], ['agenda', 'Falta de horário'], ['confianca', 'Falta de confiança'], ['nao_sabe', 'Não sabe dizer']] },
      { k: 'motivosTxt', q: 'O que mais o cliente conta sobre as perdas?', t: 'area' }] }] },
  { nome: 'Capacidade', titulo: 'Capacidade operacional', g: [
    { t: 'Agenda e vagas', d: 'Use a mesma unidade nas três respostas: clientes atendidos por mês.', f: [
      { k: 'atende', q: 'Quantos clientes atende hoje?', t: 'num', un: 'clientes' }, { k: 'capMax', q: 'Qual é a capacidade máxima?', t: 'num', un: 'clientes' }, { k: 'vagas', q: 'Quantas vagas estão disponíveis?', t: 'num', un: 'vagas' }] },
    { t: 'Equipe e estrutura', f: [
      { k: 'equipe', q: 'Existe equipe suficiente?', t: 'um', o: SPN }, { k: 'estrutura', q: 'Existe estrutura para atender um aumento de demanda?', t: 'um', o: SPN },
      { k: 'limiteCresc', q: 'Quantos clientes a mais consegue atender sem contratar?', t: 'num', un: 'clientes' }] }] },
  { nome: 'Objetivos', titulo: 'Objetivos e investimento', g: [
    { t: 'Aonde quer chegar', f: [
      { k: 'metaCresc', q: 'Qual é a meta de crescimento, nas palavras do cliente?', t: 'area' },
      { k: 'metaClientes', q: 'Quantos clientes a mais deseja conquistar por mês?', t: 'num', un: 'clientes', d: 'Além dos que já chegam hoje. Em branco, o sistema calcula pela meta de faturamento.' },
      { k: 'metaFat', q: 'Qual faturamento mensal pretende alcançar?', t: 'din' },
      { k: 'prazoMeta', q: 'Em quanto tempo deseja atingir essa meta?', t: 'num', un: 'meses' }] },
    { t: 'Quanto pode investir', d: 'Valor total por mês: anúncios, impostos e gestão.', f: [
      { k: 'investMes', q: 'Qual valor deseja investir por mês?', t: 'din' }, { k: 'confort', q: 'Qual valor seria confortável?', t: 'din' }, { k: 'limiteMax', q: 'Qual seria o limite máximo?', t: 'din' }] },
    { t: 'Disposição para testar', f: [
      { k: 'teste', q: 'Aceita um período inicial de testes?', t: 'um', o: SN }, { k: 'escala', q: 'Pode aumentar o orçamento se os indicadores mostrarem viabilidade?', t: 'um', o: SN }] }] }
];
const PRE = ['Público e perfil do cliente ideal definidos', 'Redes sociais atuais auditadas', 'Posicionamento claro: oferta, dor, diferencial e mensagem', 'Linha editorial definida', 'Pelo menos 30 dias de conteúdo já publicado', 'Página ou perfil de destino coerente com a campanha', 'Perguntas frequentes e roteiro de atendimento prontos', 'Prova social do nicho, dentro das regras da profissão'];
/* Casos fictícios. Só existem no modo demonstração e nunca são gravados. */
const DEMOS = [
  { nome: 'Psicóloga que nunca anunciou', a: { nome: 'Consultório Exemplo', modelo: 'liberal', segmento: 'Psicologia', cidade: 'Santos e atendimento on-line', anos: 6, regulamentada: 'auto', produto: 'Psicoterapia individual para adultos', publico: 'Adultos de 28 a 45 anos com ansiedade ligada ao trabalho', diferencial: 'Atendimento com horário à noite', objetivo: 'Preencher a agenda da noite', fat: 12000, fatM1: 11600, fatM2: 12100, fatM3: 12300, metaFat6: 16000, custoFixo: 4200, custoVar: 1800, verbaDisp: 2200, mesesSust: 4, preco: 200, vendasMes: 60, variosProdutos: 'nao', recompra: 'sim', freqMes: 4, relacMeses: 7, canais: ['indicacao', 'instagram'], pctInd: 70, pctInsta: 30, pctGoogle: 0, pctPago: 0, pctOutros: 0, clientesNovos: 4, contatos: 16, contatosClientes: 4, processo: 'nao', jaAnunciou: 'nunca', quemAtende: 'A própria psicóloga', tempoResp: 'mesmo_dia', followup: 'nao', crm: 'nao', agend: 7, comparec: 85, vendasProp: 4, motivos: ['preco', 'sumiu'], atende: 15, capMax: 24, vagas: 9, equipe: 'sim', estrutura: 'sim', limiteCresc: 9, metaClientes: 3, metaFat: 16000, prazoMeta: 4, investMes: 1800, confort: 1800, limiteMax: 2500, teste: 'sim', escala: 'sim' }, hyp: { gestaoC: 700, gestaoI: 700, gestaoA: 700 } },
  { nome: 'Oficina pronta para acelerar', a: { nome: 'Oficina Exemplo', modelo: 'local', segmento: 'Oficina mecânica', cidade: 'São Vicente', anos: 12, produto: 'Revisão e manutenção preventiva', publico: 'Donos de carro com mais de cinco anos de uso', diferencial: 'Orçamento por vídeo antes de mexer no carro', objetivo: 'Ocupar os elevadores parados', fat: 90000, fatM1: 86000, fatM2: 91000, fatM3: 93000, metaFat6: 120000, custoFixo: 25000, margem: 45, verbaDisp: 9000, mesesSust: 6, vendasMes: 150, recompra: 'sim', freqMes: 0.25, relacMeses: 24, canais: ['indicacao', 'pago', 'google'], pctInd: 45, pctInsta: 5, pctGoogle: 25, pctPago: 20, pctOutros: 5, clientesNovos: 60, contatos: 300, contatosClientes: 60, processo: 'sim', jaAnunciou: 'sim', plataforma: ['meta', 'googleads'], gestor: 'Profissional autônomo', investe: 3000, leadsAds: 150, clientesAds: 24, outrosCustosMkt: 1200, rastreia: 'sim', impressoes: 180000, cliques: 2400, quemAtende: 'Recepção', tempoResp: 'minutos', followup: 'sim', crm: 'sim', agend: 110, comparec: 80, vendasProp: 60, atende: 150, capMax: 230, vagas: 80, equipe: 'sim', estrutura: 'sim', limiteCresc: 70, metaClientes: 35, metaFat: 120000, prazoMeta: 6, investMes: 6000, confort: 6000, limiteMax: 9000, teste: 'sim', escala: 'sim' }, hyp: { gestaoC: 1500, gestaoI: 1500, gestaoA: 2000 } },
  { nome: 'Clínica com a agenda cheia', a: { nome: 'Clínica Exemplo', modelo: 'clinica', segmento: 'Clínica de estética', cidade: 'Praia Grande', anos: 4, produto: 'Limpeza de pele e peeling', fat: 48000, custoFixo: 19000, margem: 55, vendasMes: 160, recompra: 'asvezes', freqMes: 0.5, relacMeses: 10, canais: ['instagram', 'indicacao'], pctInd: 35, pctInsta: 65, pctGoogle: 0, pctPago: 0, pctOutros: 0, contatos: 140, contatosClientes: 18, processo: 'parcial', jaAnunciou: 'parou', investe: 1500, leadsAds: 48, rastreia: 'nao', tempoResp: 'dia_seguinte', followup: 'nao', crm: 'parcial', atende: 120, capMax: 120, vagas: 0, equipe: 'nao', estrutura: 'parcial', metaFat: 65000, prazoMeta: 6, investMes: 3000, limiteMax: 4000, mesesSust: 3, teste: 'sim', escala: 'sim' }, hyp: { gestaoI: 1200 } }
];
/* Exemplos mostrados embaixo de cada pergunta. É sempre a mesma empresa fictícia, para as contas fecharem entre si. */
const EXEMPLOS = {
  nome: "Oficina do Bairro.",
  cidade: "Santos, São Vicente e Praia Grande.",
  anos: "abriu em 2021 e estamos em 2026, são 5 anos.",
  produto: "revisão completa do carro.",
  publico: "donos de carro com mais de cinco anos de uso, que moram a até 10 km.",
  diferencial: "manda o orçamento por vídeo antes de mexer no carro.",
  objetivo: "ocupar os horários vazios de terça a quinta.",
  fat: "entraram R$ 19.000, R$ 20.000 e R$ 21.000 em três meses. A média é R$ 20.000.",
  fatM1: "se estamos em junho, é o que entrou em março: R$ 19.000.",
  fatM2: "se estamos em junho, é o que entrou em abril: R$ 20.000.",
  fatM3: "se estamos em junho, é o que entrou em maio: R$ 21.000.",
  metaFat6: "fatura R$ 20.000 hoje e quer chegar a R$ 28.000.",
  custoFixo: "aluguel de R$ 3.000, salário de R$ 4.500 e sistemas de R$ 500 somam R$ 8.000.",
  custoVar: "peças de R$ 4.000, comissão de R$ 1.000 e imposto e cartão de R$ 1.000 somam R$ 6.000.",
  margem: "vendeu R$ 20.000 e gastou R$ 6.000 para entregar. Sobram R$ 14.000, que são 70%.",
  lucro: "dos R$ 14.000 que sobraram, tire R$ 8.000 de custo fixo. O lucro é R$ 6.000.",
  verbaDisp: "depois de pagar tudo, pode separar R$ 1.500.",
  mesesSust: "tem R$ 6.000 guardados para isso e vai usar R$ 1.500 por mês. São 4 meses.",
  preco: "a revisão custa R$ 200.",
  vendasMes: "fez 100 serviços no mês, mesmo que alguns para o mesmo cliente. São 100.",
  ticketInf: "R$ 20.000 divididos por 100 vendas dão R$ 200.",
  maiorMargem: "troca de óleo.",
  freqMes: "50 clientes fizeram 100 compras no mês. Cada um comprou 2 vezes.",
  relacMeses: "começa em janeiro e para em outubro. São 10 meses.",
  cancelMes: "de 50 clientes, 5 não voltaram neste mês. Escreva 5.",
  receitaCliente: "R$ 200 por compra, 2 vezes por mês, por 10 meses, dão R$ 4.000.",
  pctInd: "de 10 clientes novos, 4 vieram por indicação. São 40%.",
  pctInsta: "de 10 clientes novos, 1 veio do Instagram. São 10%.",
  pctGoogle: "de 10 clientes novos, 1 achou no Google. São 10%.",
  pctPago: "de 10 clientes novos, 4 vieram de anúncio. São 40%.",
  pctOutros: "se nenhum veio de outro lugar, escreva 0.",
  clientesNovos: "10 pessoas compraram pela primeira vez no mês.",
  contatos: "40 pessoas novas chamaram no WhatsApp, ligaram ou escreveram.",
  contatosClientes: "das 40 que chamaram, 10 compraram.",
  gestor: "agência, profissional autônomo ou o próprio dono.",
  investe: "pagou R$ 400 ao Instagram no mês.",
  leadsAds: "16 pessoas chamaram por causa do anúncio.",
  clientesAds: "das 16, 4 compraram.",
  outrosCustosMkt: "pagou R$ 200 a quem cuida dos anúncios.",
  cplInf: "R$ 400 divididos por 16 contatos dão R$ 25.",
  cacInf: "R$ 400 divididos por 4 clientes dão R$ 100.",
  roasInf: "gastou R$ 400 e vendeu R$ 800. São 2 vezes.",
  impressoes: "o anúncio apareceu 16.000 vezes.",
  cliques: "160 pessoas clicaram.",
  quemAtende: "a recepcionista, das 9h às 18h.",
  qualificados: "dos 40 contatos, 30 moram perto e podem pagar.",
  agend: "dos 40 contatos, 20 marcaram horário.",
  comparec: "de 20 marcados, 16 apareceram. São 80%.",
  vendasProp: "dos 20 que marcaram, 10 compraram.",
  motivosTxt: "pedem o preço e não respondem mais.",
  atende: "50 clientes diferentes passaram por lá no mês.",
  capMax: "com a equipe de hoje, daria para atender 70.",
  vagas: "70 de capacidade menos 50 atendidos dão 20 vagas.",
  limiteCresc: "cabem mais 20 sem chamar ninguém.",
  metaCresc: "quero lotar a agenda sem trabalhar no domingo.",
  metaClientes: "hoje chegam 10 por mês e quer 15. Escreva 5.",
  metaFat: "R$ 28.000 por mês.",
  prazoMeta: "quer chegar lá em outubro e estamos em junho. São 4 meses.",
  investMes: "gostaria de investir R$ 1.200.",
  confort: "com R$ 1.000 ficaria tranquilo.",
  limiteMax: "acima de R$ 1.500 faria falta no caixa."
};

/* Explicação de cada título do Planejamento de investimento: t título, o o que é, e exemplo, d dica. Os exemplos usam números redondos inventados; o valor do diagnóstico aparece à parte. */
const AJUDA = {
  cpl: { t: 'Custo por contato (CPL)', o: 'É quanto se gasta em anúncios para uma pessoa entrar em contato, por mensagem, formulário ou ligação.', e: 'Gastou R$ 500 em anúncios e 20 pessoas chamaram. R$ 500 divididos por 20 dão R$ 25 por contato.', d: 'São três valores porque o preço varia. Quem já anunciou deve usar o número real das campanhas.' },
  cplLo: { t: 'Custo por contato favorável', o: 'É o valor se a campanha for bem: contato mais barato do que o esperado.', e: 'Com R$ 500 e contato a R$ 15, chegam cerca de 33 pessoas.', d: 'Use o melhor mês que o cliente já teve, não um sonho.' },
  cplBase: { t: 'Custo por contato central', o: 'É o valor mais provável. As contas principais da ferramenta usam este número.', e: 'Com R$ 500 e contato a R$ 25, chegam 20 pessoas.', d: 'Se for preencher um só campo, preencha este.' },
  cplHi: { t: 'Custo por contato desfavorável', o: 'É o valor se a campanha for mal: contato mais caro do que o esperado.', e: 'Com R$ 500 e contato a R$ 35, chegam cerca de 14 pessoas.', d: 'Serve para ver se o negócio aguenta o mês ruim.' },
  conv: { t: 'Conversão de contato em cliente', o: 'É a parte das pessoas que entraram em contato e compraram.', e: 'De 50 pessoas que chamaram, 4 compraram. 4 divididos por 50 dão 8%.', d: 'Conte só quem pagou. Reunião marcada e proposta enviada ainda não são venda.' },
  convLo: { t: 'Conversão desfavorável', o: 'É a taxa se poucas pessoas comprarem.', e: 'Com 5%, de cada 100 contatos saem 5 clientes.', d: 'Quem vem de anúncio ainda não conhece o negócio e costuma comprar menos do que quem vem por indicação.' },
  convBase: { t: 'Conversão central', o: 'É a taxa mais provável. Sem ela, a ferramenta não monta cenários.', e: 'Com 8%, de cada 100 contatos saem 8 clientes.', d: 'Se ainda não houve venda, o que você digitar aqui é uma simulação, não uma previsão.' },
  convHi: { t: 'Conversão favorável', o: 'É a taxa se o atendimento e a oferta funcionarem bem.', e: 'Com 12%, de cada 100 contatos saem 12 clientes.', d: 'Use um número que já aconteceu ao menos uma vez.' },
  gestao: { t: 'Custo mensal de gestão da agência', o: 'É o que o cliente paga pelo trabalho de criar e cuidar das campanhas. Não entra na verba de anúncios.', e: 'Verba de R$ 1.000, mais R$ 121,50 de impostos e R$ 800 de gestão: o custo total é R$ 1.921,50 por mês.', d: 'Se ficar em branco, a conta considera zero e o resultado parece melhor do que é.' },
  gestaoC: { t: 'Gestão no cenário conservador', o: 'É o valor da gestão quando a verba é a menor dos três cenários.', e: 'Você cobra R$ 800 para cuidar de poucos anúncios. Digite 800.', d: 'Se o valor for igual nos três cenários, preencha só um campo.' },
  gestaoI: { t: 'Gestão no cenário intermediário', o: 'É o valor da gestão quando a verba é a do meio.', e: 'Com mais anúncios para acompanhar, o valor sobe para R$ 1.000. Digite 1000.', d: 'Este valor também entra na conta de quanto anunciar para a gestão se pagar.' },
  gestaoA: { t: 'Gestão no cenário agressivo', o: 'É o valor da gestão quando a verba é a maior dos três cenários.', e: 'Com mais públicos e mais peças, o valor sobe para R$ 1.200. Digite 1200.', d: 'Este valor é descontado do caixa antes de calcular quanto sobra para anúncios.' },
  regra: { t: 'Regras do cálculo', o: 'São quatro ajustes que deixam a conta mais cuidadosa. Eles já vêm preenchidos.', e: 'Se você não mexer em nada, a ferramenta usa 12,15% de impostos, contato 15% mais caro no agressivo, 3 meses e 3 vezes.', d: 'Só mude quando houver um motivo claro. Para desfazer, use “Voltar às sugestões”.' },
  imposto: { t: 'Impostos sobre a mídia', o: 'É o que a plataforma cobra a mais, em impostos, sobre o valor dos anúncios.', e: 'Para usar R$ 1.000 em anúncios com 12,15% de impostos, o cliente paga R$ 1.121,50.', d: '12,15% é a referência da NX1 para a Meta em 2026. Confira na fatura do cliente.' },
  encarece: { t: 'CPL mais caro no agressivo', o: 'Com mais verba, o anúncio passa a buscar gente menos interessada, e cada contato fica mais caro.', e: 'O contato custa R$ 25. Com 15% a mais, custa R$ 28,75 no cenário agressivo. R$ 1.000 trazem cerca de 35 contatos, em vez de 40.', d: 'Se o cliente já aumentou a verba antes, use a alta que aconteceu de verdade.' },
  retorno: { t: 'Prazo para recuperar o CAC', o: 'CAC é quanto custa conquistar um cliente. Este campo diz em quantos meses esse gasto precisa voltar.', e: 'Cada cliente deixa R$ 500 de margem por mês. Em 3 meses são R$ 1.500. Então, por este prazo, conquistar um cliente pode custar até R$ 1.500.', d: 'Com pouco dinheiro em caixa, use um prazo menor.' },
  razao: { t: 'Quantas vezes a margem deve cobrir o CAC', o: 'É a folga entre o que o cliente deixa de margem enquanto compra e o que custou conquistá-lo.', e: 'O cliente deixa R$ 6.000 de margem no total. Dividindo por 3, conquistá-lo pode custar até R$ 2.000.', d: 'A ferramenta compara este valor com o do prazo e usa o menor dos dois.' }
};

/* Para cada item da Recomendação: a causa por trás dele, com os números da entrevista, e o pedido pronto que abre no Claude Code.
   Só vale na tela. O PDF do cliente não leva botão nem diagnóstico interno. */
const PASTA = '/Users/alexandre.nardelliproton.me/Documents/GitHub/cerebro-NX1';
const daCasa = r => /^nx1\b/.test(Motor.norm(r.a.nome || ''));

/* Quanto o negócio fatura com a agenda cheia, e o que a meta pede. */
function contaAgenda(r) {
  const a = r.a; if (!r.fat || !a.atende || !a.capMax) return null;
  const porCliente = r.fat / a.atende, teto = porCliente * a.capMax;
  return { porCliente, teto, precisa: r.metaFat ? Math.ceil(r.metaFat / porCliente - 1e-9) : null, porClienteMeta: r.metaFat ? r.metaFat / a.capMax : null };
}
function causaAgenda(r) {
  const c = contaAgenda(r), cap = r.a.capMax;
  if (r.vagas !== 0) return null;
  if (!c) return 'O cliente informou zero vaga. Falta saber quantos atende e quantos caberiam para medir o tamanho do aperto.';
  if (r.a.atende < cap) return `Atende ${F.num(r.a.atende)} e caberiam ${F.num(cap)}, mas informou que não abre vaga agora. O limite não é a agenda: é outra coisa, e precisa ser nomeada.`;
  if (!r.metaFat || c.teto >= r.metaFat) return `Com ${pl(cap, 'cliente', 'clientes')}, a agenda está cheia e o faturamento para em ${F.din(c.teto)} por mês. Só entra cliente novo se sair outro ou se cada um tomar menos tempo.`;
  return `Com ${pl(cap, 'cliente', 'clientes')}, o faturamento para em ${F.din(c.teto)} por mês. A meta de ${F.din(r.metaFat)} não cabe nessa agenda: pede ${c.precisa} clientes no valor atual, ou ${F.din(c.porClienteMeta)} por cliente nos ${F.num(cap)} lugares de hoje.`;
}
/* O que impede hoje de sair do R$ 0, na ordem em que precisa ser resolvido. */
function travas(r) {
  const t = [];
  if (r.mc !== null && r.mc <= 0) t.push('a venda não deixa margem');
  if (r.vagas === 0) t.push('não há vaga para cliente novo');
  if (r.capFin === 0) t.push('não há caixa para o teste');
  if (r.convZero) t.push(`nenhum dos ${F.num(r.zeroDe)} contatos por mês virou cliente`); else if (r.convBaixa) t.push(`só ${F.pct(r.convObs)} dos contatos viram clientes`);
  return t;
}
const lista = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1];

const ARQ = {
  agenda: ['negocio/governanca/contexto/teto-de-capacidade.md', 'negocio/areas/cs/horas-por-frente.md', 'negocio/financeiro/mrr-e-carteira.md', 'PAINEL.md (seção Linha de montagem)'],
  venda: ['negocio/areas/comercial/pipeline/prospeccao-ativa.md', 'negocio/areas/comercial/gestao/painel-funil.md', 'negocio/areas/comercial/PLAYBOOK-COMERCIAL.md'],
  organico: ['negocio/projetos/clientes/nx1-marketing-digital/07_STATUS.md', 'negocio/areas/marketing-nx1/reativacao-2026-11/07-linha-editorial.md', 'negocio/areas/marketing-nx1/reativacao-2026-11/08-calendario-30d.md'],
  verba: ['negocio/governanca/regras/conteudo-antes-trafego.md', 'negocio/areas/marketing-nx1/midia-paga/2026-12-24-plano-meta-andromeda.md', 'negocio/financeiro/mrr-e-carteira.md']
};
const PASSOS_AGENDA = ['Confirme quantos clientes ou frentes estão ativos hoje e quantas horas por mês cada um consome. Se não houver medição, monte o registro mais simples possível e diga o que eu preciso anotar.',
  'Refaça a conta da capacidade: horas de entrega disponíveis divididas pelas horas médias por cliente. Mostre a conta.',
  'Compare três saídas com número: gastar menos horas por cliente, passar parte do trabalho para outra pessoa ou automação, e subir o valor por cliente. Diga quantas vagas ou quantos reais cada uma abre.',
  'Recomende uma e escreva o passo a passo de 30 dias.'];
const PASSOS_VENDA = ['Levante os contatos dos últimos 90 dias: de onde vieram, quem respondeu, quem chegou a reunião, quem recebeu proposta e onde cada um parou.',
  'Ache a etapa em que mais gente some. Com poucos contatos, trate como sinal, não como prova.',
  'Prepare a retomada de quem ainda pode comprar, em rascunho para eu aprovar.',
  'Proponha um só ajuste no atendimento ou na oferta e diga como medir se funcionou.'];

/* chave do item -> { t: tarefa, d: diagnóstico revisado, p: passos, f: tema dos arquivos, ok: quando está resolvido } */
function acao(k, r) {
  const g = r.gargalos[0], ag = causaAgenda(r), tr = travas(r), H = r.H;
  const agenda = (t, d) => ({ t, d, p: PASSOS_AGENDA, f: 'agenda', ok: 'a capacidade tem conta com número medido ou marcado como estimativa, e há uma saída escolhida que abre pelo menos uma vaga ou aumenta o valor por cliente.' });
  const venda = (t, d) => ({ t, d, p: PASSOS_VENDA, f: 'venda', ok: 'existe um funil com número em cada etapa, a etapa que mais perde está nomeada e a retomada está pronta para eu aprovar.' });
  const medir = (t, d) => ({ t, d, p: ['Procure o número real nos registros e nas contas de anúncio que já existem. Não use média de mercado como se fosse dado.', 'Se não houver, monte a medição: origem, data e desfecho de cada contato.', 'Diga com quantos contatos o número passa a ser confiável e em quanto tempo isso acontece no ritmo atual.', 'Informe o valor que devo digitar em Planejamento de investimento.'], f: 'venda', ok: 'a hipótese foi trocada por número medido, ou há medição ligada com data para ler o resultado.' });
  const campanha = (t, d) => ({ t, d, p: ['Confira os oito pré-requisitos, um a um, com a prova de cada um.', 'Escreva o plano do teste: uma oferta, um público principal, poucos anúncios, verba, duração e valor máximo de perda.', 'Defina as metas de custo por contato e por cliente e o ponto em que a campanha para.', 'Deixe tudo pronto para eu aprovar, sem ligar nada.'], f: 'verba', ok: 'o plano do teste cabe em uma página, com verba, limite de perda e critério de parada, esperando a minha aprovação.' });
  switch (k) {
    case 'gargalo': {
      if (!g) return venda('Achar o gargalo principal', 'As respostas não apontam um gargalo claro. O primeiro trabalho é achar em que etapa o negócio perde cliente.');
      if (g.area === 'operacao' && ag) return agenda('Abrir vaga antes de comprar contatos', `O gargalo principal é a agenda. ${ag}`);
      if (g.area === 'comercial') return venda('Corrigir o caminho do contato até a venda', `O gargalo principal é: ${g.titulo.toLowerCase()}. ${g.prova}`);
      return { t: `Resolver: ${g.titulo.toLowerCase()}`, d: `O gargalo principal é: ${g.titulo.toLowerCase()}. ${g.prova}`, p: ['Confirme o número que sustenta esse gargalo.', `Desenvolva esta correção em passos: ${g.acao}`, 'Mostre quanto cada passo muda no resultado do mês.', 'Entregue o plano de 30 dias com responsável e data.'], f: g.area === 'financeiro' ? 'verba' : g.area === 'operacao' ? 'agenda' : 'venda', ok: 'o número que gerou o gargalo tem uma meta, um responsável e uma data.' };
    }
    case 'organico': return { t: 'Manter o conteúdo orgânico ativo', d: r.vagas === 0 ? 'Com a agenda cheia, o conteúdo não precisa trazer volume agora. O papel dele é mostrar prova e manter quem já conhece por perto, com um ritmo que caiba nas horas que sobram.' : 'O conteúdo é o que a pessoa vê antes de responder ao anúncio. Sem prova e constância, o contato pago chega frio e custa mais caro.',
      p: ['Veja quando foi a última publicação em cada canal e se existe alguma pausa decidida. Se houver pausa por decisão minha, não religue: me pergunte primeiro.', 'Proponha o menor ritmo que dá para manter por 90 dias.', 'Monte as próximas quatro semanas com tema, formato e objetivo, a partir do que já está pronto.', 'Diga qual prova real pode entrar e qual autorização falta.'], f: 'organico', ok: 'há quatro semanas de pauta prontas para aprovar, em um ritmo que cabe na rotina.' };
    case 'zero': { const d = tr.length ? `O R$ 0 não é falta de verba${r.capFin ? `: a verba informada é de ${F.din(r.capFin)} por mês` : ''}. O que segura é que ${lista(tr)}.${tr.length > 1 ? ' Resolver só um dos pontos não libera a campanha.' : ''}`.replace('não é falta de verba.', 'tem causa definida.') : `O R$ 0 vem do diagnóstico: ${r.ver.motivo}`;
      return { t: 'Sair do R$ 0 em anúncios', d, p: ['Confirme cada trava com o dado mais novo que existir.', 'Diga a ordem de resolução e por que a primeira vem primeiro.', 'Para cada trava, defina o número que a libera, por exemplo: uma vaga aberta ou uma venda fechada.', 'Confira também os oito pré-requisitos de anúncio e diga quais estão prontos, com a prova.'], f: 'verba', ok: 'há uma lista curta de condições para anunciar, cada uma com número, responsável e data.' }; }
    case 'limite': { const fin = r.orc.fin, d = r.vagas === 0 && fin ? `A verba informada permitiria até ${F.din(fin)} por mês em anúncios, já sem ${H.gestaoInformada ? 'impostos e gestão' : 'os impostos'}. Quem zera o limite é a agenda, então aumentar a verba não muda nada. ${r.convZero ? 'Abrir vaga e fazer a primeira venda são os dois passos que fazem esse limite subir.' : 'Cada vaga aberta faz esse limite subir.'}` : r.convZero ? 'O limite depende de saber quantos contatos viram cliente, e até agora nenhum virou. A primeira venda é o que permite calcular um limite de verdade.' : r.capFin === 0 ? `O limite é zero por causa do caixa: a capacidade foi ${r.capFinNota}.` : `O limite é o menor valor entre caixa${fin ? ` (${F.din(fin)})` : ''} e agenda${r.orc.op !== null ? ` (${F.din(r.orc.op)})` : ''}. Aumentar o maior dos dois não muda o resultado.`;
      return r.vagas === 0 ? agenda('Aumentar o limite sustentável', d) : { t: 'Aumentar o limite sustentável', d, p: ['Confirme os dois números: quanto o caixa aguenta e quantos clientes novos a agenda comporta por mês.', 'Mostre qual dos dois segura hoje.', 'Proponha o que fazer para subir esse, com valor e prazo.'], f: 'verba', ok: 'está claro qual limite segura a verba e o que o faz subir.' }; }
    case 'motivo':
      if (r.ver.id === 'incompleto') return { t: 'Completar os dados que faltam', d: `Faltam: ${r.faltam.slice(0, 5).join('; ') || 'custo por contato e conversão'}. Sem isso, qualquer valor de verba seria chute.`, p: ['Procure cada dado que falta nos arquivos e registros.', 'Liste o que achou, com a fonte e a data.', 'Para o que não existir, escreva a pergunta exata que devo fazer.'], f: 'venda', ok: 'cada dado tem valor com fonte, ou uma pergunta pronta para o cliente.' };
      if (r.mc !== null && r.mc <= 0) return { t: 'Fazer a venda deixar margem', d: `A margem de contribuição é ${F.pct(r.mc)}. Mais clientes aumentam a perda, então preço e custo vêm antes de tudo.`, p: ['Confira os custos variáveis, item por item.', 'Calcule o preço mínimo para sobrar margem.', 'Compare subir preço, cortar custo e trocar o produto principal.'], f: 'verba', ok: 'há um preço e um custo que deixam margem positiva, com a conta à mostra.' };
      if (r.vagas === 0) { const c = contaAgenda(r); return agenda('Criar espaço para receber cliente novo', `${r.ocupacao !== null ? `A ocupação está em ${F.pct(r.ocupacao)}. ` : ''}O limite declarado é a peça que decide tudo aqui, então ele precisa vir de horas medidas, não de sensação.${c ? ` Hoje cada cliente representa ${F.din(c.porCliente)} por mês.` : ''}`); }
      if (r.convZero || r.convBaixa) return venda('Vender para os contatos que já chegam', r.convZero ? `De ${F.num(r.zeroDe)} contatos por mês, nenhum comprou. ${r.zeroDe < 30 ? 'É pouca gente para concluir que a oferta é ruim: primeiro é preciso saber em que etapa cada um parou.' : 'O volume já permite dizer que há um problema no atendimento, na oferta ou no perfil de quem chega.'}` : `A conversão é ${F.pct(r.convObs)}, e o piso de referência é ${F.pct(r.pisoConv)}. Mais contatos agora só repetem a perda.`);
      if (r.ver.id === 'nao') return { t: 'Tirar a trava financeira', d: r.ver.motivo, p: ['Confirme lucro, reserva e verba disponível com a fonte.', 'Mostre quanto falta para um teste caber com segurança.', 'Proponha de onde esse dinheiro sai, sem dívida nova.'], f: 'verba', ok: 'está definido quanto falta para o teste e de onde sai.' };
      return campanha('Preparar o próximo passo da campanha', r.ver.motivo);
    case 'canais': return venda('Trazer cliente por canal de baixo custo', `${r.canal ? `Hoje o canal mais forte é ${r.canal.nome}. ` : ''}Sem verba de anúncio, o caminho mais curto é quem já conhece o negócio: indicação e contatos antigos.`);
    case 'cpl': return medir('Trocar o custo por contato estimado por um medido', `O cálculo usa ${F.cpl(H.cplBase)} por contato. ${r.medido ? 'O número vem do histórico, e vale conferir se continua atual.' : 'É hipótese: se o real for o dobro, o custo por cliente também dobra.'}`);
    case 'conv': return medir('Trocar a conversão estimada por uma medida', `O cálculo usa ${F.num(H.cvBase)}% de contatos que viram clientes. ${r.convObs ? `A entrevista informou ${F.pct(r.convObs)} em todos os canais; contato de anúncio costuma converter menos.` : 'Ainda não há medição própria.'}`);
    case 'meta': return campanha('Aproximar a verba da meta', `A meta pede ${F.num(Math.ceil(r.leadsMeta))} contatos por mês. ${r.contatos ? `Hoje chegam ${F.num(r.contatos)}. ` : ''}Subir a conversão reduz essa conta sem gastar mais.`);
    case 'agenda': return agenda('Preparar a agenda para os clientes novos', `Há ${pl(r.vagas, 'vaga', 'vagas')}. Se a campanha encher tudo, a verba precisa cair logo depois, e isso deve estar combinado antes.`);
    case 'dados': return acao('motivo', { ...r, ver: { ...r.ver, id: 'incompleto' } });
    case 'campanha': return campanha('Preparar a campanha', r.rec ? `O valor indicado é ${F.din(r.rec.midia)} por mês. ${r.medido ? 'O custo por contato já foi medido, então o foco é manter o custo por cliente dentro do limite.' : 'Custo por contato e conversão ainda são hipóteses: o teste existe para medir os dois.'}${r.cacMax ? ` O limite saudável é ${F.din(r.cacMax)} por cliente.` : ''}` : r.ver.motivo);
  }
  return null;
}
/* Pedido completo. Números da entrevista vão marcados como declarados, para o Claude Code conferir antes de usar. */
function pedido(k, r, texto) {
  const x = acao(k, r); if (!x) return null; const casa = daCasa(r), a = r.a, T = v => String(v).replace(/[\u00a0\u202f]/g, ' ');
  const n = [['Faturamento por mês', r.fat && F.din(r.fat)], ['Valor médio por venda', r.ticket && F.din(r.ticket)], ['Margem de contribuição', r.mc !== null && F.pct(r.mc)], ['Lucro por mês', r.lucro !== null && F.din(r.lucro)], ['Meta de faturamento', r.metaFat && F.din(r.metaFat) + (r.prazoFat ? ` em ${r.prazoFat} meses` : '')],
    ['Clientes atendidos e máximo', a.atende !== undefined && a.capMax && `${F.num(a.atende)} de ${F.num(a.capMax)}`], ['Vagas', r.vagas !== null && F.num(r.vagas)], ['Contatos por mês', r.contatos !== null && F.num(r.contatos)], ['Contatos que viraram clientes', r.convObs !== null && F.pct(r.convObs)], ['Verba mensal considerada (informada, a confirmar)', r.capFin !== null && F.din(r.capFin)]].filter(l => l[1]);
  return T([`${a.nome || 'Cliente'}: ${x.t}`, '',
    'Resolva este item do diagnóstico do NX1 Marketing Intelligence.',
    `Item do relatório: "${texto}"`, `Resultado geral: ${r.ver.titulo}.`, `Diagnóstico revisado: ${x.d}`, '',
    'NÚMEROS DA ENTREVISTA (declarados; confira antes de usar)', ...n.map(l => `- ${l[0]}: ${l[1]}`), ...(r.faltam.length ? [`- Não informado: ${r.faltam.join('; ')}`] : []), '',
    'ONDE OLHAR PRIMEIRO', ...(casa ? [...ARQ[x.f].map(f => `- ${f}`), ...(x.f === 'agenda' ? ['- Atenção: o limite de 3 frentes é estimativa de 20/08/2026, sem horas medidas, e mrr-e-carteira.md ainda fala em 8 clientes. Diga qual vale e corrija o que estiver velho.'] : [])] : ['- A pasta do cliente em negocio/projetos/clientes/, começando pelo 07_STATUS.md.', '- Se não houver pasta, trabalhe só com os números acima e diga isso.']), '',
    'O QUE FAZER', ...x.p.map((p, i) => `${i + 1}. ${p}`), '',
    `ESTÁ RESOLVIDO QUANDO: ${x.ok}`, '',
    'REGRAS', '- Se o dado novo contrariar o diagnóstico, diga primeiro e corrija a conclusão.', '- Não invente número. Estimativa vai marcada como estimativa.', '- Não ligue campanha, não gaste, não publique e não mande mensagem a ninguém sem o meu sim.', '- Comece pela resposta, em português simples, e me faça no máximo uma pergunta por vez.'].join('\n'));
}
const linkCode = p => `claude://code/new?folder=${encodeURIComponent(PASTA)}&q=${encodeURIComponent(p)}`;

/* Texto consultivo, plano de 90 dias e modelo do relatório. Só afirma o que está nos dados de r (saída do motor). */
const F = {
  din: (v, c = 0) => v === null || v === undefined || !isFinite(v) ? '–' : (v < 0 ? '-' : '') + 'R$\u00a0' + Math.abs(v).toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c }),
  cpl: v => F.din(v, v !== null && v < 100 ? 2 : 0),
  num: (v, c = 1) => v === null || v === undefined || !isFinite(v) ? '–' : v.toLocaleString('pt-BR', { maximumFractionDigits: v >= 100 ? 0 : c }),
  pct: (v, c = 1) => v === null || v === undefined || !isFinite(v) ? '–' : (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: c }) + '%',
  faixa: (x, y, f) => f(Math.min(x, y)) === f(Math.max(x, y)) ? f(x) : `${f(Math.min(x, y))} a ${f(Math.max(x, y))}`
};
const pl = (v, s, p) => `${F.num(v)} ${v === 1 ? s : p}`;
const paybackTxt = p => !p ? '–' : p.nunca ? 'Não se paga' : p.mes1 ? 'No 1º mês' : p.primeira ? 'Na 1ª compra' : `${p.meses} meses`;
const SAUDE = { fecha: 'Conta fecha', aperta: 'Margem apertada', perde: 'Custa mais que a margem', indefinido: 'Falta margem ou ticket' };
const rot = (k, v) => { for (const e of ETAPAS) for (const g of e.g) for (const f of g.f) if (f.k === k && f.o) return [].concat(v || []).map(x => (f.o.find(o => o[0] === x) || [, x])[1]).join(', '); return v; };

function riscos(r, c) {
  const l = [];
  if (c.saude === 'perde') l.push(`Cada cliente custaria ${F.din(c.base.cacCompleto)} e deixaria ${F.din(r.cacQuebra)} de margem.`);
  if (c.saude === 'aperta') l.push('A margem paga o custo, mas com pouca folga ou retorno mais lento.');
  if (c.abaixoTeste) l.push(`Gera menos de ${r.orc.leadsTeste} contatos por mês, pouco para ler o resultado com segurança. Seriam precisos ${F.num(Math.ceil(r.orc.leadsTeste / c.base.leads), 0)} meses.`);
  if (c.gestao > c.midia) l.push('A gestão custa mais do que os anúncios: a verba está pequena para o serviço.');
  if (c.base.cortado) l.push('Os contatos passariam do que a agenda comporta.');
  if (r.reserva !== null && r.reserva < 3) l.push('A reserva cobre menos de três meses sem retorno.');
  if (c.id === 'agressivo') { l.push(`Considera contato ${F.pct(r.H.encarece)} mais caro, porque o público mais fácil se esgota.`); if (!r.medido) l.push('Depende de indicadores que este negócio ainda não tem.'); }
  if (c.id === 'conservador' && !c.abaixoTeste) l.push('Volume pequeno: um mês isolado pode enganar.');
  if (c.id === 'intermediario' && !r.medido) l.push('CPL e conversão ainda são hipóteses.');
  if (!r.H.gestaoInformada) l.push('O custo de gestão não foi informado, então o resultado está otimista.');
  return l.slice(0, 4);
}

function analise(r) {
  const a = r.a, S = [], /* item pode vir como [texto, chave]: a chave liga o item ao pedido em acoes.js */ s = (t, p) => { const l = p.filter(Boolean).map(x => Array.isArray(x) ? x : [x]); S.push({ t, p: l.map(x => x[0]), ks: l.map(x => x[1] || null) }); };
  const nome = a.nome || 'O negócio';
  s('Situação atual do negócio', [
    r.fat ? `${nome} fatura ${F.din(r.fat)} por mês${r.ticket ? `, com ticket médio de ${F.din(r.ticket)}` : ''}${r.mc !== null ? ` e margem de contribuição de ${F.pct(r.mc)}` : ''}.` : 'O faturamento não foi informado.',
    r.lucro !== null ? `O lucro mensal ${r.lucroOrigem === 'informado' ? 'informado' : 'estimado'} é de ${F.din(r.lucro)}.` : null,
    r.tendencia !== null && Math.abs(r.tendencia) >= 0.03 ? `Nos últimos três meses, o faturamento ${r.tendencia > 0 ? 'subiu' : 'caiu'} ${F.pct(Math.abs(r.tendencia))}.` : null,
    r.nunca ? 'Nunca investiu em anúncios, por isso não existe CPL, CAC nem ROAS histórico.' : r.hist && r.hist.inv ? `${a.jaAnunciou === 'parou' ? 'Já investiu' : 'Investe'} ${F.din(r.hist.inv)} por mês em anúncios${r.hist.cpl ? `, com contato a ${F.cpl(r.hist.cpl)}` : ''}.` : null,
    r.canal ? `O canal que mais traz clientes é ${r.canal.nome}${r.canal.pct !== null ? `, com ${F.num(r.canal.pct)}%` : ''}.` : null,
    r.convObs !== null ? `De cada 100 contatos, ${F.num(r.convObs * 100)} viram clientes.`.replace('De cada 100 contatos, 0 viram clientes.', 'Nenhum dos contatos informados virou cliente.') : null]);
  s('Principais gargalos', r.gargalos.length ? r.gargalos.slice(0, 5).map(g => `${g.titulo}. ${g.prova}`) : ['As respostas não apontam gargalo claro. Complete os dados que faltam antes de concluir que não há.']);
  s('Oportunidades de crescimento', [
    r.vagas ? `Há ${pl(r.vagas, 'vaga aberta', 'vagas abertas')}${r.ltvConta && r.recorrente ? `. Preenchidas, valem até ${F.din(r.vagas * r.ltvConta)} em receita ao longo do relacionamento` : r.ticket ? `. Preenchidas, valem ${F.din(r.vagas * r.ticket)} por mês` : ''}.` : null,
    r.recorrente ? `O cliente volta: cada um deixa cerca de ${F.din(r.ltvConta)} em ${r.relac} meses, contra ${F.din(r.ticket)} em uma compra.` : null,
    a.followup === 'nao' && r.contatos && r.convObs !== null ? `${F.num(r.contatos * (1 - r.convObs))} contatos por mês não fecham e ninguém os retoma. Essa é a demanda mais barata de recuperar.` : null,
    r.canal && r.canal.id === 'indicacao' && r.canal.concentra ? 'A força das indicações mostra satisfação. Um pedido de indicação organizado custa pouco.' : null,
    a.maiorMargem ? `O produto de maior margem é ${a.maiorMargem}. Ele é candidato natural a ser o foco da campanha.` : null,
    r.convObs !== null && !r.convBaixa && r.ref && r.convObs * 100 >= r.ref.conv[1] ? 'A conversão atual está saudável. Mais contatos do perfil certo tendem a virar venda.' : null]);
  s('Riscos financeiros e operacionais', [
    r.cacQuebra !== null && r.cacQuebra > 0 ? `Um cliente pode custar no máximo ${F.din(r.cacQuebra)} para não dar prejuízo. O valor saudável é até ${F.din(r.cacMax)}.` : null,
    r.capFinNota && /reduzida|zerada/.test(r.capFinNota) ? `A capacidade financeira foi ${r.capFinNota}.` : null,
    r.reserva !== null ? `A reserva sustenta ${pl(r.reserva, 'mês', 'meses')} sem retorno.` : 'Não se sabe por quanto tempo o caixa aguenta sem retorno.',
    r.ocupacao !== null ? `A ocupação está em ${F.pct(r.ocupacao)}.` : 'A capacidade máxima não foi informada, então há risco de vender mais do que se consegue atender.',
    r.rec && r.rec.pior.resL !== null ? `No cenário recomendado, a hipótese desfavorável dá resultado de ${F.din(r.rec.pior.resL)} por mês de campanha.` : null,
    a.teste === 'nao' ? 'O cliente não aceita período de teste. Sem isso, a recomendação de investir não se sustenta.' : null]);
  const est = r.gargalos.filter(g => g.peso >= 2 && g.area !== 'demanda').map(g => g.acao);
  s('O que estruturar antes do tráfego', [...new Set(est)].slice(0, 5).concat(['Conferir os oito pré-requisitos da NX1. Nenhuma campanha sobe antes de todos estarem prontos.']));
  const E = { incompleto: ['Completar os dados que faltam e refazer o cálculo antes de propor um valor.'], nao: ['Não abrir campanha. Trabalhar preço, custo, conversão e caixa primeiro.', 'Usar canais de baixo custo no intervalo: indicação, retomada de contatos antigos e ficha do Google.'], estruturar: ['Resolver o gargalo principal antes de comprar contatos novos.', 'Manter o conteúdo orgânico ativo, para a campanha futura encontrar uma base pronta.'],
    condicional: ['Fazer um teste curto, com valor de perda combinado antes.', 'Medir custo por contato e conversão reais e decidir pelo número.'], testar: ['Fazer um teste de 60 a 90 dias com uma oferta, um público principal e poucos anúncios.', 'Registrar a origem de todo contato, para trocar hipótese por dado.'],
    consistente: ['Manter investimento constante, com testes de público, anúncio e mensagem.', 'Subir a verba somente enquanto o custo por cliente ficar dentro do limite.'], escalar: ['Começar no intermediário e subir por etapas de até 20% por vez.', 'Voltar um degrau se o custo por cliente passar do limite por duas semanas.'] };
  const EK = { incompleto: ['dados'], nao: ['gargalo', 'canais'], estruturar: ['gargalo', 'organico'], condicional: ['campanha', 'cpl'], testar: ['campanha', 'conv'], consistente: ['campanha', 'limite'], escalar: ['campanha', 'limite'] };
  s('Estratégia recomendada', E[r.ver.id].map((x, i) => [x, EK[r.ver.id][i]]));
  s('Investimento recomendado', [
    r.rec ? [`${F.din(r.rec.midia)} por mês em anúncios, cerca de ${F.din(r.rec.diario)} por dia.`, 'campanha'] : r.ver.id === 'incompleto' ? ['Ainda sem valor: faltam dados.', 'dados'] : ['R$\u00a00 em anúncios neste momento.', 'zero'],
    sobe(r) ? `Esse é o ponto de chegada. A campanha começa com ${F.din(r.cen[1].midia)} por mês e sobe por etapas.` : null,
    r.rec ? `Somando impostos sobre a mídia${r.rec.gestao ? ` e gestão de ${F.din(r.rec.gestao)}` : ''}, o custo total é de ${F.din(r.rec.base.total)} por mês.` : null,
    r.orc.teste ? `O mínimo para um teste legível é ${F.din(r.orc.teste)} por mês em anúncios, o que gera cerca de ${r.orc.leadsTeste} contatos.` : null,
    r.orc.max !== null ? [`O limite sustentável hoje é ${F.din(r.orc.max)} por mês em anúncios.`, 'limite'] : null,
    r.orc.cabeTeste === false && !r.simulado ? 'O limite atual fica abaixo do mínimo de teste, então o resultado demora mais para ser confiável.' : null]);
  s('Justificativa técnica', [
    [r.ver.motivo, 'motivo'],
    r.H.prontas ? [`Custo por contato de ${F.cpl(r.H.cplBase)}, com fonte em: ${r.a_cplFonte || 'hipótese definida pelo consultor'}.`, 'cpl'] : null,
    r.H.prontas ? [`Conversão de ${F.num(r.H.cvBase)}%, com fonte em: ${r.a_convFonte || 'hipótese definida pelo consultor'}.`, 'conv'] : null,
    r.rec && r.rec.base.cacCompleto ? `Com isso, cada cliente custaria ${F.din(r.rec.base.cacCompleto)}, incluindo anúncios, impostos e gestão. A margem por cliente é de ${F.din(r.cacQuebra)}.` : null,
    r.metaCli && r.leadsMeta ? [`A meta de mais ${F.num(r.metaCli)} clientes por mês (${r.metaOrigem}) pede ${F.num(Math.ceil(r.leadsMeta))} contatos e ${F.din(r.orc.meta)} em anúncios.`, 'meta'] : null,
    r.capMes !== null && r.vagas > 0 ? [`A agenda comporta até ${F.num(r.capMes)} clientes novos por mês${r.mesesEncher > 1 ? `, o que preenche as ${F.num(r.vagas)} vagas em dois meses. Depois, a verba cai para repor quem sai` : ''}.`, 'agenda'] : null]);
  return S;
}

const sobe = r => r.ver.id === 'escalar' && !!r.rec && r.cen[1].midia < r.rec.midia;
function plano(r, pre) {
  const falta = PRE.filter((_, i) => !(pre || {})[i]), id = r.ver.id;
  const acoes = [...new Set(r.gargalos.map(g => g.acao))];
  const limite = r.cacMax ? `Parar e rever se o gasto em anúncios passar de ${F.din(r.cacMax * 3)} sem nenhum cliente.` : 'Combinar com o cliente o valor máximo de perda antes de começar.';
  if (['nao', 'estruturar', 'incompleto'].includes(id)) return [
    { t: 'Dias 1 a 30: corrigir', i: (id === 'incompleto' ? ['Levantar os dados que faltam: ' + r.faltam.slice(0, 4).join('; ') + '.'] : []).concat(acoes.slice(0, 4)) },
    { t: 'Dias 31 a 60: preparar', i: ['Registrar todo contato: origem, etapa e desfecho.', falta.length ? `Completar os pré-requisitos (faltam ${falta.length} de ${PRE.length}).` : 'Manter os pré-requisitos em dia.', 'Publicar conteúdo com constância e retomar contatos antigos.'] },
    { t: 'Dias 61 a 90: reavaliar', i: ['Refazer este diagnóstico com os números novos.', 'Liberar um teste somente se houver vaga, margem e caixa.', 'Se os números não mudaram, manter o foco na estrutura.'] }];
  const v = r.rec ? F.din(sobe(r) ? r.cen[1].midia : r.rec.midia) : 'a verba de teste';
  return [
    { t: 'Dias 1 a 30: base', i: [falta.length ? `Completar os pré-requisitos (faltam ${falta.length} de ${PRE.length}): ${falta.slice(0, 3).join('; ')}${falta.length > 3 ? '; e os demais' : ''}.` : 'Pré-requisitos prontos: a campanha pode começar já neste período.', 'Instalar a medição e registrar a origem de cada contato.', ...acoes.slice(0, 2)] },
    { t: 'Dias 31 a 60: campanha no ar', i: [`${sobe(r) ? 'Começar com' : 'Investir'} ${v} por mês em anúncios, sem mudar tudo ao mesmo tempo.`, 'Acompanhar toda semana custo por contato, tempo de resposta e agendamentos.', limite] },
    { t: 'Dias 61 a 90: decidir pelo número', i: [r.cplSust ? `Manter se o contato custar até ${F.cpl(r.cplSust)} com conversão de ${F.num(r.H.cvBase)}%.` : 'Comparar custo por cliente com a margem por cliente.', r.a.escala === 'sim' ? `Aumentar em etapas de até 20%${sobe(r) ? `, até ${F.din(r.rec.midia)},` : ''} se o custo por cliente ficar dentro do limite.` : 'Manter a verba: o cliente não prevê aumento de orçamento.', 'Refazer o diagnóstico com os dados reais no lugar das hipóteses.'] }];
}

function indicadores(r) {
  const l = [];
  if (r.cplSust) l.push(['CPL', 'custo por contato', `até ${F.cpl(r.cplSust)}`, `acima de ${F.cpl(r.cplMax)}`]);
  if (r.H.prontas) l.push(['Conversão', 'contatos que viram clientes', `${F.num(r.H.cvBase)}% ou mais`, `abaixo de ${F.num(r.H.cvLo)}%`]);
  if (r.cacMax) l.push(['CAC completo', 'custo total por cliente novo', `até ${F.din(r.cacMax)}`, `acima de ${F.din(r.cacQuebra)}`]);
  l.push(['Tempo de resposta', 'do contato à primeira resposta', 'minutos, em horário comercial', 'mais de 1 hora']);
  if (r.txComp !== null) l.push(['Comparecimento', 'quem agenda e vem', '80% ou mais', 'abaixo de 70%']);
  if (r.vagas !== null) l.push(['Ocupação', 'agenda usada', 'até 85%', 'acima de 95%']);
  return l;
}

const GLOSS = 'CPL é o custo por contato. CAC é o custo para conquistar um cliente. LTV é a receita que um cliente deixa durante todo o relacionamento. ROAS é a receita para cada R$ 1 em anúncios e não é lucro. Margem de contribuição é a receita menos os custos variáveis. Payback é o tempo até a margem pagar o CAC.';
const COR = { conservador: 's1', intermediario: 's2', agressivo: 's3' };

function linhasCenario(r) {
  const B = f => r.cen.map(c => f(c));
  return [
    ['Anúncios por mês', B(c => F.din(c.midia))], ['Média por dia', B(c => F.din(c.diario))], ['Gestão da agência', B(c => r.H.gestaoInformada ? F.din(c.gestao) : 'Não informada')], ['Impostos sobre a mídia', B(c => F.din(c.imposto))], ['Custo total por mês', B(c => F.din(c.base.total))],
    ['CPL projetado', B(c => F.cpl(c.cpl))], ['Contatos estimados', B(c => F.num(c.base.leads, 0)), B(c => F.faixa(c.pior.leads, c.melhor.leads, v => F.num(v, 0)))], ['Conversão usada', B(c => F.pct(c.conv))],
    ['Clientes projetados', B(c => F.num(c.base.cli)), B(c => F.faixa(c.pior.cli, c.melhor.cli, F.num))],
    ['CAC de mídia', B(c => F.din(c.base.cacMidia))], ['CAC completo', B(c => F.din(c.base.cacCompleto)), B(c => F.faixa(c.pior.cacCompleto, c.melhor.cacCompleto, F.din))],
    ['Receita na 1ª compra', B(c => F.din(c.base.rec1))], ...(r.recorrente ? [['Receita no relacionamento', B(c => F.din(c.base.recL))]] : []),
    ['Margem de contribuição', B(c => F.din(c.base.mgL))], ['Resultado projetado', B(c => F.din(c.base.resL)), B(c => c.base.resL === null ? '' : F.faixa(c.pior.resL, c.melhor.resL, F.din))], ['Payback', B(c => paybackTxt(c.payback))]
  ];
}

const SEMPROJ = 'Nenhum contato informado virou cliente. O sistema não troca esse zero por uma média de mercado, então não projeta clientes nem receita. Depois da primeira venda, atualize a etapa Aquisição. Para simular antes disso, digite uma conversão em Planejamento de investimento.';
/* Um só modelo alimenta a tela e o PDF. */
function relatorio(d, r) {
  const b = [], a = r.a, add = (k, o) => b.push({ k, ...o });
  add('destaque', { t: r.ver.titulo, p: r.ver.motivo, v: r.rec ? `${F.din(r.rec.midia)} por mês em anúncios` : r.ver.id === 'incompleto' ? 'Valor ainda não definido' : 'R$ 0 em anúncios agora', s: r.rec ? `${sobe(r) ? `É o ponto de chegada. O começo é com ${F.din(r.cen[1].midia)} por mês. ` : ''}Cenário ${r.rec.nome.toLowerCase()}. Custo total de ${F.din(r.rec.base.total)} por mês, com impostos${r.rec.gestao ? ' e gestão' : ''}.` : '' });
  add('nota', { t: `Precisão do diagnóstico: ${r.precisao.tem} de ${r.precisao.de} dados-chave informados.${r.faltam.length ? ' Faltam: ' + r.faltam.join('; ') + '.' : ''}` });
  const A = analise(r);
  add('h', { t: 'Diagnóstico' });
  A.slice(0, 5).forEach(s => { add('h3', { t: s.t }); add('li', { i: s.p }); });
  add('h', { t: 'Indicadores' });
  add('kpi', { i: kpis(r) });
  const fv = r.funil.filter(x => x.v !== null);
  if (fv.length > 1) { add('h3', { t: 'Funil atual, por mês' }); add('bar', { i: fv.map(x => ({ n: x.nome, v: x.v, txt: F.num(x.v, 0) })), log: fv[0].v > 50 * fv[fv.length - 1].v }); }
  if (r.cen) {
    add('h', { t: r.simulado ? 'Simulação dos três cenários' : 'Três possibilidades de investimento' });
    add('nota', { t: (r.simulado ? `Simulação para quando houver ${r.simulado === 'capacidade' ? 'vaga' : 'caixa'}. Hoje o investimento recomendado é R$ 0. ` : '') + (r.cen.provisorio ? 'Faixa provisória: faltam meta, capacidade e limite de verba. ' : '') + 'Projeções hipotéticas, sem garantia de resultado. Entre parênteses, a faixa entre a hipótese desfavorável e a favorável.' });
    add('tab', { h: [''].concat(r.cen.map((c, i) => c.nome + (r.escolha === i ? ' (recomendado)' : ''))), hl: r.escolha === null ? -1 : r.escolha + 1, r: linhasCenario(r).map(l => [l[0]].concat(l[1].map((v, i) => l[2] && l[2][i] && l[2][i] !== v ? `${v} (${l[2][i]})` : v))) });
    r.cen.forEach(c => { const q = riscos(r, c); if (q.length) { add('h3', { t: `Riscos do cenário ${c.nome.toLowerCase()}` }); add('li', { i: q }); } });
    if (r.cen[0].base.resL !== null) {
      add('h', { t: 'Projeção em 3, 6 e 12 meses' });
      const c = r.rec || r.cen[0];
      add('nota', { t: `Valores acumulados do cenário ${c.nome.toLowerCase()}. Contam apenas o que os anúncios acrescentam, com custo e conversão constantes. O primeiro mês costuma ser pior que a média.` });
      add('tab', { h: ['', '3 meses', '6 meses', '12 meses'], hl: -1, r: [['Investimento em mídia', 'midia'], ['Custo total de marketing', 'custo'], ['Receita potencial', 'receita'], ['Margem de contribuição', 'margem'], ['Resultado estimado', 'resultado']].map(([n, k]) => [n, ...[2, 5, 11].map(t => F.din(c.proj.base[t][k]))]).concat([['Resultado, da hipótese desfavorável à favorável', ...[2, 5, 11].map(t => F.faixa(c.proj.pior[t].resultado, c.proj.melhor[t].resultado, F.din))]]) });
      add('linha', { t: 'Resultado acumulado mês a mês, por cenário' });
    }
  }
  else if (r.convZero) { add('h', { t: 'Cenários de investimento' }); add('nota', { t: SEMPROJ }); }
  add('h', { t: 'Recomendação' });
  A.slice(5).forEach(s => { add('h3', { t: s.t }); add('li', { i: s.p, ks: s.ks }); });
  if (r.reg) { add('h', { t: 'Regras da profissão' }); add('li', { i: regrasTxt(r.reg) }); }
  add('h', { t: 'Plano de ação de 90 dias' });
  plano(r, d.pre).forEach(p => { add('h3', { t: p.t }); add('li', { i: p.i }); });
  add('h', { t: 'Indicadores de acompanhamento' });
  add('tab', { h: ['Indicador', 'O que mede', 'Meta', 'Alerta'], hl: -1, esq: 1, r: indicadores(r) });
  add('h', { t: 'Próximos passos' });
  add('li', { i: [r.faltam.length ? `Levantar: ${r.faltam.slice(0, 5).join('; ')}.` : 'Confirmar com o cliente os números deste relatório.', ['nao', 'estruturar', 'incompleto'].includes(r.ver.id) ? 'Definir responsável e data para cada correção dos primeiros 30 dias.' : 'Aprovar o cenário, a verba e o limite de perda.', 'Conferir os pré-requisitos antes de qualquer campanha.', 'Marcar a reunião de revisão para daqui a 30 dias.'] });
  if (r.avisos.length) { add('h3', { t: 'Pontos a conferir nos dados' }); add('li', { i: r.avisos }); }
  add('nota', { t: GLOSS });
  add('nota', { t: 'Este relatório usa informações dadas pelo cliente e hipóteses de mercado. As projeções são estimativas e não garantem resultado.' });
  return b;
}
function regrasTxt(g) {
  return [...g.regras, 'Não prometer resultado em anúncio, página ou mensagem.',
    ...(g.saude ? ['Não segmentar anúncio por doença ou condição, nem enviar lista de pacientes às plataformas: dado de saúde é sensível na LGPD.', 'Não usar depoimento, imagem ou história de paciente sem antes verificar a norma do conselho e ter autorização por escrito.', 'Priorizar conteúdo educativo, que ajude a pessoa a entender quando procurar ajuda.'] : []),
    'Pedir só os dados necessários no formulário e informar para que serão usados (LGPD).', `Confirmar o texto vigente da norma (${g.id}) antes de publicar.`];
}
function kpis(r) {
  const h = r.hist, c = r.rec || (r.cen && r.cen[0]), cac = h && h.cac, pc = c && c.base.cacCompleto, uso = cac || pc;
  return [
    ['Faturamento mensal', F.din(r.fat), r.fatOrigem || 'desconhecido'], ['Ticket médio', F.din(r.ticket), r.ticketOrigem || 'desconhecido'], ['LTV', F.din(r.ltv), r.ltvOrigem || 'desconhecido'],
    ['Margem de contribuição', F.pct(r.mc), r.mcOrigem || 'desconhecida'], ['Lucro mensal', F.din(r.lucro), r.lucroOrigem || 'desconhecido'],
    cac ? [h.cacTipo, F.din(cac), h.cacNota] : ['CAC', pc ? F.din(pc) : 'Sem histórico', pc ? 'projeção, sem histórico medido' : 'nenhum dado medido'],
    ['LTV/CAC', uso && r.ltvConta ? F.num(r.ltvConta / uso) + ' vezes' : '–', uso && r.margemLtv !== null ? `${cac ? '' : 'projeção; '}em margem: ${F.num(r.margemLtv / uso)} vezes` : 'depende de LTV e CAC'],
    ['Payback do CAC', uso ? paybackTxt(r.payback(uso)) : '–', cac ? 'com o CAC atual' : uso ? 'projeção' : 'depende do CAC'],
    ['Marketing sobre faturamento', F.pct(r.mktSobreFat), r.nunca ? 'não anuncia' : h && r.a.outrosCustosMkt !== undefined ? 'anúncios e demais custos' : 'só anúncios'],
    ['Conversão de contato em cliente', F.pct(r.convObs), 'de todos os canais'],
    ...(r.churn !== null ? [['Churn mensal', F.pct(r.churn), r.churnEst ? 'estimado pelo tempo de relacionamento' : 'clientes que param por mês, informado']] : []),
    ...(h ? [['CPL', F.cpl(h.cpl), h.cplOrigem || 'desconhecido'], ['CPA', F.cpl(h.cpa), 'custo por agendamento ou proposta, estimado pela taxa geral'], ['ROAS', h.roas ? F.num(h.roas) + ' vezes' : '–', h.roasOrigem ? h.roasOrigem + '; não é lucro' : 'desconhecido'], ['ROI', F.pct(h.roi, 0), h.roi !== null ? 'margem da primeira compra menos todos os custos' : 'faltam dados para calcular']] : [])
  ];
}

window.__miP={Motor,repete,SN,SPN,anunciou,ETAPAS,PRE,DEMOS,EXEMPLOS,AJUDA,PASTA,daCasa,contaAgenda,causaAgenda,travas,lista,ARQ,PASSOS_AGENDA,PASSOS_VENDA,acao,pedido,linkCode,F,pl,paybackTxt,SAUDE,rot,riscos,analise,sobe,plano,indicadores,GLOSS,COR,linhasCenario,SEMPROJ,relatorio,regrasTxt,kpis};
})();
