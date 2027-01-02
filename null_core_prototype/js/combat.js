function paradoxReverseOwnHit(damage) {
  if (game.character !== "paradox" || !(game.paradoxE > 0)) return false;
  // 自身攻击反转为自己承受原本算出的最终伤害；禁止递归反转。
  game._paradoxReversal = true;
  game._paradoxForceDamage = true;
  damagePlayer(Math.max(0, Number(damage) || 0));
  game._paradoxForceDamage = false;
  game._paradoxReversal = false;
  emitParticles(game.player.x, game.player.y, "#9d7cff", 6, 90);
  showToast("因果反转：自身攻击的伤害回到自身");
  return true;
}

// 棱镜强化弹：自动追踪目标，命中后最多弹射两次。
function prismTargetsForBullet(bullet) {
  const b = game.boss;
  const targets = [];
  if (b && b.hp > 0 && b.transition === "none" && b.type !== "rogue-wave-anchor") targets.push(b);
  for (const m of game.minions || []) if (!m.dead && m.hp > 0) targets.push(m);
  for (const m of game.fuseSummons || []) if (!m.dead && m.hp > 0) targets.push(m);
  for (const d of game.fuseDrones || []) if (!d.dead && d.hp > 0) targets.push(d);
  return targets.filter(t => !(bullet.hitTargets || []).includes(t));
}

function onPrismBulletHit(bullet, target) {
  if (bullet.homing && bullet.ricochets > 0) {
    bullet.hitTargets = bullet.hitTargets || [];
    bullet.hitTargets.push(target);
    bullet.ricochets -= 1;
    const next = prismTargetsForBullet(bullet).reduce((best, target) => !best || distance(bullet, target) < distance(bullet, best) ? target : best, null);
    if (next) {
      const dx = next.x - bullet.x, dy = next.y - bullet.y;
      const speed = Math.hypot(bullet.vx, bullet.vy) || 570;
      const len = Math.hypot(dx, dy) || 1;
      bullet.vx = dx / len * speed;
      bullet.vy = dy / len * speed;
      bullet.life = Math.max(bullet.life, 0.45);
      return;
    }
  }
  bullet.dead = true;
}

// 分形：普通弹命中后散射；E 期间散射弹可再散射一层。
function fractalDamage(bullet) {
  return (Number(bullet.damage) || 0) * (game.character === "fractal" && (game.fractalQTimer || 0) > 0 ? 1.2 : 1) * ((game.mode === "rogue" || game.mode === "endless") ? (game.rogueBuild?.fractalScatterMult || 1) : 1);
}
function fractalScatterOnHit(bullet, target) {
  if (game.character !== "fractal") return;
  const depth = Number(bullet.scatterDepth) || 0;
  const splitActive = (game.fractalETimer || 0) > 0;
  if (depth >= 2 || (depth === 1 && !splitActive)) return;
  const baseAngle = Math.atan2(bullet.vy, bullet.vx);
  const scale = splitActive ? 1 : 0.55;
  const radiusScale = splitActive ? 1 : 0.68;
  const speed = Math.hypot(bullet.vx, bullet.vy) || 570;
  for (let i=0;i<3;i++) {
    const angle = baseAngle + i * Math.PI * 2 / 3;
    game.bullets.push({
      x: bullet.x, y: bullet.y, vx: Math.cos(angle)*speed, vy: Math.sin(angle)*speed,
      radius: Math.max(1.5, (bullet.radius || 3)*radiusScale),
      damage: (Number(bullet.damage)||18)*scale, life: 1.8,
      color: "#72e6c2", hitTargets: [target], scatterDepth: depth+1,
      fractalScatter: true, dead: false
    });
  }
  emitParticles(bullet.x,bullet.y,"#72e6c2",5,90);
}
function pointSegmentDistance(px,py,ax,ay,bx,by) {
  const dx=bx-ax,dy=by-ay,den=dx*dx+dy*dy;
  const t=den?Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/den)):0;
  return Math.hypot(px-(ax+t*dx),py-(ay+t*dy));
}
function updateFractalElectric(dt) {
  if (game.character !== "fractal" || !(game.fractalQTimer > 0)) return;
  game.fractalElectricTimer=(game.fractalElectricTimer||0)-dt;
  if(game.fractalElectricTimer>0)return;
  game.fractalElectricTimer+=0.25;
  const bullets=(game.bullets||[]).filter(b=>!b.dead&&b.life>0);
  if(bullets.length<2)return;
  const targets=[...(game.boss&&game.boss.hp>0&&game.boss.transition==="none"&&game.boss.type!=="rogue-wave-anchor"?[game.boss]:[]),...(game.boss?.type==="refraction-mechanist"?(game.boss.beaconDrones||[]).filter(t=>!t.dead&&t.hp>0):[]),...(game.minions||[]).filter(t=>!t.dead&&t.hp>0),...(game.fuseSummons||[]).filter(t=>!t.dead&&t.hp>0),...(game.fuseDrones||[]).filter(t=>!t.dead&&t.hp>0)];
  const hit=new Set();
  for(let i=0;i<bullets.length-1;i++){
    const a=bullets[i],b=bullets[i+1];
    for(const t of targets){if(hit.has(t))continue;if(pointSegmentDistance(t.x,t.y,a.x,a.y,b.x,b.y)<(t.radius||12)+7){hit.add(t);}}
  }
  for(const t of hit){const dmg=6*(game.coreBonuses?.damageMult||1)*((game.mode==="rogue"||game.mode==="endless")?(game.rogueBuild.damageMult||1)*(game.rogueBuild.fractalElectricMult||1):1);if(t===game.boss)damageBoss(dmg,t.x,t.y,{noCharge:true});else if((game.fuseDrones||[]).includes(t))damageFuseDrone(t,dmg);else if((game.fuseSummons||[]).includes(t))damageFuseSummon(dmg,t.x,t.y,t);else damageMinion(t,dmg);emitParticles(t.x,t.y,"#a5fff0",2,45);}
}

// ============================================================
// 主更新
// ============================================================

function getMechanistTargets() {
  const targets = [];
  if (game.boss && game.boss.hp > 0 && game.boss.transition === "none" && game.boss.type !== "rogue-wave-anchor") targets.push(game.boss);
  for (const m of (game.minions || [])) if (!m.dead && m.hp > 0 && (m.spawnTimer || 0) <= 0) targets.push(m);
  for (const s of (game.fuseSummons || [])) if (!s.dead && s.hp > 0) targets.push(s);
  // FUSE-CORE 阶段四无人机是正常可受击单位，纳入机械师所有自动索敌与范围攻击。
  for (const d of (game.fuseDrones || [])) if (!d.dead && d.hp > 0) targets.push(d);
  if(game.boss?.type==="refraction-mechanist") for(const d of game.boss.beaconDrones||[]) if(!d.dead&&d.hp>0) targets.push(d);
  for(const c of game.judgeCrosses||[])if(!c.dead&&c.hp>0)targets.push(c);
  return targets;
}
function launchMechanistAirstrike() {
  const targets = getMechanistTargets(); if (!targets.length) return;
  // 优先选择周围敌人最多的落点，避免空袭总是追着单个高血量目标打。
  const radius = 100;
  const target = targets.reduce((best, candidate) => {
    const count = targets.filter(t => Math.hypot(t.x-candidate.x,t.y-candidate.y) <= radius).length;
    return !best || count > best.count || (count === best.count && (candidate.hp||0) > (best.target.hp||0)) ? {target:candidate,count} : best;
  }, null)?.target || targets[0];
  const x = target.x, y = target.y;
  game.hazards.push({type:"mechanist-airstrike",x,y,radius,life:0.65,maxLife:0.65,fired:false,target});
  const affected = targets.filter(t => Math.hypot(t.x-x,t.y-y) <= radius+(t.radius||0)).length;
  showToast(`机械黎明：区域空袭已锁定 · 预计覆盖 ${affected} 个目标`);
}
function updateMechanist(dt) {
  const p = game.player; if (!p) return;
  game.mechQCharge = Math.min(100, (game.mechQCharge ?? 100) + dt * 2.5);
  game.mechRCharge = Math.min(100, (game.mechRCharge ?? 100) + dt * 1.15);
  if (!game.mechDrones || game.mechDrones.length !== 2) game.mechDrones = [0,1].map(i=>({angle:i*Math.PI,cooldown:0.2,x:p.x,y:p.y,returning:false,flight:"orbit"}));
  for (let i=0;i<2;i++) {
    const d=game.mechDrones[i]; d.angle += dt*(i===0?1.2:-1.2);
    let tx, ty;
    if (game.mechRTimer > 0) {
      // R 模式：无人机飞向战场上方的空袭航线，20 秒期间不再环绕玩家。
      d.flight = "airstrike";
      tx = p.x + (i===0?-1:1) * 190;
      ty = p.y - 150 + Math.sin(game.elapsed*2+i*Math.PI)*12;
    } else {
      d.flight = "returning";
      tx=p.x+Math.cos(d.angle)*28; ty=p.y+Math.sin(d.angle)*28;
    }
    const ease=Math.min(1,dt*(game.mechRTimer>0?2.1:5.8));
    d.x += (tx-d.x)*ease; d.y += (ty-d.y)*ease;
    d.x=clamp(d.x,18,arenaWorldWidth()-18);d.y=clamp(d.y,18,arenaWorldHeight()-18);
    if (game.mechRTimer>0) continue;
    d.cooldown -= dt;
    if (d.cooldown<=0) {
      const targets=getMechanistTargets().sort((a,b)=>game.mode==="endless"?Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y):Math.hypot(a.x-d.x,a.y-d.y)-Math.hypot(b.x-d.x,b.y-d.y));
      const t=targets[0];
      if(t){
        const damage=18*0.8*(game.mechQTimer>0?1.3:1)*((game.mode==="rogue"||game.mode==="endless")?game.rogueBuild.damageMult:1)*(game.coreBonuses?.damageMult||1);
        const dx=t.x-d.x,dy=t.y-d.y,len=Math.hypot(dx,dy)||1,speed=430;
        game.mechBullets.push({x:d.x,y:d.y,vx:dx/len*speed,vy:dy/len*speed,life:1.8,radius:4,damage,target:t,color:game.mechQTimer>0?"#e8fbff":"#63d8ff",trail:game.mechQTimer>0});
      }
      d.cooldown=(game.mechQTimer>0?1/1.3:1);
    }
  }
  for (const b of (game.mechBullets||[])) {
    b.life-=dt; b.x+=b.vx*dt; b.y+=b.vy*dt;
    const target=b.target;
    if (!target || target.hp<=0 || target.dead) { b.dead=true; continue; }
    if (Math.hypot(target.x-b.x,target.y-b.y) <= (target.radius||14)+b.radius) {
      if((game.judgeCrosses||[]).includes(target)) damageJudgeCross(target,b.damage); else if(target===game.boss) damageBoss(b.damage,target.x,target.y); else if((game.boss?.beaconDrones||[]).includes(target)) damageRefractionMechanistDrone(target,b.damage); else if(target.type && target.type!=="minion") damageFuseSummon(b.damage,target.x,target.y,target); else damageMinion(target,b.damage);
      emitParticles(b.x,b.y,b.color,game.mechQTimer>0?10:6,game.mechQTimer>0?115:80);
      game.hazards.push({type:"mechanist-hit",x:b.x,y:b.y,radius:game.mechQTimer>0?24:15,life:.22,maxLife:.22}); b.dead=true;
    }
    if(b.life<=0||b.x<-30||b.x>arenaWorldWidth()+30||b.y<-30||b.y>arenaWorldHeight()+30)b.dead=true;
  }
  game.mechBullets=(game.mechBullets||[]).filter(b=>!b.dead);
}


