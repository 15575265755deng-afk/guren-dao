// 《故人刀》界面（DOM）。样式在 css/skin.css，可由 UI 负责人整体替换。
(function(){
const GD = window.GD, U = GD.U, G = GD.G, I = GD.input, A = GD.audio;
const $ = (sel,root)=>(root||document).querySelector(sel);
const h = (tag,cls,html)=>{ const e=document.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; return e; };
const UI = GD.UI = {};
let root, hud, overlay, dlg, toasts, promptEl, bannerEl, tipEl, fadeEl, mini, miniCtx;
const IS_TOUCH = ('ontouchstart' in window) || /[?&]touch=1/.test(location.search);
UI.isTouch=IS_TOUCH;

UI.init = function(){
  root=$('#ui');
  root.innerHTML = `
  <div id="hud" class="hidden">
    <div class="hud-tl panel-hud">
      <div class="hud-face">${GD.portraitHTML('player')}</div>
      <div class="hud-bars">
        <div class="hud-name"><b>沈砚</b> <span id="h-lv">等级 1</span></div>
        <div class="bar hp"><i id="h-hp"></i><span id="h-hpt"></span></div>
        <div class="bar mp"><i id="h-mp"></i><span id="h-mpt"></span></div>
        <div class="bar st"><i id="h-st"></i></div>
        <div class="bar xp"><i id="h-xp"></i></div>
      </div>
    </div>
    <div class="hud-tr">
      <div class="mini-wrap panel-hud"><canvas id="mini" width="180" height="110"></canvas><div id="h-map" class="mini-name"></div></div>
      <div id="h-quest" class="quest-track panel-hud"></div>
      <div class="hud-btns"><button class="hbtn" data-open="bag" title="行囊（B）">囊</button><button class="hbtn" data-open="quest" title="任务（Q）">务</button><button class="hbtn" data-open="pause" title="暂停（Esc）">停</button></div>
    </div>
    <div class="hud-bottom">
      <div class="slot" id="s-huifeng"></div><div class="slot" id="s-pojun"></div><div class="slot" id="s-zhenyue"></div>
      <div class="slot pot" id="s-hp"></div><div class="slot pot" id="s-mp"></div>
    </div>
    <div id="h-gold" class="hud-gold"></div>
    <div id="bossbar" class="hidden"><div class="boss-name"></div><div class="bar boss"><i></i></div></div>
    <div id="prompt" class="hidden"></div>
  </div>
  <div id="toasts"></div><div id="banner"></div><div id="tip" class="hidden"></div>
  <div id="dlg" class="hidden"><div class="dlg-por"></div><div class="dlg-body"><div class="dlg-name"></div><div class="dlg-text"></div><div class="dlg-choices"></div><div class="dlg-next">▼</div></div></div>
  <div id="overlay" class="hidden"></div>
  <div id="fade"></div>`;
  hud=$('#hud'); overlay=$('#overlay'); dlg=$('#dlg'); toasts=$('#toasts'); promptEl=$('#prompt'); bannerEl=$('#banner'); tipEl=$('#tip'); fadeEl=$('#fade');
  /* 保证 HUD（含底部武学格）盖在画布角色之上，避免南院 NPC 头钻进热键栏 */
  if(hud){ hud.style.position='absolute'; hud.style.inset='0'; hud.style.zIndex='5'; hud.style.pointerEvents='none'; hud.querySelectorAll('button,.slot,#prompt,.hbtn').forEach(el=>{ el.style.pointerEvents='auto'; }); }
  mini=$('#mini'); miniCtx=mini.getContext('2d');
  hud.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',e=>{ e.stopPropagation(); if(G.mode!=='play') return; const k=b.dataset.open; if(k==='pause') UI.pause(); else UI.menu(k); }));
  dlg.addEventListener('click',()=>{ if(G.mode==='dialog') UI.advance(); });
  promptEl.addEventListener('click',()=>{ I.press('interact'); setTimeout(()=>I.release('interact'),50); });
  tipEl.addEventListener('click',()=>UI.hideTip());
  if(toasts){ toasts.style.top='58px'; toasts.style.maxHeight='240px'; toasts.style.overflow='visible'; toasts.style.width='400px'; toasts.style.gap='6px'; toasts.style.alignItems='center'; toasts.style.zIndex='8'; }
  if(IS_TOUCH) UI.initTouch();
  document.body.classList.toggle('touch',IS_TOUCH);
};
UI.showHUD = on=>hud.classList.toggle('hidden',!on);
function dlgOpen(){ return dlg && !dlg.classList.contains('hidden'); }
UI._toastQ=UI._toastQ||[];
function ovOpen(){ return overlay && !overlay.classList.contains('hidden'); }
// 对白、剧本演出、菜单/暂停打开时不弹 toast，先排队；回到游玩再一起弹
function toastHold(){ return dlgOpen() || ovOpen() || (G.script&&G.mode!=='play') || G.mode==='dialog' || G.mode==='scene' || G.mode==='tip' || G.mode==='pause' || G.mode==='menu'; }
UI.flushToasts=function(){ if(toastHold()||performance.now()<(UI._bannerUntil||0)||!UI._toastQ.length) return; if([...toasts.children].filter(c=>!c.classList.contains('out')).length>=2) return; const it=UI._toastQ.shift(); UI.toast(it[0],it[1]); };
UI.toast = function(msg,kind){
  const now=performance.now(); UI._toastLast=UI._toastLast||{};
  // 去重：同一句还在屏上（或 2.5 秒内刚弹过），不再叠一条
  if(!toastHold()&&((UI._toastLast[msg]&&now-UI._toastLast[msg]<2500) || [...toasts.children].some(c=>c.textContent===msg&&!c.classList.contains('out')))) return;
  // 20261204s（品质 r 抽查 §6）：屏上最多 2 条 toast；地图名横幅（2.6 秒）显示期间不弹；对白/菜单打开时也先排队。排队的由 UI.frame 每帧 flushToasts 补上，队列最多留 4 条（丢最旧的）
  if(toastHold()||now<(UI._bannerUntil||0)||[...toasts.children].filter(c=>!c.classList.contains('out')).length>=2){ if(!UI._toastQ.some(([m])=>m===msg)){ UI._toastQ.push([msg,kind]); while(UI._toastQ.length>4) UI._toastQ.shift(); } return; }
  UI._toastLast[msg]=now;
  const t=h('div','toast '+(kind||''),U.esc(msg));
  t.style.maxWidth='380px'; t.style.whiteSpace='normal'; t.style.overflow='hidden'; t.style.wordBreak='break-word'; t.style.lineHeight='1.4';
  t.style.margin='0 auto 6px'; t.style.display='block'; t.style.position='relative'; t.style.transform='none';
  t.style.background='rgba(16,12,14,0.92)'; t.style.border='1px solid rgba(232,214,170,0.7)'; t.style.boxShadow='0 2px 8px rgba(0,0,0,0.55)';
  t.style.color=(kind==='gold')?'#f0d78a':(kind==='quest'||kind==='bark')?'#e8f0f6':'#f4ead8';
  t.style.padding='7px 14px'; t.style.textAlign='center'; t.style.pointerEvents='none';
  toasts.appendChild(t); const dwell=kind==='bark'?Math.max(5200,1800+msg.length*110):(kind==='gold'||kind==='quest'?3600:2200); /* 20261209：bark=剧情台词 toast，停留按字数算（每字 0.11 秒，至少 5.2 秒） */ setTimeout(()=>t.classList.add('out'),dwell); setTimeout(()=>t.remove(),dwell+600); while(toasts.children.length>5) toasts.firstChild.remove(); };
UI.banner = function(name){
  $('#h-map').textContent=name;
  const now=performance.now();
  if(UI._bannerName===name && now-(UI._bannerAt||0)<8000) return; // 同一地图横幅不要短时间重复弹
  UI._bannerName=name; UI._bannerAt=now; UI._bannerUntil=now+2700;
  bannerEl.innerHTML='<span>'+U.esc(name)+'</span>'; bannerEl.style.top='56px'; if(nbEl&&!nbEl.classList.contains('hidden')) UI.nbShiftBelow(true); /* 对白条显示中：横幅仍让到对白条下方 */ bannerEl.classList.remove('show'); void bannerEl.offsetWidth; bannerEl.classList.add('show'); };
// 20261209：提示框规则
//  1) 读 G.settings.hints：设置里把「新手提示」关掉后，UI.tip 一律不弹（强制显示用 o.force）。
//  2) 最短停留：文字超过 12 个字的提示，至少停 3.5 秒（o.minMs 可覆盖）。停留期内点击、出招都收不掉。
//  3) 带 o.until 的战斗提示：只在玩家做了被教的动作后才收起（由 hints.js 判断并调用 hideTip(true)），
//     不做则最多停 o.capMs（默认 15 秒）后收起；不带 until 的普通提示最多停 9 秒，出招/闪避 1.5 秒后收（但不早于最短停留）。
//  4) 触屏：提示框放在「摇杆」和「攻/闪/架」按钮之间的空档里，宽度随空档收窄，不盖任何按钮。
UI.hideTip = function(force){
  if(!tipEl||tipEl.classList.contains('hidden')) return;
  if(!force&&performance.now()-(UI._tipAt||0)<(UI._tipMin||0)) return;
  tipEl.classList.add('hidden'); clearTimeout(UI._tipT); UI._tipUntil=false;
  const cb=UI._tipWait; UI._tipWait=null;
  if(cb) setTimeout(cb,0);
};
UI.tipVisible = ()=> !!tipEl && !tipEl.classList.contains('hidden');
UI.placeTip = function(){
  if(!IS_TOUCH){ tipEl.style.left='50%'; tipEl.style.width=''; tipEl.style.maxWidth=''; tipEl.style.bottom='88px'; tipEl.style.fontSize=''; return; }
  const st=$('#stage'), sr=st.getBoundingClientRect(), sc=sr.width/960||1;
  let joyR=190, btnL=600;
  const jb=$('#joybase'); if(jb){ const r=jb.getBoundingClientRect(); joyR=Math.max(joyR,(r.right-sr.left)/sc+8); }
  let ml=1e9; document.querySelectorAll('#tbtns .tb').forEach(b=>{ if(getComputedStyle(b).display==='none') return; const r=b.getBoundingClientRect(); if(r.width) ml=Math.min(ml,(r.left-sr.left)/sc); });
  if(ml<1e9) btnL=ml-8;
  const w=Math.max(220,Math.min(380,btnL-joyR)); const cx=(joyR+btnL)/2;
  tipEl.style.width=w+'px'; tipEl.style.maxWidth=w+'px'; tipEl.style.left=cx+'px'; tipEl.style.bottom='8px'; tipEl.style.fontSize='14px';
};
UI.tip = function(t,o){
  o=o||{};
  if(!o.force && G.settings && G.settings.hints===false) return;
  if(dlgOpen()&&!o.wait){ UI._pendingTip=t; UI._pendingTipO=o; return; } // defer while dialog is open (non-blocking tips)
  const foot=o.wait?'点击或按确认关闭':(o.until?'照做一次，提示就会收起':'点击或继续游戏关闭');
  tipEl.innerHTML='<b>提示</b>'+U.esc(t)+'<em>'+foot+'</em>'; tipEl.style.top='auto'; tipEl.style.bottom=(GD.UI.isTouch?'86px':'88px'); tipEl.style.transform='translateX(-50%)'; tipEl.classList.remove('hidden'); tipEl.style.pointerEvents=o.until?'none':''; // 20261209 复审 2 低优先：战斗类提示不吞触摸（手机摇杆区右缘）
  clearTimeout(UI._tipT); UI._tipWait=o.wait?(o.onClose||null):null; UI._tipAt=performance.now();
  UI._tipMin=o.wait?0:(o.minMs!=null?o.minMs:(t.length>12?3500:0)); UI._tipUntil=!!o.until;
  UI.placeTip();
  if(!o.wait) UI._tipT=setTimeout(()=>UI.hideTip(true),o.capMs||(o.until?15000:9000));
};

// ---------- 开场演出「故人之死」（20261209）----------
// UI.cine({shots:[{bg,text,dur,fx:[…],sfx}],fadeOut},{onDone})：全屏叠层，canvas 现场合成（已有 jpg + 暗角/雨线/水光），字幕为 DOM（Guren Serif）。
// 0.4 秒后任意键/点击跳过（跳过后 0.3 秒淡出），读档/重来不播（由 G._openSeen 控制）。画面不改任何素材文件。
UI.cine = function(cfg,o){
  o=o||{}; const shots=cfg.shots, fo=cfg.fadeOut==null?0.6:cfg.fadeOut; const stage=$('#stage');
  const box=h('div'); box.id='cine'; box.style.cssText='position:absolute;left:0;top:0;width:960px;height:540px;z-index:60;background:#000;cursor:pointer;touch-action:none;';
  const cv=h('canvas'); cv.width=960; cv.height=540; cv.style.cssText='position:absolute;left:0;top:0;width:960px;height:540px;display:block;';
  const cap=h('div'); cap.style.cssText='position:absolute;left:0;width:960px;text-align:center;font:700 30px/1.3 "Guren Serif",serif;letter-spacing:.16em;opacity:0;pointer-events:none;';
  const sk=h('div','','点击或按键跳过'); sk.style.cssText='position:absolute;right:20px;top:14px;font:13px "Guren Sans",sans-serif;color:#d8cdb4;opacity:0;letter-spacing:.1em;pointer-events:none;text-shadow:0 1px 3px #000;';
  box.append(cv,cap,sk); stage.appendChild(box);
  const ctx=cv.getContext('2d'); const IM=k=>GD.IMG['ui_'+k];
  const durs=shots.map(x=>x.dur); const total=durs.reduce((a,b)=>a+b,0);
  const drops=Array.from({length:150},()=>({x:Math.random()*1040,y:Math.random()*560,v:680+Math.random()*520,l:12+Math.random()*16}));
  const bgmV=A.bgmVol; if(A.setBgmVol&&bgmV>0) A.setBgmVol(bgmV*0.12);
  let t0=performance.now(), last=t0, skipAt=null, over=false, curShot=-1, restored=false;
  const restoreBgm=()=>{ if(restored) return; restored=true; if(A.setBgmVol&&bgmV>0) A.setBgmVol(bgmV); };
  const cover=(im,z,fx,fy)=>{ const s=Math.max(960/im.naturalWidth,540/im.naturalHeight)*z, w=im.naturalWidth*s, hh=im.naturalHeight*s; ctx.drawImage(im,-(w-960)*fx,-(hh-540)*fy,w,hh); };
  const vignette=(a)=>{ const g=ctx.createRadialGradient(480,270,230,480,270,640); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,'+a+')'); ctx.fillStyle=g; ctx.fillRect(0,0,960,540); };
  function paper(lt){ // 信纸：暗桌面 + 烛光 + 一张微斜的纸（tex_paper.jpg 裁一块，边缘压暗）
    ctx.fillStyle='#0b0809'; ctx.fillRect(0,0,960,540);
    let g=ctx.createRadialGradient(480,270,20,480,270,560); g.addColorStop(0,'rgba(150,88,36,.42)'); g.addColorStop(1,'rgba(0,0,0,0)'); ctx.fillStyle=g; ctx.fillRect(0,0,960,540);
    const im=IM('tex_paper'); ctx.save(); ctx.translate(480,262); ctx.rotate(-0.014+lt*0.002); ctx.shadowColor='rgba(0,0,0,.8)'; ctx.shadowBlur=36; ctx.shadowOffsetY=10;
    ctx.fillStyle='#d9c9a2'; ctx.fillRect(-330,-92,660,184); ctx.shadowColor='transparent';
    if(im) ctx.drawImage(im,140,330,660,184,-330,-92,660,184);
    g=ctx.createRadialGradient(0,0,90,0,0,380); g.addColorStop(0,'rgba(60,30,8,0)'); g.addColorStop(1,'rgba(60,30,8,.42)'); ctx.fillStyle=g; ctx.fillRect(-330,-92,660,184);
    ctx.restore(); vignette(0.55); }
  function rain(dt){ ctx.strokeStyle='rgba(190,205,232,0.30)'; ctx.lineWidth=1; ctx.beginPath(); for(const d of drops){ d.y+=d.v*dt; d.x-=d.v*dt*0.18; if(d.y>560){ d.y=-20; d.x=Math.random()*1060; } ctx.moveTo(d.x,d.y); ctx.lineTo(d.x+d.l*0.18,d.y-d.l); } ctx.stroke(); }
  function water(t){ // 左半边的雾面压成一片夜河：蓝黑压暗 + 横向反光 + 月亮倒影
    let g=ctx.createLinearGradient(0,252,0,352); g.addColorStop(0,'rgba(6,14,32,0)'); g.addColorStop(0.3,'rgba(6,14,32,.34)'); g.addColorStop(0.8,'rgba(6,14,32,.34)'); g.addColorStop(1,'rgba(6,14,32,0)');
    ctx.save(); ctx.beginPath(); ctx.rect(0,252,700,100); ctx.clip(); ctx.fillStyle=g; ctx.fillRect(0,252,700,100);
    for(let i=0;i<56;i++){ const y=266+((i*53)%72), x=(((i*131)%640)+t*(7+(i%5)*4))%720-50, w=28+((i*37)%80), a=0.05+0.14*(0.5+0.5*Math.sin(t*1.7+i*1.3)); ctx.fillStyle='rgba(176,196,230,'+a+')'; ctx.fillRect(x,y,w,1.6); }
    for(let j=0;j<10;j++){ const y=288+j*5.5, w=44-3*j+4*Math.sin(t*2+j), a=0.22-0.012*j; ctx.fillStyle='rgba(238,238,214,'+a+')'; ctx.fillRect(548-w/2+3*Math.sin(t*1.3+j),y,w,1.8); }
    ctx.restore(); }
  function bladeOut(lt){ const k=Math.min(1,lt/0.9); if(k<=0) return; ctx.save(); ctx.translate(300,458); ctx.scale(1,0.36);
    const g=ctx.createRadialGradient(0,0,70,0,0,340); g.addColorStop(0,'rgba(3,5,11,'+(0.98*k)+')'); g.addColorStop(0.6,'rgba(3,5,11,'+(0.92*k)+')'); g.addColorStop(1,'rgba(3,5,11,0)'); ctx.fillStyle=g; ctx.fillRect(-350,-350,700,700); ctx.restore(); }
  function drawShot(i,lt,dt){ const sh=shots[i], fx=sh.fx||[]; const im=IM(sh.bg);
    if(fx.includes('paper')){ paper(lt); return; }
    ctx.fillStyle='#000'; ctx.fillRect(0,0,960,540);
    if(im){ const z=fx.includes('push')?1+0.08*Math.min(1,(lt+(sh._off||0))/(sh._len||sh.dur)):1; cover(im,z,0.35,0.72); }
    if(fx.includes('water')) water(performance.now()/1000);
    if(fx.includes('blade_out')) bladeOut(lt);
    if(fx.includes('rain')) rain(dt);
    vignette(0.5); }
  shots.forEach((sh,i)=>{ const same=shots.filter(x=>x.bg===sh.bg&&x.fx&&x.fx.includes('push')); if(sh.fx&&sh.fx.includes('push')){ const idx=same.indexOf(sh); let before=0; for(let k=0;k<idx;k++) before+=same[k].dur; sh._off=before; sh._len=same.reduce((a,b)=>a+b.dur,0); } });
  function setCap(i,lt){ const sh=shots[i]; const ink=(sh.fx||[]).includes('paper'); cap.textContent=sh.text;
    if(ink){ cap.style.top='238px'; cap.style.bottom=''; cap.style.color='#2a1a0e'; cap.style.textShadow='0 0 1px rgba(255,240,200,.35)'; cap.style.fontSize='34px'; }
    else { cap.style.top=''; cap.style.bottom='70px'; cap.style.color='#f4ead8'; cap.style.textShadow='0 0 6px #000,0 2px 3px #000,0 0 16px #000'; cap.style.fontSize='34px'; } }
  const finish=()=>{ GD._cineOpaque=0; if(over) return; over=true; restoreBgm(); window.removeEventListener('keydown',onKey,true); box.remove(); if(o.onDone) o.onDone(); };
  const doSkip=()=>{ const t=(performance.now()-t0)/1000; if(t<0.4||skipAt!=null||t>=total) return; skipAt=t; };
  const onKey=e=>{ if(e.repeat) return; doSkip(); };
  window.addEventListener('keydown',onKey,true); box.addEventListener('pointerdown',e=>{ e.preventDefault(); doSkip(); });
  function frame(now){ if(over) return; if(!box.isConnected){ finish(); return; } const dt=Math.min(0.05,(now-last)/1000); last=now; const t=(now-t0)/1000;
    let ti=t, fa=1;
    if(skipAt!=null){ fa=1-(t-skipAt)/0.3; ti=Math.min(t,total); if(fa<=0){ finish(); return; } }
    else if(t>=total){ fa=1-(t-total)/fo; if(fa<=0){ finish(); return; } }
    let i=0, acc=0; const tt=Math.min(ti,total-0.001); while(i<shots.length-1&&tt>=acc+durs[i]){ acc+=durs[i]; i++; } const lt=tt-acc;
    if(skipAt!=null) i=shots.length-1;
    if(i!==curShot){ curShot=i; setCap(i,lt); if(shots[i].sfx&&!skipAt){ try{ A.play(shots[i].sfx); }catch(e){} } }
    drawShot(i,lt,dt);
    if(lt<0.25&&i>0&&!skipAt&&shots[i-1].bg!==shots[i].bg){ ctx.globalAlpha=1-lt/0.25; ctx.fillStyle='#000'; ctx.fillRect(0,0,960,540); ctx.globalAlpha=1; } // 镜头之间 0.25 秒闪黑过渡
    if(i===0&&lt<0.5){ ctx.globalAlpha=1-lt/0.5; ctx.fillStyle='#000'; ctx.fillRect(0,0,960,540); ctx.globalAlpha=1; }
    cap.style.opacity=String(Math.min(1,lt/0.3)*(t>=total||skipAt!=null?Math.max(0,fa):1));
    sk.style.opacity=String(t>0.8&&skipAt==null&&t<total?0.75:0);
    box.style.opacity=String(Math.max(0,fa));
    GD._cineOpaque=(fa>=1&&!skipAt&&t<total)?Math.max(0.001,t):0; // 20261204r：游戏层被完全盖住（值=演出已播秒数，main.js 据此跳过游戏层渲染）
    if(t>=total-fo+0.0&&!skipAt) restoreBgm();
    requestAnimationFrame(frame); }
  requestAnimationFrame(frame);
};
UI.prompt = function(label){ if(label===UI._pl) return; UI._pl=label; if(!label){ promptEl.classList.add('hidden'); document.body.classList.remove('can-act'); return; } promptEl.innerHTML=(IS_TOUCH?'':'<kbd>E</kbd> ')+U.esc(label); promptEl.classList.remove('hidden'); document.body.classList.add('can-act'); };
UI.fade = function(cb){ fadeEl.classList.add('on'); setTimeout(()=>{ cb(); G.mode= G.mode==='fade'?'play':G.mode; setTimeout(()=>fadeEl.classList.remove('on'),60); },320); };

// ---------- 对话 ----------
let typing=null, choiceCb=null, choiceIdx=0;
UI.say = function(who,text){
  let id=who, name; if(who.includes('|')){ [id,name]=who.split('|'); }
  const narr = id==='n';
  const P=GD.PORTRAITS[id]; name = narr?'':(name||(P?P.name:id));
  dlg.classList.remove('hidden'); dlg.classList.toggle('narr',narr); dlg.classList.toggle('me',id==='player');
  $('.dlg-por',dlg).innerHTML = narr?'':GD.portraitHTML(id);
  $('.dlg-name',dlg).textContent=name; $('.dlg-choices',dlg).innerHTML=''; choiceCb=null;
  UI._lineAt=performance.now(); const el=$('.dlg-text',dlg); el.textContent=''; typing={text,i:0,el}; $('.dlg-next',dlg).style.visibility='hidden';
};
UI.choices = function(opts,cb){
  UI._lineAt=performance.now(); dlg.classList.remove('hidden'); choiceCb=cb; choiceIdx=0; const box=$('.dlg-choices',dlg); box.innerHTML='';
  box.style.bottom='calc(100% + 8px)'; box.style.right='0'; // 选项条浮在对白框上方右侧，不压最后一句
  if(typing){ typing.el.textContent=typing.text; typing=null; }
  opts.forEach((o,k)=>{ const b=h('button','choice'+(k===0?' on':''),(k+1)+'. '+U.esc(o)); b.addEventListener('click',e=>{ e.stopPropagation(); UI.pickChoice(k); }); box.appendChild(b); });
  $('.dlg-next',dlg).style.visibility='hidden';
};
UI.pickChoice = function(k){ if(!choiceCb) return; const cb=choiceCb; choiceCb=null; A.play('ui'); $('.dlg-choices',dlg).innerHTML=''; cb(k); };
UI.advance = function(){
  if(choiceCb){ UI.pickChoice(choiceIdx); return; }
  if(typing){ typing.el.textContent=typing.text; typing=null; $('.dlg-next',dlg).style.visibility='visible'; return; }
  A.play('ui'); G.step();
};
UI.hideDialog = ()=>{ dlg.classList.add('hidden'); typing=null; choiceCb=null; if(UI._pendingTip){ const t=UI._pendingTip, po=UI._pendingTipO; UI._pendingTip=null; UI._pendingTipO=null; UI.tip(t,po); } UI.flushToasts&&UI.flushToasts(); };

// ---------- 通用面板 ----------
let navList=[], navIdx=0, onBack=null;
function open(html,cls,back){ overlay.className='ov '+(cls||''); overlay.innerHTML=html; overlay.classList.remove('hidden'); onBack=back||null; if(toasts) toasts.style.visibility='hidden'; bindNav(); }
function bindNav(){ navList=[...overlay.querySelectorAll('.nav')]; navIdx=Math.max(0,navList.findIndex(b=>b.classList.contains('on'))); navList.forEach((b,i)=>b.addEventListener('mouseenter',()=>{navIdx=i;markNav();})); markNav(); }
function markNav(){ navList.forEach((b,i)=>b.classList.toggle('focus',i===navIdx&&!IS_TOUCH)); }
UI.closeAll = function(){ overlay.classList.add('hidden'); overlay.innerHTML=''; navList=[]; onBack=null; if(toasts) toasts.style.visibility=''; setTimeout(()=>UI.flushToasts&&UI.flushToasts(),0); };
function closeToPlay(){ UI.closeAll(); if(G.mode==='menu'||G.mode==='pause') G.mode='play'; }
UI.frame = function(dt){
  if(typing){ typing.i+=dt*45; const n=Math.floor(typing.i); typing.el.textContent=typing.text.slice(0,n); if(n>=typing.text.length){ typing=null; $('.dlg-next',dlg).style.visibility='visible'; } }
  if(choiceCb){ const n=$('.dlg-choices',dlg).children.length; if(I.hit('up')){choiceIdx=(choiceIdx+n-1)%n;} if(I.hit('down')){choiceIdx=(choiceIdx+1)%n;} [...$('.dlg-choices',dlg).children].forEach((b,i)=>b.classList.toggle('on',i===choiceIdx)); for(let k=1;k<=n;k++) if(I.hit('sk'+k)) UI.pickChoice(k-1); }
  if(!overlay.classList.contains('hidden')){
    if(navList.length){ if(I.hit('down')||I.hit('right')){navIdx=(navIdx+1)%navList.length;markNav();} if(I.hit('up')||I.hit('left')){navIdx=(navIdx+navList.length-1)%navList.length;markNav();} if(I.hit('interact')){ const b=navList[navIdx]; if(b) b.click(); } }
    if(I.hit('pause')||(G.mode==='menu'&&(I.hit('menu')||I.hit('quest')))){ if(onBack) onBack(); }
  }
  if(G.mode==='play'&&!tipEl.classList.contains('hidden')&&!UI._tipWait&&!UI._tipUntil&&performance.now()-UI._tipAt>Math.max(1500,UI._tipMin||0)&&(I.peek('attack')||I.peek('dodge'))) UI.hideTip(true);
  if(UI._toastQ&&UI._toastQ.length&&G.mode==='play'&&!G.script) UI.flushToasts();
  if(G.mode==='play'||G.mode==='dialog'||G.mode==='scene') UI.updateHUD();
  if(IS_TOUCH) UI.touchDim();
};
// 手机虚拟键位：有角色（主角/敌人/NPC）站在键位下时，该键淡到 0.28，不挡人；离开后恢复（只改内联 opacity，键位尺寸位置仍由 css 决定）
UI.TOUCH_DIM={on:true,a:0.28,every:90};
UI.touchDim = function(force){
  const D=UI.TOUCH_DIM, now=performance.now(); if(!force&&now-(UI._dimAt||0)<D.every) return; UI._dimAt=now;
  const els=[...document.querySelectorAll('#touch .tb, #joybase')]; if(!els.length) return;
  if(!D.on||G.mode!=='play'||!G.map){ for(const el of els) if(el.style.opacity) el.style.opacity=''; return; }
  const st=document.getElementById('stage').getBoundingClientRect(), sc=GD.scale||1, Z=G.zoom||GD.ZOOM;
  const boxes=[]; const add=(a,x,y)=>{ const h=(GD.SPR_H?GD.SPR_H(a):48)+6, sx=(x-G.cam.x)*Z, sy=(y-G.cam.y)*Z; boxes.push([sx-16*Z,sy-h*Z,sx+16*Z,sy+4*Z]); };
  if(G.p) add({kind:'player'},G.p.x,G.p.y);
  for(const e of G.enemies||[]) if(!e.dead) add(e,e.x,e.y);
  for(const n of G.npcs||[]) add(n,n.px,n.py);
  for(const el of els){ if(el.offsetParent===null) continue; const r=el.getBoundingClientRect(); const x0=(r.left-st.left)/sc, y0=(r.top-st.top)/sc, x1=(r.right-st.left)/sc, y1=(r.bottom-st.top)/sc;
    const hit=boxes.some(b=>b[0]<x1&&b[2]>x0&&b[1]<y1&&b[3]>y0); const v=hit?String(D.a):''; if(el.style.opacity!==v) el.style.opacity=v; }
};

// ---------- 标题 ----------
UI.title = function(){
  G.mode='title'; UI.showHUD(false); UI.hideDialog(); A.playBgm('title');
  const latest=G.latestSlot();
  const bg = GD.IMG.ui_title_bg ? `style="background-image:url(${GD.assetUrl(GD.MANIFEST.ui.title_bg)})"` : '';
  const logo = GD.IMG.ui_logo ? `<img class="logo-img" src="${GD.assetUrl(GD.MANIFEST.ui.logo)}" alt="故人刀">` : `<h1 class="logo-ph">故人刀</h1>`;
  open(`<div class="title-screen ${GD.IMG.ui_title_bg?'':'ph-bg'}" ${bg}>
    <div class="title-mtn"></div><div class="title-fx"><div class="tr tr1"></div><div class="tr tr2"></div><i class="tl" style="left:455px;top:366px;animation-delay:-0.00s;animation-duration:3.0s"></i><i class="tl s" style="left:527px;top:308px;animation-delay:-0.73s;animation-duration:3.4s"></i><i class="tl s" style="left:518px;top:210px;animation-delay:-1.46s;animation-duration:3.8s"></i><i class="tl" style="left:812px;top:262px;animation-delay:-2.19s;animation-duration:4.2s"></i><i class="tl" style="left:886px;top:358px;animation-delay:-2.92s;animation-duration:3.0s"></i><i class="tl s" style="left:740px;top:232px;animation-delay:-0.25s;animation-duration:3.4s"></i><i class="tl s" style="left:707px;top:245px;animation-delay:-0.98s;animation-duration:3.8s"></i><i class="tl s" style="left:669px;top:208px;animation-delay:-1.71s;animation-duration:4.2s"></i><i class="tl s" style="left:638px;top:202px;animation-delay:-2.44s;animation-duration:3.0s"></i></div>
    <div class="title-box">${logo}<div class="title-sub">一把刀　一个故人　一场十五年前的雪</div>
    <div class="menu-col">
      ${latest?'<button class="btn nav on" data-a="cont">继续</button>':''}
      <button class="btn nav ${latest?'':'on'}" data-a="new">新的江湖</button>
      <button class="btn nav" data-a="load">读取存档</button>
      <button class="btn nav" data-a="set">设置</button>
      <button class="btn nav" data-a="help">操作说明</button>
    </div></div></div>`,'title',null);
  overlay.querySelectorAll('[data-a]').forEach(b=>b.addEventListener('click',()=>{ A.init(); A.play('ui'); const a=b.dataset.a;
    if(a==='new'){ if(latest) return UI.confirm('开始新的江湖？已有存档不会被删除，但自动存档会被覆盖。',()=>{UI.closeAll();G.newGame();},UI.title); UI.closeAll(); G.newGame(); }
    if(a==='cont'){ G.load(latest); }
    if(a==='load') UI.saves('load',UI.title);
    if(a==='set') UI.settings(UI.title);
    if(a==='help') UI.help(UI.title);
  }));
};
UI.confirm = function(msg,yes,no){ open(`<div class="panel small"><p class="confirm-msg">${U.esc(msg)}</p><div class="row"><button class="btn nav on" data-y style="min-width:120px;flex:0 1 140px">确定</button><button class="btn nav" data-n style="min-width:120px;flex:0 1 140px">取消</button></div></div>`,'',no); { const cp=overlay.querySelector('.panel.small'); if(cp) cp.style.overflowX='hidden'; }
  $('[data-y]',overlay).onclick=()=>{A.play('ui');yes();}; $('[data-n]',overlay).onclick=()=>{A.play('ui');no();}; };

// ---------- 存档 ----------
UI.saves = function(mode,back){
  const slots=(mode==='load'?['auto']:[]).concat(['1','2','3']);
  const row=k=>{ const d=G.slotInfo(k); const nm=k==='auto'?'自动存档':'存档 '+k;
    if(!d) return `<button class="slot-row nav" data-k="${k}" ${mode==='load'?'disabled':''}><b>${nm}</b><span class="empty">— 空 —</span></button>`;
    const dt=new Date(d.when); const ds=(dt.getMonth()+1)+'月'+dt.getDate()+'日 '+String(dt.getHours()).padStart(2,'0')+':'+String(dt.getMinutes()).padStart(2,'0');
    return `<button class="slot-row nav" data-k="${k}"><b>${nm}</b><span>${U.esc(d.place)} · 等级 ${d.lv} · 已玩 ${U.fmtTime(d.time||0)}</span><small>${U.esc(d.main||'')}　｜　${ds}</small></button>`; };
  open(`<div class="panel"><h2>${mode==='load'?'读取存档':'保存进度'}</h2><div class="slots">${slots.map(row).join('')}</div><div class="row"><button class="btn nav" data-back>返回</button></div></div>`,'',back);
  overlay.querySelectorAll('.slot-row').forEach(b=>b.addEventListener('click',()=>{ const k=b.dataset.k; A.play('ui');
    if(mode==='load'){ if(!G.slotInfo(k)) return; G.load(k); }
    else { const doit=()=>{ G.save(k); UI.saves('save',back); }; if(G.slotInfo(k)) UI.confirm('覆盖存档 '+k+'？',doit,()=>UI.saves('save',back)); else doit(); } }));
  $('[data-back]',overlay).onclick=()=>{A.play('ui');back();};
};
UI.settings = function(back){
  const S=G.settings;
  open(`<div class="panel"><h2>设置</h2><div class="set-grid">
    <label>音效音量</label><input type="range" min="0" max="1" step="0.1" value="${S.sfx}" data-k="sfx">
    <label>音乐音量</label><input type="range" min="0" max="1" step="0.1" value="${S.bgm}" data-k="bgm">
    <label>伤害数字</label><button class="btn tog nav" data-t="numbers">${S.numbers?'开':'关'}</button>
    <label>屏幕震动</label><button class="btn tog nav" data-t="shake">${S.shake?'开':'关'}</button>
    <label>新手提示</label><button class="btn tog nav" data-t="hints">${S.hints?'开':'关'}</button>
  </div><div class="row"><button class="btn nav" data-back>返回</button></div></div>`,'',back);
  overlay.querySelectorAll('input[type=range]').forEach(r=>{ const fill=()=>r.style.setProperty('--v',(r.value/r.max*100)+'%'); fill(); r.oninput=()=>{ fill(); S[r.dataset.k]=+r.value; G.saveSettings(); A.play('ui'); }; });
  overlay.querySelectorAll('[data-t]').forEach(b=>b.classList.toggle('is-on',!!S[b.dataset.t]));
  overlay.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{ const k=b.dataset.t; S[k]=!S[k]; b.textContent=S[k]?'开':'关'; b.classList.toggle('is-on',!!S[k]); G.saveSettings(); A.play('ui'); });
  $('[data-back]',overlay).onclick=()=>{A.play('ui');back();};
};
UI.help = function(back){
  open(`<div class="panel wide" style="padding-top:14px;padding-bottom:22px;max-height:500px;overflow-x:hidden;overflow-y:auto;box-sizing:border-box;">
    <style>.panel .help td,.panel .help th{padding-top:4px;padding-bottom:4px;line-height:1.3}</style>
    <h2 style="margin-bottom:8px">操作说明</h2>
    <table class="help" style="width:100%;border-collapse:collapse;table-layout:auto;font-size:14px;">
    <tr><th></th><th>键盘</th><th>手机横屏</th></tr>
    <tr><td>移动</td><td style="white-space:nowrap">方向键或 W A S D</td><td style="white-space:nowrap">左下摇杆</td></tr>
    <tr><td>普攻（三段）</td><td style="white-space:nowrap">J 键</td><td style="white-space:nowrap">「攻」</td></tr>
    <tr><td>闪避（无敌）</td><td style="white-space:nowrap">K 键或空格</td><td style="white-space:nowrap">「闪」</td></tr>
    <tr><td>架势（按住；地上红色预警将满时按下，可弹反）</td><td style="white-space:nowrap">L 键或左上档键</td><td style="white-space:nowrap">按住「架」</td></tr>
    <tr><td>武学：回风斩 / 破军突 / 镇岳气</td><td style="white-space:nowrap">U I O 或数字 1 2 3</td><td style="white-space:nowrap">「回」「破」「镇」</td></tr>
    <tr><td>疗伤药 / 回气丹</td><td style="white-space:nowrap">H 键 / G 键，或数字 4 / 5</td><td style="white-space:nowrap">「药」「气」</td></tr>
    <tr><td>交谈、查看、确认</td><td style="white-space:nowrap">E 键或回车</td><td style="white-space:nowrap">点屏幕上的提示</td></tr>
    <tr><td>行囊 / 任务 / 暂停</td><td style="white-space:nowrap">B 键 / Q 键 / 退出键</td><td style="white-space:nowrap">右上角「囊」「务」「停」</td></tr></table>
    <p class="help-p" style="margin:10px 8px 10px;line-height:1.5;position:relative;z-index:1;">敌人出招前，地上会亮出红色预警（弧线或箭头）。将满时按下架势是「弹反」，对手会被震得踉跄；闪避刚好躲过攻击是「闪身」，下一刀必定会心。</p>
    <div class="row" style="position:relative;z-index:2;margin:8px 0 4px;padding-top:4px;text-align:center;"><button class="btn nav on" data-back>返回</button></div></div>`,'',back);
  $('[data-back]',overlay).onclick=()=>{A.play('ui');back();};
};

// ---------- 暂停 ----------
UI.pause = function(){
  G.mode='pause'; A.play('ui');
  open(`<div class="panel small pause"><h2>暂停</h2><div class="menu-col">
    <button class="btn nav on" data-a="back">继续</button><button class="btn nav" data-a="save">保存进度</button><button class="btn nav" data-a="load">读取存档</button>
    <button class="btn nav" data-a="set">设置</button><button class="btn nav" data-a="help">操作说明</button><button class="btn nav" data-a="title">回到标题</button></div>
    <div class="pause-info">${U.esc(G.map.name)} · 已玩 ${U.fmtTime(G.s.time)}</div></div>`,'',closeToPlay);
  overlay.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{ A.play('ui'); const a=b.dataset.a;
    if(a==='back') closeToPlay(); if(a==='save') UI.saves('save',UI.pause); if(a==='load') UI.saves('load',UI.pause); if(a==='set') UI.settings(UI.pause); if(a==='help') UI.help(UI.pause);
    if(a==='title') UI.confirm('回到标题？没保存的进度会丢失（自动存档在每次换地图时保存）。',()=>{UI.closeAll();UI.title();},UI.pause); });
};

