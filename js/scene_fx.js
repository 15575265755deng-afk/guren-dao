// 《故人刀》场景氛围层（美术二 first-impression handoff，20261209）
// 只做"看得见"的环境：补光/压灯、行人、炊烟、雨、前景遮挡（光照之后画，不参与排序）。数据都在 GD.SCENEFX[地图id]。
// 挂法：index.html 在 render.js 之后、ui.js 之前加 <script src="js/scene_fx.js"></script>；render.js 两处一行钩子（见 handoff）。
(function(){
const GD=window.GD, G=GD.G, T=32;
GD.SCENEFX=GD.SCENEFX||{};
// ---------- 1. 光：在 buildLights 结果上压灯 / 加光（render.js buildLights 末尾调用 GD.extraLights(M,out)） ----------
GD.extraLights=function(M,out){ const C=GD.SCENEFX[M.id]; if(!C) return;
  if(C.dim) for(const l of out){ for(const d of C.dim){ if(Math.abs(l.x-d[0]*T)<d[2]*T&&Math.abs((l.gy!=null?l.gy:l.y)-d[1]*T)<d[2]*T*1.4){ l.i*=d[3]; if(d[4]) l.r*=d[4]; if(d[5]!=null) l.gm=(l.gm!=null?l.gm:1)*d[5]; break; } } }
  // 火盆/篝火受光环压缩：fireTame:{kinds:[...],fire,spill,glow}（官道 20–35px 环 p90 L*65→54，见 handoff 火光环.md）
  if(C.fireTame){ const F=C.fireTame, P=M.props.filter(q=>F.kinds.includes(q.kind)).map(q=>[(q.x+(q.fw||1)/2)*T,(q.y+(q.fh||1))*T]);
    for(const l of out){ if(l.type!=='fire'&&l.type!=='lamp'&&l.type!=='spill') continue; const gy=l.gy!=null?l.gy:l.y;
      if(P.some(([x,y])=>Math.abs(x-l.x)<40&&Math.abs(y-gy)<60)){ l.i*=(l.type==='spill'?F.spill:F.fire); l.gm=(l.gm!=null?l.gm:1)*F.glow; } } }
  if(C.lights) for(const q of C.lights) out.push({x:q[1]*T,y:q[2]*T,r:q[3],i:q[4],type:q[0],sq:q[5]||undefined,gy:q[6]!=null?q[6]*T:undefined,ph:Math.random()*7});
};
// ---------- 2. 行人：沿折线来回走，玩家靠近就停下（仍可交谈） ----------
const DIRV=[[0,1],[-1,0],[1,0],[0,-1]];
const _refresh=G.refreshNpcs;
G.refreshNpcs=function(){ _refresh.apply(this,arguments); const C=GD.SCENEFX[G.map&&G.map.id]; if(!C||!C.walkers) return;
  C.walkers.forEach((w,k)=>{ if(w.cond&&!w.cond(G.s)) return; const p0=w.path[0]; const seg=w.start||0, f=w.f||0; const a=w.path[seg], b=w.path[(seg+1)%w.path.length];
    G.npcs.push({kind:'npc',id:'walker'+k,look:w.look,name:w.name||'镇民',talk:[[()=>true,w.talk||'villager1']],px:(a[0]+(b[0]-a[0])*f)*T,py:(a[1]+(b[1]-a[1])*f)*T,dir:0,anim:'walk',at:Math.random()*3,walker:{w,seg,f,wait:0,dirn:1}}); }); };
function stepWalkers(dt){ for(const n of G.npcs||[]){ const W=n.walker; if(!W) continue; const w=W.w, P=w.path;
    const near=G.p&&Math.abs(G.p.x-n.px)<44&&Math.abs(G.p.y-n.py)<40; if(near||n.face||G.mode!=='play'){ n.anim='idle'; continue; }
    if(W.wait>0){ W.wait-=dt; n.anim='idle'; continue; }
    const i0=W.seg, i1=Math.max(0,Math.min(P.length-1,W.seg+W.dirn)); const a=P[i0], b=P[i1]; const L=Math.hypot(b[0]-a[0],b[1]-a[1])*T||1;
    W.f+= (w.speed||34)*dt/L; if(W.f>=1){ W.f=0; W.seg=i1; if(W.seg===P.length-1||W.seg===0){ W.dirn=-W.dirn; W.wait=w.wait||1.6; } n.px=b[0]*T; n.py=b[1]*T; continue; }
    const dx=b[0]-a[0], dy=b[1]-a[1]; n.px=(a[0]+dx*W.f)*T; n.py=(a[1]+dy*W.f)*T; n.anim='walk'; n.dir=Math.abs(dx)>=Math.abs(dy)?(dx<0?1:2):(dy<0?3:0); } }
const _upd=G.update; G.update=function(dt){ const r=_upd.apply(this,arguments); try{ if(G.map&&GD.SCENEFX[G.map.id]) stepWalkers(dt); }catch(e){} return r; };
// ---------- 3. 炊烟 / 4. 雨 / 5. 前景遮挡（光照后、雾前；render.js 在 drawFlashPost 之后调用 GD.sceneFxPost(ctx,dt)） ----------
const SM=[]; let rain=[], splash=[], rainMap=null;
function proj(x,y){ return GD.PJ&&GD.PJ.on&&GD.PJ.Z?GD.proj(x,y):GD.w2s(x,y); }
function smoke(ctx,C,dt){ const img=GD.IMG.fx_smoke; if(!C.smoke||!img) return; const fw=img.height, nf=Math.floor(img.width/fw);
  for(const e of C.smoke){ e._t=(e._t||Math.random()*0.5)-dt; if(e._t<=0){ e._t=(e.every||0.42)*(0.7+Math.random()*0.6); SM.push({e,x:e.x+(Math.random()-0.5)*4,y:e.y,z:e.z,age:0,life:4.2+Math.random()*1.6,vx:(C.wind||9)+Math.random()*5,vz:15+Math.random()*7,s:0.45+Math.random()*0.2,rot:Math.random()*6}); } }
  ctx.save(); ctx.imageSmoothingEnabled=false;
  for(let i=SM.length-1;i>=0;i--){ const p=SM[i]; p.age+=dt; if(p.age>p.life||p.e.map!==undefined&&p.e.map!==G.map.id){ SM.splice(i,1); continue; }
    p.x+=p.vx*dt*Math.min(1,p.age/1.2); p.z+=p.vz*dt; const k=p.age/p.life; const q=proj(p.x,p.y); const sc=(p.s+k*1.1)*(q.s||1);
    const a=(k<0.12?k/0.12:1)*(1-k)*(1-k)*(p.e.a||0.5); if(a<=0.01) continue; const f=Math.min(nf-1,Math.floor(k*nf));
    const w=fw*sc; ctx.globalAlpha=a; ctx.drawImage(img,f*fw,0,fw,fw,Math.round(q.X-w/2),Math.round(q.Y-p.z*(GD.PJ.Z||1)-w/2),Math.round(w),Math.round(w)); }
  ctx.restore(); }
function rainFx(ctx,C,dt){ if(!C.rain) return; const R=C.rain, W=GD.W, H=GD.H, Q=GD.Q||0, LOW=GD.HICLAMP_LOW, want0=Math.round((R.n||120)*(Q>=2?0.4:Q>=1?0.7:1)*(LOW?0.5:1)), ga=G._guideAt, want=(ga==null)?want0:Math.round(want0*Math.min(1,0.35+0.65*(performance.now()-ga)/8000)); /* 20261204s：交出控制后头 8 秒雨量从 35% 渐增到满（首 6 秒帧率，品质 r §2） */ // 20261204r：触屏低精度路径雨量再减半、不画溅点
  if(rainMap!==G.map.id){ rain=[]; splash=[]; rainMap=G.map.id; }
  while(rain.length<want) rain.push({x:Math.random()*(W+120)-60,y:Math.random()*H,v:520+Math.random()*260,l:9+Math.random()*9,a:0.2+Math.random()*0.24});
  if(rain.length>want) rain.length=want;
  const wx=R.wind||-0.22; ctx.save(); ctx.lineWidth=1; ctx.lineCap='butt';
  // 20261204r（手机性能）：雨线按透明度分 4 档合批，每档一次 stroke（原来每滴一次 beginPath/stroke）
  const NB=4, bk=[[],[],[],[]];
  for(const d of rain){ d.y+=d.v*dt; d.x+=d.v*wx*dt; if(d.y>H+20||d.x<-80){ if(!LOW&&Math.random()<0.55&&d.y>H*0.18) splash.push({x:d.x,y:Math.min(d.y,H-4)-Math.random()*H*0.6,t:0}); d.y=-20-Math.random()*60; d.x=Math.random()*(W+160)-40; }
    bk[Math.max(0,Math.min(NB-1,Math.floor((d.a-0.2)/0.24*NB)))].push(d); }
  for(let b=0;b<NB;b++){ if(!bk[b].length) continue; ctx.strokeStyle='rgba('+(R.rgb||'176,196,236')+','+(0.2+0.24*(b+0.5)/NB).toFixed(3)+')'; ctx.beginPath();
    for(const d of bk[b]){ ctx.moveTo(Math.round(d.x)+0.5,Math.round(d.y)); ctx.lineTo(Math.round(d.x-d.l*wx)+0.5,Math.round(d.y-d.l)); } ctx.stroke(); }
  for(let i=splash.length-1;i>=0;i--){ const s=splash[i]; s.t+=dt; if(s.t>0.28){ splash.splice(i,1); continue; } const k=s.t/0.28; ctx.strokeStyle='rgba(196,214,244,'+(0.38*(1-k)).toFixed(3)+')'; ctx.beginPath(); ctx.ellipse(Math.round(s.x),Math.round(s.y),2+k*5,1+k*1.6,0,0,7); ctx.stroke(); }
  if(splash.length>90) splash.splice(0,splash.length-90);
  ctx.restore(); }
function overhead(ctx,C){ if(!C.fg) return; ctx.save(); ctx.imageSmoothingEnabled=false;
  for(const f of C.fg){ const img=GD.IMG[f.img]; if(!img) continue; const q=proj(f.x*T,f.y*T); const par=f.par||0;
    const X=q.X+(q.X-GD.W/2)*par, Y=q.Y+(q.Y-GD.H*0.6)*par; const k=f.s||1, w=img.width*k, h=img.height*k;
    if(X+w<-40||X-w>GD.W+40||Y-h-(f.z||0)>GD.H+40||Y<-60) continue; ctx.globalAlpha=f.a||1;
    if(f.flip){ ctx.save(); ctx.translate(Math.round(X),0); ctx.scale(-1,1); ctx.drawImage(img,Math.round(-w*(f.ax!=null?f.ax:0.5)),Math.round(Y-h-(f.z||0)),w,h); ctx.restore(); }
    else ctx.drawImage(img,Math.round(X-w*(f.ax!=null?f.ax:0.5)),Math.round(Y-h-(f.z||0)),w,h); }
  ctx.restore(); }
// 光照之后（雾之前）：炊烟；雾之后（最上层世界画面）：前景遮挡 + 雨
GD.sceneFxPost=function(ctx,dt){ const C=G.map&&GD.SCENEFX[G.map.id]; if(!C) return; const R=GD.R||1; ctx.save(); ctx.setTransform(R,0,0,R,0,0);
  try{ smoke(ctx,C,dt||0); }catch(e){ console.warn('sceneFx',e); } ctx.restore(); };
GD.sceneFxTop=function(ctx,dt){ const C=G.map&&GD.SCENEFX[G.map.id]; if(!C) return; const R=GD.R||1; ctx.save(); ctx.setTransform(R,0,0,R,0,0);
  try{ overhead(ctx,C); rainFx(ctx,C,dt||0); }catch(e){ console.warn('sceneFx',e); } ctx.restore(); };
})();
