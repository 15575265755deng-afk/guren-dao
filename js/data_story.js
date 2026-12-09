// 《故人刀》剧情、对话与委托
(function(){
const GD = window.GD;
const st = s=>s.q.main||0;
const has = (s,id,n)=>(s.inv[id]||0)>=(n||1);
GD.QUESTS = {
  main:{name:'故人刀',type:'main',stages:{
    0:{t:'去顾家看看顾晚',goal:['qingshi',11.5,18.2]},
    1:{t:'去镇子东南的后巷找赖三',goal:['qingshi',49.5,27.5]},
    2:{t:'去学堂拜访秦先生',goal:['qingshi',11.5,22.6]},
    3:{t:'出镇东口，去官道驿站找老周',goal:['guandao',38.5,8.5]},
    4:{t:s=>'清除官道上的山贼哨探（'+['g_scout1','g_scout2','g_scout3'].filter(g=>s.cleared[g]).length+'/3）',goal:s=>{const g=[['g_scout1',26,12],['g_scout2',53,14],['g_scout3',63,19]].find(x=>!s.cleared[x[0]]);return g?['guandao',g[1],g[2]]:null;}},
    5:{t:'击败桥头营地的刀疤刘',goal:['guandao',85,14]},
    6:{t:'前往官道北面的黑风寨',goal:['shanzhai',30.5,44]},
    7:{t:'混进黑风寨',goal:['shanzhai',31.8,43.3]},
    8:{t:'搜查山寨东边的仓房',goal:['shanzhai',45.5,33.4]},
    9:{t:'去聚义厅找雷九',goal:['shanzhai',30,18]},
    10:{t:'去官道东边的渡口，打听柳三娘',goal:['dukou',6.5,26.6]},
    11:{t:s=>'闯进船帮堂口，打倒拦路的船帮众（'+['g_chuan1','g_chuan2'].filter(g=>s.cleared[g]).length+'/2）',goal:s=>!s.cleared.g_chuan1?['dukou',51,22]:['dukou',59,31]},
    12:{t:'去东码头找柳三娘',goal:['dukou',58,10]},
    13:{t:s=>s.f.door_seen?'找镇上的人问问顾晚的下落':'赶回青石镇——顾晚有危险',goal:s=>s.f.door_seen?['qingshi',23.5,11.5]:['qingshi',11.5,18.3]},
    14:{t:'去渡口找哑伯',goal:['dukou',6.5,26.6]},
    15:{t:s=>s.map==='jiuci'?'打进旧祠正殿':'去西码头坐哑伯的船，渡河去旧祠',goal:s=>s.map!=='jiuci'?['dukou',11.5,8.5]:!s.cleared.g_ci1?['jiuci',25,42]:!s.cleared.g_ci2?['jiuci',25,29]:['jiuci',25,18]},
    16:{t:'击败秦守拙，救出顾晚',goal:['jiuci',25,14]},
    99:{t:'故事已经结束'},
  }},
  s_cao:{name:'孙婆婆的止血草',type:'side',stages:{1:{t:s=>'采 5 株止血草交给药铺孙婆婆（'+Math.min(5,s.inv.cao||0)+'/5）',goal:s=>{
      if((s.inv.cao||0)>=5) return ['qingshi',18.5,19.2];
      const packs=[['qingshi',[[4,9],[6,10],[38,29],[12,37],[50,10]]],['guandao',[[6,12],[23,18],[34,13],[47,21],[58,23],[16,26],[71,11]]],['shanzhai',[[8,44],[50,45]]],['dukou',[[3,32],[27,36],[44,33],[66,34]]]];
      const GG=GD.G, here=GG.map&&GG.map.id, px=GG.p?GG.p.x/32:0, py=GG.p?GG.p.y/32:0;
      if(here && GG.map){
        let best=null,bd=1e9;
        (GG.map.def.nodes||[]).forEach((nd,i)=>{
          if(nd[0]!=='cao'||(GG.picked&&GG.picked[i])) return;
          const x=nd[1]+.5,y=nd[2]+.5,d=Math.hypot(px-x,py-y);
          if(d<bd){bd=d;best=[here,x,y];}
        });
        if(best) return best;
      }
      for(const [mid,list] of packs){ if(mid===here) continue; const n=list[0]; return [mid,n[0]+.5,n[1]+.5]; }
      return ['qingshi',4.5,9.5];
    }}}},

  s_jiu:{name:'捎一壶酒',type:'side',stages:{1:{t:'把钱掌柜的酒送给官道驿站的老周',goal:['guandao',38.5,8.5]}}},
  s_kuang:{name:'老韩的铁',type:'side',stages:{1:{t:s=>'带 3 块铁矿石给铁铺老韩（'+Math.min(3,s.inv.kuang||0)+'/3）——黑风寨西北有矿',goal:s=>(s.inv.kuang||0)>=3?['qingshi',44.5,19.2]:['shanzhai',13,14]}}},
  s_feng:{name:'豆子的风筝',type:'side',stages:{1:{t:s=>has(s,'fengzheng')?'把风筝还给豆子':'取下井边大树上的风筝（需要身法 3）',goal:s=>has(s,'fengzheng')?['qingshi',23.5,11.5]:['qingshi',21.5,9.5]}}},
  s_lang:{name:'狼患',type:'side',stages:{1:{t:s=>'替猎户阿木猎杀山狼（'+(s.kills.lang_q||0)+'/8）',goal:['guandao',15,6]},2:{t:'回去找阿木',goal:['guandao',12.5,25.5]}}},
  s_qiu:{name:'笼中人',type:'side',stages:{1:{t:s=>'放出山寨里被掳的乡民（'+['cap1','cap2','cap3'].filter(k=>s.f[k]).length+'/3）',goal:['shanzhai',45,37]}}},
  s_lian:{name:'银锁',type:'side',stages:{1:{t:s=>has(s,'yinsuo')?'把银锁还给小莲':'从西边货仓门口的船帮手里夺回银锁',goal:s=>has(s,'yinsuo')?['dukou',15.5,30.5]:['dukou',22,25]}}},
  s_xin:{name:'长风遗信',type:'side',stages:{1:{t:s=>{ const n=GD.letterCount(s); const next=[{id:'xin2',where:'官道驿站北面的箱子',goal:['guandao',44.5,3.5]},{id:'xin3',where:'黑风寨偏北、聚义厅一带的箱子',goal:['shanzhai',40.5,11.5]},{id:'xin4',where:'渡口偏北码头附近的箱子',goal:['dukou',31.5,5.6]},{id:'xin5',where:'旧祠西侧的箱子',goal:['jiuci',7.5,29.5]}].find(L=>!s.inv[L.id]); if(!next) return '长风的五封信都找齐了。'; return '长风留下的信散在各处（'+n+'/5）。下一封大约在'+next.where+'。'; },goal:s=>{ const next=[{id:'xin2',goal:['guandao',44.5,3.5]},{id:'xin3',goal:['shanzhai',40.5,11.5]},{id:'xin4',goal:['dukou',31.5,5.6]},{id:'xin5',goal:['jiuci',7.5,29.5]}].find(L=>!s.inv[L.id]); return next?next.goal:null; }}}},
};
GD.letterCount = s=>['xin1','xin2','xin3','xin4','xin5'].filter(k=>s.inv[k]).length;

// 剧情脚本。步骤：s 说话 / c 选项 / l 标签 / g 跳转 / if 条件跳转 / f 旗标 / give take gold xp / q 委托阶段 / qd 完成委托 / skill / shop / fight / map / save / ending / fn / end
// 过场演出：move 走位 / wait 等待 / cam 镜头 / fade 淡入淡出 / face 转向（用法见 game.js「过场演出」）
const P='player', N='n';
GD.NB_SCRIPTS={qin_meet:1}; // 非阻塞对白的剧本 id
GD.SCRIPTS = {
// 20261209：开场重排。intro_town / intro_look 删除（旁白由「故人之死」演出承担）；开场演出与首战脚本如下。
open_cine:[['cine','open_death'],['grace',1.5],['fn',()=>GD.UI.toast('十五年了。沈砚回来，找刀，找人。','quest')]],
open_retry:[['grace',1.5]],
open_beaten:[['fn',s=>{ s.f.open_done=true; GD.UI.toast('地痞腰间的木牌上刻着一个「赖」字。','quest'); }],['save']],
guwan_meet:[
  ['guwan','赖三总在我家门口晃。哥的信，你拿着。'],
  ['give','xin1',1],['q','s_xin',1],['q','main',1],['save'],
],
guwan_wait:[
  ['if',s=>st(s)===1,'a'],['guwan','秦先生是哥的老朋友，学堂就在对街。他见识广，你去问问。'],['end'],
  ['l','a'],['guwan','衙门说哥是失足落水，刀被河冲走了。'],[P,'长风的身手我知道。河冲不走他，也冲不走那把刀。'],['guwan','赖三就在镇子东南的后巷，堆柴火的那块空地。'],
],
guwan_later:[
  ['if',s=>st(s)>=99,'end'],
  ['guwan','你身上有伤。孙婆婆的药铺就在隔壁，别硬撑。'],
  ['if',s=>s.inv.dao_guren,'k'],['end'],
  ['l','k'],['guwan','这把刀……你找回来了。'],['end'],
  ['l','end'],['guwan','哥要是知道你留下来，会笑的。'],
],
laisan_early:[['laisan','顾家？在镇西边。顺着长街往西走，就能看见。']],
laisan_meet:[
  ['f','laisan_fight'],['fn',()=>GD.UI.toast('赖三：顾家请来的帮手？兄弟们，松松他的骨头！','quest')],['fight'],
],
laisan_beaten:[
  ['fn',()=>GD.UI.toast('赖三：别打了！刀疤脸给我二两银子，让我盯着顾长风，他在官道上落脚！','bark')],
  ['gold',20],['f','laisan_gone'],
  ['q','main',2],['save'],
],
laisan_after:[['laisan','爷，我真不知道别的了……']],
// 20261209 第二轮：qin_meet 改为非阻塞对白（顶部对白条，玩家可边走边看），台词与顺序一字未改。
qin_meet:[  ['qin','沈砚？真是你。当年镇远镖局出事，我还以为你也……'],
  [P,'有人花钱盯他的梢。一个刀疤脸，在官道上落脚。'],
  ['qin','官道上驿站的老周什么人都认得，你去问他。这个平安符拿着，图个心安。'],
  ['give','fu_pingan',1],
  [N,'他递过符纸的时候，你看见他左手的小指缺了一截。'],
  ['qin','刀有了消息，告诉我一声。那是长风的念想。'],
  ['q','main',3],
  ['save'],
],
qin_later:[['qin','路上小心。官道上的人，不讲道理。']],
enter_guandao:[[N,'官道。车辙压得很深，最近有不少重车走过。'],['tip',()=> GD.UI.isTouch?'路边开小白花的是止血草，走近后点提示即可采集。打倒的敌人会掉铜钱和药。':'路边开小白花的是止血草，走近按 E 采。打倒的敌人会掉铜钱和药。']],
zhou_meet:[
  ['laozhou','哎哟，客官，这驿站早废了，没酒没马。'],
  [P,'我找人。脸上有刀疤，最近在这条路上。'],
  ['laozhou','……你是官府的人？'],
  [P,'顾长风的朋友。'],
  ['laozhou','顾武师！……好人呐。那刀疤脸叫刀疤刘，黑风寨的二当家，前些天在东边桥头扎了营。'],
  ['laozhou','路上还有他撒出来的哨探，三五成群，专截落单的。你得先把那几拨收拾了，不然他们一吹哨，刀疤刘早跑了。'],
  ['c',[['多谢。','a'],['你怎么知道这么多？','b']]],
  ['l','b'],
  ['laozhou','守了二十年驿站，耳朵比眼睛好使。……当年镇远镖局的镖车，也是从这儿过的。'],
  [P,'你记得那天？'],
  ['laozhou','记得。下着雪，领路的不是镖局的人，是个穿青衫的。我只看见个背影。'],
  ['l','a'],
  ['q','main',4],['laozhou','路上凶险，这两包药你拿着。土地庙在西头，疼得厉害就回去歇歇。'],['give','yao_jinchuang',2],['save'],
],
zhou_jiu:[
  ['take','jiuhu',1],
  ['laozhou','钱胖子还记得我这把老骨头……'],
  ['laozhou','拿着，路上用得上。'],
  ['give','yao_huiqi',2],['gold',40],['xp',60],['qd','s_jiu'],
],
gd_miao:[
  ['if',s=>st(s)>=5,'late'],['if',s=>s.f.gd_miao,'again'],
  [N,'土地庙的供桌下压着几包前人留下的药。你取了两包，敷了伤口，在庙前坐了片刻。'],['give','yao_jinchuang',2],['fn',s=>{ s.f.gd_miao=true; }],['heal'],['end'],
  ['l','again'],[N,'你在庙前歇了口气，伤口不再渗血了。'],['heal'],['end'],
  ['l','late'],[N,'庙里的香火早凉了，只剩半截残烛。'],
],
gd_bei1:[[N,'石碑上刻着「青石镇 十里」，字口被雨水磨浅了。']],
gd_bei2:[[N,'石碑上刻着「渡口 四十里」，碑脚压着几枚车辙。']],
zhou_later:[
  ['if',s=>st(s)>=6,'a'],['laozhou','哨探在路上，刀疤刘在东边桥头。小心他的冲刺，那人一刀能劈开一匹马。'],['end'],
  ['l','a'],['laozhou','黑风寨在北边山上，渡口在东边。我这把老骨头就守在这儿，等你的好消息。'],
],
scout_check:[
  ['if',s=>['g_scout1','g_scout2','g_scout3'].every(g=>s.cleared[g])&&st(s)===4,'a'],['end'],
  ['l','a'],[N,'三拨哨探都收拾干净了。东边桥头，火光还亮着。'],['q','main',5],['save'],
],
daoba_pre:[
  ['daoba','谁？……哦，顾长风的那个兄弟。赖三那个软骨头，卖得真快。'],
  [P,'初七夜里，是你。'],
  ['daoba','是我又怎样？拿钱办事。顾长风的刀确实快，可惜啊，他背后没长眼睛。'],
  ['c',[['谁给的钱？','a'],['（不说话，出刀）','b']]],
  ['l','a'],['daoba','问我的刀去！'],
  ['l','b'],
  ['tip',()=> GD.UI.isTouch?'首领出重招前，地上会亮出红色的预警范围。看准了点「闪」躲开，或者在预警将满时按住「架」弹开。':'首领出重招前，地上会亮出红色的预警范围。看准了闪避（K），或者在预警将满时架势弹开。'],
  // 20261204e：桥头入口的刀客挪到刀疤刘身后（不改刷怪点，免得官道植被随机布局跟着变），开战不再贴身夹击
  ['fn',(s,G)=>{ for(const e of G.enemies){ if(e.group!=='g_daoba'||e.dead||e.boss||e.type!=='zeidao') continue; const x=88.5*32+16, y=11*32+16; if(G.map.solidPx(x,y)) continue; e.x=x; e.y=y; if(e.home){ e.home.x=x; e.home.y=y; } if(e.startX!=null){ e.startX=x; e.startY=y; } } }],
  ['save'],['grace',2.2],
],
daoba_beaten:[
  [N,'刀疤刘倒在火堆边，喘着粗气。'],
  ['daoba','咳……我只是递刀的……要刀的人，不是寨里的……'],
  ['daoba','寨主……雷九知道……'],
  [N,'他没了声息。你在他怀里摸出一块铁令牌，背面刻着「黑风」两个字。'],
  ['give','lingpai',1],
  [N,'令牌下面压着半页折起来的纸——是长风的字，写的是镇远镖局的刀谱：「破军突」。'],
  ['skill','pojun'],
  [P,'长风……你连这个都留着。'],
  [N,'黑风寨在官道北面的山上。有这块令牌，或许能混进去。'],
  ['q','main',6],['save'],
],
enter_zhai:[[N,'黑风寨。寨墙是整根的松木扎的，门口站着守门的山贼。'],['if',s=>st(s)===6,'a'],['end'],['l','a'],['q','main',7]],
zhai_gate:[
  ['zeidao|守门山贼','站住！哪条道上的？'],
  ['c',[['亮出黑风令牌','a',s=>has(s,'lingpai')],['我找雷九。','b']]],
  ['l','a'],
  ['zeidao|守门山贼','二当家的令牌？二当家人呢？'],
  [P,'在官道上喝多了，让我先上山给寨主报个信。'],
  ['zeidao|守门山贼','……进去吧。规矩你懂，别乱走。'],
  [N,'寨门开了。你知道这谎撑不了多久——令牌上的血还没擦干净。'],
  ['f','zhai_gate'],['xp',40],['q','main',8],['save'],['end'],
  ['l','b'],
  ['zeidao|守门山贼','找寨主？先过我们这关！'],
  ['f','gate_fight'],['fight'],
],
gate_beaten:[[N,'守门的倒下了。你推开了寨门。'],['f','zhai_gate'],['q','main',8],['save']],
ledger_found:[
  [N,'账本里夹着一张收条：「顾某一事，银三百两。渡口柳氏付讫。」'],
  [P,'渡口……柳氏。'],
  [N,'内寨的门开了。聚义厅里有人在等你。'],
  ['q','main',9],['save'],
],
leijiu_pre:[
  ['leijiu','外头闹成这样，我还当是官兵上山了。就你一个？'],
  [P,'顾长风，是你的人杀的。'],
  ['leijiu','刀疤办的事。钱是渡口柳三娘给的，刀也交到了她手上。生意而已。'],
  ['leijiu','不过你既然打到这儿了，黑风寨的脸面，总得找回来。'],
  ['save'],
],
leijiu_beaten:[
  ['leijiu','好刀……这是镇远镖局的路数……你是那年的活口？'],
  [P,'你记得那年。'],
  ['leijiu','怎么不记得……那年我还是个喽啰。下雪的晚上，有人提前送了酒肉上山，说镖车第二天走北坡。'],
  ['leijiu','送信的人穿青衫，斯斯文文的……我只记得，他左手少了根指头。'],
  [N,'雷九闭上了眼睛。'],
  [P,'……左手。'],
  ['give','dao_guitou',1],
  [N,'你捡起了雷九的鬼头刀。去渡口的路，在官道东头。'],
  ['q','main',10],['save'],
],
enter_dukou:[[N,'渡口。河面上浮着一层雾，船帮的旗子插满了东边的码头。']],
yabo_meet:[
  [N,'一个戴斗笠的老船夫盯着你看了很久，忽然丢下手里的网。'],
  [N,'他蹲下来，用手指在沙地上写了一个字：「砚」。'],
  [P,'……您认得我？'],
  [N,'他又写：「镇远。马房。老吴。」'],
  [P,'吴伯？！您还活着……您的嗓子——'],
  [N,'老人摇摇头，指了指喉咙上的一道疤，又写：「那夜。」'],
  [P,'我在找长风的刀。黑风寨说，刀交给了船帮的柳三娘。'],
  [N,'哑伯的脸色变了，写：「柳在东边堂口。人多。你一个，不够。」'],
  [N,'他拉过你的手，掌心贴着掌心。一股熟悉的内息涌了过来——是总镖头的「镇岳气」。'],
  [N,'他在沙上写：「总镖头让我替他记着。如今还你。」'],
  ['skill','zhenyue'],
  [P,'吴伯……'],
  [N,'他摆摆手，指向东边。'],
  ['q','main',11],['save'],
],
yabo_boat:[
  [N,'你把顾家的事告诉了哑伯。他听完，一言不发地站起身，在地上写：「旧祠。镖局的祠堂。」'],
  [N,'又写：「秦。账房。」'],
  [P,'秦先生……是当年镖局的账房？'],
  [N,'哑伯点头：「他改了名字。」'],
  [N,'他把一块木牌塞进你手里，指了指西码头的小船。'],
  ['give','chuanpiao',1],['q','main',15],['save'],
],
yabo_later:[['if',s=>st(s)>=11&&st(s)<14,'a'],[N,'哑伯冲你点点头，继续补他的网。'],['end'],['l','a'],[N,'哑伯在沙上写：「东边。小心那女人的暗器。」']],
chuan_guard:[['shuigui|船帮把门的','船帮重地，闲人滚远点。'],['if',s=>st(s)<10,'end'],['shuigui|船帮把门的','找帮主？帮主不见外人。'],['l','end']],
chuan_check:[['if',s=>s.cleared.g_chuan1&&s.cleared.g_chuan2&&st(s)===11,'a'],['end'],['l','a'],[N,'堂口的人都倒下了。东码头的大船上，有个女人在等你。'],['q','main',12],['save']],
liu_pre:[
  ['liu','一个人砍穿了我半个堂口。镇远镖局的刀，果然名不虚传。'],
  [P,'刀在哪。'],
  ['liu','你说那把破刀？刀柄我拆了，里头的东西已经交给了买主。刀嘛，不值钱，我还留着。'],
  [P,'买主是谁。'],
  ['liu','想知道？先赢了我。'],
  ['save'],
],
liu_beaten:[
  ['liu','咳……行，我认栽。'],
  ['liu','买主……是青石镇学堂的秦先生。他说刀柄里藏着能要他命的东西。'],
  ['liu','他还问我……顾家那丫头，看没看过那东西。'],
  [P,'晚晚！'],
  ['liu','刀在我船舱里。拿走吧……我不欠你们镖局什么了。'],
  ['give','dao_guren',1],
  [N,'刀柄的缠布被拆开了，夹层是空的。刀身上刻着两行小字：「长风」「砚」。'],
  [N,'（在行囊里把「故人刀」装上，它比你手里任何一把都好。）'],
  ['q','main',13],['save'],
],
back_town:[[N,'天黑了。青石镇的灯，一盏都没亮。'],[P,'晚晚……']],
gu_door:[
  [N,'顾家的门开着。屋里桌椅翻倒，地上掉着一只铜铃。'],
  ['give','fu_tongling',1],['f','door_seen'],
  [N,'对街的学堂，也是黑的。'],
],
douzi_kidnap:[
  ['douzi','沈大哥！晚姐姐被人带走了！'],
  ['douzi','是秦先生……还有好几个穿黑衣服的。他们往渡口那边去了，说要坐船去河对岸的旧祠。'],
  ['douzi','秦先生平时可好了，还给我糖吃……他为什么要绑晚姐姐？'],
  [P,'豆子，回家去，把门关好。'],
  ['f','douzi_told'],['f','door_seen'],['q','main',14],['save'],
],
ferry_go:[
  ['c',[['渡河去旧祠（那边会是最后一战）','a'],['再准备一下','b']]],
  ['l','b'],['end'],
  ['l','a'],[N,'哑伯撑着船，雾一层一层地往后退。'],['map','jiuci',25.5,50.5],
],
boat_back:[['c',[['坐船回渡口','a'],['留下','b']]],['l','b'],['end'],['l','a'],['map','dukou',11.5,15.5]],
enter_jiuci:[
  ['cam',25.5,40,1.4], // 镜头扫过山门和石碑
  [N,'旧祠。镇远镖局当年供镖旗的地方。十五年了，没人来上过一炷香。'],
  ['cam','player',1.0],
  ['move','player',25.5,46.6,{speed:60}],['face','player',3],
  [P,'长风，你最后来的，就是这儿吧。'],
],
guwan_bound:[['if',s=>st(s)>=16,'a'],['guwan','沈砚哥！别过来……他手里有我哥的东西！'],['end'],['l','a'],['guwan','小心他的刀！']],
qin_final_talk:[['qin','过来吧。我等你很久了。']],
qin_pre:[
  ['cam',25.5,14.5,1.0],
  ['qin','你还是来了。'],
  ['move','player',25.5,17.2,{speed:80}],['face','player',3],
  [P,'秦先生。还是该叫你——秦账房？'],
  ['qin_boss','十五年，没人这么叫过我了。'],
  ['move','qin',23,12.8,{speed:40,nowait:true}], // 边说边踱步
  ['qin_boss','那年，镖局的路是我定的，酒肉是我送的。镖车里的东西，够我改名换姓，安安稳稳过下半辈子。'],
  ['move','qin',28,12.8,{speed:40,nowait:true}],
  ['qin_boss','我教了十五年书，修了桥，施了药。青石镇的人都说我是好人。'],
  ['face','qin','player'],
  [P,'长风呢。'],
  ['qin_boss','他翻出了当年的路引，来问我。我求他，他不肯。……他那个人，跟你一样倔。'],
  [N,'秦守拙从袖中取出一张发黄的纸——长风藏在刀柄里的东西。'],
  ['face','qin','guwan_bound'],
  ['qin_boss','这张纸，还有顾家丫头的嘴。烧了它们，青石镇就还是青石镇。'],
  ['face','qin','player'],
  ['c',[['放了晚晚。','a'],['你左手的指头，是那夜冻掉的吧。','b']]],
  ['l','a'],['qin_boss','我放了她，谁放我？'],['g','m'],
  ['l','b'],['qin_boss','……你记性倒好。那夜，很冷。'],
  ['l','m'],
  ['move','qin',25.5,14,{speed:70}],['face','qin','player'], // 走回殿前正中，开打
  ['qin_boss','你的回风斩，比长风快半分。我教你们写过字——今天，让我看看你的刀。'],
  ['cam','player',0.6],
  ['f','qin_fight'],['q','main',16],['save'],
],
qin_beaten:[
  [N,'秦守拙半跪在地上。那张纸从他袖子里飘了出来，你伸手接住。'],
  [N,'是当年的路引。盖着镇远镖局的印，签着「秦守拙」三个字。'],
  ['qin_boss','动手吧。……十五年，我每天夜里都梦见那场雪。'],
  ['guwan','沈砚哥……'],
  ['c',[['一刀了断。','a'],['押他回镇，让所有人都知道。','b']]],
  ['l','a'],['f','end_kill'],['ending'],['end'],
  ['l','b'],['f','end_court'],['ending'],
],
// ---------- 委托 ----------
sunpo_cao:[
  ['sunpo','后生，你是给顾家帮忙的吧？婆婆这儿缺止血草。镇外、官道边上都有，开小白花的那种。'],
  ['sunpo','采五株来，婆婆不让你白跑。'],
  ['q','s_cao',1],['shop','sunpo'],
],
sunpo_cao_check:[
  ['if',s=>has(s,'cao',5),'a'],['sunpo','还差几株。小白花，路边就有。'],['shop','sunpo'],['end'],
  ['l','a'],['take','cao',5],['sunpo','好，好。这几贴药你拿着，打打杀杀的，用得上。'],['give','yao_jinchuang',3],['gold',20],['xp',60],['qd','s_cao'],
],
sunpo_shop:[['sunpo','要什么药？'],['shop','sunpo']],
qian_jiu:[
  ['qian','这位爷，帮个小忙？官道驿站的老周，二十年的老主顾，腿脚不好来不了镇上。'],
  ['c',[['我顺路带过去。','a'],['没空。','b']]],
  ['l','b'],['qian','那……喝两口再走？'],['shop','qian'],['end'],
  ['l','a'],['qian','多谢多谢！这壶是我窖里最好的。'],['give','jiuhu',1],['q','s_jiu',1],
],
qian_shop:[['qian','住店没空房，喝酒管够。'],['shop','qian']],
laohan_kuang:[
  ['laohan','你那把刀卷刃了。我给你重新淬一遍火——可铁不够。'],
  ['laohan','黑风寨西北边有个矿坑，带三块铁矿石回来。'],
  ['q','s_kuang',1],['shop','laohan'],
],
laohan_kuang_check:[
  ['if',s=>has(s,'kuang',3),'a'],['laohan','铁呢？三块，少一块都不成。'],['shop','laohan'],['end'],
  ['l','a'],['take','kuang',3],
  ['laohan','成。这件短打是我年轻时给镖局做的，你穿正合适。顺手教你个握刀的劲儿。'],
  ['give','yi_biao',1],['fn',s=>{s.attr.dao+=1;}],[N,'刀法 +1。'],['xp',100],['qd','s_kuang'],
],
laohan_shop:[['laohan','看刀看甲，自己挑。'],['shop','laohan']],
douzi_kite:[['douzi','大哥哥，我的风筝挂到井边那棵大树上了，你够得着吗？'],['q','s_feng',1]],
kite_tree:[
  ['if',s=>s.attr.shen>=3,'a'],[N,'树太高了。以你现在的身法跳不上去。（需要身法 3，升级后在行囊里加点）'],['end'],
  ['l','a'],[N,'你脚下一点，跃上树杈，摘下了风筝。'],['give','fengzheng',1],
],
douzi_kite_wait:[
  ['if',s=>has(s,'fengzheng'),'a'],['douzi','风筝还在树上……'],['end'],
  ['l','a'],['take','fengzheng',1],['douzi','谢谢大哥哥！这个给你，是我在河边捡的。'],['give','yao_huiqi',2],['xp',40],['qd','s_feng'],
],
douzi_after:[['douzi','大哥哥，你会一直待在镇上吗？']],
amu_lang:[
  ['amu','最近狼多，叼了我好几只羊。北边林子里一窝一窝的。'],
  ['amu','帮我打八只，狼牙我串个坠子给你，戴着能压煞。'],
  ['q','s_lang',1],['fn',s=>{s.kills.lang_q=0;}],
],
amu_check:[
  ['if',s=>s.q.s_lang===2,'a'],['amu','还差几只。北边林子里狼最多。'],['end'],
  ['l','a'],['amu','好身手！狼牙坠子，拿着。'],['give','fu_langya',1],['gold',30],['xp',100],['qd','s_lang'],
],
amu_after:[['amu','林子里清净多了。路过就来喝口水。']],
cap1:[['fn',s=>{}],['if',s=>s.cleared.g_court,'a'],['captive','恩公！外头全是山贼，现在开笼子，我们也跑不掉！'],['q','s_qiu',1],['end'],['l','a'],[N,'你劈开了笼锁。'],['captive','多谢恩公！'],['f','cap1'],['q','s_qiu',1],['xp',30],['fn',s=>GD.G.capCheck()]],
cap2:[['if',s=>s.cleared.g_court,'a'],['captive','先把外头的山贼收拾了吧……'],['q','s_qiu',1],['end'],['l','a'],[N,'你劈开了笼锁。'],['captive','我家就在青石镇，回去给您烧高香！'],['f','cap2'],['q','s_qiu',1],['xp',30],['fn',s=>GD.G.capCheck()]],
cap3:[['if',s=>s.cleared.g_court,'a'],['captive','您小心……'],['q','s_qiu',1],['end'],['l','a'],[N,'你劈开了笼锁。'],['captive','恩公，这是我从山贼那儿顺来的，您穿着合身。'],['f','cap3'],['q','s_qiu',1],['xp',30],['fn',s=>GD.G.capCheck()]],
cap_done:[[N,'三个乡民都放出来了。他们塞给你一件牛皮甲。'],['give','yi_pi',1],['xp',80],['qd','s_qiu']],
lian_ask:[
  ['xiaolian','大哥，能帮我找个东西吗？'],
  ['xiaolian','我弟弟的银锁被船帮的人抢了，就是西边货仓门口那几个。那是我娘留下的。'],
  ['q','s_lian',1],
],
lian_check:[
  ['if',s=>has(s,'yinsuo'),'a'],['xiaolian','就在西边货仓门口……你小心。'],['end'],
  ['l','a'],['take','yinsuo',1],['xiaolian','真的是它！……这把刀是我爹留下的，他说遇到好人，就送出去。'],['give','dao_liuye',1],['xp',120],['qd','s_lian'],
],
lian_after:[['xiaolian','弟弟天天戴着银锁，睡觉都不摘。']],
lian_drop:[[N,'船帮的人身上掉出一只银锁。'],['give','yinsuo',1]],
  ci1_cleared:[['save']],
  ci2_cleared:[['save']],
huolang_shop:[['huolang','走过路过，看一看嘞！南来北往的好东西！'],['shop','huolang']],
yamen_talk:[['if',s=>st(s)>=13,'a'],['yamen','顾武师的案子？上头说了，失足落水。别问了。'],['end'],['l','a'],['yamen','秦先生？……他今晚确实没回学堂。']],
yamen_end:[['yamen','那份路引已经贴出去了。十五年……唉。']],
villager1:[['if',s=>st(s)>=6,'a'],['villager|镇民','顾武师人好啊，前年发大水，是他背着我娘过的桥。'],['end'],['l','a'],['villager|镇民','听说你一个人挑了黑风寨？乖乖。']],
villager2:[['villager|镇民','秦先生是咱们镇的大善人，桥是他捐钱修的，学堂也不收穷人家的束脩。']],
grave:[
  [N,'「义兄顾长风之墓」。碑是新立的，字刻得很深。'],
  ['if',s=>s.inv.dao_guren,'a'],[N,'你在碑前站了一会儿。气血、内力都回满了。'],['heal'],['end'],
  ['l','a'],[N,'你把故人刀横在碑前，站了很久。'],['heal'],
],
};
GD.STORY = {
  onClear:{g_open:'open_beaten',g_laisan:'laisan_beaten',g_scout1:'scout_check',g_scout2:'scout_check',g_scout3:'scout_check',g_daoba:'daoba_beaten',g_gate:'gate_beaten',g_leijiu:'leijiu_beaten',g_chuan1:'chuan_check',g_chuan2:'chuan_check',g_liu:'liu_beaten',g_qin:'qin_beaten',g_lian:'lian_drop',g_ci1:'ci1_cleared',g_ci2:'ci2_cleared'},
  onGet:{zhangben:'ledger_found'},
  bossPre:{g_leijiu:'leijiu_pre',g_liu:'liu_pre'},
};
GD.ENDINGS = {
  kill:{title:'刀下无故人',img:'ending_a',lines:[
    '刀落下的时候，旧祠外面好像又下起了雪。',
    '秦守拙死在了镖局的祠堂里。那张路引，你烧在了长风的坟前。',
    '没有人知道镇远镖局是被谁卖的。青石镇的人只听说，学堂的秦先生出了远门，再没回来。',
    '顾晚没有哭。她只说了一句：「哥不会想要这样的。」',
    '第二天天没亮，你一个人走出了青石镇。牌坊上的漆，又掉了一块。'],
    letters:'你后来又读了一遍长风的五封信。最后一封写着：「刀给你了，人别再走了。」你走出很远，才想明白他说的是什么。'},
  court:{title:'故人刀归',img:'ending_b',lines:[
    '你把秦守拙押回了青石镇。',
    '镇公所门口挤满了人。路引贴出去的那天，有人骂，有人哭，也有人不信。',
    '十五年前那场雪，终于有了名字。镇远镖局四十三口，写进了县里的卷宗。',
    '你把故人刀擦干净，放在长风坟前，坐了一夜。',
    '天亮的时候，顾晚来了，递给你一碗热粥：「铁铺老韩说，镇上缺个教刀的武师。」',
    '你没有走。'],
    letters:'长风的五封信，你收在了顾家的柜子里。最后一封写着：「刀给你了，人别再走了。」——你留下来了，长风。'},
};
})();

// 20261209：「故人之死」开场演出。3 镜共 21 字，镜时长 2.2 + 1.9 + 1.3 = 5.4 s，再加 0.6 s 淡出 = 6.0 s。
// bg=ui 图素材键（assets.js MANIFEST.ui），fx：paper=信纸合成、push=缓推、rain=雨线、water=水面反光、blade_out=暗角吞掉刀。
GD.CINES={
  open_death:{fadeOut:0.6, shots:[
    {bg:'tex_paper',  text:'家兄长风，初七亡故。——顾晚', dur:2.8, fx:['paper']},
    {bg:'gameover_bg',text:'河边，心口一刀。',            dur:1.9, fx:['push','rain','water'],sfx:'block'},
    {bg:'gameover_bg',text:'刀，不见了。',                dur:2.0, fx:['push','rain','water','blade_out']},
  ]},
};
