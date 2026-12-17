/* Raw English Tutor v2 — speaking-first app (screens, sessions, API). */
(() => {
  'use strict';

  const TUTOR_URL = 'https://ybsbgccpyumflsmrffzg.supabase.co/functions/v1/english-tutor';
  const MISSION_GOAL = 10;
  const QUICK_SECONDS = 8;
  const HISTORY_KEEP = 16;
  const TOKEN_KEY = 'raw_tutor_token';
  const STUDENT_KEY = 'raw_tutor_student';
  const LEVEL_LABEL = { beginner: 'Básico', intermediate: 'Intermediário', advanced: 'Avançado' };
  const MODE_TITLE = { talk: 'Conversa livre', repeat: 'Repita comigo', scene: 'Situação real', quick: 'Desafio rápido', topic: 'Tema', book: 'Frase do livro' };

  const D = window.TUTOR_DATA;
  const V = window.TutorVoice;
  const $ = (id) => document.getElementById(id);

  const state = {
    token: null, student: null, mode: 'talk', topic: '', scene: null, target: '',
    history: [], sessionXp: 0, lastTutorText: '', busy: false, phraseIdx: 0, timer: null, aiOff: false, ready: false,
  };

  /* ---------- storage (best effort) ---------- */
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
    del: (k) => { try { localStorage.removeItem(k); } catch (e) { /* private mode */ } },
  };
  const todayKey = () => `raw_tutor_mission_${new Date().toISOString().slice(0, 10)}`;

  /* ---------- dom helpers ---------- */
  function el(tag, props = {}, children = []) {
    const n = Object.assign(document.createElement(tag), props);
    children.forEach((c) => c && n.append(c));
    return n;
  }
  function show(screen) {
    document.querySelectorAll('.screen').forEach((s) => { s.hidden = s.id !== `screen-${screen}`; });
    window.scrollTo(0, 0);
  }

  /* ---------- avatar (Higgsfield loops when available) ---------- */
  const VIDEO = { idle: 'img/rawzinho-idle.mp4', talk: 'img/rawzinho-talk.mp4' };
  function initAvatars() {
    document.querySelectorAll('[data-avatar]').forEach((box) => {
      const v = el('video', { muted: true, loop: true, playsInline: true, autoplay: true, preload: 'auto' });
      v.setAttribute('muted', '');
      v.src = VIDEO.idle;
      v.addEventListener('loadeddata', () => box.classList.add('has-video'), { once: true });
      v.addEventListener('error', () => v.remove(), { once: true });
      box.append(v);
    });
  }
  function avatarMode(mode) {
    document.querySelectorAll('[data-avatar]').forEach((box) => {
      box.dataset.state = mode;
      const v = box.querySelector('video');
      if (v && !v.src.endsWith(VIDEO[mode])) { v.src = VIDEO[mode]; v.play().catch(() => {}); }
    });
  }
  async function tutorSays(text, { clip, rate } = {}) {
    avatarMode('talk');
    if (clip) await V.playClip(clip);
    if (text) await V.speak(text, { rate });
    avatarMode('idle');
  }

  /* ---------- API ---------- */
  async function api(action, payload = {}) {
    const res = await fetch(TUTOR_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, token: state.token, ...payload }),
    });
    const data = await res.json().catch(() => ({ ok: false, error: 'network' }));
    if (data.error === 'auth') logout();
    if (data.student) updateStudent(data.student);
    return data;
  }

  function updateStudent(s) {
    state.student = { ...state.student, ...s };
    store.set(STUDENT_KEY, JSON.stringify(state.student));
    renderHome();
  }

  /* ---------- login ---------- */
  function initLogin() {
    $('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const code = $('login-code').value.trim().toLowerCase();
      const whatsapp = $('login-whats').value;
      const status = $('login-status');
      if (!code || whatsapp.replace(/\D/g, '').length < 10) { status.textContent = 'Preencha o código e o WhatsApp com DDD.'; return; }
      status.textContent = 'Entrando…';
      const data = await api('login', { code, whatsapp, name: $('login-name').value.trim() }).catch(() => ({ ok: false, error: 'network' }));
      if (!data.ok) {
        const msg = { code: 'Código não encontrado. Confira com o André.', whatsapp: 'Esse código já está ligado a outro WhatsApp.', network: 'Sem conexão. Tente de novo.', not_configured: 'O tutor está sendo configurado. Volte em instantes.' };
        status.textContent = msg[data.error] || 'Não deu certo. Tente de novo.';
        return;
      }
      state.token = data.token;
      store.set(TOKEN_KEY, data.token);
      updateStudent(data.student);
      status.textContent = '';
      goHome(true);
    });
  }

  function logout() {
    store.del(TOKEN_KEY);
    store.del(STUDENT_KEY);
    state.token = null;
    state.student = null;
    show('login');
  }

  /* ---------- home ---------- */
  function missionCount() { return Number(store.get(todayKey()) || 0); }
  function bumpMission() { store.set(todayKey(), String(missionCount() + 1)); }

  function renderHome() {
    const s = state.student || {};
    $('home-name').textContent = s.name ? `Hi, ${s.name}!` : 'Hi!';
    $('home-level').textContent = LEVEL_LABEL[s.level] || '—';
    $('home-streak').textContent = s.streak || 0;
    $('home-xp').textContent = s.xp || 0;
    const n = Math.min(missionCount(), MISSION_GOAL);
    $('mission-bar').style.transform = `scaleX(${n / MISSION_GOAL})`;
    $('mission-text').textContent = n >= MISSION_GOAL ? 'Missão cumprida! 🎉' : `${n} de ${MISSION_GOAL}`;
  }

  function goHome(fresh) {
    show('home');
    renderHome();
    if (fresh) tutorSays('', { clip: D.voice.welcome });
  }

  /* ---------- pickers ---------- */
  function openPicker(kind) {
    const level = (state.student && state.student.level) || 'beginner';
    $('pick-title').textContent = kind === 'scene' ? 'Escolha a situação' : 'Escolha o tema';
    const items = kind === 'scene' ? D.scenes : D.topics[level];
    $('pick-list').replaceChildren(...items.map((it) => {
      const b = el('button', { className: `pick ${kind}`, type: 'button' }, [
        kind === 'scene' ? el('img', { src: it.img, alt: '', width: 320, height: 180 }) : el('span', { className: 'pick-icon', textContent: it.icon }),
        el('b', { textContent: it.name }),
      ]);
      b.addEventListener('click', () => (kind === 'scene' ? startSession('scene', { scene: it }) : startSession('topic', { topic: it })));
      return b;
    }));
    show('pick');
  }

  /* ---------- feed rendering ---------- */
  function addBubble(who, text) {
    const b = el('div', { className: `bubble ${who}` }, [el('p', { textContent: text })]);
    if (who === 'tutor') {
      const row = el('div', { className: 'bubble-actions' });
      const listen = el('button', { type: 'button', textContent: '🔊 Ouvir' });
      listen.addEventListener('click', () => tutorSays(text));
      const slow = el('button', { type: 'button', textContent: '🐢 Devagar' });
      slow.addEventListener('click', () => tutorSays(text, { rate: 0.75 }));
      row.append(listen, slow);
      b.append(row);
    }
    $('feed').append(b);
    b.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return b;
  }

  function addCorrection(c, repeatLine, onNext) {
    const card = el('div', { className: 'correction' }, [
      el('p', { className: 'kicker', textContent: '✨ Say it better' }),
      c.original ? el('p', { className: 'was', textContent: c.original }) : null,
      el('p', { className: 'better', textContent: c.better }),
      c.tip ? el('p', { className: 'tip', textContent: c.tip }) : null,
    ]);
    const line = repeatLine || c.better;
    const actions = el('div', { className: 'bubble-actions' });
    const hear = el('button', { type: 'button', textContent: '🔊 Ouvir' });
    hear.addEventListener('click', () => tutorSays(line, { rate: 0.85 }));
    const say = el('button', { type: 'button', className: 'hot', textContent: '🎤 Agora você' });
    say.addEventListener('click', () => repeatCheck(line, card));
    actions.append(hear, say);
    if (onNext) {
      const next = el('button', { type: 'button', textContent: 'Próxima →' });
      next.addEventListener('click', () => { next.disabled = true; onNext(); }, { once: true });
      actions.append(next);
    }
    card.append(actions);
    $('feed').append(card);
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function addImageChip(word) {
    const a = el('a', { className: 'img-chip', href: `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(word)}`, target: '_blank', rel: 'noopener', textContent: `🖼 ${word}` });
    $('feed').append(a);
  }

  function addScore(target, result, host) {
    const words = el('p', { className: 'scored' }, result.words.map((w) => el('span', { className: w.ok ? 'ok' : 'miss', textContent: `${w.word} ` })));
    const box = el('div', { className: `score ${result.score >= 85 ? 'good' : result.score >= 60 ? 'mid' : 'low'}` }, [
      el('b', { textContent: `${result.score}%` }), words,
    ]);
    (host || $('feed')).append(box);
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function setXp(delta) {
    state.sessionXp += delta;
    $('session-xp').textContent = state.sessionXp;
  }

  /* ---------- listening ---------- */
  async function captureSpeech({ maxMs } = {}) {
    if (!V.canListen) { toggleTyping(true); return null; }
    const mic = $('btn-mic');
    mic.classList.add('on');
    $('live').textContent = '…';
    avatarMode('idle');
    try {
      const text = await V.listen({ onInterim: (t) => { $('live').textContent = t; }, maxMs });
      return text;
    } catch (err) {
      $('live').textContent = err.message === 'not-allowed' ? 'Libere o microfone no navegador 🎤' : 'Não ouvi. Tente de novo.';
      return null;
    } finally {
      mic.classList.remove('on');
    }
  }

  async function repeatCheck(line, host) {
    if (state.busy) return;
    state.busy = true;
    const said = await captureSpeech({ maxMs: 9000 });
    state.busy = false;
    if (!said) return;
    $('live').textContent = '';
    const result = V.scoreSpeech(line, said);
    addScore(line, result, host);
    const xp = result.score >= 85 ? 10 : result.score >= 60 ? 5 : 2;
    setXp(xp);
    bumpMission();
    api('progress', { xp }).catch(() => {});
    await tutorSays('', { clip: result.score >= 95 ? D.voice.perfect : result.score >= 75 ? D.voice.great : D.voice.almost });
    if (result.score < 75) await tutorSays(line, { rate: 0.8 });
  }

  /* ---------- tutor turn (Claude) ---------- */
  async function tutorTurn(text) {
    state.busy = true;
    $('btn-mic').classList.add('thinking');
    const thinking = el('div', { className: 'bubble tutor typing' }, [el('p', { textContent: '• • •' })]);
    $('feed').append(thinking);
    let out;
    try {
      out = await api('chat', {
        mode: state.mode,
        topic: state.topic,
        scene: state.scene ? state.scene.role : '',
        target: state.target,
        history: state.history.slice(-HISTORY_KEEP),
        text,
      });
    } catch (e) {
      out = { ok: false, error: 'network' };
    } finally {
      thinking.remove();
      $('btn-mic').classList.remove('thinking');
      state.busy = false;
    }

    if (!out.ok) {
      if (FALLBACK_ERRORS.has(out.error)) { state.aiOff = true; startScripted(out.error); return; }
      const msg = {
        daily_limit: 'Você treinou muito hoje! 💪 Volte amanhã para mais.',
        network: 'Sem conexão. Confira a internet e toque no microfone de novo.',
      };
      addBubble('system', msg[out.error] || 'Algo deu errado. Tente de novo.');
      return;
    }

    if (text) state.history.push({ role: 'user', text });
    state.history.push({ role: 'assistant', text: out.reply });
    state.lastTutorText = out.reply;
    addBubble('tutor', out.reply);
    if (out.correction && out.correction.better) addCorrection(out.correction, out.repeat_line);
    if (out.image_word) addImageChip(out.image_word);
    if (out.xp) setXp(Math.min(out.xp, 15));
    state.ready = true;
    await tutorSays(out.reply);
    if (state.mode === 'quick') runQuickTimer();
  }

  async function userTurn(text) {
    if (!text) return;
    clearQuickTimer();
    addBubble('user', text);
    $('live').textContent = '';
    bumpMission();
    await tutorTurn(text);
  }

  /* ---------- quick challenge timer ---------- */
  function runQuickTimer() {
    clearQuickTimer();
    let n = QUICK_SECONDS;
    $('timer').hidden = false;
    $('timer-n').textContent = n;
    $('timer').style.setProperty('--p', 1);
    state.timer = setInterval(() => {
      n -= 1;
      $('timer-n').textContent = Math.max(n, 0);
      $('timer').style.setProperty('--p', n / QUICK_SECONDS);
      if (n <= 0) clearQuickTimer();
    }, 1000);
    onMic();
  }
  function clearQuickTimer() {
    if (state.timer) clearInterval(state.timer);
    state.timer = null;
    $('timer').hidden = true;
  }

  /* ---------- repeat-after-me (local, no API) ---------- */
  async function nextPhrase() {
    const level = (state.student && state.student.level) || 'beginner';
    const list = D.phrases[level];
    const line = list[state.phraseIdx % list.length];
    state.phraseIdx += 1;
    await showPhraseCard(line, `Frase ${state.phraseIdx}`, nextPhrase);
  }

  async function showPhraseCard(line, label, onNext) {
    state.target = line;
    state.ready = true;
    const card = el('div', { className: 'phrase-card' }, [el('p', { className: 'kicker', textContent: label }), el('p', { className: 'phrase', textContent: line })]);
    const actions = el('div', { className: 'bubble-actions' });
    const hear = el('button', { type: 'button', textContent: '🔊 Ouvir' });
    hear.addEventListener('click', () => tutorSays(line));
    const slow = el('button', { type: 'button', textContent: '🐢 Devagar' });
    slow.addEventListener('click', () => tutorSays(line, { rate: 0.7 }));
    actions.append(hear, slow);
    if (onNext) {
      const next = el('button', { type: 'button', textContent: 'Próxima →' });
      next.addEventListener('click', onNext);
      actions.append(next);
    }
    card.append(actions);
    $('feed').append(card);
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    $('mic-hint').textContent = 'Ouça e toque no microfone para repetir';
    await tutorSays(line);
  }

  /* ---------- scripted practice (no AI — free forever) ---------- */
  const FALLBACK_ERRORS = new Set(['not_configured', 'quota', 'busy', 'ai_error']);
  const shuffle = (arr) => arr.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
  const normWords = (s) => s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, ' ').trim();

  function startScripted(reason) {
    if (state.scripted) return;
    const level = (state.student && state.student.level) || 'beginner';
    const S = window.TUTOR_SCRIPTS;
    state.scripted = true;
    state.scriptIdx = 0;
    if (state.mode === 'book' && state.bookSentence) {
      state.mode = 'repeat';
      state.target = state.bookSentence;
      showPhraseCard(state.bookSentence, 'Do seu livro');
      return;
    }
    state.script = state.mode === 'scene' && state.scene ? S.scenes[state.scene.id]
      : state.mode === 'quick' ? shuffle(S.quick[level])
      : shuffle(S.talk[level]);
    if (reason === 'quota') addBubble('system', 'O tutor livre descansou por hoje 😴 Vamos na prática guiada!');
    scriptNext();
  }

  async function scriptNext() {
    const item = state.script && state.script[state.scriptIdx];
    if (!item) {
      addBubble('system', 'Você completou esta prática! 🎉 Escolha outra no início.');
      tutorSays('', { clip: D.voice.bye });
      return;
    }
    state.lastTutorText = item.t;
    state.ready = true;
    addBubble('tutor', item.t);
    await tutorSays(item.t);
    if (state.mode === 'quick') runQuickTimer();
  }

  async function userScripted(text) {
    const item = state.script[state.scriptIdx];
    if (!item) return;
    clearQuickTimer();
    addBubble('user', text);
    $('live').textContent = '';
    bumpMission();
    const said = ` ${normWords(text)} `;
    const understood = item.k.some((k) => said.includes(` ${normWords(k)} `) || said.includes(normWords(k)));
    state.scriptIdx += 1;
    if (understood) {
      setXp(10);
      api('progress', { xp: 10 }).catch(() => {});
      await tutorSays('', { clip: D.voice.great });
      scriptNext();
      return;
    }
    addCorrection({ original: '', better: item.a, tip: 'Try saying it like this:' }, item.a, scriptNext);
    await tutorSays('', { clip: D.voice.almost });
    await tutorSays(item.a, { rate: 0.85 });
  }

  /* ---------- sessions ---------- */
  async function startSession(mode, opts = {}) {
    clearQuickTimer();
    V.stopSpeaking();
    Object.assign(state, { mode, topic: '', scene: null, target: '', history: [], sessionXp: 0, lastTutorText: '', phraseIdx: 0, scripted: false, script: null, scriptIdx: 0, bookSentence: opts.bookSentence || '', ready: false });
    if (opts.topic) state.topic = `${opts.topic.name} — ${opts.topic.goal}`;
    if (opts.scene) state.scene = opts.scene;
    if (opts.target) state.target = opts.target;

    $('feed').replaceChildren();
    $('session-xp').textContent = '0';
    $('live').textContent = '';
    $('session-title').textContent = opts.topic ? opts.topic.name : opts.scene ? opts.scene.name : MODE_TITLE[mode];
    $('scene-bg').style.backgroundImage = opts.scene ? `url(${opts.scene.img})` : '';
    $('screen-session').classList.toggle('with-scene', Boolean(opts.scene));
    $('mic-hint').textContent = V.canListen ? 'Toque no microfone e fale em inglês' : 'Seu navegador não ouve voz — digite em inglês';
    show('session');

    const clip = { talk: D.voice.talk, repeat: D.voice.repeat, scene: D.voice.scene, quick: D.voice.quick, book: D.voice.book, topic: D.voice.talk }[mode];
    await tutorSays('', { clip });
    if (mode === 'repeat') { nextPhrase(); return; }
    if (state.aiOff) { startScripted('known'); return; }
    await tutorTurn('');
  }

  async function onMic() {
    if (state.busy) { V.stopSpeaking(); return; }
    if (!state.ready) return;
    if (state.mode === 'repeat') {
      if (state.target) repeatCheck(state.target);
      return;
    }
    const text = await captureSpeech({ maxMs: state.mode === 'quick' ? QUICK_SECONDS * 1000 : 20000 });
    if (!text) return;
    if (state.scripted) userScripted(text); else userTurn(text);
  }

  function toggleTyping(force) {
    const f = $('type-form');
    f.hidden = typeof force === 'boolean' ? !force : !f.hidden;
    if (!f.hidden) $('type-input').focus();
  }

  function bindSession() {
    $('btn-mic').addEventListener('click', onMic);
    $('btn-type').addEventListener('click', () => toggleTyping());
    $('btn-replay').addEventListener('click', () => {
      const line = state.mode === 'repeat' ? state.target : state.lastTutorText;
      if (line) tutorSays(line, { rate: 0.75 });
    });
    $('type-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const text = $('type-input').value.trim();
      $('type-input').value = '';
      if (!text || !state.ready) return;
      if (state.mode === 'repeat') { addScore(state.target, V.scoreSpeech(state.target, text)); return; }
      if (state.scripted) userScripted(text); else userTurn(text);
    });
    document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => {
      V.stopSpeaking();
      clearQuickTimer();
      if (state.sessionXp > 0 && !$('screen-session').hidden) tutorSays('', { clip: D.voice.bye });
      goHome(false);
    }));
  }

  function bindHome() {
    $('btn-talk-now').addEventListener('click', () => startSession('talk'));
    document.querySelectorAll('.mode').forEach((m) => m.addEventListener('click', () => {
      const mode = m.dataset.mode;
      if (mode === 'scene' || mode === 'topic') openPicker(mode);
      else startSession(mode);
    }));
    $('btn-logout').addEventListener('click', logout);

    const params = new URLSearchParams(location.search);
    const practice = params.get('practice');
    if (practice) {
      const word = params.get('word') || '';
      $('book-card').hidden = false;
      $('book-sentence').textContent = practice;
      $('btn-book').addEventListener('click', () => startSession('book', { bookSentence: practice.slice(0, 200), target: `sentence "${practice.slice(0, 200)}"${word ? `, focus word "${word.slice(0, 40)}"` : ''}` }));
    }
  }

  /* ---------- boot ---------- */
  function boot() {
    initAvatars();
    initLogin();
    bindHome();
    bindSession();
    state.token = store.get(TOKEN_KEY);
    try { state.student = JSON.parse(store.get(STUDENT_KEY) || 'null'); } catch (e) { state.student = null; }
    if (state.token && state.student) goHome(false); else show('login');
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  boot();
})();
