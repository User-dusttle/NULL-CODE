// ============================================================
// FUSE-CORE 四阶段机制
// ============================================================

function spawnFuseSummon(kind) {
  const b = game.boss;
  if (!b || b.type !== "fuse") return;
  const observer = kind === "observer";
  const summon = {
    type: kind,
    name: observer ? "环形观测者「复现」" : "裂隙猎手「复现」",
    codename: observer ? "OBSERVER-ECHO" : "RIFT-ECHO",
    x: clamp(b.x + (observer ? -145 : 145), 70, game.width - 70),
    y: Math.max(100, b.y + 55),
    radius: observer ? 25 : 23,
    hp: observer ? 1350 : 1550,
    maxHp: observer ? 1350 : 1550,
    spin: 0, hitFlash: 0, timer: 0,
    shotTimer: observer ? 0.65 : 0.85,
    dashTimer: 2.6, dashTime: 0, vx: 0, vy: 0, dead: false,
  };
  if (!Array.isArray(game.fuseSummons)) game.fuseSummons = [];
  game.fuseSummons.push(summon);
  window.recordEnemyEncounter?.(observer ? "observerEcho" : "riftEcho");
  // Keep the legacy alias pointing at the first living summon for compatibility.
  game.fuseSummon = game.fuseSummons.find(x => !x.dead) || summon;
  addLog(observer
    ? "观测者复现体已实体化：环形弹幕正在建立。"
    : "裂隙猎手复现体已实体化：追踪与裂隙冲刺已启动。"
  );
  showToast(observer ? "弱化观测者出现" : "弱化裂隙猎手出现");
}

function getLivingFuseSummons() {
  return (game.fuseSummons || []).filter(s => !s.dead && s.hp > 0);
}

function damageFuseSummon(damage, sourceX, sourceY, target = null) {
  const s = target || (game.fuseSummons || []).find(x => !x.dead && x.hp > 0) || game.fuseSummon;
  // 复现体伤害与死亡结算仅允许发生在熔断主机的双重复现阶段。
  // 避免普通小怪/其他模式残留引用误触发 ZERO 专属提示。
  if (!game.boss || game.boss.type !== "fuse" || !game.fuseSummonProtocolActive || !s || !(game.fuseSummons || []).includes(s) || s.dead || s.hp <= 0) return false;
  const samuraiBefore=s.hp;
  const ruptureScale = 1 + Math.min(100, Math.max(0, Number(s.alephRupture) || 0)) / 100;
  s.hp = Math.max(0, s.hp - damage * ruptureScale);
  s.hitFlash = 0.12;
  const color = s.type === "observer" ? COLORS.violet : COLORS.pink;
  if (sourceX !== undefined && sourceY !== undefined) emitParticles(sourceX, sourceY, color, 3, 65);
  if (s.hp <= 0) {
    s.dead = true;
    spawnDeathEffect(s.x, s.y, "summon", color, s.radius || 24);
    emitParticles(s.x, s.y, color, 30, 180);
    if (!ultimateChargeBlocked()) game.ultEnergy = clamp(game.ultEnergy + 12, 0, 100);
    const living = getLivingFuseSummons();
    game.fuseSummon = living[0] || null;
    addLog(`${s.name} 已被击败。剩余复现体：${living.length}/2。`);
    if (living.length === 0 && game.fuseSummonProtocolActive) {
      game.fuseSummonProtocolActive = false;
      game.enemyBullets = [];
      addLog("双重复现协议解除。FUSE-CORE 护盾解除，核心重新暴露。");
      showToast("两个复现体均已消灭：核心恢复可攻击状态");
    } else {
      showToast(`${s.name} 已消灭，另一个复现体仍在运行`);
    }
  }
  if(game.character==="samurai"&&(game.samuraiQTimer||0)>0) samuraiRecordDamage(Math.max(0,samuraiBefore-s.hp));
  return true;
}

function updateFuseSummon(dt, s) {
  const b = game.boss;
  const p = game.player;
  if (!s || s.dead || s.hp <= 0 || !b || b.type !== "fuse" || !p) return;
  s.timer += dt;
  s.spin += dt * (s.type === "observer" ? 1.8 : 2.6);
  s.hitFlash = Math.max(0, s.hitFlash - dt);
  if (s.type === "observer") {
    const tx = clamp(b.x + Math.sin(s.timer * 0.72) * game.width * 0.22 - 95, 55, game.width - 55);
    const ty = Math.max(105, b.y + 65 + Math.sin(s.timer * 1.15) * 18);
    s.x += (tx - s.x) * Math.min(1, dt * 2.3);
    s.y += (ty - s.y) * Math.min(1, dt * 2.3);
    s.shotTimer -= dt;
    if (s.shotTimer <= 0) {
      const aim = angleTo(s, p), gap = aim + Math.PI;
      for (let i = 0; i < 16; i++) {
        const a = s.spin + i * Math.PI * 2 / 16;
        if (Math.abs(angleDiff(a, gap)) < 0.34) continue;
        const speed = 132;
        game.enemyBullets.push({ x:s.x, y:s.y, vx:Math.cos(a)*speed, vy:Math.sin(a)*speed, radius:4, life:5.2, damage:6, color:COLORS.violet });
      }
      s.shotTimer = 1.55;
    }
  } else {
    s.dashTimer -= dt;
    if (s.dashTime > 0) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.dashTime -= dt;
      s.x = clamp(s.x, s.radius + 10, game.width - s.radius - 10);
      s.y = clamp(s.y, 80, game.height * 0.62);
    } else {
      const tx = clamp(b.x + Math.sin(s.timer * 1.3) * game.width * 0.24 + 105, 55, game.width - 55);
      const ty = Math.max(100, b.y + 48 + Math.sin(s.timer * 1.7) * 35);
      s.x += (tx - s.x) * Math.min(1, dt * 2.8);
      s.y += (ty - s.y) * Math.min(1, dt * 2.8);
    }
    if (s.dashTimer <= 0 && s.dashTime <= 0) {
      const a = angleTo(s, p);
      s.vx = Math.cos(a) * 390; s.vy = Math.sin(a) * 260;
      s.dashTime = 0.28; s.dashTimer = 3.2;
      emitParticles(s.x, s.y, COLORS.pink, 10, 120);
    }
    s.shotTimer -= dt;
    if (s.shotTimer <= 0) {
      const aim = angleTo(s, p);
      for (let i = -2; i <= 2; i++) {
        const a = aim + i * 0.17, speed = 180;
        game.enemyBullets.push({ x:s.x, y:s.y, vx:Math.cos(a)*speed, vy:Math.sin(a)*speed, radius:4.2, life:4.3, damage:7, color:COLORS.pink });
      }
      s.shotTimer = 1.25;
    }
  }
}

function spawnFuseDrones() {
  const b = game.boss;
  if (!b || b.type !== "fuse" || b.fuseDronesSpawned) return;
  b.fuseDronesSpawned = true;
  game.fuseDrones = [];
  for (let i = 0; i < 10; i++) {
    game.fuseDrones.push({
      id: i,
      angle: Math.PI * 2 * i / 10,
      orbitRadius: 78 + (i % 2) * 18,
      radius: 9,
      hp: 240,
      maxHp: 240,
      x: b.x,
      y: b.y,
      shootTimer: 1.1 + i * 0.12,
      dead: false,
    });
  }
  b.fuseAttackMode = 0;
  b.fuseAttackModeTimer = 4.5;
  addLog("阶段 04：防御无人机部署完成。每架无人机 240 HP，并为核心提供 10% 减伤。");
  showToast("阶段 04：摧毁 10 架无人机");
}

function spawnFuseLaser() {
  const b = game.boss;
  const p = game.player;
  if (!b || !p || b.type !== "fuse") return;
  const a = angleTo(b, p);
  const length = Math.hypot(game.width, game.height) * 1.15;
  game.hazards.push({
    type: "fuse-laser",
    x1: b.x, y1: b.y,
    x2: b.x + Math.cos(a) * length,
    y2: b.y + Math.sin(a) * length,
    angle: a,
    life: 0.9,
    maxLife: 0.9,
    telegraph: 0.58,
    fired: false,
    damage: 16,
  });
  addLog("FUSE-CORE 锁定玩家位置：高能激光即将发射。");
  showToast("警告：高能激光锁定");
}

