// 《故人刀》五张地图。坐标单位为格（32 像素）。
(function(){
const GD = window.GD;
const st = s=>s.q.main||0; // 主线阶段
GD.MAPS = {};

// ======================= 青石镇 =======================
GD.MAPS.qingshi = {
  name:'青石镇', w:56, h:40, base:0, seed:7, bgm:'qingshi', tint:null,
  build(B){
    B.border(12,1); B.fill(1,1,54,1,4);
    B.path([[1,20],[55,20]],3,2); B.path([[27,5],[27,31]],3,2);
    B.fill(22,7,10,6,2); // 北边井台小广场
    B.fill(0,32,56,3,3); B.fill(0,31,56,1,8); B.fill(0,35,56,1,8); B.fill(26,31,3,5,5); // 河、桥
    B.fill(1,36,54,3,0); B.path([[27,36],[27,38]],1,1);
    B.house('house_m',8,13,'顾家'); B.house('house_s',16,14,'药铺'); B.prop('hall',31,11,{label:'客栈',labelDy:120}); B.prop('house_s',42,14,{label:'铁铺',img:'house_s_forge'}); // 20261209 美术二：客栈换重檐大屋当主题建筑；铁铺换带烟囱+炉火版
    B.house('house_m',8,26,'学堂'); B.prop('house_l',32,26,{label:'镇公所',img:'house_l_b'}); B.prop('house_s',16,26,{img:'house_s_b'}); B.prop('house_s',46,8,{img:'house_s_b'}); // 20261209 美术二：官署青瓦、民宅旧瓦熄灯，屋顶不再一色
    B.prop('rack',46,17); B.prop('well',27,9); B.prop('tree',21,8); B.prop('willow',5,30); B.prop('willow',20,30); B.prop('willow',40,30);
    B.prop('stall',14,22,{color:'#b8453a'}); // 原 13,22 橙瓦棚顶压学堂右墙，右移 1 格 B.prop('stall',20,22,{color:'#3a6a8a'});
    B.prop('paifang_l',49,18,{solid:false}); B.prop('lantern',24,18); // 20261209 美术二：十字口四盏灯撤三盏（灯笼点阵 → 一个主光）
    B.fill(43,24,11,7,1); // 后巷
    B.prop('lankuang_crate',44,25,{ang:-0.08}); B.prop('jiutan_pile',47,26,{ang:0.11}); B.prop('caoxi_torn',43,26,{solid:false,ang:-0.18}); B.prop('biandan_broken',46,28,{solid:false,ang:0.22});
    B.prop('barrel',52,25); B.prop('barrel',52,26,{img:'barrel_water'}); B.prop('haystack',44,29); B.prop('lankuang_crate',51,29,{ang:0.09});
    // 街角杂物（贴着墙和院子，不占主路和 NPC 站位）
    B.prop('lantern',8,17); B.prop('lantern',14,17); B.prop('lantern',32,17); B.prop('lantern',39,17); B.prop('lantern',42,17);
    B.prop('lantern',7,23); B.prop('lantern',46.6,18.2,{img:'lamp_stand'}); B.prop('lantern',21.5,22,{img:'lamp_stand'}); // 20261209 美术二 v2：东口/西街补实灯（v3 撤掉出生点那盏；下一行 (14,28) 原样保留）
    B.prop('lantern',14,28);
    B.prop('sign',15,17,{solid:false}); B.prop('sign',41,17,{solid:false}); B.prop('sign',9,23,{solid:false}); B.prop('sign',33,23,{solid:false});
    B.prop('lankuang_crate',6,17,{ang:0.07}); B.prop('barrel',20,17); B.prop('lankuang_crate',30,17,{ang:-0.06}); B.prop('barrel',40,17,{img:'barrel_water'}); B.prop('haystack',5,23);
    B.prop('jiutan_pile',17,23,{ang:0.08}); B.prop('lankuang_crate',6,27,{ang:-0.1}); B.prop('caoxi_torn',13,28,{solid:false,ang:0.14}); B.prop('barrel',31,28); B.prop('lankuang_crate',40,28,{ang:0.05});
    B.prop('clothes',2,22,{solid:false}); B.prop('clothes',50,11,{solid:false}); B.prop('clothes',22,17,{solid:false}); // 原 47,11 木架布帘压在 (46,8) 门口，挪到东墙边
    // 武侠摆设：酒旗/镖旗、竹棚、兵器架、石狮（避开官道 y=19–21、竖街 x=26–28、NPC）
    B.prop('banner',13,17,{text:'酒',solid:false}); B.prop('jiuqi_pole',16,23,{solid:false,ang:0.08});
    B.prop('banner',31,23,{text:'镖局',solid:false}); B.prop('banner',43,23,{text:'镖局',solid:false});
    B.prop('awning',9.5,17,{solid:false});  B.prop('awning',48,24,{solid:false}); // 客栈门楣：门中心世界 x=36(1152px)，awning 宽96/占地3格→x=34.5 对中；bulian_tea 同位
    B.prop('bulian_tea',16,17,{solid:false,ang:-0.03});  B.prop('bulian_tea',13,30,{solid:false,ang:-0.05}); // 原 9,30 挡住学堂门和台阶，挪到右墙边
    B.prop('jiutan_pile',10,22,{ang:0.12}); B.prop('caoxi_torn',16,22,{solid:false,ang:-0.2}); B.prop('biandan_broken',23,22,{solid:false,ang:0.16});
    B.prop('biandan_broken',8,18,{solid:false,ang:0.24}); B.prop('caoxi_torn',5,18,{solid:false,ang:-0.16});
    B.prop('rack',11,23); B.prop('lion',48,17); B.prop('lion',55,17,{flip:true}); B.prop('lion',38,23,{flip:true});
    B.prop('grave',27,37); B.prop('pine',24,37); B.prop('pine',30,37);
    // 地面贴花：车辙和积水（不算碰撞，画在地面层）
    B.decal('rut_h',6,20.05,{a:0.95}); B.decal('rut_h',17.4,19.7,{a:0.85,ang:0.03}); B.decal('rut_h',31.8,20.2,{a:0.9,ang:-0.02}); B.decal('rut_h',41.5,19.85,{a:0.8});
    B.decal('rut_v',26.55,9.2,{a:0.9}); B.decal('rut_v',27.15,23.3,{a:0.85,ang:0.02});
    B.decal('puddle',15.2,20.55,{a:0.7}); B.decal('puddle',24.1,21.15,{a:0.55}); B.decal('puddle',33.4,19.35,{a:0.62,ang:0.2});
    // 东口右侧空边摆件（在 B.trees 之前）
    B.prop('pine',54,26); B.prop('tree',54,28); B.prop('willow',54,30); B.prop('rock',54,22); B.prop('rock',53,24); B.prop('rock_big',51,30); B.prop('rock',53,28.5); B.prop('haystack',50,22); B.prop('lankuang_crate',52,22,{ang:0.06}); B.prop('cart',45,22); B.prop('barrel',47,22); B.prop('barrel',48,22,{img:'barrel_lying'});
    for(const x of [21,23,41,43,45,47,49]) B.prop('rail_h',x,30,{solid:false}); // 20261209 美术二：河岸木栏（前景）
    B.trees(2,2,52,4,26,['tree','tree','pine']); B.trees(2,26,5,5,4,['tree']); B.trees(2,36,22,3,8,['pine','tree']); B.trees(31,36,23,3,8,['pine','tree']);
    B.trees(51,2,4,8,4,['tree']); B.trees(51,12,3,5,2,['tree']); B.fill(3,8,4,4,11); B.fill(48,26,0,0,11); // 原 trees(48,2,6,15) 会种到 (46,8) 门前
  },
  start:{x:52.5,y:20.5},
  exits:[{x:55,y:19,w:1,h:3,to:'guandao',tx:2.5,ty:15.5,cond:s=>st(s)>=3,msg:s=>st(s)<1?'顾家还没去。先进镇看看再说。':st(s)===1?'先去后巷找赖三。':st(s)===2?'先去学堂见秦先生。':'现在还不能过去。'}],
  npcs:[
    {id:'guwan',look:'guwan',x:11.5,y:18.2,dir:0,cond:s=>st(s)<13||st(s)>=99,talk:[[s=>st(s)===0,'guwan_meet'],[s=>st(s)>=1&&st(s)<3,'guwan_wait'],[()=>true,'guwan_later']]},
    {id:'sunpo',look:'sunpo',x:18.5,y:18.2,dir:0,talk:[[s=>!s.q.s_cao&&!s.qd.s_cao,'sunpo_cao'],[s=>s.q.s_cao&&!s.qd.s_cao,'sunpo_cao_check'],[()=>true,'sunpo_shop']]},
    {id:'qian',look:'qian',x:34.8,y:18.4,dir:0,talk:[[s=>!s.q.s_jiu&&!s.qd.s_jiu,'qian_jiu'],[()=>true,'qian_shop']]},
    {id:'laohan',look:'laohan',x:44.5,y:18.2,dir:0,talk:[[s=>!s.q.s_kuang&&!s.qd.s_kuang&&st(s)>=6,'laohan_kuang'],[s=>s.q.s_kuang&&!s.qd.s_kuang,'laohan_kuang_check'],[()=>true,'laohan_shop']]},
    {id:'qin',look:'qin',x:11.5,y:21.15,dir:0,cond:s=>st(s)<13,talk:[[s=>st(s)===2,'qin_meet'],[()=>true,'qin_later']]},
    {id:'laisan',look:'laisan',x:49.5,y:27.5,dir:1,cond:s=>!s.f.laisan_gone&&!(s.f.laisan_fight&&!s.cleared.g_laisan),talk:[[s=>st(s)<1,'laisan_early'],[s=>st(s)===1&&!s.cleared.g_laisan,'laisan_meet'],[()=>true,'laisan_after']]},
    {id:'douzi',look:'douzi',x:23.5,y:10.5,dir:0,talk:[[s=>st(s)>=13&&!s.f.douzi_told,'douzi_kidnap'],[s=>!s.q.s_feng&&!s.qd.s_feng,'douzi_kite'],[s=>s.q.s_feng&&!s.qd.s_feng,'douzi_kite_wait'],[()=>true,'douzi_after']]},
    {id:'yamen',look:'yamen',x:40.8,y:31.2,dir:0,talk:[[s=>st(s)>=99,'yamen_end'],[()=>true,'yamen_talk']]},
    {id:'v1',look:'villager',x:22.5,y:20.5,dir:2,name:'镇民',talk:[[()=>true,'villager1']]},
    {id:'v2',look:'villager',x:30.5,y:28.5,dir:1,name:'镇民',talk:[[()=>true,'villager2']]},
  ],
  spawns:[
    {g:'g_open',story:true,aggro:300,shareR:200,leash:420,atkMul:0.5,openFirst:true,cond:s=>s.f.open_fight,list:[['dipi',34.0,21.8,0.2],['dipi',33.0,21.4,0.4]]}, // 20261209：开场拦路战（新游戏才刷；第 4 列=单只血量倍率）
    {g:'g_laisan',story:true,leash:230,zone:[42.5,23.2,54,31],cond:s=>s.f.laisan_fight,list:[['dipi',44.5,26.2],['dipi',48.2,30.4],['dipi',51.2,27.3]]},
  ],
  chests:[{id:'c_qs1',x:51.5,y:25.6,items:[['yao_jinchuang',2]],gold:15},{id:'c_qs2',x:3.5,y:37.5,items:[['yao_huiqi',2]]}],
  nodes:[['cao',4,9],['cao',6,10],['cao',42,28],['cao',12,37],['cao',50,10]],
  acts:[
    {id:'kite',x:21.5,y:9.6,label:'看看树上',cond:s=>s.q.s_feng&&!s.qd.s_feng&&!s.inv.fengzheng,script:'kite_tree'},
    {id:'grave',x:27.5,y:36.4,label:'长风的坟',script:'grave'},
    {id:'qs_door_gu',x:11.5,y:17.3,label:'顾家门',cond:s=>st(s)>=13&&!s.f.door_seen,script:'gu_door'},
  ],
  triggers:[
    {id:'t_back',x:48,y:17,w:6,h:7,once:true,cond:s=>st(s)===13,script:'back_town'},
  ],
};

// ======================= 官道 =======================
GD.MAPS.guandao = {
  name:'官道', w:96, h:32, base:0, seed:21, bgm:'guandao',
  build(B){
    B.border(7,1);
    B.fill(74,1,3,30,3); B.fill(73,1,1,30,8); B.fill(77,1,1,30,8);
    B.path([[0,15],[20,15],[30,10],[45,10],[55,18],[70,18],[80,14],[95,14]],3,1);
    B.path([[66,18],[66,0]],3,1); B.fill(74,13,3,3,5); B.fill(74,16,3,1,5); B.fill(74,17,3,3,5);
    B.fill(8,2,15,8,4); B.fill(33,3,12,6,1);
    B.house('house_m',35,5,'驿站'); B.prop('cart',41,7); B.prop('lankuang_crate',33,7,{ang:0.08}); B.prop('haystack',33,4); B.prop('jiuqi_pole',32,6,{solid:false,ang:-0.06}); B.prop('caoxi_torn',32,7,{solid:false,ang:0.15});
    B.prop('tent',9,21); B.prop('rack',13,22); B.prop('sign',22,13);
    // 20261209 美术二：刀疤刘营地改成「舞台」——木栅围场（tile 9，西门接桥、东门通渡口），北边聚义台（虎皮交椅+插地大刀）当主题物，两盆火夹台，场心留空打架
    B.fill(79,3,15,1,9); B.fill(79,23,15,1,9); B.fill(79,3,1,9,9); B.fill(79,17,1,7,9); B.fill(93,3,1,9,9); B.fill(93,17,1,7,9);
    B.prop('zhai_post',79,11,{solid:false}); B.prop('zhai_post',79,17,{solid:false}); B.prop('zhai_post',93,11,{solid:false}); B.prop('zhai_post',93,17,{solid:false});
    B.prop('boss_seat',85,7); B.prop('brazier',84,9); B.prop('brazier',89,9);
    B.prop('tent',80,4); B.prop('tent',81,19); B.prop('rack',91,8); B.prop('lankuang_crate',89,21,{ang:-0.1}); B.prop('biandan_broken',87,21,{solid:false,ang:0.2}); B.prop('tower',91,4);
    B.prop('tent',49,13); B.prop('brazier',52,13); B.prop('cart',60,21); B.prop('sign',68,16);
    B.prop('rock_big',26,20); B.prop('rock_big',57,7); B.prop('rock',45,24); B.prop('deadtree',60,4);
    B.trees(1,1,94,30,170,['tree','pine','tree','pine','bamboo']);
    B.prop('tudimiao',18,12); B.prop('lichengbei',9,13); B.prop('lichengbei',52,14);
    B.prop('luwei',72,6,{solid:false}); B.prop('luwei',76,24,{solid:false}); B.prop('luwei',71,22,{solid:false});
    B.prop('gouhuo',86,17); B.prop('juma',81,10); B.prop('juma',81,18);
    B.prop('zhaiqi',84,7); B.prop('zhaiqi',89,7); B.prop('zhaiqi',77,11,{solid:false}); B.prop('zhaiqi',77,17,{solid:false});
  },
  exits:[
    {x:0,y:14,w:1,h:3,to:'qingshi',tx:53.5,ty:20.5},
    {x:65,y:0,w:3,h:1,to:'shanzhai',tx:30.5,ty:47.5,cond:s=>st(s)>=6,msg:'山路上设了暗哨，没有由头，这时上山就是送死。'},
    {x:95,y:13,w:1,h:3,to:'dukou',tx:2.5,ty:27.5,cond:s=>st(s)>=10,msg:'往东是去渡口的路。线索还没指到那边。'},
  ],
  npcs:[
    {id:'laozhou',look:'laozhou',x:42.2,y:11.5,dir:0,talk:[[s=>st(s)===3,'zhou_meet'],[s=>s.inv.jiuhu&&s.q.s_jiu&&!s.qd.s_jiu,'zhou_jiu'],[()=>true,'zhou_later']]},
    {id:'amu',look:'amu',x:12.5,y:24.5,dir:3,talk:[[s=>!s.q.s_lang&&!s.qd.s_lang,'amu_lang'],[s=>s.q.s_lang&&!s.qd.s_lang,'amu_check'],[()=>true,'amu_after']]},
  ],
  spawns:[
    {g:'g_wolf1',aggro:80,leash:150,hpMul:0.65,atkMul:0.55,zone:[7,0,24,6.5],list:[['lang',11,1.4],['lang',14.5,1.6],['lang',17.5,1.3]]},
    {g:'g_wolf2',aggro:80,leash:150,hpMul:0.65,atkMul:0.55,zone:[7,0,24,6.5],list:[['lang',8.5,1.5],['lang',20.5,1.4],['lang',15,1.2]]},
    // 各拨之间留出脱战缓冲：哨探仇恨 190、拴绳 340（离出生点），狼群三仇恨 170、贴南墙。第一拨与狼群之间留出 y≈21–24 的南绕通道。一拨一拨打，不会顺路串到下一拨或追回驿站。
    {g:'g_wolf3',aggro:90,leash:160,hpMul:0.65,atkMul:0.55,zone:[26,26,40,34],list:[['lang',29,29.4],['lang',33,29.2]]},
    {g:'g_scout1',story:true,aggro:160,leash:280,hpMul:0.55,atkMul:0.5,cond:s=>st(s)>=4,list:[['zeidao',23,12.4],['zeidao',26.2,13.0],['dipi',21.0,14.8]]},
    {g:'g_scout2',story:true,aggro:96,shareR:64,leash:300,hpMul:0.8,atkMul:0.7,cond:s=>st(s)>=4,list:[['zeidao',55.5,18.5],['zeigong',59.5,6.5],['zeidao',54,18.8]]}, // 20261204k：scout-aggro-plan-j2；20261204j：scout-aggro-plan-j；20261204g：整拨再往东挪，驿站南院走动不会顺手拉到
    {g:'g_scout3',story:true,aggro:100,shareR:110,leash:340,hpMul:0.7,atkMul:0.6,cond:s=>st(s)>=4,list:[['zeidun',70,18],['zeigong',72,15.5],['zeidao',70,21]]},
    {g:'g_daoba',story:true,boss:true,shareR:400,bossLeashX:80,bossBox:[80,3,93,23],cond:s=>st(s)>=5,list:[['daoba',86,14],['zeidao',81.6,12.4],['zeigong',90.6,16.4]]},
    // 驿站刀客（非剧情）：两人拉开，开战不再叠成一人；读档落点附近不刷（见 G.refreshSpawns）
    {g:'g_road1',aggro:95,leash:260,hpMul:0.8,atkMul:0.8,list:[['dipi',39.0,16.6]]},
    {g:'g_road1b',aggro:95,leash:260,hpMul:0.8,atkMul:0.8,list:[['dipi',48.5,16.4]]},
  ],
  chests:[{id:'c_gd_xin2',x:44.5,y:3.5,items:[['xin2',1]]},{id:'c_gd1',x:91.5,y:20.5,items:[['yao_huanhun',1],['yao_jinchuang',2]],gold:40},{id:'c_gd2',x:3.5,y:28.5,items:[['yao_huiqi',2]],gold:20},{id:'c_gd0',x:4.5,y:12.5,items:[['yao_jinchuang',3]],gold:20},{id:'c_gd3',x:57.5,y:20.5,items:[['yao_jinchuang',3]],gold:15}],
  nodes:[['cao',6,12],['cao',23,18],['cao',34,13],['cao',47,21],['cao',58,23],['cao',16,26],['cao',71,11]],
  acts:[
    {id:'gd_miao',x:18.9,y:13.6,label:s=>st(s)>=5?'土地庙（香火已凉，歇脚已无效）':'歇脚：土地庙',script:'gd_miao'},
    {id:'gd_bei1',x:9.5,y:14.2,label:'查看：石碑',script:'gd_bei1'},
    {id:'gd_bei2',x:52.5,y:15.2,label:'查看：石碑',script:'gd_bei2'},
  ],
  triggers:[{id:'t_gd_enter',x:1,y:13,w:3,h:5,once:true,script:'enter_guandao'},{id:'t_daoba',x:83,y:0,w:13,h:32,once:true,cond:s=>st(s)===5,script:'daoba_pre'}],
};

// ======================= 山寨 =======================
GD.MAPS.shanzhai = {
  name:'黑风寨', w:60, h:50, base:14, seed:33, bgm:'shanzhai',
  build(B){
    B.fill(0,0,60,50,7); B.fill(4,2,52,47,14); B.path([[30,49],[30,41]],3,1);
    B.rect(10,8,40,33,9); B.fill(29,40,3,1,1); // 外寨墙
    B.fill(11,9,38,31,1); B.fill(18,26,24,12,15);
    B.rect(18,9,24,17,9); B.fill(19,10,22,15,15); B.fill(29,25,3,1,15); // 内寨院子：不用镇上青石板(2)，改碎石地(15)
    B.house('hall',25,10,'聚义厅'); B.prop('brazier',22,17); B.prop('brazier',37,17); B.prop('brazier',22,23); B.prop('brazier',37,23);
    B.gate('g_outer',29,40,s=>s.f.zhai_gate); B.gate('g_inner',29,25,s=>st(s)>=9);
    B.prop('tent',12,28); B.prop('tent',12,33); B.prop('rack',16,37); B.prop('tower',11,10); B.prop('tower',47,10);
    B.house('house_m',42,28,'仓房'); B.prop('lankuang_crate',41,33,{ang:-0.08}); B.prop('jiutan_pile',47,34,{ang:0.1}); B.prop('caoxi_torn',40,34,{solid:false,ang:0.18}); B.prop('barrel',48,33);
    B.prop('cage',43,35); B.prop('cage',46,35); B.prop('cage',44,38,{}); 
    B.prop('rock_big',12,14); B.prop('rock_big',14,19); B.prop('rock',16,13); B.fill(11,9,6,12,15);
    B.trees(4,41,24,7,14,['pine','deadtree']); B.trees(33,41,22,7,14,['pine','deadtree']); B.trees(4,2,6,38,10,['pine']); B.trees(51,2,5,38,10,['pine']);
    B.trees(10,2,40,5,14,['pine','deadtree']);
    B.prop('zhaiqi',27,41); B.prop('zhaiqi',33,41);
    B.prop('juma',23,43); B.prop('juma',34,43); B.prop('gouhuo',26,35);
  },
  exits:[{x:29,y:49,w:3,h:1,to:'guandao',tx:66.5,ty:2.5}],
  npcs:[
    {id:'zhaiguard',look:'zeidao',x:31.8,y:42.3,dir:0,name:'守门山贼',cond:s=>!s.f.zhai_gate&&!s.f.gate_fight,talk:[[()=>true,'zhai_gate']]},
    {id:'cap1',look:'captive',x:44.5,y:36.3,dir:0,name:'被掳的乡民',cond:s=>!s.f.cap1,talk:[[()=>true,'cap1']]},
    {id:'cap2',look:'captive',x:47.5,y:36.3,dir:0,name:'被掳的乡民',cond:s=>!s.f.cap2,talk:[[()=>true,'cap2']]},
    {id:'cap3',look:'captive',x:45.5,y:39.3,dir:0,name:'被掳的乡民',cond:s=>!s.f.cap3,talk:[[()=>true,'cap3']]},
  ],
  spawns:[
    {g:'g_gate',story:true,cond:s=>s.f.gate_fight,list:[['zeidao',28,43],['zeidao',33,43],['zeigong',30,45]]},
    {g:'g_court',story:true,cond:s=>s.f.zhai_gate,list:[['zeidao',24,30],['zeidao',36,30],['zeigong',22,34],['zeigong',38,34],['zeidun',30,28]]},
    {g:'g_tents',list:[['zeidao',15,31],['zeidao',16,35],['dipi',14,26]]},
    {g:'g_mine',list:[['zeidun',14,17],['zeidao',13,12],['zeigong',16,10]]},
    {g:'g_store',story:true,cond:s=>s.f.zhai_gate,list:[['zeidao',44,32],['zeigong',47,32],['zeidun',40,31]]},
    {g:'g_leijiu',story:true,boss:true,cond:s=>st(s)>=9,list:[['leijiu',30,19.6]]},
  ],
  chests:[{id:'c_zhai_ledger',x:45.5,y:32.4,items:[['zhangben',1]],cond:s=>st(s)>=8},{id:'c_zhai_xin3',x:40.5,y:11.5,items:[['xin3',1]],gold:50},{id:'c_zhai1',x:12.5,y:38.5,items:[['yao_huanhun',1],['yao_huiqi',2]]}],
  nodes:[['kuang',12,12],['kuang',15,11],['kuang',13,16],['kuang',16,18],['kuang',11,19],['cao',8,44],['cao',50,45]],
  acts:[],
  triggers:[{id:'t_zhai_enter',x:28,y:45,w:5,h:4,once:true,script:'enter_zhai'},{id:'t_leijiu',x:19,y:16,w:22,h:9,once:true,cond:s=>st(s)===9,script:'leijiu_pre'}],
};

// ======================= 渡口 =======================
GD.MAPS.dukou = {
  name:'渡口', w:72, h:40, base:0, seed:45, bgm:'dukou',
  build(B){
    B.border(7,1); B.fill(0,0,72,14,3); B.fill(0,14,72,3,8); B.fill(0,13,72,1,13);
    B.fill(10,6,3,8,5); B.fill(30,5,4,9,5); B.fill(56,4,6,10,5); B.fill(50,4,12,3,5);
    B.path([[0,27],[20,27],[30,23],[45,23],[60,22],[71,22]],3,1); B.path([[11,27],[11,16]],2,1); B.path([[31,23],[31,16]],2,1); B.path([[58,22],[58,16]],2,1);
    B.house('house_m',18,18,'船帮货仓'); B.house('house_m',38,17,'船帮货仓'); B.house('house_s',4,22,'哑伯'); B.house('house_m',52,26,'船帮堂口');
    B.wall(46,17,46,37,9); B.fill(46,21,1,3,1); B.gate('g_chuan',46,21,s=>st(s)>=11,true);
    B.prop('boat',6,12); B.prop('boat',35,10); B.prop('boat',62,9); B.prop('stall',33,29,{color:'#7d4e6b'});
    B.prop('lankuang_crate',25,21,{ang:0.07}); B.prop('barrel',43,21); B.prop('lantern',28,22); B.prop('lantern',49,21); B.prop('lantern',57,15); B.prop('lantern',60,15);
    B.prop('rack',14,31); B.prop('haystack',8,31); B.prop('willow',22,33); B.prop('willow',36,35); B.prop('lankuang_crate',62,29,{ang:-0.09}); B.prop('barrel',63,29);
    B.prop('jiuqi_pole',36,30,{solid:false,ang:-0.08}); B.prop('caoxi_torn',39,31,{solid:false,ang:0.17}); B.prop('biandan_broken',23,21,{solid:false,ang:-0.2});
    B.trees(1,30,44,9,30,['willow','tree','bamboo']); B.trees(47,30,24,9,12,['willow','tree']);
    B.prop('luwei',3,15,{solid:false}); B.prop('luwei',15,15,{solid:false}); B.prop('luwei',26,16,{solid:false});
    B.prop('luwei',45,15,{solid:false}); B.prop('luwei',67,15,{solid:false}); B.prop('lichengbei',3,24);
  },
  exits:[{x:0,y:26,w:1,h:3,to:'guandao',tx:93.5,ty:14.5}],
  npcs:[
    {id:'yabo',look:'yabo',x:6.5,y:25.6,dir:0,talk:[[s=>st(s)===10,'yabo_meet'],[s=>st(s)===14,'yabo_boat'],[s=>s.q.s_jiu2&&!s.qd.s_jiu2,'yabo_jiu'],[()=>true,'yabo_later']]},
    {id:'xiaolian',look:'xiaolian',x:15.5,y:29.5,dir:0,talk:[[s=>!s.q.s_lian&&!s.qd.s_lian,'lian_ask'],[s=>s.q.s_lian&&!s.qd.s_lian,'lian_check'],[()=>true,'lian_after']]},
    {id:'huolang',look:'huolang',x:34.5,y:31.2,dir:0,talk:[[()=>true,'huolang_shop']]},
    {id:'chuanguard',look:'shuigui',x:44.8,y:22.5,dir:2,name:'船帮把门的',cond:s=>st(s)<11,talk:[[()=>true,'chuan_guard']]},
  ],
  spawns:[
    {g:'g_dock_mid',list:[['shuigui',31,9],['shuigui',32,12]]},
    {g:'g_lian',story:true,list:[['shuigui',22,24],['shuigui',24,25],['dipi',21,25]]},
    {g:'g_chuan1',story:true,cond:s=>st(s)>=11,list:[['shuigui',50,20],['shuigui',52,23],['zeigong',55,19],['zeidao',49,24]]},
    {g:'g_chuan2',story:true,cond:s=>st(s)>=11,list:[['shuigui',58,30],['shuigui',62,33],['zeidun',56,33],['zeigong',64,28]]},
    {g:'g_liu',story:true,boss:true,cond:s=>st(s)>=12,list:[['liu',58,9.6]]},
  ],
  chests:[{id:'c_dk_xin4',x:31.5,y:5.6,items:[['xin4',1]],gold:30},{id:'c_dk1',x:68.5,y:36.5,items:[['yao_huanhun',2]],gold:60},{id:'c_dk2',x:2.5,y:37.5,items:[['yao_huiqi',2],['yao_jinchuang',2]]}],
  nodes:[['cao',3,32],['cao',27,36],['cao',44,33],['cao',66,34]],
  acts:[{id:'ferry',x:11.5,y:7.5,label:'哑伯的船',cond:s=>st(s)>=15,script:'ferry_go'}],
  triggers:[{id:'t_dk_enter',x:1,y:24,w:3,h:6,once:true,script:'enter_dukou'},{id:'t_liu',x:55,y:12,w:8,h:3,once:true,cond:s=>st(s)===12,script:'liu_pre'}],
};

// ======================= 旧祠 =======================
GD.MAPS.jiuci = {
  name:'旧祠', w:50, h:56, base:14, seed:58, bgm:'jiuci',
  build(B){
    B.fill(0,0,50,56,7); B.fill(3,2,44,47,14); B.fill(0,49,50,7,3); B.fill(22,48,6,8,5);
    B.path([[25,48],[25,3]],4,6);
    B.wall(3,37,46,37,12); B.wall(3,21,46,21,12); B.fill(24,37,3,1,6); B.fill(24,21,3,1,6);
    B.gate('g_ci1',24,37,s=>s.cleared.g_ci1,false,'gate'); B.gate('g_ci2',24,21,s=>s.cleared.g_ci2,false,'gate');
    B.fill(12,8,26,12,6); B.house('hall',20,3,'旧祠正殿');
    B.prop('statue',16,44,{broken:true}); B.prop('statue',32,44); B.prop('stele',20,40); B.prop('stele',30,40); B.prop('deadtree',8,42); B.prop('deadtree',40,45);
    B.house('house_m',5,25,'西偏殿'); B.house('house_m',39,25,'东偏殿'); B.prop('brazier',21,30); B.prop('brazier',29,30); B.prop('statue',14,32,{broken:true}); B.prop('stele',36,33);
    B.prop('brazier',13,10); B.prop('brazier',36,10); B.prop('brazier',13,18); B.prop('brazier',36,18); B.prop('lantern',22,9); B.prop('lantern',28,9);
    // 内院灯火与残垣（让开中路 x=23–26 和秦/顾站位）
    B.prop('lantern',20,11); B.prop('lantern',30,11); B.prop('lantern',20,15); B.prop('lantern',30,15);
    B.prop('brazier',18,13); B.prop('brazier',32,13); B.prop('brazier',18,17); B.prop('brazier',32,17);
    B.prop('stele',16,16); B.prop('stele',33,17);
    B.prop('gongzhuo',17,9); B.prop('gongzhuo',29,9); B.prop('xianglu',21,18); B.prop('xianglu',29,18);
    B.prop('zhuzi',19,8); B.prop('zhuzi',30,8); B.prop('zhuzi_duan',15,11); B.prop('zhuzi_duan',34,12);
    B.prop('weiman',13,11,{solid:false}); B.prop('weiman',36,11,{solid:false});
    B.prop('zhutai',19,10); B.prop('zhutai',31,10);
    B.prop('branch',12,9,{solid:false}); B.prop('branch',36,9,{solid:false}); B.prop('branch',14,19,{solid:false}); B.prop('branch',35,19,{solid:false});
    B.prop('caoxi_torn',15,19,{solid:false,ang:0.14}); B.prop('biandan_broken',37,19,{solid:false,ang:-0.18});
    B.trees(3,38,44,10,18,['deadtree','pine','bamboo']); B.trees(3,22,44,14,10,['bamboo','deadtree']); B.trees(3,2,9,18,8,['pine','bamboo']); B.trees(39,2,8,18,8,['pine','bamboo']);
  },
  exits:[],
  npcs:[
    {id:'guwan_bound',look:'guwan',x:25.5,y:10.6,dir:0,name:'顾晚',cond:s=>st(s)>=15&&st(s)<99,talk:[[()=>true,'guwan_bound']]},
    {id:'qin_wait',look:'qin',x:25.5,y:13.5,dir:0,name:'秦守拙',cond:s=>st(s)===15||(st(s)===16&&!s.f.qin_fight),talk:[[()=>true,'qin_final_talk']]},
  ],
  spawns:[
    {g:'g_ci1',story:true,list:[['heiyi',20,43],['heiyi',30,42],['kuilei',25,40]]},
    {g:'g_ci2',story:true,list:[['heiyi',18,28],['heiyi',32,28],['heiyi',25,33],['kuilei',25,25]]},
    {g:'g_ci_side',list:[['heiyi',8,30],['kuilei',41,31]]},
    {g:'g_qin',story:true,boss:true,cond:s=>s.f.qin_fight,list:[['qin',25,13.5]]},
  ],
  chests:[{id:'c_ci_xin5',x:7.5,y:29.5,items:[['xin5',1]]},{id:'c_ci_qs',x:42.5,y:29.5,items:[['yi_qingshan',1]],gold:80},{id:'c_ci1',x:6.5,y:46.5,items:[['yao_huanhun',2],['yao_huiqi',2]]}],
  nodes:[],
  acts:[{id:'boat_back',x:25.5,y:52.5,label:'坐船回渡口',cond:s=>st(s)<16,script:'boat_back'}],
  triggers:[{id:'t_ci_enter',x:20,y:46,w:10,h:3,once:true,script:'enter_jiuci'},{id:'t_qin',x:12,y:16,w:26,h:4,once:true,cond:s=>st(s)>=15,script:'qin_pre'}],
};
GD.MAP_ORDER=['qingshi','guandao','shanzhai','dukou','jiuci'];
})();
