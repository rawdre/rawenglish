/* RAW English — "Rawzinho" sales assistant (rule-based, bilingual PT/EN, no API key) */
(() => {
  'use strict';

  const POPUP_DELAY_MS = 5000;
  const SEEN_KEY = 'raw_chat_seen';
  const L = (pt, en) => (window.RawLang ? window.RawLang.t(pt, en) : pt);

  const ACTIONS = {
    agendar: { pt: '📅 Agendar aula experimental', en: '📅 Book a trial class', run: () => goTo('#agendar') },
    avaliacao: { pt: '📝 Avaliação gratuita', en: '📝 Free assessment', run: () => goTo('#avaliacao') },
    planos: { pt: '💳 Ver os planos', en: '💳 See the plans', run: () => goTo('#planos') },
    chamar: { pt: '📞 Quero que o André me chame', en: '📞 Have André contact me', run: () => startLeadCapture() },
    whatsapp: { pt: '💬 Falar no WhatsApp', en: '💬 Chat on WhatsApp', run: () => window.open(window.RawLeads.waLink('geral'), '_blank', 'noopener') },
    empresa: { pt: '🏢 Proposta para empresas', en: '🏢 Corporate proposal', run: () => { window.location.href = 'proposta.html'; } },
    instalar: { pt: '📲 Instalar o app', en: '📲 Install the app', run: () => goTo('.install') },
  };

  /* keys are accent-insensitive prefixes (PT + EN) */
  const KB = [
    { keys: ['preco', 'valor', 'quanto', 'custa', 'custo', 'cobra', 'mensalidade', 'caro', 'barato', 'investimento', 'plano', 'price', 'how much', 'cost', 'fee', 'r$'],
      pt: 'Temos 3 planos, todos com o Tutor de IA 24/7:\n• Essencial: R$97/mês (você treina com a IA)\n• Pro (turma de até 4 alunos, 2 aulas ao vivo/semana): R$497/mês por aluno\n• VIP (aulas particulares 1-on-1 + TOEFL): R$800/mês\nO melhor jeito de começar é a aula experimental 😉',
      en: 'We have 3 plans, all with the 24/7 AI Tutor:\n• Essencial: R$97/month (you practice with the AI)\n• Pro (group of up to 4, 2 live classes/week): R$497/month per student\n• VIP (private 1-on-1 classes + TOEFL): R$800/month\nThe best way to start is the trial class 😉',
      actions: ['agendar', 'planos'] },
    { keys: ['experimental', 'aula teste', 'aula gratis', 'experimentar', 'testar', 'trial', 'try', '100', 'cem'],
      pt: 'A aula experimental é uma aula individual de 45 min com o André, no seu nível e sobre o seu objetivo. Custa R$100. Se você fechar a matrícula, os R$100 voltam inteiros como desconto na primeira mensalidade. Ou seja, sai de graça para quem fica! 🎯',
      en: 'The trial class is a 45-min private class with André, at your level and on your goal. It costs R$100. If you enroll, the R$100 comes back in full as a discount on your first month. So it’s free for those who stay! 🎯',
      actions: ['agendar', 'chamar'] },
    { keys: ['onde', 'local', 'endereco', 'presencial', 'online', 'distancia', 'brasilia', 'cidade', 'sobradinho', 'zoom', 'meet', 'acontece', 'escola', 'sala', 'where', 'in person', 'location'],
      pt: 'As aulas são 100% online e ao vivo, por vídeo. Você faz de casa, do trabalho ou de onde estiver. O André é de Brasília-DF; para empresas no DF, dá para conversar sobre aulas presenciais.',
      en: 'Classes are 100% online and live, by video, from home, work or anywhere. André is based in Brasília-DF; for companies in the DF, in-person classes can be discussed.',
      actions: ['agendar'] },
    { keys: ['horario', 'hora', 'dia', 'dias', 'noite', 'manha', 'tarde', 'sabado', 'agenda', 'schedule', 'what time', 'when are'],
      pt: 'Os horários das turmas são combinados com o grupo, normalmente à noite ou no horário de almoço. No VIP, o horário é você quem escolhe. Me diz seu melhor horário no formulário que o André encaixa você na agenda.',
      en: 'Group times are agreed with the group, usually evenings or lunchtime. On VIP, you pick the time. Tell us your best time in the form and André will fit you into his schedule.',
      actions: ['agendar', 'chamar'] },
    { keys: ['comeca', 'inicio', 'fevereiro', 'turma', 'vaga', 'matricula', 'start', 'february', 'enroll', 'spot'],
      pt: 'A Turma de Fevereiro 2027 começa na primeira semana de fevereiro. As matrículas são em janeiro, por ordem de chegada, e cada turma fecha com 4 alunos do mesmo nível. Quer garantir a sua?',
      en: 'The February 2027 class starts in the first week of February. Enrollment is in January, first come first served, and each group closes at 4 students at the same level. Want to save yours?',
      actions: ['agendar', 'chamar'] },
    { keys: ['contrato', 'fidelidade', 'meses', 'cancelar', 'cancelamento', 'multa', 'anual', 'contract', 'cancel', 'commitment'],
      pt: 'A matrícula é um plano de 12 meses com mensalidade. Os detalhes do contrato o André explica pessoalmente antes de você assinar, sem letra miúda.',
      en: 'Enrollment is a 12-month plan with monthly payments. André walks you through the contract personally before you sign, no fine print.',
      actions: ['chamar'] },
    { keys: ['pagamento', 'pagar', 'pago', 'paga', 'pix', 'cartao', 'boleto', 'parcel', 'pay', 'payment', 'card'],
      pt: 'O pagamento é via PIX. A aula experimental só é paga depois que o André confirma o seu horário.',
      en: 'Payment is via PIX. The trial class is only paid after André confirms your time.',
      actions: ['agendar'] },
    { keys: ['iniciante', 'zero', 'nunca estudei', 'nao sei nada', 'basico', 'beginner', 'never studied', 'from scratch'],
      pt: 'Serve, sim! Muita gente começa do zero. A avaliação define o seu nível, e com iniciante o Tutor de IA fala devagar, com inglês bem simples, imagens e frases para repetir — sem tradução, que é o que destrava de verdade. Ninguém fica perdido.',
      en: 'Absolutely! Many people start from zero. The assessment sets your level, and the AI Tutor has a beginner mode. Nobody gets lost.',
      actions: ['avaliacao', 'agendar'] },
    { keys: ['nivel', 'avaliacao', 'teste de nivel', 'meu nivel', 'prova', 'level', 'assessment', 'placement'],
      pt: 'A avaliação é gratuita: um teste online de 10 minutos e depois uma conversa curta com o André para ouvir como você fala. Você sai com o seu nível (A1 a C2) e um plano.',
      en: 'The assessment is free: a 10-minute online test, then a short chat with André to hear how you speak. You get your level (A1 to C2) and a plan.',
      actions: ['avaliacao', 'agendar'] },
    { keys: ['ia', 'tutor', 'inteligencia', 'app', 'aplicativo', 'robo', 'chatgpt', 'ai', 'instalar', 'install'],
      pt: 'O Tutor de IA conversa com você em inglês 24 h por dia, corrige seus erros e treina os temas da aula do André. E dá para instalar a Raw English como app no celular ou no computador!',
      en: 'The AI Tutor talks with you in English 24/7, corrects your mistakes and drills the topics from André’s class. You can also install Raw English as an app on your phone or computer!',
      actions: ['instalar', 'agendar'] },
    { keys: ['livro', 'material', 'apostila', 'book', 'books'],
      pt: 'Usamos os livros próprios da Raw English, criados pelo André, agora interativos: toque numa palavra para ver imagens, ouvir a pronúncia e treinar no Tutor de IA.',
      en: 'We use Raw English’s own books, written by André, now interactive: tap a word to see images, hear it and practice it with the AI Tutor.',
      actions: ['agendar'] },
    { keys: ['professor', 'andre', 'quem', 'experiencia', 'nativo', 'eua', 'estados unidos', 'teacher', 'who'],
      pt: 'O André dá aula desde 2000, quando começou aos 18 anos, viveu 18 anos nos Estados Unidos e nunca ficou sem alunos. É brasileiro, então sabe exatamente onde quem fala português trava.',
      en: 'André has been teaching since 2000 (he started at 18), lived 18 years in the United States and has never been without students. He’s Brazilian, so he knows exactly where Portuguese speakers get stuck.',
      actions: ['agendar'] },
    { keys: ['empresa', 'equipe', 'corporativo', 'funcionarios', 'colaboradores', 'rh', 'cnpj', 'nota fiscal', 'company', 'team', 'corporate', 'hr'],
      pt: 'Para empresas, montamos turmas por nível, com aulas ao vivo, Tutor de IA para cada colaborador e relatório mensal para o RH. Dá uma olhada na proposta ou fala direto com o André.',
      en: 'For companies we set up groups by level with live classes, an AI Tutor for every employee and a monthly HR report. Check the proposal or talk to André directly.',
      actions: ['empresa', 'chamar'] },
    { keys: ['toefl', 'ielts', 'intercambio', 'viagem', 'viajar', 'entrevista', 'emprego', 'trabalho', 'reuniao', 'negocios', 'travel', 'interview', 'job', 'business', 'meeting'],
      pt: 'Perfeito, as aulas são montadas em cima do seu objetivo: viagem, entrevista, reuniões, intercâmbio. O preparatório TOEFL faz parte do VIP. Na aula experimental o André já trabalha o seu caso.',
      en: 'Perfect, classes are built around your goal: travel, interviews, meetings, study abroad. TOEFL prep is part of VIP. In the trial class André already works on your case.',
      actions: ['agendar', 'planos'] },
    { keys: ['duracao', 'quanto tempo', 'minutos', 'por semana', 'frequencia', 'how long', 'duration', 'per week'],
      pt: 'São 2 aulas ao vivo por semana, de 45 min a 1 h cada, e a prática diária com o Tutor de IA no seu ritmo.',
      en: '2 live classes a week, 45 min to 1 h each, plus daily practice with the AI Tutor at your own pace.',
      actions: ['agendar'] },
    { keys: ['fluente', 'fluencia', 'rapido', 'resultado', 'garantia', 'fluent', 'fast', 'results', 'guarantee'],
      pt: 'Depende do seu nível e de quanto você pratica. O que acelera é falar toda semana com correção e treinar todo dia com a IA. Na avaliação o André te dá uma estimativa realista para o seu caso.',
      en: 'It depends on your level and how much you practice. What speeds it up is speaking every week with correction and practicing daily with the AI. In the assessment André gives you a realistic estimate.',
      actions: ['avaliacao', 'agendar'] },
    { keys: ['desconto', 'promocao', 'cupom', 'oferta', 'discount', 'promo', 'deal'],
      pt: 'A condição de agora: os R$100 da aula experimental voltam inteiros como desconto na primeira mensalidade se você fechar a matrícula. Para outras condições, fala com o André.',
      en: 'Current offer: the R$100 trial class comes back in full as a discount on your first month if you enroll. For anything else, talk to André.',
      actions: ['agendar', 'chamar'] },
    { keys: ['humano', 'pessoa', 'atendente', 'whatsapp', 'zap', 'ligar', 'telefone', 'contato', 'falar com', 'human', 'person', 'call me', 'phone', 'contact'],
      pt: 'Claro! Você pode falar com o André no WhatsApp, ou me deixar seu nome e número que ele te chama. O que prefere?',
      en: 'Sure! You can message André on WhatsApp, or leave me your name and number and he’ll reach out. Which do you prefer?',
      actions: ['chamar', 'whatsapp'] },
    { keys: ['oi', 'ola', 'bom dia', 'boa tarde', 'boa noite', 'hello', 'hi', 'hey', 'e ai'],
      pt: 'Oi! 👋 Eu sou o Rawzinho, assistente da Raw English. Pode me perguntar sobre preços, horários, como funcionam as aulas… ou já agendar sua aula experimental!',
      en: 'Hi! 👋 I’m Rawzinho, Raw English’s assistant. Ask me about prices, schedules, how classes work… or book your trial class right away!',
      actions: ['agendar', 'planos'] },
    { keys: ['obrigad', 'valeu', 'thanks', 'thank you', 'show', 'top', 'great'],
      pt: 'De nada! Qualquer dúvida é só chamar. Bora destravar esse inglês? 💪',
      en: 'You’re welcome! Any questions, just ask. Ready to unlock your English? 💪',
      actions: ['agendar'] },
  ];

  const FALLBACK = {
    pt: 'Boa pergunta! Essa eu prefiro que o próprio André te responda, para não te passar nada errado. Me deixa seu nome e WhatsApp que ele te chama?',
    en: 'Good question! I’d rather have André answer that himself so I don’t tell you anything wrong. Can you leave your name and WhatsApp so he can reach out?',
    actions: ['chamar', 'whatsapp'],
  };

  const CHIPS = [
    ['Quanto custa?', 'How much is it?'],
    ['Onde são as aulas?', 'Where are classes?'],
    ['Aula experimental', 'Trial class'],
    ['Horários', 'Schedule'],
    ['Sou iniciante', 'I’m a beginner'],
  ];

  const chat = document.getElementById('chat');
  const log = document.getElementById('chat-log');
  const chipsHost = document.getElementById('chat-chips');
  const form = document.getElementById('chat-form');
  const input = document.getElementById('chat-text');
  const fab = document.querySelector('.chat-fab');
  if (!chat || !log || !form || !input) return;

  let greeted = false;
  let leadStep = null;
  let leadData = {};

  const normalize = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9$\s]/g, ' ');

  function findAnswer(question) {
    const q = ` ${normalize(question)} `;
    let best = null;
    let bestScore = 0;
    KB.forEach((entry) => {
      const score = entry.keys.reduce((acc, k) => acc + (q.includes(` ${k}`) ? k.length : 0), 0);
      if (score > bestScore) { best = entry; bestScore = score; }
    });
    return best || FALLBACK;
  }

  function addMessage(text, who) {
    const div = document.createElement('div');
    div.className = `msg ${who}`;
    text.split('\n').forEach((line, i) => {
      if (i) div.appendChild(document.createElement('br'));
      div.appendChild(document.createTextNode(line));
    });
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
    return div;
  }

  function addActions(keys) {
    if (!keys || !keys.length) return;
    const wrap = document.createElement('div');
    wrap.className = 'msg-actions';
    keys.forEach((k) => {
      const action = ACTIONS[k];
      if (!action) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = L(action.pt, action.en);
      b.addEventListener('click', action.run);
      wrap.appendChild(b);
    });
    log.appendChild(wrap);
    log.scrollTop = log.scrollHeight;
  }

  function botSay(text, actions) {
    const typing = addMessage('…', 'bot typing');
    setTimeout(() => {
      typing.remove();
      addMessage(text, 'bot');
      addActions(actions);
    }, 550);
  }

  function renderChips() {
    chipsHost.replaceChildren(...CHIPS.map(([pt, en]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = L(pt, en);
      b.addEventListener('click', () => handleUser(b.textContent));
      return b;
    }));
  }

  function goTo(selector) {
    closeChat();
    const target = document.querySelector(selector);
    if (target) target.scrollIntoView({ behavior: 'smooth' });
    if (selector === '#agendar') setTimeout(() => document.getElementById('f-nome')?.focus({ preventScroll: true }), 700);
  }

  function startLeadCapture() {
    leadStep = 'nome';
    leadData = {};
    botSay(L('Show! Qual é o seu nome?', 'Great! What’s your name?'));
    input.focus();
  }

  async function continueLeadCapture(text) {
    if (leadStep === 'nome') {
      leadData.Nome = text.slice(0, 80);
      leadStep = 'whats';
      const first = leadData.Nome.split(' ')[0];
      botSay(L(`Prazer, ${first}! Qual é o seu WhatsApp com DDD?`, `Nice to meet you, ${first}! What’s your WhatsApp number with area code?`));
      return;
    }
    const digits = text.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 13) {
      botSay(L('Hmm, não reconheci esse número. Pode mandar com DDD? Ex.: 61 99999-9999', 'Hmm, I didn’t recognize that number. Can you send it with area code? E.g. 61 99999-9999'));
      return;
    }
    leadData.WhatsApp = text.slice(0, 20);
    leadStep = null;
    try {
      await window.RawLeads.submit({ ...leadData, Interesse: 'Contato pelo mascote (chat do site)', Origem: 'Rawzinho', Idioma: window.RawLang ? window.RawLang.get() : 'pt' });
      botSay(L('Prontinho! ✅ O André vai te chamar no WhatsApp em até 24 h úteis. Se quiser adiantar, já pode reservar o horário da aula experimental:',
        'All set! ✅ André will message you on WhatsApp within 24 business hours. Want to speed it up? Book your trial class time now:'), ['agendar']);
    } catch (err) {
      botSay(L('Ops, não consegui enviar agora. Fala direto com o André pelo WhatsApp, por favor:', 'Oops, I couldn’t send that right now. Please message André directly on WhatsApp:'), ['whatsapp']);
    }
  }

  function handleUser(text) {
    const clean = text.trim();
    if (!clean) return;
    addMessage(clean, 'user');
    if (leadStep) { continueLeadCapture(clean); return; }
    const answer = findAnswer(clean);
    botSay(L(answer.pt, answer.en), answer.actions);
  }

  function openChat(source) {
    chat.hidden = false;
    document.body.classList.add('chat-open');
    try { sessionStorage.setItem(SEEN_KEY, '1'); } catch (e) { /* storage blocked */ }
    if (!greeted) {
      greeted = true;
      renderChips();
      const opener = source === 'auto'
        ? L('Oi! 👋 Eu sou o Rawzinho. A Turma de Fevereiro está com vagas abertas. Quer garantir sua aula experimental ou tirar alguma dúvida?',
          'Hi! 👋 I’m Rawzinho. The February class has open spots. Want to book your trial class or ask me anything?')
        : L('Oi! 👋 Eu sou o Rawzinho, assistente da Raw English. Pergunta o que quiser: preço, horários, como funcionam as aulas…',
          'Hi! 👋 I’m Rawzinho, Raw English’s assistant. Ask me anything: prices, schedules, how classes work…');
      botSay(opener, ['agendar', 'planos']);
    }
    if (source !== 'auto') input.focus();
  }

  function closeChat() {
    chat.hidden = true;
    document.body.classList.remove('chat-open');
  }

  document.querySelectorAll('[data-chat-open]').forEach((b) => b.addEventListener('click', () => openChat('click')));
  chat.querySelector('[data-chat-close]').addEventListener('click', closeChat);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !chat.hidden) closeChat(); });
  document.addEventListener('rawlang', () => { if (greeted) renderChips(); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    handleUser(input.value);
    input.value = '';
  });

  let alreadySeen = false;
  try { alreadySeen = sessionStorage.getItem(SEEN_KEY) === '1'; } catch (e) { /* ignore */ }
  if (!alreadySeen) {
    setTimeout(() => {
      if (!chat.hidden || document.body.classList.contains('menu-open')) return;
      if (window.innerWidth < 860) {
        const hint = fab?.querySelector('.chat-fab-hint');
        if (hint) hint.textContent = L('Oi! 👋 Quer agendar sua aula?', 'Hi! 👋 Want to book a class?');
        fab?.classList.add('peek');
        return;
      }
      openChat('auto');
    }, POPUP_DELAY_MS);
  }
})();
