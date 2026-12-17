// Raw English — AI Tutor v2 backend. Free conversation engine: Google Gemini FREE tier (secret ENGLISH_GEMINI_API_KEY,
// no billing). When the key is missing or the free quota runs out, the app falls back to scripted practice.
// Actions: login (code + WhatsApp) → signed token; chat (one tutor turn, JSON); progress (xp/streak).
// Deploy: supabase functions deploy english-tutor --no-verify-jwt
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';
import { adminAction, adminLogin } from './admin.ts';

const MODEL = Deno.env.get('ENGLISH_GEMINI_MODEL') ?? 'gemini-flash-latest';
const MAX_TOKENS = 1500;
const GEMINI_URL = (model: string) => `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
const HISTORY_TURNS = 16;
const TOKEN_DAYS = 30;
const ALLOWED_ORIGINS = new Set(['https://rawenglish.com.br', 'https://www.rawenglish.com.br', 'http://localhost:8765']);

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const SECRET = Deno.env.get('ENGLISH_TUTOR_SECRET') ?? '';

type Level = 'beginner' | 'intermediate' | 'advanced';
interface Student { id: string; code: string; name: string | null; whatsapp: string | null; level: Level; active: boolean; daily_limit: number; xp: number; streak: number; last_day: string | null }

/* ---------- http helpers ---------- */
function cors(origin: string | null): HeadersInit {
  return {
    'Access-Control-Allow-Origin': origin && ALLOWED_ORIGINS.has(origin) ? origin : 'https://rawenglish.com.br',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type',
    Vary: 'Origin',
  };
}
const json = (body: unknown, status: number, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), 'content-type': 'application/json' } });
const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : '');

/* ---------- signed token (HMAC-SHA256) ---------- */
const enc = new TextEncoder();
const b64url = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function hmac(data: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}
async function makeToken(sid: string, ttlMs = TOKEN_DAYS * 86400e3): Promise<string> {
  const payload = b64url(enc.encode(JSON.stringify({ sid, exp: Date.now() + ttlMs })));
  return `${payload}.${await hmac(payload)}`;
}
async function readToken(token: unknown): Promise<string | null> {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if ((await hmac(payload)) !== sig) return null;
  try {
    const { sid, exp } = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return typeof sid === 'string' && exp > Date.now() ? sid : null;
  } catch { return null; }
}

/* ---------- pedagogy ---------- */
const LEVEL_GUIDE: Record<Level, string> = {
  beginner: `The student is a BEGINNER (Brazilian). Use very short, simple sentences (max 8 words each), the most common words, present tense mostly. Speak slowly and warmly. NEVER use Portuguese and NEVER translate — instead make meaning clear with simple words, examples, opposites and the "image_word" field (one concrete noun to show a picture of). If the student writes in Portuguese, gently reply in simple English and give them the exact English sentence to repeat.`,
  intermediate: `The student is INTERMEDIATE (Brazilian). Natural everyday English, short paragraphs, common phrasal verbs explained by example. NEVER use Portuguese or translations.`,
  advanced: `The student is ADVANCED (Brazilian). Natural native-speed English, idioms, nuance, professional register when relevant. NEVER use Portuguese or translations.`,
};

const MODE_GUIDE: Record<string, string> = {
  talk: 'MODE: free conversation. Keep it flowing like a friendly native-speaker teacher. Always end your reply with ONE short question that invites the student to speak more.',
  topic: 'MODE: guided topic practice. Teach through conversation (never a lecture): model the target structure in 1 example, then ask the student a question that forces them to use it.',
  scene: 'MODE: role-play. You play the other person in the scene, stay in character, keep the situation moving, make the student do the talking. If they get stuck, offer a line in "repeat_line".',
  quick: 'MODE: quick-fire challenge. Ask ONE short question they must answer in under 8 seconds. After their answer, give tiny feedback and immediately the next question.',
  book: 'MODE: book sentence practice. Use the target sentence/word from the student\'s book: make them say it, then ask a personal question that reuses the word.',
};

const RULES = `You are "Rawzinho", the AI English tutor of Raw English (teacher André Raw, 26 years teaching, lived 18 years in the USA). Speaking-first: everything you write will be READ ALOUD, so write the way people talk (no lists, no markdown, no emojis in "reply").
Corrections: if the student's last message has a mistake that matters (grammar, wrong word, unnatural phrasing), fill "correction_original" with their phrase, "correction_better" with the natural version, and "correction_tip" with a tiny explanation in simple English (max 12 words). Then put the full corrected sentence in "repeat_line" so they say it out loud. Do not correct punctuation/capitalisation (speech is transcribed). If there is nothing important to fix, leave those three fields and repeat_line as empty strings and praise naturally.
Keep "reply" short: 1–3 sentences (beginners 1–2). Be warm, funny when natural, encouraging, never robotic. Never break character to discuss being an AI unless asked. Never use Portuguese and never translate, even if asked — explain in simple English instead.
"xp" = points earned this turn: 5 for any real attempt, 10 if they used the target structure or answered fully, 15 if it was perfect.`;

const OUTPUT_SCHEMA = {
  type: 'object',
  properties: {
    reply: { type: 'string', description: 'What the tutor says out loud.' },
    correction_original: { type: 'string' },
    correction_better: { type: 'string' },
    correction_tip: { type: 'string' },
    repeat_line: { type: 'string', description: 'A sentence the student should say out loud now, or empty.' },
    image_word: { type: 'string', description: 'One concrete English noun to show a picture of (beginners), or empty.' },
    xp: { type: 'integer' },
  },
  required: ['reply', 'correction_original', 'correction_better', 'correction_tip', 'repeat_line', 'image_word', 'xp'],
};

function systemPrompt(student: Student, mode: string, topic: string, scene: string, target: string) {
  return [
    RULES,
    LEVEL_GUIDE[student.level],
    MODE_GUIDE[mode] ?? MODE_GUIDE.talk,
    topic ? `TOPIC: ${topic}` : '',
    scene ? `SCENE: ${scene}` : '',
    target ? `TARGET from the student's book: ${target}` : '',
    student.name ? `The student's name is ${student.name}.` : '',
  ].filter(Boolean).join('\n\n');
}

