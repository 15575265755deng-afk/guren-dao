// 《故人刀》核心：工具、输入、音效
(function(){
const GD = window.GD = window.GD || {};
GD.W = 960; GD.H = 540; GD.TILE = 32;
GD.ZOOM = 1; // 20261204g：世界镜头 1 倍（整数，像素不糊）；配合斜俯投影 GD.PJ，一屏可见世界约为原来 2 倍（纵深约 3 倍），主角约占屏高 1/7.6
const U = GD.U = {
  clamp:(v,a,b)=>v<a?a:v>b?b:v,
  lerp:(a,b,t)=>a+(b-a)*t,
  dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),
  ang:(a,b)=>Math.atan2(b.y-a.y,b.x-a.x),
  angDiff:(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d;},
  rnd:(a,b)=>a+Math.random()*(b-a),
  pick:a=>a[Math.floor(Math.random()*a.length)],
  seeded(seed){let s=seed>>>0;return function(){s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};},
  fmtTime(sec){sec=Math.floor(sec);const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;return (h?h+'时':'')+m+'分'+s+'秒';},
  esc:s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),
};
GD.dirOf = function(a){ // 0下 1左 2右 3上
  const d=Math.round(a/(Math.PI/2)); // 0 right,1 down,-1 up, ±2 left
  if(d===0) return 2; if(d===1) return 0; if(d===-1) return 3; return 1;
};

// ---------------- 输入 ----------------
const KEYMAP = {
  KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',
  KeyJ:'attack',KeyK:'dodge',Space:'dodge',KeyL:'block',ShiftLeft:'block',
  KeyU:'sk1',Digit1:'sk1',KeyI:'sk2',Digit2:'sk2',KeyO:'sk3',Digit3:'sk3',
  KeyH:'potion',Digit4:'potion',KeyG:'potion2',Digit5:'potion2',
  KeyE:'interact',Enter:'confirm',Escape:'pause',KeyP:'pause',KeyB:'menu',Tab:'menu',KeyQ:'quest',KeyM:'map'
};
const I = GD.input = {down:{},pressed:{},pressAt:{},joy:{x:0,y:0,active:false},mouse:null,lastDevice:'key'};
I.isDown = a=>!!I.down[a];
I.hit = a=>{ if(I.pressed[a]){ I.pressed[a]=false; delete I.pressAt[a]; return true;} return false; };
I.peek = a=>!!I.pressed[a];
I.BUF=120; // 输入缓冲 0.12 秒；命中停顿期间不清空
I.endFrame = ()=>{
  if(GD.G && GD.G.hitstop>0) return;
  const now=performance.now(), next={};
  for(const a in I.pressed){ if(I.pressed[a] && now-(I.pressAt[a]||0)<I.BUF) next[a]=true; else delete I.pressAt[a]; }
  I.pressed=next;
};
I.press = a=>{ if(!I.down[a]){ I.pressed[a]=true; I.pressAt[a]=performance.now(); } I.down[a]=true; };
I.release = a=>{ I.down[a]=false; };
window.addEventListener('keydown',e=>{
  const a=KEYMAP[e.code]; if(!a) return;
  if(e.code==='Tab'||e.code==='Space'||e.code.startsWith('Arrow')) e.preventDefault();
  if(e.repeat) return; I.lastDevice='key'; I.press(a);
  if(a==='confirm') I.press('interact');
});
window.addEventListener('keyup',e=>{const a=KEYMAP[e.code]; if(a){I.release(a); if(a==='confirm') I.release('interact');}});
window.addEventListener('blur',()=>{I.down={};});
I.moveVec = function(){
  let x=0,y=0;
  if(I.down.left)x-=1; if(I.down.right)x+=1; if(I.down.up)y-=1; if(I.down.down)y+=1;
  if(I.joy.active){x=I.joy.x;y=I.joy.y;}
  const l=Math.hypot(x,y); if(l>1){x/=l;y/=l;}
  return {x,y,l:Math.min(1,l)};
};