function updateFuseMechanics(dt) {
  const b = game.boss;
  if (!b || b.type !== "fuse") return;

  // 第一阶段：核心窗口每 10 秒循环，前 5 秒开放。
  if (b.phase === 1 && !b.fuseShutdown) {
    b.fuseCycleTimer += dt;
    if (b.fuseCycleTimer >= 10) {
      b.fuseCycleTimer -= 10;
      b.fuseCoreIndex = (b.fuseCoreIndex + 1) % 4;
      addLog(`核心轮转至节点 ${b.fuseCoreIndex + 1}/4。`);
    }
    const open = b.fuseCycleTimer < 5;
    if (open !== b.fuseWeakpointOpen) {
      b.fuseWeakpointOpen = open;
      addLog(open ? "核心弱点开放 5 秒：立即攻击。" : "核心护盾闭合：等待下一轮窗口。");
      showToast(open ? "核心弱点开放" : "核心护盾闭合");
    }
  }

  // 第一阶段：周期性激光锁定。先给出预警，再沿锁定方向发射。
  if (b.phase === 1 && !b.fuseShutdown) {
    b.fusePhaseOneLaserCooldown = (b.fusePhaseOneLaserCooldown ?? 3.5) - dt;
    if (b.fusePhaseOneLaserCooldown <= 0) {
      spawnFuseLaser();
      b.fusePhaseOneLaserCooldown = 6.8;
    }
  }

  // 第四阶段：无人机环绕、独立射击，四种攻击模式轮转。
  if (b.phase === 4 && b.fuseDronesSpawned && !b.fuseShutdown) {
    b.fuseAttackModeTimer -= dt;
    if (b.fuseAttackModeTimer <= 0) {
      b.fuseAttackMode = (b.fuseAttackMode + 1) % 4;
      b.fuseAttackModeTimer = 4.5;
      const modes = ["定向射击", "环形弹幕", "区域空袭", "高能激光"];
      addLog(`FUSE-CORE 攻击协议切换：${modes[b.fuseAttackMode]}。`);
      showToast(`攻击协议：${modes[b.fuseAttackMode]}`);
      if (b.fuseAttackMode === 3) b.fuseLaserCooldown = 0.25;
      if (b.fuseAttackMode === 2) b.airstrikeCooldown = 0.4;
    }

    const alive = game.fuseDrones.filter(d => !d.dead && d.hp > 0);
    for (const d of alive) {
      d.angle += dt * (0.8 + d.id * 0.012);
      const tx = b.x + Math.cos(d.angle) * d.orbitRadius;
      const ty = b.y + Math.sin(d.angle) * d.orbitRadius * 0.72;
      d.x += (tx - d.x) * Math.min(1, dt * 5);
      d.y += (ty - d.y) * Math.min(1, dt * 5);
      d.shootTimer -= dt;
      if (d.shootTimer <= 0 && b.fuseAttackMode === 0) {
        const p = game.player;
        if (p) {
          const a = angleTo(d, p);
          const speed = 145 + (10 - alive.length) * 4;
          game.enemyBullets.push({ x:d.x, y:d.y, vx:Math.cos(a)*speed, vy:Math.sin(a)*speed, radius:3.5, life:4.2, damage:5, color:COLORS.orange });
        }
        d.shootTimer = Math.max(0.8, 2.2 - (10 - alive.length) * 0.06);
      }
    }

    if (b.fuseAttackMode === 3) {
      b.fuseLaserCooldown -= dt;
      if (b.fuseLaserCooldown <= 0) {
        spawnFuseLaser();
        b.fuseLaserCooldown = 4.5;
      }
    }
  }

  // 激光先预警，随后判定玩家是否处于线段附近。
  const p = game.player;
  for (const h of game.hazards) {
    if (h.type !== "fuse-laser") continue;
    if (h.fired) {
      h.life -= dt;
      continue;
    }
    h.life -= dt;
    h.telegraph -= dt;
    if (h.telegraph <= 0) {
      h.fired = true;
      h.life = 0.18; // 激光命中后保留短暂光束闪光
      if (p && game.invulnerable <= 0) {
        const vx = h.x2 - h.x1, vy = h.y2 - h.y1;
        const denom = vx * vx + vy * vy || 1;
        const t = clamp(((p.x - h.x1) * vx + (p.y - h.y1) * vy) / denom, 0, 1);
        const qx = h.x1 + t * vx, qy = h.y1 + t * vy;
        if (Math.hypot(p.x - qx, p.y - qy) < p.radius + 8) {
          damagePlayer(h.damage, game.boss);
          emitParticles(p.x, p.y, COLORS.pink, 16, 130);
          showToast("高能激光命中");
          addLog(`受到 ${h.damage} 点激光伤害。`);
        }
      }
    }
  }
  game.hazards = game.hazards.filter(h => h.type !== "fuse-laser" || h.life > 0);
}

function updateFuseTransition() {
  const b = game.boss;
  if (!b || b.type !== "fuse" || b.transition !== "none") return;

  if (b.phase === 1 && b.hp <= b.maxHp * 0.70) {
    b.phase = 2;
    b.fuseCycleTimer = 0;
    b.fuseWeakpointOpen = true;
    b.attackTimer = 0;
    game.enemyBullets = [];
    game.fuseSummons = [];
    game.fuseSummon = null;
    game.fuseSummonProtocolActive = true;
    game.nextEnemyShot = game.elapsed + 0.65;
    ui.phaseLabel.textContent = "阶段 02–03 · 双重复现";
    addLog("核心协议崩解。观测者与裂隙猎手同时实体化！先击败两个复现体。");
    showToast("双重复现：观测者 + 裂隙猎手");
    emitParticles(b.x, b.y, COLORS.violet, 34, 190);
    spawnFuseSummon("observer");
    spawnFuseSummon("stalker");
  } else if ((b.phase === 2 || b.phase === 3) && getLivingFuseSummons().length === 0 && b.hp <= b.maxHp * 0.30) {
    game.fuseSummonProtocolActive = false;
    b.phase = 4;
    b.attackTimer = 0;
    game.enemyBullets = [];
    game.nextEnemyShot = game.elapsed + 0.45;
    ui.phaseLabel.textContent = "阶段 04 · 无人机清除";
    addLog("双重复现协议全部失效。FUSE-CORE 启动最终防御网。");
    spawnFuseDrones();
    showToast("阶段 04：摧毁全部无人机");
    emitParticles(b.x, b.y, COLORS.orange, 46, 220);
  }
}


function updateZeroMechanics(dt) {
  const b = game.boss, p = game.player;
  if (!b || b.type !== "zero" || !p || b.transition !== "none") return;
  const d = b.zeroDifficulty || 1;
  b.zeroBombTimer = (b.zeroBombTimer ?? 5) - dt;
  if (b.zeroBombTimer <= 0) {
    const count = 2 + d;
    for (let i = 0; i < count; i++) {
      const a = Math.PI * 2 * i / count + game.elapsed * 0.13;
      const spread = 105 + (i % 2) * 52;
      const x = clamp(p.x + Math.cos(a) * spread, 58, game.width - 58);
      const y = clamp(p.y + Math.sin(a) * spread, 58, game.height - 58);
      const life = 1.25 - d * 0.08;
      game.hazards.push({ type:"zero-bombardment", x, y, radius:58 + d * 5, life, maxLife:life, damage:8 + d * 2, color:"#ff644f", fired:false });
    }
    b.zeroBombTimer = Math.max(4.3, 7.4 - d * 0.8);
    addLog("ZERO：区域轰炸锁定。注意地面标记。");
  }
  // ZERO 的自主无人机只在阶段二开始部署；最多同时存在两架。
  if (b.phase >= 2) {
    b.zeroDroneTimer = (b.zeroDroneTimer ?? 3.5) - dt;
    const livingDrones = game.minions.filter(m => m.type === "zeroDrone" && !m.dead && m.hp > 0);
    if (b.zeroDroneTimer <= 0 && livingDrones.length < 2) {
      const side = livingDrones.length ? -1 : (Math.random() < .5 ? -1 : 1);
      const x = clamp(b.x + side * 92, 42, game.width - 42);
      const y = clamp(b.y + 62, 42, game.height * .55);
      game.minions.push({ type:"zeroDrone", name:"ZERO 自律无人机", color:"#ff8067", x, y, homeX:x, homeY:y, radius:15, hp:260, maxHp:260, age:0, shootTimer:1.25, spawnTimer:.45, spawnDuration:.45, dead:false, isZeroSummon:true });
      window.recordEnemyEncounter?.("zeroDrone");
      addLog("ZERO：自律无人机已部署。");
      showToast("ZERO 部署了自律无人机");
      b.zeroDroneTimer = 8.5;
    }
  }
  if (b.phase === 3) {
    b.zeroOverloadTimer = (b.zeroOverloadTimer ?? 4.5) - dt;
    if (b.zeroOverloadTimer <= 0) {
      const n = 18 + d * 4;
      for (let i = 0; i < n; i++) {
        const a = i * Math.PI * 2 / n + b.spin;
        const v = 135 + d * 22;
        game.enemyBullets.push({ x:b.x, y:b.y, vx:Math.cos(a)*v, vy:Math.sin(a)*v, radius:4.5, life:5, damage:7+d, color:"#ff465f" });
      }
      b.zeroOverloadTimer = Math.max(5.5, 8.5 - d * 0.8);
      addLog("ZERO：核心过载，释放全向弹幕。");
      showToast("警告：ZERO 核心过载");
      emitParticles(b.x,b.y,"#ff4b58",34,220);
    }
  }
}

