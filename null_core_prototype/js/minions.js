// NULL//CORE enemy roster v1. Uses the existing minion contract so all current
// targeting, damage, death effects and character skills continue to work.
const ROGUE_ENEMY_DEFS = {
  drifter:      { name: "游荡者", hp: 72, radius: 10, speed: 0,  color: "#ff9d57", fireRate: 2.0, damage: 7 },
  pulseCrawler: { name: "脉冲虫", hp: 58, radius: 9,  speed: 72, color: "#ff547c", fireRate: 2.8, damage: 9 },
  spikeTurret:  { name: "钉刺炮台", hp: 88, radius: 12, speed: 0, color: "#ffd166", fireRate: 1.55, damage: 8 },
  aegisWeaver:  { name: "织盾机", hp: 64, radius: 10, speed: 22, color: "#68e1fd", fireRate: 2.8, damage: 5 },
  phaseSkipper: { name: "影跃者", hp: 48, radius: 9,  speed: 42, color: "#bda4ff", fireRate: 2.25, damage: 7 },
  splinterMine: { name: "裂变雷", hp: 54, radius: 10, speed: 34, color: "#a6ff8f", fireRate: 99, damage: 0 },
  selfExploder: { name: "自爆者", hp: 38, radius: 11, speed: 118, color: "#ff654f", fireRate: 99, damage: 25 },
  prismWarden: { name: "棱镜守卫", hp: 920, radius: 23, speed: 25, color: "#6ce7ff", fireRate: 1.8, damage: 9 },
  riftHerald: { name: "裂隙牧者", hp: 820, radius: 21, speed: 18, color: "#bd8cff", fireRate: 1.7, damage: 8 },
  shadeHound: { name: "逐影猎犬", hp: 980, radius: 20, speed: 70, color: "#ff668a", fireRate: 2.4, damage: 12 },
  nullCartographer: { name: "零域测绘者", hp: 1050, radius: 22, speed: 15, color: "#77a7ff", fireRate: 2.1, damage: 8 },
  meltdownSeed: { name: "熔蚀核心", hp: 1250, radius: 24, speed: 0, color: "#ff9b55", fireRate: 1.6, damage: 10 },
};
const ROGUE_ELITES_BY_LAYER = { 1: ["prismWarden", "riftHerald"], 2: ["shadeHound", "nullCartographer"], 3: ["meltdownSeed"] };
const ROGUE_ELITE_BRIEFINGS = {
  prismWarden: "四座棱镜塔分别占据场地四角。每座存活的棱镜塔为本体提供 25% 免伤；摧毁棱镜塔可逐步解除防护。棱镜塔会交替发射半追踪弹幕、激光与扇形弹幕，本体也会释放圆形弹幕并周期性修复棱镜塔。",
  riftHerald: "裂隙召唤：裂隙牧者会持续召唤低阶单位，并在召唤物存活时获得护盾。优先清除召唤物再集中攻击本体。",
  shadeHound: "逐影猎犬会发射扇形弹幕，随后原地蓄力并高速追击 3 秒；冲刺结束后瘫痪 2 秒。趁其蓄力和瘫痪阶段输出。",
  nullCartographer: "零域测绘者固定在场地上方，受到两支测绘笔保护。击破左右两笔可令本体瘫痪 5 秒并解除无敌，此时本体受到双倍伤害；之后测绘笔会复活。笔灵被击败会削弱召唤它的笔。",
  meltdownSeed: "热量失控：核心热量持续上升，弹幕会随热量加速；达到过热阈值时释放大范围爆发。观察热量读数并保持距离。"
};
function isRogueWaveEncounter() { return game.mode === "rogue" && (game.rogueNodeType === "battle" || game.rogueNodeType === "elite"); }
function beginRogueEncounter() {
  if (!isRogueWaveEncounter() || game.rogueEncounterStarted) return;
  game.rogueEncounterStarted = true;
  game.rogueEncounterResolved = false;
  game.rogueWave = 0;
  game.rogueWaveTimer = 1.0;
  game.rogueKills = 0;
  game.rogueKillGoal = 18;
  game.rogueResolveTimer = 0;
  game.rogueSpawnTimer = 1.0;
  game.minions = [];
  game.enemyBullets = [];
  game.hazards = [];
  if (game.rogueNodeType === "elite") {
    const pool = ROGUE_ELITES_BY_LAYER[Math.min(3, Math.max(1, game.rogueLayer || 1))] || ROGUE_ELITES_BY_LAYER[1];
    // Use the elite selected on the route briefing screen; only roll here as a fallback.
    const eliteType = pool.includes(game.rogueEliteId) ? game.rogueEliteId : pool[Math.floor(Math.random() * pool.length)];
    const elite = spawnMinion(eliteType, { elite: true });
    if (!elite) {
      game.rogueEncounterResolved = true;
      addLog("错误：精英生成失败，请重启本次探索。");
      showToast("精英生成失败");
      return;
    }
    game.rogueEliteId = elite.type;
    const title = document.getElementById("combat-boss-title");
    if (title) title.innerHTML = `${elite.name} <span>ELITE · ${elite.type.toUpperCase()}</span>`;
    if (ui.enemyLabel) ui.enemyLabel.textContent = elite.name;
    const desc = document.getElementById("combat-boss-desc");
    if (desc) desc.textContent = ROGUE_ELITE_BRIEFINGS[elite.type] || elite.description || "精英异常体：观察攻击预警，寻找机制反制窗口。";
    if (ui.bossHealthBar) ui.bossHealthBar.style.width = "100%";
    if (ui.bossHealthText) ui.bossHealthText.textContent = `${elite.maxHp} / ${elite.maxHp}`;
    if (ui.phaseLabel) ui.phaseLabel.textContent = "精英机制 · 观察预警";
    addLog(`精英信号已确认：${elite.name}。击败目标以结束本房间。`);
  } else {
    game.rogueSpawnTimer = 1.2;
    addLog(`敌袭开始：持续增援已启动。目标：击败 ${game.rogueKillGoal} 个异常体。`);
  }
}
function spawnRogueWave() {
  // Compatibility shim for older callers: combat is now continuous, not discrete waves.
  const layer = Math.max(1, game.rogueLayer || 1);
  const pool = rogueEnemyPool();
  const roomCap = Math.min(8, 4 + layer);
  for (let i = 0; i < Math.min(2, roomCap - game.minions.filter(m => !m.dead && !m.isElite).length); i++) {
    spawnMinion(pool[Math.floor(Math.random() * pool.length)]);
  }
}
function rogueEnemyPool() {
  if (game.mode === "endless") { const t=game.endless?.runTime||0; return t<90?["drifter","pulseCrawler","spikeTurret","selfExploder"]:t<240?["drifter","pulseCrawler","spikeTurret","selfExploder","aegisWeaver","phaseSkipper"]:["pulseCrawler","spikeTurret","selfExploder","aegisWeaver","phaseSkipper","splinterMine"]; }
  if (game.mode !== "rogue") return ["drifter"];
  const layer = Math.max(1, game.rogueLayer || 1);
  const pool = ["drifter", "pulseCrawler", "spikeTurret", "selfExploder"];
  if (layer >= 2) pool.push("aegisWeaver", "phaseSkipper");
  if (layer >= 3) pool.push("splinterMine");
  return pool;
}
function spawnElitePart(parent, type, x, y, hp, name, color, radius = 13) {
  const part = { type, name, color, x, y, homeX:x, homeY:y, radius, hp, maxHp:hp,
    speed:0, damage:8, shootTimer:1.5, age:0, dead:false, spawnTimer:0, spawnDuration:0,
    isElite:false, isElitePart:true, parentElite:parent, shield:0, partTimer:rand(2.2,3.2),
    attackCycle:0, summonerPen:null };
  game.minions.push(part);
  window.recordEnemyEncounter?.(type);
  return part;
}
function spawnCartographerPens(parent) {
  const y = clamp(parent.y + 6, 60, game.height * .42);
  const offset = Math.min(92, game.width * .18);
  const left = spawnElitePart(parent, "cartographerPen", clamp(parent.x-offset, 35, game.width-35), y, 1500, "测绘笔·左", "#79c9ff", 15);
  const right = spawnElitePart(parent, "cartographerPen", clamp(parent.x+offset, 35, game.width-35), y, 1500, "测绘笔·右", "#a98cff", 15);
  left.penSide = "left"; right.penSide = "right";
  parent.cartographerPens = [left, right];
  parent.cartoVulnerable = false;
  parent.cartoPhaseTimer = 0;
}
function spawnPrismTowers(parent) {
  const padX = Math.max(38, Math.min(64, game.width * .08));
  const padY = Math.max(48, Math.min(70, game.height * .10));
  const positions = [[padX,padY],[game.width-padX,padY],[padX,game.height-padY],[game.width-padX,game.height-padY]];
  parent.prismTowers = positions.map((pos,i)=>spawnElitePart(parent,"prismTower",pos[0],pos[1],1000,`棱镜塔 ${i+1}`,"#70eaff",17));
  parent.prismHealTimer = 8;
  parent.prismRingTimer = 2.6;
}
function spawnMinion(type, options = {}) {
  const elite = !!options.elite;
  if (!game.boss || (!isRogueWaveEncounter() && game.mode !== "endless" && game.boss.transition !== "none") || game.minions.filter(m => !m.dead && m.hp > 0).length >= (elite ? (game.mode === "endless" ? 32 : 1) : (game.mode === "endless" ? 32 : isRogueWaveEncounter() ? 8 : (game.boss?.type === "refraction-judge" ? 15 : 6)))) return;
  const pool = rogueEnemyPool(), chosenType = type || pool[Math.floor(Math.random() * pool.length)];
  const def = ROGUE_ENEMY_DEFS[chosenType] || ROGUE_ENEMY_DEFS.drifter, b = game.boss;
  const side = Math.random() < .5 ? -1 : 1;
  const layerScale = 1 + Math.max(0, (game.rogueLayer || 1) - 1) * .14;
  // 精英使用独立倍率与完整元数据，不再被当作普通小怪初始化。
  const scale = elite ? (4.2 + Math.max(0, (game.rogueLayer || 1) - 1) * 1.0) : (game.mode === "rogue" ? layerScale : 1);
  const hp = Math.round(def.hp * (game.mode === "endless" ? (1 + Math.floor((game.endless?.runTime||0)/90)*.16) : scale));
  const m = { type: chosenType, name: def.name, description: ROGUE_ELITE_BRIEFINGS[chosenType] || "异常体：保持移动，观察其攻击节奏。", isElite: elite,
    color: def.color, x: clamp(b.x + side * rand(elite ? 105 : 65, elite ? 155 : 115), 30, game.width - 30),
    y: game.mode === "endless" ? clamp(game.player.y + (Math.random()<.5?-1:1)*rand(430,650), 40, (game.endlessWorldSize||6000)-40) : clamp(b.y + rand(35, elite ? 115 : 85), 35, game.height * .55), homeX: 0, homeY: 0,
    radius: elite ? def.radius * 1.9 : def.radius, hp: elite && game.mode === "endless" ? Math.round(hp*1.9) : hp, maxHp: elite && game.mode === "endless" ? Math.round(hp*1.9) : hp,
    shootTimer: rand(.7, 1.4), age: 0, dead: false, dashTimer: rand(2.2, 3.5), pulseTimer: 0, shield: 0,
    spawnTimer: elite ? 1.0 : .72, spawnDuration: elite ? 1.0 : .72, elitePatternTimer: 1.15, eliteAirstrikeTimer: 8.0, eliteAttackPhase: 0 };
  if (elite) { m.shootTimer = .55; m.shield = chosenType === "riftHerald" ? 1 : 0; m.name = def.name; m.description = ROGUE_ELITE_BRIEFINGS[chosenType] || "精英异常体：躲避弹幕与空袭，在攻击间隙反击。"; }
  if (game.mode === "endless") { const a=Math.random()*Math.PI*2, r=rand(430,650); m.x=clamp(game.player.x+Math.cos(a)*r,30,(game.endlessWorldSize||6000)-30); m.y=clamp(game.player.y+Math.sin(a)*r,30,(game.endlessWorldSize||6000)-30); m.spawnTimer=.35; m.spawnDuration=.35; if(elite){m.name=`精英·${def.name}`;m.radius*=1.2;} }
  if (elite && chosenType === "nullCartographer") { m.x = game.width * .5; m.y = Math.max(70, game.height * .17); m.homeX=m.x; m.homeY=m.y; m.radius=30; }
  if (elite && chosenType === "prismWarden") { m.x = game.width * .5; m.y = game.height * .43; m.homeX=m.x; m.homeY=m.y; m.radius=30; }
  if (elite && chosenType === "shadeHound") { m.radius=24; m.houndState="hunt"; m.houndTimer=2.6; }
  m.homeX = m.x; m.homeY = m.y; game.minions.push(m); window.recordEnemyEncounter?.(chosenType);
  if (elite && chosenType === "nullCartographer") spawnCartographerPens(m);
  if (elite && chosenType === "prismWarden") spawnPrismTowers(m);
  return m;
}
function endlessNearestEnemy(x=game.player?.x||0,y=game.player?.y||0){
  let best=null,bestD=Infinity;
  for(const m of game.minions||[]){if(!m||m.dead||m.hp<=0||(m.spawnTimer||0)>0)continue;const d=(m.x-x)**2+(m.y-y)**2;if(d<bestD){bestD=d;best=m;}}
  return best;
}
const ENDLESS_UPGRADES = [
  {id:"damage",title:"超频弹头",desc:"本体造成的伤害提高 18%。",apply:()=>{game.rogueBuild.damageMult=(game.rogueBuild.damageMult||1)+.18;}},
  {id:"fire",title:"相位连射器",desc:"攻击间隔缩短 12%。",apply:()=>{game.rogueBuild.fireRateMult=(game.rogueBuild.fireRateMult||1)*.88;}},
  {id:"speed",title:"轻相位框架",desc:"移动速度提高 22。",apply:()=>{game.player.speed+=22;}},
  {id:"maxhp",title:"核心扩容",desc:"最大生命 +20，并恢复 20 点生命。",apply:()=>{game.player.maxHp+=20;game.player.hp=Math.min(game.player.maxHp,game.player.hp+20);}},
  {id:"crit",title:"相位裂解",desc:"所有攻击额外造成 12% 伤害。",apply:()=>{game.rogueBuild.damageMult=(game.rogueBuild.damageMult||1)+.12;}},
  {id:"heal",title:"应急纳米群",desc:"立即恢复 30% 最大生命。",apply:()=>{game.player.hp=Math.min(game.player.maxHp,game.player.hp+game.player.maxHp*.3);}},
  {id:"drone",title:"无人机",desc:"获得一架自动追击无人机。无人机等级 +1。",apply:()=>{game.endless.items.drone=Math.min(5,(game.endless.items.drone||0)+1);}},
  {id:"shield",title:"折射盾",desc:"获得一面环绕盾，可阻挡并反弹敌方弹幕。",apply:()=>{game.endless.items.refractionShield=Math.min(3,(game.endless.items.refractionShield||0)+1);}},
  {id:"beacon",title:"回复信标",desc:"每 2 秒恢复 1 点生命；2级最大生命 +50%；3级改为每 1.5 秒回复，满血溢出转为护盾。",apply:()=>{const e=game.endless;e.items.beacon=Math.min(3,(e.items.beacon||0)+1);if(e.items.beacon===2){const p=game.player,bonus=Math.round(p.maxHp*.5);p.maxHp+=bonus;p.hp+=bonus;}}},
  {id:"pulse",title:"脉冲发生器",desc:"每 4 秒对附近敌人造成一次范围伤害。",apply:()=>{game.endless.items.pulse=(game.endless.items.pulse||0)+1;}},
  {id:"magnetDamage",title:"猎杀协议",desc:"击杀敌人额外获得 1 点经验，伤害提高 8%。",apply:()=>{game.endless.bonusXp=(game.endless.bonusXp||0)+1;game.rogueBuild.damageMult=(game.rogueBuild.damageMult||1)+.08;}}
];
function endlessLevelUp(extra=false){
  const e=game.endless;if(!e||e.pausedForChoice)return;e.level++;e.xp-=e.xpNext;e.xpNext=Math.floor(12+e.level*5+Math.pow(e.level,1.28)*1.6);e.levelUps=(e.levelUps||0)+1;game.paused=true;e.pausedForChoice=true;
  if(e.level>=e.eliteDue){e.eliteDue+=5;const eliteType=["shadeHound","riftHerald","meltdownSeed"][Math.min(2,Math.floor((e.level-1)/15))];const elite=spawnMinion(eliteType,{elite:true});e.elite=elite||null;if(elite){elite.isElite=true;elite.name=`等级 ${e.level} 精英 · ${elite.name}`;elite.hp=Math.round(elite.hp*(1+e.level*.08));elite.maxHp=elite.hp;addLog(`精英信号接近：${elite.name}。击败后获得额外升级！`);}}
  showEndlessUpgrade(extra?"精英讨伐奖励 · 额外升级":"等级提升 · 选择一项构筑强化");
}
function endlessEliteBonusLevel(){
  const e=game.endless;if(!e||e.pausedForChoice)return;
  e.level++;e.levelUps=(e.levelUps||0)+1;
  e.xpNext=Math.floor(12+e.level*5+Math.pow(e.level,1.28)*1.6);
  game.paused=true;e.pausedForChoice=true;
  showEndlessUpgrade("精英讨伐奖励 · 额外升级");
}
function showEndlessUpgrade(title){
  const ov=ui.rogue,grid=ov.querySelector(".rogue-choice-grid");grid.replaceChildren();ov.querySelector(".panel-kicker").textContent="ENDLESS BUILD / UPGRADE";ov.querySelector("h2").textContent=title;ov.querySelector("p").textContent=`等级 ${game.endless.level} · 选择一项强化。${game.endless.elite?"精英目标已进入地图，完成构筑后将继续战斗。":"装备可以重复升级，达到等级上限后不会再出现。"}`;
  const pool=ENDLESS_UPGRADES.filter(u=>u.id==="drone"?(game.endless.items.drone||0)<5:u.id==="shield"?(game.endless.items.refractionShield||0)<3:u.id==="beacon"?(game.endless.items.beacon||0)<3:true).sort(()=>Math.random()-.5).slice(0,3);
  pool.forEach(u=>{const b=document.createElement("button");b.className="rogue-choice";b.innerHTML=`<span class="choice-kicker">LEVEL ${String(game.endless.level).padStart(2,"0")} · BUILD MODULE</span><b>${u.title}</b><small>${u.desc}</small><span class="choice-action">选择并安装 ↗</span>`;b.addEventListener("click",()=>{u.apply();game.endless.pausedForChoice=false;ov.classList.add("hidden");document.querySelector(".arena-frame")?.classList.remove("rogue-map-open");game.paused=false;showToast(`${u.title} 已安装`);if(game.endless.xp>=game.endless.xpNext)endlessLevelUp(false);},{once:true});grid.append(b);});
  document.querySelector(".arena-frame")?.classList.add("rogue-map-open");setOverlay("rogue");
}
function updateEndlessMode(dt){
  const e=game.endless,p=game.player;if(!e||!p)return;e.runTime+=dt;e.spawnTimer-=dt;
  if(e.spawnTimer<=0&&game.minions.filter(m=>!m.dead&&m.hp>0).length<24){const alive=game.minions.filter(m=>!m.dead&&m.hp>0).length;const n=alive<9?2:1;for(let i=0;i<n;i++)spawnMinion();e.spawnTimer=Math.max(.55,1.45-e.runTime*.0015);}
  const world=game.endlessWorldSize||6000,oldX=game.camera?.x||0,oldY=game.camera?.y||0;
  const targetX=clamp(p.x-game.width/2,0,world-game.width),targetY=clamp(p.y-game.height/2,0,world-game.height);
  const follow=1-Math.exp(-dt*9);game.camera.x=oldX+(targetX-oldX)*follow;game.camera.y=oldY+(targetY-oldY)*follow;
  game.mouse.x+=game.camera.x-oldX;game.mouse.y+=game.camera.y-oldY;
  for(const m of game.minions){if(m.dead||m.hp<=0)continue;m.age=(m.age||0)+dt;if(m.spawnTimer>0){m.spawnTimer=Math.max(0,m.spawnTimer-dt);continue;}const def=ROGUE_ENEMY_DEFS[m.type]||ROGUE_ENEMY_DEFS.drifter;const dx=p.x-m.x,dy=p.y-m.y,d=Math.hypot(dx,dy)||1;const speed=m.isElite?Math.max(35,def.speed||35):Math.max(20,def.speed||42);if(m.type!=="spikeTurret"&&m.type!=="drifter"){m.x+=dx/d*speed*dt;m.y+=dy/d*speed*dt;}
    if(m.type==="selfExploder"){if(d<76){m.charge=(m.charge||0)+dt;if(m.charge>=.85){if(d<118)damagePlayer(22,m);game.hazards.push({type:"endless-pulse",x:m.x,y:m.y,radius:118,life:.45,maxLife:.45});m.dead=true;emitParticles(m.x,m.y,"#ff654f",22,160);continue;}}else m.charge=0;}
    m.shootTimer=(m.shootTimer||1)-dt;if(m.shootTimer<=0&&d<560&&def.damage>0){const a=Math.atan2(dy,dx),v=m.isElite?205:155;game.enemyBullets.push({x:m.x,y:m.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,radius:4,life:5,damage:def.damage,color:m.color,sourceMinion:m});m.shootTimer=m.isElite?1.55:(def.fireRate||2.4);}
    if(d<p.radius+m.radius+2&&game.invulnerable<=0){damagePlayer(m.isElite?16:8,m);game.invulnerable=.45;}
  }
  game.minions=game.minions.filter(m=>!m.dead||m.deathTimer>0);
  if(game.enemyBullets.length>180)game.enemyBullets.splice(0,game.enemyBullets.length-180);
  if(game.hazards.length>140)game.hazards.splice(0,game.hazards.length-140);
  if(game.particles.length>420)game.particles.splice(0,game.particles.length-420);
  if(e.items.beacon){e.healTimer=(e.healTimer||0)+dt;const interval=e.items.beacon>=3?1.5:2;if(e.healTimer>=interval){e.healTimer-=interval;const heal=1,missing=Math.max(0,p.maxHp-p.hp),restored=Math.min(missing,heal);p.hp+=restored;if(e.items.beacon>=3&&heal>restored)p.shield=(p.shield||0)+(heal-restored);}}
  if(e.items.drone){e.droneTimer=(e.droneTimer||0)-dt;if(e.droneTimer<=0){e.droneTimer=Math.max(.22,.95-(e.items.drone>=2?.18:0)-(e.items.drone>=4?.16:0));const target=endlessNearestEnemy(p.x,p.y);if(target){const n=e.items.drone>=3?2:1;for(let i=0;i<n;i++){const a=Math.atan2(target.y-p.y,target.x-p.x)+(i?0.12:-.12),dmg=(e.items.drone>=2?16:10)*(e.items.drone>=4?1.35:1);game.bullets.push({x:p.x,y:p.y,vx:Math.cos(a)*520,vy:Math.sin(a)*520,radius:e.items.drone>=5?5:3,life:1.6,damage:dmg*(game.rogueBuild.damageMult||1),color:"#8ceeff",endlessDrone:true,laser:e.items.drone>=5,pierce:e.items.drone>=5?99:0,hitTargets:[]});}}}}
  if(e.items.pulse){e.pulseTimer=(e.pulseTimer||0)-dt;if(e.pulseTimer<=0){e.pulseTimer=Math.max(1.35,3.6-e.items.pulse*.4);const radius=165+e.items.pulse*22;for(const m of game.minions){if(!m.dead&&m.hp>0&&(m.spawnTimer||0)<=0&&Math.hypot(m.x-p.x,m.y-p.y)<=radius)damageMinion(m,34*e.items.pulse*(game.rogueBuild.damageMult||1));}game.hazards.push({type:"endless-pulse",x:p.x,y:p.y,radius,life:.72,maxLife:.72});emitParticles(p.x,p.y,"#8ceeff",18,145);}}
  if(e.elite&&e.elite.dead){e.elite=null;addLog("精英目标已击破：额外升级已解锁。");endlessEliteBonusLevel();}
}
function updateMinions(dt) {
  const b = game.boss, p = game.player;
  if (!b || !p) return;
  if (game.mode === "endless") return;
  if (isRogueWaveEncounter()) {
    beginRogueEncounter();
    if (!game.rogueEncounterResolved) {
      const living = game.minions.filter(m => !m.dead && m.hp > 0);
      if (game.rogueNodeType === "elite") {
        if (living.length === 0) {
          game.rogueResolveTimer = (game.rogueResolveTimer ?? 0.95) - dt;
          if (game.rogueResolveTimer <= 0) {
            game.rogueEncounterResolved = true;
            game.enemyBullets = []; game.hazards = []; game.rogueHpCarry = p.hp;
            showToast("精英已讨伐"); addLog("精英残响消散，正在结算奖励。"); endRun(true); return;
          }
        } else game.rogueResolveTimer = 0.95;
      } else {
        game.rogueSpawnTimer = (game.rogueSpawnTimer ?? 1) - dt;
        const regularAlive = living.filter(m => !m.isElite).length;
        if (game.rogueKills >= game.rogueKillGoal) {
          // 达成击杀目标后停止增援，清掉残敌才结算。
          if (regularAlive === 0) {
            game.rogueResolveTimer = (game.rogueResolveTimer ?? 0.95) - dt;
            if (game.rogueResolveTimer <= 0) {
              game.rogueEncounterResolved = true;
              game.enemyBullets = []; game.hazards = []; game.rogueHpCarry = p.hp;
              showToast("敌袭已清除"); addLog("最后一个异常体的残响消散，正在结算奖励。"); endRun(true); return;
            }
          } else game.rogueResolveTimer = 0.95;
        } else if (game.rogueSpawnTimer <= 0 && living.length < 7) {
          const pool = rogueEnemyPool();
          const count = Math.min(2, 7 - living.length);
          for (let i = 0; i < count; i++) spawnMinion(pool[Math.floor(Math.random() * pool.length)]);
          game.rogueSpawnTimer = rand(1.45, 2.15);
          game.rogueWave = Math.floor(game.rogueKills / 6) + 1;
          addLog("增援抵达。");
        }
      }
    }
  }
  if (!isRogueWaveEncounter() && b.type !== "zero" && b.phase === 1 && b.transition === "none") {
    game.nextMinion -= dt;
    if (game.nextMinion <= 0) { spawnMinion(); game.nextMinion = game.mode === "rogue" ? rand(5.5, 7.5) : rand(6, 8); }
  }
  for (const m of game.minions) {
    if (m.dead) continue;
    m.age += dt;
    if (m.spawnTimer > 0) { m.spawnTimer = Math.max(0, m.spawnTimer - dt); continue; }
    const def = ROGUE_ENEMY_DEFS[m.type] || ROGUE_ENEMY_DEFS.drifter;
    if (b.transition !== "none") continue;
    // 精英共通攻击：低频、少量弹幕，保留躲避空间，不用弹幕堆难度。
    if (m.isElite && !["shadeHound","nullCartographer","prismWarden"].includes(m.type)) {
      m.elitePatternTimer = (m.elitePatternTimer ?? 2.1) - dt;
      m.eliteAirstrikeTimer = (m.eliteAirstrikeTimer ?? 8.0) - dt;
      if (m.elitePatternTimer <= 0) {
        const aim = angleTo(m, p);
        const phase = m.eliteAttackPhase || 0;
        const count = 3;
        const spread = .42;
        for (let k = 0; k < count; k++) {
          const a = aim - spread / 2 + spread * k / Math.max(1, count - 1);
          const speed = 155 + (game.rogueLayer || 1) * 6;
          game.enemyBullets.push({ x:m.x, y:m.y, vx:Math.cos(a)*speed, vy:Math.sin(a)*speed, radius:4, life:4.2, damage:Math.max(6, def.damage + 1), color:m.color, sourceMinion:m, eliteShot:true });
        }
        // 不再追加整圈 12 发弹幕，避免场地瞬间被封死。
        m.eliteAttackPhase = phase + 1;
        m.elitePatternTimer = Math.max(1.65, 2.15 - (game.rogueLayer || 1) * .12);
      }
      if (m.eliteAirstrikeTimer <= 0) {
        // 精英每轮只锁定一个落点；给玩家留出明确的反应窗口。
        const x = clamp(p.x + rand(-34, 34), 48, game.width - 48);
        const y = clamp(p.y + rand(-34, 34), game.height * .22, game.height - 48);
        game.hazards.push({type:"airstrike",x,y,radius:42,life:1.55,maxLife:1.55,fired:false,eliteAirstrike:true});
        addLog(`${m.name} 锁定单点空袭！离开地面标记。`);
        m.eliteAirstrikeTimer = Math.max(10.0, 12.0 - (game.rogueLayer || 1) * .4);
      }
    }
    if (m.type === "selfExploder") {
      if (!m.exploding) {
        const a = angleTo(m,p);
        m.x = clamp(m.x + Math.cos(a)*def.speed*dt, m.radius, game.width-m.radius);
        m.y = clamp(m.y + Math.sin(a)*def.speed*dt, m.radius, game.height-m.radius);
        if (distance(m,p) <= 66) {
          m.exploding = true; m.explodeTimer = 1.05;
          m.explodeWarning = {type:"enemy-warning",x:m.x,y:m.y,radius:108,life:1.05,maxLife:1.05,color:"#ff654f",selfExploder:true};
          game.hazards.push(m.explodeWarning);
          addLog("自爆者开始蓄力！立即拉开距离或将其击杀。");
        }
      } else {
        m.explodeTimer -= dt;
        if (m.explodeWarning) { m.explodeWarning.x=m.x; m.explodeWarning.y=m.y; }
        if (m.explodeTimer <= 0 && !m.dead) {
          if (distance(m,p) <= 108 + (p.radius||0)) damagePlayer(def.damage, m);
          m.dead=true; m.hp=0;
          if (m.explodeWarning) m.explodeWarning.life=0;
          game.hazards.push({type:"enemy-warning",x:m.x,y:m.y,radius:108,life:.42,maxLife:.42,color:"#ff654f"});
          emitParticles(m.x,m.y,"#ff654f",24,180);
          addLog("自爆者引爆！");
        }
      }
      continue;
    }
    if (m.type === "shadeHound" && m.isElite) {
      m.houndState = m.houndState || "hunt";
      m.houndTimer = Math.max(0,(m.houndTimer ?? 2.5)-dt);
      if (distance(m,p) < m.radius + (p.radius||0) && game.invulnerable <= 0) damagePlayer(def.damage, m);
      if (m.houndState === "hunt") {
        const a=angleTo(m,p); m.x=clamp(m.x+Math.cos(a)*58*dt,m.radius,game.width-m.radius); m.y=clamp(m.y+Math.sin(a)*58*dt,m.radius,game.height-m.radius);
        m.fanTimer=(m.fanTimer??1.0)-dt;
        if(m.fanTimer<=0){const aim=angleTo(m,p),count=5,spread=.82;for(let k=0;k<count;k++){const aa=aim-spread/2+spread*k/(count-1);game.enemyBullets.push({x:m.x,y:m.y,vx:Math.cos(aa)*172,vy:Math.sin(aa)*172,radius:4.5,life:4,damage:10,color:m.color,sourceMinion:m});}m.fanTimer=2.45;}
        if(m.houndTimer<=0){m.houndState="charge";m.houndTimer=.9;m.x=clamp(m.x,m.radius,game.width-m.radius);m.y=clamp(m.y,m.radius,game.height-m.radius);game.hazards.push({type:"enemy-warning",x:m.x,y:m.y,radius:m.radius+24,life:.9,maxLife:.9,color:m.color});addLog("逐影猎犬原地蓄力，准备高速追击！");}
      } else if(m.houndState==="charge") {
        if(m.houndTimer<=0){m.houndState="dash";m.houndTimer=3;m.houndDashAngle=angleTo(m,p);}
      } else if(m.houndState==="dash") {
        const a=angleTo(m,p);m.houndDashAngle+=(Math.atan2(Math.sin(a-m.houndDashAngle),Math.cos(a-m.houndDashAngle)))*Math.min(1,dt*1.1);
        m.x=clamp(m.x+Math.cos(m.houndDashAngle)*245*dt,m.radius,game.width-m.radius);m.y=clamp(m.y+Math.sin(m.houndDashAngle)*245*dt,m.radius,game.height-m.radius);
        if(m.houndTimer<=0){m.houndState="stun";m.houndTimer=2;addLog("逐影猎犬冲刺结束，进入 2 秒瘫痪！");}
      } else if(m.houndState==="stun" && m.houndTimer<=0) {m.houndState="hunt";m.houndTimer=2.6;}
      continue;
    }
    if (m.type === "nullCartographer" && m.isElite) {
      m.x=game.width*.5; m.y=Math.max(70,game.height*.17);
      const pens=(m.cartographerPens||[]).filter(q=>q&&!q.dead&&q.hp>0);
      if(pens.length===0 && !m.cartoVulnerable){m.cartoVulnerable=true;m.cartoPhaseTimer=5;addLog("零域测绘者失去双笔保护！本体瘫痪 5 秒，受到双倍伤害！");showToast("测绘者核心暴露 · 2 倍易伤");}
      if(m.cartoVulnerable){m.cartoPhaseTimer-=dt;if(m.cartoPhaseTimer<=0){m.cartoVulnerable=false;spawnCartographerPens(m);addLog("测绘笔已复原，测绘者重新进入无敌状态。");}continue;}
      m.cartoFanTimer=(m.cartoFanTimer??1.8)-dt;
      if(m.cartoFanTimer<=0){const aim=angleTo(m,p),n=7,spread=1.05;for(let k=0;k<n;k++){const a=aim-spread/2+spread*k/(n-1);game.enemyBullets.push({x:m.x,y:m.y+15,vx:Math.cos(a)*160,vy:Math.sin(a)*160,radius:4.2,life:4.8,damage:8,color:"#77a7ff",sourceMinion:m});}m.cartoFanTimer=2.7;}
      continue;
    }
    if (m.type === "cartographerPen") {
      m.partTimer-=dt;
      if(m.partTimer<=0){
        if(m.penSide==="left"){
          const a=angleTo(m,p);game.enemyBullets.push({x:m.x,y:m.y,vx:Math.cos(a)*205,vy:Math.sin(a)*205,radius:5,life:4.5,damage:11,color:"#79c9ff",halfTrack:.72,turnRate:2.3,sourceMinion:m});
        } else {
          const x=clamp(p.x,42,game.width-42),y=clamp(p.y,game.height*.25,game.height-45);
          game.hazards.push({type:"airstrike",x,y,radius:58,life:1.15,maxLife:1.15,fired:false,eliteAirstrike:true,damage:16,sourceMinion:m});
        }
        m.partTimer= m.penSide==="left"?2.35:3.2;
      }
      m.spiritTimer=(m.spiritTimer??4.8)-dt;
      if(m.spiritTimer<=0&&!m.spiritAlive&&game.minions.filter(q=>!q.dead&&q.type==="penSpirit").length<4){
        const spirit=spawnElitePart(m.parentElite,"penSpirit",m.x+(m.penSide==="left"?22:-22),m.y+24,115,"笔灵",m.penSide==="left"?"#a8e6ff":"#c5a8ff",9);
        spirit.summonerPen=m;m.spiritAlive=true;m.spiritTimer=7.2;
      }
      continue;
    }
    if (m.type === "penSpirit") {
      const a=angleTo(m,p);m.x=clamp(m.x+Math.cos(a)*42*dt,m.radius,game.width-m.radius);m.y=clamp(m.y+Math.sin(a)*42*dt,m.radius,game.height-m.radius);
      m.shootTimer-=dt;if(m.shootTimer<=0){for(let k=0;k<10;k++){const aa=k*Math.PI/5;game.enemyBullets.push({x:m.x,y:m.y,vx:Math.cos(aa)*142,vy:Math.sin(aa)*142,radius:3.8,life:3.6,damage:6,color:m.color,sourceMinion:m});}m.shootTimer=2.8;}
      continue;
    }
    if (m.type === "prismWarden" && m.isElite) {
      m.x=game.width*.5;m.y=game.height*.43;
      m.prismRingTimer=(m.prismRingTimer??2.6)-dt;
      if(m.prismRingTimer<=0){for(let k=0;k<12;k++){const a=k*Math.PI/6;game.enemyBullets.push({x:m.x,y:m.y,vx:Math.cos(a)*138,vy:Math.sin(a)*138,radius:4,life:4.2,damage:8,color:m.color,sourceMinion:m});}m.prismRingTimer=4.4;}
      m.prismHealTimer=(m.prismHealTimer??8)-dt;
      if(m.prismHealTimer<=0){let healed=0;for(const tower of (m.prismTowers||[])){if(tower&&!tower.dead&&tower.hp>0){const before=tower.hp;tower.hp=Math.min(tower.maxHp,tower.hp+260);healed+=tower.hp-before;}}if(healed>0){addLog("棱镜守卫为所有存活棱镜塔恢复了能量。");emitParticles(m.x,m.y,"#70eaff",16,120);}m.prismHealTimer=8.5;}
      continue;
    }
    if (m.type === "prismTower") {
      m.partTimer-=dt;
      if(m.partTimer<=0){
        const cycle=m.attackCycle++%3,aim=angleTo(m,p);
        if(cycle===0){game.enemyBullets.push({x:m.x,y:m.y,vx:Math.cos(aim)*190,vy:Math.sin(aim)*190,radius:5,life:4.5,damage:10,color:"#70eaff",halfTrack:.8,turnRate:2.1,sourceMinion:m});}
        else if(cycle===1){game.enemyBullets.push({x:m.x,y:m.y,vx:Math.cos(aim)*520,vy:Math.sin(aim)*520,radius:7,life:2.2,damage:15,color:"#e2fbff",prismLaser:true,sourceMinion:m});}
        else {for(let k=-2;k<=2;k++){const a=aim+k*.17;game.enemyBullets.push({x:m.x,y:m.y,vx:Math.cos(a)*170,vy:Math.sin(a)*170,radius:4.3,life:4.4,damage:9,color:"#70eaff",sourceMinion:m});}}
        m.partTimer=3.0;
      }
      continue;
    }
    if (m.type === "zeroDrone") {
      const b = game.boss;
      const orbit = m.age * 1.25 + (m.homeX < (b?.x || game.width/2) ? Math.PI : 0);
      const tx = clamp((b?.x || game.width/2) + Math.cos(orbit) * 105, 28, game.width-28);
      const ty = clamp((b?.y || 110) + 70 + Math.sin(orbit) * 48, 28, game.height*.62);
      m.x += (tx-m.x)*Math.min(1,dt*2.6); m.y += (ty-m.y)*Math.min(1,dt*2.6);
      m.shootTimer -= dt;
      if (m.shootTimer <= 0) {
        const a=angleTo(m,p), speed=205;
        game.enemyBullets.push({x:m.x,y:m.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,radius:4.5,life:4.2,damage:7,color:"#ff8067",sourceMinion:m});
        m.shootTimer=1.65;
      }
      continue;
    } else if (m.type === "drifter") {
      m.x = clamp(m.homeX + Math.sin(m.age * 1.5) * 18, m.radius, game.width - m.radius);
      m.y = clamp(m.homeY + Math.sin(m.age * .9) * 7, m.radius, game.height * .5);
    } else if (m.type === "pulseCrawler" || m.type === "splinterMine" || m.type === "splinterChild") {
      const a = angleTo(m, p);
      m.x = clamp(m.x + Math.cos(a) * def.speed * dt, m.radius, game.width - m.radius);
      m.y = clamp(m.y + Math.sin(a) * def.speed * dt, m.radius, game.height - m.radius);
      if (m.type === "pulseCrawler") {
        m.pulseTimer = Math.max(0, m.pulseTimer - dt);
        if (distance(m, p) < 52 && m.pulseTimer <= 0) {
          game.hazards.push({ type: "enemy-pulse", x: m.x, y: m.y, radius: 52, life: .42, maxLife: .42, damage: def.damage, color: m.color });
          m.pulseTimer = 2.8;
        }
      }
    } else if (m.type === "aegisWeaver") {
      m.x = clamp(m.homeX + Math.sin(m.age * .75) * 28, m.radius, game.width - m.radius);
      m.y = clamp(m.homeY + Math.cos(m.age * .65) * 12, m.radius, game.height * .48);
      for (const ally of game.minions) if (ally !== m && !ally.dead && distance(m, ally) < 115) ally.shield = 1;
    } else if (m.type === "phaseSkipper") {
      m.dashTimer -= dt;
      if (m.dashTimer <= 0 && !m.warpWarning) {
        m.warpTargetX = clamp(p.x + rand(-90, 90), m.radius, game.width - m.radius);
        m.warpTargetY = clamp(p.y + rand(-90, 90), m.radius, game.height - m.radius);
        m.warpWarning = .38;
        game.hazards.push({ type: "enemy-warning", x: m.warpTargetX, y: m.warpTargetY, radius: 25, life: .38, maxLife: .38, color: m.color });
      }
      if (m.warpWarning) {
        m.warpWarning -= dt;
        if (m.warpWarning <= 0) { m.x = m.warpTargetX; m.y = m.warpTargetY; m.warpWarning = 0; m.dashTimer = rand(2.2, 3.3); }
      }
    }
    // 精英机制：所有危险动作都有可见预警，并提供明确反制窗口。
    if (m.type === "prismWarden") {
      m.prismParts = m.prismParts ?? 3;
      m.shield = m.prismParts > 0 ? 1 : 0;
      m.shootTimer -= dt;
      if (m.shootTimer <= 0) {
        const a = angleTo(m, p);
        for (let k = -2; k <= 2; k++) { const aa = a + k * 0.19; game.enemyBullets.push({x:m.x,y:m.y,vx:Math.cos(aa)*155,vy:Math.sin(aa)*155,radius:4,life:4,damage:def.damage,color:m.color,sourceMinion:m}); }
        m.shootTimer = 1.15;
      }
      continue;
    } else if (m.type === "riftHerald") {
      m.summonTimer = (m.summonTimer ?? 3) - dt;
      if (m.summonTimer <= 0 && game.minions.filter(q=>!q.dead).length < 6) { spawnMinion("drifter"); m.summonTimer = 3.0; emitParticles(m.x,m.y,m.color,8,80); }
      m.shield = game.minions.some(q=>q!==m&&!q.dead&&q.type!=="riftHerald") ? 1 : 0;
    } else if (m.type === "shadeHound") {
      m.houndState = m.houndState || "hunt"; m.houndTimer = (m.houndTimer ?? 2) - dt;
      if (m.houndState === "hunt") { const a=angleTo(m,p); m.x=clamp(m.x+Math.cos(a)*def.speed*dt,m.radius,game.width-m.radius); m.y=clamp(m.y+Math.sin(a)*def.speed*dt,m.radius,game.height-m.radius); if(m.houndTimer<=0){m.houndState="windup";m.houndTimer=.7;game.hazards.push({type:"enemy-warning",x:p.x,y:p.y,radius:38,life:.7,maxLife:.7,color:m.color});} }
      else if(m.houndState === "windup" && m.houndTimer<=0){m.houndState="dash";m.houndTimer=.32;m.houndX=p.x;m.houndY=p.y;}
      else if(m.houndState === "dash"){const dx=m.houndX-m.x,dy=m.houndY-m.y,d=Math.hypot(dx,dy)||1;m.x+=dx/d*430*dt;m.y+=dy/d*430*dt;if(m.houndTimer<=0||m.x<m.radius||m.x>game.width-m.radius||m.y<m.radius||m.y>game.height-m.radius){m.houndState="stun";m.houndTimer=1.1;}}
      else if(m.houndState === "stun" && m.houndTimer<=0){m.houndState="hunt";m.houndTimer=2.4;}
      if(m.houndState==="stun") m.shield=0; continue;
    } else if (m.type === "nullCartographer") {
      m.mapTimer = (m.mapTimer ?? 2.4)-dt;
      if(m.mapTimer<=0){const x=clamp(p.x+rand(-70,70),40,game.width-40),y=clamp(p.y+rand(-70,70),40,game.height-40);game.hazards.push({type:"enemy-pulse",x,y,radius:48,life:.85,maxLife:.85,damage:def.damage,color:m.color});m.mapTimer=2.8;}
    } else if (m.type === "meltdownSeed") {
      m.heat = Math.min(100,(m.heat||0)+dt*3.5); m.shootTimer -= dt;
      if(m.shootTimer<=0){const a=angleTo(m,p),speed=130+m.heat*.8;for(let k=0;k<10;k++){const aa=a+k*Math.PI/5;game.enemyBullets.push({x:m.x,y:m.y,vx:Math.cos(aa)*speed,vy:Math.sin(aa)*speed,radius:4,life:4,damage:def.damage,color:m.color,sourceMinion:m});}m.shootTimer=Math.max(.48,1.2-m.heat*.008);}
      if(m.heat>=100){game.hazards.push({type:"enemy-pulse",x:m.x,y:m.y,radius:95,life:.3,maxLife:.3,damage:18,color:m.color});m.heat=35;}
    }
    m.shootTimer -= dt;
    if (m.shootTimer <= 0 && !["splinterMine","splinterChild","pulseCrawler","selfExploder","cartographerPen","penSpirit","prismTower"].includes(m.type)) {
      const a = angleTo(m, p), speed = m.type === "spikeTurret" ? 235 : m.type === "phaseSkipper" ? 175 : 125;
      game.enemyBullets.push({ x: m.x, y: m.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
        radius: m.type === "spikeTurret" ? 4.5 : 4, life: 5, damage: def.damage, color: m.color || COLORS.orange, sourceMinion: m });
      m.shootTimer = rand(def.fireRate * .8, def.fireRate * 1.2);
    }
  }
  game.minions = game.minions.filter(m => !m.dead && m.hp > 0);
}
