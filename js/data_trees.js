// 20261204n：官道及各地图的树位置冻结（取自 20261204m 实际生成结果，按 B.trees 调用顺序一组一组）。
// 原因：树和出生点共用 U.seeded(D.seed) 的随机序列，改任何一个出生点都会让整张图的树重排（m 版 g_scout3 挪位后官道树大量变动）。
// 现在 world.js 的 B.trees 在这里有数据的地图直接按坐标种，不再随机；要改树就改这个文件。格式：GD.FIXED_TREES[地图id][第几次 B.trees 调用] = [[种类,x,y],...]
// 20261204n：官道原 (82,20) 的树压在拒马 juma(80,20) 的右端格上，已挪到 (82,22)（只此一棵，其余与 m 完全一致）。
GD.FIXED_TREES={
 qingshi:[
  [["pine",2,2],["tree",38,4],["tree",26,2],["tree",10,5],["tree",12,3],["pine",52,2],["tree",10,3],["pine",41,2],["pine",30,4],["pine",52,4],["tree",45,2],["tree",20,3],["tree",6,5],["pine",24,3],["tree",49,3],["tree",34,3],["tree",36,5],["pine",48,5],["pine",32,5],["tree",2,4],["tree",41,5],["tree",14,2],["tree",16,5],["pine",43,4],["pine",12,5],["tree",29,2]],
  [["tree",4,28],["tree",2,26],["tree",2,28],["tree",4,26]],
  [["tree",22,38],["pine",16,38],["pine",19,38],["tree",8,38],["pine",6,37]],
  [["pine",47,38],["pine",32,38],["tree",34,37],["tree",53,37],["pine",51,38],["tree",43,37],["pine",37,37],["tree",41,37]],
  [["tree",54,4],["tree",53,7],["tree",54,9],["tree",51,7]],
  [["tree",53,14],["tree",53,16]],
 ],
 guandao:[
  [["pine",41,14],["pine",84,27],["tree",42,24],["pine",32,19],["pine",10,28],["tree",53,25],["tree",46,7],["bamboo",63,25],["pine",18,10],["tree",30,20],["tree",37,28],["pine",82,28],["pine",37,24],["tree",80,2],["pine",12,7],["pine",85,30],["tree",24,1],["tree",30,7],["tree",86,11],["bamboo",19,21],["tree",55,29],["tree",5,21],["bamboo",26,16],["tree",60,28],["tree",45,26],["pine",6,6],["pine",62,3],["pine",39,29],["tree",58,13],["pine",82,30],["pine",79,19],["pine",34,16],["tree",66,23],["bamboo",55,4],["tree",86,25],["pine",42,17],["pine",22,25],["tree",54,8],["tree",55,27],["tree",61,14],["tree",2,3],["pine",8,4],["tree",7,30],["pine",12,28],["tree",67,21],["tree",25,24],["pine",57,28],["tree",82,22],["tree",38,13],["bamboo",49,4],["pine",62,7],["tree",4,3],["tree",16,9],["bamboo",15,6],["pine",34,24],["tree",46,17],["pine",17,29],["bamboo",25,28],["tree",92,23],["tree",43,21],["bamboo",57,2],["pine",37,26],["tree",87,17],["pine",94,1],["pine",54,11],["bamboo",51,24],["tree",50,21],["pine",18,8],["tree",3,6],["pine",65,28],["pine",69,26],["pine",8,8],["tree",88,24],["tree",17,23],["bamboo",41,22],["bamboo",63,22],["pine",22,7],["pine",20,30],["tree",19,27],["pine",51,28],["pine",11,18],["tree",24,30],["tree",52,10],["pine",94,22],["bamboo",60,2],["tree",15,19],["pine",9,18],["pine",36,21],["pine",1,22],["pine",83,24],["tree",27,25],["pine",51,4],["pine",2,19],["pine",60,12],["tree",42,29],["tree",71,29],["pine",50,1],["tree",88,22],["pine",86,28],["bamboo",15,12],["bamboo",6,23],["tree",10,9],["pine",68,28],["tree",65,21],["tree",93,4],["tree",3,23],["pine",49,28],["tree",94,25],["pine",52,6],["pine",93,28],["tree",52,2],["pine",44,14],["pine",71,27],["pine",62,5],["bamboo",61,10],["bamboo",31,2],["bamboo",53,4],["pine",27,7],["tree",4,18],["pine",89,30],["tree",28,16],["tree",19,19],["tree",54,1],["pine",87,2],["pine",37,30],["tree",14,8],["pine",44,19],["bamboo",52,30],["pine",70,5],["tree",43,27],["pine",70,7],["pine",56,14],["pine",29,2],["bamboo",26,5],["pine",39,22],["bamboo",61,24],["pine",15,29],["pine",69,24],["pine",66,25],["pine",2,9],["tree",14,10],["tree",81,25],["tree",80,5],["tree",13,20],["tree",27,1],["tree",28,18],["bamboo",8,25],["pine",30,26],["pine",58,11],["pine",84,1],["tree",1,1],["pine",24,26],["tree",17,18],["pine",34,1],["tree",69,1],["bamboo",20,4],["pine",63,27],["pine",23,9],["tree",23,4],["tree",36,17],["tree",50,9],["pine",62,30],["tree",13,12],["pine",85,23],["tree",5,9],["tree",19,24],["pine",63,14],["pine",3,21],["bamboo",57,30],["pine",79,29]],
 ],
 shanzhai:[
  [["deadtree",17,46],["deadtree",4,44],["pine",22,47],["deadtree",23,42],["deadtree",24,45],["pine",7,41],["deadtree",21,44],["deadtree",20,47],["deadtree",12,47],["pine",17,44],["deadtree",13,42],["deadtree",25,47],["pine",15,42],["pine",27,47]],
  [["deadtree",40,47],["pine",54,42],["pine",43,46],["deadtree",46,46],["deadtree",38,46],["pine",51,41],["deadtree",36,43],["pine",41,44],["deadtree",38,42],["pine",48,42],["deadtree",33,47],["pine",36,45],["pine",45,43],["pine",38,44]],
  [["pine",8,35],["pine",8,19],["pine",8,5],["pine",5,24],["pine",4,11],["pine",6,29],["pine",8,37],["pine",5,9],["pine",5,15],["pine",5,6]],
  [["pine",55,11],["pine",52,5],["pine",54,5],["pine",54,17],["pine",53,26],["pine",54,32],["pine",54,30],["pine",51,37],["pine",53,2],["pine",54,22]],
  [["deadtree",28,4],["deadtree",16,6],["deadtree",34,6],["pine",13,4],["pine",45,6],["pine",41,3],["pine",48,5],["pine",22,6],["pine",21,4],["pine",19,3],["pine",25,4],["deadtree",34,4],["pine",31,2],["deadtree",48,2]],
 ],
 dukou:[
  [["tree",35,33],["bamboo",22,30],["tree",24,38],["bamboo",40,33],["tree",37,37],["willow",13,37],["tree",7,38],["bamboo",18,30],["willow",26,31],["willow",22,37],["tree",17,35],["willow",5,36],["tree",38,34],["willow",15,33],["tree",10,38],["tree",19,32],["willow",18,37],["tree",11,32],["tree",11,30],["willow",6,33],["bamboo",34,38],["tree",24,31],["bamboo",30,38],["tree",30,35],["willow",28,32],["tree",24,33],["tree",15,38],["willow",6,30],["tree",12,35],["bamboo",33,33]],
  [["tree",48,30],["willow",48,32],["willow",70,32],["tree",57,36],["willow",57,38],["tree",48,38],["tree",52,32],["willow",55,36],["willow",48,36],["willow",50,32],["tree",68,31],["willow",63,38]],
 ],
 jiuci:[
  [["bamboo",34,38],["pine",42,45],["deadtree",46,44],["bamboo",17,38],["bamboo",10,43],["deadtree",43,40],["bamboo",20,47],["pine",10,46],["pine",12,45],["deadtree",41,40],["pine",19,38],["pine",12,41],["deadtree",15,47],["bamboo",34,40],["pine",42,47],["deadtree",44,45],["deadtree",39,42],["bamboo",9,39]],
  [["bamboo",16,22],["bamboo",45,31],["bamboo",12,29],["deadtree",33,34],["bamboo",42,35],["bamboo",38,33],["bamboo",45,34],["bamboo",4,33],["bamboo",36,23],["deadtree",15,27]],
  [["pine",9,2],["bamboo",4,4],["pine",10,7],["bamboo",4,18],["bamboo",7,11],["pine",4,14],["bamboo",7,16],["bamboo",3,6]],
  [["pine",45,6],["bamboo",43,7],["bamboo",39,11],["pine",39,18],["pine",42,5],["bamboo",45,15],["bamboo",44,10],["bamboo",39,16]],
 ],
};
