// Durations are encounter-clock seconds; warnings additionally reserve real
// draw + flight time on every viewport. Rows map to the existing hand-drawn cels.
const rows = [
 ['masked-capybara','假面卡皮巴拉','借力反冲','#C8A76A',150, ['inhale','guard','blow'], ['guard','inhale','blow'], {inhale:[4.8,1.1,1.1],guard:[4.6,1.1,.7],blow:[3.6,.9,1.3]}],
 ['giraffe','倒立长颈鹿','寻找颈间通道','#D6AA51',280, ['neck-spin','juggle','leaf-breath'], ['juggle','neck-spin','leaf-breath'], {'neck-spin':[4.2,1.1,1.0],juggle:[3.8,1.2,1.0],'leaf-breath':[3.6,1.0,1.0]}],
 ['swimming-bear','游泳灰熊','拨动水势','#75B6BC',390, ['roll','paw'], ['paw','roll'], {roll:[5.0,1.2,1.1],paw:[4.4,1.3,1.2]}],
 ['bat','蝙蝠','夺回能力','#AD86BA',470, ['sonic','seal','downburst'], ['seal','downburst','sonic'], {sonic:[3.8,1.1,1],seal:[6.8,1.3,1.2],downburst:[4.2,1.1,1.0]}],
 ['carousel','旋转木马','拆解传动','#D5AE68',600, ['waltz','gallop','encore'], ['encore','gallop','waltz'], {waltz:[5,1.1,.7],gallop:[4.4,1.2,1.0],encore:[4.2,1.3,1.2]}],
 ['barista','主理人·拿铁不拿你','逼他正面接待','#C09D77',720, ['turn','coffee','notes'], ['refuse','coffee','turn','notes'], {turn:[4.8,1.0,.6],symbols:[3,1,1],coffee:[4.4,1.2,.9],notes:[4,1,1],refuse:[4.2,1.1,1.1]}],
 ['loofah-granny','丝瓜老奶·为你好号','添料与泄压','#A6B36B',820, ['ladle','rhythm','steam'], ['pressure','ladle','steam'], {steam:[4.8,1.3,1.2],ladle:[4.6,1.1,.6],rhythm:[4.2,1.1,.8],speech:[4,1.1,1],pressure:[5.0,1.4,1.0]}],
 ['trick-board','技能五子棋·赖皮棋盘','拆掉将成的五连','#C7B18B',930, ['stones','waterfall','stasis'], ['rules','stones','mirror'], {stones:[5.5,1.1,.8],stasis:[3.8,1.2,1],waterfall:[4.2,1.3,1],mirror:[4.5,1.2,.8],rules:[5.2,1.4,1]}],
 ['elegant-penguin','高雅人士企鹅·舞步错拍','踩准重心与节拍','#D7A6B4',1040, ['ice-step','sleeves','sing'], ['stagefall','sing','laser'], {sleeves:[4.4,1.1,.9],'ice-step':[5.0,1.2,.8],laser:[4,1.4,1.1],sing:[4.8,1.1,1],stagefall:[5.0,1.5,1.2]}],
 ['roaring-sword','咆哮剑魔·回！答！我！','读出连喊与补喊','#CE7060',1150, ['shout','cable','spotlight'], ['ban','shout','portraits'], {shout:[4.8,1.2,1.3],spotlight:[4.5,1.3,1],cable:[4.5,1.2,.9],portraits:[4.4,1.2,1],ban:[5.2,1.4,1.3]}],
 ['zipper-bun','不烧心·良心包子','从源头拆生产线','#DFBF8B',1250, ['ingredients','template','stamp'], ['zipper','template','frame'], {ingredients:[5.5,1.2,.9],template:[5.2,1.1,.9],stamp:[4.5,1.4,1.0],frame:[4.8,1.3,.9],zipper:[5.5,1.5,1.0]}],
 ['vintage-car','法拉利大叔·老车漂移','预判惯性与改道','#CC7656',1350, ['drift','headlights','paint'], ['lastlap','engine','drift'], {headlights:[4.2,1.2,1.0],drift:[5.5,1.3,.9],engine:[4.4,1.2,1.2],paint:[4.4,1.2,.9],lastlap:[6.0,1.5,1.1]}],
 ['city-bus','City不City·观光大巴','选择下一站的麻烦','#E2C765',1460, ['landmark','city','camera'], ['tourists','landmark','horn'], {city:[4.8,1.1,.8],landmark:[5.4,1.3,.8],camera:[4.5,1.5,1],horn:[4.5,1.1,.9],tourists:[5.5,1.4,1.0]}],
 ['affirmation-sheep','最棒的小羊·内耗终结者','压制修补与截取星光','#B5B78D',1570, ['affirm','lambs','doubt'], ['allow','trophy','lambs'], {affirm:[5.0,1.2,.8],doubt:[4.8,1.2,.9],lambs:[5.4,1.2,.9],trophy:[4.6,1.4,1.0],allow:[5.8,1.5,1.1]}],
 ['emperor-seal','秦始皇·打钱','拆穿保护链','#D3B35E',1800, ['money','evidence','soldiers'], ['confirm','edict','money'], {money:[5.2,1.3,.9],evidence:[5,1.3,.9],edict:[4.8,1.5,1.1],soldiers:[5,1.3,.9],confirm:[6,1.5,1.2]}]
];
const designs=Object.fromEntries(rows.map(([id,name,idea,color,hp,first,second,moves])=>[id,{id,name,idea,color,hp,first,second,moves}]));
const profiles={
 companion:{tempo:.65,tell:2.1,threat: .42,part:.5,layers:1,grace:2.2},
 relaxed:{tempo:.82,tell:1.7,threat:.65,part:.7,layers:1,grace:1.8},
 standard:{tempo:1,tell:1.35,threat:1,part:1,layers:2,grace:1.4},
 challenge:{tempo:1.12,tell:1.2,threat:1.15,part:1.1,layers:2,grace:1.25},
 carnival:{tempo:1.18,tell:1.1,threat:1.25,part:1.2,layers:3,grace:1.2}
};
module.exports={designs,profiles};
