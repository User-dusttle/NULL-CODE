// ============================================================
// 游戏初始化与结束
// ============================================================
let launchEventBossDifficulty = 0;
let standardBattleTargetId = "observer";
let beaconBossIndex = -1;
let coopBossId = "";
window.setCoopBossId = id => { coopBossId=String(id||""); };
let newYearDifficulty = 1;
window.setNewYearDifficulty = function(v){newYearDifficulty=Math.max(1,Math.min(3,Math.floor(Number(v)||1)));};
window.setBeaconBoss = function(i){beaconBossIndex=Math.max(0,Math.min(4,Math.floor(Number(i)||0)));};
window.setStandardBattleTarget = function(id) { if (["observer","stalker","fuse"].includes(id)) standardBattleTargetId = id; };
window.setLaunchEventBossDifficulty = function(value) { launchEventBossDifficulty = Math.max(0, Math.min(3, Math.floor(Number(value) || 0))); };

function newRun() {
  game.running = true;
  game.paused = false;
  game.ended = false;

  game.elapsed = 0;

  game.bullets = [];
  game.enemyBullets = [];
  game.particles = [];
  game.deathEffects = [];
  game.playerDying = false;
  game.playerDeathTimer = 0;
  game.bossDying = false;
  game.bossDeathTimer = 0;
  game.hazards = [];
  game.minions = [];
  game.judgeCrosses = [];
  game.rogueEncounterStarted = false; game.rogueEncounterResolved = false; game.rogueWave = -1; game.rogueWaveTimer = 0;
  game.fuseDrones = [];
  game.fuseSummon = null;
  game.fuseSummons = [];
  game.fuseSummonProtocolActive = false;

  game.nextEnemyShot = 1.2;
  game.nextMinion = 7;

  game.skillCooldown = 0;
  game.ultEnergy = 0;
  game.ultCooldown = 0;
  game.judgeQTimer = 0; game.judgeRTimer = 0; game.judgeRCharge = 0; game.judgeExplosionDepth = false;
  game.mechDrones = []; game.mechBullets = []; game.mechQTimer = 0; game.mechQCharge = 100; game.mechRCharge = 100; game.mechShield = 0; game.mechShieldTimer = 0; game.mechRTimer = 0; game.mechAirstrikeTimer = 2; game.mechAirstrikeCount = 0;
  game.prismUltimateTimer = 0;
  game.phantomStealthTimer = 0;
  game.illusionClones = []; game.illusionBullets = []; game.illusionETimer = 0; game.illusionQActive = false; game.illusionQCooldown = 0; game.illusionCharge = 0;
  game.phantomDomainTimer = 0;
  game.phantomDomainX = null;
  game.phantomDomainY = null;
  game.phantomHealAccumulator = 0;
  game.dashCooldown = 0;
  game.dashTime = 0;
  game.invulnerable = 0;
  game.shootCooldown = 0;
  game.toastTimer = 0;

  const character = game.character || "prism";
  const characterStats = character === "aleph"
    ? { maxHp: 120, speed: 250, radius: 11 }
    : character === "nian"
    ? { maxHp: 127, speed: 250, radius: 11 }
    : character === "celebrant"
    ? { maxHp: 100, speed: 255, radius: 11 }
    : character === "traveller"
    ? { maxHp: 100, speed: 255, radius: 11 }
    : character === "bulwark"
    ? { maxHp: 145, speed: 225, radius: 13 }
    : character === "singularity"
      ? { maxHp: 90, speed: 270, radius: 10 }
      : character === "illusion"
        ? { maxHp: 65, speed: 255, radius: 10 }
        : character === "phantom"
        ? { maxHp: 50, speed: 270, radius: 10 }
        : character === "paradox"
          ? { maxHp: 123, speed: 255, radius: 11 }
          : character === "judge"
            ? { maxHp: 80, speed: 255, radius: 11 }
            : character === "mechanist"
              ? { maxHp: 130, speed: 245, radius: 12 }
              : character === "fractal"
                ? { maxHp: 77, speed: 255, radius: 10 }
                : character === "comet"
                  ? { maxHp: 80, speed: 255, radius: 10 }
        : character === "samurai"
          ? { maxHp: 150, speed: 255, radius: 11 }
          : { maxHp: 100, speed: 255, radius: 11 };
  let coreLevel = 0;
  try {
    const gachaSave = JSON.parse(localStorage.getItem("nullcore.gacha.v1") || "{}");
    coreLevel = Math.max(0, Math.min(5, Number(gachaSave.coreLevels?.[character]) || 0));
  } catch {}
  game.coreBonuses = {
    level: coreLevel,
    maxHpMult: 1 + (coreLevel >= 1 ? 0.08 : 0) + (coreLevel >= 5 ? 0.08 : 0),
    damageMult: 1 + (coreLevel >= 2 ? 0.08 : 0) + (coreLevel >= 5 ? 0.08 : 0),
    skillCooldownMult: coreLevel >= 3 ? 0.92 : 1,
    ultDamageMult: coreLevel >= 4 ? 1.10 : 1,
  };
  let phantomSkinBonus = 0;
  game.phantomSpringSkin=false;
  game.coopSkin=null;
  try { const cosmeticSave=JSON.parse(localStorage.getItem('nullcore.gacha.v1')||'{}'); const skinKey=character==='judge' ? ['judge','arbiter','adjudicator'] : [character]; if(skinKey.some(key=>cosmeticSave.coopSkins?.[key]) && skinKey.some(key=>cosmeticSave.coopSkinEquipped?.[key])) game.coopSkin=character; } catch {}
  if(character === 'phantom'){try{const nySave=JSON.parse(localStorage.getItem('nullcore.gacha.v1')||'{}');game.phantomSpringSkin=!!(nySave.newYearPhantomSkin&&nySave.phantomSkinEquipped);if(game.phantomSpringSkin)phantomSkinBonus=15;}catch{}}
  const calculatedMaxHp = Math.round(characterStats.maxHp * game.coreBonuses.maxHpMult) + phantomSkinBonus + (game.mode === "rogue" ? game.rogueBuild.maxHpBonus : 0);
  const maxHp = DEBUG_MODE && Number.isFinite(game.debugMaxHp) ? game.debugMaxHp : calculatedMaxHp;
  game.characterEnergy = 0;
  game.nianCharge=0;game.nianQTimer=0;game.nianQBonus=25;game.nianRActive=false;game.nianRTimer=0;game.nianRCooldown=0;game.celebrantETimer=0;game.celebrantQTimer=0;game.newYearTubes=[];game.newYearShots=[];
  game.fractalETimer = 0; game.fractalQTimer = 0; game.fractalElectricTimer = 0;
  game.cometQTimer = 0; game.cometMeteorTimer = 0; game.cometMeteorQueue = []; game.cometProjectiles = []; game.cometTrailFades = [];
  game.alephShots = []; game.alephQTimer = 0; game.alephQFireTimer = 0; game.alephQShotsLeft = 0; game.alephQShotCount = 0; game.alephHealTimer = 5;
  resetTraveller();
  game.paradox = 0; game.paradoxE = 0; game.paradoxQ = 0; game.paradoxR = 0; game.paradoxAnchor = null; game.paradoxRiftTimer = 0; game.paradoxRiftLife = 0; game.paradoxRiftShots = []; game.paradoxQActive = 0; game.paradoxAbsorbed = 0; game.paradoxShards = [];
  game.bulwarkAbsorbed = 0;
  game.bulwarkUltimateTimer = 0;
  game.bulwarkStoredBullets = [];
  game.singularityCharge = 10;
  game.skillFieldTimer = 0;
  game.skillFieldDamageTimer = 0;
  game.skillFieldX = null;
  game.skillFieldY = null;
  game.samuraiWaves=[]; game.samuraiQTimer=0; game.samuraiQTick=1; game.samuraiQDamage=0;
  game.player = {
    x: game.width * 0.5,
    y: game.height * 0.78,
    radius: characterStats.radius,
    hp: DEBUG_MODE && Number.isFinite(game.debugCurrentHp) ? Math.max(0, Math.min(maxHp, game.debugCurrentHp)) : (game.mode === "rogue" ? Math.min(maxHp, game.rogueHpCarry) : maxHp),
    maxHp,
    speed: characterStats.speed + (game.mode === "rogue" ? game.rogueBuild.speedBonus : 0),
    angle: -Math.PI / 2,
    character,
    shield: 0,
  };

  if (character === "mechanist") game.mechDrones = [0, 1].map(i => ({ angle: i * Math.PI, x: game.player.x, y: game.player.y, cooldown: 0.25 + i * 0.35, returning: false }));

  const rogueBaseBoss = ROGUE_BOSSES[Math.min(game.rogueEncounterBossIndex ?? game.rogueLayer - 1, ROGUE_BOSSES.length - 1)] || ROGUE_BOSSES[0];
  const rogueScale = game.rogueNodeType === "boss" ? 1 + (game.rogueLayer - 1) * 0.42 : game.rogueNodeType === "elite" ? 0.46 + (game.rogueLayer - 1) * 0.12 : 0.22 + (game.rogueLayer - 1) * 0.06;
  const rogueWaveEncounter = game.mode === "rogue" && (game.rogueNodeType === "battle" || game.rogueNodeType === "elite");
  const launchEventBoss = game.mode !== "rogue" && game.mode !== "beacon" && launchEventBossDifficulty > 0;
  const newYearBoss = (game.mode === "newyear" || (game.mode === "coop" && coopBossId === "nian")) ? {id:"refraction-nian",name:"年兽",hp:[0,12000,14000,17500][newYearDifficulty],difficulty:newYearDifficulty} : null;
  const coopBossIndex = ({"refraction-prism":0,"refraction-meteor":1,"refraction-phantom":2,"refraction-mechanist":3,"refraction-judge":4})[coopBossId];
  const beaconBoss = (game.mode === "beacon" || (game.mode === "coop" && coopBossIndex !== undefined)) ? [{id:"refraction-prism",name:"折射·棱镜",hp:9500},{id:"refraction-comet",name:"折射·流星",hp:6000},{id:"refraction-phantom",name:"折射·幻灵",hp:4500},{id:"refraction-mechanist",name:"折射·机械师",hp:7000},{id:"refraction-judge",name:"折射·裁决者",hp:10000}][game.mode === "coop" ? coopBossIndex : beaconBossIndex] : null;
  const standardBossId = (game.mode === "standard" || (game.mode === "coop" && coopBossId === "zero")) ? standardBattleTargetId : "observer";
  const launchBossHp = [0, 10000, 13000, 16000][launchEventBossDifficulty] || 10000;
  game.boss = {
    x: game.width * 0.5,
    y: Math.max(90, game.height * 0.19),

    radius: newYearBoss ? 49 : beaconBoss?.id === "refraction-judge" ? 58 : beaconBoss ? 15 : launchEventBoss ? 43 : game.mode === "rogue" && ROGUE_BOSSES[game.rogueEncounterBossIndex ?? game.rogueBossIndex]?.id === "fuse" ? 38 : 31,
    hp: newYearBoss ? newYearBoss.hp : beaconBoss ? beaconBoss.hp : launchEventBoss ? launchBossHp : rogueWaveEncounter ? 1000000000 : game.mode === "rogue" ? Math.round(rogueBaseBoss.hp * rogueScale) : (standardBossId === "fuse" ? 8500 : standardBossId === "stalker" ? 6200 : 5000),
    maxHp: newYearBoss ? newYearBoss.hp : beaconBoss ? beaconBoss.hp : launchEventBoss ? launchBossHp : rogueWaveEncounter ? 1000000000 : game.mode === "rogue" ? Math.round(rogueBaseBoss.hp * rogueScale) : (standardBossId === "fuse" ? 8500 : standardBossId === "stalker" ? 6200 : 5000),
    type: newYearBoss ? newYearBoss.id : beaconBoss ? beaconBoss.id : launchEventBoss ? "zero" : rogueWaveEncounter ? "rogue-wave-anchor" : game.mode === "rogue" ? rogueBaseBoss.id : standardBossId,
    zeroDifficulty: launchEventBossDifficulty,
    newYearDifficulty: newYearDifficulty, beaconIndex: beaconBossIndex, beaconTimer: 1.0, beaconSkillTimer: 3.0, beaconState:"idle", beaconStateTimer:0, beaconTargetX:0, beaconTargetY:0, beaconStrikeTimer:0, beaconAirTimer:0, beaconAir: beaconBoss?.id === "refraction-comet" ? 20 : 0, beaconAirShot:0.65, beaconAirStrikeTimer:1.2, beaconPrism:null, beaconStealth:0, beaconChaseTimer:0, beaconDodge:0.15,
    zeroBombTimer: 5.0,
    zeroOverloadTimer: 5.5,
    zeroPattern: 0,

    phase: 1,
    spin: 0,
    moveTime: 0,
    hitFlash: 0,

    // none -> charge -> rings -> none
    transition: "none",
    transitionTimer: 0,
    ultimateTriggered: false,
    ultimateRingTimer: 0,
    ultimateSpiralAngle: 0,

    airstrikeCooldown: 4.5,

    // FUSE-CORE 四阶段状态：阶段一核心窗口，阶段四无人机攻击轮转。
    fuseCycleTimer: 0,
    fuseWeakpointOpen: true,
    fuseCoreIndex: 0,
    fuseShutdown: false,
    fuseDronesSpawned: false,
    fuseDroneAttackTimer: 1.4,
    fuseAttackMode: 0,
    fuseAttackModeTimer: 4.5,
    fuseLaserCooldown: 2.2,
    fusePhaseOneLaserCooldown: 3.5,

    // 裂隙猎手专属状态机：hunt -> charge -> dash -> stun
    stalkerState: "hunt",
    stalkerTimer: 3.2,
    stalkerStateTimer: 0,
    stalkerStartX: 0,
    stalkerStartY: 0,
    stalkerTargetX: 0,
    stalkerTargetY: 0,
    stalkerRiftTimer: 0,
    stalkerRiftCount: 0,
    stalkerWarpTimer: 0,
    stalkerOrbitAngle: 0,
    stalkerSideShotTimer: 0,
    stalkerHitPlayer: false,
    stalkerWarpState: "wait",
    stalkerWarpSource: null,
    stalkerWarpDestination: null,
    stalkerWarpIndex: 0,
  };
  if (game.mode === "endless") {
    game.boss = { x: game.width * .5, y: game.height * .5, radius: 0, hp: 1e12, maxHp: 1e12, type: "rogue-wave-anchor", phase: 1, transition: "none", spin: 0, moveTime: 0, hitFlash: 0 };
    game.endless = { level:1, xp:0, xpNext:12, kills:0, elite:null, eliteDue:5, spawnTimer:1.2, runTime:0, items:{}, pausedForChoice:false, levelUps:0, signalsSettled:false, signalReward:0, drones:[], bossDue:10, boss:null, bossActive:false, bossPending:false, selectedUpgrades:[], enemyAffixes:[], baseMaxHp:game.player?.maxHp||100, healthGainPerLevel:Math.max(1,Math.round((game.player?.maxHp||100)*.03)), enemyStats:{hp:1,damage:1,speed:1,fireRate:1,spawn:1,evade:0} };
    game.endlessWorldSize = 6000; game.camera = {x:clamp(game.player.x-game.width/2,0,game.endlessWorldSize-game.width),y:clamp(game.player.y-game.height/2,0,game.endlessWorldSize-game.height)}; game.rogueBuild = {damageMult:1,speedBonus:0,maxHpBonus:0,fireRateMult:1,cooldownMult:1};
    game.minions = []; game.enemyBullets = []; game.hazards = []; game.bullets = [];
    game.player.x = 2200; game.player.y = 2200; game.mouse.x=game.player.x; game.mouse.y=game.player.y-100; game.camera={x:clamp(game.player.x-game.width/2,0,game.endlessWorldSize-game.width),y:clamp(game.player.y-game.height/2,0,game.endlessWorldSize-game.height)};
    game.player.hp = game.player.maxHp;
    game.endlessWorldSize = 6000;
    ui.enemyLabel.textContent = "无尽敌潮";
    const bossTitle = document.getElementById("combat-boss-title"); if (bossTitle) bossTitle.innerHTML = '无尽模式 <span>ENDLESS SURVIVAL</span>';
    const bossDesc = document.getElementById("combat-boss-desc"); if (bossDesc) bossDesc.textContent = "击杀敌人获取经验。每 5 级出现精英目标，每 10 级挑战 BOSS。";
    ui.phaseLabel.textContent = "等级 01 · 初始构筑";
    addLog("无尽协议启动。敌潮正在接近。击杀敌人获取经验并构筑装备。");
  }
  if (game.boss.type === "refraction-judge") {
    game.boss.judgeSin=0; game.boss.judgeTick=5; game.boss.judgeDecayTimer=18; game.boss.judgeExecutionTimer=2.8; game.boss.judgeStun=0; game.boss.judgeAttackTimer=1.8; game.boss.judgeSkillTimer=2.8; game.boss.judgeSkillIndex=0; game.boss.judgeSpiral=0;
    game.judgeCrosses=[]; game.nextMinion=4.8;
    // 开场保证场上存在一个可被「审判！」选中的小怪，避免首个技能空放。
    const openingMinion = spawnMinion("drifter");
    if (openingMinion) { openingMinion.spawnTimer=0.28; openingMinion.spawnDuration=0.28; }
    addLog("折射·裁决者已接入：罪孽 0 / 20，初始免伤 100%。审判每 8.5 秒独立发动；裁决者每 18 秒自然消退 1 层罪孽。");
  }
  if (game.boss.type === "refraction-mechanist") {
    game.boss.beaconDrones = [-1, 1].map((side, i) => ({id:i, side, x:game.boss.x+side*62, y:game.boss.y+20, radius:13, hp:750, maxHp:750, dead:false, respawn:0, cooldown:1.0+i*.45, shield:0, shieldTimer:0, angle:i*Math.PI}));
    game.boss.beaconSkillTimer=5.5; game.boss.beaconProtocolTimer=0; game.boss.beaconRTimer=0; game.boss.beaconOverload=false; game.boss.beaconShield=0; game.boss.beaconShieldTimer=0;
  }

  if (game.boss.type === "fuse") {
    game.boss.fuseCycleTimer = 0;
    game.boss.fuseWeakpointOpen = true;
    game.boss.fuseCoreIndex = 0;
    game.boss.fuseShutdown = false;
    game.boss.fuseDronesSpawned = false;
    game.boss.fuseAttackMode = 0;
    game.boss.fuseAttackModeTimer = 4.5;
    game.boss.fuseLaserCooldown = 2.2;
    game.boss.fusePhaseOneLaserCooldown = 3.5;
    game.fuseDrones = [];
    addLog("FUSE-CORE 已上线。协议：70% 双重复现 / 30% 无人机防御网。");
    addLog("阶段一核心窗口：每 10 秒开放 5 秒。");
  }

  if (game.boss.type === "stalker") {
    // 阶段一只进行环轨猎杀，不进入冲刺状态机。
    game.boss.stalkerState = "orbit";
    game.boss.stalkerStateTimer = 0;
    game.boss.stalkerOrbitAngle = -Math.PI / 2;
    game.boss.stalkerDashCooldown = 1.8;
    game.boss.stalkerSideShotTimer = 0;
  }

  ui.log.replaceChildren();

  addLog("同步链路已建立。");
  addLog("异常体已锁定。保持移动。");

  refreshBattleCharacterInfo();
  ui.phaseLabel.textContent = game.mode === "endless" ? "等级 01 · 初始构筑" : launchEventBoss ? "阶段 01 · 初始协议" : "阶段 01 · 观测";
  const bossInfo = game.mode === "endless" ? {name:"无尽敌潮",codename:"ENDLESS SURVIVAL",subtitle:"击杀异常体获取经验；每 5 级出现精英目标，每 10 级挑战 BOSS。"} : (game.mode === "beacon" || game.mode === "coop") && beaconBoss ? {name:beaconBoss?.name||"折射体",codename:"REFRACTION / HOSTILE SYNCHRONIZER",subtitle:"可操控同步体的敌方折射版本。"} : game.mode === "rogue" ? ROGUE_BOSSES[game.rogueEncounterBossIndex ?? game.rogueBossIndex] : (ROGUE_BOSSES.find(x => x.id === standardBossId) || ROGUE_BOSSES[0]);
  if (newYearBoss) window.recordEnemyEncounter?.("nian");
  if (launchEventBoss) window.recordEnemyEncounter?.("zero");
  else if (!rogueWaveEncounter && bossInfo?.id) window.recordEnemyEncounter?.(bossInfo.id);
  const bossTitle = document.getElementById("combat-boss-title");
  const bossDesc = document.getElementById("combat-boss-desc");
  if (rogueWaveEncounter) {
    const elite = game.rogueNodeType === "elite";
    ui.enemyLabel.textContent = elite ? "零域精英" : "异常体群";
    if (bossTitle) bossTitle.innerHTML = `${elite ? "零域精英" : "异常体群"} <span>${elite ? "ELITE ENCOUNTER" : "HOSTILE SWARM"}</span>`;
    if (bossDesc) bossDesc.textContent = elite ? "精英目标同步中……锁定实际目标后显示其专属战斗简报。" : "关卡目标：击败 18 个异常体。增援持续到达，达标后停止增援并清除残敌。";
  } else if (game.mode === "beacon" || (game.mode === "coop" && beaconBoss)) {
    const displayIndex=game.mode==="coop"?coopBossIndex:beaconBossIndex;
    ui.enemyLabel.textContent = beaconBoss?.name || "折射体";
    if (bossTitle) bossTitle.innerHTML = `${beaconBoss?.name || "折射体"} <span>BEACON COLLECTION / FLOOR ${displayIndex+1}</span>`;
    if (bossDesc) bossDesc.textContent = ["环形弹幕与反制领域。禁用角色：棱镜。","扇形弹幕与延迟锁定。禁用角色：流星。","潜行、闪避与连续瞬移环形斩。禁用角色：幻灵。","双无人机、协议切换与过载模式。禁用角色：机械师。","罪孽传递、十字架与高压螺旋弹幕。禁用角色：裁决者。"][displayIndex] || "折射体敌方同步者。";
    addLog(`协同作战目标已接入。`);
    if(beaconBoss?.id==="refraction-judge")addLog("裁决协议：罪孽 0/20 · 免伤 100%。先处理小怪与审判十字架。每 5 秒罪孽轮转。");
  } else if(game.mode==="coop" && coopBossId==="nian") {
    ui.enemyLabel.textContent="年兽";if(bossTitle)bossTitle.innerHTML="年兽 <span>CO-OP RAID / NIAN</span>";if(bossDesc)bossDesc.textContent="完整年兽技能组。万兽归年蓄力时优先处理烟花目标。";
  } else if (launchEventBoss) {
    ui.enemyLabel.textContent = "ZERO";
    if (bossTitle) bossTitle.innerHTML = `ZERO <span>LAUNCH EVENT / ${["", "I", "II", "III"][launchEventBossDifficulty]}</span>`;
    if (bossDesc) bossDesc.textContent = `机械师制造的首台自主机械生命体。危险等级 ${launchEventBossDifficulty}。观察锁定预警，寻找弹幕间隙。`;
    addLog(`活动目标 ZERO 已接入。警报等级 ${launchEventBossDifficulty} · 核心完整度 ${launchBossHp.toLocaleString()}。`);
  } else {
    ui.enemyLabel.textContent = bossInfo?.name || "环形观测者";
    if (bossTitle) bossTitle.innerHTML = `${bossInfo?.name || "环形观测者"} <span>${bossInfo?.codename || "OBSERVER-01"}</span>`;
    if (bossDesc) bossDesc.textContent = bossInfo?.subtitle || "通过旋转环形弹幕封锁区域。观察弹道间隙，持续移动。";
  }
  const encounter = document.querySelector(".encounter-pill");
  if (encounter) encounter.innerHTML = game.mode === "coop" ? `<span></span>零域协同 · 180 秒独立挑战` : game.mode === "beacon" ? `<span></span>信标收集协议 · 第 ${beaconBossIndex+1} 层` : launchEventBoss ? `<span></span>启航协议 · ZERO / 警报 ${launchEventBossDifficulty}` : game.mode === "rogue" ? `<span></span>零域探索 · ${game.rogueNodeType === "boss" ? `BOSS ${game.rogueBossIndex + 1}/3` : game.rogueNodeType === "elite" ? "精英遭遇" : "普通敌袭"}` : `<span></span>遭遇战 · 测试场`;

  setOverlay("");
  updateHUD();

  // Start wave/elite encounters only after the player, hidden anchor, and HUD exist.
  // This avoids a first-frame race and makes the first target visible immediately.
  if (rogueWaveEncounter && typeof beginRogueEncounter === "function") beginRogueEncounter();
  updateHUD();
  canvas.focus?.();
}

