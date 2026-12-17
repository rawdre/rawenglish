/* RAW English — lead sender shared by the site form, Rawzinho and the level test.
   Primary: own pipeline (Supabase edge function `lead`). Safety net: Formspree, used only
   when the pipeline is not configured yet or fails, so no lead is ever lost. */
(() => {
  'use strict';

  // Filled in after `supabase functions deploy lead` (empty = Formspree only).
  const PIPELINE_URL = 'https://ybsbgccpyumflsmrffzg.supabase.co/functions/v1/english-lead';
  const FORMSPREE_URL = 'https://formspree.io/f/xzdajazj';
  const MIRROR_TO_EMAIL = true; // turn off once the pipeline login + Telegram alerts are live
  const TIMEOUT_MS = 8000;
  const UTM_KEY = 'raw_utm';

  function captureUtm() {
    try {
      const params = new URLSearchParams(window.location.search);
      const utm = {};
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'gclid', 'fbclid'].forEach((k) => {
        if (params.get(k)) utm[k] = params.get(k).slice(0, 120);
      });
      if (Object.keys(utm).length) sessionStorage.setItem(UTM_KEY, JSON.stringify(utm));
      if (document.referrer && !document.referrer.includes(window.location.host) && !sessionStorage.getItem('raw_ref')) {
        sessionStorage.setItem('raw_ref', document.referrer.slice(0, 200));
      }
    } catch (e) { /* storage blocked: attribution is optional */ }
  }

  function readUtm() {
    try {
      const utm = JSON.parse(sessionStorage.getItem(UTM_KEY) || '{}');
      const ref = sessionStorage.getItem('raw_ref');
      return ref ? { ...utm, referrer: ref } : utm;
    } catch (e) { return {}; }
  }

  async function postJson(url, body) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
      return res;
    } finally {
      clearTimeout(timer);
    }
  }

  /** fields: PT keys used across the site (Nome, WhatsApp, Email, Interesse, Nivel, Periodo, Objetivo, Origem, Idioma, Score) */
  async function send(fields) {
    const lang = window.RawLang ? window.RawLang.get() : 'pt';
    const pipelineBody = {
      name: fields.Nome,
      whatsapp: fields.WhatsApp,
      email: fields.Email,
      interest: fields.Interesse,
      level: fields.Nivel,
      test_score: fields.Score,
      best_time: fields.Periodo,
      goal: fields.Objetivo,
      source: fields.Origem || 'site',
      lang: fields.Idioma || lang,
      page: window.location.href,
      utm: readUtm(),
    };

    const toPipeline = () => (PIPELINE_URL ? postJson(PIPELINE_URL, pipelineBody) : Promise.reject(new Error('no pipeline')));
    const toEmail = () => postJson(FORMSPREE_URL, {
      _subject: `🔥 Novo lead site — ${fields.Nome || 'sem nome'} (${fields.Interesse || 'contato'})`,
      Pagina: window.location.href,
      Data: new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }),
      ...fields,
    });

    // While the pipeline has no login/Telegram yet, every lead ALSO goes to André's e-mail.
    if (MIRROR_TO_EMAIL) {
      const results = await Promise.allSettled([toPipeline(), toEmail()]);
      if (results.some((r) => r.status === 'fulfilled' && r.value.ok)) return true;
      throw new Error('lead not delivered');
    }

    try {
      const res = await toPipeline();
      if (res.ok) return true;
    } catch (err) { /* network: fall through to e-mail */ }
    const res = await toEmail();
    if (!res.ok) throw new Error(`lead HTTP ${res.status}`);
    return true;
  }

  captureUtm();
  window.RawLeadSend = send;
})();
