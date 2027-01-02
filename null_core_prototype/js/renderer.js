function drawBackground() {
  const w = game.width;
  const h = game.height;

  ctx.clearRect(0, 0, w, h);
  if (game.boss?.type === "zero") { drawZeroArenaBackground(w, h); return; }

  const gradient = ctx.createRadialGradient(
    w * 0.5,
    h * 0.36,
    20,
    w * 0.5,
    h * 0.45,
    Math.max(w, h) * 0.8
  );

  gradient.addColorStop(0, "#101a32");
  gradient.addColorStop(1, "#070b16");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);

  ctx.save();

  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;

  const grid = 34;

  for (
    let x = (game.elapsed * 4) % grid;
    x < w;
    x += grid
  ) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  for (
    let y = (game.elapsed * 4) % grid;
    y < h;
    y += grid
  ) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(104,239,255,.10)";

  ctx.beginPath();
  ctx.ellipse(
    w * 0.5,
    h * 0.48,
    w * 0.36,
    h * 0.29,
    0,
    0,
    Math.PI * 2
  );
  ctx.stroke();

  ctx.restore();
}


function drawZeroArenaBackground(w, h) {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#050914"); bg.addColorStop(.58, "#101522"); bg.addColorStop(1, "#090d17");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  // Deep-space starfield and distant debris.
  for (let i=0;i<58;i++) {
    const x = ((i*173.7 + 31) % w), y = ((i*97.3 + 19) % (h*.72));
    ctx.globalAlpha = i%5===0 ? .72 : .38; ctx.fillStyle=i%9===0?"#ff9a7b":"#b8c9e2";
    ctx.fillRect(x,y,i%13===0?2:1,i%13===0?2:1);
  }
  ctx.globalAlpha=1;
  // A huge eclipsed planet anchors the horizon.
  const px=w*.78, py=h*.20, pr=Math.min(w,h)*.19;
  const pg=ctx.createRadialGradient(px-pr*.32,py-pr*.38,pr*.08,px,py,pr);
  pg.addColorStop(0,"#465267"); pg.addColorStop(.55,"#202b3d"); pg.addColorStop(1,"#080d18");
  ctx.fillStyle=pg; ctx.beginPath(); ctx.arc(px,py,pr,0,Math.PI*2); ctx.fill();
  ctx.save(); ctx.translate(px,py); ctx.rotate(-.22); ctx.strokeStyle="rgba(255,112,83,.28)"; ctx.lineWidth=3; ctx.beginPath(); ctx.ellipse(0,0,pr*1.48,pr*.32,0,0,Math.PI*2); ctx.stroke(); ctx.restore();
  // Broken orbital gantry silhouettes.
  ctx.save(); ctx.strokeStyle="rgba(116,143,174,.22)"; ctx.lineWidth=3;
  for(let i=0;i<5;i++){const x=w*(.08+i*.19), top=h*(.13+(i%2)*.07);ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x+18,h*.42);ctx.lineTo(x+62,h*.48);ctx.stroke();ctx.beginPath();ctx.moveTo(x+18,h*.42);ctx.lineTo(x-22,h*.55);ctx.stroke();}
  ctx.restore();
  // Arena floor: concentric containment rings and perspective grid.
  const cx=w*.5, cy=h*.59;
  ctx.save(); ctx.strokeStyle="rgba(255,105,79,.12)"; ctx.lineWidth=1;
  for(let i=0;i<5;i++){ctx.beginPath();ctx.ellipse(cx,cy,w*(.16+i*.105),h*(.055+i*.035),0,0,Math.PI*2);ctx.stroke();}
  ctx.strokeStyle="rgba(115,157,194,.10)";
  for(let i=-8;i<=8;i++){ctx.beginPath();ctx.moveTo(cx+i*w*.055,cy);ctx.lineTo(cx+i*w*.13,h);ctx.stroke();}
  for(let j=1;j<=7;j++){const y=cy+(h-cy)*(j/7)**1.65;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
  ctx.restore();
  const vignette=ctx.createRadialGradient(cx,h*.48,Math.min(w,h)*.18,cx,h*.48,Math.max(w,h)*.72);
  vignette.addColorStop(.45,"rgba(0,0,0,0)");vignette.addColorStop(1,"rgba(0,0,0,.58)");ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
}

// ============================================================
// 绘制玩家
// ============================================================