function endRun(victory) {
  if (game.ended) return;

  game.ended = true;
  game.running = false;
  game.paused = false;

  if (game.mode === "coop") {
    const result={victory:!!victory,damage:Math.floor(game.coopDamage||0),duration:Math.min(180,Number(game.coopElapsed)||0)};
    setOverlay("result"); ui.resultKicker.textContent=victory?"CO-OP RAID / TARGET CLEARED":"CO-OP RAID / RUN ENDED";ui.resultTitle.textContent=victory?"目标已击败":"挑战结束";ui.resultCopy.textContent=`造成伤害 ${result.damage.toLocaleString()} · 挑战用时 ${Math.floor(result.duration)} 秒。正在提交本局结果…`;ui.restartButton.textContent="本局已结束";ui.restartButton.disabled=true;
    if(!game.coopResultSent){game.coopResultSent=true;window.nullcoreCoop?.recordBattleResult(result).then(()=>{if(ui.resultCopy)ui.resultCopy.textContent+=` 结果已提交，等待小队结算。`;}).catch(e=>{if(ui.resultCopy)ui.resultCopy.textContent+=` 结果提交失败：${e.message}`;});}
    return;
  }
  if (game.mode === "rogue" && victory && typeof window.rogueNodeResolved === "function") {
    window.rogueNodeResolved(true);
    addLog("路径节点已清除，正在结算本次探索。");
    return;
  }
  if (game.mode === "rogue" && victory) {
    game.rogueHpCarry = game.player ? game.player.hp : game.rogueHpCarry;
    const reward = typeof window.awardRoguelikeBossRecruitment === "function"
      ? window.awardRoguelikeBossRecruitment(game.rogueBossIndex)
      : 0;
    game.rogueRunSignalUnits = (game.rogueRunSignalUnits || 0) + reward;
    if (game.rogueBossIndex >= game.rogueBossCount - 1) {
      setOverlay("result");
      ui.resultKicker.textContent = "RIFT CLEARED";
      ui.resultTitle.textContent = "零域已贯通";
      ui.resultCopy.textContent = `已击败全部 ${game.rogueBossCount} 个异常体。本次探索获得招募信标 +${game.rogueRunSignalUnits}（完整通关奖励共 80）。探索记录已完成，本次构筑将保留至本局结束。`;
      ui.restartButton.textContent = "再次探索 ↻";
      addLog("零域探索完成。获得招募信标 +30，本次探索累计 +80。所有目标信号均已消失。");
      return;
    }
    showRogueChoices("upgrade");
    addLog(`${ROGUE_BOSSES[game.rogueBossIndex].name} 已被击败，获得招募信标 +${reward}。等待构筑强化。`);
    return;
  }

  if (game.mode === "endless") {
    setOverlay("result");ui.resultKicker.textContent="ENDLESS SURVIVAL / RUN ENDED";ui.resultTitle.textContent="本次生存结束";
    const e=game.endless||{};const payout=Math.max(0,Number(e.levelUps)||Math.max(0,(e.level||1)-1))*20;
    if(!e.signalsSettled){e.signalsSettled=true;e.signalReward=payout;if(payout>0&&typeof window.awardEndlessSignals==="function")window.awardEndlessSignals(payout);}
    ui.resultCopy.textContent=`生存时间 ${Math.floor((e.runTime||0)/60)} 分 ${Math.floor((e.runTime||0)%60)} 秒 · 达到等级 ${e.level||1} · 击杀 ${e.kills||0} · 本局升级 ${e.levelUps||0} 次 · 招募信标 +${e.signalReward||0}。`;
    ui.restartButton.textContent="再次挑战 ↻";return;
  }
  if (game.mode === "newyear" && victory && typeof window.completeNewYearBoss === "function") {
    const result=window.completeNewYearBoss(game.boss.newYearDifficulty||1);setOverlay("result");ui.resultKicker.textContent=result.first?"NEW YEAR FIRST CLEAR":"NIAN DEFEATED";ui.resultTitle.textContent="年兽已被击退";ui.resultCopy.textContent=`${result.first?'首次通关奖励':'重复挑战奖励'}：新岁徽记 +${result.reward}。`;ui.restartButton.textContent="再次挑战 ↻";return;
  }
  if (game.mode === "beacon" && victory && typeof window.completeBeaconBoss === "function") {
    const result=window.completeBeaconBoss(game.boss.beaconIndex);
    setOverlay("result"); ui.resultKicker.textContent=result.first?"WEEKLY FIRST CLEAR":"TARGET NEUTRALIZED"; ui.resultTitle.textContent="折射体已击败"; ui.resultCopy.textContent=result.first?`首次击杀奖励：信标 +${result.reward}。下一层已解锁。`:`本周首通奖励已领取，本次不再发放信标。`; ui.restartButton.textContent="再次挑战 ↻"; return;
  }
  if (game.boss?.type === "zero" && victory && typeof window.completeLaunchEventBoss === "function") {
    const result = window.completeLaunchEventBoss(game.boss.zeroDifficulty || 1);
    setOverlay("result");
    ui.resultKicker.textContent = result.firstClear ? "FIRST CLEAR · LAUNCH PROTOCOL" : "TARGET NEUTRALIZED";
    ui.resultTitle.textContent = result.firstClear ? "ZERO 已清除" : "ZERO 再次清除";
    ui.resultCopy.textContent = result.message;
    ui.restartButton.textContent = "再次挑战 ↻";
    addLog(result.message);
    return;
  }
  if (game.mode === "rogue" && !victory) {
    // 失败后清空旧路径图与节点状态；“重新探索”必须从第 1 层新地图开始。
    game.rogueMap = null;
    game.rogueLayer = 0;
    game.rogueNodeType = "boss";
    game.rogueContinuePending = false;
    game.rogueEncounterStarted = false;
    game.rogueEncounterResolved = false;
  }
  setOverlay("result");
  ui.resultKicker.textContent = victory ? "TARGET NEUTRALIZED" : "SYNC LOST";
  ui.resultTitle.textContent = victory ? "目标已清除" : "同步中断";
  ui.resultCopy.textContent = victory
    ? "环形观测者已失去活动信号。第一阶段战斗测试完成。"
    : "核心完整度归零。调整走位，再次尝试突破零域。";
  ui.restartButton.textContent = game.mode === "rogue" ? "重新探索 ↻" : "再次进入 ↻";
  addLog(victory ? "目标信号消失。战斗胜利。" : "同步稳定度归零。战斗失败。");
}