// ---------- 行囊 ----------
const TABS=[['bag','背包'],['skill','武学'],['quest','任务'],['letter','遗信']];
let bagSel=null, bagFilter='all';
UI.menu = function(tab){
  G.mode='menu'; A.play('ui');
  const tabs=TABS.map(([k,n])=>`<button class="tab ${k===tab?'on':''}" data-tab="${k}">${n}${k==='skill'&&(G.s.pts||G.s.wpts)?'<i class="dot"></i>':''}</button>`).join('');
  open(`<div class="panel book"><div class="tabs">${tabs}<button class="tab close" data-x>✕</button></div><div class="book-body" id="bookbody"></div></div>`,'',closeToPlay);
  overlay.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>UI.menu(b.dataset.tab)); $('[data-x]',overlay).onclick=closeToPlay;
  ({bag:renderBag,skill:renderSkill,quest:renderQuest,letter:renderLetter})[tab]($('#bookbody'));
  UI._tab=tab; bindNav();
};
function statsHTML(){ const S=G.stats; return `<div class="stats">
  <div><span>气血</span><b>${Math.ceil(G.hp)} / ${S.maxhp}</b></div><div><span>内力</span><b>${Math.floor(G.mp)} / ${S.maxmp}</b></div><div><span>体力</span><b>${S.maxst}</b></div>
  <div><span>攻击</span><b>${S.atk}</b></div><div><span>防御</span><b>${S.def}</b></div><div><span>会心</span><b>${S.crit.toFixed(1)}%</b></div>
  <div><span>身速</span><b>${Math.round(S.spd)}</b></div><div><span>铜钱</span><b>${G.s.gold} 文</b></div></div>`; }
