// NULL//CORE V1.7.0 — Zero Field Cooperative foundation.
// Room membership and profiles use Supabase RPCs; no privileged key is shipped to clients.
const COOP = (() => {
  const PROFILE_KEY = 'nullcore.coop.profile.v1';
  const $ = (root, selector) => root.querySelector(selector);
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const localProfile = () => { try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}'); } catch { return {}; } };
  const saveProfile = p => localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
  async function api() {
    await (window.NULLCORE_ADMIN_READY || Promise.resolve());
    const cloud = window.nullcoreCloudSave;
    const client = cloud?.getClient?.();
    const user = cloud?.getUser?.();
    if (!client || !user) throw new Error('云端身份尚未就绪，请稍后重试。');
    return { client, user };
  }
  async function profileDefaults() {
    const {client,user} = await api();
    const local = localProfile();
    const emailName = user.email ? user.email.split('@')[0] : `游客-${user.id.slice(0,8)}`;
    return {client,user,profile:{nickname:local.nickname || emailName, avatar:local.avatar || '◈'}};
  }
  function render(root, message='') {
    root.innerHTML = `<section class="coop-terminal">
      <header class="coop-hero"><span>NULL//CORE / CO-OPERATION PROTOCOL 004</span><h2>零域<span>协同</span></h2><p>共同决定目标。独立完成挑战。以个人表现争夺协同评级。</p><div class="coop-meta"><b>2–4 <small>PLAYERS</small></b><b>180 <small>SECONDS</small></b><b>CR / CC <small>RANK & CREDIT</small></b></div></header>
      ${message?`<p class="coop-message">${escapeHtml(message)}</p>`:''}
      <div class="coop-columns"><article class="coop-panel"><span class="coop-kicker">01 / ROOM CONTROL</span><h3>建立协同链路</h3><p>创建房间后分享6位房间码，或输入好友提供的房间码加入。</p><button type="button" data-coop-create>创建房间</button><div class="coop-join"><input maxlength="6" inputmode="numeric" placeholder="输入6位房间码" aria-label="房间码"><button type="button" data-coop-join>加入房间</button></div><button class="coop-secondary" type="button" data-coop-match>快速匹配（即将开放）</button></article>
      <article class="coop-panel"><span class="coop-kicker">02 / OPERATOR PROFILE</span><h3>协同身份</h3><div class="coop-profile"><div class="coop-avatar" data-coop-avatar>◈</div><div><b data-coop-name>正在读取身份…</b><small>昵称与头像将显示在房间及排行榜</small></div></div><label>昵称<input data-coop-nickname maxlength="16" placeholder="2–16个字符"></label><label>头像<select data-coop-avatar-select><option>◈</option><option>◇</option><option>✦</option><option>⬡</option><option>⌘</option><option>✧</option><option>⚔</option><option>☄</option></select></label><button type="button" data-coop-profile-save>保存身份</button></article></div>
      <article class="coop-panel coop-rank-panel"><span class="coop-kicker">03 / COOPERATIVE RATING</span><h3>协同段位</h3><p>协同评级经验 CR 决定段位；协同凭证 CC 用于未来的协同商城。</p><div class="coop-rank-grid"><b>零域见习 <small>0 CR</small></b><b>协同新兵 <small>100 CR</small></b><b>协同精锐 <small>300 CR</small></b><b>零域先锋 <small>600 CR</small></b><b>零域专家 <small>1,000 CR</small></b><b>零域统领 <small>1,600 CR</small></b><b>零域传奇 <small>2,400 CR</small></b><b>虚空冠冕 <small>3,500 CR</small></b></div><p class="coop-note">协同商城将在后续更新开放。当前版本先建立身份、房间与联机流程基础。</p></article>
      </div></section>`;
    hydrateProfile(root).catch(e => showMessage(root,e.message));
    $('[data-coop-create]',root).addEventListener('click',()=>createRoom(root));
    $('[data-coop-join]',root).addEventListener('click',()=>joinRoom(root));
    $('[data-coop-match]',root).addEventListener('click',()=>showMessage(root,'快速匹配将在房间流程稳定后开放。'));
    $('[data-coop-profile-save]',root).addEventListener('click',()=>updateProfile(root));
  }
  function renderProfile(root, message='') {
    root.innerHTML = `<section class="coop-terminal coop-profile-page">
      <header class="coop-hero"><span>NULL//CORE / OPERATOR REGISTRATION</span><h2>协同<span>身份</span></h2><p>设置在协同房间与实时排行榜中展示的昵称和头像。完整邮箱地址不会展示给其他玩家。</p></header>
      ${message?`<p class="coop-message">${escapeHtml(message)}</p>`:''}
      <article class="coop-panel coop-profile-editor"><span class="coop-kicker">OPERATOR PROFILE / 01</span><h3>同步者资料</h3>
        <div class="coop-profile"><div class="coop-avatar" data-coop-avatar>◈</div><div><b data-coop-name>正在读取身份…</b><small>公开显示的协同昵称</small></div></div>
        <label>昵称<input data-coop-nickname maxlength="16" minlength="2" autocomplete="nickname" placeholder="2–16个字符"></label>
        <label>头像<select data-coop-avatar-select><option>◈</option><option>◇</option><option>✦</option><option>⬡</option><option>⌘</option><option>✧</option><option>⚔</option><option>☄</option></select></label>
        <button type="button" data-coop-profile-save>保存身份</button>
        <p class="coop-note">邮箱账号默认使用邮箱 @ 前的内容作为初始昵称；游客账号使用游客代码。你可以随时修改。</p>
      </article>
    </section>`;
    hydrateProfile(root).catch(e => showMessage(root,`身份读取失败：${e.message}`));
    $('[data-coop-profile-save]',root).addEventListener('click',()=>updateProfile(root));
  }
  async function hydrateProfile(root) {
    const local = localProfile();
    const cloud = window.nullcoreCloudSave;
    const user = cloud?.getUser?.();
    const emailName = user?.email ? user.email.split('@')[0] : (user?.id ? `游客-${user.id.slice(0,8)}` : '同步者');
    const profile = {nickname: local.nickname || emailName, avatar: local.avatar || '◈'};
    $('[data-coop-name]',root).textContent = profile.nickname;
    $('[data-coop-nickname]',root).value = profile.nickname;
    $('[data-coop-avatar]',root).textContent = profile.avatar;
    $('[data-coop-avatar-select]',root).value = profile.avatar;
  }
  function showMessage(root,message) { const el=$('.coop-message',root); if(el) el.textContent=message; else { const p=document.createElement('p');p.className='coop-message';p.textContent=message;root.prepend(p); } }
  async function updateProfile(root) {
    try {
      const nickname = $('[data-coop-nickname]',root).value.trim();
      const avatar = $('[data-coop-avatar-select]',root).value;
      if (nickname.length < 2 || nickname.length > 16) throw new Error('昵称长度必须为2～16个字符。');
      if (/[\u0000-\u001f<>]/.test(nickname)) throw new Error('昵称包含不允许的字符。');
      const next={nickname,avatar};
      // Keep the editor usable before the optional co-op SQL migration is installed.
      saveProfile(next);
      $('[data-coop-name]',root).textContent=nickname;
      $('[data-coop-avatar]',root).textContent=avatar;
      try {
        const {client}=await api();
        const {error}=await client.rpc('coop_set_profile',{p_nickname:nickname,p_avatar:avatar});
        if(error) throw error;
        showMessage(root,'协同身份已保存，并已同步至云端。');
      } catch(syncError) {
        showMessage(root,`身份已保存在本机；云端同步暂不可用（${syncError.message || '请检查协同数据库配置'}）。`);
      }
    } catch(e) { showMessage(root,e.message || '身份保存失败'); }
  }
  async function createRoom(root) {
    try {
      const {client}=await api();
      const {data,error}=await client.rpc('coop_create_room',{p_capacity:4});
      if(error) throw error;
      const room=Array.isArray(data)?data[0]:data;
      showMessage(root,`房间创建成功，房间码：${room.room_code || room.code || '请刷新房间列表'}。其他玩家可使用房间码加入。`);
      await renderRoom(root,room.room_id || room.id,room.room_code || room.code);
    } catch(e) { showMessage(root,`创建房间失败：${e.message}`); }
  }
  async function joinRoom(root) {
    try {
      const code=$('[data-coop-join]')?.parentElement.querySelector('input')?.value.trim();
      if(!/^\d{6}$/.test(code||'')) throw new Error('请输入6位数字房间码。');
      const {client}=await api();
      const {data,error}=await client.rpc('coop_join_room',{p_room_code:code});
      if(error) throw error;
      const room=Array.isArray(data)?data[0]:data;
      showMessage(root,'已成功加入房间。');
      await renderRoom(root,room.room_id || room.id,code);
    } catch(e) { showMessage(root,`加入房间失败：${e.message}`); }
  }
  async function renderRoom(root,roomId,code) {
    const {client}=await api();
    const {data,error}=await client.from('coop_room_members').select('user_id,nickname,avatar,is_ready,joined_at').eq('room_id',roomId).order('joined_at');
    if(error) throw error;
    const members=(data||[]).map(m=>`<div class="coop-member"><span class="coop-avatar small">${escapeHtml(m.avatar||'◈')}</span><b>${escapeHtml(m.nickname||'同步者')}</b><small>${m.is_ready?'已准备':'等待准备'}</small></div>`).join('');
    root.querySelector('.coop-columns').innerHTML=`<article class="coop-panel coop-room-panel"><span class="coop-kicker">ROOM / WAITING FOR OPERATORS</span><h3>协同房间</h3><div class="coop-room-code">${escapeHtml(code||'------')}</div><button type="button" data-coop-copy>复制房间码</button><div class="coop-members">${members||'等待其他玩家加入…'}</div><p>当前版本已接入房间创建与加入；准备、投票、BAN/PICK及独立战斗将在下一阶段接通。</p><button type="button" class="coop-secondary" data-coop-refresh>刷新成员</button></article>`;
    root.querySelector('[data-coop-copy]').addEventListener('click',()=>navigator.clipboard?.writeText(String(code||'')));
    root.querySelector('[data-coop-refresh]').addEventListener('click',()=>renderRoom(root,roomId,code).catch(e=>showMessage(root,e.message)));
    const channel=client.channel(`coop-room-${roomId}`).on('postgres_changes',{event:'*',schema:'public',table:'coop_room_members',filter:`room_id=eq.${roomId}`},()=>renderRoom(root,roomId,code)).subscribe();
    window.addEventListener('pagehide',()=>client.removeChannel(channel),{once:true});
  }
  return {render,renderProfile};
})();
window.nullcoreCoop=COOP;
export default COOP;