function refreshBattleCharacterInfo() {
  const characterInfo = {
    prism: { name:"棱镜", en:"PRISM", color:COLORS.cyan, role:"以折射重写弹道，以分形撕开零域。", skill:"折射脉冲", skillDesc:"清除附近弹幕并造成伤害", ult:"交叉棱镜", ultDesc:"消耗核心能量释放交叉棱镜" },
    bulwark: { name:"壁垒", en:"BULWARK", color:COLORS.violet, role:"吸收可拦截弹幕，将防御转化为反击。", skill:"反弹脉冲", skillDesc:"反弹周围敌方弹幕，反弹弹幕可伤害敌人", ult:"绝对壁垒", ultDesc:"获得 10 秒无敌并吸收接触弹幕，结束后散射" },
    singularity: { name:"奇点", en:"SINGULARITY", color:COLORS.orange, role:"积蓄引力能量，聚集目标并引发坍缩。", skill:"定点引力场", skillDesc:"放置引力场，吸引附近弹幕与敌人", ult:"核心坍缩", ultDesc:"消耗蓄能引发范围坍缩" },
    illusion: { name:"幻影", en:"PHANTOM", color:"#8e7bff", role:"分身 / 闪避 / 诱敌。", skill:"幻形", skillDesc:"召唤虚像并获得短暂无敌", ult:"幻影", ultDesc:"召唤五重虚像，强化闪避与输出" },
    phantom: { name:"幻灵", en:"PHANTOM", color:"#b49aff", role:"以闪避化解攻击，以幽冥领域强化全队输出。", skill:"幽影", skillDesc:"潜行 2 秒：100% 闪避、三倍反伤、每秒恢复 3 HP", ult:"幽冥领域", ultDesc:"展开幽冥领域，强化潜行并提升领域内输出" },
    paradox: { name:"悖论", en:"PARADOX", color:"#9d7cff", role:"因果反转 / 弹幕转化 / 时空回溯。", skill:"因果（E）", skillDesc:"持续 3 秒：受到的伤害反转给攻击者", ult:"覆写（Q）", ultDesc:"展开三枚时空碎片，吸收接触弹幕", r:"轮回（R）", rDesc:"放置时空锚点；再次按 R 回溯位置与生命" },
    fractal: { name:"分形", en:"FRACTAL", color:"#72e6c2", role:"弹幕分裂 / 连锁电流 / 多段散射。", skill:"分裂", skillDesc:"强化散射弹并允许额外散射一次，持续 7 秒", ult:"电流", ultDesc:"电流连接子弹并周期性伤害敌人，攻速与伤害 +20%" },
    samurai: { name:"武者", en:"MUSHA", color:"#f0a0a0", role:"残血增幅 / 剑气斩击 / 护盾续航。", skill:"剑意（E）", skillDesc:"消耗当前生命 10%，转化为永久护盾并向鼠标方向发射可斩消弹幕的剑气", ult:"剑豪（Q）", ultDesc:"持续 10 秒，每秒消耗 5% 最大生命；普攻变为剑气，结束后按 min(40% 最大生命，期间伤害) 回复；冷却 30 秒" },
    comet: { name:"流星", en:"METEOR", color:"#b58aff", role:"追踪弹幕 / 双翼齐射 / 区域轰炸。", skill:"流星爆发", skillDesc:"发射 15 枚弹幕，向两翼展开后追踪敌人", ult:"流星陨落", ultDesc:"持续 20 秒召唤流星，对区域造成范围伤害" },
    mechanist: { name:"机械师", en:"MECHANIST", color:"#63d8ff", role:"无人机 / 护盾 / 空袭。", skill:"防御协议", skillDesc:"获得 75 点护盾，持续 5 秒", ult:"剿灭协议（Q）", ultDesc:"无人机攻速与伤害提高，持续 7 秒", r:"机械黎明（R）", rDesc:"持续 20 秒，每 2 秒发动一次范围空袭" },
    judge: { name:"裁决者", en:"ARBITER", color:"#e8d5a2", role:"群攻 / 罪孽叠层 / 处决。", skill:"执行", skillDesc:"标记三个空袭落点，对区域内敌人造成伤害", ult:"审判（Q）", ultDesc:"强化弹幕并引发范围爆炸", r:"裁决（R）", rDesc:"启动 10 秒审判，结束时处决罪孽满层小怪并重创 BOSS" },
    aleph: { name:"阿尔法", en:"ALEPH", color:"#8ce8ff", role:"破裂叠层 / 自动追踪 / 空袭清算。", skill:"启程", skillDesc:"发射 10 枚自动追踪光锥，每次命中施加 1 层破裂", ult:"清算", ultDesc:"持续 10 秒发射 50 枚追踪光锥，随后空袭破裂层数最高的目标" },
    traveller: { name:"旅者", en:"THE WAYFARER", color:"#e4d9ff", role:"空虚叠层 / 引爆 / 全屏终结。", skill:"旅途（E）", skillDesc:"发射 3 枚旅者之遗：叠加空虚旅途或引爆高层目标", ult:"信笺（Q）", ultDesc:"锁定空虚层数最高的敌人，蓄力后降下 1–4 道光柱", r:"旅途的尾声（R）", rDesc:"持续 10 秒强化自身并为全场敌人叠层，结束时释放全屏冲击波" },
    nian: { name:"岁", en:"NIAN", color:"#ffbd62", role:"新年限定 UR / 烟花召唤 / 贺岁资源。", skill:"花火（E）", skillDesc:"召唤 200 HP 烟花筒，持续发射追踪烟花，死亡时对敌方爆炸", ult:"新春（Q）", ultDesc:"持续 10 秒：双翼追踪烟花，攻速与伤害按贺岁层数强化", r:"引年（R）", rDesc:"持续消耗贺岁，在随机位置召唤范围爆炸，每次恢复 1 HP" },
    celebrant: { name:"贺年者", en:"CELEBRANT", color:"#ff6b55", role:"新年限定 SSR / 多弹丸 / 范围爆炸。", skill:"辞旧（E）", skillDesc:"持续 10 秒，小鞭炮数量 +2", ult:"迎新（Q）", ultDesc:"持续 10 秒：攻速 +25%、伤害 +25%、爆炸范围 +30%、小鞭炮数量 +1" }
  };
  const info = characterInfo[game.character] || characterInfo.prism;
  const playerTitle = document.querySelector(".left-panel h1");
  if (playerTitle) playerTitle.innerHTML = `${info.name} <span>${info.en}</span>`;
  const playerDesc = document.querySelector(".left-panel .muted");
  if (playerDesc) playerDesc.textContent = info.role;
  const cards = document.querySelectorAll("#combat-skills .skill-card");
  const fillCard = (card, key, label) => {
    if (!card) return;
    const title = card.querySelector(".skill-info b"), desc = card.querySelector(".skill-info small"), icon = card.querySelector(".skill-icon");
    if (title) title.textContent = info[key] || "";
    if (desc) desc.textContent = info[label] || "";
    if (icon) { icon.textContent = key === "skill" ? "E" : key === "ult" ? "Q" : "R"; icon.style.color = info.color; }
  };
  fillCard(cards[0], "skill", "skillDesc");
  fillCard(cards[1], "ult", "ultDesc");
  let rCard = document.querySelector("#r-skill-card");
  if (info.r) {
    if (!rCard) {
      rCard = document.createElement("div"); rCard.id = "r-skill-card"; rCard.className = "skill-card r-skill-card";
      rCard.innerHTML = '<div class="skill-icon violet">R</div><div class="skill-info"><b></b><small></small></div><span id="r-skill-status" class="skill-locked">就绪</span>';
      document.querySelector("#combat-skills")?.appendChild(rCard);
    }
    rCard.hidden = false; fillCard(rCard, "r", "rDesc");
  } else if (rCard) rCard.hidden = true;
  const rControl = document.querySelector("#battle-r-control");
  if (rControl) { rControl.hidden = !info.r; const label = rControl.querySelector("span"); if (label) label.textContent = info.r || ""; }
}

