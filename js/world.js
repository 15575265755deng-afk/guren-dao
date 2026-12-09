// 《故人刀》地图构建、碰撞、地面渲染
(function(){
const GD = window.GD, U = GD.U, T = 32;
const BASEISH = {0:1,4:1,11:1,14:1};

// ---------- 地块软过渡 ----------
// 草/土/石/河滩/暗石等相邻时，tile 边界是 32px 直线直角（像 Minecraft 方块）。
// 这里在烘地面时沿每条边界按连续噪声让两边互相“咬”进去几个像素，用邻格自己的贴图补，
// 凸角再削成圆弧；碰撞仍按 tile，视觉偏差最多 ±11px（水边 ±5px）。不改美术 png。
const SOFT_OK = {0:1,1:1,2:1,3:1,4:1,6:1,8:1,11:1,13:1,14:1,15:1};
// 栈道(5)不进 SOFT_OK：否则渡口/青石镇码头边会被咬进水里，和码头贴花打架。只允许 5 与祠砖(6)/地面(14)软接（旧祠南桥头）。
const DOCK_SOFT={5:1,6:1,14:1};
function canSoft(a,b){ return a!==b&&((SOFT_OK[a]&&SOFT_OK[b])||(DOCK_SOFT[a]&&DOCK_SOFT[b]&&(a===5||b===5))); }
function hsh(a,b){ let h=(Math.imul(a|0,374761393)+Math.imul(b|0,668265263))|0; h=Math.imul(h^(h>>>13),1274126177); h^=h>>>16; return (h>>>0)/4294967295; }
function vnoise(key,s,lam){ const x=s/lam, i=Math.floor(x), f=x-i, u=f*f*(3-2*f); return hsh(key,i)*(1-u)+hsh(key,i+1)*u; }
function edgeNoise(key,s,amp){ return ((vnoise(key,s,23)-0.5)*2*amp*0.75 + (vnoise(key+7919,s,8)-0.5)*2*amp*0.3); }
function softAmp(a,b){ const wet=a===3||b===3, bank=a===8||b===8||a===13||b===13; if(wet&&bank) return 12; if(wet) return 8; return 11; }
function softTiles(c,tiles,w,h,seed){
  const sc=document.createElement('canvas'); sc.width=sc.height=T; const sx=sc.getContext('2d'); sx.imageSmoothingEnabled=false;
  const rr=U.seeded(seed*3+1);
  // 把 id 的贴图按 (ox,oy) 这一格的位置取样画到 scratch，保证变体/纹理与目标格一致
  const tex=(id,ox,oy)=>{ sx.clearRect(0,0,T,T); sx.save(); sx.translate(-ox,-oy); GD.renderTile(sx,id,ox,oy,rr); sx.restore(); return sc; };
  const amp=softAmp;
  const corners=[];
  const nearCorner=(x,y)=>{ for(const p of corners){ const dx=x-p.vx,dy=y-p.vy; if(dx*dx+dy*dy<=p.R*p.R) return true; } return false; };
  // 先削凸角（再画边界噪声，把扇形的两条直边咬碎）。半径沿弧做噪声，避免规整四分之一圆泥坑。
  for(let j=1;j<h;j++) for(let i=1;i<w;i++){
    const q=[tiles[(j-1)*w+i-1],tiles[(j-1)*w+i],tiles[j*w+i-1],tiles[j*w+i]]; // 左上 右上 左下 右下
    if(!q.every(v=>SOFT_OK[v]||v===5)) continue;
    if(q.some(v=>v===5)&&!q.every(v=>DOCK_SOFT[v])) continue;
    let lone=-1; for(let k=0;k<4;k++){ const o=q.filter((_,m)=>m!==k); if(o[0]===o[1]&&o[1]===o[2]&&q[k]!==o[0]){ lone=k; break; } }
    if(lone<0) continue;
    const maj=q[lone===0?1:0], vx=i*T, vy=j*T, cxi=(lone%2)?i:i-1, cyi=lone>1?j:j-1;
    const r0=Math.round(11+hsh(i*31+j,seed)*7+(maj===3||q[lone]===3?-6:0));
    const a0=[Math.PI,1.5*Math.PI,0.5*Math.PI,0][lone], a1=a0+Math.PI/2;
    c.save(); c.beginPath(); c.moveTo(vx,vy);
    const steps=10; for(let s=0;s<=steps;s++){ const ang=a0+(a1-a0)*s/steps, rr0=r0*(0.72+0.48*hsh(i*19+j*23+s,seed)); c.lineTo(vx+Math.cos(ang)*rr0,vy+Math.sin(ang)*rr0); }
    c.closePath(); c.clip();
    tex(maj,cxi*T,cyi*T); c.drawImage(sc,cxi*T,cyi*T); c.restore();
    // 扇形两条直半径再咬碎，避免凸角留下直角小泥块（官道 80,16 / 渡口 77,13 一类缺口）
    const lx=(lone%2)?i:i-1, ly=lone>1?j:j-1, sx=(lone%2)?1:-1, sy=(lone>1)?1:-1, R=r0+5;
    corners.push({vx,vy,R});
    tex(maj,lx*T,ly*T);
    for(let t=0;t<R;t++){
      // 单调映射，避免 Math.abs 在 0 附近折返成梳齿
      const nh=Math.max(GD.OLD_CHEW?2:4,Math.round(4+edgeNoise(7200+i*13+j,t,8))); // 下限 2→4：扇形与直半径交界不再漏 1px 草
      const nv=Math.max(GD.OLD_CHEW?2:4,Math.round(4+edgeNoise(7300+j*13+i,t,8)));
      const tp=GD.OLD_CHEW?1:Math.min(1,(R-t)/6); // 咬边条末端 6px 渐收到 0，避免末列留 1px 竖/横刺
      const dh=Math.min(Math.round(nh*tp),T-1), dv=Math.min(Math.round(nv*tp),T-1);
      const hx=vx+(sx>0?t:-t-1);
      if(sy>0) c.drawImage(sc,hx-lx*T,0,1,dh,hx,vy,1,dh);
      else c.drawImage(sc,hx-lx*T,T-dh,1,dh,hx,vy-dh,1,dh);
      const vy2=vy+(sy>0?t:-t-1);
      if(sx>0) c.drawImage(sc,0,vy2-ly*T,dv,1,vx,vy2,dv,1);
      else c.drawImage(sc,T-dv,vy2-ly*T,dv,1,vx-dv,vy2,dv,1);
    }
  }
  for(let j=0;j<h;j++) for(let i=0;i<w;i++){
    const a=tiles[j*w+i]; if(!SOFT_OK[a]&&!DOCK_SOFT[a]) continue; // 5(栈道)只与 6/14 软接，canSoft 已限制
    if(i+1<w){ const b=tiles[j*w+i+1]; if(canSoft(a,b)){ const x0=(i+1)*T, key=1000+i, A0=amp(a,b); let cur=0;
      for(let t=0;t<T;t++){ const y=j*T+t, nc=nearCorner(x0,y); if(nc&&!GD.OLD_CHEW) continue; /* 凸角半径内不再画直边噪声：之前 ±2 会把 1px 草/土带回扇形里 */ const A=nc?Math.min(A0,2):A0; const n=Math.round(edgeNoise(key,j*T+t,A)); if(!n) continue; const d=Math.min(Math.abs(n),T-1);
        if(n>0){ if(cur!==1){ tex(b,i*T,j*T); cur=1; } c.drawImage(sc,T-d,t,d,1,x0-d,y,d,1); }
        else { if(cur!==2){ tex(a,(i+1)*T,j*T); cur=2; } c.drawImage(sc,0,t,d,1,x0,y,d,1); } } } }
    if(j+1<h){ const b=tiles[(j+1)*w+i]; if(canSoft(a,b)){ const y0=(j+1)*T, key=5000+j, A0=amp(a,b); let cur=0;
      for(let t=0;t<T;t++){ const x=i*T+t, nc=nearCorner(x,y0); if(nc&&!GD.OLD_CHEW) continue; const A=nc?Math.min(A0,2):A0; const n=Math.round(edgeNoise(key,i*T+t,A)); if(!n) continue; const d=Math.min(Math.abs(n),T-1);
        if(n>0){ if(cur!==1){ tex(b,i*T,j*T); cur=1; } c.drawImage(sc,t,T-d,1,d,x,y0-d,1,d); }
        else { if(cur!==2){ tex(a,i*T,(j+1)*T); cur=2; } c.drawImage(sc,t,0,1,d,x,y0,1,d); } } } }
  }
}

// 同类地面的明暗用低频噪声缓慢变化：大块柔光/柔影（径向渐变，无直边），盖住逐格变体的跳变和 32px 重复感。
function softTint(c,tiles,w,h,seed){
  const FAM={0:1,4:1,11:1,14:1,1:0.8,8:0.6,2:0.5,15:0.5}; const r=U.seeded(seed*17+5);
  const n=Math.round(w*h/9);
  c.save();
  for(let k=0;k<n;k++){ const i=r()*w|0, j=r()*h|0, f=FAM[tiles[j*w+i]]; if(!f) continue;
    const x=i*T+r()*T, y=j*T+r()*T, R=50+r()*90, dark=r()<0.55, a=(0.05+r()*0.07)*f;
    const g=c.createRadialGradient(x,y,0,x,y,R); const col=dark?'8,16,10':'196,186,130';
    g.addColorStop(0,'rgba('+col+','+a+')'); g.addColorStop(0.55,'rgba('+col+','+(a*0.45)+')'); g.addColorStop(1,'rgba('+col+',0)');
    c.save(); c.translate(x,y); c.rotate(r()*3.14); c.scale(1,0.55+r()*0.45); c.translate(-x,-y);
    c.fillStyle=g; c.beginPath(); c.arc(x,y,R,0,7); c.fill(); c.restore(); }
  c.restore();
}

// 青石镇砖墙与水/河滩/草地的交界：只软化墙脚，不把整圈石墙纳入 SOFT_OK。
function softenWallFoot(c,tiles,w,h,seed){
  const sc=document.createElement('canvas'); sc.width=sc.height=T; const sx=sc.getContext('2d'); sx.imageSmoothingEnabled=false;
  const rr=U.seeded(seed*3+1);
  const tex=(id,ox,oy)=>{ sx.clearRect(0,0,T,T); sx.save(); sx.translate(-ox,-oy); GD.renderTile(sx,id,ox,oy,rr); sx.restore(); return sc; };
  const FOOT={0:1,1:1,3:1,8:1,13:1};
  const amp=(a,b)=>(a===3||b===3)?10:8;
  for(let j=0;j<h;j++) for(let i=0;i<w;i++){
    const a=tiles[j*w+i];
    if(i+1<w){ const b=tiles[j*w+i+1]; const ok=(a===12&&FOOT[b])||(b===12&&FOOT[a]);
      if(ok){ const x0=(i+1)*T, key=9000+i, A=amp(a,b); let cur=0;
        for(let t=0;t<T;t++){ const n=Math.round(edgeNoise(key,j*T+t,A)); if(!n) continue; const d=Math.min(Math.abs(n),T-1), y=j*T+t;
          if(n>0){ if(cur!==1){ tex(b,i*T,j*T); cur=1; } c.drawImage(sc,T-d,t,d,1,x0-d,y,d,1); }
          else { if(cur!==2){ tex(a,(i+1)*T,j*T); cur=2; } c.drawImage(sc,0,t,d,1,x0,y,d,1); } } } }
    if(j+1<h){ const b=tiles[(j+1)*w+i]; const ok=(a===12&&FOOT[b])||(b===12&&FOOT[a]);
      if(ok){ const y0=(j+1)*T, key=9100+j, A=amp(a,b); let cur=0;
        for(let t=0;t<T;t++){ const n=Math.round(edgeNoise(key,i*T+t,A)); if(!n) continue; const d=Math.min(Math.abs(n),T-1), x=i*T+t;
          if(n>0){ if(cur!==1){ tex(b,i*T,j*T); cur=1; } c.drawImage(sc,t,T-d,1,d,x,y0-d,1,d); }
          else { if(cur!==2){ tex(a,i*T,(j+1)*T); cur=2; } c.drawImage(sc,t,0,1,d,x,y0,1,d); } } } }
  }
}

GD.buildMap = function(id){
  const D = GD.MAPS[id]; const w=D.w,h=D.h;
  const tiles = new Uint8Array(w*h).fill(D.base);
  const block = new Uint8Array(w*h);
  const props=[], gates=[], decals=[]; const rng=U.seeded(D.seed); let treeCall=0;
  const reserved=[]; const res=(x,y)=>reserved.push([x,y]);
  if(D.start) res(D.start.x,D.start.y);
  (D.npcs||[]).forEach(n=>res(n.x,n.y)); (D.chests||[]).forEach(c=>res(c.x,c.y)); (D.nodes||[]).forEach(n=>res(n[1]+.5,n[2]+.5));
  (D.acts||[]).forEach(a=>res(a.x,a.y)); (D.spawns||[]).forEach(g=>g.list.forEach(e=>res(e[1]+.5,e[2]+.5)));
  (D.exits||[]).forEach(e=>{res(e.x+e.w/2,e.y+e.h/2);res(e.tx||0,e.ty||0);});
  const set=(x,y,t)=>{ if(x>=0&&y>=0&&x<w&&y<h) tiles[y*w+x]=t; };
  const mark=(x,y,ww,hh)=>{ for(let j=y;j<y+hh;j++) for(let i=x;i<x+ww;i++) if(i>=0&&j>=0&&i<w&&j<h) block[j*w+i]=1; };
  const B = {
    fill(x,y,ww,hh,t){ for(let j=y;j<y+hh;j++) for(let i=x;i<x+ww;i++) set(i,j,t); },
    rect(x,y,ww,hh,t){ for(let i=x;i<x+ww;i++){set(i,y,t);set(i,y+hh-1,t);} for(let j=y;j<y+hh;j++){set(x,j,t);set(x+ww-1,j,t);} },
    border(t,th){ th=th||1; B.fill(0,0,w,th,t); B.fill(0,h-th,w,th,t); B.fill(0,0,th,h,t); B.fill(w-th,0,th,h,t); },
    wall(x1,y1,x2,y2,t){ const n=Math.max(Math.abs(x2-x1),Math.abs(y2-y1)); for(let k=0;k<=n;k++) set(Math.round(x1+(x2-x1)*k/n),Math.round(y1+(y2-y1)*k/n),t); },
    path(pts,width,t){ for(let p=0;p<pts.length-1;p++){ const [x1,y1]=pts[p],[x2,y2]=pts[p+1]; const n=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)*2));
      for(let k=0;k<=n;k++){ const cx=x1+(x2-x1)*k/n, cy=y1+(y2-y1)*k/n; const o=Math.floor(width/2); for(let j=-o;j<width-o;j++) for(let i=-o;i<width-o;i++) set(Math.round(cx)+i,Math.round(cy)+j,t);} } },
    prop(kind,x,y,o){ o=o||{}; const d=GD.PROPDEFS[kind]; const pr={kind,x,y,fw:d.fw,fh:d.fh,img:o.img,label:o.label,labelDy:o.labelDy,color:o.color,broken:o.broken,text:o.text,ang:o.ang||0,flip:!!o.flip,solid:o.solid!==false}; props.push(pr); if(pr.solid) mark(x,y,d.fw,d.fh); return pr; },
    house(kind,x,y,label){ return B.prop(kind,x,y,{label}); },
    gate(gid,x,y,open,vertical,kind){ gates.push({id:gid,x,y,w:vertical?1:3,h:vertical?3:1,open,vertical:!!vertical}); },
    decal(kind,x,y,o){ o=o||{}; decals.push({kind,x,y,ang:o.ang||0,flip:!!o.flip,a:o.a==null?1:o.a}); },
    trees(x,y,ww,hh,n,kinds){
      // 20261204n：有冻结数据（js/data_trees.js）的地图按坐标种树，不再用共享随机序列（否则改出生点会让树整张图重排）
      const fx=GD.FIXED_TREES&&GD.FIXED_TREES[id]; if(fx){ const L=fx[treeCall++]||[]; for(const [k,tx,ty,im] of L) B.prop(k,tx,ty,im?{img:im}:undefined); return; } // 20261209 美术二：第 4 项=树种变体图
      let tries=0,placed=0;
      while(placed<n&&tries<n*30){ tries++;
        const tx=x+Math.floor(rng()*ww), ty=y+Math.floor(rng()*hh);
        if(tx<1||ty<1||tx>=w-1||ty>=h-1) continue;
        if(!BASEISH[tiles[ty*w+tx]]) continue;
        let ok=true; for(let j=-1;j<=1&&ok;j++) for(let i=-1;i<=1;i++){ const k=(ty+j)*w+tx+i; if(block[k]||!(BASEISH[tiles[k]]||tiles[k]===7||tiles[k]===12)) {ok=false;break;} }
        if(!ok) continue;
        if(reserved.some(r=>Math.abs(r[0]-tx-.5)<2.2&&Math.abs(r[1]-ty-.5)<2.2)) continue;
        B.prop(kinds[Math.floor(rng()*kinds.length)],tx,ty); placed++;
      }
    },
  };
  D.build(B);
  const M = {id,def:D,name:D.name,w,h,tiles,block,props,gates,decals,pw:w*T,ph:h*T};
  GD._bakeMap=id;
  if(id==='guandao'||id==='shanzhai'||id==='dukou'||id==='qingshi'||id==='jiuci') GD.autoDecalS2(M);
  GD.autoDockEdges(M);
  if(id==='qingshi') GD.dressQingshiBanks(M);
  if(id==='qingshi') GD.clearQingshiEastGate(M);
  if(id==='qingshi'||id==='guandao') GD.blockRoofs(M);
  if(id==='qingshi') GD.fillQingshiAlleyCorner(M);
  GD.blockNorthMargin(M); // 20261204g：最北 1 格不可走（避开出口格），北沿头不再出画
  M.solidAt = function(tx,ty){
    if(tx<0||ty<0||tx>=w||ty>=h) return true;
    const k=ty*w+tx; if(GD.SOLID_TILES[tiles[k]]||block[k]) return true;
    for(const g of gates){ if(!g.isOpen && tx>=g.x&&tx<g.x+g.w&&ty>=g.y&&ty<g.y+g.h) return true; }
    return false;
  };
  M.solidPx = (x,y)=>M.solidAt(Math.floor(x/T),Math.floor(y/T));
  M.refreshGates = function(s){ for(const g of gates) g.isOpen=!!g.open(s); };
  // 地面预渲染
  const cv=document.createElement('canvas'); cv.width=M.pw; cv.height=M.ph; const c=cv.getContext('2d');
  const r2=U.seeded(D.seed*7+3);
  for(let j=0;j<h;j++) for(let i=0;i<w;i++){ const id=tiles[j*w+i]; if(id===9&&GD.renderFenceBase&&GD.IMG.tile9_strip) GD.renderFenceBase(c,tiles,w,h,i,j,r2); else GD.renderTile(c,id,i*T,j*T,r2); } // tile9：美术二挂钩替代 tile9_base 整格
  if(!GD.IMG.tileset){ // 占位：路/水边缘柔化
    c.globalAlpha=0.18; for(let j=1;j<h-1;j++) for(let i=1;i<w-1;i++){ const t=tiles[j*w+i]; if(t===3&&tiles[(j-1)*w+i]!==3){c.fillStyle='#d8e8f0';c.fillRect(i*T,j*T,T,3);} if(GD.SOLID_TILES[t]&&!GD.SOLID_TILES[tiles[(j+1)*w+i]]){c.fillStyle='#000';c.fillRect(i*T,(j+1)*T,T,6);} }
    c.globalAlpha=1;
  }
  // 打破规整地砖格：错缝、裂痕、青苔、落叶、车辙、缝草（烘进地面，不改美术 png）
  { const rd=U.seeded(D.seed*29+11); const ROAD={2:1,6:0.75,15:0.55}; // 石板/祠砖/暗石。土路(1)/河滩(8)不用石色灰椭圆
    const DIRT={1:1,8:1};
    const isR=(i,j)=>i>=0&&j>=0&&i<w&&j<h&&ROAD[tiles[j*w+i]];
    const isD=(i,j)=>i>=0&&j>=0&&i<w&&j<h&&DIRT[tiles[j*w+i]];
    // 部分格子轻微错位重绘，打断 32 像素对齐（石路+土路）
    for(let j=0;j<h;j++) for(let i=0;i<w;i++){ const tid=tiles[j*w+i];
      if(tid===6||(id==='jiuci'&&tid===14)) continue; // 大图地砖错位会露出 2px 接缝
      if(!(isR(i,j)||isD(i,j))||rd()>0.28) continue;
      const ox=(rd()*5|0)-2, oy=(rd()*5|0)-2; if(!ox&&!oy) continue;
      c.save(); c.beginPath(); c.rect(i*T,j*T,T,T); c.clip(); // 错位只在本格内，不再把 2px 直边溢到邻格
      GD.renderTile(c,tiles[j*w+i],i*T+ox,j*T+oy,r2); c.restore(); }
    softTiles(c,tiles,w,h,D.seed);
    if(id==='qingshi') softenWallFoot(c,tiles,w,h,D.seed);
    softTint(c,tiles,w,h,D.seed);
    // 跨格色斑：径向渐变，避免硬边扁椭圆（黑风寨暗石地面尤其明显）
    for(let n=0;n<w*h*1.15;n++){ const i=rd()*w|0, j=rd()*h|0; if(!isR(i,j)) continue;
      const x=i*T+rd()*30-8, y=j*T+rd()*30-8, rx=7+rd()*18, ry=5+rd()*13, t=rd();
      const a=t<0.3?0.18:t<0.55?0.15:t<0.8?0.14:0.09;
      const col=t<0.3?'36,50,36':t<0.55?'70,56,40':t<0.8?'24,26,30':'210,198,170';
      const R=Math.max(rx,ry), g=c.createRadialGradient(x,y,0,x,y,R);
      g.addColorStop(0,'rgba('+col+','+a+')'); g.addColorStop(0.55,'rgba('+col+','+(a*0.4)+')'); g.addColorStop(1,'rgba('+col+',0)');
      c.save(); c.translate(x,y); c.rotate((rd()-0.5)*0.9); c.scale(1,ry/rx); c.translate(-x,-y);
      c.fillStyle=g; c.beginPath(); c.arc(x,y,R,0,7); c.fill(); c.restore(); }
    // 土路/河滩：土色软边斑（径向渐变，不用石色灰椭圆）
    for(let n=0;n<w*h*0.55;n++){ const i=rd()*w|0, j=rd()*h|0; if(!isD(i,j)) continue;
      const x=i*T+rd()*32, y=j*T+rd()*32, R=10+rd()*22, dark=rd()<0.55, a=0.10+rd()*0.10;
      const col=dark?'62,46,28':'176,148,104';
      const g=c.createRadialGradient(x,y,0,x,y,R);
      g.addColorStop(0,'rgba('+col+','+a+')'); g.addColorStop(0.55,'rgba('+col+','+(a*0.4)+')'); g.addColorStop(1,'rgba('+col+',0)');
      c.save(); c.translate(x,y); c.rotate(rd()*3); c.scale(1,0.55+rd()*0.5); c.translate(-x,-y);
      c.fillStyle=g; c.beginPath(); c.arc(x,y,R,0,7); c.fill(); c.restore(); }
    const softBlob=(x,y,rx,ry,rot,col,a)=>{ if(GD.OLD_BLOB){ c.fillStyle='rgba('+col+','+a+')'; c.beginPath(); c.ellipse(x,y,rx,ry,rot,0,7); c.fill(); return; } const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,'rgba('+col+','+a+')'); g.addColorStop(0.45,'rgba('+col+','+(a*0.7)+')'); g.addColorStop(1,'rgba('+col+',0)');
      c.save(); c.translate(x,y); c.rotate(rot); c.scale(rx,ry); c.fillStyle=g; c.beginPath(); c.arc(0,0,1,0,7); c.fill(); c.restore(); };
    // 用石色斑盖住一部分砖缝十字，让网格残缺（仅石板类）
    for(let j=1;j<h;j++) for(let i=1;i<w;i++){
      if(!isR(i,j)||!isR(i-1,j)||!isR(i,j-1)||rd()>0.32) continue;
      const lt=rd()<0.5, col=lt?'96,94,88':'72,74,70', a=lt?0.58:0.52; // 径向渐变软边，不再是硬边纯色椭圆（rd 调用顺序不变，布局不变）
      softBlob(i*T+(rd()-0.5)*5,j*T+(rd()-0.5)*5,5+rd()*7,3.5+rd()*5,rd()*4,col,a); }
    // 大块磨蚀，盖住成片砖缝（仅石板类）
    for(let n=0;n<w*h*0.16;n++){ const i=rd()*w|0, j=rd()*h|0; if(!isR(i,j)) continue;
      const lt=rd()<0.5, col=lt?'90,88,82':'62,64,60', a=lt?0.38:0.32;
      softBlob(i*T+rd()*20,j*T+rd()*20,14+rd()*24,8+rd()*16,(rd()-0.5)*0.8,col,a); }
    // 裂痕：折线穿过多格
    const cracks=Math.floor(w*h*0.07);
    for(let n=0;n<cracks;n++){ let x=rd()*w*T, y=rd()*h*T; if(!isR(x/T|0,y/T|0)) continue;
      c.strokeStyle='rgba(16,18,22,0.32)'; c.lineWidth=1; c.lineCap='round'; c.beginPath(); c.moveTo(x,y);
      let ang=rd()*6.28; for(let k=0;k<4+rd()*5;k++){ ang+=(rd()-0.5)*1.15; x+=Math.cos(ang)*(8+rd()*14); y+=Math.sin(ang)*(6+rd()*10); c.lineTo(x,y); } c.stroke(); }
    // 车辙：沿成段石板路画细长双槽
    for(let j=0;j<h;j++){ let run=0,start=0; for(let i=0;i<=w;i++){ const ok=i<w&&tiles[j*w+i]===2;
      if(ok){ if(!run) start=i; run++; } else { if(run>=7&&rd()<0.9){ const y1=j*T+9+rd()*11, y2=y1+5+rd()*4, x0=start*T+6, x1=(start+run)*T-6;
        c.strokeStyle='rgba(20,22,24,0.22)'; c.lineWidth=1.8+rd(); c.lineCap='round';
        c.beginPath(); c.moveTo(x0,y1); c.quadraticCurveTo((x0+x1)/2,y1+(rd()-0.5)*8,x1,y1+(rd()-0.5)*5); c.stroke();
        c.beginPath(); c.moveTo(x0,y2); c.quadraticCurveTo((x0+x1)/2,y2+(rd()-0.5)*8,x1,y2+(rd()-0.5)*5); c.stroke(); } run=0; } } }
    for(let i=0;i<w;i++){ let run=0,start=0; for(let j=0;j<=h;j++){ const ok=j<h&&tiles[j*w+i]===2;
      if(ok){ if(!run) start=j; run++; } else { if(run>=7&&rd()<0.85){ const x1=i*T+9+rd()*11, x2=x1+5+rd()*4, y0=start*T+6, y1=(start+run)*T-6;
        c.strokeStyle='rgba(20,22,24,0.2)'; c.lineWidth=1.8+rd(); c.lineCap='round';
        c.beginPath(); c.moveTo(x1,y0); c.quadraticCurveTo(x1+(rd()-0.5)*8,(y0+y1)/2,x1+(rd()-0.5)*5,y1); c.stroke();
        c.beginPath(); c.moveTo(x2,y0); c.quadraticCurveTo(x2+(rd()-0.5)*8,(y0+y1)/2,x2+(rd()-0.5)*5,y1); c.stroke(); } run=0; } } }
    // 青苔、缝草、落叶
    for(let n=0;n<w*h*1.15;n++){ const i=rd()*w|0, j=rd()*h|0; if(!isR(i,j)) continue;
      const x=i*T+rd()*32, y=j*T+rd()*32, t=rd();
      if(t<0.4){ c.fillStyle='rgba(36,70,40,0.28)'; c.beginPath(); c.ellipse(x,y,2+rd()*5,1.2+rd()*2.5,rd()*3,0,7); c.fill(); }
      else if(t<0.7){ c.strokeStyle='rgba(46,90,42,0.45)'; c.lineWidth=1; const h0=3+rd()*5; c.beginPath(); c.moveTo(x,y); c.lineTo(x+(rd()-0.5)*3,y-h0); c.moveTo(x+1.5,y); c.lineTo(x+2+(rd()-0.5)*2,y-h0*0.7); c.stroke(); }
      else { c.fillStyle=rd()<0.5?'rgba(150,92,42,0.5)':'rgba(90,60,32,0.45)'; c.save(); c.translate(x,y); c.rotate(rd()*6); c.beginPath(); c.ellipse(0,0,3.2+rd()*2,1.4,0,0,7); c.fill(); c.restore(); } }
  }
  // 水面暗纹波纹：低 alpha 横纹与轻弯曲，不要色块。所有含 tile 3/13 的图都烘进去。
  { const wr=U.seeded(D.seed*41+9);
    c.save(); c.lineCap='round'; c.lineJoin='round';
    for(let j=0;j<h;j++) for(let i=0;i<w;i++){ const t=tiles[j*w+i]; if(t!==3&&t!==13) continue;
      const x=i*T, y=j*T, n=2+(wr()<0.45?1:0);
      for(let k=0;k<n;k++){
        const yy=y+5+wr()*22, x0=x+1+wr()*8, x1=x+22+wr()*8, mid=(x0+x1)/2, dip=(wr()-0.5)*3.2*(id==='qingshi'?0:1); // 青石镇河面压平：横纹不弯
        c.strokeStyle=wr()<0.55?'rgba(5,10,20,0.24)':'rgba(210,222,230,0.08)'; c.lineWidth=1;
        { const ey=(wr()-0.5)*1.4; const yq=id==='qingshi'?Math.round(yy)+0.5:yy; c.beginPath(); c.moveTo(x0,yq); c.quadraticCurveTo(mid,yq+dip,x1,id==='qingshi'?yq:yy+ey); c.stroke(); }
      }
    }
    c.restore();
  }
  // 湿青石：积水反光和路面油光（烘进地面，不改美术 png）。积水偏暖白/浅墨，避开发蓝。
  { const rw=U.seeded(D.seed*13+5), WET={2:1,6:0.55,15:0.55,1:0.25,8:0.35};
    const lamps=[];
    for(const pr of props){ const d=GD.PROPDEFS[pr.kind]; if(!d) continue;
      if(pr.kind==='lantern'||pr.kind==='brazier'||pr.kind==='stall') lamps.push({x:(pr.x+d.fw/2)*T,y:(pr.y+d.fh)*T,r:pr.kind==='stall'?90:130});
      else if(pr.kind&&pr.kind.startsWith('house')) lamps.push({x:(pr.x+d.fw/2)*T,y:(pr.y+d.fh)*T+8,r:d.fw*22}); }
    for(let j=0;j<h;j++) for(let i=0;i<w;i++){ const wk=WET[tiles[j*w+i]]; if(!wk) continue; const x=i*T, y=j*T;
      if(rw()<0.35*wk){ c.fillStyle='rgba(230,214,185,0.10)'; c.fillRect(x+2+rw()*12,y+5+Math.floor(rw()*3)*9,10+rw()*14,1); }
      if(rw()<0.16*wk){ const px=x+7+rw()*16, py=y+10+rw()*12, rx=6+rw()*11, ry=2.2+rw()*2.4;
        c.fillStyle='rgba(18,24,32,0.22)'; c.beginPath(); c.ellipse(px,py,rx,ry,0,0,7); c.fill();
        c.fillStyle='rgba(236,220,190,0.18)'; c.beginPath(); c.ellipse(px-rx*0.12,py-ry*0.25,rx*0.55,ry*0.35,0,0,7); c.fill(); }
    }
    c.save();
    for(const L of lamps){
      for(let n=0;n<3;n++){
        const ang=-0.2+rw()*0.4, len=28+rw()*46, ox=(rw()-0.5)*18;
        const x=L.x+ox, y=L.y+6+rw()*8;
        const g=c.createLinearGradient(x,y,x,y+len);
        g.addColorStop(0,'rgba(240,180,90,0.16)'); g.addColorStop(0.45,'rgba(230,160,70,0.07)'); g.addColorStop(1,'rgba(230,160,70,0)');
        c.fillStyle=g; c.beginPath(); c.ellipse(x,y+len*0.35,4+rw()*4,len*0.5,ang,0,7); c.fill();
      }
    }
    c.restore();
  }
  if(id==='shanzhai'&&!GD.NO_SZ_LIFT){ // 黑风寨地面整体略提亮约 25%（只动地面烘焙，不动光照/角色），免得雷九黑衣融进地里
    const tmp=document.createElement('canvas'); tmp.width=cv.width; tmp.height=cv.height; tmp.getContext('2d').drawImage(cv,0,0);
    c.save(); c.setTransform(1,0,0,1,0,0); c.globalCompositeOperation='lighter'; c.globalAlpha=0.25; c.drawImage(tmp,0,0); c.restore(); }
  M.ground=cv; GD._bakeMap=null;
  // 小地图
  const mm=document.createElement('canvas'); mm.width=w; mm.height=h; const mc=mm.getContext('2d'); const img=mc.createImageData(w,h);
  const MC={0:[77,107,58],1:[150,125,90],2:[130,130,128],3:[45,79,98],4:[60,90,48],5:[122,90,54],6:[110,104,96],7:[45,42,40],8:[154,138,104],9:[70,48,30],10:[61,53,48],11:[85,117,66],12:[70,70,68],13:[79,115,128],14:[107,90,58],15:[58,58,62]};
  for(let k=0;k<w*h;k++){ let col=MC[tiles[k]]||[0,0,0]; if(block[k]) col=col.map(v=>v*0.55); col=[col[0]*0.45+18*0.55,col[1]*0.45+32*0.55,col[2]*0.45+51*0.55+8].map(v=>Math.round(Math.min(255,v))); /* 夜色：向墨青 #122033 压暗 */ img.data.set([col[0],col[1],col[2],255],k*4); }
  mc.putImageData(img,0,0); M.mini=mm;
  if(GD.fenceBuild) M.fences=GD.fenceBuild(M);
  return M;
};
// 移动+碰撞（圆 vs 格）
GD.moveActor = function(M,a,dx,dy){
  const r=a.r||11;
  const tryAxis=(nx,ny)=>{ const x0=Math.floor((nx-r)/T),x1=Math.floor((nx+r)/T),y0=Math.floor((ny-r*0.6)/T),y1=Math.floor((ny+r*0.5)/T);
    for(let j=y0;j<=y1;j++) for(let i=x0;i<=x1;i++) if(M.solidAt(i,j)) return false; return true; };
  let moved=false;
  if(dx){ if(tryAxis(a.x+dx,a.y)){a.x+=dx;moved=true;} else { // slide along wall
      for(const s of [4,-4,8,-8,12,-12,16,-16]) if(!dy&&tryAxis(a.x+dx,a.y+s)&&tryAxis(a.x,a.y+s)){a.y+=Math.sign(s)*Math.min(Math.abs(dx),Math.abs(s)); moved=true; break;} } }
  if(dy){ if(tryAxis(a.x,a.y+dy)){a.y+=dy;moved=true;} else { for(const s of [4,-4,8,-8,12,-12,16,-16]) if(!dx&&tryAxis(a.x+s,a.y+dy)&&tryAxis(a.x+s,a.y)){a.x+=Math.sign(s)*Math.min(Math.abs(dy),Math.abs(s)); moved=true; break;} } }
  // 玩家被一小段障碍（桶、灯笼座）顶住时：纯竖/纯横按键，在 48px 内找最近的缺口，沿墙边滑过去（原来最多滑 16px，宽一点的障碍会像隐形墙一样原地踏步）
  if(!moved && (dx||dy) && !(dx&&dy) && GD.G && a===GD.G.p){
    const sp=Math.abs(dx||dy)*0.9+0.6;
    for(let s=20;s<=48;s+=4) for(const sg of [1,-1]){
      const off=s*sg; let clear=false, lane=true;
      if(dy){ clear=tryAxis(a.x+off,a.y+dy)&&tryAxis(a.x+off,a.y); for(let q=4;q<=s&&lane;q+=4) if(!tryAxis(a.x+q*sg,a.y)) lane=false; }
      else { clear=tryAxis(a.x+dx,a.y+off)&&tryAxis(a.x,a.y+off); for(let q=4;q<=s&&lane;q+=4) if(!tryAxis(a.x,a.y+q*sg)) lane=false; }
      if(clear&&lane){ if(dy) a.x+=sg*Math.min(sp,s); else a.y+=sg*Math.min(sp,s); moved=true; break; }
    }
    if(moved) a._edgeSlide=true;
  }
  // 斜向推进凹角：两轴都被挡时，按单轴各试一次滑墙（原逻辑只在纯横/纯竖输入时滑），免得在墙角原地踏步
  if(!moved && dx && dy){
    for(const s of [4,-4,8,-8,12,-12,16,-16,20,-20]){
      if(tryAxis(a.x+dx,a.y+s)&&tryAxis(a.x,a.y+s)&&Math.sign(s)===Math.sign(dy)){ a.y+=Math.sign(s)*Math.min(Math.abs(dx)+Math.abs(dy),Math.abs(s)); moved=true; break; }
      if(tryAxis(a.x+s,a.y+dy)&&tryAxis(a.x+s,a.y)&&Math.sign(s)===Math.sign(dx)){ a.x+=Math.sign(s)*Math.min(Math.abs(dx)+Math.abs(dy),Math.abs(s)); moved=true; break; }
    }
  }
  // If the move box already overlaps a solid, or we are hugged against a map edge and cannot slide, nudge to the nearest free point.
  if(!moved && (dx||dy)){
    const trapped=!tryAxis(a.x,a.y);
    const nearEdge=M&&((a.x<40)||(a.x>(M.pw||0)-40)||(a.y<40)||(a.y>(M.ph||0)-40));
    if(trapped || nearEdge){
      let best=null, bd=1e9;
      const reach=trapped?48:28;
      for(let oy=-reach; oy<=reach; oy+=4) for(let ox=-reach; ox<=reach; ox+=4){
        if(!ox&&!oy) continue;
        const nx=a.x+ox, ny=a.y+oy;
        if(!tryAxis(nx,ny)) continue;
        const pref=(dx?ox*Math.sign(dx):0)+(dy?oy*Math.sign(dy):0);
        if(!trapped && pref<=0) continue; // 20261204f：贴地图边推不动时，只接受朝输入方向前进的挪位；否则会上下各挪 4px 来回抖
        const d=ox*ox+oy*oy - pref*8;
        if(d<bd){ bd=d; best=[nx,ny]; }
      }
      if(best && (trapped || bd<=20*20)){ a.x=best[0]; a.y=best[1]; moved=true; }
    }
  }
  return moved;
};
// 屋顶不可走：房屋精灵在占地格以北画出整片屋顶。占地北侧、被屋顶完全盖住的格子一律设为实心，
// 免得角色走到屋瓦上/屋后被整片挡住。记下每栋屋的屋顶上沿，供排序把贴着屋檐的单位画在屋前。
GD.blockRoofs = function(M){
  const w=M.w, h=M.h, block=M.block; M.roofs=[];
  const D=M.def, pts=[];
  (D.npcs||[]).forEach(n=>pts.push([n.x,n.y])); (D.chests||[]).forEach(c=>pts.push([c.x,c.y])); (D.acts||[]).forEach(a=>pts.push([a.x,a.y]));
  (D.exits||[]).forEach(e=>pts.push([e.x+e.w/2,e.y+e.h/2]));
  for(const pr of M.props){
    if(!pr.kind||!(pr.kind.startsWith('house')||(pr.kind==='hall'&&M.id==='qingshi'))) continue;
    const d=GD.PROPDEFS[pr.kind]; if(!d) continue;
    const foot=(pr.y+pr.fh)*T, top=foot-(d.ih||pr.fh*T);
    M.roofs.push({x0:pr.x*T, x1:(pr.x+pr.fw)*T, top, fy:pr.y*T, foot});
    const r0=Math.ceil((top-6)/T);
    for(let j=Math.max(1,r0); j<pr.y; j++) for(let i=pr.x;i<pr.x+pr.fw;i++){
      if(i<0||i>=w||j>=h) continue;
      if(pts.some(q=>Math.floor(q[0])===i&&Math.floor(q[1])===j)) continue;
      block[j*w+i]=1;
    }
  }
};
// 青石镇东南后巷：东墙、叠桶、松柳之间是 1 格宽的死角，斜走易原地踏步。把墙边这条装饰绿带整段设为实心。
GD.fillQingshiAlleyCorner = function(M){
  const w=M.w, block=M.block;
  for(let j=24;j<=31;j++) for(let i=53;i<=54;i++) block[j*w+i]=1;
};
GD.blockNorthMargin = function(M){
  const w=M.w, block=M.block; if(!block) return;
  const keep=new Set();
  for(const e of (M.def.exits||[])){ for(let j=e.y;j<e.y+e.h;j++) for(let i=e.x;i<e.x+e.w;i++) if(j===0) keep.add(i+','+j); }
  for(let i=0;i<w;i++){ if(!keep.has(i+',0')) block[i]=1; } // 20261204g：只封 y=0；y=1 留给狼群/山路；出口格保留
};
GD.clearQingshiEastGate = function(M){
  // East gate: paifang_l sits at (49,18) and is non-solid, but the right pillar hugs the map border (x=55, solid).
  // Prop solids (trees/rocks) plus the 11px move box can cage the player against that edge. Clear prop-block
  // on the two tiles west of the border around the arch so hugging the right pillar can walk out. Tile 12 border stays.
  const w=M.w, block=M.block;
  if(!block) return;
  for(let j=16;j<=23;j++) for(let i=52;i<=54;i++){
    if(i>=0&&j>=0&&i<w) block[j*w+i]=0;
  }
};
GD.lineClear = function(M,a,b){ const n=Math.ceil(U.dist(a,b)/12); for(let k=1;k<n;k++){ if(M.solidPx(a.x+(b.x-a.x)*k/n,a.y+(b.y-a.y)*k/n)) return false;} return true; };
// ---------- 轻量寻路 ----------
// 角色碰撞盒是否空闲（与 moveActor 同一套判定）
GD.boxFree = function(M,x,y,r){ r=r||11; const x0=Math.floor((x-r)/T),x1=Math.floor((x+r)/T),y0=Math.floor((y-r*0.6)/T),y1=Math.floor((y+r*0.5)/T);
  for(let j=y0;j<=y1;j++) for(let i=x0;i<=x1;i++) if(M.solidAt(i,j)) return false; return true; };
