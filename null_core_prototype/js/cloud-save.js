// NULL//CORE cloud archive: anonymous-first Supabase auth + unified localStorage snapshot.
// This module never stores passwords or exposes a Supabase service-role/secret key.
(() => {
  const CONFIG = window.NULLCORE_SUPABASE_CONFIG || {};
  const TABLE = 'player_saves';
  const META_KEY = 'nullcore.cloud.meta.v1';
  const INTERNAL_PREFIX = 'nullcore.cloud.';
  const $ = (id) => document.getElementById(id);
  const statusEl = $('cloud-save-status');
  const accountEl = $('cloud-account-state');
  const emailEl = $('cloud-email');
  const passwordEl = $('cloud-password');
  const loginBtn = $('cloud-login');
  const registerBtn = $('cloud-register');
  const logoutBtn = $('cloud-logout');
  const syncBtn = $('cloud-sync-now');
  let client = null, user = null, syncing = false, restoring = false, timer = null;
  let lastSnapshot = '';
  let adminStatus = { isAdmin: false, email: '', checked: false };
  async function invokeAdmin(body) {
    if (!client) throw new Error('云端服务尚未初始化');
    const { data: { session } } = await client.auth.getSession();
    if (!session?.access_token) throw new Error('请先登录邮箱账号');
    let response;
    try {
      response = await fetch(`${CONFIG.url}/functions/v1/admin-mail`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', apikey: CONFIG.publishableKey, Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify(body), cache: 'no-store'
      });
    } catch (networkError) {
      // A proxy/TLS certificate rejection happens before the Edge Function runs;
      // keep it distinct from an application-level mail validation error.
      const detail = String(networkError?.message || '网络请求失败');
      throw new Error(`无法连接邮件服务（${detail}）。若浏览器显示 ERR_PROXY_CERTIFICATE_INVALID，请检查系统/浏览器代理证书或切换可信网络后重试；这不是邮件内容错误。`);
    }
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || `邮件服务请求失败（${response.status}）`);
    return result;
  }
  async function refreshAdminStatus() {
    try { const result = await invokeAdmin({ action: 'status' }); adminStatus = { isAdmin: !!result.isAdmin, email: result.email || '', checked: true }; }
    catch (error) { adminStatus = { isAdmin: false, email: user?.email || '', checked: true }; console.warn('[NULL//CORE admin status]', error.message); }
    window.nullcoreAdmin = { ...adminStatus };
    window.dispatchEvent(new CustomEvent('nullcore:admin-status', { detail: window.nullcoreAdmin }));
    return window.nullcoreAdmin;
  }

  function setStatus(message, state = 'idle') {
    if (statusEl) { statusEl.textContent = message; statusEl.dataset.state = state; }
    const top = document.querySelector('.sync-status span');
    if (top) top.textContent = state === 'ok' ? '云端已同步' : state === 'busy' ? '同步进行中' : state === 'error' ? '链路异常' : message;
    const save = $('save-status');
    if (save) save.textContent = message;
  }
  function setAccount(message) { if (accountEl) accountEl.textContent = message; }
  function configReady() {
    return /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(CONFIG.url || '') &&
      typeof CONFIG.publishableKey === 'string' && CONFIG.publishableKey.length > 20 &&
      !CONFIG.publishableKey.includes('YOUR_');
  }
  function collectSnapshot() {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith('nullcore.') || key.startsWith(INTERNAL_PREFIX)) continue;
      const raw = localStorage.getItem(key);
      if (raw === null) continue;
      // Keep the exact raw string: some legacy keys (e.g. nullcore.character)
      // are plain text rather than JSON, so parsing/re-stringifying would corrupt them.
      data[key] = raw;
    }
    return { schema: 1, saved_at: new Date().toISOString(), data };
  }
  function restoreSnapshot(snapshot) {
    if (!snapshot || snapshot.schema !== 1 || !snapshot.data || typeof snapshot.data !== 'object') return false;
    restoring = true;
    try {
      // Replace only game-owned keys; unrelated site data is untouched.
      const oldKeys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key?.startsWith('nullcore.') && !key.startsWith(INTERNAL_PREFIX)) oldKeys.push(key);
      }
      oldKeys.forEach(key => localStorage.removeItem(key));
      for (const [key, value] of Object.entries(snapshot.data)) {
        if (!key.startsWith('nullcore.') || key.startsWith(INTERNAL_PREFIX)) continue;
        localStorage.setItem(key, String(value));
      }
      localStorage.setItem(META_KEY, JSON.stringify({ updatedAt: snapshot.saved_at || new Date().toISOString() }));
      return true;
    } finally { restoring = false; }
  }
  function refreshAfterRestore(snapshot) {
    window.dispatchEvent(new CustomEvent('nullcore:cloud-restored'));
    const stamp = snapshot?.saved_at || String(Date.now());
    try {
      if (sessionStorage.getItem('nullcore.cloud.restoreReloaded') !== stamp) {
        sessionStorage.setItem('nullcore.cloud.restoreReloaded', stamp);
        setTimeout(() => location.reload(), 80);
      }
    } catch { setTimeout(() => location.reload(), 80); }
  }
  function readMetaTime() {
    try { return Date.parse(JSON.parse(localStorage.getItem(META_KEY) || '{}').updatedAt || '') || 0; }
    catch { return 0; }
  }
  async function fetchCloudSave() {
    const { data, error } = await client.from(TABLE).select('save_data, updated_at').eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    return data;
  }
  async function refreshAuthUser() {
    // Supabase can update the auth.users row while the current JWT still carries
    // is_anonymous=true. Refresh before deciding whether linking has completed.
    const { data, error } = await client.auth.refreshSession();
    if (error) throw error;
    user = data.session?.user || null;
    if (!user) {
      const current = await client.auth.getUser();
      if (current.error) throw current.error;
      user = current.data.user || null;
    }
    return user;
  }
  function isEmailVerified(candidate, email) {
    return !!candidate && (candidate.email || '').toLowerCase() === email.toLowerCase() &&
      !!(candidate.email_confirmed_at || candidate.confirmed_at);
  }
  async function uploadSnapshot(snapshot = collectSnapshot()) {
    if (!client || !user || syncing) return;
    syncing = true; setStatus('正在上传存档…', 'busy');
    try {
      const payload = { user_id: user.id, save_data: snapshot, updated_at: new Date().toISOString() };
      const { error } = await client.from(TABLE).upsert(payload, { onConflict: 'user_id' });
      if (error) throw error;
      localStorage.setItem(META_KEY, JSON.stringify({ updatedAt: payload.updated_at }));
      lastSnapshot = JSON.stringify(snapshot.data);
      setStatus('云端存档已同步', 'ok');
    } catch (error) {
      console.error('[NULL//CORE cloud save]', error);
      setStatus(`同步失败：${error.message || '请检查网络与 Supabase 配置'}`, 'error');
    } finally {
      syncing = false;
      if (client && user && !restoring) {
        const latest = JSON.stringify(collectSnapshot().data);
        if (lastSnapshot && latest !== lastSnapshot) scheduleSave();
      }
    }
  }
  async function synchronizeInitial() {
    const remote = await fetchCloudSave();
    const local = collectSnapshot();
    const localHasData = Object.keys(local.data).length > 0;
    if (!remote?.save_data) {
      await uploadSnapshot(local);
      return;
    }
    const remoteTime = Date.parse(remote.updated_at || remote.save_data.saved_at || '') || 0;
    const localTime = readMetaTime();
    // A fresh browser/device has no cloud metadata: restore the established cloud archive.
    // Existing local progress with no metadata is also treated as an older legacy save.
    if (!localHasData || remoteTime >= localTime) {
      restoreSnapshot(remote.save_data);
      lastSnapshot = JSON.stringify(remote.save_data.data || {});
      setStatus('已从云端恢复最新存档', 'ok');
      refreshAfterRestore(remote.save_data);
    } else {
      await uploadSnapshot(local);
    }
  }
  async function ensureClient() {
    if (!configReady()) {
      setStatus('等待配置 Supabase 项目地址与 Publishable Key', 'error');
      setAccount('云存档尚未连接');
      return false;
    }
    try {
      const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
      client = createClient(CONFIG.url, CONFIG.publishableKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      });
      return true;
    } catch (error) {
      setStatus(`Supabase SDK 加载失败：${error.message}`, 'error'); return false;
    }
  }
  async function boot() {
    if (!await ensureClient()) return;
    try {
      let { data: { session } } = await client.auth.getSession();
      const callbackParams = new URLSearchParams(location.search);
      const hashParams = new URLSearchParams((location.hash || '').replace(/^#/, ''));
      const isAuthCallback = ['access_token', 'refresh_token', 'error', 'error_description'].some(k => hashParams.has(k)) ||
        ['code', 'token_hash', 'error', 'error_description'].some(k => callbackParams.has(k));
      // Never silently create a replacement guest if an email-confirmation callback
      // failed to restore the original browser session: that could strand its save.
      if (!session && isAuthCallback) {
        setAccount('检测到邮箱验证回跳，但原游客会话未恢复');
        setStatus('验证链接没有恢复原游客会话。请回到最初绑定邮箱的同一浏览器，不要清除站点数据；存档尚未被覆盖。', 'error');
        return;
      }
      if (!session) {
        const result = await client.auth.signInAnonymously();
        if (result.error) throw result.error;
        session = result.data.session;
      }
      user = session?.user || null;
      if (!user) throw new Error('未能建立云端身份');
      // Fetch the authoritative user record after URL callback processing.
      const current = await client.auth.getUser();
      if (!current.error && current.data.user) user = current.data.user;
      if (user.email && (user.email_confirmed_at || user.confirmed_at)) {
        try { await refreshAuthUser(); } catch (refreshError) { console.warn('[NULL//CORE auth refresh]', refreshError); }
      }
      setAccount(user.is_anonymous ? `游客档案 · ${user.id.slice(0, 8)}` : `已登录 · ${user.email || user.id.slice(0, 8)}`);
      await synchronizeInitial();
      await refreshAdminStatus();
      client.auth.onAuthStateChange((_event, sessionNow) => {
        user = sessionNow?.user || null;
        refreshAdminStatus();
        setAccount(user ? (user.is_anonymous ? `游客档案 · ${user.id.slice(0, 8)}` : `已登录 · ${user.email || user.id.slice(0, 8)}`) : '未登录');
      });
      client.channel('nullcore-save-' + user.id).on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: TABLE, filter: `user_id=eq.${user.id}`
      }, payload => {
        const incoming = payload.new?.save_data;
        if (!incoming || syncing || restoring) return;
        const currentSnapshot = JSON.stringify(collectSnapshot().data);
        if (currentSnapshot === lastSnapshot) {
          restoreSnapshot(incoming); lastSnapshot = JSON.stringify(incoming.data || {});
          refreshAfterRestore(incoming);
          setStatus('已接收其他设备的存档更新', 'ok');
        } else setStatus('其他设备有新存档；本设备仍有未上传更改，请手动同步', 'error');
      }).subscribe();
    } catch (error) {
      console.error('[NULL//CORE cloud boot]', error);
      setStatus(`云端初始化失败：${error.message || '未知错误'}`, 'error');
    }
  }
  function scheduleSave() {
    if (restoring || !client || !user) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      const snapshot = collectSnapshot();
      const serialized = JSON.stringify(snapshot.data);
      if (serialized !== lastSnapshot) uploadSnapshot(snapshot);
    }, 1200);
  }
  async function loginOrLink(mode) {
    if (!client) { setStatus('请先配置 Supabase', 'error'); return; }
    const email = (emailEl?.value || '').trim();
    const password = passwordEl?.value || '';
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus('请输入有效邮箱地址', 'error'); return;
    }
    if (password.length < 8) { setStatus('请输入至少 8 位密码', 'error'); return; }
    try {
      setStatus(mode === 'register' ? '正在检查邮箱绑定状态…' : '正在登录…', 'busy');
      // Always re-read the authenticated user. Do not trust a stale `user` object
      // left over from before the email-confirmation redirect.
      const current = await client.auth.getUser();
      if (current.error) throw current.error;
      user = current.data.user || user;
      if (mode === 'register' && user?.is_anonymous) {
        // The email callback may have completed while this tab retained an old JWT.
        // Refresh before treating `new_email` as still pending.
        await refreshAuthUser();
      }

      if (mode === 'register') {
        if (user?.is_anonymous) {
          // A verified email takes priority over `new_email`, which can remain in
          // stale client state until the session is refreshed.
          if (!isEmailVerified(user, email)) {
            if ((user.new_email || '').toLowerCase() === email.toLowerCase()) {
              setStatus('邮箱仍待验证。请打开该邮箱收到的 Supabase 验证邮件，并在同一浏览器完成验证；然后回到这里再次点击「绑定 / 注册」。', 'busy');
              return;
            }
            const originalId = user.id;
            const linked = await client.auth.updateUser(
              { email },
              { emailRedirectTo: `${window.location.origin}${window.location.pathname}${window.location.search}` }
            );
            if (linked.error) throw linked.error;
            user = linked.data.user || user;
            if (user.id !== originalId) throw new Error('身份 ID 意外变化，已停止操作以保护原游客存档');
            if (!isEmailVerified(user, email)) {
              setAccount(`游客档案 · ${user.id.slice(0, 8)}（等待邮箱验证）`);
              setStatus('验证邮件已提交。请打开邮件中的确认链接，务必使用原来的浏览器完成验证；验证后回到游戏，再点一次「绑定 / 注册」设置密码。', 'ok');
              return;
            }
          }
          const originalId = user.id;
          await refreshAuthUser();
          if (!user || user.id !== originalId) throw new Error('刷新会话后用户身份不一致，已停止操作以保护存档');
          if (!isEmailVerified(user, email)) {
            setStatus('邮箱尚未在 Supabase 中确认成功。请先完成邮件验证，再回来设置密码。', 'error');
            return;
          }
          const passwordResult = await client.auth.updateUser({ password });
          if (passwordResult.error) throw passwordResult.error;
          user = passwordResult.data.user || user;
          await refreshAuthUser();
          if (!user || user.id !== originalId || user.is_anonymous) {
            throw new Error('密码设置后身份升级状态尚未确认；原游客存档未迁移或删除，请重新检查会话');
          }
          setAccount(`已登录 · ${user.email || email}`);
          setStatus('邮箱绑定与密码设置成功！原游客账号 ID 和云端存档均已保留。', 'ok');
          return;
        }

        if (isEmailVerified(user, email)) {
          const originalId = user.id;
          const passwordResult = await client.auth.updateUser({ password });
          if (passwordResult.error) throw passwordResult.error;
          user = passwordResult.data.user || user;
          await refreshAuthUser();
          if (user?.id !== originalId) throw new Error('用户 ID 发生变化，已停止后续同步');
          setAccount(`已登录 · ${user.email || email}`);
          setStatus('密码设置完成，当前邮箱账号已确认。', 'ok');
          return;
        }

        if (user?.email && user.email.toLowerCase() !== email.toLowerCase()) {
          throw new Error('当前会话已绑定其他邮箱。请先确认当前账号，避免覆盖错误账号的存档。');
        }
        const result = await client.auth.signUp({ email, password });
        if (result.error) throw result.error;
        if (result.data?.session) {
          user = result.data.user || result.data.session.user;
          await refreshAuthUser();
          await uploadSnapshot();
          setStatus('账号创建成功，存档同步完成。', 'ok');
        } else {
          setStatus('注册请求已提交。请完成邮箱验证后，再使用邮箱和密码登录。游客存档仍保留在原会话中。', 'ok');
        }
        return;
      }

      const result = await client.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      user = result.data.user || null;
      if (!user || user.is_anonymous) throw new Error('登录未返回有效的永久账号');
      // A fresh anonymous browser session must never overwrite the destination
      // account's established save during sign-in.
      const remote = await fetchCloudSave();
      if (remote?.save_data) {
        restoreSnapshot(remote.save_data);
        lastSnapshot = JSON.stringify(remote.save_data.data || {});
        refreshAfterRestore(remote.save_data);
        setStatus('账号存档已恢复到本设备', 'ok');
      } else {
        await uploadSnapshot();
        setStatus('登录成功，当前账号暂无云端存档，已上传本地存档。', 'ok');
      }
      setAccount(`已登录 · ${user.email || email}`);
    } catch (error) {
      console.error('[NULL//CORE account operation]', error);
      setStatus(`账号操作失败：${error.message || '未知错误'}`, 'error');
    }
  }
  loginBtn?.addEventListener('click', () => loginOrLink('login'));
  registerBtn?.addEventListener('click', () => loginOrLink('register'));
  logoutBtn?.addEventListener('click', async () => {
    if (!client) return;
    try { await uploadSnapshot(); await client.auth.signOut(); user = null; setAccount('已退出；刷新页面将建立新的游客档案'); setStatus('当前会话已退出', 'ok'); }
    catch (error) { setStatus(`退出失败：${error.message}`, 'error'); }
  });
  syncBtn?.addEventListener('click', () => uploadSnapshot());

  // Observe all game-owned localStorage writes so legacy modules need no invasive rewrite.
  const originalSet = Storage.prototype.setItem;
  const originalRemove = Storage.prototype.removeItem;
  Storage.prototype.setItem = function(key, value) {
    originalSet.call(this, key, value);
    if (this === localStorage && String(key).startsWith('nullcore.') && !String(key).startsWith(INTERNAL_PREFIX)) scheduleSave();
  };
  Storage.prototype.removeItem = function(key) {
    originalRemove.call(this, key);
    if (this === localStorage && String(key).startsWith('nullcore.') && !String(key).startsWith(INTERNAL_PREFIX)) scheduleSave();
  };
  window.addEventListener('storage', event => {
    if (event.key?.startsWith('nullcore.') && !event.key.startsWith(INTERNAL_PREFIX)) scheduleSave();
  });
  window.addEventListener('pagehide', () => { if (client && user) uploadSnapshot(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') scheduleSave(); });
  window.addEventListener('online', scheduleSave);
  window.addEventListener('nullcore:cloud-sync', scheduleSave);
  window.nullcoreCloudSave = {
    sync: () => uploadSnapshot(), getUser: () => user, getClient: () => client,
    getStatus: () => statusEl?.textContent || '未知',
    refreshAdminStatus, invokeAdmin,
    listMails: async () => { if (!client || !user) throw new Error('请先登录'); const { data, error } = await client.from('player_mails').select('id,title,body,attachments,created_at,read_at,claimed_at').order('created_at', { ascending: false }); if (error) throw error; return data || []; },
    markMailRead: async (id) => { const { error } = await client.from('player_mails').update({ read_at: new Date().toISOString() }).eq('id', id).is('read_at', null); if (error) throw error; },
    claimMail: async (id) => { const result = await invokeAdmin({ action: 'claim', mailId: id }); const remote = await fetchCloudSave(); if (remote?.save_data) { restoreSnapshot(remote.save_data); lastSnapshot = JSON.stringify(remote.save_data.data || {}); refreshAfterRestore(remote.save_data); } return result; }
  };
  window.NULLCORE_ADMIN_READY = boot();
})();
