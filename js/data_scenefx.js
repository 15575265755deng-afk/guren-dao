// 美术二 first-impression：各地图氛围数据（坐标=格）。光 [类型,x,y,半径px,强度,压扁sq,地面gy]；压灯 [x,y,范围格,强度倍率,半径倍率,光晕倍率]
(function(){ const GD=window.GD; const S=GD.SCENEFX=GD.SCENEFX||{};
// ---- 新图登记（变体图走 pr.img；前景/烟走 GD.IMG 键） ----
const V=['house_s_forge','house_s_b','house_l_b','barrel_lying','barrel_water','tree_oak','tree_maple','tree_gold','tree_big','bush_a','bush_dry','fern_a','pine_s','lamp_stand','fg_canopy_r','fg_eave','fg_lantern_string'];
for(const k of V) GD.EXTRA_IMG[(k.startsWith('fg_')?'':'prop_')+k]='assets/props/'+k+'.png';
GD.EXTRA_IMG.fx_smoke='assets/fx/fx_smoke.png';
GD.PROPDEFS.rail_h={fw:2,fh:1,iw:68,ih:38};
GD.PROPDEFS.boss_seat={fw:4,fh:2,iw:134,ih:111}; GD.PROPDEFS.zhai_post={fw:1,fh:1,iw:30,ih:126};
// 变体光点表：熄灯民宅=空；官署只留一层；铁铺加门内炉火
const LS=GD.LIGHTSPOTS;
LS.house_s_b=[];
LS.house_l_b=[[32,202,100],[56,207,60],[70,205,60],[96,202,60],[157,203,60],[184,207,60],[197,207,100]];
LS.house_s_forge=(LS.house_s||[]).concat([[64,166,120]]);
LS.lamp_stand=[[20,18,100]];   // v2：宫灯灯柱（青石镇东口/西街补光），灯心=图内 (20,18)
S.qingshi={ // 20261204r 少爷：出生点 R1 右向 69.8>66 → 客栈灯笼 (39,17) dim 0.85→0.7、gm 0.9→0.8；(42,17) 灯笼 dim 0.5→0.3、gm 0.6→0.5（只影响出生点周围 1 格半）
  dim:[[36.0,17.3,0.6,0.4,1,0.6],[47.2,19.0,0.6,0.5,1,0.6],[22.1,22.8,0.6,0.55,1,0.6],[39.7,17.9,0.4,0.42,1,0.55],   // v3：客栈门口灯笼 (39,17) 轻压，出生点 R1 右向留余量； v2：东口/西街新灯柱（压到主角 R1≥48、敌人 R2≤42）
       [24.7,18.9,0.5,0.45,1,0.5],[44,14.3,2.2,0.6,1,0.6],[42.7,17.9,0.5,0.3,1,0.5],[14.7,28.9,0.5,0.5,1,0.6],[49,24.6,1.6,0.35,1,0.5]],
  lights:[['spill',36.3,19.4,240,0.35,0.5],['spill',36.0,18.0,120,0.2,0.6],['lamp',36.0,15.6,170,0.35,0,17.6],['lamp',33.4,15.2,90,0.55,0,17.2],['lamp',38.6,15.2,90,0.55,0,17.2],
          ['spill',44.0,17.6,90,0.55,0.55],
          ['chill',24.5,11.5,320,0.32,0.7],['chill',36.5,25.0,240,0.28,0.6],['chill',25.0,29.5,320,0.34,0.7],['chill',51.5,29.0,340,0.36,0.7],['chill',49.5,10.5,300,0.3,0.7],['chill',54.5,20.5,260,0.3,0.7]],
  rain:{n:170,wind:-0.2},
  wind:9,
  smoke:[{x:42*32+99,y:17*32,z:190,a:0.7,every:0.26},{x:46*32+27,y:11*32,z:188,a:0.5,every:0.4}],
  walkers:[
    // v2：行人避开出生点 (41,20.5) 和西侧第一战 (33–35,20–22.5)
    {look:'villager',path:[[44.2,21.3],[52.5,21.3]],speed:30,start:0,f:0.35,wait:2.2},
    {look:'xiaolian',path:[[27.4,12.5],[27.4,18.6]],speed:26,start:0,f:0.7,wait:1.8},
    {look:'yabo',path:[[44.6,24.2],[44.6,22.6]],speed:22,start:0,f:0.45,wait:2.6},
  ],
  fg:[
    {img:'fg_lantern_string',x:36.0,y:18.75,z:58,par:0},
    // v2（品质 M1）：1× 原像素，挪到不压可走格的边角；受光层次见 gen_fg.py silhouette2
    {img:'fg_eave',x:55.8,y:31.5,z:-50,par:0.1,ax:0.6,s:1},
    {img:'fg_canopy_r',x:55.8,y:3.0,z:175,par:0.08,ax:0.35,s:1},
  ],
};
S.guandao={
  // 寨门立柱火把（立柱 PNG 顶上的火盆，世界坐标=柱脚格 + 图内火心）
  lights:[['fire',79.45,8.4,90,0.9,0,12],['fire',79.45,14.4,90,0.9,0,18],['fire',93.45,8.4,90,0.9,0,12],['fire',93.45,14.4,90,0.9,0,18],
          ['chill',86.5,13.5,300,0.35,0.6]],
};
})();
