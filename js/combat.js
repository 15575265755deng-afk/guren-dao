// 《故人刀》角色、敌人、战斗
(function(){
const GD = window.GD, U = GD.U, T = 32, I = GD.input, A = GD.audio;
GD.xpNeed = lv=>Math.floor(30*Math.pow(lv,1.6)+30);
GD.stats = function(s){
  const eq=s.eq||{}, it=k=>GD.ITEMS[eq[k]]||{}; const w=it('weapon'),a=it('armor'),c=it('charm');
  const sum=k=>(w[k]||0)+(a[k]||0)+(c[k]||0);
  const {dao,shen,nei}=s.attr;
  return {
    maxhp: 120+s.lv*14+nei*6+sum('hp'), maxmp: 40+nei*5+sum('mp'), maxst: 100+shen*4+sum('st'),
    atk: (w.atk||3)+dao*2+s.lv, def: sum('def'), spd: 150+shen*3+sum('spd'), crit: 5+shen*0.8+sum('crit'),
    skill: 1+nei*0.05, mpregen: 1.5+sum('mpregen'), gold: sum('gold'),
  };
};

// ---------------- 玩家 ----------------
GD.makePlayer = function(x,y){
  return {kind:'player',x,y,r:11,dir:0,face:Math.PI/2,state:'move',t:0,combo:0,queued:false,comboTimer:0,anim:'idle',at:0,
    blockT:-1,iframe:0,flash:0,kbx:0,kby:0,cd:{huifeng:0,pojun:0,zhenyue:0},stRegenDelay:0,counter:0,hitSet:null,dashAng:0};
};
const ATK_DUR=[0.34,0.32,0.52], ATK_MULT=[1,1.1,1.8]; GD.ATK_DUR=ATK_DUR;
// 沈砚新帧：普攻前加一段蓄力（秒），蓄力结束后才进入原来的 ATK_DUR 时间轴（判定点 k=0.42、前冲、连击/取消窗口都按原值）。0=和旧版一样
GD.playerWindup=c=>{ const PF=GD.PLAYER_FRAMES; return (PF&&PF.on&&PF.windup)?(PF.windup['atk'+c]||0):0; };
GD.updatePlayer = function(G,p,dt){
  const s=G.s, S=G.stats; p.at+=dt; p.flash=Math.max(0,p.flash-dt*5); p.iframe=Math.max(0,p.iframe-dt); p.counter=Math.max(0,p.counter-dt);
  for(const k in p.cd) p.cd[k]=Math.max(0,p.cd[k]-dt);
  if(p.state==='dead'){ p.t+=dt; return; }
  // 回复
  p.stRegenDelay-=dt;
  if(p.stRegenDelay<=0 && p.state!=='dodge') G.st=Math.min(S.maxst,G.st+(p.blockT>=0?12:40)*dt);
  if(p.atkLock>0) p.atkLock-=dt; if(G.potionCd>0) G.potionCd=Math.max(0,G.potionCd-dt);
  G.mp=Math.min(S.maxmp,G.mp+S.mpregen*dt);
  // 击退
  if(Math.abs(p.kbx)+Math.abs(p.kby)>1){ GD.moveActor(G.map,p,p.kbx*dt,p.kby*dt); const kd=p.kbL?Math.exp(-p.kbL*dt):Math.pow(0.002,dt); p.kbx*=kd; p.kby*=kd; }
  if(I.hit('potion')) G.useBestPotion('hp'); if(I.hit('potion2')) G.useBestPotion('mp');
  const mv=I.moveVec();
  if(p.comboTimer>0){p.comboTimer-=dt; if(p.comboTimer<=0)p.combo=0;}
  if(p.state==='hurt'){ p.t-=dt; p.anim='hurt'; if(p.t<=0) p.state='move'; return; }
  if(p.state==='move'){
    const wantBlock = I.isDown('block') && G.st>1;
    if(wantBlock&&p.blockT<0){p.blockT=0;} else if(!wantBlock) p.blockT=-1; if(p.blockT>=0) p.blockT+=dt;
    const spd=S.spd*(p.blockT>=0?0.42:1);
    if(mv.l>0.1){ GD.moveActor(G.map,p,mv.x*spd*mv.l*dt,mv.y*spd*mv.l*dt); if(p.blockT<0){p.face=Math.atan2(mv.y,mv.x);} p.anim=p.blockT>=0?'block':'walk'; }
    else p.anim=p.blockT>=0?'block':'idle';
    if(p.blockT>=0){ const e=G.nearestEnemy(p,200); if(e) p.face=U.ang(p,e); }
    p.dir=GD.dirOf(p.face);
    if(I.hit('attack')){ if(p.atkLock>0) return; return startAttack(G,p); }
    if(I.hit('dodge')) return startDodge(G,p,mv);
    if(I.hit('sk1')) return startSkill(G,p,'huifeng');
    if(I.hit('sk2')) return startSkill(G,p,'pojun');
    if(I.hit('sk3')) return startSkill(G,p,'zhenyue');
  } else p.blockT=-1;
  if(p.state==='attack'){
    p.t+=dt; const d=ATK_DUR[p.combo-1], W=GD.playerWindup(p.combo), k=(p.t-W)/d; // k<0 = 蓄力段
    if(k>=0&&k<0.35){ const l=(p.combo===3?160:90)*dt; GD.moveActor(G.map,p,Math.cos(p.face)*l,Math.sin(p.face)*l); }
    if((GD.FEEL2&&GD.FEEL2.on)){ const th=W+0.42*d, TL=GD.FEEL2.tl; if(!p.swingDone&&p.t>=th-TL.swing[p.combo-1]){ p.swingDone=true; A.play('swing'); } if(!p.slashDone&&p.t>=th-TL.slash){ p.slashDone=true; G.fx.slash(p.x,p.y-14,p.face,58+(p.combo===3?10:0),p.combo===3?2.6:2.2,p.combo); } }
    if(!p.hitDone && k>=0.42){ p.hitDone=true; meleeHit(G,p,p.combo); }
    if(I.peek('attack')&&k>0.3&&p.combo<3){ I.hit('attack'); p.queued=true; }
    if(k>0.55&&I.peek('dodge')){ I.hit('dodge'); return startDodge(G,p,mv); }
    if(k>0.55){ for(const [a,sk] of [['sk1','huifeng'],['sk2','pojun'],['sk3','zhenyue']]) if(I.peek(a)){ I.hit(a); return startSkill(G,p,sk);} }
    if(k>=1){ if(p.queued&&p.combo<3) return startAttack(G,p); p.state='move'; p.comboTimer=0.35; }
    p.anim='atk'+p.combo; p.animP=Math.min(1,Math.max(0,p.t/(W+d)));
  }
  else if(p.state==='dodge'){
    p.t+=dt; const k=Math.min(1,p.t/0.3);
    if(p.t<=0.3) GD.moveActor(G.map,p,Math.cos(p.dashAng)*440*(1-k*0.5)*dt,Math.sin(p.dashAng)*440*(1-k*0.5)*dt);
    p.anim='dodge'; p.animP=k; if(p.t>=0.38){p.state='move';}
  }
  else if(p.state==='skill'){
    p.t+=dt; const sk=p.skill, k=p.t/p.skDur; p.anim='skill'; p.animP=Math.min(1,k);
    if(sk==='huifeng'){ if(!p.hitDone&&k>0.35){p.hitDone=true; circleHit(G,p,84,skillMult(G,'huifeng'),{kb:260,poise:40,mv:'hf1'});} if(s.skills.huifeng>=3&&!p.hit2&&k>0.7){p.hit2=true;circleHit(G,p,84,skillMult(G,'huifeng')*0.4,{kb:120,poise:20,mv:'hf2'});} }
    if(sk==='pojun'){ if(k<0.85){ GD.moveActor(G.map,p,Math.cos(p.face)*600*dt,Math.sin(p.face)*600*dt); p.iframe=Math.max(p.iframe,0.05); dashHit(G,p,skillMult(G,'pojun')); G.fx.trail(p); } }
    if(sk==='zhenyue'){ if(!p.hitDone&&k>0.35){ p.hitDone=true; const a=p.face; G.projs.push({owner:'p',kind:'qi',x:p.x+Math.cos(a)*42,y:p.y-10+Math.sin(a)*42,vx:Math.cos(a)*520,vy:Math.sin(a)*520,r:30,life:0.75,mult:skillMult(G,'zhenyue'),pierce:true,hit:new Set(),ang:a}); A.play('qi'); G.shake(5);} }
    if(k>=1) p.state='move';
  }
};
function skillMult(G,id){ const lv=G.s.skills[id]||1; const m=GD.SKILLS[id].mult[lv-1]; return id==='zhenyue'? m*G.stats.skill : m*(1+G.s.attr.dao*0.02); }
function autoAim(G,p){ const e=G.nearestEnemy(p,150); if(e){ p.face=U.ang(p,e); p.dir=GD.dirOf(p.face);} }
function startAttack(G,p){
  if(p.state!=='attack'){ p.combo = p.comboTimer>0? (p.combo%3)+1:1; } else p.combo++;
  p.comboTimer=0;
  if(p.combo>3) p.combo=1;
  if(p.combo===3&&G.hintEvent) G.hintEvent('combo3');
  p.state='attack'; p.t=0; p.hitDone=false; p.queued=false; autoAim(G,p); p.swingDone=false; p.slashDone=false; if(!(GD.FEEL2&&GD.FEEL2.on)){ p.swingDone=true; A.play('swing'); }
  G.st=Math.max(0,G.st-4);
}
function startDodge(G,p,mv){
  if(G.st<22){ G.toastLow('体力不足'); return; }
  G.st-=22; p.stRegenDelay=0.7; G.hintEvent&&G.hintEvent('dodge'); p.state='dodge'; p.t=0; p.iframe=0.22; p.dashAng = mv.l>0.1? Math.atan2(mv.y,mv.x) : p.face+Math.PI; p.perfectUsed=false; A.play('dodge');
  const side=p.dashAng+Math.PI/2; G.fx.dust(p.x+Math.cos(side)*8,p.y+Math.sin(side)*4,0.4); G.fx.dust(p.x-Math.cos(side)*8,p.y-Math.sin(side)*4,0.4);
  G.fx.trail(p,true);
}
function startSkill(G,p,id){
  const s=G.s; if(!s.skills[id]){ G.toastLow('还没学会这门武学'); return; }
  const sk=GD.SKILLS[id]; if(p.cd[id]>0){ return; } if(G.mp<sk.mp){ G.toastLow('内力不足'); A.play('deny'); return; }
  G.mp-=sk.mp; p.cd[id]=sk.cd; p.state='skill'; p.skill=id; p.t=0; p.hitDone=false; p.hit2=false; p.hitSet=new Set();
  p.skDur={huifeng:0.5,pojun:0.36,zhenyue:0.45}[id]; autoAim(G,p); A.play('skill');
  if(id==='huifeng') G.fx.slash(p.x,p.y-10,p.face,84,Math.PI*2,'spin');
  if(id==='pojun') G.fx.trail(p,true);
}
function meleeHit(G,p,combo){
  const reach=58+(combo===3?10:0), arc=combo===3?2.6:2.2; let any=false; G._swing={n:0};
  for(const e of G.enemies){ if(e.dead) continue; const d=U.dist(p,e); if(d>reach+e.r) continue;
    if(Math.abs(U.angDiff(p.face,U.ang(p,e)))>arc/2 && d>e.r+6) continue;
    G.damageEnemy(e,ATK_MULT[combo-1],{kb:combo===3?240:(combo===2?130:110),poise:combo===3?40:12,from:p,mv:'atk'+combo}); any=true; }
  G._swing=null; if(!p.slashDone) G.fx.slash(p.x,p.y-14,p.face,reach,arc,combo); p.slashDone=true;
  if(!any) G.breakables && G.breakables(p);
}
function circleHit(G,p,rad,mult,o){ G._swing={n:0}; for(const e of G.enemies){ if(e.dead) continue; if(U.dist(p,e)<=rad+e.r) G.damageEnemy(e,mult,Object.assign({from:p},o)); } G._swing=null; }
function dashHit(G,p,mult){ for(const e of G.enemies){ if(e.dead||p.hitSet.has(e)) continue; if(U.dist(p,e)<=e.r+26){ p.hitSet.add(e); G.damageEnemy(e,mult,{kb:200,poise:60,guardBreak:true,from:p,mv:'pj'}); } } }

// ---------------- 敌人 ----------------
GD.makeEnemy = function(type,x,y,group){
  const D=GD.ENEMIES[type];
  return {kind:'enemy',type,D,x,y,r:D.r,hp:D.hp,maxhp:D.hp,state:'idle',t:0,dir:0,face:Math.PI/2,home:{x,y},group,poise:D.poise,phase:1,cds:D.attacks.map(()=>Math.random()*0.8),used:{},
    flash:0,kbx:0,kby:0,at:Math.random()*3,aggro:false,anim:'idle',wander:0,wx:x,wy:y,boss:!!D.boss};
};
// 6 帧攻击：0–1 蓄力、2–3 出招（判定落在这两帧）、4–5 收招。p 为 animP。
function atkP(phase,t,dur){ dur=Math.max(dur||0,1e-4); const u=Math.min(1,Math.max(0,t/dur));
  if(phase==='windup') return (2/6)*u*0.999; if(phase==='strike') return 2/6+(2/6)*u*0.999; return 4/6+(2/6)*u; }
const BOSS_SEQ={
  daoba:{1:[0,0,1,'rest'],2:[0,2,1,0,'rest']},
  leijiu:{1:[0,1,2,'rest'],2:[3,0,1,'rest'],3:[1,0,2,3,'rest']},
  liu:{1:[0,1,2,'rest'],2:[3,0,1,'rest'],3:[3,3,0,2,1,'rest']},
  qin:{1:[0,1,2,'rest'],2:[3,4,0,'rest'],3:[3,4,5,'rest']}
};
function wantedPhase(e){
  const r=e.hp/Math.max(1,e.maxhp);
  if(e.type==='daoba') return r<0.5?2:1;
  if(e.type==='leijiu'||e.type==='liu') return r<0.3?3:r<0.65?2:1;
  if(e.type==='qin') return r<0.33?3:r<0.66?2:1;
  return 1;
}
function inZone(z,p){ const T=32; return p.x>=z[0]*T&&p.x<=z[2]*T&&p.y>=z[1]*T&&p.y<=z[3]*T; }
// 近战轮候：按离玩家远近排，前 N 个可以上前出手（N=2；首领在场时 1，因为首领本人占一个位），其余等位
function waitTurn(G,e,p,d){
  if(e.D.keep||e.boss) return false;
  const fr=G.rt?G.rt.frame:0;
  if(G._tokF!==fr){ G._tokF=fr; const bossOn=G.enemies.some(o=>o.boss&&!o.dead&&o.aggro);
    const mel=G.enemies.filter(o=>!o.dead&&o.aggro&&!o.boss&&!o.D.keep&&o.state!=='return').sort((a,b)=>U.dist(a,p)-U.dist(b,p));
    const n=bossOn?1:2;
    // 令牌有粘性：已在近身的两人只要还在打（没死、没脱战、离玩家不远）就不换人，避免外圈的人趁对方硬直挤进来
    const prev=G._tokSet||new Set(), keep=[];
    for(const o of mel){ if(prev.has(o) && U.dist(o,p)<170 && keep.length<n) keep.push(o); }
    for(const o of mel){ if(keep.length>=n) break; if(!keep.includes(o)) keep.push(o); }
    G._tokSet=new Set(keep); }
  if(e.state==='windup'||e.state==='active') return false;
  return !G._tokSet.has(e);
}
function inFightEllipse(e,p){ const dx=(e.x-p.x)/260, dy=(e.y-p.y)/108; return dx*dx+dy*dy<=1; }
GD.updateEnemy = function(G,e,dt){
  // 20261204r：战斗策划营地修（daoba-camp-pace-q.md §四）：玩家在 leash 线外 1.25 格（x<78.75）超过 1.5 秒，首领不追、回台；此情形回台不回血（_outRet）
  if(e.bossLeashX&&e.boss&&!e.dead){ e._outT=GD.bossOut(e,G.p)?(e._outT||0)+dt:0; if(e._outT>1.5&&e.state==='chase'){ e.state='return'; e.aggro=false; e._outRet=true; } }
  if(e._outRet&&e.state!=='return') e._outRet=false;
  GD.bossReachTick(G,e,dt); GD.bossStall(G,e,dt);
  GD._updateEnemy0(G,e,dt);
  GD.bossUnstick(G,e,dt);
  // 20261204q：首领西界牵引（g_daoba bossLeashX=80）：首领本体（含突进、击退）不出西门；20261204r：加 bossBox 南北东界（木栅内）
  GD.bossLeashClamp(e);
};
// 20261204r（品质 q 抽查 §3-3）：首领 chase 0.8 秒位移 <0.3 格且离玩家 >90px，就沿「朝玩家方向的切线」侧移 0.6 秒（左右交替），不再原地发呆
GD.bossUnstick=function(G,e,dt){ if(e._detour){ if(e._stk) e._stk.t=0; return; } if(!e.boss||e.dead||e.state!=='chase'||G.mode!=='play'||G.graceT>0) { if(e._stk) e._stk.t=0; return; }
  const p=G.p; if(e.bossLeashX&&p.x<e.bossLeashX*32) return; const st=e._stk||(e._stk={t:0,x:e.x,y:e.y,side:1,sideT:0});
  if(st.sideT>0){ st.sideT-=dt; const a=Math.atan2(p.y-e.y,p.x-e.x)+st.side*Math.PI/2*0.8; GD.moveActor(G.map,e,Math.cos(a)*e.D.spd*dt,Math.sin(a)*e.D.spd*dt); e.anim='walk'; }
  st.t+=dt; if(st.t>=0.8){ const mv=Math.hypot(e.x-st.x,e.y-st.y), d=Math.hypot(p.x-e.x,p.y-e.y); if(mv<0.3*32&&d>90&&st.sideT<=0){ st.side=-st.side; st.sideT=0.6; e._unstuckN=(e._unstuckN||0)+1; } st.t=0; st.x=e.x; st.y=e.y; } };
// 20261204s（品质 r 抽查 §4）：首领 chase 中离玩家远于近战范围、2 秒内离玩家的距离没近 16px 且人没走出 64px（卡墙角 / 隔墙）：
//   先沿 A*（GD.findPath，格碰撞图）绕路 3 秒；绕路找不到路、或 8 秒内再次卡住，就回台（不回血，4 秒内不再仇恨）。
GD.bossStall=function(G,e,dt){ if(!e.boss||e.dead) return;
  if(e._recallT>0) e._recallT-=dt; if(e._detour){ e._detour.t-=dt; if(e._detour.t<=0) e._detour=null; }
  const p=G.p, ST=e.state==='chase'||e.state==='windup'||e.state==='active'||e.state==='recover';
  if(!ST||!e.aggro||G.mode!=='play'||G.graceT>0||!p||p.state==='dead'||e.phaseIframe>0){ e._sg=null; if(e.state==='return'||e.state==='idle') e._detour=null; return; }
  const d=Math.hypot(p.x-e.x,p.y-e.y), S=e._sg||(e._sg={t:0,d0:d,x:e.x,y:e.y,last:-99});
  // 20261204t：只有“想追却挪不动”才算卡——chase 态，或隔着墙/障碍（无直视线）时的前摇/出招/收招。判据是首领自己的位移（2 秒窗口里没挪出 40px），不是“离玩家近没近”（玩家后退/闪避拉开距离时首领原地收招是正常攻防，s 版把它当卡住回台，营地 stand 胜率 6/12）。
  const reach=(e.r||14)+(p.r||10)+70, lf=GD.lineFree(G.map,e,p,4);
  let counting=(d>reach||!lf)&&(e.state==='chase'||!lf)&&!(e.hsT>0)&&!(e.flinchT>0)&&!e._detour;
  // 20261204w：攻击态（windup/active/recover）且（离玩家 ≤reach+32 并有直视线）→ 从不计卡（4.2s 前摇误判卡住→回台→_noReach 粘住）；另加：攻击态且 d≤reach（近战范围内）→ 也不计卡。NE/NW 角 lineFree 恒 false，只有前半句时 (90.7,9)/(80.3,10.6) 仍偶发前摇中判卡回台（50 局 spam 2 局 0 掉血）；北侧夹道首领跳砸 d≈107–163 > reach 98，不受后半句影响（sweep B4 不变）。
  if((e.state==='windup'||e.state==='active'||e.state==='recover')&&((d<=reach+32&&lf)||d<=reach)) counting=false;
  if(!counting){ if(e._noReach&&lf&&d<=reach) e._noReach=null; S.t=0; S.d0=d; S.x=e.x; S.y=e.y; return; }
  S.t+=dt; if(S.t<2) return;
  const prog=S.d0-d, mv=Math.hypot(e.x-S.x,e.y-S.y); S.t=0; S.d0=d; S.x=e.x; S.y=e.y;
  if(mv>=40) return;
  e._stallN=(e._stallN||0)+1;
  const recent=e.at-S.last<10; S.last=e.at;
  const path=recent?null:GD.findPath(G.map,e,p,{r:e.r,margin:16,maxN:4000,fat:(e.r||0)>16});
  if(path&&path.length>1){ e._detour={path,t:5}; }
  else { e.state='return'; e.aggro=false; e._outRet=true; e._recallT=6; e._detour=null; e._stallRecall=(e._stallRecall||0)+1;
    // 20261204u（品质 t 审查）：因“够不着”回台时，记下玩家当时的位置；玩家仍在该点 64px 内（没换地方）时首领不吃伤害，堵住寨内北侧夹道 (88,5) 等首领进不去的点的零风险白打（首领回台→6 秒护盾过期→镇岳再打→再追再卡 的循环）。
    e._noReach={x:p.x,y:p.y}; }
};
// 20261204s（品质 r 抽查 §1；战斗策划 proposed_r2_bossOut.diff，品质确认）：南/北/东界取木栅外沿——墙格 row23 下沿 y=768、row3 上沿 y=96、col93 右沿 x=3008；玩家贴墙站（南 y≥774.6、北 y≤90.5、东 x≥3019）都算寨外。西界仍是牵引线 bossLeashX*32-40
// 20261204u：低频（每 0.5 秒）用胖体 A*（fat：首领 r=18 过不了窄巷）检查首领能否走到玩家；找不到路且玩家不在首领近战范围内 → 首领“够不着”护盾（不等 2 秒卡住判定，堵住开战第一下镇岳）。玩家能走到 → 清。
GD.bossReachTick=function(G,e,dt){ if(!e.boss||e.dead||!e.bossLeashX) return; const p=G.p; if(!p||p.state==='dead'||G.mode!=='play') return;
  const d=Math.hypot(p.x-e.x,p.y-e.y), reach=(e.r||14)+(p.r||10)+70;
  // 20261204w：首领处于攻击态（前摇/出招/收招）且离玩家 ≤reach+32 → 视为够得着，清 _noReachPath/_noReach；每帧检查，不等 0.5 秒的 A* 节拍。
  //   加距离上限：首领会从台上/北墙内侧远处（d≈140–240）朝躲在北侧夹道的玩家起跳砸前摇，不限距离会在这些点把护盾清掉约 3.5 秒（v 一直开着）；reach+64 时北侧 (92.5,5) d≈139–142 仍会被清。NE/NW 角近战 d≈40–80。
  const atkNear=(e.state==='windup'||e.state==='active'||e.state==='recover')&&d<=reach+32;
  if(atkNear){ e._noReachPath=false; e._noReach=null; }
  if(e._rcT==null) e._rcT=0.1; e._rcT-=dt; if(e._rcT>0) return; e._rcT=0.5;
  const path=GD.findPath(G.map,e,p,{r:e.r,margin:16,maxN:4000,fat:(e.r||0)>16});
  if(path) e._noReach=null; // 20261204w：胖体 A* 有路 → 玩家其实够得着，清掉 _noReach
  if(path||(d<=reach&&GD.lineFree(G.map,e,p,4))||atkNear){ e._noReachPath=false; e._noReach=null; if(d<=reach&&GD.lineFree(G.map,e,p,4)) e._noReach=null; /* 20261204v：近战范围内且有直视线 → 卡住回台记下的 _noReach 也清（否则首领回台后回不来打，误护盾粘住） */ } // 20261204v（品质 u 审查）：无路但玩家在近战范围且有直视线 → 也要清，否则护盾粘住
  else { e._noReachPath=true; }
};
GD.bossShield=function(e,p){ return !!(e._recallT>0)||!!e._noReachPath||!!(p&&e._noReach&&Math.hypot(p.x-e._noReach.x,p.y-e._noReach.y)<=64)||GD.bossOut(e,p); }; // 20261204s：卡住回台的 6 秒内也不吃伤害（玩家蹲在首领进不去的夹角里，也别让他白打）
GD.bossOut=function(e,p){ if(!p) return false; if(e.bossLeashX&&p.x<e.bossLeashX*32-40) return true; const B=e.bossBox; return !!(B&&(p.y>(B[3]+1)*32||p.y<B[1]*32||p.x>(B[2]+1)*32)); };
GD.bossLeashClamp=function(e){ if(e.bossLeashX && e.boss && !e.dead){ const lim=e.bossLeashX*32+(e.r||14); if(e.x<lim){ e.x=lim; if(e.kbx<0) e.kbx=0; } }
  if(e.bossBox && e.boss && !e.dead){ const B=e.bossBox, r=e.r||14, xa=B[0]*32+r, xb=B[2]*32-r, ya=(B[1]+1)*32+4, yb=B[3]*32-6; /* 木栅内：x 80..93、y 4..23（墙格内侧） */
    if(e.x>xb){ e.x=xb; if(e.kbx>0) e.kbx=0; } if(e.x<xa){ e.x=xa; if(e.kbx<0) e.kbx=0; } if(e.y<ya){ e.y=ya; if(e.kby<0) e.kby=0; } if(e.y>yb){ e.y=yb; if(e.kby>0) e.kby=0; } } };
GD._updateEnemy0 = function(G,e,dt){
  if(e.hsT>0){ e.hsT-=dt; return; } // FEEL2：受击方额外顿帧
  const p=G.p; e.at+=dt; e.flash=Math.max(0,e.flash-dt*8);
  if(e.dead){ if(e.kbL&&Math.abs(e.kbx)+Math.abs(e.kby)>1){ GD.moveActor(G.map,e,e.kbx*dt,e.kby*dt); const kd=Math.exp(-e.kbL*dt); e.kbx*=kd; e.kby*=kd; } e.t+=dt; e.anim='die'; e.animP=e.t>=0.8?1:e.t/0.8; return; }
  for(let i=0;i<e.cds.length;i++) e.cds[i]-=dt;
  if(e.poise<e.D.poise && e.at-(e.lastHitAt||0)>2.5) e.poise=e.D.poise;
  if(Math.abs(e.kbx)+Math.abs(e.kby)>1){ GD.moveActor(G.map,e,e.kbx*dt,e.kby*dt); const kd=e.kbL?Math.exp(-e.kbL*dt):Math.pow(0.001,dt); e.kbx*=kd; e.kby*=kd; }
  if(e.flinchT>0){ e.flinchT-=dt; if(e.state==='chase'){ e.anim='hurt'; return; } } // FEEL2：受击硬直，只停走位/选招，不打断已起的前摇和出招
  const d=U.dist(e,p), D=e.D;
  const boost=(e.type==='daoba'&&e.phase>=2)||(e.type==='liu'&&e.phase>=2)||((e.type==='leijiu'||e.type==='qin')&&e.phase>=3);
  const spd=D.spd*(boost?1.15:1);
  if(!e.aggro && !(e._outT>1.5) && !(e._recallT>0) && !(G.loadGrace>0) && p.state!=='dead' && d<(e.aggroR||D.aggro) && (d<120||GD.lineClear(G.map,e,p)) && !(e.zone&&!inZone(e.zone,p))){ G.alertGroup(e); }
  if(e.boss){ e.phaseT=(e.phaseT||0)+dt; const np=wantedPhase(e);
    if(np>e.phase){ e.phase=np; e.flash=1; e.phaseIframe=1; e.seqI=0; e.phaseT=0; e.phaseUsed={};
      G.projs.length=0; A.play('sfx_shouling_jieduan'); G.fx.ring(e.x,e.y-Math.round((GD.SPR_H(e)||48)*0.28),120,'#d8c48a'); if((GD.FEEL2&&GD.FEEL2.on)){ const BP=GD.FEEL2.bossPhase; G.shake(BP.sh[0],BP.sh[1]/1000); G.addHitstop(BP.a/1000); G.setSlow(BP.slowMs/1000,BP.slowK); } else G.shake(8,0.35); G.toast(D.name+(np===3?' 再无退路！':' 动了真怒！'));
      e.state='recover'; e.t=1.0; e.anim='idle'; }
    if(e.phaseIframe>0) e.phaseIframe=Math.max(0,e.phaseIframe-dt);
  }
  if(e.state==='stagger'){ e.t-=dt; e.anim='hurt'; if(e.t<=0){e.state='chase';} return; }
  if(e.state==='idle'){
    e.anim='idle'; e.wander-=dt;
    if(e.aggro){ e.state='chase'; return; }
    if(e.wander<=0){ e.wander=2.4+Math.random()*3; /* 借鉴 steerkit wander：在当前朝向前方的圈上抖一个目标，转向平缓，不乱抽搐 */ const wa=(e._wa==null?Math.random()*6.28:e._wa)+U.rnd(-1.1,1.1); e._wa=wa; const wr=24+Math.random()*26; e.wx=e.home.x+Math.cos(wa)*wr; e.wy=e.home.y+Math.sin(wa)*wr; }
    if(Math.hypot(e.wx-e.x,e.wy-e.y)>6 && !e.boss){ const a=Math.atan2(e.wy-e.y,e.wx-e.x); GD.moveActor(G.map,e,Math.cos(a)*spd*0.3*dt,Math.sin(a)*spd*0.3*dt); e.face=a; e.anim='walk'; }
    e.dir=GD.dirOf(e.face); return;
  }
  if(e.state==='return'){
    const nv=navDir(G,e,e.home,dt,'navR'); const a=Math.atan2(nv.y,nv.x); GD.moveActor(G.map,e,nv.x*spd*dt,nv.y*spd*dt); e.face=a; e.dir=GD.dirOf(a); e.anim='walk';
    if(!(e.at-(e.lastHitAt||-9)<2.5)&&!e._outRet) e.hp=Math.min(e.maxhp,e.hp+e.maxhp*0.3*dt); /* 20261204r：线外回台不回血 */ if(e.at-(e.lastHitAt||-9)<0.6 && !e.boss){ e.state='chase'; e.aggro=true; e._engagedUntil=e.at+4; return; } /* 回家路上被打：回头应战，且回血要停（否则打不动、也追不上） */ if(Math.hypot(e.home.x-e.x,e.home.y-e.y)<10){e.state='idle';e.aggro=false;} return;
  }
  if(p.state==='dead'){ e.state='idle'; e.aggro=false; return; }
  if(G.graceT>0&&e.state==='chase'){ const ang=U.ang(e,p); e.face=ang; e.dir=GD.dirOf(ang); e.anim='idle'; return; } // 20261204e：对白后的缓冲：已发现玩家的敌人原地对峙，不出招
  if(e.state==='chase'){
    if(!e.boss && !e.isAdd && !(e._engagedUntil>e.at) && Math.hypot(e.x-e.home.x,e.y-e.home.y)>(e.leash||620)){ e.state='return'; e.aggro=false; return; }
    // 教学战等限定区域：玩家离开区域，敌人回原位，不追上主街
    if(e.zone && !inZone(e.zone,p)){ e.state='return'; e.aggro=false; return; }
    const ang=U.ang(e,p); e.face=ang; e.dir=GD.dirOf(ang);
    // 选招（首领按脚本序列；不在椭圆内不起前摇，突进/跳砸除外）
    let pick=-1; const opts=[]; let seqStep=-1;
    D.attacks.forEach((a,i)=>{ if(e.cds[i]>0) return; if(a.minPhase&&e.phase<a.minPhase) return; if(a.once&&e.used[i]) return;
      const minR = (a.shape==='dash'||a.shape==='jump')?80:(a.shape==='proj'||a.shape==='fan')?(D.keep?0:90):0;
      if(d<=a.range && d>=minR && (a.shape==='summon'||a.shape==='blink'||d<120||GD.lineClear(G.map,e,p))) opts.push(i); });
    if(e.boss && BOSS_SEQ[e.type]){
      const seq=BOSS_SEQ[e.type][e.phase]||BOSS_SEQ[e.type][1];
      e.seqI=e.seqI||0; const step=seq[e.seqI%seq.length];
      if(step==='rest'){ e.seqI++; e.state='recover'; e.t=1.2; e.atk=null; return; }
      if(typeof step==='number'){
        seqStep=step;
        const a=D.attacks[step];
        const ready=!(a.minPhase&&e.phase<a.minPhase) && !(a.once&&e.used[step]);
        const pull=a.shape==='dash'||a.shape==='jump';
        if(ready && (pull||inFightEllipse(e,p)) && d<=a.range){
          if(e.thinkT=(e.thinkT||0)-dt, e.thinkT<=0) pick=step;
        }
      }
      // 本阶段新招 15 秒内必出一次
      if(pick<0){ D.attacks.forEach((a,i)=>{ if(a.minPhase===e.phase && !e.phaseUsed?.[i] && e.phaseT>15 && (e.cds[i]||0)<=0){ if(inFightEllipse(e,p)||a.shape==='dash'||a.shape==='jump') pick=i; } }); }
    }
    if(!e.boss && !D.keep && opts.length && waitTurn(G,e,p,d)) opts.length=0;
    if(pick<0 && opts.length && !(e.boss && BOSS_SEQ[e.type]) && (e.thinkT=(e.thinkT||0)-dt)<=0){
      const inside=inFightEllipse(e,p);
      const filtered=e.boss?opts.filter(i=>{ const a=D.attacks[i]; return inside||a.shape==='dash'||a.shape==='jump'; }):opts;
      if(filtered.length) pick=filtered[Math.floor(Math.random()*filtered.length)];
    }
    if(seqStep>=0 && pick<0){ e._stepWait=(e._stepWait||0)+dt; if(e._stepWait>2.0){ e.seqI++; e._stepWait=0; } }
    if(pick>=0){ e.atkI=pick; e.atk=D.attacks[pick]; if((e.boss||e.openFirst)&&!e._firstAtk){ e._firstAtk=1; e.atk=Object.assign({},e.atk,{windup:e.atk.windup*1.6}); } /* 20261204e：首领第一招前摇拉长 1.6 倍，红色预警看得清 */ e.state='windup'; e.t=0; e.chainLeft=e.atk.chain||0; e.used[pick]=true; (e.phaseUsed||(e.phaseUsed={}))[pick]=1; if(e.boss && pick===seqStep){ e.seqI=(e.seqI||0)+1; e._stepWait=0; } e.aimX=p.x; e.aimY=p.y; if(e.boss){ const A0=e.atk; if(A0.shape==='circle'||A0.shape==='jump'||((A0.shape==='proj'||A0.shape==='fan')&&(A0.pr==='wave'||A0.pr==='qi'))) A.play('sfx_shouling_xuli'); } return; }
    if(e.boss && !inFightEllipse(e,p)){ const nv=navDir(G,e,p,dt,'navB'); /* 20261204r：首领远距追击也走寻路（原来直线，被道具挡住就原地 chase） */ GD.moveActor(G.map,e,nv.x*spd*1.3*dt,nv.y*spd*1.3*dt); if(nv.via){ e.face=Math.atan2(nv.y,nv.x); e.dir=GD.dirOf(e.face); } e.anim='walk'; return; }
    // 走位
    let mx=0,my=0;
    const nv=(D.keep||d>(e.r+p.r+20))?navDir(G,e,p,dt,'navC'):null;
    const waiting=!e.boss && !D.keep && d<220 && waitTurn(G,e,p,d);
    if(nv&&nv.via&&!waiting){ // 看不见/走不直：沿寻路点绕过去（弓手同样先绕到能看见的地方，再按原逻辑保持距离）
      mx=nv.x; my=nv.y; e.face=Math.atan2(my,mx); e.dir=GD.dirOf(e.face); }
    else if(D.keep){ if(d<D.keep-30){mx=-Math.cos(ang);my=-Math.sin(ang);} else if(d>D.keep+40){mx=Math.cos(ang);my=Math.sin(ang);} else { const sa=ang+Math.PI/2*(Math.sin(e.at*0.7)>0?1:-1); mx=Math.cos(sa)*0.5; my=Math.sin(sa)*0.5; } }
    else if(waiting){ // 轮候：近身最多两人（首领在场则一人），其余在外圈 90–110px 绕行等位，不挤成一团
      const ring=100, ox=e.x-p.x, oy=e.y-p.y, base=Math.atan2(oy,ox), sd=(e._side||(e._side=(Math.random()<0.5?-1:1)));
      // 外圈等位点：先试顺手一侧，被墙/杂物占住就换角度（窄巷里别卡在障碍边上越蹭越近）
      let tx=0,ty=0,okp=false;
      for(const da of [0.35*sd,0,-0.35*sd,0.8*sd,-0.8*sd,1.3*sd,-1.3*sd]){ const a2=base+da; tx=p.x+Math.cos(a2)*ring; ty=p.y+Math.sin(a2)*ring*0.8; if(GD.boxFree?GD.boxFree(G.map,tx,ty,e.r):!G.map.solidPx(tx,ty)){ okp=true; break; } }
      const dd=Math.hypot(tx-e.x,ty-e.y);
      if(!okp && d<ring*0.8){ mx=-Math.cos(ang)*0.6; my=-Math.sin(ang)*0.6; }
      else if(dd>8){ mx=(tx-e.x)/dd*0.8; my=(ty-e.y)/dd*0.8; }
      if((e._stuckT=(Math.abs(e.x-(e._lx||0))+Math.abs(e.y-(e._ly||0))<0.3&&(mx||my))?(e._stuckT||0)+dt:0)>0.4){ e._side=-sd; e._stuckT=0; }
      e._lx=e.x; e._ly=e.y; }
    else if(d>(e.r+p.r+20)){ mx=Math.cos(ang); my=Math.sin(ang); }
    else { const sa=ang+Math.PI/2*(Math.sin(e.at*0.9+e.home.x)>0?1:-1); mx=Math.cos(sa)*0.4; my=Math.sin(sa)*0.4; }
    // 互相推开
    for(const o of G.enemies){ if(o===e||o.dead) continue; const dd=U.dist(e,o); if(dd<e.r+o.r+40&&dd>0){ const rng=e.r+o.r+40, k=0.35+1.0*Math.min(1,(rng-dd)/(rng-(e.r+o.r))); /* 借鉴 steerkit separation：推力随距离连续衰减，不再两档跳变 */ mx+=(e.x-o.x)/dd*k; my+=(e.y-o.y)/dd*k; } }
    if(mx||my){ GD.moveActor(G.map,e,mx*spd*dt,my*spd*dt); e.anim='walk'; } else e.anim='idle';
    return;
  }
  if(e.state==='windup'){
    e.t+=dt; const a=e.atk; e.anim=e.boss&&a.shape!=='arc'?'skill':'attack'; e.animP=atkP('windup',e.t,a.windup);
    if(e.t<a.windup*0.65 && a.shape!=='jump'){ e.face=U.ang(e,p); e.dir=GD.dirOf(e.face); e.aimX=p.x; e.aimY=p.y; }
    if(e.t>=a.windup){ e.state='active'; e.t=0; e.hitIdx=0; e.dashHit=false; e.startX=e.x; e.startY=e.y; beginActive(G,e); }
    return;
  }
  if(e.state==='active'){ e.t+=dt; activeTick(G,e,dt); return; }
  if(e.state==='recover'){ const rec=(e.atk&&e.atk.recover)||0.5; e.t-=dt;
    if(e.atk){ e.anim=e.boss&&e.atk.shape!=='arc'&&e.atk.shape!=='line'?'skill':'attack'; e.animP=atkP('recover',rec-Math.max(0,e.t),rec); }
    else e.anim='idle';
    if(e.t<=0){ e.state='chase'; e.anim='idle'; e.animP=null; e.thinkT=0.15+Math.random()*0.35*(e.boss?0.5:1);} return; }
};
// 追击导航：直线可走就直追；否则每 0.3–0.5 秒对目标做一次限范围 A*，沿路径点走
function navDir(G,e,tgt,dt,key){
  const n=e[key]||(e[key]={t:0,losT:0,los:true,path:null});
  n.t-=dt; n.losT-=dt;
  const direct=()=>{ const a=Math.atan2(tgt.y-e.y,tgt.x-e.x); return {x:Math.cos(a),y:Math.sin(a),via:false}; };
  if(GD.navOff) return direct(); // 仅测试对照用：关闭寻路
  if(e._detour&&key!=='navR'){ const P=e._detour.path; while(P.length&&Math.hypot(P[0].x-e.x,P[0].y-e.y)<8) P.shift(); if(P.length){ const dx=P[0].x-e.x, dy=P[0].y-e.y; /* 窄巷（一格宽）里先把垂直于前进方向的偏差对正再走，否则半径 14 的首领会卡在 1px 外 */ if(Math.abs(dy)>=Math.abs(dx)&&Math.abs(dx)>1&&Math.abs(dx)<12) return {x:Math.sign(dx),y:0,via:true}; if(Math.abs(dx)>Math.abs(dy)&&Math.abs(dy)>1&&Math.abs(dy)<12) return {x:0,y:Math.sign(dy),via:true}; const a=Math.atan2(dy,dx); return {x:Math.cos(a),y:Math.sin(a),via:true}; } e._detour=null; } // 20261204s：卡住后的绕路
  if(n.losT<=0){ n.losT=0.12; n.los=GD.lineFree(G.map,e,tgt,e.r); }
  if(n.los){ n.path=null; return direct(); }
  if(n.t<=0){ n.t=0.3+Math.random()*0.2; n.path=GD.findPath(G.map,e,tgt,{r:e.r,margin:10,maxN:1200,fat:(e.r||0)>16}); }
  if(n.path){
    while(n.path.length && Math.hypot(n.path[0].x-e.x,n.path[0].y-e.y)<8) n.path.shift();
    if(n.path.length){ const wp=n.path[0]; const a=Math.atan2(wp.y-e.y,wp.x-e.x); return {x:Math.cos(a),y:Math.sin(a),via:true}; }
    n.path=null; n.losT=0;
  }
  return direct();
}
function beginActive(G,e){
  const a=e.atk;
  if(a.shape==='summon'){ const adds=a.adds||[]; adds.forEach((t,i)=>{ const ang=i/adds.length*Math.PI*2; let x=e.x+Math.cos(ang)*70,y=e.y+Math.sin(ang)*70; if(G.map.solidPx(x,y)){x=e.x;y=e.y;} const n=GD.makeEnemy(t,x,y,e.group+'_add'); n.aggro=true; n.state='chase'; n.isAdd=true; G.enemies.push(n); G.fx.ring(x,y,30,'#aaa'); }); G.toast(e.D.name+'叫来了帮手！'); A.play('sfx_shouling_zhaohuan'); }
  if(a.shape==='dash'&&e.boss) A.play('sfx_shouling_chongfeng');
  if(a.shape==='blink'){ A.play('sfx_shouling_shunyi'); const p=G.p; const bx=p.x-Math.cos(p.face)*50, by=p.y-Math.sin(p.face)*50; G.fx.ring(e.x,e.y-16,30,'#4ac'); if(!G.map.solidPx(bx,by)){e.x=bx;e.y=by;} e.face=U.ang(e,p); e.dir=GD.dirOf(e.face); G.fx.ring(e.x,e.y-16,30,'#4ac'); e.atk={shape:'line',reach:70,w:26,windup:0.45,recover:a.recover,mult:a.mult,cd:a.cd,_blink:true}; e.state='windup'; e.t=0; return; }
}
function activeTick(G,e,dt){
  const a=e.atk, p=G.p; e.anim=e.boss&&a.shape!=='arc'&&a.shape!=='line'?'skill':'attack';
  const hits=a.hits||[0];
  const finish=()=>{ if(e.chainLeft>0){ e.chainLeft--; e.state='windup'; e.t=a.windup*0.3; return; } e.state='recover'; e.t=a.recover; if(e.atkI!=null) e.cds[e.atkI]=a.cd; };
  if(a.shape==='arc'||a.shape==='circle'||a.shape==='line'){
    { const last=hits[hits.length-1], se=last+0.08; e.animP=e.t<se?atkP('strike',e.t,se):atkP('recover',e.t-se,0.12); }
    while(e.hitIdx<hits.length && e.t>=hits[e.hitIdx]){
      e.hitIdx++; if(e.hitIdx>1){ e.face=U.ang(e,p); e.dir=GD.dirOf(e.face);} 
      const reach=a.reach||56; const d=U.dist(e,p); let inside=false;
      if(a.shape==='circle') inside=d<=reach+p.r;
      else if(a.shape==='arc') inside=d<=reach+p.r && Math.abs(U.angDiff(e.face,U.ang(e,p)))<=(a.arc||1.8)/2+0.25;
      else { const dx=p.x-e.x,dy=p.y-e.y; const along=dx*Math.cos(e.face)+dy*Math.sin(e.face), perp=Math.abs(-dx*Math.sin(e.face)+dy*Math.cos(e.face)); inside=along>-10&&along<reach+p.r&&perp<(a.w||24)/2+p.r; }
      if(a.shape==='circle'){ G.fx.ring(e.x,e.y,reach,'#d8c49a'); G.shake(e.boss?6:3,0.2); for(let i=0;i<5;i++){ const an=i/5*Math.PI*2; G.fx.dust(e.x+Math.cos(an)*reach*0.5,e.y+Math.sin(an)*reach*0.5,0.45); } }
      else G.fx.slash(e.x,e.y-Math.round((GD.SPR_H(e)||48)*0.22),e.face,reach,a.arc||1.6,e.boss?3:1,'#e8f0f8');
      A.play(e.boss&&a.shape==='circle'?'sfx_shouling_luodi':'swing');
      if(inside) G.hurtPlayer(e.D.atk*(e.atkMul||1)*a.mult,e);
      if(a.shape!=='circle'){ const l=14; GD.moveActor(G.map,e,Math.cos(e.face)*l,Math.sin(e.face)*l); }
    }
    if(e.t>=hits[hits.length-1]+0.14) finish();
  } else if(a.shape==='dash'){
    e.animP=atkP('strike',0.6,1); const sp=a.speed; GD.moveActor(G.map,e,Math.cos(e.face)*sp*dt,Math.sin(e.face)*sp*dt); if(!e._dustT||e._dustT<=0){ G.fx.dust(e.x,e.y,0.32); e._dustT=0.08; } else e._dustT-=dt;
    if(!e.dashHit && U.dist(e,p)<e.r+p.r+8){ e.dashHit=true; G.hurtPlayer(e.D.atk*(e.atkMul||1)*a.mult,e); }
    if(e.t>=a.dur) finish();
  } else if(a.shape==='proj'||a.shape==='fan'){
    e.animP=e.t<0.14?atkP('strike',e.t,0.14):atkP('recover',e.t-0.14,0.16);
    while(e.hitIdx<hits.length && e.t>=hits[e.hitIdx]){ e.hitIdx++;
      const base=U.ang(e,p); const n=a.count||1, sp=a.spread||0;
      for(let i=0;i<n;i++){ const ang=base+(i-(n-1)/2)*sp; const off=(a.pr==='wave'||a.pr==='qi')?44:16; const kind=a.pr||'arrow', hy=(kind==='arrow')?44:14; /* 20261204h：弓箭起点提到弓手拉弓高度（脚底上方约 44），与判定同一高度见 game.js 投射物 */ G.projs.push({owner:'e',kind,x:e.x+Math.cos(ang)*off,y:e.y-hy+Math.sin(ang)*off,vx:Math.cos(ang)*a.speed,vy:Math.sin(ang)*a.speed,r:a.pr==='wave'?18:6,life:1.6,dmg:e.D.atk*(e.atkMul||1)*a.mult,src:e,ang}); }
      A.play(e.boss&&a.pr==='dart'?'sfx_shouling_feibiao':e.boss&&(a.pr==='wave'||a.pr==='qi')?'sfx_shouling_qibo':'arrow');
    }
    if(e.t>=hits[hits.length-1]+0.15) finish();
  } else if(a.shape==='jump'){
    const k=Math.min(1,e.t/a.dur); e.x=U.lerp(e.startX,e.aimX,k); e.y=U.lerp(e.startY,e.aimY,k); e.z=Math.sin(k*Math.PI)*70; e.animP=atkP('strike',k,1);
    if(k>=1){ e.z=0; if(G.map.solidPx(e.x,e.y)){e.x=e.startX;e.y=e.startY;} G.fx.ring(e.x,e.y,a.reach,'#d8c49a'); G.shake(8,0.25); A.play(e.boss?'sfx_shouling_luodi':'qi');
      for(let i=0;i<5;i++){ const an=i/5*Math.PI*2; G.fx.dust(e.x+Math.cos(an)*(a.reach||80)*0.5,e.y+Math.sin(an)*(a.reach||80)*0.5,0.45); }
      if(U.dist(e,p)<=a.reach+p.r) G.hurtPlayer(e.D.atk*(e.atkMul||1)*a.mult,e); finish(); }
  } else if(a.shape==='summon'){ if(e.t>0.3) finish(); }
  else finish();
}
GD.ENEMY_TELEGRAPH = function(ctx,e){
  if(e.state!=='windup'||!e.atk) return; const a=e.atk; const k=Math.min(1,e.t/a.windup);
  const PR=11; // 玩家半径，描边与真实判定一致
  const reach=(a.reach||56)+PR, fr=Math.min(3,Math.floor(k*4));
  const IM=n=>GD.IMG['fx_'+n];
  // 第四批预警素材：4 帧渐显；alpha ≥0.85，第 3 帧轻闪；缺图回退描边
  const artA=fr>=3?0.88+0.12*Math.sin(e.t*30):1;
  const lineArt=(im,L,W)=>{ // 9-slice：起帽 0~16、中段 16~48 平铺、终帽 48~72；锚点 (2,24)
    const sy=W/44, ry=fr*48; ctx.save(); ctx.scale(1,sy);
    ctx.drawImage(im,0,ry,16,48,-2,-24,16,48);
    let x=14; const end=L-22; while(x<end){ const w=Math.min(32,end-x); ctx.drawImage(im,16,ry,w,48,x,-24,w,48); x+=w; }
    ctx.drawImage(im,48,ry,24,48,end,-24,24,48); ctx.restore(); };
  ctx.save(); ctx.imageSmoothingEnabled=false;
  if(a.shape==='arc'&&IM('warn_cone')){ const im=IM('warn_cone'); const ang=(a.arc||1.8)+0.5;
    const rows=[110,125,140,155].map(d=>d*Math.PI/180); let row=0; for(let r=1;r<4;r++) if(Math.abs(rows[r]-ang)<Math.abs(rows[row]-ang)) row=r;
    const sc=reach/56; ctx.globalAlpha=artA; ctx.translate(e.x,e.y); ctx.rotate(e.face);
    ctx.drawImage(im,Math.max(1,fr)*66,row*120,66,120,-6*sc,-60*sc,66*sc,120*sc); // 20261204g：起手就用第 2 帧（第 1 帧太淡）
    // 20261204g：弧斩起手描红边 + 由内向外的进度弧，前摇一开始就醒目
    ctx.imageSmoothingEnabled=true; ctx.globalAlpha=0.95; ctx.lineJoin='round'; ctx.strokeStyle='rgba(20,0,0,0.75)'; ctx.lineWidth=4.5; ctx.beginPath(); ctx.moveTo(0,0); ctx.arc(0,0,reach,-ang/2,ang/2); ctx.closePath(); ctx.stroke();
    ctx.strokeStyle='#ff5a3a'; ctx.lineWidth=2.2; ctx.stroke(); ctx.globalAlpha=0.55+0.4*k; ctx.lineWidth=3; ctx.strokeStyle='#ffb070'; ctx.beginPath(); ctx.arc(0,0,Math.max(4,reach*k),-ang/2,ang/2); ctx.stroke();
    ctx.restore(); return; }
  if((a.shape==='circle'||a.shape==='jump')&&IM('warn_circle')){ const im=IM('warn_circle');
    const R=a.shape==='jump'?(a.reach||80)+PR:reach, cx=a.shape==='jump'?e.aimX:e.x, cy=a.shape==='jump'?e.aimY:e.y, sc=R/100;
    ctx.globalAlpha=artA; ctx.drawImage(im,fr*208,0,208,208,Math.round(cx-104*sc),Math.round(cy-104*sc),Math.round(208*sc),Math.round(208*sc)); ctx.restore(); return; }
  const laneArt=(im,L)=>{ const ry=fr*18; ctx.drawImage(im,0,ry,8,18,-2,-9,8,18); let x=6; const end=L-22; while(x<end){ const w=Math.min(64,end-x); ctx.drawImage(im,8,ry,w,18,x,-9,w,18); x+=w; } ctx.drawImage(im,72,ry,40,18,end,-9,40,18); };
  if((a.shape==='proj'||a.shape==='fan')&&a.pr==='dart'&&IM('warn_lane')){
    const L=Math.min(a.range||260,260), n=a.count||1; ctx.globalAlpha=artA; ctx.translate(e.x,e.y-14);
    for(let i=0;i<n;i++){ ctx.save(); ctx.rotate(e.face+(i-(n-1)/2)*(a.spread||0)); laneArt(IM('warn_lane'),L); ctx.restore(); }
    ctx.restore(); return; }
  if((a.shape==='line'||a.shape==='dash'||a.shape==='proj'||a.shape==='fan')&&IM('warn_line')){ const im=IM('warn_line'); ctx.globalAlpha=artA;
    if(a.shape==='line'){ ctx.translate(e.x,e.y); ctx.rotate(e.face); lineArt(im,reach,(a.w||24)+PR*2); }
    else if(a.shape==='dash'){ ctx.translate(e.x,e.y); ctx.rotate(e.face); lineArt(im,Math.max(44,Math.min((a.speed||400)*(a.dur||0.3),260)),(e.r+PR)*2); }
    else { const prR=a.pr==='wave'||a.pr==='qi'?18:6; const ww=a.pr==='dart'?58:2*(prR+PR); const L=Math.min(a.range||260,260); const n=a.count||1;
      ctx.translate(e.x,e.y-14); for(let i=0;i<n;i++){ ctx.save(); ctx.rotate(e.face+(i-(n-1)/2)*(a.spread||0)); lineArt(im,L,ww); ctx.restore(); } }
    ctx.restore(); return; }
  // 回退：程序描边（夜里也要看得清，alpha 提到 ≥0.85）
  ctx.globalAlpha=0.85+0.15*k; ctx.strokeStyle='#8a2a1c'; ctx.lineWidth=2; ctx.lineJoin='round'; ctx.lineCap='round';
  if(a.shape==='arc'){ const arc=(a.arc||1.8)+0.5; ctx.beginPath(); ctx.moveTo(e.x,e.y); ctx.arc(e.x,e.y,reach,e.face-arc/2,e.face+arc/2); ctx.closePath(); ctx.stroke(); }
  else if(a.shape==='circle'){ ctx.beginPath(); ctx.arc(e.x,e.y,reach,0,Math.PI*2); ctx.stroke(); ctx.beginPath(); ctx.arc(e.x,e.y,reach*k,0,Math.PI*2); ctx.stroke(); }
  else if(a.shape==='line'){ const w=(a.w||24)+PR*2, L=reach; ctx.translate(e.x,e.y); ctx.rotate(e.face); ctx.strokeRect(0,-w/2,L,w); }
  else if(a.shape==='dash'){ const L=Math.min((a.speed||400)*(a.dur||0.3),260), w=(e.r+PR)*2; ctx.translate(e.x,e.y); ctx.rotate(e.face); ctx.strokeRect(0,-w/2,L,w); }
  else if(a.shape==='jump'){ ctx.beginPath(); ctx.arc(e.aimX,e.aimY,(a.reach||80)+PR,0,Math.PI*2); ctx.stroke(); }
  else if(a.shape==='proj'||a.shape==='fan'){
    const prR=a.pr==='wave'||a.pr==='qi'?18:6; const ww=a.pr==='dart'?58:2*(prR+PR); const L=Math.min(a.range||260,260);
    ctx.translate(e.x,e.y-14); const n=a.count||1;
    for(let i=0;i<n;i++){ ctx.save(); ctx.rotate(e.face+(i-(n-1)/2)*(a.spread||0)); ctx.strokeRect(0,-ww/2,L,ww); ctx.restore(); }
  }
  ctx.restore();
};
})();