// ---------------- 音效（临时合成音，可被 assets/audio 下文件替换） ----------------
const A = GD.audio = {ctx:null,vol:0.6,bgmVol:0.5,buffers:{},bgm:null,bgmKey:null};
A._pending=A._pending||{};
A._flushDecode=function(){
  if(!A.ctx||!A._pending) return;
  for(const name of Object.keys(A._pending)){
    const ab=A._pending[name]; delete A._pending[name];
    try{ A.ctx.decodeAudioData(ab.slice(0), buf=>{ A.buffers[name]=buf; }, ()=>{}); }catch(e){}
  }
};
A.init = function(){
  if(!A.ctx){ try{ A.ctx=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} }
  if(!A.ctx) return; A._flushDecode();
  const crit=GD.mapCritical||Promise.resolve(); /* 20261204d：音效与 BGM 等第一张图的必需图下完再下，不抢带宽 */
  if(!A._sfxKick&&A.loadSfx){ A._sfxKick=true; crit.then(()=>A.loadSfx()); }
  const go0=()=>{ if(A.bgmWant&&!(A.bgmCur&&A.bgmCur.key===A.bgmWant)&&A._startBgm) A._startBgm(A.bgmWant); };
  const go=()=>(A.bgmWant==='title'?go0():crit.then(go0)); // 20261204s：标题 BGM 第一次按键/点击就起，不等第一张图的必需图
  if(A.ctx.state!=='running'&&A.ctx.resume){ A.ctx.resume().then(()=>{ A._log&&A._log('unlock',{state:A.ctx.state}); go(); }).catch(()=>{}); } else go();
};
A.loadSfx = async function(){
  // file:// 下 fetch 会被浏览器记 CORS 错误；有 http(s) 才加载，否则仍走合成音
  if(typeof location!=='undefined' && location.protocol==='file:') return;
  const names=['swing','hit','crit','block','parry','dodge','hurt','die',
    'skill','qi','arrow','ui','deny','pickup','level','quest',
    'sfx_shouling_xuli','sfx_shouling_luodi','sfx_shouling_chongfeng','sfx_shouling_jieduan','sfx_shouling_zhaohuan','sfx_shouling_shunyi','sfx_shouling_qibo','sfx_shouling_feibiao',
    'sfx_daoji_b','sfx_huidao_b','sfx_shanshen_b'];
  await Promise.all(names.map(async name=>{
    if(A.buffers[name]) return;
    try{
      const r=await fetch((GD.assetUrl||(u=>u))('assets/audio/'+name+'.ogg'));
      if(!r.ok) return;
      const ab=await r.arrayBuffer();
      A._pending[name]=ab;
    }catch(e){}
  }));
  if(!A.ctx){ try{ A.ctx=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} }
  A._flushDecode();
};
A.tone = function(freq,dur,type,vol,slide){
  if(!A.ctx||A.vol<=0) return; const c=A.ctx, t=c.currentTime;
  const o=c.createOscillator(), g=c.createGain(); o.type=type||'square'; o.frequency.setValueAtTime(freq,t);
  if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(20,slide),t+dur);
  g.gain.setValueAtTime((vol||0.15)*A.vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t+dur);
};
A.noise = function(dur,vol,hp){
  if(!A.ctx||A.vol<=0) return; const c=A.ctx,t=c.currentTime; const n=Math.floor(c.sampleRate*dur);
  const b=c.createBuffer(1,n,c.sampleRate), d=b.getChannelData(0); for(let i=0;i<n;i++) d[i]=(Math.random()*2-1)*(1-i/n);
  const s=c.createBufferSource(); s.buffer=b; const f=c.createBiquadFilter(); f.type='highpass'; f.frequency.value=hp||800;
  const g=c.createGain(); g.gain.value=(vol||0.2)*A.vol; s.connect(f); f.connect(g); g.connect(c.destination); s.start(t);
};
const SFX = {
  swing:()=>A.noise(0.12,0.18,2500), hit:()=>{A.noise(0.08,0.3,600);A.tone(140,0.1,'square',0.12,60);},
  crit:()=>{A.noise(0.1,0.35,500);A.tone(900,0.12,'sawtooth',0.1,300);},
  block:()=>A.tone(700,0.08,'triangle',0.2,500), parry:()=>{A.tone(1400,0.25,'triangle',0.25,1800);A.tone(2100,0.2,'sine',0.12);},
  dodge:()=>A.noise(0.15,0.12,1500), hurt:()=>{A.tone(200,0.18,'sawtooth',0.15,80);},
  skill:()=>{A.tone(300,0.3,'sawtooth',0.12,900);A.noise(0.25,0.15,1200);}, qi:()=>{A.tone(120,0.5,'sine',0.3,60);A.tone(240,0.4,'triangle',0.12,500);},
  pickup:()=>{A.tone(880,0.08,'sine',0.15);setTimeout(()=>A.tone(1320,0.1,'sine',0.15),70);},
  level:()=>{[523,659,784,1046].forEach((f,i)=>setTimeout(()=>A.tone(f,0.25,'triangle',0.18),i*110));},
  ui:()=>A.tone(600,0.05,'sine',0.1), deny:()=>A.tone(160,0.12,'square',0.1),
  die:()=>A.tone(220,0.6,'sawtooth',0.15,50), arrow:()=>A.noise(0.1,0.1,3000), quest:()=>{[392,523,659].forEach((f,i)=>setTimeout(()=>A.tone(f,0.3,'sine',0.16),i*140));}
};
// 变体随机轮换：hit / swing / dodge 各有一个 _b 版本（已加载才参与）
const VAR={hit:['hit','sfx_daoji_b'],swing:['swing','sfx_huidao_b'],dodge:['dodge','sfx_shanshen_b']};
A.log=[]; A._log=function(ev,o){ const r=Object.assign({t:+(performance.now()/1000).toFixed(3),ev},o||{}); A.log.push(r); if(A.log.length>4000) A.log.shift(); };
A.play = function(name){
  let n=name; const v=VAR[name]; if(v){ const ok=v.filter(k=>A.buffers[k]); if(ok.length) n=ok[Math.floor(Math.random()*ok.length)]; }
  const buf=A.buffers[n];
  if(A.logSfx) A._log('sfx',{req:name,key:n,buf:!!buf,vol:A.vol});
  if(buf&&A.ctx){const s=A.ctx.createBufferSource();s.buffer=buf;const g=A.ctx.createGain();g.gain.value=A.vol;s.connect(g);g.connect(A.ctx.destination);s.start();return;}
  if(SFX[name]) try{SFX[name]();}catch(e){}
};
// ---------------- BGM：Web Audio 无缝循环 + 0.8 秒交叉淡入淡出 ----------------
// A.bgmWant = 想放的 key；未解锁（没点过屏幕）时只记住，A.init 后再起播。同一时刻只有一首在“当前”，旧的淡出后 stop，不叠放。
A.FADE=0.8; A.bgmBufs={}; A.bgmLoading={}; A.bgmCur=null; A.bgmWant=null;
A._bgmMaster=function(){ if(!A.ctx) return null; if(!A.bgmGain){ A.bgmGain=A.ctx.createGain(); A.bgmGain.gain.value=A.bgmVol; A.bgmGain.connect(A.ctx.destination); } return A.bgmGain; };
A.setBgmVol=function(v){ A.bgmVol=v; if(A.bgmGain&&A.ctx){ const t=A.ctx.currentTime; A.bgmGain.gain.cancelScheduledValues(t); A.bgmGain.gain.setTargetAtTime(v,t,0.05); } if(A.bgm&&A.bgm.tagName) A.bgm.volume=v; A._log('vol',{bgmVol:v}); };
A._loadBgm=function(key){
  const m=GD.MANIFEST&&GD.MANIFEST.bgm&&GD.MANIFEST.bgm[key]; if(!m||!A.ctx) return Promise.resolve(null);
  if(A.bgmBufs[key]) return Promise.resolve(A.bgmBufs[key]);
  if(A.bgmLoading[key]) return A.bgmLoading[key];
  A.bgmLoading[key]=fetch((GD.assetUrl?GD.assetUrl(m.file):m.file)).then(r=>r.ok?r.arrayBuffer():null).then(ab=>ab?new Promise(res=>A.ctx.decodeAudioData(ab,b=>res(b),()=>res(null))):null)
    .then(b=>{ if(b) A.bgmBufs[key]=b; A._log('bgm-loaded',{key,ok:!!b,dur:b?+b.duration.toFixed(2):0}); return b; }).catch(()=>null);
  return A.bgmLoading[key];
};
A._fadeOut=function(cur){ if(!cur||!A.ctx) return; const t=A.ctx.currentTime; const g=cur.gain.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value,t); g.linearRampToValueAtTime(0,t+A.FADE); try{ cur.src.stop(t+A.FADE+0.05); }catch(e){} A._log('bgm-out',{key:cur.key}); };
A._startBgm=function(key){
  if(!A.ctx||A.ctx.state!=='running') { A._log('bgm-wait',{key,state:A.ctx?A.ctx.state:'none'}); return; }
  const m=GD.MANIFEST.bgm[key]; if(!m) return;
  A._loadBgm(key).then(buf=>{
    if(!buf||A.bgmWant!==key) return; if(A.bgmCur&&A.bgmCur.key===key) return;
    const master=A._bgmMaster(); const t=A.ctx.currentTime;
    if(A.bgmCur){ A._fadeOut(A.bgmCur); }
    const src=A.ctx.createBufferSource(); src.buffer=buf; src.loop=m.loop!==false;
    const g=A.ctx.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(1,t+A.FADE);
    src.connect(g); g.connect(master); src.start(t);
    const cur={key,src,gain:g,t0:t}; A.bgmCur=cur; A.bgmKey=key;
    src.onended=()=>{ if(A.bgmCur===cur&&!src.loop){ A._log('bgm-ended',{key}); } };
    A._log('bgm-in',{key,loop:src.loop,bgmVol:A.bgmVol});
  });
};
A.playBgm = function(key){
  if(!key||A.bgmWant===key) return; A.bgmWant=key; A._log('bgm-want',{key});
  if(!(GD.MANIFEST&&GD.MANIFEST.bgm&&GD.MANIFEST.bgm[key])) return;
  if(A.ctx&&A.ctx.state==='running') A._startBgm(key);
};
A.bgmState=function(){ return {want:A.bgmWant,key:A.bgmCur&&A.bgmCur.key,ctx:A.ctx?A.ctx.state:'none',master:A.bgmGain?+A.bgmGain.gain.value.toFixed(3):null,trackGain:A.bgmCur?+A.bgmCur.gain.gain.value.toFixed(3):null,bgmVol:A.bgmVol}; };
window.addEventListener('pointerdown',()=>A.init(),{once:false});
window.addEventListener('keydown',()=>A.init(),{once:false});
})();
