/* Raw English Tutor v2 — scripted practice (no AI, free forever). English only, never translations.
   t = what the tutor says · a = a model answer the student can repeat · k = keywords that show they understood. */
window.TUTOR_SCRIPTS = {
  scenes: {
    cafe: [
      { t: 'Hi there! What can I get for you today?', a: 'Can I have a coffee, please?', k: ['coffee', 'latte', 'cappuccino', 'tea', 'have', 'like', 'want'] },
      { t: 'Sure! What size? Small, medium or large?', a: 'Medium, please.', k: ['small', 'medium', 'large'] },
      { t: 'Would you like anything to eat with that?', a: 'Yes, a croissant, please.', k: ['yes', 'no', 'croissant', 'muffin', 'cake', 'sandwich', 'thanks'] },
      { t: 'Is that for here or to go?', a: 'To go, please.', k: ['here', 'go'] },
      { t: 'That will be eight fifty. Cash or card?', a: 'Card, please.', k: ['card', 'cash'] },
      { t: 'Here you go. Have a great day!', a: 'Thank you, you too!', k: ['thank', 'thanks', 'you too'] },
    ],
    restaurant: [
      { t: 'Good evening! Table for how many?', a: 'Table for two, please.', k: ['one', 'two', 'three', 'four', 'table'] },
      { t: 'Can I get you something to drink?', a: 'Can I have a glass of water, please?', k: ['water', 'juice', 'soda', 'wine', 'beer', 'coke'] },
      { t: 'Are you ready to order?', a: 'Yes, I\'d like the chicken, please.', k: ['like', 'have', 'chicken', 'steak', 'pasta', 'salad', 'burger', 'fish', 'yes'] },
      { t: 'How would you like your steak? Rare, medium or well done?', a: 'Medium, please.', k: ['rare', 'medium', 'well'] },
      { t: 'How is everything?', a: 'Everything is delicious, thank you.', k: ['good', 'great', 'delicious', 'fine', 'thank'] },
      { t: 'Can I get you anything else?', a: 'Just the check, please.', k: ['check', 'bill', 'no', 'dessert'] },
    ],
    airport: [
      { t: 'Good morning! Can I see your passport, please?', a: 'Sure, here you go.', k: ['here', 'sure', 'yes'] },
      { t: 'Where are you flying today?', a: 'I\'m flying to New York.', k: ['to', 'flying', 'going', 'york', 'miami', 'london', 'orlando'] },
      { t: 'How many bags are you checking?', a: 'Just one bag.', k: ['one', 'two', 'bag', 'none', 'no'] },
      { t: 'Did you pack your bags yourself?', a: 'Yes, I did.', k: ['yes', 'did', 'myself'] },
      { t: 'Would you like a window or an aisle seat?', a: 'A window seat, please.', k: ['window', 'aisle'] },
      { t: 'Here is your boarding pass. Gate twelve. Boarding starts at ten.', a: 'Thank you very much!', k: ['thank', 'thanks'] },
    ],
    hotel: [
      { t: 'Welcome! Do you have a reservation?', a: 'Yes, I have a reservation under Silva.', k: ['yes', 'reservation', 'name', 'under'] },
      { t: 'For how many nights?', a: 'For three nights.', k: ['night', 'nights', 'one', 'two', 'three', 'four', 'five'] },
      { t: 'Breakfast is from seven to ten. Do you have any questions?', a: 'What time is check-out?', k: ['what', 'time', 'check', 'wifi', 'where', 'no'] },
      { t: 'Check-out is at noon. Is there anything else?', a: 'Is there Wi-Fi in the room?', k: ['wifi', 'wi-fi', 'pool', 'gym', 'no', 'thank'] },
      { t: 'Sorry, is something wrong with your room?', a: 'The air conditioning is not working.', k: ['not', 'working', 'broken', 'air', 'noisy', 'dirty', 'problem'] },
      { t: 'I\'m so sorry. I\'ll send someone right away.', a: 'Thank you so much.', k: ['thank', 'thanks', 'great'] },
    ],
    interview: [
      { t: 'Thanks for coming in. Can you tell me a little about yourself?', a: 'Sure. I\'m a sales manager with five years of experience.', k: ['i', 'my', 'experience', 'work', 'years'] },
      { t: 'Why do you want to work with us?', a: 'I admire your company and I want to grow with the team.', k: ['want', 'because', 'company', 'grow', 'learn', 'team'] },
      { t: 'What is your biggest strength?', a: 'My biggest strength is communication.', k: ['strength', 'good', 'communication', 'organized', 'hard', 'team'] },
      { t: 'Tell me about a challenge you solved at work.', a: 'Last year I solved a big problem with a client.', k: ['problem', 'challenge', 'solved', 'client', 'team', 'last'] },
      { t: 'Where do you see yourself in five years?', a: 'In five years, I see myself leading a team.', k: ['years', 'see', 'leading', 'manager', 'grow'] },
      { t: 'Do you have any questions for me?', a: 'Yes. What does a typical day look like?', k: ['yes', 'what', 'how', 'when', 'question'] },
    ],
    meeting: [
      { t: 'Hi! Can you hear me okay?', a: 'Yes, I can hear you well.', k: ['yes', 'hear', 'can'] },
      { t: 'Great. Can you give us a quick update on your project?', a: 'Sure. The project is on track.', k: ['project', 'track', 'done', 'finished', 'working', 'update'] },
      { t: 'When do you expect to finish?', a: 'We expect to finish by Friday.', k: ['friday', 'monday', 'week', 'month', 'next', 'by'] },
      { t: 'Is anything blocking you right now?', a: 'We need more information from the client.', k: ['need', 'no', 'waiting', 'client', 'information', 'problem'] },
      { t: 'Okay. What do you need from me?', a: 'Could you send me the report today?', k: ['could', 'can', 'send', 'need', 'help'] },
      { t: 'Perfect. Let\'s talk again next week.', a: 'Sounds good. Thanks, everyone!', k: ['sounds', 'good', 'thank', 'thanks', 'great'] },
    ],
  },

  // Guided conversation when the AI is off/out of quota: question → model answer.
  talk: {
    beginner: [
      { t: 'What is your name?', a: 'My name is Ana.', k: ['name', 'my', 'i am', "i'm"] },
      { t: 'Where are you from?', a: 'I am from Brazil.', k: ['from', 'brazil', 'brasilia'] },
      { t: 'What do you do?', a: 'I am a teacher.', k: ['i am', "i'm", 'work', 'student'] },
      { t: 'Do you have any brothers or sisters?', a: 'Yes, I have one brother.', k: ['have', 'brother', 'sister', 'no', 'yes'] },
      { t: 'What food do you like?', a: 'I like pizza and rice.', k: ['like', 'love'] },
      { t: 'What time do you wake up?', a: 'I wake up at six o\'clock.', k: ['wake', 'at', 'o\'clock', 'six', 'seven'] },
      { t: 'What do you do on the weekend?', a: 'I go to the park with my family.', k: ['go', 'watch', 'play', 'sleep', 'visit'] },
      { t: 'What is your favorite color?', a: 'My favorite color is green.', k: ['favorite', 'color', 'blue', 'green', 'red', 'black'] },
      { t: 'Can you cook?', a: 'Yes, I can cook pasta.', k: ['can', "can't", 'cook', 'yes', 'no'] },
      { t: 'What did you do yesterday?', a: 'Yesterday I worked and watched TV.', k: ['yesterday', 'went', 'worked', 'watched', 'did', 'ate'] },
    ],
    intermediate: [
      { t: 'What do you usually do after work?', a: 'I usually go to the gym and then cook dinner.', k: ['usually', 'go', 'after'] },
      { t: 'Have you ever traveled abroad?', a: 'Yes, I have been to Argentina twice.', k: ['have', 'been', 'never', 'yes'] },
      { t: 'What are you going to do this weekend?', a: 'I\'m going to visit my parents.', k: ['going', 'will', 'plan'] },
      { t: 'What is the best movie you watched recently?', a: 'The best movie I watched recently was a thriller.', k: ['watched', 'movie', 'was', 'best'] },
      { t: 'If you could live anywhere, where would you live?', a: 'If I could live anywhere, I would live in Canada.', k: ['would', 'if', 'live'] },
      { t: 'Why do you want to improve your English?', a: 'I want to improve my English for my career.', k: ['because', 'want', 'need', 'career', 'work', 'travel'] },
      { t: 'Tell me about your job.', a: 'I work in marketing and I manage social media.', k: ['work', 'job', 'manage', 'responsible'] },
      { t: 'What was the last thing that made you laugh?', a: 'My friend told me a funny story yesterday.', k: ['funny', 'laugh', 'told', 'was'] },
    ],
    advanced: [
      { t: 'What\'s a skill you wish you had learned earlier?', a: 'I wish I had learned to negotiate earlier in my career.', k: ['wish', 'had', 'learned'] },
      { t: 'How has technology changed the way you work?', a: 'Technology has made my work faster, but also more demanding.', k: ['has', 'changed', 'made', 'technology'] },
      { t: 'What would you do differently if you started your career again?', a: 'If I started again, I would take more risks.', k: ['would', 'if', 'differently'] },
      { t: 'Is remote work here to stay? Why?', a: 'I think it\'s here to stay, because companies save money and people save time.', k: ['think', 'because', 'stay', 'believe'] },
      { t: 'Describe a decision you\'re proud of.', a: 'I\'m proud that I decided to move to another city for a better job.', k: ['proud', 'decided', 'decision'] },
      { t: 'What\'s overrated, in your opinion?', a: 'In my opinion, working long hours is overrated.', k: ['opinion', 'overrated', 'think'] },
    ],
  },

  // Quick-fire: answer in 8 seconds.
  quick: {
    beginner: [
      { t: 'What day is today?', a: 'Today is Monday.', k: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'today'] },
      { t: 'What color is the sky?', a: 'The sky is blue.', k: ['blue', 'gray', 'grey'] },
      { t: 'How old are you?', a: 'I am thirty years old.', k: ['years', 'old', 'i am', "i'm"] },
      { t: 'What do you drink in the morning?', a: 'I drink coffee in the morning.', k: ['drink', 'coffee', 'tea', 'water', 'juice', 'milk'] },
      { t: 'Name three animals!', a: 'Dog, cat and horse.', k: ['dog', 'cat', 'horse', 'bird', 'fish', 'cow', 'lion'] },
      { t: 'Where do you live?', a: 'I live in Brasília.', k: ['live', 'in'] },
      { t: 'What is two plus three?', a: 'Two plus three is five.', k: ['five', '5'] },
      { t: 'What is your favorite fruit?', a: 'My favorite fruit is mango.', k: ['favorite', 'apple', 'banana', 'mango', 'orange', 'grape', 'fruit'] },
    ],
    intermediate: [
      { t: 'Say something you did last weekend!', a: 'Last weekend I went to the beach.', k: ['went', 'watched', 'visited', 'played', 'had', 'was'] },
      { t: 'Give me the past of the verb "buy"!', a: 'Bought.', k: ['bought'] },
      { t: 'What will you do tomorrow?', a: 'Tomorrow I will work and study.', k: ['will', 'going'] },
      { t: 'Finish the sentence: I have never…', a: 'I have never been to Japan.', k: ['never', 'been', 'seen', 'eaten', 'tried'] },
      { t: 'What\'s the opposite of "cheap"?', a: 'Expensive.', k: ['expensive'] },
      { t: 'Use "look forward to" in a sentence!', a: 'I\'m looking forward to my vacation.', k: ['looking', 'forward'] },
    ],
    advanced: [
      { t: 'Give me a synonym for "important"!', a: 'Crucial.', k: ['crucial', 'essential', 'vital', 'significant', 'key'] },
      { t: 'Politely disagree with me: English is easy.', a: 'I see your point, but I\'d say it\'s more complex than that.', k: ['but', 'disagree', 'point', 'not sure'] },
      { t: 'Use "had I known" in a sentence!', a: 'Had I known, I would have called you.', k: ['had', 'known', 'would'] },
      { t: 'What does "break the ice" mean? Explain in English.', a: 'It means to start a conversation and make people comfortable.', k: ['start', 'conversation', 'comfortable', 'means'] },
      { t: 'Make this more formal: "Can you send it?"', a: 'Would you mind sending it, please?', k: ['would', 'could', 'mind', 'please'] },
    ],
  },
};