window.refreshBattleCharacterInfo = refreshBattleCharacterInfo;
window.addEventListener("nullcore:character-changed", () => {
  try {
    const saved = localStorage.getItem("nullcore.character");
    if (["prism", "bulwark", "singularity", "phantom", "paradox", "traveller", "judge", "mechanist", "illusion", "aleph", "fractal", "comet", "samurai", "nian", "celebrant"].includes(saved)) game.character = saved;
  } catch {}
  refreshBattleCharacterInfo();
});

function startCurrentMode() {
  // Rogue begins at the map; node selection sets rogueContinuePending and then starts combat.
  if (game.mode === "endless") { game.rogueContinuePending = true; }
  if (game.mode === "coop") { game.coopElapsed=0; game.coopDamage=0; game.coopResultSent=false;window.nullcoreCoop?.startBattleSession?.().catch(e=>showToast(`协同战斗登记失败：${e.message}`)); }
  if (game.mode === "rogue" && !game.rogueContinuePending) {
    window.startRogueMap?.(!game.rogueMap || game.rogueLayer === 0);
    return;
  }
  // 进入战斗时重新测量可见画布，避免隐藏状态下记录的 0×0 尺寸导致玩家/BOSS 出现在画布外。
  resizeCanvas();
  if (game.mode === "rogue" && !game.rogueContinuePending) {
    game.rogueBossIndex = 0;
    game.rogueRunSignalUnits = 0;
    game.rogueHpCarry = game.character === "bulwark" ? 145 : game.character === "singularity" ? 90 : game.character === "phantom" ? 50 : game.character === "illusion" ? 65 : game.character === "paradox" ? 123 : game.character === "judge" ? 80 : game.character === "mechanist" ? 130 : game.character === "aleph" ? 120 : game.character === "fractal" ? 77 : game.character === "comet" ? 80 : game.character === "samurai" ? 150 : game.character === "traveller" ? 100 : 100;
    game.rogueBuild = { damageMult: 1, speedBonus: 0, maxHpBonus: 0, fireRateMult: 1, cooldownMult: 1, betweenStageHeal: 0 };
  }
  game.rogueContinuePending = false;
  document.querySelector(".arena-frame")?.classList.remove("rogue-map-open");
  newRun();
}

