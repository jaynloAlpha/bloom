// A small, input-transparent swipe lesson, shared by every difficulty.
// This is a UI gesture glyph; no character/skill artwork is assembled here.
const ink='#344A40',paper='#FFF0CF';
function hand(c,x,y){
 c.save();c.translate(x,y);c.lineWidth=2;c.lineJoin='round';c.lineCap='round';
 c.beginPath();c.moveTo(-5,6);c.lineTo(-5,-18);c.quadraticCurveTo(-5,-23,-1,-23);c.quadraticCurveTo(3,-23,3,-18);c.lineTo(3,-3);c.quadraticCurveTo(8,-7,10,-1);c.quadraticCurveTo(15,-4,17,3);c.lineTo(18,11);c.quadraticCurveTo(18,21,11,24);c.lineTo(0,24);c.quadraticCurveTo(-4,20,-7,16);c.lineTo(-15,5);c.quadraticCurveTo(-18,0,-14,-2);c.quadraticCurveTo(-11,-3,-8,1);c.closePath();c.fillStyle=paper;c.fill();c.strokeStyle=ink;c.stroke();
 c.beginPath();c.moveTo(0,23);c.lineTo(0,29);c.lineTo(12,29);c.lineTo(12,23);c.fillStyle=paper;c.fill();c.stroke();c.beginPath();c.moveTo(4,6);c.lineTo(5,13);c.moveTo(10,6);c.lineTo(11,12);c.stroke();c.restore();
}
function draw(r,g){
 if(g.mode!=='running'||g.suspended||g.profile.slingGuideDone||g.autoEnabled||g.run.time<.35||r.resourceBlocked||g.compliance||g.loadoutView||g.run.active.drag)return;
 const c=r.ctx,x=195,y=Math.max(225,Math.min(g.layout.dangerY-150,r.height*.52)),cycle=(g.run.time%2.2)/2.2,slide=Math.min(1,Math.max(0,(cycle-.12)/.5)),ease=slide*slide*(3-2*slide),pulling=g.aim&&g.aim.y>=require('../config/difficulties').difficulty(g).minPull;
 c.save();
 if(!pulling){
  const start=y-42,end=y+13,alpha=cycle>.78?Math.max(0,(1-cycle)/.22):1;
  c.globalAlpha=alpha*.9;r.line([[x-24,start],[x-24,end]],paper,7);r.line([[x-24,start],[x-24,end]],ink,2);r.line([[x-32,end-9],[x-24,end],[x-16,end-9]],ink,2.5);
  r.circle(x-1,start-2,5,'#C26347');c.beginPath();c.arc(x-1,start-2,10+slide*5,0,Math.PI*2);c.strokeStyle='#C2634770';c.lineWidth=1.5;c.stroke();hand(c,x,start+20+(end-start)*ease);
 }
 c.globalAlpha=.95;r.box(61,y+68,272,67,12,'#273C3455');r.box(58,y+64,274,67,12,paper);
 r.text(pulling?'松手发射！':'屏幕任意位置下滑',195,y+86,18,ink,'center',true);
 r.text(pulling?'球会朝相反方向飞出去':'拉弓后松手，就能发射',195,y+111,12,'#786649','center');c.restore();
}
module.exports={draw};