function spawnEnemyShotPattern() {
  const b = game.boss;
  const p = game.player;

  if (!b || !p || b.transition !== "none") return;

  const phase = b.phase;
  const aimed = angleTo(b, p);

  if (b.type === "zero") {
    const d = b.zeroDifficulty || 1;
    const speed = 158 + d * 23 + (phase - 1) * 22;
    const color = phase === 1 ? "#ffb46e" : phase === 2 ? "#ff765f" : "#ff405f";
    const pattern = (b.zeroPattern = ((b.zeroPattern || 0) + 1) % 4);
    if (pattern === 0) {
      for (let i = -1; i <= 1; i++) { const a = aimed + i * (0.10 + d * 0.025); game.enemyBullets.push({x:b.x,y:b.y+18,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,radius:5+d*.35,life:5,damage:7+d*2,color}); }
    } else if (pattern === 1) {
      const count = 7 + d * 2;
      for (let i=0;i<count;i++) { const offset=(i-(count-1)/2)*0.13; if (Math.abs(offset)<0.12 && d===1) continue; const a=aimed+offset; game.enemyBullets.push({x:b.x,y:b.y,vx:Math.cos(a)*speed*.88,vy:Math.sin(a)*speed*.88,radius:4.5,life:5.5,damage:6+d*2,color}); }
    } else if (pattern === 2) {
      for (const side of [-1,1]) for (let k=0;k<2;k++) { const a=aimed+side*(0.30+k*0.13); game.enemyBullets.push({x:b.x+side*22,y:b.y+8,vx:Math.cos(a)*speed*1.35,vy:Math.sin(a)*speed*1.35,radius:6,life:3.2,damage:9+d*2,color:"#ff8d70"}); }
    } else {
      for (let i=0;i<2+d;i++) { const a=aimed+(i-(1+d)/2)*0.22; game.enemyBullets.push({x:b.x,y:b.y+12,vx:Math.cos(a)*265,vy:Math.sin(a)*265,radius:8,life:2.6,damage:8+d,color:"#ff9b72",homing:true,zeroHoming:true,homingTime:1.25,turnRate:3.9+d*.25,zeroTrail:[]}); }
    }
    return;
  }

  // BOSS 02：裂隙猎手，使用交叉扇形与追踪弹，节奏更急促。
  if (b.type === "stalker") {
    if (phase === 1) {
      // 阶段一：朝地图中心发射，不瞄准玩家，也不冲刺。
      const center = { x: game.width * 0.5, y: game.height * 0.5 };
      const centerAngle = angleTo(b, center);
      for (const offset of [-0.22, -0.11, 0, 0.11, 0.22]) {
        const a = centerAngle + offset;
        const speed = 175;
        game.enemyBullets.push({ x: b.x, y: b.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, radius: 4.5, life: 4.5, damage: 9, color: COLORS.cyan });
      }
    } else if (phase === 2) {
      // 阶段二常规攻击：清晰的五发扇形弹幕。
      for (let i = -2; i <= 2; i++) {
        const a = aimed + i * 0.16;
        const speed = 205;
        game.enemyBullets.push({ x: b.x, y: b.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, radius: 4.8, life: 4.8, damage: 10, color: COLORS.violet });
      }
    } else {
      // 阶段三保留扇形机制，增加子弹数量和速度。
      for (let i = -3; i <= 3; i++) {
        const a = aimed + i * 0.15;
        const speed = 250;
        game.enemyBullets.push({ x: b.x, y: b.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, radius: 5, life: 4.5, damage: 11, color: COLORS.pink });
      }
    }
    return;
  }

  // FUSE-CORE 四阶段攻击协议。
  if (b.type === "fuse") {
    if ((phase === 2 || phase === 3) && game.fuseSummon && !game.fuseSummon.dead) return;
    if (phase === 1) {
      // 熔断炮列：短促宽扇形。
      for (let i = -3; i <= 3; i++) {
        const a = aimed + i * 0.16;
        game.enemyBullets.push({ x:b.x, y:b.y+14, vx:Math.cos(a)*150, vy:Math.sin(a)*150, radius:5, life:5, damage:9, color:COLORS.orange });
      }
    } else if (phase === 2) {
      // 弱化观测者：带安全缺口的环形弹幕。
      const gap = aimed + Math.PI;
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI * 2 / 16 + b.spin;
        if (Math.abs(angleDiff(a, gap)) < 0.32) continue;
        game.enemyBullets.push({ x:b.x, y:b.y, vx:Math.cos(a)*145, vy:Math.sin(a)*145, radius:4.2, life:5.4, damage:8, color:COLORS.violet });
      }
    } else if (phase === 3) {
      // 弱化裂隙猎手：快速扇形与交叉弹道，不启用完整冲刺状态机。
      for (let i = -2; i <= 2; i++) {
        const a = aimed + i * 0.14;
        game.enemyBullets.push({ x:b.x, y:b.y, vx:Math.cos(a)*215, vy:Math.sin(a)*215, radius:4.6, life:4.5, damage:9, color:COLORS.pink });
      }
      for (const offset of [-0.34, 0.34]) {
        const a = aimed + offset + Math.PI / 2;
        game.enemyBullets.push({ x:b.x, y:b.y, vx:Math.cos(a)*150, vy:Math.sin(a)*150, radius:3.8, life:4.5, damage:7, color:COLORS.cyan });
      }
    } else {
      // 第四阶段由四种攻击协议控制；2=空袭时暂停普通弹幕，3=激光时发射激光。
      if (b.fuseShutdown || b.fuseAttackMode === 2 || b.fuseAttackMode === 3) return;
      if (b.fuseAttackMode === 1) {
        for (let i = 0; i < 18; i++) {
          const a = i * Math.PI * 2 / 18 + b.spin;
          game.enemyBullets.push({ x:b.x, y:b.y, vx:Math.cos(a)*165, vy:Math.sin(a)*165, radius:4.4, life:5.2, damage:8, color:COLORS.orange });
        }
      } else {
        for (let i = -2; i <= 2; i++) {
          const a = aimed + i * 0.13;
          game.enemyBullets.push({ x:b.x, y:b.y, vx:Math.cos(a)*205, vy:Math.sin(a)*205, radius:4.6, life:4.6, damage:8, color:COLORS.orange });
        }
      }
    }
    return;
  }

  if (phase === 1) {
    // 第一阶段：三连瞄准弹
    for (const offset of [-0.18, 0, 0.18]) {
      const a = aimed + offset;
      const speed = 155;

      game.enemyBullets.push({
        x: b.x,
        y: b.y + 15,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        radius: 5,
        life: 5,
        damage: 12,
        color: COLORS.pink,
      });
    }
  } else if (phase === 2) {
    // 第二阶段：带安全缺口的环形弹幕
    const gap = aimed + Math.PI;

    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI * 2 / 12 + b.spin;

      if (Math.abs(angleDiff(a, gap)) < 0.31) {
        continue;
      }

      const speed = 175;

      game.enemyBullets.push({
        x: b.x,
        y: b.y + 10,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        radius: 4.5,
        life: 5.5,
        damage: 10,
        color: COLORS.pink,
      });
    }
  } else {
    // 第三阶段：高速交错环形弹幕
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI * 2 / 16 + b.spin * 1.4;
      const speed = i % 2 ? 225 : 175;

      game.enemyBullets.push({
        x: b.x,
        y: b.y + 8,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        radius: 4.5,
        life: 5.5,
        damage: 11,
        color: i % 2 ? COLORS.pink : COLORS.orange,
      });
    }
  }
}

// ============================================================
// 空袭
// ============================================================

function spawnAirstrike() {
  // 固定两个落点，避免安全区域被一次性封死。
  const count = 2;

  for (let i = 0; i < count; i++) {
    game.hazards.push({
      type: "airstrike",

      x: rand(55, game.width - 55),
      y: rand(game.height * 0.3, game.height * 0.85),

      radius: 30,
      life: 1.8,
      maxLife: 1.8,
      fired: false,
    });
  }

  addLog("空袭锁定：注意地面标记。");
  showToast("警告：检测到空间轰击");
}

function fireAirstrikeRing(hazard) {
  const count = 10;
  const offset = Math.random() * Math.PI * 2;

  emitParticles(
    hazard.x,
    hazard.y,
    COLORS.orange,
    20,
    140
  );

  for (let i = 0; i < count; i++) {
    const a = offset + i * Math.PI * 2 / count;
    const speed = 132;

    game.enemyBullets.push({
      x: hazard.x,
      y: hazard.y,

      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,

      radius: 4.5,
      life: 4.5,
      damage: hazard.damage || 10,
      color: hazard.eliteAirstrike ? "#ff668a" : COLORS.orange,
      sourceMinion: hazard.sourceMinion || null,
    });
  }
}

// ============================================================
// BOSS 阶段转换与终极大招
// ============================================================

function startBossUltimate() {
  const b = game.boss;

  if (b.ultimateTriggered) return;

  b.ultimateTriggered = true;
  b.transition = "charge";
  b.transitionTimer = 2.4;
  b.ultimateRingTimer = 0;
  b.ultimateCircleTimer = 0.65;
  b.ultimateSpiralAngle = rand(0, Math.PI * 2);

  // 大招开始时清场，也清除尚未引爆的空袭标记。
  game.minions = [];
  game.enemyBullets = [];
  game.hazards = game.hazards.filter(hazard => hazard.type !== "airstrike");

  addLog("观测者开始终极充能。");
  showToast("警告：观测者正在充能");
}

function finishBossUltimate() {
  const b = game.boss;

  b.transition = "none";
  b.phase = 2;
  b.airstrikeCooldown = 4.5;

  // 立即允许第二阶段攻击重新计时
  game.nextEnemyShot = game.elapsed + 0.6;

  ui.phaseLabel.textContent = "阶段 02 · 增压";

  addLog("观测者进入第二阶段。");
  showToast("阶段 02：增压");

  emitParticles(
    b.x,
    b.y,
    COLORS.violet,
    35,
    180
  );
}

function spawnStalkerRing(x, y, count = 12, speed = 145) {
  const p = game.player;
  const safeAngle = p ? angleTo({ x, y }, p) + Math.PI : 0;
  const offset = rand(0, Math.PI * 2);
  for (let i = 0; i < count; i++) {
    const a = offset + i * Math.PI * 2 / count;
    if (Math.abs(angleDiff(a, safeAngle)) < 0.24) continue;
    game.enemyBullets.push({
      x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      radius: 4.2, life: 5.2, damage: 8, color: COLORS.cyan,
    });
  }
}

function spawnStalkerSeal(x, y) {
  // 阶段一转阶段专用标记：不可摧毁，存活至 20 秒转场结束。
  game.hazards.push({
    type: "stalker-seal", x, y, radius: 25,
    life: 20, maxLife: 20, crossTimer: 0.1, ringTimer: 1.45,
    fired: false,
  });
}

function fireStalkerSealCross(seal) {
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    game.enemyBullets.push({
      x: seal.x, y: seal.y,
      vx: Math.cos(a) * 165, vy: Math.sin(a) * 165,
      radius: 4.2, life: 5.2, damage: 8, color: COLORS.pink,
    });
  }
}

function fireStalkerRift(hazard) {
  emitParticles(hazard.x, hazard.y, COLORS.pink, 18, 145);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    game.enemyBullets.push({
      x: hazard.x, y: hazard.y,
      vx: Math.cos(a) * 185, vy: Math.sin(a) * 185,
      radius: 4.5, life: 4.5, damage: 9, color: COLORS.pink,
    });
  }
  spawnStalkerRing(hazard.x, hazard.y, 10, 115);
}