function itemStats(it){ const a=[]; if(it.atk)a.push('攻击 +'+it.atk); if(it.def)a.push('防御 +'+it.def); if(it.hp)a.push('气血 +'+it.hp); if(it.mp)a.push('内力 +'+it.mp); if(it.st)a.push('体力 +'+it.st); if(it.crit)a.push('会心 +'+it.crit+'%'); if(it.spd)a.push('身速 +'+it.spd); if(it.gold)a.push('铜钱掉落 +'+it.gold+'%'); if(it.mpregen)a.push('内力回复 +'+it.mpregen+'/秒'); if(it.heal)a.push('回复气血 '+it.heal); if(it.mpheal)a.push('回复内力 '+it.mpheal); return a.join('　'); }
function renderBag(el){
  const s=G.s; const slots=[['weapon','刀'],['armor','衣'],['charm','护符']];
  const FIL=[['all','全部'],['gear','装备'],['use','药品'],['other','杂物']];
  const ids=Object.keys(s.inv).filter(id=>{ const t=GD.ITEMS[id].type; if(t==='letter') return false; if(bagFilter==='gear') return t==='weapon'||t==='armor'||t==='charm'; if(bagFilter==='use') return t==='use'; if(bagFilter==='other') return t==='mat'||t==='quest'; return true; });
  if(!bagSel||!s.inv[bagSel]) bagSel=ids[0]||null;
  el.innerHTML = `<div class="bag-l"><div class="eq-row">${slots.map(([k,n])=>{ const id=s.eq[k]; return `<div class="eq-slot ${id?'':'empty'}"><div class="eq-ico">${id?GD.iconHTML(id):''}</div><div><small>${n}</small><b>${id?GD.ITEMS[id].name:'（空）'}</b></div></div>`; }).join('')}</div>${statsHTML()}</div>
  <div class="bag-r"><div class="fil">${FIL.map(([k,n])=>`<button class="chip ${k===bagFilter?'on':''}" data-f="${k}">${n}</button>`).join('')}</div>
  <div class="grid">${ids.map(id=>{ const eq=Object.values(s.eq).includes(id); return `<button class="cell nav ${id===bagSel?'on sel':''}" data-id="${id}">${GD.iconHTML(id)}<span class="cnt">${s.inv[id]>1?s.inv[id]:''}</span>${eq?'<span class="eqm">装</span>':''}</button>`; }).join('')||'<p class="empty">空空如也</p>'}</div>
  <div class="detail">${bagSel?detailHTML(bagSel):''}</div></div>`;
  el.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{bagFilter=b.dataset.f;bagSel=null;UI.menu('bag');});
  el.querySelectorAll('.cell').forEach(b=>b.onclick=()=>{ if(bagSel===b.dataset.id){ const a=el.querySelector('[data-act]'); if(a){a.click();return;} } bagSel=b.dataset.id; A.play('ui'); UI.menu('bag'); });
  const act=el.querySelector('[data-act]'); if(act) act.onclick=()=>{ const id=act.dataset.id; if(act.dataset.act==='off'){ s.eq[GD.ITEMS[id].type]=null; G.recalc(); } else G.useItem(id); A.play('ui'); UI.menu('bag'); };
}
function detailHTML(id){ const it=GD.ITEMS[id], s=G.s; const eq=s.eq[it.type]===id; let btn='';
  if(it.type==='use') btn=`<button class="btn small" data-act="use" data-id="${id}">使用</button>`;
  if(it.type==='weapon'||it.type==='armor'||it.type==='charm') btn= eq?(it.type==='weapon'?'<span class="eqd">已装备</span>':`<button class="btn small" data-act="off" data-id="${id}">卸下</button>`):`<button class="btn small" data-act="eq" data-id="${id}">装备</button>`;
  const typeN={weapon:'刀',armor:'衣',charm:'护符',use:'药品',mat:'材料',quest:'要紧物件'}[it.type];
  let cmp=''; if((it.type==='weapon'||it.type==='armor'||it.type==='charm')&&!eq&&s.eq[it.type]){ cmp='<div class="cmp">当前：'+GD.ITEMS[s.eq[it.type]].name+'　'+itemStats(GD.ITEMS[s.eq[it.type]])+'</div>'; }
  return `<div class="d-ico">${GD.iconHTML(id)}</div><div class="d-txt"><b>${it.name}</b> <small>${typeN}</small><p>${U.esc(it.desc||'')}</p><p class="st">${itemStats(it)}</p>${cmp}</div><div class="d-act">${btn}</div>`; }
