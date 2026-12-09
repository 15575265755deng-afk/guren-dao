// 《故人刀》素材清单与加载器。
// 美术/UI 只需把文件放到清单列出的路径，游戏会自动使用；缺失时用“临时占位”程序绘制。
(function(){
const GD = window.GD = window.GD || {};
const DIRS = GD.DIRS = ['down','left','right','up'];
// 动画：[帧数, 每秒帧数]
const HERO = {idle:[4,6],walk:[6,13],atk1:[5,16],atk2:[5,16],atk3:[6,14],skill:[6,12],dodge:[5,16],block:[2,6,{once:true}],hurt:[2,8],die:[5,8]};
const MOB  = {idle:[4,6],walk:[6,10],attack:[6,12],hurt:[2,8],die:[5,8]};
const BOSS = {idle:[4,6],walk:[6,10],attack:[6,12],skill:[6,12],hurt:[2,8],die:[5,8]};
const NPC  = {idle:[4,5],walk:[6,8]};
GD.ANIMSETS = {HERO,MOB,BOSS,NPC};
// 帧表配置化（为沈砚/刀疤刘补帧准备；现有角色不配就完全照旧）：
// LOOKS.xxx.anims = { 动作: [帧数, fps, 选项] } 覆盖/追加到该角色所属 set（只影响这个角色）。选项：
//   row:   该动作在精灵表里的起始行（不写则按 set 里动作的顺序 ×4 推算，追加的新动作排在最后）
//   durs:  循环动作逐帧时长(秒)，如待机 [0.3,0.15,0.15,0.4,0.15,0.15]，不写则 1/fps 均匀
//   map:   由进度 p(0~1) 驱动的动作（攻击/受击/死亡）分段映射帧：[[p0,p1,f0,f1],...]，p∈[p0,p1) 播第 f0..f1-1 帧
//          敌人攻击的 p 已按 0~1/3 蓄力、1/3~2/3 出手、2/3~1 收势编码（combat.js atkP），可按这三段配帧
GD.animSet = function(look){
  const base=GD.ANIMSETS[look.set]; if(!look.anims) return base;
  if(!look._set){ const m={}; for(const k in base) m[k]=base[k]; for(const k in look.anims) m[k]=look.anims[k]; look._set=m; }
  return look._set;
};
GD.animFrame = function(look,anim,t,p){ // 返回当前帧序号
  const a=GD.animSet(look)[anim]; const n=a[0], fps=a[1], op=a[2]||{};
  if(p!=null){
    if(op.map){ for(const [p0,p1,f0,f1] of op.map){ if(p>=p0&&(p<p1||p1>=1)){ const u=(p-p0)/Math.max(1e-6,p1-p0); return Math.min(f1-1,f0+Math.floor(u*(f1-f0))); } } return n-1; }
    return Math.min(n-1,Math.floor(p*n)); }
  if(op.once){ if(op.durs){ let r=Math.max(0,t); for(let i=0;i<op.durs.length;i++){ if(r<op.durs[i]) return i; r-=op.durs[i]; } return n-1; } return Math.min(n-1,Math.max(0,Math.floor(t*fps))); }
  if(op.durs){ const tot=op.durs.reduce((x,y)=>x+y,0); let r=((t%tot)+tot)%tot; for(let i=0;i<op.durs.length;i++){ if(r<op.durs[i]) return i; r-=op.durs[i]; } return 0; }
  return Math.floor(t*fps)%n;
};

// 20261204e：沈砚像素定稿 v7b 已挂：player_frames.png = player_px_v7b.png（768×3840，md5 34700b7c，on=true 正式路径，一帧不丢）；
// player.png = player_px_v7b_sheet.png（576×3840，md5 a12be6be，仅 on=false 兜底，按 HERO 表 5/6 帧取格）。务必保持 on=true，否则蓄势 110ms/收势 200ms 会被 HERO 表压短。
// ---- 沈砚新帧（手绘第二版 player_frames_v1.png，art/prod/spec/player_frames_spec.md）：配置化接入，on=false 即回退到 player.png + HERO 表 ----
// 时长单位秒。普攻 = 蓄力 windup（新加，默认按文档 110/110/120ms）+ 原 ATK_DUR 时间轴（判定 k=0.42、前冲、连击/取消窗口不变）。
// 出刀判定因此比旧版晚 windup 秒；嫌拖手可把 windup 调小（例如 0.06），帧表会按比例重算，判定仍跟出刀帧对齐。
GD.PLAYER_FRAMES={on:true, file:'assets/sprites/player_frames.png',
  windup:{atk1:0.11,atk2:0.11,atk3:0.12},
  // 原时间轴内的分段（占 ATK_DUR 的比例）：原出刀帧（旧第 2 帧）起点钉在旧位置 0.40 / 0.333，收势帧占最后 22%/20%
  seg:{atk1:[0.40,0.78],atk2:[0.40,0.78],atk3:[1/3,0.80]},
  stepPx:27, // v6 侧面摆幅 27px。位移推进 walkPx=2·stepPx/6=9 px/帧，等价 fps=6·spd/(2·27)；不要改 spd
  anims:{
    idle:[6,6,{durs:[0.22,0.16,0.20,0.24,0.16,0.22]}],
    walk:[6,1000/110], // non-distance fallback: 110ms x 6; distance-driven walk still uses stepPx=27
    atk1:[7,16,{map:null}], atk2:[7,16,{map:null}], atk3:[8,14,{map:null}],
    hurt:[3,8,{durs:[0.06,0.09,0.12],once:true}],
    die:[7,8,{durs:[0.11,0.11,0.11,0.16,0.15,0.17,0.60],once:true}]},
  walkBob:[1,1,1,1,1,1], breath:0, codeAtk:false, hurtBack:1.5}; // 走路起伏已画进帧（落地最低、头顶跨 2~3px），代码不再叠加 bob
GD.buildPlayerAtkMaps=function(){ const PF=GD.PLAYER_FRAMES, D=GD.ATK_DUR||[0.34,0.32,0.52];
  for(const [k,c] of [['atk1',0],['atk2',1],['atk3',2]]){ const n=PF.anims[k][0], W=PF.windup[k]||0, d=D[c], w=W/(W+d), [a,b]=PF.seg[k], q=x=>w+(1-w)*x;
    PF.anims[k][2].map = W>0 ? [[0,w,0,1],[w,q(a),1,3],[q(a),q(b),3,n-1],[q(b),1,n-1,n]] : [[0,a,0,3],[a,b,3,n-1],[b,1,n-1,n]]; }
  delete GD.LOOKS.player._set; };

// 角色外观（占位绘制用；也决定精灵表尺寸）
GD.LOOKS = {
  player:{set:'HERO',fw:96,fh:96,fx:48,fy:93,robe:'#3b4a5c',trim:'#c9b27a',skin:'#e7c7a0',hair:'#1b1b1b',hat:'band',weapon:'dao'},
  guwan:{set:'NPC',fw:96,fh:96,fx:48,fy:93,robe:'#a8455a',trim:'#f0d9b5',skin:'#f0d0b0',hair:'#202020',hat:'bun',weapon:'none'},
  qin:{set:'NPC',fw:96,fh:96,fx:48,fy:93,robe:'#6d7a6a',trim:'#e8e2cf',skin:'#e4c39c',hair:'#8c8c8c',hat:'scholar',weapon:'fan'},
  qin_boss:{set:'BOSS',fw:160,fh:160,fx:80,fy:157,robe:'#2d3a33',trim:'#b8a26a',skin:'#e4c39c',hair:'#9a9a9a',hat:'scholar',weapon:'dao'},
  laisan:{set:'NPC',fw:96,fh:96,fx:48,fy:93,robe:'#7a5b3a',trim:'#3a2a1a',skin:'#d9b28a',hair:'#2a1a10',hat:'none',weapon:'none'},
  sunpo:{set:'NPC',fw:96,fh:96,fx:48,fy:93,robe:'#4d6b57',trim:'#d8cfb0',skin:'#e0c0a0',hair:'#cfcfcf',hat:'bun',weapon:'none'},
  laohan:{set:'NPC',fw:96,fh:96,fx:48,fy:93,robe:'#5a4030',trim:'#2b2b2b',skin:'#c79a70',hair:'#333',hat:'band',weapon:'none'},
  qian:{set:'NPC',fw:96,fh:96,fx:48,fy:93,robe:'#8a6a2a',trim:'#e6d39a',skin:'#e6c6a0',hair:'#222',hat:'cap',weapon:'none'},
  douzi:{set:'NPC',fw:96,fh:96,fx:48,fy:93,robe:'#c2803a',trim:'#fff1c8',skin:'#f2d2b0',hair:'#111',hat:'tuft',weapon:'none'},
  laozhou:{set:'NPC',fw:96,fh:96,fx:48,fy:93,scale:0.90,robe:'#4a5f7a',trim:'#c33',skin:'#d9b08a',hair:'#555',hat:'cap',weapon:'none'},
  amu:{set:'NPC',fw:96,fh:96,fx:48,fy:93,robe:'#5e6b3a',trim:'#8a6a3a',skin:'#c99c74',hair:'#222',hat:'band',weapon:'bow'},
  yabo:{set:'NPC',fw:96,fh:96,fx:48,fy:93,robe:'#5c5a52',trim:'#a59f88',skin:'#c9a27c',hair:'#e0e0e0',hat:'bamboo',weapon:'none'},
  xiaolian:{set:'NPC',fw:96,fh:96,fx:48,fy:93,robe:'#3f7d8c',trim:'#e9f2f0',skin:'#f0d0b0',hair:'#151515',hat:'bun',weapon:'none'},
  huolang:{set:'NPC',fw:96,fh:96,fx:48,fy:93,robe:'#7d4e6b',trim:'#f0c36a',skin:'#e3c09c',hair:'#222',hat:'cap',weapon:'none'},
  captive:{set:'NPC',fw:96,fh:96,fx:48,fy:93,robe:'#8a8170',trim:'#5a5244',skin:'#d8b48c',hair:'#333',hat:'none',weapon:'none'},
  villager:{set:'NPC',fw:96,fh:96,fx:48,fy:93,robe:'#6a7f8f',trim:'#d9d0b0',skin:'#e0bf98',hair:'#2a2a2a',hat:'none',weapon:'none'},
  yamen:{set:'NPC',fw:96,fh:96,fx:48,fy:93,robe:'#2f3f6f',trim:'#d33',skin:'#ddb48a',hair:'#111',hat:'cap',weapon:'dao'},
  // 敌人
  dipi:{set:'MOB',fw:96,fh:96,fx:48,fy:93,robe:'#7a5b3a',trim:'#3a2a1a',skin:'#d9b28a',hair:'#2a1a10',hat:'none',weapon:'club'},
  lang:{set:'MOB',fw:64,fh:64,fx:32,fy:56,beast:true,robe:'#6b6b6b',trim:'#3d3d3d'},
  zeidao:{set:'MOB',fw:96,fh:96,fx:48,fy:93,robe:'#5a2f2a',trim:'#1e1e1e',skin:'#c9946c',hair:'#1a1a1a',hat:'band',weapon:'dao'},
  zeigong:{set:'MOB',fw:96,fh:96,fx:48,fy:93,robe:'#4f4a2a',trim:'#1e1e1e',skin:'#c9946c',hair:'#1a1a1a',hat:'band',weapon:'bow'},
  zeidun:{set:'MOB',fw:96,fh:96,fx:48,fy:93,scale:1,scaleOld:1,robe:'#3e3a36',trim:'#9a7a3a',skin:'#c9946c',hair:'#1a1a1a',hat:'helm',weapon:'shield'},
  shuigui:{set:'MOB',fw:96,fh:96,fx:48,fy:93,robe:'#1f4a55',trim:'#8fd0d6',skin:'#b98d6a',hair:'#0d0d0d',hat:'none',weapon:'dagger'},
  heiyi:{set:'MOB',fw:96,fh:96,fx:48,fy:93,robe:'#1b1b22',trim:'#55556a',skin:'#d6b08a',hair:'#000',hat:'mask',weapon:'dao'},
  kuilei:{set:'MOB',fw:160,fh:160,fx:80,fy:157,scale:0.80,scaleOld:0.80,robe:'#5c5f62',trim:'#8b6a3c',skin:'#7d8084',hair:'#5c5f62',hat:'helm',weapon:'club'},
  // 首领
  daoba:{set:'BOSS',fw:160,fh:160,fx:80,fy:157,scale:0.95,robe:'#6b2a22',trim:'#d9a441',skin:'#c48a60',hair:'#111',hat:'band',weapon:'dao'},
  leijiu:{set:'BOSS',fw:160,fh:160,fx:80,fy:157,scale:0.80,robe:'#2b2b2b',trim:'#b3352a',skin:'#b9845a',hair:'#0b0b0b',hat:'none',weapon:'club'},
  liu:{set:'BOSS',fw:160,fh:160,fx:80,fy:157,robe:'#2a5a6a',trim:'#e1c46a',skin:'#f0cfae',hair:'#101010',hat:'bun',weapon:'dagger'},
};

// 道具/建筑（占地以格计，图片尺寸像素；锚点=占地左下角）
GD.PROPDEFS = {
  house_s:{fw:4,fh:3,iw:128,ih:196}, house_m:{fw:6,fh:4,iw:192,ih:258}, house_l:{fw:8,fh:5,iw:256,ih:304}, hall:{fw:10,fh:6,iw:320,ih:346},
  tent:{fw:3,fh:3,iw:96,ih:112}, tower:{fw:2,fh:2,iw:64,ih:176},
  tree:{fw:1,fh:1,iw:96,ih:128,ax:47.5}, pine:{fw:1,fh:1,iw:80,ih:136,ax:39.5}, willow:{fw:1,fh:1,iw:112,ih:136,ax:55.5}, bamboo:{fw:1,fh:1,iw:64,ih:120}, deadtree:{fw:1,fh:1,iw:80,ih:120},
  rock:{fw:1,fh:1,iw:48,ih:44}, rock_big:{fw:2,fh:2,iw:80,ih:80}, well:{fw:1,fh:1,iw:48,ih:60}, cart:{fw:2,fh:1,iw:80,ih:60},
  crate:{fw:1,fh:1,iw:40,ih:44}, barrel:{fw:1,fh:1,iw:32,ih:44}, lantern:{fw:1,fh:1,iw:28,ih:72}, cage:{fw:2,fh:2,iw:72,ih:84},
  boat:{fw:4,fh:2,iw:160,ih:84}, stele:{fw:1,fh:1,iw:40,ih:76}, statue:{fw:2,fh:2,iw:72,ih:128}, brazier:{fw:1,fh:1,iw:32,ih:52},
  gate:{fw:3,fh:1,iw:96,ih:148}, sign:{fw:1,fh:1,iw:36,ih:52}, grave:{fw:1,fh:1,iw:40,ih:52}, stall:{fw:3,fh:2,iw:96,ih:96},
  paifang:{fw:5,fh:1,iw:160,ih:144}, rack:{fw:2,fh:1,iw:64,ih:60}, haystack:{fw:1,fh:1,iw:48,ih:48}, clothes:{fw:3,fh:1,iw:96,ih:56},
  incense:{fw:1,fh:1,iw:40,ih:44}, banner:{fw:1,fh:1,iw:40,ih:80}, awning:{fw:3,fh:1,iw:96,ih:122}, lion:{fw:1,fh:1,iw:40,ih:52}, branch:{fw:1,fh:1,iw:56,ih:32},
  jiutan_pile:{fw:2,fh:1,iw:56,ih:57}, biandan_broken:{fw:2,fh:1,iw:64,ih:41}, caoxi_torn:{fw:2,fh:1,iw:64,ih:40},
  jiuqi_pole:{fw:3,fh:1,iw:99,ih:112}, bulian_tea:{fw:3,fh:1,iw:84,ih:83}, lankuang_crate:{fw:2,fh:1,iw:64,ih:56},
  xianglu:{fw:2,fh:1,iw:64,ih:72}, gongzhuo:{fw:3,fh:1,iw:96,ih:72}, zhuzi:{fw:1,fh:1,iw:32,ih:128}, zhuzi_duan:{fw:1,fh:1,iw:44,ih:80},
  weiman:{fw:2,fh:1,iw:64,ih:100}, zhutai:{fw:1,fh:1,iw:32,ih:72}, paifang_l:{fw:7,fh:1,iw:224,ih:192},
  tudimiao:{fw:2,fh:1,iw:64,ih:80}, gouhuo:{fw:2,fh:1,iw:64,ih:64}, juma:{fw:3,fh:1,iw:96,ih:44},
  zhaiqi:{fw:1,fh:1,iw:56,ih:128}, luwei:{fw:1,fh:1,iw:40,ih:60}, lichengbei:{fw:1,fh:1,iw:32,ih:48},
  gate_v:{fw:1,fh:3,iw:40,ih:128},
};


GD.EXTRA_IMG = {chest:'assets/props/chest.png',node_cao:'assets/props/node_cao.png',node_kuang:'assets/props/node_kuang.png'};
const ITEM_ICON = id=>'assets/icons/'+id+'.png';
GD.MANIFEST = {
  tileset:{file:'assets/tiles/tileset.png',size:32,cols:8,variants:'assets/tiles/tileset_var.png',varCount:4},
  bgm:{title:{file:'assets/audio/bgm_biaoti.ogg'},qingshi:{file:'assets/audio/bgm_qingshizhen.ogg'},guandao:{file:'assets/audio/bgm_guandao.ogg'},shanzhai:{file:'assets/audio/bgm_heifengzhai.ogg'},dukou:{file:'assets/audio/bgm_dukou.ogg'},jiuci:{file:'assets/audio/bgm_jiuci.ogg'},battle:{file:'assets/audio/bgm_zhandou.ogg'},boss:{file:'assets/audio/bgm_shouling.ogg'},ending:{file:'assets/audio/bgm_jieju.ogg',loop:false}},
  ui:{title_bg:'assets/ui/title_bg.jpg',logo:'assets/ui/logo.png',ending_a:'assets/ui/ending_a.jpg',ending_b:'assets/ui/ending_b.jpg',gameover_bg:'assets/ui/gameover_bg.jpg',tex_paper:'assets/ui/tex_paper.jpg'},
};

// ---------------- 加载器 ----------------
const IMG = GD.IMG = {}; const MISSING = GD.MISSING = {};
// 立体感复审1 开关：全 false = 复审1 之前的版本（用于固定机位前后对照）
GD.VOL2={shadow:true,light:true,sort:true,scale:true,flash:true};
GD.RELIT={heiyi:1,douzi:1,guwan:1,laozhou:1,player:1,daoba:1,qin:1,laisan:1,sunpo:1,laohan:1,qian:1,amu:1,yabo:1,xiaolian:1,huolang:1,captive:1,villager:1,yamen:1,dipi:1,zeidao:1,zeigong:1,zeidun:1,shuigui:1,leijiu:1,kuilei:1,lang:1,qin_boss:1,liu:1};
GD.RELIT_K={};
GD.snapW=v=>{ const q=GD._q||1; return Math.round(v*q)/q; };
GD.HITFLASH={a:0.16,dur:0.08,rad:0.36,edgeA:0.32}; // 局部暖白；亮边更短更淡，避免整圈描边贴纸 // 受击闪：加性透明度 / 可见时长(秒) / 局部半径(帧高比) // 单个 look 的 relitK 覆盖（默认用 GD.LIGHTING_CHAR.relitK） // 美术三第一批重绘（art/prod/sprites/relit/），自带明暗
// 20261204n：沈砚换 v9 —— player_frames.png = player_px_v9.png（md5 e7e26a34…，on=true 正式路径）；player.png = player_px_v9_sheet.png（md5 bfe90471…，仅 on=false 兜底）。GD.PLAYER_GAIN 仍为 1.12（render.js）。树改读 js/data_trees.js 的冻结坐标。
GD.ASSET_V='20261204w'; // 同名文件更新后破缓存（20261204r：并入美术二场景 v3 终版＋主策划开场原型）
GD.assetUrl=function(src){ if(!src) return src; return src+(src.indexOf('?')>=0?'&':'?')+'v='+GD.ASSET_V; };
// 20261204r：HUD 头像底图走 ASSET_V（skin.css 自身可能被缓存，这里从 JS 再写一遍，后加载者覆盖）
try{ const st=document.createElement('style'); st.id='gd-hudface-v'; st.textContent='.hud-face{background-image:url("'+GD.assetUrl('assets/portraits/player.png')+'")}'; (document.head||document.documentElement).appendChild(st); }catch(e){}
// 20261204g：图片下载完先在后台线程解码（img.decode），再交给游戏用；否则第一次 drawImage 时才在主线程同步解码，进新地图/新敌人第一次出场会卡一下。
GD.preDecode=function(im){ try{ return im.decode?im.decode().catch(()=>{}):Promise.resolve(); }catch(e){ return Promise.resolve(); } };
function load(key,src){
  if(IMG[key]) return Promise.resolve(); /* 标题页已先载的不重复下载 */
  return new Promise(res=>{ const im=new Image(); im.onload=()=>{ GD.preDecode(im).then(()=>{IMG[key]=im;res();}); }; im.onerror=()=>{MISSING[key]=src;res();}; im.src=GD.assetUrl(src); });
}

// 20261204c：标题页只需背景图（logo 在 skin.css 里隐藏，也一并先载以免点开后才出），其余素材在标题显示后后台加载
GD.loadTitleAssets = function(){ const U=GD.MANIFEST.ui; return Promise.all(['title_bg','logo','gameover_bg','tex_paper'].filter(k=>U[k]).map(k=>load('ui_'+k,U[k]))); };
// 20261204d：素材优先级加载池（并发 8，常见 Promise 池/优先队列做法）。
// 全部素材都排进队列在后台下；GD.ensureMap(id) 把某张地图必需的素材提到队首并等它们下完。
const Q=GD._imgQ={jobs:{},pending:[],active:0,N:8,kick:false};
function qPump(){ Q.kick=false;
  while(Q.active<Q.N && Q.pending.length){
    let bi=0; for(let i=1;i<Q.pending.length;i++) if(Q.pending[i].prio>Q.pending[bi].prio) bi=i;
    const j=Q.pending.splice(bi,1)[0]; Q.active++;
    const im=new Image(); const fin=ok=>{ if(ok) IMG[j.key]=im; else if(!j.opt) MISSING[j.key]=j.src; j.done=true; Q.active--; j.res(); qPump(); };
    im.onload=()=>{ GD.preDecode(im).then(()=>fin(true)); }; im.onerror=()=>fin(false); im.src=GD.assetUrl(j.src);
  } }
function qAdd(key,src,opt){
  if(IMG[key]) return Promise.resolve(); let j=Q.jobs[key]; if(j) return j.p;
  j={key,src,opt:!!opt,prio:0}; j.p=new Promise(r=>{j.res=r;}); Q.jobs[key]=j; Q.pending.push(j);
  if(!Q.kick){ Q.kick=true; Promise.resolve().then(qPump); } return j.p; }
GD.bumpKeys=function(keys,prio){ const ps=[]; for(const k of keys){ const j=Q.jobs[k]; if(!j) continue; if(!j.done) j.prio=Math.max(j.prio,prio||10); ps.push(j.p); } qPump(); return Promise.all(ps); };
// 某张地图要画出来必须有的图：本图道具/贴花/NPC/本图敌人 + 全局（主角、地砖、特效、图标、立绘），按地图实际搭建结果算，不手写清单
const NEED={};
GD.mapNeedKeys=function(id){
  if(NEED[id]) return NEED[id];
  const k=new Set(['spr_player','tileset','tileset_var','tile_ci_brick_big','tile_luoye_big','tile9_strip','chest','node_cao','node_kuang','ui_title_bg','ui_logo']);
  for(const key in Q.jobs){ if(/^(fx_|ico_|prop_fence_|prop_stall_blue|prop_banner_)/.test(key)) k.add(key); }
  try{ const D=GD.MAPS[id], M=GD.buildMap(id);
    for(const pr of (M.props||[])){ if(pr.img) k.add('prop_'+pr.img); if(pr.kind) k.add('prop_'+pr.kind); }
    for(const d of (M.decals||[])) if(d.kind) k.add('decal_'+d.kind);
    for(const n of (D.npcs||[])) k.add('spr_'+(n.look||n.id));
    for(const w of (((GD.SCENEFX||{})[id]||{}).walkers||[])) k.add('spr_'+w.look); // 20261209 美术二：行人贴图也算进图必需
    for(const g of (D.spawns||[])) for(const e of g.list){ const E=GD.ENEMIES[e[0]]; if(E) k.add('spr_'+(E.look||e[0])); }
  }catch(e){ for(const key in Q.jobs) k.add(key); }
  return NEED[id]=[...k];
};
// 20261204r（品质 q 抽查 M1）：青石镇必需素材到齐后，分几个任务（每步之间让出主线程）预解码图片、预跑 buildMap('qingshi')、预建主角红遮罩/影子轮廓/光源。
// 新游戏直接取用预建地图（只用一次）；立即点击时由 main.js 的进图闸门先等这一步（载入中……仍在显示），点击后不再有 >150ms 的同步长任务。
GD.prewarmQingshi=function(){ if(GD._pwP) return GD._pwP; const st=GD._prewarm={steps:[]}; const yieldT=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0))); // 每步各占一帧，不和别的长任务挤在同一帧间隔
  const step=(k,fn)=>{ const t=performance.now(); try{ fn(); }catch(e){ st.err=String(e); } st.steps.push([k,Math.round(performance.now()-t)]); };
  GD._pwP=(async()=>{ await GD.mapCritical; const t0=performance.now();
    const cineKeys=[]; try{ for(const sh of ((GD.CINES&&GD.CINES.open_death||{}).shots||[])) if(sh.bg) cineKeys.push('ui_'+sh.bg); cineKeys.push('ui_tex_paper'); }catch(e){} // 开场演出用图也预解码
    await Promise.all(GD.mapNeedKeys('qingshi').concat(cineKeys).map(k=>{ const im=GD.IMG[k]; return im&&im.decode?GD.preDecode(im):null; })); st.steps.push(['decode',Math.round(performance.now()-t0)]);
    await yieldT(); step('map',()=>{ if(!GD._preMap) GD._preMap={id:'qingshi',M:GD.buildMap('qingshi')}; });
    await yieldT(); step('lights',()=>{ GD.warmMap&&GD.warmMap(GD._preMap&&GD._preMap.M); });
    await yieldT(); step('red',()=>{ const im=GD.IMG.spr_player; if(im) GD.redMask(im); });
    await yieldT(); step('sil',()=>{ GD.warmSil&&GD.warmSil(['player']); });
    st.done=true; st.at=Math.round(performance.now()); })(); return GD._pwP; };