function updateStalkerMovement(dt) {
  const b = game.boss;
  const p = game.player;
  if (!b || !p || b.type !== "stalker" || b.transition !== "none") return;

  // PHASE 01：只沿场地中央周围的椭圆轨道移动，绝不冲刺。
  if (b.phase === 1) {
    b.stalkerOrbitAngle = (b.stalkerOrbitAngle ?? -Math.PI / 2) + dt * 1.35;
    const rx = Math.min(game.width * 0.25, 205);
    const ry = Math.min(game.height * 0.19, 125);
    b.x = game.width * 0.5 + Math.cos(b.stalkerOrbitAngle) * rx;
    b.y = game.height * 0.36 + Math.sin(b.stalkerOrbitAngle) * ry;
    return;
  }

  // PHASE 02/03：普通追猎循环 hunt -> charge -> dash -> stun。
  b.stalkerStateTimer = Math.max(0, (b.stalkerStateTimer ?? 0) - dt);
  b.stalkerDashCooldown = Math.max(0, (b.stalkerDashCooldown ?? 0) - dt);

  if (!b.stalkerState || b.stalkerState === "orbit") {
    b.stalkerState = "hunt";
    b.stalkerStateTimer = 1.4;
  }

  if (b.stalkerState === "hunt") {
    const dx = p.x - b.x;
    const dy = p.y - b.y;
    const a = Math.atan2(dy, dx) + Math.PI * 0.62;
    const orbitRadiusX = b.phase === 3 ? 135 : 165;
    const orbitRadiusY = b.phase === 3 ? 100 : 120;
    const tx = clamp(p.x + Math.cos(a) * orbitRadiusX, 50, game.width - 50);
    const ty = clamp(p.y + Math.sin(a) * orbitRadiusY, 55, game.height * 0.60);
    const blend = Math.min(1, dt * (b.phase === 3 ? 3.2 : 2.0));
    b.x += (tx - b.x) * blend;
    b.y += (ty - b.y) * blend;

    if (b.stalkerStateTimer <= 0 && b.stalkerDashCooldown <= 0) {
      b.stalkerState = "charge";
      b.stalkerStateTimer = b.phase === 3 ? 0.42 : 0.72;
      b.stalkerTargetX = p.x;
      b.stalkerTargetY = p.y;
      addLog("裂隙猎手停止攻击，开始蓄力。冲刺目标将在蓄力结束时锁定。");
      showToast("警告：冲刺路线预备中");
      game.hazards = game.hazards.filter(h => h.type !== "stalker-telegraph");
      game.hazards.push({
        type: "stalker-telegraph", x1: b.x, y1: b.y,
        x2: p.x, y2: p.y, life: b.stalkerStateTimer,
        maxLife: b.stalkerStateTimer,
      });
    } else if (b.stalkerStateTimer <= 0) {
      b.stalkerStateTimer = 0.25;
    }
  } else if (b.stalkerState === "charge") {
    // 红色预警跟随玩家位置；冲刺开始前才最终锁定坐标。
    const warning = game.hazards.find(h => h.type === "stalker-telegraph");
    if (warning) {
      warning.x1 = b.x; warning.y1 = b.y;
      warning.x2 = p.x; warning.y2 = p.y;
      warning.life = b.stalkerStateTimer;
      warning.maxLife = Math.max(warning.maxLife, b.stalkerStateTimer);
    }
    if (b.stalkerStateTimer <= 0) {
      b.stalkerTargetX = clamp(p.x, 25, game.width - 25);
      b.stalkerTargetY = clamp(p.y, 25, game.height - 25);
      b.stalkerStartX = b.x;
      b.stalkerStartY = b.y;
      const dx = b.stalkerTargetX - b.x;
      const dy = b.stalkerTargetY - b.y;
      const len = Math.hypot(dx, dy) || 1;
      b.stalkerDashVx = dx / len;
      b.stalkerDashVy = dy / len;
      b.stalkerDashDuration = b.phase === 3 ? 0.19 : 0.31;
      b.stalkerState = "dash";
      b.stalkerStateTimer = b.stalkerDashDuration;
      b.stalkerSideShotTimer = 0;
      b.stalkerHitPlayer = false;
      game.hazards = game.hazards.filter(h => h.type !== "stalker-telegraph");
      game.hazards.push({
        type: "stalker-slash", x1: b.x, y1: b.y,
        x2: b.stalkerTargetX, y2: b.stalkerTargetY,
        life: b.stalkerDashDuration + 0.12,
        maxLife: b.stalkerDashDuration + 0.12,
      });
    }
  } else if (b.stalkerState === "dash") {
    const duration = b.stalkerDashDuration || 0.31;
    const progress = clamp(1 - b.stalkerStateTimer / duration, 0, 1);
    b.x = b.stalkerStartX + (b.stalkerTargetX - b.stalkerStartX) * progress;
    b.y = b.stalkerStartY + (b.stalkerTargetY - b.stalkerStartY) * progress;

    // 冲刺期间沿运动方向的左右两侧发射弹幕。
    b.stalkerSideShotTimer -= dt;
    if (b.stalkerSideShotTimer <= 0) {
      const direction = Math.atan2(b.stalkerDashVy, b.stalkerDashVx);
      for (const side of [-1, 1]) {
        const a = direction + side * Math.PI / 2;
        game.enemyBullets.push({
          x: b.x, y: b.y,
          vx: Math.cos(a) * 175, vy: Math.sin(a) * 175,
          radius: 4.3, life: 4.5, damage: 8, color: COLORS.pink,
        });
      }
      b.stalkerSideShotTimer = 0.075;
    }

    // 冲刺本体碰到玩家时每次冲刺只结算一次伤害。
    if (!b.stalkerHitPlayer && game.invulnerable <= 0 && distance(b, p) < b.radius + p.radius) {
      damagePlayer(18, game.boss);
      b.stalkerHitPlayer = true;
      emitParticles(p.x, p.y, COLORS.pink, 12, 115);
      showToast("裂隙冲撞命中");
      addLog("被裂隙猎手的冲刺路径命中，受到 18 点伤害。");
    }

    if (b.stalkerStateTimer <= 0) {
      b.x = b.stalkerTargetX;
      b.y = b.stalkerTargetY;
      spawnStalkerRing(b.x, b.y, b.phase === 3 ? 14 : 11, b.phase === 3 ? 170 : 138);
      emitParticles(b.x, b.y, COLORS.cyan, 24, 180);
      b.stalkerState = "stun";
      b.stalkerStateTimer = b.phase === 3 ? 1.0 : 3.0;
      addLog(`冲刺结束。裂隙猎手眩晕 ${b.phase === 3 ? 1 : 3} 秒。`);
    }
  } else if (b.stalkerState === "stun") {
    if (b.stalkerStateTimer <= 0) {
      b.stalkerState = "hunt";
      b.stalkerStateTimer = b.phase === 3 ? 0.8 : 1.3;
      b.stalkerDashCooldown = b.phase === 3 ? 0.45 : 0.9;
    }
  }
}

function updateStalkerTransition(dt) {
  const b = game.boss;

  // PHASE 01 -> PHASE 02：20 秒裂隙封锁，BOSS 全程隐身。
  if (b.transition === "none" && b.phase === 1 && b.hp <= b.maxHp * 0.65) {
    b.transition = "stalker_rifts";
    b.transitionTimer = 20;
    b.stalkerRiftTimer = 0;
    b.stalkerRiftCount = 0;
    b.stalkerState = "orbit";
    game.enemyBullets = [];
    game.minions = [];
    game.hazards = game.hazards.filter(h => h.type === "ultimate");
    addLog("裂隙封锁启动：猎手隐身，四个裂隙标记将依次生成。");
    showToast("警告：裂隙封锁，持续 20 秒");
  }

  if (b.transition === "stalker_rifts") {
    b.transitionTimer -= dt;
    b.stalkerRiftTimer -= dt;
    if (b.stalkerRiftTimer <= 0 && b.stalkerRiftCount < 4) {
      spawnStalkerSeal(
        rand(55, game.width - 55),
        rand(55, game.height - 55)
      );
      b.stalkerRiftCount++;
      b.stalkerRiftTimer = 5;
      addLog(`裂隙标记 ${b.stalkerRiftCount}/4 已生成。`);
    }
    if (b.transitionTimer <= 0) {
      game.hazards = game.hazards.filter(h => h.type !== "stalker-seal");
      b.transition = "none";
      b.phase = 2;
      b.x = game.width * 0.5;
      b.y = game.height * 0.34;
      b.stalkerState = "hunt";
      b.stalkerStateTimer = 1.5;
      b.stalkerDashCooldown = 1.6;
      b.attackTimer = 0.5;
      game.nextEnemyShot = game.elapsed + 0.6;
      spawnStalkerRing(b.x, b.y, 14, 145);
      ui.phaseLabel.textContent = "阶段 02 · 高速追猎";
      addLog("裂隙封锁结束。猎手在中央显形，发射环形弹幕。");
      showToast("阶段 02：高速追猎");
      emitParticles(b.x, b.y, COLORS.pink, 30, 185);
    }
    return;
  }

  // PHASE 02 -> PHASE 03：隐身，在裂隙之间连续穿梭。
  if (b.transition === "none" && b.phase === 2 && b.hp <= b.maxHp * 0.30) {
    b.transition = "stalker_warp";
    b.transitionTimer = 5.5;
    // 第三阶段入口：在场地内生成可见传送门，作为阶段转换的明确目标。
    game.hazards = game.hazards.filter(h => h.type !== "stalker-phase-portal");
    for (let i = 0; i < 3; i++) {
      const angle = -Math.PI / 2 + i * Math.PI * 2 / 3;
      game.hazards.push({
        type: "stalker-phase-portal",
        x: clamp(game.width * 0.5 + Math.cos(angle) * game.width * 0.29, 58, game.width - 58),
        y: clamp(game.height * 0.40 + Math.sin(angle) * game.height * 0.27, 58, game.height - 58),
        radius: 30, life: 5.5, maxLife: 5.5, spin: angle,
      });
    }
    b.stalkerWarpTimer = 0.25;
    b.stalkerWarpState = "wait";
    b.stalkerWarpSource = { x: b.x, y: b.y };
    b.stalkerWarpDestination = null;
    b.stalkerWarpIndex = 0;
    game.enemyBullets = [];
    game.hazards = game.hazards.filter(h => h.type !== "ultimate");
    addLog("裂隙穿梭启动：猎手隐身，开始在空间裂隙间高速跃迁。");
    showToast("警告：裂隙穿梭");
  }

  if (b.transition === "stalker_warp") {
    b.transitionTimer -= dt;
    b.stalkerWarpTimer -= dt;

    if (b.stalkerWarpState === "wait" && b.stalkerWarpTimer <= 0 && b.transitionTimer > 0) {
      const dest = {
        x: rand(55, game.width - 55),
        y: rand(60, game.height * 0.76),
      };
      b.stalkerWarpDestination = dest;
      b.stalkerWarpState = "telegraph";
      b.stalkerWarpTimer = 0.52;
      game.hazards.push({
        type: "stalker-telegraph",
        x1: b.stalkerWarpSource.x, y1: b.stalkerWarpSource.y,
        x2: dest.x, y2: dest.y,
        life: 0.52, maxLife: 0.52,
      });
      spawnStalkerSeal(b.stalkerWarpSource.x, b.stalkerWarpSource.y);
      // 传送阶段的源裂隙不会自行消失，抵达后再销毁。
      const seal = game.hazards[game.hazards.length - 1];
      seal.type = "stalker-warp-source";
      seal.life = 6;
      seal.maxLife = 6;
    } else if (b.stalkerWarpState === "telegraph" && b.stalkerWarpTimer <= 0) {
      const dest = b.stalkerWarpDestination;
      if (dest) {
        b.stalkerStartX = b.stalkerWarpSource.x;
        b.stalkerStartY = b.stalkerWarpSource.y;
        b.stalkerTargetX = dest.x;
        b.stalkerTargetY = dest.y;
        b.stalkerWarpState = "dash";
        b.stalkerWarpTimer = b.phase === 3 ? 0.17 : 0.23;
        b.x = b.stalkerStartX;
        b.y = b.stalkerStartY;
        game.hazards = game.hazards.filter(h => h.type !== "stalker-telegraph");
      }
    } else if (b.stalkerWarpState === "dash") {
      const duration = b.phase === 3 ? 0.17 : 0.23;
      const progress = clamp(1 - b.stalkerWarpTimer / duration, 0, 1);
      b.x = b.stalkerStartX + (b.stalkerTargetX - b.stalkerStartX) * progress;
      b.y = b.stalkerStartY + (b.stalkerTargetY - b.stalkerStartY) * progress;
      const p = game.player;
      if (p && game.invulnerable <= 0 && distance(b, p) < b.radius + p.radius && !b.stalkerWarpHit) {
        damagePlayer(18, game.boss);
        b.stalkerWarpHit = true;
        emitParticles(p.x, p.y, COLORS.pink, 12, 115);
      }
      if (b.stalkerWarpTimer <= 0) {
        b.x = b.stalkerTargetX;
        b.y = b.stalkerTargetY;
        // 销毁出发裂隙；到达点发射环形弹幕。
        const source = b.stalkerWarpSource;
        game.hazards = game.hazards.filter(h => !(h.type === "stalker-warp-source" && Math.hypot(h.x - source.x, h.y - source.y) < 2));
        spawnStalkerRing(b.x, b.y, 12, 155);
        emitParticles(b.x, b.y, COLORS.pink, 20, 180);
        b.stalkerWarpSource = { x: b.x, y: b.y };
        b.stalkerWarpState = "wait";
        b.stalkerWarpTimer = 0.2;
        b.stalkerWarpHit = false;
        b.stalkerWarpIndex++;
      }
    }

    if (b.transitionTimer <= 0) {
      game.hazards = game.hazards.filter(h => h.type !== "stalker-warp-source" && h.type !== "stalker-telegraph" && h.type !== "stalker-phase-portal");
      b.transition = "none";
      b.phase = 3;
      b.x = game.width * 0.5;
      b.y = game.height * 0.30;
      b.stalkerState = "hunt";
      b.stalkerStateTimer = 0.8;
      b.stalkerDashCooldown = 0.45;
      game.nextEnemyShot = game.elapsed + 0.35;
      ui.phaseLabel.textContent = "阶段 03 · 裂隙过载";
      addLog("裂隙穿梭结束。猎手进入过载状态，冲刺间隔缩短。");
      showToast("阶段 03：裂隙过载");
      emitParticles(b.x, b.y, COLORS.pink, 35, 210);
    }
    return;
  }
}