function showRogueChoices(kind) {
  document.querySelector(".arena-frame")?.classList.add("rogue-map-open");
  const overlay = ui.rogue;
  const title = overlay.querySelector("h2");
  const copy = overlay.querySelector("p");
  const choices = overlay.querySelector(".rogue-choice-grid");
  choices.replaceChildren();

  if (kind === "upgrade") {
    title.textContent = "回收异常残响";
    copy.textContent = "选择一项强化，带入下一场 BOSS 战。";
    const characterUpgrades = game.character === "bulwark" ? [
      { title: "绝对领域", desc: "壁垒专属：每吸收 4 枚弹幕，获得短暂无敌与额外能量。", apply: () => { game.rogueBuild.absoluteDomain = (game.rogueBuild.absoluteDomain || 0) + 1; } },
      { title: "反震装甲", desc: "最大生命 +18，反弹脉冲伤害提高 15%。", apply: () => { game.rogueBuild.maxHpBonus += 18; game.rogueBuild.damageMult += 0.15; game.rogueHpCarry = Math.min(145 + game.rogueBuild.maxHpBonus, game.rogueHpCarry + 18); } },
    ] : game.character === "singularity" ? [
      { title: "临界坍缩", desc: "奇点专属：命中积蓄更快，核心坍缩伤害提高 20%。", apply: () => { game.rogueBuild.criticalCollapse = (game.rogueBuild.criticalCollapse || 0) + 1; game.rogueBuild.damageMult += 0.20; } },
      { title: "引力透镜", desc: "定点引力场范围 +20%，奇点能量积蓄速度提高。", apply: () => { game.rogueBuild.gravityLens = (game.rogueBuild.gravityLens || 0) + 1; } },
    ] : [];
    const options = [...ROGUE_UPGRADES, ...characterUpgrades].sort(() => Math.random() - 0.5).slice(0, 3);
    options.forEach((upgrade) => {
      const button = document.createElement("button");
      button.className = "rogue-choice";
      button.innerHTML = `<span class="choice-kicker">SYNC MODULE</span><b>${upgrade.title}</b><small>${upgrade.desc}</small><span class="choice-action">安装模块 ↗</span>`;
      button.addEventListener("click", () => {
        upgrade.apply();
        if (game.player) game.rogueHpCarry = Math.min(100 + game.rogueBuild.maxHpBonus, game.rogueHpCarry);
        game.rogueBossIndex++;
        showRogueChoices("route");
      }, { once: true });
      choices.append(button);
    });
  } else {
    title.textContent = "选择下一段坐标";
    copy.textContent = `下一目标：${ROGUE_BOSSES[game.rogueBossIndex].name}。选择进入前的异常节点；已获得的模块将持续生效。`;
    const routes = [
      { title: "修复节点", desc: "恢复 30 点生命，稳定同步链路。", action: () => { game.rogueHpCarry = Math.min(100 + game.rogueBuild.maxHpBonus, game.rogueHpCarry + 30); } },
      { title: "过载节点", desc: "下一场战斗伤害提高 25%，但先损失 12 点生命。", action: () => { game.rogueBuild.damageMult += 0.25; game.rogueHpCarry = Math.max(1, game.rogueHpCarry - 12); } },
      { title: "回声节点", desc: "获得随机基础强化。", action: () => { ROGUE_UPGRADES[Math.floor(Math.random() * ROGUE_UPGRADES.length)].apply(); } },
    ];
    routes.forEach((route) => {
      const button = document.createElement("button");
      button.className = "rogue-choice";
      button.innerHTML = `<span class="choice-kicker">RIFT ROUTE</span><b>${route.title}</b><small>${route.desc}</small><span class="choice-action">确认坐标 ↗</span>`;
      button.addEventListener("click", () => {
        route.action();
        game.rogueContinuePending = true;
        game.rogueHpCarry = Math.min(100 + game.rogueBuild.maxHpBonus, game.rogueHpCarry + (game.rogueBuild.betweenStageHeal || 0));
        overlay.classList.add("hidden");
        setOverlay("start");
        ui.start.querySelector("h2").textContent = `目标：${ROGUE_BOSSES[game.rogueBossIndex].name}`;
        ui.start.querySelector(".panel-kicker").textContent = `RIFT ROUTE / BOSS ${String(game.rogueBossIndex + 1).padStart(2, "0")} OF 03`;
        ui.start.querySelector(".start-glyph").textContent = "⌁";
        ui.start.querySelector("p").innerHTML = `<span class="start-mission-line">${ROGUE_BOSSES[game.rogueBossIndex].codename}</span><br>${ROGUE_BOSSES[game.rogueBossIndex].subtitle}<br><span class="start-build-summary">构筑：伤害 ×${game.rogueBuild.damageMult.toFixed(2)} · 移速 +${game.rogueBuild.speedBonus} · 最大生命 +${game.rogueBuild.maxHpBonus}</span><br>已回收模块已同步。确认后进入下一坐标。`;
        ui.startButton.textContent = "进入下一战 ↗";
      }, { once: true });
      choices.append(button);
    });
  }
  setOverlay("rogue");
}