// 带体型的直线可走判定：沿线每 6 像素检查一次碰撞盒
GD.lineFree = function(M,a,b,r){ const n=Math.ceil(U.dist(a,b)/6); for(let k=1;k<=n;k++){ const t=k/n; if(!GD.boxFree(M,a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,r)) return false; } return true; };
// 网格 A*（8 向，不切墙角）。限制在起终点外扩 margin 格的矩形内、最多展开 maxN 个节点。
// 返回像素路径点数组（已做拉直），找不到返回 null。
GD.findPath = function(M,from,to,o){
  o=o||{}; const r=o.r||11, margin=o.margin||10, maxN=o.maxN||1400; const w=M.w,h=M.h;
  let sx=Math.floor(from.x/T), sy=Math.floor(from.y/T), gx=Math.floor(to.x/T), gy=Math.floor(to.y/T);
  gx=U.clamp(gx,0,w-1); gy=U.clamp(gy,0,h-1);
  const x0=Math.max(0,Math.min(sx,gx)-margin), x1=Math.min(w-1,Math.max(sx,gx)+margin), y0=Math.max(0,Math.min(sy,gy)-margin), y1=Math.min(h-1,Math.max(sy,gy)+margin);
  const bw=x1-x0+1, bh=y1-y0+1, N=bw*bh; const fat=!!o.fat; const free=(x,y)=>x>=x0&&x<=x1&&y>=y0&&y<=y1&&!M.solidAt(x,y)&&(!fat||(!M.solidAt(x-1,y)&&!M.solidAt(x+1,y))); // 20261204s：o.fat——体宽 >32px（首领 r=18）的单位，两侧邻格也要空才算能走（一格宽的窄巷过不去）
  if(!free(gx,gy)){ // 目标格不可走：找最近的可走格
    let best=null,bd=1e9; for(let j=-2;j<=2;j++) for(let i=-2;i<=2;i++){ if(free(gx+i,gy+j)){ const d=i*i+j*j; if(d<bd){bd=d;best=[gx+i,gy+j];} } }
    if(!best) return null; gx=best[0]; gy=best[1]; }
  const idx=(x,y)=>(y-y0)*bw+(x-x0);
  const g=new Float32Array(N).fill(1e9), prev=new Int32Array(N).fill(-1), closed=new Uint8Array(N);
  const heap=[]; const push=(k,f)=>{ heap.push([f,k]); let i=heap.length-1; while(i>0){ const pa=(i-1)>>1; if(heap[pa][0]<=heap[i][0]) break; [heap[pa],heap[i]]=[heap[i],heap[pa]]; i=pa; } };
  const pop=()=>{ const top=heap[0], last=heap.pop(); if(heap.length){ heap[0]=last; let i=0; for(;;){ const l=i*2+1, rr=l+1; let m=i; if(l<heap.length&&heap[l][0]<heap[m][0]) m=l; if(rr<heap.length&&heap[rr][0]<heap[m][0]) m=rr; if(m===i) break; [heap[m],heap[i]]=[heap[i],heap[m]]; i=m; } } return top; };
  const hfn=(x,y)=>{ const dx=Math.abs(x-gx), dy=Math.abs(y-gy); return Math.max(dx,dy)+0.414*Math.min(dx,dy); };
  const s0=idx(sx,sy), goal=idx(gx,gy); if(sx<x0||sx>x1||sy<y0||sy>y1) return null;
  g[s0]=0; push(s0,hfn(sx,sy)); let expanded=0, found=false;
  const DIRS=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];
  while(heap.length){
    const [,k]=pop(); if(closed[k]) continue; closed[k]=1; if(k===goal){found=true;break;}
    if(++expanded>maxN) break;
    const x=k%bw+x0, y=(k/bw|0)+y0;
    for(const [dx,dy,c] of DIRS){ const nx=x+dx, ny=y+dy; if(!free(nx,ny)) continue;
      if(dx&&dy&&(!free(x+dx,y)||!free(x,y+dy))) continue; // 不切墙角
      const nk=idx(nx,ny); if(closed[nk]) continue; const ng=g[k]+c; if(ng<g[nk]){ g[nk]=ng; prev[nk]=k; push(nk,ng+hfn(nx,ny)); } }
  }
  GD.pathStats.calls++; GD.pathStats.nodes+=expanded;
  if(!found) return null;
  const cells=[]; for(let k=goal;k!==s0;k=prev[k]) cells.push(k); cells.reverse();
  const pts=cells.map(k=>({x:(k%bw+x0+.5)*T,y:((k/bw|0)+y0+.5)*T}));
  if(o.exact && pts.length && GD.boxFree(M,to.x,to.y,r)) pts[pts.length-1]={x:to.x,y:to.y};
  // 拉直：能直线走到的远点就跳过中间点
  const out=[]; let cur={x:from.x,y:from.y}, i=0;
  while(i<pts.length){ let j=Math.min(pts.length-1,i+14); while(j>i && !GD.lineFree(M,cur,pts[j],r)) j--; out.push(pts[j]); cur=pts[j]; i=j+1; }
  return out;
};
GD.pathStats = {calls:0,nodes:0};
// 地图连通：找通往目标地图的出口
GD.routeExit = function(fromId,toId){
  if(fromId===toId) return null; const q=[[fromId,null]]; const seen={[fromId]:1};
  while(q.length){ const [m,first]=q.shift(); for(const e of (GD.MAPS[m].exits||[])){ if(seen[e.to]) continue; seen[e.to]=1; const f=first||e; if(e.to===toId) return f; q.push([e.to,f]); } }
  return null;
};

