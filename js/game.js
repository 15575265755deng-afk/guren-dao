// 《故人刀》主循环、状态、剧情执行、存档
(function(){
const GD = window.GD, U = GD.U, T = 32, I = GD.input, A = GD.audio;
const G = GD.G = {mode:'boot',s:null,map:null,p:null,enemies:[],npcs:[],projs:[],parts:[],floats:[],rt:{frame:0},hitstop:0,slow:0,shakeT:0,shakeA:0,cam:{x:0,y:0},zoom:GD.ZOOM};
// 镜头缩放：可视世界范围 = 画面 / zoom
G.vw = ()=>GD.W/G.zoom; G.vh = ()=>GD.H/G.zoom;
// 镜头固定为整数倍，避免非整数缩放把像素滤糊；首领战不再用 0.84/0.9 这种小数倍率
G.stepZoom = function(dt){ const z=GD.ZOOM; G.zoom+=(z-G.zoom)*Math.min(1,dt*4); if(Math.abs(G.zoom-z)<0.002) G.zoom=z; };
const SAVE_KEY='guren_dao_save_', SET_KEY='guren_dao_settings';
G.settings = Object.assign({sfx:0.6,bgm:0.5,numbers:true,shake:true,hints:true},JSON.parse(localStorage.getItem(SET_KEY)||'{}'));
G.saveSettings = ()=>{ localStorage.setItem(SET_KEY,JSON.stringify(G.settings)); A.vol=G.settings.sfx; if(A.setBgmVol) A.setBgmVol(G.settings.bgm); else A.bgmVol=G.settings.bgm; };
G.saveSettings();
// 场景/战斗/首领/结局选歌：首领 > 普通战斗（附近有已仇恨的敌人，离战后 3 秒才回场景曲）> 场景曲
G.syncBgm = function(dt){
  if(!G.map||G.mode==='title'||G.mode==='ending'||G.mode==='boot') return;
  const p=G.p; let fight=false;
  if(p&&p.state!=='dead') for(const e of G.enemies){ if(!e.dead&&e.aggro&&!e.isAdd&&U.dist(e,p)<480){ fight=true; break; } }
  if(fight) G._fightT=3; else G._fightT=Math.max(0,(G._fightT||0)-(dt||0));
  const want=(G.bossActive&&!G.bossActive.dead)?'boss':(G._fightT>0?'battle':G.map.def.bgm);
  A.playBgm(want);
};

G.newState = function(){
  return {v:1,map:'qingshi',x:52.5*T,y:20.5*T,lv:1,xp:0,attr:{dao:2,shen:1,nei:1},pts:0,wpts:0,skills:{huifeng:1,pojun:0,zhenyue:0},
    hp:999,mp:999,inv:{yao_jinchuang:3,dao_old:1,yi_bu:1},eq:{weapon:'dao_old',armor:'yi_bu',charm:null},gold:30,f:{},q:{main:0},qd:{},cleared:{},chests:{},trig:{},kills:{},time:0,track:'main'};
};
G.recalc = function(){ G.stats=GD.stats(G.s); G.hp=Math.min(G.hp,G.stats.maxhp); G.mp=Math.min(G.mp,G.stats.maxmp); G.st=Math.min(G.st==null?999:G.st,G.stats.maxst); };
G.newGame = function(){ GD.UI.closeAll(); G.s=G.newState(); G.s.f.open_fight=true; G.s.f.intro_seen=true; G.hp=9999; G.mp=9999; G.st=9999; G.recalc(); G.hp=G.stats.maxhp; G.mp=G.stats.maxmp; G.st=G.stats.maxst;
  /* 20261209：开场重排——出生点 (41.0,20.5) 朝西、镜头居中；先播「故人之死」演出（重来时不再播），交出控制权后进开场拦路战 g_open */
  G.enterMap('qingshi',41.0,20.5,true); G.p.face=Math.PI; G.p.dir=GD.dirOf(Math.PI); G.mode='play'; GD.UI.showHUD(true); G.snapCam();
  G._hev={}; G._guideHold=3; G._guideAt=null; /* 20261204r：交出控制权后前 3 秒不画黄色任务箭头 */ const seen=!!G._openSeen; G._openSeen=true; G.runScript(seen?'open_retry':'open_cine'); };
G.hintEvent = function(k){ const m=G._hev||(G._hev={}); m[k]=(m[k]||0)+1; m['t_'+k]=performance.now(); };
G.enterMap = function(id,tx,ty,noSave){
  if(G._enterLock) return; // 同一次进图不要重入（会把横幅播两遍、清掉刚刷的怪）
  G._enterLock=true;
  try{
  if(G.script&&G.script.nb) G.nbFinish(); // 换图前把没念完的非阻塞对白的后续命令（给物品、任务、存档）执行完
  if(G.script||G.mode==='scene'){ G.script=null; GD.UI.hideDialog(); if(G.mode==='scene'||G.mode==='dialog') G.mode='play'; } // 换图时上一张图没念完的剧本作废，防止卡在演出里
  const s=G.s; s.map=id; G.map=(GD.takePreMap&&GD.takePreMap(id))||GD.buildMap(id); G.map.refreshGates(s); /* 20261204r：新游戏用标题页预建的青石镇 */
  G.p=GD.makePlayer(tx*T,ty*T); if(G.prevFace!=null) G.p.face=G.prevFace;
  GD.UI.prompt&&GD.UI.prompt(null); G.near=null;
  G.scene=null; G.camHold=null; G.fadeA=0; G.enemies=[]; G.projs=[]; G.parts=[]; G.floats=[]; G.picked={}; G.spawned={}; G.bossActive=null; G.pending=[];
  G.refreshSpawns(); G.refreshNpcs();
  G.zoom=GD.ZOOM; G.snapCam();
  const now=performance.now();
  if(G._bannerMap===id && now-(G._bannerAt||0)<2000){ const el=document.getElementById('h-map'); if(el) el.textContent=G.map.name; }
  else { GD.UI.banner(G.map.name); G._bannerMap=id; G._bannerAt=now; }
  A.playBgm(G.map.def.bgm); GD.UI.miniInit();
  G.weather=[]; if(!noSave) G.save('auto');
  } finally { G._enterLock=false; }
};
G.fadeToMap = function(id,tx,ty){
  if(G._fading||G.mode==='fade') return;
  G._fading=true; G.mode='fade';
  GD.UI.fade(()=>{ const s=G.s; if(s&&s.softClr){ for(const k in s.softClr) if(k.indexOf(id+':')===0) delete s.softClr[k]; } G.enterMap(id,tx,ty); G._fading=false; });
};
G.refreshNpcs = function(){ const s=G.s; G.npcs=(G.map.def.npcs||[]).filter(n=>!n.cond||n.cond(s)).map(n=>Object.assign({kind:'npc',at:Math.random()*3,px:n.x*T,py:n.y*T},n)); };
G.refreshSpawns = function(){
  const s=G.s;
  for(const sp of (G.map.def.spawns||[])){
    if(G.spawned[sp.g]) continue; if(sp.story&&s.cleared[sp.g]) continue; if(sp.cond&&!sp.cond(s)) continue;
    // 非剧情怪：本图已打掉的，读档/对白后不重刷；只有正常走出口换图进来才重刷（见 G.fadeToMap）
    if(!sp.story && s.softClr && s.softClr[G.map.id+':'+sp.g]) continue;
    // 读档/复活落点：非剧情怪若刷在落点 9 格内，这一趟不刷，免得一读档就叠进怪堆
    if(!sp.story && G._spawnSafe){ const q=G._spawnSafe; if(sp.list.some(([,x,y])=>Math.hypot((x+.5)*T-q.x,(y+.5)*T-q.y)<9*T)){ G.spawned[sp.g]=true; continue; } }
    G.spawned[sp.g]=true;
    for(const [t,x,y,hm] of sp.list){ const e=GD.makeEnemy(t,(x+.5)*T,(y+.5)*T,sp.g); e.story=sp.story; if(hm){ e.hp=e.maxhp=Math.round(e.hp*hm); } if(sp.openFirst) e.openFirst=true; if(sp.aggro) e.aggroR=sp.aggro; if(sp.shareR!=null) e.shareR=sp.shareR; if(sp.leash) e.leash=sp.leash; if(sp.bossLeashX) e.bossLeashX=sp.bossLeashX; if(sp.bossBox) e.bossBox=sp.bossBox; if(sp.zone) e.zone=sp.zone; if(sp.hpMul){ e.hp=e.maxhp=Math.round(e.hp*sp.hpMul); } if(sp.atkMul) e.atkMul=sp.atkMul; G.enemies.push(e); }
  }
};
// 20261204g：刀疤刘桥头一组在开场对白（t_daoba）之前一律不索敌、不被连带拉怪——任何路径接近都先对白+凝神
GD.preDialogHold = o=>o.group==='g_daoba' && !(G.s&&G.s.trig&&G.s.trig.t_daoba);
// 20261204g：连带拉怪只拉「一小撮」——同组且 130px 内（首领组仍 360，开打时整组一起上）
GD.ALERT_R={boss:400, def:110}; // 20261204h：组内传播默认 130→110（约 3.4 格，一小撮）；首领组 360→400。刷怪表可用 shareR 按组覆盖
G.alertGroup = function(e){ if(GD.preDialogHold(e)) return; const bossG=e.boss||G.enemies.some(o=>o.boss&&o.group===e.group&&!o.dead); const R=(e.shareR!=null)?e.shareR:(bossG?GD.ALERT_R.boss:GD.ALERT_R.def); for(const o of G.enemies){ if(o.dead||o.aggro) continue; if(GD.preDialogHold(o)) continue; if(o===e||(o.group===e.group&&U.dist(o,e)<R)){ o.aggro=true; if(o.state==='idle') o.state='chase'; o.thinkT=0.3+Math.random()*0.6; if(o.boss&&!G.bossActive){ G.bossActive=o; A.playBgm('boss'); } } } };
G.nearestEnemy = function(p,maxD){ let best=null,bd=maxD; for(const e of G.enemies){ if(e.dead) continue; const d=U.dist(p,e); if(d<bd){bd=d;best=e;} } return best; };
// 借鉴 game-feel（MIT）的 HitstopClock 思路：连环命中的冻结有预算上限，别把战斗卡成幻灯片
G.addHitstop = function(v){ const room=Math.max(0.03,0.32-(G._hsAcc||0)); v=Math.min(v,room); if(v>G.hitstop){ G._hsAcc=(G._hsAcc||0)+(v-G.hitstop); G.hitstop=v; } };
G.setSlow=function(t,k){ if(!(G.slow>0)||k<=(G.slowK||1)||t>G.slow){ G.slow=t; G.slowK=k; } };
G.shake = function(a,dur,ang){ if(!G.settings.shake) return; if((GD.FEEL2&&GD.FEEL2.on)){ const mul=G.settings.shakeMul!=null?G.settings.shakeMul:1; a=Math.min(GD.FEEL2.shakeMax,Math.min(GD.FEEL2.shakeDesign,a||0)*mul); const d=dur==null?0.12:dur, cur=(G.shakeT>0&&G.shakeDur)?G.shakeA*G.shakeT/G.shakeDur:0; if(a>=cur){ G.shakeA=a; G.shakeT=d; G.shakeDur=d; G.shakeAng=(ang==null?null:ang); G._shSkip=true; } return; } a=Math.min(GD.SHAKE_MAX||4,a||0); /* 震屏 2~4px（设置里可关） */ const d=dur==null?0.12:dur; if(a>=(G.shakeA||0)){ G.shakeA=a; G.shakeT=d; G.shakeDur=d; } };
GD.POTION_CAP={yao_jinchuang:9,yao_huanhun:9,yao_huiqi:9,jiu:9,cao:9};
GD.potionHeal=function(id,maxhp){ const it=GD.ITEMS[id]; if(!it) return 0; if(it.healPct) return Math.max(it.healMin||0, Math.round(maxhp*it.healPct)); return it.heal||0; };
G.toast = m=>GD.UI.toast(m); G.toastLow = m=>{ const n=performance.now(); if(n-(G._tl||0)>700 && !(m===G._tlm&&n-(G._tl||0)<3000)){G._tl=n;G._tlm=m;GD.UI.toast(m,'low');} };

// ---------- 伤害 ----------
G.damageEnemy = function(e,mult,o){
  o=o||{};
  if(e.dead) return;
  if(e.phaseIframe>0){ A.play('block'); G.fx.spark(e.x,e.y-20,'#ffe0a0',8,'parry'); return; }
  // 20261204r（品质 q 抽查 §3-4）：玩家站在寨门牵引线外（与 _outT 同一条线 bossLeashX*32-40）时，首领不吃伤害（含镇岳/飞刃），堵门外白打无效
  if(e.boss&&e.bossLeashX&&GD.bossShield&&GD.bossShield(e,G.p)){ A.play('block'); G.fx.spark(e.x,e.y-20,'#ffe0a0',8,'parry'); if(!(e._outFloatT>e.at-0.8)){ G.float(e.x,e.y-40,'无效','#ccc'); e._outFloatT=e.at; } e._outBlockN=(e._outBlockN||0)+1; if(e._outBlockN===2&&!e._outToast&&GD.bossOut(e,G.p)){ e._outToast=1; G.toastLow('他在寨里，隔着寨门伤不到他——进寨再打'); } /* 20261204s：战斗策划 proposed_r3_feedback_optional.diff（「无效」+第二次一次性提示）；bossShield=寨外或首领卡住回台的 6 秒 */ return; }
  G.hintEvent('hit');
  const S=G.stats; let crit=Math.random()*100<S.crit; if(G.p.counter>0){crit=true;G.p.counter=0;}
  let dmg=S.atk*mult*U.rnd(0.9,1.1)*(crit?1.6:1)-e.D.def; dmg=Math.max(1,Math.round(dmg));
  const from=o.from||G.p; const angTo=U.ang(e,from);
  const gAng=e.D.guardAng||1.2, gRed=e.D.guardRed==null?0.85:e.D.guardRed;
  if(e.D.guard && !o.guardBreak && (e.state==='chase'||e.state==='idle'||e.state==='recover') && Math.abs(U.angDiff(e.face,angTo))<gAng){
    dmg=Math.max(1,Math.round(dmg*(1-gRed))); A.play('block'); G.fx.spark(e.x,e.y-20,'#ffe0a0',8,'parry'); G.float(e.x,e.y-40,'格挡','#ccc'); e.hp-=dmg; e.aggro=true; if(e.state==='idle')e.state='chase';
    const Fg=GD.FEEL.hit[o.mv||'atk1']||GD.FEEL.hit.atk1; G.addHitstop(GD.HS(Fg.hs[3])); return;
  }
  if(e.D.evade && e.state==='chase' && Math.random()<e.D.evade*0.5 && mult<1.5){ const a=U.ang(G.p,e); e.kbx=Math.cos(a)*420; e.kby=Math.sin(a)*420; G.float(e.x,e.y-40,'闪开','#9cf'); G.alertGroup(e); return; }
  e.hp-=dmg; e.flash=1; e.hitAng=angTo; e.lastHitAt=e.at; if(!e.boss&&e.state==='chase') e._engagedUntil=e.at+4; G.alertGroup(e);
  const W=GD.WEAPON_FEEL[(G.s.eq&&G.s.eq.weapon)]||GD.WEAPON_FEEL.dao_jing;
  const ka=U.ang(from,e), kbR=(e.D.kbRes!=null?e.D.kbRes:(e.boss?0.25:1)), kb=(o.kb||100)*kbR*W.kb; if(!(GD.FEEL2&&GD.FEEL2.on)){ e.kbx+=Math.cos(ka)*kb; e.kby+=Math.sin(ka)*kb; }
  e.poise-=(o.poise||10)*(o.guardBreak&&e.D.guard?3:1);
  if(e.poise<=0 && e.state!=='active' && !(e.boss&&e.state==='windup')){ e.state='stagger'; e.t=e.boss?0.6:0.5; e.poise=e.D.poise; }
  else if(!e.boss && e.state==='windup' && (o.poise||0)>=30){ e.state='stagger'; e.t=0.35; }
  { G._fSide=-(G._fSide||1); G.float(e.x+G._fSide*16,e.y-(GD.SPR_H(e)||48)-10,dmg+'',crit?'#ffd23a':'#fff',crit); } // 20261204g：伤害数字挪到头顶上方、左右交替，不压刀光和身体
  A.play((crit||((GD.FEEL2&&GD.FEEL2.on)&&e.hp<=0))?'crit':'hit'); G.fx.blood(e.x,e.y-18,ka);
  const mx=from.x+(e.x-from.x)*0.6, my=from.y-18+(e.y-from.y)*0.6;
  G.fx.spark(mx,my,crit?'#fff4c8':'#f0f4ff',crit?12:8,crit?'crit':'hit');
  G.fx.mark(e.x,e.y-20,ka+(Math.random()-0.5)*0.26);
  if((GD.FEEL2&&GD.FEEL2.on)){ G.feel2Hit(e,o,crit,ka,kbR,W); } else {
  const F=GD.FEEL.hit[o.mv||'atk1']||GD.FEEL.hit.atk1;
  const heavyMv=(o.mv==='atk3'||o.mv==='hf1'||o.mv==='pj'||o.mv==='zy');
  let n=crit?F.hs[2]:(e.boss?F.hs[1]:F.hs[0]);
  n=Math.min(7,Math.max(2,n+((heavyMv||crit)?W.hsH:W.hsL)));
  G.addHitstop(GD.HS(n));
  const sh=crit?F.shakeC:F.shake; G.shake(sh[0]*W.shake, sh[1]); }
  if(e.hp<=0) G.killEnemy(e);
};
G.feel2Hit=function(e,o,crit,ka,kbR,W){
  const F2=GD.FEEL2, H=F2.hit[o.mv||'atk1']||F2.hit.atk1, kill=e.hp<=0, boss=e.boss;
  const last=kill&&!G.enemies.some(x=>x!==e&&!x.dead&&x.group===e.group);
  let a=H.a,d=H.d,kbD=H.kb,kbT=H.kbT,sh=H.sh[0],shT=H.sh[1],fa=H.fa,fd=H.fd,fc=F2.hitCol,fl=H.fl;
  const heavyMv=(o.mv==='atk3'||o.mv==='hf1'||o.mv==='pj'||o.mv==='zy'), wf=((heavyMv||crit)?W.hsH:W.hsL)*16; a+=wf; d+=wf;
  if(crit){ a+=F2.crit.a; d+=F2.crit.d; sh+=F2.crit.sh; fa=F2.crit.fa; fc=F2.crit.fc; }
  if(boss){ const B=F2.boss; a=Math.max(B.aMin,Math.round(a*B.k)); d=Math.max(B.dMin,Math.round(d*B.k)); sh*=B.sh; fa=B.fa; fl=0; }
  if(kill&&!boss){ const K=F2.kill; a=Math.max(a,K.a); d=Math.max(d,K.d); kbD=K.kb; kbT=K.kbT; sh=Math.max(sh,K.sh[0]); shT=Math.max(shT,K.sh[1]); fa=K.fa; fd=K.fd; }
  if(kill&&boss){ const K=F2.bossKill; a=K.a; d=K.a; sh=K.sh[0]; shT=K.sh[1]; }
  const sw=G._swing; let extra=0; if(sw){ sw.n++; if(sw.n>1){ extra=Math.min(F2.multi.capMs,F2.multi.addMs*(sw.n-1)); sh+=F2.multi.addSh; } }
  G.addHitstop((a+extra)/1000); e.hsT=Math.max(e.hsT||0,(d-a)/1000);
  const K=GD.kbV(kbD*kbR*W.kb,kbT); e.kbx=Math.cos(ka)*K.v; e.kby=Math.sin(ka)*K.v; e.kbL=K.lam;
  e.flA=fa; e.flD=fd/1000; e.flC=fc; if(fl>0&&!kill) e.flinchT=Math.max(e.flinchT||0,fl/1000);
  G.shake(sh*W.shake,shT/1000,ka);
  if(last&&!boss) G.setSlow(F2.clear.slowMs/1000,F2.clear.slowK);
  if(kill&&boss) G.setSlow(F2.bossKill.slowMs/1000,F2.bossKill.slowK);
  if(kill) G.fx.dust(e.x,e.y,0.5);
  if(G.feelLog) G.feelLog.push({f:G.rt.frame,mv:o.mv,crit,kill,last,boss,a:a+extra,d,kbPx:+(kbD*kbR*W.kb).toFixed(1),sh:+Math.min(F2.shakeMax,sh*W.shake).toFixed(2),fa,fl:kill?0:fl,x0:e.x,y0:e.y,e});
};
G.killEnemy = function(e){
  e.dead=true; e.t=0; e.state='dead'; const s=G.s; if((GD.FEEL2&&GD.FEEL2.on)) setTimeout(()=>A.play('die'),GD.FEEL2.tl.die); else A.play('die');
  if(e.isAdd){ return; }
  G.addXP(e.D.xp); const gd=e.D.gold; const g=Math.round(U.rnd(gd[0],gd[1])*(1+G.stats.gold/100)); if(g>0){ s.gold+=g; G.float(e.x,e.y-60,'+'+g+'文','#f0c060'); }
  for(const [id,ch] of (e.D.drops||[])) if(Math.random()<ch){ G.giveItem(id,1); }
  s.kills[e.type]=(s.kills[e.type]||0)+1;
  if(e.type==='lang' && s.q.s_lang===1){ s.kills.lang_q=(s.kills.lang_q||0)+1; if(s.kills.lang_q>=8){ G.setQuest('s_lang',2); } }
  if(e===G.bossActive){ G.bossActive=null; G._fightT=0; A.playBgm(G.map.def.bgm); G.enemies.forEach(o=>{ if(o.isAdd&&!o.dead){ o.hp=0; o.dead=true; o.t=0; } }); }
  const left=G.enemies.some(o=>!o.dead&&o.group===e.group);
  if(!left){ if(e.story) s.cleared[e.group]=true; else if(!e.isAdd&&G.map){ (s.softClr||(s.softClr={}))[G.map.id+':'+e.group]=1; } const sc=GD.STORY.onClear[e.group]; if(sc && (e.story||!s.trig['clr_'+e.group])){ s.trig['clr_'+e.group]=1; G.pending.push({t:0.9,script:sc}); } G.map.refreshGates(s); }
};
G.hurtPlayer = function(raw,src,isProj){
  const p=G.p; if(p.state==='dead'||G.mode!=='play') return 'none';
  let blocked=false; const rawIn=raw;
  if(p.iframe>0){ if(p.state==='dodge'&&!p.perfectUsed&&p.iframe>0.10){ p.perfectUsed=true; p.counter=1.5; G.slow=0.35; G.slowK=0.35; G.float(p.x,p.y-50,'闪身','#9cf'); G.mp=Math.min(G.stats.maxmp,G.mp+5);} return 'dodge'; }
  const sx=src?src.x:p.x, sy=src?src.y:p.y; const ang=Math.atan2(sy-p.y,sx-p.x);
  if(p.blockT>=0 && Math.abs(U.angDiff(p.face,ang))<1.75){
    if(p.blockT<0.18){ A.play('parry'); G.fx.spark(p.x+Math.cos(ang)*16,p.y-20+Math.sin(ang)*16,'#bfe6ff',14,'parry'); G.float(p.x,p.y-56,'弹反！','#8fd8ff',true); if((GD.FEEL2&&GD.FEEL2.on)){ const P=GD.FEEL2.parry; G.addHitstop(P.a/1000); G.shake(P.sh[0],P.sh[1]/1000,ang+Math.PI); G.setSlow(P.slowMs/1000,P.slowK); p.flash=1; p.flA=0.5; p.flD=0.08; p.flC='221,232,240'; } else { G.addHitstop(GD.HS(GD.FEEL.parry.hs)); G.shake(GD.FEEL.parry.shake[0],GD.FEEL.parry.shake[1]); } G.mp=Math.min(G.stats.maxmp,G.mp+12); p.counter=1.2;
      if(src&&src.kind==='enemy'&&!isProj){ src.state='stagger'; src.t=src.boss?1.0:1.3; src.flash=1; if(src.atk&&src.atk.hits) src.hitIdx=src.atk.hits.length; }
      G.s.kills._parry=(G.s.kills._parry||0)+1; G.hintEvent('parry'); return 'parry'; }
    A.play('block'); G.fx.spark(p.x+Math.cos(ang)*14,p.y-20,'#fff',8,'hit'); G.st-=16+raw*0.4; p.stRegenDelay=0.6; raw*=0.2; blocked=true;
    if(G.st<=0){ G.st=0; p.state='hurt'; p.t=0.7; p.blockT=-1; G.float(p.x,p.y-50,'破防','#f88'); }
  }
  const S=G.stats; let dmg=Math.max(1,Math.round(raw*U.rnd(0.9,1.1)*(1-S.def/(S.def+40))));
  const a=src&&src.atk; let tier;
  if(a&&a.tier){ tier=a.tier; if(a.hits&&a.hits.length>1&&src.hitIdx<a.hits.length) tier='light'; }
  else tier=rawIn<=12?'light':rawIn<=20?'mid':'heavy';
  const F2on=(GD.FEEL2&&GD.FEEL2.on), Fk=blocked?'block':tier; let F=GD.FEEL.hurt[Fk];
  if(F2on){ const H=GD.FEEL2.hurt[Fk], K=GD.kbV(H.kb,H.kbT); F={kb:K.v,stun:H.stun,iframe:H.iframe,shake:[H.sh[0],H.sh[1]/1000]}; p.kbL=K.lam; p.flA=H.fa; p.flD=H.fd/1000; p.flC=H.fc||GD.FEEL2.hurtCol; G._hurtA=H.a; }
  G.hp-=dmg; p.flash=(blocked&&!F2on)?0.35:1; p.hitAng=ang;
  G.float(p.x,p.y-82,'-'+dmg, blocked?'#cfd8e0':'#ff6050'); // 20261204g：头顶上方（主角可视高 71）
  if(!blocked){ A.play('hurt'); G.fx.blood(p.x,p.y-18,ang+Math.PI); }
  if(F2on){ G.shake(F.shake[0],F.shake[1],ang+Math.PI); G.addHitstop(G._hurtA/1000); } else { G.shake(F.shake[0],F.shake[1]); G.addHitstop(GD.HS(F.hs)); }
  if(!blocked && F.stun>0 && p.state!=='hurt' && p.state!=='skill'){
    p.state='hurt'; p.t=F.stun; p.iframe=Math.max(p.iframe,F.iframe); p.kbx=-Math.cos(ang)*F.kb; p.kby=-Math.sin(ang)*F.kb;
  } else if(F.kb>0 && p.state!=='skill' && p.state!=='dodge'){ p.kbx=-Math.cos(ang)*F.kb; p.kby=-Math.sin(ang)*F.kb; }
  if(G.hp<=0){ G.hp=0; p.state='dead'; p.t=0; p.anim='die'; p.animP=null; A.play('die'); setTimeout(()=>{ G.mode='dead'; GD.UI.gameOver(); },1400); }
  if(src&&src.boss&&src._noReach&&dmg>0) src._noReach=null; if(src&&src.boss&&dmg>0) src._noReachPath=false; // 20261204v：首领打中玩家 → 也清路径护盾 // 20261204u：首领重新打中玩家 → 清掉“够不着”护盾
  return 'hit';
};
G.float = function(x,y,text,color,big){ if(!G.settings.numbers && /^[-\d]/.test(text)) return; x+=U.rnd(-6,6); for(let k=0;k<4;k++){ if(!G.floats.some(f=>f.t<0.35&&Math.abs(f.x-x)<26&&Math.abs(f.y-y)<15)) break; y-=15; } G.floats.push({x,y,text,color,big,t:0}); }; // 20261204g：同处连击的数字往上错开一行，不叠成一团

// ---------- 成长与物品 ----------
G.addXP = function(n){ const s=G.s; s.xp+=n; let up=false; while(s.xp>=GD.xpNeed(s.lv)){ s.xp-=GD.xpNeed(s.lv); s.lv++; s.pts+=3; s.wpts+=1; up=true; }
  if(up){ G.recalc(); G.hp=G.stats.maxhp; G.mp=G.stats.maxmp; A.play('level'); GD.UI.toast('等级 '+s.lv+' · 属性 +3 · 武学点 +1','gold'); GD.UI.toast(GD.UI.isTouch?'有未分配的点数：点右上「囊」，在「武学」页加点':'有未分配的点数：按 B 打开行囊，在「武学」页加点','quest'); G.fx.ring(G.p.x,G.p.y-20,60,'#ffd070'); } };
G.equipScore = function(id){ const it=GD.ITEMS[id]||{};
  if(it.type==='weapon') return (it.atk||0)*10+(it.crit||0)+(it.spd||0)*0.3;
  if(it.type==='armor') return (it.def||0)*10+(it.st||0)*0.2+(it.hp||0)*0.2+(it.spd||0)*0.2+(it.mp||0)*0.1;
  if(it.type==='charm') return (it.hp||0)+(it.def||0)*8+(it.crit||0)*3+(it.mp||0)+(it.mpregen||0)*8+(it.gold||0)*0.15;
  return -1; };
G.giveItem = function(id,n){ const s=G.s; n=n||1; const it=GD.ITEMS[id];
  if(GD.POTION_CAP&&GD.POTION_CAP[id]){ const have=s.inv[id]||0; if(have>=9){ G.toastLow(it.name+'已经带满了'); return false; } n=Math.min(n,9-have); }
  s.inv[id]=(s.inv[id]||0)+n; A.play('pickup'); GD.UI.toast('获得 '+it.name+(n>1?' ×'+n:''),it.type==='letter'?'gold':'');
  if(it.type==='weapon'||it.type==='armor'||it.type==='charm'){
    const cur=s.eq[it.type];
    if(!cur || G.equipScore(id)>G.equipScore(cur)){ s.eq[it.type]=id; G.recalc(); GD.UI.toast('已装备'+it.name+'（可在行囊更换）','gold'); }
  }
  if(GD.STORY.onGet[id]&&!s.trig['get_'+id]){ s.trig['get_'+id]=1; G.pending.push({t:0.2,script:GD.STORY.onGet[id]}); }
  if(it.type==='letter' && GD.letterCount(s)>=5) GD.UI.toast('长风的五封信都找齐了。','gold'); };
G.takeItem = function(id,n){ const s=G.s; s.inv[id]=Math.max(0,(s.inv[id]||0)-(n||1)); if(!s.inv[id]) delete s.inv[id]; };
G.useItem = function(id){ const s=G.s, it=GD.ITEMS[id]; if(!it||!s.inv[id]) return false;
  if(it.type==='use'){
    if(GD.POTION_CAP&&GD.POTION_CAP[id]&&(G.potionCd||0)>0){ G.toastLow('药还没化开'); return false; }
    if((it.heal||it.healPct)&&G.hp>=G.stats.maxhp&&!it.mpheal){ G.toastLow('气血已满'); return false; }
    let healed=0; if(it.heal||it.healPct){ healed=GD.potionHeal(id,G.stats.maxhp); G.hp=Math.min(G.stats.maxhp,G.hp+healed); }
    if(it.mpheal) G.mp=Math.min(G.stats.maxmp,G.mp+it.mpheal); G.takeItem(id,1); if(it.heal||it.healPct) G.hintEvent('potion'); A.play('pickup'); G.fx.ring(G.p.x,G.p.y-16,30,'#7fe08a');
    if(healed) G.float(G.p.x,G.p.y-50,'+'+healed,'#7fe08a');
    if(GD.POTION_CAP&&GD.POTION_CAP[id]){ G.potionCd=2; if(G.p) G.p.atkLock=0.25; }
    return true; }
  if(it.type==='weapon'||it.type==='armor'||it.type==='charm'){ s.eq[it.type]=id; G.recalc(); A.play('ui'); return true; }
  return false; };
G.useBestPotion = function(kind){ const s=G.s; const order= kind==='hp'?['yao_jinchuang','yao_huanhun','jiu','cao']:['yao_huiqi','jiu'];
  if(kind==='hp' && G.hp>=G.stats.maxhp){ G.toastLow('气血已满'); return; }
  let pick=null; if(kind==='hp'){ const miss=G.stats.maxhp-G.hp; pick = (miss>120&&s.inv.yao_huanhun)?'yao_huanhun':order.find(k=>s.inv[k]); } else pick=order.find(k=>s.inv[k]);
  if(!pick){ G.toastLow(kind==='hp'?'没有疗伤药了':'没有回气丹了'); A.play('deny'); return; } G.useItem(pick); };
G.setQuest = function(id,stage){ const s=G.s, Q=GD.QUESTS[id]; const was=s.q[id]; if(was===stage) return; s.q[id]=stage;
  if(id==='main') { GD.UI.toast('主线：'+G.questText('main'),'quest'); A.play('quest'); }
  else if(!was) { GD.UI.toast('接受委托：'+Q.name,'quest'); A.play('quest'); }
  else GD.UI.toast(Q.name+'：'+G.questText(id),'quest');
  G.refreshSpawns(); G.refreshNpcs(); G.map.refreshGates(s); };
G.completeQuest = function(id){ const s=G.s; s.qd[id]=true; delete s.q[id]; if(s.track===id) s.track='main'; GD.UI.toast('委托完成：'+GD.QUESTS[id].name,'gold'); A.play('quest'); };
G.questStage = id=>{ const Q=GD.QUESTS[id]; const n=G.s.q[id]; return Q&&Q.stages[n]; };
G.questText = id=>{ const st=G.questStage(id); if(!st) return ''; return typeof st.t==='function'?st.t(G.s):st.t; };
G.questGoal = id=>{ const st=G.questStage(id); if(!st||!st.goal) return null; return typeof st.goal==='function'?st.goal(G.s):st.goal; };
G.capCheck = function(){ const s=G.s; if(s.f.cap1&&s.f.cap2&&s.f.cap3&&!s.qd.s_qiu) G.pending.push({t:0.3,script:'cap_done'}); G.refreshNpcs(); };

// ---------- 剧情执行 ----------
const CMDS={c:1,l:1,g:1,if:1,f:1,give:1,take:1,gold:1,xp:1,q:1,qd:1,skill:1,shop:1,fight:1,map:1,save:1,ending:1,fn:1,end:1,tip:1,heal:1,grace:1,cine:1,move:1,wait:1,cam:1,fade:1,face:1};
const SCENE_CMDS={move:1,wait:1,cam:1,fade:1,face:1};
// ---------- 过场演出 ----------
// ['move',谁,x,y,{speed,nowait}]  谁='player' 或本图 NPC 的 id；x,y 为格坐标；默认等走到再继续，nowait 则边走边往下念
// ['wait',秒]   ['cam',x,y,秒] 镜头移到某格 / ['cam',谁,秒] 镜头跟某人（'player' 即交还给主角）
// ['fade','out'|'in',秒]  ['face',谁,目标]  目标=另一人的 id、'player'，或方向 0下 1左 2右 3上
// 演出期间 G.mode='scene'：不读玩家输入、敌人不动、不受伤；剧本结束自动解除。
const actorOf = who=> who==='player'?G.p : G.npcs.find(n=>n.id===who);
const posOf = a=> a===G.p?{x:a.x,y:a.y}:{x:a.px,y:a.py};
const setPos = (a,x,y)=>{ if(a===G.p){a.x=x;a.y=y;} else {a.px=x;a.py=y;} };
const setAnim = (a,anim)=>{ a.anim=anim; };
function faceTo(a,ang){ if(a===G.p){ a.face=ang; a.dir=GD.dirOf(ang); } else a.dir=GD.dirOf(ang); }
G.scene=null;
function sceneAct(st){
  const sc=G.scene||(G.scene={acts:[],block:null}); const cmd=st[0];
  if(cmd==='wait'){ const a={k:'wait',t:st[1]||0.5}; sc.acts.push(a); return a; }
  if(cmd==='face'){ const a=actorOf(st[1]); if(!a) return null; const tg=st[2];
    for(const x of sc.acts) if(x.k==='move'&&x.a===a&&x.path.length){ const l=x.path[x.path.length-1]; setPos(a,l.x,l.y); x.path=[]; x.done=true; setAnim(a,'idle'); }
    if(typeof tg==='number'){ a.dir=tg; if(a===G.p) a.face=[Math.PI/2,Math.PI,0,-Math.PI/2][tg]; }
    else { const b=actorOf(tg); if(b){ const pa=posOf(a),pb=posOf(b); faceTo(a,Math.atan2(pb.y-pa.y,pb.x-pa.x)); } } return null; }
  if(cmd==='move'){ const a=actorOf(st[1]); if(!a){ console.warn('演出：找不到角色',st[1]); return null; } const o=st[4]||{};
    const from=posOf(a), to={x:st[2]*T,y:st[3]*T};
    let path=GD.lineFree(G.map,from,to,a.r||11)?[to]:GD.findPath(G.map,from,to,{r:a.r||11,margin:14,maxN:4000,exact:true});
    if(!path||!path.length) path=[to]; else { const l=path[path.length-1]; if(Math.hypot(l.x-to.x,l.y-to.y)>1) path.push(to); }
    sc.acts=sc.acts.filter(x=>!(x.k==='move'&&x.a===a)); // 同一人的上一段走位作废，从当前位置接着走
    const m={k:'move',a,path,speed:o.speed||(a===G.p?120:95)}; sc.acts.push(m); return o.nowait?null:m; }
  if(cmd==='cam'){ let tgt, dur;
    if(typeof st[1]==='string'){ const a=actorOf(st[1]); tgt=a?{actor:a}:{actor:G.p}; dur=st[2]; } else { tgt={x:st[1]*T,y:st[2]*T}; dur=st[3]; }
    dur=dur==null?0.8:dur; const c={k:'cam',from:{x:G.cam.x,y:G.cam.y},tgt,dur,t:0}; sc.acts=sc.acts.filter(x=>x.k!=='cam'); sc.acts.push(c); G.camHold=null; return c; }
  if(cmd==='fade'){ const to=st[1]==='out'?1:0, dur=st[2]==null?0.6:st[2]; if(dur<=0){ G.fadeA=to; return null; } const f={k:'fade',from:G.fadeA||0,to,dur,t:0}; sc.acts.push(f); return f; }
  return null;
}
const camGoal = tgt=>{ const pt=tgt.actor?posOf(tgt.actor):tgt; if(tgt.actor) return G.camFollow(pt.x,pt.y); const vw=G.vw(),vh=G.vh(); return {x:pt.x-vw/2,y:pt.y-vh/2-28/(G.zoom||GD.ZOOM)}; };
G.sceneTick = function(dt){
  const sc=G.scene; if(!sc) return;
  for(const a of sc.acts){
    if(a.k==='wait'){ a.t-=dt; if(a.t<=0) a.done=true; }
    else if(a.k==='move'){ const act=a.a; let left=a.speed*dt; let pos=posOf(act);
      while(left>0&&a.path.length){ const wp=a.path[0]; const d=Math.hypot(wp.x-pos.x,wp.y-pos.y); const ang=Math.atan2(wp.y-pos.y,wp.x-pos.x); if(d>0.5) faceTo(act,ang);
        if(d<=left){ pos={x:wp.x,y:wp.y}; a.path.shift(); left-=d; } else { pos={x:pos.x+Math.cos(ang)*left,y:pos.y+Math.sin(ang)*left}; left=0; } }
      setPos(act,pos.x,pos.y); setAnim(act,a.path.length?'walk':'idle'); if(act===G.p){ act.at+=dt; } if(!a.path.length) a.done=true; }
    else if(a.k==='cam'){ a.t+=dt; const k=a.dur>0?Math.min(1,a.t/a.dur):1, e=k*k*(3-2*k); const g=camGoal(a.tgt); G.cam.x=U.lerp(a.from.x,g.x,e); G.cam.y=U.lerp(a.from.y,g.y,e); G.clampCam();
      if(k>=1){ a.done=true; if(!(a.tgt.actor===G.p)) G.camHold=a.tgt; } }
    else if(a.k==='fade'){ a.t+=dt; const k=Math.min(1,a.t/a.dur); G.fadeA=U.lerp(a.from,a.to,k); if(k>=1) a.done=true; }
  }
  if(!sc.acts.some(a=>a.k==='cam')){ // 镜头：定住目标或跟主角（触屏走 camFollow，不把人送到按键下）
    const g=G.camHold?camGoal(G.camHold):camGoal({actor:G.p}); const ka=1-Math.exp(-6*dt); G.cam.x+=(g.x-G.cam.x)*ka; G.cam.y+=(g.y-G.cam.y)*ka; G.clampCam(); G._camV={x:0,y:0}; G._camLP={x:G.p.x,y:G.p.y}; }
  sc.acts=sc.acts.filter(a=>!a.done);
  if(sc.block&&sc.block.done){ sc.block=null; if(G.mode==='scene'){ G.mode='dialog'; G.step(); } }
};
G.sceneFinish = function(){ // 剧本结束：没走完的直接落位
  const sc=G.scene; if(sc){ for(const a of sc.acts){ if(a.k==='move'&&a.path.length){ const l=a.path[a.path.length-1]; setPos(a.a,l.x,l.y); setAnim(a.a,'idle'); } if(a.k==='fade') G.fadeA=a.to; } }
  G.scene=null; G.camHold=null; if(G.p&&G.p.anim==='walk') G.p.anim='idle';
};
G.runScript = function(id){ if(G.script&&G.script.nb){ if(id===G.script.id){ G.nbAdvance(); return; } G.nbFinish(); } const steps=GD.SCRIPTS[id]; if(!steps){ console.warn('无脚本',id); return; } G.hintEvent&&G.hintEvent('script'); G.sceneFinish(); const nb=!!(GD.NB_SCRIPTS&&GD.NB_SCRIPTS[id]); G.script={id,steps,i:0,cine:steps.some(x=>SCENE_CMDS[x[0]]),nb}; if(nb){ G.nb={at:0,auto:0,n:0,total:steps.filter(x=>!CMDS[x[0]]).length}; } else G.mode='dialog'; G.p.state=G.p.state==='dead'?'dead':'move'; G.p.blockT=-1; G.step(); };
G.step = function(){
  const sc=G.script; if(!sc) return; const s=G.s;
  while(sc.i<sc.steps.length){
    const st=sc.steps[sc.i++]; const cmd=st[0];
    if(!CMDS[cmd]){ if(sc.nb){ GD.UI.nbSay(cmd,st[1],++G.nb.n,G.nb.total); G.nb.at=performance.now(); const L=(st[1]||'').length; G.nb.auto=Math.max(3.5,1.0+0.16*L)*1000; return; } GD.UI.say(cmd,st[1]); return; }
    if(cmd==='c'){ const opts=st[1].filter(o=>!o[2]||o[2](s)); GD.UI.choices(opts.map(o=>o[0]),k=>{ const lab=opts[k][1]; if(lab) G.jump(lab); G.step(); }); return; }
    if(SCENE_CMDS[cmd]){ const a=sceneAct(st); if(a){ G.scene.block=a; G.mode='scene'; GD.UI.hideDialog(); return; } continue; }
    if(cmd==='l') continue;
    if(cmd==='g'){ G.jump(st[1]); continue; }
    if(cmd==='if'){ if(st[1](s)) G.jump(st[2]); continue; }
    if(cmd==='f'){ s.f[st[1]]=st.length>2?st[2]:true; G.refreshNpcs(); G.refreshSpawns(); if(G.map) G.map.refreshGates(s); continue; }
    if(cmd==='give'){ G.giveItem(st[1],st[2]||1); continue; }
    if(cmd==='take'){ G.takeItem(st[1],st[2]||1); continue; }
    if(cmd==='gold'){ s.gold+=st[1]; GD.UI.toast('获得 '+st[1]+' 文'); continue; }
    if(cmd==='xp'){ G.addXP(st[1]); continue; }
    if(cmd==='q'){ G.setQuest(st[1],st[2]); continue; }
    if(cmd==='qd'){ G.completeQuest(st[1]); continue; }
    if(cmd==='skill'){ s.skills[st[1]]=Math.max(1,s.skills[st[1]]||0); A.play('level'); GD.UI.toast('习得武学「'+GD.SKILLS[st[1]].name+'」（'+GD.SKILLS[st[1]].key+'）','gold'); continue; }
    if(cmd==='heal'){ G.hp=G.stats.maxhp; G.mp=G.stats.maxmp; continue; }
    if(cmd==='save'){ G.save('auto',true); continue; }
    if(cmd==='grace'){ G._graceNext=st[1]||2; continue; } // 20261204e：对白结束后给一段缓冲（敌人按兵不动、玩家无敌），见 endScript
    if(cmd==='fn'){ st[1](s,G); G.recalc(); continue; }
    if(cmd==='tip'){ const t=typeof st[1]==='function'?st[1]():st[1]; if(t) GD.UI.tip(t); continue; } // 20261209：脚本 tip 一律非阻塞（UI.tip 自己读 settings.hints；对白打开时先排队）
    if(cmd==='cine'){ GD.UI.hideDialog(); G.mode='scene'; GD.UI.showHUD(false); GD.UI.cine(GD.CINES[st[1]],{onDone:()=>{ GD.UI.showHUD(true); if(G.script&&G.mode==='scene'){ G.mode='dialog'; G.step(); } }}); return; } // 20261209：全屏演出（可跳过），演出结束继续往下执行脚本
    if(cmd==='shop'){ GD.UI.hideDialog(); GD.UI.shop(st[1],()=>{ G.mode='dialog'; G.step(); }); G.mode='menu'; return; }
    if(cmd==='fight'){ break; }
    if(cmd==='map'){ G.sceneFinish(); G.script=null; GD.UI.hideDialog(); G.fadeToMap(st[1],st[2],st[3]); return; }
    if(cmd==='ending'){ G.sceneFinish(); G.fadeA=0; G.script=null; GD.UI.hideDialog(); G.finishGame(); return; }
    if(cmd==='end'){ break; }
  }
  G.endScript();
};
// ---------- 非阻塞对白（20261209 第二轮）----------
// 剧本 id 列在 GD.NB_SCRIPTS 里时，台词不弹底部对话框、不切 mode，而是显示顶部「对白条」；玩家照常走、打、交互。
// 推进：自动（每句 max(3.5, 1.0+0.16×字数) 秒）；或在与该 NPC 的交谈范围内按 E／点「交谈」提示；或点对白条本身。
G.nbAdvance = function(){ const sc=G.script; if(!sc||!sc.nb) return; G.step(); };
G.nbFinish = function(){ let guard=0; while(G.script&&G.script.nb&&guard++<200){ const sc=G.script; if(sc.i>=sc.steps.length){ G.endScript(); break; } G.step(); } };
G.nbTick = function(dt){
  const sc=G.script; if(!sc||!sc.nb||!G.nb||G.mode!=='play') return;
  const age=performance.now()-G.nb.at;
  if(age>=G.nb.auto){ G.nbAdvance(); return; }
  if(age>350){ const p=G.p, n=G.npcs.find(x=>x.id===sc.id.split('_')[0]);
    if(n&&Math.hypot(n.px-p.x,n.py-p.y)<46&&I.pressed['interact']){ I.hit('interact'); G.nbAdvance(); } }
};
G.jump = function(lab){ const sc=G.script; const k=sc.steps.findIndex(x=>x[0]==='l'&&x[1]===lab); if(k>=0) sc.i=k+1; };
G.endScript = function(){ G.sceneFinish(); G.fadeA=0; const wasNb=!!(G.script&&G.script.nb); G.script=null; if(wasNb){ G.nb=null; GD.UI.nbHide(); } GD.UI.hideDialog(); G.mode='play';
  if(G._graceNext){ const g=G._graceNext; G._graceNext=0; G.graceT=g; if(G.p) G.p.iframe=Math.max(G.p.iframe||0,g); if(G.p) G.float(G.p.x,G.p.y-62,'凝神','#d8c48a'); } setTimeout(()=>GD.UI.flushToasts&&GD.UI.flushToasts(),0); G.recalc(); G.refreshSpawns(); G.refreshNpcs(); G.map.refreshGates(G.s); };
G.finishGame = function(){ const s=G.s; s.q.main=99; s.f.ended=s.f.end_kill?'kill':'court'; G.save('auto',true); G.mode='ending'; A.playBgm('ending'); GD.UI.ending(s.f.ended); };

// ---------- 存档 ----------
G.save = function(slot,quiet){
  const s=G.s; if(!s) return; s.x=G.p.x; s.y=G.p.y; s.hp=G.hp; s.mp=G.mp;
  const data={state:s,when:Date.now(),place:G.map?G.map.name:'',lv:s.lv,main:G.questText('main'),time:s.time};
  try{ localStorage.setItem(SAVE_KEY+slot,JSON.stringify(data)); if(!quiet&&slot!=='auto') GD.UI.toast('已存档'); }catch(e){ GD.UI.toast('存档失败：'+e.message); }
};
G.slotInfo = slot=>{ try{ return JSON.parse(localStorage.getItem(SAVE_KEY+slot)||'null'); }catch(e){ return null; } };
G.load = function(slot){
  const d=G.slotInfo(slot); if(!d) return false; G.s=d.state; const s=G.s; s.trig=s.trig||{}; s.kills=s.kills||{};
  G.st=9999; G.hp=s.hp; G.mp=s.mp; G.recalc(); if(G.hp<=0) G.hp=G.stats.maxhp;
  G._spawnSafe={x:s.x,y:s.y}; G.enterMap(s.map,s.x/T,s.y/T,true); G._spawnSafe=null;
  G.loadGrace=3.0; // 读档后 3 秒缓冲：敌人不起仇恨（横幅放完、看清周围再走）
  G.mode='play'; GD.UI.showHUD(true); GD.UI.closeAll(); return true;
};
G.latestSlot = ()=>{ let best=null,bt=0; for(const k of ['auto','1','2','3']){ const d=G.slotInfo(k); if(d&&d.when>bt){bt=d.when;best=k;} } return best; };

// ---------- 交互 ----------
G.inCombat = function(){
  if(G.bossActive&&!G.bossActive.dead) return true;
  return (G.enemies||[]).some(e=>e.aggro&&!e.dead);
};
G.interactables = function(){
  const s=G.s, list=[], D=G.map.def;
  if(G.inCombat()) return list; // 战斗中关闭交谈、开箱、采药，避免误按 E 重开对话
  for(const n of G.npcs){
    if(n.id==='laisan' && s.f.laisan_fight && !s.cleared.g_laisan) continue;
    if((n.id==='guwan_bound'||(n.id==='guwan'&&G.map.id==='jiuci')) && s.f.qin_fight) continue;
    list.push({x:n.px,y:n.py,label:'交谈：'+(n.name||(GD.PORTRAITS[n.id]||GD.PORTRAITS[n.look]||{}).name||''),go:()=>{ n.face=true; G.clearOfNpc(n); G.talkTo(n); },npc:n});
  }
  for(const c of (D.chests||[])){ if(s.chests[c.id]) continue; if(c.cond&&!c.cond(s)) continue; list.push({x:c.x*T,y:c.y*T,label:'打开箱子',go:()=>G.openChest(c)}); }
  (D.nodes||[]).forEach((nd,i)=>{ if(G.picked[i]) return; list.push({x:(nd[1]+.5)*T,y:(nd[2]+.5)*T,label:nd[0]==='cao'?'采：止血草':'挖：铁矿石',go:()=>{ G.picked[i]=1; G.giveItem(nd[0],1); }}); });
  for(const a of (D.acts||[])){ if(a.cond&&!a.cond(s)) continue; list.push({x:a.x*T,y:a.y*T,label:typeof a.label==='function'?a.label(s):a.label,go:()=>G.runScript(a.script)}); }
  return list;
};
// 20261204e：交谈时若玩家和 NPC 贴身重叠（对白里 NPC 盖住玩家半身），先把玩家挪到 NPC 侧边一个空位，再面向对方说话
G.clearOfNpc = function(n){ const p=G.p, M=G.map; if(!p||!n) return;
  if(Math.abs(p.x-n.px)>=36||Math.abs(p.y-n.py)>=50) return; // 20261204g：22→50，站在 NPC 正南/正北一身位内（头在对方腰部）也算重叠
  const sd=p.x>=n.px?1:-1, r=p.r||11, free=(x,y)=>GD.boxFree?GD.boxFree(M,x,y,r):!M.solidPx(x,y);
  for(const [x,y] of [[n.px+sd*42,n.py],[n.px-sd*42,n.py],[n.px+sd*42,n.py+10],[n.px-sd*42,n.py+10],[n.px+sd*42,n.py-8],[n.px-sd*42,n.py-8],[n.px+sd*56,n.py+16],[n.px-sd*56,n.py+16],[n.px,n.py+54],[n.px+sd*42,n.py+30],[n.px-sd*42,n.py+30]]){ // 20261204g：加候选位（学堂门口两侧有墙时也能挪开）
    if(free(x,y)){ p.x=x; p.y=y; break; } }
  p.face=U.ang(p,{x:n.px,y:n.py}); if(GD.dirOf) p.dir=GD.dirOf(p.face); };
G.talkTo = function(n){ const s=G.s; for(const [c,sid] of n.talk){ if(c(s)){ G.runScript(sid); return; } } };
G.openChest = function(c){ const s=G.s; s.chests[c.id]=1; A.play('pickup'); for(const [id,n] of (c.items||[])) G.giveItem(id,n); if(c.gold){ s.gold+=c.gold; GD.UI.toast('获得 '+c.gold+' 文'); } };

// ---------- 每帧 ----------
G.update = function(dt){
  if(G.nbTick) G.nbTick(dt);
  G._hsAcc=Math.max(0,(G._hsAcc||0)-dt*0.5);
  const s=G.s; G.rt.frame++; G.stepZoom(dt); if(GD.hintTick) GD.hintTick(dt); if(G._guideHold>0&&G.mode==='play'&&!G.script){ const n=performance.now(); if(G._guideAt==null) G._guideAt=n; G._guideHold=Math.max(0,3-(n-G._guideAt)/1000); }
  if(G.mode==='play'||G.mode==='dialog'||G.mode==='scene') s.time+=dt;
  if(G.mode==='scene'||(G.mode==='dialog'&&G.scene)) G.sceneTick(dt); // 演出：锁输入，只推进走位/镜头/淡入淡出
  if(G.mode==='play') G.syncBgm(dt);
  if(G.loadGrace>0) G.loadGrace=Math.max(0,G.loadGrace-dt);
  if(G.mode!=='play'){
    if(GD.UI._pl) GD.UI.prompt(null); // 对白/菜单/过场里不留着上一张图的「交谈：镇民」之类提示
    // 刚从战斗/游玩切进对白或提示时，连按的攻击键不要把台词一口气跳过：每句开头 0.7 秒内攻击键不推进，确认键 0.25 秒
    const now=performance.now(), age=now-(GD.UI._lineAt||0), hi=I.hit('interact'), ha=I.hit('attack');
    if(G.mode==='dialog'&&((hi&&age>250)||(ha&&age>700))) GD.UI.advance();
    if(G.mode==='tip'){ const ta=now-(GD.UI._tipAt||0); if((hi&&ta>250)||(ha&&ta>700)||I.hit('pause')) GD.UI.hideTip(); }
    I.hit('pause'); return; }
  if(I.hit('pause')){ GD.UI.pause(); return; }
  if(I.hit('menu')){ GD.UI.menu('bag'); return; }
  if(I.hit('quest')){ GD.UI.menu('quest'); return; }
  if(G.hitstop>0){ G.hitstop-=dt; return; }
  let sdt=dt; if(G.slow>0){ G.slow-=dt; sdt*=(G.slowK||0.35); }
  const p=G.p; GD.updatePlayer(G,p,sdt);
  if(G.graceT>0) G.graceT=Math.max(0,G.graceT-sdt);
  for(const e of G.enemies) GD.updateEnemy(G,e,sdt);
  if(GD.separateUnits) GD.separateUnits(G,sdt);
  if(GD.bossLeashClamp) for(const e of G.enemies) GD.bossLeashClamp(e); // 20261204q：单位互相推开之后再夹一次首领西界
  G.enemies=G.enemies.filter(e=>!(e.dead&&e.t>1.4));
  // 投射物
  for(const pr of G.projs){ pr.life-=sdt; pr.x+=pr.vx*sdt; pr.y+=pr.vy*sdt;
    if(pr.kind!=='qi'&&G.map.solidPx(pr.x,pr.y+10)){ pr.life=0; pr._boom=1; }
    if(pr.owner==='p'){ for(const e of G.enemies){ if(e.dead||pr.hit.has(e)) continue; if(Math.hypot(e.x-pr.x,e.y-14-pr.y)<pr.r+e.r){ pr.hit.add(e); G.fx.impact&&G.fx.impact(e.x,e.y-14,pr.kind); G.damageEnemy(e,pr.mult,{kb:340,poise:70,guardBreak:true,from:{x:pr.x-pr.vx,y:pr.y-pr.vy},mv:'zy'}); } } }
    else if(pr.life>0 && Math.hypot(p.x-pr.x,p.y-(pr.kind==='arrow'?44:14)-pr.y)<pr.r+p.r) /* 20261204h：弓箭判定高度与出箭高度一致（-44） */{ const r=G.hurtPlayer(pr.dmg,{x:pr.x-pr.vx*0.1,y:pr.y-pr.vy*0.1,kind:'proj'},true); if(r!=='dodge'){ pr.life=0; pr._boom=1; } } }
  for(const pr of G.projs){ if(pr.life<=0&&pr._boom&&!pr._imp){ pr._imp=1; if(pr.kind!=='arrow') G.fx.impact&&G.fx.impact(pr.x,pr.y,pr.kind); } }
  G.projs=G.projs.filter(pr=>pr.life>0);
  G.fx.update(sdt);
  for(const f of G.floats){ f.t+=dt; f.y-=(f.big?30:40)*dt; } G.floats=G.floats.filter(f=>f.t<0.9);
  // 待执行剧情
  for(const pd of G.pending) pd.t-=dt;
  const ready=G.pending.find(pd=>pd.t<=0); if(ready && p.state!=='dead'){ G.pending.splice(G.pending.indexOf(ready),1); G.runScript(ready.script); return; }
  // 触发区
  const tx=p.x/T, ty=p.y/T;
  for(const tr of (G.map.def.triggers||[])){ if(tr.once&&s.trig[tr.id]) continue; if(tr.cond&&!tr.cond(s)) continue;
    if(tx>=tr.x&&tx<tr.x+tr.w&&ty>=tr.y&&ty<tr.y+tr.h){ if(tr.once) s.trig[tr.id]=1; G.runScript(tr.script); return; } }
  // 出口
  for(const ex of (G.map.def.exits||[])){ if(tx>=ex.x&&tx<ex.x+ex.w&&ty>=ex.y&&ty<ex.y+ex.h){
      if(ex.cond&&!ex.cond(s)){ const msg=typeof ex.msg==='function'?ex.msg(s):ex.msg; G.toastLow(msg||'现在还不能过去');
        // 未开放的出口往图内推。按「离出口中心而去」会在东/南边界把人推进墙里（官道东缘按 A 走不动就是这样）。
        const inwardX=ex.x<=0?1:(ex.x+ex.w>=G.map.w?-1:0), inwardY=ex.y<=0?1:(ex.y+ex.h>=G.map.h?-1:0);
        if(inwardX||inwardY){ if(inwardX<0) p.x=Math.min(p.x,(ex.x-0.25)*T); if(inwardX>0) p.x=Math.max(p.x,(ex.x+ex.w+0.25)*T); if(inwardY<0) p.y=Math.min(p.y,(ex.y-0.25)*T); if(inwardY>0) p.y=Math.max(p.y,(ex.y+ex.h+0.25)*T); }
        else { const cx=(ex.x+ex.w/2)*T,cy=(ex.y+ex.h/2)*T; const a=Math.atan2(p.y-cy,p.x-cx)||Math.PI; p.x+=Math.cos(a)*10; p.y+=Math.sin(a)*10; } }
      else if(G.enemies.some(e=>e.aggro&&!e.dead&&U.dist(e,p)<320)){ G.toastLow('身后有人追着，甩不掉'); p.x-= (ex.x===0?-8:ex.x>=G.map.w-1?8:0); p.y-=(ex.y===0?-8:ex.y>=G.map.h-1?8:0); }
      else { G.prevFace=p.face; G.fadeToMap(ex.to,ex.tx,ex.ty); }
      return; } }
  // 交互
  let near=null,nd=46; for(const it of G.interactables()){ const d=Math.hypot(it.x-p.x,it.y-p.y); if(d<nd){nd=d;near=it;} }
  G.near=near; GD.UI.prompt(near?near.label:null);
  if(near && I.hit('interact')){ if(near.npc){ near.npc.dir=GD.dirOf(Math.atan2(p.y-near.npc.py,p.x-near.npc.px)); } near.go(); }
  else I.hit('interact'); // 战斗中误按 E 只吞掉，不重开对话、不暂停
  // 镜头
  G.stepCam(dt);
  if(G.shakeT>0){ if(G._shSkip) G._shSkip=false; else G.shakeT-=dt; if(G.shakeT<=0){ G.shakeA=0; G.shakeDur=0; } }
};
GD.SPR_H=function(a){
  if(!a) return 46;
  if(a.kind==='player') return 78; // 20261204p：沈砚 v2.1 可视高 76–78（待机实测）；原 71
  const id=(a.D&&a.D.look)||a.look||a.type;
  if(GD.VOL2&&GD.VOL2.scale) return {daoba:100,leijiu:90,liu:87,qin:61,qin_boss:97,kuilei:88,heiyi:70,douzi:40,zeidun:52,lang:42}[id]||48; // 雷九/傀儡按 scale 缩后的实际可视高
  return {daoba:100,leijiu:112,liu:87,qin:61,qin_boss:97,kuilei:107,heiyi:70,douzi:40,zeidun:52,lang:42}[id]||48;
};
G.inFightCam=function(){
  const ba=G.bossActive&&!G.bossActive.dead?G.bossActive:null;
  if(ba) return true;
  if(!G.p) return false;
  return G.enemies.some(e=>e.aggro&&!e.dead&&U.dist(G.p,e)<260);
};
// 触屏开阔带（舞台逻辑 960×540）：避开左下摇杆 [60,360,120,120] 与右下触控键并集 [652,356,284,170]。
const TOUCH_L=200, TOUCH_R=640, TOUCH_YMIN=160, TOUCH_YMAX=416;
// 非战斗 / 开场跟角色：把焦点放进开阔带。地图边缘允许镜头越界，不要只把人对齐屏幕中心。
// 20261204f：非战斗跟随锚点——主角脚底放在「居中偏下」：桌面 (480,300)，手机放在左右触控键之间的开阔列中线 (420,300)。
// 不再按附近 NPC 推镜头（04b/04e 的规则会让走直路时镜头上下来回跳 70 世界像素）；NPC 头压热键栏改由渲染端淡出处理。
// 镜头参数集中在 GD.CAM 一处（之后接入战斗策划的镜头方案，例如脚底 58% 屏高，只改这里）。
// footY/fightFootY 为屏高比例（540 高时 0.556→y=300、0.593→y=320）；xDesk 为屏宽比例；手机横向锚点固定在触控开阔列中线。
GD.CAM=Object.assign({footY:0.58, fightFootY:0.58, fightBiasX:60, fightBiasY:36, padTiles:8, padTopTiles:12, xDesk:0.5, xTouch:(TOUCH_L+TOUCH_R)/2/GD.W,
  look:0.24, lookFight:0.12, lookMaxX:52, lookMaxY:30, lookUp:0.35, lookRel:0.15,
  smooth:[0.16,0.20], smoothFight:[0.20,0.26], deadzone:1.5, maxV:1600, blendIn:0.6, blendOut:0.9, pixHys:0.85}, GD.CAM||{});
G.camFollow = function(fx,fy){
  const Z=G.zoom||GD.ZOOM, touch=!!(GD.UI&&GD.UI.isTouch);
  const C=GD.CAM; return {x:fx-(touch?C.xTouch:C.xDesk)*GD.W/Z, y:fy-C.footY*GD.H/Z};
};
// 战斗安全带：无首领时上沿仍 64。有首领后血条跟头，上沿改为「头顶 + 条高 + 8」，免得把条和名字顶出画面。
// 桌面下沿 484（武学格顶约 492）。手机下沿 424，横向开阔带 x∈[200,640]。
G.camFocus = function(forceFight){
  const p=G.p, Z=G.zoom||GD.ZOOM, vw=G.vw(), vh=G.vh();
  const touch=!!(GD.UI&&GD.UI.isTouch);
  const fight=forceFight||G.inFightCam();
  const ba=G.bossActive&&!G.bossActive.dead?G.bossActive:null;
  const bb=document.getElementById('bossbar');
  const barH=(ba&&bb&&!bb.classList.contains('hidden')&&bb.offsetHeight)||32;
  const Tband=ba?(barH+8+8):64, Bband=touch?424:484, mid=(Tband+Bband)/2;
  if(!fight) return G.camFollow(p.x,p.y);
  const parts=[p];
  if(ba){ parts.push(ba);
    const add=G.enemies.filter(e=>e!==ba&&e.aggro&&!e.dead&&e.isAdd).sort((a,b)=>U.dist(p,a)-U.dist(p,b))[0];
    if(add){ const span=Math.max(p.y,ba.y,add.y)-Math.min(p.y-GD.SPR_H(p),ba.y-GD.SPR_H(ba),add.y-GD.SPR_H(add)); if(span<(Bband-Tband)/Z-8) parts.push(add); }
  } else {
    const ag=G.enemies.filter(e=>e.aggro&&!e.dead&&U.dist(p,e)<240);
    if(ag.length){
      let sx=0,sy=0,w=0;
      for(const e of ag){ const ww=e.state==='windup'?2:1; sx+=e.x*ww; sy+=e.y*ww; w+=ww; }
      const cx=sx/w, cy=sy/w;
      let ox=(cx-p.x)*0.35, oy=(cy-p.y)*0.35;
      ox=U.clamp(ox,-GD.CAM.fightBiasX,GD.CAM.fightBiasX); oy=U.clamp(oy,-GD.CAM.fightBiasY,GD.CAM.fightBiasY);
      parts.push({x:p.x+ox,y:p.y+oy,kind:'player'});
      let camx=p.x+ox-vw/2, camy=p.y+oy-GD.CAM.fightFootY*GD.H/Z; // 20261204f：战斗时主角放得比平时更偏下（脚底约 y=320），前方/上方多留视野
      if(touch) camx=laneX(p, [p, {x:p.x+ox}], Z, vw);
      return {x:camx, y:camy};
    }
  }
  if(GD.PJ&&GD.PJ.on&&ba){ const ox=U.clamp((ba.x-p.x)*0.4,-160,160), oy=U.clamp((ba.y-p.y)*0.4,-90,90);
    return {x:p.x+ox-vw/2, y:p.y+oy-GD.CAM.footY*GD.H/Z}; }
  const head=Math.min(...parts.map(a=>a.y-GD.SPR_H(a)));
  const foot=Math.max(...parts.map(a=>a.y))+4;
  const midW=(head+foot)/2;
  let camx=(Math.min(...parts.map(a=>a.x))+Math.max(...parts.map(a=>a.x)))/2-vw/2;
  let camy=midW-mid/Z;
  if(touch) camx=laneX(p, parts, Z, vw);
  // 英雄脚底屏幕范围：脚不上桌面武学格、不压进手机触控区
  const yMin=160, yMax=touch?416:480;
  camy=U.clamp(camy, p.y-yMax/Z, p.y-yMin/Z);
  // 首领在场时，保证「头顶 + 条高 + 8」仍在画面上沿之内
  if(ba) camy=Math.min(camy, ba.y-GD.SPR_H(ba)-Tband/Z);
  return {x:camx,y:camy};
};
function laneX(p, parts, Z, vw){
  // 与 TOUCH_L/R 同一条开阔列；装不下则对包围盒居中。触控键比小地图更靠左，不能只按 850 避让。
  const L=TOUCH_L, R=TOUCH_R, midX=(L+R)/2;
  const xs=parts.map(a=>a.x), minX=Math.min(...xs), maxX=Math.max(...xs);
  let camx=(minX+maxX)/2-midX/Z;
  const lo=maxX-R/Z, hi=minX-L/Z;
  if(lo<=hi) camx=U.clamp(camx, lo, hi);
  return camx;
}
// 20261204f：镜头 = 临界阻尼弹簧（SmoothDamp，与帧率无关）跟随「锚点 + 速度前瞻」；战斗取景与跟随按 fightBlend 平滑混合；
// 目标点先按地图边界夹好再追，所以到边缘是缓停而不是撞停；小死区只吃掉原地小抖动。
function smoothDamp(cur,tgt,vel,st,maxV,dt){ st=Math.max(1e-4,st); const om=2/st, x=om*dt, ex=1/(1+x+0.48*x*x+0.235*x*x*x);
  let ch=cur-tgt; const mc=maxV*st; ch=U.clamp(ch,-mc,mc); const t2=cur-ch; const tmp=(vel+om*ch)*dt; let nv=(vel-om*tmp)*ex; let out=t2+(ch+tmp)*ex;
  if((tgt-cur>0)===(out>tgt)){ out=tgt; nv=(out-tgt)/dt; } return [out,nv]; }
G.camBounds = function(){ const vw=G.vw(), vh=G.vh();
  if(GD.PJ&&GD.PJ.on){ const P=GD.PJ, Z=G.zoom||GD.ZOOM, M=G.map, pd=(GD.CAM.padTiles||0)*32, pt=(GD.CAM.padTopTiles!=null?GD.CAM.padTopTiles:GD.CAM.padTiles||0)*32, foot=GD.CAM.footY;
    const topD=foot*GD.H/(P.k*Z*(1-P.p*foot)), botD=(1-foot)*GD.H/(P.k*Z*(1+P.p*(1-foot))), half=GD.W/2/(Z*(1-P.p*foot)); // 横向按屏幕最上一行（透视后最宽）的半宽算，四角也不露出补边之外的黑
    let x0=half-pd, x1=M.pw-half+pd, y0=topD-pt, y1=M.ph-botD+pd; if(x0>x1) x0=x1=M.pw/2; if(y0>y1) y0=y1=M.ph/2;
    return {minx:x0-vw/2, maxx:x1-vw/2, miny:y0-vh*foot, maxy:y1-vh*foot}; }
  let minx=0, maxx=Math.max(0,G.map.pw-vw), miny=0, maxy=Math.max(0,G.map.ph-vh);
  if(GD.UI&&GD.UI.isTouch){ const Z=G.zoom||GD.ZOOM; minx=0; maxx=Math.max(0, G.map.pw-vw); miny=-TOUCH_YMAX/Z; maxy=Math.max(miny, G.map.ph-TOUCH_YMIN/Z); }
  return {minx,maxx,miny,maxy}; };
G.camTarget = function(dt){
  const p=G.p, fight=G.inFightCam();
  // 速度前瞻：用主角实际位移估速度（瞬移/换图时清零），再低通，方向突变时不甩头
  const lp=G._camLP; let vx=0, vy=0;
  if(lp&&dt>0){ vx=(p.x-lp.x)/dt; vy=(p.y-lp.y)/dt; if(Math.hypot(vx,vy)>900){ vx=0; vy=0; } }
  G._camLP={x:p.x,y:p.y};
  const C=GD.CAM, LK=fight?C.lookFight:C.look, kx=U.clamp(vx*LK,-C.lookMaxX,C.lookMaxX), ky=U.clamp(vy*LK,-C.lookMaxY,C.lookMaxY);
  const L=G._camLook||(G._camLook={x:0,y:0}), up=C.lookUp, rel=C.lookRel; // 前瞻：起步慢慢放出去，停步/折返快速收回（否则镜头追上前瞻点后会冲过头再退回）
  const ax_=1-Math.exp(-dt/((Math.abs(kx)<Math.abs(L.x)||kx*L.x<0)?rel:up)), ay_=1-Math.exp(-dt/((Math.abs(ky)<Math.abs(L.y)||ky*L.y<0)?rel:up)); L.x+=(kx-L.x)*ax_; L.y+=(ky-L.y)*ay_;
  G.fightBlend=U.clamp((G.fightBlend||0)+(fight?dt/C.blendIn:-dt/C.blendOut),0,1);
  const fb=G.fightBlend*G.fightBlend*(3-2*G.fightBlend);
  const f=G.camFollow(p.x+L.x,p.y+L.y);
  let tx=f.x, ty=f.y;
  if(fb>0){ const c=G.camFocus(true); tx+= (c.x+L.x-tx)*fb; ty+=(c.y-ty)*fb; }
  const B=G.camBounds(); return {x:U.clamp(tx,B.minx,B.maxx), y:U.clamp(ty,B.miny,B.maxy)};
};
G.stepCam=function(dt){
  if(!(dt>0)) return;
  const t=G.camTarget(dt), V=G._camV||(G._camV={x:0,y:0}), fight=G.fightBlend>0.5;
  const B0=G.camBounds(); let dx=t.x-G.cam.x, dy=t.y-G.cam.y; const dzx=(t.x<=B0.minx||t.x>=B0.maxx)?0:GD.CAM.deadzone, dzy=(t.y<=B0.miny||t.y>=B0.maxy)?0:GD.CAM.deadzone; // 小死区（世界像素）：只吃掉站定时的细碎抖动；贴地图边时不留死区
  const sx=Math.abs(dx)<=dzx?G.cam.x:t.x-Math.sign(dx)*dzx, sy=Math.abs(dy)<=dzy?G.cam.y:t.y-Math.sign(dy)*dzy;
  const C=GD.CAM, st=fight?C.smoothFight:C.smooth;
  let r=smoothDamp(G.cam.x,sx,V.x,st[0],C.maxV,dt); G.cam.x=r[0]; V.x=r[1];
  r=smoothDamp(G.cam.y,sy,V.y,st[1],C.maxV,dt); G.cam.y=r[0]; V.y=r[1];
  const B=G.camBounds(); const cx=U.clamp(G.cam.x,B.minx,B.maxx), cy=U.clamp(G.cam.y,B.miny,B.maxy); if(cx!==G.cam.x) V.x=0; if(cy!==G.cam.y) V.y=0; G.cam.x=cx; G.cam.y=cy;
};
// 20261204f：镜头按设备像素取整。跟随主角时以主角的设备像素位置为基准，主角屏幕偏移带滞回（超出 0.85 设备像素才换格）：
// 镜头和主角速度接近时，偏移在 x.5 附近来回跨，单纯四舍五入会让主角相对地面 1 像素来回闪。
G.camPix = function(q){
  let cx=Math.round(G.cam.x*q)/q, cy=Math.round(G.cam.y*q)/q;
  if(G.p&&G.mode!=='scene'&&!G.camHold){ const px=Math.round(G.p.x*q)/q, py=Math.round(G.p.y*q)/q;
    const ox=(px-G.cam.x)*q, oy=(py-G.cam.y)*q, H=G._camPixH||(G._camPixH={x:Math.round(ox),y:Math.round(oy),q});
    if(H.q!==q){ H.x=Math.round(ox); H.y=Math.round(oy); H.q=q; }
    const hz=GD.CAM.pixHys; if(Math.abs(ox-H.x)>hz) H.x=Math.round(ox); if(Math.abs(oy-H.y)>hz) H.y=Math.round(oy);
    cx=px-H.x/q; cy=py-H.y/q;
    const B=G.camBounds(); cx=U.clamp(cx,Math.ceil(B.minx*q)/q,Math.floor(B.maxx*q)/q); cy=U.clamp(cy,Math.ceil(B.miny*q)/q,Math.floor(B.maxy*q)/q); } // 滞回不越出地图边界（不露黑边）
  return {x:cx,y:cy}; };
G.clampCam = function(){ const B=G.camBounds(); G.cam.x=U.clamp(G.cam.x,B.minx,B.maxx); G.cam.y=U.clamp(G.cam.y,B.miny,B.maxy); };
G.snapCam = function(){ const t=G.camFocus(); G.cam.x=t.x; G.cam.y=t.y; G.clampCam(); G._camV={x:0,y:0}; G._camLook={x:0,y:0}; G._camPixH=null; G._camLP=G.p?{x:G.p.x,y:G.p.y}:null; G.fightBlend=G.inFightCam&&G.inFightCam()?1:0; };
GD.T=T;
})();
