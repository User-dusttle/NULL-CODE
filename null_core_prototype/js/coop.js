// NULL//CORE V1.7.6 — Zero Field Cooperative foundation.
// Room membership and profiles use Supabase RPCs; no privileged key is shipped to clients.
const COOP = (() => {
  const PROFILE_KEY = 'nullcore.coop.profile.v1';
  const $ = (selector, root = document) => root.querySelector(selector);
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
  const RANKS=[['零域见习',0],['协同新兵',100],['协同精锐',300],['零域先锋',600],['零域专家',1000],['零域统领',1600],['零域传奇',2400],['虚空冠冕',3500]];
  function rankFor(exp){let rank=RANKS[0];for(const item of RANKS){if(exp>=item[1])rank=item;else break;}return rank;}
  async function render(root, message='') {
    if (!root || typeof root.querySelector !== 'function') throw new TypeError('零域协同页面容器无效：render 需要传入 DOM 元素。');
    let rating=0,credits=0;try{const {client,user}=await api();const {data}=await client.from('coop_player_stats').select('cr,cc').eq('user_id',user.id).maybeSingle();rating=Number(data?.cr)||0;credits=Number(data?.cc)||0;}catch{}
    const rank=rankFor(rating);
    root.innerHTML = `<section class="coop-terminal coop-enter">
      <header class="coop-hero"><div class="coop-hero-orbit" aria-hidden="true"></div><span>NULL//CORE / CO-OPERATION PROTOCOL 004</span><div class="coop-title-line"><div class="coop-heading-group"><h2>零域<span>协同</span></h2><button type="button" class="coop-help-button coop-title-help" data-coop-rules aria-label="查看零域协同游戏规则">?</button></div><span class="coop-online-mark"><i></i> LINK READY</span></div><p>建立协同链路，与其他同步者进入同一作战协议。</p><div class="coop-meta"><b>2–4 <small>PLAYERS</small></b><b>180 <small>SECONDS</small></b><b>CR / CC <small>RANK & CREDIT</small></b></div></header>
      ${message?`<p class="coop-message" role="status">${escapeHtml(message)}</p>`:''}
      <div class="coop-columns"><article class="coop-panel coop-room-create"><span class="coop-kicker">01 / ROOM CONTROL</span><h3>建立协同链路</h3><p>创建房间并生成唯一房间码。好友输入房间码即可加入。</p><label class="coop-capacity-label">房间人数上限<select data-coop-capacity><option value="2">2 人小队</option><option value="3">3 人小队</option><option value="4" selected>4 人小队</option></select></label><div class="coop-room-actions"><button class="coop-primary-action" type="button" data-coop-create><span>＋</span> 创建协同房间 <i>↗</i></button><button class="coop-match-action" type="button" data-coop-match>快速匹配 <i>⌁</i></button></div><div class="coop-join"><input maxlength="6" inputmode="numeric" pattern="[0-9]*" placeholder="输入 6 位房间码" aria-label="房间码"><button type="button" data-coop-join>加入房间</button></div></article>
      <article class="coop-panel coop-rank-summary"><span class="coop-kicker">02 / CURRENT RATING</span><div class="coop-rank-top"><div><small>当前协同段位</small><h3>${rank[0]}</h3><b>${rating.toLocaleString()} <small>CR</small></b><small>协同凭证 CC：${credits.toLocaleString()}</small><button type="button" class="coop-match-action" data-coop-shop-open>进入协同商城 ↗</button></div></div><div class="coop-rank-progress"><i style="width:${Math.max(0,Math.min(100,(rating-(rank[1]))/((RANKS[RANKS.findIndex(x=>x[0]===rank[0])+1]?.[1]??5000)-rank[1])*100))}%"></i></div><small class="coop-rank-next">${RANKS.find(x=>x[1]>rating)?`距离下一段位还需 ${(RANKS.find(x=>x[1]>rating)[1]-rating).toLocaleString()} CR`:'已达到当前最高段位'}</small></article></div><section class="coop-panel coop-leaderboard-panel"><div class="coop-room-heading"><div><span class="coop-kicker">03 / GLOBAL RANKING</span><h3>协同排行榜</h3></div><button type="button" data-coop-leaderboard>刷新榜单</button></div><div data-coop-leaderboard-body class="coop-leaderboard-body"><p>完成协同挑战后，将在此显示 CR 排名。</p></div></section>
      <div class="coop-rules-modal" data-coop-rules-modal hidden><div class="coop-rules-backdrop" data-coop-rules-close></div><section class="coop-rules-dialog" role="dialog" aria-modal="true" aria-label="零域协同详细规则"><button class="coop-rules-close" type="button" data-coop-rules-close aria-label="关闭">×</button><span class="coop-kicker">PROTOCOL 004 / RULEBOOK</span><h3>零域协同 · 详细规则</h3><div class="coop-rules-content"><h4>房间与队伍</h4><p>房间支持 2–4 名玩家。房主创建房间后分享 6 位数字房间码；房间处于等待状态时，其他玩家可使用房间码加入。房间人数达到上限后将无法继续加入。</p><h4>段位与 CR</h4><p>协同评级经验（CR）用于计算段位。段位按累计 CR 判定，达到门槛后自动晋升；当前段位只显示在协同主页。</p><div class="coop-rule-ranks">${RANKS.map(r=>`<div><span>${escapeHtml(r[0])}</span><b>${r[1].toLocaleString()} CR</b></div>`).join('')}</div><h4>匹配与作战流程</h4><p>快速匹配会优先寻找仍在等待且未满员的公开房间；若暂时没有合适房间，会为你建立新房间。匹配成功后进入等待房间，后续准备、选角与战斗流程以房间内开放的功能为准。</p><h4>战斗规则</h4><p>全员完成 PICK 后，每位玩家独立挑战同一 BOSS，单局限时 180 秒。击败者按用时排名，未击败者按有效伤害排名。结果由 Supabase RPC 记录并统一结算。</p><h4>协同凭证 CC</h4><p>CC 为独立协同凭证，规划用于后续协同奖励与兑换内容。当前版本尚未开放兑换。</p><h4>当前开放范围</h4><p>已接入房间、BOSS 投票、BAN/PICK、独立 BOSS 战、180 秒计时、战斗结果提交、CR/CC 结算与协同排行榜。</p></div></section></div>
    </section>`;
    $('[data-coop-leaderboard]',root)?.addEventListener('click',()=>loadLeaderboard(root));
    $('[data-coop-shop-open]',root)?.addEventListener('click',()=>{location.hash='#/coop-shop';});
    loadLeaderboard(root).catch(()=>{});
    $('[data-coop-create]',root).addEventListener('click',()=>createRoom(root));
    $('[data-coop-match]',root).addEventListener('click',()=>quickMatch(root));
    $('[data-coop-join]',root).addEventListener('click',()=>joinRoom(root));
    $('[data-coop-rules]',root).addEventListener('click',()=>{const m=$('[data-coop-rules-modal]',root);m.hidden=false;});
    root.querySelectorAll('[data-coop-rules-close]').forEach(el=>el.addEventListener('click',()=>{$('[data-coop-rules-modal]',root).hidden=true;}));
  }
  async function loadLeaderboard(root){const target=root.querySelector('[data-coop-leaderboard-body]');if(!target)return;try{const {client}=await api();const {data,error}=await client.rpc('coop_get_leaderboard',{p_limit:30});if(error)throw error;target.innerHTML=(data||[]).length?`<div class="coop-leaderboard-list">${data.map((r,i)=>`<div class="coop-leaderboard-row"><b>${i+1}</b><strong>${escapeHtml(r.nickname||'同步者')}</strong><span>${escapeHtml(r.rank_name||'零域见习')}</span><em>${Number(r.cr||0).toLocaleString()} CR</em><small>${Number(r.wins||0)} 胜 / ${Number(r.matches||0)} 场</small></div>`).join('')}</div>`:'<p>暂无已结算的协同战绩。</p>';}catch(e){target.textContent=`排行榜暂不可用：${e.message}`;}}
  function showMessage(root,message) { const el=$('.coop-message',root); if(el) el.textContent=message; else { const p=document.createElement('p');p.className='coop-message';p.textContent=message;root.prepend(p); } }
  async function createRoom(root) {
    const createButton=$('[data-coop-create]',root);
    const matchButton=$('[data-coop-match]',root);
    try {
      if(createButton){createButton.disabled=true;createButton.textContent='正在建立链路…';}
      if(matchButton) matchButton.disabled=true;
      const {client}=await api();
      const capacity=Number($('[data-coop-capacity]',root)?.value||4);
      if(![2,3,4].includes(capacity)) throw new Error('房间人数设置无效。');
      const {data,error}=await client.rpc('coop_create_room',{p_capacity:capacity});
      if(error) throw new Error(error.message||'服务器拒绝创建房间');
      const room=Array.isArray(data)?data[0]:data;
      const roomId=room?.room_id||room?.id;
      const roomCode=String(room?.room_code||room?.code||'').trim();
      if(!roomId||!/^\d{6}$/.test(roomCode)) throw new Error('服务端返回的房间信息不完整。请在 Supabase 执行最新协同 SQL。');
      await renderRoom(root,roomId,roomCode);
      showMessage(root,`房间创建成功，房间码：${roomCode}。`);
    } catch(e) { showMessage(root,`创建房间失败：${e?.message||String(e)}`); }
    finally {const b=$('[data-coop-create]',root);if(b){b.disabled=false;b.innerHTML='<span>＋</span> 创建协同房间 <i>↗</i>';}if(matchButton)matchButton.disabled=false;}
  }
  async function quickMatch(root) {
    const matchButton=$('[data-coop-match]',root), createButton=$('[data-coop-create]',root);
    try {
      if(matchButton){matchButton.disabled=true;matchButton.textContent='正在搜索队伍…';}
      if(createButton)createButton.disabled=true;
      const {client}=await api();
      const {data,error}=await client.rpc('coop_quick_match');
      if(error) throw new Error(error.message||'匹配请求失败');
      const room=Array.isArray(data)?data[0]:data;
      const roomId=room?.room_id||room?.id, roomCode=String(room?.room_code||room?.code||'').trim();
      if(!roomId||!/^\d{6}$/.test(roomCode)) throw new Error('匹配服务返回的房间信息不完整，请更新 Supabase 协同迁移。');
      await renderRoom(root,roomId,roomCode);
      showMessage(root,'匹配成功，已进入协同房间。');
    } catch(e) {showMessage(root,`匹配失败：${e?.message||String(e)}`);}
    finally {const b=$('[data-coop-match]',root);if(b){b.disabled=false;b.innerHTML='快速匹配 <i>⌁</i>';}if(createButton)createButton.disabled=false;}
  }
  async function joinRoom(root) {
    try {
      const code=$('[data-coop-join]',root)?.parentElement.querySelector('input')?.value.trim();
      if(!/^\d{6}$/.test(code||'')) throw new Error('请输入6位数字房间码。');
      const {client}=await api();
      const {data,error}=await client.rpc('coop_join_room',{p_room_code:code});
      if(error) throw error;
      const room=Array.isArray(data)?data[0]:data;
      showMessage(root,'已成功加入房间。');
      await renderRoom(root,room.room_id || room.id,code);
    } catch(e) { showMessage(root,`加入房间失败：${e.message}`); }
  }
  async function cleanupRoomWatch(root, client) {
    if (root._coopHeartbeat) { clearInterval(root._coopHeartbeat); root._coopHeartbeat = null; }
    if (root._coopVoteClock) { clearInterval(root._coopVoteClock); root._coopVoteClock = null; }
    if (root._coopPhaseClock) { clearInterval(root._coopPhaseClock); root._coopPhaseClock = null; }
    if (root._coopChannel && client) { await client.removeChannel(root._coopChannel); root._coopChannel = null; }
  }
  async function roomAction(root, roomId, rpc, args={}) {
    const {client}=await api();
    const {error}=await client.rpc(rpc,{p_room_id:roomId,...args});
    if(error) throw error;
    return client;
  }
  async function renderRoom(root,roomId,code) {
    const {client,user}=await api();
    const {data:roomData,error:roomError}=await client.from('coop_rooms').select('capacity,status,owner_id,phase_data').eq('id',roomId).maybeSingle();
    if(roomError) throw roomError;
    if(!roomData) throw new Error('房间不存在或你已失去访问权限。');
    const {data,error}=await client.from('coop_room_members').select('user_id,nickname,avatar,is_ready,joined_at,last_seen_at').eq('room_id',roomId).order('joined_at');
    if(error) throw error;
    const members=data||[];
    let battleScores=[];if(['character_picked','battle_completed'].includes(roomData.phase_data?.phase)){const q=await client.from('coop_battle_scores').select('user_id,damage,victory,duration_seconds,final_rank,cr_awarded,cc_awarded,completed_at').eq('room_id',roomId).order(roomData.phase_data?.phase==='battle_completed'?'final_rank':'damage',{ascending:roomData.phase_data?.phase==='battle_completed'});if(!q.error)battleScores=q.data||[];}
    const isOwner=roomData.owner_id===user.id;
    const me=members.find(m=>m.user_id===user.id);
    const waiting=roomData.status==='waiting';
    const online=m=>m.last_seen_at && (Date.now()-new Date(m.last_seen_at).getTime())<45000;
    const memberHtml=members.map(m=>{
      const a=String(m.avatar||'◈');
      const avatar=/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(a)&&a.length<=24000?`<img src="${escapeHtml(a)}" alt="">`:escapeHtml(a);
      const owner=m.user_id===roomData.owner_id;
      return `<div class="coop-member ${m.user_id===user.id?'is-self':''}"><span class="coop-avatar small">${avatar}</span><b>${escapeHtml(m.nickname||'同步者')}${m.user_id===user.id?'（你）':''}</b><span class="coop-member-tags">${owner?'<em class="coop-owner-tag">房主</em>':''}<em class="coop-presence ${online(m)?'is-online':'is-offline'}">${online(m)?'在线':'暂离'}</em></span><small class="coop-ready-state ${m.is_ready?'is-ready':''}">${m.is_ready?'已准备':'未准备'}</small></div>`;
    }).join('');
    const phase=roomData.phase_data?.phase||'';
    const phaseData=roomData.phase_data||{};
    const candidates=Array.isArray(phaseData.boss_candidates)?phaseData.boss_candidates:[];
    const votes=phaseData.boss_votes&&typeof phaseData.boss_votes==='object'?phaseData.boss_votes:{};
    const myVote=votes[user.id]||'';
    const voteCount=Object.keys(votes).length;
    const deadline=phaseData.vote_deadline?new Date(phaseData.vote_deadline).getTime():0;
    const secondsLeft=Math.max(0,Math.ceil((deadline-Date.now())/1000));
    const voteCounts=Object.fromEntries(candidates.map(c=>[c.id,Object.values(votes).filter(v=>v===c.id).length]));
    let phasePanel='';
    if(phase==='boss_vote') {
      phasePanel=`<div class="coop-vote-panel"><div class="coop-vote-heading"><div><span class="coop-kicker">PHASE 02 / BOSS SELECTION</span><h4>选择本次协同目标</h4></div><b class="coop-vote-clock" data-coop-vote-clock>${secondsLeft}s</b></div><p>每位成员拥有一票，可在倒计时结束前修改。全员投票后立即结算；超时则按当前票数结算。</p><div class="coop-vote-progress"><span>已投票 ${voteCount} / ${members.length}</span><i><span style="width:${members.length?Math.min(100,voteCount/members.length*100):0}%"></span></i></div><div class="coop-boss-options">${candidates.map(c=>`<button type="button" class="coop-boss-option ${myVote===c.id?'is-voted':''}" data-coop-vote="${escapeHtml(c.id)}" ${secondsLeft<=0?'disabled':''}><span class="coop-boss-option-top"><b>${escapeHtml(c.name)}</b><em>${voteCounts[c.id]||0} 票</em></span><small>${escapeHtml(c.subtitle||'')}</small><p>${escapeHtml(c.description||'')}</p><span class="coop-vote-choice">${myVote===c.id?'已选择 ✓':'投票选择'}</span></button>`).join('')}</div><small class="coop-vote-footnote">平票时按本房间生成的候选顺序优先决定，所有玩家看到相同结果。</small></div>`;
    } else if(phase==='boss_selected') {
      const winner=candidates.find(c=>c.id===phaseData.boss_id);
      phasePanel=`<div class="coop-phase-placeholder coop-vote-result"><span class="coop-kicker">BOSS SELECTION / LOCKED</span><h4>目标已确定</h4><strong>${escapeHtml(winner?.name||phaseData.boss_id||'未知目标')}</strong><p>${escapeHtml(winner?.description||'队伍已完成 BOSS 投票。')}</p><small>下一阶段：角色 BAN / PICK</small></div>`;
    } else if(roomData.status==='voting') {
      phasePanel=`<div class="coop-phase-placeholder"><span class="coop-kicker">CO-OP PROTOCOL</span><h4>协同流程状态异常</h4><p>当前房间阶段数据不完整，请刷新大厅；若持续出现，请联系管理员检查迁移。</p></div>`;
    } else {
      phasePanel=`<div class="coop-room-controls"><button type="button" class="coop-ready-button ${me?.is_ready?'is-ready':''}" data-coop-ready>${me?.is_ready?'取消准备':'准备'}</button>${isOwner?`<button type="button" class="coop-start-button" data-coop-start ${members.length<2||members.some(m=>!m.is_ready)?'disabled':''}>开始协同</button>`:`<p class="coop-room-hint">等待房主开始协同。全员准备后即可启动。</p>`}<button type="button" class="coop-leave-button" data-coop-leave>离开房间</button></div>`;
    }
    const ownedRoster = (window.nullcoreGetOwnedCoopRoster?.() || []).filter(c=>c && c.id);
    const catalog = (window.nullcoreGetCoopCharacterCatalog?.() || ownedRoster).filter(c=>c && c.id);
    const characterById = Object.fromEntries(catalog.map(c=>[c.id,c]));
    const bans = phaseData.character_bans && typeof phaseData.character_bans==='object' ? phaseData.character_bans : {};
    const myBan = bans[user.id] || '';
    const banCount = Object.keys(bans).length;
    const banDeadline = phaseData.ban_deadline ? new Date(phaseData.ban_deadline).getTime() : 0;
    const banSeconds = Math.max(0,Math.ceil((banDeadline-Date.now())/1000));
    const picks = phaseData.character_picks && typeof phaseData.character_picks==='object' ? phaseData.character_picks : {};
    const myPick = picks[user.id] || '';
    const pickCount = Object.keys(picks).length;
    const pickDeadline = phaseData.pick_deadline ? new Date(phaseData.pick_deadline).getTime() : 0;
    const pickSeconds = Math.max(0,Math.ceil((pickDeadline-Date.now())/1000));
    const bannedIds = [...new Set(Object.values(bans))];
    const bossRevealDeadline = phaseData.boss_reveal_deadline ? new Date(phaseData.boss_reveal_deadline).getTime() : 0;
    const banRevealDeadline = phaseData.ban_reveal_deadline ? new Date(phaseData.ban_reveal_deadline).getTime() : 0;
    const revealDeadline = phase==='boss_reveal' ? bossRevealDeadline : banRevealDeadline;
    const revealSeconds = Math.max(0,Math.ceil((revealDeadline-Date.now())/1000));
    const voteScreen = phase==='boss_vote';
    const bossRevealScreen = phase==='boss_reveal';
    const banScreen = phase==='character_ban';
    const banRevealScreen = phase==='character_ban_reveal';
    const pickScreen = phase==='character_pick';
    const pickedScreen = phase==='character_picked';
    const completedScreen = phase==='battle_completed';
    const activePhaseScreen = voteScreen || bossRevealScreen || banScreen || banRevealScreen || pickScreen || pickedScreen || completedScreen;
    if(activePhaseScreen) {
      const winner=candidates.find(c=>c.id===phaseData.boss_id);
      const stageTitle=voteScreen?'锁定协同目标':bossRevealScreen?'目标已锁定':banScreen?'角色禁选协议':banRevealScreen?'禁选结果确认':pickScreen?'选择出战同步体':completedScreen?'协同战斗结算':'出战阵容已确定';
      const stageCode=voteScreen?'PHASE 02 / TARGET VOTE':bossRevealScreen?'TARGET / REVEALED':banScreen?'PHASE 03 / CHARACTER BAN':banRevealScreen?'BAN / REVEALED':pickScreen?'PHASE 04 / CHARACTER PICK':completedScreen?'RAID / SETTLED':'PICK / LOCKED';
      const stageBody=voteScreen?'选择本次要挑战的 BOSS。所有成员共享候选池与实时票数。':bossRevealScreen?'本局协同目标已经确定。请确认目标信息，禁选阶段即将开始。':banScreen?'每位成员从自己已拥有的同步体中禁用一名角色；同一角色允许被多人重复禁用。':banRevealScreen?'本局所有玩家的 BAN 结果如下。确认禁选名单后，将进入出战角色选择。':pickScreen?'从你已拥有且未被本局 BAN 的同步体中，选择一名角色作为本局出战角色。不同玩家可以选择相同角色。':completedScreen?'所有成员均已完成独立挑战，本局 CR / CC 已结算。':'本局出战角色选择结果已锁定。';
      const bossCard=`<div class="coop-target-confirm"><span>SELECTED TARGET</span><strong>${escapeHtml(winner?.name||phaseData.boss_id||'未知目标')}</strong><p>${escapeHtml(winner?.description||'队伍投票已完成。')}</p></div>`;
      const voteCards=`<div class="coop-boss-options">${candidates.map((c,i)=>`<button type="button" class="coop-boss-option ${myVote===c.id?'is-voted':''}" data-coop-vote="${escapeHtml(c.id)}" ${secondsLeft<=0?'disabled':''}><span class="coop-option-index">0${i+1}</span><span class="coop-boss-option-top"><b>${escapeHtml(c.name)}</b><em>${voteCounts[c.id]||0} 票</em></span><small>${escapeHtml(c.subtitle||'')}</small><p>${escapeHtml(c.description||'')}</p><span class="coop-vote-choice">${myVote===c.id?'已选择 ✓':'选择目标'}</span></button>`).join('')}</div>`;
      const banCards=`<div class="coop-ban-grid">${ownedRoster.map(c=>`<button type="button" class="coop-ban-card ${myBan===c.id?'is-banned':''}" data-coop-ban="${escapeHtml(c.id)}" ${myBan?'disabled':''}><span>${escapeHtml(c.rarity||'SYNC')}</span><strong>${escapeHtml(c.name)}</strong><small>${escapeHtml(c.en||c.role||'')}</small><em>${myBan===c.id?'已提交禁用':'BAN 此同步体'}</em></button>`).join('')||'<p class="coop-room-hint">未能读取已拥有同步体，请返回大厅刷新存档后重试。</p>'}</div>`;
      const banRevealCards=`<div class="coop-result-grid">${members.map(m=>{const id=bans[m.user_id];const c=characterById[id];return `<article class="coop-result-card"><small>${escapeHtml(m.nickname||'同步者')}${m.user_id===user.id?'（你）':''}</small><strong>${escapeHtml(c?.name||id||'未提交 BAN')}</strong><em>${escapeHtml(c?.en||'BAN')}</em></article>`;}).join('')}</div>`;
      const availableRoster=ownedRoster.filter(c=>!bannedIds.includes(c.id));
      const pickCards=`<div class="coop-pick-grid">${availableRoster.map(c=>`<button type="button" class="coop-pick-card ${myPick===c.id?'is-picked':''}" data-coop-pick="${escapeHtml(c.id)}" ${myPick?'disabled':''}><span>${escapeHtml(c.rarity||'SYNC')}</span><strong>${escapeHtml(c.name)}</strong><small>${escapeHtml(c.en||'')}</small><em>${myPick===c.id?'已锁定 ✓':'选择出战'}</em></button>`).join('')||'<p class="coop-room-hint">当前账号没有可选同步体（已拥有角色均被 BAN 或库存未加载）。</p>'}</div>`;
      const myBattleScore=battleScores.find(r=>r.user_id===user.id);const liveBattleCards=`<div class="coop-result-grid">${members.map(m=>{const r=battleScores.find(x=>x.user_id===m.user_id);return `<article class="coop-result-card"><small>${escapeHtml(m.nickname||'同步者')}</small><strong>${r?.completed_at?(r.victory?'已击败 BOSS':'挑战结束'):'尚未完成'}</strong><em>${Number(r?.damage||0).toLocaleString()} 伤害</em>${r?.final_rank?`<small>#${r.final_rank} · CR +${r.cr_awarded} / CC +${r.cc_awarded}</small>`:''}</article>`;}).join('')}</div>`;const pickedCards=`<div class="coop-result-grid">${members.map(m=>{const id=picks[m.user_id];const c=characterById[id];return `<article class="coop-result-card"><small>${escapeHtml(m.nickname||'同步者')}${m.user_id===user.id?'（你）':''}</small><strong>${escapeHtml(c?.name||id||'未选择')}</strong><em>${escapeHtml(c?.en|| (id?'PICKED':'NO PICK'))}</em></article>`;}).join('')}</div>${liveBattleCards}<button type="button" class="coop-primary-action" data-coop-launch ${!myPick||myBattleScore?.completed_at?'disabled':''}>${myBattleScore?.completed_at?'你已完成本局':'进入我的 BOSS 挑战 ↗'}</button><p class="coop-room-hint">每位玩家独立挑战同一目标，限时 180 秒。已完成挑战后可返回此处查看队友的完成状态与伤害进度（不提供实时战斗画面）。</p>`;
      const resultCards=`<div class="coop-result-grid">${battleScores.map((r)=>{const m=members.find(x=>x.user_id===r.user_id);return `<article class="coop-result-card"><small>#${r.final_rank||'-'} · ${escapeHtml(m?.nickname||'同步者')}</small><strong>${r.victory?'BOSS 已击败':'挑战结束'}</strong><em>${Number(r.damage||0).toLocaleString()} 伤害 · ${Number(r.duration_seconds||0)} 秒</em><small>CR +${r.cr_awarded||0} · CC +${r.cc_awarded||0}</small></article>`;}).join('')}</div>`;
      const cards=completedScreen?resultCards:voteScreen?voteCards:bossRevealScreen?bossCard:banScreen?banCards:banRevealScreen?banRevealCards:pickScreen?pickCards:pickedCards;
      root.innerHTML=`<section class="coop-phase-screen coop-phase-enter"><header class="coop-phase-top"><span>NULL//CORE · ZERO FIELD CO-OP</span><button type="button" data-coop-leave>离开房间</button></header><div class="coop-phase-main"><div class="coop-phase-eyebrow">${stageCode}</div><h2>${stageTitle}</h2><p class="coop-phase-intro">${stageBody}</p><div class="coop-phase-team"><span>小队 ${members.length}/${roomData.capacity||4}</span><span>${members.map(m=>escapeHtml(m.nickname||'同步者')).join(' / ')}</span><span>房间码 ${escapeHtml(code||'------')}</span></div>${voteScreen?`<div class="coop-vote-progress"><span>已投票 ${voteCount} / ${members.length}</span><i><span style="width:${members.length?Math.min(100,voteCount/members.length*100):0}%"></span></i><b class="coop-vote-clock" data-coop-vote-clock>${secondsLeft}s</b></div>`:''}${bossRevealScreen||banRevealScreen?`<div class="coop-vote-progress"><span>${bossRevealScreen?'下一阶段：角色 BAN':'下一阶段：角色 PICK'}</span><i><span style="width:${Math.max(0,Math.min(100,(8-revealSeconds)/8*100))}%"></span></i><b class="coop-vote-clock" data-coop-reveal-clock>${revealSeconds}s</b></div>`:''}${banScreen?`<div class="coop-vote-progress"><span>已完成 BAN ${banCount} / ${members.length}</span><i><span style="width:${members.length?Math.min(100,banCount/members.length*100):0}%"></span></i><b class="coop-vote-clock" data-coop-ban-clock>${banSeconds}s</b></div><p class="coop-ban-current">${myBan?`你已禁用：${escapeHtml(characterById[myBan]?.name||myBan)}`:'请选择一名已拥有同步体。提交后不可更改。'}</p>`:''}${pickScreen?`<div class="coop-vote-progress"><span>已完成 PICK ${pickCount} / ${members.length}</span><i><span style="width:${members.length?Math.min(100,pickCount/members.length*100):0}%"></span></i><b class="coop-vote-clock" data-coop-pick-clock>${pickSeconds}s</b></div><p class="coop-ban-current">${myPick?`你已选择：${escapeHtml(characterById[myPick]?.name||myPick)}（不可更改）`:'请选择一名未被 BAN 的已拥有同步体。'}</p>`:''}${cards}<small class="coop-vote-footnote">${voteScreen?'全员投票后立即结算；超时按当前票数结算，平票按候选顺序决定。':banScreen?'BAN 仅对本局生效，不会影响账号角色库存。每位玩家独立禁用一名角色。':pickScreen?'PICK 仅限个人已拥有角色；BAN 名单对全队生效，但不同玩家可以选择相同角色。超时未选者会标记为未选择。':''}</small></div></section>`;
    } else {
      root.querySelector('.coop-columns').innerHTML=`<article class="coop-panel coop-room-panel coop-room-panel-wide"><div class="coop-room-heading"><div><span class="coop-kicker">ROOM / PREPARATION PHASE</span><h3>协同准备大厅</h3></div><span class="coop-room-live"><i></i>WAITING</span></div><div class="coop-room-state"><span>等待队伍集结</span><b>${members.length} / ${roomData.capacity||4} 人</b></div><div class="coop-room-code">${escapeHtml(code||'------')}</div><button type="button" data-coop-copy>复制房间码</button><div class="coop-members">${memberHtml||'等待其他玩家加入…'}</div><div class="coop-lobby-progress"><div><span>队伍准备进度</span><b>${members.filter(m=>m.is_ready).length} / ${members.length}</b></div><i><span style="width:${members.length?members.filter(m=>m.is_ready).length/members.length*100:0}%"></span></i></div>${phasePanel}<button type="button" class="coop-leave-button" data-coop-leave>离开房间</button><p class="coop-room-hint">成员在线状态根据最近心跳更新。房主离开时，系统会自动移交房主权限。</p><button type="button" data-coop-refresh>刷新大厅</button></article>`;
    }
    root.querySelector('[data-coop-copy]')?.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(String(code||''));showMessage(root,'房间码已复制。');}catch{showMessage(root,'复制失败，请手动记录房间码。');}});
    root.querySelector('[data-coop-refresh]')?.addEventListener('click',()=>renderRoom(root,roomId,code).catch(e=>showMessage(root,e.message)));
    root.querySelector('[data-coop-ready]')?.addEventListener('click',async()=>{
      const button=root.querySelector('[data-coop-ready]'); if(button)button.disabled=true;
      try { await roomAction(root,roomId,'coop_set_ready',{p_ready:!me?.is_ready}); await renderRoom(root,roomId,code); }
      catch(e){showMessage(root,`修改准备状态失败：${e.message}`);if(button)button.disabled=false;}
    });
    root.querySelector('[data-coop-start]')?.addEventListener('click',async()=>{
      const button=root.querySelector('[data-coop-start]');if(button)button.disabled=true;
      try { await roomAction(root,roomId,'coop_start_room'); await renderRoom(root,roomId,code);showMessage(root,'全员已集结，协同协议启动成功。'); }
      catch(e){showMessage(root,`无法开始协同：${e.message}`);if(button)button.disabled=false;}
    });
    root.querySelectorAll('[data-coop-vote]').forEach(button=>button.addEventListener('click',async()=>{
      const bossId=button.getAttribute('data-coop-vote');
      root.querySelectorAll('[data-coop-vote]').forEach(b=>b.disabled=true);
      try { const {client}=await api(); const {error}=await client.rpc('coop_vote_boss',{p_room_id:roomId,p_boss_id:bossId}); if(error) throw error; await renderRoom(root,roomId,code); }
      catch(e){const detail=[e?.message,e?.details,e?.hint,e?.code].filter(Boolean).join(' · ');showMessage(root,`投票失败：${detail||String(e)}`);root.querySelectorAll('[data-coop-vote]').forEach(b=>b.disabled=false);}
    }));
    root.querySelectorAll('[data-coop-ban]').forEach(button=>button.addEventListener('click',async()=>{
      const characterId=button.getAttribute('data-coop-ban');
      root.querySelectorAll('[data-coop-ban]').forEach(b=>b.disabled=true);
      try { const {client}=await api(); const {error}=await client.rpc('coop_submit_character_ban',{p_room_id:roomId,p_character_id:characterId}); if(error) throw error; await renderRoom(root,roomId,code); }
      catch(e){showMessage(root,`BAN 提交失败：${e.message}`);root.querySelectorAll('[data-coop-ban]').forEach(b=>b.disabled=false);}
    }));
    root.querySelector('[data-coop-launch]')?.addEventListener('click',()=>{try{if(!myPick)throw new Error('你尚未完成角色 PICK。');const cfg={roomId,bossId:phaseData.boss_id,characterId:myPick,startedAt:null};localStorage.setItem('nullcore.coop.battle.v1',JSON.stringify(cfg));window.__coopBattle=true;location.hash='#/battle';}catch(e){showMessage(root,e.message);}});
    root.querySelectorAll('[data-coop-pick]').forEach(button=>button.addEventListener('click',async()=>{
      const characterId=button.getAttribute('data-coop-pick');
      root.querySelectorAll('[data-coop-pick]').forEach(b=>b.disabled=true);
      try { const {client}=await api(); const {error}=await client.rpc('coop_submit_character_pick',{p_room_id:roomId,p_character_id:characterId}); if(error) throw error; await renderRoom(root,roomId,code); }
      catch(e){showMessage(root,`PICK 提交失败：${e.message}`);root.querySelectorAll('[data-coop-pick]').forEach(b=>b.disabled=false);}
    }));
    root.querySelector('[data-coop-leave]')?.addEventListener('click',async()=>{
      const button=root.querySelector('[data-coop-leave]');if(button)button.disabled=true;
      try { await roomAction(root,roomId,'coop_leave_room');await cleanupRoomWatch(root,client);await render(root,'已离开协同房间。'); }
      catch(e){showMessage(root,`离开房间失败：${e.message}`);if(button)button.disabled=false;}
    });
    await cleanupRoomWatch(root,client);
    if(phase==='boss_vote') {
      root._coopVoteClock=setInterval(async()=>{
        const remain=Math.max(0,Math.ceil((deadline-Date.now())/1000));
        const clock=root.querySelector('[data-coop-vote-clock]'); if(clock)clock.textContent=`${remain}s`;
        if(remain<=0){clearInterval(root._coopVoteClock);root._coopVoteClock=null;try{const {client}=await api();const {error}=await client.rpc('coop_finalize_boss_vote',{p_room_id:roomId});if(error)throw error;await renderRoom(root,roomId,code);}catch(e){showMessage(root,`投票结算失败：${e.message}`);}}
      },1000);
    }
    if(phase==='character_ban') {
      root._coopVoteClock=setInterval(async()=>{
        const remain=Math.max(0,Math.ceil((banDeadline-Date.now())/1000));
        const clock=root.querySelector('[data-coop-ban-clock]'); if(clock)clock.textContent=`${remain}s`;
        if(remain<=0){clearInterval(root._coopVoteClock);root._coopVoteClock=null;try{const {client}=await api();const {error}=await client.rpc('coop_finalize_character_bans',{p_room_id:roomId});if(error)throw error;await renderRoom(root,roomId,code);}catch(e){showMessage(root,`BAN 阶段结算失败：${e.message}`);}}
      },1000);
    }
    if(['boss_reveal','character_ban_reveal'].includes(phase)) {
      root._coopPhaseClock=setInterval(async()=>{
        const remain=Math.max(0,Math.ceil((revealDeadline-Date.now())/1000));
        const clock=root.querySelector('[data-coop-reveal-clock]'); if(clock)clock.textContent=`${remain}s`;
        if(remain<=0){clearInterval(root._coopPhaseClock);root._coopPhaseClock=null;try{const {client}=await api();const {error}=await client.rpc('coop_advance_intermission',{p_room_id:roomId});if(error)throw error;await renderRoom(root,roomId,code);}catch(e){showMessage(root,`阶段切换失败：${e.message}`);}}
      },1000);
    }
    if(phase==='character_pick') {
      root._coopPhaseClock=setInterval(async()=>{
        const remain=Math.max(0,Math.ceil((pickDeadline-Date.now())/1000));
        const clock=root.querySelector('[data-coop-pick-clock]'); if(clock)clock.textContent=`${remain}s`;
        if(remain<=0){clearInterval(root._coopPhaseClock);root._coopPhaseClock=null;try{const {client}=await api();const {error}=await client.rpc('coop_finalize_character_picks',{p_room_id:roomId});if(error)throw error;await renderRoom(root,roomId,code);}catch(e){showMessage(root,`PICK 阶段结算失败：${e.message}`);}}
      },1000);
    }
    const channel=client.channel(`coop-room-${roomId}`)
      .on('postgres_changes',{event:'*',schema:'public',table:'coop_room_members',filter:`room_id=eq.${roomId}`},()=>renderRoom(root,roomId,code).catch(e=>showMessage(root,e.message)))
      .on('postgres_changes',{event:'UPDATE',schema:'public',table:'coop_rooms',filter:`id=eq.${roomId}`},()=>renderRoom(root,roomId,code).catch(e=>showMessage(root,e.message)))
      .on('postgres_changes',{event:'*',schema:'public',table:'coop_battle_scores',filter:`room_id=eq.${roomId}`},()=>renderRoom(root,roomId,code).catch(e=>showMessage(root,e.message)))
      .subscribe();
    root._coopChannel=channel;
    root._coopHeartbeat=setInterval(()=>client.rpc('coop_room_heartbeat',{p_room_id:roomId}).then(({error})=>{if(error)showMessage(root,`房间连接异常：${error.message}`);}).catch(e=>showMessage(root,`房间连接异常：${e.message}`)),15000);
    if(!root._coopPagehideBound){root._coopPagehideBound=true;window.addEventListener('pagehide',()=>cleanupRoomWatch(root,client),{once:true});}
  }

  const SHOP_RANKS=[['零域见习',0],['协同新兵',100],['协同精锐',300],['零域先锋',600],['零域专家',1000],['零域统领',1600],['零域传奇',2400],['虚空冠冕',3500]];
  const SHOP_ITEMS=[
    {id:'beacon_r1',rank:0,name:'招募信标 ×160',desc:'补充 160 个招募信标。',cost:100,limit:2,kind:'beacon'},
    {id:'sr_select',rank:0,name:'SR 自选',desc:'从已开放的常驻 SR 同步体中选择一名。',cost:200,limit:1,kind:'character',rarity:'SR'},
    {id:'collaborator_permit',rank:0,name:'协同者',desc:'限定 SSR 角色兑换资格。角色本体将在后续版本设计；购买后获得协同者登记凭证。',cost:300,limit:1,kind:'permit'},
    {id:'beacon_r2',rank:1,name:'招募信标 ×160',desc:'补充 160 个招募信标。',cost:100,limit:2,kind:'beacon'},
    {id:'sr_core_select',rank:1,name:'SR 核心自选',desc:'从已拥有且核心未满阶的 SR 同步体中选择。',cost:150,limit:1,kind:'core',rarity:'SR'},
    {id:'beacon_r3',rank:2,name:'招募信标 ×160',desc:'补充 160 个招募信标。',cost:100,limit:3,kind:'beacon'},
    {id:'prism_elite_skin',rank:2,name:'棱镜·协同精锐',desc:'棱镜限定外观。',cost:350,limit:1,kind:'skin',skin:'prism'},
    {id:'coop_core_r3',rank:2,name:'协同者核心',desc:'协同者专属核心材料，角色推出后可使用。',cost:150,limit:1,kind:'coopcore'},
    {id:'beacon_r4',rank:3,name:'招募信标 ×160',desc:'补充 160 个招募信标。',cost:100,limit:3,kind:'beacon'},
    {id:'ssr_select',rank:3,name:'SSR 自选',desc:'从已开放的常驻 SSR 同步体中选择一名。',cost:350,limit:1,kind:'character',rarity:'SSR'},
    {id:'beacon_r5',rank:4,name:'招募信标 ×160',desc:'补充 160 个招募信标。',cost:100,limit:4,kind:'beacon'},
    {id:'ssr_core_select',rank:4,name:'SSR 核心自选',desc:'从已拥有且核心未满阶的 SSR 同步体中选择。',cost:250,limit:1,kind:'core',rarity:'SSR'},
    {id:'beacon_r6',rank:5,name:'招募信标 ×160',desc:'补充 160 个招募信标。',cost:100,limit:5,kind:'beacon'},
    {id:'judge_commander_skin',rank:5,name:'裁决者·零域统领',desc:'裁决者限定外观。',cost:500,limit:1,kind:'skin',skin:'judge'},
    {id:'coop_core_r6',rank:5,name:'协同者核心',desc:'协同者专属核心材料。',cost:150,limit:2,kind:'coopcore'},
    {id:'beacon_r7',rank:6,name:'招募信标 ×160',desc:'补充 160 个招募信标。',cost:100,limit:6,kind:'beacon'},
    {id:'ssr_select_r7',rank:6,name:'SSR 自选',desc:'从已开放的常驻 SSR 同步体中选择一名。',cost:350,limit:1,kind:'character',rarity:'SSR'},
    {id:'ssr_core_select_r7',rank:6,name:'SSR 核心自选',desc:'从已拥有且核心未满阶的 SSR 同步体中选择。',cost:250,limit:1,kind:'core',rarity:'SSR'},
    {id:'beacon_r8',rank:7,name:'招募信标 ×160',desc:'补充 160 个招募信标。',cost:100,limit:7,kind:'beacon'},
    {id:'mechanist_crown_skin',rank:7,name:'机械师·虚空冠冕',desc:'机械师限定外观。',cost:750,limit:1,kind:'skin',skin:'mechanist'},
    {id:'coop_core_r8',rank:7,name:'协同者核心',desc:'协同者专属核心材料。',cost:150,limit:2,kind:'coopcore'}
  ];
  const SHOP_CHARACTERS=[
    {id:'illusion',name:'幻影',rarity:'SR'},{id:'fractal',name:'分形',rarity:'SR'},{id:'comet',name:'流星',rarity:'SR'},{id:'samurai',name:'武者',rarity:'SR'},
    {id:'paradox',name:'悖论',rarity:'SSR'},{id:'mechanist',name:'机械师',rarity:'SSR'}
  ];
  async function renderShop(root,message=''){
    const {client,user}=await api();
    const [{data:stats,error:statsErr},{data:purchases,error:purchaseErr}]=await Promise.all([
      client.from('coop_player_stats').select('cr,cc').eq('user_id',user.id).maybeSingle(),
      client.from('coop_shop_purchases').select('item_id,quantity').eq('user_id',user.id)
    ]);
    if(statsErr)throw statsErr;if(purchaseErr)throw purchaseErr;
    const cr=Number(stats?.cr)||0,cc=Number(stats?.cc)||0,rankIndex=SHOP_RANKS.reduce((n,r,i)=>cr>=r[1]?i:n,0),rank=SHOP_RANKS[rankIndex][0];
    const bought=Object.fromEntries((purchases||[]).map(x=>[x.item_id,Number(x.quantity)||0]));
    root.innerHTML=`<section class="coop-terminal coop-shop-page"><header class="coop-hero"><span>NULL//CORE / CO-OP EXCHANGE</span><div class="coop-title-line"><h2>协同<span>商城</span></h2><span class="coop-online-mark">RANK UNLOCK</span></div><p>段位达到对应门槛后解锁商品。每件商品独立限购，购买记录与 CC 余额由服务器保存。</p><div class="coop-meta"><b>${rank}<small>当前段位</small></b><b>${cr.toLocaleString()}<small>CR</small></b><b>${cc.toLocaleString()}<small>CC 余额</small></b></div><button type="button" data-shop-back class="coop-match-action">← 返回协同大厅</button></header>${message?`<p class="coop-message" role="status">${escapeHtml(message)}</p>`:''}<div class="coop-shop-rank-track">${SHOP_RANKS.map((r,i)=>`<div class="${i<=rankIndex?'is-unlocked':''}"><b>${r[0]}</b><small>${r[1]} CR</small></div>`).join('')}</div><div class="coop-shop-grid">${SHOP_ITEMS.map(item=>{const unlocked=rankIndex>=item.rank,used=bought[item.id]||0,left=Math.max(0,item.limit-used);return `<article class="coop-shop-card ${unlocked?'':'is-locked'}"><div class="coop-shop-card-top"><span>${SHOP_RANKS[item.rank][0]} 解锁</span><b>${unlocked?(left?`剩余 ${left}/${item.limit}`:'已售罄'):'未解锁'}</b></div><h3>${item.name}</h3><p>${item.desc}</p>${['character','core'].includes(item.kind)?`<label class="coop-shop-select-label">${item.kind==='core'?'选择核心所属同步体':'选择同步体'}<select data-shop-choice="${item.id}"><option value="">${item.kind==='core'?'选择已拥有角色':'选择角色'}</option>${SHOP_CHARACTERS.filter(c=>c.rarity===item.rarity && (item.kind!=='core' || (()=>{try{const sv=JSON.parse(localStorage.getItem('nullcore.gacha.v1')||'{}');return ['prism','bulwark','singularity',...(sv.ownedCharacters||[])].includes(c.id)&&(Number(sv.coreLevels?.[c.id])||0)<5;}catch{return false;}})())).map(c=>`<option value="${c.id}">${c.name} · ${c.rarity}</option>`).join('')}</select></label>`:''}<div class="coop-shop-card-bottom"><strong>◈ ${item.cost} CC</strong><button type="button" data-shop-buy="${item.id}" ${!unlocked||!left?'disabled':''}>${!unlocked?'段位未达成':!left?'限购已达':'兑换'}</button></div></article>`;}).join('')}</div><p class="coop-shop-footnote">SR / SSR 自选仅包含常驻角色；已拥有的角色重复兑换将转化为对应核心。协同者角色尚未设计，当前「协同者」商品发放登记凭证，协同者核心作为独立材料保存。限定皮肤先记录解锁权，外观切换入口会随角色外观系统接入。</p></section>`;
    root.querySelector('[data-shop-back]')?.addEventListener('click',()=>{location.hash='#/coop';});
    root.querySelectorAll('[data-shop-buy]').forEach(btn=>btn.addEventListener('click',()=>purchaseShopItem(root,btn.dataset.shopBuy)));
  }
  async function purchaseShopItem(root,itemId){
    const item=SHOP_ITEMS.find(x=>x.id===itemId);if(!item)return;
    const btn=root.querySelector(`[data-shop-buy="${itemId}"]`);if(btn)btn.disabled=true;
    try{
      const choice=root.querySelector(`[data-shop-choice="${itemId}"]`)?.value||'';
      let selected=null;
      if(['character','core'].includes(item.kind)){
        selected=SHOP_CHARACTERS.find(c=>c.id===choice&&c.rarity===item.rarity);if(!selected)throw new Error('请先选择有效的同步体。');
        const saved=JSON.parse(localStorage.getItem('nullcore.gacha.v1')||'{}');const owned=new Set(['prism','bulwark','singularity',...(saved.ownedCharacters||[])]);
        if(item.kind==='core'&&(!owned.has(choice)||(Number(saved.coreLevels?.[choice])||0)>=5))throw new Error('核心自选只能选择已拥有且核心未满阶的同步体。');
      }
      const {client}=await api();const {data,error}=await client.rpc('coop_purchase_shop_item',{p_item_id:item.id});if(error)throw error;
      const result=Array.isArray(data)?data[0]:data;if(!result?.success)throw new Error(result?.message||'兑换未完成。');
      let saved=JSON.parse(localStorage.getItem('nullcore.gacha.v1')||'{}');
      saved.signalUnits=Math.max(0,Number(saved.signalUnits)||0);saved.ownedCharacters=Array.isArray(saved.ownedCharacters)?saved.ownedCharacters:[];saved.cores=saved.cores||{};saved.coreLevels=saved.coreLevels||{};
      if(item.kind==='beacon')saved.signalUnits+=160;
      else if(item.kind==='permit'){saved.coopVouchers=saved.coopVouchers||{};saved.coopVouchers.collaborator=(saved.coopVouchers.collaborator||0)+1;}
      else if(item.kind==='coopcore')saved.coopCores=(Number(saved.coopCores)||0)+1;
      else if(item.kind==='skin'){saved.coopSkins=saved.coopSkins||{};saved.coopSkins[item.skin]=true;saved.coopSkinEquipped=saved.coopSkinEquipped||{};saved.coopSkinEquipped[item.skin]=true;}
      else if(item.kind==='character'||item.kind==='core'){
        const already= ['prism','bulwark','singularity',...saved.ownedCharacters].includes(selected.id);
        if(item.kind==='core'||already)saved.cores[selected.id]=(Number(saved.cores[selected.id])||0)+1;
        else saved.ownedCharacters.push(selected.id);
      }
      localStorage.setItem('nullcore.gacha.v1',JSON.stringify(saved));
      await renderShop(root,`兑换成功：${item.name}${selected?`（${selected.name}）`:''}。剩余 CC：${Number(result.cc_balance).toLocaleString()}`);
    }catch(e){await renderShop(root,`兑换失败：${e.message||String(e)}`).catch(()=>showMessage(root,`兑换失败：${e.message||String(e)}`));}
  }

  async function saveAccountProfile(nickname, avatar) {
    nickname=String(nickname||'').trim();
    if(nickname.length<2||nickname.length>16) throw new Error('昵称长度必须为2～16个字符。');
    if(/[\u0000-\u001f<>]/.test(nickname)) throw new Error('昵称包含不允许的字符。');
    if(typeof avatar!=='string'||(!['◈','◇','✦','⬡','⌘','✧','⚔','☄'].includes(avatar)&&!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(avatar))) throw new Error('头像格式无效。');
    if(avatar.length>24000) throw new Error('头像文件过大，请重新选择图片。');
    const next={nickname,avatar}; saveProfile(next);
    try { const {client}=await api(); const {error}=await client.rpc('coop_set_profile',{p_nickname:nickname,p_avatar:avatar}); if(error) throw error; return {synced:true}; }
    catch(error) { return {synced:false,error}; }
  }
  async function startBattleSession(){const cfg=(()=>{try{return JSON.parse(localStorage.getItem('nullcore.coop.battle.v1')||'{}')}catch{return {}}})();if(!cfg.roomId)return;const {client}=await api();const {error}=await client.rpc('coop_start_battle',{p_room_id:cfg.roomId,p_boss_id:cfg.bossId,p_character_id:cfg.characterId});if(error)throw error;}
  async function recordBattleResult(result){const cfg=(()=>{try{return JSON.parse(localStorage.getItem('nullcore.coop.battle.v1')||'{}')}catch{return {}}})();if(!cfg.roomId)return;const {client}=await api();const {error}=await client.rpc('coop_submit_battle_result',{p_room_id:cfg.roomId,p_boss_id:cfg.bossId,p_character_id:cfg.characterId,p_damage:Math.max(0,Math.floor(result.damage||0)),p_victory:!!result.victory,p_duration:Math.max(0,Math.min(180,Math.ceil(Number(result.duration)||0)))});if(error)throw error;return cfg;}
  async function recordBattleDamage(damage){const cfg=(()=>{try{return JSON.parse(localStorage.getItem('nullcore.coop.battle.v1')||'{}')}catch{return {}}})();if(!cfg.roomId)return;const now=Date.now();if(now-(window._coopDamageSyncAt||0)<5000)return;window._coopDamageSyncAt=now;const {client}=await api();const {error}=await client.rpc('coop_report_battle_damage',{p_room_id:cfg.roomId,p_damage:Math.max(0,Math.floor(damage||0))});if(error)throw error;}
  return {render,renderShop,saveAccountProfile,startBattleSession,recordBattleResult,recordBattleDamage};
})();
window.nullcoreCoop=COOP;
export default COOP;