function renderSkill(el){
  const s=G.s;
  el.innerHTML = `<div class="sk-l"><h3>根骨　<small>可分配：<b>${s.pts}</b> 点</small></h3>${Object.entries(GD.ATTRS).map(([k,a])=>`<div class="attr"><div><b>${a.name}</b> <span class="v">${s.attr[k]}</span><small>${a.desc}</small></div><button class="btn small plus nav" data-at="${k}" ${s.pts?'':'disabled'}>＋</button></div>`).join('')}${statsHTML()}</div>
  <div class="sk-r"><h3>武学　<small>武学点：<b>${s.wpts}</b></small></h3>${Object.entries(GD.SKILLS).map(([k,sk])=>{ const lv=s.skills[k]||0; return `<div class="skill ${lv?'':'locked'}"><div class="sk-ico">${GD.iconHTML(k,true)}</div><div class="sk-t"><b>${sk.name}</b> <small>${lv?'第 '+lv+' 重 / 5':'未习得'}　键位 ${sk.key}　内力 ${sk.mp}　冷却 ${sk.cd} 秒</small><p>${sk.desc}${k==='huifeng'?'（第 3 重起多转半圈）':''}</p><p class="st">${lv?'威力 ×'+sk.mult[lv-1]+(lv<5?' → ×'+sk.mult[lv]:''):'在剧情中习得'}</p></div><button class="btn small plus nav" data-sk="${k}" ${lv&&lv<5&&s.wpts?'':'disabled'}>升</button></div>`; }).join('')}</div>`;
  el.querySelectorAll('[data-at]').forEach(b=>b.onclick=()=>{ if(!s.pts) return; s.pts--; s.attr[b.dataset.at]++; const oh=G.stats.maxhp; G.recalc(); G.hp+=G.stats.maxhp-oh; A.play('ui'); UI.menu('skill'); });
  el.querySelectorAll('[data-sk]').forEach(b=>b.onclick=()=>{ const k=b.dataset.sk; if(!s.wpts||!s.skills[k]||s.skills[k]>=5) return; s.wpts--; s.skills[k]++; A.play('level'); UI.menu('skill'); });
}
function renderQuest(el){
  const s=G.s; const act=Object.keys(s.q).filter(k=>k!=='main'&&s.q[k]&&GD.QUESTS[k]); const done=Object.keys(s.qd).filter(k=>GD.QUESTS[k]);
  el.innerHTML = `<div class="q-main"><h3>主线 · 故人刀</h3><p>${U.esc(G.questText('main'))}</p>${s.track==='main'?'<span class="trk">正在追踪</span>':'<button class="btn small nav" data-tr="main">追踪</button>'}</div>
  <h3>委托</h3>${act.map(k=>`<div class="q-side"><b>${GD.QUESTS[k].name}</b><p>${U.esc(G.questText(k))}</p>${G.questGoal(k)?(s.track===k?'<span class="trk">正在追踪</span>':`<button class="btn small nav" data-tr="${k}">追踪</button>`):''}</div>`).join('')||'<p class="empty">暂无进行中的委托。头上有「！」的人可能有事相求。</p>'}
  ${done.length?'<h3>已完成</h3><p class="done">'+done.map(k=>GD.QUESTS[k].name).join('、')+'</p>':''}`;
  el.querySelectorAll('[data-tr]').forEach(b=>b.onclick=()=>{ s.track=b.dataset.tr; A.play('ui'); UI.menu('quest'); });
}
function renderLetter(el){
  const s=G.s; const ks=['xin1','xin2','xin3','xin4','xin5'];
  el.innerHTML = `<p class="hint">长风留下的信，散落在你走过的路上。已找到 ${GD.letterCount(s)} / 5。</p><div class="letters">${ks.map((k,i)=>s.inv[k]?`<button class="letter nav" data-l="${k}"><b>第${'一二三四五'[i]}封</b></button>`:`<div class="letter missing">未找到</div>`).join('')}</div><div class="letter-text" id="ltext"></div>`;
  el.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{ $('#ltext').textContent=GD.ITEMS[b.dataset.l].text; A.play('ui'); });
}