GD.takePreMap=function(id){ const P=GD._preMap; if(P&&P.id===id){ GD._preMap=null; return P.M; } return null; };
GD.mapReady=function(id){ return GD.mapNeedKeys(id).every(k=>!Q.jobs[k]||Q.jobs[k].done); };
GD.ensureMap=function(id,prio){ return GD.bumpKeys(GD.mapNeedKeys(id),prio||10); };
GD.loadAssets = async function(){
  const jobs=[];
  const load=(key,src)=>qAdd(key,src,false);
  // 可选素材：缺图不计入占位，绘制时回退
  const loadOpt=(key,src)=>qAdd(key,src,true);
  { const PF=GD.PLAYER_FRAMES; if(PF&&PF.on){ GD.buildPlayerAtkMaps(); const nfr=(PF.anims.walk&&PF.anims.walk[0])||6; Object.assign(GD.LOOKS.player,{anims:PF.anims,walkBob:PF.walkBob,breath:PF.breath,codeAtk:PF.codeAtk,hurtBack:PF.hurtBack,stridePx:PF.stepPx?2*PF.stepPx/nfr:undefined}); delete GD.LOOKS.player._set; } }
  for(const id in GD.LOOKS) jobs.push(load('spr_'+id,(id==='player'&&GD.PLAYER_FRAMES&&GD.PLAYER_FRAMES.on)?GD.PLAYER_FRAMES.file:'assets/sprites/'+id+'.png'));
  const PROP_OPT={clothes:1,incense:1,banner:1,awning:1,lion:1,branch:1,jiutan_pile:1,biandan_broken:1,caoxi_torn:1,jiuqi_pole:1,bulian_tea:1,lankuang_crate:1,gate_v:1};
  // banner.png 不存在：酒旗/镖旗走 banner_jiu、banner_biao，占位尺寸仍用 PROPDEFS.banner
  for(const id in GD.PROPDEFS){ if(id==='banner') continue; jobs.push((PROP_OPT[id]?loadOpt:load)('prop_'+id,'assets/props/'+id+'.png')); }
  jobs.push(load('tileset',GD.MANIFEST.tileset.file));
  if(GD.MANIFEST.tileset.variants) jobs.push(loadOpt('tileset_var',GD.MANIFEST.tileset.variants));
  jobs.push(loadOpt('tile_ci_brick_big','assets/tiles/ci_brick_big.png'));
  jobs.push(loadOpt('tile_luoye_big','assets/tiles/luoye_big.png'));
  jobs.push(loadOpt('tile9_strip','assets/tiles/tile9_strip.png')); // 美术二 tile9 栅脚窄条（recheck7）
  for(const fn of ['fence_h_a','fence_h_b','fence_h_c','fence_h_d','fence_v_a','fence_v_b','fence_post','fence_stub']) jobs.push(loadOpt('prop_'+fn,'assets/props/'+fn+'.png'));
  jobs.push(loadOpt('prop_stall_blue','assets/props/stall_blue.png'));
  jobs.push(loadOpt('prop_banner_jiu','assets/props/banner_jiu.png'));
  jobs.push(loadOpt('prop_banner_biao','assets/props/banner_biao.png'));
  for(const id of ['rut_h','rut_v','puddle',
    's2_edge_t','s2_edge_t2','s2_edge_b','s2_edge_b2','s2_edge_l','s2_edge_l2','s2_edge_r','s2_edge_r2',
    's2_rut','s2_rut2','s2_rut3','s2_rut4','s2_puddle','s2_gravel','s2_hoof','s2_leaves','s2_leaves_red','s2_scorch','s2_weeds','s2_flowers','s2_dryweeds',
    'dock_edge_w_a','dock_edge_w_b','dock_edge_w_c','dock_edge_b_a','dock_edge_b_b','dock_edge_b_c','dock_end_n_a','dock_end_n_b','dock_end_s_a','dock_end_s_b'
  ]) jobs.push(loadOpt('decal_'+id,'assets/decals/'+id+'.png'));
  for(const [id,file] of [['slash','slash_player'],['slash_heavy','slash_player_heavy'],['slash_enemy','slash_enemy'],['spark_hit','spark_hit'],['spark_crit','spark_crit'],['spark_parry','spark_parry'],['dust_puff','dust_puff'],['slash_mark','slash_mark'],['blood','blood_splash'],['ring_shock_round','ring_shock_round'],['ring_shock_round_cyan','ring_shock_round_cyan'],['ring_shock_round_green','ring_shock_round_green'],['dodge_trail','dodge_trail'],['warn_circle','warn_circle'],['warn_cone','warn_cone'],['warn_line','warn_line'],['projectile_qi','projectile_qi'],['projectile_wave','projectile_wave'],['projectile_dart','projectile_dart'],['projectile_impact','projectile_impact'],['warn_lane','warn_lane']])
    jobs.push(loadOpt('fx_'+id,'assets/fx/'+file+'.png'));

  for(const id in (GD.PORTRAITS||{})) jobs.push(load('por_'+id,'assets/portraits/'+id+'.png'));
  for(const id in (GD.ITEMS||{})) jobs.push(load('ico_'+id,ITEM_ICON(id)));
  for(const id in (GD.SKILLS||{})) jobs.push(load('ico_sk_'+id,'assets/icons/skill_'+id+'.png'));
  for(const k in GD.EXTRA_IMG) jobs.push(load(k,GD.EXTRA_IMG[k]));
  for(const k in GD.MANIFEST.ui) jobs.push(load('ui_'+k,GD.MANIFEST.ui[k]));
  // 第一张图（青石镇）先下，其次官道；其余（后面关卡、结局图等）排在后面
  GD.mapCritical=GD.ensureMap('qingshi',20); GD.ensureMap('guandao',5);
  await Promise.all(jobs);
  /* 20261204c：音效不再在启动时预载，改为第一次点击（A.init）后后台加载 */
  GD.placeholderCount = Object.keys(MISSING).length;
};

