/* Public Supabase settings for the pipeline page. The anon key is public by design:
   every table is locked by RLS to the accounts in public.lead_admins.
   loginEmail = the single pipeline account; its PASSWORD lives only in Supabase Auth. */
window.RAW_PIPELINE = {
  supabaseUrl: 'https://ybsbgccpyumflsmrffzg.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlic2JnY2NweXVtZmxzbXJmZnpnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU0NzExMzIsImV4cCI6MjExMTA0NzEzMn0.JcjXhUmv3LwD245tKS5vEtYZF-miWKPFiFOtdNszgW0',
  loginEmail: 'pipeline@rawenglish.com.br',
  demoWithoutLogin: true, // André's call (2026-12-17): open demo first, login later
};