// ---------- 商店 ----------
UI.shop = function(id,done){
  const sh=GD.SHOPS[id], s=G.s; G.mode='menu';
  const sellable=Object.keys(s.inv).filter(k=>{ const it=GD.ITEMS[k]; return it.price&&!it.nosell&&it.type!=='quest'&&it.type!=='letter'&&!Object.values(s.eq).includes(k); });
  open(`<div class="panel shop"><h2>${sh.name}</h2><div class="gold">身上 ${s.gold} 文</div><div class="shop-cols">
    <div><h3>买</h3>${sh.items.map(k=>{ const it=GD.ITEMS[k]; return `<button class="shop-row nav" data-buy="${k}" ${s.gold<it.price?'disabled':''}>${GD.iconHTML(k)}<span><b>${it.name}</b><small>${itemStats(it)}</small></span><em>${it.price} 文</em></button>`; }).join('')}</div>
    <div><h3>卖</h3>${sellable.map(k=>{ const it=GD.ITEMS[k]; return `<button class="shop-row nav" data-sell="${k}">${GD.iconHTML(k)}<span><b>${it.name} ×${s.inv[k]}</b><small>${itemStats(it)}</small></span><em>${Math.max(1,Math.floor(it.price/2))} 文</em></button>`; }).join('')||'<p class="empty">没有可卖的东西</p>'}</div>
  </div><div class="row"><button class="btn nav" data-back>离开</button></div></div>`,'',()=>{UI.closeAll();done();});
  overlay.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{ const k=b.dataset.buy,it=GD.ITEMS[k]; if(s.gold<it.price){A.play('deny');return;}
    if(GD.POTION_CAP && GD.POTION_CAP[k] && (s.inv[k]||0)>=9){ A.play('deny'); G.toastLow(it.name+'已经带满了'); return; }
    s.gold-=it.price; G.giveItem(k,1); UI.shop(id,done); });
  overlay.querySelectorAll('[data-sell]').forEach(b=>b.onclick=()=>{ const k=b.dataset.sell,it=GD.ITEMS[k];
    const sell=()=>{ s.gold+=Math.max(1,Math.floor(it.price/2)); G.takeItem(k,1); A.play('pickup'); UI.shop(id,done); };
    if(it.type==='weapon'||it.type==='armor'||it.type==='charm') UI.confirm('卖掉「'+it.name+'」？',sell,()=>UI.shop(id,done));
    else sell(); });
  $('[data-back]',overlay).onclick=()=>{ A.play('ui'); UI.closeAll(); done(); };
};