// ---------------- 精灵绘制 ----------------
GD.animRow = function(look,anim,dir){
  const set=GD.animSet(look); const a=set[anim]; if(a&&a[2]&&a[2].row!=null) return a[2].row+dir;
  let r=0; for(const k in set){ if(k===anim) return r*4+dir; r++; } return dir;
};
// 夜色冷色轮廓光：按「外观+动作+朝向+帧」预烘一圈细边，第一次绘制时生成
const rimCache=new Map();
GD.rimFor = function(lookId,anim,dir,f){
  const key=lookId+'\0'+anim+'\0'+dir+'\0'+f;
  let c=rimCache.get(key); if(c!==undefined) return c;
  const look=GD.LOOKS[lookId], img=IMG['spr_'+lookId]; if(!look||!img){ rimCache.set(key,null); return null; }
  const fw=look.fw, fh=look.fh, row=GD.animRow(look,anim,dir), pad=3;
  const sil=document.createElement('canvas'); sil.width=fw+pad*2; sil.height=fh+pad*2;
  const sx=sil.getContext('2d');
  sx.drawImage(img,f*fw,row*fh,fw,fh,pad,pad,fw,fh);
  sx.globalCompositeOperation='source-in'; sx.fillStyle='#d4e6ff'; sx.fillRect(0,0,sil.width,sil.height);
  c=document.createElement('canvas'); c.width=sil.width; c.height=sil.height;
  const cx=c.getContext('2d');
  for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]]) cx.drawImage(sil,dx,dy);
  cx.globalCompositeOperation='destination-out';
  cx.drawImage(img,f*fw,row*fh,fw,fh,pad,pad,fw,fh);
  rimCache.set(key,c); return c;
};
let _flashC=null; function flashCanvas(w,h){ if(!_flashC){ _flashC=document.createElement('canvas'); } if(_flashC.width!==w||_flashC.height!==h){ _flashC.width=w; _flashC.height=h; } return _flashC; }
// ---- 身体重量（纸片专项 / benchmark P1）：不改精灵，只改绘制偏移。数值单位：世界像素 ----
GD.BODYMOTION={on:true, walkByDist:true, walkPx:153/13, // 走路按移动距离推进帧：每 walkPx 世界像素进 1 帧（基础速度 153px/s 时 = 13fps；加速后帧率随速度走）
  breath:1, breathT:1.6,               // 待机呼吸 1px，周期 1.6s
  walkBob:[2,1,0,2,1,0],               // 走路：第 0/3 帧落地最低（+2），第 2/5 帧腾起（0）→ 起伏 2px
  landSq:[1,1],                      // 像素角色禁止非整数缩放（会重采样发糊）
  atkBack:2, atkFwd:3,                 // 攻击：蓄力后撤 2px 下沉 1px、出手前压 3px
  hurtBack:3, brake:1, brakeT:0.14, turnT:0.08};
const BODYMEM=new WeakMap();
function bodyMem(ref,x,y,anim,dir,t){ let m=BODYMEM.get(ref); const now=(GD.G&&GD.G.rt&&GD.G.rt.t)||performance.now()/1000;
  if(!m){ m={x,y,dist:0,anim,dir,stopAt:-9,turnAt:-9,t0:t}; BODYMEM.set(ref,m); }
  if(m.anim!==anim) m.t0=t;
  const d=Math.hypot(x-m.x,y-m.y); if(d<40) m.dist+=d; m.x=x; m.y=y;
  if(m.anim==='walk'&&anim!=='walk') m.stopAt=now; if(m.dir!==dir) m.turnAt=now; m.anim=anim; m.dir=dir; m.now=now; return m; }
const FWD=[[0,1],[-1,0],[1,0],[0,-1]];
// 当前帧：走路按位移；once 动作（受击/死亡/格挡）按本动作开始后的时间；其余按 animP 或 t
function frameOf(look,anim,t,o,mem){ const BM=GD.BODYMOTION, set=GD.animSet(look), op=(set[anim]&&set[anim][2])||{};
  if(anim==='walk'&&mem&&BM.on&&BM.walkByDist&&o.p==null) return Math.floor(mem.dist/(look.stridePx||BM.walkPx))%set.walk[0];
  if(op.once&&o.p==null) return GD.animFrame(look,anim,mem?t-mem.t0:t,null);
  return GD.animFrame(look,anim,t,o.p); }
GD.peekFrame=function(lookId,anim,t,o){ const look=GD.LOOKS[lookId]; const set=GD.animSet(look); if(!set[anim]) anim=set.attack&&anim.startsWith('atk')?'attack':(set.attack&&anim==='skill'?'attack':'idle');
  const m=o&&o.ref?BODYMEM.get(o.ref):null; if(m&&m.anim===anim&&m.f!=null) return m.f; return frameOf(look,anim,t,o||{},null); };
function bodyOffset(look,anim,f,dir,t,o,m){ const B=GD.BODYMOTION; let ox=0,oy=0,sx=1,sy=1; const [fx,fy]=FWD[dir]||[0,1];
  const soft=GD.SOFTCHAR; // compare-only non-integer squash; default off. Official path uses +/-1px, no sx/sy scale.
  if(anim==='idle'){ const br=look.breath!=null?look.breath:B.breath; oy=(br&&Math.sin(t*Math.PI*2/B.breathT)>0.25)?-br:0; }
  else if(anim==='walk'){ const n=GD.animSet(look).walk[0], k=f%n, tb=look.walkBob||B.walkBob; oy=tb[Math.floor(k*tb.length/n)]-1;
    if(k===0||k===Math.floor(n/2)) oy+=1; // land: +1px down, not scale 1.02/0.985
    if(soft&&(k===0||k===Math.floor(n/2))){ sx=1.02; sy=0.985; } }
  else if(o.p!=null&&look.codeAtk!==false&&(anim.startsWith('atk')||anim==='attack'||anim==='skill')){ const p=o.p;
    if(p<1/3){ const u=p*3; ox=-fx*B.atkBack*u; oy=-fy*B.atkBack*u*0.5+1*u; if(soft){ sx=1+0.04*u; sy=1-0.04*u; } }
    else if(p<2/3){ const u=(p-1/3)*3; ox=fx*B.atkFwd*(0.4+0.6*u); oy=fy*B.atkFwd*0.5*u; if(u>0.5) oy-=1; // strike: -1px, not 0.97/1.03
      if(soft){ sx=0.97; sy=1.03; } }
    else { const u=1-(p-2/3)*3; ox=fx*B.atkFwd*u*0.6; oy=fy*B.atkFwd*0.3*u; } }
  if(o.flash>0.3&&o.hitAng!=null){ const v=Math.min(1,o.flash); const hb=look.hurtBack!=null?look.hurtBack:B.hurtBack; ox+=-Math.cos(o.hitAng)*hb*v; oy+=-Math.sin(o.hitAng)*hb*0.5*v;
    if(v>0.5) oy+=1; // hurt: +1px down, not 1.05 scale
    if(soft){ sx*=1+0.05*v; sy*=1-0.05*v; } }
  const since=m.now-m.stopAt; if(anim==='idle'&&since>=0&&since<B.brakeT){ const u=1-since/B.brakeT; ox+=fx*B.brake*u; oy+=fy*B.brake*0.5*u; }
  if(soft){ const ts=m.now-m.turnAt; if(anim==='idle'&&ts>=0&&ts<B.turnT&&m.turnAt>0) sx*=0.96; }
  return {ox,oy,sx,sy}; }
