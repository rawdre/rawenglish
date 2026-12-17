// Raw English — daily pipeline digest to André's Telegram (called by pg_cron, 08:30 BRT).
// Deploy: supabase functions deploy english-lead-digest --no-verify-jwt   (protected by CRON_SECRET header)
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';

const GOAL_ENROLLED = 4;
const STALE_HOURS = 12;
const ADMIN_URL = 'https://rawenglish.com.br/pipeline/';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
});

const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!));
const todayBRT = () => new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);

Deno.serve(async (req) => {
  const secret = Deno.env.get('ENGLISH_CRON_SECRET');
  if (!secret || req.headers.get('x-cron-secret') !== secret) return new Response('forbidden', { status: 403 });

  const staleBefore = new Date(Date.now() - STALE_HOURS * 3600_000).toISOString();
  const [stale, due, funnel] = await Promise.all([
    db.from('english_leads').select('name, whatsapp, temperature, created_at').eq('stage', 'novo').lte('created_at', staleBefore).order('score', { ascending: false }).limit(10),
    db.from('english_leads').select('name, whatsapp, stage, next_followup').lte('next_followup', todayBRT()).not('stage', 'in', '(matriculado,perdido)').order('next_followup').limit(10),
    db.from('english_lead_funnel').select('*'),
  ]);
  if (stale.error || due.error || funnel.error) {
    console.error('digest query failed', stale.error ?? due.error ?? funnel.error);
    return new Response('error', { status: 500 });
  }

  const count = (stage: string) => funnel.data?.find((r) => r.stage === stage)?.total ?? 0;
  const enrolled = count('matriculado');
  const lines = [
    '☀️ <b>Raw English — pipeline de hoje</b>',
    `🎯 Matrículas: <b>${enrolled}/${GOAL_ENROLLED}</b> · Novos ${count('novo')} · Em contato ${count('contato')} · Agendadas ${count('agendada')} · Aula paga ${count('aula_paga')}`,
  ];
  if (stale.data?.length) {
    lines.push('', `⏰ <b>Sem resposta há +${STALE_HOURS}h</b>`);
    stale.data.forEach((l) => lines.push(`• ${esc(l.name)} (${l.temperature}) — wa.me/${l.whatsapp}`));
  }
  if (due.data?.length) {
    lines.push('', '📌 <b>Follow-ups para hoje</b>');
    due.data.forEach((l) => lines.push(`• ${esc(l.name)} [${l.stage}] — ${l.next_followup}`));
  }
  if (!stale.data?.length && !due.data?.length) lines.push('', '✅ Nada atrasado. Bora prospectar!');

  const token = Deno.env.get('ENGLISH_TELEGRAM_BOT_TOKEN');
  const chatId = Deno.env.get('ENGLISH_TELEGRAM_CHAT_ID');
  if (!token || !chatId) return new Response('telegram not configured', { status: 500 });
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId, text: lines.join('\n'), parse_mode: 'HTML', disable_web_page_preview: true,
      reply_markup: { inline_keyboard: [[{ text: '📋 Abrir pipeline', url: ADMIN_URL }]] },
    }),
  });
  if (!res.ok) {
    console.error('telegram failed', res.status, await res.text());
    return new Response('telegram error', { status: 502 });
  }
  return new Response('ok');
});
