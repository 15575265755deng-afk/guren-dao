// 《故人刀》启动与主循环
(function(){
const GD = window.GD, G = GD.G, I = GD.input;
function fit(){
  const w=window.innerWidth, h=window.innerHeight; const sc=Math.min(w/GD.W,h/GD.H); GD.scale=sc;
  const st=document.getElementById('stage');
  // 父级 CSS scale 不会自动继承 canvas 的 image-rendering。必须给 #stage 也设 pixelated，否则窗口不是 960×540（尤其手机 844×390 → 0.722）时整幅含角色会被双线性放大发糊。
  st.style.imageRendering='pixelated';
  const cv0=document.getElementById('cv'); if(cv0) cv0.style.imageRendering='pixelated';
  st.style.transform=`translate(${(w-GD.W*sc)/2}px,${(h-GD.H*sc)/2}px) scale(${sc})`;
  document.getElementById('rotate').classList.toggle('show', GD.UI.isTouch && h>w);
  // 画布实际分辨率：只取整数倍（1 或 2），避免 1.5/1.6 把像素滤糊；逻辑坐标始终是 960×540
  // R = ceil(sc*dpr), cap 4: avoid CSS non-integer stretch of a 1x canvas. Desk 960x540 -> R=1, phone 844x390 dpr2 -> R=2 (layout unchanged).
  const dpr=window.devicePixelRatio||1; const R=Math.max(1, Math.min(4, Math.ceil(sc*dpr)||1)); GD.R=R;
  const cv=document.getElementById('cv'); const cw=Math.round(GD.W*R), ch=Math.round(GD.H*R);
  if(cv.width!==cw||cv.height!==ch){ cv.width=cw; cv.height=ch; }
  cv.style.imageRendering='pixelated'; // 最近邻，保持 2 倍世界层锐利
}
async function boot(){
  GD.UI.init(); fit(); window.addEventListener('resize',fit); window.addEventListener('orientationchange',()=>setTimeout(fit,200));
  const loadingEl=document.getElementById('loading'); loadingEl.textContent='载入中……';
  // 20261204c：先只载标题背景与字体，标题出来后再后台载其余素材；进游戏/读档前等素材载完
  await GD.loadTitleAssets();
  if(document.fonts&&document.fonts.ready) await Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,1500))]);
  loadingEl.style.display='none';
  GD.assetsDone=false; GD._lazyPor=true;
  GD.assetsReady=GD.loadAssets().then(()=>{ GD.assetsDone=true; GD.placeholderCount=Object.keys(GD.MISSING).length; });
  // 20261204d：进图只等「这张图」必需的素材；没下完才显示短暂的「载入中……」。其余关卡素材一直在后台下。
  const gateMap=(fn,mapOf)=>function(...a){ const id=mapOf.apply(this,a); if(!id||GD.mapReady(id)) return fn.apply(this,a);
    loadingEl.style.display=''; const self=this; return GD.ensureMap(id,30).then(()=>{ loadingEl.style.display='none'; return fn.apply(self,a); }); };
  G.newGame=gateMap(G.newGame,()=>'qingshi');
  G.load=gateMap(G.load,slot=>{ const d=G.slotInfo(slot); return d&&d.state&&d.state.map; });
  { const fadeTo=G.fadeToMap; G.fadeToMap=function(id,tx,ty){ if(GD.mapReady(id)) return fadeTo.call(G,id,tx,ty); if(G._waitMap) return; G._waitMap=true; const m0=G.mode; G.mode='fade'; loadingEl.style.display='';
      GD.ensureMap(id,30).then(()=>{ loadingEl.style.display='none'; G._waitMap=false; G.mode=m0; fadeTo.call(G,id,tx,ty); }); }; }
  // 进青石镇后，把下一张图（官道）也提前排到前面
  GD.mapCritical.then(()=>GD.ensureMap('guandao',8));
  const cv=document.getElementById('cv'); const ctx=cv.getContext('2d'); GD.ctx=ctx; fit();
  GD.UI.title();
  let last=performance.now();
  function frame(now){
    let dt=Math.min(0.05,(now-last)/1000); last=now;
    try{
      if(GD.pauseLoop){ requestAnimationFrame(frame); return; }
      GD.UI.frame(dt);
      if(G.s&&G.map&&G.mode!=='title') G.update(dt);
      if(G.map&&G.mode!=='title') G.render(ctx,dt); else drawTitleBg(ctx,now/1000);
    }catch(e){ console.error(e); GD.lastError=String(e&&e.stack||e); }
    I.endFrame(); requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
function drawTitleBg(ctx,t){ ctx.setTransform(GD.R||1,0,0,GD.R||1,0,0); ctx.fillStyle='#14161a'; ctx.fillRect(0,0,GD.W,GD.H); }
// 调试/自动测试接口（不影响正常游玩）
GD.debug = {
  god(){ G._god=true; const o=G.hurtPlayer; G.hurtPlayer=function(r,s,p){ const v=o.call(G,r,s,p); G.hp=Math.max(G.hp,1); return v; }; },
  tp(map,x,y){ G.enterMap(map,x,y,true); G.mode='play'; },
  killAll(){ for(const e of G.enemies.slice()) if(!e.dead){ e.hp=0; G.killEnemy(e);} },
  stage(n){ G.s.q.main=n; G.refreshSpawns(); G.refreshNpcs(); G.map.refreshGates(G.s); },
};
window.addEventListener('load',boot);
})();