// 20261204p：沈砚 v2.1 暗处红自发光。加载时一次性把主角精灵表里三种玫红（#ff8a86 / #ff616c / #c33a55）抠成遮罩图，之后每帧只贴这一张，不逐帧扫描像素。
GD.RED_EMISSIVE={on:true,k:0.5}; // k=叠加强度（允许 0.4–0.6）；品质若嫌红接近敌人预警红，降到 0.4
GD.redMask=function(img){
  if(img._redMask!==undefined) return img._redMask;
  try{
    const c=document.createElement('canvas'); c.width=img.naturalWidth||img.width; c.height=img.naturalHeight||img.height; const x=c.getContext('2d',{willReadFrequently:true});
    x.drawImage(img,0,0); const d=x.getImageData(0,0,c.width,c.height), px=d.data;
    const want=[[255,154,137],[227,119,117],[175,62,76]]; // 20261204q：hero_v2.2 三档红 #ff9a89 / #e37775 / #af3e4c
    for(let i=0;i<px.length;i+=4){ if(!px[i+3]) continue; let ok=false; for(const w of want){ if(px[i]===w[0]&&px[i+1]===w[1]&&px[i+2]===w[2]){ ok=true; break; } } if(!ok) px[i+3]=0; }
    x.putImageData(d,0,0); img._redMask=c;
  }catch(e){ img._redMask=null; }
  return img._redMask; };
GD.drawActor = function(ctx,lookId,anim,dir,t,x,y,o){
  o=o||{}; const look=GD.LOOKS[lookId]; const img=IMG['spr_'+lookId];
  const set=GD.animSet(look); if(!set[anim]) anim = set.attack&&anim.startsWith('atk')?'attack':(set.attack&&anim==='skill'?'attack':'idle');
  if(img){
    const BM=GD.BODYMOTION, mem=o.ref?bodyMem(o.ref,x,y,anim,dir,t):null;
    let f=frameOf(look,anim,t,o,mem); if(mem) mem.f=f;
    const row=GD.animRow(look,anim,dir);
    const ax=look.fx!=null?look.fx:look.fw/2, ay=look.fy!=null?look.fy:look.fh-8;
    const sc=(GD.VOL2&&GD.VOL2.scale)?(look.scale||1):(look.scaleOld||1);
    ctx.save(); ctx.imageSmoothingEnabled=false; // 角色禁止平滑采样
    ctx.translate(GD.snapW(x),GD.snapW(y)); // 20261204f：角色按设备像素对齐（与镜头同一网格），走动时不再和地面相对抖 1 像素
    if(mem&&BM.on){ const b=bodyOffset(look,anim,f,dir,t,o,mem); if(b.ox||b.oy) ctx.translate(Math.round(b.ox),Math.round(b.oy)); if(b.sx!==1||b.sy!==1) ctx.scale(b.sx,b.sy); } // 身体起伏/蓄力/受击后仰（只动本体，不动脚影）
    if(sc!==1) ctx.scale(sc,sc);
    const dx=-ax, dy=-ay;
    if(o.rim){ const rim=GD.rimFor(lookId,anim,dir,f); if(rim){ ctx.globalAlpha=(o.alpha!=null?o.alpha:1)*o.rim; ctx.drawImage(rim,dx-3,dy-3);} }
    if(o.rimOnly){ ctx.restore(); return; }
    if(o.alpha!=null) ctx.globalAlpha=o.alpha; else ctx.globalAlpha=1;
    if(GD.paintCharLit) GD.paintCharLit(ctx,img,f*look.fw,row*look.fh,look.fw,look.fh,dx,dy,look.fw,look.fh,x,y,lookId);
    else ctx.drawImage(img,f*look.fw,row*look.fh,look.fw,look.fh,dx,dy,look.fw,look.fh);
    // 20261204p：沈砚 v2.1 暗处红自发光——记录主角本体这一帧的 变换/源格/alpha，光照之后（render.js）再把预生成的红色遮罩叠一遍
    if(lookId==='player'&&o.ref&&o.ref===GD.G.p&&GD.RED_EMISSIVE&&GD.RED_EMISSIVE.on&&GD.ctx&&ctx.canvas===GD.ctx.canvas){ /* 只记主画布上的本体那一次；影子遮挡/受击闪后处理里用 pocc 把主角画进离屏遮罩时不记 */ const mk=GD.redMask(img); if(mk) (GD.G._redQ||(GD.G._redQ=[])).push({c:mk,m:ctx.getTransform(),sx:f*look.fw,sy:row*look.fh,sw:look.fw,sh:look.fh,dx,dy,a:ctx.globalAlpha,k:GD.G._drawK}); }
    if(o.windup&&!o.flash){ ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=o.windup*0.6; ctx.drawImage(img,f*look.fw,row*look.fh,look.fw,look.fh,dx,dy,look.fw,look.fh); } // 出招前摇提示（玩法信号，保持原样）
    if(o.flash){
      if(GD.VOL2&&GD.VOL2.flash){ // 受击（复审2）：只在受击方向那半身/边缘叠很浅的红橙加性，0.08s 内淡出；不整身染色
        const FL=GD.HITFLASH;
        if(FL.old){ const fc=flashCanvas(look.fw,look.fh), fx=fc.getContext('2d'); fx.setTransform(1,0,0,1,0,0); fx.globalCompositeOperation='source-over'; fx.globalAlpha=1; fx.clearRect(0,0,look.fw,look.fh); fx.drawImage(img,f*look.fw,row*look.fh,look.fw,look.fh,0,0,look.fw,look.fh); const g=fx.createLinearGradient(0,0,0,look.fh); g.addColorStop(0,'rgb(255,120,48)'); g.addColorStop(0.55,'rgb(240,90,40)'); g.addColorStop(1,'rgb(150,50,24)'); fx.globalCompositeOperation='source-in'; fx.fillStyle=g; fx.fillRect(0,0,look.fw,look.fh); ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=0.3*Math.min(1,o.flash*1.25)*(o.alpha!=null?o.alpha:1); ctx.drawImage(fc,dx,dy); } // 复审1 整身套色（仅对照截图用）
        else { const R0=o.ref||{}, F2c=(GD.FEEL2&&GD.FEEL2.on&&R0.flA!=null), rate=o.flashRate||8, thr=Math.max(0,1-(F2c?R0.flD:FL.dur)*rate), v=(o.flash-thr)/(1-thr), FC=F2c?(R0.flC||GD.FEEL2.hitCol):'255,236,206';
        if(v>0){
          const fc=flashCanvas(look.fw,look.fh), fx=fc.getContext('2d');
          fx.setTransform(1,0,0,1,0,0); fx.globalCompositeOperation='source-over'; fx.globalAlpha=1; fx.clearRect(0,0,look.fw,look.fh);
          fx.drawImage(img,f*look.fw,row*look.fh,look.fw,look.fh,0,0,look.fw,look.fh);
          const a=o.hitAng!=null?o.hitAng:-Math.PI/2, vh=look.fh*0.74, cxm=ax, cym=ay-vh*0.58; // 帧内可视身高≈帧高×0.74；受击点=身体中心偏向攻击来向
          const hx=cxm+Math.cos(a)*look.fw*0.2, hy=cym+Math.sin(a)*vh*0.22;
          const g=fx.createRadialGradient(hx,hy,0,hx,hy,vh*(F2c?GD.FEEL2.flashRad:FL.rad));
          if(F2c){ g.addColorStop(0,'rgba('+FC+',1)'); g.addColorStop(0.55,'rgba('+FC+',0.55)'); g.addColorStop(1,'rgba('+FC+',0)'); } else { g.addColorStop(0,'rgba(255,236,206,1)'); g.addColorStop(0.55,'rgba(255,190,140,0.45)'); g.addColorStop(1,'rgba(255,160,110,0)'); } // 局部暖白闪
          fx.globalCompositeOperation='source-in'; fx.fillStyle=g; fx.fillRect(0,0,look.fw,look.fh);
          ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=(F2c?R0.flA:FL.a)*Math.min(1,v*1.2)*(o.alpha!=null?o.alpha:1); ctx.drawImage(fc,dx,dy);
          if(FL.edgeA>0&&v>0.45){ // 受击侧 1px 轮廓内亮边（只在前半段约 1~2 帧），让大体型/浅色角色也看得清，不整身变白
            let ix=Math.round(Math.cos(a)), iy=Math.round(Math.sin(a)); if(!ix&&!iy) iy=-1;
            fx.globalCompositeOperation='source-over'; fx.clearRect(0,0,look.fw,look.fh); fx.drawImage(img,f*look.fw,row*look.fh,look.fw,look.fh,0,0,look.fw,look.fh);
            fx.globalCompositeOperation='destination-out'; fx.drawImage(img,f*look.fw,row*look.fh,look.fw,look.fh,-ix,-iy,look.fw,look.fh);
            fx.globalCompositeOperation='source-in'; fx.fillStyle='rgb(255,244,226)'; fx.fillRect(0,0,look.fw,look.fh);
            // 只留受击点附近一小段，不要整侧 1px 描边贴纸
            fx.globalCompositeOperation='destination-in';
            const eg=fx.createRadialGradient(hx,hy,0,hx,hy,vh*0.34);
            eg.addColorStop(0,'#000'); eg.addColorStop(0.65,'#000'); eg.addColorStop(1,'rgba(0,0,0,0)');
            fx.fillStyle=eg; fx.fillRect(0,0,look.fw,look.fh);
            const cp=document.createElement('canvas'); cp.width=look.fw; cp.height=look.fh; cp.getContext('2d').drawImage(fc,0,0);
            (GD.G._flQ||(GD.G._flQ=[])).push({c:cp,m:ctx.getTransform(),dx,dy,a:FL.edgeA*(o.alpha!=null?o.alpha:1),k:GD.G._drawK}); }
        } }
      } else { ctx.globalCompositeOperation='lighter';ctx.globalAlpha=o.flash*0.6;ctx.drawImage(img,f*look.fw,row*look.fh,look.fw,look.fh,dx,dy,look.fw,look.fh); }
    }
    ctx.restore(); return;
  }
  drawPlaceholderActor(ctx,look,anim,dir,t,x,y,o);
};

