// Order matches the campaign. Every encounter owns an authored environment.
const bosses=require('./bosses');
const rows=[
 ['capybara','橘泉游园','steam','#E5BD73'],['giraffe','云端杂技场','wind','#E5C67D'],
 ['bear','月下潜游湖','water','#A9D8D8'],['bat','倒悬钟楼','stars','#BDA4DF'],
 ['carousel','旋梦木马场','wheel','#E8B17D'],['barista','冷脸手冲街','steam','#DAA074'],
 ['loofah','砂锅老厨房','steam','#C9D0A0'],['board','赖皮棋局','stones','#CED9C4'],
 ['penguin','冰面舞厅','spotlight','#E8B7D1'],['sword','失控直播间','signal','#DF897B'],
 ['bun','拉链蒸笼厂','steam','#E0C38B'],['car','老车最后一圈','headlights','#F1CA83'],
 ['bus','翻牌观光城','city','#EBC578'],['sheep','便签云牧场','notes','#DDB8C9'],
 ['seal','玉玺催款殿','embers','#E7BD72']
];
const artVersion='v26';
const themes=rows.map(([id,name,motion,color],i)=>({id,name,motion,color,boss:bosses[i],sheet:i?'scene_'+id:'stage',file:'scene-'+id+'-'+artVersion+'.jpg'}));
const at=index=>themes[((index||0)%themes.length+themes.length)%themes.length];
const next=index=>((index||0)+1)%themes.length;
function needed(s){const ids=[at(s.chapter).sheet];if(s.transition)ids.push(at(s.transition.to).sheet);return [...new Set(ids)];}
function destination(s){return at(s.transition?.to??s.pending??next(s.chapter)).sheet;}
module.exports={artVersion,themes,at,next,needed,destination};
