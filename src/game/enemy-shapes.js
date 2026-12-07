// Shared body silhouettes for contact, screen edges and the loss line.
function shape(e) {
  if(!e.balloon?.ghost){const festival=require('./festival-enemies').shape(e);if(festival)return festival;}
  const type=e.balloon?.ghost?'red':e.balloon?.type,r=e.collider.radius;
  if(type==='longcat')return {rx:r*.72,ry:r*1.62,zones:[[-.08,-.95,.69],[0,0,.68],[.08,.95,.69]]};
  if(type==='pirate')return {rx:r*1.28,ry:r,zones:[[-.5,.15,.8],[.5,.15,.8],[0,-.5,.65]]};
  if(type==='vulture')return {rx:r*1.24,ry:r,zones:[[-.48,0,.76],[.48,0,.76],[0,0,1]]};
  if(type==='thunder-fighter')return{rx:r*1.3,ry:r*.9,zones:[[0,0,.95],[-.7,0,.62],[.7,0,.62]]};
  return {rx:r,ry:r,zones:[[0,0,1]]};
}
module.exports={shape};
