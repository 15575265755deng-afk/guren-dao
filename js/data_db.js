// 《故人刀》数据：人物、物品、武学、敌人
(function(){
const GD = window.GD;
GD.PORTRAITS = {
  player:{name:'沈砚',color:'#3b4a5c'}, guwan:{name:'顾晚',color:'#a8455a'}, qin:{name:'秦先生',color:'#6d7a6a'}, qin_boss:{name:'秦守拙',color:'#2a3038'},
  laisan:{name:'赖三',color:'#7a5b3a'}, sunpo:{name:'孙婆婆',color:'#4d6b57'}, laohan:{name:'老韩',color:'#5a4030'},
  qian:{name:'钱掌柜',color:'#8a6a2a'}, douzi:{name:'豆子',color:'#c2803a'}, laozhou:{name:'老周',color:'#4a5f7a'},
  amu:{name:'阿木',color:'#5e6b3a'}, yabo:{name:'哑伯',color:'#5c5a52'}, xiaolian:{name:'小莲',color:'#3f7d8c'},
  huolang:{name:'货郎',color:'#7d4e6b'}, captive:{name:'被掳的乡民',color:'#8a8170'}, daoba:{name:'刀疤刘',color:'#6b2a22'},
  leijiu:{name:'雷九',color:'#2b2b2b'}, liu:{name:'柳三娘',color:'#2a5a6a'}, yamen:{name:'衙役',color:'#2f3f6f'},
  villager:{name:'镇民',color:'#6a7f8f'}, heiyi:{name:'黑衣人',color:'#1b1b22'},
};
// type: weapon/armor/charm/use/mat/quest/letter
GD.ITEMS = {
  // 刀
  dao_old:{ph:'旧',name:'旧铁刀',type:'weapon',atk:6,price:20,desc:'跟了你十五年的刀，刃口卷过几回。'},
  dao_jing:{ph:'精',name:'精铁刀',type:'weapon',atk:11,price:120,desc:'老韩新打的刀，钢口匀，出手快。'},
  dao_guitou:{ph:'鬼',name:'鬼头刀',type:'weapon',atk:15,crit:5,price:220,desc:'山寨头目的刀，刀背厚，劈得狠。',nosell:true},
  dao_liuye:{ph:'柳',name:'柳叶分水刀',type:'weapon',atk:19,spd:10,price:360,desc:'船帮的快刀，薄而韧，挥起来不带风声。',nosell:true},
  dao_guren:{ph:'故',name:'故人刀',type:'weapon',atk:28,crit:8,price:0,desc:'顾长风的刀。刀柄缠着旧布，布底下刻着两个人的名字。',nosell:true},
  // 衣
  yi_bu:{ph:'布',name:'粗布衣',type:'armor',def:2,price:10,desc:'走江湖穿的粗布衣。'},
  yi_biao:{ph:'镖',name:'镖师短打',type:'armor',def:5,st:15,price:90,desc:'镇远镖局的旧式短打，袖口紧，好出刀。'},
  yi_pi:{ph:'甲',name:'牛皮甲',type:'armor',def:9,price:200,desc:'山寨里扒来的皮甲，挡得住寻常刀砍。'},
  yi_shui:{ph:'靠',name:'水靠',type:'armor',def:7,spd:12,st:20,price:240,desc:'渔家的油绸水靠，身子轻。'},
  yi_qingshan:{ph:'衫',name:'青衫',type:'armor',def:12,mp:25,price:380,desc:'旧祠里找到的青衫，衣角绣着镖局的镖旗。'},
  // 护符
  fu_pingan:{ph:'符',name:'平安符',type:'charm',hp:25,price:40,desc:'秦先生亲手写的平安符。'},
  fu_langya:{ph:'牙',name:'狼牙坠',type:'charm',crit:6,price:120,desc:'阿木串的狼牙，挂着压煞。'},
  fu_tongqian:{ph:'钱',name:'铜钱串',type:'charm',gold:25,price:100,desc:'货郎压箱底的铜钱串，据说招财。'},
  fu_yuchan:{ph:'蝉',name:'玉蝉',type:'charm',mpregen:1.5,mp:15,price:260,desc:'温润的玉蝉，贴身戴着内息绵长。'},
  fu_tongling:{ph:'铃',name:'顾家铜铃',type:'charm',hp:40,def:3,price:0,desc:'顾晚给你的铜铃，长风小时候也戴过。',nosell:true},
  // 消耗
  yao_jinchuang:{ph:'药',name:'金创药',type:'use',heal:70,healPct:0.28,healMin:60,price:20,desc:'止血生肌，回复最大气血的 28%（至少 60）。携带上限 9。'},
  yao_huanhun:{ph:'丹',name:'大还丹',type:'use',heal:180,healPct:0.55,healMin:150,price:80,desc:'回复最大气血的 55%（至少 150）。携带上限 9。'},
  yao_huiqi:{ph:'气',name:'回气丹',type:'use',mpheal:45,price:20,desc:'回复 45 点内力。'},
  jiu:{ph:'酒',name:'青石老酒',type:'use',heal:30,mpheal:15,price:8,desc:'客栈的老酒，暖身。'},
  // 材料
  cao:{ph:'草',name:'止血草',type:'use',heal:30,price:3,desc:'路边常见的草药，嚼碎敷上能回复 30 点气血，没药的时候救急。孙婆婆也收。携带上限 9。'},
  kuang:{ph:'矿',name:'铁矿石',type:'mat',price:8,desc:'山寨矿洞里的铁矿，老韩要的。'},
  langpi:{ph:'皮',name:'狼皮',type:'mat',price:10,desc:'山狼的皮。'},
  // 任务
  lingpai:{ph:'令',name:'黑风寨令牌',type:'quest',desc:'刀疤刘身上搜出的令牌，可进山寨。'},
  zhangben:{ph:'账',name:'黑风寨账本',type:'quest',desc:'写着一笔“渡口柳氏”付的银子。'},
  yinsuo:{ph:'锁',name:'银锁',type:'quest',desc:'小莲弟弟的长命锁。'},
  chuanpiao:{ph:'牌',name:'渡船木牌',type:'quest',desc:'哑伯给的木牌，凭它可以坐船去旧祠。'},
  jiuhu:{ph:'壶',name:'一壶好酒',type:'quest',desc:'钱掌柜珍藏的酒，要送去官道驿站。'},
  fengzheng:{ph:'筝',name:'纸风筝',type:'quest',desc:'豆子的风筝。'},
  // 遗信
  xin1:{ph:'信',name:'长风遗信·一',type:'letter',desc:'“阿砚：十五年了……”',text:'阿砚：十五年了，镖局的事我一直没放下。那年雪夜，镖车走的是秦账房定的路。我起先只当是巧。——长风'},
  xin2:{ph:'信',name:'长风遗信·二',type:'letter',text:'阿砚：我去官道驿站翻了旧档，那年的路引上，盖的是镖局的印，签的却是另一个名字。我不敢写出来，怕这信落到别人手里。——长风'},
  xin3:{ph:'信',name:'长风遗信·三',type:'letter',text:'阿砚：黑风寨的雷九当年只是个喽啰，他记得那夜有人提前送了酒肉上山。送东西的人穿青衫。——长风'},
  xin4:{ph:'信',name:'长风遗信·四',type:'letter',text:'阿砚：我把能证明的东西藏进刀柄了。若我出事，刀会被人拿走——拿走它的人，就是要找的人。别替我报仇，替镖局把名字洗干净。——长风'},
  xin5:{ph:'信',name:'长风遗信·五',type:'letter',text:'阿砚：晚晚脾气倔，你别跟她吵。这把刀本来就是给你打的，你走那年没来得及给。刀给你了，人别再走了。——长风'},
};
GD.SKILLS = {
  huifeng:{name:'回风斩',key:'U / 1',color:'#7a9ac0',mp:14,cd:3.5,mult:[1.8,2.16,2.52,3.0,3.6],desc:'原地旋身一周，斩开四周的敌人。刀法越高伤害越高。'},
  pojun:{name:'破军突',key:'I / 2',color:'#c0703a',mp:12,cd:3,mult:[1.5,1.85,2.2,2.65,3.2],desc:'向前突进一段，沿路斩伤敌人，能破开盾手的防。冲刺中不受伤。'},
  zhenyue:{name:'镇岳气',key:'O / 3',color:'#b89a3a',mp:24,cd:6,mult:[2.0,2.4,2.9,3.4,4.0],desc:'内力推出一道气浪，贯穿前方敌人并震退。内功越高伤害越高。'},
};
GD.ATTRS = {dao:{name:'刀法',desc:'普攻与回风斩、破军突的伤害'},shen:{name:'身法',desc:'移动速度、体力上限、会心几率'},nei:{name:'内功',desc:'气血、内力上限与镇岳气伤害'}};

// 敌人。attacks: shape arc/circle/dash/proj/fan/line/jump/summon/blink
GD.ENEMIES = {
  dipi:{name:'地痞',look:'dipi',hp:90,atk:8,def:0,spd:100,xp:14,gold:[3,8],poise:32,aggro:220,r:12,
    attacks:[{shape:'arc',range:46,reach:52,arc:1.7,windup:0.45,recover:0.5,mult:1,cd:1.0}],drops:[['yao_jinchuang',0.08]]},
  lang:{name:'山狼',look:'lang',hp:70,atk:9,def:0,spd:150,xp:16,gold:[0,0],poise:24,aggro:260,r:12,
    attacks:[{shape:'dash',range:150,windup:0.5,dur:0.3,speed:430,mult:1.1,recover:0.6,cd:1.7},{shape:'arc',range:38,reach:44,arc:1.4,windup:0.35,recover:0.45,mult:0.8,cd:0.8}],drops:[['langpi',0.55]]},
  zeidao:{name:'山贼刀手',look:'zeidao',hp:160,atk:11,def:2,spd:108,xp:30,gold:[6,14],poise:55,aggro:250,r:12,
    attacks:[{shape:'arc',range:48,reach:56,arc:1.8,windup:0.45,recover:0.5,mult:1,cd:1.1},{shape:'arc',range:48,reach:56,arc:1.8,windup:0.55,recover:0.7,mult:0.8,cd:2.0,hits:[0,0.28]}],drops:[['yao_jinchuang',0.12],['kuang',0.15]]},
  zeigong:{name:'山贼弓手',look:'zeigong',hp:85,atk:9,def:1,spd:92,xp:28,gold:[6,12],poise:30,aggro:260,r:12,keep:130,
    attacks:[{shape:'proj',range:300,windup:0.7,recover:0.7,mult:1,cd:1.9,speed:330,pr:'arrow'}],drops:[['yao_huiqi',0.12]]},
  zeidun:{name:'山贼盾手',look:'zeidun',hp:280,atk:14,def:4,spd:80,xp:42,gold:[8,16],poise:90,aggro:240,r:14,guard:true,guardAng:0.9,guardRed:0.8,
    attacks:[{shape:'arc',range:48,reach:56,arc:1.6,windup:0.65,recover:0.6,mult:1.1,cd:1.4},{shape:'dash',range:110,windup:0.7,dur:0.22,speed:380,mult:1.2,recover:0.8,cd:3}],drops:[['yao_jinchuang',0.15]]},
  shuigui:{name:'船帮水鬼',look:'shuigui',hp:300,atk:14,def:2,spd:135,xp:44,gold:[10,18],poise:30,aggro:270,r:12,evade:0.2,
    attacks:[{shape:'line',range:60,reach:70,w:22,windup:0.35,recover:0.45,mult:0.7,cd:1.1,hits:[0,0.18]},{shape:'dash',range:160,windup:0.5,dur:0.28,speed:460,mult:1.1,recover:0.6,cd:2.4}],drops:[['yao_huiqi',0.15],['yao_jinchuang',0.15]]},
  heiyi:{name:'黑衣人',look:'heiyi',hp:480,atk:20,def:4,spd:128,xp:62,gold:[14,24],poise:70,aggro:300,r:12,evade:0.15,
    attacks:[{shape:'arc',range:50,reach:58,arc:1.8,windup:0.45,recover:0.6,mult:0.8,cd:1.4,hits:[0,0.22,0.44]},{shape:'fan',range:260,windup:0.7,recover:0.6,mult:0.7,cd:3,speed:360,count:3,spread:0.35,pr:'dart'}],drops:[['yao_huanhun',0.1],['yao_huiqi',0.15]]},
  kuilei:{name:'祠中铁傀',look:'kuilei',hp:900,atk:28,def:8,spd:70,xp:110,gold:[20,30],poise:400,aggro:260,r:18,
    attacks:[{shape:'circle',range:80,reach:95,windup:0.9,recover:1.0,mult:1.2,cd:2.2},{shape:'line',range:110,reach:130,w:40,windup:0.85,recover:0.9,mult:1,cd:2.6}],drops:[['yao_huanhun',0.2]]},
  // 首领
  daoba:{name:'刀疤刘',look:'daoba',boss:true,hp:2600,atk:15,def:3,spd:118,xp:300,gold:[80,80],poise:260,aggro:420,r:18,
    attacks:[{shape:'arc',range:58,reach:70,arc:2,windup:0.55,recover:0.9,mult:0.7,cd:2.6,hits:[0,0.32,0.64]},{shape:'dash',range:240,windup:0.75,dur:0.38,speed:520,mult:1.1,recover:1.1,cd:5},{shape:'circle',range:80,reach:90,windup:0.9,recover:1.1,mult:1.2,cd:6,minPhase:2},{shape:'summon',range:999,windup:0.8,recover:0.5,cd:99,minPhase:2,once:true,adds:['zeidao','zeidao']}]},
  leijiu:{name:'黑风寨主 雷九',look:'leijiu',boss:true,hp:4800,atk:19,def:5,spd:96,xp:600,gold:[150,150],poise:500,aggro:460,r:22,
    attacks:[{shape:'arc',range:66,reach:84,arc:2.2,windup:0.8,recover:1.0,mult:1.0,cd:2.8},{shape:'circle',range:100,reach:120,windup:1.0,recover:1.2,mult:1.3,cd:5.5},{shape:'proj',range:260,windup:0.9,recover:0.7,mult:1.0,cd:5.0,speed:300,pr:'wave',hits:[0,0.4,0.8]},{shape:'jump',range:240,windup:0.9,dur:0.6,reach:110,mult:1.4,recover:1.3,cd:7,minPhase:2},{shape:'summon',range:999,windup:0.8,recover:0.5,cd:99,minPhase:2,once:true,adds:['zeigong','zeigong','zeidun']}]},
  liu:{name:'船帮帮主 柳三娘',look:'liu',boss:true,hp:8600,atk:18,def:4,spd:150,xp:800,gold:[220,220],poise:360,aggro:460,r:16,evade:0.2,
    attacks:[{shape:'line',range:70,reach:84,w:24,windup:0.50,recover:0.9,mult:0.6,cd:2.4,hits:[0,0.3,0.6]},{shape:'fan',range:240,windup:0.7,recover:0.6,mult:0.7,cd:4.0,speed:360,count:5,spread:0.3,pr:'dart'},{shape:'dash',range:260,windup:0.55,dur:0.3,speed:600,mult:1.0,recover:0.8,cd:4.5,chain:2},{shape:'blink',range:999,windup:0.55,recover:0.7,mult:1.2,cd:7,minPhase:2}]},
  qin:{name:'秦守拙',look:'qin_boss',boss:true,hp:14000,atk:17,def:6,spd:132,xp:0,gold:[0,0],poise:520,aggro:520,r:18,evade:0.1,
    attacks:[{shape:'arc',range:62,reach:78,arc:2.1,windup:0.55,recover:1.0,mult:0.7,cd:2.8,hits:[0,0.32,0.64]},{shape:'proj',range:260,windup:0.85,recover:0.7,mult:1.2,cd:5.0,speed:320,pr:'wave'},{shape:'dash',range:260,windup:0.6,dur:0.32,speed:600,mult:1.0,recover:0.9,cd:5,chain:1},
      {shape:'circle',range:90,reach:100,windup:0.85,recover:1.0,mult:1.2,cd:5.5,minPhase:2},{shape:'fan',range:240,windup:0.9,recover:1.0,mult:0.85,cd:6.5,speed:300,count:5,spread:0.32,pr:'wave',minPhase:2},{shape:'dash',range:240,windup:0.55,dur:0.3,speed:640,mult:1.0,recover:1.2,cd:9,chain:3,minPhase:3},{shape:'summon',range:999,windup:1,recover:0.5,cd:99,minPhase:2,once:true,adds:['heiyi']}]},
};
GD.SHOPS = {
  sunpo:{name:'孙家药铺',items:['yao_jinchuang','yao_huiqi','yao_huanhun']},
  laohan:{name:'韩记铁铺',items:['dao_jing','yi_biao','yi_pi']},
  qian:{name:'青石客栈',items:['jiu','yao_jinchuang']},
  huolang:{name:'货郎担子',items:['fu_tongqian','fu_yuchan','yao_jinchuang','yao_huanhun','yao_huiqi','yi_shui']},
};
})();
