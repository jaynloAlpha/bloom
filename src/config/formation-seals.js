// Separate generated outer frame and core; no baked background or UI labels.
const rows=[
 ['taiji-circle','a',0,.34,-.12,.50],['ancient-swords','a',1,.11,-.07,.24],
 ['leech-circle','a',2,-.16,.22,.34],['stone-prison','a',3,0,0,.26],
 ['tidal-mouth','b',0,.18,-.65,.48],['scarlet-moon','b',1,-.10,.13,.40],
 ['butterfly-circle','b',2,.13,-.18,.30],['frost-haven','b',3,.04,-.09,.34]
];
module.exports=Object.fromEntries(rows.map(([id,sheet,row,outerSpeed,coreSpeed,coreAlpha])=>[id,{sheet:'formation_'+sheet,outer:row*2,core:row*2+1,outerSpeed,coreSpeed,coreAlpha}]));