window.setGameMode = function(mode) {
  // 读取大厅刚刚保存的角色选择，确保不必刷新页面也能切换角色。
  try { const savedCharacter = localStorage.getItem("nullcore.character"); if (["prism", "bulwark", "singularity", "phantom", "paradox", "traveller", "judge", "mechanist", "illusion", "aleph", "fractal", "comet", "samurai", "nian", "celebrant"].includes(savedCharacter)) game.character = savedCharacter; } catch {}
  // 切换路由时结束隐藏中的战斗，避免返回大厅后后台继续运行。
  game.running = false;
  game.paused = false;
  game.ended = false;
  game.rogueContinuePending = false;
  if (mode === "rogue") { game.rogueMap = null; game.rogueLayer = 1; game.rogueNodeType = "boss"; }
  setOverlay("start");
  ui.restartButton.disabled=false;
  game.mode = mode === "rogue" ? "rogue" : mode === "endless" ? "endless" : mode === "beacon" ? "beacon" : mode === "newyear" ? "newyear" : mode === "coop" ? "coop" : "standard";
  // Coop boss index must be resolved in this function's scope; the similarly named
  // value inside newRun() is intentionally local to boss construction.
  const coopBossIndex = ({"refraction-prism":0,"refraction-meteor":1,"refraction-phantom":2,"refraction-mechanist":3,"refraction-judge":4})[coopBossId];
  document.getElementById("endless-minimap")?.classList.add("hidden");
  refreshBattleCharacterInfo();
  // 路由切换后的下一帧再测一次尺寸，兼容初次打开时模块加载与页面显隐的时序。
  requestAnimationFrame(() => resizeCanvas());
  if (game.mode === "newyear") {
    const hp=[0,12000,14000,17500][newYearDifficulty];ui.start.querySelector("h2").textContent="年兽挑战";ui.start.querySelector(".panel-kicker").textContent=`YEAR-END CALAMITY / DIFFICULTY ${newYearDifficulty}`;ui.start.querySelector(".start-glyph").textContent="✺";ui.start.querySelector("p").innerHTML=`新年限定 BOSS：年兽。<br>核心完整度 ${hp.toLocaleString()}。<br><span class="start-build-summary">万兽归年蓄力时击毁烟花；爆竹可打断普通技能。三个难度均拥有完整技能。</span>`;ui.startButton.textContent="挑战年兽 ↗";ui.restartButton.textContent="再次挑战 ↻";
  } else if(game.mode==="coop" && coopBossId==="nian"){ui.start.querySelector("h2").textContent="目标：年兽";ui.start.querySelector(".panel-kicker").textContent="CO-OP RAID / NIAN";ui.start.querySelector(".start-glyph").textContent="兽";ui.start.querySelector("p").innerHTML="协同独立挑战 · 180 秒。<br>使用 PICK 阶段锁定的同步体。";ui.startButton.textContent="开始挑战 ↗";ui.restartButton.textContent="再次挑战 ↻";
  } else if (game.mode === "beacon" || (game.mode === "coop" && coopBossIndex !== undefined)) {
    const names=["折射·棱镜","折射·流星","折射·幻灵","折射·机械师","折射·裁决者"]; const bans=["棱镜","流星","幻灵","机械师","裁决者"]; const hp=[9500,6000,4500,7000,10000];const displayIndex=game.mode==="coop"?coopBossIndex:beaconBossIndex;
    ui.start.querySelector("h2").textContent=`目标：${names[displayIndex]||names[0]}`; ui.start.querySelector(".panel-kicker").textContent=`BEACON COLLECTION / FLOOR ${displayIndex+1}`; ui.start.querySelector(".start-glyph").textContent="✧"; ui.start.querySelector("p").innerHTML=`${game.mode==="coop"?"独立协同挑战 · 限时 180 秒。":"信标收集协议 · 第 "+(displayIndex+1)+" 层。"}<br>核心完整度 ${hp[displayIndex]}。<br>${game.mode==="coop"?"使用本局 PICK 角色。":`本层禁用角色「${bans[displayIndex]}」。`}`; ui.startButton.textContent="开始挑战 ↗"; ui.restartButton.textContent="再次挑战 ↻";
  } else if(game.mode==="coop" && coopBossId==="zero"){ui.start.querySelector("h2").textContent="目标：ZERO";ui.start.querySelector(".panel-kicker").textContent="CO-OP RAID / ZERO";ui.start.querySelector("p").textContent="独立协同挑战 · 限时 180 秒。";ui.startButton.textContent="开始挑战 ↗";ui.restartButton.textContent="再次挑战 ↻";
  } else if (game.mode === "endless") {
    ui.start.querySelector("h2").textContent = "无尽模式"; ui.start.querySelector(".panel-kicker").textContent = "ENDLESS SURVIVAL / BUILD PROTOCOL"; ui.start.querySelector(".start-glyph").textContent = "∞";
    ui.start.querySelector("p").innerHTML = `将使用大厅当前选定的同步体。<br>击杀敌人获取经验，升级时选择强化与敌方词条。<br><span class="start-build-summary">每 5 级选择敌方词条；每 10 级挑战一次特性 BOSS。</span>`;
    ui.startButton.textContent = "开始生存 ↗"; ui.restartButton.textContent = "重新开始 ↻";
  } else if (game.mode === "rogue") {
    ui.start.querySelector("h2").textContent = "零域探索协议";
    ui.start.querySelector(".panel-kicker").textContent = "RIFT PROTOCOL / 3 TARGETS DETECTED";
    ui.start.querySelector(".start-glyph").textContent = "⌁";
    ui.start.querySelector("p").innerHTML = `<span class="start-mission-line">三阶段连续讨伐</span><br>击败异常体，选择路线并重构战斗构筑。<br><span class="start-build-summary">每次胜利：信标奖励 + 随机模块 · 失败将结束本次探索</span>`;
    ui.startButton.textContent = "开始探索 ↗";
    ui.restartButton.textContent = "再次探索 ↻";
  } else {
    const isLaunchBoss = launchEventBossDifficulty > 0;
    ui.start.querySelector("h2").textContent = isLaunchBoss ? "挑战 ZERO" : `目标：${({observer:"环形观测者",stalker:"裂隙猎手",fuse:"熔断主机"})[standardBattleTargetId] || "环形观测者"}`;
    ui.start.querySelector(".panel-kicker").textContent = isLaunchBoss ? `LAUNCH PROTOCOL / ZERO · ALERT ${launchEventBossDifficulty}` : "SIMULATION READY / NULL CORE";
    ui.start.querySelector(".start-glyph").textContent = isLaunchBoss ? "⬡" : "◇";
    ui.start.querySelector("p").innerHTML = isLaunchBoss ? `启航协议活动目标已锁定。<br>警报等级 ${launchEventBossDifficulty} · ZERO 核心完整度 ${[0,10000,13000,16000][launchEventBossDifficulty].toLocaleString()}。` : `已锁定目标：${({observer:"环形观测者",stalker:"裂隙猎手",fuse:"熔断主机"})[standardBattleTargetId] || "环形观测者"}。<br>移动、瞄准并击败异常体。观察攻击模式，寻找核心破绽。`;
    ui.startButton.textContent = isLaunchBoss ? "开始挑战 ↗" : "开始战斗 ↗";
    ui.restartButton.textContent = isLaunchBoss ? "再次挑战 ↻" : "再次进入 ↻";
  }
};

function togglePause(force) {
  if (!game.running || game.ended || (game.mode==="endless"&&game.endless?.pausedForChoice)) return;

  game.paused =
    typeof force === "boolean" ? force : !game.paused;

  setOverlay(game.paused ? "pause" : "");
  const exitActions=document.getElementById("endless-exit-actions");
  if(exitActions) exitActions.classList.toggle("hidden",game.mode!=="endless");
  if(game.paused && game.mode==="endless"){
    const e=game.endless||{},p=game.player||{},items=e.selectedUpgrades||[];
    if(ui.pauseSummary) ui.pauseSummary.innerHTML=`<div><b>等级 ${e.level||1}</b><span>生存 ${Math.floor((e.runTime||0)/60)}:${String(Math.floor((e.runTime||0)%60)).padStart(2,"0")} · 击杀 ${e.kills||0}</span></div><div><b>当前数值</b><span>角色 ${game.character||"prism"} · 生命 ${Math.ceil(p.hp||0)} / ${Math.ceil(p.maxHp||0)} · 护盾 ${Math.ceil(p.shield||0)} · 伤害 ×${(game.rogueBuild?.damageMult||1).toFixed(2)} · 攻速 ×${(1/(game.rogueBuild?.fireRateMult||1)).toFixed(2)} · 移速 ${Math.round(p.speed||0)} · 核心能量 ${Math.floor(game.ultEnergy||0)}%</span></div><div><b>已选升级</b><span>${items.length?items.map(x=>x.title).join("、"):"尚未选择"}</span></div><div><b>敌方词条</b><span>${(e.enemyAffixes||[]).length?e.enemyAffixes.map(x=>x.title).join("、"):"尚未强化"}</span></div>`;
  }

  if (game.paused) {
    addLog("模拟已暂停。");
  } else {
    addLog("模拟继续。");
  }
}

function finishEndlessExit(saveRecord){
  if(game.mode!=="endless"||!game.endless||game.endless.settled)return;
  const e=game.endless,record={date:new Date().toISOString(),character:game.character,level:e.level||1,kills:e.kills||0,runTime:Math.floor(e.runTime||0),upgrades:(e.selectedUpgrades||[]).map(x=>x.title),affixes:(e.enemyAffixes||[]).map(x=>x.title)};
  if(saveRecord){try{const key="nullcore.endless.records.v1",old=JSON.parse(localStorage.getItem(key)||"[]");old.unshift(record);localStorage.setItem(key,JSON.stringify(old.slice(0,30)));const best=JSON.parse(localStorage.getItem("nullcore.endless.best.v1")||"null");if(!best||record.level>best.level||(record.level===best.level&&record.runTime>best.runTime))localStorage.setItem("nullcore.endless.best.v1",JSON.stringify(record));}catch{showToast("本地记录保存失败，但本局奖励仍会结算");}}
  e.settled=true;game.running=false;game.paused=false;game.ended=true;
  const payout=Math.max(0,Number(e.levelUps)||Math.max(0,(e.level||1)-1))*20;
  if(!e.signalsSettled){e.signalsSettled=true;e.signalReward=payout;if(payout>0&&typeof window.awardEndlessSignals==="function")window.awardEndlessSignals(payout);}
  setOverlay("result");
  ui.resultKicker.textContent=saveRecord?"ENDLESS SURVIVAL / SAVED & SETTLED":"ENDLESS SURVIVAL / SETTLED";
  ui.resultTitle.textContent="本次生存已结算";
  ui.resultCopy.textContent=`生存时间 ${Math.floor((e.runTime||0)/60)} 分 ${Math.floor((e.runTime||0)%60)} 秒 · 达到等级 ${e.level||1} · 击杀 ${e.kills||0} · 本局升级 ${e.levelUps||0} 次 · 招募信标 +${e.signalReward||0}。${saveRecord?'本局记录已保存。':'本局奖励已发放；未保存本局记录。'}`;
  ui.restartButton.textContent="再次挑战 ↻";
  document.getElementById("endless-exit-actions")?.classList.add("hidden");
  updateHUD();
}
window.finishEndlessExit=finishEndlessExit;
document.getElementById("endless-exit")?.addEventListener("click",()=>finishEndlessExit(false));
document.getElementById("endless-save-exit")?.addEventListener("click",()=>finishEndlessExit(true));

// 悖论 R：首次按下放置锚点，再次按下立即回溯；致命伤优先触发。
function useParadoxR() {
  if (game.character !== "paradox" || !game.running || game.paused || game.ended) return;
  const p = game.player;
  if (!p) return;
  if (game.paradoxR > 0) { showToast(`轮回冷却 ${game.paradoxR.toFixed(1)}s`); return; }
  if (game.paradoxAnchor) {
    const a = game.paradoxAnchor; game.paradoxAnchor = null;
    p.x = a.x; p.y = a.y; p.hp = Math.max(1, Math.min(p.maxHp, a.hp));
    game.paradoxRiftLife = 10; game.paradoxRiftTimer = 0.5;
    game.hazards = game.hazards.filter(h => h.type !== "paradox-chaos"); game.hazards.push({type:"paradox-chaos",x:p.x,y:p.y,radius:250,life:10,maxLife:10});
    game.paradoxR = 35; emitParticles(p.x,p.y,"#9d7cff",55,240);
    showToast("轮回：回溯完成，时空乱流展开"); addLog("悖论触发轮回，恢复锚点生命并生成时空乱流。");
  } else {
    if ((game.paradox || 0) < 50) { showToast("悖论不足：轮回需要 50 点"); return; }
    game.paradox -= 50; game.paradoxAnchor = {x:p.x,y:p.y,hp:p.hp,expires:game.elapsed+20};
    emitParticles(p.x,p.y,"#9d7cff",18,110); showToast("时空锚点已放置：20 秒内再次按 R 回溯"); addLog("悖论放置时空锚点，记录位置与生命值。");
  }
}

