/* Raw English Tutor v2 — content. English only: NO translations anywhere (André's rule). */
window.TUTOR_DATA = {
  topics: {
    beginner: [
      { id: 'be', icon: '🙋', name: 'I am… / You are…', goal: 'verb TO BE: I am, you are, he/she is — names, feelings, jobs' },
      { id: 'have', icon: '✋', name: 'I have…', goal: 'verb TO HAVE: family, pets, things — I have, do you have?' },
      { id: 'like', icon: '❤️', name: 'I like… / I want…', goal: 'LIKE and WANT with food, music, places' },
      { id: 'routine', icon: '⏰', name: 'My day', goal: 'daily routine verbs in present simple: wake up, work, eat, sleep' },
      { id: 'can', icon: '💪', name: 'I can…', goal: 'CAN / CAN\'T for abilities and polite requests' },
      { id: 'go', icon: '🚶', name: 'Going places', goal: 'GO + places, and "I\'m going to" for plans' },
      { id: 'food', icon: '🍕', name: 'Food & ordering', goal: 'ordering food: I\'d like…, can I have…?, how much is it?' },
      { id: 'family', icon: '👨‍👩‍👧', name: 'Family', goal: 'family words and "my mother is…", "I have two brothers"' },
      { id: 'numbers', icon: '🔢', name: 'Numbers & prices', goal: 'numbers, age, phone numbers, prices' },
      { id: 'past', icon: '⏪', name: 'Yesterday', goal: 'simple past of common verbs: went, ate, saw, had, did' },
    ],
    intermediate: [
      { id: 'past-stories', icon: '📖', name: 'Tell a story', goal: 'past simple vs past continuous while telling a real story' },
      { id: 'future', icon: '🔮', name: 'Plans & predictions', goal: 'will vs going to vs present continuous for future' },
      { id: 'experience', icon: '🌍', name: 'Have you ever…?', goal: 'present perfect for life experiences' },
      { id: 'phrasal', icon: '🧩', name: 'Phrasal verbs', goal: 'everyday phrasal verbs: get up, figure out, run out of, look forward to' },
      { id: 'opinions', icon: '💬', name: 'Giving opinions', goal: 'I think, in my opinion, I agree/disagree because…' },
      { id: 'work', icon: '💼', name: 'Work talk', goal: 'describing your job, tasks, meetings, small talk with colleagues' },
      { id: 'conditionals', icon: '🔀', name: 'If…', goal: 'first and second conditionals in real situations' },
    ],
    advanced: [
      { id: 'business', icon: '📈', name: 'Business English', goal: 'meetings, negotiation, persuading, diplomatic language' },
      { id: 'idioms', icon: '🎭', name: 'Idioms', goal: 'natural idioms and expressions in context' },
      { id: 'debate', icon: '⚖️', name: 'Debate', goal: 'argue a position, concede, counter-argue' },
      { id: 'interview', icon: '🎤', name: 'Job interview', goal: 'behavioral questions with the STAR method' },
      { id: 'nuance', icon: '🔬', name: 'Nuance & register', goal: 'formal vs informal, softening, near-synonyms' },
      { id: 'culture', icon: '🗽', name: 'American culture', goal: 'slang, small talk, cultural references' },
    ],
  },

  scenes: [
    { id: 'cafe', img: 'img/scene-cafe.webp', name: 'Coffee shop', role: 'You are a friendly barista in a busy coffee shop. The student is a customer ordering.' },
    { id: 'restaurant', img: 'img/scene-restaurant.webp', name: 'Restaurant', role: 'You are a waiter in a New York restaurant. The student is having dinner.' },
    { id: 'airport', img: 'img/scene-airport.webp', name: 'Airport check-in', role: 'You are an airline check-in agent. The student is checking in for an international flight.' },
    { id: 'hotel', img: 'img/scene-hotel.webp', name: 'Hotel', role: 'You are a hotel receptionist. The student is checking in and has a small problem with the room.' },
    { id: 'interview', img: 'img/scene-interview.webp', name: 'Job interview', role: 'You are an interviewer at an international company. The student is the candidate.' },
    { id: 'meeting', img: 'img/scene-meeting.webp', name: 'Video meeting', role: 'You are a colleague from the US office on a video call. The student must present an update and answer questions.' },
  ],

  // "Repeat after me" — short, high-frequency, natural sentences.
  phrases: {
    beginner: [
      'Hi, my name is Ana. Nice to meet you.', 'How are you today?', 'I am from Brazil.', 'I have two brothers.',
      'I like coffee with milk.', 'Can I have a glass of water, please?', 'Where is the bathroom?', 'I work in an office.',
      'I wake up at seven o\'clock.', 'How much is this?', 'I don\'t understand. Can you repeat, please?', 'See you tomorrow!',
      'I want to learn English.', 'My favorite color is blue.', 'It\'s very hot today.',
    ],
    intermediate: [
      'I\'ve been working here for three years.', 'What do you do for a living?', 'I\'m looking forward to the weekend.',
      'Could you speak a little slower, please?', 'I ran out of time yesterday.', 'If I had more time, I would travel more.',
      'I\'m not sure, but I think it\'s a good idea.', 'Have you ever been to New York?', 'Let me think about it for a second.',
      'I was cooking dinner when you called.', 'It depends on the situation.', 'I totally agree with you.',
    ],
    advanced: [
      'That\'s a fair point, but I see it a little differently.', 'Let\'s circle back to that after the meeting.',
      'I\'d rather not commit to a deadline just yet.', 'To be honest, it wasn\'t what I expected.',
      'We\'re on the same page about the budget.', 'Could you walk me through your reasoning?',
      'It\'s not my cup of tea, but I get why people love it.', 'All things considered, it went pretty well.',
      'I\'ll get back to you by the end of the day.', 'Had I known earlier, I would have acted differently.',
    ],
  },

  // Pre-recorded lines in André's own voice (ElevenLabs via Higgsfield).
  voice: {
    welcome: 'audio/welcome.mp3', talk: 'audio/mode-talk.mp3', repeat: 'audio/mode-repeat.mp3', scene: 'audio/mode-scene.mp3',
    quick: 'audio/mode-quick.mp3', book: 'audio/mode-book.mp3', great: 'audio/great.mp3', almost: 'audio/almost.mp3',
    streak: 'audio/streak.mp3', bye: 'audio/bye.mp3', perfect: 'audio/perfect.mp3',
  },
};
