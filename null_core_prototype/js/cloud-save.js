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
      if (!session) {
        const result = await client.auth.signInAnonymously();
        if (result.error) throw result.error;
        session = result.data.session;
      }
      user = session?.user || null;
      if (!user) throw new Error('未能建立云端身份');
      setAccount(user.is_anonymous ? `游客档案 · ${user.id.slice(0, 8)}` : `已登录 · ${user.email || user.id.slice(0, 8)}`);
      await synchronizeInitial();
      client.auth.onAuthStateChange((_event, sessionNow) => {
        user = sessionNow?.user || null;
        setAccount(user ? (user.is_anonymous ? `游客档案 · ${user.id.slice(0, 8)}` : `已登录 · ${user.email || user.id.slice(0, 8)}`) : '未登录');
      });
      client.channel('nullcore-save-' + user.id).on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: TABLE, filter: `user_id=eq.${user.id}`
      }, payload => {
        const incoming = payload.new?.save_data;
        if (!incoming || syncing || restoring) return;
        // Avoid replacing active local work while this tab has unsent changes.
        const current = JSON.stringify(collectSnapshot().data);
        if (current === lastSnapshot) {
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
    if (!email || password.length < 8) { setStatus('请输入有效邮箱和至少 8 位密码', 'error'); return; }
    try {
      setStatus(mode === 'register' ? '正在绑定邮箱账号…' : '正在登录…', 'busy');
      let result;
      if (mode === 'register') {
        // Supabase's anonymous-user conversion is deliberately two-step:
        // link/verify the email first, then set the password after verification.
        if (user?.is_anonymous) {
          if (user.new_email && user.new_email.toLowerCase() === email.toLowerCase()) {
            setStatus('邮箱验证仍在等待中。请先打开验证邮件；验证完成后回到这里，再输入密码点击「绑定 / 注册」。', 'busy');
            return;
          }
          result = await client.auth.updateUser(
            { email },
            { emailRedirectTo: `${window.location.origin}${window.location.pathname}${window.location.search}` }
          );
          if (result.error) throw result.error;
          user = result.data.user || user;
          if (user.email_confirmed_at || user.confirmed_at) {
            result = await client.auth.updateUser({ password });
            if (result.error) throw result.error;
            user = result.data.user || user;
            setStatus('邮箱已确认，密码设置完成！游客存档已绑定到此账号。', 'ok');
          } else {
            setStatus('验证邮件已发送。请先点击邮件中的确认链接，回到游戏后重新输入密码并点击「绑定 / 注册」完成绑定。', 'ok');
          }
          setAccount(user.is_anonymous ? `游客档案 · ${user.id.slice(0, 8)}` : `已登录 · ${user.email || email}`);
          return;
        }
        // The user has returned after confirming the email. Set the password now.
        if (user?.email && user.email.toLowerCase() === email.toLowerCase() && (user.email_confirmed_at || user.confirmed_at)) {
          result = await client.auth.updateUser({ password });
          if (result.error) throw result.error;
          user = result.data.user || user;
          setAccount(`已登录 · ${user.email}`);
          setStatus('密码设置完成！原游客存档已保留并绑定到此账号。', 'ok');
          return;
        }
        if (user?.new_email && user.new_email.toLowerCase() === email.toLowerCase()) {
          setStatus('邮箱仍待验证。请先打开验证邮件，确认后再回来设置密码。', 'busy');
          return;
        }
        result = await client.auth.signUp({ email, password });
      } else {
        result = await client.auth.signInWithPassword({ email, password });
      }
      if (result?.error) throw result.error;
      if (result?.data?.user) user = result.data.user;
      setAccount(user?.is_anonymous ? `游客档案 · ${user.id.slice(0, 8)}` : `已登录 · ${email}`);
      if (mode === 'login') {
        // A device may have only a fresh anonymous session. Never upload that empty
        // local snapshot over an established account save after signing in.
        const remote = await fetchCloudSave();
        if (remote?.save_data) {
          restoreSnapshot(remote.save_data);
          lastSnapshot = JSON.stringify(remote.save_data.data || {});
          refreshAfterRestore(remote.save_data);
          setStatus('账号存档已恢复到本设备', 'ok');
        } else await uploadSnapshot();
      } else {
        if (result?.data?.session) setStatus('账号注册成功，正在同步存档…', 'ok');
        else setStatus('注册请求已提交，请完成邮箱验证后再登录。', 'ok');
        await uploadSnapshot();
      }
    } catch (error) { setStatus(`账号操作失败：${error.message}`, 'error'); }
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
    sync: () => uploadSnapshot(),
    getUser: () => user,
    getStatus: () => statusEl?.textContent || '未知'
  };
  boot();
})();