// 调试模式下忽略所有玩家伤害，并将生命维持在上限。
function damagePlayer(amount, source = null) {
  const p = game.player;
  if (!p || game.bossDying || game.playerDying || (game.boss && game.boss.hp <= 0) || (game.invulnerable > 0 && !game._paradoxForceDamage)) return;
  if(game.mode==="endless"&&source&&source!==game.boss&&Number.isFinite(source.damageScale))amount*=source.damageScale;
  if (game.character === "traveller" && game.traveller?.rTimer > 0 && Math.random() < 0.20) { emitParticles(p.x,p.y,"#e4d9ff",18,150); game.hazards.push({type:"dodge-burst",x:p.x,y:p.y,radius:34,life:.32,maxLife:.32}); showToast("旅途的尾声：闪避成功"); return; }
  // 壁垒仍然正常承伤；受到伤害时转化为终结技能量。
  if (game.character === "paradox") {
    if (game.paradoxE > 0 && !game._paradoxReversal) {
      const source = game._paradoxDamageSource;
      if (source) { if (source === game.boss) damageBoss(amount, p.x, p.y, {noCharge:true}); else if (!source.dead) damageMinion(source, amount); }
      game.paradox = clamp(game.paradox + 5, 0, 200); return;
    }
    game.paradox = clamp(game.paradox + 5, 0, 200);
    if (game.paradoxAnchor && game.paradoxAnchor.expires > game.elapsed && p.hp - amount <= 0) { const a=game.paradoxAnchor; game.paradoxAnchor=null; p.x=a.x;p.y=a.y;p.hp=Math.max(1,Math.min(p.maxHp,a.hp));game.paradoxRiftLife=10;game.paradoxRiftTimer=.5;game.hazards = game.hazards.filter(h => h.type !== "paradox-chaos"); game.hazards.push({type:"paradox-chaos",x:p.x,y:p.y,radius:250,life:10,maxLife:10});game.paradoxR=35;game.invulnerable=.5;emitParticles(p.x,p.y,"#9d7cff",60,250);showToast("轮回自动触发：致命伤已回溯");addLog("致命伤触发轮回，取消本次攻击剩余结算。 ");return; }
  }
  if (game.character === "samurai") amount *= 1 - samuraiDamageReduction(p);
  if (game.character === "samurai" && (p.shield || 0) > 0) { const absorbed=Math.min(p.shield,amount); p.shield-=absorbed; amount-=absorbed; emitParticles(p.x,p.y,"#f4c1c1",5,70); if(amount<=0)return; }
  if (game.character === "bulwark") game.ultEnergy = clamp(game.ultEnergy + amount * 0.42, 0, 100);
  // 折射·裁决者：命中玩家的裁决者/小怪转移 1 层罪孽；来源减少，玩家增加。
  if (game.boss?.type === "refraction-judge" && source && (source === game.boss || (game.minions || []).includes(source))) {
    if (typeof transferJudgeSin === "function") transferJudgeSin(source, p, 1);
  }
  // 玩家使用「裁决」角色时的旧罪孽机制保持独立。
  if (game.character === "judge" && source && (source === game.boss || (game.minions || []).includes(source))) { source.judgeSin = Math.min(10, (source.judgeSin || 0) + 1); }
  if (game.character === "mechanist" && (game.mechShield || 0) > 0) { const absorbed = Math.min(game.mechShield, amount); game.mechShield -= absorbed; amount -= absorbed; emitParticles(p.x,p.y,"#63d8ff",8,90); if (amount <= 0) return; }
  if (DEBUG_MODE && game.debugInfiniteHealth !== false) {
    p.hp = p.maxHp;
    return;
  }
  p.hp -= amount;
  // 每次实际受击后获得 0.5 秒无敌，防止重叠弹幕造成瞬间连击。
  game.invulnerable = Math.max(game.invulnerable || 0, 0.5);
  emitParticles(p.x, p.y, COLORS.pink, 9, 105);
}

// ============================================================
// HUD
// ============================================================

