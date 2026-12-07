// Generated raster VFX. Rows 0–2 are authored four-pose skill actions; row 3
// contains separate interactive props. No procedural artwork fallback.
const data=[
 ['masked-capybara','capybara',{inhale:0,guard:1,blow:2},{mask:0,recoil:3}],
 ['giraffe','giraffe',{'neck-spin':0,'leaf-breath':1,juggle:2},{rigging:0}],
 ['swimming-bear','wildlife',{roll:0,paw:2},{float:0}],
 ['bat','menagerie',{sonic:0,seal:1,downburst:2},{cage:0,echo:1}],
 ['carousel','wildlife',{waltz:2,gallop:1,encore:0},{horse:1,axle:0}],
 ['barista','boss6',{coffee:0,notes:1,turn:2,refuse:2,symbols:1},{filter:0,supply:1}],
 ['loofah-granny','boss7',{ladle:0,steam:1,pressure:1,rhythm:2,speech:2},{valve:0,spoon:1}],
 ['trick-board','boss8',{stones:0,waterfall:1,stasis:0,rules:1,mirror:2},{stone:0}],
 ['elegant-penguin','boss9',{'ice-step':0,sleeves:1,sing:1,laser:1,stagefall:2},{glasses:0,foot:2,belly:1}],
 ['roaring-sword','boss10',{shout:0,ban:0,cable:1,spotlight:2,portraits:2},{mic:0,cable:1}],
 ['zipper-bun','boss11',{ingredients:0,template:1,stamp:1,frame:1,zipper:2},{raw:0,press:1,machine:2}],
 ['vintage-car','boss12',{drift:0,lastlap:0,headlights:1,paint:0,engine:2},{tire:0,route:0,engine:2}],
 ['city-bus','boss13',{city:0,landmark:2,camera:1,horn:0,tourists:2},{stop:3,camera:1,tourist:2}],
 ['affirmation-sheep','boss14',{affirm:0,lambs:0,doubt:1,trophy:2,allow:1},{paper:0,horn:1,star:3,lamb:2}],
 ['emperor-seal','boss15',{money:1,evidence:0,soldiers:2,edict:2,confirm:0},{phone:0,dragon:0,proof:1,'fake-proof':1,button:2}]
];
const specs=Object.fromEntries(data.map(([kind,pack,moves,parts])=>[kind,{id:'boss_fx_'+kind.split('-').join('_'),pack,file:'skill-'+kind+'-v32.png',moves,parts,wave:kind==='trick-board'?12:kind==='affirmation-sheep'?14:kind==='zipper-bun'?13:15,waveTiles:!['affirmation-sheep','zipper-bun','city-bus'].includes(kind)}]));
module.exports=specs;