function alephTargets() {
  const targets=[]; const b=game.boss;
  if(b&&b.hp>0&&b.transition==="none"&&b.type!=="rogue-wave-anchor")targets.push(b);
  for(const t of game.minions||[])if(!t.dead&&t.hp>0&&(t.spawnTimer||0)<=0)targets.push(t);
  for(const t of game.fuseSummons||[])if(!t.dead&&t.hp>0)targets.push(t);
  for(const t of game.fuseDrones||[])if(!t.dead&&t.hp>0)targets.push(t);
  if(b?.type==="refraction-mechanist")for(const t of b.beaconDrones||[])if(!t.dead&&t.hp>0)targets.push(t);
  for(const t of game.judgeCrosses||[])if(!t.dead&&t.hp>0)targets.push(t);
  return targets;
}
function updateAleph(dt) {
  if(game.character!=="aleph")return;
  game.alephHealTimer=(game.alephHealTimer??5)-dt;
  while(game.alephHealTimer<=0){game.alephHealTimer+=5;if(game.player&&game.player.hp>0&&game.player.hp<game.player.maxHp){game.player.hp=Math.min(game.player.maxHp,game.player.hp+1);game.hazards.push({type:"aleph-heal",x:game.player.x,y:game.player.y,radius:24,life:.45,maxLife:.45});}}
  if((game.alephQTimer||0)>0){game.alephQTimer=Math.max(0,game.alephQTimer-dt);game.alephQFireTimer=(game.alephQFireTimer||0)-dt;while(game.alephQFireTimer<=0&&game.alephQShotsLeft>0&&(game.alephQTimer>0||game.alephQShotsLeft===1)){game.alephQFireTimer+=0.2;game.alephQShotsLeft--;game.alephQShotCount=(game.alephQShotCount||0)+1;game.alephShots.push({x:game.player.x,y:game.player.y,vx:0,vy:0,life:3.8,speed:490,damage:10*(game.coreBonuses?.ultDamageMult||1),kind:"Q",target:null,delay:0,dead:false});}}
  for(const shot of game.alephShots||[]){if(shot.dead)continue;shot.life-=dt;if(shot.delay>0){shot.delay-=dt;continue;}const targets=alephTargets();if(!shot.target||shot.target.hp<=0||shot.target.dead||!targets.includes(shot.target)){shot.target=targets.reduce((best,t)=>!best||Math.hypot(t.x-shot.x,t.y-shot.y)<Math.hypot(best.x-shot.x,best.y-shot.y)?t:best,null);}
    if(!shot.target){shot.dead=true;continue;}const dx=shot.target.x-shot.x,dy=shot.target.y-shot.y,d=Math.hypot(dx,dy)||1,step=shot.speed*dt;if(d<=step+(shot.target.radius||12)){const t=shot.target;if((game.judgeCrosses||[]).includes(t))damageJudgeCross(t,shot.damage);else if(t===game.boss)damageBoss(shot.damage,shot.x,shot.y);else if((game.fuseSummons||[]).includes(t))damageFuseSummon(shot.damage,shot.x,shot.y,t);else if((game.fuseDrones||[]).includes(t))damageFuseDrone(t,shot.damage);else damageMinion(t,shot.damage);if(typeof alephAddRupture==="function")alephAddRupture(t,1);emitParticles(shot.x,shot.y,"#8ce8ff",shot.kind==="Q"?4:7,shot.kind==="Q"?75:110);game.hazards.push({type:"aleph-hit",x:shot.x,y:shot.y,radius:shot.kind==="Q"?13:19,life:.22,maxLife:.22});shot.dead=true;}else{const desiredX=dx/d*shot.speed,desiredY=dy/d*shot.speed;shot.vx+=(desiredX-shot.vx)*Math.min(1,dt*6);shot.vy+=(desiredY-shot.vy)*Math.min(1,dt*6);shot.x+=shot.vx*dt;shot.y+=shot.vy*dt;}if(shot.life<=0)shot.dead=true;
  }
  game.alephShots=(game.alephShots||[]).filter(s=>!s.dead);
  if(game.alephQTimer===0&&game.alephQShotCount>0&&(game.alephQShotsLeft||0)===0&&!(game.alephShots||[]).some(s=>s.kind==="Q")&&!game.alephQSettled){game.alephQSettled=true;const target=alephTargets().filter(t=>(t.alephRupture||0)>0).reduce((best,t)=>!best||(t.alephRupture||0)>(best.alephRupture||0)?t:best,null);if(target){const stacks=Math.min(100,Math.max(0,Number(target.alephRupture)||0));const damage=Math.min(1000,(Number(target.maxHp)||0)*stacks/100);target.alephRupture=0;if((game.judgeCrosses||[]).includes(target))damageJudgeCross(target,damage);else if(target===game.boss)damageBoss(damage,target.x,target.y,{noCharge:true});else if((game.fuseSummons||[]).includes(target))damageFuseSummon(damage,target.x,target.y,target);else if((game.fuseDrones||[]).includes(target))damageFuseDrone(target,damage);else damageMinion(target,damage);target.alephRuptureFlash=.8;game.hazards.push({type:"aleph-airstrike",x:target.x,y:target.y,radius:Math.max(65,target.radius*4),life:.9,maxLife:.9,damage});emitParticles(target.x,target.y,"#dffcff",70,290);showToast(`清算完成：${Math.floor(damage)} 点空袭伤害，目标破裂层数已清空`);addLog(`阿尔法清算：对最高破裂目标发动空袭，造成 ${Math.floor(damage)} 点伤害（上限 1000），并清空其破裂层数。`);}else showToast("清算完成：未找到有效目标");game.alephQShotCount=0;}
}

