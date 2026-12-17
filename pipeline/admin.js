/* Raw English — lead pipeline (André only; data protected by Supabase RLS). */
(() => {
  'use strict';

  const GOAL_ENROLLED = 4;
  const TRIAL_PRICE = 100;
  const REFRESH_MS = 60_000;
  const STAGES = [
    { id: 'novo', label: 'Novos', hint: 'Chamar em até 1h' },
    { id: 'contato', label: 'Em conversa', hint: 'Oferecer a aula experimental' },
    { id: 'agendada', label: 'Aula agendada', hint: 'Confirmar + Pix R$100' },
    { id: 'aula_paga', label: 'Aula paga', hint: 'Fechar o plano' },
    { id: 'matriculado', label: 'Matriculados', hint: '🎉' },
    { id: 'perdido', label: 'Perdidos', hint: 'Reativar depois' },
  ];
  const TEMP_ICON = { quente: '🔥', morno: '🌤', frio: '🧊' };

  // WhatsApp scripts per stage ({n} = first name). No prices invented beyond the site's offer.
  const SCRIPTS = {
    novo: [['Primeiro contato', 'Oi {n}! Aqui é o André, da Raw English 👋 Recebi seu contato pelo site. Qual o melhor horário pra gente conversar rapidinho sobre seu inglês?']],
    contato: [['Oferecer aula experimental', '{n}, que tal marcarmos sua aula experimental? É uma aula completa, ao vivo comigo, por R$100 — e se você fechar o plano, os R$100 são 100% abatidos da sua primeira mensalidade. Qual dia fica melhor pra você?']],
    agendada: [
      ['Confirmar aula', 'Oi {n}! Passando pra confirmar nossa aula experimental. Te mando a chave Pix dos R$100 pra garantir o horário, combinado?'],
      ['Lembrete no dia', 'Bom dia, {n}! Hoje é o dia da nossa aula 🚀 Te espero no horário combinado. Qualquer coisa me avisa por aqui.'],
    ],
    aula_paga: [['Fechar plano', '{n}, adorei nossa aula! Pelo que vi, o plano ideal pra você é o que conversamos. As aulas começam em fevereiro e os R$100 da aula experimental já saem da sua primeira mensalidade. Posso te mandar o contrato?']],
    matriculado: [['Boas-vindas', 'Bem-vindo(a) oficialmente à Raw English, {n}! 🎉 Já já te mando o acesso ao Tutor IA e aos livros interativos.']],
    perdido: [['Reativar', 'Oi {n}, tudo bem? A turma de fevereiro da Raw English está fechando. Ainda faz sentido pra você destravar o inglês este ano?']],
  };

  const $ = (id) => document.getElementById(id);
  const cfg = window.RAW_PIPELINE || {};
  let sb = null;
  let leads = [];
  let openLeadId = null;

  /* ---------- helpers ---------- */
  function el(tag, props = {}, children = []) {
    const node = Object.assign(document.createElement(tag), props);
    children.forEach((c) => node.append(c));
    return node;
  }
  const firstName = (name) => String(name || '').split(' ')[0];
  const fmtPhone = (w) => (w.startsWith('55') ? `(${w.slice(2, 4)}) ${w.slice(4, -4)}-${w.slice(-4)}` : w);
  const todayISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  function ago(iso) {
    const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (mins < 60) return `há ${mins} min`;
    if (mins < 1440) return `há ${Math.round(mins / 60)} h`;
    return `há ${Math.round(mins / 1440)} d`;
  }

  function waUrl(lead, text) {
    return `https://wa.me/${lead.whatsapp}?text=${encodeURIComponent(text.replaceAll('{n}', firstName(lead.name)))}`;
  }

  function toast(msg) {
    const t = el('div', { className: 'toast', textContent: msg, role: 'status' });
    document.body.append(t);
    setTimeout(() => t.remove(), 3200);
  }

  /* ---------- auth ---------- */
  async function initAuth() {
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey || !cfg.loginEmail || !window.supabase) {
      $('login').hidden = false;
      $('login-status').textContent = 'Pipeline ainda não configurado (pipeline/config.js).';
      $('login-form').hidden = true;
      return;
    }
    sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
    const { data } = await sb.auth.getSession();
    const wantsLogin = new URLSearchParams(location.search).has('login');
    if (!data.session && cfg.demoWithoutLogin && !wantsLogin && window.RawPipelineDemo) {
      startDemo();
      return;
    }
    sb.auth.onAuthStateChange((_event, session) => route(session));
    route(data.session);

    $('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const pass = $('login-pass');
      $('login-status').textContent = 'Entrando…';
      // Password is verified by Supabase Auth (never stored in this code).
      const { error } = await sb.auth.signInWithPassword({ email: cfg.loginEmail, password: pass.value });
      pass.value = '';
      $('login-status').textContent = error ? 'Senha incorreta.' : '';
    });
    $('btn-logout').addEventListener('click', () => sb.auth.signOut());
  }

  async function startDemo() {
    sb = window.RawPipelineDemo.createClient();
    started = true;
    $('login').hidden = true;
    $('app').hidden = false;
    $('demo-banner').hidden = false;
    $('btn-logout').textContent = 'Reiniciar demo';
    $('btn-logout').addEventListener('click', () => sb.auth.signOut());
    bindApp();
    await load();
  }

  let started = false;
  async function route(session) {
    const loggedIn = Boolean(session);
    $('login').hidden = loggedIn;
    $('app').hidden = !loggedIn;
    if (!loggedIn || started) return;
    const { data: admin } = await sb.from('english_lead_admins').select('email').maybeSingle();
    if (!admin) {
      $('app').hidden = true;
      $('login').hidden = false;
      $('login-status').textContent = 'Sem acesso ao pipeline.';
      await sb.auth.signOut();
      return;
    }
    started = true;
    bindApp();
    await load();
    setInterval(load, REFRESH_MS);
    window.addEventListener('focus', load);
  }

  /* ---------- data ---------- */
  async function load() {
    const { data, error } = await sb.from('english_leads').select('*').order('created_at', { ascending: false }).limit(500);
    if (error) { toast(`Erro ao carregar: ${error.message}`); return; }
    leads = data;
    render();
    $('last-sync').textContent = `atualizado às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
    if (openLeadId && $('drawer').open) openLead(openLeadId);
  }

  async function updateLead(id, patch) {
    const before = leads.find((l) => l.id === id);
    leads = leads.map((l) => (l.id === id ? { ...l, ...patch } : l));
    render();
    const { error } = await sb.from('english_leads').update(patch).eq('id', id);
    if (error) {
      leads = leads.map((l) => (l.id === id ? before : l));
      render();
      toast(`Não salvou: ${error.message}`);
      return false;
    }
    return true;
  }

  async function addEvent(leadId, kind, body) {
    const { error } = await sb.from('english_lead_events').insert({ lead_id: leadId, kind, body });
    if (error) toast(`Não salvou a nota: ${error.message}`);
  }

  /* ---------- render ---------- */
  function filtered() {
    const q = $('search').value.trim().toLowerCase();
    const digits = q.replace(/\D/g, '');
    if (!q) return leads;
    return leads.filter((l) => l.name.toLowerCase().includes(q) || (digits && l.whatsapp.includes(digits)));
  }

  function renderStats() {
    const count = (s) => leads.filter((l) => l.stage === s).length;
    const enrolled = count('matriculado');
    const trialsPaid = count('aula_paga') + enrolled;
    const total = leads.length;
    const weekAgo = Date.now() - 7 * 86400000;
    const thisWeek = leads.filter((l) => new Date(l.created_at).getTime() >= weekAgo).length;
    const overdue = leads.filter((l) => l.next_followup && l.next_followup <= todayISO() && !['matriculado', 'perdido'].includes(l.stage)).length;
    const mrr = leads.filter((l) => l.stage === 'matriculado').reduce((sum, l) => sum + Number(l.value_month || 0), 0);
    const conv = total ? Math.round((enrolled / total) * 100) : 0;

    $('goal-text').textContent = `${enrolled}/${GOAL_ENROLLED}`;
    $('goal-bar').style.transform = `scaleX(${Math.min(enrolled / GOAL_ENROLLED, 1)})`;

    const cards = [
      ['Leads (7 dias)', thisWeek],
      ['Follow-ups atrasados', overdue, overdue ? 'warn' : ''],
      ['Aulas experimentais pagas', `${trialsPaid} · R$${trialsPaid * TRIAL_PRICE}`],
      ['Conversão total', `${conv}%`],
      ['Mensalidades fechadas', `R$${mrr.toLocaleString('pt-BR')}`],
    ];
    $('stats').replaceChildren(...cards.map(([label, value, cls]) => el('div', { className: `stat ${cls || ''}` }, [el('b', { textContent: String(value) }), el('span', { textContent: label })])));
  }

  function card(lead) {
    const overdue = lead.next_followup && lead.next_followup <= todayISO() && !['matriculado', 'perdido'].includes(lead.stage);
    const node = el('button', { className: `card ${lead.temperature}`, type: 'button', draggable: true }, [
      el('div', { className: 'card-top' }, [el('strong', { textContent: lead.name }), el('span', { textContent: TEMP_ICON[lead.temperature] || '', title: `${lead.temperature} · ${lead.score} pts` })]),
      el('small', { textContent: [lead.interest, lead.source].filter(Boolean).join(' · ') }),
      el('div', { className: 'card-meta' }, [
        el('span', { textContent: ago(lead.created_at) }),
        lead.touches > 1 ? el('span', { className: 'pill', textContent: `voltou ${lead.touches}×` }) : '',
        lead.next_followup ? el('span', { className: `pill ${overdue ? 'late' : ''}`, textContent: `📌 ${lead.next_followup.slice(8, 10)}/${lead.next_followup.slice(5, 7)}` }) : '',
      ]),
    ]);
    node.dataset.id = lead.id;
    node.addEventListener('click', () => openLead(lead.id));
    node.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', lead.id); node.classList.add('dragging'); });
    node.addEventListener('dragend', () => node.classList.remove('dragging'));
    return node;
  }

  function renderBoard() {
    const list = filtered();
    const cols = STAGES.map((stage) => {
      const items = list.filter((l) => l.stage === stage.id).sort((a, b) => b.score - a.score);
      const col = el('section', { className: `col col-${stage.id}` }, [
        el('header', {}, [el('h2', { textContent: stage.label }), el('b', { textContent: String(items.length) })]),
        el('p', { className: 'hint', textContent: stage.hint }),
        el('div', { className: 'cards' }, items.length ? items.map(card) : [el('p', { className: 'empty', textContent: '—' })]),
      ]);
      col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('over'); });
      col.addEventListener('dragleave', () => col.classList.remove('over'));
      col.addEventListener('drop', (e) => {
        e.preventDefault();
        col.classList.remove('over');
        const id = e.dataTransfer.getData('text/plain');
        const lead = leads.find((l) => l.id === id);
        if (lead && lead.stage !== stage.id) moveStage(lead, stage.id);
      });
      return col;
    });
    $('board').replaceChildren(...cols);
  }

  function render() {
    renderStats();
    renderBoard();
  }

  async function moveStage(lead, stage) {
    const patch = { stage };
    if (stage === 'perdido' && !lead.lost_reason) {
      const reason = window.prompt('Motivo da perda? (preço, horário, sumiu, outro)') || 'não informado';
      patch.lost_reason = reason.slice(0, 120);
    }
    if (await updateLead(lead.id, patch)) toast(`${firstName(lead.name)} → ${STAGES.find((s) => s.id === stage).label}`);
  }

  /* ---------- drawer ---------- */
  async function openLead(id) {
    const lead = leads.find((l) => l.id === id);
    if (!lead) return;
    openLeadId = id;
    const { data: events } = await sb.from('english_lead_events').select('*').eq('lead_id', id).order('created_at', { ascending: false }).limit(50);

    const info = [
      ['WhatsApp', fmtPhone(lead.whatsapp)], ['E-mail', lead.email], ['Interesse', lead.interest], ['Nível', lead.level],
      ['Teste', lead.test_score !== null ? `${lead.test_score}/15` : null], ['Melhor horário', lead.best_time],
      ['Objetivo', lead.goal], ['Origem', lead.source], ['Idioma', lead.lang === 'en' ? 'Inglês' : 'Português'],
      ['Campanha', Object.values(lead.utm || {}).join(' · ') || null], ['Motivo perda', lead.lost_reason],
    ].filter(([, v]) => v);

    const stageSel = el('select', { ariaLabel: 'Etapa' }, STAGES.map((s) => el('option', { value: s.id, textContent: s.label, selected: s.id === lead.stage })));
    stageSel.addEventListener('change', () => moveStage(lead, stageSel.value));

    const follow = el('input', { type: 'date', value: lead.next_followup || '' });
    follow.addEventListener('change', () => updateLead(lead.id, { next_followup: follow.value || null }));

    const value = el('input', { type: 'number', min: 0, step: 1, value: lead.value_month ?? '', placeholder: 'R$/mês' });
    value.addEventListener('change', () => updateLead(lead.id, { value_month: value.value ? Number(value.value) : null }));

    const scripts = (SCRIPTS[lead.stage] || []).map(([label, text]) => {
      const a = el('a', { className: 'btn wa', href: waUrl(lead, text), target: '_blank', rel: 'noopener', textContent: `💬 ${label}` });
      a.addEventListener('click', () => addEvent(lead.id, 'whatsapp', label).then(() => {
        if (lead.stage === 'novo') moveStage(lead, 'contato');
      }));
      return a;
    });

    const note = el('textarea', { rows: 2, maxLength: 2000, placeholder: 'Anotação (ligação, objeção, combinado…)' });
    const noteBtn = el('button', { className: 'btn ghost', type: 'button', textContent: 'Salvar nota' });
    noteBtn.addEventListener('click', async () => {
      if (!note.value.trim()) return;
      await addEvent(lead.id, 'nota', note.value.trim());
      openLead(lead.id);
    });

    const timeline = (events || []).map((ev) => el('li', {}, [
      el('time', { textContent: new Date(ev.created_at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) }),
      el('span', { textContent: `${ev.kind}: ${ev.body || ''}` }),
    ]));

    $('drawer-body').replaceChildren(
      el('h2', { textContent: `${TEMP_ICON[lead.temperature] || ''} ${lead.name}` }),
      el('p', { className: 'muted', textContent: `${lead.temperature} · ${lead.score} pts · entrou ${ago(lead.created_at)}` }),
      el('div', { className: 'scripts' }, scripts),
      el('div', { className: 'grid2' }, [
        el('label', {}, ['Etapa', stageSel]),
        el('label', {}, ['Próximo follow-up', follow]),
        el('label', {}, ['Mensalidade fechada', value]),
      ]),
      el('dl', {}, info.flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: String(v) })])),
      el('div', { className: 'stack' }, [note, noteBtn]),
      el('h3', { textContent: 'Histórico' }),
      el('ol', { className: 'timeline' }, timeline),
    );
    if (!$('drawer').open) $('drawer').showModal();
  }

  /* ---------- new lead ---------- */
  function bindApp() {
    $('search').addEventListener('input', renderBoard);
    $('drawer').addEventListener('close', () => { openLeadId = null; });
    $('btn-new').addEventListener('click', () => $('new-lead').showModal());
    $('new-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target).entries());
      let digits = f.whatsapp.replace(/\D/g, '');
      if (digits.length === 10 || digits.length === 11) digits = `55${digits}`;
      if (digits.length < 12 || digits.length > 13) { $('new-status').textContent = 'WhatsApp inválido (use DDD).'; return; }
      const { error } = await sb.from('english_leads').insert({ name: f.name.trim(), whatsapp: digits, source: f.source, interest: f.interest || null });
      if (error) { $('new-status').textContent = error.code === '23505' ? 'Esse WhatsApp já está no pipeline.' : `Erro: ${error.message}`; return; }
      e.target.reset();
      $('new-status').textContent = '';
      $('new-lead').close();
      toast('Lead adicionado');
      load();
    });
  }

  initAuth();
})();
