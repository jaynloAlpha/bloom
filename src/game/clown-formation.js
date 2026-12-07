// One layout drives the painted boxes and their actual dart emitters.
function poses(game,e){
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),age=e.activeEffect.age;
 const x=clamp(e.position.x,68,322),y=clamp(e.position.y,110,game.layout.dangerY-60);
 return[-Math.PI/2,Math.PI/6,Math.PI*5/6].map((a,i)=>{
  const angle=Math.sin(age*4+i)*.025,px=x+Math.cos(a)*46,py=y+Math.sin(a)*46+Math.sin(age*4+i)*2;
  return{x:px,y:py,angle,muzzle:{x:px+Math.sin(angle)*16,y:py-Math.cos(angle)*16}};
 });
}
module.exports={poses};
