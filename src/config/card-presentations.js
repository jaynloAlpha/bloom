// Every spatial card uses the same visual family as its released effect.
// Instant attribute/health changes keep their readable card until release.
const effects=['absolute-winter','sword-rain','black-hole','spike-car','wind-cut','hurricane','ninja-pair','thorn-root','bounce-bomb','echo-thunder','ice-plow','frost-haven','shatter-sword','leech-circle','taiji-circle','ancient-swords','stone-prison','tidal-mouth','scarlet-moon','thorn-twins','trick-clown','hammer-fall','butterfly-circle'];
const next=['shock-trail','bomb-volley','frost-volley','glacial-arrow','magma-trail'];
module.exports={...Object.fromEntries(effects.map(id=>[id,{mode:'effect'}])),...Object.fromEntries(next.map(id=>[id,{mode:'next'}])),aegis:{mode:'buff'}};