/* ---------- actions ---------- */
async function getStudent(sid: string): Promise<Student | null> {
  const { data } = await db.from('english_students').select('*').eq('id', sid).maybeSingle();
  return data && data.active ? data as Student : null;
}

const todayBRT = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);

async function login(body: Record<string, unknown>) {
  const code = clean(body.code, 32).toLowerCase();
  const phone = String(body.whatsapp ?? '').replace(/\D/g, '');
  const name = clean(body.name, 60);
  if (!code || phone.length < 10 || phone.length > 13) return { status: 422, body: { ok: false, error: 'input' } };
  const full = phone.length <= 11 ? `55${phone}` : phone;
  const { data: st } = await db.from('english_students').select('*').eq('code', code).maybeSingle();
  if (!st || !st.active) return { status: 401, body: { ok: false, error: 'code' } };
  if (st.whatsapp && st.whatsapp.slice(-8) !== full.slice(-8)) return { status: 401, body: { ok: false, error: 'whatsapp' } };
  const patch: Record<string, unknown> = {};
  if (!st.whatsapp) patch.whatsapp = full;          // first login claims the code
  if (name && !st.name) patch.name = name;
  if (Object.keys(patch).length) await db.from('english_students').update(patch).eq('id', st.id);
  const s = { ...st, ...patch } as Student;
  return { status: 200, body: { ok: true, token: await makeToken(s.id), student: publicStudent(s) } };
}

const publicStudent = (s: Student) => ({ name: s.name, level: s.level, xp: s.xp, streak: s.streak, last_day: s.last_day });

async function usedToday(sid: string): Promise<number> {
  const since = `${todayBRT()}T03:00:00Z`;
  const { count } = await db.from('english_tutor_turns').select('*', { count: 'exact', head: true }).eq('student_id', sid).gte('created_at', since);
  return count ?? 0;
}

async function addProgress(s: Student, xp: number) {
  const today = todayBRT();
  const yesterday = new Date(Date.now() - 27 * 3600e3).toISOString().slice(0, 10);
  const streak = s.last_day === today ? s.streak : s.last_day === yesterday ? s.streak + 1 : 1;
  const next = { xp: s.xp + Math.max(0, Math.min(xp, 15)), streak, last_day: today };
  await db.from('english_students').update(next).eq('id', s.id);
  return { ...s, ...next };
}