function updateBossTransition(dt) {
  const b = game.boss;
  if (b.type && b.type.startsWith("refraction-")) return;

  if (b.type === "fuse") {
    updateFuseTransition();
    return;
  }

  // 裂隙猎手有独立阶段转场，不套用观测者的终极螺旋。
  if (b.type === "stalker") {
    updateStalkerTransition(dt);
    return;
  }
  if (b.type === "zero") {
    if (b.phase === 1 && b.hp <= b.maxHp * 0.70) { b.phase = 2; ui.phaseLabel.textContent = "阶段 02 · 自主改写"; addLog("ZERO：自主武装协议已启用。"); showToast("ZERO 进入第二阶段"); emitParticles(b.x,b.y,"#ff765f",32,190); }
    if (b.phase === 2 && b.hp <= b.maxHp * 0.30) { b.phase = 3; ui.phaseLabel.textContent = "阶段 03 · 无限制模式"; addLog("ZERO：限制器解除。核心过载开始。"); showToast("警告：ZERO 限制器解除"); b.zeroOverloadTimer = 2.2; emitParticles(b.x,b.y,"#ff405f",48,240); }
    return;
  }

  // 65% 血量触发大招，只会发生一次
  if (
    b.phase === 1 &&
    !b.ultimateTriggered &&
    b.hp <= b.maxHp * 0.65
  ) {
    startBossUltimate();
  }

  // 充能阶段
  if (b.transition === "charge") {
    b.transitionTimer -= dt;

    // 紫色粒子向 BOSS 汇聚
    if (Math.random() < 0.65 && (game.particles || []).length < 220) {
      const a = rand(0, Math.PI * 2);
      const r = rand(65, 125);

      const x = b.x + Math.cos(a) * r;
      const y = b.y + Math.sin(a) * r;

      game.particles.push({
        x,
        y,

        vx: (b.x - x) * 1.5,
        vy: (b.y - y) * 1.5,

        life: 0.55,
        maxLife: 0.55,
        r: rand(2, 4),
        color: COLORS.violet,
      });
    }

    if (b.transitionTimer <= 0) {
      b.transition = "rings";
      b.transitionTimer = 5.5;
      b.ultimateRingTimer = 0;

      addLog("观测者释放终极螺旋弹幕。");
      showToast("危险：螺旋弹幕");
    }

    return;
  }

  // 观测者终极阶段：四臂旋转螺旋 + 独立环形弹幕，保留两层弹道。
  if (b.transition === "rings") {
    b.transitionTimer -= dt;
    b.ultimateRingTimer -= dt;
    b.ultimateCircleTimer = (b.ultimateCircleTimer ?? 0.75) - dt;

    if (b.ultimateRingTimer <= 0) {
      const arms = 4;
      const speed = 165;
      for (let i = 0; i < arms; i++) {
        const a = b.ultimateSpiralAngle + i * Math.PI * 2 / arms;
        game.enemyBullets.push({
          x: b.x, y: b.y,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          radius: 4.5, life: 5.5, damage: 9,
          color: COLORS.violet,
        });
      }
      b.ultimateSpiralAngle += 0.115;
      b.ultimateRingTimer = 0.14;
    }

    // 每 0.82 秒补一轮完整圆环，旋转螺旋仍持续运行。
    if (b.ultimateCircleTimer <= 0) {
      const count = 12;
      const offset = b.ultimateSpiralAngle * 0.55;
      for (let i = 0; i < count; i++) {
        const a = offset + i * Math.PI * 2 / count;
        game.enemyBullets.push({
          x: b.x, y: b.y,
          vx: Math.cos(a) * 118,
          vy: Math.sin(a) * 118,
          radius: 3.8, life: 5.8, damage: 7,
          color: i % 2 ? COLORS.pink : COLORS.violet,
        });
      }
      b.ultimateCircleTimer = 0.82;
    }

    if (b.transitionTimer <= 0) finishBossUltimate();
    return;
  }

  // 大招结束后，低于 30% 血量进入第三阶段
  if (
    b.phase === 2 &&
    b.transition === "none" &&
    b.hp <= b.maxHp * 0.30
  ) {
    b.phase = 3;

    game.nextEnemyShot = game.elapsed + 0.45;

    ui.phaseLabel.textContent = "阶段 03 · 失稳";

    addLog("警告：观测结构失稳。");
    showToast("BOSS 进入失稳阶段");

    emitParticles(
      b.x,
      b.y,
      COLORS.orange,
      40,
      200
    );
  }
}



