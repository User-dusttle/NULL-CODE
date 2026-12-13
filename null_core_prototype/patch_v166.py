from pathlib import Path
p=Path('/mnt/data/nc166/js/bosses.js')
s=p.read_text()
s=s.replace('game.hazards.push({type:"refraction-airstrike",x:tx,y:ty,radius:72,life:.9,maxLife:.9,damage:13});b.beaconAirstrikeTimer=.95;', 'game.hazards.push({type:"mechanist-boss-airstrike",x:tx,y:ty,radius:72,life:1.0,maxLife:1.0,damage:13});b.beaconAirstrikeTimer=.95;')
# Add stateful body effects through renderer only; attack cadence and damage unchanged.
p.write_text(s)

p=Path('/mnt/data/nc166/js/combat.js')
s=p.read_text()
needle='    if(hazard.type==="refraction-airstrike"){hazard.life-=dt;if(!hazard.fired&&hazard.life<=0){hazard.fired=true;if(Math.hypot(p.x-hazard.x,p.y-hazard.y)<hazard.radius+p.radius)damagePlayer(hazard.damage||19,game.boss);emitParticles(hazard.x,hazard.y,"#e2caff",38,230);game.hazards.push({type:"refraction-airstrike-impact",x:hazard.x,y:hazard.y,radius:hazard.radius,life:.42,maxLife:.42});}continue;}\n'
insert=needle+'    if(hazard.type==="mechanist-boss-airstrike"){hazard.life-=dt;if(!hazard.fired&&hazard.life<=0){hazard.fired=true;if(Math.hypot(p.x-hazard.x,p.y-hazard.y)<hazard.radius+p.radius)damagePlayer(hazard.damage||13,game.boss);emitParticles(hazard.x,hazard.y,"#ff9a63",34,205);game.hazards.push({type:"mechanist-boss-impact",x:hazard.x,y:hazard.y,radius:hazard.radius,life:.38,maxLife:.38});}continue;}\n'
if needle not in s: raise SystemExit('combat needle missing')
s=s.replace(needle,insert)
p.write_text(s)