function drawPlayer() {
  if (game.character === "paradox") {
    if(game.paradoxAnchor){ctx.save();ctx.strokeStyle="#9d7cff";ctx.lineWidth=2;ctx.setLineDash([5,5]);ctx.beginPath();ctx.arc(game.paradoxAnchor.x,game.paradoxAnchor.y,18+Math.sin(game.elapsed*6)*3,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle="#d9caff";ctx.font="10px monospace";ctx.textAlign="center";ctx.fillText("ANCHOR",game.paradoxAnchor.x,game.paradoxAnchor.y-25);ctx.restore();}
  }
  const p = game.player;
  if (!p) return;
  const character = game.character || "prism";
  if(character==="fractal" && (game.fractalETimer||0)>0){ctx.save();ctx.translate(p.x,p.y);const pulse=1+Math.sin(game.elapsed*12)*.08;ctx.globalAlpha=.5+.18*Math.sin(game.elapsed*16);ctx.strokeStyle="#72e6c2";ctx.shadowBlur=18;ctx.shadowColor="#72e6c2";ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,(p.radius+12)*pulse,game.elapsed*2,game.elapsed*2+Math.PI*1.55);ctx.stroke();ctx.setLineDash([3,5]);ctx.beginPath();ctx.arc(0,0,p.radius+20,-game.elapsed*2.5,-game.elapsed*2.5+Math.PI*1.45);ctx.stroke();ctx.setLineDash([]);for(let i=0;i<3;i++){const a=game.elapsed*2.8+i*Math.PI*2/3;ctx.fillStyle="#c8fff0";ctx.beginPath();ctx.arc(Math.cos(a)*(p.radius+18),Math.sin(a)*(p.radius+18),2.8,0,Math.PI*2);ctx.fill();}ctx.restore();}
  // 分形 Q 专属本体特效：三重递归电环、脉冲核心与向外爬行的电弧。
  if(character==="fractal" && (game.fractalQTimer||0)>0){ctx.save();ctx.translate(p.x,p.y);const pulse=1+Math.sin(game.elapsed*18)*.09;ctx.globalCompositeOperation="lighter";ctx.shadowBlur=26;ctx.shadowColor="#7dffe0";for(let i=0;i<3;i++){const a=game.elapsed*(i%2? -1:1)*(2.1+i*.35)+i*Math.PI/3;ctx.save();ctx.rotate(a);ctx.globalAlpha=.62+.22*Math.sin(game.elapsed*20+i);ctx.strokeStyle=i===1?"#e4fff8":"#72e6c2";ctx.lineWidth=2.2;ctx.beginPath();ctx.ellipse(0,0,(p.radius+11+i*5)*pulse,p.radius+5+i*3,0,0,Math.PI*1.72);ctx.stroke();ctx.beginPath();ctx.moveTo(-p.radius*.35,-p.radius*.4);ctx.lineTo(-p.radius*.08,-p.radius*.12);ctx.lineTo(p.radius*.12,-p.radius*.28);ctx.lineTo(p.radius*.36,p.radius*.08);ctx.stroke();ctx.restore();}ctx.globalAlpha=.9;ctx.fillStyle="#dffff8";ctx.beginPath();ctx.arc(0,0,p.radius*.28*(1+.12*Math.sin(game.elapsed*24)),0,Math.PI*2);ctx.fill();ctx.strokeStyle="#baffed";ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(0,0,p.radius*.48,game.elapsed*8,game.elapsed*8+Math.PI*1.55);ctx.stroke();for(let i=0;i<6;i++){const a=game.elapsed*3+i*Math.PI/3;const r=p.radius+18+(i%2)*5;ctx.fillStyle="#eafff8";ctx.beginPath();ctx.arc(Math.cos(a)*r,Math.sin(a)*r,1.8+(i%2),0,Math.PI*2);ctx.fill();}ctx.restore();}
  if (character === "paradox" && game.paradoxE > 0) {
    ctx.save(); ctx.translate(p.x,p.y); const pulse=1+Math.sin(game.elapsed*14)*0.08;
    ctx.globalAlpha=0.6+Math.sin(game.elapsed*18)*0.2; ctx.strokeStyle="#d8c8ff"; ctx.shadowBlur=18; ctx.shadowColor="#9d7cff"; ctx.lineWidth=2.5;
    ctx.beginPath(); ctx.arc(0,0,(p.radius+14)*pulse,game.elapsed*2,game.elapsed*2+Math.PI*1.65); ctx.stroke();
    ctx.strokeStyle="#9d7cff"; ctx.lineWidth=1.5; ctx.setLineDash([3,5]); ctx.beginPath(); ctx.arc(0,0,p.radius+23,-game.elapsed*3,-game.elapsed*3+Math.PI*1.4); ctx.stroke(); ctx.setLineDash([]);
    for(let i=0;i<4;i++){const a=game.elapsed*3+i*Math.PI/2;const x=Math.cos(a)*(p.radius+17),y=Math.sin(a)*(p.radius+17);ctx.fillStyle="#eee6ff";ctx.beginPath();ctx.moveTo(x,y-5);ctx.lineTo(x+4,y);ctx.lineTo(x,y+5);ctx.lineTo(x-4,y);ctx.closePath();ctx.fill();}
    ctx.restore();
  }
  if (character === "paradox" && game.paradoxShards?.length) {
    for (const shard of game.paradoxShards) {
      ctx.save(); ctx.translate(shard.x,shard.y); ctx.rotate(game.elapsed*2.5+shard.angle); ctx.fillStyle="#a98aff"; ctx.strokeStyle="#f0e7ff"; ctx.shadowBlur=18; ctx.shadowColor="#9d7cff"; ctx.lineWidth=1.5;
      ctx.beginPath(); ctx.moveTo(0,-10); ctx.lineTo(6,-2); ctx.lineTo(3,9); ctx.lineTo(-4,6); ctx.lineTo(-7,-3); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.globalAlpha=.8;ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(2,2);ctx.lineTo(-2,5);ctx.closePath();ctx.stroke();ctx.restore();
    }
  }
  if (character === "mechanist") {
    const q=(game.mechQTimer||0)>0, rr=(game.mechRTimer||0)>0;
    // 机械师专属机甲建模：肩甲、胸甲、能源核心与背部推进器。
    ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.angle||0); const voidSkin = game.coopSkin === "mechanist";
    ctx.shadowBlur=q?30:22; ctx.shadowColor=rr?"#e8c5ff":(voidSkin?"#a96bff":"#63d8ff");
    ctx.fillStyle=voidSkin?"#160d2b":"#172a3b"; ctx.strokeStyle=voidSkin?"#d8b7ff":"#a9f1ff"; ctx.lineWidth=1.7;
    ctx.beginPath();ctx.moveTo(-p.radius*.72,-p.radius*.62);ctx.lineTo(-p.radius*1.05,-p.radius*.28);ctx.lineTo(-p.radius*.86,p.radius*.48);ctx.lineTo(-p.radius*.45,p.radius*.68);ctx.lineTo(-p.radius*.3,p.radius*.35);ctx.lineTo(p.radius*.3,p.radius*.35);ctx.lineTo(p.radius*.45,p.radius*.68);ctx.lineTo(p.radius*.86,p.radius*.48);ctx.lineTo(p.radius*1.05,-p.radius*.28);ctx.lineTo(p.radius*.72,-p.radius*.62);ctx.lineTo(0,-p.radius*.92);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle=voidSkin?"#38205d":"#24516a";ctx.beginPath();ctx.moveTo(-p.radius*.42,-p.radius*.25);ctx.lineTo(0,-p.radius*.55);ctx.lineTo(p.radius*.42,-p.radius*.25);ctx.lineTo(p.radius*.32,p.radius*.38);ctx.lineTo(-p.radius*.32,p.radius*.38);ctx.closePath();ctx.fill();
    ctx.fillStyle=rr?"#f3d5ff":q?"#f7eaff":(voidSkin?"#c18aff":"#63d8ff");ctx.shadowBlur=22;ctx.beginPath();ctx.arc(0,0,p.radius*.23,0,Math.PI*2);ctx.fill();
    for(const side of [-1,1]){ctx.fillStyle=voidSkin?"#b987ff":"#6ee4ff";ctx.fillRect(side*p.radius*.65-2,-p.radius*.82,4,p.radius*.32);} ctx.restore();
    if(rr){ctx.save();ctx.strokeStyle="#ff9a7d";ctx.globalAlpha=.22;ctx.setLineDash([3,8]);ctx.lineWidth=1.5;for(const d of (game.mechDrones||[])){ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(d.x,d.y);ctx.stroke();}ctx.setLineDash([]);ctx.restore();}
    const mechSkin = game.coopSkin === "mechanist";
    for (const d of (game.mechDrones || [])) { ctx.save(); ctx.translate(d.x,d.y); ctx.rotate(game.elapsed*(mechSkin?1.15:2.5)); ctx.shadowBlur=rr?28:q?24:(mechSkin?30:16); ctx.shadowColor=rr?"#ff795f":q?"#b7f6ff":(mechSkin?"#a96bff":"#63d8ff");
      if(mechSkin){ctx.globalCompositeOperation="lighter";ctx.fillStyle="#160b2c";ctx.strokeStyle="#e1c4ff";ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(8,-9);ctx.lineTo(17,0);ctx.lineTo(8,9);ctx.lineTo(0,17);ctx.lineTo(-8,9);ctx.lineTo(-17,0);ctx.lineTo(-8,-9);ctx.closePath();ctx.fill();ctx.stroke();ctx.strokeStyle="#9c59f5";ctx.lineWidth=2.4;ctx.beginPath();ctx.ellipse(0,0,11,6,game.elapsed*1.4,0,Math.PI*2);ctx.stroke();ctx.strokeStyle="#f1ddff";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,7,-game.elapsed*2,Math.PI*1.45-game.elapsed*2);ctx.stroke();ctx.fillStyle="#fff2ff";ctx.shadowBlur=18;ctx.shadowColor="#bd83ff";ctx.beginPath();ctx.arc(0,0,3.8,0,Math.PI*2);ctx.fill();for(let i=0;i<4;i++){const a=game.elapsed*.8+i*Math.PI/2;ctx.strokeStyle="#b77cff";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(Math.cos(a)*16,Math.sin(a)*16);ctx.lineTo(Math.cos(a)*23,Math.sin(a)*23);ctx.stroke();}}
      else{ctx.fillStyle="#163c52";ctx.strokeStyle=rr?"#ffb19a":"#a7f0ff";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(10,-3);ctx.lineTo(7,7);ctx.lineTo(-7,7);ctx.lineTo(-10,-3);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle=rr?"#fff0cf":"#eaffff";ctx.beginPath();ctx.arc(0,0,3,0,Math.PI*2);ctx.fill();ctx.stroke();}ctx.restore(); }
    if(q&&!rr){ctx.save();const pulse=1+Math.sin(game.elapsed*16)*.07;ctx.translate(p.x,p.y);ctx.globalCompositeOperation="lighter";ctx.globalAlpha=.9;for(let i=0;i<3;i++){ctx.save();ctx.rotate(game.elapsed*(i%2?-.9:1.15)+i*2.1);ctx.strokeStyle=i===1?"#f4e7ff":"#9d55e8";ctx.shadowColor="#9b42ed";ctx.shadowBlur=28;ctx.lineWidth=3-i*.55;ctx.beginPath();ctx.ellipse(0,0,(p.radius+20+i*9)*pulse,p.radius+10+i*6,0,0,Math.PI*1.72);ctx.stroke();ctx.restore();}for(let i=0;i<8;i++){const a=game.elapsed*2.2+i*Math.PI/4;ctx.strokeStyle="#e7caff";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(Math.cos(a)*(p.radius+12),Math.sin(a)*(p.radius+12));ctx.lineTo(Math.cos(a)*(p.radius+34),Math.sin(a)*(p.radius+34));ctx.stroke();}ctx.restore();}
    if(rr){ctx.save();ctx.globalAlpha=.12+.06*Math.sin(game.elapsed*9);ctx.fillStyle=mechSkin?"#51217f":"#ff593f";ctx.fillRect(0,0,game.width,game.height);ctx.restore();}
    if ((game.mechShield||0)>0) { const pulse=1+Math.sin(game.elapsed*10)*.035;ctx.save();ctx.translate(p.x,p.y);ctx.globalCompositeOperation="lighter";ctx.globalAlpha=.9;ctx.shadowBlur=26;ctx.shadowColor="#a34cff";for(let i=0;i<3;i++){ctx.save();ctx.rotate(game.elapsed*(i%2?-.35:.5));ctx.strokeStyle=i===1?"#f4eaff":"#b77aff";ctx.lineWidth=i===1?3:1.8;ctx.beginPath();ctx.ellipse(0,0,(p.radius+13+i*8)*pulse,(p.radius+8+i*6)*pulse,0,0,Math.PI*2);ctx.stroke();ctx.restore();}ctx.fillStyle="rgba(105,45,160,.12)";ctx.beginPath();ctx.arc(0,0,(p.radius+22)*pulse,0,Math.PI*2);ctx.fill();ctx.restore(); }
  }
  // 裁决者专属模型：冠冕、装甲躯干、核心宝石与三枚轨道刻印.
  if(character==="judge"){
    const q=(game.judgeQTimer||0)>0, rr=(game.judgeRTimer||0)>0, judgeSkin=game.coopSkin==="judge", pulse=1+Math.sin(game.elapsed*7)*.06;
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(game.elapsed*.18);ctx.globalAlpha=.7;ctx.strokeStyle=judgeSkin?(rr?"#f1caff":"#b98aff"):(rr?"#ff526f":q?"#fff0ad":"#d6b46a");ctx.lineWidth=1.6;ctx.shadowBlur=rr?28:16;ctx.shadowColor=ctx.strokeStyle;ctx.beginPath();ctx.ellipse(0,0,p.radius+11,p.radius+6,0,0,Math.PI*2);ctx.stroke();ctx.rotate(-game.elapsed*.36);
    for(let i=0;i<3;i++){const a=game.elapsed*(rr?1.7:.7)+i*Math.PI*2/3;const x=Math.cos(a)*(p.radius+13),y=Math.sin(a)*(p.radius+13);ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.fillStyle=judgeSkin?(rr?"#d69aff":"#8d55ce"):(rr?"#ff607b":"#f1d58a");ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(4,0);ctx.lineTo(0,5);ctx.lineTo(-4,0);ctx.closePath();ctx.fill();ctx.restore();}ctx.restore();
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(pulse, pulse);ctx.shadowBlur=rr?28:q?24:17;ctx.shadowColor=judgeSkin?"#9d5be8":(rr?"#ff4567":"#d9b55f");
    ctx.fillStyle=judgeSkin?"#1b102b":"#342b25";ctx.strokeStyle=judgeSkin?"#d9baff":"#fff0bd";ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(0,-p.radius*1.45);ctx.lineTo(p.radius*.78,-p.radius*.45);ctx.lineTo(p.radius*.62,p.radius*.72);ctx.lineTo(0,p.radius*1.1);ctx.lineTo(-p.radius*.62,p.radius*.72);ctx.lineTo(-p.radius*.78,-p.radius*.45);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle=judgeSkin?(rr?"#e4baff":"#a66bff"):(rr?"#ff506e":q?"#fff0ad":"#d6b65f");ctx.beginPath();ctx.moveTo(0,-p.radius*1.72);ctx.lineTo(p.radius*.35,-p.radius*1.08);ctx.lineTo(-p.radius*.35,-p.radius*1.08);ctx.closePath();ctx.fill();
    ctx.fillStyle=judgeSkin?"#f7eaff":"#fff8dc";ctx.beginPath();ctx.arc(0,0,p.radius*.27,0,Math.PI*2);ctx.fill();ctx.strokeStyle=judgeSkin?"#c99bff":"#fff0bd";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-p.radius*.65,-p.radius*.2);ctx.lineTo(-p.radius*1.0,-p.radius*.48);ctx.lineTo(-p.radius*.78,p.radius*.25);ctx.moveTo(p.radius*.65,-p.radius*.2);ctx.lineTo(p.radius*1.0,-p.radius*.48);ctx.lineTo(p.radius*.78,p.radius*.25);ctx.stroke();ctx.restore();
    if(q||rr){ctx.save();ctx.globalAlpha=.12+(Math.sin(game.elapsed*13)+1)*.07;ctx.fillStyle=judgeSkin?(rr?"#a83dff":"#6f35b5"):(rr?"#ff3e60":"#ffe7a1");ctx.fillRect(0,0,game.width,game.height);ctx.restore();}
  }
  const color = (game.coopSkin === "judge" && character === "judge") ? "#241331" : (game.coopSkin === "mechanist" && character === "mechanist") ? "#21102f" : character === "samurai" ? "#f0a0a0" : character === "bulwark" ? COLORS.violet : character === "singularity" ? COLORS.orange : character === "phantom" ? (game.phantomSpringSkin?"#e52f45":"#b49aff") : character === "illusion" ? "#8e7bff" : character === "paradox" ? "#9d7cff" : character === "fractal" ? "#72e6c2" : COLORS.cyan;
  if (game.coopSkin === character) {
    const skinColor = character === 'prism' ? '#f2c56f' : character === 'judge' ? '#8d8bff' : '#f08a72';
    ctx.save(); ctx.translate(p.x,p.y); ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=.72+.16*Math.sin(game.elapsed*4.5);
    ctx.strokeStyle=skinColor; ctx.shadowBlur=18; ctx.shadowColor=skinColor; ctx.lineWidth=2.2;
    ctx.beginPath(); ctx.arc(0,0,p.radius+8+Math.sin(game.elapsed*3)*1.5,game.elapsed*.65,game.elapsed*.65+Math.PI*1.72); ctx.stroke();
    ctx.setLineDash([3,5]); ctx.globalAlpha=.45; ctx.lineWidth=1; ctx.beginPath(); ctx.arc(0,0,p.radius+14,-game.elapsed*.8,-game.elapsed*.8+Math.PI*1.45); ctx.stroke(); ctx.restore();
  }
  ctx.save(); ctx.translate(p.x, p.y);
  if (game.playerDying) {
    const progress = clamp(1 - (game.playerDeathTimer || 0) / 1.25, 0, 1);
    ctx.globalAlpha = 1 - progress;
    ctx.rotate(progress * 2.8);
    ctx.scale(Math.max(0.08, 1 - progress * 0.92), Math.max(0.08, 1 - progress * 0.92));
  }
  if(character==="samurai"){
    const missing=1-p.hp/Math.max(1,p.maxHp);ctx.save();ctx.globalCompositeOperation="lighter";ctx.strokeStyle="#f0a0a0";ctx.shadowBlur=10+missing*12;ctx.shadowColor="#ff8b9a";ctx.lineWidth=1.6;ctx.globalAlpha=.35+missing*.35;ctx.beginPath();ctx.arc(0,0,p.radius+9+Math.sin(game.elapsed*8)*2,game.elapsed*1.3,game.elapsed*1.3+Math.PI*1.55);ctx.stroke();
    if((p.shield||0)>0){ctx.globalAlpha=.65;ctx.strokeStyle="#ffe4d0";ctx.lineWidth=2.4;ctx.setLineDash([5,4]);ctx.beginPath();ctx.arc(0,0,p.radius+15,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);}if((game.samuraiQTimer||0)>0){
      const qLeft=Math.max(0,game.samuraiQTimer),pulse=1+Math.sin(game.elapsed*13)*.045;
      ctx.save();ctx.globalCompositeOperation="lighter";
      ctx.globalAlpha=.72;ctx.strokeStyle="#fff0e8";ctx.lineWidth=2.2;ctx.shadowBlur=18;ctx.shadowColor="#ff8fa4";
      ctx.beginPath();ctx.arc(0,0,(p.radius+22)*pulse,game.elapsed*4,game.elapsed*4+Math.PI*1.25);ctx.stroke();
      ctx.globalAlpha=.38;ctx.strokeStyle="#f58b9b";ctx.lineWidth=1.5;ctx.setLineDash([4,6]);ctx.beginPath();ctx.arc(0,0,p.radius+31,-game.elapsed*2.8,-game.elapsed*2.8+Math.PI*1.72);ctx.stroke();ctx.setLineDash([]);
      for(let i=0;i<4;i++){const a=-game.elapsed*2.2+i*Math.PI/2;const r=p.radius+27+Math.sin(game.elapsed*8+i)*2;ctx.save();ctx.translate(Math.cos(a)*r,Math.sin(a)*r);ctx.rotate(a+Math.PI/4);ctx.globalAlpha=.8;ctx.fillStyle="#ffe8eb";ctx.shadowBlur=12;ctx.shadowColor="#ff9aaa";ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(3,0);ctx.lineTo(0,5);ctx.lineTo(-3,0);ctx.closePath();ctx.fill();ctx.restore();}
      ctx.globalAlpha=.95;ctx.shadowBlur=12;ctx.shadowColor="#ff8fa4";ctx.fillStyle="#fff4f5";ctx.font="bold 12px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(`剑豪 ${qLeft.toFixed(1)}s`,0,-p.radius-43);
      ctx.restore();
    }ctx.restore();
  }
  // 棱镜终结技期间：旋转双环与脉冲刻度，明确提示强化状态仍在持续。
  if (character === "prism" && (game.prismUltimateTimer || 0) > 0) {
    const t = game.prismUltimateTimer;
    ctx.save();
    ctx.globalAlpha = 0.55 + Math.sin(game.elapsed * 12) * 0.18;
    ctx.strokeStyle = "#7cf7ff"; ctx.lineWidth = 2; ctx.shadowBlur = 18; ctx.shadowColor = "#42eaff";
    ctx.beginPath(); ctx.arc(0, 0, p.radius + 13 + Math.sin(game.elapsed * 8) * 2, game.elapsed * 2.4, game.elapsed * 2.4 + Math.PI * 1.65); ctx.stroke();
    ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.arc(0, 0, p.radius + 20, -game.elapsed * 1.8, -game.elapsed * 1.8 + Math.PI * 1.5); ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < 4; i++) { const a = game.elapsed * 2.1 + i * Math.PI / 2; ctx.fillStyle = "#d8ffff"; ctx.beginPath(); ctx.arc(Math.cos(a) * (p.radius + 18), Math.sin(a) * (p.radius + 18), 2.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  const phantomStealthActive = character === "phantom" && typeof phantomEnhancedStealth === "function" && phantomEnhancedStealth();
  if (phantomStealthActive) {
    // 新春皮肤潜行：朱红绸带环、金色流苏与低透明度残影；无额外粒子。
    const spring = !!game.phantomSpringSkin;
    const pulse = 0.5 + 0.5 * Math.sin(game.elapsed * 11);
    ctx.save(); ctx.globalAlpha = spring ? .72 : .48 + Math.sin(game.elapsed * 13) * .12;
    ctx.strokeStyle = spring ? "#ff5968" : "#d9c8ff"; ctx.lineWidth = spring ? 2.8 : 2;
    ctx.shadowBlur = spring ? 16 : 0; ctx.shadowColor = spring ? "#ff263f" : "transparent";
    ctx.setLineDash(spring ? [9, 4, 2, 4] : [4, 5]);
    ctx.beginPath(); ctx.arc(0, 0, p.radius + 12 + Math.sin(game.elapsed * 8) * 3, game.elapsed * (spring ? 2.1 : 1.6), game.elapsed * (spring ? 2.1 : 1.6) + Math.PI * 1.65); ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < (spring ? 4 : 3); i++) {
      const a = game.elapsed * (spring ? -1.8 : 2.2) + i * Math.PI * 2 / (spring ? 4 : 3);
      const r = p.radius + (spring ? 11 + pulse * 3 : 8);
      ctx.save(); ctx.translate(Math.cos(a) * r, Math.sin(a) * r); ctx.rotate(a);
      if (spring) { ctx.fillStyle = i % 2 ? "#ffd78b" : "#ff5264"; ctx.fillRect(-2, -5, 4, 10); ctx.strokeStyle = "#fff0c5"; ctx.lineWidth = 1; ctx.strokeRect(-2, -5, 4, 10); }
      else { ctx.fillStyle = "#eee5ff"; ctx.beginPath(); ctx.arc(0, 0, 2, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    if (spring) { ctx.globalAlpha = .22 + pulse * .12; ctx.strokeStyle = "#ffb0a5"; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(0, 0, p.radius + 21, p.radius + 7, -game.elapsed * .6, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  }
  if (character === "bulwark" && (game.bulwarkUltimateTimer || 0) > 0) {
    const remain = Math.max(0, game.bulwarkUltimateTimer);
    const ratio = Math.max(0, Math.min(1, remain / 10));
    const pulse = 1 + Math.sin(game.elapsed * 15) * 0.045;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.shadowBlur = 20;
    ctx.shadowColor = "#b68aff";
    ctx.strokeStyle = "rgba(221,202,255,.28)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, (p.radius + 19) * pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#e1caff";
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(0, 0, (p.radius + 19) * pulse, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio); ctx.stroke();
    for (let i = 0; i < 2; i++) {
      ctx.save(); ctx.rotate(game.elapsed * (i ? -0.85 : 0.65) + i * Math.PI / 6);
      ctx.globalAlpha = i ? .55 : .82;
      ctx.strokeStyle = i ? "#a987f5" : "#f0e5ff";
      ctx.lineWidth = i ? 1.5 : 2;
      ctx.setLineDash(i ? [4, 5] : []);
      ctx.beginPath();
      for (let j = 0; j < 6; j++) {
        const a = -Math.PI / 2 + j * Math.PI / 3;
        const r = p.radius + (i ? 13 : 8);
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.closePath(); ctx.stroke(); ctx.restore();
    }
    ctx.globalAlpha = .95;
    ctx.fillStyle = "rgba(20,13,38,.82)";
    ctx.fillRect(-35, -p.radius - 43, 70, 18);
    ctx.strokeStyle = "rgba(220,200,255,.8)";
    ctx.lineWidth = 1;
    ctx.strokeRect(-35, -p.radius - 43, 70, 18);
    ctx.fillStyle = "#f3eaff";
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`无敌 ${remain.toFixed(1)}s`, 0, -p.radius - 30);
    ctx.restore();
  }
  if (game.invulnerable > 0 || (character === "bulwark" && (game.bulwarkAbsorbed || 0) > 0)) {
    ctx.strokeStyle = `${color}bb`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, p.radius + 9 + Math.sin(game.elapsed * 9) * 2, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.shadowBlur = 22; ctx.shadowColor = color; ctx.fillStyle = color; ctx.strokeStyle = "#f4fbff"; ctx.lineWidth = 1.5;
  if (game.coopSkin === "judge" && character === "judge") {
    // 零域统领主体：黑曜紫棱甲、断裂王冠、深紫核心，完全覆盖基础黄蓝色。
    ctx.rotate(game.elapsed * .12);
    ctx.fillStyle="#160d20";ctx.strokeStyle="#cda5f4";ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(0,-p.radius*1.48);ctx.lineTo(p.radius*.52,-p.radius*.72);ctx.lineTo(p.radius*1.02,-p.radius*.25);ctx.lineTo(p.radius*.7,p.radius*.8);ctx.lineTo(0,p.radius*1.18);ctx.lineTo(-p.radius*.7,p.radius*.8);ctx.lineTo(-p.radius*1.02,-p.radius*.25);ctx.lineTo(-p.radius*.52,-p.radius*.72);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#512477";ctx.beginPath();ctx.moveTo(-p.radius*.7,-p.radius*.45);ctx.lineTo(0,-p.radius*1.22);ctx.lineTo(p.radius*.7,-p.radius*.45);ctx.lineTo(p.radius*.42,p.radius*.5);ctx.lineTo(-p.radius*.42,p.radius*.5);ctx.closePath();ctx.fill();
    ctx.fillStyle="#f0d9ff";ctx.shadowColor="#a34cff";ctx.shadowBlur=20;ctx.beginPath();ctx.arc(0,0,p.radius*.25,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#f0d9ff";ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-p.radius*.78,-p.radius*.4);ctx.lineTo(-p.radius*1.35,-p.radius*.95);ctx.lineTo(-p.radius*1.08,p.radius*.15);ctx.moveTo(p.radius*.78,-p.radius*.4);ctx.lineTo(p.radius*1.35,-p.radius*.95);ctx.lineTo(p.radius*1.08,p.radius*.15);ctx.stroke();
  } else if (game.coopSkin === "mechanist" && character === "mechanist") {
    // 虚空冠冕主体：紫黑星蚀核心、分段肩甲与四翼推进器，替代原黄蓝机甲。
    ctx.rotate(p.angle||0);ctx.fillStyle="#10091d";ctx.strokeStyle="#c99bff";ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(-p.radius*.55,-p.radius*.72);ctx.lineTo(0,-p.radius*1.12);ctx.lineTo(p.radius*.55,-p.radius*.72);ctx.lineTo(p.radius*.92,-p.radius*.25);ctx.lineTo(p.radius*.68,p.radius*.72);ctx.lineTo(0,p.radius*1.02);ctx.lineTo(-p.radius*.68,p.radius*.72);ctx.lineTo(-p.radius*.92,-p.radius*.25);ctx.closePath();ctx.fill();ctx.stroke();
    for(const side of [-1,1]){ctx.fillStyle="#4b236f";ctx.beginPath();ctx.moveTo(side*p.radius*.55,-p.radius*.48);ctx.lineTo(side*p.radius*1.42,-p.radius*.9);ctx.lineTo(side*p.radius*1.18,p.radius*.12);ctx.lineTo(side*p.radius*.62,p.radius*.48);ctx.closePath();ctx.fill();ctx.stroke();}
    ctx.fillStyle="#08050e";ctx.beginPath();ctx.arc(0,0,p.radius*.37,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#e8d5ff";ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,p.radius*.46,game.elapsed*1.8,game.elapsed*1.8+Math.PI*1.55);ctx.stroke();ctx.fillStyle="#f7eaff";ctx.shadowColor="#a34cff";ctx.shadowBlur=24;ctx.beginPath();ctx.arc(0,0,p.radius*.16,0,Math.PI*2);ctx.fill();
  } else if (character === "samurai") {
    // Samurai: lacquered rose-steel body, angled blade crest and a bright central guard.
    ctx.rotate(p.angle || 0);
    ctx.fillStyle="#682f42"; ctx.strokeStyle="#ffdce2"; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.moveTo(p.radius*1.25,0); ctx.lineTo(p.radius*.35,-p.radius*.82); ctx.lineTo(-p.radius*.72,-p.radius*.62); ctx.lineTo(-p.radius*1.08,0); ctx.lineTo(-p.radius*.72,p.radius*.62); ctx.lineTo(p.radius*.35,p.radius*.82); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle="#fff0e8"; ctx.lineWidth=2.4; ctx.beginPath(); ctx.moveTo(-p.radius*.3,0); ctx.lineTo(p.radius*1.65,0); ctx.stroke();
    ctx.fillStyle="#fff4f0"; ctx.beginPath(); ctx.arc(0,0,2.8,0,Math.PI*2); ctx.fill();
  } else if (character === "bulwark") {
    ctx.beginPath(); for (let i=0;i<6;i++){const a=-Math.PI/6+i*Math.PI/3;const x=Math.cos(a)*p.radius*1.15,y=Math.sin(a)*p.radius*1.15;i?ctx.lineTo(x,y):ctx.moveTo(x,y);} ctx.closePath();ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,4,0,Math.PI*2);ctx.fillStyle="#f6efff";ctx.fill();
  } else if (character === "singularity") {
    ctx.beginPath();ctx.moveTo(0,-p.radius*1.35);ctx.lineTo(p.radius*1.15,p.radius);ctx.lineTo(-p.radius*1.15,p.radius);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,3.5,0,Math.PI*2);ctx.fillStyle="#fff0df";ctx.fill();
  } else if (character === "paradox") {
    // 悖论专属：四向切割棱星 + 内部空洞，区别于棱镜方形与幻灵菱晶。
    ctx.rotate(game.elapsed*0.45); ctx.beginPath();
    for(let i=0;i<8;i++){const a=-Math.PI/2+i*Math.PI/4;const r=i%2===0?p.radius*1.45:p.radius*0.58;const x=Math.cos(a)*r,y=Math.sin(a)*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.fill();ctx.stroke();
    ctx.globalAlpha=.9;ctx.strokeStyle="#e7dcff";ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(0,0,p.radius*.42,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#ffffff";ctx.beginPath();ctx.arc(0,0,2.4,0,Math.PI*2);ctx.fill();
    for(let i=0;i<3;i++){const a=game.elapsed*1.7+i*Math.PI*2/3;ctx.fillStyle="#c9b4ff";ctx.beginPath();ctx.moveTo(Math.cos(a)*(p.radius+8),Math.sin(a)*(p.radius+8));ctx.lineTo(Math.cos(a+.18)*(p.radius+15),Math.sin(a+.18)*(p.radius+15));ctx.lineTo(Math.cos(a-.18)*(p.radius+15),Math.sin(a-.18)*(p.radius+15));ctx.closePath();ctx.fill();}
  } else if (character === "illusion") {
    // 幻影专属建模：双刃残影、面罩核心与偏移装甲翼。
    ctx.rotate(-0.16+Math.sin(game.elapsed*4)*0.05);
    ctx.beginPath();ctx.moveTo(0,-p.radius*1.55);ctx.lineTo(p.radius*.68,-p.radius*.35);ctx.lineTo(p.radius*.42,p.radius*.78);ctx.lineTo(0,p.radius*1.08);ctx.lineTo(-p.radius*.42,p.radius*.78);ctx.lineTo(-p.radius*.68,-p.radius*.35);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeStyle="#e8e0ff";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-p.radius*.8,-p.radius*.35);ctx.lineTo(-p.radius*1.55,-p.radius*.95);ctx.lineTo(-p.radius*1.15,p.radius*.45);ctx.moveTo(p.radius*.8,-p.radius*.35);ctx.lineTo(p.radius*1.55,-p.radius*.95);ctx.lineTo(p.radius*1.15,p.radius*.45);ctx.stroke();
    ctx.fillStyle="#ffffff";ctx.beginPath();ctx.arc(0,-p.radius*.18,2.5,0,Math.PI*2);ctx.fill();
    if(illusionFullDodgeActive()){
      const pulse=.5+.5*Math.sin(game.elapsed*15);
      ctx.globalAlpha=.9;ctx.strokeStyle="#d8caff";ctx.lineWidth=2.6;ctx.setLineDash([5,3]);
      ctx.beginPath();ctx.ellipse(0,0,p.radius*1.95,p.radius*1.35,-.25,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
      ctx.globalAlpha=.45+.35*pulse;ctx.strokeStyle="#8b5cff";ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,p.radius*2.25,game.elapsed*3,game.elapsed*3+Math.PI*1.55);ctx.stroke();
      ctx.globalAlpha=.85;ctx.fillStyle="#f2eaff";
      for(let i=0;i<6;i++){const a=-game.elapsed*3+i*Math.PI/3;const rr=p.radius*2.1+(i%2)*3;ctx.beginPath();ctx.moveTo(Math.cos(a)*rr,Math.sin(a)*rr);ctx.lineTo(Math.cos(a+.13)*(rr+6),Math.sin(a+.13)*(rr+6));ctx.lineTo(Math.cos(a-.13)*(rr+6),Math.sin(a-.13)*(rr+6));ctx.closePath();ctx.fill();}
    }
  } else if (character === "phantom") {
    const springSkin=!!game.phantomSpringSkin;
    if(springSkin){
      // 新春幻灵重制：朱红灯笼式晶体、金色棱边、双侧绸带与流苏。
      const pulse=1+Math.sin(game.elapsed*6.5)*.035;
      ctx.scale(pulse,pulse); ctx.globalCompositeOperation="lighter";
      ctx.shadowColor="#ff334b"; ctx.shadowBlur=20;
      ctx.strokeStyle="#ffd58a"; ctx.lineWidth=1.8;
      ctx.beginPath(); ctx.ellipse(0,0,p.radius*.98,p.radius*1.28,0,game.elapsed*.35,game.elapsed*.35+Math.PI*1.72); ctx.stroke();
      // 两侧飘带
      for(const side of [-1,1]){ctx.save();ctx.scale(side,1);ctx.strokeStyle="#ff6470";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-p.radius*.42,-p.radius*.48);ctx.bezierCurveTo(-p.radius*1.2,-p.radius*.92,-p.radius*1.22,p.radius*.12,-p.radius*.78,p.radius*.72);ctx.stroke();ctx.strokeStyle="#ffd98f";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-p.radius*.78,p.radius*.72);ctx.lineTo(-p.radius*.94,p.radius*1.02);ctx.stroke();ctx.restore();}
      // 灯笼形主体
      ctx.fillStyle="#a9152c";ctx.strokeStyle="#ffe0a0";ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(0,-p.radius*1.18);ctx.quadraticCurveTo(p.radius*.88,-p.radius*.72,p.radius*.68,p.radius*.28);ctx.quadraticCurveTo(p.radius*.52,p.radius*1.02,0,p.radius*1.12);ctx.quadraticCurveTo(-p.radius*.52,p.radius*1.02,-p.radius*.68,p.radius*.28);ctx.quadraticCurveTo(-p.radius*.88,-p.radius*.72,0,-p.radius*1.18);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.strokeStyle="#ffb94f";ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(-p.radius*.48,-p.radius*.55);ctx.quadraticCurveTo(0,-p.radius*.18,p.radius*.48,-p.radius*.55);ctx.moveTo(-p.radius*.55,p.radius*.42);ctx.quadraticCurveTo(0,p.radius*.72,p.radius*.55,p.radius*.42);ctx.stroke();
      ctx.fillStyle="#ffd98a";ctx.fillRect(-p.radius*.28,-p.radius*1.22,p.radius*.56,4);ctx.fillRect(-p.radius*.28,p.radius*1.08,p.radius*.56,3);
      ctx.fillStyle="#fff0c2";ctx.shadowBlur=18;ctx.beginPath();ctx.arc(0,0,p.radius*.24,0,Math.PI*2);ctx.fill();
      // 四枚小金色流苏
      for(let i=0;i<4;i++){const a=game.elapsed*.7+i*Math.PI/2;const x=Math.cos(a)*(p.radius+10),y=Math.sin(a)*(p.radius+10);ctx.fillStyle=i%2?"#ffd98a":"#ff6870";ctx.beginPath();ctx.moveTo(x,y-4);ctx.lineTo(x+3,y);ctx.lineTo(x,y+4);ctx.lineTo(x-3,y);ctx.closePath();ctx.fill();}
    }else{
      // 幻灵专属：竖向双层幽影菱晶，与棱镜的方形外观区分。
      ctx.beginPath(); ctx.moveTo(0, -p.radius * 1.35); ctx.lineTo(p.radius * 0.82, 0); ctx.lineTo(0, p.radius * 1.35); ctx.lineTo(-p.radius * 0.82, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.globalAlpha *= 0.82; ctx.strokeStyle = "#f0eaff"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, -p.radius * 0.82); ctx.lineTo(p.radius * 0.42, 0); ctx.lineTo(0, p.radius * 0.82); ctx.lineTo(-p.radius * 0.42, 0); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    if(springSkin){ctx.save();ctx.globalCompositeOperation="lighter";ctx.strokeStyle="#ffe0a0";ctx.shadowColor="#ff9d48";ctx.shadowBlur=18;ctx.globalAlpha=.8;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,p.radius+15,game.elapsed*.9,game.elapsed*.9+Math.PI*1.55);ctx.stroke();for(let i=0;i<4;i++){const a=-game.elapsed*1.1+i*Math.PI/2,r=p.radius+18;ctx.fillStyle=i%2?"#ff765d":"#fff0bd";ctx.beginPath();ctx.arc(Math.cos(a)*r,Math.sin(a)*r,2.6,0,Math.PI*2);ctx.fill();}ctx.restore();}
  } else if (character === "celebrant") {
    // 贺年者：红金双响礼炮核心、侧翼爆竹匣与旋转金箔环。
    const pulse=1+Math.sin(game.elapsed*8)*.045;
    ctx.rotate((p.angle||0)*.16+Math.sin(game.elapsed*2.8)*.025);ctx.scale(pulse,pulse);
    ctx.globalCompositeOperation='lighter';ctx.shadowColor='#ff684e';ctx.shadowBlur=23;
    ctx.strokeStyle='#ffd58a';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,p.radius*.92,game.elapsed*.8,game.elapsed*.8+Math.PI*1.65);ctx.stroke();
    for(const side of [-1,1]){ctx.save();ctx.translate(side*p.radius*.92,0);ctx.rotate(side*.22+Math.sin(game.elapsed*5)*.04);ctx.fillStyle='#8e202c';ctx.strokeStyle='#ffe0a0';ctx.lineWidth=1.5;ctx.fillRect(-4,-p.radius*.65,8,p.radius*1.3);ctx.strokeRect(-4,-p.radius*.65,8,p.radius*1.3);ctx.fillStyle='#ff9c55';ctx.fillRect(-2,-p.radius*.8,4,5);ctx.restore();}
    ctx.fillStyle='#9e2630';ctx.strokeStyle='#fff0bd';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-p.radius*1.15);ctx.lineTo(p.radius*.75,-p.radius*.25);ctx.lineTo(p.radius*.52,p.radius*.72);ctx.lineTo(0,p.radius*.92);ctx.lineTo(-p.radius*.52,p.radius*.72);ctx.lineTo(-p.radius*.75,-p.radius*.25);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#ffe1a0';ctx.shadowBlur=20;ctx.beginPath();ctx.arc(0,0,p.radius*.28,0,Math.PI*2);ctx.fill();
    for(let i=0;i<6;i++){const a=-game.elapsed*1.6+i*Math.PI/3,r=p.radius+8;ctx.fillStyle=i%2?'#ff765d':'#fff0bd';ctx.beginPath();ctx.arc(Math.cos(a)*r,Math.sin(a)*r,2.3,0,Math.PI*2);ctx.fill();}
  } else if (character === "nian") {
    // 岁：独立的新春同步者模型，采用烟花灵核、双焰飘带与金色花瓣冠饰；不复用裁决者冠冕。
    const qActive=(game.nianQTimer||0)>0, rActive=!!game.nianRActive;
    const pulse=1+Math.sin(game.elapsed*(qActive?13:6))*(qActive?.08:.035);
    ctx.rotate((p.angle||0)*.12+Math.sin(game.elapsed*2.4)*.035);ctx.scale(pulse,pulse);
    ctx.globalCompositeOperation="lighter";ctx.strokeStyle=qActive?"#fff0b5":"#ffbd62";ctx.shadowColor="#ff8b43";ctx.shadowBlur=qActive?25:16;ctx.lineWidth=1.8;
    // 双侧飘带
    for(const side of [-1,1]){ctx.save();ctx.scale(side,1);ctx.beginPath();ctx.moveTo(-p.radius*.28,-p.radius*.2);ctx.bezierCurveTo(-p.radius*.95,-p.radius*.85,-p.radius*1.35,-p.radius*.18,-p.radius*1.08,p.radius*.55);ctx.stroke();ctx.fillStyle="#c52e3b";ctx.beginPath();ctx.moveTo(-p.radius*.72,-p.radius*.48);ctx.lineTo(-p.radius*1.35,-p.radius*.82);ctx.lineTo(-p.radius*1.12,-p.radius*.2);ctx.closePath();ctx.fill();ctx.restore();}
    // 五瓣烟花冠环
    ctx.strokeStyle="#ffe4a0";ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(0,0,p.radius*.82,game.elapsed*.8,game.elapsed*.8+Math.PI*1.7);ctx.stroke();
    for(let i=0;i<5;i++){const a=game.elapsed*(qActive?1.5:.55)+i*Math.PI*2/5;const x=Math.cos(a)*(p.radius+5),y=Math.sin(a)*(p.radius+5);ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.fillStyle=i%2?"#ff7858":"#ffe3a0";ctx.strokeStyle="#fff4cf";ctx.beginPath();ctx.moveTo(0,-5);ctx.quadraticCurveTo(6,-1,0,5);ctx.quadraticCurveTo(-6,-1,0,-5);ctx.fill();ctx.stroke();ctx.restore();}
    // 中央红金烟花核心
    ctx.fillStyle="#84232f";ctx.strokeStyle="#fff0bd";ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(0,-p.radius*.88);ctx.lineTo(p.radius*.58,-p.radius*.28);ctx.lineTo(p.radius*.42,p.radius*.58);ctx.lineTo(0,p.radius*.82);ctx.lineTo(-p.radius*.42,p.radius*.58);ctx.lineTo(-p.radius*.58,-p.radius*.28);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle=qActive?"#fff7d9":"#ffcf78";ctx.shadowBlur=22;ctx.beginPath();ctx.arc(0,0,p.radius*.24,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#fff0c2";ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(0,0,p.radius*.48,-game.elapsed*2,-game.elapsed*2+Math.PI*1.4);ctx.stroke();
    if(rActive){ctx.strokeStyle="#ff8c4d";ctx.lineWidth=2;ctx.globalAlpha=.75;ctx.beginPath();ctx.arc(0,0,p.radius+13,game.elapsed*4,game.elapsed*4+Math.PI*1.65);ctx.stroke();}
  } else if (character === "comet") {
    // 流星专属建模：紫晶彗核、双侧彗翼与向后延伸的晶体尾鳍。
    const pulse=1+Math.sin(game.elapsed*7)*.045;
    const qActive=(game.cometQTimer||0)>0;
    ctx.rotate(Math.sin(game.elapsed*1.8)*.06);
    ctx.scale(pulse,pulse);
    ctx.shadowBlur=qActive?30:21;ctx.shadowColor=qActive?"#e5caff":"#a879ff";
    // 双翼：左右不对称的紫色晶体翼片
    for(const side of [-1,1]){
      ctx.save();ctx.scale(side,1);
      ctx.fillStyle="#39245e";ctx.strokeStyle="#e0caff";ctx.lineWidth=1.35;
      ctx.beginPath();ctx.moveTo(-p.radius*.22,-p.radius*.18);ctx.lineTo(-p.radius*1.48,-p.radius*.92);ctx.lineTo(-p.radius*1.12,-p.radius*.12);ctx.lineTo(-p.radius*.62,p.radius*.38);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.strokeStyle="#b98cff";ctx.globalAlpha=.8;ctx.beginPath();ctx.moveTo(-p.radius*.38,-p.radius*.12);ctx.lineTo(-p.radius*1.15,-p.radius*.63);ctx.lineTo(-p.radius*.76,p.radius*.05);ctx.stroke();ctx.restore();
    }
    // 后向三段彗尾晶片
    for(let i=0;i<3;i++){const y=(i-1)*p.radius*.34;ctx.fillStyle=i===1?"#8f5be0":"#59358c";ctx.strokeStyle="#d9c2ff";ctx.beginPath();ctx.moveTo(-p.radius*.38,y);ctx.lineTo(-p.radius*(1.05+i*.12),y-p.radius*.18);ctx.lineTo(-p.radius*(1.42+i*.12),y);ctx.lineTo(-p.radius*(1.05+i*.12),y+p.radius*.18);ctx.closePath();ctx.fill();ctx.stroke();}
    // 中央彗核
    ctx.fillStyle="#a878ed";ctx.strokeStyle="#f3eaff";ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(p.radius*1.05,0);ctx.lineTo(p.radius*.35,-p.radius*.62);ctx.lineTo(-p.radius*.5,-p.radius*.42);ctx.lineTo(-p.radius*.68,0);ctx.lineTo(-p.radius*.5,p.radius*.42);ctx.lineTo(p.radius*.35,p.radius*.62);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#fff7ff";ctx.shadowBlur=18;ctx.beginPath();ctx.arc(p.radius*.18,0,p.radius*.2,0,Math.PI*2);ctx.fill();
    if(qActive){ctx.strokeStyle="#d9baff";ctx.lineWidth=1.6;ctx.globalAlpha=.8;ctx.beginPath();ctx.ellipse(0,0,p.radius*1.9,p.radius*1.35,game.elapsed*.5,0,Math.PI*2);ctx.stroke();}
  } else if (character === "fractal") {
    // 分形专属建模：非对称六臂递归晶体，三组断裂枝杈围绕悬浮核心展开。
    const qActive=(game.fractalQTimer||0)>0, eActive=(game.fractalETimer||0)>0;
    const pulse=1+Math.sin(game.elapsed*(qActive?18:6))*(qActive?.075:.035);
    ctx.rotate(game.elapsed*(qActive?.62:.18));ctx.scale(pulse,pulse);
    ctx.shadowBlur=qActive?30:eActive?24:18;ctx.shadowColor=qActive?"#b8fff0":"#72e6c2";
    // 三组分叉主晶臂
    for(let i=0;i<3;i++){const a=i*Math.PI*2/3;ctx.save();ctx.rotate(a);ctx.fillStyle="#123d39";ctx.strokeStyle=qActive?"#d8fff5":"#a8ffe8";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,-p.radius*.28);ctx.lineTo(-p.radius*.34,-p.radius*.72);ctx.lineTo(-p.radius*.2,-p.radius*1.48);ctx.lineTo(p.radius*.16,-p.radius*1.25);ctx.lineTo(p.radius*.34,-p.radius*.72);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(-p.radius*.22,-p.radius*.83);ctx.lineTo(-p.radius*.78,-p.radius*1.05);ctx.lineTo(-p.radius*1.12,-p.radius*.82);ctx.moveTo(p.radius*.22,-p.radius*.83);ctx.lineTo(p.radius*.78,-p.radius*1.05);ctx.lineTo(p.radius*1.12,-p.radius*.82);ctx.stroke();
      ctx.fillStyle=qActive?"#eafff8":"#8fffe0";for(const side of [-1,1]){ctx.beginPath();ctx.arc(side*p.radius*.78,-p.radius*1.05,2.1,0,Math.PI*2);ctx.fill();}ctx.restore();}
    // 中央递归六边形晶核
    ctx.fillStyle="#1d6558";ctx.strokeStyle="#e0fff7";ctx.lineWidth=1.8;ctx.beginPath();for(let i=0;i<6;i++){const a=-Math.PI/2+i*Math.PI/3,r=i%2?p.radius*.43:p.radius*.58,x=Math.cos(a)*r,y=Math.sin(a)*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle=qActive?"#ffffff":"#cffff0";ctx.shadowBlur=18;ctx.beginPath();ctx.arc(0,0,p.radius*.19,0,Math.PI*2);ctx.fill();
    if(eActive||qActive){ctx.strokeStyle=qActive?"#eafff8":"#72e6c2";ctx.lineWidth=1.1;ctx.globalAlpha=.8;ctx.beginPath();ctx.arc(0,0,p.radius*.72,-game.elapsed*2, -game.elapsed*2+Math.PI*1.4);ctx.stroke();}
  } else if (character === "aleph") {
    // 阿尔法专属模型：白银面甲、分层胸甲、双翼与悬浮披帛。
    const qActive = (game.alephQTimer || 0) > 0;
    const pulse = 1 + Math.sin(game.elapsed * 5.5) * 0.035;
    ctx.rotate(-0.08 + Math.sin(game.elapsed * 2.2) * 0.035);
    ctx.scale(pulse, pulse);
    ctx.shadowBlur = qActive ? 30 : 19;
    ctx.shadowColor = qActive ? "#e7ffff" : "#62dfff";
    // 背后双翼
    for (const side of [-1, 1]) {
      ctx.fillStyle = "#17384c"; ctx.strokeStyle = "#9cefff"; ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(side * p.radius * .38, -p.radius * .28);
      ctx.lineTo(side * p.radius * 1.58, -p.radius * 1.18);
      ctx.lineTo(side * p.radius * 1.28, -p.radius * .05);
      ctx.lineTo(side * p.radius * .88, p.radius * .48);
      ctx.lineTo(side * p.radius * .38, p.radius * .3);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#6fdcf5"; ctx.globalAlpha = .7;
      ctx.beginPath(); ctx.moveTo(side * p.radius * .58, -p.radius * .18); ctx.lineTo(side * p.radius * 1.25, -p.radius * .7); ctx.lineTo(side * p.radius * .92, p.radius * .18); ctx.stroke();
      ctx.globalAlpha = 1;
      // 披帛尾端
      ctx.fillStyle = "#21485c"; ctx.beginPath();
      ctx.moveTo(side * p.radius * .42, p.radius * .35);
      ctx.lineTo(side * p.radius * .92, p.radius * 1.35);
      ctx.lineTo(side * p.radius * .3, p.radius * .92);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // 装甲躯干
    ctx.fillStyle = "#173448"; ctx.strokeStyle = "#d8fbff"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(0,-p.radius*1.02); ctx.lineTo(p.radius*.62,-p.radius*.48); ctx.lineTo(p.radius*.48,p.radius*.52); ctx.lineTo(0,p.radius*.88); ctx.lineTo(-p.radius*.48,p.radius*.52); ctx.lineTo(-p.radius*.62,-p.radius*.48); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#2b6075"; ctx.beginPath(); ctx.moveTo(0,-p.radius*.72); ctx.lineTo(p.radius*.38,-p.radius*.35); ctx.lineTo(p.radius*.27,p.radius*.34); ctx.lineTo(0,p.radius*.55); ctx.lineTo(-p.radius*.27,p.radius*.34); ctx.lineTo(-p.radius*.38,-p.radius*.35); ctx.closePath(); ctx.fill();
    // 头盔与面甲
    ctx.fillStyle = "#d9f7fb"; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(0,-p.radius*1.42); ctx.lineTo(p.radius*.42,-p.radius*.95); ctx.lineTo(p.radius*.3,-p.radius*.48); ctx.lineTo(0,-p.radius*.35); ctx.lineTo(-p.radius*.3,-p.radius*.48); ctx.lineTo(-p.radius*.42,-p.radius*.95); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#123448"; ctx.beginPath(); ctx.moveTo(-p.radius*.27,-p.radius*.84); ctx.lineTo(p.radius*.27,-p.radius*.84); ctx.lineTo(p.radius*.18,-p.radius*.64); ctx.lineTo(-p.radius*.18,-p.radius*.64); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#bdfaff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-p.radius*.16,-p.radius*.75); ctx.lineTo(-2,-p.radius*.72); ctx.moveTo(2,-p.radius*.72); ctx.lineTo(p.radius*.16,-p.radius*.75); ctx.stroke();
    // 胸口核心
    ctx.fillStyle = qActive ? "#ffffff" : "#9af3ff"; ctx.shadowBlur = qActive ? 34 : 22; ctx.shadowColor = "#8ce8ff";
    ctx.beginPath(); ctx.moveTo(0,-p.radius*.28); ctx.lineTo(p.radius*.2,0); ctx.lineTo(0,p.radius*.28); ctx.lineTo(-p.radius*.2,0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#efffff"; ctx.lineWidth = 1; ctx.stroke();
    // 肩部晶片
    for (const side of [-1,1]) { ctx.fillStyle="#a9f4ff"; ctx.beginPath(); ctx.moveTo(side*p.radius*.55,-p.radius*.48); ctx.lineTo(side*p.radius*.86,-p.radius*.32); ctx.lineTo(side*p.radius*.58,-p.radius*.12); ctx.closePath(); ctx.fill(); }
  } else if (character === "traveller") {
    // 旅者重制：披风剪影、偏斜冠冕、虚空胸核与三片轨道遗物，整体更接近一名漂泊者。
    const r = p.radius, active = (game.traveller?.rTimer || 0) > 0;
    ctx.save(); ctx.rotate((p.angle || 0) * .22);
    ctx.globalAlpha = .78; ctx.fillStyle = "#211b35"; ctx.strokeStyle = "#d8caff"; ctx.lineWidth = 1.35;
    ctx.beginPath(); ctx.moveTo(-r*.42,-r*.38); ctx.lineTo(-r*.82,r*.28); ctx.lineTo(-r*.52,r*1.28); ctx.lineTo(-r*.08,r*.88); ctx.lineTo(0,r*1.42); ctx.lineTo(r*.2,r*.78); ctx.lineTo(r*.72,r*1.12); ctx.lineTo(r*.78,r*.12); ctx.lineTo(r*.38,-r*.48); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = .95; ctx.fillStyle = "#45365f"; ctx.beginPath(); ctx.moveTo(-r*.48,-r*.2); ctx.lineTo(-r*.22,-r*.82); ctx.lineTo(r*.2,-r*.72); ctx.lineTo(r*.5,-r*.18); ctx.lineTo(r*.3,r*.54); ctx.lineTo(0,r*.82); ctx.lineTo(-r*.3,r*.48); ctx.closePath(); ctx.fill(); ctx.stroke();
    // 兜帽/面部：用深色面罩与一条冷白目光形成清晰识别点。
    ctx.fillStyle = "#171324"; ctx.beginPath(); ctx.moveTo(-r*.34,-r*.62); ctx.lineTo(0,-r*1.22); ctx.lineTo(r*.36,-r*.6); ctx.lineTo(r*.27,-r*.12); ctx.lineTo(0,r*.08); ctx.lineTo(-r*.27,-r*.12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#fff4df"; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-r*.2,-r*.42); ctx.lineTo(-r*.04,-r*.36); ctx.moveTo(r*.04,-r*.36); ctx.lineTo(r*.2,-r*.42); ctx.stroke();
    // 胸口的虚空罗盘。
    ctx.shadowBlur = active ? 25 : 14; ctx.shadowColor = "#b9a6ff"; ctx.fillStyle = active ? "#fff8e6" : "#cbbcff";
    ctx.beginPath(); ctx.moveTo(0,-r*.22); ctx.lineTo(r*.2,r*.04); ctx.lineTo(0,r*.3); ctx.lineTo(-r*.2,r*.04); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0; ctx.strokeStyle = "#fff4df"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-r*.95,-r*.05); ctx.lineTo(-r*.58,r*.1); ctx.moveTo(r*.95,-r*.05); ctx.lineTo(r*.58,r*.1); ctx.stroke();
    ctx.restore();
    // 角色脚下的断续星轨和肩侧漂浮碎片。
    ctx.save(); ctx.globalAlpha = .58; ctx.strokeStyle = active ? "#fff1cf" : "#b9a6ff"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0,r*.38,r*1.12,r*.48,-.2,game.elapsed*.45,game.elapsed*.45+Math.PI*1.45); ctx.stroke(); ctx.restore();
    for(let i=0;i<3;i++){const a=-game.elapsed*1.1+i*Math.PI*2/3;const x=Math.cos(a)*(r+9),y=Math.sin(a)*(r+7);ctx.save();ctx.translate(x,y);ctx.rotate(a+game.elapsed*.7);ctx.fillStyle=i===1?"#fff4df":"#b9a6ff";ctx.strokeStyle="#f4eaff";ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(3,0);ctx.lineTo(0,6);ctx.lineTo(-3,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
  } else {
    ctx.rotate(Math.PI/4);ctx.fillRect(-8,-8,16,16);ctx.fillStyle="#e7ffff";ctx.fillRect(-3,-3,6,6);
  }
  ctx.shadowBlur=0;ctx.restore();
  drawCoopSkinOverlay(p, character);
  // 阿尔法 Q「清算」持续期间的专属环绕协议场。
  if (character === "aleph" && (game.alephQTimer || 0) > 0) {
    const remain = game.alephQTimer, phase = game.elapsed;
    ctx.save(); ctx.translate(p.x,p.y); ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = .72 + Math.sin(phase*9)*.12; ctx.strokeStyle = "#aaf5ff"; ctx.shadowBlur = 24; ctx.shadowColor = "#70eaff"; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.ellipse(0,0,p.radius+18,p.radius+10,phase*.8,phase*1.5,phase*1.5+Math.PI*1.58); ctx.stroke();
    ctx.strokeStyle = "#e8ffff"; ctx.lineWidth = 1.15; ctx.beginPath(); ctx.ellipse(0,0,p.radius+29,p.radius+20,-phase*.55,-phase*1.8,-phase*1.8+Math.PI*1.35); ctx.stroke();
    ctx.strokeStyle = "#58d9f5"; ctx.setLineDash([3,6]); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0,0,p.radius+38,phase*1.25,phase*1.25+Math.PI*1.72); ctx.stroke(); ctx.setLineDash([]);
    for(let i=0;i<6;i++){const a=-phase*1.35+i*Math.PI/3;const r=p.radius+25+Math.sin(phase*5+i)*3;const x=Math.cos(a)*r,y=Math.sin(a)*r;ctx.save();ctx.translate(x,y);ctx.rotate(a+phase*1.8);ctx.fillStyle=i%2?"#80eaff":"#efffff";ctx.strokeStyle="#ffffff";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(3,0);ctx.lineTo(0,7);ctx.lineTo(-3,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
    for(let i=0;i<8;i++){const a=i*Math.PI/4+phase*.7;ctx.globalAlpha=.22;ctx.strokeStyle="#a8f6ff";ctx.beginPath();ctx.moveTo(Math.cos(a)*(p.radius+8),Math.sin(a)*(p.radius+8));ctx.lineTo(Math.cos(a)*(p.radius+43),Math.sin(a)*(p.radius+43));ctx.stroke();}
    ctx.globalAlpha=1;ctx.textAlign="center";ctx.font="bold 10px monospace";ctx.fillStyle="#eaffff";ctx.shadowBlur=12;ctx.fillText(`RECKONING  ${remain.toFixed(1)}s`,0,-p.radius-53);
    ctx.restore();
  }
  if (character === "illusion" && illusionFullDodgeActive()) {
    const pulse=.5+.5*Math.sin(game.elapsed*16);
    ctx.save(); ctx.globalCompositeOperation="lighter";
    ctx.strokeStyle=`rgba(176,130,255,${.55+.35*pulse})`; ctx.lineWidth=2.5; ctx.shadowBlur=24; ctx.shadowColor="#8d55ff";
    ctx.beginPath(); ctx.ellipse(p.x,p.y,p.radius+12+pulse*4,p.radius+8+pulse*3,game.elapsed*.7,0,Math.PI*2); ctx.stroke();
    ctx.strokeStyle="rgba(226,214,255,.9)"; ctx.lineWidth=1.5; ctx.setLineDash([7,5]); ctx.beginPath(); ctx.arc(p.x,p.y,p.radius+19,game.elapsed*4,game.elapsed*4+Math.PI*1.55); ctx.stroke(); ctx.setLineDash([]);
    for(let i=0;i<3;i++){const a=game.elapsed*2.4+i*Math.PI*2/3;const x=p.x+Math.cos(a)*(p.radius+15),y=p.y+Math.sin(a)*(p.radius+15);ctx.fillStyle="#d8caff";ctx.beginPath();ctx.moveTo(x,y-4);ctx.lineTo(x+3,y);ctx.lineTo(x,y+4);ctx.lineTo(x-3,y);ctx.closePath();ctx.fill();}
    // 侧后方的短残影让 100% 闪避状态在复杂战斗背景下也能辨认。
    for(let i=1;i<=2;i++){ctx.globalAlpha=.22/i;ctx.fillStyle="#9b73ff";ctx.beginPath();ctx.moveTo(p.x-i*7,p.y-p.radius);ctx.lineTo(p.x-i*7+p.radius*.8,p.y);ctx.lineTo(p.x-i*7,p.y+p.radius);ctx.lineTo(p.x-i*7-p.radius*.8,p.y);ctx.closePath();ctx.fill();}
    ctx.restore();
  }
  if (phantomStealthActive) {
    ctx.save(); ctx.textAlign = "center"; ctx.font = "bold 11px monospace"; ctx.fillStyle = game.phantomSpringSkin ? "#ffb5a7" : "#d9c8ff"; ctx.shadowBlur = 12; ctx.shadowColor = game.phantomSpringSkin ? "#e52f45" : "#9d7cff";
    ctx.fillText("潜 行 中", p.x, p.y - p.radius - 23);
    const remaining = Math.max(0, game.phantomStealthTimer || 0);
    if (remaining > 0) { ctx.font = "10px monospace"; ctx.fillText(`${remaining.toFixed(1)}s`, p.x, p.y - p.radius - 10); }
    ctx.restore();
  }
  if (character === "singularity" && game.skillFieldTimer > 0) {
    const fx = game.skillFieldX ?? p.x, fy = game.skillFieldY ?? p.y;
    ctx.save();ctx.strokeStyle="rgba(255,155,66,.8)";ctx.fillStyle="rgba(255,155,66,.08)";ctx.lineWidth=2;ctx.setLineDash([5,7]);ctx.beginPath();ctx.arc(fx,fy,game.skillFieldRadius||210,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.arc(fx,fy,16+Math.sin(game.elapsed*10)*3,0,Math.PI*2);ctx.stroke();ctx.restore();
  }
  if (game.mouse.inside && game.running && !game.paused) {
    ctx.save();ctx.strokeStyle=`${color}55`;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(game.mouse.x,game.mouse.y);ctx.stroke();ctx.beginPath();ctx.arc(game.mouse.x,game.mouse.y,7,0,Math.PI*2);ctx.stroke();ctx.restore();
  }
}

// ============================================================
// 绘制 BOSS
// ============================================================

function drawFuseDrones() {
  const b = game.boss;
  if (b?.type === "refraction-mechanist") {
    for(const d of b.beaconDrones||[]){if(d.dead)continue;ctx.save();ctx.translate(d.x,d.y);ctx.rotate(d.angle+game.elapsed*.35);const hot=!!b.beaconOverload;ctx.shadowBlur=hot?22:16;ctx.shadowColor=hot?"#ff654e":"#ffad69";ctx.fillStyle=hot?"#6d2630":"#263b4b";ctx.strokeStyle=hot?"#ffb09a":"#ffd2a0";ctx.lineWidth=1.8;
      // 独立的双翼拦截无人机：装甲机身、侧翼推进器和前置炮口。
      ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(8,-8);ctx.lineTo(18,-5);ctx.lineTo(13,1);ctx.lineTo(17,10);ctx.lineTo(5,8);ctx.lineTo(0,15);ctx.lineTo(-5,8);ctx.lineTo(-17,10);ctx.lineTo(-13,1);ctx.lineTo(-18,-5);ctx.lineTo(-8,-8);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle=hot?"#fff0d5":"#a9f3ff";ctx.shadowBlur=12;ctx.beginPath();ctx.arc(0,-2,4.2,0,Math.PI*2);ctx.fill();ctx.fillStyle="#ffb46e";ctx.fillRect(-2,-19,4,6);
      ctx.strokeStyle=hot?"#ff654e":"#70dfff";ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-13,3);ctx.lineTo(-21,8);ctx.moveTo(13,3);ctx.lineTo(21,8);ctx.stroke();ctx.restore();
      const w=36;ctx.fillStyle="rgba(0,0,0,.78)";ctx.fillRect(d.x-w/2,d.y-25,w,4);ctx.fillStyle="#ffb56b";ctx.fillRect(d.x-w/2,d.y-25,w*clamp(d.hp/d.maxHp,0,1),4);if((d.shield||0)>0){ctx.strokeStyle="#8ceeff";ctx.lineWidth=2;ctx.beginPath();ctx.arc(d.x,d.y,23,0,Math.PI*2);ctx.stroke();}}
    return;
  }
  if (!b || b.type !== "fuse" || b.phase !== 4 || !b.fuseDronesSpawned) return;
  for (const d of (game.fuseDrones || [])) {
    if (d.dead || d.hp <= 0) continue;
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.angle + Math.PI / 4);
    ctx.shadowBlur = 12;
    ctx.shadowColor = COLORS.orange;
    ctx.fillStyle = COLORS.orange;
    ctx.fillRect(-d.radius * 0.72, -d.radius * 0.72, d.radius * 1.44, d.radius * 1.44);
    ctx.restore();
    const w = 22, ratio = clamp(d.hp / d.maxHp, 0, 1);
    ctx.fillStyle = "rgba(0,0,0,.7)";
    ctx.fillRect(d.x - w / 2, d.y - 17, w, 3);
    ctx.fillStyle = COLORS.orange;
    ctx.fillRect(d.x - w / 2, d.y - 17, w * ratio, 3);
  }
}

function drawFuseSummon() {
  const summons = (game.fuseSummons || []).filter(s => !s.dead && s.hp > 0);
  for (const s of summons) {
  const color = s.type === "observer" ? COLORS.violet : COLORS.pink;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.spin * 0.35);
  ctx.shadowBlur = s.hitFlash > 0 ? 28 : 17;
  ctx.shadowColor = s.hitFlash > 0 ? "#ffffff" : color;
  ctx.strokeStyle = s.hitFlash > 0 ? "#ffffff" : color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.rotate(-s.spin * 0.9);
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, s.radius + 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (s.type === "observer") {
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
      ctx.lineTo(Math.cos(a) * (s.radius - 2), Math.sin(a) * (s.radius - 2));
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -s.radius + 3);
    ctx.lineTo(s.radius - 4, 0);
    ctx.lineTo(0, s.radius - 3);
    ctx.lineTo(-s.radius + 4, 0);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();

  const w = 74, ratio = clamp(s.hp / s.maxHp, 0, 1);
  ctx.fillStyle = "rgba(0,0,0,.78)";
  ctx.fillRect(s.x - w / 2, s.y - s.radius - 25, w, 5);
  ctx.fillStyle = color;
  ctx.fillRect(s.x - w / 2, s.y - s.radius - 25, w * ratio, 5);
  ctx.font = "11px monospace";
  ctx.textAlign = "center";
  ctx.fillStyle = color;
  ctx.fillText(`${s.name} ${Math.ceil(s.hp)}/${s.maxHp}`, s.x, s.y - s.radius - 31);
  }
}

function drawBoss() {
  const b = game.boss;
  if (!b || b.type === "rogue-wave-anchor") return;

  // 折射·幻灵的四枚虚影既是视觉残像，也是 combat.js 中对应的真实受击区域。
  if (b.type === "refraction-phantom") {
    const t = game.elapsed * 0.72;
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 4; i++) {
      const a = t + i * Math.PI / 2;
      const ex = b.x + Math.cos(a) * (27 + Math.sin(t * 1.7 + i) * 1.8);
      const ey = b.y + Math.sin(a) * (21 + Math.cos(t * 1.4 + i) * 1.5);
      const pulse = .78 + .22 * Math.sin(game.elapsed * 5 + i * 1.4);
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(-a * .35 + game.elapsed * (i % 2 ? -.5 : .5));
      ctx.globalAlpha = (b.beaconStealth > 0 ? .30 : .62) * pulse;
      ctx.shadowColor = i % 2 ? "#9e7cff" : "#d8caff"; ctx.shadowBlur = 15;
      ctx.fillStyle = "rgba(161,126,255,.22)"; ctx.strokeStyle = i % 2 ? "#a98cff" : "#e8ddff"; ctx.lineWidth = 1.35;
      ctx.beginPath(); ctx.moveTo(0,-10); ctx.lineTo(7,0); ctx.lineTo(0,10); ctx.lineTo(-7,0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.globalAlpha *= .78; ctx.beginPath(); ctx.moveTo(0,-6); ctx.lineTo(4,0); ctx.lineTo(0,6); ctx.lineTo(-4,0); ctx.closePath(); ctx.stroke();
      ctx.strokeStyle = "rgba(222,207,255,.8)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0,0,14,game.elapsed*1.8,game.elapsed*1.8+Math.PI*.72); ctx.stroke();
      ctx.restore();
    }
    // 细弱的折射连线提示虚影属于同一个本体，不会被误认为四个独立敌人。
    ctx.globalAlpha = .18; ctx.strokeStyle = "#bca4ff"; ctx.lineWidth = 1; ctx.setLineDash([3,6]);
    ctx.beginPath(); ctx.ellipse(b.x,b.y,31,24,0,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(b.x, b.y);
  if(b.type.startsWith("refraction-")){
    // 折射体 BOSS 与玩家单位保持接近的视觉尺寸。
    // 年兽使用独立的大型四足神兽模型；其余折射体沿用各自原有比例。
    const refractionScale = b.type==="refraction-judge" ? 0.82 : b.type==="refraction-nian" ? 0.92 : 0.36;
    ctx.scale(refractionScale, refractionScale);
    const palette=b.type==="refraction-judge"?["#b99b5c","#fff0bd"]:b.type==="refraction-prism"?["#72eaff","#d4fbff"]:b.type==="refraction-comet"?["#b58aff","#f0d7ff"]:b.type==="refraction-mechanist"?["#ff9c61","#ffe0b8"]:b.type==="refraction-nian"?["#d94a35","#ffd17a"]:["#9b7cff","#e5d8ff"];
    if(b.type==="refraction-phantom"&&(b.beaconStealth||0)>0)ctx.globalAlpha=.28;
    ctx.rotate(Math.sin(game.elapsed*1.7)*.08);ctx.shadowColor=palette[0];ctx.shadowBlur=22;ctx.fillStyle=palette[0];ctx.strokeStyle=palette[1];ctx.lineWidth=2;
    if(b.type==="refraction-judge"){
      const stun=(b.judgeStun||0)>0, sin=b.judgeSin||0;
      ctx.globalAlpha=stun?.82:1;
      // Colossal judge chassis: crown, broad mantle, layered breastplate, hanging chains and core.
      ctx.save();ctx.rotate(Math.sin(game.elapsed*.55)*.025);
      ctx.fillStyle="#171722";ctx.strokeStyle="#b99b5c";ctx.lineWidth=3;
      ctx.beginPath();ctx.moveTo(0,-78);ctx.lineTo(42,-57);ctx.lineTo(66,-22);ctx.lineTo(58,38);ctx.lineTo(27,69);ctx.lineTo(0,82);ctx.lineTo(-27,69);ctx.lineTo(-58,38);ctx.lineTo(-66,-22);ctx.lineTo(-42,-57);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#34303a";ctx.strokeStyle="#e3c982";ctx.lineWidth=2;
      for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(side*35,-42);ctx.lineTo(side*78,-25);ctx.lineTo(side*91,8);ctx.lineTo(side*62,31);ctx.lineTo(side*42,4);ctx.closePath();ctx.fill();ctx.stroke();ctx.strokeStyle="#fff0bd";ctx.beginPath();ctx.moveTo(side*54,-26);ctx.lineTo(side*82,2);ctx.stroke();ctx.strokeStyle="#e3c982";}
      // Crown-like judicial halo
      ctx.strokeStyle="#f0d99a";ctx.lineWidth=4;ctx.shadowColor="#e6c77e";ctx.shadowBlur=20;ctx.beginPath();ctx.ellipse(0,-68,58,20,0,Math.PI,Math.PI*2);ctx.stroke();
      for(let i=0;i<7;i++){const x=(i-3)*15;ctx.beginPath();ctx.moveTo(x,-82);ctx.lineTo(x,-99-(i%2)*9);ctx.lineTo(x+5,-82);ctx.stroke();}
      // faceplate
      ctx.fillStyle="#090b13";ctx.strokeStyle="#e9d59b";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-26,-43);ctx.lineTo(0,-58);ctx.lineTo(26,-43);ctx.lineTo(20,-12);ctx.lineTo(0,-2);ctx.lineTo(-20,-12);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#ff5c66";ctx.shadowColor="#ff5265";ctx.shadowBlur=18;ctx.fillRect(-13,-34,26,4);
      // large chest core and cross insignia
      ctx.shadowColor="#f0cf7e";ctx.shadowBlur=24;ctx.fillStyle="#d4b36a";ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(24,18);ctx.lineTo(0,48);ctx.lineTo(-24,18);ctx.closePath();ctx.fill();
      ctx.strokeStyle="#fff2c5";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,2);ctx.lineTo(0,37);ctx.moveTo(-13,17);ctx.lineTo(13,17);ctx.stroke();
      // hanging chains
      ctx.shadowBlur=0;ctx.strokeStyle="#a98b50";ctx.lineWidth=2;for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(side*34,34);for(let j=0;j<5;j++)ctx.lineTo(side*(34+j*2),45+j*7);ctx.stroke();}
      ctx.restore();
      //罪孽冠环，20 层时裂解闪烁
      ctx.save();ctx.rotate(game.elapsed*(stun?-.35:.42));ctx.strokeStyle=stun?"#fff0bd":"#d5b76f";ctx.lineWidth=2.5;ctx.globalAlpha=.65;ctx.beginPath();ctx.ellipse(0,0,104,91,0,0,Math.PI*2);ctx.stroke();
      for(let i=0;i<20;i++){const a=i*Math.PI/10;ctx.globalAlpha=i<sin?.95:.16;ctx.fillStyle=i<sin?"#ff6b72":"#d8c48e";ctx.beginPath();ctx.arc(Math.cos(a)*104,Math.sin(a)*91,3.3,0,Math.PI*2);ctx.fill();}ctx.restore();
    }
    else if(b.type==="refraction-prism"){ctx.beginPath();ctx.moveTo(0,-38);ctx.lineTo(29,0);ctx.lineTo(0,38);ctx.lineTo(-29,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(0,-25);ctx.lineTo(0,25);ctx.moveTo(-19,0);ctx.lineTo(19,0);ctx.stroke();}
    else if(b.type==="refraction-comet"){ctx.beginPath();ctx.moveTo(0,-36);ctx.lineTo(30,25);ctx.lineTo(0,14);ctx.lineTo(-30,25);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.ellipse(0,0,43,13,game.elapsed*.7,0,Math.PI*2);ctx.stroke();}
    else if(b.type==="refraction-mechanist"){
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
    else if(b.type==="refraction-phantom"){
      const pulse=1+Math.sin(game.elapsed*6)*.035;
      ctx.scale(pulse,pulse);
      // 幻灵本体保持原有外接尺寸：采用悬浮面甲、双侧折刃与分层晶体核心重塑轮廓。
      ctx.fillStyle="#241b43";ctx.strokeStyle="#d9caff";ctx.lineWidth=2.2;
      ctx.beginPath();ctx.moveTo(0,-39);ctx.lineTo(17,-23);ctx.lineTo(24,-4);ctx.lineTo(17,23);ctx.lineTo(0,34);ctx.lineTo(-17,23);ctx.lineTo(-24,-4);ctx.lineTo(-17,-23);ctx.closePath();ctx.fill();ctx.stroke();
      // 左右折刃像断开的镜面翼片，不扩大主体的整体轮廓。
      for(const side of [-1,1]){ctx.save();ctx.scale(side,1);ctx.fillStyle="#59418b";ctx.strokeStyle="#c9b6ff";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(12,-13);ctx.lineTo(34,-29);ctx.lineTo(27,-3);ctx.lineTo(17,12);ctx.lineTo(12,-13);ctx.closePath();ctx.fill();ctx.stroke();ctx.strokeStyle="#f0eaff";ctx.globalAlpha=.75;ctx.beginPath();ctx.moveTo(17,-10);ctx.lineTo(29,-23);ctx.lineTo(22,-3);ctx.stroke();ctx.restore();}
      // 面甲与竖向能量视窗
      ctx.fillStyle="#100d20";ctx.strokeStyle="#9e83e8";ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(-13,-14);ctx.lineTo(0,-23);ctx.lineTo(13,-14);ctx.lineTo(10,-1);ctx.lineTo(-10,-1);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#f2eaff";ctx.shadowBlur=13;ctx.shadowColor="#c5aaff";ctx.fillRect(-7,-11,14,2.5);
      // 胸前折射核心与两层错位晶片
      ctx.shadowBlur=18;ctx.shadowColor="#a98aff";ctx.fillStyle="#b99aff";ctx.beginPath();ctx.moveTo(0,-2);ctx.lineTo(10,10);ctx.lineTo(0,23);ctx.lineTo(-10,10);ctx.closePath();ctx.fill();
      ctx.strokeStyle="#fff5ff";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,1);ctx.lineTo(0,19);ctx.moveTo(-7,10);ctx.lineTo(7,10);ctx.stroke();
      ctx.globalAlpha=.7;ctx.strokeStyle="#a98aff";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-18,18);ctx.lineTo(-10,28);ctx.lineTo(0,32);ctx.lineTo(10,28);ctx.lineTo(18,18);ctx.stroke();
      // 小型悬浮棱片与核心脉冲
      for(let i=0;i<3;i++){const a=game.elapsed*1.1+i*Math.PI*2/3;const x=Math.cos(a)*19,y=Math.sin(a)*20;ctx.globalAlpha=.65;ctx.fillStyle="#d7c7ff";ctx.beginPath();ctx.moveTo(x,y-3);ctx.lineTo(x+3,y);ctx.lineTo(x,y+3);ctx.lineTo(x-3,y);ctx.closePath();ctx.fill();}
    }
    else if(b.type==="refraction-nian"){
      // NIAN REBUILD: a grounded, long-bodied guardian beast with a distinct lion-dragon profile.
      // The silhouette is deliberately asymmetric and angular; no mascot-like round face or detached limbs.
      const t=game.elapsed, stunned=(b.nianStun||0)>0, hit=(b.hitFlash||0)>0;
      const leap=b.nianJump?Math.sin(clamp(1-(b.nianJump.t||0)/.52,0,1)*Math.PI):0;
      const charge=b.nianSkillState==="ultimate-charge"||b.nianSkillState==="ultimate";
      ctx.save();ctx.translate(0,-leap*48+Math.sin(t*2.1)*1.4);
      // Long flame tail, behind the body.
      ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
      ctx.strokeStyle="#160e16";ctx.lineWidth=22;ctx.beginPath();ctx.moveTo(-48,8);ctx.bezierCurveTo(-91,18,-103,-8,-91,-35);ctx.bezierCurveTo(-82,-55,-104,-69,-119,-61);ctx.stroke();
      ctx.strokeStyle="#7d2028";ctx.lineWidth=15;ctx.beginPath();ctx.moveTo(-48,8);ctx.bezierCurveTo(-91,18,-103,-8,-91,-35);ctx.bezierCurveTo(-82,-55,-104,-69,-119,-61);ctx.stroke();
      ctx.strokeStyle="#f04a35";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-83,-17);ctx.quadraticCurveTo(-112,-45,-120,-61);ctx.stroke();
      ctx.fillStyle="#ff9a48";ctx.shadowColor="#ff4a2d";ctx.shadowBlur=20;ctx.beginPath();ctx.moveTo(-118,-59);ctx.quadraticCurveTo(-142,-82,-128,-103);ctx.quadraticCurveTo(-121,-86,-103,-91);ctx.quadraticCurveTo(-101,-71,-118,-59);ctx.fill();ctx.restore();
      // Four powerful legs, two visible near-side limbs with joint plates and hooked claws.
      for(const side of [-1,1])for(const fore of [false,true]){
        const x=side*(fore?39:-43), swing=Math.sin(t*4.3+(fore?0:Math.PI)+(side<0?0:Math.PI))*(stunned?0:2.2);
        ctx.save();ctx.translate(x,fore?14:13+swing);ctx.rotate(side*(fore?-.06:.1));
        ctx.fillStyle="#21131b";ctx.strokeStyle="#a33d32";ctx.lineWidth=2.8;ctx.beginPath();ctx.moveTo(-12,-17);ctx.lineTo(10,-20);ctx.lineTo(15,4);ctx.lineTo(11,27);ctx.lineTo(2,34);ctx.lineTo(-13,26);ctx.lineTo(-16,5);ctx.closePath();ctx.fill();ctx.stroke();
        ctx.fillStyle="#68402d";ctx.strokeStyle="#e0ad62";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-12,-9);ctx.lineTo(8,-14);ctx.lineTo(12,1);ctx.lineTo(-8,7);ctx.closePath();ctx.fill();ctx.stroke();
        for(let k=-1;k<=1;k++){ctx.fillStyle="#e8c47d";ctx.beginPath();ctx.moveTo(k*7-3,25);ctx.lineTo(k*7+3,25);ctx.lineTo(k*7+1,39);ctx.lineTo(k*7-4,34);ctx.closePath();ctx.fill();}
        ctx.restore();
      }
      // Main torso: broad shoulder, tapered haunches, dark segmented hide.
      ctx.fillStyle=hit?"#fff0d8":"#21131b";ctx.strokeStyle="#a94a35";ctx.lineWidth=3.2;ctx.beginPath();
      ctx.moveTo(-65,-13);ctx.lineTo(-55,-35);ctx.quadraticCurveTo(-36,-53,-5,-47);ctx.lineTo(31,-39);ctx.quadraticCurveTo(62,-28,61,-3);ctx.lineTo(49,24);ctx.quadraticCurveTo(16,42,-26,31);ctx.lineTo(-57,20);ctx.quadraticCurveTo(-75,8,-65,-13);ctx.closePath();ctx.fill();ctx.stroke();
      // Layered rib / belly plates create a hard, readable underside.
      for(let i=0;i<4;i++){ctx.fillStyle=i%2?"#45202a":"#60252a";ctx.strokeStyle="#b86b45";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-31+i*4,-8+i*9);ctx.quadraticCurveTo(0,2+i*8,38-i*3,-10+i*9);ctx.lineTo(27-i*3,9+i*8);ctx.quadraticCurveTo(0,19+i*8,-25+i*4,8+i*8);ctx.closePath();ctx.fill();ctx.stroke();}
      // Shoulder mantle / jagged mane fans backward, not a round mane ball.
      ctx.save();ctx.shadowColor="#ed402e";ctx.shadowBlur=charge?27:12;
      for(let i=0;i<11;i++){const x=-50+i*10, lift=Math.sin(t*5+i*.7)*(charge?5:2);ctx.fillStyle=i%4===0?"#ead4bd":i%2?"#a92b32":"#e94b35";ctx.strokeStyle="#4b1822";ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x+7,-28);ctx.lineTo(x-7,-48-lift);ctx.lineTo(x+2,-76-(i%3)*5-lift);ctx.lineTo(x+9,-57);ctx.lineTo(x+21,-46);ctx.closePath();ctx.fill();ctx.stroke();}
      ctx.restore();
      // Heavy gold shoulder guards with an angular auspicious flame engraving.
      for(const side of [-1,1]){ctx.save();ctx.translate(side*43,-24);ctx.scale(side,1);ctx.fillStyle="#50302a";ctx.strokeStyle="#e4bd77";ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(-13,-14);ctx.lineTo(-1,-32);ctx.lineTo(19,-29);ctx.lineTo(31,-10);ctx.lineTo(17,13);ctx.lineTo(-6,10);ctx.closePath();ctx.fill();ctx.stroke();ctx.strokeStyle="#ffcf7c";ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(-4,-17);ctx.quadraticCurveTo(17,-15,9,3);ctx.quadraticCurveTo(2,11,17,13);ctx.stroke();ctx.restore();}
      // Neck and predatory head point forward. Jaw is long, muzzle angular, brow heavy.
      ctx.save();ctx.translate(51,-29);ctx.rotate(Math.sin(t*2.2)*.018);
      ctx.fillStyle="#24131a";ctx.strokeStyle="#c05b3b";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-23,-19);ctx.lineTo(-11,-38);ctx.lineTo(13,-45);ctx.lineTo(37,-32);ctx.lineTo(51,-11);ctx.lineTo(43,8);ctx.lineTo(20,20);ctx.lineTo(-8,12);ctx.closePath();ctx.fill();ctx.stroke();
      // Face plate and muzzle bridge.
      ctx.fillStyle="#7c3930";ctx.strokeStyle="#e5b56b";ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(5,-31);ctx.lineTo(29,-38);ctx.lineTo(43,-21);ctx.lineTo(27,-11);ctx.lineTo(8,-14);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#170d13";ctx.beginPath();ctx.moveTo(27,-9);ctx.lineTo(52,-4);ctx.lineTo(44,13);ctx.lineTo(20,16);ctx.lineTo(11,5);ctx.closePath();ctx.fill();
      // Open jaw and fangs.
      ctx.fillStyle="#08070d";ctx.beginPath();ctx.moveTo(19,5);ctx.lineTo(47,5);ctx.lineTo(38,25);ctx.lineTo(16,18);ctx.closePath();ctx.fill();
      ctx.fillStyle="#f1dfc2";for(const x of [22,34,43]){ctx.beginPath();ctx.moveTo(x,5);ctx.lineTo(x+5,6);ctx.lineTo(x+2,17);ctx.closePath();ctx.fill();}
      // One visible slit eye under a sharp brow.
      ctx.fillStyle="#100910";ctx.beginPath();ctx.moveTo(7,-25);ctx.lineTo(29,-31);ctx.lineTo(34,-21);ctx.lineTo(12,-17);ctx.closePath();ctx.fill();ctx.fillStyle=hit?"#fff":"#ffbd4f";ctx.shadowColor="#ff4d32";ctx.shadowBlur=18;ctx.beginPath();ctx.ellipse(22,-23,7,2.7,-.18,0,Math.PI*2);ctx.fill();
      // Twin swept horns rise from the skull, with dark roots and gold tips.
      for(const side of [-1,1]){ctx.save();ctx.scale(side,1);ctx.fillStyle="#4b2926";ctx.strokeStyle="#f0ce88";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-2,-36);ctx.quadraticCurveTo(-17,-59,-39,-61);ctx.quadraticCurveTo(-23,-43,-14,-31);ctx.closePath();ctx.fill();ctx.stroke();ctx.strokeStyle="#fff0c7";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-34,-57);ctx.quadraticCurveTo(-22,-54,-17,-42);ctx.stroke();ctx.restore();}
      // Cheek whisker blades / white fur tufts.
      ctx.fillStyle="#e6d2b9";ctx.strokeStyle="#6e2930";ctx.lineWidth=1.3;for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(-13+i*4,-8+i*8);ctx.lineTo(-36-i*3,-19+i*13);ctx.lineTo(-25+i*2,8+i*7);ctx.closePath();ctx.fill();ctx.stroke();}
      ctx.restore();
      // Ember seams and ritual markings along the flanks.
      ctx.save();ctx.globalCompositeOperation="lighter";ctx.strokeStyle="#f45a38";ctx.shadowColor="#ff4c2e";ctx.shadowBlur=13;ctx.lineWidth=2.4;
      for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(side*18,-23);ctx.lineTo(side*31,-12);ctx.lineTo(side*24,2);ctx.lineTo(side*39,12);ctx.stroke();ctx.beginPath();ctx.moveTo(side*4,7);ctx.lineTo(side*12,17);ctx.lineTo(side*5,25);ctx.stroke();}
      ctx.restore();
      if(charge){ctx.save();ctx.globalCompositeOperation="lighter";ctx.strokeStyle="#ff9b49";ctx.shadowColor="#ff4a2b";ctx.shadowBlur=25;ctx.lineWidth=3;for(let i=0;i<8;i++){const x=-42+i*12;ctx.beginPath();ctx.moveTo(x,-48);ctx.quadraticCurveTo(x-12,-68-Math.sin(t*9+i)*7,x+3,-88);ctx.stroke();}ctx.restore();}
      if(stunned){ctx.save();ctx.globalAlpha=.72;ctx.strokeStyle="#ffe2a0";ctx.shadowColor="#ffd06b";ctx.shadowBlur=17;ctx.lineWidth=3;ctx.setLineDash([8,6]);ctx.beginPath();ctx.ellipse(0,2,92,55,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.restore();}
      ctx.restore();
    }
    else{ctx.beginPath();ctx.moveTo(0,-34);ctx.lineTo(25,-8);ctx.lineTo(17,30);ctx.lineTo(0,39);ctx.lineTo(-17,30);ctx.lineTo(-25,-8);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(-20,0);ctx.lineTo(20,0);ctx.moveTo(0,-23);ctx.lineTo(0,25);ctx.stroke();}
    ctx.shadowBlur=0;ctx.restore();
    if(b.type==="refraction-mechanist"){
      const purge=(b.beaconProtocolTimer||0)>0,dawn=(b.beaconRTimer||0)>0;
      if(purge||dawn){ctx.save();ctx.translate(b.x,b.y);ctx.globalCompositeOperation="lighter";const color=purge?"#ffb36b":"#f4dfb3";ctx.strokeStyle=color;ctx.shadowColor=color;ctx.shadowBlur=24;ctx.lineWidth=2.2;ctx.globalAlpha=.55+.2*Math.sin(game.elapsed*12);for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(0,0,43+i*12,28+i*8,game.elapsed*(i%2?-.9:.9)+i,0,Math.PI*1.7);ctx.stroke();}for(let i=0;i<10;i++){const a=i*Math.PI/5-game.elapsed*(purge?2:1);ctx.beginPath();ctx.moveTo(Math.cos(a)*38,Math.sin(a)*28);ctx.lineTo(Math.cos(a)*66,Math.sin(a)*52);ctx.stroke();}ctx.restore();}
      if(dawn){ctx.save();ctx.strokeStyle="#f6dfad";ctx.shadowColor="#ffb36b";ctx.shadowBlur=18;ctx.globalAlpha=.45;ctx.setLineDash([5,7]);ctx.lineWidth=1.5;for(const d of b.beaconDrones||[]){if(d.dead)continue;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(d.x,d.y);ctx.lineTo(d.x,45);ctx.stroke();}ctx.setLineDash([]);ctx.restore();}
    }
    if(b.type==="refraction-mechanist"&&(b.beaconShield||0)>0){ctx.save();ctx.strokeStyle="#8ceeff";ctx.lineWidth=3;ctx.globalAlpha=.65+.25*Math.sin(game.elapsed*12);ctx.beginPath();ctx.arc(b.x,b.y,48,0,Math.PI*2);ctx.stroke();ctx.restore();}
    if(b.type==="refraction-prism"&&b.beaconPrism){ctx.save();ctx.globalAlpha=.8;ctx.strokeStyle="#8ceeff";ctx.fillStyle="rgba(80,210,255,.16)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(b.beaconPrism.x,b.beaconPrism.y-24);ctx.lineTo(b.beaconPrism.x+22,b.beaconPrism.y);ctx.lineTo(b.beaconPrism.x,b.beaconPrism.y+24);ctx.lineTo(b.beaconPrism.x-22,b.beaconPrism.y);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
    if(b.type==="refraction-judge"){
      ctx.save();ctx.textAlign="center";ctx.font="bold 13px sans-serif";ctx.fillStyle="#f4dfaa";ctx.shadowColor="#b99b5c";ctx.shadowBlur=12;
      ctx.fillText((b.judgeStun||0)>0?`瘫痪 ${b.judgeStun.toFixed(1)}s`:`罪孽 ${b.judgeSin||0}/20`,b.x,b.y-112);
      if((b.judgeStun||0)>0){ctx.strokeStyle="#ffe9a9";ctx.lineWidth=3;ctx.globalAlpha=.7;ctx.beginPath();ctx.arc(b.x,b.y,104+Math.sin(game.elapsed*18)*5,0,Math.PI*2);ctx.stroke();}ctx.restore();
    }
    return;
  }
  if (b.type === "zero") {
    const d = b.zeroDifficulty || 1;
    const core = b.phase === 3 ? "#ff365d" : b.phase === 2 ? "#ff765f" : "#ffad72";
    const pulse = 0.88 + Math.sin(game.elapsed * 5.2) * 0.07;
    ctx.save();
    ctx.rotate(Math.sin(game.elapsed * 0.8) * 0.035);
    // rear propulsion and asymmetric mechanical arms
    ctx.shadowBlur = 0; ctx.shadowColor = core;
    ctx.fillStyle = "#29313d"; ctx.strokeStyle = "#9ba9b8"; ctx.lineWidth = 2;
    for (const side of [-1,1]) {
      ctx.save(); ctx.translate(side*31, 5); ctx.rotate(side*(0.18+Math.sin(game.elapsed*2+side)*0.05));
      ctx.fillRect(-7,-5,14,38); ctx.strokeRect(-7,-5,14,38);
      ctx.fillStyle = "#596575"; ctx.fillRect(-11,25,22,9); ctx.strokeRect(-11,25,22,9);
      ctx.restore(); ctx.fillStyle = "#29313d";
    }
    ctx.fillStyle = "#374352"; ctx.beginPath(); ctx.moveTo(-24,-22); ctx.lineTo(22,-22); ctx.lineTo(31,8); ctx.lineTo(20,29); ctx.lineTo(-20,29); ctx.lineTo(-31,8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#596575"; ctx.beginPath(); ctx.moveTo(-17,-29); ctx.lineTo(17,-29); ctx.lineTo(22,-14); ctx.lineTo(-22,-14); ctx.closePath(); ctx.fill(); ctx.stroke();
    // sensor slit and exposed core
    ctx.fillStyle = "#101722"; ctx.fillRect(-15,-9,30,9);
    ctx.fillStyle = core; ctx.shadowBlur = 0; ctx.shadowColor = core; ctx.fillRect(-11,-7,22,3);
    ctx.beginPath(); ctx.arc(0,10,10*pulse,0,Math.PI*2); ctx.fillStyle = core; ctx.fill();
    ctx.fillStyle = "#fff1df"; ctx.beginPath(); ctx.arc(0,10,3.2,0,Math.PI*2); ctx.fill();
    // back thrusters
    ctx.shadowBlur = 0; ctx.shadowColor = "#ff7b55"; ctx.fillStyle = "#ff8c62";
    for (const side of [-1,1]) { ctx.beginPath(); ctx.moveTo(side*12,25); ctx.lineTo(side*19,25); ctx.lineTo(side*16,39+Math.sin(game.elapsed*16+side)*3); ctx.closePath(); ctx.fill(); }
    // orbiting armor plates
    ctx.shadowBlur = 0; ctx.strokeStyle = core; ctx.lineWidth = 2;
    for(let i=0;i<4;i++){const a=game.elapsed*(i%2?-.8:1)+i*Math.PI/2;ctx.save();ctx.rotate(a);ctx.strokeRect(-3,-54,6,12);ctx.fillStyle="#9ba9b8";ctx.fillRect(-4,-52,8,5);ctx.restore();}
    if (b.phase === 3) { ctx.globalAlpha=.55+.35*Math.sin(game.elapsed*12);ctx.strokeStyle="#ff365d";ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,57+Math.sin(game.elapsed*8)*4,0,Math.PI*2);ctx.stroke(); }
    ctx.restore();
    const w=90, ratio=clamp(b.hp/b.maxHp,0,1);ctx.fillStyle="rgba(0,0,0,.78)";ctx.fillRect(-w/2,-72, w,5);ctx.fillStyle=core;ctx.fillRect(-w/2,-72,w*ratio,5);
    ctx.font="bold 11px monospace";ctx.textAlign="center";ctx.fillStyle="#f4e7e5";ctx.fillText(`ZERO · ${Math.ceil(b.hp).toLocaleString()}`,0,-79);
    ctx.restore(); return;
  }
  if (game.bossDying) {
    const duration = b.type === "zero" ? 3.25 : 1.9;
    const progress = clamp(1 - (game.bossDeathTimer || 0) / duration, 0, 1);
    ctx.globalAlpha = b.type === "zero" ? Math.max(0, 1-progress*1.25) : 1-progress;
    if (b.type === "zero") { ctx.rotate(progress * 2.8); const scale=Math.max(.04,1-progress*.96);ctx.scale(scale,scale); }
    else { ctx.rotate(progress * 1.5); const scale = 1 + progress * 1.4; ctx.scale(scale, scale); }
  } else if (b.type === "stalker" && b.transition === "stalker_warp") {
    // 跃迁阶段保持可见，短暂闪烁表现空间不稳定，而不是整段隐身。
    ctx.globalAlpha = 0.58 + 0.32 * Math.abs(Math.sin(game.elapsed * 15));
  }

  // 大招充能时，绘制粒子环向内汇聚
  if (b.transition === "charge") {
    const progress = 1 - b.transitionTimer / 2.4;
    const radius = 100 - progress * 60;

    ctx.strokeStyle = COLORS.violet;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.7;

    ctx.beginPath();
    ctx.arc(
      0,
      0,
      radius,
      0,
      Math.PI * 2
    );
    ctx.stroke();

    for (let i = 0; i < 12; i++) {
      const a =
        game.elapsed * 2.8 +
        i * Math.PI * 2 / 12;

      const r = radius + Math.sin(game.elapsed * 8 + i) * 5;

      ctx.fillStyle = COLORS.violet;
      ctx.shadowBlur = 12;
      ctx.shadowColor = COLORS.violet;

      ctx.beginPath();
      ctx.arc(
        Math.cos(a) * r,
        Math.sin(a) * r,
        3,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  // 环形弹幕阶段：明显的无敌能量护盾
  if (b.transition === "rings") {
    ctx.strokeStyle = COLORS.violet;
    ctx.lineWidth = 3;
    ctx.shadowBlur = 22;
    ctx.shadowColor = COLORS.violet;

    ctx.beginPath();
    ctx.arc(
      0,
      0,
      56 + Math.sin(game.elapsed * 10) * 4,
      0,
      Math.PI * 2
    );
    ctx.stroke();

    ctx.shadowBlur = 0;
  }

  if (b.type === "stalker" && b.stalkerState === "charge") {
    ctx.strokeStyle = COLORS.pink;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, 58 + Math.sin(game.elapsed * 24) * 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const bossColor = b.type === "stalker" ? COLORS.cyan : b.type === "fuse" ? (b.fuseShutdown ? COLORS.cyan : COLORS.orange) : COLORS.violet;
  ctx.rotate(b.spin * 0.35);

  ctx.shadowBlur = b.hitFlash > 0 ? 30 : 18;
  ctx.shadowColor = b.hitFlash > 0 ? COLORS.cyan : bossColor;

  ctx.strokeStyle = b.hitFlash > 0 ? "#eaffff" : bossColor;

  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.stroke();

  ctx.rotate(-b.spin * 0.8);

  ctx.setLineDash([7, 5]);

  ctx.beginPath();
  ctx.arc(0, 0, 45, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([]);

  ctx.rotate(b.spin * 0.45);

  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(21, 0);
  ctx.lineTo(0, 24);
  ctx.lineTo(-21, 0);
  ctx.closePath();

  ctx.fillStyle = b.hitFlash > 0 ? "#eaffff" : (b.type === "stalker" ? "#3cbfd8" : b.type === "fuse" ? "#d98a45" : "#9b6ce7");

  ctx.fill();

  ctx.fillStyle = "#211535";
  ctx.fillRect(-5, -5, 10, 10);

  ctx.restore();
}

// ============================================================
// 绘制小怪
// ============================================================


function drawJudgeCrosses(){
  for(const c of game.judgeCrosses||[]){if(c.dead)continue;ctx.save();ctx.translate(c.x,c.y);ctx.rotate(Math.sin(game.elapsed*1.2+c.spin)*.035);ctx.shadowColor=c.hitFlash>0?'#fff5c9':'#d9b86e';ctx.shadowBlur=c.hitFlash>0?22:13;ctx.fillStyle='#27232b';ctx.strokeStyle='#e6ca83';ctx.lineWidth=2.4;
    ctx.fillRect(-7,-28,14,56);ctx.fillRect(-23,-13,46,13);ctx.strokeRect(-7,-28,14,56);ctx.strokeRect(-23,-13,46,13);
    ctx.fillStyle='#e2c477';ctx.beginPath();ctx.arc(0,0,5,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff0bf';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(0,-22);ctx.lineTo(0,23);ctx.moveTo(-17,-7);ctx.lineTo(17,-7);ctx.stroke();
    ctx.shadowBlur=0;ctx.fillStyle='rgba(8,8,14,.8)';ctx.fillRect(-25,34,50,5);ctx.fillStyle='#e4c579';ctx.fillRect(-25,34,50*Math.max(0,c.hp/c.maxHp),5);ctx.restore();
  }
}

function drawMinions() {
  for (const m of game.minions) {
    const enemyColor = m.color || COLORS.orange;
    if (m.spawnTimer > 0) {
      const progress = 1 - m.spawnTimer / (m.spawnDuration || 0.72);
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.65 * Math.abs(Math.sin(game.elapsed * 15));
      ctx.strokeStyle = enemyColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(m.x, m.y, m.radius * (0.5 + progress), Math.max(4, m.radius * 0.22), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius * (0.45 + progress * 0.55), -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = enemyColor;
      ctx.font = "10px monospace";
      ctx.textAlign = "center";
      ctx.fillText("INCOMING", m.x, m.y - m.radius - 16);
      ctx.restore();
      continue;
    }
    ctx.save();
    ctx.translate(m.x, m.y);
    if(game.boss?.type==="refraction-judge"&&(m.sin||0)>0){const sin=Math.min(20,m.sin||0);ctx.save();ctx.translate(0,-m.radius-18);ctx.fillStyle=sin>=16?"#ff6b78":"#e5c77e";ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=7;ctx.font="bold 10px sans-serif";ctx.textAlign="center";ctx.fillText(`罪 ${sin}/20`,0,0);ctx.restore();}
    if(game.character==="judge"&&(m.judgeSin||0)>0){
      const sin=Math.min(10,m.judgeSin||0), full=sin>=10, yy=-m.radius-17;
      ctx.save();ctx.translate(0, yy);ctx.globalAlpha=.96;
      // 旅者风格：悬浮小型状态胶囊 + 细刻度，锚定在怪物头顶。
      ctx.shadowBlur=full?12:5;ctx.shadowColor=full?"#ff5c78":"#a99aff";
      ctx.fillStyle=full?"rgba(55,12,30,.92)":"rgba(24,22,42,.86)";
      ctx.strokeStyle=full?"#ff6c86":"rgba(176,161,255,.78)";ctx.lineWidth=1;
      ctx.beginPath();ctx.roundRect(-21,-8,42,16,7);ctx.fill();ctx.stroke();
      ctx.shadowBlur=0;ctx.fillStyle=full?"#fff0f3":"#e7e0ff";ctx.font="bold 10px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(`✦ ${sin}/10`,0,0);
      ctx.globalAlpha=.9;
      for(let i=0;i<10;i++){ctx.fillStyle=i<sin?(full?"#ff6d86":"#b6a4ff"):"rgba(255,255,255,.13)";ctx.fillRect(-19+i*3.9,10,2.8,2);}
      if(full){ctx.globalAlpha=.75+Math.sin(game.elapsed*18)*.25;ctx.strokeStyle="#ff9caf";ctx.beginPath();ctx.arc(0,0,25+Math.sin(game.elapsed*9)*2,0,Math.PI*2);ctx.stroke();}
      ctx.restore();}
    ctx.shadowBlur = 13;
    ctx.shadowColor = enemyColor;
    ctx.fillStyle = enemyColor;
    if (m.type === "endlessBoss") {
      ctx.rotate(game.elapsed*.22);ctx.globalCompositeOperation="lighter";ctx.strokeStyle="#ffd2ff";ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,m.radius+10+Math.sin(game.elapsed*5)*4,0,Math.PI*2);ctx.stroke();ctx.rotate(-game.elapsed*.48);ctx.fillStyle="#4a245d";ctx.beginPath();for(let i=0;i<12;i++){const a=i*Math.PI/6,r=m.radius*(i%2?0.78:1.08);if(i===0)ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);else ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}ctx.closePath();ctx.fill();ctx.strokeStyle="#ffd8ff";ctx.lineWidth=2.5;ctx.stroke();ctx.fillStyle="#fff2ff";ctx.beginPath();ctx.arc(0,0,9+Math.sin(game.elapsed*8)*2,0,Math.PI*2);ctx.fill();
    } else if (m.type === "zeroDrone") {
      const a=game.elapsed*2.8+m.age; ctx.rotate(a);
      ctx.fillStyle="#34404d";ctx.strokeStyle="#ffb29b";ctx.lineWidth=1.8;
      ctx.beginPath();ctx.moveTo(0,-m.radius);ctx.lineTo(m.radius*.72,-4);ctx.lineTo(m.radius,0);ctx.lineTo(m.radius*.72,4);ctx.lineTo(0,m.radius);ctx.lineTo(-m.radius*.72,4);ctx.lineTo(-m.radius,0);ctx.lineTo(-m.radius*.72,-4);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#ff765f";ctx.shadowBlur=15;ctx.shadowColor="#ff765f";ctx.beginPath();ctx.arc(0,0,4.2,0,Math.PI*2);ctx.fill();
      for(const side of [-1,1]){ctx.fillStyle="#ffad8d";ctx.fillRect(side*8-2,-3,8,6);}
    } else if (["prismWarden","riftHerald","shadeHound","nullCartographer","meltdownSeed","selfExploder","cartographerPen","penSpirit","prismTower"].includes(m.type)) {
      ctx.beginPath();
      if (m.type === "prismWarden") {
        ctx.moveTo(0,-m.radius); ctx.lineTo(m.radius*.92,-m.radius*.18); ctx.lineTo(m.radius*.68,m.radius*.8); ctx.lineTo(-m.radius*.68,m.radius*.8); ctx.lineTo(-m.radius*.92,-m.radius*.18); ctx.closePath(); ctx.fill();
        const towers=(m.prismTowers||[]).filter(t=>t&&!t.dead&&t.hp>0).length;ctx.strokeStyle=towers?"#d8fbff":"#fff2b3";ctx.lineWidth=2;ctx.stroke();
        ctx.fillStyle="#eaffff";ctx.beginPath();ctx.arc(0,0,m.radius*.28,0,Math.PI*2);ctx.fill();ctx.font="bold 9px sans-serif";ctx.textAlign="center";ctx.fillText(`${towers}/4`,0,3);
      } else if (m.type === "selfExploder") {
        const pulse=m.exploding?1+Math.sin(game.elapsed*25)*.12:1;
        ctx.rotate(game.elapsed*1.4);ctx.scale(pulse,pulse);ctx.beginPath();ctx.moveTo(0,-m.radius*1.35);ctx.lineTo(m.radius*.78,-m.radius*.45);ctx.lineTo(m.radius*1.1,m.radius*.6);ctx.lineTo(0,m.radius*1.25);ctx.lineTo(-m.radius*1.1,m.radius*.6);ctx.lineTo(-m.radius*.78,-m.radius*.45);ctx.closePath();ctx.fill();ctx.strokeStyle="#ffe1c8";ctx.lineWidth=1.7;ctx.stroke();
        ctx.fillStyle="#fff0d7";ctx.beginPath();ctx.arc(0,0,m.radius*.32,0,Math.PI*2);ctx.fill();
        if(m.exploding){ctx.strokeStyle="#ffb29a";ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(0,0,m.radius+8+Math.sin(game.elapsed*20)*3,0,Math.PI*2);ctx.stroke();}
      } else if (m.type === "cartographerPen") {
        ctx.rotate(m.penSide==="left"?-.28:.28);ctx.fillStyle=m.color;ctx.beginPath();ctx.moveTo(0,-m.radius*1.6);ctx.lineTo(m.radius*.42,m.radius*.75);ctx.lineTo(0,m.radius*1.2);ctx.lineTo(-m.radius*.42,m.radius*.75);ctx.closePath();ctx.fill();ctx.strokeStyle="#f1f7ff";ctx.lineWidth=1.6;ctx.stroke();ctx.fillStyle="#1c2d4c";ctx.beginPath();ctx.arc(0,-m.radius*.3,3.2,0,Math.PI*2);ctx.fill();
      } else if (m.type === "penSpirit") {
        ctx.rotate(game.elapsed*2.1);ctx.beginPath();ctx.moveTo(0,-m.radius*1.3);ctx.lineTo(m.radius*.8,0);ctx.lineTo(0,m.radius*1.3);ctx.lineTo(-m.radius*.8,0);ctx.closePath();ctx.fill();ctx.strokeStyle="#f1f7ff";ctx.lineWidth=1.5;ctx.stroke();ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(0,0,2.2,0,Math.PI*2);ctx.fill();
      } else if (m.type === "prismTower") {
        ctx.rotate(Math.PI/4+game.elapsed*.12);ctx.fillStyle="#17384a";ctx.fillRect(-m.radius*.72,-m.radius*.72,m.radius*1.44,m.radius*1.44);ctx.strokeStyle="#bdf7ff";ctx.lineWidth=2;ctx.strokeRect(-m.radius*.72,-m.radius*.72,m.radius*1.44,m.radius*1.44);ctx.fillStyle="#8ef0ff";ctx.fillRect(-3,-m.radius*.95,6,m.radius*1.9);ctx.fillRect(-m.radius*.95,-3,m.radius*1.9,6);
      } else if (m.type === "shadeHound") {
        ctx.moveTo(m.radius*1.18,0);ctx.lineTo(m.radius*.15,-m.radius*.28);ctx.lineTo(-m.radius*.72,-m.radius*.86);ctx.lineTo(-m.radius*.48,-m.radius*.18);ctx.lineTo(-m.radius*.9,0);ctx.lineTo(-m.radius*.48,m.radius*.18);ctx.lineTo(-m.radius*.72,m.radius*.86);ctx.lineTo(m.radius*.15,m.radius*.28);ctx.closePath();ctx.fill();
        ctx.strokeStyle="#ffe2eb";ctx.lineWidth=2;ctx.stroke();ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(m.radius*.35,-m.radius*.16,2.2,0,Math.PI*2);ctx.arc(m.radius*.35,m.radius*.16,2.2,0,Math.PI*2);ctx.fill();
        if(m.houndState==="charge"){ctx.strokeStyle="#ffb5c9";ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,m.radius+13,0,Math.PI*2);ctx.stroke();}
      } else if (m.type === "meltdownSeed") {
        const pulse=.82+Math.sin(game.elapsed*5)*.08;
        ctx.rotate(game.elapsed*.18);ctx.beginPath();for(let i=0;i<12;i++){const a=i*Math.PI/6,r=m.radius*(i%2?pulse*.72:pulse*1.08);if(i===0)ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);else ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}ctx.closePath();ctx.fill();ctx.strokeStyle="#ffe1a8";ctx.lineWidth=2;ctx.stroke();
        ctx.fillStyle="#672b1d";ctx.beginPath();ctx.arc(0,0,m.radius*.48,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#fff0b0";ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,m.radius*.34,game.elapsed,game.elapsed+Math.PI*1.45);ctx.stroke();
        for(let i=0;i<4;i++){const a=game.elapsed*.7+i*Math.PI/2;ctx.strokeStyle="#ffcf82";ctx.beginPath();ctx.moveTo(Math.cos(a)*m.radius*.8,Math.sin(a)*m.radius*.8);ctx.lineTo(Math.cos(a)*(m.radius+8),Math.sin(a)*(m.radius+8));ctx.stroke();}
      } else if (m.type === "nullCartographer") {
        if(m.cartoVulnerable){ctx.globalAlpha=.65+.25*Math.sin(game.elapsed*18);ctx.strokeStyle="#fff0bd";ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,m.radius+12,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;}
        ctx.rotate(game.elapsed*.2);ctx.rect(-m.radius*.62,-m.radius*.62,m.radius*1.24,m.radius*1.24);ctx.fill();
        ctx.strokeStyle="#dce7ff";ctx.lineWidth=2;ctx.stroke();
        ctx.rotate(-game.elapsed*.4);ctx.strokeStyle="#dce7ff";ctx.beginPath();ctx.moveTo(-m.radius*.9,0);ctx.lineTo(m.radius*.9,0);ctx.moveTo(0,-m.radius*.9);ctx.lineTo(0,m.radius*.9);ctx.stroke();
        ctx.strokeStyle="rgba(119,167,255,.9)";ctx.lineWidth=2;ctx.strokeRect(-m.radius*1.22,-m.radius*1.22,m.radius*2.44,m.radius*2.44);
        ctx.fillStyle="#eaf2ff";for(let i=0;i<4;i++){ctx.fillRect((i%2?1:-1)*m.radius*.72-2,(i<2?-1:1)*m.radius*.72-2,4,4);}
      } else if (m.type === "riftHerald") {
        ctx.rotate(game.elapsed*.25);ctx.beginPath();ctx.moveTo(0,-m.radius);ctx.lineTo(m.radius*.62,-m.radius*.38);ctx.lineTo(m.radius*.78,m.radius*.42);ctx.lineTo(0,m.radius*.82);ctx.lineTo(-m.radius*.78,m.radius*.42);ctx.lineTo(-m.radius*.62,-m.radius*.38);ctx.closePath();ctx.fill();
        ctx.strokeStyle="#f0ddff";ctx.lineWidth=2;ctx.stroke();
        ctx.strokeStyle="#d4a7ff";ctx.beginPath();ctx.ellipse(0,0,m.radius*1.42,m.radius*.48,game.elapsed*.7,0,Math.PI*2);ctx.stroke();
        ctx.beginPath();ctx.ellipse(0,0,m.radius*.48,m.radius*1.35,-game.elapsed*.55,0,Math.PI*2);ctx.stroke();
        for(let k=0;k<4;k++){const a=game.elapsed*1.4+k*Math.PI/2;ctx.beginPath();ctx.moveTo(Math.cos(a)*(m.radius*.55),Math.sin(a)*(m.radius*.55));ctx.lineTo(Math.cos(a)*(m.radius+8),Math.sin(a)*(m.radius+8));ctx.stroke();ctx.beginPath();ctx.arc(Math.cos(a)*(m.radius+8),Math.sin(a)*(m.radius+8),3.5,0,Math.PI*2);ctx.fillStyle="#f3e6ff";ctx.fill();}
      } else { ctx.arc(0,0,m.radius,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#e6d7ff";ctx.stroke(); }
    } else if (m.type === "spikeTurret") {
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-m.radius * .8, -m.radius * .8, m.radius * 1.6, m.radius * 1.6);
      ctx.strokeStyle = "rgba(255,255,255,.8)";
      ctx.strokeRect(-m.radius * .8, -m.radius * .8, m.radius * 1.6, m.radius * 1.6);
    } else if (m.type === "pulseCrawler" || m.type === "splinterMine") {
      ctx.beginPath(); ctx.arc(0, 0, m.radius, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 0, m.radius + 3 + Math.sin(game.elapsed * 5) * 1.5, 0, Math.PI * 2); ctx.stroke();
    } else if (m.type === "aegisWeaver") {
      ctx.beginPath(); ctx.moveTo(0, -m.radius); ctx.lineTo(m.radius, 0); ctx.lineTo(0, m.radius); ctx.lineTo(-m.radius, 0); ctx.closePath(); ctx.fill();
      if (m.shield) { ctx.strokeStyle = "#a8f0ff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, m.radius + 5, 0, Math.PI * 2); ctx.stroke(); }
    } else {
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-m.radius * .7, -m.radius * .7, m.radius * 1.4, m.radius * 1.4);
    }

    ctx.restore();

    if (m.isElite) {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(game.elapsed * (m.type === "shadeHound" ? -0.9 : 0.45));
      ctx.strokeStyle = enemyColor;
      ctx.globalAlpha = 0.8;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, m.radius + 8 + Math.sin(game.elapsed * 3) * 2, 0.25, Math.PI * 1.75);
      ctx.stroke();
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (m.radius + 3), Math.sin(a) * (m.radius + 3));
        ctx.lineTo(Math.cos(a) * (m.radius + 12), Math.sin(a) * (m.radius + 12));
        ctx.stroke();
      }
      ctx.restore();
    }

    // 小怪生命条
    const barWidth = m.isBoss ? 190 : m.isElite ? 142 : (m.isElitePart ? 58 : (m.radius > 18 ? 64 : 28));
    const ratio = clamp(m.hp / m.maxHp, 0, 1);

    const barY = m.y - (m.isBoss ? m.radius + 25 : m.isElite ? m.radius + 18 : m.isElitePart ? m.radius + 12 : 19);
    ctx.fillStyle = "rgba(0,0,0,.78)";
    ctx.fillRect(m.x - barWidth / 2, barY, barWidth, (m.isBoss || m.isElite || m.isElitePart) ? 7 : 4);
    ctx.fillStyle = m.color || COLORS.orange;
    ctx.fillRect(m.x - barWidth / 2, barY, barWidth * ratio, (m.isBoss || m.isElite || m.isElitePart) ? 7 : 4);
    if (m.isBoss || m.isElite || m.isElitePart) {
      ctx.fillStyle = "#f3f6ff";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.font = "bold 13px sans-serif";
      ctx.shadowBlur = 8; ctx.shadowColor = enemyColor;
      ctx.fillText(m.name, m.x, m.y - m.radius - (m.isBoss ? 34 : m.isElite ? 25 : 17));
    }
  }
}

// ============================================================
// 绘制子弹
// ============================================================

function drawIllusionClones() {
  for(const c of (game.illusionClones||[])){ctx.save();ctx.globalAlpha=.45+.25*Math.sin(game.elapsed*12+c.seed);ctx.translate(c.x,c.y);ctx.rotate(c.angle*.25);ctx.shadowBlur=20;ctx.shadowColor="#9d82ff";ctx.fillStyle="#9d82ff";ctx.strokeStyle="#e4dcff";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,-c.radius*1.8);ctx.lineTo(c.radius,-c.radius*.25);ctx.lineTo(c.radius*.55,c.radius*1.2);ctx.lineTo(-c.radius*.55,c.radius*1.2);ctx.lineTo(-c.radius,-c.radius*.25);ctx.closePath();ctx.fill();ctx.stroke();ctx.globalAlpha=.8;ctx.strokeStyle="#c9baff";ctx.beginPath();ctx.arc(0,0,c.radius+5+Math.sin(game.elapsed*10+c.seed)*2,0,Math.PI*2);ctx.stroke();ctx.restore();}
  for(const b of (game.illusionBullets||[])){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy,b.vx));ctx.shadowBlur=14;ctx.shadowColor="#b9a7ff";ctx.fillStyle="#d8ceff";ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-5,-2.5);ctx.lineTo(-2,0);ctx.lineTo(-5,2.5);ctx.closePath();ctx.fill();ctx.restore();}
}
function drawAlephEffects() {
  for(const shot of (game.alephShots||[])){
    ctx.save(); ctx.translate(shot.x,shot.y); ctx.rotate(Math.atan2(shot.vy||-1,shot.vx||0));
    ctx.globalCompositeOperation="source-over"; ctx.shadowBlur=0; ctx.shadowColor="#8ce8ff";
    ctx.fillStyle=shot.kind==="Q"?"#8ce8ff":"#efffff"; ctx.strokeStyle="#ffffff"; ctx.lineWidth=1.1;
    ctx.beginPath();ctx.moveTo(13,0);ctx.lineTo(2,-3.5);ctx.lineTo(-9,0);ctx.lineTo(2,3.5);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.globalAlpha=.28;ctx.strokeStyle="#9defff";ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(-18,0);ctx.stroke();ctx.restore();
  }
  for(const t of [...(game.minions||[]),...(game.fuseSummons||[]),...(game.boss?[game.boss]:[])]){
    const n=Math.min(100,Math.max(0,Number(t?.alephRupture)||0)); if(!t||t.hp<=0||n<=0)continue;
    const r=(t.radius||12)+7+n*.045, pulse=.5+.5*Math.sin(game.elapsed*7+n*.13);
    ctx.save();ctx.translate(t.x,t.y);ctx.globalCompositeOperation="source-over";ctx.globalAlpha=.42+.2*pulse;
    ctx.strokeStyle="#8ce8ff";ctx.shadowBlur=0;ctx.shadowColor="#70eaff";ctx.lineWidth=1.35;
    // 三段断续锁定弧，随层数收紧并增强亮度
    for(let i=0;i<2;i++){const a=game.elapsed*(i%2?-.32:.38)+i*Math.PI;ctx.beginPath();ctx.arc(0,0,r+i*3,a,a+Math.PI*(.42+n/190));ctx.stroke();}
    // 目标表面裂隙
    ctx.strokeStyle="#d8fbff";ctx.lineWidth=1.15;ctx.globalAlpha=.35+.35*pulse;
    for(let i=0;i<Math.min(4,1+Math.floor(n/28));i++){const a=i*Math.PI*2/Math.min(8,2+Math.floor(n/14)) + .4;const x=Math.cos(a)*(t.radius||12)*.35,y=Math.sin(a)*(t.radius||12)*.35;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a+.45)*5,y+Math.sin(a+.45)*5);ctx.lineTo(x+Math.cos(a-.25)*9,y+Math.sin(a-.25)*9);ctx.stroke();}
    // 破裂晶片数量随层数增长
    const shards=Math.min(3,1+Math.floor(n/40));
    for(let i=0;i<shards;i++){const a=game.elapsed*(i%2?-.65:.8)+i*Math.PI*2/shards;const rr=r+5+Math.sin(game.elapsed*4+i)*2;const x=Math.cos(a)*rr,y=Math.sin(a)*rr;ctx.save();ctx.translate(x,y);ctx.rotate(a+game.elapsed);ctx.fillStyle=i%2?"#83eaff":"#efffff";ctx.beginPath();ctx.moveTo(0,-4);ctx.lineTo(2.5,0);ctx.lineTo(0,5);ctx.lineTo(-2.5,0);ctx.closePath();ctx.fill();ctx.restore();}
    ctx.globalAlpha=.9;ctx.fillStyle="#e9fdff";ctx.font="bold 10px monospace";ctx.textAlign="center";ctx.shadowBlur=0;ctx.fillText(`裂 ${n}`,0,-r-10);ctx.restore();
  }
}


