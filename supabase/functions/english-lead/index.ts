// Raw English — public lead intake.
// POST JSON from the site (form, Rawzinho, level test) → validate → dedupe by WhatsApp →
// score → save → ping André on Telegram (+ optional e-mail copy via Resend).
// Deploy: supabase functions deploy english-lead --no-verify-jwt
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';

const ALLOWED_ORIGINS = new Set([
  'https://rawenglish.com.br',
  'https://www.rawenglish.com.br',
  'https://rawdre.github.io',
  'http://localhost:8765',
]);
const RATE_WINDOW_MIN = 10;
const RATE_MAX = 6;
const ADMIN_URL = 'https://rawenglish.com.br/pipeline/';

const INTEREST_POINTS: Record<string, number> = {
  vip: 30, empresa: 30, pro: 25, avaliacao: 25, vaga: 25, essencial: 15, teste: 15, mascote: 10, geral: 10,
};

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
});

type Incoming = Record<string, unknown>;

function cors(origin: string | null): HeadersInit {
  const allow = origin && ALLOWED_ORIGINS.has(origin) ? origin : 'https://rawenglish.com.br';
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type',
    'Vary': 'Origin',
  };
}

function json(body: unknown, status: number, origin: string | null): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(origin), 'content-type': 'application/json' } });
}

const str = (v: unknown, max: number): string | null => {
  if (typeof v !== 'string') return null;
  const s = v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
  return s ? s.slice(0, max) : null;
};

function normalizePhone(raw: unknown): string | null {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  if (digits.length >= 12 && digits.length <= 13) return digits;
  return null;
}

function interestKey(raw: string | null): string {
  const s = (raw ?? '').toLowerCase();
  if (s.includes('vip')) return 'vip';
  if (s.includes('empresa') || s.includes('corporat')) return 'empresa';
  if (s.includes('pro')) return 'pro';
  if (s.includes('essencial')) return 'essencial';
  if (s.includes('experimental') || s.includes('avalia')) return 'avaliacao';
  if (s.includes('teste')) return 'teste';
  if (s.includes('mascote')) return 'mascote';
  return 'geral';
}

function scoreLead(l: { interest: string; email: string | null; goal: string | null; best_time: string | null; test_score: number | null; touches: number }) {
  let score = INTEREST_POINTS[l.interest] ?? 10;
  if (l.email) score += 5;
  if (l.goal) score += 10;
  if (l.best_time) score += 5;
  if (l.test_score !== null) score += 10;
  if (l.touches > 1) score += 15 * Math.min(l.touches - 1, 2);
  const temperature = score >= 40 ? 'quente' : score >= 20 ? 'morno' : 'frio';
  return { score, temperature };
}

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function rateLimited(ip: string): Promise<boolean> {
  const ipHash = await sha256(`raw-lead:${ip}`);
  const since = new Date(Date.now() - RATE_WINDOW_MIN * 60_000).toISOString();
  const { count, error } = await db.from('english_lead_rate').select('*', { count: 'exact', head: true })
    .eq('ip_hash', ipHash).gte('created_at', since);
  if (error) { console.error('rate check failed', error.message); return false; }
  if ((count ?? 0) >= RATE_MAX) return true;
  await db.from('english_lead_rate').insert({ ip_hash: ipHash });
  return false;
}

function waGreeting(name: string, phone: string, lang: string): string {
  const first = name.split(' ')[0];
  const text = lang === 'en'
    ? `Hi ${first}! This is André from Raw English 👋 I got your message on the website. When is a good time for a quick chat?`
    : `Oi ${first}! Aqui é o André, da Raw English 👋 Recebi seu contato pelo site. Qual o melhor horário pra gente conversar rapidinho?`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!));

async function notifyTelegram(lead: Record<string, unknown>, isReturn: boolean) {
  const token = Deno.env.get('ENGLISH_TELEGRAM_BOT_TOKEN');
  const chatId = Deno.env.get('ENGLISH_TELEGRAM_CHAT_ID');
  if (!token || !chatId) return;
  const temp = { quente: '🔥', morno: '🌤', frio: '🧊' }[String(lead.temperature)] ?? '';
  const lines = [
    `${isReturn ? '🔁 <b>Lead voltou</b>' : '🆕 <b>Novo lead</b>'} ${temp} ${esc(String(lead.temperature))} (${lead.score} pts)`,
    `<b>${esc(String(lead.name))}</b> · +${lead.whatsapp}`,
    lead.interest ? `Quer: ${esc(String(lead.interest))}` : '',
    lead.level ? `Nível: ${esc(String(lead.level))}${lead.test_score !== null ? ` (teste ${lead.test_score}/15)` : ''}` : '',
    lead.best_time ? `Horário: ${esc(String(lead.best_time))}` : '',
    lead.goal ? `Objetivo: ${esc(String(lead.goal))}` : '',
    `Origem: ${esc(String(lead.source))}`,
  ].filter(Boolean);
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: lines.join('\n'),
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: [[
        { text: '💬 Chamar no WhatsApp', url: waGreeting(String(lead.name), String(lead.whatsapp), String(lead.lang)) },
        { text: '📋 Pipeline', url: ADMIN_URL },
      ]] },
    }),
  });
  if (!res.ok) console.error('telegram failed', res.status, await res.text());
}

