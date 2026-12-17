/* RAW English — "Rawzinho" sales assistant (rule-based, no API key needed) */
(() => {
  'use strict';

  const POPUP_DELAY_MS = 5000;
  const SEEN_KEY = 'raw_chat_seen';

  /* Actions rendered as buttons under an answer */
  const ACTIONS = {
    agendar: { label: '📅 Agendar aula experimental', run: () => goTo('#agendar') },
    avaliacao: { label: '📝 Avaliação gratuita', run: () => goTo('#avaliacao') },
    planos: { label: '💳 Ver os planos', run: () => goTo('#planos') },
    chamar: { label: '📞 Quero que o André me chame', run: () => startLeadCapture() },
    whatsapp: { label: '💬 Falar no WhatsApp', run: () => window.open(window.RawLeads.waLink('geral'), '_blank', 'noopener') },
    empresa: { label: '🏢 Proposta para empresas', run: () => { window.location.href = 'proposta.html'; } },
  };

  /* Knowledge base: keywords are matched accent-insensitive */
  const KB = [
    { id: 'preco', keys: ['preco', 'valor', 'quanto', 'custa', 'custo', 'cobra', 'mensalidade', 'caro', 'barato', 'investimento', 'plano', 'planos', 'price', 'how much', 'r$'],
      text: 'Temos 3 planos, todos com o Tutor de IA 24/7:\n• Essencial: R$97/mês (você treina com a IA)\n• Pro (turma de até 4 alunos, 2 aulas ao vivo/semana): R$497/mês por aluno\n• VIP (aulas particulares 1-on-1 + TOEFL): R$800/mês\nO melhor jeito de começar é a aula experimental 😉',
      actions: ['agendar', 'planos'] },
    { id: 'experimental', keys: ['experimental', 'aula teste', 'aula gratis', 'experimentar', 'testar', '100', 'cem'],
      text: 'A aula experimental é uma aula individual de 45 min com o André, no seu nível e sobre o seu objetivo. Custa R$100. Se você fechar a matrícula, os R$100 voltam inteiros como desconto na primeira mensalidade. Ou seja, sai de graça para quem fica! 🎯',
      actions: ['agendar', 'chamar'] },
    { id: 'local', keys: ['onde', 'local', 'endereco', 'presencial', 'online', 'distancia', 'brasilia', 'cidade', 'sobradinho', 'zoom', 'meet', 'acontece', 'escola', 'sala', 'where'],
      text: 'As aulas são 100% online e ao vivo, por vídeo. Você faz de casa, do trabalho ou de onde estiver. O André é de Brasília-DF; para empresas no DF, dá para conversar sobre aulas presenciais.',
      actions: ['agendar'] },
    { id: 'horario', keys: ['horario', 'hora', 'dia', 'dias', 'noite', 'manha', 'tarde', 'sabado', 'quando sao', 'agenda'],
      text: 'Os horários das turmas são combinados com o grupo, normalmente à noite ou no horário de almoço. No VIP, o horário é você quem escolhe. Me diz seu melhor horário no formulário que o André encaixa você na agenda.',
      actions: ['agendar', 'chamar'] },
    { id: 'inicio', keys: ['comeca', 'inicio', 'fevereiro', 'turma', 'vaga', 'vagas', 'matricula'],
      text: 'A Turma de Fevereiro 2027 começa na primeira semana de fevereiro. As matrículas são em janeiro, por ordem de chegada, e cada turma fecha com 4 alunos do mesmo nível. Quer garantir a sua?',
      actions: ['agendar', 'chamar'] },
    { id: 'contrato', keys: ['contrato', 'fidelidade', 'meses', 'cancelar', 'cancelamento', 'multa', 'anual'],
      text: 'A matrícula é um plano de 12 meses com mensalidade. Os detalhes do contrato o André explica pessoalmente antes de você assinar, sem letra miúda.',
      actions: ['chamar'] },
    { id: 'pagamento', keys: ['pagamento', 'pagar', 'pago', 'paga', 'pix', 'cartao', 'boleto', 'parcel', 'forma de pag'],
      text: 'O pagamento é via PIX. A aula experimental só é paga depois que o André confirma o seu horário.',
      actions: ['agendar'] },
    { id: 'iniciante', keys: ['iniciante', 'zero', 'nunca estudei', 'nao sei nada', 'basico', 'comecar do zero'],
      text: 'Serve, sim! Muita gente começa do zero. A avaliação define o seu nível, e o Tutor de IA tem um modo iniciante que explica tudo em português. Ninguém fica perdido.',
      actions: ['avaliacao', 'agendar'] },
    { id: 'nivel', keys: ['nivel', 'avaliacao', 'teste de nivel', 'meu nivel', 'prova'],
      text: 'A avaliação é gratuita: um teste online de 10 minutos e depois uma conversa curta com o André para ouvir como você fala. Você sai com o seu nível (A1 a C2) e um plano.',
      actions: ['avaliacao', 'agendar'] },
    { id: 'ia', keys: ['ia', 'tutor', 'inteligencia', 'app', 'aplicativo', 'robo', 'chatgpt'],
      text: 'O Tutor de IA é um app que você instala no celular. Ele conversa com você em inglês 24 h por dia, corrige seus erros, traduz quando você trava e treina os temas da aula do André. É o "treino" entre as aulas.',
      actions: ['agendar'] },
    { id: 'professor', keys: ['professor', 'andre', 'quem', 'experiencia', 'nativo', 'eua', 'estados unidos'],
      text: 'O André dá aula desde 2000 (começou aos 18 anos, na Wizard), viveu 18 anos nos Estados Unidos e nunca ficou sem alunos. Brasileiro, então sabe exatamente onde quem fala português trava.',
      actions: ['agendar'] },
    { id: 'empresa', keys: ['empresa', 'equipe', 'corporativo', 'funcionarios', 'colaboradores', 'rh', 'cnpj', 'nota fiscal'],
      text: 'Para empresas, montamos turmas por nível, com aulas ao vivo, Tutor de IA para cada colaborador e relatório mensal para o RH. Dá uma olhada na proposta ou fala direto com o André.',
      actions: ['empresa', 'chamar'] },
    { id: 'objetivo', keys: ['toefl', 'ielts', 'intercambio', 'viagem', 'viajar', 'entrevista', 'emprego', 'trabalho', 'reuniao', 'negocios'],
      text: 'Perfeito, as aulas são montadas em cima do seu objetivo: viagem, entrevista, reuniões, intercâmbio. O preparatório TOEFL faz parte do VIP. Na aula experimental o André já trabalha o seu caso.',
      actions: ['agendar', 'planos'] },
    { id: 'duracao', keys: ['duracao', 'quanto tempo', 'minutos', 'tempo de aula', 'por semana', 'frequencia'],
      text: 'São 2 aulas ao vivo por semana, de 45 min a 1 h cada, e a prática diária com o Tutor de IA no seu ritmo.',
      actions: ['agendar'] },
    { id: 'fluencia', keys: ['fluente', 'fluencia', 'rapido', 'resultado', 'garantia', 'aprender rapido'],
      text: 'Depende do seu nível e de quanto você pratica. O que acelera é falar toda semana com correção e treinar todo dia com a IA. Na avaliação o André te dá uma estimativa realista para o seu caso.',
      actions: ['avaliacao', 'agendar'] },
    { id: 'desconto', keys: ['desconto', 'promocao', 'cupom', 'oferta'],
      text: 'A condição de agora: os R$100 da aula experimental voltam inteiros como desconto na primeira mensalidade se você fechar a matrícula. Para outras condições, fala com o André.',
      actions: ['agendar', 'chamar'] },
    { id: 'material', keys: ['material', 'livro', 'apostila'],
      text: 'Usamos o material próprio da Raw English, criado pelo André, junto com o Tutor de IA.',
      actions: ['agendar'] },
    { id: 'humano', keys: ['humano', 'pessoa', 'atendente', 'whatsapp', 'zap', 'ligar', 'telefone', 'contato', 'falar com'],
      text: 'Claro! Você pode falar com o André no WhatsApp, ou me deixar seu nome e número que ele te chama. O que prefere?',
      actions: ['chamar', 'whatsapp'] },
    { id: 'oi', keys: ['oi', 'ola', 'bom dia', 'boa tarde', 'boa noite', 'hello', 'hi', 'e ai'],
      text: 'Oi! 👋 Eu sou o Rawzinho, assistente da Raw English. Pode me perguntar sobre preços, horários, como funcionam as aulas… ou já agendar sua aula experimental!',
      actions: ['agendar', 'planos'] },
    { id: 'obrigado', keys: ['obrigad', 'valeu', 'thanks', 'thank you', 'show', 'top'],
      text: 'De nada! Qualquer dúvida é só chamar. Bora destravar esse inglês? 💪',
      actions: ['agendar'] },
  ];

  const FALLBACK = {
    text: 'Boa pergunta! Essa eu prefiro que o próprio André te responda, para não te passar nada errado. Me deixa seu nome e WhatsApp que ele te chama?',
    actions: ['chamar', 'whatsapp'],
  };

  const CHIPS = ['Quanto custa?', 'Onde são as aulas?', 'Aula experimental', 'Horários', 'Sou iniciante'];

  const chat = document.getElementById('chat');
  const log = document.getElementById('chat-log');
  const chipsHost = document.getElementById('chat-chips');
  const form = document.getElementById('chat-form');
  const input = document.getElementById('chat-text');
  const fab = document.querySelector('.chat-fab');
  if (!chat || !log || !form || !input) return;

  let greeted = false;
  let leadStep = null; // null | 'nome' | 'whats'
  let leadData = {};

  function normalize(s) {
    return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s]/g, ' ');
  }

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
      b.textContent = action.label;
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
    chipsHost.replaceChildren(...CHIPS.map((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = c;
      b.addEventListener('click', () => handleUser(c));
      return b;
    }));
  }

  function goTo(hash) {
    closeChat();
    const target = document.querySelector(hash);
    if (target) target.scrollIntoView({ behavior: 'smooth' });
    if (hash === '#agendar') setTimeout(() => document.getElementById('f-nome')?.focus({ preventScroll: true }), 700);
  }

  function startLeadCapture() {
    leadStep = 'nome';
    leadData = {};
    botSay('Show! Qual é o seu nome?');
    input.focus();
  }

  async function continueLeadCapture(text) {
    if (leadStep === 'nome') {
      leadData.Nome = text.slice(0, 80);
      leadStep = 'whats';
      botSay(`Prazer, ${leadData.Nome.split(' ')[0]}! Qual é o seu WhatsApp com DDD?`);
      return;
    }
    const digits = text.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 13) {
      botSay('Hmm, não reconheci esse número. Pode mandar com DDD? Ex.: 61 99999-9999');
      return;
    }
    leadData.WhatsApp = text.slice(0, 20);
    leadStep = null;
    try {
      await window.RawLeads.submit({ ...leadData, Interesse: 'Contato pelo mascote (chat do site)', Origem: 'Rawzinho' });
      botSay('Prontinho! ✅ O André vai te chamar no WhatsApp em até 24 h úteis. Se quiser adiantar, já pode reservar o horário da aula experimental:', ['agendar']);
    } catch (err) {
      botSay('Ops, não consegui enviar agora. Fala direto com o André pelo WhatsApp, por favor:', ['whatsapp']);
    }
  }

  function handleUser(text) {
    const clean = text.trim();
    if (!clean) return;
    addMessage(clean, 'user');
    if (leadStep) { continueLeadCapture(clean); return; }
    const answer = findAnswer(clean);
    botSay(answer.text, answer.actions);
  }

  function openChat(source) {
    chat.hidden = false;
    document.body.classList.add('chat-open');
    try { sessionStorage.setItem(SEEN_KEY, '1'); } catch (e) { /* storage blocked: ignore */ }
    if (!greeted) {
      greeted = true;
      renderChips();
      const opener = source === 'auto'
        ? 'Oi! 👋 Eu sou o Rawzinho. A Turma de Fevereiro está com vagas abertas. Quer garantir sua aula experimental ou tirar alguma dúvida?'
        : 'Oi! 👋 Eu sou o Rawzinho, assistente da Raw English. Pergunta o que quiser: preço, horários, como funcionam as aulas…';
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
        if (hint) hint.textContent = 'Oi! 👋 Quer agendar sua aula?';
        fab?.classList.add('peek');
        return;
      }
      openChat('auto');
    }, POPUP_DELAY_MS);
  }
})();