// ============================================================
// 第五层：折射·裁决者 / SIN JUDGMENT
// ============================================================
function applyJudgeSin(target, amount = 1, skillExecution = false) {
  if (!target || amount <= 0) return 0;
  const b = game.boss;
  if (target === b) {
    if (b.judgeStun > 0) return 0;
    const before = b.judgeSin || 0;
    b.judgeSin = Math.min(20, before + amount);
    if (before < 20 && b.judgeSin >= 20) {
      b.judgeStun = 7;
      b.judgeAttackTimer = 99;
      b.judgeSkillTimer = 99;
      b.judgeSpiral = 0;
      b.judgeAirstrike=null;b.judgeShockwave=null;
      game.hazards = (game.hazards || []).filter(h => !String(h.type || '').startsWith('judge-'));
      game.enemyBullets = (game.enemyBullets || []).filter(q => !q.judgeBossBullet && !q.judgeCrossBullet);
      addLog('折射·裁决者罪孽达到 20：审判核心崩溃，进入 7 秒瘫痪！');
      showToast('裁决者瘫痪：7 秒输出窗口');
      emitParticles(b.x, b.y, '#ffe5a0', 22, 190);
    }
    return b.judgeSin - before;
  }
  if (target === game.player) {
    const before = target.sin || 0;
    target.sin = Math.min(20, before + amount);
    if (before < 20 && target.sin >= 20) {
      target.hp = 0;
      addLog('玩家罪孽达到 20：触发处决。');
      showToast('罪孽满溢：处决');
    }
    return target.sin - before;
  }
  if ((game.minions || []).includes(target)) {
    const before = target.sin || 0;
    target.sin = Math.min(20, before + amount);
    if (before < 20 && target.sin >= 20 && !target.dead) {
      target.sin = 20;
      damageMinion(target, target.hp + 99999);
      if (skillExecution && target.dead) { target._judgeCrossSpawned=true; spawnJudgeCross(target.x,target.y); }
      addLog(`${target.name || '小怪'}罪孽达到 20，被处决。`);
      showToast('小怪罪孽满溢：处决');
    }
    return target.sin - before;
  }
  return 0;
}
function transferJudgeSin(source, target, amount = 1) {
  if (!target || amount <= 0) return 0;
  if (source && source !== target) source.sin = Math.max(0, (source.sin || 0) - amount);
  return applyJudgeSin(target, amount);
}
function spawnJudgeCross(x, y) {
  const crosses = game.judgeCrosses || (game.judgeCrosses = []);
  if (crosses.filter(c => !c.dead && c.hp > 0).length >= 3) return null;
  const cross = {x:clamp(x,42,game.width-42),y:clamp(y,70,game.height-55),radius:22,hp:750,maxHp:750,shootTimer:1.15+Math.random()*.45,spin:Math.random()*Math.PI*2,dead:false,hitFlash:0};
  crosses.push(cross);
  window.recordEnemyEncounter?.('judgeCross');
  addLog('裁决者的审判处决触发：场地生成一座罪孽十字架。');
  showToast('罪孽十字架出现 · 750 HP');
  emitParticles(cross.x,cross.y,'#e8c77b',8,90);
  return cross;
}
function damageJudgeCross(cross, damage) {
  if (!cross || cross.dead || cross.hp <= 0) return false;
  const samuraiBefore=cross.hp;
  cross.hp = Math.max(0, cross.hp - Math.max(0, Number(damage) || 0));
  cross.hitFlash = .12;
  if (cross.hitParticleCooldown <= 0) { emitParticles(cross.x,cross.y,'#ffe4a0',1,38); cross.hitParticleCooldown=.08; }
  if (cross.hp <= 0) {
    cross.dead = true;
    const p = game.player, b = game.boss;
    const desired = Math.floor((p?.sin || 0) * .5);
    const transfer = b?.type === 'refraction-judge' ? Math.min(desired,Math.max(0,20-(b.judgeSin||0))) : 0;
    if (transfer > 0 && b?.type === 'refraction-judge') {
      p.sin = Math.max(0,(p.sin||0)-transfer);
      applyJudgeSin(b,transfer);
    }
    game.hazards.push({type:'judge-cross-break',x:cross.x,y:cross.y,radius:48,life:.55,maxLife:.55});
    emitParticles(cross.x,cross.y,'#f4d68e',12,130);
    addLog(`十字架被摧毁：将玩家 ${transfer} 层罪孽传递给裁决者。`);
    showToast(transfer ? `罪孽转移：${transfer} 层` : '十字架已摧毁');
  }
  if(game.character==="samurai"&&(game.samuraiQTimer||0)>0) samuraiRecordDamage(Math.max(0,samuraiBefore-cross.hp));
  return true;
}
function judgeBossMinionKill(minion, transferToPlayer = false) {
  if (!minion || minion.dead) return false;
  if (transferToPlayer && (minion.sin || 0) > 0) {
    applyJudgeSin(game.player, minion.sin);
    minion.sin = 0;
  }
  const x=minion.x,y=minion.y;
  damageMinion(minion, minion.hp + 99999);
  if (minion.dead && !minion._judgeCrossSpawned) { minion._judgeCrossSpawned=true; spawnJudgeCross(x,y); }
  return minion.dead;
}
function judgeHitCreature(target, stacks, damage = 0) {
  if (!target || target.dead || target.hp <= 0) return;
  if (target === game.player) {
    if (damage > 0) damagePlayer(damage, null);
    if (game.boss?.type === 'refraction-judge') game.boss.judgeSin=Math.max(0,(game.boss.judgeSin||0)-1);
    applyJudgeSin(target, stacks);
  } else if (target === game.boss) {
    // 裁决者的技能不会命中本体。
  } else if ((game.minions || []).includes(target)) {
    if (damage > 0) damageMinion(target, damage);
    if (!target.dead) applyJudgeSin(target, stacks, true);
    if (target.dead && !target._judgeCrossSpawned) { target._judgeCrossSpawned=true; spawnJudgeCross(target.x,target.y); }
  }
}
function updateJudgeBoss(dt) {
  const b=game.boss,p=game.player;
  if (!b || b.type !== 'refraction-judge' || !p) return;
  // 只统计裁决者自己的弹幕；总量硬上限降低，避免弹幕实体与逐帧碰撞检查堆积。
  game._judgeBulletCount=(game.enemyBullets||[]).reduce((n,q)=>n+((q.judgeBossBullet||q.judgeCrossBullet)?1:0),0);
  b.judgeSin=Math.max(0,Math.min(20,b.judgeSin||0));
  for (const c of game.judgeCrosses || []) {
    if (c.dead) continue;
    c.hitFlash=Math.max(0,(c.hitFlash||0)-dt);
    c.hitParticleCooldown=Math.max(0,(c.hitParticleCooldown||0)-dt);
    c.spin+=dt*.7;
    c.shootTimer-=dt;
    if (c.shootTimer<=0) {
      const aim=Math.atan2(p.y-c.y,p.x-c.x),count=5,offset=c.spin;
      for(let i=0;i<count;i++) refractionShot(c.x,c.y,offset+i*Math.PI*2/count,156,5,3.6,'#e9c879',3.8,{sourceJudgeCross:true,judgeCrossBullet:true});
      refractionShot(c.x,c.y,aim,178,5,3.8,'#fff0bd',3.4,{sourceJudgeCross:true,judgeCrossBullet:true});
      c.shootTimer=4.8;
    }
  }
  game.judgeCrosses=(game.judgeCrosses||[]).filter(c=>!c.dead&&c.hp>0);
  if (b.judgeStun>0) {
    b.judgeStun=Math.max(0,b.judgeStun-dt);
    if (b.judgeStun<=0) {
      b.judgeSin=10;b.judgeTick=5;b.judgeDecayTimer=18;b.judgeAttackTimer=1.0;b.judgeSkillTimer=3.2;b.judgeSkillIndex=0;
      addLog('裁决者从瘫痪中恢复：罪孽重置为 10。');showToast('裁决者恢复行动 · 罪孽 10');
      emitParticles(b.x,b.y,'#d9c5ff',42,190);
    }
    return;
  }
  // 玩家与小怪每 5 秒累积罪孽；裁决者改为每 18 秒才自然消退 1 层，避免罪孽刚转移就被清空。
  b.judgeTick-=dt;
  while(b.judgeTick<=0){
    b.judgeTick+=5;
    applyJudgeSin(p,1);
    for(const m of game.minions||[]) if(!m.dead&&(m.spawnTimer||0)<=0) applyJudgeSin(m,1);
  }
  b.judgeDecayTimer=(b.judgeDecayTimer??18)-dt;
  if(b.judgeDecayTimer<=0){
    b.judgeDecayTimer+=18;
    b.judgeSin=Math.max(0,(b.judgeSin||0)-1);
    addLog(`裁决者罪孽自然消退：当前 ${b.judgeSin} 层。`);
  }
  // 「审判！」独立循环：每 8 秒处决一只小怪并生成十字架，不再被其他技能的轮转冷却拖慢。
  b.judgeExecutionTimer=(b.judgeExecutionTimer??2.8)-dt;
  if(b.judgeExecutionTimer<=0){
    const target=(game.minions||[]).filter(m=>!m.dead&&m.hp>0&&(m.spawnTimer||0)<=0).reduce((best,m)=>!best||(m.sin||0)>(best.sin||0)?m:best,null);
    if(target){
      judgeBossMinionKill(target,true);
      addLog(`「审判！」：${target.name} 被处决，罪孽转移给玩家并生成十字架。`);
      showToast('审判执行：小怪被处决 · 十字架生成');
      b.judgeExecutionTimer=8.5;
    }else{
      b.judgeExecutionTimer=1.0;
      if((game.minions||[]).filter(m=>!m.dead&&m.hp>0).length===0) spawnMinion('drifter');
    }
  }
  // 主普攻：双向旋转螺旋弹幕，中央保留可穿行间隙。
  b.judgeAttackTimer-=dt;
  if(b.judgeAttackTimer<=0){
    b.judgeSpiral=(b.judgeSpiral||0)+.30;
    // 单层 10 发螺旋弹幕，略微提高弹速与迭代频率，仍保留明显弹幕缺口。
    for(let i=0;i<10;i++){
      const a=b.judgeSpiral+i*Math.PI*2/10;
      refractionShot(b.x,b.y,a,168,5,3.8,'#d9bd78',3.8,{judgeBossBullet:true});
    }
    b.judgeAttackTimer=1.7;
  }
  b.judgeSkillTimer-=dt;
  if(b.judgeSkillTimer<=0){
    const skill=(b.judgeSkillIndex||0)%4;b.judgeSkillIndex=skill+1;
    if(skill===0){ // 吾等无罪
      b.judgeSin=Math.max(0,b.judgeSin-1);
      for(let i=0;i<10;i++){
        const a=b.judgeSpiral+i*Math.PI*2/10;
        refractionShot(b.x,b.y,a,180,5,4,'#fff0b4',4.0,{judgeBossBullet:true,judgeSkillBullet:true,sinOnHit:true});
      }
      b.judgeSkillTimer=10.5;addLog('裁决者施放「吾等无罪」：环形罪孽弹幕扩散。');
    }else if(skill===1){ // 尔等有罪
      const candidates=[p,...(game.minions||[]).filter(m=>!m.dead&&m.hp>0&&(m.spawnTimer||0)<=0)];
      const target=candidates.reduce((best,t)=>!best||(t.sin||0)>(best.sin||0)?t:best,null)||p;
      b.judgeAirstrike={x:target.x,y:target.y,radius:94,timer:1.35,target};
      game.hazards.push({type:'judge-airstrike-warning',x:target.x,y:target.y,radius:94,life:1.35,maxLife:1.35});
      b.judgeSkillTimer=12;addLog('裁决者施放「尔等有罪」：锁定罪孽最高目标，空袭即将降临。');
    }else if(skill===2){ // 速速退下
      b.judgeShockwave={radius:0,maxRadius:Math.max(game.width,game.height)*.72,timer:.72,hit:false};
      game.hazards.push({type:'judge-shockwave',x:b.x,y:b.y,radius:0,life:.72,maxLife:.72});
      b.judgeSkillTimer=9.5;addLog('裁决者施放「速速退下！」：审判冲击波扩散。');
    }else if(skill===3){ // 开脱
      const lost=Math.floor((b.judgeSin||0)*.25);
      b.judgeSin=Math.max(0,b.judgeSin-lost);
      for(let i=0;i<lost;i++){
        const pool=['drifter','pulseCrawler','spikeTurret','aegisWeaver','phaseSkipper'];
        const m=spawnMinion(pool[Math.floor(Math.random()*pool.length)]);
        if(m)m.sin=1;
      }
      addLog(`「开脱」：裁决者舍弃 ${lost} 层罪孽，召唤 ${lost} 只继承罪孽的小怪。`);
      b.judgeSkillTimer=15;
    }
  }
  if(b.judgeAirstrike){
    b.judgeAirstrike.timer-=dt;
    if(b.judgeAirstrike.timer<=0){
      const h=b.judgeAirstrike;b.judgeAirstrike=null;
      const targets=[p,...(game.minions||[]).filter(m=>!m.dead&&m.hp>0&&(m.spawnTimer||0)<=0)];
      for(const t of targets)if(Math.hypot(t.x-h.x,t.y-h.y)<=h.radius+(t.radius||0))judgeHitCreature(t,2,t===p?18:90);
      game.hazards.push({type:'judge-airstrike-impact',x:h.x,y:h.y,radius:h.radius,life:.55,maxLife:.55});
      emitParticles(h.x,h.y,'#ffe6a3',18,165);addLog('「尔等有罪」空袭落地：范围内生物罪孽 +2。');
    }
  }
  if(b.judgeShockwave){
    const w=b.judgeShockwave;w.timer-=dt;w.radius=Math.min(w.maxRadius,w.radius+dt*620);const wh=(game.hazards||[]).find(h=>h.type==="judge-shockwave");if(wh)wh.radius=w.radius;
    for(const t of [p,...(game.minions||[]).filter(m=>!m.dead&&m.hp>0&&(m.spawnTimer||0)<=0)]){
      const d=Math.hypot(t.x-b.x,t.y-b.y);
      if(!t._judgeShockHit&&d<=w.radius+(t.radius||0)&&d>=Math.max(0,w.radius-620*dt-16)){
        t._judgeShockHit=true;
        if(t===p){damagePlayer(10,null);transferJudgeSin(b,p,1);}else judgeHitCreature(t,1,45);
        const a=Math.atan2(t.y-b.y,t.x-b.x),push=t===p?74:52;
        t.x=clamp(t.x+Math.cos(a)*push, t.radius||8,game.width-(t.radius||8));
        t.y=clamp(t.y+Math.sin(a)*push, t.radius||8,game.height-(t.radius||8));
      }
    }
    if(w.timer<=0){for(const t of [p,...(game.minions||[])])if(t)t._judgeShockHit=false;b.judgeShockwave=null;}
  }
}