function updateHUD() {
  const p = game.player;
  const b = game.boss;
  const bossTrack=document.querySelector(".boss-health-track"), bossHeading=document.querySelector(".boss-hp-value");if(game.mode==="endless"){if(bossTrack)bossTrack.style.display="none";if(bossHeading)bossHeading.style.display="none";}else{if(bossTrack)bossTrack.style.display="";if(bossHeading)bossHeading.style.display="";}

  if (p) {
    const hp = Math.max(0, p.hp);

    ui.playerHealthBar.style.width =
      `${100 * hp / p.maxHp}%`;

    ui.playerHealthText.textContent = (game.character === "samurai" || game.mode === "endless") ? `${Math.ceil(hp)} / ${p.maxHp} · 护盾 ${Math.ceil(p.shield||0)}` : `${Math.ceil(hp)} / ${p.maxHp}`;
  }

  ui.energyBar.style.width = `${game.ultEnergy}%`;
  ui.energyText.textContent = `${Math.floor(game.ultEnergy)}%`;
  const judgePanel=document.getElementById("judge-charge-panel");
  if(judgePanel){const active=game.character==="judge";judgePanel.style.display=active?"block":"none";
    const q=clamp(game.ultEnergy||0,0,100), rr=clamp(game.judgeRCharge||0,0,100);
    const qb=document.getElementById("judge-q-charge-bar"), qt=document.getElementById("judge-q-charge-text"), rb=document.getElementById("judge-r-charge-bar"), rt=document.getElementById("judge-r-charge-text");
    if(qb)qb.style.width=q+"%";if(qt)qt.textContent=(game.judgeQTimer>0?`强化 ${game.judgeQTimer.toFixed(1)}s`:Math.floor(q)+"%");
    if(rb)rb.style.width=rr+"%";if(rt)rt.textContent=(game.judgeRTimer>0?`审判 ${game.judgeRTimer.toFixed(1)}s`:Math.floor(rr)+"%");
    const sins=document.getElementById("judge-sin-total");if(sins){const targets=[...(game.minions||[]).filter(m=>!m.dead),...(game.boss&&game.boss.transition==="none"?[game.boss]:[])];const count=targets.filter(t=>(t.judgeSin||0)>0).length;sins.textContent=`罪孽目标：${count} · 总层数：${targets.reduce((a,t)=>a+(t.judgeSin||0),0)}`;}
  }
  const alephPanel = document.getElementById("aleph-status-panel");
  if (alephPanel) { alephPanel.style.display = game.character === "aleph" ? "block" : "none"; const q = document.getElementById("aleph-q-status"); const rupture = document.getElementById("aleph-rupture-status"); if(q) q.textContent = game.alephQTimer > 0 ? `清算 ${game.alephQTimer.toFixed(1)}s · ${game.alephQShotsLeft||0} 枚剩余` : (game.ultEnergy >= 100 ? "Q 清算就绪" : `Q 充能 ${Math.floor(game.ultEnergy)}%`); if(rupture) { const targets=[...(game.minions||[]),...(game.fuseSummons||[]),...(game.boss?[game.boss]:[])].filter(t=>t&&!t.dead&&t.hp>0); const best=targets.reduce((a,t)=>!a||(t.alephRupture||0)>(a.alephRupture||0)?t:a,null); rupture.textContent = best ? `最高破裂：${best.alephRupture||0}/100` : "破裂目标：无"; } }
  if (ui.singularityChargePanel) {
    const isSingularity = game.character === "singularity";
    ui.singularityChargePanel.style.display = isSingularity ? "block" : "none";
    const charge = clamp(game.singularityCharge ?? 10, 10, 100);
    ui.singularityChargeBar.style.width = `${charge}%`;
    ui.singularityChargeText.textContent = `${Math.floor(charge)}%`;
  }

  if (game.mode === "endless") {
    const e=game.endless||{};ui.phaseLabel.textContent=`等级 ${String(e.level||1).padStart(2,"0")} · ${e.bossActive?"BOSS 挑战":e.elite?"精英交战":"生存中"}`;ui.enemyLabel.textContent=e.boss?.name||e.elite?.name||"无尽敌潮";
  } else if (b) {
    const waveEncounter = game.mode === "rogue" && (game.rogueNodeType === "battle" || game.rogueNodeType === "elite");
    if (waveEncounter) {
      const living = (game.minions || []).filter(m => !m.dead && m.hp > 0);
      const eliteTarget = living.find(m => m.isElite);
      if (game.rogueNodeType === "elite" && eliteTarget) {
        ui.bossHealthBar.style.width = `${Math.max(0, Math.min(100, eliteTarget.hp / eliteTarget.maxHp * 100))}%`;
        ui.bossHealthText.textContent = `${Math.ceil(eliteTarget.hp)} / ${eliteTarget.maxHp}`;
        ui.enemyLabel.textContent = eliteTarget.name;
        const title = document.getElementById("combat-boss-title");
        const desc = document.getElementById("combat-boss-desc");
        // 始终以精英实体的 type 查找专属简报，避免沿用初始化时的关底 BOSS 文案。
        const eliteBriefings = {
          prismWarden: "棱镜护盾：三枚棱镜环绕核心。击破棱镜可逐步削弱护盾；护盾归零后核心过载，抓住窗口输出。",
          riftHerald: "裂隙召唤：裂隙牧者会持续召唤低阶单位，并在召唤物存活时获得护盾。优先清除召唤物再集中攻击本体。",
          shadeHound: "锁定冲刺：猎犬会标记玩家位置并高速突进。观察锁定预警，诱导它撞向场地边缘，趁失衡窗口攻击。",
          nullCartographer: "区域测绘：测绘者会在玩家附近绘制延迟爆发区。持续移动，避开蓝色标记区域并利用其攻击间隔反击。",
          meltdownSeed: "热量失控：核心热量持续上升，弹幕会随热量加速；达到过热阈值时释放大范围爆发。观察热量读数并保持距离。"
        };
        if (title) title.innerHTML = `${eliteTarget.name} <span>ELITE · ${(eliteTarget.type || "unknown").toUpperCase()}</span>`;
        if (desc) desc.textContent = eliteBriefings[eliteTarget.type] || eliteTarget.description || "精英异常体：观察攻击预警，在攻击间隙反击。";
        ui.phaseLabel.textContent = eliteTarget.houndState === "stun" ? "失衡窗口 · 进攻" : (eliteTarget.heat != null ? `核心热量 ${Math.floor(eliteTarget.heat)}%` : "精英机制 · 弹幕/空袭协议");
      } else if (game.rogueNodeType === "elite") {
        ui.bossHealthBar.style.width = "0%";
        ui.bossHealthText.textContent = "CLEAR";
        ui.phaseLabel.textContent = "精英信号消失";
      } else {
        const progress = Math.min(100, (game.rogueKills || 0) / (game.rogueKillGoal || 18) * 100);
        ui.bossHealthBar.style.width = `${progress}%`;
        ui.bossHealthText.textContent = `${game.rogueKills || 0} / ${game.rogueKillGoal || 18}`;
        ui.phaseLabel.textContent = `增援压力 · 存活 ${living.length}`;
      }
    } else {
    const hp = Math.max(0, b.hp);

    ui.bossHealthBar.style.width =
      `${100 * hp / b.maxHp}%`;

    ui.bossHealthText.textContent =
      `${Math.ceil(hp).toLocaleString()} / ${Math.ceil(b.maxHp).toLocaleString()} · ${Math.ceil(100 * hp / b.maxHp)}%`;

    // 阶段只由实际战斗状态决定，
    // 不再在 HUD 更新时擅自切换。
    if (b.type === "refraction-nian") {
      ui.phaseLabel.textContent=(b.nianStun||0)>0?`年兽瘫痪 ${b.nianStun.toFixed(1)}s`:(b.nianSkillState==='ultimate-charge'?'万兽归年 · 烟花反制窗口':(b.nianUltActive||0)>0?'万兽归年 · 径向吼叫':`年兽 · 阶段 ${b.hp>b.maxHp*.7?1:b.hp>b.maxHp*.3?2:3}`);
      const title=document.getElementById("combat-boss-title"),desc=document.getElementById("combat-boss-desc");if(title)title.innerHTML="年兽 <span>NIAN · YEAR-END CALAMITY</span>";if(desc)desc.textContent="观察扇形弹幕与固定落点预警；万兽归年蓄力时击毁烟花，至少三枚命中可打断终极技能。";
    } else if (b.type === "refraction-judge") {
      const sin=Math.max(0,Math.min(20,b.judgeSin||0)),reduction=100-sin*10;
      ui.phaseLabel.textContent=(b.judgeStun||0)>0?`裁决者瘫痪 ${b.judgeStun.toFixed(1)}s · 罪孽 ${sin}/20`:`罪孽 ${sin}/20 · 免伤 ${reduction}%`;
    } else if (b.type === "fuse") {
      if (b.phase === 1) ui.phaseLabel.textContent = "阶段 01 · 熔断核心";
      else if (b.phase === 2 || b.phase === 3) ui.phaseLabel.textContent = "阶段 02–03 · 双重复现";
      else ui.phaseLabel.textContent = b.fuseShutdown ? "阶段 04 · 核心永久瘫痪" : "阶段 04 · 无人机清除";
    } else if (b.phase === 1) {
      ui.phaseLabel.textContent = "阶段 01 · 观测";
    } else if (b.phase === 2) {
      ui.phaseLabel.textContent = "阶段 02 · 增压";
    } else {
      ui.phaseLabel.textContent = "阶段 03 · 失稳";
    }
    }
  }

  ui.skillStatus.textContent =
    game.skillCooldown > 0
      ? `${game.skillCooldown.toFixed(1)}s`
      : "就绪";

  ui.skillStatus.className =
    game.skillCooldown > 0
      ? "skill-locked"
      : "skill-ready";

  ui.ultStatus.textContent = game.character === "aleph" ? `Q ${game.alephQTimer>0?`清算 ${game.alephQTimer.toFixed(1)}s`:game.ultEnergy>=100?"就绪":Math.floor(game.ultEnergy)+"%"} · E ${game.skillCooldown>0?game.skillCooldown.toFixed(1)+"s":"启程就绪"} · 回复 ${game.alephHealTimer>0?game.alephHealTimer.toFixed(1):"0.0"}s` : game.character === "illusion" ? `Q ${game.illusionQActive?"虚像存续":game.ultEnergy>=100?"就绪":Math.floor(game.ultEnergy)+"%"} · E ${game.skillCooldown>0?game.skillCooldown.toFixed(1)+"s":"就绪"} · 闪避/移速 ${illusionFullDodgeActive()?"100% / +25%":"30%"}` : game.character === "mechanist" ? `Q ${game.mechQTimer>0?game.mechQTimer.toFixed(1)+"s":Math.floor(game.mechQCharge||0)+"%"} · R ${game.mechRTimer>0?game.mechRTimer.toFixed(1)+"s":Math.floor(game.mechRCharge||0)+"%"} · 空袭 ${game.mechAirstrikeCount||0}/10` : game.character === "judge" ? `Q ${game.judgeQTimer>0?`强化 ${game.judgeQTimer.toFixed(1)}s`:game.ultEnergy>=100?"就绪":Math.floor(game.ultEnergy)+"%"} · R ${Math.floor(game.judgeRCharge||0)}%${game.judgeRTimer>0?` · 裁决 ${game.judgeRTimer.toFixed(1)}s`:""}` : game.character === "paradox" ? `悖论 ${game.paradox||0}/200 · Q${game.paradoxQ>0?` ${game.paradoxQ.toFixed(1)}s`:`就绪`} · R${game.paradoxR>0?` ${game.paradoxR.toFixed(1)}s`:(game.paradoxAnchor?"回溯":"锚点")}` : game.character === "traveller" ? `Q ${game.traveller?.qCharging?`蓄能 ${Math.floor((game.traveller.qCharge||0)*10)}%`:game.ultCooldown>0?"冷却中":game.traveller?.qCooldown>0?"冷却中":game.ultEnergy>=100?"就绪":"充能中"} · R ${game.traveller?.rCooldown>0?game.traveller.rCooldown.toFixed(1)+"s":"就绪"}` : game.character === "samurai" ? `伤害 +${Math.round((samuraiDamageMultiplier()-1)*100)}% · 攻速 +${Math.round((samuraiDamageMultiplier()-1)*100)}% · 减伤 ${Math.round(samuraiDamageReduction()*100)}% · 剑豪 ${game.samuraiQTimer>0?game.samuraiQTimer.toFixed(1)+"s":game.ultEnergy>=100?"就绪":Math.floor(game.ultEnergy)+"%"} · E ${game.skillCooldown>0?game.skillCooldown.toFixed(1)+"s":"就绪"}` : game.character === "nian" ? `Q ${game.nianQTimer>0?game.nianQTimer.toFixed(1)+"s":game.ultCooldown>0?game.ultCooldown.toFixed(1)+"s":"就绪"} · 贺岁 ${game.nianCharge||0}/100 · R ${game.nianRActive?"引年中":game.nianRCooldown>0?`冷却 ${game.nianRCooldown.toFixed(1)}s`:(game.nianCharge||0)>=5?"可释放":"贺岁不足"}` : game.character === "celebrant" ? `Q ${game.celebrantQTimer>0?game.celebrantQTimer.toFixed(1)+"s":game.ultCooldown>0?game.ultCooldown.toFixed(1)+"s":"就绪"} · E ${game.celebrantETimer>0?game.celebrantETimer.toFixed(1)+"s":game.skillCooldown>0?game.skillCooldown.toFixed(1)+"s":"就绪"}` : game.character === "phantom" ? `Q ${game.phantomDomainTimer>0?`领域 ${game.phantomDomainTimer.toFixed(1)}s`:game.ultEnergy>=100?"就绪":Math.floor(game.ultEnergy)+"%"} · E ${game.skillCooldown>0?game.skillCooldown.toFixed(1)+"s":"就绪"}` : (game.ultEnergy >= 100 ? "可释放" : "充能中");
  if (game.ultCooldown > 0) ui.ultStatus.textContent += ` · Q冷却 ${game.ultCooldown.toFixed(1)}s`;

  ui.ultStatus.className =
    game.ultCooldown <= 0 && (game.character === "judge" ? (game.ultEnergy >= 100 || (game.judgeRCharge||0) >= 100) : game.character === "mechanist" ? (game.mechQCharge >= 100 || game.mechRCharge >= 100) : game.character === "paradox" ? ((game.paradox||0) >= 20 || (game.paradoxAnchor && game.paradoxR <= 0)) : game.character === "traveller" ? ((game.ultEnergy >= 100) || (game.traveller?.qCharging)) : game.character === "nian" ? (game.ultCooldown<=0&&(game.nianQTimer||0)<=0) : game.character === "celebrant" ? (game.ultCooldown<=0&&(game.celebrantQTimer||0)<=0) : game.ultEnergy >= 100)
      ? "skill-ready"
      : "skill-locked";
  const rStatus = document.querySelector("#r-skill-status");
  if (rStatus) {
    let text = "就绪", ready = false;
    if (game.character === "traveller") { const t=game.traveller||{}; text=t.rTimer>0?`${t.rTimer.toFixed(1)}s`:t.rCooldown>0?`${t.rCooldown.toFixed(1)}s`:"就绪"; ready=t.rTimer<=0&&t.rCooldown<=0; }
    else if (game.character === "paradox") { text=game.paradoxR>0?`${game.paradoxR.toFixed(1)}s`:game.paradoxAnchor?"回溯可用":"锚点可用"; ready=game.paradoxR<=0; }
    else if (game.character === "mechanist") { text=game.mechRTimer>0?`${game.mechRTimer.toFixed(1)}s`: `${Math.floor(game.mechRCharge||0)}%`; ready=(game.mechRCharge||0)>=100&&game.mechRTimer<=0; }
    else if (game.character === "judge") { text=game.judgeRTimer>0?`${game.judgeRTimer.toFixed(1)}s`:`${Math.floor(game.judgeRCharge||0)}%`; ready=(game.judgeRCharge||0)>=100&&game.judgeRTimer<=0; }
    else if (game.character === "nian") { text=game.nianRActive?"引年中":`${game.nianCharge||0}/100`; ready=(game.nianCharge||0)>=5&&!game.nianRActive&&(game.nianRCooldown||0)<=0; }
    rStatus.textContent=text; rStatus.className=ready?"skill-ready":"skill-locked";
  }
}