function cometCanTarget(t) {
  // 沿用旅者的合法目标规则，并补上小怪入场动画过滤：入场期间没有碰撞箱，
  // 如果追踪弹先锁定它，伤害函数会拒绝伤害，弹幕却会被提前消费，这正是普攻空打的重要来源。
  if (typeof travellerCanTarget === "function" && !travellerCanTarget(t)) return false;
  if (!t || t.hp <= 0 || t.dead || t.transition === "dead") return false;
  if (t === game.boss && (t.type === "rogue-wave-anchor" || t.transition !== "none")) return false;
  if ((game.minions || []).includes(t) && (t.spawnTimer || 0) > 0) return false;
  return true;
}
function cometTargets() {
  if (typeof travellerTargets === "function") return travellerTargets();
  const drones = game.boss?.type === "fuse" && game.boss.phase === 4 && game.boss.fuseDronesSpawned
    ? (game.fuseDrones || []).filter(d => !d.dead && d.hp > 0) : [];
  return [game.boss, ...(game.minions || []), ...(game.fuseSummons || []), ...drones].filter(cometCanTarget);
}
function cometNearestTarget(x,y,targets=cometTargets()) {
  let best=null,bestD=Infinity;
  for(const t of targets){const dx=t.x-x,dy=t.y-y,d=dx*dx+dy*dy;if(d<bestD){best=t;bestD=d;}}
  return best;
}
function cometDamageTarget(target,damage) {
  if(!cometCanTarget(target))return false;
  if((game.judgeCrosses||[]).includes(target))return damageJudgeCross(target,damage);
  if(target===game.boss)return damageBoss(damage,target.x,target.y,{noCharge:true});
  if((game.fuseSummons||[]).includes(target))return damageFuseSummon(damage,target.x,target.y,target);
  if((game.fuseDrones||[]).includes(target))return damageFuseDrone(target,damage);
  return damageMinion(target,damage);
}
function cometSegmentHit(ax,ay,bx,by,target,radius) {
  const dx=bx-ax,dy=by-ay,len2=dx*dx+dy*dy;
  const u=len2>0?Math.max(0,Math.min(1,((target.x-ax)*dx+(target.y-ay)*dy)/len2)):0;
  const px=ax+u*dx,py=ay+u*dy,rr=radius+(target.radius||12);
  return (target.x-px)**2+(target.y-py)**2<=rr*rr;
}
function updateComet(dt) {
  if(game.character!=="comet")return;
  const targets=cometTargets();
  const targetSet=new Set(targets);
  for(const shot of (game.cometProjectiles||[])){
    if(shot.dead)continue;
    shot.life-=dt;
    if(shot.delay>0)shot.delay=Math.max(0,shot.delay-dt);
    if(!shot.target||!cometCanTarget(shot.target)||!targetSet.has(shot.target))shot.target=cometNearestTarget(shot.x,shot.y,targets);
    if(shot.kind==="skill" && (shot.delay||0)<=0){
      shot.retargetTimer=(shot.retargetTimer||0)-dt;
      if(shot.retargetTimer<=0){
        const nearer=cometNearestTarget(shot.x,shot.y,targets);
        if(nearer)shot.target=nearer;
        shot.retargetTimer=.18;
      }
    }

    const oldX=shot.x,oldY=shot.y;
    if(shot.target&&(shot.delay||0)<=0){
      // 与旅者之遗采用相同的逐帧追踪方式：每帧直接朝目标更新速度，
      // 并用“本帧可移动距离 + 双方碰撞半径”判定命中，避免平滑转向绕圈。
      const target=shot.target;
      const lead=shot.kind==="skill"?.12:.08;
      const aimX=target.x+Number(target.vx||target.dx||0)*lead;
      const aimY=target.y+Number(target.vy||target.dy||0)*lead;
      const dx=aimX-shot.x,dy=aimY-shot.y,d=Math.hypot(dx,dy)||1;
      const step=shot.speed*dt;
      const desired=Math.atan2(dy,dx);
      let current=Math.atan2(shot.vy||0,shot.vx||1);
      let delta=Math.atan2(Math.sin(desired-current),Math.cos(desired-current));
      // 平滑角速度转向，提高追踪响应；E 展开后能更快修正方向。
      const maxTurn=(shot.kind==="skill"?6.4:5.8)*dt;
      current+=Math.max(-maxTurn,Math.min(maxTurn,delta));
      shot.vx=Math.cos(current)*shot.speed;
      shot.vy=Math.sin(current)*shot.speed;
      if(Math.hypot(target.x-shot.x,target.y-shot.y)<=step+(target.radius||12)+(shot.radius||5)){
        cometDamageTarget(target,shot.damage);
        // 流星以“有效弹幕命中”稳定获得少量 Q 能量；击杀仍保留通用击杀充能。
        // BOSS 命中在 cometDamageTarget 中使用 noCharge，避免重复计能。
        if(!ultimateChargeBlocked()) game.ultEnergy=clamp((game.ultEnergy||0)+0.7,0,100);
        shot.x=target.x;shot.y=target.y;shot.dead=true;
        emitParticles(shot.x,shot.y,"#c7a4ff",shot.kind==="skill"?3:4,shot.kind==="skill"?90:75);
        if(shot.kind!=="skill"||!shot.hitFxDone){game.hazards.push({type:"comet-hit",x:shot.x,y:shot.y,radius:shot.kind==="skill"?18:15,life:.2,maxLife:.2});shot.hitFxDone=true;}
      }else{
        shot.x+=shot.vx*dt;shot.y+=shot.vy*dt;
        // 额外做一次扫掠碰撞：追踪目标移动或高速帧跳跃时，沿途碰到的其他敌人也能受击。
        let swept=null,bestT=Infinity;
        for(const candidate of targets){
          if(!cometCanTarget(candidate))continue;
          const dx2=shot.x-oldX,dy2=shot.y-oldY,len2=dx2*dx2+dy2*dy2;
          const u=len2>0?Math.max(0,Math.min(1,((candidate.x-oldX)*dx2+(candidate.y-oldY)*dy2)/len2)):0;
          const px=oldX+u*dx2,py=oldY+u*dy2,rr=(shot.radius||5)+(candidate.radius||12);
          if((candidate.x-px)**2+(candidate.y-py)**2<=rr*rr&&u<bestT){swept=candidate;bestT=u;}
        }
        if(swept){cometDamageTarget(swept,shot.damage);if(!ultimateChargeBlocked())game.ultEnergy=clamp((game.ultEnergy||0)+0.7,0,100);shot.x=swept.x;shot.y=swept.y;shot.dead=true;emitParticles(shot.x,shot.y,"#c7a4ff",4,80);game.hazards.push({type:"comet-hit",x:shot.x,y:shot.y,radius:16,life:.2,maxLife:.2});}
      }
    }else{
      // 展开阶段仍沿发射方向前进；若没有目标，保留最后速度继续飞行。
      shot.x+=(shot.vx||0)*dt;shot.y+=(shot.vy||0)*dt;
    }

    // 以节点自身寿命保留约 0.62 秒彗尾；渲染时由尾端透明渐变至弹头，不做整条粗亮实线。
    shot.trail=shot.trail||[];
    for(const node of shot.trail)node.life-=dt;
    shot.trail=shot.trail.filter(node=>node.life>0);
    shot.trailClock=(shot.trailClock||0)-dt;
    if(shot.trailClock<=0){shot.trailClock=.065;shot.trail.push({x:shot.x,y:shot.y,life:.62,maxLife:.62});if(shot.trail.length>10)shot.trail.shift();}
    if(shot.life<=0||shot.x<-40||shot.x>arenaWorldWidth()+40||shot.y<-40||shot.y>arenaWorldHeight()+40)shot.dead=true;
    // 弹头命中/消失后，把现有轨迹交给独立淡出层；尾迹继续自然消散。
    if(shot.dead&&shot.trail?.length){
      game.cometTrailFades=game.cometTrailFades||[];
      game.cometTrailFades.push({nodes:shot.trail.slice(-8).map(n=>({x:n.x,y:n.y,life:Math.min(n.life,.72),maxLife:.72})),life:.72,maxLife:.72});
      if(game.mode==="endless"&&game.cometTrailFades.length>36)game.cometTrailFades.splice(0,game.cometTrailFades.length-36);
      shot.trail=[];
    }
  }
  game.cometProjectiles=(game.cometProjectiles||[]).filter(s=>!s.dead);
  for(const fade of game.cometTrailFades||[]){fade.life-=dt;for(const node of fade.nodes)node.life-=dt;fade.nodes=fade.nodes.filter(n=>n.life>0);}
  game.cometTrailFades=(game.cometTrailFades||[]).filter(f=>f.life>0&&f.nodes.length>1);
  if(game.cometQTimer>0){
    game.cometQTimer=Math.max(0,game.cometQTimer-dt);game.cometMeteorTimer-=dt;
    if(game.cometMeteorTimer<=0&&game.cometQTimer>0){game.cometMeteorTimer+=2;const x=clamp(p.x+rand(-420,420),100,arenaWorldWidth()-100),y=clamp(p.y+rand(-360,360),100,arenaWorldHeight()-100);game.cometMeteorQueue.push({x,y,delay:.62,radius:game.mode==="endless"?105:130});
      if(game.mode==="endless"&&game.cometMeteorQueue.length>12)game.cometMeteorQueue.splice(0,game.cometMeteorQueue.length-12);game.hazards.push({type:"comet-warning",x,y,radius:130,life:.62,maxLife:.62});game.hazards.push({type:"comet-fall",x,y:y-260,targetX:x,targetY:y,radius:18,life:.62,maxLife:.62});}
  }
  for(const meteor of game.cometMeteorQueue||[]){meteor.delay-=dt;if(meteor.delay<=0&&!meteor.done){meteor.done=true;const mult=(game.coreBonuses?.damageMult||1)*((game.mode==="rogue"||game.mode==="endless")?(game.rogueBuild.damageMult||1)*(game.rogueBuild.cometMeteorMult||1):1);const damage=58*mult;for(const t of targets.slice(0,game.mode==="endless"?64:targets.length))if(distance(meteor,t)<meteor.radius+(t.radius||0))cometDamageTarget(t,damage);game.hazards.push({type:"comet-impact",x:meteor.x,y:meteor.y,radius:meteor.radius,life:.9,maxLife:.9});game.hazards.push({type:"comet-impact-core",x:meteor.x,y:meteor.y,radius:42,life:.48,maxLife:.48});emitParticles(meteor.x,meteor.y,"#c8a7ff",24,210);}}
  game.cometMeteorQueue=(game.cometMeteorQueue||[]).filter(m=>!m.done||m.delay>-.5);
}