// 官道/山寨/渡口自动贴花：沿土路与草地交界放草边，3 格宽路中线放车辙，路上散碎石/水洼/蹄印/落叶，草地杂草野花，落叶地红叶，火盆帐篷下焦痕。算法对齐美术 handoff/shot_s2auto_reference.js。
GD.autoDecalS2 = function(M){
  const w=M.w, h=M.h, T=32;
  const tt=(i,jj)=>(i<0||jj<0||i>=w||jj>=h)?-1:M.tiles[jj*w+i];
  const R=k=>k===1, Gs=k=>k===0||k===4||k===11;
  const red=M.id==='shanzhai', dry=M.id!=='dukou';
  let rs=7; const rnd=()=>{ rs=(rs*16807)%2147483647; return rs/2147483647; };
  const D=[]; const add=(k,x,y,o)=>D.push(Object.assign({kind:k,x:x/T,y:y/T,ang:0,flip:false,a:1},o||{}));
  const runs=(test,alongX,cb)=>{ const L1=alongX?h:w, L2=alongX?w:h; for(let a=0;a<L1;a++){ let st=-1; for(let b=0;b<=L2;b++){ const ok=b<L2&&(alongX?test(b,a):test(a,b)); if(ok&&st<0) st=b; if(!ok&&st>=0){ cb(a,st,b); st=-1; } } } };
  const lay=(len,x0,x1,put,pad)=>{ // pad：贴花两端留空（横 18、竖 27）。短边居中时若溢出超过留空则不贴，避免草身伸出路面
    const span=x1-x0; if(span<=0) return; pad=pad==null?18:pad;
    if(span<len){ if((len-span)/2>pad) return; put((x0+x1)/2-len/2); return; }
    for(let x=x0;x<=x1-len+0.01;x+=len*0.72+rnd()*8) put(Math.min(x,x1-len)); };

  // 贴花跟着 softTiles 噪声后的视觉边走，避免草带浮在被内推的泥地上
  const edgeN=(key,s,A)=>Math.round(edgeNoise(key,s,A));
  const visY=(jTop,xpx)=>{ const a=tt(Math.floor(xpx/T),jTop), b=tt(Math.floor(xpx/T),jTop+1);
    if(!(SOFT_OK[a]&&SOFT_OK[b]&&a!==b)) return (jTop+1)*T;
    const n=edgeN(5000+jTop,xpx,softAmp(a,b)); return (jTop+1)*T-n; };
  const visX=(iLeft,ypx)=>{ const a=tt(iLeft,Math.floor(ypx/T)), b=tt(iLeft+1,Math.floor(ypx/T));
    if(!(SOFT_OK[a]&&SOFT_OK[b]&&a!==b)) return (iLeft+1)*T;
    const n=edgeN(1000+iLeft,ypx,softAmp(a,b)); return (iLeft+1)*T-n; };
  runs((i,jj)=>R(tt(i,jj))&&Gs(tt(i,jj-1)),true,(jj,a,b)=>lay(96,a*T,b*T,x=>add(rnd()<0.5?'s2_edge_t':'s2_edge_t2',x,visY(jj-1,x+48)-9),18));
  runs((i,jj)=>R(tt(i,jj))&&Gs(tt(i,jj+1)),true,(jj,a,b)=>lay(96,a*T,b*T,x=>add(rnd()<0.5?'s2_edge_b':'s2_edge_b2',x,visY(jj,x+48)-13),18));
  runs((i,jj)=>R(tt(i,jj))&&Gs(tt(i-1,jj)),false,(i,a,b)=>lay(96,a*T,b*T,y=>add(rnd()<0.5?'s2_edge_l':'s2_edge_l2',visX(i-1,y+48)-9,y),27));
  runs((i,jj)=>R(tt(i,jj))&&Gs(tt(i+1,jj)),false,(i,a,b)=>lay(96,a*T,b*T,y=>add(rnd()<0.5?'s2_edge_r':'s2_edge_r2',visX(i,y+48)-13,y),27));
  const rutRow=M.id==='qingshi'
    ? (i,jj)=>R(tt(i,jj))&&R(tt(i,jj-1))&&R(tt(i,jj+1))&&!R(tt(i,jj-2))&&!R(tt(i,jj+2))
    : (i,jj)=>R(tt(i,jj))&&R(tt(i,jj-1))&&R(tt(i,jj+1))&&!(R(tt(i,jj-2))&&R(tt(i,jj+2)));
  const rutCol=M.id==='qingshi'
    ? (i,jj)=>R(tt(i,jj))&&R(tt(i-1,jj))&&R(tt(i+1,jj))&&!R(tt(i-2,jj))&&!R(tt(i+2,jj))
    : (i,jj)=>R(tt(i,jj))&&R(tt(i-1,jj))&&R(tt(i+1,jj))&&!(R(tt(i-2,jj))&&R(tt(i+2,jj)));
  const pickRut=()=>{ const p=rnd(); return p<0.30?'s2_rut':p<0.60?'s2_rut2':p<0.85?'s2_rut3':'s2_rut4'; };
  const rutW=k=>k==='s2_rut3'?112:k==='s2_rut4'?96:160;
  runs(rutRow,true,(jj,a,b)=>{ if(b-a<5) return; let streak=0;
    for(let x=a*T;x<b*T-80;){ const skip=rnd()<0.35||streak>=2, kind=pickRut(), w=rutW(kind);
      if(!skip){ add(kind,x,jj*T+2+(rnd()-0.5)*14,{a:0.85,ang:(rnd()-0.5)*0.12,flip:rnd()<0.5}); streak++; } else streak=0;
      x+=150+rnd()*110; } });
  runs(rutCol,false,(i,a,b)=>{ if(b-a<5) return; let streak=0;
    for(let y=a*T;y<b*T-80;){ const skip=rnd()<0.35||streak>=2, kind=pickRut(), w=rutW(kind);
      if(!skip){ add(kind,i*T+16-w/2,y+w/2-14,{a:0.85,ang:Math.PI/2+(rnd()-0.5)*0.12,flip:rnd()<0.5}); streak++; } else streak=0;
      y+=150+rnd()*110; } });
  for(let jj=0;jj<h;jj++) for(let i=0;i<w;i++){ const k=tt(i,jj); const x=i*T+rnd()*20-4, y=jj*T+rnd()*20-4, p=rnd();
    if(R(k)){ if(p<0.012) add('s2_puddle',x-12,y,{a:0.9}); else if(p<0.05) add('s2_gravel',x,y,{flip:rnd()<0.5}); else if(p<0.065) add('s2_hoof',x-16,y+4,{flip:rnd()<0.5}); else if(p<0.09) add(red?'s2_leaves_red':'s2_leaves',x,y,{ang:rnd()*6}); }
    else if(Gs(k)){ if(p<0.035) add('s2_weeds',x-8,y,{flip:rnd()<0.5,ang:(rnd()-0.5)*0.3}); else if(p<0.05) add(dry?'s2_dryweeds':'s2_flowers',x-8,y,{flip:rnd()<0.5,ang:(rnd()-0.5)*0.3}); else if(p<0.065) add('s2_dryweeds',x-8,y); else if(p<0.08) add('s2_leaves',x,y,{ang:rnd()*6,a:0.8}); }
    else if(k===14){ if(p<0.05) add('s2_leaves_red',x,y,{ang:rnd()*6}); else if(p<0.07) add('s2_dryweeds',x-8,y); }
  }
  for(const pr of M.props){ if(pr.kind==='brazier'||pr.kind==='gouhuo') add('s2_scorch',pr.x*T+16-32,(pr.y+1)*T-20,{a:0.9}); if(pr.kind==='tent') add('s2_scorch',(pr.x+1.5)*T-32,(pr.y+3)*T+2,{a:0.5}); }
  D.sort((a,b)=>(a.kind.startsWith('s2_edge')?1:0)-(b.kind.startsWith('s2_edge')?1:0));
  M.decals.push(...D);
};


