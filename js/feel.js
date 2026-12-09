// 《故人刀》打击感数据（GD.HS / GD.FEEL / GD.WEAPON_FEEL）
(function(){
const GD=window.GD;
GD.HS = n => n>0 ? Math.min(0.16, Math.max(0.04, (n - 0.5) / 60)) : 0;  // 写帧数，60Hz 冻结 n 帧；夹到 40~160ms（benchmark P1-7）

GD.FEEL = {
  hit: {
    atk1: { hs:[3,3,5,2], shake:[2,0.09], shakeC:[3,0.12] },
    atk2: { hs:[3,3,5,2], shake:[2,0.09], shakeC:[3,0.12] },
    atk3: { hs:[6,6,7,3], shake:[4,0.14], shakeC:[5,0.16] },
    hf1:  { hs:[6,5,7,3], shake:[4,0.14], shakeC:[5,0.16] },
    hf2:  { hs:[3,3,5,2], shake:[2,0.09], shakeC:[3,0.12] },
    pj:   { hs:[5,5,7,3], shake:[3,0.12], shakeC:[5,0.16] },
    zy:   { hs:[6,6,7,3], shake:[5,0.16], shakeC:[6,0.18] }
  },
  hurt: {
    light: { hs:3, shake:[3,0.12], kb:80,  stun:0,    iframe:0    },
    mid:   { hs:4, shake:[5,0.18], kb:220, stun:0.18, iframe:0.25 },
    heavy: { hs:6, shake:[7,0.22], kb:300, stun:0.26, iframe:0.35 },
    block: { hs:2, shake:[2,0.08], kb:90 }
  },
  parry: { hs:5.5, shake:[3,0.12] },
  kbRes: { dipi:1, lang:1, zeidao:0.85, zeigong:1.1, zeidun:0.5, shuigui:1, heiyi:0.8,
           kuilei:0.25, daoba:0.45, leijiu:0.35, liu:0.55, qin:0.40 }
};

GD.WEAPON_FEEL = {
  dao_old:    { hsL: 0, hsH: 0, kb:0.90, shake:0.90 },
  dao_jing:   { hsL: 0, hsH: 0, kb:1.00, shake:1.00 },
  dao_guitou: { hsL: 0, hsH: 1, kb:1.15, shake:1.15 },
  dao_liuye:  { hsL:-1, hsH:-1, kb:0.85, shake:0.80 },
  dao_guren:  { hsL: 0, hsH: 1, kb:1.10, shake:1.10 }
};

for (const k in GD.ENEMIES) { const E = GD.ENEMIES[k];
  if(GD.FEEL.kbRes[k]!=null) E.kbRes=GD.FEEL.kbRes[k];
  for (const a of (E.attacks||[])) { if (a.shape === 'summon') continue;
    const raw = E.atk * a.mult; a.tier = raw <= 12 ? 'light' : raw <= 20 ? 'mid' : 'heavy';
    if (E.boss && (a.shape === 'circle' || a.shape === 'jump')) a.tier = 'heavy'; } }
// ===== 20261209 战斗策划 hitfeel-plan-n：打击感加一档（FEEL2，全部毫秒/像素；on:false 即回到旧 GD.FEEL）=====
GD.FEEL2 = { on:true, shakeDesign:5.5, shakeMax:8, shakeFlip:0.7, flashRad:0.55, // 屏震：设计上限 5.5px，乘「镜头摇晃」设置(0~1.3)后再硬封顶 8px；每帧沿刀向换向，反向幅度 0.7
  // a=攻击方（全局）顿帧ms  d=受击方顿帧ms（含 a，多出的部分只冻住受击者并抖动）  kb=击退px（kbRes=1、武器1.0）  kbT=击退走完90%的ms
  // sh=[屏震幅度px, 时长ms]（沿刀向）  fa=闪白强度（加性 alpha）  fd=闪白淡出ms（顿帧期间保持满强度）  fl=受击硬直ms（只停走位，不打断出招）
  hit:{
    atk1:{a:50,d:75, kb:18,kbT:120,sh:[2.5,100],fa:0.55,fd:50,fl:150},
    atk2:{a:55,d:80, kb:22,kbT:120,sh:[3.0,110],fa:0.55,fd:50,fl:180},
    atk3:{a:100,d:130,kb:46,kbT:180,sh:[4.5,160],fa:0.65,fd:60,fl:300},
    hf1: {a:80,d:105,kb:36,kbT:160,sh:[4.0,150],fa:0.60,fd:60,fl:250},
    hf2: {a:50,d:70, kb:16,kbT:120,sh:[2.5,100],fa:0.50,fd:50,fl:150},
    pj:  {a:70,d:100,kb:30,kbT:150,sh:[3.5,130],fa:0.60,fd:60,fl:250},
    zy:  {a:90,d:120,kb:40,kbT:180,sh:[5.0,170],fa:0.65,fd:60,fl:300} },
  crit:{a:25,d:25,sh:1.0,fa:0.70,fc:'255,231,168'},
  kill:{a:110,d:140,kb:64,kbT:220,sh:[5.0,180],fa:0.65,fd:80},
  clear:{slowK:0.4,slowMs:160},
  boss:{k:0.8,aMin:45,dMin:65,sh:1.0,fa:0.35},
  bossPhase:{a:150,sh:[5.0,350],slowK:0.5,slowMs:300},
  bossKill:{a:180,sh:[5.5,400],slowK:0.3,slowMs:500},
  multi:{addMs:8,capMs:16,addSh:0.5},
  hurt:{ light:{a:50, kb:14,kbT:150,sh:[2.5,120],fa:0.45,fd:70, stun:0,   iframe:0},
         mid:  {a:70, kb:36,kbT:200,sh:[3.5,180],fa:0.50,fd:90, stun:0.20,iframe:0.30},
         heavy:{a:100,kb:52,kbT:240,sh:[5.0,220],fa:0.55,fd:110,stun:0.28,iframe:0.40},
         block:{a:40, kb:12,kbT:120,sh:[1.5,80], fa:0.30,fd:50, stun:0,   iframe:0, fc:'221,232,240'} },
  parry:{a:120,sh:[3.0,120],slowK:0.5,slowMs:200},
  hitCol:'255,241,220', hurtCol:'232,80,58',
  tl:{swing:[0.10,0.10,0.12], slash:0.033, die:140}
};
GD.kbV=(D,ms)=>{ const lam=2.303/(ms/1000), r=Math.exp(-lam/60); return {v:D*(1-r)*60, lam}; };
})();
