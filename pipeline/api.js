/* Raw English — pipeline data client. Same teacher password as /app/admin.html (shared tab login).
   Mimics the small slice of the supabase-js query API that pipeline/admin.js uses. */
(() => {
  'use strict';

  const API = 'https://ybsbgccpyumflsmrffzg.supabase.co/functions/v1/english-tutor';
  const TOKEN_KEY = 'raw_admin_token';

  const token = {
    get: () => { try { return sessionStorage.getItem(TOKEN_KEY); } catch (e) { return null; } },
    set: (v) => { try { sessionStorage.setItem(TOKEN_KEY, v); } catch (e) { /* private mode */ } },
    del: () => { try { sessionStorage.removeItem(TOKEN_KEY); } catch (e) { /* private mode */ } },
  };

  async function call(payload) {
    try {
      const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: token.get(), ...payload }) });
      const data = await res.json();
      if (data.error === 'auth') { token.del(); window.location.reload(); }
      return data;
    } catch (e) {
      return { ok: false, error: 'network' };
    }
  }
  const op = (name, extra) => call({ action: 'admin', op: name, ...extra });
  const asError = (r) => (r.ok ? null : { message: r.error || 'erro', code: r.error === 'duplicate' ? '23505' : r.code });

  function from(table) {
    const filters = {};
    const q = {
      select: () => q,
      order: () => q,
      eq: (k, v) => { filters[k] = v; return q; },
      limit: async () => {
        const r = table === 'english_leads' ? await op('leads_list') : await op('events_list', { lead_id: filters.lead_id });
        return { data: r.ok ? r.data : null, error: asError(r) };
      },
      update: (patch) => ({ eq: async (_k, id) => ({ error: asError(await op('lead_update', { id, patch })) }) }),
      insert: async (row) => {
        const r = table === 'english_leads' ? await op('lead_insert', { row }) : await op('event_insert', { lead_id: row.lead_id, kind: row.kind, text: row.body });
        return { error: asError(r) };
      },
    };
    return q;
  }

  async function login(password) {
    const r = await call({ action: 'admin_login', password });
    if (r.ok) token.set(r.token);
    return r;
  }

  window.RawPipelineApi = {
    hasSession: () => Boolean(token.get()),
    login,
    logout: () => { token.del(); window.location.reload(); },
    client: () => ({ from }),
  };
})();
