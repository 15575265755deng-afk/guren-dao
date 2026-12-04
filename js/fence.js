// 木栅立体化挂钩（建议少爷并入 world.js/render.js；美术二只在预演页里运行时注入，未改 live 代码）
// 用法：地图建好后 GD.fenceBuild(M) 生成栅栏件，作为 y 排序物件画（排序 y = 脚底）。
// 素材：assets/props/fence_h_a|b|c|d.png(36×76) fence_v_a|b.png(28×97) fence_post.png(20×80) fence_stub.png(20×34)，图底 2px 透明，脚底在图 h-3 行。
// 脚底统一在格内 y=28；横段图内 x=2 对格子左边；竖段柱心图内 x=14、收口柱柱心 x=10 对格子中心。
(function(){
  const T=32, FENCE=9;
  const hash=(i,j)=>(((i*73856093)^(j*19349663))>>>0);
  GD.fenceBuild=function(M){
    const w=M.w,h=M.h, is=(i,j)=>i>=0&&j>=0&&i<w&&j<h&&M.tiles[j*w+i]===FENCE;
    const L=(i,j)=>is(i,j)&&is(i-1,j), R=(i,j)=>is(i,j)&&is(i+1,j);
    const Hh=(i,j)=>L(i,j)||R(i,j);
    // 竖向连接：上下都是 9，且两格不同时属于横段（避免两条平行横墙被当成竖墙，如黑风寨 y=8/9）
    const U=(i,j)=>is(i,j)&&is(i,j-1)&&!(Hh(i,j)&&Hh(i,j-1)), D=(i,j)=>is(i,j)&&is(i,j+1)&&!(Hh(i,j)&&Hh(i,j+1));
    const out=[];
    for(let j=0;j<h;j++) for(let i=0;i<w;i++){ if(!is(i,j)) continue;
      const l=L(i,j), r=R(i,j), u=U(i,j), d=D(i,j), x0=i*T, F=j*T+28, hv=hash(i,j);
      const pc=[];
      if(u) pc.push({img:(hv%5===0)?'fence_v_b':'fence_v_a', dx:x0+2});
      if(l&&r){ const v=hv%9; pc.push({img:v<4?'fence_h_a':v<6?'fence_h_b':v<8?'fence_h_c':'fence_h_d', dx:x0-2}); }
      else if(l) pc.push({img:'fence_h_a', dx:x0-2, sx:0, sw:18});      // 左半段（图内 x 0..17 → 格 -2..15）
      else if(r) pc.push({img:'fence_h_a', dx:x0+16, sx:18, sw:18});    // 右半段
      const end=(l?1:0)+(r?1:0)+(u?1:0)+(d?1:0);
      const corner=(l||r)&&(u||d);
      // 竖向门洞（gate_v）正南那一格：用矮桩收口，免得高柱挡住门扇下沿
      const gateN=(M.gates||[]).some(g=>g.vertical&&i>=g.x&&i<g.x+(g.w||1)&&j===g.y+(g.h||1));
      if(gateN&&d&&!u){ out.push({i,j,F,pc:[{img:'fence_stub',dx:x0+6}]}); continue; }
      if(end<=1||corner||(!l&&!r&&!u)||(end===2&&hv%7===3)) pc.push({img:'fence_post', dx:x0+6});   // 收口柱：段尾、拐角、门洞两侧
      if(!pc.length) pc.push({img:'fence_post', dx:x0+6});
      // 竖门正南两格内的木栅：不越过门底（门扇画在它们后面会被挡），按门底裁掉上部
      const gS=(M.gates||[]).find(g=>g.vertical&&i>=g.x&&i<g.x+(g.w||1)&&j>g.y+(g.h||1)-1&&j<=g.y+(g.h||1)+1);
      out.push({i,j,F,pc,clipY:gS?(gS.y+(gS.h||1))*T:null,gate:gS});
    }
    return out;
  };
  GD.FENCE_COL_ALPHA=1; // 复审2：取消同列半透。栅件按脚 y 参与排序、不透明实画：脚在栅后的单位被挡部分由栅板盖住，在栅前的单位整身画在栅上
  GD.drawFence=function(ctx,f){
    const P=GD.G&&GD.G.p; let ga=1;
    if(P&&f.F>P.y&&f.F-P.y<100&&Math.abs(P.x-(f.i*T+16))<26) ga=GD.FENCE_COL_ALPHA;
    ctx.save(); ctx.globalAlpha=ga;
    for(const p of f.pc){ const im=GD.IMG['prop_'+p.img]; if(!im) continue; const ih=im.naturalHeight||im.height, iw=im.naturalWidth||im.width;
      const dy=f.F-(ih-3);
      { const sw0=p.sw||iw; ctx.fillStyle='rgba(8,10,16,0.30)'; ctx.fillRect(p.dx+(p.sx!=null?0:2),f.F-1,sw0-2,3); ctx.fillStyle='rgba(8,10,16,0.16)'; ctx.fillRect(p.dx+(p.sx!=null?0:2)+3,f.F+2,sw0-4,2); } // 脚底落地投影（图内无投影）
      if(f.clipY!=null&&!f.gate.isOpen&&dy<f.clipY){ const cut=Math.min(ih,f.clipY-dy), sx=p.sx||0, sw=p.sw||iw; ctx.drawImage(im,sx,cut,sw,ih-cut,p.dx,dy+cut,sw,ih-cut); continue; }
      if(p.sx!=null) ctx.drawImage(im,p.sx,0,p.sw,ih,p.dx,dy,p.sw,ih); else ctx.drawImage(im,p.dx,dy); }
    ctx.restore();
  };
})();
