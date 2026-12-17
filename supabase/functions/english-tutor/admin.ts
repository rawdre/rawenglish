// Raw English — tutor admin actions (André). Password lives ONLY in the secret ENGLISH_ADMIN_PASSWORD.
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2.45.4';

const LEVELS = new Set(['beginner', 'intermediate', 'advanced']);
const LEAD_FIELDS = new Set(['stage', 'next_followup', 'value_month', 'lost_reason', 'temperature']);
const EVENT_KINDS = new Set(['nota', 'whatsapp', 'ligacao']);
const MAX_FAILS = 8;
const LOCK_MIN = 15;

type Result = { status: number; body: Record<string, unknown> };

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Constant-time compare of two strings via their hashes. */
async function safeEqual(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([sha256(a), sha256(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i += 1) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}

export async function adminLogin(db: SupabaseClient, password: unknown, ip: string): Promise<{ ok: boolean; status: number; error?: string }> {
  const expected = Deno.env.get('ENGLISH_ADMIN_PASSWORD');
  if (!expected) return { ok: false, status: 503, error: 'not_configured' };
  const ipHash = await sha256(`raw-admin:${ip}`);
  const since = new Date(Date.now() - LOCK_MIN * 60_000).toISOString();
  const { count } = await db.from('english_admin_fails').select('*', { count: 'exact', head: true }).eq('ip_hash', ipHash).gte('created_at', since);
  if ((count ?? 0) >= MAX_FAILS) return { ok: false, status: 429, error: 'locked' };
  if (typeof password === 'string' && await safeEqual(password, expected)) return { ok: true, status: 200 };
  await db.from('english_admin_fails').insert({ ip_hash: ipHash });
  await new Promise((r) => setTimeout(r, 1200));
  return { ok: false, status: 401, error: 'password' };
}

function cleanCode(v: unknown): string {
  return String(v ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32);
}

async function uniqueCode(db: SupabaseClient, base: string): Promise<string> {
  const root = (base || 'aluno').slice(0, 24);
  for (let i = 0; i < 20; i += 1) {
    const code = `${root}-${Math.floor(100 + Math.random() * 900)}`;
    const { data } = await db.from('english_students').select('id').eq('code', code).maybeSingle();
    if (!data) return code;
  }
  return `${root}-${crypto.randomUUID().slice(0, 6)}`;
}

export async function adminAction(db: SupabaseClient, body: Record<string, unknown>): Promise<Result> {
  switch (body.op) {
    case 'list': {
      const { data: students, error } = await db.from('english_students')
        .select('id, created_at, code, name, whatsapp, level, active, xp, streak, last_day, notes').order('created_at', { ascending: false });
      if (error) return { status: 500, body: { ok: false, error: 'db' } };
      const weekAgo = new Date(Date.now() - 7 * 86400e3).toISOString();
      const { data: turns } = await db.from('english_tutor_turns').select('student_id, created_at').gte('created_at', weekAgo).limit(5000);
      const week = new Map<string, number>();
      (turns ?? []).forEach((t) => week.set(t.student_id, (week.get(t.student_id) ?? 0) + 1));
      return { status: 200, body: { ok: true, students: (students ?? []).map((s) => ({ ...s, turns_week: week.get(s.id) ?? 0 })) } };
    }
    case 'create': {
      const name = String(body.name ?? '').trim().slice(0, 60);
      const level = String(body.level ?? 'beginner');
      if (name.length < 2 || !LEVELS.has(level)) return { status: 422, body: { ok: false, error: 'input' } };
      const wanted = cleanCode(body.code);
      let code = wanted;
      if (code) {
        const { data } = await db.from('english_students').select('id').eq('code', code).maybeSingle();
        if (data) return { status: 409, body: { ok: false, error: 'code_taken' } };
      } else {
        code = await uniqueCode(db, cleanCode(name.split(' ')[0]));
      }
      if (code.length < 4) return { status: 422, body: { ok: false, error: 'code' } };
      const digits = String(body.whatsapp ?? '').replace(/\D/g, '');
      const whatsapp = digits ? (digits.length <= 11 ? `55${digits}` : digits) : null;
      if (whatsapp && !/^[0-9]{12,13}$/.test(whatsapp)) return { status: 422, body: { ok: false, error: 'whatsapp' } };
      const { data, error } = await db.from('english_students')
        .insert({ code, name, level, whatsapp, notes: String(body.notes ?? '').slice(0, 300) || null }).select().single();
      if (error) return { status: 500, body: { ok: false, error: 'db' } };
      return { status: 200, body: { ok: true, student: data } };
    }
    case 'update': {
      const id = String(body.id ?? '');
      const patch: Record<string, unknown> = {};
      if (typeof body.level === 'string' && LEVELS.has(body.level)) patch.level = body.level;
      if (typeof body.active === 'boolean') patch.active = body.active;
      if (body.reset_whatsapp === true) patch.whatsapp = null;
      if (typeof body.name === 'string' && body.name.trim().length >= 2) patch.name = body.name.trim().slice(0, 60);
      if (typeof body.notes === 'string') patch.notes = body.notes.slice(0, 300);
      if (!id || !Object.keys(patch).length) return { status: 422, body: { ok: false, error: 'input' } };
      const { error } = await db.from('english_students').update(patch).eq('id', id);
      return error ? { status: 500, body: { ok: false, error: 'db' } } : { status: 200, body: { ok: true } };
    }
    case 'turns': {
      const { data } = await db.from('english_tutor_turns').select('created_at, mode, topic, user_text, reply, correction')
        .eq('student_id', String(body.id ?? '')).order('created_at', { ascending: false }).limit(40);
      return { status: 200, body: { ok: true, turns: data ?? [] } };
    }
    /* ----- lead pipeline (same admin password) ----- */
    case 'leads_list': {
      const { data, error } = await db.from('english_leads').select('*').order('created_at', { ascending: false }).limit(500);
      return error ? { status: 500, body: { ok: false, error: 'db' } } : { status: 200, body: { ok: true, data } };
    }
    case 'lead_update': {
      const patch = Object.fromEntries(Object.entries((body.patch ?? {}) as Record<string, unknown>).filter(([k]) => LEAD_FIELDS.has(k)));
      if (!body.id || !Object.keys(patch).length) return { status: 422, body: { ok: false, error: 'input' } };
      const { error } = await db.from('english_leads').update(patch).eq('id', String(body.id));
      return error ? { status: 500, body: { ok: false, error: error.message } } : { status: 200, body: { ok: true } };
    }
    case 'lead_insert': {
      const row = (body.row ?? {}) as Record<string, unknown>;
      const digits = String(row.whatsapp ?? '').replace(/\D/g, '');
      const whatsapp = digits.length <= 11 ? `55${digits}` : digits;
      const name = String(row.name ?? '').trim().slice(0, 80);
      if (name.length < 2 || !/^[0-9]{12,13}$/.test(whatsapp)) return { status: 422, body: { ok: false, error: 'input' } };
      const { error } = await db.from('english_leads').insert({
        name, whatsapp, source: String(row.source ?? 'manual').slice(0, 40), interest: row.interest ? String(row.interest).slice(0, 120) : null,
      });
      if (error) return { status: error.code === '23505' ? 409 : 500, body: { ok: false, error: error.code === '23505' ? 'duplicate' : 'db', code: error.code } };
      return { status: 200, body: { ok: true } };
    }
    case 'events_list': {
      const { data } = await db.from('english_lead_events').select('*').eq('lead_id', String(body.lead_id ?? '')).order('created_at', { ascending: false }).limit(50);
      return { status: 200, body: { ok: true, data: data ?? [] } };
    }
    case 'event_insert': {
      const kind = String(body.kind ?? '');
      if (!EVENT_KINDS.has(kind) || !body.lead_id) return { status: 422, body: { ok: false, error: 'input' } };
      const { error } = await db.from('english_lead_events').insert({ lead_id: String(body.lead_id), kind, body: String(body.text ?? '').slice(0, 2000) });
      return error ? { status: 500, body: { ok: false, error: 'db' } } : { status: 200, body: { ok: true } };
    }
    default:
      return { status: 400, body: { ok: false, error: 'op' } };
  }
}
