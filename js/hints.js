// 《故人刀》情境提示（H1–H8）与开场喊话。20261209 新增。
// 规则：
//  · 全部走 UI.tip（非阻塞），所以都读 settings.hints；设置里关掉「新手提示」就一条都不弹。喊话（toast）属于剧情，不受该设置影响。
//  · 一次只显示一条；每条每局只弹一次（记在存档旗标 s.f['hint_Hn']）。
//  · 战斗提示带 until：做了被教的动作才收起；没做最多停 15 秒；文字超过 12 字最短停 3.5 秒（UI.tip 里实现）。
//  · 触屏文字不出现键名，只写按钮名（攻/闪/架/药）。
(function(){
const GD=window.GD, G=GD.G, T=32;
const near=(e,p,r)=>Math.hypot(e.x-p.x,e.y-p.y)<r;
const ev=(k)=>((G._hev||{})[k]||0);
const hpLow=()=>G.hp<G.stats.maxhp*0.35;
const hasHpPotion=(s)=>(s.inv.yao_jinchuang||0)+(s.inv.yao_huanhun||0)+(s.inv.jiu||0)+(s.inv.cao||0)>0;
// 编号连续：H1–H5 战斗与恢复，H6 交谈，H7 出镇，H8 读信。（原方案缺 H6，原可选 H9「交谈」并入为 H6。）
GD.HINTS=[
 {id:'H1',prio:1,kb:'WASD 移动，靠近敌人按 J 挥刀，连按三下出三刀。',touch:'左下摇杆移动，靠近敌人点「攻」挥刀，连点三下出三刀。',
  when:(s)=>!!s.f.open_fight&&!s.f.open_done&&!ev('hit')&&G.enemies.some(e=>!e.dead&&e.group==='g_open'), until:'hit', capMs:36e5}, /* 20261204r：开场审查 §9.3——交出控制权即出，常驻到首次命中 */
 {id:'H2',prio:3,kb:'连按 J 三下，三刀连斩，第三刀最重',touch:'连点三次「攻」，第三刀最重',
  when:(s)=>ev('hit')>=1&&!ev('combo3')&&G.p.combo<2&&G.enemies.some(e=>!e.dead&&e.aggro&&near(e,G.p,200)), until:'combo3'},
 {id:'H3',prio:2,kb:'对方脚下亮红＝要出招，按 K 闪开。',touch:'对方脚下亮红＝要出招，点「闪」闪开。',
  when:(s)=>G.enemies.some(e=>!e.dead&&e.state==='windup'&&near(e,G.p,150)), until:'dodge', capMs:6000, preempt:true}, /* 20261204r：§9.3——首次预警即出（可顶掉 H1），最短 3.5 秒，闪避或 6 秒收 */
 {id:'H4',prio:4,kb:'红色预警将满时按住 L 架势，能弹开对方',touch:'红色预警将满时按住「架」，能弹开对方',
  when:(s)=>!!s.f.hint_H3&&G.enemies.some(e=>!e.dead&&e.state==='windup'&&near(e,G.p,150)), until:'parry', capMs:8000}, /* 20261209 复审 2 M3：弹反窗口窄，最多停 8 秒 */
 {id:'H5',prio:0,kb:'气血低了，按 H 喝疗伤药',touch:'气血低了，点右下「药」喝疗伤药',
  when:(s)=>hpLow()&&hasHpPotion(s), until:'potion', preempt:true}, /* 20261209 复审 2 M3：保命提示，可顶掉正在显示的 H4 */
 {id:'H6',prio:5,kb:'靠近头顶有「！」的人，按 E 交谈',touch:'走近头顶有「！」的人，点屏幕上的「交谈」提示',
  when:(s)=>G.map&&G.map.id==='qingshi'&&(s.q.main||0)===0&&!!s.f.open_done&&G.npcs.some(n=>n.id==='guwan'&&Math.hypot(n.px-G.p.x,n.py-G.p.y)<7*T), until:'script'},
 {id:'H7',prio:6,kb:'镇子东口已经可以出镇。按 B 打开行囊可以换装备、加属性；按 Esc 暂停和存档。',touch:'镇子东口已经可以出镇。点右上「囊」可以换装备、加属性；点「停」暂停和存档。',
  when:(s)=>(s.q.main||0)>=3&&G.map&&G.map.id==='qingshi'&&!G.enemies.some(e=>!e.dead&&e.aggro)},
 {id:'H8',prio:7,kb:'长风的信收进了行囊，可随时重读。按 B 打开行囊。',touch:'长风的信收进了行囊，可随时重读。点右上「囊」。',
  when:(s)=>!!s.inv.xin1&&!G.enemies.some(e=>!e.dead&&e.aggro)},
];
let act=null, cool=0;
GD.hintTick=function(dt){
  const s=G.s; if(!s||!G.p) return;
  // 开场喊话（剧情，不受 settings.hints 影响）：地痞第一次起仇恨时各 toast 一句，错开 0.8 秒
  if(s.f.open_fight&&!s.f.bark_open&&G.mode==='play'&&G.enemies.some(e=>e.group==='g_open'&&!e.dead&&e.aggro)){
    s.f.bark_open=1; GD.UI.toast('站住！进镇的，先留下买路钱！','quest'); setTimeout(()=>{ if(G.s===s) GD.UI.toast('赖三哥有话：这条街，外乡人不许往西走。','quest'); },800); }
  const UI=GD.UI;
  if(act&&G.mode==='play'&&!G.script&&G.settings.hints!==false){ /* 20261204r：H1 常驻期间，首次红色预警让位给 H3；H3 收起后若仍未命中，H1 重新出。20261209 复审 2 M3：推广为——带 preempt 的提示可顶掉正在显示的、优先级更低（prio 数值更大）的提示；H5 顶掉 H4 */
    for(const h of GD.HINTS){ if(!h.preempt||h===act.h||s.f['hint_'+h.id]) continue; if(!(act.h.id==='H1'||h.prio<act.h.prio)) continue; let ok=false; try{ ok=h.when(s); }catch(e){} if(!ok) continue;
      UI.hideTip(true); if(act.h.id==='H1') s.f.hint_H1=false; s.f['hint_'+h.id]=true; const txt=UI.isTouch?h.touch:h.kb; UI.tip(txt,{until:!!h.until,capMs:h.capMs});
      act={h,at:performance.now(),base:h.until?ev(h.until):0,min:txt.length>12?3500:0}; if(window.__t0!==undefined) (window.__HL=window.__HL||[]).push({k:h.id,t:performance.now()-window.__t0}); return; } }
  if(act){ // 正在显示的提示：判断收起
    if(!UI.tipVisible()){ act=null; cool=1.0; }
    else if(G.settings.hints===false){ UI.hideTip(true); act=null; }
    else { const el=performance.now()-act.at; const h=act.h;
      const done=h.until? ev(h.until)>act.base : false;
      if(done&&el>=(act.min||0)){ UI.hideTip(true); act=null; cool=1.2; }
      else if(!h.until&&el>9000){ act=null; } }
    return; }
  if(cool>0){ cool-=dt; return; }
  if(G.mode!=='play'||G.script||G.settings.hints===false||UI.tipVisible()) return;
  const list=GD.HINTS.filter(h=>!s.f['hint_'+h.id]).sort((a,b)=>a.prio-b.prio);
  for(const h of list){ let ok=false; try{ ok=h.when(s); }catch(e){} if(!ok) continue;
    s.f['hint_'+h.id]=true; const txt=UI.isTouch?h.touch:h.kb;
    UI.tip(txt,{until:!!h.until,capMs:h.capMs});
    act={h,at:performance.now(),base:h.until?ev(h.until):0,min:txt.length>12?3500:0};
    if(window.__t0!==undefined) (window.__HL=window.__HL||[]).push({k:h.id,t:performance.now()-window.__t0}); break; }
};
})();
