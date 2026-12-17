/* Demo data for /pipeline/ while the login isn't on yet. Fictional leads only — real leads
   stay locked in Supabase (RLS) and are never shown without signing in. In-memory: resets on reload. */
(() => {
  'use strict';

  const now = Date.now();
  const iso = (hoursAgo) => new Date(now - hoursAgo * 3600e3).toISOString();
  const day = (offset) => new Date(now + offset * 86400e3).toISOString().slice(0, 10);

  const base = { email: null, level: null, test_score: null, best_time: null, goal: null, lang: 'pt', utm: {}, lost_reason: null, value_month: null, next_followup: null, touches: 1 };
  let leads = [
    { ...base, id: 'd1', name: 'Mariana Costa (demo)', whatsapp: '5561900000001', stage: 'novo', temperature: 'quente', score: 45, interest: 'Aula experimental (R$100, abatido na matrícula)', source: 'Formulário do site', best_time: 'Noite', goal: 'Reuniões em inglês no trabalho', created_at: iso(1), utm: { utm_source: 'instagram' } },
    { ...base, id: 'd2', name: 'Rafael Lima (demo)', whatsapp: '5561900000002', stage: 'novo', temperature: 'morno', score: 25, interest: 'Contato pelo mascote (chat do site)', source: 'Rawzinho', created_at: iso(20), touches: 2 },
    { ...base, id: 'd3', name: 'Juliana Alves (demo)', whatsapp: '5561900000003', stage: 'contato', temperature: 'quente', score: 50, interest: 'VIP', source: 'Teste de nível', level: 'Intermediário', test_score: 9, created_at: iso(48), next_followup: day(-1) },
    { ...base, id: 'd4', name: 'Pedro Souza (demo)', whatsapp: '5561900000004', stage: 'agendada', temperature: 'morno', score: 30, interest: 'Pro em grupo', source: 'Instagram', created_at: iso(72), next_followup: day(2) },
    { ...base, id: 'd5', name: 'Camila Rocha (demo)', whatsapp: '5561900000005', stage: 'aula_paga', temperature: 'quente', score: 55, interest: 'Essencial', source: 'Indicação', created_at: iso(110), next_followup: day(0) },
    { ...base, id: 'd6', name: 'Ana Ribeiro (demo)', whatsapp: '5561900000006', stage: 'matriculado', temperature: 'quente', score: 60, interest: 'VIP', source: 'Indicação', created_at: iso(200), value_month: 800 },
    { ...base, id: 'd7', name: 'Carlos Mendes (demo)', whatsapp: '5561900000007', stage: 'perdido', temperature: 'frio', score: 10, interest: 'Essencial', source: 'Formulário do site', created_at: iso(300), lost_reason: 'horário' },
  ];
  let events = leads.map((l, i) => ({ id: i + 1, lead_id: l.id, created_at: l.created_at, kind: 'entrada', body: `Entrou via ${l.source}` }));

  function query(table) {
    const filters = [];
    let single = false;
    const rows = () => (table === 'english_leads' ? leads : table === 'english_lead_events' ? events : [{ email: 'demo' }]);
    const run = () => {
      let data = rows().filter((r) => filters.every(([k, v]) => r[k] === v));
      if (table === 'english_lead_events') data = [...data].sort((a, b) => b.created_at.localeCompare(a.created_at));
      return { data: single ? data[0] || null : data, error: null };
    };
    const q = {
      select: () => q,
      order: () => q,
      eq: (k, v) => { filters.push([k, v]); return q; },
      limit: () => Promise.resolve(run()),
      maybeSingle: () => { single = true; return Promise.resolve(run()); },
      then: (ok, fail) => Promise.resolve(run()).then(ok, fail),
      update: (patch) => ({
        eq: (_k, id) => {
          leads = leads.map((l) => (l.id === id ? { ...l, ...patch } : l));
          if (patch.stage) events = [...events, { id: events.length + 1, lead_id: id, created_at: new Date().toISOString(), kind: 'etapa', body: `→ ${patch.stage}` }];
          return Promise.resolve({ error: null });
        },
      }),
      insert: (row) => {
        if (table === 'english_leads') {
          if (leads.some((l) => l.whatsapp === row.whatsapp)) return Promise.resolve({ error: { code: '23505', message: 'duplicado' } });
          leads = [{ ...base, temperature: 'morno', score: 20, stage: 'novo', created_at: new Date().toISOString(), id: `n${Date.now()}`, ...row }, ...leads];
        } else {
          events = [...events, { id: events.length + 1, created_at: new Date().toISOString(), ...row }];
        }
        return Promise.resolve({ error: null });
      },
    };
    return q;
  }

  window.RawPipelineDemo = {
    createClient: () => ({
      demo: true,
      auth: { signOut: async () => { window.location.reload(); } },
      from: query,
    }),
  };
})();