// ---------- 结束 ----------
UI.gameOver = function(){
  UI.showHUD(false);
  const gbg=GD.IMG.ui_gameover_bg?`style="background-image:url(${GD.assetUrl(GD.MANIFEST.ui.gameover_bg)})"`:'';
  open(`<div class="gameover ${GD.IMG.ui_gameover_bg?'':'ph-bg'}" ${gbg}><h1>你倒下了</h1><p>胜败乃兵家常事。</p><div class="menu-col"><button class="btn nav on" data-a="re">从最近的存档再来</button><button class="btn nav" data-a="title">回到标题</button></div></div>`,'dark',null);
  $('[data-a=re]',overlay).onclick=()=>{ const k=G.latestSlot(); if(k){ if(G.load(k)){ G.recalc(); G.hp=G.stats.maxhp; G.mp=G.stats.maxmp; } } else { UI.closeAll(); G.newGame(); } }; // 20261204g：阵亡重来一律满血满气，避免读到对白自动存档的残血
  $('[data-a=title]',overlay).onclick=()=>UI.title();
};
UI.ending = function(id){
  const E=GD.ENDINGS[id], s=G.s; UI.showHUD(false); UI.hideDialog();
  const lines=E.lines.slice(); const lc=GD.letterCount(s); lines.push(lc>=5?E.letters:'长风还留了别的信，散在你走过的路上。你找到了 '+lc+' 封。');
  // 已接美术三过关的 ending_a / ending_b（匾额「青石镇」清楚，石碑旁为中式单刀）。
  const ENDING_ART_OK=true;
  const img=ENDING_ART_OK && GD.IMG['ui_'+E.img]; let k=0;
  open(`<div class="ending ${img?'':'ph-bg'}" ${img?`style="background-image:url(${GD.assetUrl(GD.MANIFEST.ui[E.img])})"`:''}><div class="end-title">结局 · ${E.title}</div><div class="end-lines"></div><div class="end-more">点击继续</div></div>`,'dark',null);
  const box=$('.end-lines',overlay);
  const next=()=>{ if(k<lines.length){ const p=h('p','',U.esc(lines[k++])); box.appendChild(p); requestAnimationFrame(()=>p.classList.add('in')); A.play('ui'); return; }
    const sides=Object.keys(s.qd).filter(q=>q!=='main').length; const total=Object.keys(GD.QUESTS).filter(q=>q!=='main'&&q!=='s_xin').length;
    box.innerHTML=`<div class="end-stats"><h2>${E.title}</h2><div>用时　${U.fmtTime(s.time)}</div><div>等级　${s.lv}</div><div>长风遗信　${lc} / 5</div><div>委托完成　${Math.min(sides,total)} / ${total}</div><div>弹反次数　${s.kills._parry||0}</div><p>${id==='kill'?'另一个结局：让秦守拙活着，当着全镇人的面认罪。':'另一个结局：在旧祠里，一刀了断。'}</p><button class="btn nav on" data-t>回到标题</button></div>`;
    $('.end-more',overlay).remove(); $('[data-t]',overlay).onclick=()=>UI.title(); bindNav(); };
  overlay.onclick=e=>{ if(e.target.closest('[data-t]')) return; if($('.end-more',overlay)) next(); };
  UI._endNext=next; next();
};

