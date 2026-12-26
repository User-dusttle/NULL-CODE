// ============================================================
// NEW YEAR EVENT: NIAN + limited synchronizers
// Loaded after the combat/rendering modules so it can extend their shared runtime.
// ============================================================
const NEWYEAR_COLORS = { gold: '#ffd477', red: '#ff5b55', pale: '#fff0c2' };
function nyWorldW(){return game.mode==='endless'?(game.endlessWorldSize||6000):game.width;}
function nyWorldH(){return game.mode==='endless'?(game.endlessWorldSize||6000):game.height;}
function nyScreenX(x){return game.mode==='endless'?x-(game.camera?.x||0):x;}
function nyScreenY(y){return game.mode==='endless'?y-(game.camera?.y||0):y;}
function nyTargets() { const b=game.boss;return [...(b&&b.hp>0?[b]:[]),...(game.minions||[]).filter(m=>!m.dead&&m.hp>0)]; }
// 岁的追踪弹幕只锁定真正的敌方单位，并始终选择当前位置最近的目标。
function nyNearest(x, y) { let best=null,bestD=Infinity;for(const t of nyTargets()){if(!t||t.dead||!(t.hp>0))continue;const dx=t.x-x,dy=t.y-y,d=dx*dx+dy*dy;if(d<bestD){bestD=d;best=t;}}return best; }
function nyExplosion(x,y,radius,damage,enemyOnly=false,ignore=null){
  game.hazards.push({type:'nian-firework-burst',x,y,radius,life:.72,maxLife:.72,seed:(game.elapsed*997+x*3+y)|0});
  const celebrant=game.character==='celebrant';emitParticles(x,y,'#ffb84d',celebrant?7:12,190);emitParticles(x,y,'#fff0c2',celebrant?4:8,125);
  for(const m of (game.minions||[]))if(!m.dead&&distance({x,y},m)<=radius+(m.radius||0))damageMinion(m,damage);
  if(game.boss&&game.boss.hp>0&&distance({x,y},game.boss)<=radius+(game.boss.radius||0))damageBoss(damage,x,y,{noCharge:false});
  if(!enemyOnly&&game.player&&distance({x,y},game.player)<=radius+(game.player.radius||0))damagePlayer(20,game.boss);
}
function nyShot(x,y,target,damage=12,owner='player',speed=420,source=''){
  if(!target)return;
  (game.newYearShots ||= []).push({x,y,target,damage,owner,speed,life:3.5,radius:owner==='enemy'?6:5,dead:false,source,homing:true,turnRate:8,heading:Math.atan2(target.y-y,target.x-x)});
}
function shootNewYearCharacter(){
  const p=game.player;if(!p||game.shootCooldown>0)return;
  const nian=game.character==='nian',q=nian?(game.nianQTimer||0)>0:false,e=(game.celebrantETimer||0)>0,cq=(game.celebrantQTimer||0)>0;
  const rate=(cq?1.25:1)*(nian&&q?(1+((game.nianQBonus||25)/100)):1);
  // 贺年者发射三枚直线小鞭炮；辞旧 +2、迎新 +1，两个技能可叠加。
  const baseCount=nian?(q?2:1):(3+(e?2:0)+(cq?1:0));
  const splitter=game.mode==='endless'?Math.min(4,Number(game.endless?.items?.splitter)||0):0;
  const pelletMultiplier=splitter>=4?4:splitter>0?2:1;
  const primary=nyNearest(p.x,p.y);
  if(!primary)return;
  for(let i=0;i<baseCount;i++){
    const side=i-(baseCount-1)/2;
    const target=nyNearest(p.x,p.y)||primary;
    for(let j=0;j<pelletMultiplier;j++){
      const spread=(j-(pelletMultiplier-1)/2)*.13+side*(nian?.075:.22);
      const angle=(p.angle||0)+spread;
      const damage=(nian?18:10)*(nian&&q?1+(game.nianQBonus||25)/100:cq?1.25:1)*(game.coreBonuses?.damageMult||1)*(splitter===1?.75:splitter>=3?1.15:1);
      (game.newYearShots ||= []).push({kind:nian?'nian-rocket':'celebrant-firecracker',x:p.x+Math.cos(angle)*15,y:p.y+Math.sin(angle)*15,target,damage,owner:'player',speed:nian?460:390,life:4.2,radius:5,blast:(nian?48:42)*(cq?1.3:1),dead:false,trail:[],homing:nian,turnRate:nian?8:0,heading:angle,splitterChild:j>0,splitterLevel:splitter});
      fired++;
    }
  }
  const base=nian?.25:.34;game.shootCooldown=base/rate;
}