// 信标收集协议：前三名敌方折射体的专属战斗逻辑。
function refractionShot(x,y,angle,speed=230,damage=7,radius=4,color="#8ce8ff",life=5,extra={}) {
  if ((extra.judgeBossBullet || extra.judgeCrossBullet) && (game._judgeBulletCount||0) >= 32) return;
  if (extra.judgeBossBullet || extra.judgeCrossBullet) game._judgeBulletCount=(game._judgeBulletCount||0)+1;
  game.enemyBullets.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,angle,radius,life,damage,color,sourceMinion:null,...extra});
}
function refractionFan(b,count,spread,speed,damage,color) {
  const aim=Math.atan2(game.player.y-b.y,game.player.x-b.x);
  for(let i=0;i<count;i++) refractionShot(b.x,b.y,aim+(i-(count-1)/2)*spread,speed,damage,4.5,color);
}
function refractionRing(b,x,y) {
  // 瞬移斩改为完整 360° 环形弹幕，均匀覆盖四周。
  const count=16,speed=365,offset=Math.PI/16;
  for(let i=0;i<count;i++) refractionShot(x,y,offset+i*Math.PI*2/count,speed,11,6,"#cbb5ff",2.35,{delay:.24});
  game.hazards.push({type:"refraction-ring-slash",x,y,radius:58,life:.42,maxLife:.42});
}
function updateRefractionBoss(dt) {
  const b=game.boss,p=game.player;if(!b||!p)return;
  if(b.type==="refraction-judge"){updateJudgeBoss(dt);return;}
  b.beaconTimer=(b.beaconTimer||0)-dt;b.beaconSkillTimer=(b.beaconSkillTimer||0)-dt;
  if(b.type==="refraction-prism"){
    if(b.beaconTimer<=0){
      if(Math.random()<.25){const start=Math.random()*Math.PI*2;for(let i=0;i<12;i++)refractionShot(b.x,b.y,start+i*Math.PI/6,205,6,4,"#75eaff");}
      else refractionFan(b,13,.24,190,6,"#75eaff");
      b.beaconTimer=1.35;
    }
    if(b.beaconSkillTimer<=0){
      const a=Math.atan2(p.y-b.y,p.x-b.x);
      for(let i=-2;i<=2;i++)refractionShot(b.x,b.y,a+i*.10,330,8,5,"#c1f8ff",5,{halfTrack:1.0,turnRate:3.4});
      b.beaconSkillTimer=5.8;
    }
    b.beaconReflect=(b.beaconReflect||0)-dt;
    if(b.beaconReflect<=0){
      const near=(game.bullets||[]).filter(q=>!q.dead&&Math.hypot(q.x-b.x,q.y-b.y)<125);
      for(const q of near){q.dead=true;const a=Math.atan2(p.y-b.y,p.x-b.x);refractionShot(b.x,b.y,a+rand(-.45,.45),280,9,5,"#ffb5fa");}
      b.beaconReflect=9;
    }
    b.beaconPrismTimer=(b.beaconPrismTimer||0)-dt;
    if(b.beaconPrismTimer<=0&&!b.beaconPrism){b.beaconPrism={x:game.width*(.25+Math.random()*.5),y:game.height*(.30+Math.random()*.28),hp:500,life:10};b.beaconPrismTimer=15;addLog("折射·棱镜：静态棱镜投影已部署（500 HP / 10 秒）。");}
    if(b.beaconPrism){b.beaconPrism.life-=dt;if(b.beaconPrism.life<=0||b.beaconPrism.hp<=0)b.beaconPrism=null;}
  } else if(b.type==="refraction-comet"){
    // 起飞阶段完全停用常规扇形攻击，改由下方的高速追踪弹幕压制。
    if(b.beaconState!=="air"&&b.beaconTimer<=0){refractionFan(b,13,.18,190,6,"#c19aff");b.beaconTimer=1.8;}
    if(b.beaconSkillTimer<=0&&b.beaconState!=="air"){
      // 常态攻击：复刻玩家流星 E 的 15 枚两翼追踪散射；起飞时完全停用。
      // 每枚弹幕在短暂展开延迟后持续修正方向，追踪当前玩家位置。
      const base=Math.atan2(p.y-b.y,p.x-b.x);
      for(let i=0;i<10;i++){
        const side=i%2===0?-1:1,row=Math.floor(i/2),spread=(row-2)*.12;
        const angle=base+side*(.72+Math.abs(spread))+spread;
        const x=b.x+Math.cos(angle)*18,y=b.y+Math.sin(angle)*18;
        refractionShot(x,y,angle,335,6,7,"#c6a2ff",4.2,{
          cometStyle:true,cometTrail:[],cometTrailClock:0,
          // 与 ZERO 一致：短暂追踪窗口结束后保留最后速度，沿锁定方向直线飞行。
          halfTrack:1.0,turnRate:5.2,delay:.18+row*.012
        });
      }
      emitParticles(b.x,b.y,"#b58aff",14,155);
      game.hazards.push({type:"comet-launch",x:b.x,y:b.y,radius:72,life:.55,maxLife:.55});
      b.beaconSkillTimer=10.5;
    }
    b.beaconMeteor=(b.beaconMeteor||0)-dt;
    if(b.beaconMeteor<=0){const x=clamp(p.x+rand(-85,85),50,game.width-50),y=clamp(p.y+rand(-65,65),80,game.height-80);game.hazards.push({type:"refraction-meteor",x,y,radius:72,life:1.0,maxLife:1.0,damage:14});b.beaconMeteor=7.0;}
    b.beaconAir=(b.beaconAir??20)-dt;
    if(b.beaconAir<=0&&b.beaconState!=="air"){
      b.beaconState="air";b.beaconStateTimer=3.6;b.transition="air";
      b.beaconAirShot=.65;b.beaconAirStrikeTimer=1.2;
      b.beaconTakeoffTimer=3.6;
      emitParticles(b.x,b.y,"#c7a4ff",30,210);
      emitParticles(b.x,b.y,"#f0e4ff",16,145);
      game.hazards.push({type:"refraction-takeoff",x:b.x,y:b.y,radius:96,life:3.6,maxLife:3.6});
      addLog("折射·流星起飞：进入无敌空中压制阶段。");
    }
    if(b.beaconState==="air"){
      b.beaconStateTimer-=dt;
      b.beaconAirShot=(b.beaconAirShot||0)-dt;
      // 起飞期间两翼追踪弹与空袭分开计时，避免每轮导弹都叠加一次空袭。
      if(b.beaconAirShot<=0){
        const aim=Math.atan2(p.y-b.y,p.x-b.x);
        for(const side of [-1,1]){
          const x=b.x+side*34,y=b.y+9;
          const a=aim+side*.055;
          refractionShot(x,y,a,270,7,5.5,"#e0baff",4.6,{halfTrack:1.0,turnRate:3.5,cometStyle:true,cometTrail:[],cometTrailClock:0});
          emitParticles(x,y,"#e5d2ff",4,75);
        }
        b.beaconAirShot=1.25;
      }
      b.beaconAirStrikeTimer=(b.beaconAirStrikeTimer??1.2)-dt;
      if(b.beaconAirStrikeTimer<=0){
        const tx=clamp(p.x+rand(-30,30),55,game.width-55),ty=clamp(p.y+rand(-30,30),85,game.height-85);
        game.hazards.push({type:"refraction-airstrike",x:tx,y:ty,radius:78,life:1.05,maxLife:1.05,damage:12});
        b.beaconAirStrikeTimer=1.55;
      }
      if(b.beaconStateTimer<=0){b.beaconState="idle";b.transition="none";b.beaconAir=20;}
    }
  } else if(b.type==="refraction-mechanist"){
    const drones=b.beaconDrones||(b.beaconDrones=[]);
    b.beaconProtocolTimer=Math.max(0,(b.beaconProtocolTimer||0)-dt);
    b.beaconRTimer=Math.max(0,(b.beaconRTimer||0)-dt);
    b.beaconShieldTimer=Math.max(0,(b.beaconShieldTimer||0)-dt);
    if(b.beaconShieldTimer<=0)b.beaconShield=0;
    // 低于 25% 自动进入无限时长过载：无人机复活并无敌，其他协议停用。
    if(!b.beaconOverload&&b.hp<=b.maxHp*.25){b.beaconOverload=true;b.beaconProtocolTimer=0;b.beaconRTimer=0;b.beaconShield=0;for(const d of drones){d.dead=false;d.hp=d.maxHp;d.respawn=0;}addLog("折射·机械师进入过载：无人机强制复活并获得无敌，所有协议锁定。");showToast("过载启动：防御转为脆弱性，攻速大幅提升");emitParticles(b.x,b.y,"#ff765e",48,240);}
    // 无人机环绕本体；被击毁后 25 秒自动复活。
    for(const d of drones){
      if(d.dead){d.respawn-=dt;if(d.respawn<=0){d.dead=false;d.hp=d.maxHp;d.cooldown=.7;emitParticles(b.x+d.side*48,b.y,"#ffc078",18,130);addLog("折射·机械师无人机已完成重构。");}continue;}
      d.angle+=dt*(b.beaconOverload?2.0:1.25);
      const inDawn=(b.beaconRTimer||0)>0;
      const tx=inDawn?b.x+d.side*92:b.x+Math.cos(d.angle)*58;
      const ty=inDawn?42+Math.sin(game.elapsed*3+d.id)*8:b.y+Math.sin(d.angle)*36;
      d.x+=(tx-d.x)*Math.min(1,dt*(inDawn?2.8:5));d.y+=(ty-d.y)*Math.min(1,dt*(inDawn?2.8:5));
      if(inDawn)continue;
      d.cooldown-=dt*(b.beaconOverload?1.75:b.beaconProtocolTimer>0?1.5:1);
      if(d.cooldown<=0){const aim=Math.atan2(p.y-d.y,p.x-d.x);refractionShot(d.x,d.y,aim,270,7,4,"#ffbd70",4,{halfTrack:.72,turnRate:2.0});d.cooldown=b.beaconOverload?.52:b.beaconProtocolTimer>0?.70:1.05;}
    }
    // 本体双轮扇形：第一轮窄幅，第二轮宽幅。
    const fanRate=b.beaconOverload?1.75:b.beaconProtocolTimer>0?1.5:1;
    b.beaconFanTimer=(b.beaconFanTimer??.8)-dt*fanRate;
    if((b.beaconFanStage||0)===1){
      if(b.beaconFanTimer<=0){const aim=Math.atan2(p.y-b.y,p.x-b.x);for(let i=-5;i<=5;i++)refractionShot(b.x,b.y,aim+i*.13,235,7,4,"#ffc078");b.beaconFanStage=0;b.beaconFanTimer=b.beaconOverload?1.55:b.beaconProtocolTimer>0?1.9:2.8;}
    }else if(b.beaconFanTimer<=0){const aim=Math.atan2(p.y-b.y,p.x-b.x);for(let i=-2;i<=2;i++)refractionShot(b.x,b.y,aim+i*.105,245,7,4,"#ff9f62");b.beaconFanStage=1;b.beaconFanTimer=.16;}
    if(!b.beaconOverload){
      b.beaconSkillTimer=(b.beaconSkillTimer||5)-dt;
      if(b.beaconSkillTimer<=0){
        const skill=(b.beaconSkillIndex||0)%3;b.beaconSkillIndex=skill+1;
        if(skill===0){ // 剿灭协议
          for(const d of drones)if(d.dead){d.dead=false;d.hp=d.maxHp;d.respawn=0;}
          b.beaconProtocolTimer=5;b.beaconSkillTimer=15;
          addLog("剿灭协议：无人机立即复活，5 秒内全体攻速提升 50%。");showToast("剿灭协议启动");
        }else if(skill===1){ // 防御协议
          b.beaconShield=150;b.beaconShieldTimer=3;
          for(const d of drones)if(!d.dead){d.shield=150;d.shieldTimer=3;}
          b.beaconSkillTimer=13;addLog("防御协议：机械师与存活无人机获得 150 点护盾（3 秒）。");showToast("防御协议：护盾展开");
        }else{ // 机械黎明
          b.beaconRTimer=10;b.beaconSkillTimer=18;
          addLog("机械黎明：无人机升空无敌，本体额外获得 25% 减伤，开始锁定空袭。");showToast("机械黎明：空袭锁定中");
        }
      }
      if(b.beaconRTimer>0){b.beaconAirstrikeTimer=(b.beaconAirstrikeTimer||.4)-dt;if(b.beaconAirstrikeTimer<=0){const tx=clamp(p.x+rand(-45,45),55,game.width-55),ty=clamp(p.y+rand(-45,45),85,game.height-85);game.hazards.push({type:"mechanist-boss-airstrike",x:tx,y:ty,radius:72,life:1.0,maxLife:1.0,damage:13});b.beaconAirstrikeTimer=.95;}}
    }
    for(const d of drones){if(d.shieldTimer>0){d.shieldTimer=Math.max(0,d.shieldTimer-dt);if(d.shieldTimer<=0)d.shield=0;}}
  } else if(b.type==="refraction-phantom"){
    b.beaconDodge=.15;
    b.beaconStealth=Math.max(0,(b.beaconStealth||0)-dt);
    if(b.beaconTimer<=0){const a=Math.atan2(p.y-b.y,p.x-b.x);for(const off of [-.08,.08])refractionShot(b.x,b.y,a+off,310,9,5,"#c2a8ff",3);b.beaconTimer=1.55;}
    if(b.beaconSkillTimer<=0&&b.beaconState==="idle"){
      b.beaconState="teleport-charge";b.beaconStateTimer=1.0;b.beaconTargetX=p.x;b.beaconTargetY=p.y;
      game.hazards.push({type:"refraction-teleport-warning",x:b.beaconTargetX,y:b.beaconTargetY,radius:54,life:1.0,maxLife:1.0});
      emitParticles(b.beaconTargetX,b.beaconTargetY,"#a98cff",12,85);
      addLog("折射·幻灵锁定了你的瞬时位置。");b.beaconSkillTimer=7.5;
    }
    if(b.beaconState==="teleport-charge"){
      b.beaconStateTimer-=dt;
      if(b.beaconStateTimer<=0){
        const fromX=b.x,fromY=b.y;
        emitParticles(fromX,fromY,"#a88aff",22,170);
        // 起点只保留消散特效；落点爆发在预警后结算范围伤害。
        game.hazards.push({type:"refraction-teleport-burst",x:fromX,y:fromY,radius:58,life:.42,maxLife:.42});
        b.x=clamp(b.beaconTargetX,50,game.width-50);
        b.y=clamp(b.beaconTargetY,55,game.height*.58);
        emitParticles(b.x,b.y,"#d9c8ff",34,220);
        emitParticles(b.x,b.y,"#ffffff",12,125);
        game.hazards.push({type:"refraction-teleport-burst",x:b.x,y:b.y,radius:76,life:.16,maxLife:.16,damage:18,fired:false});
        refractionRing(b,b.x,b.y);
        b.beaconState="idle";
      }
    }
    b.beaconStealthCooldown=(b.beaconStealthCooldown||0)-dt;
    if(b.beaconStealthCooldown<=0){b.beaconStealth=3;b.beaconStealthCooldown=11;}
    b.beaconDomain=(b.beaconDomain||0)-dt;
    if(b.beaconDomain<=0){game.hazards.push({type:"refraction-stealth-domain",x:b.x,y:b.y,radius:150,life:7,maxLife:7});b.beaconDomain=17;}
    b.beaconChase=(b.beaconChase||0)-dt;
    if(b.beaconChase<=0){b.beaconChase=20;b.beaconChaseLeft=5;b.beaconChaseTick=0;}
    if((b.beaconChaseLeft||0)>0){b.beaconChaseLeft-=dt;b.beaconChaseTick-=dt;if(b.beaconChaseTick<=0){
      b.beaconTargetX=p.x;b.beaconTargetY=p.y;b.beaconStrikeTimer=.8;b.beaconChaseTick=1.2;b.beaconState="chase-windup";
      // 连续追猎中的每一斩都重新锁定并显示落点预警。
      game.hazards.push({type:"refraction-teleport-warning",x:b.beaconTargetX,y:b.beaconTargetY,radius:76,life:.48,maxLife:.48});
      emitParticles(b.beaconTargetX,b.beaconTargetY,"#a98cff",9,70);
    }}
    if(b.beaconState==="chase-windup"){b.beaconStrikeTimer-=dt;if(b.beaconStrikeTimer<=0){
      b.x=clamp(b.beaconTargetX,40,game.width-40);b.y=clamp(b.beaconTargetY,50,game.height-50);
      emitParticles(b.x,b.y,"#d9c8ff",28,195);
      game.hazards.push({type:"refraction-teleport-burst",x:b.x,y:b.y,radius:76,life:.16,maxLife:.16,damage:18,fired:false});
      refractionRing(b,b.x,b.y);b.beaconState="idle";
    }}
  }
}