// ---------- HUD ----------
const cache={};
function setW(id,v){ v=Math.max(0,Math.min(1,v)); if(cache[id]===v) return; cache[id]=v; document.getElementById(id).style.width=(v*100).toFixed(1)+'%'; }
function setT(id,t){ if(cache[id]===t) return; cache[id]=t; document.getElementById(id).innerHTML=t; }
UI.updateHUD = function(){
  const s=G.s, S=G.stats; if(!s) return;
  setW('h-hp',G.hp/S.maxhp); setT('h-hpt',Math.ceil(G.hp)+' / '+S.maxhp); setW('h-mp',G.mp/S.maxmp); setT('h-mpt',Math.floor(G.mp)+' / '+S.maxmp); setW('h-st',G.st/S.maxst); setW('h-xp',s.xp/GD.xpNeed(s.lv));
  setT('h-lv','等级 '+s.lv+((s.pts||s.wpts)?' <i class="dot"></i>':'')); setT('h-gold',s.gold+' 文');
  const tq=s.track&&s.q[s.track]?s.track:'main'; setT('h-quest','<small>'+(tq==='main'?'主线':'委托 · '+GD.QUESTS[tq].name)+'</small>'+U.esc(G.questText(tq))); const hq=document.getElementById('h-quest'); if(hq){ hq.style.whiteSpace='normal'; hq.style.wordBreak='break-word'; hq.style.overflowWrap='anywhere'; hq.style.lineHeight='1.35'; hq.style.maxWidth='200px'; }
  for(const k in GD.SKILLS){ const lv=s.skills[k]||0, sk=GD.SKILLS[k]; const cd=G.p?G.p.cd[k]:0; const key=sk.key.split(' / ')[IS_TOUCH?1:0];
    setT('s-'+k, lv? `${GD.iconHTML(k,true)}<span class="k">${key}</span>${cd>0?`<span class="cd" style="height:${(cd/sk.cd*100).toFixed(0)}%"></span><span class="cdt">${cd.toFixed(1)}</span>`:''}${G.mp<sk.mp?'<span class="nomp"></span>':''}` : '<span class="lock">未习得</span>'); }
  const hpn=(s.inv.yao_jinchuang||0)+(s.inv.yao_huanhun||0)+(s.inv.jiu||0)+(s.inv.cao||0), mpn=(s.inv.yao_huiqi||0);
  setT('s-hp',`${GD.iconHTML('yao_jinchuang')}<span class="k">H</span><span class="n">${hpn}</span>`); setT('s-mp',`${GD.iconHTML('yao_huiqi')}<span class="k">G</span><span class="n">${mpn}</span>`);
  const b=G.bossActive, bb=document.getElementById('bossbar');
  // 战斗收缩：有 Boss 或有敌人在追 → body.in-fight（右上任务栏隐藏、小地图缩小、三按钮缩成一排）；脱战 2.5 秒后恢复
  const now=performance.now(), fighting=!!(b&&!b.dead)||(G.enemies||[]).some(e=>e.aggro&&!e.dead);
  if(fighting) UI._fightT=now; document.body.classList.toggle('in-fight',now-(UI._fightT||-1e9)<2500);
  if(b&&!b.dead){ bb.classList.remove('hidden'); bb.querySelector('.boss-name').textContent=b.D.name+(b.phase>1?' · 怒':''); bb.querySelector('i').style.width=(Math.max(0,b.hp/b.maxhp)*100)+'%';
    // Boss 血条：挂首领头顶。舞台 960×540，宽 200，底边在头顶上方 8px。用 inline top/left 盖过 CSS 的 top:8px。
    const Z=G.zoom||GD.ZOOM, cam=G.cam||{x:0,y:0};
    const _b=GD.w2s?GD.w2s(b.x,b.y):{X:(b.x-cam.x)*Z,Y:(b.y-cam.y)*Z}, sx=_b.X, sy=_b.Y, headY=sy-GD.SPR_H(b)*Z;
    const barW=200, barH=bb.offsetHeight||32, gap=8;
    let left=sx-barW/2, top=headY-gap-barH;
    // 20261204g：桌面 1× 视野里首领身边常有喽啰，挂头顶的条会盖住刀客的头 → 桌面固定在屏幕上沿正中（主角信息板与小地图之间）；触屏仍挂头顶
    const fixedTop=!(GD.UI&&GD.UI.isTouch); if(fixedTop){ left=(GD.W-barW)/2; top=10; }
    left=Math.max(8, Math.min(GD.W-barW-8, left));
    if(!fixedTop){ if(headY<8||top<8) top=8; // 头顶冲出上沿时钉在 top=8，不要跟丢
    else top=Math.max(8, Math.min(GD.H-barH-8, top)); }
    const stage=document.getElementById('stage');
    const st=stage?stage.getBoundingClientRect():{left:0,top:0,width:GD.W};
    const sc=st.width/GD.W||1;
    const overlap=(el,L,T)=>{
      if(!el||el.classList.contains('hidden')) return null;
      const r=el.getBoundingClientRect();
      const l=(r.left-st.left)/sc, t=(r.top-st.top)/sc, rgt=(r.right-st.left)/sc, btm=(r.bottom-st.top)/sc;
      if(L<rgt&&L+barW>l&&T<btm&&T+barH>t) return {l,t,r:rgt,b:btm};
      return null;
    };
    // 地图横幅若还在、且与首领血条重叠：收起横幅，血条照旧跟头（不把条往下推到首领头上）
    if(bannerEl&&bannerEl.classList.contains('show')&&overlap(bannerEl.querySelector('span')||bannerEl,left,top)) bannerEl.classList.remove('show');
    for(const el of [hud.querySelector('.hud-tl'),hud.querySelector('.hud-tr')]){
      const box=overlap(el,left,top); if(!box) continue;
      if(box.b+4+barH<=GD.H-8) top=box.b+4;
      else if(box.r+4+barW<=GD.W-8) left=box.r+4;
      else if(box.l-barW-4>=8) left=box.l-barW-4;
    }
    left=Math.max(8, Math.min(GD.W-barW-8, left));
    top=Math.max(8, Math.min(GD.H-barH-8, top));
    if(headY<8&&!fixedTop) top=8;
    bb.style.left=Math.round(left)+'px'; bb.style.top=Math.round(top)+'px';
    bb.style.width=barW+'px'; bb.style.right='auto'; bb.style.transform='none';
  } else bb.classList.add('hidden');
  UI.drawMini();
};
UI.miniInit = function(){ cache['mini']=null; };
UI.drawMini = function(){
  if(!G.map) return; const M=G.map, c=miniCtx, W=180, H=110; const sc=Math.min(W/M.w,H/M.h); const ox=(W-M.w*sc)/2, oy=(H-M.h*sc)/2;
  c.clearRect(0,0,W,H); c.imageSmoothingEnabled=false; c.globalAlpha=0.9; c.drawImage(M.mini,ox,oy,M.w*sc,M.h*sc); c.globalAlpha=1;
  const px=v=>ox+v/32*sc, py=v=>oy+v/32*sc;
  c.fillStyle='#ffd25a'; for(const n of G.npcs) c.fillRect(px(n.px)-1.5,py(n.py)-1.5,3,3);
  c.fillStyle='#ff4a3a'; for(const e of G.enemies) if(!e.dead) c.fillRect(px(e.x)-1.5,py(e.y)-1.5,e.boss?5:3,e.boss?5:3);
  const gp=G.goalPoint&&G.goalPoint(); if(gp){ c.strokeStyle='#ffd25a'; c.lineWidth=1.5; c.beginPath(); c.arc(px(gp.x),py(gp.y),4+Math.sin(performance.now()/200),0,7); c.stroke(); }
  c.fillStyle='#fff'; c.beginPath(); c.arc(px(G.p.x),py(G.p.y),3,0,7); c.fill();
};

