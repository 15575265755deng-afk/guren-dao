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
  const dpr=window.devicePixelRatio||1; let R=Math.max(1, Math.min((GD.UI&&GD.UI.isTouch)?2:4, Math.ceil(sc*dpr)||1)); // 20261204e：触屏设备分辨率倍数封顶 2（手机像素量减半以上）
  // 20261204g：桌面内部分辨率固定为 960×540 的 1 倍或 2 倍（不再按 DPR 向上取整到 3、4 倍），再由 CSS 最近邻放大。
  // Windows 常见 DPR 1.25/1.5、2K/4K 屏原来会到 2880×1620 甚至 3840×2160，全屏光照/雾/影子后处理都按这个分辨率算，是顿帧的大头。
  if(!(GD.UI&&GD.UI.isTouch)){ const want=sc*dpr; R=want>=1.5?2:1; if((GD.Q||0)>=2) R=1; const q=/[?&]r=(\d)/.exec(location.search); if(q) R=Math.max(1,Math.min(2,+q[1])); }
  GD.R=R;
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
  { const ng0=G.newGame; G.newGame=function(...a){ const self=this; // 20261204r：新游戏先等青石镇素材 + 预建（M1），都好了就同步进；没好就显示「载入中……」等完再进
      if(GD.mapReady('qingshi')&&GD._prewarm&&GD._prewarm.done) return ng0.apply(self,a);
      loadingEl.style.display=''; return GD.ensureMap('qingshi',30).then(()=>GD.prewarmQingshi()).then(()=>new Promise(r=>requestAnimationFrame(()=>r()))).then(()=>{ loadingEl.style.display='none'; return ng0.apply(self,a); }); }; }
  GD.mapCritical.then(()=>GD.prewarmQingshi());
  G.load=gateMap(G.load,slot=>{ const d=G.slotInfo(slot); return d&&d.state&&d.state.map; });
  { const fadeTo=G.fadeToMap; G.fadeToMap=function(id,tx,ty){ if(GD.mapReady(id)) return fadeTo.call(G,id,tx,ty); if(G._waitMap) return; G._waitMap=true; const m0=G.mode; G.mode='fade'; loadingEl.style.display='';
      GD.ensureMap(id,30).then(()=>{ loadingEl.style.display='none'; G._waitMap=false; G.mode=m0; fadeTo.call(G,id,tx,ty); }); }; }
  // 进青石镇后，把下一张图（官道）也提前排到前面
  GD.mapCritical.then(()=>GD.ensureMap('guandao',8));
  const cv=document.getElementById('cv'); const ctx=cv.getContext('2d'); GD.ctx=ctx; fit();
  GD.UI.title();
  let last=performance.now();
  // 20261204e：?fps=1 时右上角显示帧率/帧耗时（默认不显示）
  const FPS=/[?&]fps=1\b/.test(location.search)?(()=>{ const el=document.createElement('div');
    el.style.cssText='position:fixed;right:6px;top:6px;z-index:99999;padding:3px 7px;background:rgba(0,0,0,.6);color:#9f9;font:12px/1.35 monospace;white-space:pre;pointer-events:none;border-radius:4px';
    document.body.appendChild(el); const o={el,fr:[],wk:[],t0:performance.now(),lt:0,ltMax:0};
    try{ new PerformanceObserver(l=>{ for(const e of l.getEntries()){ o.lt++; o.ltMax=Math.max(o.ltMax,e.duration); } }).observe({entryTypes:['longtask']}); }catch(e){}
    return o; })():null;
  // 20261204g：dt 平滑——估计显示器刷新间隔（最近 40 帧间隔的中位数），每帧 dt 吸附到它的整数倍；误差攒到下一帧补，长期不漂。
  // rAF 时间戳在 Windows Chrome 上常有 ±2～4ms 抖动，直接拿来推进逻辑会让走路/镜头一顿一顿。
  const VS={h:[],iv:1000/60,debt:0};
  function snapDt(gap){ const h=VS.h; if(gap>4&&gap<60){ h.push(gap); if(h.length>40) h.shift(); if(h.length>=8&&(VS._n=(VS._n||0)+1)%10===0){ const s=h.slice().sort((a,b)=>a-b); VS.iv=s[s.length>>1]; } }
    const iv=VS.iv; let n=Math.round((gap+VS.debt)/iv); if(n<1) n=1; if(n>3) n=Math.min(Math.ceil(gap/iv),Math.floor(50/iv)||1);
    let d=n*iv; VS.debt=Math.max(-iv,Math.min(iv,VS.debt+gap-d)); return Math.min(50,d)/1000; }
  GD.vsync=VS;
  // 20261204g：自动画质档（弱显卡/集显/无 GPU 加速）。进游戏后按最近 40 帧（或 1.5 秒）帧间隔判断：p75 超过刷新间隔 1.3 倍就降一档（最多 2 档，只降不升，免得来回跳）。
  // 0 档=全效果；1 档=光照/雾隔帧重算 + 最近邻放大；2 档=再关雾、天气粒子减半、内部分辨率封顶 1 倍。?q=0/1/2 可强制。
  { const qm=/[?&]q=(\d)/.exec(location.search); GD.Q=qm?Math.max(0,Math.min(2,+qm[1])):((GD.UI&&GD.UI.isTouch)?1:(GD.Q0D!=null?GD.Q0D:1)); GD.Q_AUTO=!qm; } // 20261204r：手机低精度路径——触屏默认从 1 档起（v3 场景效果在 2 倍内部分辨率下 0 档渲染约 40ms）
  const QA={g:[],cool:0};
  function autoQ(gap,now){ if(!GD.Q_AUTO||GD.Q>=2||G.mode!=='play'||document.hidden) { QA.g.length=0; QA.t0=0; return; } if(now<QA.cool) return; if(gap>400){ QA.g.length=0; QA.t0=0; return; }
    QA.g.push(gap); QA.t0=QA.t0||now; if(QA.g.length<40&&!(QA.g.length>=10&&now-QA.t0>1500)) return; QA.t0=0; const s=QA.g.slice().sort((a,b)=>a-b), p75=s[Math.floor(s.length*0.75)]; QA.g.length=0;
    const ivRef=(GD.UI&&GD.UI.isTouch)?Math.min(VS.iv,1000/55):VS.iv; // 20261204r：触屏上帧一直慢时 VS.iv 会学成 50ms，导致永不降档；按 ≥55Hz 刷新算
    if(p75>Math.max(ivRef*1.3,20)){ GD.Q++; QA.cool=now+2500; if(GD.Q>=2) fit(); console.info('[画质] 自动降到 '+GD.Q+' 档（p75 帧间隔 '+p75.toFixed(1)+'ms）'); } }
  function frame(now){
    const gap=now-last; let dt=/[?&]rawdt=1\b/.test(location.search)?Math.min(0.05,gap/1000):snapDt(gap); last=now; const w0=FPS?performance.now():0;
    if(FPS){ try{ FPS.fr.push(gap); } catch(e){} } autoQ(gap,now);
    try{
      if(GD.pauseLoop){ requestAnimationFrame(frame); return; }
      GD.UI.frame(dt);
      if(G.s&&G.map&&G.mode!=='title') G.update(dt);
      // 20261204r（M1）：开场演出全屏不透明时不画被盖住的游戏层（只在演出第 1 秒后预画一帧，淡出时恢复每帧画）
      if(G.map&&G.mode!=='title'){ const cv0=GD._cineOpaque; if(!cv0||(cv0>0.4&&((G._cineN=(G._cineN||0)+1)%6===0))){ G.render(ctx,dt); } /* 20261204s：演出被盖住期间每 6 帧暗画一帧游戏层，把贴图上传/影子轮廓/光照缓存/JIT 在演出里热好，交出控制后头几十帧不再顿 */ } else drawTitleBg(ctx,now/1000);
    }catch(e){ console.error(e); GD.lastError=String(e&&e.stack||e); }
    I.endFrame(); requestAnimationFrame(frame);
    if(FPS){ FPS.wk.push(performance.now()-w0); if(now-FPS.t0>=500){ const fr=FPS.fr.slice().sort((a,b)=>a-b), wk=FPS.wk.slice().sort((a,b)=>a-b);
      const avg=fr.reduce((a,b)=>a+b,0)/Math.max(1,fr.length), q=(a,p)=>a.length?a[Math.min(a.length-1,Math.floor(a.length*p))]:0;
      const cvE=document.getElementById('cv'), slow=fr.length?fr[fr.length-1]:0, over=fr.filter(v=>v>20).length;
      FPS.el.textContent='FPS '+(1000/Math.max(1e-3,avg)).toFixed(0)+'  帧 '+avg.toFixed(1)+'ms  p95 '+q(fr,.95).toFixed(1)+'ms  最慢帧 '+slow.toFixed(0)+'ms\n>20ms 帧 '+(100*over/Math.max(1,fr.length)).toFixed(0)+'%  长任务 '+FPS.lt+(FPS.lt?'（最长 '+FPS.ltMax.toFixed(0)+'ms）':'')+'\n逻辑+绘制 中位 '+q(wk,.5).toFixed(1)+' / 95% '+q(wk,.95).toFixed(1)+'ms\n内部分辨率 '+cvE.width+'×'+cvE.height+'（×'+(GD.R||1)+'）  DPR '+(window.devicePixelRatio||1)+'  画质 '+(GD.Q||0)+(GD.Q_AUTO?'（自动）':'（固定）');
      FPS.fr.length=0; FPS.wk.length=0; FPS.t0=now; FPS.lt=0; FPS.ltMax=0; } }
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
