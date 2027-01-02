import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': 'https://user-dusttle.github.io',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Max-Age': '86400',
  'Vary': 'Origin'
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const positive = (v: unknown, max = 10_000_000) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
function sanitizeAttachments(raw: any) {
  const out: any = {
    signalUnits: positive(raw?.signalUnits), currency: positive(raw?.currency), cr: positive(raw?.cr), cc: positive(raw?.cc), newYearEmblems: positive(raw?.newYearEmblems), eventTokens: positive(raw?.eventTokens),
    vouchers: {}, cores: {}, characters: [], items: []
  };
  for (const k of ['sr','ssr','limited','limitedCore']) out.vouchers[k] = positive(raw?.vouchers?.[k], 999);
  const ids = new Set(['prism','bulwark','singularity','illusion','phantom','fractal','comet','paradox','traveller','judge','mechanist','aleph','samurai','nian','celebrant']);
  for (const [k,v] of Object.entries(raw?.cores || {})) { if (!ids.has(k)) throw new Error(`未知核心 ID：${k}`); const n=positive(v,999); if(n) out.cores[k]=n; }
  if (Array.isArray(raw?.characters)) for (const id of raw.characters) { if(typeof id!=='string'||!ids.has(id)) throw new Error(`未知角色 ID：${id}`); if(!out.characters.includes(id)) out.characters.push(id); }
  if (Array.isArray(raw?.items)) for (const item of raw.items) { const id=String(item?.id||'').trim(); if(!/^[a-zA-Z0-9_.-]{1,64}$/.test(id)) throw new Error('道具 ID 仅允许字母、数字、点、下划线和连字符'); const count=positive(item.count,999); if(count) out.items.push({id,count}); }
  if (JSON.stringify(out).length > 12000) throw new Error('附件内容过大');
  return out;
}
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const authHeader = req.headers.get('Authorization') || '';
    const token = authHeader.replace(/^Bearer\s+/i, '');
    if (!token) return json({ error: '请先登录' }, 401);
    const authClient = createClient(url, anon, { auth: { persistSession: false } });
    const { data: authData, error: authError } = await authClient.auth.getUser(token);
    if (authError || !authData.user || authData.user.is_anonymous) return json({ error: '需要已绑定邮箱的账号登录' }, 401);
    const admin = createClient(url, service, { auth: { persistSession: false } });
    const { data: adminRow, error: adminError } = await admin.from('nullcore_admins').select('user_id').eq('user_id', authData.user.id).maybeSingle();
    if (adminError) throw adminError;
    const payload = await req.json();
    if (payload.action === 'status') return json({ isAdmin: !!adminRow, email: authData.user.email || '' });
    if (payload.action === 'claim') {
      const mailId = String(payload.mailId || '');
      if (!/^[0-9a-f-]{36}$/i.test(mailId)) throw new Error('邮件编号无效');
      const { data, error } = await admin.rpc('nullcore_claim_mail', { p_user_id: authData.user.id, p_mail_id: mailId });
      if (error) throw error;
      return json(data || { ok: true });
    }
    if (!adminRow) return json({ error: '当前账号没有管理员权限' }, 403);
    if (payload.action === 'send') {
      const email = String(payload.email || '').trim().toLowerCase();
      const title = String(payload.title || '').trim();
      const body = String(payload.body || '');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('收件人邮箱格式无效');
      if (!title || title.length > 100 || body.length > 2000) throw new Error('标题或正文长度无效');
      const { data: recipientId, error: lookupError } = await admin.rpc('nullcore_find_user_by_email', { p_email: email });
      if (lookupError) throw lookupError;
      if (!recipientId) throw new Error('未找到该邮箱对应的游戏账号');
      const attachments = sanitizeAttachments(payload.attachments || {});
      const { data, error } = await admin.from('player_mails').insert({ recipient_id: recipientId, sender_id: authData.user.id, title, body, attachments }).select('id').single();
      if (error) throw error;
      return json({ ok: true, mailId: data.id });
    }
    return json({ error: 'Unknown action' }, 400);
  } catch (error) {
    return json({ error: error?.message || 'Internal server error' }, 400);
  }
});