// ---------- 触屏 ----------
UI.initTouch = function(){
  const t=$('#touch'); t.innerHTML=`<div id="joyzone"><div id="joybase"><div id="joyknob"></div></div></div>
  <div id="tbtns"><button data-act="attack" class="tb big">攻</button><button data-act="dodge" class="tb">闪</button><button data-act="block" class="tb">架</button>
  <button data-act="sk1" class="tb sk">回</button><button data-act="sk2" class="tb sk">破</button><button data-act="sk3" class="tb sk">镇</button><button data-act="potion" class="tb pot">药</button><button data-act="potion2" class="tb pot2">气</button><button data-act="interact" class="tb act">查</button></div>`;
  const base=$('#joybase'), knob=$('#joyknob'), zone=$('#joyzone'); let pid=null, cx=0, cy=0;
  const stageScale=()=>GD.scale||1;
  zone.addEventListener('pointerdown',e=>{ if(G.mode!=='play') return; pid=e.pointerId; zone.setPointerCapture(pid); const r=zone.getBoundingClientRect(); cx=e.clientX; cy=e.clientY; base.style.left=((e.clientX-r.left)/stageScale())+'px'; base.style.top=((e.clientY-r.top)/stageScale())+'px'; base.classList.add('on'); I.joy.active=true; I.joy.x=0; I.joy.y=0; });
  zone.addEventListener('pointermove',e=>{ if(e.pointerId!==pid) return; let dx=(e.clientX-cx)/stageScale(), dy=(e.clientY-cy)/stageScale(); const l=Math.hypot(dx,dy), m=50; if(l>m){dx*=m/l;dy*=m/l;} knob.style.transform=`translate(${dx}px,${dy}px)`; I.joy.x=dx/m; I.joy.y=dy/m; });
  const end=e=>{ if(e.pointerId!==pid) return; pid=null; I.joy.active=false; I.joy.x=I.joy.y=0; knob.style.transform=''; base.classList.remove('on'); };
  zone.addEventListener('pointerup',end); zone.addEventListener('pointercancel',end);
  t.querySelectorAll('[data-act]').forEach(b=>{ const a=b.dataset.act;
    b.addEventListener('pointerdown',e=>{ e.preventDefault(); A.init(); I.press(a); b.classList.add('down'); });
    const up=e=>{ I.release(a); b.classList.remove('down'); }; b.addEventListener('pointerup',up); b.addEventListener('pointercancel',up); b.addEventListener('pointerleave',up); });
};

// ---------- 非阻塞对白条（20261209 第二轮）----------
// 顶部居中的对白条：说话人 + 台词 + 页码 + 「按 E 或点击继续」。不切 mode、不遮挡底部按钮/摇杆，不读 settings.hints（剧情对白不受新手提示开关影响）。
// 位置（舞台像素）：left 50%、top 10、宽 560（触屏 520）。触屏下顶部中间没有按钮：左上是头像/血条、右上是小地图，都在两侧。
let nbEl=null;
UI.nbSay = function(who,text,n,total){
  let id=who, name; if(who.includes('|')){ [id,name]=who.split('|'); }
  const narr=id==='n'; const P=GD.PORTRAITS[id]; name=narr?'':(name||(P?P.name:(id==='player'?'沈砚':id)));
  if(!nbEl){ nbEl=h('div'); nbEl.id='nbdlg'; root.appendChild(nbEl);
    nbEl.addEventListener('click',e=>{ e.stopPropagation(); if(G.script&&G.script.nb&&performance.now()-(G.nb&&G.nb.at||0)>350) G.nbAdvance(); }); }
  const touch=IS_TOUCH;
  nbEl.style.cssText='position:absolute;'+(touch?'left:50%;transform:translateX(-50%);width:520px;':'left:max(226px, calc(50% - 260px));transform:none;width:520px;')+'top:10px;box-sizing:border-box;padding:8px 16px 7px;background:linear-gradient(180deg,rgba(12,18,28,.95),rgba(8,12,20,.93));border:1px solid rgba(240,197,122,.55);border-radius:4px;box-shadow:0 3px 12px rgba(0,0,0,.6);color:#f1e8d2;font:16px/1.5 "Guren Serif",serif;z-index:7;cursor:pointer;pointer-events:auto;text-align:left;';
  const hint=touch?'点击对白条继续':'按 E 或点击继续';
  nbEl.innerHTML=(name?'<b style="color:#f0c57a;margin-right:10px;font-weight:700">'+U.esc(name)+'</b>':'')+'<span>'+U.esc(text)+'</span>'+
    '<div style="margin-top:2px;font:12px/1.3 \'Guren Sans\',sans-serif;color:#b9ad92;text-align:right;letter-spacing:.05em">'+(total>1?n+'/'+total+'　':'')+hint+'</div>';
  nbEl.classList.remove('hidden'); UI.nbShiftBelow(true);
};
UI.nbHide = function(){ if(nbEl) nbEl.classList.add('hidden'); UI.nbShiftBelow(false); };
// 20261209 复审 2 低优先：对白条显示时，把 toast 和区域横幅下移到对白条下沿之下，留 10 舞台像素间距；收起后还原
UI.nbShiftBelow = function(on){
  const els=[toasts,bannerEl].filter(Boolean); if(!els.length) return;
  if(!UI._nbBaseTop) UI._nbBaseTop=els.map(e=>e.style.top);
  if(!on){ els.forEach((e,i)=>{ e.style.top=UI._nbBaseTop[i]; }); return; }
  const st=$('#stage'), sr=st.getBoundingClientRect(), sc=sr.width/960||1;
  const nb=nbEl.getBoundingClientRect(); const bottom=(nb.bottom-sr.top)/sc;
  els.forEach(e=>{ const base=parseFloat(e.style.top)||0; e.style.top=Math.max(base,Math.round(bottom+10))+'px'; });
};

})();