function useNewYearSkill(){
  if(!game.running||game.paused||game.skillCooldown>0)return;
  const p=game.player;
  if(game.character==='nian'){
    if((game.newYearTubes||[]).some(t=>!t.dead&&t.hp>0)){showToast('烟花筒仍在战场上');return;}
    (game.newYearTubes ||= []).push({x:clamp(p.x-Math.cos(p.angle||0)*54,20,nyWorldW()-20),y:clamp(p.y-Math.sin(p.angle||0)*54,20,nyWorldH()-20),hp:200,maxHp:200,radius:15,life:20,fireTimer:.25,dead:false});
    game.skillCooldown=12*(game.coreBonuses?.skillCooldownMult||1);emitParticles(p.x,p.y,'#ffbd62',24,160);showToast('花火：烟花筒已部署');
  }else{
    game.celebrantETimer=10;game.skillCooldown=16*(game.coreBonuses?.skillCooldownMult||1);emitParticles(p.x,p.y,'#ff7b55',16,155);game.hazards.push({type:'celebrant-buff',x:p.x,y:p.y,radius:42,life:.7,maxLife:.7});showToast('辞旧：小鞭炮数量 +2，持续 10 秒');
  }
  updateHUD();
}
function useNewYearQ(){
  if(!game.running||game.paused||game.ended)return;
  if(game.character==='nian'){
    if((game.nianQTimer||0)>0||game.ultCooldown>0){showToast('新春仍在持续或冷却中');return;}
    game.nianQBonus=25+Math.max(0,game.nianCharge||0);game.nianQTimer=10;game.ultCooldown=18;emitParticles(game.player.x,game.player.y,'#ffd477',42,220);game.hazards.push({type:'nian-newyear-visual',x:game.player.x,y:game.player.y,radius:220,life:1.1,maxLife:1.1});showToast(`新春：攻速与伤害 +${game.nianQBonus}%`);
  }else{
    if((game.celebrantQTimer||0)>0||game.ultCooldown>0){showToast('迎新仍在持续或冷却中');return;}
    game.celebrantQTimer=10;game.ultCooldown=18;emitParticles(game.player.x,game.player.y,'#ffbd62',22,190);game.hazards.push({type:'celebrant-buff',x:game.player.x,y:game.player.y,radius:54,life:.8,maxLife:.8});showToast('迎新：攻速、伤害、爆炸范围强化');
  }
  updateHUD();
}
function useNewYearR(){
  if(!game.running||game.paused||game.ended||game.character!=='nian')return;
  if((game.nianCharge||0)<5){showToast('贺岁不足（至少需要 5 点）');return;}
  if((game.nianRActive||false)){showToast('引年正在持续');return;}
  if((game.nianRCooldown||0)>0){showToast(`引年冷却 ${(game.nianRCooldown).toFixed(1)}s`);return;}
  game.nianRActive=true;game.nianRTimer=.12;game.nianRCooldown=25*(game.coreBonuses?.skillCooldownMult||1);showToast(`引年：每次爆炸消耗 5 点贺岁（当前 ${game.nianCharge}）`);emitParticles(game.player.x,game.player.y,'#ffd477',30,170);
}
function updateNewYearRuntime(dt){
  if(!game.running||game.paused||game.ended||game.bossDying||game.playerDying)return;
  const p=game.player,b=game.boss;
  game.nianCharge=Math.max(0,Math.min(100,game.nianCharge||0));
  game.nianRCooldown=Math.max(0,(game.nianRCooldown||0)-dt);
  game.nianQTimer=Math.max(0,(game.nianQTimer||0)-dt);game.celebrantETimer=Math.max(0,(game.celebrantETimer||0)-dt);game.celebrantQTimer=Math.max(0,(game.celebrantQTimer||0)-dt);
  if(game.character==='nian'&&(game.nianQTimer||0)>0){game.nianCharge=Math.max(0,game.nianCharge-dt);}
  if(game.nianRActive){game.nianRTimer-=dt;if(game.nianCharge<5){game.nianRActive=false;}else if(game.nianRTimer<=0){game.nianCharge-=5;game.nianRTimer=.12;let x,y;if(game.mode==='endless'){const radius=650,angle=Math.random()*Math.PI*2,dist=Math.sqrt(Math.random())*radius;x=clamp(p.x+Math.cos(angle)*dist,65,nyWorldW()-65);y=clamp(p.y+Math.sin(angle)*dist,65,nyWorldH()-65);}else{x=rand(65,nyWorldW()-65);y=rand(65,nyWorldH()-65);}nyExplosion(x,y,145,90,true);p.hp=Math.min(p.maxHp,p.hp+1);if(game.nianCharge<5)game.nianRActive=false;}}
  // summon turret: 5% maximum HP per second, with homing support shots.
  for(const t of (game.newYearTubes||[])){t.life-=dt;t.hp=Math.max(0,t.hp-t.maxHp*.05*dt);t.fireTimer-=dt;if(t.fireTimer<=0){t.fireTimer=.72;if((game.newYearShots||[]).filter(s=>s.owner==='player'&&s.source==='tube'&&!s.dead).length<8){const target=nyNearest(t.x,t.y);if(target)nyShot(t.x,t.y,target,15,'player',430,'tube');}}if(t.hp<=0||t.life<=0){t.dead=true;nyExplosion(t.x,t.y,105,110,true);}}
  game.newYearTubes=(game.newYearTubes||[]).filter(t=>!t.dead);
  // Enemy bullets can destroy the fragile fireworks tube.
  for(const bullet of (game.enemyBullets||[])){for(const t of (game.newYearTubes||[])){if(!bullet.dead&&distance(bullet,t)<(t.radius||15)+(bullet.radius||4)){t.hp-=bullet.damage||8;bullet.dead=true;emitParticles(t.x,t.y,'#ffbd62',3,60);break;}}}
  // Player shots, tubes and boss fireworks all use one homing projectile loop.
  for(const s of (game.newYearShots||[])){
    s.life-=dt;
    // 「贺年者」是纯直线散射：不更新目标、不转向，碰撞只检测弹丸实际经过的路径。
    const straight=s.kind==='celebrant-firecracker';
    if(!straight&&(s.kind==='nian-rocket'||s.homing)){const liveTarget=nyNearest(s.x,s.y);if(liveTarget)s.target=liveTarget;}
    if(!s.target||s.target.hp<=0||s.target.dead){if(!straight)s.target=nyNearest(s.x,s.y);}
    if(s.life<=0||(!straight&&!s.target)){s.dead=true;continue;}
    s.heading??=Math.atan2((s.target?.y??s.y)-s.y,(s.target?.x??s.x)-s.x);
    if(!straight&&s.target){const desired=Math.atan2(s.target.y-s.y,s.target.x-s.x);const da=Math.atan2(Math.sin(desired-s.heading),Math.cos(desired-s.heading));s.heading+=clamp(da,-(s.turnRate||8)*dt,(s.turnRate||8)*dt);}
    const step=s.speed*dt, ox=s.x,oy=s.y,nx=ox+Math.cos(s.heading)*step,ny=oy+Math.sin(s.heading)*step;
    let hitTarget=null,hitX=nx,hitY=ny;
    if(straight){
      let bestT=Infinity;
      for(const candidate of nyTargets()){
        if(!candidate||candidate.dead||candidate.hp<=0)continue;
        const vx=nx-ox,vy=ny-oy,den=vx*vx+vy*vy||1;
        const t=clamp(((candidate.x-ox)*vx+(candidate.y-oy)*vy)/den,0,1);
        const cx=ox+vx*t,cy=oy+vy*t,rr=(candidate.radius||10)+s.radius;
        if((candidate.x-cx)**2+(candidate.y-cy)**2<=rr*rr&&t<bestT){bestT=t;hitTarget=candidate;hitX=cx;hitY=cy;}
      }
    }else{
      const t=s.target;if(t){const dx=t.x-ox,dy=t.y-oy,d=Math.hypot(dx,dy)||1;if(d<=step+(t.radius||10)){hitTarget=t;hitX=t.x;hitY=t.y;}}
    }
    if(hitTarget){
      if(hitTarget.kind==='firework'||hitTarget.kind==='firecracker'){hitTarget.hp-=s.damage;if(hitTarget.hp<=0)destroyNianTarget(hitTarget);}
      else if(hitTarget===b)damageBoss(s.damage,hitX,hitY);
      else damageMinion(hitTarget,s.damage);
      if(s.owner==='player'&&s.blast&&hitTarget.kind!=='firework'&&hitTarget.kind!=='firecracker')nyExplosion(hitX,hitY,s.blast,s.damage*.45,true,hitTarget);
      emitParticles(hitX,hitY,s.owner==='enemy'?'#ff6b55':'#ffd477',game.character==='celebrant'?3:5,75);s.dead=true;
    }else{s.x=nx;s.y=ny;}
  }
  game.newYearShots=(game.newYearShots||[]).filter(s=>!s.dead);
  // Player's normal bullets may destroy the boss's fireworks or the neutral firecrackers.
  if(b?.type==='refraction-nian')for(const bullet of (game.bullets||[]))if(!bullet.dead){let hit=false;for(const target of [...(b.nianFireworks||[]),...(b.nianFirecrackers||[])]){if(target.dead)continue;if(distance(bullet,target)<(target.radius||9)+(bullet.radius||3)){target.hp-=bullet.damage||10;bullet.dead=true;hit=true;emitParticles(target.x,target.y,'#ffbd62',3,65);if(target.hp<=0)destroyNianTarget(target);break;}}if(hit)continue;}
  // Nian radial roar force: outward velocity, never reverses input.
  if(b?.type==='refraction-nian'&&(b.nianUltActive||0)>0){const dx=p.x-b.x,dy=p.y-b.y,d=Math.hypot(dx,dy)||1,force=220; p.x=clamp(p.x+dx/d*force*dt, p.radius, nyWorldW()-p.radius);p.y=clamp(p.y+dy/d*force*dt,p.radius,nyWorldH()-p.radius);}
  // Four fireworks shoot rings while alive; destroyed fireworks fly into Nian.
  if(b?.type==='refraction-nian'){
    for(const f of (b.nianFireworks||[])){
      if(f.dead&&f.returning){const dx=b.x-f.x,dy=b.y-f.y,d=Math.hypot(dx,dy)||1,step=360*dt;if(d<=step+24){f.returning=false;f.arrived=true;f.dead=true;damageBoss(500,f.x,f.y);b.hitFlash=.15;b.nianFireworkHits=(b.nianFireworkHits||0)+1;game.hazards.push({type:'nian-slam',x:b.x,y:b.y,radius:65,life:.42,maxLife:.42});emitParticles(b.x,b.y,'#fff0c2',24,180);if(b.nianFireworkHits>=3&&((b.nianUltActive||0)>0||b.nianSkillState==='ultimate-charge')){b.nianUltActive=0;b.nianStun=3;b.nianUltimateInterrupted=true;b.nianSkillState='interrupted';(b.nianFireworks||[]).splice(0);game.enemyBullets.splice(0);addLog('至少三枚烟花命中年兽：万兽归年被打断，年兽瘫痪 3 秒。');showToast('万兽归年已打断 · 年兽瘫痪 3 秒');} }else{f.x+=dx/d*step;f.y+=dy/d*step;}}
      else if(!f.dead){f.ringTimer-=dt;if(f.ringTimer<=0){f.ringTimer=1.25;for(let i=0;i<12;i++){const a=game.elapsed*.35+i*Math.PI/6;game.enemyBullets.push({x:f.x,y:f.y,vx:Math.cos(a)*(132+(b.newYearDifficulty||1)*12),vy:Math.sin(a)*(132+(b.newYearDifficulty||1)*12),radius:4,life:4.8,damage:6,color:'#ffcf78'});}}}
    }
    b.nianFireworks=(b.nianFireworks||[]).filter(f=>!f.arrived);
    for(const c of (b.nianFirecrackers||[]))if(!c.dead){c.life-=dt;if(c.life<=0)c.dead=true;}
    b.nianFirecrackers=(b.nianFirecrackers||[]).filter(c=>!c.dead);
  }
  if(b?.type==='refraction-nian'&&game.enemyBullets.length>150)game.enemyBullets.splice(0,game.enemyBullets.length-150);
  if(game.hazards.length>150)game.hazards.splice(0,game.hazards.length-150);
  if(game.newYearShots.length>90)game.newYearShots.splice(0,game.newYearShots.length-90);
  updateHUD();
}
function destroyNianTarget(target){
  if(target.kind==='firework'){target.dead=true;target.returning=true;emitParticles(target.x,target.y,'#ffe2a0',18,160);}
  else{target.dead=true;const p=game.player,b=game.boss,r=105;game.hazards.push({type:'nian-slam',x:target.x,y:target.y,radius:r,life:.42,maxLife:.42});emitParticles(target.x,target.y,'#ffb84d',24,190);/* firecracker blast is harmless to the player */for(const m of (game.minions||[]))if(!m.dead&&distance(m,target)<r+(m.radius||0))damageMinion(m,300);if(b&&distance(b,target)<r+b.radius){damageBoss(300,target.x,target.y);b.hitFlash=.15;if((b.nianSkillState||'idle')!=='idle'&&b.nianSkillState!=='ultimate-charge'&&b.nianSkillState!=='interrupted'&&(b.nianUltActive||0)<=0&&(b.nianStun||0)<=0){b.nianSkillState='idle';b.nianSkillTimer=1.0;b.nianStun=.45;b.nianPounce=null;b.nianJump=null;b.nianChargeDash=null;b.nianFireWarnings=[];b.nianActiveSkillTimer=0;b.nianBreathLeft=0;b.nianClawTimer=0;b.nianClawSecond=false;addLog('爆竹爆炸命中年兽：当前普通技能被立即打断。');showToast('爆竹命中 · 年兽技能中断');}}}
}
function updateNianBoss(dt){
  const b=game.boss,p=game.player;if(!b||!p)return;
  if(b.nianJump){b.nianJump.t=Math.max(0,(b.nianJump.t||0)-dt);if(b.nianJump.t<=0)b.nianJump=null;}
  b.nianStun=Math.max(0,(b.nianStun||0)-dt);b.nianUltActive=Math.max(0,(b.nianUltActive||0)-dt);if(b.nianUltActive<=0&&b.nianSkillState==='ultimate')b.nianSkillState='idle';b.nianTimer=(b.nianTimer??1.3)-dt;b.nianSkillTimer=(b.nianSkillTimer||0)-dt;b.nianActiveSkillTimer=Math.max(0,(b.nianActiveSkillTimer||0)-dt);b.nianMove=(b.nianMove||0)+dt;if(b.nianActiveSkillTimer<=0&&b.nianSkillState!=='ultimate-charge'&&b.nianSkillState!=='interrupted'&&(b.nianUltActive||0)<=0&&!b.nianPounce&&!b.nianChargeDash&&!(b.nianFireWarnings||[]).length&&(b.nianClawTimer||0)<=0)b.nianSkillState='idle';
  const diff=b.newYearDifficulty||1,phase=b.hp>b.maxHp*.7?1:b.hp>b.maxHp*.3?2:3,scale=[0,1,1.18,1.38][diff]*(1+(phase-1)*.08);
  if(b.nianSkillState==='ultimate-charge'){if(b.nianSkillTimer<=0&&!b.nianUltimateInterrupted){b.nianSkillState='ultimate';b.nianUltActive=5.5;addLog('年兽释放万兽归年：密集弹幕与径向吼叫开始！');}return;}
  if(!b.nianChargeDash){b.x+=(clamp(p.x,90,nyWorldW()-90)-b.x)*dt*.34;b.y+=(Math.max(90,Math.min(nyWorldH()*.42,p.y*.42))-b.y)*dt*.24;}
  if(b.nianChargeDash){const z=b.nianChargeDash;z.t-=dt;if(z.stage==='warn'&&z.t<=0){z.stage='dash';z.t=.22;z.sx=b.x;z.sy=b.y;}else if(z.stage==='dash'){const k=clamp(1-z.t/.22,0,1);b.x=z.sx+(z.x-z.sx)*k;b.y=z.sy+(z.y-z.sy)*k;if(z.t<=0){if(distance(p,z)<82+p.radius)damagePlayer(22+diff*2,b);for(let i=0;i<16;i++){const a=i*Math.PI*2/16;game.enemyBullets.push({x:b.x,y:b.y,vx:Math.cos(a)*185,vy:Math.sin(a)*185,radius:5,life:4,damage:8,color:'#ff7458'});}b.nianChargeDash=null;b.nianSkillState='idle';game.hazards.push({type:'nian-slam',x:b.x,y:b.y,radius:82,life:.42,maxLife:.42});}}}
  b.nianBreathTimer=(b.nianBreathTimer||0)-dt;if(b.nianSkillState==='breath'&&(b.nianBreathLeft||0)>0&&b.nianBreathTimer<=0){const aa=Math.atan2(p.y-b.y,p.x-b.x);for(let j=-2;j<=2;j++){const a=aa+j*.18;game.enemyBullets.push({x:b.x,y:b.y,vx:Math.cos(a)*215,vy:Math.sin(a)*215,radius:5.5,life:3.8,damage:8+diff,color:'#ff9a53'});}b.nianBreathLeft--;b.nianBreathTimer=.22;if(!b.nianBreathLeft)b.nianSkillState='idle';}
  b.nianClawTimer=(b.nianClawTimer||0)-dt;if(b.nianClawTimer>0&&b.nianClawTimer<.45&&b.nianClawSecond){b.nianClawSecond=false;const aa=Math.atan2(p.y-b.y,p.x-b.x);for(let i=-6;i<=6;i++){const a=aa+i*.14;game.enemyBullets.push({x:b.x,y:b.y,vx:Math.cos(a)*235,vy:Math.sin(a)*235,radius:5,life:3.7,damage:8+diff,color:'#ffb45f'});}}if(b.nianClawTimer<=0)b.nianClawSecond=true;
  if(b.nianPounce){const z=b.nianPounce;z.t-=dt;if(z.stage==='warn'&&z.t<=0){z.stage='jump';z.t=.52;z.sx=b.x;z.sy=b.y;b.nianJump={x:z.x,y:z.y,t:.52,stage:'up'};}else if(z.stage==='jump'){const progress=clamp(1-z.t/.52,0,1);b.x=z.sx+(z.x-z.sx)*progress;b.y=z.sy+(z.y-z.sy)*progress;if(z.t<=0){b.x=z.x;b.y=z.y;if(distance(p,z)<112+p.radius)damagePlayer(24+diff*2,b);for(let i=0;i<20;i++){const a=i*Math.PI*2/20;game.enemyBullets.push({x:z.x,y:z.y,vx:Math.cos(a)*205,vy:Math.sin(a)*205,radius:5,life:4.5,damage:8,color:'#ff795d'});}game.hazards.push({type:'nian-slam',x:z.x,y:z.y,radius:112,life:.5,maxLife:.5});b.nianPounce=null;b.nianSkillState='idle';}}}
  for(const z of (b.nianFireWarnings||[])){z.t-=dt;if(z.t<=0&&!z.done){z.done=true;if(distance(p,z)<z.radius+p.radius)damagePlayer(17,b);for(let i=0;i<10;i++){const a=i*Math.PI*2/10;game.enemyBullets.push({x:z.x,y:z.y,vx:Math.cos(a)*150,vy:Math.sin(a)*150,radius:4.5,life:4,damage:7,color:'#ffad56'});}game.hazards.push({type:'nian-slam',x:z.x,y:z.y,radius:z.radius,life:.42,maxLife:.42});}}b.nianFireWarnings=(b.nianFireWarnings||[]).filter(z=>!z.done);if(!b.nianFireWarnings.length&&b.nianSkillState==='firefall')b.nianSkillState='idle';
  if(b.nianStun>0)return;
  if(!b.nianUltimateUsed&&b.hp<=b.maxHp*.3){b.nianUltimateUsed=true;b.nianSkillState='ultimate-charge';b.nianSkillTimer=2.8-(diff-1)*.35;b.nianUltChargeDuration=b.nianSkillTimer;b.nianFireworkHits=0;b.nianFireworks=[];const fwW=Math.max(240,nyWorldW()),fwH=Math.max(240,nyWorldH());for(let i=0;i<4;i++){const fx=clamp(rand(80,fwW-80),40,fwW-40),fy=clamp(rand(90,fwH-120),50,fwH-50);b.nianFireworks.push({kind:'firework',x:fx,y:fy,hp:150,maxHp:150,radius:12,ringTimer:.25+i*.12,dead:false,returning:false,arrived:false});}addLog('年兽开始蓄力「万兽归年」：击毁烟花，让至少三枚命中年兽！');showToast('警告：万兽归年蓄力中');}
  if((b.nianUltActive||0)>0){b.nianUltFire=(b.nianUltFire||0)-dt;if(b.nianUltFire<=0){b.nianUltFire=.72;const base=Math.atan2(p.y-b.y,p.x-b.x);for(let i=0;i<12;i++){const a=i*Math.PI*2/12+game.elapsed*.22;game.enemyBullets.push({x:b.x,y:b.y,vx:Math.cos(a)*178*scale,vy:Math.sin(a)*178*scale,radius:5,life:4.2,damage:7+diff*2,color:'#ff5b55'});}for(let i=-1;i<=1;i++){const a=base+i*.19;game.enemyBullets.push({x:b.x,y:b.y,vx:Math.cos(a)*245,vy:Math.sin(a)*245,radius:6,life:3.0,damage:9,color:'#ffd477'});}}if(game.enemyBullets.length>170)game.enemyBullets.splice(0,game.enemyBullets.length-170);return;}
  if(b.nianTimer<=0){b.nianTimer=Math.max(1.0,1.9-(diff-1)*.2-(phase-1)*.12);const a=Math.atan2(p.y-b.y,p.x-b.x);const count=9+diff*2+(phase-1)*2;for(let i=0;i<count;i++){const ang=a+(i-(count-1)/2)*(.105-(diff-1)*.008);game.enemyBullets.push({x:b.x,y:b.y,vx:Math.cos(ang)*(190+diff*20+(phase-1)*12),vy:Math.sin(ang)*(190+diff*20+(phase-1)*12),radius:5,life:4.5,damage:7+diff+(phase-1)*2,color:'#ff8060'});}}
  if(b.nianSkillTimer<=0){const pick=Math.floor(Math.random()*6);b.nianSkillTimer=Math.max(1.55,3.35-(diff-1)*.45-(phase-1)*.3);if(pick===0){const x=p.x,y=p.y;b.nianPounce={x,y,t:1.35-(diff-1)*.18,max:1.35-(diff-1)*.18,stage:'warn'};b.nianSkillState='pounce';}
    else if(pick===1){b.nianSkillState='breath';b.nianActiveSkillTimer=1.9;b.nianBreathLeft=7;b.nianBreathTimer=0;}
    else if(pick===2){b.nianSkillState='firefall';b.nianFireWarnings=[];for(let i=0;i<4;i++){const x=rand(70,nyWorldW()-70),y=rand(90,nyWorldH()-70);b.nianFireWarnings.push({x,y,radius:78,t:1.0-(diff-1)*.12,done:false});}}
    else if(pick===3){b.nianSkillState='fan';b.nianActiveSkillTimer=.8;const base=Math.atan2(p.y-b.y,p.x-b.x);for(let i=-5;i<=5;i++){const a=base+i*.13;game.enemyBullets.push({x:b.x,y:b.y,vx:Math.cos(a)*175,vy:Math.sin(a)*175,radius:6,life:4.4,damage:8,color:'#ffcb6b'});}}
    else if(pick===4){b.nianSkillState='charge';b.nianChargeDash={x:p.x,y:p.y,t:1.0-(diff-1)*.14,stage:'warn'};}
    else{b.nianSkillState='claw';b.nianActiveSkillTimer=.8;b.nianClawTimer=.75;b.nianClawSecond=true;const aa=Math.atan2(p.y-b.y,p.x-b.x);for(let i=-6;i<=6;i++){const a=aa+i*.14;game.enemyBullets.push({x:b.x,y:b.y,vx:Math.cos(a)*235,vy:Math.sin(a)*235,radius:5,life:3.7,damage:8+diff,color:'#ffb45f'});}}
  }
  b.nianFirecrackerTimer=(b.nianFirecrackerTimer??4)-dt;if(b.nianFirecrackerTimer<=0){b.nianFirecrackerTimer=rand(5-(diff-1)*.45,8-(diff-1)*.45);(b.nianFirecrackers||=[]).push({kind:'firecracker',x:rand(50,nyWorldW()-50),y:rand(80,nyWorldH()-60),hp:10,maxHp:10,radius:9,life:14,dead:false});}
}
const _nyUpdateRefractionBoss=updateRefractionBoss;
updateRefractionBoss=function(dt){if(game.boss?.type==='refraction-nian'){updateNianBoss(dt);return;}_nyUpdateRefractionBoss(dt);};
const _nyDamageBoss=damageBoss;
damageBoss=function(d,x,y,o){const before=game.boss?.hp||0;const result=_nyDamageBoss(d,x,y,o);const after=game.boss?.hp||0;if(game.character==='nian'&&after<before)game.nianCharge=Math.min(100,(game.nianCharge||0)+1);return result;};
const _nyDamageMinion=damageMinion;
damageMinion=function(m,d){const before=m?.hp||0;const result=_nyDamageMinion(m,d);if(game.character==='nian'&&m&&m.hp<before)game.nianCharge=Math.min(100,(game.nianCharge||0)+1);return result;};
const _nyUpdate=update;
update=function(dt){_nyUpdate(dt);updateNewYearRuntime(dt);};
// Draw only Nian's combat telegraphs here. The actual beast model is owned by renderer.js
// so the old duplicate cartoon overlay can never cover the rebuilt boss silhouette.
const _nyDrawTelegraphs=()=>{const b=game.boss;if(!b||b.type!=='refraction-nian')return;
  for(const z of (b.nianFireWarnings||[])){ctx.save();ctx.translate(nyScreenX(z.x),nyScreenY(z.y));ctx.globalAlpha=.55+.35*Math.sin(game.elapsed*14);ctx.strokeStyle='#ff4c55';ctx.fillStyle='rgba(255,55,65,.12)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,z.radius,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#ffe0a0';ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.fillText('年火',0,4);ctx.restore();}
  if(b.nianChargeDash?.stage==='warn'){const z=b.nianChargeDash;ctx.save();ctx.strokeStyle='#ff4c55';ctx.shadowColor='#ff394b';ctx.shadowBlur=14;ctx.globalAlpha=.65+.3*Math.sin(game.elapsed*15);ctx.lineWidth=5;ctx.setLineDash([10,8]);ctx.beginPath();ctx.moveTo(nyScreenX(b.x),nyScreenY(b.y));ctx.lineTo(nyScreenX(z.x),nyScreenY(z.y));ctx.stroke();ctx.setLineDash([]);ctx.restore();}
  if(b.nianPounce?.stage==='warn'){const z=b.nianPounce;ctx.save();ctx.translate(nyScreenX(z.x),nyScreenY(z.y));ctx.globalAlpha=.65+.3*Math.sin(game.elapsed*18);ctx.strokeStyle='#ff394b';ctx.fillStyle='rgba(255,30,45,.12)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,112,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='rgba(255,45,55,.25)';ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,108,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-z.t/Math.max(.01,z.max)));ctx.closePath();ctx.fill();ctx.fillStyle='#fff0c2';ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.fillText('猛扑锁定',0,4);ctx.restore();}
  for(const f of b.nianFireworks||[]){ctx.save();ctx.translate(nyScreenX(f.x),nyScreenY(f.y));ctx.shadowColor='#ffd477';ctx.shadowBlur=18;ctx.fillStyle='#ffb84d';ctx.strokeStyle='#fff0c2';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,10,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle='#ffdd8a';ctx.beginPath();ctx.arc(0,0,15+Math.sin(game.elapsed*8)*2,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#fff';ctx.font='9px sans-serif';ctx.textAlign='center';ctx.fillText(`${Math.ceil(f.hp)}`,0,-19);ctx.restore();}
  // 万兽归年蓄力：醒目的环形能量、向上火焰柱与实时倒计时。
  if(b.nianSkillState==='ultimate-charge'){const x=nyScreenX(b.x),y=nyScreenY(b.y),duration=Math.max(.01,b.nianUltChargeDuration||2.8),left=Math.max(0,b.nianSkillTimer||0),progress=1-left/duration,pulse=.5+.5*Math.sin(game.elapsed*13);ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.5+.35*pulse;ctx.strokeStyle='#ff5a38';ctx.shadowColor='#ff3d28';ctx.shadowBlur=30;ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,82+progress*48+Math.sin(game.elapsed*9)*7,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#ffe3a0';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,104+progress*42,-Math.PI/2,-Math.PI/2+Math.PI*2*progress);ctx.stroke();for(let i=0;i<8;i++){const a=game.elapsed*1.8+i*Math.PI/4,r=58+Math.sin(game.elapsed*7+i)*9;ctx.fillStyle=i%2?'#ff7545':'#fff0b7';ctx.globalAlpha=.55+.4*pulse;ctx.beginPath();ctx.arc(Math.cos(a)*r,Math.sin(a)*r,3+2*pulse,0,Math.PI*2);ctx.fill();}ctx.restore();ctx.save();ctx.setTransform(game.dpr,0,0,game.dpr,0,0);ctx.textAlign='center';ctx.shadowColor='#ff382d';ctx.shadowBlur=20;ctx.fillStyle='#fff0c2';ctx.font='900 25px sans-serif';ctx.fillText(`万兽归年  ${left.toFixed(1)}s`,x,Math.max(42,y-112));ctx.font='bold 12px sans-serif';ctx.fillStyle='#ffb66e';ctx.fillText('击毁烟花 · 至少三枚命中年兽可打断',x,Math.max(60,y-88));ctx.restore();}
  // 吼叫释放：以年兽为中心扩张的赤金冲击环与径向声浪。
  if((b.nianUltActive||0)>0){const x=nyScreenX(b.x),y=nyScreenY(b.y),phase=(game.elapsed*1.45)%1;ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='lighter';for(let k=0;k<3;k++){const q=(phase+k/3)%1,r=28+q*235;ctx.globalAlpha=(1-q)*.62;ctx.strokeStyle=k%2?'#ff6746':'#ffe0a0';ctx.shadowColor='#ff432e';ctx.shadowBlur=22;ctx.lineWidth=7*(1-q)+1;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();}ctx.globalAlpha=.48;ctx.strokeStyle='#ff9b55';ctx.lineWidth=3;ctx.shadowBlur=15;for(let i=0;i<18;i++){const a=i*Math.PI/9+game.elapsed*.12;const inner=65+Math.sin(game.elapsed*8+i)*8,outer=135+Math.sin(game.elapsed*8+i)*13;ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);ctx.lineTo(Math.cos(a)*outer,Math.sin(a)*outer);ctx.stroke();}ctx.restore();ctx.save();ctx.setTransform(game.dpr,0,0,game.dpr,0,0);ctx.textAlign='center';ctx.font='900 19px sans-serif';ctx.fillStyle='#fff0c2';ctx.shadowColor='#ff3c2e';ctx.shadowBlur=22;ctx.fillText('万兽归年 · 吼叫',game.width/2,game.height*.19);ctx.restore();}
  for(const c of b.nianFirecrackers||[]){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(-.35);ctx.fillStyle='#c72d35';ctx.strokeStyle='#ffd477';ctx.lineWidth=1.5;ctx.fillRect(-4,-9,8,18);ctx.strokeRect(-4,-9,8,18);ctx.strokeStyle='#fff0c2';ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(5,-16);ctx.stroke();ctx.restore();}
};
const _nyRender=render;
render=function(){_nyRender();_nyDrawTelegraphs();for(const s of game.newYearShots||[]){ctx.save();const dx=Math.cos(s.heading??0),dy=Math.sin(s.heading??0);ctx.translate(nyScreenX(s.x),nyScreenY(s.y));ctx.rotate(Math.atan2(dy,dx));ctx.globalCompositeOperation='lighter';if(s.kind==='nian-rocket'){ctx.shadowColor='#ff8a3d';ctx.shadowBlur=17;ctx.fillStyle='#b52d37';ctx.strokeStyle='#ffe4a0';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(2,-4);ctx.lineTo(-7,-3);ctx.lineTo(-5,0);ctx.lineTo(-7,3);ctx.lineTo(2,4);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#fff0c2';ctx.beginPath();ctx.arc(1,0,1.7,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ff9c48';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-6,0);ctx.lineTo(-13,Math.sin(game.elapsed*28+s.x)*2);ctx.stroke();}else{ctx.shadowColor='#ff5b55';ctx.shadowBlur=16;ctx.fillStyle='#c92e3a';ctx.strokeStyle='#ffe0a0';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(1,-5);ctx.lineTo(-7,-4);ctx.lineTo(-5,0);ctx.lineTo(-7,4);ctx.lineTo(1,5);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#fff0c2';ctx.beginPath();ctx.arc(1,0,1.8,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ff9b61';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-6,0);ctx.lineTo(-13,Math.sin(game.elapsed*32+s.x)*2.5);ctx.stroke();}ctx.restore();}for(const t of game.newYearTubes||[]){ctx.save();ctx.translate(nyScreenX(t.x),nyScreenY(t.y));ctx.shadowColor='#ffbd62';ctx.shadowBlur=17;ctx.fillStyle='#8c2931';ctx.strokeStyle='#ffe0a0';ctx.lineWidth=2;ctx.fillRect(-10,-15,20,30);ctx.strokeRect(-10,-15,20,30);ctx.fillStyle='#fff0c2';ctx.fillRect(-3,-20,6,5);ctx.fillStyle='#fff';ctx.font='9px sans-serif';ctx.textAlign='center';ctx.fillText(`${Math.ceil(t.hp)}`,0,-25);ctx.restore();}if(game.player&&(game.character==='nian'||game.character==='celebrant')){ctx.save();ctx.setTransform(game.dpr,0,0,game.dpr,0,0);const q=(game.nianQTimer||0)>0||(game.celebrantQTimer||0)>0,e=(game.celebrantETimer||0)>0;ctx.globalCompositeOperation='lighter';ctx.strokeStyle=game.character==='nian'?'#ffd477':'#ff785e';ctx.globalAlpha=q?.25:.12;ctx.lineWidth=2;ctx.beginPath();ctx.arc(nyScreenX(game.player.x),nyScreenY(game.player.y),game.player.radius+13+Math.sin(game.elapsed*9)*3,0,Math.PI*2);ctx.stroke();for(let i=0;i<(game.character==='nian'?4:3);i++){const a=game.elapsed*(q?2.4:1.4)+i*Math.PI*2/(game.character==='nian'?4:3),r=game.player.radius+17;ctx.fillStyle=game.character==='nian'?'#ffe2a0':'#ff8068';ctx.beginPath();ctx.arc(nyScreenX(game.player.x)+Math.cos(a)*r,nyScreenY(game.player.y)+Math.sin(a)*r,2.8,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=.9;ctx.fillStyle='#fff0c2';ctx.font='bold 11px sans-serif';ctx.textAlign='center';if(game.character==='nian'){ctx.fillText(q?`新春 ${game.nianQTimer.toFixed(1)}s`:(game.nianRActive?'引年':'贺岁 '+(game.nianCharge||0)),nyScreenX(game.player.x),nyScreenY(game.player.y)-28);}else if(q||e){ctx.fillText(`${q?'迎新 '+game.celebrantQTimer.toFixed(1)+'s':''}${q&&e?' / ':''}${e?'辞旧 '+game.celebrantETimer.toFixed(1)+'s':''}`,nyScreenX(game.player.x),nyScreenY(game.player.y)-28);}if(game.character==='nian'&&q){for(let i=0;i<5;i++){const x=game.width*(.12+i*.19),y=45+Math.sin(game.elapsed*2+i)*12;ctx.globalAlpha=.13;ctx.beginPath();ctx.arc(x,y,22+Math.sin(game.elapsed*5+i)*4,0,Math.PI*2);ctx.stroke();}}ctx.restore();}const b=game.boss;if(game.character==='nian'){ctx.save();ctx.setTransform(game.dpr,0,0,game.dpr,0,0);ctx.fillStyle='rgba(30,8,12,.75)';ctx.fillRect(12,game.height-86,170,64);ctx.strokeStyle='#ffbd62';ctx.strokeRect(12,game.height-86,170,64);ctx.fillStyle='#ffe0a0';ctx.font='bold 12px sans-serif';ctx.fillText(`贺岁 ${game.nianCharge||0}/100`,24,game.height-61);ctx.fillStyle='#43242a';ctx.fillRect(24,game.height-49,145,7);ctx.fillStyle='#ffbd62';ctx.fillRect(24,game.height-49,145*(game.nianCharge||0)/100,7);if(b?.type==='refraction-nian'&&((b.nianUltActive||0)>0||b.nianSkillState==='ultimate-charge')){ctx.fillStyle='#fff0c2';ctx.font='bold 14px sans-serif';ctx.textAlign='center';ctx.fillText(b.nianSkillState==='ultimate-charge'?'万兽归年 · 蓄力中':'万兽归年 · 吼叫',game.width/2,game.height-104);}ctx.restore();}};