// 协同限定皮肤：独立叠加在角色基础模型之上，不覆盖原角色技能和动画。
function drawCoopSkinOverlay(p, character) {
  const skin = game.coopSkin === character ? character : null;
  if (!skin || !p) return;
  const t = game.elapsed || 0, r = p.radius || 11;
  ctx.save(); ctx.translate(p.x,p.y); ctx.globalCompositeOperation="lighter";
  if (skin === "prism") {
    // 协同精锐：保留棱镜的金白晶体冠饰，强化为切面折射环。
    ctx.globalAlpha=.7+.2*Math.sin(t*5);ctx.strokeStyle="#fff0b5";ctx.shadowColor="#ffd76e";ctx.shadowBlur=24;ctx.lineWidth=1.8;
    ctx.beginPath();ctx.ellipse(0,0,r+18,r+11,t*.5,t*.5,t*.5+Math.PI*1.65);ctx.stroke();
    for(let i=0;i<6;i++){const a=t*-.7+i*Math.PI/3,rr=r+17+(i%2)*5;ctx.save();ctx.rotate(a);ctx.translate(rr,0);ctx.rotate(-a+t);ctx.fillStyle=i%2?"#fff7d5":"#e4bd69";ctx.strokeStyle="#fff8d9";ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(4,0);ctx.lineTo(0,7);ctx.lineTo(-4,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
  } else if (skin === "judge") {
    // 零域统领：黑曜紫审判环、五枚符文与垂直虚空权杖；区别于基础金色审判特效。
    const q=(game.judgeQTimer||0)>0, rr=(game.judgeRTimer||0)>0;
    ctx.globalAlpha=.82+.16*Math.sin(t*4);ctx.strokeStyle=rr?"#f3d8ff":"#a66bff";ctx.shadowColor="#8e45ed";ctx.shadowBlur=34;ctx.lineWidth=2.5;
    ctx.rotate(-t*.28);ctx.beginPath();ctx.ellipse(0,0,r+25,r+15,0,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle="#e6caff";ctx.lineWidth=1;ctx.setLineDash([3,7]);ctx.beginPath();ctx.ellipse(0,0,r+34,r+21,t*.3,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
    for(let i=0;i<5;i++){const a=t*(i%2?-.55:.42)+i*Math.PI*2/5;ctx.save();ctx.rotate(a);ctx.translate(r+25,0);ctx.rotate(-a);ctx.fillStyle=i===0?"#fff0ff":"#7138b2";ctx.strokeStyle="#e8d2ff";ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(5,-2);ctx.lineTo(3,8);ctx.lineTo(-3,8);ctx.lineTo(-5,-2);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(0,0,1.8,0,Math.PI*2);ctx.fill();ctx.restore();}
    ctx.globalAlpha=.55+.3*Math.sin(t*9);ctx.strokeStyle=q?"#f8e8ff":"#b98aff";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-r*1.6);ctx.lineTo(0,-r*3.2);ctx.stroke();
    if(rr){ctx.globalAlpha=.28;ctx.fillStyle="#8e35e8";ctx.beginPath();ctx.arc(0,0,r*2.1,0,Math.PI*2);ctx.fill();}
  } else if (skin === "mechanist") {
    // 虚空冠冕：紫黑色星蚀仪轨与四枚悬浮卫星，不使用棱镜式晶体外观。
    ctx.rotate(-t*.22);ctx.globalAlpha=.9;ctx.strokeStyle="#bd8aff";ctx.shadowColor="#7c32d8";ctx.shadowBlur=34;ctx.lineWidth=2.2;
    ctx.beginPath();ctx.ellipse(0,0,r+27,r+17,-.42,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle="#f0dcff";ctx.lineWidth=1;ctx.setLineDash([2,8]);ctx.beginPath();ctx.ellipse(0,0,r+37,r+24,.42,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
    for(let i=0;i<4;i++){const a=-t*.62+i*Math.PI/2,rr=r+30;ctx.save();ctx.rotate(a);ctx.translate(rr,0);ctx.rotate(t*.9);ctx.fillStyle="#1b0d31";ctx.strokeStyle="#d7b6ff";ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(0,0,7,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle="#a65bff";ctx.beginPath();ctx.arc(0,0,11,-.8,1.9);ctx.stroke();ctx.fillStyle="#fff0ff";ctx.shadowBlur=14;ctx.shadowColor="#bd83ff";ctx.beginPath();ctx.arc(0,0,2.5,0,Math.PI*2);ctx.fill();ctx.restore();}
    ctx.globalAlpha=.4;ctx.strokeStyle="#9c63e8";for(let i=0;i<6;i++){const a=i*Math.PI/3+t*.3;ctx.beginPath();ctx.moveTo(Math.cos(a)*(r+8),Math.sin(a)*(r+8));ctx.lineTo(Math.cos(a)*(r+43),Math.sin(a)*(r+43));ctx.stroke();}

  }
  ctx.restore();
}

function drawBullets() {
  if(game.character==="fractal" && (game.fractalQTimer||0)>0){const live=(game.bullets||[]).filter(b=>!b.dead&&b.life>0);ctx.save();ctx.globalCompositeOperation="lighter";ctx.strokeStyle="#72e6c2";ctx.lineWidth=1.5;ctx.shadowBlur=12;ctx.shadowColor="#72e6c2";for(let i=0;i<live.length-1;i++){const a=live[i],b=live[i+1];ctx.globalAlpha=.45+.3*Math.sin(game.elapsed*24+i);ctx.beginPath();ctx.moveTo(a.x,a.y);const mx=(a.x+b.x)/2+(Math.sin(game.elapsed*19+i)*5),my=(a.y+b.y)/2+(Math.cos(game.elapsed*17+i)*5);ctx.lineTo(mx,my);ctx.lineTo(b.x,b.y);ctx.stroke();}ctx.restore();}
  for (const bullet of (game.mechBullets || [])) { ctx.save(); ctx.translate(bullet.x,bullet.y); const a=Math.atan2(bullet.vy,bullet.vx); ctx.rotate(a); const skinShot=game.coopSkin==="mechanist"&&game.character==="mechanist";ctx.shadowBlur=skinShot?24:(bullet.trail?22:13);ctx.shadowColor=skinShot?"#b77aff":bullet.color;ctx.fillStyle=skinShot?"#e7d2ff":bullet.color;ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-5,-3.5);ctx.lineTo(-2,0);ctx.lineTo(-5,3.5);ctx.closePath();ctx.fill();ctx.strokeStyle=skinShot?"#fff2ff":"#efffff";ctx.lineWidth=1;ctx.stroke();ctx.restore(); }
  for (const bullet of game.bullets) {
    if(bullet.endlessDrone&&bullet.laser){ctx.save();const a=Math.atan2(bullet.vy,bullet.vx);ctx.translate(bullet.x,bullet.y);ctx.rotate(a);ctx.globalCompositeOperation="lighter";ctx.shadowBlur=18;ctx.shadowColor="#8ceeff";ctx.strokeStyle="rgba(140,238,255,.72)";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-38,0);ctx.lineTo(10,0);ctx.stroke();ctx.strokeStyle="#f0ffff";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-38,0);ctx.lineTo(10,0);ctx.stroke();ctx.restore();continue;}
    if(bullet.cometHoming && bullet.trail?.length>1){ctx.save();ctx.globalCompositeOperation="lighter";ctx.lineCap="round";for(let i=1;i<bullet.trail.length;i++){const a=bullet.trail[i-1],b=bullet.trail[i];ctx.globalAlpha=(i/bullet.trail.length)*.72;ctx.strokeStyle="#b58aff";ctx.shadowBlur=14;ctx.shadowColor="#a879ff";ctx.lineWidth=1.5+(i/bullet.trail.length)*3;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}ctx.restore();}
    ctx.save();
    if (bullet.phantomFirecracker) {
      const angle = Math.atan2(bullet.vy, bullet.vx);
      ctx.translate(bullet.x, bullet.y); ctx.rotate(angle);
      ctx.globalCompositeOperation = "source-over"; ctx.shadowBlur = 8; ctx.shadowColor = "#e52f45";
      ctx.fillStyle = "#c51e35"; ctx.strokeStyle = "#ffd58a"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(-7,-2.7,14,5.4,2.2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffe3a0"; ctx.fillRect(4,-2.2,2,4.4);
      ctx.strokeStyle = "#ff9b72"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-7,0); ctx.lineTo(-12,0); ctx.stroke();
      ctx.restore(); continue;
    }
    if (game.coopSkin === "judge" && game.character === "judge" && ((game.judgeQTimer||0)>0 || (game.judgeRTimer||0)>0)) {
      const a=Math.atan2(bullet.vy||0,bullet.vx||1), pulse=1+Math.sin(game.elapsed*16+(bullet.x-bullet.y)*.012)*.14;
      ctx.translate(bullet.x,bullet.y);ctx.rotate(a);ctx.globalCompositeOperation="lighter";ctx.shadowBlur=30;ctx.shadowColor="#a65cff";
      ctx.fillStyle="#f4e4ff";ctx.strokeStyle="#bd8aff";ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(14*pulse,0);ctx.lineTo(4,-5*pulse);ctx.lineTo(-2,-2);ctx.lineTo(-10,0);ctx.lineTo(-2,2);ctx.lineTo(4,5*pulse);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.strokeStyle="#e8caff";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-7,0);ctx.lineTo(-23,-5);ctx.moveTo(-7,0);ctx.lineTo(-23,5);ctx.stroke();ctx.restore();continue;
    }
    if (game.coopSkin === "prism" && game.character === "prism" && (game.prismUltimateTimer || 0) > 0) {
      const a=Math.atan2(bullet.vy||0,bullet.vx||1), pulse=1+Math.sin(game.elapsed*18+(bullet.x+bullet.y)*.01)*.12;
      ctx.translate(bullet.x,bullet.y);ctx.rotate(a);ctx.globalCompositeOperation="lighter";ctx.shadowBlur=25;ctx.shadowColor="#ffe08a";
      ctx.fillStyle="#fff7d6";ctx.strokeStyle="#fff0b2";ctx.lineWidth=1.2;
      ctx.beginPath();ctx.moveTo(13*pulse,0);ctx.lineTo(3,-5*pulse);ctx.lineTo(-8,0);ctx.lineTo(3,5*pulse);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.globalAlpha=.8;ctx.strokeStyle="#83f8ff";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-8,-3);ctx.lineTo(-17,-7);ctx.moveTo(-8,3);ctx.lineTo(-17,7);ctx.stroke();
      ctx.globalAlpha=.65;ctx.fillStyle="#ffffff";for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(-5-i*5,(i-1)*4,1.4,0,Math.PI*2);ctx.fill();}
      ctx.restore();continue;
    }
    const coopShotColor = game.coopSkin === game.character
      ? ({prism:"#ffe7a0",judge:"#c4a7ff",mechanist:"#8df3ff"}[game.character] || null) : null;
    const shotColor = coopShotColor || bullet.color;
    ctx.shadowBlur = bullet.alephRupture ? 20 : (bullet.fractalScatter ? 15 : (coopShotColor ? 19 : 12));
    ctx.shadowColor = shotColor;
    ctx.fillStyle = shotColor;
    if (bullet.alephRupture) {
      ctx.translate(bullet.x,bullet.y); ctx.rotate(Math.atan2(bullet.vy,bullet.vx));
      ctx.globalCompositeOperation="lighter"; ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(1,-3);ctx.lineTo(-6,0);ctx.lineTo(1,3);ctx.closePath();ctx.fill();
      ctx.strokeStyle="#eaffff";ctx.lineWidth=1;ctx.stroke();ctx.globalAlpha=.45;ctx.strokeStyle="#8ce8ff";ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(-14,0);ctx.stroke();
    } else if(bullet.cometHoming){ctx.translate(bullet.x,bullet.y);ctx.rotate(Math.atan2(bullet.vy,bullet.vx));ctx.globalCompositeOperation="lighter";ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(1,-4);ctx.lineTo(-6,0);ctx.lineTo(1,4);ctx.closePath();ctx.fill();ctx.strokeStyle="#f1e6ff";ctx.lineWidth=1;ctx.stroke();}
    else { ctx.beginPath();ctx.arc(bullet.x,bullet.y,bullet.radius,0,Math.PI*2);ctx.fill(); }
    ctx.restore();
  }

  for(const wave of (game.samuraiWaves||[])){ctx.save();ctx.translate(wave.x,wave.y);ctx.rotate(wave.angle);ctx.globalCompositeOperation="lighter";ctx.globalAlpha=Math.max(.12,Math.min(1,wave.life/(wave.maxLife||1)));ctx.shadowBlur=22;ctx.shadowColor="#ff9eae";ctx.fillStyle="#ffe5e8";ctx.strokeStyle="#ff9eae";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(24,0);ctx.lineTo(4,-wave.width);ctx.lineTo(-18,-wave.width*.42);ctx.lineTo(-10,0);ctx.lineTo(-18,wave.width*.42);ctx.lineTo(4,wave.width);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
  for (const bullet of game.enemyBullets) {
    if(bullet.cometStyle&&bullet.cometTrail?.length>1){
      ctx.save();ctx.globalCompositeOperation="lighter";ctx.lineCap="round";ctx.lineJoin="round";
      const trail=bullet.cometTrail,first=trail[0],last=trail[trail.length-1];
      const grad=ctx.createLinearGradient(first.x,first.y,last.x,last.y);
      grad.addColorStop(0,"rgba(181,138,255,0)");grad.addColorStop(.55,"rgba(181,138,255,.20)");grad.addColorStop(1,"rgba(239,226,255,.72)");
      const avgLife=trail.reduce((sum,n)=>sum+Math.max(0,n.life/(n.maxLife||.62)),0)/trail.length;
      ctx.globalAlpha=Math.max(0,Math.min(1,avgLife));ctx.strokeStyle=grad;ctx.lineWidth=2.4;ctx.shadowBlur=5;ctx.shadowColor="rgba(181,138,255,.35)";
      ctx.beginPath();ctx.moveTo(first.x,first.y);for(let i=1;i<trail.length;i++)ctx.lineTo(trail[i].x,trail[i].y);ctx.stroke();ctx.restore();
    }
    ctx.save();
    if(bullet.cometStyle){
      const a=Math.atan2(bullet.vy||0,bullet.vx||1);ctx.translate(bullet.x,bullet.y);ctx.rotate(a);ctx.globalCompositeOperation="lighter";ctx.shadowBlur=7;ctx.shadowColor="rgba(181,138,255,.42)";ctx.fillStyle="#ead8ff";ctx.strokeStyle="#fff4ff";ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(2,-5.8);ctx.lineTo(-7,0);ctx.lineTo(2,5.8);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();continue;
    }
    if (bullet.prismLaser) {
      const a=Math.atan2(bullet.vy,bullet.vx);ctx.translate(bullet.x,bullet.y);ctx.rotate(a);ctx.globalCompositeOperation="lighter";ctx.shadowBlur=16;ctx.shadowColor="#bff7ff";ctx.strokeStyle="rgba(112,234,255,.72)";ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(-66,0);ctx.lineTo(8,0);ctx.stroke();ctx.strokeStyle="#f2ffff";ctx.lineWidth=2.6;ctx.beginPath();ctx.moveTo(-66,0);ctx.lineTo(8,0);ctx.stroke();ctx.restore();continue;
    }
    if (bullet.zeroHoming) {
      const a=Math.atan2(bullet.vy,bullet.vx);ctx.translate(bullet.x,bullet.y);ctx.rotate(a);
      ctx.globalCompositeOperation="lighter";ctx.shadowBlur=22;ctx.shadowColor="#ff765f";
      ctx.fillStyle="#ff805f";ctx.strokeStyle="#ffe0c9";ctx.lineWidth=1.4;
      ctx.beginPath();ctx.moveTo(13,0);ctx.lineTo(3,-5);ctx.lineTo(-9,-4);ctx.lineTo(-6,0);ctx.lineTo(-9,4);ctx.lineTo(3,5);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#fff0d9";ctx.beginPath();ctx.arc(1,0,2.2,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=.55;ctx.strokeStyle="#ff6b52";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(-25,0);ctx.stroke();ctx.restore();continue;
    }
    if(bullet.judgeBossBullet||bullet.judgeCrossBullet){const a=Math.atan2(bullet.vy,bullet.vx);ctx.translate(bullet.x,bullet.y);ctx.rotate(a);ctx.globalCompositeOperation="source-over";ctx.shadowBlur=0;ctx.shadowColor=bullet.judgeCrossBullet?"#fff0bd":"#d9bd78";ctx.fillStyle=bullet.judgeCrossBullet?"#fff0bd":"#d9bd78";ctx.strokeStyle="#fff8df";ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(1,-4.8);ctx.lineTo(-7,0);ctx.lineTo(1,4.8);ctx.closePath();ctx.fill();ctx.stroke();ctx.globalAlpha=.6;ctx.strokeStyle="#c6a45e";ctx.beginPath();ctx.moveTo(-6,0);ctx.lineTo(-15,0);ctx.stroke();ctx.restore();continue;}
    ctx.shadowBlur = 10;
    ctx.shadowColor = bullet.color;
    ctx.fillStyle = bullet.color;

    ctx.beginPath();
    ctx.arc(
      bullet.x,
      bullet.y,
      bullet.radius,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255,.45)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  }
}

// ============================================================
// 绘制粒子
// ============================================================

function drawDeathEffects() {
  for (const e of (game.deathEffects || [])) {
    const progress = clamp(1 - e.life / e.maxLife, 0, 1);
    const fade = clamp(e.life / e.maxLife, 0, 1);
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.globalAlpha = fade;
    ctx.strokeStyle = e.color;
    ctx.fillStyle = e.color;
    ctx.shadowBlur = 18;
    ctx.shadowColor = e.color;
    if (e.type === "zero-boss") {
      // ZERO's reactor is forcibly compressed, then vents a vertical core flare and ejects armor shards.
      const collapse = Math.max(0, 1-progress);
      ctx.save(); ctx.globalAlpha=fade;
      for(let i=0;i<4;i++){ctx.strokeStyle=i%2?"#ffb18a":"#ff4d61";ctx.lineWidth=2.5-i*.35;ctx.beginPath();ctx.arc(0,0,e.radius+progress*(95+i*24),game.elapsed*(i%2?-2.4:2.1)+i,game.elapsed*(i%2?-2.4:2.1)+i+Math.PI*1.35);ctx.stroke();}
      const coreR=Math.max(1,e.radius*(1-progress*.92));ctx.fillStyle="#fff0d5";ctx.shadowBlur=34;ctx.shadowColor="#ff4b42";ctx.beginPath();ctx.arc(0,0,coreR,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle="#ff684f";ctx.lineWidth=5*(1-progress)+1;ctx.beginPath();ctx.moveTo(0,-e.radius*1.5);ctx.lineTo(0,-e.radius*(2.5+progress*5));ctx.stroke();
      for(let i=0;i<10;i++){const a=e.seed+i*Math.PI*2/10+progress*.8;const dist=e.radius+progress*(115+(i%3)*24);ctx.save();ctx.translate(Math.cos(a)*dist,Math.sin(a)*dist);ctx.rotate(a+progress*2);ctx.fillStyle=i%2?"#8b9aab":"#ff805f";ctx.strokeStyle="#ffd0b5";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(6,-2);ctx.lineTo(3,10);ctx.lineTo(-5,5);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
      ctx.restore();
    } else if (e.type === "boss") {
      for (let i = 0; i < 3; i++) {
        ctx.lineWidth = 3 - i * 0.5;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + progress * (70 + i * 22) - i * 10, game.elapsed * (i % 2 ? -1 : 1) * 2, game.elapsed * (i % 2 ? -1 : 1) * 2 + Math.PI * 1.65);
        ctx.stroke();
      }
      for (let i = 0; i < 12; i++) {
        const a = e.seed + i * Math.PI / 6;
        const r = e.radius + progress * 90;
        ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, Math.max(1, 5 * fade), 0, Math.PI * 2); ctx.fill();
      }
    } else if (e.type === "player") {
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, e.radius + progress * 52, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-e.radius, -e.radius); ctx.lineTo(e.radius, e.radius); ctx.moveTo(e.radius, -e.radius); ctx.lineTo(-e.radius, e.radius); ctx.stroke();
    } else {
      const radius = e.radius * (1 + progress * (e.type === "drone" ? 2.3 : 1.8));
      ctx.lineWidth = Math.max(1, 3 * fade);
      ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, radius * 0.55, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = e.seed + i * Math.PI / 3;
        const r1 = radius * 0.45, r2 = radius * 1.25;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); ctx.stroke();
      }
    }
    ctx.restore();
  }
}