const OC=document.createElement('canvas'); OC.width=200; OC.height=200; const OCX=OC.getContext('2d');
function drawPlaceholderActor(mainCtx,L,anim,dir,t,x,y,o){
  const ctx=OCX; ctx.setTransform(1,0,0,1,0,0); ctx.globalCompositeOperation='source-over'; ctx.globalAlpha=1; ctx.clearRect(0,0,200,200);
  drawPH(ctx,L,anim,dir,t,o);
  mainCtx.save(); if(o.alpha!=null) mainCtx.globalAlpha=o.alpha; mainCtx.drawImage(OC,Math.round(x-100),Math.round(y-150)); mainCtx.restore();
}
function drawPH(ctx,L,anim,dir,t,o){
  const s=(L.scale||1); ctx.save(); ctx.translate(100,150); ctx.scale(s,s);
  const dead = anim==='die'; const p=o.p||0;
  // 影子
  ctx.fillStyle='rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(0,0,14,5,0,0,Math.PI*2); ctx.fill();
  if(dead){ ctx.rotate(Math.min(1,p*1.5)*Math.PI/2*(dir===1?-1:1)); ctx.globalAlpha*=Math.max(0.3,1-p*0.5); }
  const walk = anim==='walk'? Math.sin(t*14):0; const bob = anim==='idle'? Math.sin(t*3)*0.8 : Math.abs(walk)*1.5;
  const fx = dir===1?-1:dir===2?1:0; const fy = dir===0?1:dir===3?-1:0;
  if(L.beast){ // 狼
    ctx.fillStyle=L.robe; ctx.beginPath(); ctx.ellipse(0,-12-bob,18,9,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=L.trim; ctx.beginPath(); ctx.ellipse(fx*16,-16-bob+fy*4,8,7,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#e8d36a'; ctx.fillRect(fx*18-2,-19-bob+fy*4,3,2);
    ctx.strokeStyle=L.trim; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(-fx*16,-12); ctx.lineTo(-fx*26,-18+Math.sin(t*8)*3); ctx.stroke();
    ctx.lineWidth=3; for(let i=-1;i<=1;i+=2){ctx.beginPath();ctx.moveTo(i*8,-6);ctx.lineTo(i*8+walk*3,0);ctx.stroke();}
    if(anim==='attack'){ctx.strokeStyle='rgba(255,255,255,0.7)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(fx*20,-14,10,0,Math.PI*2*p);ctx.stroke();}
    finishFlash(ctx,o); ctx.restore(); return;
  }
  // 腿
  ctx.strokeStyle='#2a2522'; ctx.lineWidth=4; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(-4,-10); ctx.lineTo(-4-walk*3,-1); ctx.moveTo(4,-10); ctx.lineTo(4+walk*3,-1); ctx.stroke();
  // 武器在背后（朝上时）
  const wAng = weaponAngle(anim,dir,p,t);
  if(dir===3) drawWeapon(ctx,L,wAng,bob);
  // 袍
  ctx.fillStyle=L.robe; ctx.beginPath(); ctx.moveTo(-9,-30-bob); ctx.lineTo(9,-30-bob); ctx.lineTo(12,-8); ctx.lineTo(-12,-8); ctx.closePath(); ctx.fill();
  ctx.fillStyle=L.trim; ctx.fillRect(-10,-19-bob,20,3);
  if(dir!==3){ ctx.strokeStyle=L.trim; ctx.lineWidth=1.5; ctx.beginPath(); ctx.moveTo(0,-30-bob); ctx.lineTo(fx*4,-19-bob); ctx.stroke(); }
  // 头
  ctx.fillStyle=L.skin; ctx.beginPath(); ctx.arc(0,-37-bob,7.5,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=L.hair; ctx.beginPath(); ctx.arc(0,-38-bob,7.8,Math.PI*(dir===3?0:1.05),Math.PI*(dir===3?2:1.95)); ctx.fill();
  if(dir===3){ctx.beginPath();ctx.arc(0,-37-bob,7.8,0,Math.PI*2);ctx.fill();}
  if(dir!==3&&L.hat!=='mask'){ ctx.fillStyle='#111'; if(dir===0){ctx.fillRect(-3.5,-37-bob,2,2);ctx.fillRect(1.5,-37-bob,2,2);} else ctx.fillRect(fx*4-1,-37-bob,2,2); }
  hat(ctx,L,bob,dir);
  if(dir!==3) drawWeapon(ctx,L,wAng,bob);
  if(anim==='block'){ctx.strokeStyle='rgba(200,230,255,0.8)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(fx*10,-22,16,-Math.PI/2+(dir===1?Math.PI:0)-1,-Math.PI/2+(dir===1?Math.PI:0)+1);ctx.stroke();}
  finishFlash(ctx,o); ctx.restore();
}
function finishFlash(ctx,o){ if(o.flash){ ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha=1; ctx.globalCompositeOperation='source-atop'; ctx.fillStyle='rgba(255,255,255,'+(o.flash*0.75)+')'; ctx.fillRect(0,0,200,200); ctx.globalCompositeOperation='source-over';} }
function weaponAngle(anim,dir,p,t){
  const base = [Math.PI/2, Math.PI, 0, -Math.PI/2][dir];
  if(anim==='atk1'||anim==='attack') return base-1.6+p*3.2;
  if(anim==='atk2') return base+1.6-p*3.2;
  if(anim==='atk3') return base-2.4+p*4.8;
  if(anim==='skill') return base+p*Math.PI*2;
  if(anim==='block') return base-Math.PI/2;
  return base+0.9+Math.sin(t*2)*0.05;
}
function drawWeapon(ctx,L,a,bob){
  if(L.weapon==='none') return;
  ctx.save(); ctx.translate(0,-22-bob); ctx.rotate(a);
  if(L.weapon==='dao'){ ctx.fillStyle='#6b4a2a'; ctx.fillRect(4,-1.5,7,3); ctx.fillStyle='#d8dde0'; ctx.beginPath(); ctx.moveTo(11,-2); ctx.lineTo(30,-3); ctx.quadraticCurveTo(34,0,30,2.5); ctx.lineTo(11,2); ctx.fill(); }
  else if(L.weapon==='club'){ ctx.fillStyle='#5a3d24'; ctx.fillRect(4,-3,26,6); }
  else if(L.weapon==='dagger'){ ctx.fillStyle='#cfd6da'; ctx.fillRect(8,-1.5,14,3); }
  else if(L.weapon==='fan'){ ctx.fillStyle='#efe6cc'; ctx.beginPath(); ctx.moveTo(6,0); ctx.arc(6,0,12,-0.5,0.5); ctx.fill(); }
  else if(L.weapon==='bow'){ ctx.strokeStyle='#6b4a2a'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(8,0,12,-1.2,1.2); ctx.stroke(); }
  else if(L.weapon==='shield'){ ctx.fillStyle='#7a5a32'; ctx.fillRect(8,-11,6,22); ctx.fillStyle='#c9a24a'; ctx.fillRect(9,-2,4,4); }
  ctx.restore();
}
function hat(ctx,L,bob,dir){
  const y=-37-bob;
  if(L.hat==='band'){ctx.fillStyle=L.trim;ctx.fillRect(-8,y-4,16,2.5);}
  else if(L.hat==='bun'){ctx.fillStyle=L.hair;ctx.beginPath();ctx.arc(0,y-8,4,0,Math.PI*2);ctx.fill();}
  else if(L.hat==='scholar'){ctx.fillStyle='#1d1d1d';ctx.fillRect(-6,y-12,12,6);}
  else if(L.hat==='cap'){ctx.fillStyle='#1d1d1d';ctx.beginPath();ctx.arc(0,y-3,8,Math.PI,0);ctx.fill();}
  else if(L.hat==='bamboo'){ctx.fillStyle='#b89a5a';ctx.beginPath();ctx.moveTo(-14,y-1);ctx.lineTo(0,y-11);ctx.lineTo(14,y-1);ctx.fill();}
  else if(L.hat==='helm'){ctx.fillStyle='#4a4a4a';ctx.beginPath();ctx.arc(0,y-2,8.5,Math.PI,0);ctx.fill();}
  else if(L.hat==='mask'){ctx.fillStyle='#111';ctx.fillRect(-8,y-2,16,7); if(dir!==3){ctx.fillStyle='#ddd';ctx.fillRect(-4,y-1,2,1.5);ctx.fillRect(2,y-1,2,1.5);}}
  else if(L.hat==='tuft'){ctx.fillStyle=L.hair;ctx.beginPath();ctx.arc(0,y-8,3,0,Math.PI*2);ctx.fill();}
}

// ---------------- 道具/建筑占位 ----------------
// 摊位颜色：地图数据里的 color 偏蓝用蓝棚，否则红棚
GD.stallTone = function(pr){
  const c=pr&&pr.color; if(!c) return 'red';
  const m=/^#?([0-9a-fA-F]{6})$/.exec(String(c).trim()); if(!m) return 'red';
  const n=parseInt(m[1],16); return ((n&255)>((n>>16)+8))?'blue':'red';
};
GD.propImg = function(pr){
  if(pr.img&&IMG['prop_'+pr.img]) return IMG['prop_'+pr.img]; // 20261209 美术二：同种道具换图（树种/屋型/木桶），占地与逻辑沿用 kind
  if(pr.kind==='stall'&&GD.stallTone(pr)==='blue'&&IMG.prop_stall_blue) return IMG.prop_stall_blue;
  if(pr.kind==='banner'){ const t=pr.text||''; if(t==='酒'&&IMG.prop_banner_jiu) return IMG.prop_banner_jiu; if(t==='镖局'&&IMG.prop_banner_biao) return IMG.prop_banner_biao; }
  return IMG['prop_'+pr.kind];
};
function propShadow(ctx,pr,x,y,d){
  const w=d.fw*32, k=pr.kind||'';
  ctx.save(); ctx.fillStyle='rgba(0,0,0,0.42)';
  if(k.startsWith('house')||k==='hall'){ ctx.beginPath(); ctx.ellipse(x+w*0.52,y-3,w*0.50,8+d.fh*1.8,0,0,7); ctx.fill();
    ctx.fillStyle='rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x+w*0.58,y+2,w*0.42,6+d.fh,0,0,7); ctx.fill(); }
  else if(k==='tree'||k==='pine'||k==='willow'||k==='deadtree'||k==='bamboo'){ ctx.beginPath(); ctx.ellipse(x+16,y-1,20,7,0,0,7); ctx.fill(); }
  else if(k==='stall'){ ctx.beginPath(); ctx.ellipse(x+w*0.5,y-2,w*0.46,8,0,0,7); ctx.fill(); }
  else if(k==='lantern'){ ctx.beginPath(); ctx.ellipse(x+14,y-1,8,4,0,0,7); ctx.fill(); }
  else if(k==='well'){ /* 井的暗边在绘制时单独处理 */ }
  else if(k==='jiutan_pile'||k==='biandan_broken'||k==='caoxi_torn'||k==='jiuqi_pole'||k==='bulian_tea'||k==='lankuang_crate'){
    const rx=Math.max(10,(d.iw||w)*0.36), ry=(k==='jiuqi_pole'||k==='bulian_tea')?4.5:6.5;
    ctx.beginPath(); ctx.ellipse(x+w*0.5,y-1,rx,ry,pr.ang||0,0,7); ctx.fill(); }
  else { ctx.beginPath(); ctx.ellipse(x+w*0.5,y-1,Math.max(10,w*0.38),5,0,0,7); ctx.fill(); }
  ctx.restore();
}
const TREE_KINDS={tree:1,pine:1,willow:1,deadtree:1};
// 树干锚点：取图最下面 6 行不透明像素的水平重心（缓存）；PROPDEFS 里写 ax 可手动指定（图内 x）。
GD.trunkX = function(img,d){
  if(d&&d.ax!=null) return d.ax;
  if(img._tx!=null) return img._tx;
  let tx=(img.naturalWidth||img.width)/2;
  try{ const w=img.naturalWidth||img.width, h=img.naturalHeight||img.height, c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); x.drawImage(img,0,0);
    const a=x.getImageData(0,0,w,h).data; let last=-1; for(let y=h-1;y>=0&&last<0;y--) for(let i=0;i<w;i++) if(a[(y*w+i)*4+3]>128){ last=y; break; }
    if(last>=0){ let sx=0,n=0; for(let y=Math.max(0,last-5);y<=last;y++) for(let i=0;i<w;i++) if(a[(y*w+i)*4+3]>128){ sx+=i; n++; } if(n) tx=sx/n; }
  }catch(e){}
  return img._tx=tx; };
// 20261204g：遮挡淡化——render 每帧填 GD._occActors（主角 + 交战中的敌人/首领），道具图框若压到其身体且其脚在道具脚线之后，就淡化
GD._occActors=[];
GD.occHit = function(x0,y0,w,h,footY){ for(const a of GD._occActors){ if(a.y>=footY-2) continue; const bx0=a.x-13, bx1=a.x+13, by0=a.y-a.h*0.92, by1=a.y-8; if(bx1>x0&&bx0<x0+w&&by1>y0&&by0<y0+h) return true; } return false; };
GD.drawProp = function(ctx,pr,x,y){ // x,y = 占地左下角像素
  const d=GD.PROPDEFS[pr.kind]; const img=GD.propImg(pr);
  if(img){
    const foot=k=>k==='jiutan_pile'||k==='biandan_broken'||k==='caoxi_torn'||k==='jiuqi_pole'||k==='bulian_tea'||k==='lankuang_crate';
    if(foot(pr.kind)){ // 图底对齐占地底边；水平以图中心（酒旗杆脚已在图水平中轴）对准占地中心
      const iw=img.naturalWidth||d.iw, ih=img.naturalHeight||d.ih, ang=pr.ang||0;
      const fx=x+d.fw*16, fy=y;
      propShadow(ctx,pr,x,y,d);
      ctx.save(); ctx.translate(fx,fy); if(ang) ctx.rotate(ang); ctx.drawImage(img,-iw/2,-ih); ctx.restore();
      if(pr.label) label(ctx,pr.label,fx,y-ih+18); return;
    }
    const nh=img.naturalHeight||d.ih; // 图底贴占地底边（awning 等 ih 比图高时不悬空）
    let dx=Math.round(x), dy=Math.round(y-nh);
    if(TREE_KINDS[pr.kind]) dx=x+16-GD.trunkX(img,pr.img?null:d); /* 变体图按自身树干重心 */ // 树干对准占地中心（ax 为图内脚点，未写则用底 6 行重心；不用 round，避免 0.5 像素往右偏）
    propShadow(ctx,pr,x,y,d);
    if(pr.kind==='banner'){ // 实图旗：杆在图左侧，绕杆轻微摇；左下对齐占地
      const iw=img.naturalWidth||d.iw, ih=img.naturalHeight||d.ih;
      const t=performance.now()/1000, sway=Math.sin(t*2.1+x*0.05+y*0.03)*0.07;
      ctx.save(); ctx.translate(x+8,y-ih+4); ctx.rotate(sway); ctx.drawImage(img,-8,-4); ctx.restore();
      return;
    }
    if(pr.kind==='lion'&&pr.flip){ const iw=img.naturalWidth||d.iw, ih=img.naturalHeight||d.ih;
      ctx.save(); ctx.translate(x+iw/2,y); ctx.scale(-1,1); ctx.drawImage(img,-iw/2,-ih); ctx.restore();
      if(pr.label) label(ctx,pr.label,x+d.fw*16,y-ih+18); return; }
    if(pr.kind==='well'){ // 脚底暗影 + 沿轮廓的暗边，让井从同色石板里抬出来（不改 png）
      // 20261204g：shadowBlur 只烘焙一次到离屏图（每帧 shadowBlur 在集显上很贵），之后整张贴
      if(!img._shw){ const iw=img.naturalWidth||img.width, ih=img.naturalHeight||img.height, c=document.createElement('canvas'); c.width=iw+8; c.height=ih+8; const x=c.getContext('2d'); x.shadowColor='rgba(0,0,0,0.9)'; x.shadowBlur=3; x.shadowOffsetY=1; x.drawImage(img,4,4); img._shw=c; }
      ctx.drawImage(img._shw,dx-4,dy-4);
    }
    if((TREE_KINDS[pr.kind]||pr.kind==='bamboo') && GD.G && GD.G.p){
      const P=GD.G.p, iw=img.naturalWidth||d.iw, ih=img.naturalHeight||d.ih||nh;
      const trunkH0=Math.max(28,Math.round(ih*0.36));
      const under=(P.y<y-4 && P.y>y-ih+10 && Math.abs(P.x-(x+16))<iw*0.45) || GD.occHit(dx+iw*0.08,dy,iw*0.84,ih-trunkH0,y); // 20261204g：交战中的敌人/首领在冠后也透冠
      if(under){ // 人走进稠冠时只把冠叶变透、树干仍实，身体主体可读，树形轮廓还在
        const trunkH=Math.max(28,Math.round(ih*0.36));
        ctx.drawImage(img,0,ih-trunkH,iw,trunkH,dx,dy+ih-trunkH,iw,trunkH);
        ctx.save(); ctx.globalAlpha=0.36; ctx.drawImage(img,0,0,iw,ih-trunkH,dx,dy,iw,ih-trunkH); ctx.restore();
      } else ctx.drawImage(img,dx,dy);
    } else { const _iw=img.naturalWidth||d.iw||0; // 20261204g：门楼/屋/大件挡住主角或交战单位时整件淡到 0.4（渐变），人始终看得清
      const hit=nh>=56 && GD.occHit(dx,dy,_iw,nh-6,y); let a=hit?0.4:1; if(pr&&pr!==GD._tmpGateProp){ const o=pr._oa==null?1:pr._oa; a=o+(a-o)*0.25; if(Math.abs(a-(hit?0.4:1))<0.02) a=hit?0.4:1; pr._oa=a; }
      if(a<0.999){ ctx.save(); ctx.globalAlpha*=a; ctx.drawImage(img,dx,dy); ctx.restore(); } else ctx.drawImage(img,dx,dy); }
    if(pr.kind==='stall'&&GD.stallTone(pr)==='blue'){ // 蓝棚夜里偏暗：轻提亮 + 灯笼暖晕，不改 png
      ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=0.3; ctx.drawImage(img,dx,dy);
      const g=ctx.createRadialGradient(dx+16,dy+40,2,dx+18,dy+48,46);
      g.addColorStop(0,'rgba(255,200,120,0.42)'); g.addColorStop(0.4,'rgba(160,180,230,0.14)'); g.addColorStop(1,'rgba(0,0,0,0)');
      ctx.globalAlpha=1; ctx.fillStyle=g; ctx.fillRect(dx,dy,img.width,img.height); ctx.restore();
    }
    if(pr.label) label(ctx,pr.label,x+d.fw*16,y-d.ih+18+(pr.labelDy||0)); return; /* 20261209 美术二 v2：labelDy=招牌下移（匾额位） */
  }
  const w=d.fw*32,T=32; const k=pr.kind; ctx.save();
  const sh=(cx,cy,rx,ry)=>{ctx.fillStyle='rgba(0,0,0,0.25)';ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);ctx.fill();};
  if(k.startsWith('house')||k==='hall'){
    const h=d.fh*32, wallH=Math.round(h*0.55), roofTop=y-d.ih;
    ctx.fillStyle='rgba(0,0,0,0.25)'; ctx.fillRect(x+6,y-4,w,8);
    ctx.fillStyle=k==='hall'?'#7a6a58':'#cdbf9f'; ctx.fillRect(x+4,y-wallH,w-8,wallH);
    ctx.fillStyle='#4b3424'; for(let i=x+12;i<x+w-8;i+=28) ctx.fillRect(i,y-wallH,4,wallH);
    ctx.fillStyle='#3a2a20'; ctx.fillRect(x+w/2-12,y-30,24,30); // 门
    ctx.fillStyle=k==='hall'?'#3b2a2a':'#3c4a50';
    ctx.beginPath(); ctx.moveTo(x-10,y-wallH+6); ctx.lineTo(x+w+10,y-wallH+6); ctx.lineTo(x+w-14,roofTop+10); ctx.quadraticCurveTo(x+w/2,roofTop-4,x+14,roofTop+10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,0.12)'; ctx.lineWidth=2; for(let i=0;i<6;i++){const yy=roofTop+14+i*((y-wallH-roofTop)/6);ctx.beginPath();ctx.moveTo(x,yy);ctx.lineTo(x+w,yy);ctx.stroke();}
    ctx.fillStyle='#22282b'; ctx.fillRect(x-12,y-wallH+2,w+24,6);
  } else if(k==='tree'||k==='willow'||k==='pine'||k==='deadtree'||k==='bamboo'){
    sh(x+16,y-4,22,8); ctx.fillStyle='#4a3320'; ctx.fillRect(x+12,y-40,8,38);
    if(k==='deadtree'){ctx.strokeStyle='#4a3320';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x+16,y-36);ctx.lineTo(x-4,y-80);ctx.moveTo(x+16,y-46);ctx.lineTo(x+40,y-90);ctx.stroke();}
    else if(k==='pine'){ctx.fillStyle='#24452f';for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(x+16,y-130+i*26);ctx.lineTo(x-20+i*-2,y-60+i*12);ctx.lineTo(x+52+i*2,y-60+i*12);ctx.fill();}}
    else if(k==='bamboo'){ctx.fillStyle='#5f8a4a';for(let i=0;i<3;i++)ctx.fillRect(x+4+i*10,y-116+i*6,4,112-i*6);ctx.fillStyle='#7fae5c';for(let i=0;i<7;i++){ctx.beginPath();ctx.ellipse(x+8+(i%3)*10,y-110+i*12,12,3,(i%2?0.6:-0.6),0,7);ctx.fill();}}
    else { const c=k==='willow'?['#4f7a3c','#6b9a4c']:['#2f5a34','#3f7444']; ctx.fillStyle=c[0]; ctx.beginPath(); ctx.arc(x+16,y-78,38,0,7); ctx.fill(); ctx.fillStyle=c[1]; ctx.beginPath(); ctx.arc(x+4,y-90,22,0,7); ctx.arc(x+32,y-70,20,0,7); ctx.fill();
      if(k==='willow'){ctx.strokeStyle='#6b9a4c';ctx.lineWidth=2;for(let i=-30;i<=30;i+=7){ctx.beginPath();ctx.moveTo(x+16+i,y-80);ctx.lineTo(x+16+i*1.1,y-28);ctx.stroke();}} }
  } else if(k==='rock'||k==='rock_big'){
    sh(x+w/2,y-4,w/2,6); ctx.fillStyle='#6f7072'; ctx.beginPath(); ctx.moveTo(x+2,y-4); ctx.lineTo(x+6,y-d.ih+8); ctx.lineTo(x+w*0.6,y-d.ih); ctx.lineTo(x+w-2,y-d.ih*0.5); ctx.lineTo(x+w-4,y-4); ctx.fill(); ctx.fillStyle='#8a8b8d'; ctx.beginPath(); ctx.moveTo(x+8,y-d.ih+10); ctx.lineTo(x+w*0.6,y-d.ih+2); ctx.lineTo(x+w*0.5,y-d.ih*0.5); ctx.fill();
  } else if(k==='well'){ sh(x+16,y-2,18,6); ctx.fillStyle='#777'; ctx.fillRect(x+2,y-24,28,22); ctx.fillStyle='#1d2a33'; ctx.fillRect(x+6,y-24,20,6); ctx.fillStyle='#4a3320'; ctx.fillRect(x+2,y-58,3,34); ctx.fillRect(x+27,y-58,3,34); ctx.fillRect(x,y-60,32,5); }
  else if(k==='cart'){ sh(x+32,y-4,34,6); ctx.fillStyle='#7a5530'; ctx.fillRect(x+4,y-40,56,22); ctx.fillStyle='#3a2a1a'; ctx.beginPath(); ctx.arc(x+18,y-12,10,0,7); ctx.arc(x+46,y-12,10,0,7); ctx.fill(); }
  else if(k==='crate'||k==='barrel'||k==='haystack'){ sh(x+16,y-3,16,5); ctx.fillStyle=k==='crate'?'#8a6438':k==='barrel'?'#6b4a2a':'#c9aa5a'; if(k==='haystack'){ctx.beginPath();ctx.arc(x+16,y-14,20,Math.PI,0);ctx.fill();} else ctx.fillRect(x+2,y-d.ih+4,w-4,d.ih-6); ctx.strokeStyle='rgba(0,0,0,0.35)'; ctx.strokeRect(x+2.5,y-d.ih+4.5,w-5,d.ih-7); }
  else if(k==='lantern'){ ctx.fillStyle='#3a2a1a'; ctx.fillRect(x+14,y-60,4,60); ctx.fillStyle='#c23a28'; ctx.beginPath(); ctx.ellipse(x+16,y-60,8,10,0,0,7); ctx.fill(); ctx.fillStyle='#ffb458'; ctx.beginPath(); ctx.ellipse(x+16,y-60,4,6,0,0,7); ctx.fill(); /* 光晕交给 render.js 的光照层 */ }
  else if(k==='brazier'){ ctx.fillStyle='#333'; ctx.fillRect(x+6,y-24,20,22); const f=Math.sin(performance.now()/90)*3; ctx.fillStyle='#f08a2a'; ctx.beginPath(); ctx.moveTo(x+6,y-24); ctx.quadraticCurveTo(x+16,y-52+f,x+26,y-24); ctx.fill(); }
  else if(k==='cage'){ sh(x+32,y-4,34,6); ctx.strokeStyle='#4a3320'; ctx.lineWidth=4; for(let i=0;i<=6;i++){ctx.beginPath();ctx.moveTo(x+4+i*9.5,y-4);ctx.lineTo(x+4+i*9.5,y-76);ctx.stroke();} ctx.fillStyle='#4a3320'; ctx.fillRect(x,y-80,64,6); ctx.fillRect(x,y-8,64,6); if(pr.open){ctx.fillStyle='rgba(0,0,0,0.5)';ctx.fillRect(x+22,y-76,20,70);} }
  else if(k==='boat'){ ctx.fillStyle='#5a3d24'; ctx.beginPath(); ctx.moveTo(x-8,y-40); ctx.lineTo(x+136,y-40); ctx.lineTo(x+120,y-8); ctx.lineTo(x+8,y-8); ctx.closePath(); ctx.fill(); ctx.fillStyle='#8a7a5a'; ctx.beginPath(); ctx.moveTo(x+40,y-40); ctx.quadraticCurveTo(x+64,y-78,x+88,y-40); ctx.fill(); }
  else if(k==='sign'){ sh(x+16,y-2,10,4); ctx.fillStyle='#2e2218'; ctx.fillRect(x+14,y-36,4,36);
    ctx.fillStyle='#4a3424'; ctx.fillRect(x+3,y-50,26,18); ctx.strokeStyle='#b8924a'; ctx.lineWidth=1; ctx.strokeRect(x+3.5,y-49.5,25,17);
    ctx.fillStyle='#c9a24a'; ctx.fillRect(x+7,y-44,18,2); }
  else if(k==='stele'||k==='grave'){ sh(x+16,y-3,14,5);
    if(k==='stele'&&pr.broken){ ctx.fillStyle='#6e6d68'; ctx.fillRect(x+7,y-44,18,40); ctx.beginPath(); ctx.moveTo(x+7,y-44); ctx.lineTo(x+14,y-52); ctx.lineTo(x+20,y-46); ctx.lineTo(x+25,y-44); ctx.closePath(); ctx.fill();
      ctx.fillStyle='#5a5954'; ctx.beginPath(); ctx.moveTo(x+26,y-8); ctx.lineTo(x+40,y-18); ctx.lineTo(x+38,y-4); ctx.lineTo(x+24,y-4); ctx.fill();
      ctx.fillStyle='rgba(0,0,0,0.35)'; ctx.fillRect(x+12,y-36,7,20); }
    else { ctx.fillStyle='#8a8a86'; ctx.fillRect(x+6,y-d.ih+6,20,d.ih-8); if(k==='grave'){ctx.beginPath();ctx.arc(x+16,y-d.ih+8,10,Math.PI,0);ctx.fill();} ctx.fillStyle='rgba(0,0,0,0.4)'; ctx.fillRect(x+12,y-d.ih+16,8,d.ih-30); } }
  else if(k==='statue'){ sh(x+32,y-4,30,7); ctx.fillStyle='#777'; ctx.fillRect(x+8,y-24,48,22); ctx.fillStyle='#8c8c8a'; ctx.fillRect(x+18,y-90,28,66); ctx.beginPath(); ctx.arc(x+32,y-100,14,0,7); ctx.fill(); if(pr.broken){ctx.fillStyle='#1c2020';ctx.beginPath();ctx.moveTo(x+18,y-80);ctx.lineTo(x+46,y-110);ctx.lineTo(x+46,y-70);ctx.fill();} }
  else if(k==='gate'){ ctx.fillStyle='#4a3320'; ctx.fillRect(x,y-100,10,98); ctx.fillRect(x+86,y-100,10,98); ctx.fillStyle='#6b4a2a'; ctx.fillRect(x+10,y-90,76,86); ctx.strokeStyle='#2e1f14'; ctx.lineWidth=3; for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(x+10+i*19,y-90);ctx.lineTo(x+10+i*19,y-4);ctx.stroke();} ctx.fillStyle='#b8902a'; ctx.fillRect(x+44,y-54,8,8); }
  else if(k==='tent'){ sh(x+48,y-4,48,8); ctx.fillStyle='#8a7a5a'; ctx.beginPath(); ctx.moveTo(x,y-4); ctx.lineTo(x+48,y-104); ctx.lineTo(x+96,y-4); ctx.fill(); ctx.fillStyle='#3a2a1a'; ctx.beginPath(); ctx.moveTo(x+36,y-4); ctx.lineTo(x+48,y-44); ctx.lineTo(x+60,y-4); ctx.fill(); }
  else if(k==='tower'){ ctx.fillStyle='#5a3d24'; ctx.fillRect(x+6,y-120,6,118); ctx.fillRect(x+52,y-120,6,118); ctx.fillStyle='#7a5530'; ctx.fillRect(x,y-150,64,30); ctx.fillStyle='#3a2a1a'; ctx.beginPath(); ctx.moveTo(x-6,y-150); ctx.lineTo(x+32,y-176); ctx.lineTo(x+70,y-150); ctx.fill(); }
  else if(k==='stall'){ sh(x+48,y-4,48,7); ctx.fillStyle='#7a5530'; ctx.fillRect(x+4,y-40,88,30); ctx.fillStyle=pr.color||'#b8453a'; ctx.fillRect(x-2,y-92,100,18); ctx.fillStyle='#4a3320'; ctx.fillRect(x+4,y-76,4,40); ctx.fillRect(x+88,y-76,4,40); }
  else if(k==='clothes'){ sh(x+48,y-2,46,6); ctx.fillStyle='#3a2a1a'; ctx.fillRect(x+4,y-50,4,50); ctx.fillRect(x+88,y-50,4,50); ctx.fillStyle='#2a1e14'; ctx.fillRect(x+2,y-52,92,3);
    const cols=['#6a4a3a','#3d5470','#8a7a5a','#5a3a3a'];
    for(let i=0;i<4;i++){ ctx.fillStyle=cols[i]; const hh=20+(i%2)*8; ctx.fillRect(x+12+i*20,y-50,14,hh); ctx.fillStyle='rgba(0,0,0,0.2)'; ctx.fillRect(x+22+i*20,y-50,4,hh);} }
  else if(k==='paifang'){ sh(x+80,y-2,70,7); ctx.fillStyle='#6b2f22'; ctx.fillRect(x+8,y-128,12,126); ctx.fillRect(x+52,y-118,9,116); ctx.fillRect(x+99,y-118,9,116); ctx.fillRect(x+140,y-128,12,126);
    ctx.fillStyle='#8a3a28'; ctx.fillRect(x+4,y-116,152,10); ctx.fillRect(x+10,y-78,140,7);
    ctx.fillStyle='#2a2c30'; ctx.beginPath(); ctx.moveTo(x-12,y-124); ctx.lineTo(x+10,y-154); ctx.lineTo(x+150,y-154); ctx.lineTo(x+172,y-124); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#3a3e44'; ctx.beginPath(); ctx.moveTo(x-4,y-120); ctx.lineTo(x+16,y-140); ctx.lineTo(x+144,y-140); ctx.lineTo(x+164,y-120); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='rgba(0,0,0,0.35)'; ctx.lineWidth=1; for(let i=0;i<5;i++){ ctx.beginPath(); ctx.moveTo(x-8+i*2,y-126-i*5); ctx.lineTo(x+168-i*2,y-126-i*5); ctx.stroke(); }
    ctx.fillStyle='#c9a24a'; ctx.fillRect(x+56,y-112,48,16); ctx.fillStyle='#3a2010'; ctx.font='bold 10px "Noto Serif CJK SC",serif'; ctx.textAlign='center'; ctx.fillText('青石镇',x+80,y-100); }
  else if(k==='rack'){ sh(x+32,y-2,30,5); ctx.fillStyle='#4a3320'; ctx.fillRect(x+4,y-50,4,48); ctx.fillRect(x+56,y-50,4,48); ctx.fillRect(x+2,y-48,60,5); ctx.fillRect(x+2,y-8,60,4);
    for(let i=0;i<5;i++){ const bx=x+12+i*10, top=y-54-(i%3)*5; ctx.strokeStyle=i===2?'#c9a24a':'#b8c0c4'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(bx,top); ctx.lineTo(bx+2,y-8); ctx.stroke(); ctx.fillStyle='#5a3a22'; ctx.fillRect(bx-1,y-16,5,6);} }
  else if(k==='banner'){ const t=performance.now()/1000, sway=Math.sin(t*2.1+x*0.05+y*0.03)*0.2; sh(x+8,y-1,8,4);
    ctx.fillStyle='#2e2218'; ctx.fillRect(x+6,y-76,3,76); ctx.fillStyle='#c9a24a'; ctx.fillRect(x+5,y-78,5,4);
    ctx.save(); ctx.translate(x+9,y-74); ctx.rotate(sway);
    const word=pr.text||'酒', jiu=word.length<=1, fw=jiu?22:26, fh=jiu?36:44;
    ctx.fillStyle=jiu?'#7a1c1c':'#24324a'; ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(fw,3+sway*6); ctx.lineTo(fw-2,fh); ctx.lineTo(2,fh-2); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#c9a24a'; ctx.fillRect(4,3,fw-8,2); ctx.fillStyle='#e8d9a0'; ctx.textAlign='center';
    if(jiu){ ctx.font='bold 13px "Noto Serif CJK SC",serif'; ctx.fillText(word,fw/2,24); }
    else { ctx.font='bold 10px "Noto Serif CJK SC",serif'; for(let i=0;i<word.length;i++) ctx.fillText(word[i],fw/2,16+i*12); }
    ctx.restore(); }
  else if(k==='awning'){ sh(x+48,y-1,44,5); ctx.fillStyle='#4a3320'; ctx.fillRect(x+4,y-36,3,36); ctx.fillRect(x+89,y-36,3,36);
    ctx.fillStyle='#6a5a38'; ctx.beginPath(); ctx.moveTo(x-4,y-34); ctx.lineTo(x+8,y-52); ctx.lineTo(x+88,y-52); ctx.lineTo(x+100,y-34); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='rgba(40,30,16,0.4)'; ctx.lineWidth=1.2; for(let i=0;i<7;i++){ const xx=x+10+i*12; ctx.beginPath(); ctx.moveTo(xx,y-50); ctx.lineTo(xx+4,y-34); ctx.stroke(); }
    ctx.fillStyle='#5a4a2c'; ctx.fillRect(x+6,y-54,84,4); }
  else if(k==='lion'){ sh(x+16,y-2,14,5); const flip=((pr.x|0)%2===0)?1:-1; ctx.save(); ctx.translate(x+16,y); ctx.scale(flip,1);
    ctx.fillStyle='#7a7870'; ctx.beginPath(); ctx.ellipse(0,-12,14,10,0,0,7); ctx.fill(); ctx.fillRect(-12,-8,8,8); ctx.fillRect(6,-8,7,8);
    ctx.beginPath(); ctx.arc(10,-28,9,0,7); ctx.fill(); ctx.fillStyle='#6a6860'; ctx.beginPath(); ctx.arc(14,-32,4,0,7); ctx.fill();
    ctx.fillStyle='#c9a24a'; ctx.fillRect(8,-22,5,3); ctx.restore(); }
  else if(k==='incense'){ sh(x+16,y-2,14,4); ctx.fillStyle='#4a3424'; ctx.fillRect(x+2,y-16,28,10); ctx.fillStyle='#2e2218'; ctx.fillRect(x+4,y-20,24,5); ctx.fillStyle='#c9a24a'; ctx.fillRect(x+6,y-21,20,2);
    const f=performance.now()/400; ctx.strokeStyle='#d8c8a0'; ctx.lineWidth=1.2;
    for(let i=0;i<3;i++){ ctx.beginPath(); ctx.moveTo(x+10+i*6,y-20); ctx.lineTo(x+10+i*6+(i-1)*0.4,y-36-i); ctx.stroke(); }
    ctx.fillStyle='rgba(255,180,80,0.5)'; ctx.beginPath(); ctx.arc(x+16,y-36,2,0,7); ctx.fill();
    ctx.strokeStyle='rgba(200,200,210,0.28)'; ctx.lineWidth=1.2; ctx.beginPath(); ctx.moveTo(x+16,y-38); ctx.quadraticCurveTo(x+20+Math.sin(f)*4,y-50,x+14,y-62); ctx.stroke(); }
  else if(k==='branch'){ sh(x+18,y-1,16,4); ctx.strokeStyle='#4a3320'; ctx.lineWidth=3; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(x+2,y-4); ctx.quadraticCurveTo(x+20,y-16,x+50,y-8); ctx.stroke(); ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(x+18,y-12); ctx.lineTo(x+8,y-24); ctx.moveTo(x+28,y-10); ctx.lineTo(x+40,y-22); ctx.stroke(); }
  ctx.restore();
  if(pr.label) label(ctx,pr.label,x+d.fw*16,y-d.ih+14);
};
function label(ctx,t,cx,cy){
  ctx.save(); ctx.font='bold 14px "Noto Serif CJK SC","Songti SC",serif'; const w=ctx.measureText(t).width+14;
  ctx.fillStyle='#2b1d12'; ctx.fillRect(cx-w/2,cy-11,w,22); ctx.strokeStyle='#c9a24a'; ctx.strokeRect(cx-w/2+0.5,cy-10.5,w-1,21);
  ctx.fillStyle='#f1dfae'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(t,cx,cy+1); ctx.restore();
}

// ---------------- 地块 ----------------
// 编号：0草 1土路 2石板 3水 4深草 5木栈 6祠砖 7崖石 8河滩 9寨墙/石墙 10殿内地 11花草 12石墙(镇) 13浅水 14落叶地 15雪? 保留
GD.TILE_NAMES=['草地','土路','石板路','水(阻挡)','深草','木栈道','祠堂砖','崖石(阻挡)','河滩','木寨墙(阻挡)','殿内地面','花草','石墙(阻挡)','浅滩','落叶地','暗石地'];
GD.SOLID_TILES = {3:1,7:1,9:1,12:1};
const TCOL = {0:['#4d6b3a','#557542','#466234'],1:['#8a7352','#93795a','#7f6a4a'],2:['#7b7d7a','#858783','#6f716e'],3:['#2d4f62','#335a6e','#294858'],
  4:['#3c5a30','#42633a','#36522c'],5:['#7a5a36','#84623c','#6f5130'],6:['#6a6460','#736c66','#5f5a56'],7:['#4a4642','#55504a','#403c38'],8:['#9a8a68','#a39270','#8e7f60'],
  9:['#5a3d24','#634428','#4e351f'],10:['#3d3530','#463c36','#352e2a'],11:['#557542','#4d6b3a','#557542'],12:['#5c5c5a','#666664','#525250'],13:['#4f7380','#557b88','#4a6c78'],14:['#6b5a3a','#73613f','#625234'],15:['#3a3a3e','#424246','#333337']};
// 地块变体：按格子坐标做稳定哈希，同一格永远同一套。tileset_var.png 为 4 套×2 行，缺图回退到 tileset.png。
GD.tileVariant = function(tx,ty,id){
  tx|=0; ty|=0;
  if(id===6||id===0||id===1||id===14){ // 旧祠地砖、草地、土路、落叶地：2×2 块排变体，减轻重复感
    const bx=tx>>1, by=ty>>1, h=(Math.imul(bx,73856093)^Math.imul(by,19349663))>>>0;
    const P=[[0,1,2,3],[1,3,0,2],[2,0,3,1],[3,2,1,0],[0,2,3,1],[1,0,3,2],[2,3,0,1],[3,1,2,0]][h%8]; return P[(tx&1)+2*(ty&1)]; }
  let h=Math.imul(tx,73856093)^Math.imul(ty,19349663); return (h>>>0)%4;
};
GD.renderTile = function(ctx,id,x,y,rng,nb){
  // 旧祠大图：按世界坐标采样 256 循环，缺文件回退到 tileset。tile 14 只在旧祠用大图（黑风寨仍走变体表）。
  const mid=GD._bakeMap||(GD.G&&GD.G.map&&GD.G.map.id);
  const big=(id===6&&IMG.tile_ci_brick_big)?IMG.tile_ci_brick_big:(id===14&&mid==='jiuci'&&IMG.tile_luoye_big)?IMG.tile_luoye_big:null;
  if(big){
    const W=big.naturalWidth||big.width, H=big.naturalHeight||big.height;
    const sx=((x%W)+W)%W, sy=((y%H)+H)%H;
    if(sx+32<=W&&sy+32<=H) ctx.drawImage(big,sx,sy,32,32,x,y,32,32);
    else { // 跨 256 接缝时分两/四块拼，保证循环不断
      const w1=Math.min(32,W-sx), h1=Math.min(32,H-sy);
      ctx.drawImage(big,sx,sy,w1,h1,x,y,w1,h1);
      if(w1<32) ctx.drawImage(big,0,sy,32-w1,h1,x+w1,y,32-w1,h1);
      if(h1<32) ctx.drawImage(big,sx,0,w1,32-h1,x,y+h1,w1,32-h1);
      if(w1<32&&h1<32) ctx.drawImage(big,0,0,32-w1,32-h1,x+w1,y+h1,32-w1,32-h1);
    }
    return;
  }
  const tsVar=IMG.tileset_var, ts=tsVar||IMG.tileset;
  if(ts){ const c=GD.MANIFEST.tileset.cols; const v=tsVar?GD.tileVariant(x/32,y/32,id):0;
    ctx.drawImage(ts,(id%c)*32,(Math.floor(id/c)+v*2)*32,32,32,x,y,32,32); return; }
  const cols=TCOL[id]||TCOL[0]; ctx.fillStyle=cols[0]; ctx.fillRect(x,y,32,32);
  for(let i=0;i<10;i++){ ctx.fillStyle=cols[1+Math.floor(rng()*2)]; ctx.fillRect(x+Math.floor(rng()*30),y+Math.floor(rng()*30),2+Math.floor(rng()*4),2+Math.floor(rng()*3)); }
  if(id===2||id===6){ ctx.strokeStyle='rgba(0,0,0,0.25)'; ctx.lineWidth=1; ctx.strokeRect(x+0.5,y+0.5,15,15); ctx.strokeRect(x+16.5,y+16.5,15,15); ctx.strokeRect(x+16.5,y+0.5,15,15); ctx.strokeRect(x+0.5,y+16.5,15,15);}
  if(id===5){ ctx.fillStyle='rgba(0,0,0,0.3)'; for(let i=0;i<4;i++) ctx.fillRect(x,y+i*8+7,32,1); }
  if(id===9){ ctx.fillStyle='#3b2817'; for(let i=0;i<4;i++) ctx.fillRect(x+i*8+6,y,2,32); ctx.fillStyle='#6f5132'; ctx.fillRect(x,y,32,4); }
  if(id===12){ ctx.strokeStyle='rgba(0,0,0,0.35)'; ctx.strokeRect(x+0.5,y+0.5,31,15); ctx.strokeRect(x+8.5,y+16.5,16,15); }
  if(id===3||id===13){ ctx.strokeStyle='rgba(255,255,255,0.12)'; ctx.beginPath(); const yy=y+8+Math.floor(rng()*16); ctx.moveTo(x+4,yy); ctx.quadraticCurveTo(x+12,yy-3,x+20,yy); ctx.stroke(); }
  if(id===11){ for(let i=0;i<4;i++){ ctx.fillStyle=['#e8d36a','#e88a9a','#f0f0f0'][Math.floor(rng()*3)]; ctx.fillRect(x+Math.floor(rng()*28),y+Math.floor(rng()*28),3,3);} }
  if(id===4){ ctx.strokeStyle='#2c4824'; for(let i=0;i<5;i++){const xx=x+rng()*30,yy=y+rng()*28;ctx.beginPath();ctx.moveTo(xx,yy+6);ctx.lineTo(xx+2,yy);ctx.stroke();} }
  if(id===7){ ctx.fillStyle='rgba(0,0,0,0.25)'; ctx.fillRect(x,y+26,32,6); }
};

// ---------------- 立绘/图标占位 ----------------
GD.portraitHTML = function(id){
  const P=(GD.PORTRAITS||{})[id]; if(!P) return '';
  if(IMG['por_'+id]||(GD._lazyPor&&!MISSING['por_'+id])) return '<img class="por-img" src="'+GD.assetUrl('assets/portraits/'+id+'.png')+'" alt="">';
  return '<div class="por-ph" style="--c:'+(P.color||'#555')+'"><span>'+P.name.slice(-1)+'</span><i>临时立绘</i></div>';
};
GD.iconHTML = function(id,isSkill){
  const key = isSkill?'ico_sk_'+id:'ico_'+id;
  if(IMG[key]) return '<img class="ico-img" src="'+IMG[key].src+'" alt="">';
  let name='?',c='#555';
  if(isSkill){const s=GD.SKILLS[id]; name=s?s.name:'?'; c=s?s.color:c;}
  else {const it=GD.ITEMS[id]; name=it?it.name:'?'; c={weapon:'#8a5a3a',armor:'#3a5a7a',charm:'#7a3a6a',use:'#3a7a4a',quest:'#8a7a3a',mat:'#5a5a5a',letter:'#9a6a3a'}[it&&it.type]||c;}
  const gl=(!isSkill&&GD.ITEMS[id]&&GD.ITEMS[id].ph)||name.slice(0,1);
  return '<div class="ico-ph" style="--c:'+c+'">'+gl+'</div>';
};
})();
// ---- tile 9 栅脚底座（美术二 recheck7 挂钩，原样并入）：左右半格铺邻格地面 + 中间 tile9_strip 窄条 ----
(function(){
  const T=32;
  GD.renderFenceBase=function(c,t,w,h,i,j,r2){
    const strip=GD.IMG.tile9_strip, x=i*T, y=j*T;
    const at=(a,b)=>(a<0||b<0||a>=w||b>=h)?null:t[b*w+a];
    const far=(di,dj)=>{ for(let k=1;k<4;k++){ const v=at(i+di*k,j+dj*k); if(v===null) return null; if(v!==9) return v; } return null; };
    const N=far(0,-1), S=far(0,1), fb=N!=null?N:(S!=null?S:0);
    const l=at(i-1,j), r=at(i+1,j);
    const L=(l!=null&&l!==9)?l:fb, R=(r!=null&&r!==9)?r:fb;
    c.save(); c.beginPath(); c.rect(x,y,16,T); c.clip(); GD.renderTile(c,L,x,y,r2); c.restore();
    c.save(); c.beginPath(); c.rect(x+16,y,16,T); c.clip(); GD.renderTile(c,R,x,y,r2); c.restore();
    const v=((Math.imul(i,73856093)^Math.imul(j,19349663))>>>0)%4;
    c.drawImage(strip,v*T,0,T,T,x,y,T,T);
  };
})();