async function notifyEmail(lead: Record<string, unknown>, isReturn: boolean) {
  const key = Deno.env.get('ENGLISH_RESEND_API_KEY');
  const to = Deno.env.get('ENGLISH_LEAD_EMAIL_TO');
  if (!key || !to) return;
  const rows = ['name', 'whatsapp', 'email', 'interest', 'level', 'test_score', 'best_time', 'goal', 'source', 'temperature', 'score']
    .filter((k) => lead[k] !== null && lead[k] !== undefined && lead[k] !== '')
    .map((k) => `<tr><td style="color:#666;padding:2px 12px 2px 0">${k}</td><td>${esc(String(lead[k]))}</td></tr>`).join('');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: Deno.env.get('ENGLISH_LEAD_EMAIL_FROM') ?? 'Raw English <onboarding@resend.dev>',
      to: [to],
      subject: `${isReturn ? '🔁 Lead voltou' : '🔥 Novo lead'} — ${lead.name} (${lead.interest ?? 'contato'})`,
      html: `<table>${rows}</table><p><a href="${ADMIN_URL}">Abrir pipeline</a></p>`,
    }),
  });
  if (!res.ok) console.error('resend failed', res.status, await res.text());
}

function parseLead(body: Incoming) {
  const name = str(body.name ?? body.Nome, 80);
  const whatsapp = normalizePhone(body.whatsapp ?? body.WhatsApp ?? body['Telefone/WhatsApp']);
  if (!name || name.length < 2) return { error: 'name' } as const;
  if (!whatsapp) return { error: 'whatsapp' } as const;
  const emailRaw = str(body.email ?? body.Email, 120);
  const email = emailRaw && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw) ? emailRaw.toLowerCase() : null;
  const interestText = str(body.interest ?? body.Interesse, 120);
  const scoreRaw = Number(body.test_score ?? NaN);
  const utm = typeof body.utm === 'object' && body.utm !== null ? body.utm as Record<string, unknown> : {};
  const cleanUtm = Object.fromEntries(Object.entries(utm).slice(0, 8).map(([k, v]) => [k.slice(0, 30), String(v).slice(0, 120)]));
  return {
    lead: {
      name,
      whatsapp,
      email,
      source: str(body.source ?? body.Origem, 40) ?? 'site',
      interest: interestText,
      interestKey: interestKey(interestText),
      level: str(body.level ?? body.Nivel, 60),
      test_score: Number.isInteger(scoreRaw) && scoreRaw >= 0 && scoreRaw <= 15 ? scoreRaw : null,
      best_time: str(body.best_time ?? body.Periodo, 60),
      goal: str(body.goal ?? body.Objetivo, 300),
      lang: body.lang === 'en' || body.Idioma === 'en' ? 'en' : 'pt',
      page: str(body.page ?? body.Pagina, 300),
      utm: cleanUtm,
    },
  } as const;
}

async function saveLead(input: NonNullable<ReturnType<typeof parseLead>['lead']>) {
  const { interestKey: iKey, ...fields } = input;
  const { data: existing, error: findErr } = await db.from('english_leads').select('*')
    .eq('whatsapp', fields.whatsapp).not('stage', 'in', '(matriculado,perdido)').maybeSingle();
  if (findErr) throw findErr;

  if (existing) {
    const merged = {
      email: existing.email ?? fields.email,
      interest: fields.interest ?? existing.interest,
      level: fields.level ?? existing.level,
      test_score: fields.test_score ?? existing.test_score,
      best_time: fields.best_time ?? existing.best_time,
      goal: fields.goal ?? existing.goal,
      touches: existing.touches + 1,
    };
    const scored = scoreLead({ ...merged, interest: interestKey(merged.interest) });
    const { data, error } = await db.from('english_leads').update({ ...merged, ...scored }).eq('id', existing.id).select().single();
    if (error) throw error;
    await db.from('english_lead_events').insert({ lead_id: existing.id, kind: 'retorno', body: `Voltou via ${fields.source}`, meta: fields });
    return { lead: data, isReturn: true };
  }

  const scored = scoreLead({ ...fields, interest: iKey, touches: 1 });
  const { data, error } = await db.from('english_leads').insert({ ...fields, ...scored }).select().single();
  if (error) throw error;
  await db.from('english_lead_events').insert({ lead_id: data.id, kind: 'entrada', body: `Entrou via ${fields.source}`, meta: fields });
  return { lead: data, isReturn: false };
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
  if (req.method !== 'POST') return json({ ok: false, error: 'method' }, 405, origin);
  if (origin && !ALLOWED_ORIGINS.has(origin)) return json({ ok: false, error: 'origin' }, 403, origin);

  let body: Incoming;
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, error: 'json' }, 400, origin);
  }
  if (body._gotcha) return json({ ok: true }, 200, origin); // honeypot: pretend success

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  if (await rateLimited(ip)) return json({ ok: false, error: 'rate' }, 429, origin);

  const parsed = parseLead(body);
  if ('error' in parsed) return json({ ok: false, error: parsed.error }, 422, origin);

  try {
    const { lead, isReturn } = await saveLead(parsed.lead);
    await Promise.allSettled([notifyTelegram(lead, isReturn), notifyEmail(lead, isReturn)]);
    return json({ ok: true, id: lead.id }, 200, origin);
  } catch (err) {
    console.error('save failed', err);
    return json({ ok: false, error: 'save' }, 500, origin);
  }
});
