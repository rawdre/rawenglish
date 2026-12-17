/* Raw English Tutor v2 — voice layer: speech-to-text, text-to-speech, recorded clips, pronunciation score. */
(() => {
  'use strict';

  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let voice = null;
  let currentAudio = null;

  function pickVoice() {
    const voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
    const en = voices.filter((v) => /^en[-_]US/i.test(v.lang));
    const prefs = [/natural/i, /aria|jenny|guy|davis/i, /google us english/i, /samantha|alex/i];
    for (const p of prefs) {
      const hit = en.find((v) => p.test(v.name));
      if (hit) return hit;
    }
    return en[0] || voices.find((v) => /^en/i.test(v.lang)) || null;
  }
  if (window.speechSynthesis) {
    voice = pickVoice();
    window.speechSynthesis.onvoiceschanged = () => { voice = pickVoice(); };
  }

  function stopSpeaking() {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    if (currentAudio) { currentAudio.pause(); currentAudio = null; }
  }

  /** Speak text with the browser voice. Resolves when finished. */
  function speak(text, { rate = 1 } = {}) {
    return new Promise((resolve) => {
      if (!window.speechSynthesis || !text) { resolve(); return; }
      stopSpeaking();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      if (voice) u.voice = voice;
      u.rate = rate;
      u.onend = resolve;
      u.onerror = resolve;
      window.speechSynthesis.speak(u);
    });
  }

  /** Play a pre-recorded clip (André's voice). Falls back silently if blocked/missing. */
  function playClip(src) {
    return new Promise((resolve) => {
      if (!src) { resolve(); return; }
      stopSpeaking();
      const a = new Audio(src);
      currentAudio = a;
      a.onended = resolve;
      a.onerror = resolve;
      a.play().catch(resolve);
    });
  }

  const canListen = Boolean(Recognition);

  /** Listen once. onInterim(text) for live captions. Resolves with final text ('' if nothing). */
  function listen({ onInterim, maxMs = 15000 } = {}) {
    return new Promise((resolve, reject) => {
      if (!Recognition) { reject(new Error('no-speech-api')); return; }
      stopSpeaking();
      const rec = new Recognition();
      rec.lang = 'en-US';
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      let finalText = '';
      let interim = '';
      const timer = setTimeout(() => rec.stop(), maxMs);
      rec.onresult = (e) => {
        interim = '';
        for (let i = e.resultIndex; i < e.results.length; i += 1) {
          const t = e.results[i][0].transcript;
          if (e.results[i].isFinal) finalText += t; else interim += t;
        }
        if (onInterim) onInterim((finalText + interim).trim());
      };
      rec.onerror = (e) => {
        clearTimeout(timer);
        if (e.error === 'no-speech' || e.error === 'aborted') resolve('');
        else reject(new Error(e.error));
      };
      rec.onend = () => { clearTimeout(timer); resolve((finalText || interim).trim()); };
      listen.stop = () => rec.stop();
      rec.start();
    });
  }
  listen.stop = () => {};

  /* ---------- pronunciation score: word match vs target ---------- */
  const norm = (s) => s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean);

  function lev(a, b) {
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j += 1) dp[0][j] = j;
    for (let i = 1; i <= a.length; i += 1) {
      for (let j = 1; j <= b.length; j += 1) {
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
    }
    return dp[a.length][b.length];
  }

  /** Returns { score 0-100, words: [{ word, ok }] } comparing what was said to the target. */
  function scoreSpeech(target, said) {
    const t = norm(target);
    const s = norm(said);
    const used = new Set();
    const words = t.map((w) => {
      let best = -1;
      let bestSim = 0;
      s.forEach((x, idx) => {
        if (used.has(idx)) return;
        const sim = 1 - lev(w, x) / Math.max(w.length, x.length);
        if (sim > bestSim) { bestSim = sim; best = idx; }
      });
      const ok = bestSim >= 0.75;
      if (ok) used.add(best);
      return { word: w, ok };
    });
    const score = t.length ? Math.round((words.filter((w) => w.ok).length / t.length) * 100) : 0;
    return { score, words };
  }

  window.TutorVoice = { speak, playClip, stopSpeaking, listen, canListen, scoreSpeech };
})();
