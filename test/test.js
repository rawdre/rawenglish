/* RAW English — level test logic v2.1.0 (questions + scoring unchanged from v1) */
(() => {
  'use strict';

  const QUESTIONS = [
      // BASIC (5 questions)
      {
          level: 'basic', levelClass: 'level-basic', levelLabel: 'BÁSICO',
          context: 'Complete a frase / Complete the sentence:',
          text: 'Hello! My name ___ Maria.',
          options: ['am', 'is', 'are', 'be'],
          correct: 1,
          explanation: { correct: '✅ "My name IS Maria" — usamos IS com "my name"', wrong: '❌ O correto é "My name IS Maria" — IS é usado com he/she/it/name' }
      },
      {
          level: 'basic', levelClass: 'level-basic', levelLabel: 'BÁSICO',
          context: 'Escolha a resposta correta / Choose the correct answer:',
          text: 'How do you say "Eu tenho dois irmãos" in English?',
          options: ['I am two brothers', 'I have two brothers', 'I has two brothers', 'I do two brothers'],
          correct: 1,
          explanation: { correct: '✅ "I HAVE two brothers" — ter = to have', wrong: '❌ O correto é "I HAVE two brothers" — usamos HAVE com I/you/we/they' }
      },
      {
          level: 'basic', levelClass: 'level-basic', levelLabel: 'BÁSICO',
          context: 'Complete:',
          text: 'She ___ to the store every day.',
          options: ['go', 'goes', 'going', 'gone'],
          correct: 1,
          explanation: { correct: '✅ "She GOES" — com he/she/it adicionamos -S ou -ES ao verbo', wrong: '❌ O correto é "She GOES" — na terceira pessoa (he/she/it) o verbo ganha -S ou -ES' }
      },
      {
          level: 'basic', levelClass: 'level-basic', levelLabel: 'BÁSICO',
          context: 'O que significa / What does this mean:',
          text: '"I would like a glass of water, please."',
          options: ['Eu gostaria de um copo de água, por favor', 'Eu gosto de um copo de água', 'Eu quero vidro de água', 'Eu gostava de água com gelo'],
          correct: 0,
          explanation: { correct: '✅ "I would like" = "Eu gostaria de" — forma educada de pedir algo', wrong: '❌ "I would like" significa "Eu gostaria de" — é uma forma polida de fazer um pedido' }
      },
      {
          level: 'basic', levelClass: 'level-basic', levelLabel: 'BÁSICO',
          context: 'Escolha a opção correta:',
          text: 'What time ___ you wake up?',
          options: ['does', 'do', 'is', 'are'],
          correct: 1,
          explanation: { correct: '✅ "What time DO you wake up?" — usamos DO com you/I/we/they', wrong: '❌ O correto é DO — com you/I/we/they usamos DO em perguntas' }
      },

      // INTERMEDIATE (5 questions)
      {
          level: 'intermediate', levelClass: 'level-intermediate', levelLabel: 'INTERMEDIÁRIO',
          context: 'Choose the correct form:',
          text: 'I ___ to New York three times so far.',
          options: ['went', 'have been', 'was going', 'go'],
          correct: 1,
          explanation: { correct: '✅ "I HAVE BEEN" — Present Perfect com "so far" indica experiência até agora', wrong: '❌ O correto é "have been" — usamos Present Perfect (have + past participle) com "so far"' }
      },
      {
          level: 'intermediate', levelClass: 'level-intermediate', levelLabel: 'INTERMEDIÁRIO',
          context: 'Fill in the blank:',
          text: 'If I ___ more time, I would travel the world.',
          options: ['have', 'had', 'would have', 'has'],
          correct: 1,
          explanation: { correct: '✅ "If I HAD" — Second Conditional: If + past simple + would', wrong: '❌ O correto é "had" — no Second Conditional usamos: If + past simple, ... would + verb' }
      },
      {
          level: 'intermediate', levelClass: 'level-intermediate', levelLabel: 'INTERMEDIÁRIO',
          context: 'What does this phrasal verb mean?',
          text: '"I need to look into this matter."',
          options: ['Olhar para dentro de algo', 'Investigar/examinar algo', 'Procurar algo perdido', 'Cuidar de algo'],
          correct: 1,
          explanation: { correct: '✅ "Look into" = investigar, examinar — um phrasal verb muito usado em contextos profissionais', wrong: '❌ "Look into" significa investigar ou examinar algo com mais cuidado' }
      },
      {
          level: 'intermediate', levelClass: 'level-intermediate', levelLabel: 'INTERMEDIÁRIO',
          context: 'Choose the best option:',
          text: 'The meeting ___ by the time we arrived.',
          options: ['already started', 'has already started', 'had already started', 'was already starting'],
          correct: 2,
          explanation: { correct: '✅ "HAD already started" — Past Perfect para ação anterior a outra no passado', wrong: '❌ O correto é "had already started" — Past Perfect indica algo que aconteceu ANTES de outra ação passada' }
      },
      {
          level: 'intermediate', levelClass: 'level-intermediate', levelLabel: 'INTERMEDIÁRIO',
          context: 'Choose the correct word:',
          text: 'She speaks English very ___.',
          options: ['good', 'well', 'nice', 'fine'],
          correct: 1,
          explanation: { correct: '✅ "WELL" — advérbio que modifica o verbo "speaks". Good é adjetivo.', wrong: '❌ O correto é "well" — depois de verbos usamos advérbios (well), não adjetivos (good)' }
      },

      // ADVANCED (5 questions)
      {
          level: 'advanced', levelClass: 'level-advanced', levelLabel: 'AVANÇADO',
          context: 'Choose the most natural expression:',
          text: 'The project failed because they ___ the potential risks.',
          options: ['underrated', 'underestimated', 'undervalued', 'undermined'],
          correct: 1,
          explanation: { correct: '✅ "Underestimated" — subestimaram os riscos. Nuance: underrate=subestimar habilidade, undervalue=subestimar valor, undermine=sabotar', wrong: '❌ "Underestimated" é o mais natural aqui — significa subestimar a gravidade/probabilidade de algo' }
      },
      {
          level: 'advanced', levelClass: 'level-advanced', levelLabel: 'AVANÇADO',
          context: 'What does this idiom mean?',
          text: '"Let\'s not beat around the bush."',
          options: ['Não vamos bater em arbustos', 'Não vamos perder tempo com rodeios', 'Não vamos desistir facilmente', 'Não vamos exagerar na situação'],
          correct: 1,
          explanation: { correct: '✅ "Beat around the bush" = enrolar, fazer rodeios — ir direto ao ponto!', wrong: '❌ "Beat around the bush" significa fazer rodeios, evitar ir direto ao ponto' }
      },
      {
          level: 'advanced', levelClass: 'level-advanced', levelLabel: 'AVANÇADO',
          context: 'Choose the correct form (Subjunctive):',
          text: 'The manager insisted that he ___ the report by Friday.',
          options: ['finishes', 'finish', 'finished', 'would finish'],
          correct: 1,
          explanation: { correct: '✅ "FINISH" (sem -S) — Subjunctive mood após verbos como insist, suggest, recommend', wrong: '❌ O correto é "finish" (base form) — após insist/suggest/recommend usamos o Subjunctive: que é o verbo na forma base' }
      },
      {
          level: 'advanced', levelClass: 'level-advanced', levelLabel: 'AVANÇADO',
          context: 'Choose the word that best fits:',
          text: 'Her ___ of the situation was remarkably accurate.',
          options: ['assessment', 'judgement', 'verdict', 'estimation'],
          correct: 0,
          explanation: { correct: '✅ "Assessment" — avaliação cuidadosa de uma situação. Judgment=julgamento, verdict=veredito, estimation=estimativa numérica', wrong: '❌ "Assessment" é a melhor opção — significa uma avaliação cuidadosa e analítica de uma situação' }
      },
      {
          level: 'advanced', levelClass: 'level-advanced', levelLabel: 'AVANÇADO',
          context: 'Identify the correct sentence:',
          text: 'Which sentence is grammatically correct?',
          options: [
              'Had I known about the meeting, I would have attended.',
              'If I would have known about the meeting, I would have attended.',
              'Had I knew about the meeting, I would have attended.',
              'If I had knew about the meeting, I would attended.'
          ],
          correct: 0,
          explanation: { correct: '✅ "Had I known..." — inversão do Third Conditional (formal). Equivale a "If I had known..."', wrong: '❌ O correto é "Had I known..." — é a forma invertida (formal) do Third Conditional: Had + subject + past participle' }
      }
  ];

  const TOTAL = QUESTIONS.length;
  const FORMSPREE_URL = 'https://formspree.io/f/xzdajazj';
  const WA_NUMBER = '5561998229223';
  const OPTION_KEYS = ['a', 'b', 'c', 'd'];
  const SWAP_MS = 240;
  const BAND_EN = { basic: 'BASIC', intermediate: 'INTERMEDIATE', advanced: 'ADVANCED' };

  const LEVELS = {
    beginner: {
      full: '🔤 Básico / Beginner', pt: 'Básico', en: 'Beginner', step: 1,
      msg: [
        (n) => `${n}, você está no começo da jornada — e esse é o melhor momento para criar uma base certa. Com aulas ao vivo e prática diária com o Tutor de IA, você vai sair do "travado" para frases inteiras rapidinho.`,
        (n) => `${n}, you're at the start of your English journey — the best moment to build the right foundation. With live classes and daily AI practice, you'll go from "stuck" to full sentences fast.`
      ]
    },
    intermediate: {
      full: '📚 Intermediário / Intermediate', pt: 'Intermediário', en: 'Intermediate', step: 2,
      msg: [
        (n) => `${n}, você já tem uma boa base! Agora é hora de refinar a gramática, ampliar o vocabulário e ganhar confiança para falar sem traduzir na cabeça.`,
        (n) => `${n}, you already have a solid foundation! Now it's time to refine grammar, expand vocabulary and gain the confidence to speak without translating in your head.`
      ]
    },
    advanced: {
      full: '🎓 Avançado / Advanced', pt: 'Avançado', en: 'Advanced', step: 3,
      msg: [
        (n) => `Impressionante, ${n}! Seu inglês é forte. O próximo passo é dominar nuances, expressões idiomáticas e a comunicação profissional de alto nível.`,
        (n) => `Impressive, ${n}! Your English is strong. The next step is mastering nuance, idioms and high-level professional communication.`
      ]
    }
  };

  const $ = (id) => document.getElementById(id);
  const t = (pt, en) => (window.RawLang ? window.RawLang.t(pt, en) : pt);
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    current: 0,
    answers: new Array(TOTAL).fill(null),
    student: { name: '', email: '', phone: '' },
    result: null,
    sent: false,
    busy: false
  };

  /* ---------- Screens ---------- */
  function showScreen(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('is-active', s.id === id));
    window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
  }
  const isActive = (id) => $(id).classList.contains('is-active');

  /* ---------- Start form ---------- */
  function setError(inputId, errId, message) {
    $(inputId).setAttribute('aria-invalid', message ? 'true' : 'false');
    $(errId).textContent = message;
    return !message;
  }

  function validateForm(moveFocus = true) {
    const name = $('testName').value.trim();
    const email = $('testEmail').value.trim();
    const phone = $('testPhone').value.trim();
    const digits = phone.replace(/\D/g, '');
    const checks = [
      setError('testName', 'errName', name.length >= 2 ? '' : t('Digite seu nome.', 'Please enter your name.')),
      setError('testEmail', 'errEmail', !email || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? '' : t('E-mail inválido.', 'Invalid e-mail.')),
      setError('testPhone', 'errPhone', digits.length >= 10 && digits.length <= 13 ? '' : t('Digite seu WhatsApp com DDD.', 'Enter your WhatsApp with area code.')),
      setError('testConsent', 'errConsent', $('testConsent').checked ? '' : t('Precisamos da sua autorização para continuar.', 'We need your consent to continue.'))
    ];
    const firstBad = ['testName', 'testEmail', 'testPhone', 'testConsent'][checks.indexOf(false)];
    if (firstBad && moveFocus) $(firstBad).focus();
    return firstBad ? null : { name, email, phone };
  }

  function startTest(event) {
    event.preventDefault();
    const student = validateForm();
    if (!student) return;
    state.student = student;
    state.current = 0;
    state.answers = new Array(TOTAL).fill(null);
    state.result = null;
    state.sent = false;
    showScreen('questionScreen');
    renderQuestion();
    $('questionText').focus({ preventScroll: true });
  }

  /* ---------- Quiz ---------- */
  function renderProgress() {
    const answered = state.answers.filter((a) => a !== null).length;
    $('progressText').innerHTML = `${state.current + 1}<small>/${TOTAL}</small>`;
    $('progressText').setAttribute('aria-label', t(`Pergunta ${state.current + 1} de ${TOTAL}`, `Question ${state.current + 1} of ${TOTAL}`));
    $('progressFill').style.transform = `scaleX(${answered / TOTAL})`;
    $('progressBar').setAttribute('aria-valuenow', String(answered));
  }

  function renderNav() {
    const last = state.current === TOTAL - 1;
    $('nextLabel').textContent = last ? t('Ver resultado', 'See result') : t('Próxima', 'Next');
    $('nextBtn').disabled = state.answers[state.current] === null;
    $('backBtn').disabled = state.current === 0;
  }

  function renderQuestion() {
    const q = QUESTIONS[state.current];
    const tag = $('questionLevel');
    tag.className = `band-tag ${q.level}`;
    tag.textContent = t(q.levelLabel, BAND_EN[q.level]);
    $('questionContext').textContent = q.context;
    $('questionText').textContent = q.text;

    const container = $('optionsContainer');
    container.textContent = '';
    q.options.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(state.answers[state.current] === i));
      btn.tabIndex = state.answers[state.current] === i || (state.answers[state.current] === null && i === 0) ? 0 : -1;
      const key = document.createElement('span');
      key.className = 'key';
      key.textContent = String.fromCharCode(65 + i);
      const label = document.createElement('span');
      label.textContent = opt;
      btn.append(key, label);
      btn.addEventListener('click', () => selectAnswer(i));
      container.appendChild(btn);
    });
    renderProgress();
    renderNav();
  }

  function selectAnswer(index) {
    state.answers = state.answers.map((a, i) => (i === state.current ? index : a));
    const buttons = $('optionsContainer').querySelectorAll('.opt');
    buttons.forEach((btn, i) => {
      btn.setAttribute('aria-checked', String(i === index));
      btn.tabIndex = i === index ? 0 : -1;
      btn.classList.remove('pop');
      if (i === index) { void btn.offsetWidth; btn.classList.add('pop'); }
    });
    renderProgress();
    renderNav();
  }

  function goTo(nextIndex) {
    if (state.busy || nextIndex < 0) return;
    if (nextIndex >= TOTAL) { showResults(); return; }
    const forward = nextIndex > state.current;
    const card = $('qCard');
    const swap = () => {
      state.current = nextIndex;
      renderQuestion();
      card.classList.remove('out-left', 'out-right');
      card.classList.add(forward ? 'in-right' : 'in-left');
      state.busy = false;
    };
    card.classList.remove('in-right', 'in-left');
    if (reducedMotion()) { swap(); return; }
    state.busy = true;
    card.classList.add(forward ? 'out-left' : 'out-right');
    window.setTimeout(swap, SWAP_MS);
  }

  function nextQuestion() {
    if (state.answers[state.current] === null) return;
    goTo(state.current + 1);
  }

  function onKey(event) {
    if (!isActive('questionScreen') || event.metaKey || event.ctrlKey || event.altKey) return;
    const k = event.key.toLowerCase();
    const idx = OPTION_KEYS.indexOf(k) >= 0 ? OPTION_KEYS.indexOf(k) : ['1', '2', '3', '4'].indexOf(k);
    if (idx >= 0 && idx < QUESTIONS[state.current].options.length) {
      event.preventDefault();
      selectAnswer(idx);
      return;
    }
    if (k === 'enter') {
      const onNav = event.target.closest && event.target.closest('#backBtn');
      if (onNav) return;
      event.preventDefault();
      nextQuestion();
    } else if (k === 'arrowdown' || k === 'arrowup') {
      const opts = [...$('optionsContainer').querySelectorAll('.opt')];
      const at = opts.indexOf(document.activeElement);
      if (at < 0) return;
      event.preventDefault();
      opts[(at + (k === 'arrowdown' ? 1 : opts.length - 1)) % opts.length].focus();
    }
  }

  /* ---------- Results ---------- */
  function computeResult() {
    const answers = state.answers.map((selected, i) => ({ question: i, selected, correct: QUESTIONS[i].correct, isCorrect: selected === QUESTIONS[i].correct }));
    const score = answers.filter((a) => a.isCorrect).length;
    const basicScore = answers.filter((a, i) => i < 5 && a.isCorrect).length;
    const interScore = answers.filter((a, i) => i >= 5 && i < 10 && a.isCorrect).length;
    const advScore = answers.filter((a, i) => i >= 10 && a.isCorrect).length;
    const levelKey = score <= 5 ? 'beginner' : score <= 10 ? 'intermediate' : 'advanced';
    return { score, basicScore, interScore, advScore, levelKey, level: LEVELS[levelKey].full };
  }

  function firstName() {
    return state.student.name.split(/\s+/)[0] || state.student.name;
  }

  function renderResultText() {
    const r = state.result;
    if (!r) return;
    const lv = LEVELS[r.levelKey];
    $('resultLevel').textContent = t(lv.pt, lv.en);
    $('resultDesc').textContent = t(lv.msg[0](firstName()), lv.msg[1](firstName()));
    const rows = [
      [t('Básico', 'Basic'), r.basicScore],
      [t('Intermediário', 'Intermediate'), r.interScore],
      [t('Avançado', 'Advanced'), r.advScore]
    ];
    const wrap = $('resultBreakdown');
    const existing = wrap.querySelectorAll('.bar-row');
    if (existing.length === rows.length) {
      existing.forEach((row, i) => { row.querySelector('.name').textContent = rows[i][0]; });
      return;
    }
    wrap.textContent = '';
    rows.forEach(([name, val]) => {
      const row = document.createElement('div');
      row.className = 'bar-row';
      row.innerHTML = '<span class="name"></span><span class="val"></span><div class="bar"><i></i></div>';
      row.querySelector('.name').textContent = name;
      row.querySelector('.val').textContent = `${val}/5`;
      row.querySelector('i').dataset.fill = String(val / 5);
      wrap.appendChild(row);
    });
  }

  function animateResult() {
    const r = state.result;
    const step = LEVELS[r.levelKey].step;
    const gauge = $('gauge');
    gauge.className = 'gauge';
    $('gaugeMarker').style.left = '0%';
    document.querySelectorAll('.gauge-labels span').forEach((s, i) => s.classList.toggle('on', i === step - 1));
    countUp($('scoreNum'), r.score);
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
      gauge.classList.add(`lit-${step}`);
      $('gaugeMarker').style.left = `${Math.max(3, Math.min(97, (r.score / TOTAL) * 100))}%`;
      $('resultBreakdown').querySelectorAll('.bar i').forEach((bar) => { bar.style.transform = `scaleX(${bar.dataset.fill})`; });
    }));
  }

  function countUp(el, target) {
    if (reducedMotion() || target === 0) { el.textContent = String(target); return; }
    const start = performance.now();
    const dur = 1200;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / dur);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
  }

  function showResults() {
    state.result = computeResult();
    const r = state.result;
    $('resultBreakdown').textContent = '';
    showScreen('resultsScreen');
    renderResultText();
    animateResult();
    $('resultLevel').focus({ preventScroll: true });

    const msg = `Olá Professor André! Sou ${state.student.name}, fiz o teste de nível e tirei ${r.score}/15 (${r.level.replace(/[🔤📚🎓] /u, '')}). Quero saber mais sobre as aulas!`;
    $('waLink').href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;

    if (!state.sent) {
      state.sent = true;
      sendResultsEmail(state.student.name, state.student.email, state.student.phone, r.score, r.level, r.basicScore, r.interScore, r.advScore);
    }
  }

  /* ---------- Formspree (hidden iframe POST, works on all browsers) ---------- */
  function sendResultsEmail(name, email, phone, totalScore, level, basic, inter, adv) {
    const iframe = document.createElement('iframe');
    iframe.name = 'formspree_target';
    iframe.title = 'formspree';
    iframe.style.display = 'none';
    document.body.appendChild(iframe);

    const form = document.createElement('form');
    form.method = 'POST';
    form.action = FORMSPREE_URL;
    form.target = 'formspree_target';
    form.style.display = 'none';

    const fields = {
      '_subject': '🎯 Novo Teste — ' + (name || 'Anônimo') + ' (' + totalScore + '/15)',
      'Nome': name || 'Não informado',
      'Email': email || 'Não informado',
      'Telefone/WhatsApp': phone || 'Não informado',
      'Score': totalScore + '/15',
      'Nivel': level,
      'Basico': basic + '/5',
      'Intermediario': inter + '/5',
      'Avancado': adv + '/5',
      'Data': new Date().toLocaleString('pt-BR')
    };

    Object.keys(fields).forEach((key) => {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = key;
      input.value = fields[key];
      form.appendChild(input);
    });

    document.body.appendChild(form);
    form.submit();
  }

  /* ---------- Background parallax ---------- */
  function initParallax() {
    const img = $('bgImg');
    const fine = window.matchMedia('(pointer: fine)').matches;
    if (!img || !fine || reducedMotion()) return;
    let frame = 0;
    window.addEventListener('pointermove', (e) => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        const x = (e.clientX / window.innerWidth - 0.5) * -24;
        const y = (e.clientY / window.innerHeight - 0.5) * -18;
        img.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(1.03)`;
        frame = 0;
      });
    }, { passive: true });
  }

  /* ---------- i18n re-render ---------- */
  function onLangChange() {
    if (isActive('questionScreen')) {
      const q = QUESTIONS[state.current];
      $('questionLevel').textContent = t(q.levelLabel, BAND_EN[q.level]);
      renderProgress();
      renderNav();
    }
    if (isActive('resultsScreen')) renderResultText();
    if ([...document.querySelectorAll('.err')].some((el) => el.textContent)) validateForm(false);
  }

  /* ---------- Wire up ---------- */
  function init() {
    $('startForm').addEventListener('submit', startTest);
    ['testName', 'testEmail', 'testPhone', 'testConsent'].forEach((id) => {
      $(id).addEventListener(id === 'testConsent' ? 'change' : 'input', () => {
        if ($(id).getAttribute('aria-invalid') === 'true') {
          $(id).setAttribute('aria-invalid', 'false');
          $(`err${id.replace('test', '')}`).textContent = '';
        }
      });
    });
    $('nextBtn').addEventListener('click', nextQuestion);
    $('backBtn').addEventListener('click', () => goTo(state.current - 1));
    $('qCard').addEventListener('animationend', (e) => {
      if (e.animationName === 'inRight' || e.animationName === 'inLeft') $('qCard').classList.remove('in-right', 'in-left');
    });
    document.addEventListener('keydown', onKey);
    document.addEventListener('rawlang', onLangChange);
    initParallax();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