function update(dt) {
  if (DEBUG_MODE && game.player && game.debugInfiniteHealth !== false) game.player.hp = game.player.maxHp;
  if (!game.running || game.paused || game.ended) {
    return;
  }

  game.elapsed += dt;
  if(game.mode==="coop"){game.coopElapsed=(game.coopElapsed||0)+dt;if(game.coopElapsed>=180&&!game.bossDying){endRun(false);return;}if(Math.floor(game.coopElapsed)!==(game._coopShownSecond||-1)){game._coopShownSecond=Math.floor(game.coopElapsed);const pill=document.querySelector(".encounter-pill");if(pill)pill.innerHTML=`<span></span>零域协同 · 剩余 ${Math.max(0,180-Math.floor(game.coopElapsed))} 秒`;}}
  // Safety ceilings prevent stacked boss ultimates / endless skill effects from creating an unbounded frame workload.
  const bulletLimit = game.mode === "endless" ? 180 : 260;
  if (game.enemyBullets?.length > bulletLimit) game.enemyBullets.splice(0, game.enemyBullets.length - bulletLimit);
  if (game.hazards?.length > 180) game.hazards.splice(0, game.hazards.length - 180);
  if (game.particles?.length > 240) game.particles.splice(0, game.particles.length - 240);
  game.ultCooldown = Math.max(0, (game.ultCooldown || 0) - dt);
  // 死亡演出期间停止战斗模拟，只推进视觉效果与演出计时。
  if (game.bossDying || game.playerDying) {
    for (const effect of (game.deathEffects || [])) effect.life -= dt;
    game.deathEffects = (game.deathEffects || []).filter(effect => effect.life > 0);
    for (const particle of (game.particles || [])) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= Math.pow(0.04, dt);
      particle.vy *= Math.pow(0.04, dt);
      particle.life -= dt;
    }
    game.particles = (game.particles || []).filter(particle => particle.life > 0);
    if (game.bossDying) {
      game.bossDeathTimer = Math.max(0, game.bossDeathTimer - dt);
      if (game.bossDeathTimer <= 0) endRun(true);
    } else {
      game.playerDeathTimer = Math.max(0, game.playerDeathTimer - dt);
      if (game.playerDeathTimer <= 0) endRun(false);
    }
    return;
  }

  const p = game.player;
  const b = game.boss;

  if (!p || !b) return;
  updateComet(dt);
  if(game.character==="samurai") updateSamurai(dt);
  game.fractalETimer=Math.max(0,(game.fractalETimer||0)-dt);
  game.fractalQTimer=Math.max(0,(game.fractalQTimer||0)-dt);
  if (game.character === "aleph") updateAleph(dt);
  game.illusionETimer = Math.max(0,(game.illusionETimer||0)-dt);
  game.illusionQCooldown = Math.max(0,(game.illusionQCooldown||0)-dt);
  if (game.character === "illusion") {
    const clones=game.illusionClones||[];
    game.illusionQActive=clones.some(c=>c.kind==="Q"&&!c.dead);
    const targets=[...(b.type==="rogue-wave-anchor"?[]:[b]),...(game.minions||[]).filter(m=>!m.dead),...(game.fuseSummons||[]).filter(m=>!m.dead),...(game.judgeCrosses||[]).filter(c=>!c.dead)].filter(t=>t&&t.hp>0);
    for(let ci=0;ci<clones.length;ci++){
      const c=clones[ci];
      c.life-=dt; c.attackCooldown-=dt;
      // 虚像保持射击距离并绕目标侧移，不再直线冲向 BOSS 的碰撞箱。
      c.orbitAngle=(c.orbitAngle ?? c.angle ?? 0)+dt*(c.kind==="Q"?0.95:0.72)*(c.orbitDir||1);
      const target=targets.slice().sort((u,v)=>game.mode==="endless"?Math.hypot(u.x-p.x,u.y-p.y)-Math.hypot(v.x-p.x,v.y-p.y):Math.hypot(u.x-c.x,u.y-c.y)-Math.hypot(v.x-c.x,v.y-c.y))[0];
      if(target){
        const orbitRadius=(c.kind==="Q"?112:126)+(ci%3)*12;
        const orbitA=c.orbitAngle+(c.seed||0);
        const px=target.x+Math.cos(orbitA)*orbitRadius;
        const py=target.y+Math.sin(orbitA)*orbitRadius;
        const dx=px-c.x,dy=py-c.y,distToPoint=Math.hypot(dx,dy)||1;
        const moveSpeed= c.kind==="Q"?105:88;
        const step=Math.min(distToPoint,moveSpeed*dt);
        c.x+=dx/distToPoint*step; c.y+=dy/distToPoint*step;
        const desired=Math.atan2(target.y-c.y,target.x-c.x);
        if(c.attackCooldown<=0 && Math.hypot(target.x-c.x,target.y-c.y)<340){c.attackCooldown=c.kind==="Q"?0.82:1.15;game.illusionBullets.push({x:c.x,y:c.y,vx:Math.cos(desired)*430,vy:Math.sin(desired)*430,target,life:1.5,damage:c.kind==="Q"?12:10,dead:false,noCharge:true});}
      }
      c.x=clamp(c.x,12,arenaWorldWidth()-12);c.y=clamp(c.y,12,arenaWorldHeight()-12);
      if(c.life<=0||c.hp<=0){c.dead=true;emitParticles(c.x,c.y,"#a99aff",12,115);game.hazards.push({type:"illusion-fade",x:c.x,y:c.y,radius:26,life:.38,maxLife:.38});}
    }
    game.illusionClones=clones.filter(c=>!c.dead);
    game.illusionQActive=game.illusionClones.some(c=>c.kind==="Q");
    for(const shot of (game.illusionBullets||[])){shot.life-=dt; if(!shot.target||shot.target.hp<=0){shot.dead=true;continue;} const dx=shot.target.x-shot.x,dy=shot.target.y-shot.y,d=Math.hypot(dx,dy)||1,step=430*dt;if(d<=step+(shot.target.radius||10)){if((game.judgeCrosses||[]).includes(shot.target))damageJudgeCross(shot.target,shot.damage*(game.illusionQActive?1.2:1));else if(shot.target===game.boss)damageBoss(shot.damage*(game.illusionQActive?1.2:1),shot.x,shot.y,{noCharge:true});else if(shot.target.type&&shot.target.type!=="minion")damageFuseSummon(shot.damage*(game.illusionQActive?1.2:1),shot.x,shot.y,shot.target);else damageMinion(shot.target,shot.damage*(game.illusionQActive?1.2:1));emitParticles(shot.x,shot.y,"#b9a7ff",5,70);shot.dead=true;}else{shot.x+=dx/d*step;shot.y+=dy/d*step;} if(shot.life<=0)shot.dead=true;}
    game.illusionBullets=(game.illusionBullets||[]).filter(s=>!s.dead);
  }
  updateTraveller(dt);
  if (game.character === "judge") updateJudge(dt);
  if (game.character === "mechanist") updateMechanist(dt);

  if (game.mode === "endless") {
    game.endless.bloodFireTimer = Math.max(0, (game.endless.bloodFireTimer || 0) - dt);
    game.endless.bloodDamageTimer = Math.max(0, (game.endless.bloodDamageTimer || 0) - dt);
  }
  game.shootCooldown = Math.max(0, game.shootCooldown - dt * (game.mode === "endless" && (game.endless?.bloodFireTimer || 0) > 0 ? 1.25 : 1));
  game.skillCooldown = Math.max(0, game.skillCooldown - dt);
  game.mechQTimer = Math.max(0, (game.mechQTimer || 0) - dt);
  game.mechShieldTimer = Math.max(0, (game.mechShieldTimer || 0) - dt);
  if (game.mechShieldTimer <= 0) game.mechShield = 0;
  if (game.character === "mechanist" && game.mechRTimer > 0) {
    game.mechRTimer = Math.max(0, game.mechRTimer - dt); game.mechAirstrikeTimer -= dt;
    if (game.mechAirstrikeTimer <= 0 && game.mechAirstrikeCount < 10) { launchMechanistAirstrike(); game.mechAirstrikeCount++; game.mechAirstrikeTimer += 2; }
    if (game.mechRTimer <= 0) { for (const d of (game.mechDrones||[])) { d.returning = false; d.flight = "returning"; } showToast("『机械黎明』结束：无人机已归队"); }
  }
  game.dashCooldown = Math.max(0, game.dashCooldown - dt);
  game.dashTime = Math.max(0, game.dashTime - dt);
  game.invulnerable = Math.max(0, game.invulnerable - dt);
  game.skillFieldTimer = Math.max(0, (game.skillFieldTimer || 0) - dt);
  game.prismUltimateTimer = Math.max(0, (game.prismUltimateTimer || 0) - dt);
  game.paradoxE = Math.max(0,(game.paradoxE||0)-dt);
  game.paradoxQ = Math.max(0,(game.paradoxQ||0)-dt);
  game.paradoxR = Math.max(0,(game.paradoxR||0)-dt);
  if (game.paradoxAnchor && game.elapsed >= game.paradoxAnchor.expires) useParadoxR();
  if (game.character === "paradox" && game.paradoxRiftLife > 0) {
    game.paradoxRiftLife = Math.max(0, game.paradoxRiftLife - dt);
    game.paradoxRiftTimer -= dt;
    if (game.paradoxRiftTimer <= 0 && game.paradoxRiftLife > 0) {
      game.paradoxRiftTimer = rand(1, 2);
      const field = [...(game.hazards || [])].reverse().find(h => h.type === "paradox-chaos");
      const cx = field ? field.x : game.player.x, cy = field ? field.y : game.player.y;
      const a = rand(0, Math.PI * 2), r = rand(30, 225), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      const target = [...(game.boss?.type === "rogue-wave-anchor" ? [] : [game.boss]), ...(game.minions || []).filter(m => !m.dead), ...(game.fuseSummons || []).filter(m => !m.dead)].filter(t => t && t.hp > 0).sort((u,v)=>Math.hypot(u.x-x,u.y-y)-Math.hypot(v.x-x,v.y-y))[0];
      game.hazards.push({type:"paradox-rift",x,y,radius:15,life:0.42,maxLife:0.42,fired:false});
      game.paradoxRiftShots = game.paradoxRiftShots || [];
      if (target) game.paradoxRiftShots.push({x,y,target,life:1.6,speed:520,damage:24});
    }
  }
  // 裂缝发射的碎片：可见追踪弹，不再用瞬间消失的伪子弹结算伤害。
  for (const shot of (game.paradoxRiftShots || [])) {
    shot.life -= dt;
    if (!shot.target || shot.target.hp <= 0) {
      const candidates = [...(game.boss?.type === "rogue-wave-anchor" ? [] : [game.boss]), ...(game.minions || []).filter(m => !m.dead), ...(game.fuseSummons || []).filter(m => !m.dead)].filter(t => t && t.hp > 0);
      shot.target = candidates.sort((u,v)=>Math.hypot(u.x-shot.x,u.y-shot.y)-Math.hypot(v.x-shot.x,v.y-shot.y))[0];
    }
    if (shot.target) {
      const dx=shot.target.x-shot.x, dy=shot.target.y-shot.y, d=Math.hypot(dx,dy)||1, step=shot.speed*dt;
      if (d <= step + (shot.target.radius || 12)) {
        if (!paradoxReverseOwnHit(shot.damage)) {
          if (shot.target === game.boss) damageBoss(shot.damage,shot.target.x,shot.target.y);
          else if (shot.target.type && shot.target.type !== "minion") damageFuseSummon(shot.damage,shot.target.x,shot.target.y,shot.target);
          else damageMinion(shot.target,shot.damage);
        }
        shot.life=0; emitParticles(shot.x,shot.y,"#bda4ff",5,75);
      } else { shot.x += dx/d*step; shot.y += dy/d*step; }
    }
  }
  game.paradoxRiftShots = (game.paradoxRiftShots || []).filter(s=>s.life>0);

  if (game.character === "paradox" && game.paradoxShards?.length) {
    game.paradoxQActive = Math.max(0, (game.paradoxQActive || 0) - dt);
    const targets = [...(game.boss?.type === "rogue-wave-anchor" ? [] : [game.boss]), ...(game.minions || []).filter(m=>!m.dead), ...(game.fuseSummons || []).filter(m=>!m.dead)].filter(t=>t&&t.hp>0);
    for (const shard of game.paradoxShards) {
      if (shard.hit) continue;
      shard.angle += dt * 2.2;
      if (shard.phase === "orbit") {
        shard.x = p.x + Math.cos(shard.angle) * 43; shard.y = p.y + Math.sin(shard.angle) * 43;
        if (game.paradoxQActive <= 0) {
          shard.phase = "seek";
          shard.target = targets.sort((u,v)=>game.mode==="endless"?Math.hypot(u.x-p.x,u.y-p.y)-Math.hypot(v.x-p.x,v.y-p.y):Math.hypot(u.x-shard.x,u.y-shard.y)-Math.hypot(v.x-shard.x,v.y-shard.y))[0] || null;
        }
      } else if (shard.phase === "seek") {
        if (!shard.target || shard.target.hp <= 0) shard.target = targets.sort((u,v)=>game.mode==="endless"?Math.hypot(u.x-p.x,u.y-p.y)-Math.hypot(v.x-p.x,v.y-p.y):Math.hypot(u.x-shard.x,u.y-shard.y)-Math.hypot(v.x-shard.x,v.y-shard.y))[0] || null;
        if (!shard.target) { shard.hit=true; continue; }
        const dx=shard.target.x-shard.x,dy=shard.target.y-shard.y,d=Math.hypot(dx,dy)||1,step=460*dt;
        if(d<=step+(shard.target.radius||12)){
          if (!paradoxReverseOwnHit(36)) {
            if(shard.target===game.boss) damageBoss(36,shard.target.x,shard.target.y);
            else if(shard.target.type && shard.target.type !== "minion") damageFuseSummon(36,shard.target.x,shard.target.y,shard.target);
            else damageMinion(shard.target,36);
          }
          shard.hit=true; emitParticles(shard.x,shard.y,"#9d7cff",8,90);
        } else {shard.x+=dx/d*step;shard.y+=dy/d*step;}
      }
    }
    game.paradoxShards=game.paradoxShards.filter(s=>!s.hit);
  }
  game.phantomStealthTimer = Math.max(0, (game.phantomStealthTimer || 0) - dt);
  game.phantomHealFxCooldown = Math.max(0, (game.phantomHealFxCooldown || 0) - dt);
  if (game.phantomDomainTimer > 0) {
    game.phantomDomainTimer = Math.max(0, game.phantomDomainTimer - dt);
    const domainHazard = (game.hazards || []).find(h => h.type === "phantom-domain");
    if (domainHazard) domainHazard.life = game.phantomDomainTimer;
  }
  if (game.character === "phantom" && phantomEnhancedStealth()) {
    game.phantomHealAccumulator = (game.phantomHealAccumulator || 0) + dt;
    while (game.phantomHealAccumulator >= 1) {
      game.phantomHealAccumulator -= 1;
      const oldHp = p.hp;
      p.hp = Math.min(p.maxHp, p.hp + 3);
      if (p.hp > oldHp) {
        emitParticles(p.x + rand(-7, 7), p.y + rand(-7, 7), "#a8ffe0", 5, 55);
        if (!game.phantomHealFxCooldown || game.phantomHealFxCooldown <= 0) {
          game.hazards.push({ type: "phantom-heal", x: p.x, y: p.y, radius: 18, life: 0.5, maxLife: 0.5 });
          game.phantomHealFxCooldown = 0.65;
        }
      }
    }
  } else { game.phantomHealAccumulator = 0; }
  if (game.character === "bulwark") {
    if (!ultimateChargeBlocked()) game.ultEnergy = clamp(game.ultEnergy + dt * 1.35, 0, 100);
    if ((game.bulwarkUltimateTimer || 0) > 0) {
      game.bulwarkUltimateTimer = Math.max(0, game.bulwarkUltimateTimer - dt);
      game.invulnerable = Math.max(game.invulnerable, game.bulwarkUltimateTimer);
      if (game.bulwarkUltimateTimer === 0) finishBulwarkUltimate();
    }
  }
  if (game.character === "singularity") { const lens = game.rogueBuild.gravityLens || 0; game.singularityCharge = clamp((game.singularityCharge ?? 10) + dt * (3 + lens * 1.2), 0, 100); game.ultEnergy = clamp(game.ultEnergy + dt * 0.35, 0, 100); }

  if (
    game.toastTimer > 0 &&
    (game.toastTimer -= dt) <= 0
  ) {
    ui.toast.classList.remove("show");
  }

  // 玩家移动与瞄准
  p.angle = angleTo(p, game.mouse);

  if (game.dashTime > 0) {
    p.x += p.dashVx * dt;
    p.y += p.dashVy * dt;
  } else {
    let dx =
      (game.keys.has("d") ? 1 : 0) -
      (game.keys.has("a") ? 1 : 0);

    let dy =
      (game.keys.has("s") ? 1 : 0) -
      (game.keys.has("w") ? 1 : 0);

    const len = Math.hypot(dx, dy);

    if (len > 0) {
      dx /= len;
      dy /= len;
    }

    const phantomSpeed = game.character === "illusion" && illusionFullDodgeActive() ? 1.25 : 1;
    p.x += dx * p.speed * phantomSpeed * dt;
    p.y += dy * p.speed * phantomSpeed * dt;
  }

  if (game.mode === "endless") { const edge = game.endlessWorldSize || 6000; p.x = clamp(p.x, p.radius+8, edge-p.radius-8); p.y = clamp(p.y,p.radius+8,edge-p.radius-8); }
  else { p.x = clamp(p.x,p.radius+8,game.width-p.radius-8); p.y = clamp(p.y,p.radius+8,game.height-p.radius-8); }

  if (game.mouse.down) {
    const splitterLevel = game.mode === "endless" ? Math.min(4, game.endless?.items?.splitter || 0) : 0;
    game.cometProjectiles = game.cometProjectiles || [];
    game.samuraiWaves = game.samuraiWaves || [];
    const projectileLists = [
      [game.bullets, game.bullets.length],
      [game.cometProjectiles, game.cometProjectiles.length],
      [game.traveller?.relics || [], (game.traveller?.relics || []).length],
      [game.samuraiWaves, game.samuraiWaves.length],
    ];
    shootPlayer();
    if (splitterLevel > 0) {
      const copiesPerShot = splitterLevel >= 4 ? 4 : 2;
      const damageScale = splitterLevel === 1 ? 0.75 : splitterLevel >= 3 ? 1.15 : 1;
      for (const [list, startIndex] of projectileLists) {
        if (list.length <= startIndex) continue;
        const originals = list.slice(startIndex);
        for (const projectile of originals) {
          projectile.damage = (Number(projectile.damage) || 0) * damageScale;
          const vx = Number(projectile.vx) || 0, vy = Number(projectile.vy) || 0;
          const speed = Math.hypot(vx, vy), baseAngle = Math.atan2(vy, vx);
          for (let j = 0; j < copiesPerShot; j++) {
            const offset = (j - (copiesPerShot - 1) / 2) * 0.045;
            const angle = baseAngle + offset;
            if (j === 0) {
              if (speed > 0) { projectile.vx = Math.cos(angle) * speed; projectile.vy = Math.sin(angle) * speed; }
            } else {
              list.push({ ...projectile, ...(speed > 0 ? {vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed} : {}), hitTargets: projectile.hitTargets ? [...projectile.hitTargets] : [], trail: projectile.trail ? [...projectile.trail] : [] });
            }
          }
        }
      }
      if (game.bullets.length > 360) game.bullets.splice(0, game.bullets.length - 360);
      if (game.cometProjectiles?.length > 240) game.cometProjectiles.splice(0, game.cometProjectiles.length - 240);
      if (game.traveller?.relics?.length > 240) game.traveller.relics.splice(0, game.traveller.relics.length - 240);
      if (game.samuraiWaves?.length > 240) game.samuraiWaves.splice(0, game.samuraiWaves.length - 240);
    }
  }

  const rogueWaveEncounter = game.mode === "rogue" && (game.rogueNodeType === "battle" || game.rogueNodeType === "elite");
  // 普通敌袭与精英房不运行旧 BOSS 的移动、转阶段与主弹幕。
  if (!rogueWaveEncounter && game.mode !== "endless") {
  // BOSS 移动与旋转
  b.moveTime += dt;

  const speedMultiplier =
    b.phase === 1 ? 1 :
    b.phase === 2 ? 1.3 : 1.55;

  b.spin += dt * (
    b.phase === 3 ? 2.8 :
    b.phase === 2 ? 1.8 : 1.0
  );

  if (b.type === "refraction-nian") {
    // 年兽的移动、猛扑与冲锋由新年活动专属状态机控制。
  } else if (b.type.startsWith("refraction-") && !(b.type === "refraction-judge" && (b.judgeStun||0)>0)) {
    // 折射体敌方同步者会主动在战场上巡航，不再站桩。
    const phaseSpeed = b.type === "refraction-comet" ? 0.82 : b.type === "refraction-phantom" ? 1.08 : 0.68;
    const centerX = game.width * 0.5;
    const spanX = Math.max(45, game.width * 0.19);
    const targetX = centerX + Math.sin(b.moveTime * phaseSpeed) * spanX;
    const targetY = Math.max(68, game.height * 0.17 + Math.sin(b.moveTime * phaseSpeed * 1.55) * 22);
    // 流星起飞阶段保持悬停，其余时间平滑追随巡航轨迹。
    if (!(b.type === "refraction-comet" && b.beaconState === "air")) {
      const follow = Math.min(1, dt * (b.type === "refraction-phantom" ? 2.8 : 1.9));
      b.x += (targetX - b.x) * follow;
      b.y += (targetY - b.y) * follow;
    }
  } else if (b.type === "refraction-judge" && (b.judgeStun||0)>0) {
    // 裁决者瘫痪期间保持原位。
  } else if (b.type === "stalker") {
    if (b.transition === "none") updateStalkerMovement(dt);
  } else {
    b.x =
      game.width * 0.5 +
      Math.sin(b.moveTime * 0.62 * speedMultiplier) *
        game.width * 0.19;

    b.y = Math.max(
      74,
      game.height * 0.18 +
        Math.sin(b.moveTime * 0.9 * speedMultiplier) * 16
    );
  }

  b.hitFlash = Math.max(0, b.hitFlash - dt);

  // 更新阶段转换与 FUSE-CORE 专属机制
  updateBossTransition(dt);
  if (b.type.startsWith("refraction-")) updateRefractionBoss(dt);
  if (b.type === "zero") updateZeroMechanics(dt);
  if (b.type === "fuse") {
    updateFuseMechanics(dt);
    for (const summon of (game.fuseSummons || [])) updateFuseSummon(dt, summon);
    game.fuseSummons = (game.fuseSummons || []).filter(s => !s.dead || s.hp > 0);
    game.fuseSummon = game.fuseSummons.find(s => !s.dead && s.hp > 0) || null;
  }

  // 普通攻击计时
  const summonActive = b.type === "fuse" && (game.fuseSummons || []).some(s => !s.dead && s.hp > 0);
  const stalkerCanFire = b.type !== "stalker" || b.phase === 1 || b.stalkerState === "hunt";
  if (b.transition === "none" && stalkerCanFire && !summonActive && !b.type.startsWith("refraction-")) {
    const interval = b.type === "stalker"
      ? (b.phase === 1 ? 1.25 : b.phase === 2 ? 1.15 : 0.78)
      : (b.phase === 1 ? 1.45 : b.phase === 2 ? 0.88 : 0.68);

    if (game.elapsed >= game.nextEnemyShot) {
      spawnEnemyShotPattern();
      game.nextEnemyShot = game.elapsed + interval;
    }
  }

  // 小怪与其弹幕
  }
  if (game.mode === "endless") updateEndlessMode(dt);
  updateMinions(dt);

  // 第二阶段专属空袭
  if (
    b.type !== "zero" && !b.type.startsWith("refraction-") && !rogueWaveEncounter && ((b.phase === 2 && !(b.type === "fuse" && (game.fuseSummons || []).some(s => !s.dead && s.hp > 0))) || (b.type === "fuse" && b.phase === 4 && !b.fuseShutdown && b.fuseAttackMode === 2)) &&
    b.transition === "none"
  ) {
    b.airstrikeCooldown -= dt;
    if (b.airstrikeCooldown <= 0) {
      spawnAirstrike();
      b.airstrikeCooldown = b.type === "fuse" && b.phase === 4 ? rand(2.8, 3.8) : rand(7, 9.5);
    }
  }

  // 奇点引力场固定在施放位置，不跟随玩家移动；强力牵引弹幕与敌人，并周期性造成伤害。
  if (game.character === "singularity" && game.skillFieldTimer > 0) {
    const radius = game.skillFieldRadius || 270;
    const fx = game.skillFieldX ?? p.x, fy = game.skillFieldY ?? p.y;
    for (const bullet of game.enemyBullets) {
      if (bullet.dead) continue;
      const dx = fx - bullet.x, dy = fy - bullet.y, d = Math.hypot(dx, dy) || 1;
      if (d < radius) {
        const pull = 620 * dt;
        bullet.vx += dx / d * pull;
        bullet.vy += dy / d * pull;
        // 进入引力井核心区域的弹幕被压碎，给 E 一个明确的防御价值。
        if (d < 42) { bullet.dead = true; emitParticles(bullet.x, bullet.y, COLORS.orange, 3, 45); }
      }
    }
    // 奇点 E 只牵引普通小怪；精英、BOSS 与 FUSE 机制单位拥有重力抗性。
    for (const target of game.minions.filter(m => !m.dead && !m.isElite && (m.spawnTimer||0)<=0)) {
      const dx = fx - target.x, dy = fy - target.y, d = Math.hypot(dx, dy) || 1;
      if (d < radius) { target.x += dx / d * 185 * dt; target.y += dy / d * 185 * dt; }
    }
    game.skillFieldDamageTimer = (game.skillFieldDamageTimer || 0) - dt;
    if (game.skillFieldDamageTimer <= 0) {
      game.skillFieldDamageTimer += 0.5;
      for (const m of game.minions) if (!m.dead && !m.isElite && (m.spawnTimer||0)<=0 && distance({x:fx,y:fy}, m) < radius) damageMinion(m, 42);
      for (const summon of (game.fuseSummons || [])) if (!summon.dead && summon.hp > 0 && distance({x:fx,y:fy}, summon) < radius) damageFuseSummon(55, summon.x, summon.y, summon);
      if (b.transition === "none" && distance({x:fx,y:fy}, b) < radius) damageBoss(48, fx, fy);
    }
  }

  // 玩家子弹：先检查小怪，再检查 BOSS
  for (const bullet of game.bullets) {
    if(game.boss?.type==="refraction-prism"&&game.boss.beaconPrism&&!bullet.dead){const q=game.boss.beaconPrism;if(Math.hypot(bullet.x-q.x,bullet.y-q.y)<25){q.hp-=Number(bullet.damage)||10;bullet.dead=true;emitParticles(bullet.x,bullet.y,"#8ceeff",3,55);continue;}}
    if (bullet.homing && game.character === "prism" && game.prismUltimateTimer > 0) {
      const targets = prismTargetsForBullet(bullet);
      if (targets.length) {
        let target = targets[0], best = distance(bullet, target);
        for (const candidate of targets) { const d = distance(bullet, candidate); if (d < best) { best = d; target = candidate; } }
        const speed = Math.hypot(bullet.vx, bullet.vy) || 570;
        const dx = target.x - bullet.x, dy = target.y - bullet.y, len = Math.hypot(dx, dy) || 1;
        const desiredX = dx / len * speed, desiredY = dy / len * speed;
        bullet.vx += (desiredX - bullet.vx) * Math.min(1, dt * 5);
        bullet.vy += (desiredY - bullet.vy) * Math.min(1, dt * 5);
      }
    }
    bullet.prevX=bullet.x; bullet.prevY=bullet.y;
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    bullet.life -= dt;

    if (!bullet.dead) {
      let hitMinion = false;

      // FUSE-CORE 阶段二/三：子弹优先命中独立召唤体。
      if (b.type === "fuse") {
        const targetSummon = (game.fuseSummons || []).find(s => !s.dead && s.hp > 0 && !(bullet.hitTargets || []).includes(s) && distance(bullet, s) < bullet.radius + s.radius);
        if (targetSummon) {
          fractalScatterOnHit(bullet,targetSummon); if(bullet.cometHoming){bullet.hitTargets=bullet.hitTargets||[];bullet.hitTargets.push(targetSummon);bullet.dead=true;} onPrismBulletHit(bullet, targetSummon);
          if (!paradoxReverseOwnHit(fractalDamage(bullet))) damageFuseSummon(fractalDamage(bullet), bullet.x, bullet.y, targetSummon);
          if (game.character === "aleph" && bullet.alephRupture) alephAddRupture(targetSummon,1);
          emitParticles(bullet.x, bullet.y, targetSummon.type === "observer" ? COLORS.violet : COLORS.pink, 3, 60);
          hitMinion = true;
        }
      }

      // FUSE-CORE 第四阶段：玩家子弹优先命中无人机，再检查普通小怪与核心。
      if (!hitMinion && b.type === "fuse" && b.phase === 4 && b.fuseDronesSpawned) {
        for (const d of (game.fuseDrones || [])) {
          if (!d.dead && d.hp > 0 && !(bullet.hitTargets || []).includes(d) && distance(bullet, d) < bullet.radius + d.radius) {
            fractalScatterOnHit(bullet,d); if(bullet.cometHoming){bullet.hitTargets=bullet.hitTargets||[];bullet.hitTargets.push(d);bullet.dead=true;} onPrismBulletHit(bullet, d);
            if (!paradoxReverseOwnHit(fractalDamage(bullet))) damageFuseDrone(d, fractalDamage(bullet));
            if (game.character === "aleph" && bullet.alephRupture) alephAddRupture(d,1);
            emitParticles(bullet.x, bullet.y, COLORS.cyan, 3, 60);
            hitMinion = true;
            break;
          }
        }
      }

      if (!hitMinion && b.type === "refraction-mechanist") {
        for (const d of (b.beaconDrones||[])) {
          if(!d.dead&&d.hp>0&&!(bullet.hitTargets||[]).includes(d)&&distance(bullet,d)<bullet.radius+(d.radius||13)) {
            fractalScatterOnHit(bullet,d); if(bullet.cometHoming){bullet.hitTargets=bullet.hitTargets||[];bullet.hitTargets.push(d);bullet.dead=true;} onPrismBulletHit(bullet,d);
            if(!paradoxReverseOwnHit(fractalDamage(bullet))) damageRefractionMechanistDrone(d,fractalDamage(bullet));
            emitParticles(bullet.x,bullet.y,"#ffc078",4,65);hitMinion=true;break;
          }
        }
      }
      if (!hitMinion && b.type === "refraction-judge") {
        for (const cross of game.judgeCrosses || []) {
          if (!cross.dead && cross.hp > 0 && distance(bullet,cross) < bullet.radius + cross.radius) {
            fractalScatterOnHit(bullet,cross); if(bullet.cometHoming){bullet.hitTargets=bullet.hitTargets||[];bullet.hitTargets.push(cross);bullet.dead=true;} onPrismBulletHit(bullet,cross);
            if (!paradoxReverseOwnHit(fractalDamage(bullet))) damageJudgeCross(cross,fractalDamage(bullet));
            emitParticles(bullet.x,bullet.y,"#ffe5a0",4,65);hitMinion=true;break;
          }
        }
      }
      for (const m of (hitMinion ? [] : game.minions)) {
        if (
          !m.dead && (m.spawnTimer || 0) <= 0 &&
          !(bullet.hitTargets || []).includes(m) &&
          distance(bullet, m) <
            bullet.radius + m.radius
        ) {
          fractalScatterOnHit(bullet,m); if(bullet.cometHoming){bullet.hitTargets=bullet.hitTargets||[];bullet.hitTargets.push(m);bullet.dead=true;} onPrismBulletHit(bullet, m);
          if (!paradoxReverseOwnHit(fractalDamage(bullet))) damageMinion(m, fractalDamage(bullet));
          if (game.character === "aleph" && bullet.alephRupture) alephAddRupture(m,1);
          emitParticles(
            bullet.x,
            bullet.y,
            COLORS.cyan,
            3,
            60
          );

          hitMinion = true;
          break;
        }
      }

      if (!hitMinion && !bullet.dead) {
        let bossHit = b.type !== "rogue-wave-anchor" && b.transition === "none" && distance(bullet, b) < bullet.radius + b.radius;
        let hitX = b.x, hitY = b.y;
        // 折射·幻灵的四枚折射虚影是真实受击区域；命中任意一枚都只结算一次本体伤害。
        if (!bossHit && b.type === "refraction-phantom" && b.transition === "none") {
          const t = game.elapsed * 0.72;
          for (let i = 0; i < 4; i++) {
            const a = t + i * Math.PI / 2;
            const ex = b.x + Math.cos(a) * (27 + Math.sin(t * 1.7 + i) * 1.8);
            const ey = b.y + Math.sin(a) * (21 + Math.cos(t * 1.4 + i) * 1.5);
            if (Math.hypot(bullet.x - ex, bullet.y - ey) < bullet.radius + 14.5) {
              bossHit = true; hitX = ex; hitY = ey; break;
            }
          }
        }
        if (bossHit && !(bullet.hitTargets || []).includes(b)) {
          fractalScatterOnHit(bullet,b); if(bullet.cometHoming){bullet.hitTargets=bullet.hitTargets||[];bullet.hitTargets.push(b);bullet.dead=true;} onPrismBulletHit(bullet, b);
          if (!paradoxReverseOwnHit(fractalDamage(bullet))) damageBoss(fractalDamage(bullet), hitX, hitY);
          if (game.character === "aleph" && bullet.alephRupture) alephAddRupture(b,1);
          if (b.type === "refraction-phantom" && Math.hypot(hitX-b.x,hitY-b.y)>b.radius) {
            emitParticles(hitX,hitY,"#cbb7ff",7,95);
            game.hazards.push({type:"phantom-echo-hit",x:hitX,y:hitY,radius:18,life:.22,maxLife:.22});
          }
        }
      }
    }

    if (game.mode !== "endless" && (
      bullet.x < -20 || bullet.x > arenaWorldWidth() + 20 || bullet.y < -20 || bullet.y > arenaWorldHeight() + 20
    )) {
      bullet.dead = true;
    }
  }

  game.bullets = game.bullets.filter(
    bullet => !bullet.dead && bullet.life > 0
  );
  if(game.mode==="endless"&&game.bullets.length>360)game.bullets.splice(0,game.bullets.length-360);
  updateFractalElectric(dt);

  // 敌方弹幕。棱镜投影产生的分裂弹幕先暂存，循环结束后再加入，
  // 避免在遍历 enemyBullets 时向同一个数组追加，导致新弹幕被当帧反复分裂而卡死。
  const prismSplitBullets = [];
  for (const bullet of game.enemyBullets) {
    if(bullet.delay>0){bullet.delay=Math.max(0,bullet.delay-dt);continue;}
    const prismField=game.boss?.type==="refraction-prism"?game.boss.beaconPrism:null;
    // 棱镜投影只分裂普通敌方弹幕。分裂出的子弹带 prismSplit 标记，
    // 即使之后再次经过投影，也绝不允许二次分裂。
    if(prismField&&!bullet.dead&&!bullet.prismSplit&&Math.hypot(bullet.x-prismField.x,bullet.y-prismField.y)<25){
      bullet.dead=true;
      for(let k=0;k<8;k++){
        const a=k*Math.PI/4;
        prismSplitBullets.push({
          x:prismField.x,y:prismField.y,
          vx:Math.cos(a)*205,vy:Math.sin(a)*205,
          radius:4,life:2.8,damage:6,color:"#8ceeff",
          prismSplit:true
        });
      }
      continue;
    }
    // ZERO 追踪导弹采用“短时锁定 + 直线飞行”：锁定窗口结束后不再修正方向，
    // 同时保留独立总寿命，避免导弹长时间追逐玩家。
    if (bullet.halfTrack > 0) {
      bullet.halfTrack = Math.max(0, bullet.halfTrack - dt);
      const dx=p.x-bullet.x,dy=p.y-bullet.y,len=Math.hypot(dx,dy)||1;
      // 转向只改变方向，不改变弹速；否则速度向量插值会让弹幕在追踪时减速。
      const speed=bullet.trackSpeed||(bullet.trackSpeed=Math.hypot(bullet.vx,bullet.vy)||260);
      const tx=dx/len*speed,ty=dy/len*speed,turn=Math.min(1,dt*(bullet.turnRate||2.5));
      bullet.vx+=(tx-bullet.vx)*turn;bullet.vy+=(ty-bullet.vy)*turn;
      const currentSpeed=Math.hypot(bullet.vx,bullet.vy)||1;
      bullet.vx=bullet.vx/currentSpeed*speed;bullet.vy=bullet.vy/currentSpeed*speed;
    }
    if (bullet.wingLock > 0) {
      bullet.wingLock=Math.max(0,bullet.wingLock-dt);
      const txp=p.x-bullet.x,typ=p.y-bullet.y,lp=Math.hypot(txp,typ)||1,sp=Math.hypot(bullet.vx,bullet.vy)||240;bullet.vx+=(txp/lp*sp-bullet.vx)*Math.min(1,dt*2.8);bullet.vy+=(typ/lp*sp-bullet.vy)*Math.min(1,dt*2.8);
      if(bullet.wingLock===0){const dx=bullet.targetX-bullet.x,dy=bullet.targetY-bullet.y,len=Math.hypot(dx,dy)||1,speed=Math.hypot(bullet.vx,bullet.vy)||240;bullet.vx=dx/len*speed;bullet.vy=dy/len*speed;}
    }
    if (bullet.zeroHoming) {
      bullet.homingTime = Math.max(0, (bullet.homingTime ?? 1.25) - dt);
    }
    if (bullet.homing && p && (!bullet.zeroHoming || bullet.homingTime > 0)) {
      const dx = p.x - bullet.x, dy = p.y - bullet.y, len = Math.hypot(dx,dy) || 1;
      const speed = bullet.zeroHoming ? 285 : (Math.hypot(bullet.vx,bullet.vy) || 120);
      const desiredX = dx / len * speed, desiredY = dy / len * speed;
      const turn = Math.min(1, dt * (bullet.turnRate || 1.35));
      bullet.vx += (desiredX - bullet.vx) * turn; bullet.vy += (desiredY - bullet.vy) * turn;
      if (bullet.zeroHoming) { const v=Math.hypot(bullet.vx,bullet.vy)||1; bullet.vx=bullet.vx/v*speed; bullet.vy=bullet.vy/v*speed; }
    }
    bullet.prevX=bullet.x; bullet.prevY=bullet.y;
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    if(bullet.cometStyle){
      bullet.cometTrail=bullet.cometTrail||[];
      for(const node of bullet.cometTrail)node.life-=dt;
      bullet.cometTrail=bullet.cometTrail.filter(node=>node.life>0);
      bullet.cometTrailClock=(bullet.cometTrailClock||0)-dt;
      if(bullet.cometTrailClock<=0){bullet.cometTrailClock=.065;bullet.cometTrail.push({x:bullet.x,y:bullet.y,life:.62,maxLife:.62});if(bullet.cometTrail.length>10)bullet.cometTrail.shift();}
    }
    bullet.life -= dt;
    if (bullet.zeroHoming && bullet.life <= 0 && !bullet.dead) {
      bullet.dead = true;
      emitParticles(bullet.x, bullet.y, "#ff8b70", 5, 65);
    }

    // 幻影虚像可被敌方弹幕命中；虚像存活时会吸引弹道并独立承伤。
    if (!bullet.dead && game.character === "illusion") {
      const clone=(game.illusionClones||[]).find(c=>!c.dead&&Math.hypot(bullet.x-c.x,bullet.y-c.y)<(bullet.radius||3)+c.radius);
      if(clone){bullet.dead=true;clone.hp-=Number(bullet.damage)||10;emitParticles(clone.x,clone.y,"#b9a7ff",7,85);if(clone.hp<=0){clone.dead=true;game.hazards.push({type:"illusion-fade",x:clone.x,y:clone.y,radius:26,life:.38,maxLife:.38});emitParticles(clone.x,clone.y,"#a99aff",14,130);}continue;}
    }
    // 覆写只在弹幕实际碰到环绕碎片时吸收，不清空角色周围区域。
    if (!bullet.dead && game.character === "paradox" && game.paradoxQActive > 0) {
      const shard = (game.paradoxShards || []).find(sh => sh.phase === "orbit" && !sh.hit && Math.hypot(bullet.x-sh.x, bullet.y-sh.y) <= (bullet.radius || 3) + (sh.radius || 10));
      if (shard) {
        bullet.dead = true;
        if ((game.paradoxAbsorbed || 0) < 20) { game.paradoxAbsorbed++; game.paradox = clamp((game.paradox || 0) + 5, 0, 200); }
        emitParticles(shard.x, shard.y, "#bda4ff", 5, 70);
        continue;
      }
    }

    if (!bullet.dead && game.boss?.type === "refraction-judge" && (bullet.sinOnHit || bullet.judgeCrossBullet)) {
      const hit = (game.minions || []).find(m => !m.dead && m.hp > 0 && (m.spawnTimer||0)<=0 && Math.hypot(bullet.x-m.x,bullet.y-m.y) < (bullet.radius||3)+(m.radius||8));
      if (hit) {
        bullet.dead=true;
        if (bullet.sinOnHit) { damageMinion(hit,bullet.damage||5); if(!hit.dead) applyJudgeSin(hit,1,!!bullet.judgeSkillBullet); }
        else damageMinion(hit,bullet.damage||5);
        if (hit.dead && bullet.judgeSkillBullet && !hit._judgeCrossSpawned) { hit._judgeCrossSpawned=true; spawnJudgeCross(hit.x,hit.y); }
        emitParticles(bullet.x,bullet.y,"#e8c77b",1,42);
      }
    }
    // 反射后的己方弹幕不得再次触发护盾；否则它会在同一轮数组遍历中被反复反射并无限追加，造成卡死。
    if (!bullet.dead && !bullet.reflected && game.mode === "endless" && (game.endless.items.refractionShield||0)>0) {
      const count=Math.min(3,game.endless.items.refractionShield),orbit=game.elapsed*1.8,shieldRadius=43;
      const ax=bullet.prevX??bullet.x,ay=bullet.prevY??bullet.y,bx=bullet.x,by=bullet.y,segX=bx-ax,segY=by-ay,segLen2=segX*segX+segY*segY;
      for(let si=0;si<count;si++){
        const a=orbit+si*Math.PI*2/count,sx=p.x+Math.cos(a)*shieldRadius,sy=p.y+Math.sin(a)*shieldRadius;
        const t=segLen2>0?clamp(((sx-ax)*segX+(sy-ay)*segY)/segLen2,0,1):0,nearX=ax+segX*t,nearY=ay+segY*t;
        if(Math.hypot(nearX-sx,nearY-sy)<(bullet.radius||3)+13){
          bullet.dead=true;const rv=Math.atan2(bullet.y-p.y,bullet.x-p.x);
          game.enemyBullets.push({x:sx,y:sy,vx:Math.cos(rv)*290,vy:Math.sin(rv)*290,radius:4.5,life:2.4,damage:22+count*4,color:"#8ceeff",reflected:true});
          emitParticles(sx,sy,"#8ceeff",7,85);break;
        }
      }
    }
    if (!bullet.dead && bullet.reflected) {
      const target=(game.minions||[]).find(m=>!m.dead&&m.hp>0&&Math.hypot(bullet.x-m.x,bullet.y-m.y)<(bullet.radius||4)+(m.radius||8));
      if(target){damageMinion(target,bullet.damage||18);bullet.dead=true;emitParticles(bullet.x,bullet.y,"#8ceeff",5,75);continue;}
    }
    if (!bullet.dead && !bullet.reflected && distance(bullet, p) < bullet.radius + p.radius * 0.7) {
      // 因果优先于常规无敌帧：悖论不受伤，原本计算出的伤害转移给攻击者。
      if (game.character === "paradox" && game.paradoxE > 0) {
        bullet.dead = true;
        const source = bullet.sourceMinion || (game.boss && game.boss.transition === "none" ? game.boss : null);
        if (source) {
          if (source === game.boss) damageBoss(Number(bullet.damage)||0, source.x, source.y, {noCharge:true});
          else if (source.type && source.type !== "minion") damageFuseSummon(Number(bullet.damage)||0, source.x, source.y, source);
          else if (!source.dead) damageMinion(source, Number(bullet.damage)||0);
        }
        emitParticles(p.x,p.y,"#bda4ff",7,100);
        showToast("因果反转：伤害已转移给攻击者");
        continue;
      }
      // 壁垒终结技期间：无条件吸收接触到的弹幕，结束时统一散射.
      if (game.character === "bulwark" && (game.bulwarkUltimateTimer || 0) > 0) {
        bullet.dead = true;
        game.bulwarkStoredBullets = game.bulwarkStoredBullets || [];
        game.bulwarkStoredBullets.push({ damage: bullet.damage || 10, radius: bullet.radius || 3 });
        emitParticles(p.x, p.y, COLORS.violet, 8, 95);
      } else if (game.invulnerable <= 0) {
        bullet.dead = true;
        if (game.character === "illusion" && (illusionFullDodgeActive() || Math.random()<0.30)) {
          emitParticles(p.x,p.y,"#a99aff",18,140);game.hazards.push({type:"illusion-dodge",x:p.x,y:p.y,radius:34,life:.32,maxLife:.32});showToast(illusionFullDodgeActive()?"幻影闪避：移速 +25%":"幻影闪避成功");
        } else if (game.character === "phantom") {
          const dodged = phantomEnhancedStealth() || Math.random() < 0.5;
          if (dodged) {
            const actualDamage = Math.max(0, Number(bullet.damage) || 0);
            const multiplier = phantomEnhancedStealth() ? 3 : 1.5;
            if (!ultimateChargeBlocked()) game.ultEnergy = clamp(game.ultEnergy + 3, 0, 100);
            if (bullet.sourceMinion && !bullet.sourceMinion.dead) damageMinion(bullet.sourceMinion, actualDamage * multiplier);
            else if (game.boss && game.boss.transition === "none") damageBoss(actualDamage * multiplier, p.x, p.y);
            emitParticles(p.x, p.y, game.phantomSpringSkin?"#ffbd62":"#b49aff", 24, 175);
            game.hazards.push({ type: "dodge-burst", x: p.x, y: p.y, radius: 42, life: 0.32, maxLife: 0.32 });
            showToast(`闪避成功：反伤 ${Math.round(actualDamage * multiplier)} · 充能 +3%`);
            addLog(`幻灵闪避攻击，反伤 ${Math.round(actualDamage * multiplier)} 点，获得 3% 终结技能量。`);
          } else {
            damagePlayer(bullet.damage, bullet.sourceJudgeCross ? null : (bullet.sourceMinion || (game.boss && game.boss.transition === "none" ? game.boss : null)));
            emitParticles(p.x, p.y, COLORS.pink, 10, 100);
            showToast("闪避失败：核心受到冲击");
            addLog(`闪避失败，受到 ${bullet.damage} 点伤害。`);
          }
        } else if (game.character === "paradox" && Math.random() < Math.min(0.85,0.15+(game.paradox||0)*0.003 + (game.paradoxRiftLife>0?0.10:0))) {
          game.paradox=clamp((game.paradox||0)+10,0,200); emitParticles(p.x,p.y,"#9d7cff",24,160); game.hazards.push({type:"dodge-burst",x:p.x,y:p.y,radius:40,life:0.32,maxLife:0.32}); showToast("悖论闪避成功 · 悖论 +10");
        } else {
          game._paradoxDamageSource = bullet.sourceJudgeCross ? null : (bullet.sourceMinion || (game.boss && game.boss.transition === "none" ? game.boss : null));
          damagePlayer(bullet.damage, bullet.sourceJudgeCross ? null : (bullet.sourceMinion || (game.boss && game.boss.transition === "none" ? game.boss : null))); game._paradoxDamageSource = null;
          emitParticles(p.x, p.y, game.character === "paradox" ? "#9d7cff" : COLORS.pink, 10, 100);
          showToast("核心受到冲击"); addLog(`受到 ${bullet.damage} 点伤害。`);
        }
      }
    }

    if (game.mode === "endless" ? Math.hypot(bullet.x-p.x,bullet.y-p.y)>1150 : (
      bullet.x < -40 || bullet.x > arenaWorldWidth() + 40 || bullet.y < -40 || bullet.y > arenaWorldHeight() + 40
    )) {
      bullet.dead = true;
    }
  }

  game.enemyBullets = game.enemyBullets.filter(
    bullet => !bullet.dead && bullet.life > 0
  );
  if (prismSplitBullets.length) game.enemyBullets.push(...prismSplitBullets);
  if(game.mode==="endless"&&game.enemyBullets.length>180)game.enemyBullets.splice(0,game.enemyBullets.length-180);

  // 粒子
  for (const particle of game.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;

    particle.vx *= Math.pow(0.04, dt);
    particle.vy *= Math.pow(0.04, dt);

    particle.life -= dt;
  }

  game.particles = game.particles.filter(
    particle => particle.life > 0
  );
  const particleCap = game.mode === "endless" ? 88 : 220;
  if(game.particles.length>particleCap)game.particles.splice(0,game.particles.length-particleCap);
  for (const effect of (game.deathEffects || [])) effect.life -= dt;
  game.deathEffects = (game.deathEffects || []).filter(effect => effect.life > 0);

  // 危险区域与空袭倒计时
  for (const h of (game.hazards||[])) { if (h.type === "mechanist-airstrike" && !h.fired && h.life <= 0.18) { h.fired=true; const radius=h.radius; for (const t of getMechanistTargets()) { const d=Math.hypot(t.x-h.x,t.y-h.y); if(d<=radius+(t.radius||0)) { const dmg=t===h.target?200:150; if((game.judgeCrosses||[]).includes(t)) damageJudgeCross(t,dmg); else if(t===game.boss) damageBoss(dmg*(game.coreBonuses?.ultDamageMult||1),t.x,t.y); else if((game.fuseDrones||[]).includes(t)) damageFuseDrone(t,dmg); else if((game.fuseSummons||[]).includes(t)) damageFuseSummon(dmg,t.x,t.y,t); else damageMinion(t,dmg); } } emitParticles(h.x,h.y,"#ff786b",54,280); game.hazards.push({type:"mechanist-blast",x:h.x,y:h.y,radius:radius,life:.42,maxLife:.42}); } }
  for (const hazard of game.hazards) {
    if(hazard.type==="refraction-meteor"){hazard.life-=dt;if(!hazard.fired&&hazard.life<=0){hazard.fired=true;if(Math.hypot(p.x-hazard.x,p.y-hazard.y)<hazard.radius+p.radius)damagePlayer(hazard.damage,game.boss);emitParticles(hazard.x,hazard.y,"#c39bff",30,190);}continue;}
    if(hazard.type==="refraction-teleport-burst"&&hazard.damage){
      hazard.life-=dt;
      if(!hazard.fired&&hazard.life<=0){hazard.fired=true;if(game.player&&Math.hypot(game.player.x-hazard.x,game.player.y-hazard.y)<=hazard.radius+game.player.radius)damagePlayer(hazard.damage,game.boss);emitParticles(hazard.x,hazard.y,"#d9c8ff",30,190);}
      continue;
    }
    if(hazard.type==="refraction-airstrike"){hazard.life-=dt;if(!hazard.fired&&hazard.life<=0){hazard.fired=true;if(Math.hypot(p.x-hazard.x,p.y-hazard.y)<hazard.radius+p.radius)damagePlayer(hazard.damage||19,game.boss);emitParticles(hazard.x,hazard.y,"#e2caff",38,230);game.hazards.push({type:"refraction-airstrike-impact",x:hazard.x,y:hazard.y,radius:hazard.radius,life:.42,maxLife:.42});}continue;}
    if(hazard.type==="mechanist-boss-airstrike"){hazard.life-=dt;if(!hazard.fired&&hazard.life<=0){hazard.fired=true;if(Math.hypot(p.x-hazard.x,p.y-hazard.y)<hazard.radius+p.radius)damagePlayer(hazard.damage||13,game.boss);emitParticles(hazard.x,hazard.y,"#ff9a63",34,205);game.hazards.push({type:"mechanist-boss-impact",x:hazard.x,y:hazard.y,radius:hazard.radius,life:.38,maxLife:.38});}continue;}
    if(hazard.type==="refraction-cross-warning"){hazard.life-=dt;continue;}
    if (hazard.type === "judge-cross") {
      if (!hazard.fired) { hazard.life -= dt; if (hazard.life <= 0) { hazard.fired = true; for (const m of game.minions||[]) if(!m.dead && (m.spawnTimer||0)<=0 && distance(hazard,m)<=hazard.radius) damageMinion(m,hazard.damage); if(game.boss&&game.boss.transition==="none"&&game.boss.type!=="rogue-wave-anchor"&&distance(hazard,game.boss)<=hazard.radius+game.boss.radius) damageBoss(hazard.damage,hazard.x,hazard.y); emitParticles(hazard.x,hazard.y,"#ffe6a1",28,180); } }
    } else if (hazard.type === "judge-scales") { hazard.life -= dt;
    } else if (hazard.type === "airstrike") {
      if (hazard.fired) continue;
      hazard.life -= dt;
      if (hazard.life <= 0) {
        hazard.fired = true;
        fireAirstrikeRing(hazard);
      }
    } else if (hazard.type === "stalker-rift") {
      if (hazard.fired) continue;
      hazard.life -= dt;
      if (hazard.life <= 0) {
        hazard.fired = true;
        fireStalkerRift(hazard);
      }
    } else if (hazard.type === "stalker-seal") {
      // 两套攻击独立计时：持续循环发射十字弹，环形弹幕按周期单独触发。
      hazard.life -= dt;
      hazard.crossTimer -= dt;
      hazard.ringTimer -= dt;
      if (hazard.crossTimer <= 0) {
        fireStalkerSealCross(hazard);
        hazard.crossTimer += 0.72;
      }
      if (hazard.ringTimer <= 0) {
        spawnStalkerRing(hazard.x, hazard.y, 10, 112);
        hazard.ringTimer += 1.45;
      }
    } else if (hazard.type === "stalker-warp-source") {
      // 转阶段源裂隙一直存在，只有猎手完成一次跃迁后才被销毁。
      hazard.life -= dt;
    } else if (hazard.type === "fuse-laser") {
      // 激光由 updateFuseMechanics 独立计时，避免重复扣时。
    } else if (hazard.type === "zero-bombardment") {
      hazard.life -= dt;
      if (hazard.life <= 0 && !hazard.fired) {
        hazard.fired = true;
        if (game.player && distance(hazard, game.player) <= hazard.radius + game.player.radius) damagePlayer(hazard.damage || 10, game.boss);
        emitParticles(hazard.x,hazard.y,"#ff6b55",42,260);
        emitParticles(hazard.x,hazard.y,"#ffd0a1",22,170);
        game.hazards.push({type:"zero-blast",x:hazard.x,y:hazard.y,radius:hazard.radius*1.35,life:.48,maxLife:.48});
      }
    } else if (hazard.type === "enemy-pulse") {
      hazard.life -= dt;
      if (hazard.life <= 0 && !hazard.fired) {
        hazard.fired = true;
        if (game.player && distance(hazard, game.player) <= hazard.radius + game.player.radius) damagePlayer(hazard.damage || 8, hazard.sourceMinion || (game.boss && game.boss.transition === "none" ? game.boss : null));
        emitParticles(hazard.x, hazard.y, hazard.color || COLORS.pink, 14, 95);
      }
    } else if (hazard.type === "phantom-domain") {
      // 领域计时器在战斗更新开头统一递减，此处不重复扣时。
      hazard.life = game.phantomDomainTimer || 0;
    } else {
      hazard.life -= dt;
    }
  }

  game.hazards = game.hazards.filter(hazard => {
    if (hazard.type === "airstrike" || hazard.type === "stalker-rift" || hazard.type === "zero-bombardment") {
      return !hazard.fired;
    }
    if (hazard.type === "fuse-laser") return hazard.life > 0;
    if (hazard.type === "enemy-pulse") return !hazard.fired;
    return hazard.life > 0;
  });
  if(game.mode==="endless"&&game.hazards.length>140)game.hazards.splice(0,game.hazards.length-140);

  // 胜负判定：先进入死亡演出，演出期间完全冻结战斗与伤害。
  if (!rogueWaveEncounter && b.hp <= 0) {
    b.hp = 0;
    game.bossDying = true;
    game.bossDeathTimer = b.type === "zero" ? 3.25 : 1.9;
    game.enemyBullets = [];
    game.hazards = [];
    game.bullets = [];
    spawnDeathEffect(b.x, b.y, b.type === "zero" ? "zero-boss" : "boss", b.type === "zero" ? "#ff654f" : b.type === "stalker" ? COLORS.pink : b.type === "fuse" ? COLORS.orange : COLORS.violet, 54);
    emitParticles(b.x, b.y, b.type === "zero" ? "#ff654f" : b.type === "stalker" ? COLORS.pink : b.type === "fuse" ? COLORS.orange : COLORS.violet, b.type === "zero" ? 105 : 70, b.type === "zero" ? 310 : 245);
    showToast("目标信号崩解中……");
    updateHUD();
    return;
  }

  if (DEBUG_MODE && game.debugInfiniteHealth !== false) p.hp = p.maxHp;
  if (p.hp <= 0 && game.mode === "endless" && game.endless?.items?.immortalCore && !game.endless.coreConsumed) {
    const e = game.endless, radius = 480;
    e.items.immortalCore = false; e.coreConsumed = true;
    p.hp = p.maxHp; game.invulnerable = Math.max(game.invulnerable || 0, 3);
    for (const enemy of [...(game.minions || [])]) {
      if (enemy && !enemy.dead && enemy.hp > 0 && Math.hypot(enemy.x - p.x, enemy.y - p.y) <= radius) {
        enemy.spawnTimer = 0;
        damageMinion(enemy, enemy.isElite ? 2600 : enemy.isBoss ? 3200 : 1800);
      }
    }
    emitParticles(p.x, p.y, "#fff0a8", 90, 280);
    game.hazards.push({type:"endless-pulse",x:p.x,y:p.y,radius,life:1.0,maxLife:1.0});
    showToast("不灭核心启动：生命完全恢复 · 3 秒无敌");
    addLog("不灭核心已消耗：致命伤被抵消，并对周围敌人释放毁灭脉冲。");
    updateHUD();
    return;
  }
  if (p.hp <= 0) {
    p.hp = 0;
    game.playerDying = true;
    game.playerDeathTimer = 1.25;
    game.enemyBullets = [];
    game.hazards = [];
    game.bullets = [];
    spawnDeathEffect(p.x, p.y, "player", COLORS.cyan, p.radius + 8);
    emitParticles(p.x, p.y, COLORS.cyan, 40, 175);
    updateHUD();
    return;
  }

  updateHUD();
}

// ============================================================
// 绘制背景
// ============================================================