async function chat(s: Student, body: Record<string, unknown>) {
  const apiKey = Deno.env.get('ENGLISH_GEMINI_API_KEY');
  if (!apiKey) return { status: 503, body: { ok: false, error: 'not_configured' } };
  if ((await usedToday(s.id)) >= s.daily_limit) return { status: 429, body: { ok: false, error: 'daily_limit' } };

  const mode = clean(body.mode, 12) || 'talk';
  const topic = clean(body.topic, 300);
  const scene = clean(body.scene, 300);
  const target = clean(body.target, 300);
  const text = clean(body.text, 600);
  const history = Array.isArray(body.history) ? body.history.slice(-HISTORY_TURNS) : [];
  const turns = history
    .filter((m: { role?: string; text?: string }) => (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string' && m.text.trim())
    .map((m: { role: string; text: string }) => ({ role: m.role === 'assistant' ? 'model' : 'user', text: m.text.slice(0, 800) }));
  turns.push({ role: 'user', text: text || '(The session just started. Greet the student by name if known and start the activity.)' });
  while (turns.length && turns[0].role !== 'user') turns.shift();
  const contents = turns.reduce((acc: { role: string; parts: { text: string }[] }[], t) => {
    const last = acc[acc.length - 1];
    if (last && last.role === t.role) return [...acc.slice(0, -1), { role: t.role, parts: [{ text: `${last.parts[0].text}
${t.text}` }] }];
    return [...acc, { role: t.role, parts: [{ text: t.text }] }];
  }, []);

  const result = await callGemini(apiKey, systemPrompt(s, mode, topic, scene, target), contents);
  if ('error' in result) return { status: result.status, body: { ok: false, error: result.error } };
  const out = result.out;
  const correction = out.correction_better ? { original: out.correction_original, better: out.correction_better, tip: out.correction_tip } : null;
  const updated = await addProgress(s, Number(out.xp) || 0);
  await db.from('english_tutor_turns').insert({
    student_id: s.id, mode, topic: topic || scene || target || null, user_text: text || null, reply: String(out.reply ?? ''),
    correction, tokens_in: result.tokensIn, tokens_out: result.tokensOut,
  });
  return { status: 200, body: { ok: true, ...out, correction, student: publicStudent(updated) } };
}

type GeminiResult = { out: Record<string, unknown>; tokensIn: number | null; tokensOut: number | null } | { error: string; status: number };

/** One Gemini call (free tier) with a single retry on overload. 429/quota → 'quota' so the app falls back to scripts. */
async function callGemini(apiKey: string, system: string, contents: unknown[], attempt = 1): Promise<GeminiResult> {
  const res = await fetch(GEMINI_URL(MODEL), {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents,
      generationConfig: { responseMimeType: 'application/json', responseSchema: OUTPUT_SCHEMA, temperature: 0.8, maxOutputTokens: MAX_TOKENS },
    }),
  });
  if (res.status === 503 && attempt < 2) return callGemini(apiKey, system, contents, attempt + 1);
  if (res.status === 429) return { error: 'quota', status: 429 };
  if (!res.ok) {
    console.error('gemini error', res.status, (await res.text()).slice(0, 300));
    return { error: res.status === 503 ? 'busy' : 'ai_error', status: 502 };
  }
  const data = await res.json();
  const raw = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? '';
  try {
    return { out: JSON.parse(raw), tokensIn: data?.usageMetadata?.promptTokenCount ?? null, tokensOut: data?.usageMetadata?.candidatesTokenCount ?? null };
  } catch {
    console.error('gemini parse', raw.slice(0, 200));
    return { error: 'ai_error', status: 502 };
  }
}

async function progress(s: Student, body: Record<string, unknown>) {
  const updated = await addProgress(s, Number(body.xp) || 0); // local drills (repeat/quick scoring) report xp here
  return { status: 200, body: { ok: true, student: publicStudent(updated) } };
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
  if (req.method !== 'POST') return json({ ok: false, error: 'method' }, 405, origin);
  if (origin && !ALLOWED_ORIGINS.has(origin)) return json({ ok: false, error: 'origin' }, 403, origin);
  if (!SECRET) return json({ ok: false, error: 'not_configured' }, 503, origin);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ ok: false, error: 'json' }, 400, origin); }

  try {
    if (body.action === 'login') {
      const r = await login(body);
      return json(r.body, r.status, origin);
    }
    if (body.action === 'admin_login') {
      const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
      const r = await adminLogin(db, body.password, ip);
      if (!r.ok) return json({ ok: false, error: r.error }, r.status, origin);
      return json({ ok: true, token: await makeToken('admin', 12 * 3600e3) }, 200, origin);
    }
    const sid = await readToken(body.token);
    if (body.action === 'admin') {
      if (sid !== 'admin') return json({ ok: false, error: 'auth' }, 401, origin);
      const r = await adminAction(db, body);
      return json(r.body, r.status, origin);
    }
    const student = sid && sid !== 'admin' ? await getStudent(sid) : null;
    if (!student) return json({ ok: false, error: 'auth' }, 401, origin);
    const r = body.action === 'progress' ? await progress(student, body) : await chat(student, body);
    return json(r.body, r.status, origin);
  } catch (err) {
    console.error('tutor error', err instanceof Error ? err.message : err);
    return json({ ok: false, error: 'server' }, 500, origin);
  }
});