// 受击亮边：光照之后叠（加性，暗处也看得清），但按脚 y 排序把前景（树冠/栅栏/门/前面的人）从亮边里抠掉，避免被挡住的角色亮边透出来
const FLC=document.createElement('canvas'), FLX=FLC.getContext('2d');
// 20261204p：红色自发光叠加（光照、影子、受击闪之后）。同帧同源格同朝向同 alpha；强度 k；按排序键抠掉挡在主角前面的前景（含遮挡淡化后的透明度）。
// 20261204q S2：离屏只开「主角包围盒 + 少量余量」，只清空/合成这一小块（原来每帧全屏清空 + 全屏合成，手机 DPR 下掉到 30fps）。
// 20261204q M2：遮挡按「前景当前 alpha」挖——前景先画进独立遮罩（source-over），外扩 1px 用 max 膨胀（不再 5 次 destination-out 叠加把半透明前景挖成全挖），再对红层做一次 destination-out。
const RLC=document.createElement('canvas'); RLC.width=160; RLC.height=160; const RLX=RLC.getContext('2d');
const SLC=document.createElement('canvas'); SLC.width=160; SLC.height=160; const SLX=SLC.getContext('2d',{willReadFrequently:true});
function redDilate1(x,w,h){ // 3×3 十字 max 膨胀（外扩 1 设备像素），alpha 不叠加
  const d=x.getImageData(0,0,w,h), p=d.data, n=w*h, a=new Uint8Array(n);
  for(let i=0,j=3;i<n;i++,j+=4) a[i]=p[j];
  for(let y=0;y<h;y++){ const r=y*w; for(let xx=0;xx<w;xx++){ const i=r+xx; let m=a[i];
    if(xx>0&&a[i-1]>m) m=a[i-1]; if(xx<w-1&&a[i+1]>m) m=a[i+1]; if(y>0&&a[i-w]>m) m=a[i-w]; if(y<h-1&&a[i+w]>m) m=a[i+w];
    p[i*4+3]=m; } }
  x.putImageData(d,0,0); }