// 近战单位不要完全叠在一起：轻推开，保持 y 排序，不推出可行走区/当前画面
GD.separateUnits=function(G,dt){
  const p=G.p, M=G.map; if(!p||!M) return;
  const live=(G.enemies||[]).filter(e=>e&&!e.dead&&e.state!=='die'&&e.hp>0);
  const units=live.concat([p]);
  const vw=G.vw?G.vw():GD.W, vh=G.vh?G.vh():GD.H;
  const x0=(G.cam&&G.cam.x||0)-24, y0=(G.cam&&G.cam.y||0)-24, x1=x0+vw+48, y1=y0+vh+48;
  for(let i=0;i<units.length;i++){
    for(let j=i+1;j<units.length;j++){
      const a=units[i], b=units[j];
      const ra=(a.r||12)+9, rb=(b.r||12)+9, need=ra+rb;
      const dx=b.x-a.x, dy=b.y-a.y, d=Math.hypot(dx,dy)||0.01;
      if(d>=need) continue;
      const bossOn=live.some(e=>e.boss); const ux=dx/d, uy=dy/d, push=(need-d)*(bossOn?0.72:0.62);
      const aIsP=a===p, bIsP=b===p;
      const pa=aIsP?0.2:1, pb=bIsP?0.2:1;
      const ax=a.x, ay=a.y, bx=b.x, by=b.y;
      GD.moveActor(M,a,-ux*push*pa,-uy*push*pa);
      GD.moveActor(M,b, ux*push*pb, uy*push*pb);
      // 不要把怪推到画面外：越界则回退该单位
      if(!aIsP && (a.x<x0||a.x>x1||a.y<y0||a.y>y1)){ a.x=ax; a.y=ay; }
      if(!bIsP && (b.x<x0||b.x>x1||b.y<y0||b.y>y1)){ b.x=bx; b.y=by; }
    }
  }
};
