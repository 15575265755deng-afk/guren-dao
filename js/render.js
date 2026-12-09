// 《故人刀》画面：地图、角色、特效、指引
(function(){
const GD = window.GD, U = GD.U, T = 32, G = GD.G;
// ---------- 特效 ----------
const FX = G.fx = {list:[]};
FX.add = o=>FX.list.push(Object.assign({t:0},o));
function fxImg(name){ return GD.IMG['fx_'+name]; }
function fxFrame(k,n,cuts){
  if(cuts){ for(let i=0;i<n;i++) if(k<cuts[i+1]) return i; return n-1; }
  return Math.min(n-1, Math.floor(Math.max(0,k)*n));
}
FX.slash=(x,y,a,r,arc,combo,col)=>{
  const enemy=combo==='enemy'||col==='#e8f0f8';
  const heavy=!enemy&&(combo>=3||combo==='heavy'||combo==='spin');
  const im=fxImg(enemy?'slash_enemy':(heavy?'slash_heavy':'slash'));
  const life=combo==='spin'?0.48:(enemy?(combo>=3||combo==='heavy'?0.20:0.16):(heavy?0.22:0.16));
  FX.add({k:'slash',x,y,a,r,arc,dir:GD.dirOf(a),combo:heavy?3:(typeof combo==='number'?combo:1),col:col||(heavy?'#f4e6c0':'#e8f2ff'),life,im,spin:combo==='spin',enemy,t:(combo==='spin'||enemy)?0:life*0.2});
};
FX.ring=(x,y,r,col)=>{
  const c=(col||'').toLowerCase();
  // #aaa 召唤：走青色表（传送感，避免误看成暖赭震地）
  let key='ring_shock_round';
  if(c==='#4ac'||c.includes('4ac')||c==='#aaa'||c==='aaa') key='ring_shock_round_cyan';
  else if(c==='#7fe08a'||c.includes('7fe08a')||c.includes('#7f')) key='ring_shock_round_green';
  const im=fxImg(key);
  if(im){ FX.add({k:'ringimg',x,y,r,col,im,life:0.35}); return; }
  FX.add({k:'ring',x,y,r,col,life:0.35});
};
FX.spark=(x,y,col,n,kind)=>{
  const key=kind==='crit'?'spark_crit':kind==='parry'?'spark_parry':'spark_hit';
  const im=fxImg(key);
  const CUT={hit:[0,0.33,0.56,0.78,1],crit:[0,0.25,0.4375,0.625,0.8125,1],parry:[0,0.30,0.53,0.77,1]};
  const fw=kind==='crit'?40:32, nfr=kind==='crit'?5:4, life=kind==='crit'?0.295:kind==='parry'?0.235:0.19;
  if(im){ FX.add({k:'sparkimg',x,y,im,fw,fh:fw,nfr,life,cuts:CUT[kind||'hit']}); return; }
  const cols=kind==='crit'?['#fff8d0','#f0d070','#fff']:kind==='parry'?['#d8f0ff','#fff','#c8e8ff']:['#f4f0e4','#ffe9a8','#e8f2ff'];
  for(let i=0;i<(n||8);i++){ const a=Math.random()*7,v=U.rnd(70,240); FX.add({k:'p',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-30,col:cols[i%cols.length],life:kind==='crit'?U.rnd(0.18,0.28):U.rnd(0.12,0.2),sz:U.rnd(1.5,3.2)}); }
};
FX.impact=(x,y,kind)=>{ const im=fxImg('projectile_impact'); if(!im) return; FX.add({k:'impact',x,y,im,sc:(kind==='qi'||kind==='wave')?2:1,life:0.15}); };
FX.mark=(x,y,a)=>{ const im=fxImg('slash_mark'); FX.add({k:'mark',x,y,a,life:0.12,im}); };
FX.blood=(x,y,a)=>{
  const im=fxImg('blood');
  const n=FX.list.filter(f=>f.k==='bloodimg').length;
  if(im && n<2){ FX.add({k:'bloodimg',x,y,a,im,life:0.22}); return; }
  for(let i=0;i<5;i++){ const aa=a+U.rnd(-0.7,0.7),v=U.rnd(50,180); FX.add({k:'p',x,y,vx:Math.cos(aa)*v,vy:Math.sin(aa)*v-40,g:400,col:i%2?'#8a1a14':'#b02a20',life:U.rnd(0.18,0.36),sz:U.rnd(1.5,3)}); }
};
FX.dust=(x,y,life)=>{ const im=fxImg('dust_puff'); FX.add({k:'dust',x:x+U.rnd(-6,6),y:y-2,life:life||0.42,sz:U.rnd(4,8),im}); };
FX.trail=(p,start)=>{
  const dir=(p.state==='dodge'&&p.dashAng!=null)?GD.dirOf(p.dashAng):p.dir;
  if(start){ const im=fxImg('dodge_trail'); if(im) FX.add({k:'dtrail',x:p.x,y:p.y,dir,im,life:0.20}); }
  FX.add({k:'ghost',x:p.x,y:p.y,dir,life:0.20});
};
FX.update=dt=>{ for(const f of FX.list){ f.t+=dt; if(f.k==='p'){ f.x+=f.vx*dt; f.y+=f.vy*dt; if(f.g) f.vy+=f.g*dt; f.vx*=0.92; f.vy*=0.92; } } FX.list=FX.list.filter(f=>f.t<f.life); };
function drawFX(ctx,below){
  for(const f of FX.list){ const k=f.t/f.life; ctx.save(); if(GD.PJ.on){ const ax=f.x!=null?f.x:G.p.x, ay=f.y!=null?f.y:G.p.y; pjAt(ctx,ax,ay,below&&(f.k==='dust'||f.k==='ringimg'||f.k==='ring')); }
    if(f.k==='dust'&&below){
      ctx.imageSmoothingEnabled=false;
      if(f.im){
        const fr=fxFrame(k,5,[0,0.14,0.30,0.52,0.74,1]);
        ctx.drawImage(f.im, fr*48, 0, 48, 24, Math.round(f.x-24), Math.round(f.y-23), 48, 24);
      } else {
        ctx.globalAlpha=0.4*(1-k); ctx.fillStyle='#c4b496'; ctx.beginPath(); ctx.ellipse(f.x,f.y,f.sz*(1+k*0.8),f.sz*(0.55+k*0.4),0,0,7); ctx.fill();
      }
    }
    else if(f.k==='ringimg'&&below){
      ctx.imageSmoothingEnabled=false;
      const fr=Math.min(4,Math.floor((f.t/f.life)*5));
      // 震地/跳砸/狂暴传入的是判定半径未加玩家半径 11；装饰环（闪现/拾取/召唤等 r<80）按原半径
      const sc=((f.r||0)>=80?(f.r+11):(f.r||30))/58;
      const dw=Math.round(128*sc), dh=Math.round(128*sc);
      ctx.translate(Math.round(f.x),Math.round(f.y));
      ctx.drawImage(f.im, fr*128, 0, 128, 128, Math.round(-64*sc), Math.round(-64*sc), dw, dh);
    }
    else if(f.k==='ring'&&below){ ctx.globalAlpha=0.35*(1-k); ctx.strokeStyle=f.col; ctx.lineWidth=2.5*(1-k)+0.8; ctx.beginPath(); ctx.ellipse(f.x,f.y,f.r*(0.4+0.6*k),f.r*(0.4+0.6*k),0,0,7); ctx.stroke(); }
    else if(f.k==='slash'&&!below){
      ctx.imageSmoothingEnabled=false;
      const s0=f.a-f.arc/2, s1=f.a+f.arc/2; const prog=Math.min(1,k*2.2);
      if(f.im){
        let fr,dir;
        if(f.spin){ const cycle=0.12; fr=Math.min(4,Math.floor(((f.t%cycle)/cycle)*5)); dir=((f.dir||0)+Math.floor(f.t/cycle))%4; }
        else { fr=fxFrame(k,5); dir=f.dir!=null?f.dir:GD.dirOf(f.a); }
        const SL=[{sx:1.5,sy:2.0,oy:24},{sx:1.5,sy:1.5,oy:0},{sx:1.5,sy:1.5,oy:0},{sx:1.5,sy:2.0,oy:14}];
        const sc=Math.max(Math.round((f.r||42)/42*2)/2, Math.round((f.r||42)/41*4)/4);
        const q=f.spin?{sx:2,sy:2,oy:0}:(f.enemy?{sx:sc,sy:sc*(dir===0||dir===3?1.33:1),oy:0}:SL[dir]||SL[0]);
        ctx.translate(Math.round(f.x), Math.round(f.y+q.oy));
        ctx.scale(q.sx, q.sy);
        ctx.drawImage(f.im, fr*96, dir*64, 96, 64, -48, -48, 96, 64);
      } else {
        ctx.lineCap='round'; ctx.lineJoin='round';
        ctx.globalAlpha=0.55*(1-k); ctx.strokeStyle='#2a241c'; ctx.lineWidth=(f.combo===3?11:8);
        ctx.beginPath(); ctx.arc(f.x,f.y,f.r,s0,s0+(s1-s0)*prog); ctx.stroke();
        ctx.globalAlpha=0.92*(1-k); ctx.strokeStyle=f.col||'#e8f2ff'; ctx.lineWidth=f.combo===3?7:4.5;
        ctx.beginPath(); ctx.arc(f.x,f.y,f.r,s0,s0+(s1-s0)*prog); ctx.stroke();
        ctx.globalAlpha=0.7*(1-k); ctx.strokeStyle='#f4e6b0'; ctx.lineWidth=2;
        ctx.beginPath(); ctx.arc(f.x,f.y,f.r*0.82,s0,s0+(s1-s0)*prog); ctx.stroke();
      }
    }
    else if(f.k==='mark'&&!below){
      ctx.imageSmoothingEnabled=false;
      if(f.im){
        const fr=fxFrame(k,3);
        ctx.translate(Math.round(f.x), Math.round(f.y)); ctx.rotate(f.a||0);
        ctx.drawImage(f.im, fr*48, 0, 48, 16, -24, -8, 48, 16);
      } else {
        ctx.globalAlpha=0.85*(1-k); ctx.strokeStyle='#e8eef4'; ctx.lineWidth=2; ctx.lineCap='round'; ctx.translate(f.x,f.y); ctx.rotate(f.a); ctx.beginPath(); ctx.moveTo(-10,0); ctx.lineTo(12,0); ctx.stroke();
      }
    }
    else if(f.k==='bloodimg'&&!below){
      ctx.imageSmoothingEnabled=false;
      const fr=Math.min(4,Math.floor((f.t/f.life)*5));
      ctx.globalAlpha=0.82*(1-k*0.4);
      const ox=Math.cos(f.a||0)*8, oy=Math.sin(f.a||0)*6-10;
      ctx.translate(Math.round(f.x+ox),Math.round(f.y+oy));
      ctx.drawImage(f.im, fr*32, 0, 32, 32, -16, -16, 32, 32); // 1×，不要 2× 整身红块
    }
    else if(f.k==='impact'&&!below){
      ctx.imageSmoothingEnabled=false; const fr=Math.min(2,Math.floor(f.t/f.life*3)), sc=f.sc||1;
      ctx.translate(Math.round(f.x),Math.round(f.y)); ctx.drawImage(f.im,fr*24,0,24,24,-12*sc,-12*sc,24*sc,24*sc);
    }
    else if(f.k==='sparkimg'&&!below){
      ctx.imageSmoothingEnabled=false;
      const fw=f.fw||32, fh=f.fh||fw, nfr=f.nfr||4, fr=fxFrame(k,nfr,f.cuts);
      ctx.translate(Math.round(f.x), Math.round(f.y));
      ctx.drawImage(f.im, fr*fw, 0, fw, fh, -fw/2, -fh/2, fw, fh);
    }
    else if(f.k==='p'&&!below){ ctx.globalAlpha=1-k; ctx.fillStyle=f.col; ctx.fillRect(f.x-f.sz/2,f.y-f.sz/2,f.sz,f.sz); }
    else if(f.k==='dtrail'&&below){
      ctx.imageSmoothingEnabled=false;
      if(f.im){ const fr=Math.min(3,Math.floor((f.t/f.life)*4)), dir=f.dir||0;
        ctx.drawImage(f.im, fr*96, dir*96, 96, 96, Math.round(f.x)-48, Math.round(f.y)-76, 96, 96); }
    }
    else if(f.k==='ghost'&&below){ GD.drawActor(ctx,'player','dodge',f.dir,0,f.x,f.y,{alpha:0.3*(1-k),p:0.5}); }
    ctx.restore(); }
}
// ---------- 天气/氛围 ----------
const WEATHER = {qingshi:'rain',guandao:'leaf',shanzhai:'ember',dukou:'mist',jiuci:'snow'};
function mist(ctx,dt){ // 贴地的冷色薄雾，慢慢飘；青石镇略密，旧祠少一点以免冲淡庭院灯火
  const want=G.map&&G.map.id==='qingshi'?12:G.map&&G.map.id==='jiuci'?5:7;
  const M=G.mist||(G.mist=[]); if(M.length>want) M.length=want;
  while(M.length<want) M.push({x:Math.random()*(GD.W+400)-200,y:GD.H*(0.32+Math.random()*0.68),w:240+Math.random()*240,h:36+Math.random()*34,v:5+Math.random()*9,a:0.035+Math.random()*0.04});
  const am=G.map&&G.map.id==='qingshi'?2.6:2.1;
  const Q=GD.Q||0; if(Q>=2){ for(const m of M){ m.x+=m.v*dt; if(m.x>GD.W+m.w) m.x=-m.w; } return; } // 画质 2 档：不画雾
  const fno=(G.rt&&G.rt.frame)||0; if(Q>=1&&G._mistCv&&(fno&1)&&G._mistFr===fno-1&&G._mistMap===G.map.id){ for(const m of M){ m.x+=m.v*dt; if(m.x>GD.W+m.w) m.x=-m.w; } const cv=ctx.canvas; ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.imageSmoothingEnabled=false; ctx.drawImage(G._mistCv,0,0,cv.width,cv.height); ctx.restore(); return; }
  G._mistFr=fno; G._mistMap=G.map&&G.map.id;
  // Always paint mist on an offscreen layer, then punch water (qingshi) and character pixels so fog does not veil people.
  const wetMask=G.map&&G.map.id==='qingshi'&&G.map.tiles&&!GD.NO_WET_MASK;
  // 20261204g：雾层改半分辨率（480×270，雾本身是软的），清屏/抠人/合成像素量降到 1/4（R=2 时 1/16）
  const cv=ctx.canvas; if(!G._mistCv) G._mistCv=document.createElement('canvas'); const mc=G._mistCv, MF=0.5;
  if(mc.width!==GD.W*MF||mc.height!==GD.H*MF){ mc.width=GD.W*MF; mc.height=GD.H*MF; }
  const tc=mc.getContext('2d'); tc.setTransform(1,0,0,1,0,0); tc.clearRect(0,0,mc.width,mc.height); tc.setTransform(MF,0,0,MF,0,0); tc.imageSmoothingEnabled=true;
  tc.save(); for(const m of M){ m.x+=m.v*dt; if(m.x>GD.W+m.w) m.x=-m.w; tc.globalAlpha=m.a*am; tc.drawImage(SPR_MIST,m.x-m.w,m.y-m.h,m.w*2,m.h*2); } tc.restore();
  if(wetMask){ const Mp=G.map, Z=G.zoom||GD.ZOOM, T=32, VB=GD.viewBox(), i0=Math.max(0,Math.floor(VB.x0/T)), j0=Math.max(0,Math.floor(VB.y0/T)), i1=Math.min(Mp.w-1,Math.ceil(VB.x1/T)), j1=Math.min(Mp.h-1,Math.ceil(VB.y1/T));
    tc.save(); tc.globalCompositeOperation='destination-out'; tc.fillStyle='#000';
    for(let j=j0;j<=j1;j++) for(let i=i0;i<=i1;i++){ const t=Mp.tiles[j*Mp.w+i]; if(t===3||t===13){ if(GD.PJ.on){ const a=GD.proj(i*T,j*T), b=GD.proj((i+1)*T,(j+1)*T); tc.fillRect(Math.floor(a.X)-2,Math.floor(a.Y)-1,Math.ceil(b.X-a.X)+4,Math.ceil(b.Y-a.Y)+2); } else tc.fillRect(Math.floor((i*T-G.cam.x)*Z)-1,Math.floor((j*T-G.cam.y)*Z)-1,T*Z+2,T*Z+2); } }
    tc.restore(); }
  punchChars(tc,MF);
  ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.imageSmoothingEnabled=Q<1; ctx.drawImage(mc,0,0,cv.width,cv.height); ctx.restore(); ctx.imageSmoothingEnabled=false;
}
function weather(ctx,dt){
  const kind=WEATHER[G.map.id]; const W=G.weather; let want=kind==='mist'?14:kind==='snow'?90:kind==='petal'?52:36; if((GD.Q||0)>=2) want=want>>1;
  if(W.length>want) W.length=want;
  while(W.length<want) W.push({x:Math.random()*GD.W,y:Math.random()*GD.H,v:U.rnd(0.5,1),ph:Math.random()*7,leaf:Math.random()<0.35});
  ctx.save();
  for(const w of W){ w.ph+=dt;
    if(kind==='snow'){ w.y+=40*w.v*dt; w.x+=Math.sin(w.ph)*12*dt; ctx.fillStyle='rgba(240,240,250,0.8)'; ctx.fillRect(w.x,w.y,2*w.v+1,2*w.v+1); }
    else if(kind==='leaf'||kind==='petal'){ w.y+=(24+12*w.v)*dt; w.x+=(16+Math.sin(w.ph*2)*22)*dt;
      ctx.save(); ctx.translate(w.x,w.y); ctx.rotate(w.ph);
      const useLeaf=kind==='leaf'||w.leaf;
      if(useLeaf){ ctx.fillStyle='rgba(160,110,50,0.52)'; ctx.beginPath(); ctx.ellipse(0,0,5.5,2.3,0.15,0,7); ctx.fill(); }
      else { ctx.fillStyle='rgba(220,186,200,0.58)'; ctx.beginPath(); ctx.ellipse(0,0,5,2.2,0,0,7); ctx.fill(); ctx.fillStyle='rgba(200,140,150,0.35)'; ctx.beginPath(); ctx.ellipse(0,0,3,1.2,0,0,7); ctx.fill(); }
      ctx.restore(); }
    else if(kind==='ember'){ w.y-=30*w.v*dt; w.x+=Math.sin(w.ph*3)*10*dt; ctx.fillStyle='rgba(255,150,60,'+(0.4+0.4*Math.sin(w.ph*5))+')'; ctx.fillRect(w.x,w.y,2,2); }
    else if(kind==='mist'){ w.x+=12*w.v*dt; ctx.globalAlpha=0.12; ctx.drawImage(SPR_MIST,w.x-200,w.y-60,400,120); ctx.globalAlpha=1; }
    if(w.y>GD.H+10) w.y=-10; if(w.y<-10) w.y=GD.H+10; if(w.x>GD.W+200) w.x=-200; if(w.x<-200) w.x=GD.W;
  }
  ctx.restore();
}
// ==== 20261204g：斜俯投影（战斗策划方案 camera-plan-ref.md / 试做 camera-trial 并入）====
GD.HICLAMP_READBACK=false; GD.LITCAP_READBACK=false; // 20261204g：运行时禁止 CPU 读回路径（旧算法仅在手动改 true 时对照）
GD.PJ=GD.PJ||{on:true,k:0.77,p:0.45,foot:0.58,spriteScale:false,groundSmooth:false,band:1,pad:6,vig:{inner:0.40,outer:1.02,edge:0.68,corner:0.46,cornerR:0.62}};
// 世界坐标 → 舞台坐标（960×540）。投影开时走 GD.proj，关时是原来的 (x-镜头)*Z。界面（首领血条、热键栏避让等）统一用它。
// 当前画面能看到的世界范围（投影时是梯形的外接框）
GD.viewBox=function(){ const Z=G.zoom||GD.ZOOM, cx=G._cx!=null?G._cx:G.cam.x, cy=G._cy!=null?G._cy:G.cam.y;
  if(!(GD.PJ.on&&GD.PJ.Z)) return {x0:cx,y0:cy,x1:cx+GD.W/Z,y1:cy+GD.H/Z};
  const P=GD.PJ, top=GD.unprojY(0), bot=GD.unprojY(GD.H), sT=1+P.p*(0-P.Y0)/GD.H, half=GD.W/2/(P.Z*sT); return {x0:P.xc-half,y0:top,x1:P.xc+half,y1:bot}; };
GD.w2s=function(x,y){ if(GD.PJ.on&&GD.PJ.Z) return GD.proj(x,y); const Z=G.zoom||GD.ZOOM, cx=G._cx!=null?G._cx:G.cam.x, cy=G._cy!=null?G._cy:G.cam.y; return {X:(x-cx)*Z,Y:(y-cy)*Z,s:1}; };
GD.proj=function(x,y){ const P=GD.PJ, dy=y-P.yc; let den=1-P.p*P.k*P.Z*dy/GD.H; if(den<0.35) den=0.35; const s=1/den; return {X:P.X0+(x-P.xc)*P.Z*s, Y:P.Y0+P.k*P.Z*dy*s, s}; };
GD.unprojY=function(Y){ const P=GD.PJ, Yp=Y-P.Y0; return P.yc+Yp/(P.k*P.Z*(1+P.p*Yp/GD.H)); };
function pjAt(ctx,x,y,ground){ const R=GD.R||1, P=GD.PJ, q=GD.proj(x,y), z=P.spriteScale?P.Z*q.s:P.Z; const zy=ground?P.Z*q.s*P.k:z, zx=ground?P.Z*q.s:z;
  ctx.setTransform(R*zx,0,0,R*zy, Math.round(R*(q.X-x*zx)), Math.round(R*(q.Y-y*zy))); }
GD.pjAt=pjAt;
function pjPadGround(M){ const P=GD.PJ, T=32, pd=((GD.CAM&&GD.CAM.padTiles!=null)?GD.CAM.padTiles:(P.pad||0))*T, pt=((GD.CAM&&GD.CAM.padTopTiles!=null)?GD.CAM.padTopTiles:(pd/T))*T; // 补边格数与镜头边界共用 GD.CAM.padTiles / padTopTiles（北沿多补，头不出框）
  if(M._gpad&&M._gpad.pd===pd&&M._gpad.pt===pt&&M._gpad.src===M.ground) return M._gpad; // 20261204g：缓存（此前该行被注释吞掉，补边地面每帧重建——顿帧主因之一）
  const g=M.ground, c=document.createElement('canvas'); c.width=M.pw+2*pd; c.height=M.ph+pt+pd; const x=c.getContext('2d'); x.imageSmoothingEnabled=false;
  x.fillStyle='#070e18'; x.fillRect(0,0,c.width,c.height); x.drawImage(g,pd,pt);
  if(pd>0||pt>0){ const w=M.pw, h=M.ph, m=Math.min(pd,w,h), mt=Math.min(pt,h);
    // 四边镜像（边界那一格对称翻出去），四角双向镜像
    const mir=(sx,sy,sw,sh,dx,dy,fx,fy)=>{ if(sw<=0||sh<=0) return; x.save(); x.translate(dx+(fx?sw:0),dy+(fy?sh:0)); x.scale(fx?-1:1,fy?-1:1); x.drawImage(g,sx,sy,sw,sh,0,0,sw,sh); x.restore(); };
    mir(0,0,m,h,pd-m,pt,1,0); mir(w-m,0,m,h,pd+w,pt,1,0); mir(0,0,w,mt,pd,pt-mt,0,1); mir(0,h-m,w,m,pd,pt+h,0,1);
    mir(0,0,m,mt,pd-m,pt-mt,1,1); mir(w-m,0,m,mt,pd+w,pt-mt,1,1); mir(0,h-m,m,m,pd-m,pt+h,1,1); mir(w-m,h-m,m,m,pd+w,pt+h,1,1);
    // 越往外越暗（墨青），提示「走不过去」
    const band=(x0,y0,x1,y1,gx0,gy0,gx1,gy1)=>{ const gr=x.createLinearGradient(gx0,gy0,gx1,gy1); gr.addColorStop(0,'rgba(6,10,18,0.10)'); gr.addColorStop(1,'rgba(6,10,18,0.72)'); x.fillStyle=gr; x.fillRect(x0,y0,x1-x0,y1-y0); };
    if(pd>0){ band(0,0,pd,c.height,pd,0,0,0); band(pd+w,0,c.width,c.height,pd+w,0,c.width,0); band(pd,pt+h,pd+w,c.height,0,pt+h,0,c.height); }
    if(pt>0) band(pd,0,pd+w,pt,0,pt,0,0); }
  M._gpad={c,pd,pt,src:M.ground}; return M._gpad; }
GD.pjPadGround=pjPadGround;
function pjGround(ctx,M){ const R=GD.R||1, P=GD.PJ, H=GD.H, W=GD.W, bh=P.band||((GD.Q||0)>=2?2:1), GP=pjPadGround(M), pd=GP.pd, pt=GP.pt;
  ctx.save(); ctx.setTransform(R,0,0,R,0,0); ctx.imageSmoothingEnabled=!!P.groundSmooth; if(P.groundSmooth) ctx.imageSmoothingQuality='high';
  for(let Y=0;Y<H;Y+=bh){ const wy0=GD.unprojY(Y), wy1=GD.unprojY(Y+bh), s=1+P.p*(Y+bh/2-P.Y0)/H, half=W/2/(P.Z*s);
    const sx0=Math.max(-pd,P.xc-half), sx1=Math.min(M.pw+pd,P.xc+half), sy0=Math.max(-pt,wy0), sy1=Math.min(M.ph+pd,wy1); if(sx1<=sx0||sy1<=sy0) continue;
    const X0=P.X0+(sx0-P.xc)*P.Z*s, X1=P.X0+(sx1-P.xc)*P.Z*s;
    ctx.drawImage(GP.c,sx0+pd,sy0+pt,sx1-sx0,sy1-sy0,X0,Y,X1-X0,bh); }
  ctx.restore(); }
// ---------- 夜色光照 ----------
// 做法：低分辨率光照层（屏幕空间，1/2 分辨率）= 冷蓝环境色 + 暗角，再用 lighter 叠暖色/冷色光池；
// 整层 multiply 压到画面上，再用 lighter 加一点柔和光晕、screen 抬一层墨青（#122033）让黑不死。
const LIGHTCFG = { // amb: multiply 环境色（越小越暗）；lift: screen 抬黑色；vig: 暗角强度；glow: 光晕倍率
  qingshi:{amb:[60,66,98],lift:'#0e141e',vig:0.62,glow:1.12}, // 20261209 美术二 first-impression：环境再压暗，让主光（客栈）成为唯一焦点 // 环境少一点青，灯更暖，石板不那么平蓝
  guandao:{amb:[124,108,136],lift:'#1c1828',vig:0.45,glow:1.0}, // 黄昏
  shanzhai:{amb:[116,102,124],lift:'#24182c',vig:0.40,glow:0.86}, // 整体略提、火把光晕收，避免寨里太黑、火心炙爆
  dukou:{amb:[90,100,132],lift:'#101c28',vig:0.45,glow:1.0},
  jiuci:{amb:[126,130,160],lift:'#1c2838',vig:0.34,glow:1.32},
};
const WARM=[224,154,69], WARM2=[240,197,122], CHILL=[118,158,236];
const LC=document.createElement('canvas'); LC.width=480; LC.height=270; const LX=LC.getContext('2d');
// 20261204g：光晕/倒影/抬黑也画到半分辨率层 GLC，再一次 lighter 合到主画布（原来每盏灯一次全分辨率 lighter + 一次整屏 screen）
const GLC=document.createElement('canvas'); GLC.width=480; GLC.height=270; const GLX=GLC.getContext('2d');
const LCS=document.createElement('canvas'); LCS.width=240; LCS.height=135; const LXS=LCS.getContext('2d'); const GLCS=document.createElement('canvas'); GLCS.width=240; GLCS.height=135; const GLXS=GLCS.getContext('2d');
// 把人物轮廓从半分辨率层里抠掉（雾不罩人、光晕不把人头打爆 → 不再需要逐人高光压制）
function punchChars(tc,f){ const list=G._sortList||[], R=GD.R||1, Z=G.zoom||GD.ZOOM, cx=G._cx, cy=G._cy; if(!list.length||cx==null) return;
  tc.save(); tc.setTransform(f*Z,0,0,f*Z,-cx*f*Z,-cy*f*Z); tc.imageSmoothingEnabled=false; tc.globalCompositeOperation='destination-out'; tc.globalAlpha=1; const S=f/R;
  for(const it of list){ if(!it.body||!it.occlude) continue; if(it.M){ const m=it.M; tc.save(); tc.setTransform(m.a*S,m.b*S,m.c*S,m.d*S,m.e*S,m.f*S); maskOcc(it.occlude,tc); tc.restore(); } else maskOcc(it.occlude,tc); }
  tc.restore(); }
function mkLight(rgb){ const c=document.createElement('canvas'); c.width=c.height=128; const x=c.getContext('2d'); const g=x.createRadialGradient(64,64,0,64,64,64); const m=a=>`rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
  g.addColorStop(0,m(1)); g.addColorStop(0.18,m(0.66)); g.addColorStop(0.42,m(0.28)); g.addColorStop(0.7,m(0.07)); g.addColorStop(1,m(0)); x.fillStyle=g; x.fillRect(0,0,128,128); return c; }
const SPR_MIST=mkLight([150,178,220]), SPR_WARM=mkLight([226,112,38]), SPR_GLOW=mkLight([236,148,62]), SPR_CHILL=mkLight(CHILL);
let vigCache=null;
function vignette(w,h,k){ if(GD.PJ.on) return vignettePJ(w,h); if(vigCache&&vigCache.k===k&&vigCache.w===w) return vigCache.c; const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d');
  const g=x.createRadialGradient(w/2,h/2,h*0.36,w/2,h/2,h*1.05);
  g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(0.5,'rgba(8,12,20,0)'); g.addColorStop(1,'rgba(6,10,18,'+k+')');
  x.fillStyle=g; x.fillRect(0,0,w,h);
  for(const [cx,cy] of [[0,0],[w,0],[0,h],[w,h]]){ // 四角墨渍，水墨暗角
    const g2=x.createRadialGradient(cx,cy,0,cx,cy,h*0.58);
    g2.addColorStop(0,'rgba(8,12,22,'+(k*0.9)+')'); g2.addColorStop(0.5,'rgba(8,12,22,'+(k*0.28)+')'); g2.addColorStop(1,'rgba(8,12,22,0)');
    x.fillStyle=g2; x.fillRect(0,0,w,h);
  }
  vigCache={k,w,c}; return c; }
let vigPJ=null;
function vignettePJ(w,h){ const V=GD.PJ.vig, key=JSON.stringify(V)+w+'x'+h; if(vigPJ&&vigPJ.key===key) return vigPJ.c;
  const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); const cx=w/2, cy=h*GD.PJ.foot*0.92, R=Math.hypot(w/2,h/2);
  // 椭圆暗角：按屏宽拉伸，中心在主角略上；smoothstep 五段近似
  x.save(); x.translate(cx,cy); x.scale(w/h,1); const r=h*0.5*Math.SQRT2; const g=x.createRadialGradient(0,0,r*V.inner,0,0,r*V.outer);
  const st=[[0,0],[0.25,0.06],[0.5,0.25],[0.75,0.6],[1,1]]; for(const [t,a] of st) g.addColorStop(t,'rgba(6,8,16,'+(V.edge*a).toFixed(3)+')');
  x.fillStyle=g; x.fillRect(-w,-h,w*3,h*3); x.restore();
  for(const [qx,qy] of [[0,0],[w,0],[0,h],[w,h]]){ const g2=x.createRadialGradient(qx,qy,0,qx,qy,h*V.cornerR); g2.addColorStop(0,'rgba(6,8,16,'+V.corner+')'); g2.addColorStop(0.55,'rgba(6,8,16,'+(V.corner*0.3).toFixed(3)+')'); g2.addColorStop(1,'rgba(6,8,16,0)'); x.fillStyle=g2; x.fillRect(0,0,w,h); }
  vigPJ={key,c}; return c; }
const CANDLE_KINDS={gongzhuo:1,zhutai:1}; // 烛火：多点小光，不当灯笼用，避免供桌一圈发白
const LAMP_KINDS={lantern:1,brazier:1,stall:1,stall_blue:1,awning:1,incense:1,xianglu:1,gongzhuo:1,zhutai:1,gouhuo:1};
const PH_LAMP={lantern:[16,-60,130,1.3,'lamp'],brazier:[16,-34,140,1.4,'fire'],stall:[16,-58,110,1.15,'lamp'],incense:[16,-28,80,1.05,'fire']};
function lightKey(pr){ return (pr.kind==='stall'&&GD.stallTone(pr)==='blue')?'stall_blue':pr.kind; }
function buildLights(M){ // 地图的固定光源（世界像素坐标），每张图只算一次
  const out=[], spots=GD.LIGHTSPOTS||{};
  for(const pr of M.props){ const d=GD.PROPDEFS[pr.kind]; const bx=pr.x*T, by=(pr.y+pr.fh)*T; const n0=out.length;
    if(pr.kind==='well'){ // 月色落在水面，再给井沿一圈冷光，不和石板糊成一块
      // 井没有自发光：只在井口落一点很淡的月色
      out.push({x:bx+24,y:by-26,r:36,i:0.35,type:'chill',ph:Math.random()*7});
      out.push({x:bx+24,y:by-2,r:30,i:0.25,type:'chill',sq:0.55,ph:Math.random()*7});
      continue;
    }
    const key=(pr.img&&spots[pr.img])?pr.img:lightKey(pr); /* 20261209 美术二：变体图有自己的光点表（熄灯屋=空表） */ const himg=GD.propImg(pr); const hasImg=!!himg; const sp=hasImg&&(spots[key]||spots[pr.kind]); const ih=(himg&&(himg.naturalHeight||himg.height))||d.ih;
    if(sp&&sp.length){ const lamp=LAMP_KINDS[key]||LAMP_KINDS[pr.kind];
      if(CANDLE_KINDS[pr.kind]){ // 烛台/供桌：每点一小团暖光 + 整件物品一团很轻的地面溢光
        const cx=bx+(sp.reduce((a,q)=>a+q[0],0)/sp.length);
        out.push({x:cx,y:by-4,r:70+sp.length*4,i:0.55,type:'spill',sq:0.55,ph:Math.random()*7});
        for(const q of sp) out.push({x:bx+q[0],y:by-ih+q[1],r:34,i:0.5,type:'fire',ph:Math.random()*7});
        continue;
      }
      if(lamp) for(const q of sp) out.push({x:bx+q[0],y:by-6,r:105,i:1.15,type:'spill',sq:0.55,ph:Math.random()*7});
      for(const q of sp) out.push(lamp?{x:bx+q[0],y:by-ih+q[1],gy:by-4,r:130,i:1.4,type:pr.kind==='brazier'?'fire':'lamp',ph:Math.random()*7}:{x:bx+q[0],y:by-ih+q[1],r:34+Math.min(24,q[2]*0.28),i:q[2]>=100?0.9:0.7,type:'win',ph:Math.random()*7});
      if(pr.kind.startsWith('house')||pr.kind==='hall') out.push({x:bx+d.fw*16,y:by+10,r:d.fw*30,i:0.42,type:'spill',sq:0.6,ph:Math.random()*7}); // 屋里透出来洒在门前地上的光
    } else if(PH_LAMP[pr.kind]){ const q=PH_LAMP[pr.kind]; if(q[4]!=='win') out.push({x:bx+q[0],y:by-6,r:105,i:1.15,type:'spill',sq:0.55,ph:Math.random()*7}); out.push({x:bx+q[0],y:by+q[1],gy:by-4,r:q[2],i:q[3],type:q[4],ph:Math.random()*7}); }
    if(M.id==='guandao'&&(pr.kind==='brazier'||pr.kind==='gouhuo')){ // 20261204p：官道火边受光环压暗（火光环.md 方案2）：fire/lamp i 1.4→0.98，spill i 1.15→0.69，光晕 ×0.5
      for(let i=n0;i<out.length;i++){ const l=out[i]; if(l.type==='spill') l.i*=0.6; else if(l.type==='fire'||l.type==='lamp'){ l.i*=0.7; l.gm=0.5; } } }
    if(M.id==='jiuci'&&pr.kind==='lantern'){ const dim=pr.x>=28?0.55:0.8; for(let i=n0;i<out.length;i++) out[i].i*=dim; } // 旧祠右侧灯笼附近偏亮，东侧多压一些
  }
  if(GD.extraLights) GD.extraLights(M,out); // 20261209 美术二：按地图压灯/补主光/月光（js/data_scenefx.js）
  return out;
}
function flick(l,t){ const p=l.ph;
  if(l.type==='fire') return 1+0.14*Math.sin(t*9+p)+0.09*Math.sin(t*17.3+p*2)+0.05*Math.sin(t*31+p*3);
  if(l.type==='lamp') return 1+0.06*Math.sin(t*5.3+p)+0.04*Math.sin(t*12.1+p*2);
  if(l.type==='win') return 1+0.035*Math.sin(t*3.1+p)+0.02*Math.sin(t*8.7+p*2);
  return 1+0.03*Math.sin(t*3.1+p); }
const _hexC={}; function hexRGB(h){ if(_hexC[h]) return _hexC[h]; let x=h.replace('#',''); if(x.length===3) x=x.split('').map(c=>c+c).join(''); return _hexC[h]=[0,2,4].map(i=>parseInt(x.substr(i,2),16)); }
function lighting(ctx,cx,cy,Z,t){
  const id=G.map.id, st=G.s.q.main||0; let C=LIGHTCFG[id]||LIGHTCFG.qingshi;
  if(id==='qingshi'&&st>=13&&st<99) C={amb:[58,64,96],lift:'#0a1018',vig:0.66,glow:1.1}; /* 20261209 美术二 v2：比新基准更暗 */ // 顾家出事以后的夜更深
  const lights=G.map._lights||(G.map._lights=buildLights(G.map));
  const W=LC.width, H=LC.height, k=W/GD.W;
  // 20261204g：画质档 GD.Q（自动/?q=）：≥1 时光照图隔帧重算（灯火闪烁 30Hz），放大合成用最近邻
  const Q=GD.Q||0, fno=(G.rt&&G.rt.frame)||0, reuse=Q>=1&&!GD.pauseLoop&&!GD.LIGHT_LEGACY&&LC._key===id+'|'+st&&(fno&1)&&LC._fr===fno-1;
  if(reuse){ ctx.save(); ctx.imageSmoothingEnabled=false; ctx.globalCompositeOperation='multiply'; ctx.drawImage(LC,0,0,GD.W,GD.H); ctx.globalCompositeOperation='lighter'; ctx.drawImage(GLC,0,0,GD.W,GD.H); ctx.restore(); ctx.imageSmoothingEnabled=false; G._glowPunched=GD.GLOW_PUNCH!==false; return; }
  LC._key=id+'|'+st; LC._fr=fno;
  // 20261204g：画质 ≥1 档光照图在 240×135 上画（灯多的青石镇一屏 80+ 盏），再平滑放大到 480×270
  const small=Q>=1&&!GD.LIGHT_LEGACY, LXt=small?LXS:LX, Wt=small?LCS.width:W, Ht=small?LCS.height:H, kt=Wt/GD.W;
  LXt.globalCompositeOperation='source-over'; LXt.globalAlpha=1; LXt.fillStyle='rgb('+C.amb[0]+','+C.amb[1]+','+C.amb[2]+')'; LXt.fillRect(0,0,Wt,Ht);
  LXt.globalCompositeOperation='lighter';
  const vis=[]; const m=40;
  for(const l of lights){ const _q=GD.PJ.on?GD.proj(l.x,l.y):null; const sx=_q?_q.X:(l.x-cx)*Z, sy=_q?_q.Y:(l.y-cy)*Z, rr=l.r*Z*(_q?_q.s:1); if(sx<-rr-m||sx>GD.W+rr+m||sy<-rr-m||sy>GD.H+rr+m) continue; const f=flick(l,t); vis.push([l,sx,sy,rr,f]);
    let a=l.i*f, rr2=rr; if(id==='shanzhai'&&(l.type==='fire'||l.type==='lamp')){ a=Math.min(a,0.88); rr2=rr*0.88; } // 寨里火把：收峰值、略缩小半径，避免心部炙爆
    const sq=l.sq||1, spr=l.type==='chill'?SPR_CHILL:SPR_WARM; LXt.globalAlpha=Math.min(1,a); LXt.drawImage(spr,(sx-rr2)*kt,(sy-rr2*sq)*kt,rr2*2*kt,rr2*2*sq*kt); if(a>1 && id!=='shanzhai'){ const r2=rr*0.7; LXt.globalAlpha=Math.min(1,a-1); LXt.drawImage(spr,(sx-r2)*kt,(sy-r2*sq)*kt,r2*2*kt,r2*2*sq*kt); } }
  // 不再给主角/首领脚下铺冷色光斑（像选中光圈，把接触影冲掉）
  LXt.globalAlpha=1; LXt.globalCompositeOperation='source-over'; LXt.drawImage(vignette(Wt,Ht,C.vig),0,0);
  if(GD.LIGHT_LEGACY){ // 旧做法（对照用）：整屏 screen 抬黑 + 每盏灯全分辨率 lighter
  ctx.save(); ctx.imageSmoothingEnabled=true; // 只对低分辨率光照图本身平滑；画完立刻关，避免后续角色/UI 被双线性放大
  ctx.globalCompositeOperation='multiply'; ctx.drawImage(LC,0,0,GD.W,GD.H);
  ctx.globalCompositeOperation='screen'; ctx.fillStyle=C.lift; ctx.fillRect(0,0,GD.W,GD.H);
  ctx.globalCompositeOperation='lighter';
  for(const [l,sx,sy,rr,f] of vis){ if(l.type==='chill'){ const sq=l.sq||1, r2=rr*0.7; ctx.globalAlpha=0.2*C.glow*f; ctx.drawImage(SPR_CHILL,sx-r2,sy-r2*sq,r2*2,r2*2*sq); continue; } if(l.type==='spill'){ const sq=l.sq||1, r2=rr*0.9; ctx.globalAlpha=0.36*C.glow*f*Math.min(1,(l.i||1)/1.15); ctx.drawImage(SPR_GLOW,sx-r2,sy-r2*sq,r2*2,r2*2*sq); continue; } const g=(l.type==='win'?0.22:0.55)*C.glow*f*(l.gm!=null?l.gm:1), r2=rr*(l.type==='win'?0.75:0.62); ctx.globalAlpha=g; ctx.drawImage(SPR_GLOW,sx-r2,sy-r2,r2*2,r2*2); }
  for(const [l,sx,sy,rr,f] of vis){ if(l.type!=='lamp'&&l.type!=='fire') continue; const gx=sx, gy=(GD.PJ.on?GD.proj(l.x,l.gy).Y:(l.gy-cy)*Z)+22*Z; ctx.globalAlpha=0.34*C.glow*f*Math.min(1,(l.i||1)/1.4); ctx.drawImage(SPR_GLOW,gx-14*Z,gy-40*Z,28*Z,90*Z); } // 湿石板上的灯笼倒影
  ctx.restore(); ctx.imageSmoothingEnabled=false;
  } else {
  // 20261204g：screen(b·a, L) = b·a·(1−L) + L —— 把 (1−L) 乘进光照图，L 与光晕一起放进半分辨率 GLC，主画布只做两次整屏合成
  const Lc=hexRGB(C.lift); LXt.globalCompositeOperation='multiply'; LXt.fillStyle='rgb('+(255-Lc[0])+','+(255-Lc[1])+','+(255-Lc[2])+')'; LXt.fillRect(0,0,Wt,Ht); LXt.globalCompositeOperation='source-over';
  if(small){ LX.setTransform(1,0,0,1,0,0); LX.globalAlpha=1; LX.globalCompositeOperation='copy'; LX.imageSmoothingEnabled=true; LX.drawImage(LCS,0,0,W,H); LX.globalCompositeOperation='source-over'; }
  const g=small?GLXS:GLX; g.setTransform(1,0,0,1,0,0); g.globalCompositeOperation='source-over'; g.globalAlpha=1; g.clearRect(0,0,Wt,Ht); g.setTransform(kt,0,0,kt,0,0); g.imageSmoothingEnabled=true; g.globalCompositeOperation='lighter';
  for(const [l,sx,sy,rr,f] of vis){ if(l.type==='chill'){ const sq=l.sq||1, r2=rr*0.7; g.globalAlpha=0.2*C.glow*f; g.drawImage(SPR_CHILL,sx-r2,sy-r2*sq,r2*2,r2*2*sq); continue; } if(l.type==='spill'){ const sq=l.sq||1, r2=rr*0.9; g.globalAlpha=0.36*C.glow*f*Math.min(1,(l.i||1)/1.15); g.drawImage(SPR_GLOW,sx-r2,sy-r2*sq,r2*2,r2*2*sq); continue; } const ga=(l.type==='win'?0.22:0.55)*C.glow*f*(l.gm!=null?l.gm:1), r2=rr*(l.type==='win'?0.75:0.62); g.globalAlpha=ga; g.drawImage(SPR_GLOW,sx-r2,sy-r2,r2*2,r2*2); }
  for(const [l,sx,sy,rr,f] of vis){ if(l.type!=='lamp'&&l.type!=='fire') continue; const gx=sx, gy=(GD.PJ.on?GD.proj(l.x,l.gy).Y:(l.gy-cy)*Z)+22*Z; g.globalAlpha=0.34*C.glow*f*Math.min(1,(l.i||1)/1.4); g.drawImage(SPR_GLOW,gx-14*Z,gy-40*Z,28*Z,90*Z); } // 湿石板上的灯笼倒影
  g.globalAlpha=1; if(small){ GLX.setTransform(1,0,0,1,0,0); GLX.globalAlpha=1; GLX.globalCompositeOperation='copy'; GLX.imageSmoothingEnabled=true; GLX.drawImage(GLCS,0,0,W,H); GLX.globalCompositeOperation='source-over'; }
  if(vis.length&&GD.GLOW_PUNCH!==false) punchChars(GLX,k);
  GLX.setTransform(1,0,0,1,0,0); GLX.globalCompositeOperation='lighter'; GLX.fillStyle=C.lift; GLX.fillRect(0,0,W,H); GLX.globalCompositeOperation='source-over';
  ctx.save(); ctx.imageSmoothingEnabled=Q<1; ctx.globalCompositeOperation='multiply'; ctx.drawImage(LC,0,0,GD.W,GD.H);
  ctx.globalCompositeOperation='lighter'; ctx.drawImage(GLC,0,0,GD.W,GD.H); ctx.restore(); ctx.imageSmoothingEnabled=false; G._glowPunched=GD.GLOW_PUNCH!==false;
  }
  G._litFire = vis.some(v=>v[0]&&(v[0].type==='fire'||v[0].type==='lamp'));
}
// 20261204e：遮罩画布记录实际绘制范围，避免每人整框 getImageData
const MREC={on:false,full:false,x0:0,y0:0,x1:0,y1:0};
function hookMaskCtx(c){
  const P=CanvasRenderingContext2D.prototype, di=P.drawImage;
  c.drawImage=function(img){ if(MREC.on){ let dx,dy,dw,dh; const n=arguments.length, iw=img.naturalWidth||img.width, ih=img.naturalHeight||img.height;
      if(n>=9){ dx=arguments[5]; dy=arguments[6]; dw=arguments[7]; dh=arguments[8]; } else if(n>=5){ dx=arguments[1]; dy=arguments[2]; dw=arguments[3]; dh=arguments[4]; } else { dx=arguments[1]; dy=arguments[2]; dw=iw; dh=ih; }
      const m=this.getTransform(); for(const [px,py] of [[dx,dy],[dx+dw,dy],[dx,dy+dh],[dx+dw,dy+dh]]){ const X=m.a*px+m.c*py+m.e, Y=m.b*px+m.d*py+m.f; if(X<MREC.x0)MREC.x0=X; if(X>MREC.x1)MREC.x1=X; if(Y<MREC.y0)MREC.y0=Y; if(Y>MREC.y1)MREC.y1=Y; }
      if(this.shadowBlur||this.filter&&this.filter!=='none') MREC.full=true; }
    return di.apply(this,arguments); };
  for(const k of ['fill','fillRect','stroke','strokeRect','fillText','strokeText','putImageData']){ const f=P[k]; c[k]=function(){ if(MREC.on) MREC.full=true; return f.apply(this,arguments); }; }
  return c; }
// 20261204g：人物高光压制改成纯 GPU 合成（不再 getImageData/putImageData 读回主画布）。
// 主画布读回会让 GPU 管线每帧强制同步，Windows 独显/核显上表现为周期性「卡一下」；Chrome 还可能因频繁读回把整张画布降级成软件渲染。
// 做法：把人物所在矩形拷到临时画布 T（GPU→GPU），T = 0.55·原色 + 49.5（与原软膝 knee=110→cap=190 同一条直线），
// 只保留人物轮廓（destination-in），再用 darken 盖回主画布：结果 = min(原色, 0.55·原色+49.5) —— 亮于 110 的通道按原曲线压下，暗部不变。
// 与原版差异：原版按 RGB 最大通道等比缩（保色相），这里逐通道压，暖色高光会略微偏淡一点。GD.HICLAMP_READBACK=true 可切回旧算法对照。
const HIC={T:document.createElement('canvas'),M:document.createElement('canvas')};
// 20261204r（品质 q 抽查 §6）：火边月白衣 L* 到 94–98，原因：①GLOW_PUNCH 打开时 _glowPunched=true，这一步整段被跳过；②营地中心离火 >reach 时 nearestCharLight 为空也跳过。
// 改：HICLAMP_FORCE=true（不管 punch 都压）、主角总是参与（HICLAMP_PLAYER）、膝点 110→150 只压高光不动中间调、上限 190→168（≈L*68.5）。
GD.HICLAMP_KNEE=150; GD.HICLAMP_CAP=168; GD.HICLAMP_MINW=0.22; GD.HICLAMP_PLAYER=true; GD.HICLAMP_FORCE=true; GD.HICLAMP_LOW=!/[?&]hicsoft=1\b/.test(location.search); /* 20261204s：桌面也走硬封顶（不再把主画布拷进 T 再 multiply/lighter 合成，品质 r 审：镇上每帧 hiclamp 5ms）；?hicsoft=1 回到 r 的软膝点算法对照 */ // 触屏走低精度硬封顶（见 clampBox）
function clampCharHighlightsGPU(ctx,cx,cy,Z){
  const list=G._sortList||[]; if(!list.length) return;
  const R=GD.R||1, cv=ctx.canvas, W=cv.width, H=cv.height, knee=GD.HICLAMP_KNEE, cap=GD.HICLAMP_CAP, sl=(cap-knee)/(255-knee), off=knee*(1-sl);
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; const items=[];
  for(const it of list){ if(!it.body||!it.occlude||it.ax==null) continue;
    { const isP=GD.HICLAMP_PLAYER&&G.p&&it.ax===G.p.x&&it.ay===G.p.y; const nl=nearestCharLight(it.ax,it.ay); if(!isP&&(!nl||nl.w<GD.HICLAMP_MINW)) continue; } /* 20261204r：主角在任何有火/灯的画面里都压（营地中心离火 4 格时 nearestCharLight 为空，月白衣仍到 L*73） */ // 只压离火/灯近的人（远处的人本来就不会过曝）
    const _q=GD.PJ.on?GD.proj(it.ax,it.ay):{X:(it.ax-cx)*Z,Y:(it.ay-cy)*Z}; const bx0=Math.floor(_q.X*R-60*Z*R), by0=Math.floor(_q.Y*R-140*Z*R), bx1=bx0+Math.ceil(120*Z*R), by1=Math.ceil(_q.Y*R+10*Z*R);
    if(bx1<0||by1<0||bx0>W||by0>H) continue; items.push({its:[it],x0:bx0,y0:by0,x1:bx1,y1:by1}); }
  if(!items.length) return;
  // 20261204r（手机性能）：不再把所有人并成一个大框（主角 + 远处火边的人会并成近全屏读回），按人分框，框相交才合并
  for(let k=0;k<items.length;k++){ for(let j=k+1;j<items.length;j++){ const a=items[k], b=items[j]; if(a.x0<b.x1&&b.x0<a.x1&&a.y0<b.y1&&b.y0<a.y1){ a.its.push(...b.its); a.x0=Math.min(a.x0,b.x0); a.y0=Math.min(a.y0,b.y0); a.x1=Math.max(a.x1,b.x1); a.y1=Math.max(a.y1,b.y1); items.splice(j,1); j=k; } } }
  for(const B of items) clampBox(ctx,cv,B.its,Math.max(0,B.x0),Math.max(0,B.y0),Math.min(W,B.x1),Math.min(H,B.y1),R,Z,cx,cy,sl,off);
}
function clampBox(ctx,cv,items,x0,y0,x1,y1,R,Z,cx,cy,sl,off){ const cap=GD.HICLAMP_CAP; const w=x1-x0, h=y1-y0; if(w<2||h<2) return;
  const T=HIC.T, M=HIC.M; if(T.width<w||T.height<h){ T.width=M.width=Math.max(T.width,w); T.height=M.height=Math.max(T.height,h); }
  const tx=T.getContext('2d'), mx=M.getContext('2d'); const C=GD.LIGHTING_CHAR, prev=C&&C.off; if(C) C.off=true;
  mx.setTransform(1,0,0,1,0,0); mx.globalCompositeOperation='source-over'; mx.clearRect(0,0,w,h); mx.imageSmoothingEnabled=false;
  for(const it of items){ if(GD.PJ.on&&it.M){ const m=it.M; mx.setTransform(m.a,m.b,m.c,m.d,m.e-x0,m.f-y0); } else mx.setTransform(R*Z,0,0,R*Z,-cx*R*Z-x0,-cy*R*Z-y0); it.occlude(mx); }
  if(C) C.off=prev;
  if(GD.HICLAMP_LOW){ // 20261204r 手机低精度路径：不读回主画布（读回会把整帧 GPU 工作压到主线程，手机模拟每帧 +15ms），改成按人形遮罩硬封顶到 cap（只压 >cap 的像素，cap 以下不变）
    const c=Math.round(cap); mx.setTransform(1,0,0,1,0,0); mx.globalCompositeOperation='source-in'; mx.fillStyle='rgb('+c+','+c+','+c+')'; mx.fillRect(0,0,w,h); mx.globalCompositeOperation='source-over';
    ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha=1; ctx.globalCompositeOperation='darken'; ctx.imageSmoothingEnabled=false; ctx.drawImage(M,0,0,w,h,x0,y0,w,h); ctx.restore(); return; }
  tx.setTransform(1,0,0,1,0,0); tx.globalAlpha=1; tx.globalCompositeOperation='copy'; tx.drawImage(cv,x0,y0,w,h,0,0,w,h);
  const g=Math.round(sl*255), o=Math.round(off);
  tx.globalCompositeOperation='multiply'; tx.fillStyle='rgb('+g+','+g+','+g+')'; tx.fillRect(0,0,w,h);
  tx.globalCompositeOperation='lighter'; tx.fillStyle='rgb('+o+','+o+','+o+')'; tx.fillRect(0,0,w,h);
  tx.globalCompositeOperation='destination-in'; tx.drawImage(M,0,0,w,h,0,0,w,h); tx.globalCompositeOperation='source-over';
  ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha=1; ctx.globalCompositeOperation='darken'; ctx.imageSmoothingEnabled=false; ctx.drawImage(T,0,0,w,h,x0,y0,w,h); ctx.restore();
}
function clampCharHighlights(ctx,cx,cy,Z){
  if(!GD.HICLAMP_READBACK){ if(G._litFire) clampCharHighlightsGPU(ctx,cx,cy,Z); return; }
  // After full-screen lighting/glow, clamp character pixels back to ~225 so near-fire faces do not blow to >=235.
  // Only touches actor silhouettes (occlude), and only the screen boxes around those actors (no full-canvas readback).
    if(!G._litFire) return;
  const list=G._sortList||[]; if(!list.length) return;
  const R=GD.R||1, cv=ctx.canvas, W=cv.width, H=cv.height, cap=190, knee=110;
  const boxes=[];
  for(const it of list){
    if(!it.body||!it.occlude||it.ax==null) continue;
    const lw=120, lh=140;
    const _q=GD.PJ.on?GD.proj(it.ax,it.ay):{X:(it.ax-cx)*Z,Y:(it.ay-cy)*Z}; let sx=Math.floor(_q.X*R - lw*0.5*Z*R);
    let sy=Math.floor(_q.Y*R - lh*Z*R);
    let sw=Math.ceil(lw*Z*R), sh=Math.ceil(lh*Z*R);
    if(sx<0){ sw+=sx; sx=0; } if(sy<0){ sh+=sy; sy=0; }
    if(sx+sw>W) sw=W-sx; if(sy+sh>H) sh=H-sy;
    if(sw>1&&sh>1) boxes.push({sx,sy,sw,sh,it});
  }
  if(!boxes.length) return;
  if(!G._hiCv) G._hiCv=document.createElement('canvas');
  const mc=G._hiCv; let needW=384, needH=384; for(const b of boxes){ if(b.sw>needW) needW=b.sw; if(b.sh>needH) needH=b.sh; } // 高分辨率窗口（R=2）下框比 384 大，缓冲不够会只修到头顶一角，身体仍过曝
  if(mc.width<needW||mc.height<needH){ mc.width=needW; mc.height=needH; }
  const mx=mc.__ctx||(mc.__ctx=hookMaskCtx(mc.getContext('2d',{willReadFrequently:true})));
  const C=GD.LIGHTING_CHAR, prev=C&&C.off; if(C) C.off=true;
  // 20261204e：先逐人取轮廓遮罩（CPU 小画布），再把相邻的人合并成少数几个矩形，每个矩形只读回/写回主画布一次。
  // 每个像素被几个轮廓覆盖就压几次（同一函数，顺序无关），与逐人读回写回逐像素等价；主画布 GPU 读回次数从“每人一次”降到 1~2 次。
  const ms=[];
  for(const b of boxes){
    const tw=Math.min(b.sw,mc.width), th=Math.min(b.sh,mc.height);
    mx.setTransform(1,0,0,1,0,0); mx.clearRect(0,0,tw,th);
    if(GD.PJ.on&&b.it.M){ const m=b.it.M; mx.setTransform(m.a,m.b,m.c,m.d,m.e-b.sx,m.f-b.sy); } else mx.setTransform(R*Z,0,0,R*Z,-cx*R*Z-b.sx,-cy*R*Z-b.sy);
    mx.imageSmoothingEnabled=false;
    MREC.on=true; MREC.full=false; MREC.x0=1e9; MREC.y0=1e9; MREC.x1=-1e9; MREC.y1=-1e9;
    try{ b.it.occlude(mx); } finally{ MREC.on=false; }
    // 只读回实际画到的范围（按 drawImage 目标矩形经当前变换后的外接框，+2 像素余量；画了别的图元就退回整框）
    let qx0=0,qy0=0,qx1=tw,qy1=th;
    if(!MREC.full){ qx0=Math.max(0,Math.floor(MREC.x0)-2); qy0=Math.max(0,Math.floor(MREC.y0)-2); qx1=Math.min(tw,Math.ceil(MREC.x1)+2); qy1=Math.min(th,Math.ceil(MREC.y1)+2); }
    if(qx1<=qx0||qy1<=qy0) continue;
    const qw=qx1-qx0, qh=qy1-qy0;
    const mask=mx.getImageData(qx0,qy0,qw,qh).data;
    let x0=qw,y0=qh,x1=-1,y1=-1;
    for(let yy=0;yy<qh;yy++){ const row=yy*qw*4; for(let xx=0;xx<qw;xx++){ if(mask[row+xx*4+3]>=16){ if(xx<x0)x0=xx; if(xx>x1)x1=xx; if(yy<y0)y0=yy; if(yy>y1)y1=yy; } } }
    if(x1<0) continue;
    ms.push({mask,tw:qw,ox:b.sx+qx0,oy:b.sy+qy0,x0:b.sx+qx0+x0,y0:b.sy+qy0+y0,x1:b.sx+qx0+x1+1,y1:b.sy+qy0+y1+1});
  }
  const groups=[];
  for(const m of ms){
    let g=null;
    for(const q of groups){ const ux0=Math.min(q.x0,m.x0), uy0=Math.min(q.y0,m.y0), ux1=Math.max(q.x1,m.x1), uy1=Math.max(q.y1,m.y1);
      if((ux1-ux0)*(uy1-uy0) <= 1.35*(q.area+(m.x1-m.x0)*(m.y1-m.y0))){ g=q; q.x0=ux0; q.y0=uy0; q.x1=ux1; q.y1=uy1; q.area+=(m.x1-m.x0)*(m.y1-m.y0); q.ms.push(m); break; } }
    if(!g) groups.push({x0:m.x0,y0:m.y0,x1:m.x1,y1:m.y1,area:(m.x1-m.x0)*(m.y1-m.y0),ms:[m]});
  }
  for(const g of groups){
    const gw=g.x1-g.x0, gh=g.y1-g.y0;
    const img=ctx.getImageData(g.x0,g.y0,gw,gh), d=img.data;
    let changed=false;
    for(const m of g.ms){ const mask=m.mask, tw=m.tw;
      for(let Y=m.y0;Y<m.y1;Y++){ const mrow=(Y-m.oy)*tw, drow=(Y-g.y0)*gw; for(let X=m.x0;X<m.x1;X++){
        if(mask[(mrow+X-m.ox)*4+3]<16) continue;
        const i=(drow+X-g.x0)*4;
        const mm=Math.max(d[i],d[i+1],d[i+2]);
        if(mm>knee){ const m2=knee+(mm-knee)*(cap-knee)/(255-knee), k=m2/mm; d[i]*=k; d[i+1]*=k; d[i+2]*=k; changed=true; } } } } // 软膝压缩：亮部整体往下收，不是一刀切成平白（白衣服在灯笼下才不发白）
    // 只写回各人自己的轮廓矩形（与原先逐人写回的范围完全相同；避免合并矩形里的半透明像素被读写一圈产生舍入差）
    if(changed) for(const m of g.ms) ctx.putImageData(img,g.x0,g.y0,m.x0-g.x0,m.y0-g.y0,m.x1-m.x0,m.y1-m.y0);
  }
  if(C) C.off=prev;
}
// ---------- 指引 ----------
function goalPoint(){
  const s=G.s; const q=s.track&&s.q[s.track]?s.track:'main'; const goal=G.questGoal(q); if(!goal) return null;
  if(goal[0]===G.map.id) return {x:goal[1]*T,y:goal[2]*T,here:true};
  const ex=GD.routeExit(G.map.id,goal[0]); if(!ex) return null; return {x:(ex.x+ex.w/2)*T,y:(ex.y+ex.h/2)*T,here:false};
}
G.goalPoint=goalPoint;
function drawGuide(ctx,cx,cy,Z){
  const gp=goalPoint(); if(!gp) return; const _q=GD.PJ.on?GD.proj(gp.x,gp.y):null; const sx=_q?_q.X:(gp.x-cx)*Z, sy=_q?_q.Y:(gp.y-cy)*Z; const t=performance.now()/1000;
  if(sx>20&&sx<GD.W-20&&sy>40&&sy<GD.H-20){ if(Math.hypot(gp.x-G.p.x,gp.y-G.p.y)<50) return; ctx.save(); ctx.translate(sx,sy-58*Z+Math.sin(t*4)*4); ctx.fillStyle='#ffd25a'; ctx.strokeStyle='#4a3000'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(-9,-12); ctx.lineTo(9,-12); ctx.lineTo(0,2); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); return; }
  const mx=GD.W/2, my=GD.H/2, a=Math.atan2(sy-my,sx-mx); const rx=GD.W/2-40, ry=GD.H/2-40; const k=Math.min(rx/Math.abs(Math.cos(a)||1e-6),ry/Math.abs(Math.sin(a)||1e-6));
  ctx.save(); ctx.translate(mx+Math.cos(a)*k,my+Math.sin(a)*k); ctx.rotate(a); ctx.globalAlpha=0.8+0.2*Math.sin(t*5); ctx.fillStyle='#ffd25a'; ctx.strokeStyle='#4a3000'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(16,0); ctx.lineTo(-8,-11); ctx.lineTo(-3,0); ctx.lineTo(-8,11); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}
// ---------- 主绘制 ----------
// 世界层按 G.zoom 放大（HUD 是 DOM，不受影响）；逻辑坐标仍是 960×540，画布实际分辨率 GD.R 倍（main.js fit）。
const SPRITE_BASE = {npc:'idle'};
// 角色立体感：脚底阴影 / 受光 / 边缘光 / 环境遮蔽。一处调参，不改精灵 PNG。
GD.LIGHTING_CHAR = {
  off:false,
  // 1) 脚下接触阴影
  bodyFrac:0.30,     // 身宽 ≈ 帧宽 × 此值
  shadowW:0.90,      // 主阴影宽度 / 身宽
  shadowFlat:0.35,   // 主阴影扁比（高/宽）
  shadowA:0.56,      // 主阴影中心 alpha（石板路上也要看得出）
  contactS:0.42,     // 接触点相对主阴影的尺寸
  contactA:0.72,     // 接触点更深
  shadowOff:8,       // 背离光源的最大偏移（世界像素）
  // 2) 受光（source-atop，保持硬边像素）
  lightReach:1.05,   // 参与的最大距离 = 光源 r × 此值
  darkA:0.38,        // 背光侧压暗（略收，避免去掉抬亮后变剪影）
  litA:0.34,         // 受光侧暖色（营火/灯笼要吃进衣服）
  // 3) 边缘光（只在靠近光源时，1px）
  rimNear:130,
  rimA:0.78,
  rimWarm:[255,196,120],
  rimCool:[160,200,230],
  edgeA:0,           // 外侧 1px 暗边（纸片感来源，flat-research#1）：0=关
  // 4) 环境遮蔽：脚下地面略暗
  aoA:0.22,
  aoS:1.25,
  // ---- 复审1：方向光 / 拉长脚影 ----
  relitK:0.45,       // 重绘（relit）精灵自带明暗，代码受光/背光分色强度 × 此值
  fixedLight:[-0.62,-0.78],  // 无光源时的固定光（左上方）；影向右下
  shLenNear:1.25, shLenFar:2.2, // 影半长 = 身宽影半径 × 此值（近光→远光）
  shWidth:0.52,       // 影半宽 / 影半径
  shFarFade:0.35,     // 离光越远越淡
  shNearBoost:0.55,   // 近火/灯时影更深，抵消地面光斑
  shStoneBoost:1.3,   // 青石板/碎石路上加深
  shStart:0.50,       // 影心沿影向偏移（占半长）
  aggReach:1.5,      // 受光：光源影响距离 = r × 此值
  moonA:0.20,         // 无灯时的月光受光强度（冷色）
  addA:0.52,          // 受光侧加性提亮（深色衣服也吃光）
  backA:0.50,         // 背光侧冷色压暗
  rimBaseA:0.18,      // 受光侧 1px 边缘光（轮廓内侧；无灯时偏冷）
  rimLightA:0.22,     // 近灯时再加（上限见 rimMax：暗色角色近火时不能出现 L>160 的亮边）
  rimMax:0.34,
  rimInside:true,     // 边缘光画在轮廓内侧（false=旧的外侧）
  outlineA:0.55,      // 精灵自带近黑描边 → 用主色压暗 50% 的颜色覆盖（内侧轮廓 1px）；0=关
  outlineDark:0.50,   // 主色压暗比例（0.40~0.55）
  headLiftA:0.07,     // 头部 lighter 提亮（头亮）
  footDarkA:0.24,     // 脚部压暗（脚暗，腰→脚渐变）
  silShadow:true,
  contactPostA:0.38, // 接触芯在光照后再压（multiply），已收窄减淡
  silA:0.40,          // 轮廓影基础 alpha
  silLenNear:0.40, silLenFar:0.78, // 轮廓影竖向长度（占身高，近光→远光）
  silMinFlat:0.20,    // 最短（光在正上方附近时）
  // 20261204g 斜俯投影下的人物影子（缓解「人站在侧墙上」）：影子方向大部分跟统一的月光走（左上→影向右下），只留一点灯的方向；
  // 轮廓影缩短，并按地面纵压 k 一起压扁，和地面在同一个平面上
  pjUnify:0.75, pjLen:0.55, pjSilA:0.85,
};

function charBodyW(lookId){
  const look=GD.LOOKS[lookId]||{}; const sc=(GD.VOL2&&GD.VOL2.scale)?(look.scale||1):(look.scaleOld||1);
  let frac=GD.LIGHTING_CHAR.bodyFrac; if(look.beast) frac=0.42;
  return {look,sc,bw:(look.fw||48)*frac*sc};
}
function nearestCharLight(x,y){
  const C=GD.LIGHTING_CHAR; if(!G.map) return null;
  if(!G.map._lights) G.map._lights=buildLights(G.map);
  let best=null, bestS=-1;
  const cy=y-22;
  for(const l of G.map._lights){
    if(l.type!=='fire'&&l.type!=='lamp') continue;
    const dx=l.x-x, dy=l.y-cy, dist=Math.hypot(dx,dy), reach=(l.r||130)*C.lightReach;
    if(dist>reach) continue;
    const w=Math.max(0,1-dist/reach)*Math.min(1,(l.i||1)/1.4);
    if(w>bestS){ bestS=w; best={l,dist,ang:Math.atan2(dy,dx),w:Math.min(1,w),warm:l.type==='fire'||l.type==='lamp'}; }
  }
  return best;
}

function actorShadowV1(ctx,lookId,x,y,o){
  if(!GD.IMG['spr_'+lookId]) return;
  const C=GD.LIGHTING_CHAR, {sc,bw}=charBodyW(lookId);
  const z=(o&&o.z)||0;
  const rx=Math.max(6,bw*C.shadowW/2), ry=Math.max(2.2,rx*C.shadowFlat);
  let ox=0, oy=0, aMul=z>0?Math.max(0.4,1-z/90):1;
  if(!C.off){ const L=nearestCharLight(x,y);
    if(L&&L.w>0.05){ const len=C.shadowOff*L.w*(z>0?0.5:1); ox=-Math.cos(L.ang)*len; oy=-Math.sin(L.ang)*len*0.35; } }
  const gx=x+ox, gy=y+1+oy;
  ctx.save(); ctx.imageSmoothingEnabled=false;
  // 4) 环境遮蔽：贴地略大、略淡的暗斑，和地面衔接
  if(!C.off){ const ao=ctx.createRadialGradient(x,y+1,0,x,y+1,rx*C.aoS);
    ao.addColorStop(0,'rgba(0,0,0,'+(C.aoA*aMul).toFixed(3)+')'); ao.addColorStop(0.6,'rgba(0,0,0,'+(C.aoA*0.4*aMul).toFixed(3)+')'); ao.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=ao; ctx.beginPath(); ctx.ellipse(x,y+1,rx*C.aoS,ry*C.aoS,0,0,7); ctx.fill(); }
  // 1) 主阴影：径向渐变软边椭圆，背离光源
  if(C.off){ ctx.fillStyle='rgba(0,0,0,0.38)'; ctx.beginPath(); ctx.ellipse(x,y+1,13*sc,5*sc,0,0,7); ctx.fill(); }
  else { const g=ctx.createRadialGradient(gx,gy,0,gx,gy,rx);
    g.addColorStop(0,'rgba(0,0,0,'+(C.shadowA*aMul).toFixed(3)+')'); g.addColorStop(0.55,'rgba(0,0,0,'+(C.shadowA*0.45*aMul).toFixed(3)+')'); g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g; ctx.beginPath(); ctx.ellipse(gx,gy,rx,ry,0,0,7); ctx.fill();
    // 更小更深的接触点（落在脚底，不跟长阴影走太远）
    const cx=x+ox*0.25, cy=y+1, crx=rx*C.contactS, cry=ry*C.contactS;
    const g2=ctx.createRadialGradient(cx,cy,0,cx,cy,crx);
    g2.addColorStop(0,'rgba(0,0,0,'+(C.contactA*aMul).toFixed(3)+')'); g2.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g2; ctx.beginPath(); ctx.ellipse(cx,cy,crx,cry,0,0,7); ctx.fill(); }
  ctx.restore();
}


// ================= 复审1：聚合光源 + 方向受光 + 拉长脚影 =================
const STONE_T={2:1,6:1,9:1,15:1};
function charLightAgg(x,y){
  const C=GD.LIGHTING_CHAR; if(!G.map) return null;
  if(!G.map._lights) G.map._lights=buildLights(G.map);
  const cy=y-22; let W=0,vx=0,vy=0,best=null,bw=0;
  for(const l of G.map._lights){
    if(l.type!=='fire'&&l.type!=='lamp') continue;
    const dx=l.x-x, dy=l.y-cy, d=Math.hypot(dx,dy), reach=(l.r||130)*C.aggReach; if(d>reach) continue;
    const w=Math.max(0,1-d/reach)*Math.min(1,(l.i||1)/1.4); if(w<=0) continue;
    W+=w; const inv=1/Math.max(d,1e-3); vx+=dx*inv*w; vy+=dy*inv*w;
    if(w>bw){ bw=w; best={l,dist:d,warm:true}; }
  }
  const m=Math.hypot(vx,vy);
  return {I:Math.min(1,W), D:W>1e-4?Math.min(1,m/Math.max(W,1e-4)):0, dx:m>1e-4?vx/m:0, dy:m>1e-4?vy/m:0, near:best};
}
// 指向光源的单位向量 + 强度。无灯时固定左上光。
function charLightDir(A){
  const C=GD.LIGHTING_CHAR, F=C.fixedLight, fl=Math.hypot(F[0],F[1]); let tx=F[0]/fl, ty=F[1]/fl, I=0, k=0;
  if(A&&A.I>0.02&&A.D>0.05){ k=Math.min(1,A.D*1.5)*Math.min(1,A.I*2.2); tx=A.dx*k+tx*(1-k); ty=A.dy*k+ty*(1-k); const n=Math.hypot(tx,ty)||1; tx/=n; ty/=n; }
  if(A) I=A.I;
  return {tx,ty,I,k};
}
function actorShadowV2(ctx,lookId,x,y,o){
  const C=GD.LIGHTING_CHAR, {sc,bw}=charBodyW(lookId);
  const z=(o&&o.z)||0;
  const A=C.off?null:charLightAgg(x,y), Ld=charLightDir(A), I=Ld.I, far=1-Math.min(1,I);
  const rx0=Math.max(6,bw*C.shadowW/2);
  const Lm=rx0*(C.shLenNear+(C.shLenFar-C.shLenNear)*far)*(z>0?0.7:1);  // 影半长
  const Wd=Math.max(2.4,rx0*C.shWidth);                                  // 影半宽
  // 影向 = 背离光源；y 方向压扁（斜俯视）
  let sx=-Ld.tx, sy=-Ld.ty*0.62; const sn=Math.hypot(sx,sy)||1; sx/=sn; sy/=sn; const ang=Math.atan2(sy,sx);
  let a=C.shadowA*(1-C.shFarFade*far)*(1+C.shNearBoost*Math.min(1,I*1.6));
  const M=G.map; if(M&&M.tiles){ const tx=Math.floor(x/T), ty=Math.floor((y-1)/T); const tt=M.tiles[ty*M.w+tx]; if(STONE_T[tt]) a*=C.shStoneBoost; }
  const aMul=z>0?Math.max(0.4,1-z/90):1; a=Math.min(0.92,a*aMul);
  const cx=x+sx*Lm*C.shStart, cy=y+1+sy*Lm*C.shStart;
  ctx.save(); ctx.imageSmoothingEnabled=false;
  // AO：脚下很小的一圈，不居中放大
  const aoR=rx0*0.9; const ao=ctx.createRadialGradient(x,y+1,0,x,y+1,aoR);
  ao.addColorStop(0,'rgba(0,0,0,'+(C.aoA*1.1*aMul).toFixed(3)+')'); ao.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=ao; ctx.beginPath(); ctx.ellipse(x,y+1,aoR,aoR*0.42,0,0,7); ctx.fill();
  // 主影：沿影向拉长的软边椭圆
  ctx.translate(cx,cy); ctx.rotate(ang); ctx.scale(1,Wd/Lm);
  const g=ctx.createRadialGradient(0,0,0,0,0,Lm);
  g.addColorStop(0,'rgba(0,0,0,'+a.toFixed(3)+')'); g.addColorStop(0.5,'rgba(0,0,0,'+(a*0.62).toFixed(3)+')'); g.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,Lm,0,7); ctx.fill();
  ctx.restore();
  // 接触点：脚底更深的小实影（不随影长）
  ctx.save(); const cr=rx0*C.contactS*1.05; const g2=ctx.createRadialGradient(x+sx*2,y+1+sy*1,0,x+sx*2,y+1+sy*1,cr);
  g2.addColorStop(0,'rgba(0,0,0,'+Math.min(0.95,C.contactA*aMul*(1+0.25*I)).toFixed(3)+')'); g2.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=g2; ctx.beginPath(); ctx.ellipse(x+sx*2,y+1+sy*1,cr,cr*0.45,0,0,7); ctx.fill(); ctx.restore();
  // 近火/灯：光照后再 multiply 一次，避免地面光斑把影冲淡
  if(I>0.14&&!(o&&o.noPost)) (G._shQ||(G._shQ=[])).push({M:GD.PJ.on?ctx.getTransform():null,cx,cy,Lm,Wd,ang,a:Math.min(0.55,a*0.55*Math.min(1,I*1.4)),fy:Math.round(y),k:G._drawK});
}
// 复审2/纸片专项：精灵轮廓压扁 + 沿光向斜切的硬边像素影，贴住鞋底；再加一小块 3 档量化接触影（替代软椭圆 + AO）
const SIL=new Map();
function silFor(lookId,anim,dir,f){
  const key=lookId+'|'+anim+'|'+dir+'|'+f; let c=SIL.get(key); if(c) return c;
  const look=GD.LOOKS[lookId], img=GD.IMG['spr_'+lookId]; if(!look||!img) return null;
  if(SIL.size>900) SIL.clear();
  c=document.createElement('canvas'); c.width=look.fw; c.height=look.fh; const x=c.getContext('2d'); x.imageSmoothingEnabled=false;
  x.drawImage(img,f*look.fw,GD.animRow(look,anim,dir)*look.fh,look.fw,look.fh,0,0,look.fw,look.fh);
  x.globalCompositeOperation='source-in'; x.fillStyle='#0b0d16'; x.fillRect(0,0,look.fw,look.fh);
  SIL.set(key,c); return c;
}
// 20261204r（品质 q 抽查 M1）：标题页空闲期预建——地图固定光源、补边地面、角色影子轮廓，首帧不再现建
GD.warmMap=function(M){ if(!M) return; if(!M._lights) M._lights=buildLights(M); try{ if(GD.PJ&&GD.PJ.on&&M.ground) pjPadGround(M); }catch(e){} };
GD.warmSil=function(ids){ for(const id of ids){ const look=GD.LOOKS[id]; if(!look||!GD.IMG['spr_'+id]) continue; const set=GD.animSet(look);
  for(const anim of ['idle','walk']){ if(!set[anim]) continue; for(let d=0;d<8;d++){ for(let f=0;f<4;f++){ try{ silFor(id,anim,d,f); }catch(e){} } } } } };
function actorShadowV3(ctx,lookId,x,y,o){
  const C=GD.LIGHTING_CHAR, {look,sc,bw}=charBodyW(lookId); o=o||{};
  const z=o.z||0, aMul=z>0?Math.max(0.4,1-z/90):1;
  const A=charLightAgg(x,y), Ld=charLightDir(A), I=Ld.I, far=1-Math.min(1,I);
  let sx=-Ld.tx, sy=-Ld.ty; { const sn=Math.hypot(sx,sy)||1; sx/=sn; sy/=sn; }
  const PJon=GD.PJ&&GD.PJ.on; if(PJon){ const u=C.pjUnify, fx=-C.fixedLight[0], fy=-C.fixedLight[1]; sx=sx*(1-u)+fx*u; sy=sy*(1-u)+fy*u; const sn=Math.hypot(sx,sy)||1; sx/=sn; sy/=sn; }
  let a=C.silA*(PJon?C.pjSilA:1)*(1-C.shFarFade*far)*(1+C.shNearBoost*Math.min(1,I*1.6));
  const M=G.map; if(M&&M.tiles){ const tx=Math.floor(x/T), ty=Math.floor((y-1)/T); if(STONE_T[M.tiles[ty*M.w+tx]]) a*=C.shStoneBoost; }
  a=Math.min(0.62,a*aMul);
  const set=GD.animSet(look); let anim=o.anim||'idle'; if(!set[anim]) anim=set.attack&&anim.startsWith('atk')?'attack':(set.attack&&anim==='skill'?'attack':'idle');
  const f=GD.peekFrame(lookId,anim,o.t||0,o);
  const sil=silFor(lookId,anim,o.dir||0,f);
  const len=(C.silLenNear+(C.silLenFar-C.silLenNear)*far)*(z>0?0.8:1)*(PJon?C.pjLen:1);
  let cS=-sx*len, dS=sy>=0?-Math.max(C.silMinFlat,sy*len):Math.max(C.silMinFlat,-sy*len); if(PJon) dS*=GD.PJ.k;
  const ax=look.fx!=null?look.fx:look.fw/2, ay=look.fy!=null?look.fy:look.fh-8;
  if(sil){ ctx.save(); ctx.imageSmoothingEnabled=false; ctx.globalAlpha=a;
    ctx.translate(GD.snapW(x),GD.snapW(y)); ctx.transform(sc,0,sc*cS,sc*dS,0,0); ctx.drawImage(sil,-ax,-ay); ctx.restore();
    if(I>0.14&&!o.noPost) (G._shQ||(G._shQ=[])).push({M:GD.PJ.on?ctx.getTransform():null,sil,x:GD.snapW(x),y:GD.snapW(y),sc,cS,dS,ax,ay,a:Math.min(0.32,a*0.45*Math.min(1,I*1.4)),fy:GD.snapW(y),k:G._drawK}); }
  // 接触影：宽≈身宽×0.6、高=宽×0.45，3 档量化（内深外浅），中心贴脚底
  const cw=Math.max(4,bw*0.40), ch=cw*0.42, ca=Math.min(0.52,C.contactA*0.85*aMul*(1+0.12*I));
  ctx.save(); ctx.fillStyle='#12131c';
  for(const [k,al] of [[1,0.28],[0.72,0.42],[0.46,0.62]]){ ctx.globalAlpha=Math.min(1,ca*al); ctx.beginPath(); ctx.ellipse(GD.snapW(x)+sx*0.5,GD.snapW(y)+1,cw*k,ch*k,0,0,7); ctx.fill(); }
  if(!o.noPost) (G._shQ||(G._shQ=[])).push({M:GD.PJ.on?ctx.getTransform():null,ell:true,x:GD.snapW(x)+sx*0.5,y:GD.snapW(y)+1,cw,ch,a:C.contactPostA*aMul,fy:GD.snapW(y),k:G._drawK}); // 光照后再压接触芯，但按脚 y 与前景互斥
  ctx.restore();
}
function actorShadow(ctx,lookId,x,y,o){
  if(!GD.IMG['spr_'+lookId]) return;
  if(!GD.VOL2||!GD.VOL2.shadow||GD.LIGHTING_CHAR.off) return actorShadowV1(ctx,lookId,x,y,o);
  if(GD.LIGHTING_CHAR.silShadow&&(GD.Q||0)<2) return actorShadowV3(ctx,lookId,x,y,o); // 20261204g：画质 2 档用简化脚影
  actorShadowV2(ctx,lookId,x,y,o);
}
// 玩家 animP 只在攻击/闪避/技能里有效（其它状态里是上一招残留值）
const PROG=p=>(/^(atk|skill|dodge)/.test(p.anim||'')?p.animP:null);
const SHC=document.createElement('canvas'), SHX=SHC.getContext('2d');
// 20261204e：遮罩只用 alpha（destination-out / 取轮廓），角色光照不影响 alpha，画遮罩时关掉逐角色光照（省掉每次的渐变+读回）
function maskOcc(oc,c){ const C=GD.LIGHTING_CHAR, prev=C.off; C.off=true; try{ oc(c); } finally{ C.off=prev; } }
// 列表项的保守包围盒（世界坐标），用于跳过与某块区域无关的遮挡物
function occBox(oc){ if(oc._bb!==undefined) return oc._bb; let bb=null;
  if(oc.ax!=null){ bb=[oc.ax-130,oc.ay-260,oc.ax+130,oc.ay+30]; }
  else if(oc.bx){ bb=oc.bx; }
  return oc._bb=bb; }
function boxHit(a,b){ return !(a[2]<b[0]||a[0]>b[2]||a[3]<b[1]||a[1]>b[3]); }
function drawShadowPost(ctx){
  // 光照后再压接触芯，但必须按脚 y 与前景（栅栏/门/前面的人/树）互斥，不能统一盖在最上层
  const q=G._shQ; if(!q||!q.length) return; G._shQ=[];
  const W=ctx.canvas.width, H=ctx.canvas.height, worldM=ctx.getTransform(), list=G._sortList||[];
  SHX.imageSmoothingEnabled=false;
  ctx.save(); ctx.imageSmoothingEnabled=false; const ST=G._shStat={n:q.length,area:0,occ:0,occNB:0,typ:{}};
  for(const s of q){
    // 20261204e：每个影子只在自己的包围盒里清屏/画遮挡/乘回主画布（盒外 SHC 本就透明，multiply 不改像素 → 结果一致）
    let wb;
    if(s.ell) wb=[s.x-s.cw,s.y-1,s.x+s.cw,s.y-1+s.ch*2];
    else if(s.sil){ const w=s.sil.width, h=s.sil.height, a=s.sc, c=s.sc*s.cS, d=s.sc*s.dS; let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
      for(const [px,py] of [[-s.ax,-s.ay],[w-s.ax,-s.ay],[-s.ax,h-s.ay],[w-s.ax,h-s.ay]]){ const X=a*px+c*py, Y=d*py; if(X<x0)x0=X; if(X>x1)x1=X; if(Y<y0)y0=Y; if(Y>y1)y1=Y; }
      wb=[s.x+x0,s.y+y0,s.x+x1,s.y+y1]; }
    else { const r=Math.max(s.Lm,s.Wd); wb=[s.cx-r,s.cy-r,s.cx+r,s.cy+r]; }
    const m=s.M||worldM; let rx0=Math.floor(Math.min(m.a*wb[0]+m.e,m.a*wb[2]+m.e))-3, ry0=Math.floor(Math.min(m.d*wb[1]+m.f,m.d*wb[3]+m.f))-3;
    let rx1=Math.ceil(Math.max(m.a*wb[0]+m.e,m.a*wb[2]+m.e))+3, ry1=Math.ceil(Math.max(m.d*wb[1]+m.f,m.d*wb[3]+m.f))+3;
    rx0=Math.max(0,rx0); ry0=Math.max(0,ry0); rx1=Math.min(W,rx1); ry1=Math.min(H,ry1); if(rx1<=rx0||ry1<=ry0) continue;
    const rw=rx1-rx0, rh=ry1-ry0; ST.area+=rw*rh; const ty0=s.ell?'ell':s.sil?'sil':'rad'; ST.typ[ty0]=(ST.typ[ty0]||0)+1; const wbx=[wb[0]-4,wb[1]-4,wb[2]+4,wb[3]+4];
    // 影子层只开到包围盒大小（整数平移，像素对齐不变）；整屏离屏画布每次 drawImage 都要整张快照，太贵
    if(SHC.width<rw||SHC.height<rh){ SHC.width=Math.max(SHC.width,rw); SHC.height=Math.max(SHC.height,rh); SHX.imageSmoothingEnabled=false; }
    SHX.setTransform(1,0,0,1,0,0); SHX.globalCompositeOperation='source-over'; SHX.globalAlpha=1; SHX.clearRect(0,0,rw,rh);
    SHX.save(); SHX.beginPath(); SHX.rect(0,0,rw,rh); SHX.clip();
    const _m=s.M||worldM; SHX.setTransform(_m.a,_m.b,_m.c,_m.d,_m.e-rx0,_m.f-ry0); SHX.globalCompositeOperation='source-over';
    if(s.ell){ SHX.save(); SHX.beginPath(); SHX.rect(s.x-s.cw,s.y-1,s.cw*2,s.ch*2); SHX.clip(); SHX.fillStyle='#2a2836';
      for(const [k,al] of [[0.8,0.36],[0.5,0.58]]){ SHX.globalAlpha=s.a*al; SHX.beginPath(); SHX.ellipse(s.x,s.y,s.cw*k,s.ch*k,0,0,7); SHX.fill(); } SHX.restore(); }
    else if(s.sil){ SHX.save(); SHX.globalAlpha=s.a; SHX.translate(s.x,s.y); SHX.transform(s.sc,0,s.sc*s.cS,s.sc*s.dS,0,0); SHX.drawImage(s.sil,-s.ax,-s.ay); SHX.restore(); }
    else { SHX.save(); SHX.translate(s.cx,s.cy); SHX.rotate(s.ang); SHX.scale(1,s.Wd/s.Lm);
      const g=SHX.createRadialGradient(0,0,0,0,0,s.Lm); g.addColorStop(0,'rgba(44,36,52,'+s.a.toFixed(3)+')'); g.addColorStop(0.55,'rgba(44,36,52,'+(s.a*0.5).toFixed(3)+')'); g.addColorStop(1,'rgba(255,255,255,0)');
      SHX.fillStyle=g; SHX.beginPath(); SHX.arc(0,0,s.Lm,0,7); SHX.fill(); SHX.restore(); }
    const sk=s.k, fy=s.fy;
    if(list.length&&(sk!=null||fy!=null)){
      SHX.globalAlpha=1; SHX.globalCompositeOperation='destination-out';
      for(const oc of list){
        const front=(sk!=null&&oc.k!=null)?(oc.k>sk+1e-6):(fy!=null&&oc.y>fy);
        if(!front||!oc.occlude) continue;
        const bb=occBox(oc); if(bb&&!boxHit(bb,wbx)) continue;
        ST.occ++; if(!bb) ST.occNB++; if(oc.M){ SHX.save(); SHX.setTransform(oc.M.a,oc.M.b,oc.M.c,oc.M.d,oc.M.e-rx0,oc.M.f-ry0); maskOcc(oc.occlude,SHX); SHX.restore(); } else maskOcc(oc.occlude,SHX);
      }
    }
    SHX.restore();
    ctx.setTransform(1,0,0,1,0,0); ctx.globalCompositeOperation='multiply'; ctx.globalAlpha=1; ctx.drawImage(SHC,0,0,rw,rh,rx0,ry0,rw,rh);
  }
  ctx.restore();
}
const lerp=(a,b,k)=>a+(b-a)*k;
const CHAR_OC=document.createElement('canvas'), CHAR_OX=CHAR_OC.getContext('2d'); // 20261204g：不再 getImageData，去掉 willReadFrequently（留在 GPU 上，免每次未命中都上传）
const CAPC=document.createElement('canvas'), CAPX=CAPC.getContext('2d');
const CHAR_RC=document.createElement('canvas'), CHAR_RX=CHAR_RC.getContext('2d');
const CHAR_EC=document.createElement('canvas'), CHAR_EX=CHAR_EC.getContext('2d');
const OLC=new Map(); // 描边改色缓存：look|帧 → 已着色的 1px 内侧轮廓（只算一次）
function outlineFor(lookId,img,sx,sy,sw,sh,look,C){ const key=lookId+'|'+sx+'|'+sy+'|'+C.outlineA+'|'+C.outlineDark+'|'+(GD.SOFTCHAR?1:0); let c=OLC.get(key); if(c) return c;
  if(OLC.size>1500) OLC.clear();
  const e=document.createElement('canvas'); e.width=sw; e.height=sh; const ex=e.getContext('2d'); ex.imageSmoothingEnabled=false;
  ex.drawImage(img,sx,sy,sw,sh,1,0,sw,sh); ex.globalCompositeOperation='destination-in';
  for(const [a,b] of [[-1,0],[0,1],[0,-1],[0,0]]) ex.drawImage(img,sx,sy,sw,sh,a,b,sw,sh); // 腐蚀 = 本体∩四向平移
  c=document.createElement('canvas'); c.width=sw; c.height=sh; const cx=c.getContext('2d'); cx.imageSmoothingEnabled=false;
  cx.drawImage(img,sx,sy,sw,sh,0,0,sw,sh); cx.globalCompositeOperation='destination-out'; cx.drawImage(e,0,0); // 轮廓 = 本体 − 腐蚀
  cx.globalCompositeOperation='source-in';
  if(GD.SOFTCHAR) cx.fillStyle='rgba('+outlineRGB(look.robe,1-C.outlineDark)+','+C.outlineA+')';
  else cx.fillStyle='rgb('+outlineRGB(look.robe,1-C.outlineDark)+')'; // 实心描边，不用半透明以免边缘发灰发糊
  cx.fillRect(0,0,sw,sh);
  OLC.set(key,c); return c; }
const _olc={}; function outlineRGB(hex,k){ const key=hex+k; if(_olc[key]) return _olc[key]; const h=hex.replace('#',''); const f=h.length===3?h.split('').map(c=>parseInt(c+c,16)):[0,2,4].map(i=>parseInt(h.substr(i,2),16)); return (_olc[key]=f.map(v=>Math.round(v*k)).join(',')); }
// 受光 + 1px 边缘光。ctx 已平移到角色脚底。像素锐利，不做模糊。
GD.paintCharLitV1 = function(ctx,img,sx,sy,sw,sh,dx,dy,dw,dh,wx,wy,lookId){
  const C=GD.LIGHTING_CHAR;
  if(C.off){ ctx.drawImage(img,sx,sy,sw,sh,dx,dy,dw,dh); return; }
  const L=nearestCharLight(wx,wy);
  const pad=2, W=dw+pad*2, H=dh+pad*2;
  if(CHAR_OC.width!==W||CHAR_OC.height!==H){ CHAR_OC.width=W; CHAR_OC.height=H; CHAR_RC.width=W; CHAR_RC.height=H; CHAR_EC.width=W; CHAR_EC.height=H; }
  const ox=CHAR_OX, rx=CHAR_RX;
  const ring=(fill)=>{
    rx.setTransform(1,0,0,1,0,0); rx.imageSmoothingEnabled=false; rx.globalCompositeOperation='source-over'; rx.globalAlpha=1; rx.clearRect(0,0,W,H);
    for(const [ex,ey] of [[-1,0],[1,0],[0,-1],[0,1]]) rx.drawImage(img,sx,sy,sw,sh,pad+ex,pad+ey,dw,dh);
    rx.globalCompositeOperation='source-atop'; rx.fillStyle=fill; rx.fillRect(0,0,W,H);
    rx.globalCompositeOperation='destination-out'; rx.drawImage(img,sx,sy,sw,sh,pad,pad,dw,dh);
    rx.globalCompositeOperation='source-over';
    ox.drawImage(CHAR_RC,0,0);
  };
  ox.setTransform(1,0,0,1,0,0); ox.imageSmoothingEnabled=false; ox.globalCompositeOperation='source-over'; ox.globalAlpha=1; ox.clearRect(0,0,W,H);
  ox.drawImage(img,sx,sy,sw,sh,pad,pad,dw,dh);
  if(L&&L.w>0.06){
    const look=GD.LOOKS[lookId]||{}, ax=(look.fx!=null?look.fx:dw/2), ay=(look.fy!=null?look.fy:dh-8);
    const mx=pad+ax, my=pad+ay-ay*0.45, len=Math.max(dw,dh)*0.48, ca=Math.cos(L.ang), sa=Math.sin(L.ang);
    const gd=ox.createLinearGradient(mx-ca*len,my-sa*len,mx+ca*len,my+sa*len);
    gd.addColorStop(0,'rgba(16,22,38,'+(C.darkA*L.w).toFixed(3)+')');
    gd.addColorStop(0.5,'rgba(16,22,38,0)'); gd.addColorStop(1,'rgba(16,22,38,0)');
    ox.globalCompositeOperation='source-atop'; ox.fillStyle=gd; ox.fillRect(pad,pad,dw,dh);
    const gl=ox.createLinearGradient(mx-ca*len,my-sa*len,mx+ca*len,my+sa*len);
    const la=(C.litA*L.w).toFixed(3), lm=(C.litA*0.5*L.w).toFixed(3);
    gl.addColorStop(0,'rgba(255,196,120,0)'); gl.addColorStop(0.40,'rgba(255,196,120,0)');
    gl.addColorStop(0.68,'rgba(255,196,120,'+lm+')');
    gl.addColorStop(1,'rgba(255,196,120,'+la+')');
    ox.fillStyle=gl; ox.fillRect(pad,pad,dw,dh);
    ox.globalCompositeOperation='destination-in'; ox.drawImage(img,sx,sy,sw,sh,pad,pad,dw,dh);
  }
  // 暗色 1px 细边（destination-in 之后再叠，避免被裁掉）
  ox.globalCompositeOperation='source-over';
  ring('rgba(16,12,10,'+(C.edgeA==null?0.48:C.edgeA)+')');
  if(L&&L.w>0.06&&L.dist<C.rimNear){
    // 靠近火/灯时 1px 暖/冷边缘光
    const ca=Math.cos(L.ang), sa=Math.sin(L.ang);
    let ix=ca>0.35?1:ca<-0.35?-1:0, iy=sa>0.35?1:sa<-0.35?-1:0; if(!ix&&!iy) ix=ca>=0?1:-1;
    rx.setTransform(1,0,0,1,0,0); rx.imageSmoothingEnabled=false; rx.globalCompositeOperation='source-over'; rx.globalAlpha=1; rx.clearRect(0,0,W,H);
    rx.drawImage(img,sx,sy,sw,sh,pad+ix,pad+iy,dw,dh);
    const col=L.warm?C.rimWarm:C.rimCool, ra=(C.rimA*Math.min(1,L.w*1.3)).toFixed(3);
    rx.globalCompositeOperation='source-atop'; rx.fillStyle='rgba('+col[0]+','+col[1]+','+col[2]+','+ra+')'; rx.fillRect(0,0,W,H);
    rx.globalCompositeOperation='destination-out'; rx.drawImage(img,sx,sy,sw,sh,pad,pad,dw,dh);
    ox.globalCompositeOperation='source-over'; ox.drawImage(CHAR_RC,0,0);
  }
  ctx.drawImage(CHAR_OC,dx-pad,dy-pad);
};


// 20261204e：受光结果缓存。输出只取决于（帧图、帧位置/尺寸、look、受光强度与方向、光照参数），全部入键，命中即同一张图 → 画面一致；
// 站着的人/NPC 每帧都命中，省掉逐帧渐变合成与 getImageData 读回。
const LITC=new Map(), _imgId=new WeakMap(); let _imgN=0;
function imgIdOf(im){ let v=_imgId.get(im); if(!v){ v=++_imgN; _imgId.set(im,v); } return v; }
GD.litCacheStats={hit:0,miss:0};
GD.ENEMY_TONE={dipi:0.76}; // 20261204s（品质 r §R2）：地痞受光后整体压暗 24%（配合 data_scenefx 灯笼压光），开场站位 R2 band p95 52–58 → ≤36（主角不动）
GD.PLAYER_GAIN=1.12; // 20261204j：主角渲染后亮度增益 1.10→1.12，只作用沈砚（品质 v8 审查：1.05 暗处不够）
GD.paintCharLitV2 = function(ctx,img,sx,sy,sw,sh,dx,dy,dw,dh,wx,wy,lookId){
  const C=GD.LIGHTING_CHAR;
  const A=charLightAgg(wx,wy), Ld=charLightDir(A); const QI=GD.LITQ_I||32, QD=GD.LITQ_D||12; const I=Math.round(Ld.I*QI)/QI, tx=Math.round(Ld.tx*QD)/QD, ty=Math.round(Ld.ty*QD)/QD; // 20261204s：受光强度/方向量化入键——走动的人（v3 行人、追来的敌人）每帧位置都变，原来连续值每帧未命中缓存，每人 ~0.6ms（品质 r：交出控制后首 6 秒 render 15ms）
  const ckey=imgIdOf(img)+'|'+sx+'|'+sy+'|'+sw+'|'+sh+'|'+dw+'|'+dh+'|'+lookId+'|'+I+'|'+tx+'|'+ty+'|'+(G._litStamp||'')+(lookId==='player'?'|g'+(GD.PLAYER_GAIN||1):(GD.ENEMY_TONE&&GD.ENEMY_TONE[lookId]?'|t'+GD.ENEMY_TONE[lookId]:'')); // 20261204h：主角增益入键，改增益不会命中旧缓存
  { const hit=LITC.get(ckey); if(hit){ GD.litCacheStats.hit++; LITC.delete(ckey); LITC.set(ckey,hit); ctx.drawImage(hit,dx-2,dy-2); return; } }
  GD.litCacheStats.miss++;
  const warmK=Math.min(1,I*2.2);               // 0=月光冷，1=灯火暖
  const rk=(GD.RELIT&&GD.RELIT[lookId])?((GD.RELIT_K&&GD.RELIT_K[lookId]!=null)?GD.RELIT_K[lookId]:C.relitK):1; // 已自带明暗的重绘图：代码分色按 relitK 收，免得叠两次发灰；暗边/受光边/脚影不变
  const pad=2, W=dw+pad*2, H=dh+pad*2;
  if(CHAR_OC.width!==W||CHAR_OC.height!==H){ CHAR_OC.width=W; CHAR_OC.height=H; CHAR_RC.width=W; CHAR_RC.height=H; }
  const ox=CHAR_OX, rx=CHAR_RX;
  const look=GD.LOOKS[lookId]||{}, ax=(look.fx!=null?look.fx:dw/2), ay=(look.fy!=null?look.fy:dh-8);
  const mx=pad+ax, my=pad+ay*0.58, len=Math.max(dw,dh)*0.34;
  const ring=(fill)=>{
    rx.setTransform(1,0,0,1,0,0); rx.imageSmoothingEnabled=false; rx.globalCompositeOperation='source-over'; rx.globalAlpha=1; rx.clearRect(0,0,W,H);
    for(const [ex,ey] of [[-1,0],[1,0],[0,-1],[0,1]]) rx.drawImage(img,sx,sy,sw,sh,pad+ex,pad+ey,dw,dh);
    rx.globalCompositeOperation='source-atop'; rx.fillStyle=fill; rx.fillRect(0,0,W,H);
    rx.globalCompositeOperation='destination-out'; rx.drawImage(img,sx,sy,sw,sh,pad,pad,dw,dh);
    rx.globalCompositeOperation='source-over'; ox.drawImage(CHAR_RC,0,0);
  };
  ox.setTransform(1,0,0,1,0,0); ox.imageSmoothingEnabled=false; ox.globalCompositeOperation='source-over'; ox.globalAlpha=1; ox.clearRect(0,0,W,H);
  ox.drawImage(img,sx,sy,sw,sh,pad,pad,dw,dh);
  // 受光面 / 背光面：沿光向的渐变（不是整身乘色）。强度 = 灯火 + 保底月光
  const S=Math.max(C.moonA,I);
  const g0=[mx-tx*len,my-ty*len], g1=[mx+tx*len,my+ty*len];
  // 背光侧：偏冷压暗（source-atop，保留像素硬边）
  const gb=ox.createLinearGradient(g0[0],g0[1],g1[0],g1[1]);
  gb.addColorStop(0,'rgba(10,18,44,'+(C.backA*rk*(0.55+0.45*S)).toFixed(3)+')'); gb.addColorStop(0.46,'rgba(10,18,44,'+(C.backA*rk*0.18*S).toFixed(3)+')'); gb.addColorStop(0.62,'rgba(10,18,44,0)'); gb.addColorStop(1,'rgba(10,18,44,0)');
  ox.globalCompositeOperation='source-atop'; ox.fillStyle=gb; ox.fillRect(pad,pad,dw,dh);
  // 受光侧：偏暖提亮（加性 lighter，深色布料也能亮起来；无灯时是淡冷月光）
  const lc=[Math.round(lerp(150,255,warmK)),Math.round(lerp(190,168,warmK)),Math.round(lerp(255,86,warmK))];
  const gl=ox.createLinearGradient(g0[0],g0[1],g1[0],g1[1]);
  const aL=(C.addA*rk*S).toFixed(3), aM=(C.addA*rk*S*0.35).toFixed(3);
  gl.addColorStop(0,'rgba('+lc+',0)'); gl.addColorStop(0.42,'rgba('+lc+',0)'); gl.addColorStop(0.66,'rgba('+lc+','+aM+')'); gl.addColorStop(1,'rgba('+lc+','+aL+')');
  ox.globalCompositeOperation='lighter'; ox.fillStyle=gl; ox.fillRect(pad,pad,dw,dh);
  // 受光侧再一层 source-atop 暖色，让白衣也带色但不糊
  if(I>0.05){ const gw=ox.createLinearGradient(g0[0],g0[1],g1[0],g1[1]);
    gw.addColorStop(0,'rgba(255,190,110,0)'); gw.addColorStop(0.5,'rgba(255,190,110,0)'); gw.addColorStop(1,'rgba(255,190,110,'+(C.litA*rk*I).toFixed(3)+')');
    ox.globalCompositeOperation='source-atop'; ox.fillStyle=gw; ox.fillRect(pad,pad,dw,dh); }
  ox.globalCompositeOperation='destination-in'; ox.drawImage(img,sx,sy,sw,sh,pad,pad,dw,dh);
  ox.globalCompositeOperation='source-over';
  // 头亮脚暗：默认 2 档色带。SOFTCHAR 对照时用线性渐变（优化前，中间色会发糊）
  const footA=(GD.RELIT&&GD.RELIT[lookId])?0.10:C.footDarkA; // RELIT: 0.10 so legs don't melt into ground
  { const top=pad+ay-dh*0.74, foot=pad+ay;
    if(GD.SOFTCHAR){
      if(footA>0){ const gf=ox.createLinearGradient(0,top+(foot-top)*0.55,0,foot); gf.addColorStop(0,'rgba(8,10,24,0)'); gf.addColorStop(1,'rgba(8,10,24,'+footA+')'); ox.globalCompositeOperation='source-atop'; ox.fillStyle=gf; ox.fillRect(0,0,W,H); }
      if(C.headLiftA>0){ const gh=ox.createLinearGradient(0,top,0,top+(foot-top)*0.32); gh.addColorStop(0,'rgba(255,236,210,'+(C.headLiftA*(0.6+0.4*S)).toFixed(3)+')'); gh.addColorStop(1,'rgba(255,236,210,0)'); ox.globalCompositeOperation='lighter'; ox.fillStyle=gh; ox.fillRect(0,0,W,H);
        ox.globalCompositeOperation='destination-in'; ox.drawImage(img,sx,sy,sw,sh,pad,pad,dw,dh); } }
    else {
      const mid=top+(foot-top)*0.62;
      if(footA>0){ ox.globalCompositeOperation='source-atop';
        ox.fillStyle='rgba(8,10,24,'+(footA*0.45).toFixed(3)+')'; ox.fillRect(0,Math.round(mid),W,Math.ceil(foot-mid));
        ox.fillStyle='rgba(8,10,24,'+footA.toFixed(3)+')'; ox.fillRect(0,Math.round(mid+(foot-mid)*0.55),W,Math.ceil((foot-mid)*0.45)); }
      if(C.headLiftA>0){ const ha=C.headLiftA*(0.6+0.4*S), band=Math.round((foot-top)*0.18);
        ox.globalCompositeOperation='lighter'; ox.fillStyle='rgba(255,236,210,'+ha.toFixed(3)+')'; ox.fillRect(0,Math.round(top),W,band);
        ox.globalCompositeOperation='destination-in'; ox.drawImage(img,sx,sy,sw,sh,pad,pad,dw,dh); } } }
  // 描边改色：精灵自带近黑描边（内侧 1px 轮廓）→ 主色压暗 40~55%，不再是闭合黑圈（benchmark P0-4）
  if(C.outlineA>0&&look.robe&&!(GD.RELIT&&GD.RELIT[lookId])){ const oc=outlineFor(lookId,img,sx,sy,sw,sh,look,C); if(oc){ ox.globalCompositeOperation='source-atop'; ox.drawImage(oc,pad,pad,dw,dh); } } // RELIT art already has outlines; do not lighten them
  // 外侧暗边（旧；edgeA=0 时不画）
  if(C.edgeA>0) ring('rgba(16,12,10,'+C.edgeA+')');
  // 受光侧 1px 边缘光：默认画在轮廓内侧（受光一侧的最外一行像素），颜色取偏亮的环境色；无灯冷、近灯暖
  { let ix=tx>0.35?1:tx<-0.35?-1:0, iy=ty>0.35?1:ty<-0.35?-1:0; if(!ix&&!iy) ix=tx>=0?1:-1;
    const col=[Math.round(lerp(170,250,warmK)),Math.round(lerp(196,214,warmK)),Math.round(lerp(232,168,warmK))];
    const rimMax=(GD.RELIT&&GD.RELIT[lookId])?0.15:(C.rimMax||0.9); const ra=Math.min(rimMax,C.rimBaseA+C.rimLightA*Math.min(1,I*1.4));
    rx.setTransform(1,0,0,1,0,0); rx.imageSmoothingEnabled=false; rx.globalCompositeOperation='source-over'; rx.globalAlpha=1; rx.clearRect(0,0,W,H);
    if(C.rimInside){ // 内侧：本体 − 向背光侧平移 1px 的本体 = 受光侧最外一行
      rx.drawImage(img,sx,sy,sw,sh,pad,pad,dw,dh); rx.globalCompositeOperation='destination-out'; rx.drawImage(img,sx,sy,sw,sh,pad-ix,pad-iy,dw,dh);
      rx.globalCompositeOperation='source-atop'; rx.fillStyle='rgba('+col+','+ra.toFixed(3)+')'; rx.fillRect(0,0,W,H);
      ox.globalCompositeOperation='source-atop'; ox.drawImage(CHAR_RC,0,0);
    } else {
      rx.drawImage(img,sx,sy,sw,sh,pad+ix,pad+iy,dw,dh);
      rx.globalCompositeOperation='source-atop'; rx.fillStyle='rgba('+col+','+ra.toFixed(3)+')'; rx.fillRect(0,0,W,H);
      rx.globalCompositeOperation='destination-out'; rx.drawImage(img,sx,sy,sw,sh,pad,pad,dw,dh);
      ox.globalCompositeOperation='source-over'; ox.drawImage(CHAR_RC,0,0); } }
  ox.globalCompositeOperation='source-over';
  // Fire/lit highlight cap ~225 so near-fire NPC heads do not blow to >=235
  if(GD.LITCAP_READBACK){ const cap=225, idat=ox.getImageData(0,0,W,H), d=idat.data; // 旧算法（对照用）：CPU 读回逐像素等比压
    for(let i=0;i<d.length;i+=4){ if(d[i+3]<8) continue; const m=Math.max(d[i],d[i+1],d[i+2]); if(m>cap){ const k=cap/m; d[i]*=k; d[i+1]*=k; d[i+2]*=k; } }
    ox.putImageData(idat,0,0); }
  else if(I>=0.12){ // 20261204g：纯合成压高光（不读回）：垫黑 → darken 225 → 用原轮廓 alpha 抠回；只在受光够强时做
    if(CAPC.width<W||CAPC.height<H){ CAPC.width=Math.max(CAPC.width,W); CAPC.height=Math.max(CAPC.height,H); }
    CAPX.setTransform(1,0,0,1,0,0); CAPX.globalCompositeOperation='copy'; CAPX.drawImage(CHAR_OC,0,0,W,H,0,0,W,H); CAPX.globalCompositeOperation='source-over';
    ox.globalCompositeOperation='destination-over'; ox.fillStyle='#000'; ox.fillRect(0,0,W,H);
    ox.globalCompositeOperation='darken'; ox.fillStyle='rgb(225,225,225)'; ox.fillRect(0,0,W,H);
    ox.globalCompositeOperation='destination-in'; ox.drawImage(CAPC,0,0,W,H,0,0,W,H); ox.globalCompositeOperation='source-over'; }
  let c; { if(LITC.size>=500){ const k0=LITC.keys().next().value; c=LITC.get(k0); LITC.delete(k0); } else c=document.createElement('canvas');
    if(c.width!==W||c.height!==H){ c.width=W; c.height=H; } const cc=c.getContext('2d'); cc.setTransform(1,0,0,1,0,0); cc.globalCompositeOperation='source-over'; cc.globalAlpha=1; cc.clearRect(0,0,W,H); if(lookId==='player'&&GD.PLAYER_GAIN&&GD.PLAYER_GAIN!==1){ // 20261204h：主角亮度 ×1.10（只对主角）。lighter 叠加自身 ×(gain-1)，等价 RGB×gain（封顶 255）；alpha 用 destination-in 保持
      cc.globalCompositeOperation='copy'; cc.drawImage(CHAR_OC,0,0);
      cc.globalCompositeOperation='lighter'; cc.globalAlpha=GD.PLAYER_GAIN-1; cc.drawImage(CHAR_OC,0,0); cc.globalAlpha=1;
      cc.globalCompositeOperation='destination-in'; cc.drawImage(CHAR_OC,0,0); cc.globalCompositeOperation='source-over';
    } else { cc.drawImage(CHAR_OC,0,0); const tn=GD.ENEMY_TONE&&GD.ENEMY_TONE[lookId]; if(tn&&tn<1){ cc.globalCompositeOperation='source-atop'; cc.fillStyle='rgba(0,0,0,'+(1-tn).toFixed(3)+')'; cc.fillRect(0,0,W,H); cc.globalCompositeOperation='source-over'; } } LITC.set(ckey,c); }
  ctx.drawImage(c,dx-pad,dy-pad); // 20261204h：画缓存副本（主角已做 ×1.10 增益），不用未增益的 CHAR_OC
};
GD.paintCharLit = function(ctx,img,sx,sy,sw,sh,dx,dy,dw,dh,wx,wy,lookId){
  const C=GD.LIGHTING_CHAR;
  if(C.off){ ctx.drawImage(img,sx,sy,sw,sh,dx,dy,dw,dh); return; }
  if(GD.VOL2&&GD.VOL2.light) return GD.paintCharLitV2(ctx,img,sx,sy,sw,sh,dx,dy,dw,dh,wx,wy,lookId);
  return GD.paintCharLitV1(ctx,img,sx,sy,sw,sh,dx,dy,dw,dh,wx,wy,lookId);
};

// 20261204g：分段计时（仅 GD._prof=true 时，读 1 像素强制刷新；正式运行不读回）
let PM_t=0; const PM_=n=>{ if(!GD._prof) return; const t=performance.now(); const P=GD._profAcc||(GD._profAcc={}); P[n]=(P[n]||0)+(t-PM_t); PM_t=t; }; // 20261204g：探针只记 performance.now，不再 getImageData 强制同步（那会制造顿帧）
G.render = function(ctx,dt){ if(GD._prof) PM_t=performance.now();
  const Z=G.zoom, R=GD.R||1; GD._q=Z*R;
  { const C=GD.LIGHTING_CHAR, o=C.off; C.off=false; G._litStamp=JSON.stringify(C)+'|'+(GD.SOFTCHAR?1:0)+'|'+JSON.stringify(GD.RELIT_K||{}); C.off=o; }
  ctx.setTransform(R,0,0,R,0,0); ctx.imageSmoothingEnabled=false;
  ctx.fillStyle='#070e18'; ctx.fillRect(0,0,GD.W,GD.H);
  if(!G.map) return;
  if(!G.map._lights) G.map._lights=buildLights(G.map);
  const q=Z*R, VW=GD.W/Z, VH=GD.H/Z; // 镜头吸附到设备像素，避免走动时地面缝隙闪烁
  let cx, cy; { const c=G.camPix(q); cx=c.x; cy=c.y; } // 20261204f：镜头取整见 G.camPix（以主角为基准 + 滞回，防 1 像素来回闪）
  if(G.shakeA>0&&G.shakeT>0&&G.shakeAng!=null){ const k=(G.shakeDur?G.shakeT/G.shakeDur:1), amp=G.shakeA*k*(0.35+0.65*k), tt=G.rt.frame, el=G.shakeDur-G.shakeT, m=amp*((Math.floor(el*60+0.5)%2)?-GD.FEEL2.shakeFlip:1), n=amp*0.25*Math.sin(tt*2.3+2.0), ca=Math.cos(G.shakeAng), sa=Math.sin(G.shakeAng); G._shk=[-(ca*m-sa*n),-(sa*m+ca*n)]; cx+=Math.round(-(ca*m-sa*n))/Z; cy+=Math.round(-(sa*m+ca*n))/Z; }
  else if(G.shakeA>0&&G.shakeT>0){ const k=(G.shakeDur?G.shakeT/G.shakeDur:1), amp=G.shakeA*k*(0.35+0.65*k), tt=G.rt.frame; /* 借鉴 game-feel 的 Trauma：幅度随余量平方衰减 + 平滑噪声，不再每帧乱跳 */ cx+=Math.round((Math.sin(tt*1.7+0.3)*0.6+Math.sin(tt*2.9+1.1)*0.4)*amp)/Z; cy+=Math.round((Math.sin(tt*2.3+2.0)*0.6+Math.sin(tt*3.7+0.7)*0.4)*amp)/Z; }
  G._cx=cx; G._cy=cy;
  const world=()=>{ ctx.setTransform(R*Z,0,0,R*Z,-cx*R*Z,-cy*R*Z); };
  const screen=()=>ctx.setTransform(R,0,0,R,0,0);
  world();
  if(GD.PJ.on){ const P=GD.PJ; if(GD.CAM) P.foot=GD.CAM.footY; P.Z=Z; P.xc=cx+VW/2; P.yc=cy+VH*P.foot; P.X0=GD.W/2; P.Y0=GD.H*P.foot; pjGround(ctx,G.map); world(); PM_('ground'); } else { const M=G.map, sx=Math.max(0,Math.floor(cx)-1), sy=Math.max(0,Math.floor(cy)-1), sw=Math.min(M.pw-sx,Math.ceil(VW)+3), sh=Math.min(M.ph-sy,Math.ceil(VH)+3); ctx.drawImage(M.ground,sx,sy,sw,sh,sx,sy,sw,sh); }
  // 地面贴花：先于角色、不参与 y 排序，免得盖住站在上面的人
  if(G.map.decals&&G.map.decals.length){ ctx.save();
    for(const d of G.map.decals){ const img=GD.IMG['decal_'+d.kind]; if(!img) continue;
      const dx=d.x*T, dy=d.y*T; if(dx+img.width<cx-20||dx>cx+VW+20||dy+img.height<cy-20||dy>cy+VH+20) continue;
      ctx.globalAlpha=d.a==null?1:d.a; ctx.save(); if(GD.PJ.on){ pjAt(ctx,dx+img.width/2,dy+img.height/2,true); } ctx.translate(dx+img.width/2,dy+img.height/2); if(d.ang) ctx.rotate(d.ang); if(d.flip) ctx.scale(-1,1);
      ctx.drawImage(img,-img.width/2,-img.height/2); ctx.restore(); }
    ctx.globalAlpha=1; ctx.restore(); }
  const vis=GD.PJ.on?((x,y,m)=>{ const q=GD.proj(x,y); return q.X>-m*Z*1.5&&q.X<GD.W+m*Z*1.5&&q.Y>-m*Z&&q.Y<GD.H+(m+120)*Z; }):((x,y,m)=>x>cx-m&&x<cx+VW+m&&y>cy-m&&y<cy+VH+m+120);
  // 地面物件：采集点、箱子
  const s=G.s, D=G.map.def; const t=performance.now()/1000;
  (D.nodes||[]).forEach((nd,i)=>{ if(G.picked[i]) return; const x=(nd[1]+.5)*T,y=(nd[2]+.5)*T; if(!vis(x,y,40)) return; const img=GD.IMG['node_'+nd[0]];
    if(GD.PJ.on) pjAt(ctx,x,y); if(img) ctx.drawImage(img,x-16,y-24); else if(nd[0]==='cao'){ ctx.strokeStyle='#3e6e2e'; ctx.lineWidth=2; for(let k=-2;k<=2;k++){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+k*4,y-12);ctx.stroke();} ctx.fillStyle='#fff'; for(let k=-2;k<=2;k+=2){ctx.beginPath();ctx.arc(x+k*4,y-13,2.5,0,7);ctx.fill();} }
    else { ctx.fillStyle='#5a5a60'; ctx.beginPath(); ctx.moveTo(x-12,y); ctx.lineTo(x-6,y-14); ctx.lineTo(x+8,y-12); ctx.lineTo(x+12,y); ctx.fill(); ctx.fillStyle='#d8a050'; ctx.fillRect(x-4,y-9,4,3); ctx.fillRect(x+3,y-6,3,3); }
    ctx.fillStyle='rgba(255,240,180,'+(0.3+0.3*Math.sin(t*4+i))+')'; ctx.fillRect(x-1,y-24,2,2); });
  for(const c of (D.chests||[])){ if(c.cond&&!c.cond(s)) continue; const x=c.x*T,y=c.y*T; if(!vis(x,y,40)) continue; const open=!!s.chests[c.id]; const img=GD.IMG.chest; if(GD.PJ.on) pjAt(ctx,x,y);
    if(img) ctx.drawImage(img,open?40:0,0,40,36,x-20,y-28,40,36);
    else { ctx.fillStyle='rgba(0,0,0,0.3)'; ctx.fillRect(x-16,y-2,32,5); ctx.fillStyle=open?'#5a3d24':'#7a5228'; ctx.fillRect(x-15,y-22,30,20); ctx.fillStyle='#c9a24a'; ctx.fillRect(x-15,y-16,30,3); ctx.fillRect(x-3,y-18,6,7); if(open){ctx.fillStyle='#2a1a10';ctx.fillRect(x-13,y-26,26,6);} else {ctx.fillStyle='rgba(255,220,120,'+(0.2+0.2*Math.sin(t*3))+')'; ctx.fillRect(x-17,y-24,34,24);} } }
  if(GD.PJ.on) world();
  drawFX(ctx,true); PM_('decals_nodes_fxUnder');
  // 排序绘制
  { const oa=GD._occActors; oa.length=0; const P=G.p; if(P&&P.state!=='dead') oa.push({x:P.x,y:P.y,h:GD.SPR_H?GD.SPR_H(P):71});
    for(const e of G.enemies){ if(e.dead||!(e.aggro||e===G.bossActive)) continue; if(oa.length>9) break; oa.push({x:e.x,y:e.y,h:GD.SPR_H(e)||60}); } }
  const list=[];
  const TREEK={tree:1,pine:1,willow:1,deadtree:1,bamboo:1};
  for(const pr of G.map.props){ const by=(pr.y+pr.fh)*T; if(!vis(pr.x*T,by,260)) continue;
    const paint=c=>GD.drawProp(c,pr,pr.x*T,by); const it={px:pr.x*T+((GD.PROPDEFS[pr.kind]||{}).fw||1)*16,y:by,draw:()=>paint(ctx),occlude:paint};
    if(TREEK[pr.kind]){ const d=GD.PROPDEFS[pr.kind]||{}; const img=GD.propImg&&GD.propImg(pr); const iw=(img&&(img.naturalWidth||img.width))||d.iw||64, ih=(img&&(img.naturalHeight||img.height))||d.ih||120;
      it.tree={tx:pr.x*T+16, ty:by, hw:iw/2, ih:ih}; }
    { // 20261204e：保守包围盒（图宽高 + 旋转/翻转/树干偏移/文字标签余量），影子遮挡时跳过离得远的道具
      const d=GD.PROPDEFS[pr.kind]||{}, img=GD.propImg&&GD.propImg(pr); const iw=(img&&(img.naturalWidth||img.width))||d.iw||256, ih=(img&&(img.naturalHeight||img.height))||d.ih||256;
      const mg=Math.max(iw,ih)+96, x0=pr.x*T, w=(d.fw||4)*32; it.bx=[x0-mg, by-ih-96, x0+Math.max(w,iw)+mg, by+64]; }
    list.push(it); }
  for(const g of G.map.gates){ if(g.isOpen) continue; const by=(g.y+g.h)*T;
    const paint=c=>{ if(g.vertical){ const img=GD.IMG.prop_gate_v; if(img){ const ih=img.naturalHeight||img.height, iw=img.naturalWidth||img.width; c.drawImage(img, g.x*T+16-iw/2, by-ih); }
      else { const x=g.x*T; c.fillStyle='#3a2a18'; c.fillRect(x+4,by-96,8,100); c.fillRect(x+20,by-96,8,100);
        c.fillStyle='#5a4030'; for(let k=0;k<4;k++) c.fillRect(x+5,by-88+k*22,22,6);
        c.fillStyle='#2a1c10'; c.fillRect(x+2,by-100,28,8); }
    } else GD.drawProp(c,g._gp||(g._gp={kind:'gate'}),g.x*T,by); };
    list.push({px:g.x*T+16,y:by,draw:()=>paint(ctx),occlude:paint}); }
  for(const f of (G.map.fences||[])){ const fx=f.i*T; if(!vis(fx,f.F,100)) continue; const paint=c=>GD.drawFence(c,f); list.push({px:fx+16,y:f.F,draw:()=>paint(ctx),occlude:paint}); }
  for(const n of G.npcs){ const body=()=>{ if(G.npcMark(n)){ const k=0.5+0.5*Math.sin(t*3.2); ctx.save(); ctx.globalAlpha=(0.45+0.35*k)*n._hb; ctx.strokeStyle='#ffd25a'; ctx.lineWidth=2; ctx.beginPath(); ctx.ellipse(n.px,n.py+1,15+3*k,6+1.2*k,0,0,Math.PI*2); ctx.stroke(); ctx.restore(); } GD.drawActor(ctx,n.look,n.anim||'idle',n.dir||0,n.at+t,n.px,n.py,n._hb<1?{ref:n,alpha:n._hb}:{ref:n}); ctx.globalAlpha=1; if(G.npcMark(n)){ ctx.fillStyle='#ffd25a'; ctx.globalAlpha=n._hb; ctx.font='bold 20px serif'; ctx.textAlign='center'; ctx.fillText('！',n.px,n.py-58+Math.sin(t*4)*3); ctx.globalAlpha=1; } };
    const occlude=c=>GD.drawActor(c,n.look,n.anim||'idle',n.dir||0,n.at+t,n.px,n.py,{ref:n,flash:0});
    // 20261204e：桌面兜底——镜头规则之外（地图下缘、镜头正在平移），NPC 头若落到底部热键栏（舞台 x 350–615，y≥476）就淡出，不让头/斗笠压在栏里
    let hb=1; if(!(GD.UI&&GD.UI.isTouch)){ const _f=GD.w2s(n.px,n.py), sxL=_f.X-22*Z, sxR=_f.X+22*Z, hy=_f.Y-((GD.SPR_H(n)||48)+30)*Z; if(sxR>=350&&sxL<=615){ if(hy>464) hb=Math.max(0,Math.min(1,(476-hy)/12)); if(_f.Y>466) hb=Math.min(hb,Math.max(0,Math.min(1,(480-_f.Y)/14))); } } // 20261204g：身体（脚点）压进热键栏也淡出
    n._hb=hb; if(hb<=0) continue;
    list.push({y:n.py,ax:n.px,ay:n.py,body,occlude:hb<1?null:occlude,draw:()=>{ if(hb>=0.5) actorShadow(ctx,n.look,n.px,n.py,{ref:n,anim:n.anim||'idle',dir:n.dir||0,t:n.at+t}); body(); }}); }
  for(const e of G.enemies){ const L=GD.LOOKS[e.D.look], vm=Math.max(80,(L&&(L.fy||L.fh))||80); if(!vis(e.x,e.y,vm)) continue;
    const body=()=>drawEnemy(ctx,e);
    const occlude=c=>{ const anim=(e.state==='windup'&&!e.boss)?'attack':e.anim; GD.drawActor(c,e.D.look,anim,e.dir,e.at,e.x,e.y-(e.z||0),{ref:e,p:e.animP,flash:0,alpha:e.dead?Math.max(0,1-e.t/1.4):1}); };
    list.push({y:e.y,ax:e.x,ay:e.y,body,occlude,draw:()=>{ actorShadow(ctx,e.D.look,e.x,e.y,{ref:e,z:e.z||0,anim:(e.state==='windup'&&!e.boss)?'attack':e.anim,dir:e.dir,t:e.at,p:e.animP}); body(); }}); }
  const p=G.p; const pbody=()=>{ GD.drawActor(ctx,'player',p.anim,p.dir,p.at,p.x,p.y,{ref:p,p:PROG(p),flash:p.flash,hitAng:p.hitAng,flashRate:5,alpha:p.iframe>0&&p.state==='dodge'?0.6:(p.state==='dead'?Math.max(0.3,1-p.t):1)}); if(p.counter>0){ctx.strokeStyle='rgba(140,210,255,0.7)';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y,18,7,0,0,7);ctx.stroke();} };
  const pocc=c=>GD.drawActor(c,'player',p.anim,p.dir,p.at,p.x,p.y,{ref:p,p:PROG(p),flash:0,alpha:p.state==='dead'?Math.max(0.3,1-p.t):1});
  list.push({y:p.y,ax:p.x,ay:p.y,body:pbody,occlude:pocc,draw:()=>{ actorShadow(ctx,'player',p.x,p.y,{ref:p,anim:p.anim,dir:p.dir,t:p.at,p:PROG(p)}); pbody(); }});
  // 屋檐：屋顶格已不可走；脚还在屋顶上沿与占地北沿之间的单位（贴着屋檐站在路上）画到屋前，不被屋瓦盖住
  if(G.map.roofs&&G.map.roofs.length){ for(const it of list){ if(!it.body) continue; for(const rf of G.map.roofs){ if(it.ax>rf.x0-10&&it.ax<rf.x1+10&&it.ay>rf.top-4&&it.ay<rf.fy){ it.y=rf.foot+0.5; break; } } } }
  if(GD.VOL2&&GD.VOL2.sort){
    // 排序（复审2）：整件物体（单位/树/栅栏/门）一律按脚底 y 与树根/栅脚排序，不抬键、不重画本体。
    // 单位脚 y < 树根 y（在树后）→ 先画，被树冠/垂枝盖住；脚 y ≥ 树根 y（在树前）→ 后画，盖住树冠/垂枝。同 y 时单位在后画。
    for(const it of list) it.k=it.y+(it.body?0.001:0);
    if(GD.SORT_BUMP){ // 复审1 旧法（仅对照截图用，默认关）：树侧单位抬键到树根之后
      const trees=list.filter(it=>it.tree).map(it=>it.tree);
      for(const it of list){ it.k=it.y; if(!it.body||!trees.length) continue;
        for(const tr of trees){ const dx=Math.abs(it.ax-tr.tx); if(dx<=14||dx>tr.hw+26) continue; if(it.ay<tr.ty&&it.ay>=tr.ty-56&&tr.ty+0.01>it.k) it.k=tr.ty+0.01; }
        for(const tr of trees){ if(Math.abs(it.ax-tr.tx)<=14&&it.ay<tr.ty&&it.k>=tr.ty) it.k=Math.max(it.y,tr.ty-0.01); } } }
    list.sort((a,b)=>(a.k-b.k)||(a.y-b.y));
    G._sortList=list; for(const it of list){ G._drawK=it.k; if(GD.PJ.on){ const ax=it.ax!=null?it.ax:(it.px!=null?it.px:0), ay=it.ay!=null?it.ay:it.y; pjAt(ctx,ax,ay); it.M=ctx.getTransform(); const oo=it.occlude; if(oo&&!oo._pj){ const M=it.M; it.occlude=function(c){ c.save(); const cm=c.getTransform(); /* 后处理里已按 oc.M 设过 */ oo(c); c.restore(); }; it.occlude._pj=1; } } it.draw(); } G._drawK=undefined; if(GD.PJ.on) world();
  } else {
  for(const it of list) it.k=it.y+(it.body?0.001:0);
  list.sort((a,b)=>a.y-b.y);
  G._sortList=list;
  // 旧法：每棵树画完立刻把脚在它前面/侧面的单位再画一遍
  const drawn=[];
  for(const it of list){
    G._drawK=it.k; it.draw();
    if(it.body) drawn.push(it);
    if(it.tree){ const tr=it.tree;
      for(const a of drawn){
        if(a.ay<tr.ty-tr.ih-4||a.ay>tr.ty+40||a.ax<tr.tx-tr.hw-24||a.ax>tr.tx+tr.hw+24) continue;
        const beside=a.ay>tr.ty-40 && Math.abs(a.ax-tr.tx)>18;
        const front=a.ay>=tr.ty-2;
        if(front||beside) a.body();
      }
    }
  }
  }
  PM_('sorted');
  // 夜色光照（屏幕空间）
  G._glowPunched=false; screen(); lighting(ctx,cx,cy,Z,t); PM_('lighting'); if(G._litFire&&(!G._glowPunched||GD.HICLAMP_FORCE)) clampCharHighlights(ctx,cx,cy,Z); world(); PM_('hiclamp');
  drawShadowPost(ctx); GD.drawFlashPost&&GD.drawFlashPost(ctx); GD.sceneFxPost&&GD.sceneFxPost(ctx,dt); /* 20261209 美术二：炊烟/前景遮挡/雨（20261204r 手工并） */ PM_('shadowPost');
  GD.drawRedPost&&GD.drawRedPost(ctx); // 20261204p：沈砚 v2.1 暗处红自发光（光照之后）
  // 光照之上：敌人预警、投射物、刀光（要保持醒目，不被夜色压暗）
  for(const e of G.enemies){ if(GD.PJ.on){ ctx.save(); pjAt(ctx,e.x,e.y,true); GD.ENEMY_TELEGRAPH(ctx,e); ctx.restore(); } else GD.ENEMY_TELEGRAPH(ctx,e); }
  for(const pr of G.projs){ ctx.save(); ctx.imageSmoothingEnabled=false; if(GD.PJ.on) pjAt(ctx,pr.x,pr.y); ctx.translate(Math.round(pr.x),Math.round(pr.y));
    const pim=GD.IMG['fx_projectile_'+pr.kind];
    if(pim&&(pr.kind==='qi'||pr.kind==='wave')){ ctx.rotate(Math.atan2(pr.vy,pr.vx)); const fr=Math.floor(pr.life*12)%3;
      if(pr.kind==='qi') ctx.drawImage(pim,fr*72,0,72,64,-36,-32,72,64); else ctx.drawImage(pim,fr*60,0,60,56,-30,-28,60,56); }
    else if(pim&&pr.kind==='dart'){ const fr=Math.floor(pr.life*24)%8; ctx.drawImage(pim,fr*24,0,24,24,-12,-12,24,24); }
    else { ctx.rotate(Math.atan2(pr.vy,pr.vx));
    if(pr.kind==='qi'){ // 回退：半透明、从刀身前方起，避免挡住刀
      ctx.globalAlpha=Math.min(0.55,pr.life*1.1); ctx.fillStyle='rgba(240,210,120,0.28)'; ctx.beginPath(); ctx.ellipse(20,0,26,11,0,0,7); ctx.fill();
      ctx.strokeStyle='rgba(255,230,160,0.75)'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.arc(22,0,18,-0.95,0.95); ctx.stroke(); }
    else if(pr.kind==='wave'){ ctx.globalAlpha=Math.min(0.7,pr.life*1.2); ctx.strokeStyle='rgba(236,228,200,0.85)'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(18,0,16,-1.0,1.0); ctx.stroke(); ctx.strokeStyle='rgba(200,214,230,0.7)'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(14,0,12,-0.9,0.9); ctx.stroke(); }
    else { ctx.fillStyle=pr.kind==='dart'?'#bfe0e8':'#d8c8a0'; ctx.fillRect(-10,-1.5,20,3); ctx.fillStyle='#fff'; ctx.fillRect(8,-2,4,4); } }
    ctx.restore(); }
  drawFX(ctx,false);
 PM_('fx_tele');  // 飘字（屏幕空间，字号不随镜头放大）
  screen(); ctx.textAlign='center'; for(const f of G.floats){ const k=f.t/0.9; ctx.globalAlpha=1-k*k; ctx.font=(GD.PJ.on?(f.big?'bold 21px ':'bold 15px '):(f.big?'bold 26px ':'bold 19px '))+'"Noto Serif CJK SC",serif'; ctx.lineWidth=3; ctx.strokeStyle='rgba(0,0,0,0.75)'; const _q=GD.PJ.on?GD.proj(f.x,f.y):null; const fx=_q?_q.X:(f.x-cx)*Z, fy=_q?_q.Y:(f.y-cy)*Z; ctx.strokeText(f.text,fx,fy); ctx.fillStyle=f.color; ctx.fillText(f.text,fx,fy); } ctx.globalAlpha=1;
  mist(ctx,dt); weather(ctx,dt); GD.sceneFxTop&&GD.sceneFxTop(ctx,dt); /* 20261209 美术二：前景遮挡+雨（雾之上） */ PM_('floats_mist_weather');
  if(!(G.script&&G.script.cine)&&!(G._guideHold>0)) drawGuide(ctx,cx,cy,Z); /* 20261204r：开局 3 秒不出任务箭头 */
  // 过场：上下黑边 + 淡入淡出
  const cineOn=!!(G.script&&G.script.cine&&(G.mode==='dialog'||G.mode==='scene')); G.lbox=U.clamp((G.lbox||0)+(cineOn?dt:-dt)*4,0,1);
  if(G.lbox>0){ const bh=Math.round(34*G.lbox); ctx.fillStyle='#000'; ctx.fillRect(0,0,GD.W,bh); ctx.fillRect(0,GD.H-bh,GD.W,bh); }
  if(G.fadeA>0){ ctx.fillStyle='rgba(0,0,0,'+Math.min(1,G.fadeA)+')'; ctx.fillRect(0,0,GD.W,GD.H); }
  if(GD.placeholderCount>0){ ctx.font='12px sans-serif'; ctx.fillStyle='rgba(255,255,255,0.35)'; ctx.textAlign='left'; ctx.fillText('临时占位美术（'+GD.placeholderCount+' 个素材待替换）',8,GD.H-8); }
  PM_('guide_tail');
};
function drawEnemy(ctx,e){
  const t=e.at; let anim=e.anim; if(e.state==='windup'&&!e.boss) anim='attack';
  const jit=((GD.FEEL2&&GD.FEEL2.on)&&e.hitAng!=null&&(e.hsT>0||(G.hitstop>0&&e.flash>=1)))?((G.rt.frame&1)?2:-2):0;
  GD.drawActor(ctx,e.D.look,anim,e.dir,t,e.x+Math.cos(e.hitAng||0)*jit,e.y-(e.z||0)+Math.sin(e.hitAng||0)*jit*0.5,{ref:e,p:e.animP,flash:e.flash,hitAng:e.hitAng,flashRate:8,windup:(!e.flash&&e.state==='windup')?0.16:0,alpha:e.dead?Math.max(0,1-e.t/1.4):1});
  if(!e.dead&&!e.boss&&e.hp<e.maxhp){ const w=36, by=e.y-(GD.SPR_H(e)+8); ctx.fillStyle='rgba(0,0,0,0.6)'; ctx.fillRect(e.x-w/2,by,w,4); ctx.fillStyle='#d23a2a'; ctx.fillRect(e.x-w/2,by,w*Math.max(0,e.hp/e.maxhp),4); }
  if(e.state==='stagger'){ ctx.fillStyle='#ffe070'; ctx.font='bold 14px serif'; ctx.textAlign='center'; ctx.fillText('✦',e.x+Math.sin(t*10)*8,e.y-(GD.SPR_H(e)+8)); }
}
G.npcMark = function(n){
  const s=G.s; const gq=G.questGoal('main'); if(gq&&gq[0]===G.map.id&&Math.abs(gq[1]*T-n.px)<40&&Math.abs(gq[2]*T-n.py)<48) return true;
  const side={sunpo:!s.q.s_cao&&!s.qd.s_cao,qian:!s.q.s_jiu&&!s.qd.s_jiu,laohan:!s.q.s_kuang&&!s.qd.s_kuang&&(s.q.main||0)>=6,douzi:!s.q.s_feng&&!s.qd.s_feng,amu:!s.q.s_lang&&!s.qd.s_lang,xiaolian:!s.q.s_lian&&!s.qd.s_lian,cap1:!s.f.cap1,cap2:!s.f.cap2,cap3:!s.f.cap3};
  return !!side[n.id];
};
})();