GD.RED_BOX_PAD=4; // 包围盒外余量（设备像素），含外扩 1px
GD.RED_CARVE_A=0.5; // 20261204r M2：半挖（品质 q 抽查 §5a：按前景 alpha 挖再 ×0.5）
GD.drawRedPost=function(ctx){ const G=GD.G, q=G._redQ; if(!q||!q.length) return; G._redQ=[]; const K=(GD.RED_EMISSIVE&&GD.RED_EMISSIVE.k)||0;
  if(K<=0) return;
  const W=ctx.canvas.width, H=ctx.canvas.height, worldM=ctx.getTransform(), list=G._sortList||[], PAD=GD.RED_BOX_PAD;
  ctx.save(); ctx.imageSmoothingEnabled=false; ctx.globalCompositeOperation='source-over';
  for(const it of q){
    const m=it.m, xs=[it.dx,it.dx+it.sw], ys=[it.dy,it.dy+it.sh]; let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
    for(const X of xs) for(const Y of ys){ const px=m.a*X+m.c*Y+m.e, py=m.b*X+m.d*Y+m.f; if(px<x0)x0=px; if(px>x1)x1=px; if(py<y0)y0=py; if(py>y1)y1=py; }
    x0=Math.max(0,Math.floor(x0)-PAD); y0=Math.max(0,Math.floor(y0)-PAD); x1=Math.min(W,Math.ceil(x1)+PAD); y1=Math.min(H,Math.ceil(y1)+PAD);
    const bw=x1-x0, bh=y1-y0; if(bw<=0||bh<=0) continue;
    if(RLC.width<bw||RLC.height<bh){ RLC.width=Math.max(RLC.width,bw); RLC.height=Math.max(RLC.height,bh); }
    RLX.setTransform(1,0,0,1,0,0); RLX.globalCompositeOperation='source-over'; RLX.globalAlpha=1; RLX.clearRect(0,0,bw,bh);
    RLX.imageSmoothingEnabled=false;
    RLX.setTransform(m.a,m.b,m.c,m.d,m.e-x0,m.f-y0); RLX.globalAlpha=Math.min(1,it.a*K); RLX.drawImage(it.c,it.sx,it.sy,it.sw,it.sh,it.dx,it.dy,it.sw,it.sh);
    const k=it.k;
    if(k!=null&&GD.HITFLASH.occlude!==false){
      if(SLC.width<bw||SLC.height<bh){ SLC.width=Math.max(SLC.width,bw); SLC.height=Math.max(SLC.height,bh); }
      SLX.setTransform(1,0,0,1,0,0); SLX.globalCompositeOperation='source-over'; SLX.globalAlpha=1; SLX.clearRect(0,0,bw,bh);
      SLX.imageSmoothingEnabled=false; let any=false;
      for(const oc of list){ if(oc.k==null||oc.k<=k||!oc.occlude) continue;
        const M=oc.M||worldM; SLX.setTransform(M.a,M.b,M.c,M.d,M.e-x0,M.f-y0); oc.occlude(SLX); any=true; }
      if(any){
        SLX.setTransform(1,0,0,1,0,0); redDilate1(SLX,bw,bh);
        RLX.setTransform(1,0,0,1,0,0); RLX.globalAlpha=GD.RED_CARVE_A; RLX.globalCompositeOperation='destination-out'; RLX.drawImage(SLC,0,0,bw,bh,0,0,bw,bh); RLX.globalCompositeOperation='source-over'; }
    }
    ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha=1; ctx.drawImage(RLC,0,0,bw,bh,x0,y0,bw,bh);
  }
  ctx.restore(); };