p=Path('/mnt/data/nc166/js/renderer.js')
s=p.read_text()
old='''  if (b?.type === "refraction-mechanist") {
    for(const d of b.beaconDrones||[]){if(d.dead)continue;ctx.save();ctx.translate(d.x,d.y);ctx.rotate(d.angle);ctx.shadowBlur=15;ctx.shadowColor=b.beaconOverload?"#ff5c55":"#ffb56b";ctx.fillStyle=b.beaconOverload?"#ff725e":"#ffbd78";ctx.strokeStyle="#fff0d9";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(12,0);ctx.lineTo(0,13);ctx.lineTo(-12,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();const w=34;ctx.fillStyle="rgba(0,0,0,.75)";ctx.fillRect(d.x-w/2,d.y-22,w,4);ctx.fillStyle="#ffb56b";ctx.fillRect(d.x-w/2,d.y-22,w*clamp(d.hp/d.maxHp,0,1),4);if((d.shield||0)>0){ctx.strokeStyle="#8ceeff";ctx.lineWidth=2;ctx.beginPath();ctx.arc(d.x,d.y,18,0,Math.PI*2);ctx.stroke();}}
    return;
  }
'''
new='''  if (b?.type === "refraction-mechanist") {
    for(const d of b.beaconDrones||[]){if(d.dead)continue;ctx.save();ctx.translate(d.x,d.y);ctx.rotate(d.angle+game.elapsed*.35);const hot=!!b.beaconOverload;ctx.shadowBlur=hot?22:16;ctx.shadowColor=hot?"#ff654e":"#ffad69";ctx.fillStyle=hot?"#6d2630":"#263b4b";ctx.strokeStyle=hot?"#ffb09a":"#ffd2a0";ctx.lineWidth=1.8;
      // 独立的双翼拦截无人机：装甲机身、侧翼推进器和前置炮口。
      ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(8,-8);ctx.lineTo(18,-5);ctx.lineTo(13,1);ctx.lineTo(17,10);ctx.lineTo(5,8);ctx.lineTo(0,15);ctx.lineTo(-5,8);ctx.lineTo(-17,10);ctx.lineTo(-13,1);ctx.lineTo(-18,-5);ctx.lineTo(-8,-8);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle=hot?"#fff0d5":"#a9f3ff";ctx.shadowBlur=12;ctx.beginPath();ctx.arc(0,-2,4.2,0,Math.PI*2);ctx.fill();ctx.fillStyle="#ffb46e";ctx.fillRect(-2,-19,4,6);
      ctx.strokeStyle=hot?"#ff654e":"#70dfff";ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-13,3);ctx.lineTo(-21,8);ctx.moveTo(13,3);ctx.lineTo(21,8);ctx.stroke();ctx.restore();
      const w=36;ctx.fillStyle="rgba(0,0,0,.78)";ctx.fillRect(d.x-w/2,d.y-25,w,4);ctx.fillStyle="#ffb56b";ctx.fillRect(d.x-w/2,d.y-25,w*clamp(d.hp/d.maxHp,0,1),4);if((d.shield||0)>0){ctx.strokeStyle="#8ceeff";ctx.lineWidth=2;ctx.beginPath();ctx.arc(d.x,d.y,23,0,Math.PI*2);ctx.stroke();}}
    return;
  }
'''
if old not in s: raise SystemExit('drone renderer block missing')
s=s.replace(old,new)
old='''    else if(b.type==="refraction-mechanist"){ctx.beginPath();ctx.roundRect(-31,-28,62,56,9);ctx.fill();ctx.stroke();ctx.fillStyle="#fff0d9";ctx.fillRect(-7,-17,14,34);ctx.strokeRect(-7,-17,14,34);ctx.beginPath();ctx.arc(0,0,11,0,Math.PI*2);ctx.stroke();if(b.beaconOverload){ctx.strokeStyle="#ff514e";ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,48+Math.sin(game.elapsed*12)*4,0,Math.PI*2);ctx.stroke();}}
'''
new='''    else if(b.type==="refraction-mechanist"){
      const purge=(b.beaconProtocolTimer||0)>0, dawn=(b.beaconRTimer||0)>0, overload=!!b.beaconOverload, pulse=1+Math.sin(game.elapsed*(overload?15:purge?12:dawn?8:4))*.045;
      ctx.scale(pulse,pulse);
      // 重型折射机甲：分层胸甲、肩部炮舱、双臂关节、腿部推进器与悬浮核心。
      ctx.fillStyle="#182b3b";ctx.strokeStyle="#ffe0bc";ctx.lineWidth=2.4;
      ctx.beginPath();ctx.moveTo(-24,-47);ctx.lineTo(-43,-39);ctx.lineTo(-50,-15);ctx.lineTo(-39,-5);ctx.lineTo(-35,28);ctx.lineTo(-22,43);ctx.lineTo(-11,38);ctx.lineTo(0,47);ctx.lineTo(11,38);ctx.lineTo(22,43);ctx.lineTo(35,28);ctx.lineTo(39,-5);ctx.lineTo(50,-15);ctx.lineTo(43,-39);ctx.lineTo(24,-47);ctx.lineTo(0,-55);ctx.closePath();ctx.fill();ctx.stroke();
      // 肩甲炮舱
      for(const side of [-1,1]){ctx.save();ctx.translate(side*38,-25);ctx.rotate(side*-.12);ctx.fillStyle=overload?"#572632":"#304b5b";ctx.strokeStyle=overload?"#ff8d79":"#9eddf0";ctx.beginPath();ctx.roundRect(-13,-18,26,37,5);ctx.fill();ctx.stroke();ctx.fillStyle=overload?"#ff654e":"#ffb56b";ctx.fillRect(-4,-23,8,9);ctx.fillStyle="#101a25";ctx.fillRect(-5,-5,10,16);ctx.strokeStyle="#ffe2c2";ctx.lineWidth=1.4;ctx.strokeRect(-5,-5,10,16);ctx.restore();}
      // 胸部层叠装甲与中枢
      ctx.fillStyle="#34566a";ctx.strokeStyle="#b6e7f4";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-25,-21);ctx.lineTo(-13,-35);ctx.lineTo(0,-28);ctx.lineTo(13,-35);ctx.lineTo(25,-21);ctx.lineTo(19,18);ctx.lineTo(0,32);ctx.lineTo(-19,18);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle=overload?"#ff4e42":purge?"#ffb36b":dawn?"#fff0c8":"#ffcc86";ctx.shadowBlur=overload?34:purge?30:dawn?28:18;ctx.shadowColor=ctx.fillStyle;ctx.beginPath();ctx.arc(0,0,13+Math.sin(game.elapsed*10)*1.5,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle="#fff2d9";ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,19,game.elapsed*1.7,game.elapsed*1.7+Math.PI*1.45);ctx.stroke();
      // 腹部能量导轨、腿部喷口和背部天线
      ctx.strokeStyle="#8de5f5";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-12,18);ctx.lineTo(-8,34);ctx.lineTo(0,39);ctx.lineTo(8,34);ctx.lineTo(12,18);ctx.stroke();
      for(const side of [-1,1]){ctx.fillStyle=overload?"#ff765e":"#65dfff";ctx.fillRect(side*18-4,37,8,13);ctx.fillStyle="#fff0d9";ctx.fillRect(side*18-2,42,4,6);}
      ctx.strokeStyle="#ffd09d";ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(-9,-48);ctx.lineTo(-15,-63);ctx.moveTo(9,-48);ctx.lineTo(15,-63);ctx.stroke();ctx.fillStyle="#fff1d7";ctx.beginPath();ctx.arc(-15,-64,3,0,Math.PI*2);ctx.arc(15,-64,3,0,Math.PI*2);ctx.fill();
      if(overload||purge||dawn){const color=overload?"#ff554b":purge?"#ffb36b":"#f8dfaa";ctx.globalCompositeOperation="lighter";ctx.strokeStyle=color;ctx.shadowColor=color;ctx.shadowBlur=overload?35:28;ctx.lineWidth=overload?4:2.6;for(let i=0;i<3;i++){const r=62+i*9;ctx.globalAlpha=(overload?.48:.34)+Math.sin(game.elapsed*(overload?13:purge?10:6)+i)*.12;ctx.beginPath();ctx.ellipse(0,0,r,r*.62,game.elapsed*(i%2?-.8:.8)+i*.8,0,Math.PI*1.55);ctx.stroke();}ctx.globalAlpha=.75;for(let i=0;i<8;i++){const a=i*Math.PI/4+game.elapsed*(purge?1.8:dawn?-.8:2.4);ctx.beginPath();ctx.moveTo(Math.cos(a)*54,Math.sin(a)*54);ctx.lineTo(Math.cos(a)*76,Math.sin(a)*76);ctx.stroke();}ctx.globalCompositeOperation="source-over";}
      if(overload){ctx.strokeStyle="#ff514e";ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,86+Math.sin(game.elapsed*12)*5,0,Math.PI*2);ctx.stroke();}
    }
'''
if old not in s: raise SystemExit('boss model block missing')
s=s.replace(old,new)
# Add state-specific mechanical visual effects around boss after body draw (before shield block).
needle='''    if(b.type==="refraction-mechanist"&&(b.beaconShield||0)>0){ctx.save();ctx.strokeStyle="#8ceeff";ctx.lineWidth=3;ctx.globalAlpha=.65+.25*Math.sin(game.elapsed*12);ctx.beginPath();ctx.arc(b.x,b.y,48,0,Math.PI*2);ctx.stroke();ctx.restore();}
'''
repl='''    if(b.type==="refraction-mechanist"){
      const purge=(b.beaconProtocolTimer||0)>0,dawn=(b.beaconRTimer||0)>0;
      if(purge||dawn){ctx.save();ctx.translate(b.x,b.y);ctx.globalCompositeOperation="lighter";const color=purge?"#ffb36b":"#f4dfb3";ctx.strokeStyle=color;ctx.shadowColor=color;ctx.shadowBlur=24;ctx.lineWidth=2.2;ctx.globalAlpha=.55+.2*Math.sin(game.elapsed*12);for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(0,0,43+i*12,28+i*8,game.elapsed*(i%2?-.9:.9)+i,0,Math.PI*1.7);ctx.stroke();}for(let i=0;i<10;i++){const a=i*Math.PI/5-game.elapsed*(purge?2:1);ctx.beginPath();ctx.moveTo(Math.cos(a)*38,Math.sin(a)*28);ctx.lineTo(Math.cos(a)*66,Math.sin(a)*52);ctx.stroke();}ctx.restore();}
      if(dawn){ctx.save();ctx.strokeStyle="#f6dfad";ctx.shadowColor="#ffb36b";ctx.shadowBlur=18;ctx.globalAlpha=.45;ctx.setLineDash([5,7]);ctx.lineWidth=1.5;for(const d of b.beaconDrones||[]){if(d.dead)continue;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(d.x,d.y);ctx.lineTo(d.x,45);ctx.stroke();}ctx.setLineDash([]);ctx.restore();}
    }
    if(b.type==="refraction-mechanist"&&(b.beaconShield||0)>0){ctx.save();ctx.strokeStyle="#8ceeff";ctx.lineWidth=3;ctx.globalAlpha=.65+.25*Math.sin(game.elapsed*12);ctx.beginPath();ctx.arc(b.x,b.y,48,0,Math.PI*2);ctx.stroke();ctx.restore();}
'''
if needle not in s: raise SystemExit('boss aura insert missing')
s=s.replace(needle,repl)
# Unique orange industrial warning, not purple meteor/refraction warning.
needle='''    if(hazard.type==="refraction-airstrike"||hazard.type==="refraction-airstrike-impact"){
'''
insert='''    if(hazard.type==="mechanist-boss-airstrike"||hazard.type==="mechanist-boss-impact"){
      const impact=hazard.type==="mechanist-boss-impact", progress=impact?1-clamp(hazard.life/Math.max(.001,hazard.maxLife),0,1):1-clamp(hazard.life/Math.max(.001,hazard.maxLife),0,1),pulse=.5+.5*Math.sin(game.elapsed*22);
      ctx.save();ctx.translate(hazard.x,hazard.y);ctx.globalCompositeOperation="lighter";
      if(!impact){ctx.globalAlpha=.62+.3*pulse;ctx.strokeStyle="#ff9d62";ctx.shadowColor="#ff6b45";ctx.shadowBlur=18;ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(0,0,hazard.radius,0,Math.PI*2);ctx.stroke();ctx.strokeStyle="#ffe0b4";ctx.lineWidth=1.5;ctx.setLineDash([3,6]);ctx.beginPath();ctx.arc(0,0,hazard.radius*(.72+.08*pulse),game.elapsed*1.6,game.elapsed*1.6+Math.PI*1.8);ctx.stroke();ctx.setLineDash([]);
        for(let i=0;i<12;i++){const a=i*Math.PI/6+game.elapsed*.25;ctx.beginPath();ctx.moveTo(Math.cos(a)*hazard.radius*.78,Math.sin(a)*hazard.radius*.78);ctx.lineTo(Math.cos(a)*hazard.radius*.98,Math.sin(a)*hazard.radius*.98);ctx.stroke();}
        ctx.strokeStyle="#ff684b";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-hazard.radius*1.55);ctx.lineTo(0,-hazard.radius*.25);ctx.stroke();ctx.fillStyle="#fff0d3";ctx.beginPath();ctx.arc(0,0,4+2*pulse,0,Math.PI*2);ctx.fill();ctx.globalCompositeOperation="source-over";ctx.globalAlpha=.95;ctx.font="bold 11px sans-serif";ctx.textAlign="center";ctx.fillStyle="#ffd4a8";ctx.fillText("轨道打击锁定",0,-hazard.radius-12);
      }else{ctx.globalAlpha=1-progress;ctx.strokeStyle="#ff8a59";ctx.shadowColor="#ff5b3e";ctx.shadowBlur=28;ctx.lineWidth=3;for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(0,0,hazard.radius*(.22+progress*(.55+i*.2)),0,Math.PI*2);ctx.stroke();}ctx.fillStyle="rgba(255,105,62,.25)";ctx.beginPath();ctx.arc(0,0,hazard.radius*(.3+progress*.65),0,Math.PI*2);ctx.fill();}
      ctx.restore();continue;
    }
'''+needle
if needle not in s: raise SystemExit('hazard render insert missing')
s=s.replace(needle,insert)
p.write_text(s)