// 青石镇河岸：用现有芦苇/石块摆件，墙脚用落叶/杂草/碎石贴花软化直边。

// 栈道(tile 5)边缘贴花自动布置
GD.autoDockEdges = function(M){
  const w=M.w,h=M.h, T=(i,j)=>(i<0||j<0||i>=w||j>=h)?-1:M.tiles[j*w+i];
  const V=(x,y)=>'abc'[(x*7+y*13)%3], V2=(x,y)=>'ab'[(x*5+y*3)%2];
  const add=(k,x,y,o)=>M.decals.push(Object.assign({kind:k,x,y,ang:0,flip:false,a:1},o||{}));
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ if(T(x,y)!==5) continue;
    const L=T(x-1,y), R=T(x+1,y), N=T(x,y-1), S=T(x,y+1);
    const dockCap=n=>n!==5&&n!==6&&n!==14; // 祠砖/庭院与桥面相接不加码头贴花，避免 U 形木沿
    if(dockCap(L)) add('dock_edge_'+(L===3?'w':'b')+'_'+V(x,y), x-12/32, y);
    if(dockCap(R)) add('dock_edge_'+(R===3?'w':'b')+'_'+V(x+3,y), x+1-8/32, y, {flip:true});
    if(dockCap(N)){ if(N===3) add('dock_end_n_'+V2(x,y), x, y-10/32); else add('dock_end_s_'+V2(x,y), x, y-10/32, {ang:Math.PI}); }
    if(dockCap(S)){ if(S===3) add('dock_end_n_'+V2(x,y), x, y+1-6/32, {ang:Math.PI}); else add('dock_end_s_'+V2(x,y), x, y+1-6/32); }
  }
};

