/* Raw English — tutor admin (André). Password checked on the server; token kept for this tab only. */
(() => {
  'use strict';

  const API = 'https://ybsbgccpyumflsmrffzg.supabase.co/functions/v1/english-tutor';
  const APP_URL = 'https://rawenglish.com.br/app/';
  const TOKEN_KEY = 'raw_admin_token';
  const LEVEL = { beginner: 'Básico', intermediate: 'Intermediário', advanced: 'Avançado' };
  const $ = (id) => document.getElementById(id);
  let students = [];

  const store = {
    get: () => { try { return sessionStorage.getItem(TOKEN_KEY); } catch (e) { return null; } },
    set: (v) => { try { sessionStorage.setItem(TOKEN_KEY, v); } catch (e) { /* private mode */ } },
    del: () => { try { sessionStorage.removeItem(TOKEN_KEY); } catch (e) { /* private mode */ } },
  };

  function el(tag, props = {}, children = []) {
    const n = Object.assign(document.createElement(tag), props);
    children.forEach((c) => c && n.append(c));
    return n;
  }

  async function call(payload) {
    try {
      const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: store.get(), ...payload }) });
      const data = await res.json();
      if (data.error === 'auth') { logout(); }
      return data;
    } catch (e) {
      return { ok: false, error: 'network' };
    }
  }
  const admin = (op, extra = {}) => call({ action: 'admin', op, ...extra });

  function showApp(on) {
    $('a-login').hidden = on;
    $('a-app').hidden = !on;
  }
  function logout() { store.del(); showApp(false); }

  /* ---------- access message ---------- */
  function accessMessage(s) {
    const first = (s.name || '').split(' ')[0];
    return `Oi ${first}! 👋 Aqui está o seu acesso ao Tutor IA da Raw English:\n\n📲 ${APP_URL}\n🔑 Código: ${s.code}\n\nNo primeiro acesso, use este código e o seu WhatsApp. Dica: no celular, toque em "Adicionar à tela inicial" para usar como app. Let's speak! 🚀`;
  }
  function waLink(s) {
    const msg = encodeURIComponent(accessMessage(s));
    return s.whatsapp ? `https://wa.me/${s.whatsapp}?text=${msg}` : `https://wa.me/?text=${msg}`;
  }
  async function copy(text, btn) {
    try { await navigator.clipboard.writeText(text); btn.textContent = 'Copiado ✓'; } catch (e) { btn.textContent = 'Copie manualmente'; }
    setTimeout(() => { btn.textContent = '📋 Copiar mensagem'; }, 2000);
  }

  function showCreated(s) {
    const copyBtn = el('button', { className: 'btn btn-ghost', type: 'button', textContent: '📋 Copiar mensagem' });
    copyBtn.addEventListener('click', () => copy(accessMessage(s), copyBtn));
    $('a-created').replaceChildren(
      el('b', { textContent: `✅ ${s.name} cadastrado(a) — código ${s.code}` }),
      el('pre', { textContent: accessMessage(s) }),
      el('div', { className: 'a-actions' }, [
        el('a', { className: 'btn btn-wa', href: waLink(s), target: '_blank', rel: 'noopener', textContent: '💬 Enviar no WhatsApp' }),
        copyBtn,
      ]),
    );
    $('a-created').hidden = false;
  }

  /* ---------- list ---------- */
  function card(s) {
    const level = el('select', { ariaLabel: 'Nível' }, Object.entries(LEVEL).map(([v, t]) => el('option', { value: v, textContent: t, selected: v === s.level })));
    level.addEventListener('change', async () => { const r = await admin('update', { id: s.id, level: level.value }); if (!r.ok) alertFail(); });

    const toggle = el('button', { className: 'btn btn-ghost', type: 'button', textContent: s.active ? '⏸ Pausar acesso' : '▶️ Reativar' });
    toggle.addEventListener('click', async () => { const r = await admin('update', { id: s.id, active: !s.active }); if (r.ok) load(); else alertFail(); });

    const reset = el('button', { className: 'btn btn-ghost', type: 'button', textContent: '🔄 Trocar WhatsApp' });
    reset.addEventListener('click', async () => {
      if (!window.confirm(`Liberar o código ${s.code} para entrar com outro WhatsApp?`)) return;
      const r = await admin('update', { id: s.id, reset_whatsapp: true });
      if (r.ok) load(); else alertFail();
    });

    const talks = el('button', { className: 'btn btn-ghost', type: 'button', textContent: '💬 Conversas' });
    talks.addEventListener('click', () => openTurns(s));

    const copyBtn = el('button', { className: 'btn btn-ghost', type: 'button', textContent: '📋 Copiar mensagem' });
    copyBtn.addEventListener('click', () => copy(accessMessage(s), copyBtn));

    return el('article', { className: `a-card ${s.active ? '' : 'off'}` }, [
      el('div', { className: 'a-card-top' }, [el('b', { textContent: s.name || '(sem nome)' }), el('span', { className: 'a-code', textContent: s.code })]),
      el('div', { className: 'a-meta' }, [
        el('span', { textContent: s.whatsapp ? `📱 +${s.whatsapp}` : '📱 aguardando 1º acesso' }),
        el('span', { textContent: `🔥 ${s.streak} · ⭐ ${s.xp}` }),
        el('span', { textContent: `🗣 ${s.turns_week} falas/7 dias` }),
        el('span', { textContent: s.last_day ? `último dia: ${s.last_day.split('-').reverse().join('/')}` : 'ainda não usou' }),
      ]),
      el('label', {}, ['Nível', level]),
      el('div', { className: 'a-actions' }, [
        el('a', { className: 'btn btn-wa', href: waLink(s), target: '_blank', rel: 'noopener', textContent: '💬 Enviar acesso' }),
        copyBtn, talks, reset, toggle,
      ]),
    ]);
  }

  function render() {
    const q = $('a-search').value.trim().toLowerCase();
    const list = students.filter((s) => !q || (s.name || '').toLowerCase().includes(q) || s.code.includes(q));
    $('a-list').replaceChildren(...(list.length ? list.map(card) : [el('p', { className: 'muted', textContent: 'Nenhum aluno ainda.' })]));
  }

  async function load() {
    const r = await admin('list');
    if (!r.ok) return;
    students = r.students;
    render();
  }

  async function openTurns(s) {
    $('a-turns-title').textContent = `Conversas de ${s.name || s.code}`;
    $('a-turns-body').replaceChildren(el('p', { className: 'muted', textContent: 'Carregando…' }));
    $('a-turns').showModal();
    const r = await admin('turns', { id: s.id });
    const turns = r.ok ? r.turns : [];
    $('a-turns-body').replaceChildren(...(turns.length ? turns.map((t) => el('div', { className: 'a-turn' }, [
      el('time', { textContent: `${new Date(t.created_at).toLocaleString('pt-BR')} · ${t.mode}${t.topic ? ` · ${t.topic.slice(0, 60)}` : ''}` }),
      t.user_text ? el('p', { className: 'u', textContent: `🧑 ${t.user_text}` }) : null,
      el('p', { textContent: `🤖 ${t.reply}` }),
      t.correction ? el('p', { className: 'c', textContent: `✨ ${t.correction.original || ''} → ${t.correction.better}` }) : null,
    ])) : [el('p', { className: 'muted', textContent: 'Sem conversas com o Gemini ainda (a prática guiada não fica registrada aqui; ela soma pontos ⭐).' })]));
  }

  function alertFail() { window.alert('Não salvou. Tente de novo.'); }

  /* ---------- bind ---------- */
  $('a-login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('a-login-status').textContent = 'Entrando…';
    const r = await call({ action: 'admin_login', password: $('a-pass').value });
    $('a-pass').value = '';
    if (!r.ok) {
      $('a-login-status').textContent = { password: 'Senha incorreta.', locked: 'Muitas tentativas. Espere 15 minutos.', network: 'Sem conexão.' }[r.error] || 'Não deu certo.';
      return;
    }
    store.set(r.token);
    $('a-login-status').textContent = '';
    showApp(true);
    load();
  });

  $('a-new-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target).entries());
    $('a-new-status').textContent = 'Cadastrando…';
    const r = await admin('create', f);
    if (!r.ok) {
      $('a-new-status').textContent = { code_taken: 'Esse código já existe. Escolha outro ou deixe em branco.', whatsapp: 'WhatsApp inválido (use DDD).', input: 'Preencha o nome.', code: 'Código muito curto.' }[r.error] || 'Não deu certo.';
      return;
    }
    $('a-new-status').textContent = '';
    e.target.reset();
    showCreated(r.student);
    load();
  });

  $('a-search').addEventListener('input', render);
  $('a-logout').addEventListener('click', logout);

  if (store.get()) { showApp(true); load(); } else showApp(false);
})();