// 20261204r：受击亮边也只开「亮边精灵包围盒 + 余量」（品质 q 抽查 §1：手机慢帧里整屏 FLC clear+drawImage 平均 21.7ms）
GD.FLASH_BOX_PAD=3;
GD.drawFlashPost=function(ctx){ const G=GD.G, q=G._flQ; if(!q||!q.length) return; G._flQ=[];
  const W=ctx.canvas.width, H=ctx.canvas.height, worldM=ctx.getTransform(), list=G._sortList||[];
  ctx.save(); ctx.imageSmoothingEnabled=false; ctx.globalCompositeOperation='lighter';
  for(const it of q){
    const m=it.m, cw=it.c.width, ch=it.c.height, sc=Math.max(Math.hypot(worldM.a,worldM.b),1), PAD=GD.FLASH_BOX_PAD+Math.ceil(sc);
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
    for(const X of [it.dx,it.dx+cw]) for(const Y of [it.dy,it.dy+ch]){ const px=m.a*X+m.c*Y+m.e, py=m.b*X+m.d*Y+m.f; if(px<x0)x0=px; if(px>x1)x1=px; if(py<y0)y0=py; if(py>y1)y1=py; }
    x0=Math.max(0,Math.floor(x0)-PAD); y0=Math.max(0,Math.floor(y0)-PAD); x1=Math.min(W,Math.ceil(x1)+PAD); y1=Math.min(H,Math.ceil(y1)+PAD);
    const bw=x1-x0, bh=y1-y0; if(bw<=0||bh<=0) continue;
    if(FLC.width<bw||FLC.height<bh){ FLC.width=Math.max(FLC.width,bw); FLC.height=Math.max(FLC.height,bh); }
    FLX.imageSmoothingEnabled=false;
    FLX.setTransform(1,0,0,1,0,0); FLX.globalCompositeOperation='source-over'; FLX.globalAlpha=1; FLX.clearRect(0,0,bw,bh);
    FLX.setTransform(m.a,m.b,m.c,m.d,m.e-x0,m.f-y0); FLX.globalAlpha=it.a; FLX.drawImage(it.c,it.dx,it.dy);
    const k=it.k; if(k!=null&&GD.HITFLASH.occlude!==false){ FLX.globalAlpha=1; FLX.globalCompositeOperation='destination-out';
      for(const oc of list){ if(oc.k==null||oc.k<=k||!oc.occlude) continue; const M=oc.M||worldM; FLX.setTransform(M.a,M.b,M.c,M.d,M.e-x0,M.f-y0); oc.occlude(FLX);
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ FLX.translate(dx,dy); oc.occlude(FLX); FLX.translate(-dx,-dy); } } } // 外扩 1 逻辑像素，树冠空隙里不剩碎亮点
    ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha=1; ctx.drawImage(FLC,0,0,bw,bh,x0,y0,bw,bh);
  }
  ctx.restore(); };