GD.dressQingshiBanks = function(M){
  const w=M.w,h=M.h,T=32,tiles=M.tiles, rng=U.seeded((M.def&&M.def.seed||7)*19+3);
  const tt=(i,j)=>(i<0||j<0||i>=w||j>=h)?-1:tiles[j*w+i];
  const occ=(x,y,r)=>{ r=r||1.8; return M.props.some(p=>Math.abs(p.x-x)<r&&Math.abs(p.y-y)<r); };
  const addP=(kind,x,y,o)=>{ o=o||{}; const d=GD.PROPDEFS[kind]; if(!d||x<1||y<1||x>=w-d.fw||y>=h-d.fh) return;
    M.props.push({kind,x,y,fw:d.fw,fh:d.fh,label:null,color:null,broken:false,text:null,ang:o.ang||0,flip:!!o.flip,solid:o.solid===true}); };
  const addD=(kind,x,y,o)=>M.decals.push(Object.assign({kind,x,y,ang:0,flip:false,a:0.85},o||{}));
  for(const by of [31,35]){
    for(let i=2;i<w-2;i++){
      if(tt(i,by)!==8) continue;
      if(tt(i,by-1)===5||tt(i,by+1)===5||tt(i-1,by)===5||tt(i+1,by)===5) continue;
      if(rng()>0.40) continue;
      if(occ(i,by,2.2)) continue;
      addP('luwei',i,by,{solid:false,flip:rng()<0.5,ang:(rng()-0.5)*0.28});
    }
  }
  for(const [x,y] of [[3,31],[7,35],[15,31],[33,35],[41,31],[50,35],[52,31],[2,35],[11,35],[46,31]]){
    if(tt(x,y)!==8&&tt(x,y)!==0) continue;
    if(occ(x,y,2.4)) continue;
    addP('rock',x,y,{solid:false,ang:(rng()-0.5)*0.2,flip:rng()<0.5});
  }
  for(let j=0;j<h;j++) for(let i=0;i<w;i++){
    if(tt(i,j)!==12) continue;
    for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const n=tt(i+di,j+dj); if(!(n===0||n===1||n===3||n===8)) continue;
      if(rng()>0.5) continue;
      const x=i+di*0.55+(rng()-0.5)*0.35, y=j+dj*0.55+(rng()-0.5)*0.35, k=rng();
      if(k<0.35) addD('s2_leaves',x,y,{ang:rng()*6,a:0.72+rng()*0.22,flip:rng()<0.5});
      else if(k<0.7) addD(rng()<0.5?'s2_weeds':'s2_dryweeds',x-0.25,y,{flip:rng()<0.5,ang:(rng()-0.5)*0.3,a:0.85});
      else addD('s2_gravel',x,y,{flip:rng()<0.5,a:0.8});
    }
  }
};


})();
