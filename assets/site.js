/* RAW English — site v2 interactions */
(() => {
  'use strict';

  const WA_NUMBER = '5561998229223';
  const WA_MESSAGES = {
    geral: 'Olá André! Vi o site da Raw English e quero saber mais sobre as aulas.',
    avaliacao: 'Olá André! Quero agendar minha avaliação gratuita de inglês.',
    vaga: 'Olá André! Quero garantir minha vaga na Turma de Fevereiro.',
    essencial: 'Olá André! Tenho interesse no plano Essencial (Tutor de IA).',
    vip: 'Olá André! Tenho interesse nas aulas particulares (VIP).',
    empresa: 'Olá André! Quero saber sobre o treinamento de inglês para a minha equipe.',
  };

  const TIPS = [
    { wrong: 'I have 30 years.', right: "I'm 30.", why: 'Idade em inglês é com TO BE, não com TO HAVE.' },
    { wrong: 'I am agree.', right: 'I agree.', why: '"Agree" já é verbo. Não precisa do "am".' },
    { wrong: 'Can I make a question?', right: 'Can I ask a question?', why: 'Pergunta se "ask", não se "make".' },
    { wrong: 'Actually I live in Brasília.', right: 'Currently, I live in Brasília.', why: '"Actually" = na verdade. Atualmente = "currently".' },
    { wrong: 'Explain me, please.', right: 'Explain it to me, please.', why: 'Explain + TO + pessoa. Sempre.' },
    { wrong: 'I pretend to travel.', right: 'I plan to travel.', why: '"Pretend" = fingir. Pretender = "plan" ou "intend".' },
    { wrong: 'I went to the library to buy a book.', right: 'I went to the bookstore.', why: 'Library = biblioteca. Livraria = bookstore.' },
  ];

  const BUBBLES = [
    { pt: 'Como eu peço um aumento?', en: "Could we talk about my compensation?" },
    { pt: 'Vou me atrasar 5 minutos.', en: "I'm running 5 minutes late." },
    { pt: 'Pode repetir mais devagar?', en: 'Could you say that again, a bit slower?' },
  ];

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function waLink(key) {
    const text = WA_MESSAGES[key] || WA_MESSAGES.geral;
    return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
  }

  function initWhatsAppLinks() {
    document.querySelectorAll('[data-wa]').forEach((el) => {
      el.setAttribute('href', waLink(el.dataset.wa));
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener');
    });
  }

  function initHeader() {
    const header = document.querySelector('.site-header');
    const sticky = document.getElementById('sticky-cta');
    const onScroll = () => {
      const y = window.scrollY;
      header.classList.toggle('scrolled', y > 40);
      if (sticky) sticky.classList.toggle('show', y > window.innerHeight * 0.7);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function initMenu() {
    const toggle = document.querySelector('.menu-toggle');
    const menu = document.getElementById('mobile-menu');
    if (!toggle || !menu) return;
    const setOpen = (open) => {
      document.body.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
      menu.setAttribute('aria-hidden', String(!open));
    };
    toggle.addEventListener('click', () => setOpen(!document.body.classList.contains('menu-open')));
    menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
  }

  function makeBubble(label, text, isEnglish) {
    const div = document.createElement('div');
    div.className = isEnglish ? 'bubble en' : 'bubble';
    const small = document.createElement('small');
    small.textContent = label;
    const span = document.createElement('span');
    span.textContent = text;
    div.append(small, span);
    return div;
  }

  function initBubbles() {
    const host = document.getElementById('bubbles');
    if (!host || getComputedStyle(host).display === 'none') return;
    let i = 0;
    const show = () => {
      const pair = BUBBLES[i % BUBBLES.length];
      const q = makeBubble('Você pensa', pair.pt, false);
      const a = makeBubble('Você fala', pair.en, true);
      host.replaceChildren(q, a);
      requestAnimationFrame(() => {
        q.classList.add('show');
        setTimeout(() => a.classList.add('show'), prefersReducedMotion ? 0 : 900);
      });
      i += 1;
    };
    show();
    if (!prefersReducedMotion) setInterval(show, 4800);
  }

  function makeTipCard(tip, idx) {
    const a = document.createElement('a');
    a.className = `ig-card c${(idx % 4) + 1}`;
    a.href = 'https://instagram.com/rawenglishconsultant';
    a.target = '_blank';
    a.rel = 'noopener';
    const top = document.createElement('div');
    top.className = 'top';
    const img = document.createElement('img');
    img.src = 'assets/logo-raw.png';
    img.alt = '';
    img.width = 30;
    img.height = 30;
    top.append(img, document.createTextNode('rawenglishconsultant'));
    const wrong = document.createElement('p');
    wrong.className = 'wrong';
    wrong.textContent = `✗ ${tip.wrong}`;
    const right = document.createElement('p');
    right.className = 'right';
    right.textContent = tip.right;
    const why = document.createElement('p');
    why.className = 'why';
    why.textContent = tip.why;
    a.append(top, wrong, right, why);
    return a;
  }

  function makeFollowCard() {
    const a = document.createElement('a');
    a.className = 'ig-card follow';
    a.href = 'https://instagram.com/rawenglishconsultant';
    a.target = '_blank';
    a.rel = 'noopener';
    const right = document.createElement('p');
    right.className = 'right';
    right.textContent = 'Uma dica nova toda semana.';
    const btn = document.createElement('span');
    btn.className = 'btn btn-lime';
    btn.textContent = 'Seguir no Instagram';
    a.append(right, btn);
    return a;
  }

  function initCarousel() {
    const track = document.getElementById('ig-track');
    const dotsHost = document.getElementById('ig-dots');
    if (!track) return;
    const cards = [...TIPS.map(makeTipCard), makeFollowCard()];
    track.replaceChildren(...cards);
    const dots = cards.map(() => document.createElement('i'));
    dotsHost.replaceChildren(...dots);

    const step = () => (cards[0].getBoundingClientRect().width + 16);
    document.querySelectorAll('[data-ig]').forEach((btn) => {
      btn.addEventListener('click', () => {
        track.scrollBy({ left: Number(btn.dataset.ig) * step(), behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      });
    });
    const updateDots = () => {
      const idx = Math.round(track.scrollLeft / step());
      dots.forEach((d, i) => d.classList.toggle('on', i === idx));
    };
    track.addEventListener('scroll', updateDots, { passive: true });
    updateDots();
  }

  function initReveal() {
    const items = document.querySelectorAll('.reveal');
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach((el) => io.observe(el));
  }

  function initHeroVideo() {
    const video = document.querySelector('.hero-media video');
    if (!video) return;
    if (prefersReducedMotion) { video.removeAttribute('autoplay'); video.pause(); return; }
    video.play().catch(() => { /* autoplay blocked: poster stays visible */ });
  }

  /* ---------- Leads (Formspree → André's e-mail) ---------- */
  const FORMSPREE_URL = 'https://formspree.io/f/xzdajazj';

  async function submitLead(fields) {
    const payload = {
      _subject: `🔥 Novo lead site — ${fields.Nome || 'sem nome'} (${fields.Interesse || 'contato'})`,
      Pagina: window.location.href,
      Data: new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }),
      ...fields,
    };
    const res = await fetch(FORMSPREE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`Formspree HTTP ${res.status}`);
    return true;
  }

  window.RawLeads = { submit: submitLead, waLink };

  function initLeadForm() {
    const form = document.getElementById('lead-form');
    if (!form) return;
    const status = document.getElementById('form-status');
    const btn = form.querySelector('button[type="submit"]');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      if (data._gotcha) return; // bot
      delete data._gotcha;
      const digits = (data.WhatsApp || '').replace(/\D/g, '');
      if (!data.Nome || data.Nome.trim().length < 2) { status.textContent = 'Por favor, preencha seu nome.'; form.Nome.focus(); return; }
      if (digits.length < 10 || digits.length > 13) { status.textContent = 'Confira seu WhatsApp com DDD, ex.: (61) 9 9999-9999.'; form.WhatsApp.focus(); return; }
      if (!document.getElementById('f-lgpd').checked) { status.textContent = 'Marque a autorização de contato para continuar.'; return; }

      btn.disabled = true;
      btn.textContent = 'Enviando…';
      status.textContent = '';
      const summary = `Olá André! Acabei de preencher o site.\nNome: ${data.Nome}\nQuero: ${data.Interesse}\nNível: ${data.Nivel}\nMelhor horário: ${data.Periodo}${data.Objetivo ? `\nObjetivo: ${data.Objetivo}` : ''}`;
      const waUrl = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(summary)}`;
      try {
        await submitLead({ ...data, Origem: 'Formulário do site' });
        form.classList.add('sent');
        form.replaceChildren(buildSuccess(data.Nome, waUrl));
      } catch (err) {
        btn.disabled = false;
        btn.textContent = 'Quero reservar meu horário';
        status.replaceChildren(document.createTextNode('Não conseguimos enviar agora. '), Object.assign(document.createElement('a'), { href: waUrl, target: '_blank', rel: 'noopener', textContent: 'Envie pelo WhatsApp →' }));
      }
    });
  }

  function buildSuccess(name, waUrl) {
    const wrap = document.createElement('div');
    wrap.className = 'form-success';
    const h = document.createElement('h3');
    h.textContent = `Recebido, ${name.split(' ')[0]}! ✅`;
    const p = document.createElement('p');
    p.textContent = 'O André vai te chamar em até 24 h úteis para confirmar seu horário. Quer adiantar? Mande seus dados direto no WhatsApp:';
    const a = document.createElement('a');
    a.className = 'btn btn-lime';
    a.href = waUrl;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = 'Enviar no WhatsApp';
    wrap.append(h, p, a);
    return wrap;
  }

  initWhatsAppLinks();
  initLeadForm();
  initHeader();
  initMenu();
  initBubbles();
  initCarousel();
  initReveal();
  initHeroVideo();
})();