function drawParadoxEffects() {
  if (game.character !== "paradox") return;
  // 固定在回溯锚点的时空乱流，不跟随角色移动。
  for (const h of (game.hazards || [])) {
    if (h.type === "paradox-chaos") {
      const fade = clamp(h.life / h.maxLife, 0, 1), pulse = 1 + Math.sin(game.elapsed*5)*0.025;
      ctx.save(); ctx.translate(h.x,h.y); ctx.globalAlpha=0.3+fade*0.35;
      ctx.fillStyle="#6c3bba"; ctx.beginPath(); ctx.arc(0,0,h.radius,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle="#9d7cff"; ctx.shadowBlur=22; ctx.shadowColor="#9d7cff"; ctx.lineWidth=2.5;
      ctx.beginPath(); ctx.arc(0,0,h.radius*pulse,game.elapsed*.4,game.elapsed*.4+Math.PI*2); ctx.stroke();
      ctx.globalAlpha=.75; ctx.setLineDash([10,8]); ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(0,0,h.radius*.78,-game.elapsed*.65,-game.elapsed*.65+Math.PI*2); ctx.stroke(); ctx.setLineDash([]);
      for(let i=0;i<8;i++){const a=game.elapsed*.25+i*Math.PI/4;ctx.beginPath();ctx.moveTo(Math.cos(a)*h.radius*.65,Math.sin(a)*h.radius*.65);ctx.lineTo(Math.cos(a)*h.radius,Math.sin(a)*h.radius);ctx.stroke();}
      ctx.restore();
    } else if (h.type === "paradox-rift") {
      const f=clamp(h.life/h.maxLife,0,1);ctx.save();ctx.translate(h.x,h.y);ctx.rotate(game.elapsed*4);ctx.globalAlpha=.35+.65*f;ctx.strokeStyle="#d9c8ff";ctx.fillStyle="#7e4be8";ctx.shadowBlur=18;ctx.shadowColor="#9d7cff";ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(0,-h.radius);ctx.lineTo(h.radius*.55,0);ctx.lineTo(0,h.radius);ctx.lineTo(-h.radius*.55,0);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.arc(0,0,h.radius*(1.4-f*.35),0,Math.PI*2);ctx.stroke();ctx.restore();
    }
  }
  for (const shot of (game.paradoxRiftShots || [])) {
    ctx.save();ctx.translate(shot.x,shot.y);ctx.rotate(game.elapsed*5);ctx.fillStyle="#bda4ff";ctx.strokeStyle="#ffffff";ctx.shadowBlur=16;ctx.shadowColor="#9d7cff";ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(5,0);ctx.lineTo(0,9);ctx.lineTo(-5,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  }
}

function drawParticles() {
  // ZERO / Aleph battles keep a tighter visual budget; combat logic is unaffected.
  const particleList = game.mode === "endless" ? (game.particles || []).slice(-88) : ((game.boss?.type === "zero" || game.character === "aleph") ? (game.particles || []).slice(-100) : game.particles);
  // Quantized alpha buckets preserve fades while batching particles by color.
  const groups = new Map();
  for (const particle of particleList) {
    const alpha = clamp(particle.life / particle.maxLife, 0, 1);
    if (alpha < .08) continue;
    const bucket = Math.max(1, Math.min(5, Math.round(alpha * 5)));
    const key = `${particle.color || "#ffffff"}|${bucket}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(particle);
  }
  ctx.save();
  for (const [key, particles] of groups) {
    const split = key.lastIndexOf("|");
    ctx.fillStyle = key.slice(0, split);
    ctx.globalAlpha = Number(key.slice(split + 1)) / 5;
    ctx.beginPath();
    for (const particle of particles) {
      ctx.moveTo(particle.x + particle.r, particle.y);
      ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.restore();
}

// ============================================================
// 绘制危险区域
// ============================================================

function drawHazards() {
  for (const hazard of game.hazards) {
    if(hazard.type==="nian-firework-burst"){
      const pr=1-clamp(hazard.life/Math.max(.001,hazard.maxLife||hazard.life),0,1),fade=1-pr;
      ctx.save();ctx.translate(hazard.x,hazard.y);ctx.globalCompositeOperation="lighter";ctx.globalAlpha=fade;
      const ring=hazard.radius*(.18+pr*.82);ctx.strokeStyle="#ffe7a4";ctx.shadowColor="#ff8a42";ctx.shadowBlur=18;ctx.lineWidth=3*(1-pr)+.8;ctx.beginPath();ctx.arc(0,0,ring,0,Math.PI*2);ctx.stroke();
      for(let i=0;i<12;i++){const a=i*Math.PI/6+(hazard.seed||0)*.0007,petal=ring*(.68+.12*Math.sin(i*2.1));ctx.save();ctx.rotate(a);ctx.fillStyle=i%3===0?"#fff0c2":i%3===1?"#ffb34f":"#ed4a45";ctx.beginPath();ctx.ellipse(petal,0,Math.max(1,8*(1-pr)),Math.max(1,3.5*(1-pr)),0,0,Math.PI*2);ctx.fill();ctx.restore();}
      ctx.fillStyle="#fff7dc";ctx.beginPath();ctx.arc(0,0,Math.max(1,7*(1-pr)),0,Math.PI*2);ctx.fill();ctx.restore();continue;
    }
    if (hazard.type === "nian-slam" || hazard.type === "nian-explosion") {
      const progress=1-clamp(hazard.life/Math.max(.001,hazard.maxLife||hazard.life),0,1);
      ctx.save();ctx.translate(hazard.x,hazard.y);ctx.globalCompositeOperation="lighter";ctx.globalAlpha=1-progress*.82;
      ctx.fillStyle=hazard.type==="nian-explosion"?"rgba(255,190,85,.22)":"rgba(255,70,65,.18)";ctx.beginPath();ctx.arc(0,0,hazard.radius*(.18+progress*.82),0,Math.PI*2);ctx.fill();
      ctx.strokeStyle=hazard.type==="nian-explosion"?"#ffe0a0":"#ff705b";ctx.shadowColor="#ff604e";ctx.shadowBlur=24;ctx.lineWidth=4*(1-progress)+1;ctx.beginPath();ctx.arc(0,0,hazard.radius*(.2+progress),0,Math.PI*2);ctx.stroke();
      ctx.strokeStyle="#fff0c2";ctx.lineWidth=1.5;for(let i=0;i<12;i++){const a=i*Math.PI/6+game.elapsed*.6;ctx.beginPath();ctx.moveTo(Math.cos(a)*hazard.radius*.18,Math.sin(a)*hazard.radius*.18);ctx.lineTo(Math.cos(a)*hazard.radius*(.45+progress*.5),Math.sin(a)*hazard.radius*(.45+progress*.5));ctx.stroke();}
      ctx.restore();continue;
    }
    if(hazard.type==="refraction-teleport-warning"){
      const pulse=.5+.5*Math.sin(game.elapsed*13),fade=clamp(hazard.life/Math.max(.001,hazard.maxLife),0,1);
      ctx.save();ctx.translate(hazard.x,hazard.y);ctx.globalCompositeOperation="lighter";
      // 折射锁定：由地面镜环、四向棱标与垂直相位光柱构成，明确提示落点范围。
      const beam=ctx.createLinearGradient(0,-hazard.radius*2.3,0,hazard.radius*.25);beam.addColorStop(0,"rgba(196,166,255,0)");beam.addColorStop(.72,"rgba(178,143,255,.12)");beam.addColorStop(1,"rgba(237,224,255,.58)");
      ctx.globalAlpha=(.42+.24*pulse)*fade;ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(-hazard.radius*.20,-hazard.radius*2.1);ctx.lineTo(hazard.radius*.20,-hazard.radius*2.1);ctx.lineTo(hazard.radius*.10,0);ctx.lineTo(-hazard.radius*.10,0);ctx.closePath();ctx.fill();
      ctx.globalAlpha=(.55+.35*pulse)*fade;ctx.strokeStyle="#d8caff";ctx.shadowBlur=24;ctx.shadowColor="#a879ff";ctx.lineWidth=2.2;
      for(let k=0;k<2;k++){ctx.beginPath();ctx.ellipse(0,0,hazard.radius*(.72+k*.18),hazard.radius*(.42+k*.13),game.elapsed*(k?-.7:.7),0,Math.PI*2);ctx.stroke();}
      ctx.strokeStyle="#f1eaff";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-hazard.radius*.85,0);ctx.lineTo(hazard.radius*.85,0);ctx.moveTo(0,-hazard.radius*.85);ctx.lineTo(0,hazard.radius*.85);ctx.stroke();
      for(let i=0;i<4;i++){const a=i*Math.PI/2+game.elapsed*.35;const x=Math.cos(a)*hazard.radius*.82,y=Math.sin(a)*hazard.radius*.82;ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(5,0);ctx.lineTo(0,7);ctx.lineTo(-5,0);ctx.closePath();ctx.stroke();ctx.restore();}
      ctx.globalAlpha=.16+.16*pulse;ctx.fillStyle="#a879ff";ctx.beginPath();ctx.arc(0,0,hazard.radius*.5,0,Math.PI*2);ctx.fill();
      ctx.restore();continue;
    }
    if(hazard.type==="refraction-ring-slash"){
      const pr=1-clamp(hazard.life/Math.max(.001,hazard.maxLife),0,1);
      ctx.save();ctx.translate(hazard.x,hazard.y);ctx.globalCompositeOperation="lighter";ctx.globalAlpha=1-pr;
      ctx.strokeStyle="#d8c5ff";ctx.shadowBlur=20;ctx.shadowColor="#a879ff";ctx.lineWidth=2.4;
      ctx.beginPath();ctx.arc(0,0,hazard.radius*(.35+pr*.72),0,Math.PI*2);ctx.stroke();
      for(let i=0;i<16;i++){const a=i*Math.PI/8+Math.PI/16;ctx.beginPath();ctx.moveTo(Math.cos(a)*hazard.radius*.2,Math.sin(a)*hazard.radius*.2);ctx.lineTo(Math.cos(a)*hazard.radius*(.58+pr*.4),Math.sin(a)*hazard.radius*(.58+pr*.4));ctx.stroke();}
      ctx.restore();continue;
    }
    if(hazard.type==="phantom-echo-hit"){
      const pr=1-clamp(hazard.life/Math.max(.001,hazard.maxLife),0,1);
      ctx.save();ctx.translate(hazard.x,hazard.y);ctx.globalCompositeOperation="lighter";ctx.globalAlpha=1-pr;
      ctx.strokeStyle="#e7dcff";ctx.shadowColor="#a98aff";ctx.shadowBlur=18;ctx.lineWidth=1.8;
      for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(0,0,hazard.radius*(.25+pr*(.45+i*.2)),game.elapsed*(i%2?-.8:.8),game.elapsed*(i%2?-.8:.8)+Math.PI*1.25);ctx.stroke();}
      ctx.restore();continue;
    }
    if(hazard.type==="refraction-teleport-burst"){
      const pr=1-clamp(hazard.life/Math.max(.001,hazard.maxLife),0,1);
      ctx.save();ctx.translate(hazard.x,hazard.y);ctx.globalCompositeOperation="lighter";ctx.globalAlpha=1-pr;
      // 落点像镜面被垂直贯穿：上方相位光束收束，地面多层碎镜环向外崩开。
      const beam=ctx.createLinearGradient(0,-hazard.radius*2.1,0,0);beam.addColorStop(0,"rgba(190,160,255,0)");beam.addColorStop(.65,"rgba(193,166,255,.18)");beam.addColorStop(1,"rgba(246,237,255,.72)");
      ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(-hazard.radius*.14,-hazard.radius*2);ctx.lineTo(hazard.radius*.14,-hazard.radius*2);ctx.lineTo(hazard.radius*.07,0);ctx.lineTo(-hazard.radius*.07,0);ctx.closePath();ctx.fill();
      ctx.strokeStyle="#e4d8ff";ctx.shadowBlur=26;ctx.shadowColor="#a879ff";ctx.lineWidth=2.5;
      for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(0,0,hazard.radius*(.18+pr*(.58+i*.2)),hazard.radius*(.12+pr*(.46+i*.16)),game.elapsed*(i%2?-1.4:1.4)+i,0,Math.PI*2);ctx.stroke();}
      for(let i=0;i<8;i++){const a=i*Math.PI/4+game.elapsed*1.8;ctx.beginPath();ctx.moveTo(Math.cos(a)*hazard.radius*.2,Math.sin(a)*hazard.radius*.2);ctx.lineTo(Math.cos(a)*hazard.radius*(.55+pr*.55),Math.sin(a)*hazard.radius*(.55+pr*.55));ctx.stroke();}
      ctx.fillStyle="#fffaff";ctx.shadowBlur=22;ctx.beginPath();ctx.arc(0,0,3+pr*3,0,Math.PI*2);ctx.fill();
      ctx.restore();continue;
    }
    if(hazard.type==="refraction-takeoff"){
      const pulse=.5+.5*Math.sin(game.elapsed*9),fade=clamp(hazard.life/Math.max(.001,hazard.maxLife),0,1);
      ctx.save();ctx.translate(hazard.x,hazard.y);ctx.globalCompositeOperation="lighter";
      ctx.globalAlpha=(.58+.22*pulse)*fade;ctx.strokeStyle="#d8c2ff";ctx.shadowBlur=28;ctx.shadowColor="#a879ff";ctx.lineWidth=2.6;
      for(let i=0;i<4;i++){const spin=game.elapsed*(i%2?-.9:.9)+i*.8;ctx.beginPath();ctx.ellipse(0,0,hazard.radius*(.42+.08*Math.sin(game.elapsed*3+i)),hazard.radius*(.18+.035*Math.cos(game.elapsed*3+i)),spin,0,Math.PI*2);ctx.stroke();}
      for(let i=0;i<16;i++){const a=i*Math.PI/8+game.elapsed*1.1,inner=hazard.radius*.25,outer=hazard.radius*(.78+.12*pulse);ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);ctx.lineTo(Math.cos(a)*outer,Math.sin(a)*outer);ctx.stroke();}
      ctx.globalAlpha=(.10+.08*pulse)*fade;const glow=ctx.createRadialGradient(0,0,5,0,0,hazard.radius*1.1);glow.addColorStop(0,"rgba(225,205,255,.5)");glow.addColorStop(1,"rgba(150,105,235,0)");ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,0,hazard.radius*1.1,0,Math.PI*2);ctx.fill();
      ctx.restore();continue;
    }
    if(hazard.type==="judge-airstrike-warning"||hazard.type==="judge-airstrike-impact"||hazard.type==="judge-shockwave"||hazard.type==="judge-cross-break"){
      const pr=1-clamp(hazard.life/Math.max(.001,hazard.maxLife),0,1),impact=hazard.type!=="judge-airstrike-warning";
      ctx.save();ctx.translate(hazard.x,hazard.y);ctx.globalCompositeOperation="lighter";ctx.strokeStyle=impact?"#ffe7a5":"#d9bd78";ctx.shadowColor=impact?"#fff0b8":"#c6a45e";ctx.shadowBlur=impact?22:14;ctx.lineWidth=impact?2.8:2;
      const rr=hazard.type==="judge-shockwave"?Math.max(4,hazard.radius||pr*620):hazard.radius*(impact?.25+pr*.95:1);
      ctx.globalAlpha=impact?1-pr*.45:.58+.25*Math.sin(game.elapsed*14);ctx.beginPath();ctx.arc(0,0,rr,0,Math.PI*2);ctx.stroke();
      if(hazard.type==="judge-airstrike-warning"){ctx.setLineDash([7,5]);ctx.beginPath();ctx.arc(0,0,rr*.76,game.elapsed,game.elapsed+Math.PI*1.6);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle="#fff0bd";ctx.font="bold 11px sans-serif";ctx.textAlign="center";ctx.fillText("审判空袭锁定",0,-rr-10);}
      else if(hazard.type==="judge-shockwave"){for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(Math.cos(a)*rr*.7,Math.sin(a)*rr*.7);ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);ctx.stroke();}}
      ctx.restore();continue;
    }
    if(hazard.type==="mechanist-boss-airstrike"||hazard.type==="mechanist-boss-impact"){
      const impact=hazard.type==="mechanist-boss-impact", progress=impact?1-clamp(hazard.life/Math.max(.001,hazard.maxLife),0,1):1-clamp(hazard.life/Math.max(.001,hazard.maxLife),0,1),pulse=.5+.5*Math.sin(game.elapsed*22);
      ctx.save();ctx.translate(hazard.x,hazard.y);ctx.globalCompositeOperation="lighter";
      if(!impact){ctx.globalAlpha=.62+.3*pulse;ctx.strokeStyle="#ff9d62";ctx.shadowColor="#ff6b45";ctx.shadowBlur=18;ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(0,0,hazard.radius,0,Math.PI*2);ctx.stroke();ctx.strokeStyle="#ffe0b4";ctx.lineWidth=1.5;ctx.setLineDash([3,6]);ctx.beginPath();ctx.arc(0,0,hazard.radius*(.72+.08*pulse),game.elapsed*1.6,game.elapsed*1.6+Math.PI*1.8);ctx.stroke();ctx.setLineDash([]);
        for(let i=0;i<12;i++){const a=i*Math.PI/6+game.elapsed*.25;ctx.beginPath();ctx.moveTo(Math.cos(a)*hazard.radius*.78,Math.sin(a)*hazard.radius*.78);ctx.lineTo(Math.cos(a)*hazard.radius*.98,Math.sin(a)*hazard.radius*.98);ctx.stroke();}
        ctx.strokeStyle="#ff684b";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-hazard.radius*1.55);ctx.lineTo(0,-hazard.radius*.25);ctx.stroke();ctx.fillStyle="#fff0d3";ctx.beginPath();ctx.arc(0,0,4+2*pulse,0,Math.PI*2);ctx.fill();ctx.globalCompositeOperation="source-over";ctx.globalAlpha=.95;ctx.font="bold 11px sans-serif";ctx.textAlign="center";ctx.fillStyle="#ffd4a8";ctx.fillText("轨道打击锁定",0,-hazard.radius-12);
      }else{ctx.globalAlpha=1-progress;ctx.strokeStyle="#ff8a59";ctx.shadowColor="#ff5b3e";ctx.shadowBlur=28;ctx.lineWidth=3;for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(0,0,hazard.radius*(.22+progress*(.55+i*.2)),0,Math.PI*2);ctx.stroke();}ctx.fillStyle="rgba(255,105,62,.25)";ctx.beginPath();ctx.arc(0,0,hazard.radius*(.3+progress*.65),0,Math.PI*2);ctx.fill();}
      ctx.restore();continue;
    }
    if(hazard.type==="refraction-airstrike"||hazard.type==="refraction-airstrike-impact"){
      const pr=hazard.type==="refraction-airstrike-impact"?1-clamp(hazard.life/Math.max(.001,hazard.maxLife),0,1):.5+.5*Math.sin(game.elapsed*15);
      ctx.save();ctx.translate(hazard.x,hazard.y);ctx.globalCompositeOperation="lighter";
      ctx.globalAlpha=hazard.type==="refraction-airstrike"?.45+.35*pr:1-pr;ctx.strokeStyle="#f0dcff";ctx.shadowBlur=20;ctx.shadowColor="#b58aff";ctx.lineWidth=2.4;
      ctx.setLineDash(hazard.type==="refraction-airstrike"?[8,5]:[]);ctx.beginPath();ctx.arc(0,0,hazard.radius*(hazard.type==="refraction-airstrike"?1:.18+pr*1.05),0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
      if(hazard.type==="refraction-airstrike"){ctx.globalAlpha=.16+.12*pr;ctx.fillStyle="#b58aff";ctx.beginPath();ctx.arc(0,0,hazard.radius,0,Math.PI*2);ctx.fill();ctx.globalAlpha=.9;ctx.font="bold 12px sans-serif";ctx.textAlign="center";ctx.fillStyle="#f5eaff";ctx.fillText("空袭警告",0,-hazard.radius-9);}
      else{ctx.globalAlpha=.55*(1-pr);ctx.fillStyle="#d9c2ff";ctx.beginPath();ctx.arc(0,0,hazard.radius*.72,0,Math.PI*2);ctx.fill();}
      ctx.restore();continue;
    }
    if(hazard.type==="endless-pulse"){
      const pr=1-clamp(hazard.life/Math.max(.001,hazard.maxLife||hazard.life),0,1);ctx.save();ctx.translate(hazard.x,hazard.y);ctx.globalCompositeOperation="lighter";ctx.globalAlpha=1-pr*.72;ctx.strokeStyle="#8ceeff";ctx.shadowBlur=24;ctx.shadowColor="#68efff";ctx.lineWidth=3*(1-pr*.45);ctx.beginPath();ctx.arc(0,0,hazard.radius*(.28+pr*.82),0,Math.PI*2);ctx.stroke();ctx.globalAlpha=.12*(1-pr);ctx.fillStyle="#68efff";ctx.beginPath();ctx.arc(0,0,hazard.radius*(.3+pr*.7),0,Math.PI*2);ctx.fill();for(let i=0;i<12;i++){const a=i*Math.PI/6+game.elapsed*.8;ctx.beginPath();ctx.moveTo(Math.cos(a)*hazard.radius*.28,Math.sin(a)*hazard.radius*.28);ctx.lineTo(Math.cos(a)*hazard.radius*(.62+pr*.38),Math.sin(a)*hazard.radius*(.62+pr*.38));ctx.stroke();}ctx.restore();continue;
    }
    if(hazard.type==="comet-hit"){ctx.save();ctx.globalAlpha=.75;ctx.strokeStyle="#eadbff";ctx.shadowBlur=14;ctx.shadowColor="#b58aff";ctx.lineWidth=2;ctx.beginPath();ctx.arc(hazard.x,hazard.y,Math.max(2,hazard.radius*(1-hazard.life/hazard.maxLife)),0,Math.PI*2);ctx.stroke();ctx.restore();continue;}
    if(hazard.type==="comet-warning"||hazard.type==="comet-fall"||hazard.type==="comet-impact"||hazard.type==="comet-impact-core"||hazard.type==="comet-launch"||hazard.type==="comet-q-start"){
      const pr=clamp(1-hazard.life/Math.max(.001,hazard.maxLife||hazard.life),0,1),fade=1-pr;ctx.save();ctx.translate(hazard.x,hazard.y);ctx.globalCompositeOperation="lighter";
      if(hazard.type==="comet-fall"){
        const x=hazard.targetX,y=hazard.targetY,px=x+(hazard.x-x)*fade,py=y+(hazard.y-y)*fade;
        ctx.globalAlpha=.92;ctx.translate(px-hazard.x,py-hazard.y);
        const grad=ctx.createLinearGradient(0,-92,0,12);grad.addColorStop(0,"rgba(181,138,255,0)");grad.addColorStop(.65,"rgba(193,157,255,.28)");grad.addColorStop(1,"rgba(255,248,255,.95)");
        ctx.strokeStyle=grad;ctx.lineWidth=5;ctx.shadowBlur=15;ctx.shadowColor="#b58aff";ctx.beginPath();ctx.moveTo(0,-92);ctx.lineTo(0,8);ctx.stroke();
        ctx.fillStyle="#fff8ff";ctx.shadowBlur=18;ctx.beginPath();ctx.arc(0,9,6,0,Math.PI*2);ctx.fill();ctx.restore();continue;
      }
      if(hazard.type==="comet-warning"){
        const pulse=.5+.5*Math.sin(game.elapsed*13);ctx.globalAlpha=.38+pulse*.28;ctx.strokeStyle="#c9a7ff";ctx.shadowBlur=12;ctx.shadowColor="#a879ff";ctx.lineWidth=1.5;ctx.setLineDash([7,7]);ctx.beginPath();ctx.arc(0,0,hazard.radius,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=.10+pulse*.06;ctx.fillStyle="#a879ff";ctx.beginPath();ctx.arc(0,0,hazard.radius,0,Math.PI*2);ctx.fill();ctx.restore();continue;
      }
      if(hazard.type==="comet-impact"){
        const r=hazard.radius*(.16+pr*1.08);ctx.globalAlpha=fade*.62;ctx.strokeStyle="#d8c2ff";ctx.shadowBlur=18;ctx.shadowColor="#a879ff";ctx.lineWidth=2.2*(1-pr*.5);ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
        ctx.globalAlpha=fade*.24;ctx.fillStyle="#a879ff";ctx.beginPath();ctx.arc(0,0,hazard.radius*(.25+pr*.45),0,Math.PI*2);ctx.fill();
        for(let i=0;i<10;i++){const a=i*Math.PI/5+game.elapsed*1.4,inner=hazard.radius*(.22+pr*.18),outer=hazard.radius*(.48+pr*.5);ctx.globalAlpha=fade*.48;ctx.strokeStyle=i%2?"#9d72e8":"#f0e5ff";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);ctx.lineTo(Math.cos(a)*outer,Math.sin(a)*outer);ctx.stroke();}
      }else if(hazard.type==="comet-impact-core"){
        ctx.globalAlpha=fade;const r=hazard.radius*(.2+pr*1.3);const g=ctx.createRadialGradient(0,0,1,0,0,r);g.addColorStop(0,"rgba(255,255,255,.88)");g.addColorStop(.25,"rgba(216,190,255,.62)");g.addColorStop(1,"rgba(151,104,235,0)");ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
      }else{
        ctx.globalAlpha=.8*fade;ctx.strokeStyle="#bd96ff";ctx.shadowBlur=15;ctx.shadowColor="#a878ff";ctx.lineWidth=2.2;ctx.beginPath();ctx.arc(0,0,hazard.radius*Math.max(.2,pr),0,Math.PI*2);ctx.stroke();
      }
      ctx.restore();continue;
    }
    if(hazard.type==="fractal-split"||hazard.type==="fractal-current"){const pr=1-hazard.life/Math.max(.001,hazard.maxLife||hazard.life);ctx.save();ctx.globalAlpha=.8*(1-pr*.55);ctx.strokeStyle="#72e6c2";ctx.shadowBlur=18;ctx.shadowColor="#72e6c2";ctx.lineWidth=2;for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(hazard.x,hazard.y,hazard.radius*(.35+pr*.75),game.elapsed*(i%2?-1:1)+i*2.1,game.elapsed*(i%2?-1:1)+i*2.1+Math.PI*1.25);ctx.stroke();}ctx.restore();continue;}
    if (hazard.type === "illusion-shift" || hazard.type === "illusion-burst" || hazard.type === "illusion-fade" || hazard.type === "illusion-dodge") { const pr=1-hazard.life/Math.max(.001,hazard.maxLife||hazard.life);ctx.save();ctx.globalAlpha=1-pr;ctx.strokeStyle=hazard.type==="illusion-fade"?"#c7baff":"#9d82ff";ctx.shadowBlur=20;ctx.shadowColor="#9d82ff";ctx.lineWidth=hazard.type==="illusion-burst"?3:2;for(let i=0;i<(hazard.type==="illusion-burst"?3:2);i++){ctx.beginPath();ctx.arc(hazard.x,hazard.y,hazard.radius*(.25+pr*(.8+i*.28)),game.elapsed*(i%2? -1:1)+i,game.elapsed*(i%2?-1:1)+i+Math.PI*1.55);ctx.stroke();}for(let i=0;i<8;i++){const a=i*Math.PI/4+game.elapsed*2;ctx.beginPath();ctx.moveTo(hazard.x+Math.cos(a)*hazard.radius*.35,hazard.y+Math.sin(a)*hazard.radius*.35);ctx.lineTo(hazard.x+Math.cos(a)*hazard.radius*(.55+pr*.65),hazard.y+Math.sin(a)*hazard.radius*(.55+pr*.65));ctx.stroke();}ctx.restore();continue; }
    if (hazard.type === "aleph-launch" || hazard.type === "aleph-clearing" || hazard.type === "aleph-hit" || hazard.type === "aleph-heal" || hazard.type === "aleph-airstrike") {
      const pr=clamp(1-hazard.life/Math.max(.001,hazard.maxLife||hazard.life),0,1), fade=1-pr;
      ctx.save();ctx.translate(hazard.x,hazard.y);ctx.globalCompositeOperation="lighter";ctx.globalAlpha=fade;
      if(hazard.type==="aleph-airstrike"){
        const r=hazard.radius;ctx.shadowBlur=0;ctx.shadowColor="#9befff";
        ctx.fillStyle=`rgba(180,250,255,${.18*fade})`;ctx.beginPath();ctx.arc(0,0,r*(.18+pr*.5),0,Math.PI*2);ctx.fill();
        ctx.strokeStyle="#e9ffff";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-r*2.1);ctx.lineTo(0,-r*.12);ctx.stroke();
        ctx.strokeStyle="#83eaff";ctx.lineWidth=2;for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(0,0,r*(.28+i*.24)*( .65+pr*.45),r*(.13+i*.12),0,0,Math.PI*2);ctx.stroke();}
        ctx.strokeStyle="#f4ffff";ctx.lineWidth=1.4;for(let i=0;i<8;i++){const a=i*Math.PI/4+game.elapsed*.18;ctx.beginPath();ctx.moveTo(Math.cos(a)*r*.25,Math.sin(a)*r*.25);ctx.lineTo(Math.cos(a)*r*(.72+pr*.3),Math.sin(a)*r*(.72+pr*.3));ctx.stroke();}
        ctx.fillStyle="#ffffff";ctx.beginPath();ctx.arc(0,0,5+pr*5,0,Math.PI*2);ctx.fill();
      } else {
        const heal=hazard.type==="aleph-heal", hit=hazard.type==="aleph-hit";ctx.strokeStyle=heal?"#9dffd8":"#8ce8ff";ctx.shadowBlur=0;ctx.shadowColor=ctx.strokeStyle;ctx.lineWidth=hit?2.5:1.8;
        const base=hazard.radius*(.2+pr*(hit?1.3:1.15));
        for(let i=0;i<(hit?1:2);i++){ctx.beginPath();ctx.ellipse(0,0,base*(.65+i*.2),base*(.42+i*.16),i*.7+game.elapsed*.2,0,Math.PI*2);ctx.stroke();}
        for(let i=0;i<4;i++){const a=i*Math.PI/2+game.elapsed*(heal?-.5:.7);ctx.beginPath();ctx.moveTo(Math.cos(a)*base*.3,Math.sin(a)*base*.3);ctx.lineTo(Math.cos(a)*base*(.7+pr*.3),Math.sin(a)*base*(.7+pr*.3));ctx.stroke();}
      }
      ctx.restore();continue;
    }
    if (hazard.type === "mechanist-airstrike") {
      const progress=clamp(1-hazard.life/Math.max(.001,hazard.maxLife||hazard.life),0,1), pulse=.5+.5*Math.sin(game.elapsed*18), voidMech=game.coopSkin==="mechanist"&&game.character==="mechanist", beam=voidMech?"#b77aff":"#ff493d", rim=voidMech?"#f0dcff":"#ffb08a"; ctx.save();ctx.translate(hazard.x,hazard.y);ctx.globalAlpha=.55+progress*.4;
      // 多层锁定圈、旋转扫描刻度、垂直光束与爆心核心。
      ctx.fillStyle=`rgba(255,70,55,${.08+.08*pulse})`;ctx.beginPath();ctx.arc(0,0,hazard.radius*(.7+.3*progress),0,Math.PI*2);ctx.fill();
      for(let i=0;i<3;i++){ctx.strokeStyle=i===0?beam:i===1?rim:(voidMech?"#fff4ff":"#fff0cf");ctx.lineWidth=i===0?3:1.4;ctx.setLineDash(i===1?[4,7]:[]);ctx.beginPath();ctx.arc(0,0,hazard.radius*(.35+i*.3),game.elapsed*(i%2?-.8:1.1),game.elapsed*(i%2?-.8:1.1)+Math.PI*1.65);ctx.stroke();}
      ctx.setLineDash([]);ctx.strokeStyle=voidMech?"#dfc1ff":"#ffb09a";ctx.lineWidth=1.5;for(let i=0;i<16;i++){const a=i*Math.PI/8+game.elapsed*.35,r1=hazard.radius*.82,r2=hazard.radius*(.94+.04*pulse);ctx.beginPath();ctx.moveTo(Math.cos(a)*r1,Math.sin(a)*r1);ctx.lineTo(Math.cos(a)*r2,Math.sin(a)*r2);ctx.stroke();}
      ctx.strokeStyle=beam;ctx.lineWidth=3;ctx.shadowBlur=25;ctx.shadowColor=beam;ctx.beginPath();ctx.moveTo(0,-hazard.radius*1.7);ctx.lineTo(0,-10);ctx.stroke();ctx.fillStyle="#fff2d9";ctx.beginPath();ctx.arc(0,0,5+progress*5,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#fff2d9";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-12,0);ctx.lineTo(12,0);ctx.moveTo(0,-12);ctx.lineTo(0,12);ctx.stroke();ctx.restore(); continue;
    }
    if (hazard.type === "mechanist-blast") { const pr=1-hazard.life/Math.max(.001,hazard.maxLife||hazard.life), voidMech=game.coopSkin==="mechanist"&&game.character==="mechanist", core=voidMech?"#b77aff":"#ff513d";ctx.save();ctx.translate(hazard.x,hazard.y);ctx.globalAlpha=1-pr;ctx.shadowBlur=28;ctx.shadowColor=core;ctx.fillStyle=voidMech?`rgba(155,82,230,${.3*(1-pr)})`:`rgba(255,90,52,${.24*(1-pr)})`;ctx.beginPath();ctx.arc(0,0,hazard.radius*(.2+pr),0,Math.PI*2);ctx.fill();for(let i=0;i<3;i++){ctx.strokeStyle=i===1?"#fff1ff":core;ctx.lineWidth=4-i;ctx.beginPath();ctx.arc(0,0,hazard.radius*(.25+pr*(i===1?0.55:0.35)),0,Math.PI*2);ctx.stroke();}for(let i=0;i<12;i++){const a=i*Math.PI/6+game.elapsed*2;ctx.strokeStyle=voidMech?"#e6ccff":"#ffd2a8";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(Math.cos(a)*hazard.radius*.25,Math.sin(a)*hazard.radius*.25);ctx.lineTo(Math.cos(a)*hazard.radius*(.55+pr*.35),Math.sin(a)*hazard.radius*(.55+pr*.35));ctx.stroke();}ctx.restore();continue; }
    if (hazard.type === "mechanist-hit") { const pr=1-hazard.life/Math.max(.001,hazard.maxLife||hazard.life), voidMech=game.coopSkin==="mechanist"&&game.character==="mechanist";ctx.save();ctx.globalAlpha=1-pr;ctx.strokeStyle=voidMech?"#e2caff":"#baf5ff";ctx.shadowBlur=14;ctx.shadowColor=voidMech?"#a65cff":"#63d8ff";ctx.lineWidth=2;ctx.beginPath();ctx.arc(hazard.x,hazard.y,hazard.radius*(.3+pr),0,Math.PI*2);ctx.stroke();ctx.restore();continue; }
    if (hazard.type === "zero-bombardment") {
      const progress=clamp(1-hazard.life/hazard.maxLife,0,1), pulse=.82+.18*Math.sin(game.elapsed*18);
      ctx.save();ctx.translate(hazard.x,hazard.y);ctx.globalCompositeOperation="lighter";
      ctx.globalAlpha=.35+progress*.55;ctx.strokeStyle="#ff604d";ctx.fillStyle="rgba(255,70,55,.12)";ctx.shadowBlur=22;ctx.shadowColor="#ff4e43";ctx.lineWidth=2.5;
      ctx.beginPath();ctx.arc(0,0,hazard.radius*(.72+progress*.28),0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.globalAlpha=.9;ctx.setLineDash([7,5]);ctx.beginPath();ctx.arc(0,0,hazard.radius*(.28+.72*progress)*pulse,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
      ctx.strokeStyle="#ffd2b7";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-12,0);ctx.lineTo(12,0);ctx.moveTo(0,-12);ctx.lineTo(0,12);ctx.stroke();
      ctx.fillStyle="#ffb29a";ctx.font="bold 10px monospace";ctx.textAlign="center";ctx.fillText("IMPACT",0,-hazard.radius-9);ctx.restore();continue;
    }
    if (hazard.type === "zero-blast") {
      const q=clamp(1-hazard.life/hazard.maxLife,0,1);ctx.save();ctx.translate(hazard.x,hazard.y);ctx.globalCompositeOperation="lighter";ctx.globalAlpha=1-q;ctx.strokeStyle="#ff775c";ctx.shadowBlur=26;ctx.shadowColor="#ff604c";ctx.lineWidth=7*(1-q)+1;ctx.beginPath();ctx.arc(0,0,hazard.radius*(.35+q),0,Math.PI*2);ctx.stroke();ctx.fillStyle="rgba(255,105,75,.18)";ctx.beginPath();ctx.arc(0,0,hazard.radius*(.2+q*.8),0,Math.PI*2);ctx.fill();ctx.restore();continue;
    }
    if (hazard.type === "enemy-pulse" || hazard.type === "enemy-warning") {
      const progress = 1 - hazard.life / Math.max(0.001, hazard.maxLife || hazard.life);
      ctx.save(); ctx.globalAlpha = hazard.type === "enemy-warning" ? 0.35 + progress * 0.6 : 0.25 + progress * 0.65;
      ctx.strokeStyle = hazard.color || COLORS.pink; ctx.fillStyle = `${hazard.color || COLORS.pink}22`; ctx.lineWidth = 2;
      const r = hazard.type === "enemy-pulse" ? hazard.radius * (0.25 + progress * 0.75) : hazard.radius;
      ctx.beginPath(); ctx.arc(hazard.x, hazard.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore(); continue;
    }
    // 旅者专属爆炸 / 光柱特效：分层冲击环、碎片放射与高亮核心。
    if (hazard.type === "traveller-explosion" || hazard.type === "traveller-pillar" || hazard.type === "traveller-hit" || hazard.type === "traveller-wave") {
      const progress = clamp(1 - hazard.life / Math.max(0.001, hazard.maxLife), 0, 1);
      ctx.save();
      ctx.translate(hazard.x, hazard.y);
      ctx.globalAlpha = 1 - progress;
      ctx.strokeStyle = "#e4d9ff"; ctx.fillStyle = "rgba(228,217,255,.14)";
      ctx.shadowBlur = hazard.type === "traveller-pillar" ? 30 : 22; ctx.shadowColor = "#b9a6ff";
      if (hazard.type === "traveller-pillar") {
        const r = hazard.radius * (0.35 + progress * 1.8);
        ctx.fillStyle = `rgba(228,217,255,${0.18 * (1-progress)})`;
        ctx.beginPath(); ctx.ellipse(0, 0, r * 0.62, r, 0, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 7 * (1-progress) + 1;
        ctx.beginPath(); ctx.ellipse(0, 0, r * 0.45, r, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = "#fff8e6"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, -r * 1.65); ctx.lineTo(0, r * 1.65); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2); ctx.stroke();
      } else if (hazard.type === "traveller-wave") {
        const r = hazard.radius * progress;
        ctx.lineWidth = 8 * (1-progress) + 1;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = "#fff8e6"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, Math.max(0, r - 12), 0, Math.PI * 2); ctx.stroke();
      } else {
        const maxR = hazard.type === "traveller-explosion" ? hazard.radius : 20;
        const r = maxR * (0.25 + progress * 0.9);
        ctx.fillStyle = `rgba(185,166,255,${0.22 * (1-progress)})`;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = hazard.type === "traveller-explosion" ? 4 * (1-progress) + 1 : 2;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = "#fff8e6"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.stroke();
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4 + progress * 0.7;
          const inner = r * 0.7, outer = r * (1.15 + (i % 2) * 0.2);
          ctx.beginPath(); ctx.moveTo(Math.cos(a)*inner, Math.sin(a)*inner); ctx.lineTo(Math.cos(a)*outer, Math.sin(a)*outer); ctx.stroke();
        }
        ctx.fillStyle = "#fff8e6"; ctx.beginPath(); ctx.arc(0, 0, Math.max(1, 5 * (1-progress)), 0, Math.PI*2); ctx.fill();
      }
      ctx.restore();
      continue;
    }
    if (hazard.type === "phantom-heal" || hazard.type === "dodge-burst") {
      const progress = 1 - hazard.life / hazard.maxLife;
      ctx.save();
      ctx.globalAlpha = 1 - progress;
      ctx.strokeStyle = hazard.type === "phantom-heal" ? "#a8ffe0" : "#e9ddff";
      ctx.shadowBlur = 16; ctx.shadowColor = ctx.strokeStyle;
      ctx.lineWidth = hazard.type === "phantom-heal" ? 2 : 3;
      ctx.beginPath(); ctx.arc(hazard.x, hazard.y, hazard.radius * (0.55 + progress * 1.1), 0, Math.PI * 2); ctx.stroke();
      if (hazard.type === "phantom-heal") {
        ctx.beginPath(); ctx.moveTo(hazard.x - 4, hazard.y); ctx.lineTo(hazard.x + 4, hazard.y); ctx.moveTo(hazard.x, hazard.y - 4); ctx.lineTo(hazard.x, hazard.y + 4); ctx.stroke();
      }
      ctx.restore();
    } else if (hazard.type === "phantom-domain") {
      const remaining = Math.max(0, Math.min(hazard.maxLife || 7, hazard.life));
      if (game.phantomSpringSkin) {
        const progress = 1 - remaining / Math.max(0.001, hazard.maxLife || 7);
        const pulse = .5 + .5 * Math.sin(game.elapsed * 5.2);
        ctx.save(); ctx.translate(hazard.x, hazard.y); ctx.globalCompositeOperation = "lighter";
        const wash = ctx.createRadialGradient(0,0,20,0,0,hazard.radius);
        wash.addColorStop(0,"rgba(190,18,43,.18)"); wash.addColorStop(.72,"rgba(130,12,34,.10)"); wash.addColorStop(1,"rgba(90,8,24,.015)");
        ctx.fillStyle=wash;ctx.beginPath();ctx.arc(0,0,hazard.radius,0,Math.PI*2);ctx.fill();
        // 双层朱红边界与金色回纹
        ctx.globalAlpha=.78+pulse*.14;ctx.strokeStyle="#ff5b68";ctx.shadowBlur=20;ctx.shadowColor="#e51d3c";ctx.lineWidth=3;ctx.setLineDash([16,7]);ctx.beginPath();ctx.arc(0,0,hazard.radius*(.985+pulse*.012),game.elapsed*.22,game.elapsed*.22+Math.PI*2);ctx.stroke();
        ctx.setLineDash([3,9]);ctx.strokeStyle="#ffd58a";ctx.shadowColor="#ffb84e";ctx.lineWidth=1.8;ctx.globalAlpha=.62;ctx.beginPath();ctx.arc(0,0,hazard.radius*.91,-game.elapsed*.34,-game.elapsed*.34+Math.PI*2);ctx.stroke();ctx.setLineDash([]);
        // 八道绸带状径向纹路，低频旋转，避免高密度绘制
        ctx.globalAlpha=.28+pulse*.10;ctx.strokeStyle="#ff9b78";ctx.lineWidth=2;
        for(let i=0;i<8;i++){const a=i*Math.PI/4+game.elapsed*(i%2?-.08:.08);ctx.beginPath();ctx.moveTo(Math.cos(a)*54,Math.sin(a)*54);ctx.quadraticCurveTo(Math.cos(a+.08)*hazard.radius*.55,Math.sin(a+.08)*hazard.radius*.55,Math.cos(a+.04)*hazard.radius*.94,Math.sin(a+.04)*hazard.radius*.94);ctx.stroke();}
        // 中央春节灯笼印记与倒计时
        ctx.globalAlpha=.9;ctx.strokeStyle="#ffd98f";ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,42,game.elapsed*.45,game.elapsed*.45+Math.PI*2);ctx.stroke();
        ctx.fillStyle="rgba(153,14,37,.82)";ctx.strokeStyle="#ffe2a3";ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(-24,-31,48,62,12);ctx.fill();ctx.stroke();
        ctx.strokeStyle="#ffca75";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-16,-8);ctx.lineTo(16,-8);ctx.moveTo(-16,9);ctx.lineTo(16,9);ctx.stroke();
        ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#fff0c8";ctx.font="bold 14px monospace";ctx.fillText(`${remaining.toFixed(1)}s`,0,1);
        ctx.globalAlpha=.78;ctx.font="10px sans-serif";ctx.fillStyle="#ffd58a";ctx.fillText("新春领域",0,51);
        ctx.restore();
      } else {

      const progress = 1 - remaining / Math.max(0.001, hazard.maxLife || 7);
      const pulse = 0.5 + 0.5 * Math.sin(game.elapsed * 4.8);
      ctx.save();
      ctx.translate(hazard.x, hazard.y);
      ctx.globalCompositeOperation = "lighter";

      // 幽冥领域底色：中心较亮、边缘透明，避免整块紫色遮住战斗信息。
      const wash = ctx.createRadialGradient(0, 0, 18, 0, 0, hazard.radius);
      wash.addColorStop(0, "rgba(135,91,225,0.17)");
      wash.addColorStop(0.72, "rgba(93,56,166,0.09)");
      wash.addColorStop(1, "rgba(75,42,145,0.015)");
      ctx.fillStyle = wash;
      ctx.beginPath(); ctx.arc(0, 0, hazard.radius, 0, Math.PI * 2); ctx.fill();

      // 双层边界：外环标识领域范围，内环反向旋转形成空间折叠感。
      ctx.globalAlpha = 0.72 + pulse * 0.18;
      ctx.strokeStyle = "#d8c6ff"; ctx.shadowBlur = 22; ctx.shadowColor = "#a879ff"; ctx.lineWidth = 3;
      ctx.setLineDash([18, 9]);
      ctx.beginPath(); ctx.arc(0, 0, hazard.radius * (0.985 + pulse * 0.012), game.elapsed * 0.32, game.elapsed * 0.32 + Math.PI * 2); ctx.stroke();
      ctx.setLineDash([4, 12]); ctx.lineWidth = 1.6; ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.arc(0, 0, hazard.radius * 0.91, -game.elapsed * 0.52, -game.elapsed * 0.52 + Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      // 八道向心能量脉络与旋转内环，强化领域内部的空间感。
      ctx.globalAlpha = 0.24 + pulse * 0.13;
      ctx.strokeStyle = "#bca2ff"; ctx.lineWidth = 1.2;
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6 + game.elapsed * (i % 2 ? -0.12 : 0.12);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 58, Math.sin(a) * 58);
        ctx.lineTo(Math.cos(a + 0.035) * hazard.radius * 0.94, Math.sin(a + 0.035) * hazard.radius * 0.94);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.52;
      ctx.strokeStyle = "#cbb8ff"; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(0, 0, 62 + pulse * 5, game.elapsed * 0.9, game.elapsed * 0.9 + Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 46, -game.elapsed * 1.15, -game.elapsed * 1.15 + Math.PI * 2); ctx.stroke();

      // 领域中央的剩余时间与环形进度，直接对应实际领域 life。
      const ringStart = -Math.PI / 2;
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = "rgba(222,207,255,0.28)"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = remaining <= 2 ? "#ffd4f4" : "#e4d7ff";
      ctx.shadowBlur = 13; ctx.shadowColor = remaining <= 2 ? "#ff8bd6" : "#b58aff";
      ctx.beginPath(); ctx.arc(0, 0, 30, ringStart, ringStart + Math.PI * 2 * (remaining / Math.max(0.001, hazard.maxLife || 7))); ctx.stroke();
      ctx.shadowBlur = 0; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = "#f4edff"; ctx.font = "bold 17px monospace";
      ctx.fillText(`${remaining.toFixed(1)}s`, 0, 1);
      ctx.globalAlpha = 0.72; ctx.font = "9px sans-serif"; ctx.fillStyle = "#d7c8ff";
      ctx.fillText("领域剩余", 0, 48);
      ctx.restore();
      }
    } else if (hazard.type === "bulwark-ring" || hazard.type === "singularity-collapse") {
      const progress = 1 - hazard.life / hazard.maxLife;
      const color = hazard.type === "bulwark-ring" ? COLORS.violet : COLORS.orange;
      ctx.save(); ctx.strokeStyle = color; ctx.globalAlpha = 1 - progress; ctx.lineWidth = hazard.type === "bulwark-ring" ? 4 : 6;
      ctx.beginPath(); ctx.arc(hazard.x, hazard.y, hazard.radius * progress, 0, Math.PI * 2); ctx.stroke();
      if (hazard.type === "singularity-collapse") { ctx.globalAlpha = .3 + progress * .4; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(hazard.x, hazard.y, hazard.radius * (1-progress) * .45, 0, Math.PI*2); ctx.fill(); }
      ctx.restore();
    } else if (hazard.type === "judge-explosion") {
      const progress=1-hazard.life/hazard.maxLife, r=hazard.radius*(.18+progress*.95);
      ctx.save();ctx.translate(hazard.x,hazard.y);ctx.globalAlpha=1-progress;ctx.globalCompositeOperation="lighter";
      const voidJudge=game.coopSkin==="judge"&&game.character==="judge";const grad=ctx.createRadialGradient(0,0,2,0,0,r);grad.addColorStop(0,voidJudge?"rgba(255,245,255,.96)":"rgba(255,255,230,.9)");grad.addColorStop(.28,voidJudge?"rgba(177,105,255,.58)":"rgba(255,195,82,.48)");grad.addColorStop(1,voidJudge?"rgba(100,35,190,0)":"rgba(255,93,54,0)");ctx.fillStyle=grad;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
      const rHit=!!hazard.judgeR;
      ctx.strokeStyle=voidJudge?(rHit?"#f4caff":"#bd8aff"):(rHit?"#ff536d":"#fff2bd");ctx.lineWidth=(rHit?5:3)*(1-progress)+.5;ctx.shadowBlur=rHit?30:20;ctx.shadowColor=voidJudge?"#8e45ed":(rHit?"#ff315b":"#ffb94d");ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
      // 多层冲击环 + 十字裂光，让 R 的每次弹幕命中都能和普通命中区分开。
      ctx.strokeStyle=voidJudge?"#e8caff":(rHit?"#fff0b5":"#ffad4d");ctx.lineWidth=rHit?3:2;ctx.beginPath();ctx.arc(0,0,r*(.58+progress*.18),0,Math.PI*2);ctx.stroke();
      for(let i=0;i<(rHit?12:8);i++){const a=i*Math.PI/(rHit?6:4)+progress*.35,inner=r*(.38+progress*.2),outer=r*(.78+progress*.35);ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);ctx.lineTo(Math.cos(a)*outer,Math.sin(a)*outer);ctx.stroke();}
      if(rHit){ctx.rotate(Math.PI/4+progress*.25);ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-r*.75,0);ctx.lineTo(r*.75,0);ctx.moveTo(0,-r*.75);ctx.lineTo(0,r*.75);ctx.stroke();}
      ctx.restore();
    } else if (hazard.type === "judge-r-detonation") {
      const progress=clamp(1-hazard.life/Math.max(.001,hazard.maxLife),0,1);
      ctx.save();ctx.globalCompositeOperation="lighter";
      // 强制可见的 R 终结爆炸：先白金闪屏，再扩散金红环与放射裂光。
      const voidJudge=game.coopSkin==="judge"&&game.character==="judge";ctx.globalAlpha=(1-progress)*.72;ctx.fillStyle=voidJudge?"#ead4ff":"#fff2c2";ctx.fillRect(0,0,game.width,game.height);
      ctx.translate(hazard.x,hazard.y);
      const maxR=Math.hypot(game.width,game.height)*.78,r=maxR*(.08+progress*.92);
      ctx.globalAlpha=1-progress;const grad=ctx.createRadialGradient(0,0,1,0,0,r);grad.addColorStop(0,"rgba(255,255,245,.95)");grad.addColorStop(.18,voidJudge?"rgba(181,112,255,.76)":"rgba(255,220,128,.72)");grad.addColorStop(.52,voidJudge?"rgba(104,42,180,.32)":"rgba(255,70,100,.28)");grad.addColorStop(1,voidJudge?"rgba(75,24,140,0)":"rgba(255,55,95,0)");ctx.fillStyle=grad;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
      for(let i=0;i<28;i++){const a=i*Math.PI*2/28+progress*.22,inner=r*(.18+(i%3)*.035),outer=r*(.65+(i%4)*.09);ctx.strokeStyle=voidJudge?(i%2?"#9e59ef":"#f5eaff"):(i%2?"#ff647e":"#fff1b5");ctx.globalAlpha=(1-progress)*.9;ctx.lineWidth=3*(1-progress)+.5;ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);ctx.lineTo(Math.cos(a)*outer,Math.sin(a)*outer);ctx.stroke();}
      ctx.restore();
    } else if (hazard.type === "judge-execution-flash") {
      const progress=1-hazard.life/hazard.maxLife;ctx.save();ctx.translate(hazard.x,hazard.y);ctx.globalAlpha=1-progress;ctx.globalCompositeOperation="lighter";ctx.strokeStyle="#fff2bd";ctx.shadowBlur=32;ctx.shadowColor="#ffdb79";ctx.lineWidth=5*(1-progress)+.5;ctx.beginPath();ctx.arc(0,0,8+progress*(hazard.radius||90),0,Math.PI*2);ctx.stroke();ctx.fillStyle="rgba(255,235,170,.25)";ctx.beginPath();ctx.arc(0,0,progress*55,0,Math.PI*2);ctx.fill();ctx.restore();
    } else if (hazard.type === "judge-execution-burst") {
      const progress=1-hazard.life/hazard.maxLife, r=hazard.radius*(.15+progress);
      ctx.save();ctx.translate(hazard.x,hazard.y);ctx.globalAlpha=1-progress;ctx.globalCompositeOperation="lighter";
      const g=ctx.createRadialGradient(0,0,1,0,0,r);g.addColorStop(0,"rgba(255,255,245,.95)");g.addColorStop(.22,"rgba(255,217,119,.72)");g.addColorStop(.58,"rgba(255,77,109,.28)");g.addColorStop(1,"rgba(255,55,95,0)");ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
      for(let i=0;i<16;i++){const a=i*Math.PI/8+progress*.4,inner=r*(.3+progress*.2),outer=r*(.72+progress*.45);ctx.strokeStyle=i%2?"#ff6a86":"#fff0b5";ctx.lineWidth=2*(1-progress)+.4;ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);ctx.lineTo(Math.cos(a)*outer,Math.sin(a)*outer);ctx.stroke();}ctx.restore();
    } else if (hazard.type === "judge-cross") {
      const progress=1-hazard.life/hazard.maxLife;ctx.save();const pulse=.82+Math.sin(game.elapsed*18)*.08;ctx.globalAlpha=hazard.fired?.75:.35+progress*.55;ctx.translate(hazard.x,hazard.y);ctx.rotate(Math.PI/4);ctx.strokeStyle="#ffe6a1";ctx.fillStyle="rgba(255,211,104,.10)";ctx.lineWidth=2.5;ctx.shadowBlur=24;ctx.shadowColor="#ffe6a1";ctx.beginPath();ctx.arc(0,0,hazard.radius*pulse,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.setLineDash([5,5]);ctx.beginPath();ctx.arc(0,0,hazard.radius*.78,-game.elapsed*2,Math.PI*2-game.elapsed*2);ctx.stroke();ctx.setLineDash([]);ctx.rotate(-Math.PI/4);ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-hazard.radius*.72,0);ctx.lineTo(hazard.radius*.72,0);ctx.moveTo(0,-hazard.radius*.72);ctx.lineTo(0,hazard.radius*.72);ctx.stroke();ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-hazard.radius*.42,-hazard.radius*.42);ctx.lineTo(hazard.radius*.42,hazard.radius*.42);ctx.moveTo(hazard.radius*.42,-hazard.radius*.42);ctx.lineTo(-hazard.radius*.42,hazard.radius*.42);ctx.stroke();for(let k=0;k<8;k++){const a=k*Math.PI/4+game.elapsed*.3;ctx.beginPath();ctx.moveTo(Math.cos(a)*hazard.radius*.85,Math.sin(a)*hazard.radius*.85);ctx.lineTo(Math.cos(a)*hazard.radius,Math.sin(a)*hazard.radius);ctx.stroke();}ctx.restore();
    } else if (hazard.type === "judge-scales") {
      const progress=1-hazard.life/hazard.maxLife;
      if(game.coopSkin==="judge"&&game.character==="judge"){
        const cx=game.width*.5,cy=game.height*.3,base=Math.min(game.width,game.height)*.105;ctx.save();ctx.translate(cx,cy);ctx.globalCompositeOperation="lighter";
        const glow=ctx.createRadialGradient(0,0,2,0,0,base*2.8);glow.addColorStop(0,"rgba(5,2,12,.98)");glow.addColorStop(.28,"rgba(18,7,34,.94)");glow.addColorStop(.48,"rgba(126,57,190,.35)");glow.addColorStop(1,"rgba(100,40,170,0)");ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,0,base*2.8,0,Math.PI*2);ctx.fill();
        for(let i=0;i<4;i++){ctx.save();ctx.rotate(game.elapsed*(i%2?-.28:.42)+i*.5);ctx.strokeStyle=i===1?"#f3dcff":"#a65ce8";ctx.shadowColor="#9e45ef";ctx.shadowBlur=24;ctx.lineWidth=i===1?5:2;ctx.beginPath();ctx.ellipse(0,0,base*(1.05+i*.22),base*(.24+i*.07),-.16,0,Math.PI*2);ctx.stroke();ctx.restore();}
        ctx.fillStyle="#030108";ctx.beginPath();ctx.arc(0,0,base*.48,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#f0d7ff";ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,base*.52,0,Math.PI*2);ctx.stroke();
        for(let i=0;i<18;i++){const a=i*Math.PI/9+game.elapsed*.17;ctx.strokeStyle=i%2?"#b77aff":"#f2e5ff";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(Math.cos(a)*base*1.2,Math.sin(a)*base*1.2);ctx.lineTo(Math.cos(a)*base*(1.55+(i%3)*.16),Math.sin(a)*base*(1.55+(i%3)*.16));ctx.stroke();}ctx.restore();
      }else{ctx.save();ctx.globalAlpha=.35+Math.sin(game.elapsed*8)*.12;ctx.strokeStyle="#f7d985";ctx.fillStyle="rgba(247,217,133,.08)";ctx.lineWidth=2.4;ctx.shadowBlur=25;ctx.shadowColor="#f7d985";const cx=game.width*.5, top=game.height*.18, span=Math.min(game.width*.32,250);ctx.beginPath();ctx.arc(cx,top+game.height*.13,span*.9,0,Math.PI*2);ctx.stroke();
      // ornate balance beam, central pillar, chains and pans
      ctx.beginPath();ctx.moveTo(cx,top+game.height*.28);ctx.lineTo(cx,top);ctx.lineTo(cx-span*.72,top+game.height*.035);ctx.lineTo(cx+span*.72,top+game.height*.035);ctx.moveTo(cx-span*.72,top+game.height*.035);ctx.lineTo(cx-span*.72,top+game.height*.19);ctx.moveTo(cx+span*.72,top+game.height*.035);ctx.lineTo(cx+span*.72,top+game.height*.19);ctx.stroke();
      for(const side of [-1,1]){const x=cx+side*span*.72,y=top+game.height*.19;ctx.beginPath();ctx.moveTo(x-span*.2,y);ctx.quadraticCurveTo(x,y+14,x+span*.2,y);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(x-span*.2,y);ctx.lineTo(x+span*.2,y);ctx.stroke();}
      ctx.beginPath();ctx.moveTo(cx-span*.12,top+game.height*.28);ctx.lineTo(cx,top+game.height*.23);ctx.lineTo(cx+span*.12,top+game.height*.28);ctx.closePath();ctx.stroke();for(let k=0;k<13;k++){const a=k*Math.PI*2/13+game.elapsed*.25;ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*span*.98,top+game.height*.13+Math.sin(a)*span*.98);ctx.lineTo(cx+Math.cos(a)*(span*1.04),top+game.height*.13+Math.sin(a)*(span*1.04));ctx.stroke();}ctx.fillStyle="#fff2bb";ctx.font="bold 11px monospace";ctx.textAlign="center";ctx.fillText(game.judgeRTimer>0?`FINAL JUDGMENT · ${game.judgeRTimer.toFixed(1)}s`:`JUDGMENT · ${game.judgeQTimer.toFixed(1)}s`,cx,top+game.height*.34);ctx.restore();}
    } else if (hazard.type === "ultimate") {
      ctx.save();

      ctx.globalAlpha = hazard.life / hazard.maxLife;
      ctx.strokeStyle = "#d9c3ff";
      ctx.shadowBlur = 22;
      ctx.shadowColor = COLORS.violet;
      ctx.lineWidth = 4;

      ctx.beginPath();

      ctx.moveTo(0, 0);
      ctx.lineTo(game.width, game.height);

      ctx.moveTo(game.width, 0);
      ctx.lineTo(0, game.height);

      ctx.stroke();
      ctx.restore();
    }

    if (hazard.type === "fuse-laser") {
      ctx.save();
      const charging = hazard.telegraph > 0;
      ctx.globalAlpha = charging ? 0.42 + Math.sin(game.elapsed * 24) * 0.18 : 0.95;
      ctx.strokeStyle = charging ? COLORS.orange : COLORS.pink;
      ctx.shadowBlur = charging ? 10 : 24;
      ctx.shadowColor = charging ? COLORS.orange : COLORS.pink;
      ctx.lineWidth = charging ? 2 : 10;
      ctx.beginPath();
      ctx.moveTo(hazard.x1, hazard.y1);
      ctx.lineTo(hazard.x2, hazard.y2);
      ctx.stroke();
      if (!charging) {
        ctx.strokeStyle = "#fff3f8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(hazard.x1, hazard.y1);
        ctx.lineTo(hazard.x2, hazard.y2);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (hazard.type === "airstrike") {
      const progress = clamp(
        1 - hazard.life / hazard.maxLife,
        0,
        1
      );

      const radius =
        hazard.radius * (1 + progress * 0.25);

      ctx.save();

      ctx.globalAlpha = 0.5 + progress * 0.5;
      ctx.strokeStyle = hazard.eliteAirstrike ? "#ff5c8a" : COLORS.orange;
      ctx.fillStyle = hazard.eliteAirstrike ? "rgba(255,70,125,.16)" : "rgba(255,180,110,.10)";
      ctx.lineWidth = 2;
      ctx.shadowBlur = 12;
      ctx.shadowColor = hazard.eliteAirstrike ? "#ff5c8a" : COLORS.orange;

      ctx.beginPath();
      ctx.arc(
        hazard.x,
        hazard.y,
        radius,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.stroke();

      // 中心十字标记
      ctx.beginPath();

      ctx.moveTo(
        hazard.x - 8,
        hazard.y
      );
      ctx.lineTo(
        hazard.x + 8,
        hazard.y
      );

      ctx.moveTo(
        hazard.x,
        hazard.y - 8
      );
      ctx.lineTo(
        hazard.x,
        hazard.y + 8
      );

      ctx.stroke();
      ctx.restore();
    }

    if (hazard.type === "stalker-phase-portal") {
      const pulse = 0.8 + Math.sin(game.elapsed * 9 + (hazard.spin || 0)) * 0.15;
      ctx.save();
      ctx.translate(hazard.x, hazard.y);
      ctx.rotate(game.elapsed * 1.6 + (hazard.spin || 0));
      ctx.globalAlpha = clamp(hazard.life / hazard.maxLife, 0.2, 1);
      ctx.strokeStyle = COLORS.pink; ctx.shadowBlur = 22; ctx.shadowColor = COLORS.pink; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, hazard.radius * pulse, hazard.radius * 1.35, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([5, 5]); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(0, 0, hazard.radius * 0.55, hazard.radius * 1.05, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(-hazard.radius * 0.65, 0); ctx.lineTo(hazard.radius * 0.65, 0); ctx.moveTo(0, -hazard.radius * 0.8); ctx.lineTo(0, hazard.radius * 0.8); ctx.stroke();
      ctx.restore();
    }

    if (hazard.type === "stalker-rift" || hazard.type === "stalker-seal" || hazard.type === "stalker-warp-source") {
      const progress = clamp(1 - hazard.life / hazard.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(game.elapsed * 18);
      ctx.strokeStyle = COLORS.pink;
      ctx.fillStyle = "rgba(255,113,157,.10)";
      ctx.lineWidth = 2;
      ctx.shadowBlur = 16;
      ctx.shadowColor = COLORS.pink;
      ctx.beginPath();
      ctx.arc(hazard.x, hazard.y, hazard.radius * (0.85 + progress * 0.25), 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(hazard.x - 15, hazard.y); ctx.lineTo(hazard.x + 15, hazard.y);
      ctx.moveTo(hazard.x, hazard.y - 15); ctx.lineTo(hazard.x, hazard.y + 15);
      ctx.stroke();
      ctx.restore();
    }

    if (hazard.type === "stalker-telegraph" || hazard.type === "stalker-slash") {
      const telegraph = hazard.type === "stalker-telegraph";
      ctx.save();
      ctx.globalAlpha = telegraph ? 0.35 + 0.55 * Math.sin(game.elapsed * 22) : clamp(hazard.life / hazard.maxLife, 0, 1);
      ctx.strokeStyle = telegraph ? "#ff719d" : "#ffd5e1";
      ctx.shadowBlur = telegraph ? 12 : 24;
      ctx.shadowColor = COLORS.pink;
      ctx.lineWidth = telegraph ? 2 : 8;
      ctx.setLineDash(telegraph ? [8, 7] : []);
      ctx.beginPath();
      ctx.moveTo(hazard.x1, hazard.y1);
      ctx.lineTo(hazard.x2, hazard.y2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }
}

// ============================================================
// 渲染与帧循环
// ============================================================

function render() {
  if (game.mode === "endless") {
    drawEndlessBackground();
    ctx.save(); ctx.translate(-(game.camera?.x||0),-(game.camera?.y||0));
  } else drawBackground();
  drawHazards();
  drawBullets();
  drawMinions();
  drawJudgeCrosses();
  drawIllusionClones();
  drawFuseDrones();
  drawBoss();
  drawAlephEffects();
  drawFuseSummon();
  drawParadoxEffects();
  drawCometEffects();
  drawTravellerEffects();
  drawPlayer();
  if(game.mode==="endless"&&game.player){const p=game.player,e=game.endless||{},n=e.items?.refractionShield||0;for(let i=0;i<n;i++){const a=game.elapsed*1.8+i*Math.PI*2/n,x=p.x+Math.cos(a)*43,y=p.y+Math.sin(a)*43;ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.shadowBlur=15;ctx.shadowColor="#8ceeff";ctx.fillStyle="rgba(104,239,255,.28)";ctx.strokeStyle="#c9f8ff";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(7,-4);ctx.lineTo(6,7);ctx.lineTo(0,10);ctx.lineTo(-6,7);ctx.lineTo(-7,-4);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}for(const d of (e.drones||[])){ctx.save();ctx.translate(d.x,d.y);const a=Math.atan2(d.target?.y-d.y||0,d.target?.x-d.x||1);ctx.rotate(a);ctx.fillStyle="#143e53";ctx.strokeStyle="#8ceeff";ctx.shadowBlur=15;ctx.shadowColor="#68efff";ctx.beginPath();ctx.moveTo(13,0);ctx.lineTo(1,-8);ctx.lineTo(-11,0);ctx.lineTo(1,8);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle="#eaffff";ctx.beginPath();ctx.arc(2,0,2.5,0,Math.PI*2);ctx.fill();ctx.restore();}}
  if(game.boss?.type==="refraction-judge"&&game.player){ctx.save();ctx.textAlign="center";ctx.font="bold 11px sans-serif";ctx.fillStyle=(game.player.sin||0)>=16?"#ff7b86":"#e7d6a4";ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=8;ctx.fillText(`罪孽 ${game.player.sin||0}/20`,game.player.x,game.player.y-game.player.radius-13);ctx.restore();}
  drawParticles();
  drawDeathEffects();
  if (game.mode === "endless") { ctx.restore(); drawEndlessHud(); }
}
function drawEndlessBackground(){
  const w=game.width,h=game.height,cx=game.camera?.x||0,cy=game.camera?.y||0;ctx.clearRect(0,0,w,h);const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,"#07111f");g.addColorStop(1,"#0b1020");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);ctx.save();ctx.translate(-cx,-cy);const grid=64;ctx.strokeStyle="rgba(104,239,255,.09)";ctx.lineWidth=1;for(let x=Math.floor(cx/grid)*grid;x<cx+w+grid;x+=grid){ctx.beginPath();ctx.moveTo(x,cy-40);ctx.lineTo(x,cy+h+40);ctx.stroke();}for(let y=Math.floor(cy/grid)*grid;y<cy+h+grid;y+=grid){ctx.beginPath();ctx.moveTo(cx-40,y);ctx.lineTo(cx+w+40,y);ctx.stroke();}for(let i=0;i<24;i++){const x=((i*431+120)%6000),y=((i*719+280)%6000);ctx.fillStyle="rgba(115,175,220,.13)";ctx.fillRect(x,y,2,2);}ctx.restore();}
function drawEndlessHud(){
  const e=game.endless,p=game.player;if(!e||!p)return;
  ctx.save();ctx.setTransform(game.dpr,0,0,game.dpr,0,0);
  const w=game.width,h=game.height;
  ctx.fillStyle="rgba(4,10,22,.78)";ctx.fillRect(14,14,Math.min(340,w-28),66);
  ctx.strokeStyle="rgba(104,239,255,.45)";ctx.strokeRect(14,14,Math.min(340,w-28),66);
  ctx.fillStyle="#eaf7ff";ctx.font="bold 14px sans-serif";
  ctx.fillText(`LV.${e.level}  ·  ${e.kills} KILLS  ·  ${Math.floor(e.runTime/60)}:${String(Math.floor(e.runTime%60)).padStart(2,"0")}`,26,36);
  ctx.fillStyle="#172d43";ctx.fillRect(26,47,Math.min(310,w-52),9);
  ctx.fillStyle="#68efff";ctx.fillRect(26,47,Math.min(310,w-52)*(e.xp/e.xpNext),9);
  ctx.fillStyle="#a9c7e8";ctx.font="10px sans-serif";ctx.fillText(`${Math.floor(e.xp)} / ${e.xpNext} XP`,26,70);
  ctx.textAlign="right";ctx.fillStyle="#dcecff";ctx.font="bold 12px sans-serif";
  ctx.fillText(e.bossActive?`BOSS：${e.boss?.name||"交战中"}`:e.bossPending?"BOSS：等待挑战":`精英目标：${e.elite?"已出现":"等级 "+e.eliteDue}`,w-18,28);
  const items=e.items||{};ctx.fillStyle="#9fc7e8";ctx.font="11px sans-serif";
  ctx.fillText(`折射盾 ${items.refractionShield||0}/3 · 无人机 ${items.drone||0}/5 · 回复信标 ${items.beacon||0}/3 · 脉冲 ${items.pulse||0}/5`,w-18,47);
  ctx.fillStyle="#c8d8ee";ctx.font="10px sans-serif";
  const coreText=items.immortalCore?"不灭核心 READY":e.coreConsumed?"不灭核心 已消耗":"不灭核心 未获取";
  ctx.fillText(`${coreText} · 泣血 ${items.bloodletting||0}/3 · 分裂器 ${items.splitter||0}/4 · 坚守 ${items.bastion||0}`,w-18,64);
  if((e.bloodFireTimer||0)>0||(e.bloodDamageTimer||0)>0){ctx.fillStyle="#ff8ca5";ctx.font="bold 11px sans-serif";ctx.fillText(`泣血强化 ${Math.max(e.bloodFireTimer||0,e.bloodDamageTimer||0).toFixed(1)}s`,w-18,81);}
  if(e.bossActive&&e.boss){
    const bw=Math.min(360,w-48),bx=(w-bw)/2,by=18,ratio=clamp(e.boss.hp/e.boss.maxHp,0,1);
    ctx.textAlign="center";ctx.font="bold 11px sans-serif";ctx.fillStyle="#ffe5ff";ctx.shadowBlur=10;ctx.shadowColor="#e88cff";
    ctx.fillText(`BOSS  ${Math.ceil(e.boss.hp)} / ${e.boss.maxHp}`,w/2,by+10);
    ctx.shadowBlur=0;ctx.fillStyle="rgba(20,10,30,.88)";ctx.fillRect(bx,by+15,bw,7);
    ctx.fillStyle="#e88cff";ctx.fillRect(bx,by+15,bw*ratio,7);
    ctx.strokeStyle="#ffd8ff";ctx.lineWidth=1;ctx.strokeRect(bx,by+15,bw,7);
  }
  ctx.restore();
}

function frame(now) {
  const dt = Math.min(
    (now - (game.lastTime || now)) / 1000,
    0.033
  );

  game.lastTime = now;

  update(dt);
  // ZERO / Aleph use denser bespoke rendering. Keep simulation at the display refresh
  // rate, but cap only their canvas paint pass at 45 FPS to reduce GPU pressure.
  const specialRender = game.boss?.type === "zero" || game.character === "aleph";
  const renderInterval = specialRender ? (1000 / 45) : 0;
  if (!specialRender || now - (game.lastSpecialRender || 0) >= renderInterval) {
    render();
    if (specialRender) game.lastSpecialRender = now;
  }

  requestAnimationFrame(frame);
}

