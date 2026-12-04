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
})();
