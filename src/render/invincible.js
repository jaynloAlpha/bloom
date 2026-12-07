// Comic invulnerability inhabits the held sling, not a floating bubble above it.
function draw(r,g){const left=g.run.active.invulnerable;if(left<=0)return;const c=r.ctx,p=require('./painted-sling').slingPose(g,r.time,(r.viewport?.safe.bottom||0)/(r.scale||1)),x=p.grip.x,y=p.pouch.y+23,t=r.time,fade=Math.min(1,left/.35),warn=left<1.2;
 c.save();c.globalAlpha*=fade*(warn?.62+.38*Math.sin(t*22)**2:1);c.translate(x,y);
 // Brass laurel rails bend out from the bow, leaving the ball and art visible.
 for(const side of[-1,1]){c.beginPath();c.moveTo(side*12,63);c.bezierCurveTo(side*112,43,side*123,-55,side*72,-92);c.strokeStyle='#3F3127';c.lineWidth=5;c.stroke();c.strokeStyle='#DDB75E';c.lineWidth=2.5;c.stroke();for(let i=0;i<5;i++){const a=.23+i*.23,xx=side*(43+Math.sin(a)*60),yy=50-i*24;c.save();c.translate(xx,yy);c.rotate(side*(-.5+i*.17));c.beginPath();c.ellipse(0,0,9,4,0,0,Math.PI*2);c.fillStyle=i%2?'#F4DEA0':'#D4A64C';c.fill();c.strokeStyle='#4E3827';c.lineWidth=1.2;c.stroke();c.restore();}}
 for(let i=0;i<3;i++){const a=t*1.8+i*Math.PI*2/3,xx=Math.cos(a)*102,yy=Math.sin(a)*48-18;require('./retro').star(c,xx,yy,6,'#F6D879',4,.27,1.3);}
 // Segmented fuse gives a readable duration without another tiny number on art.
 for(let i=0;i<10;i++){const a=Math.PI*1.12+i*Math.PI*.076;c.beginPath();c.arc(0,-18,110,a,a+.06);c.strokeStyle=i/10<Math.min(1,left/5)?'#E9C66C':'#53453255';c.lineWidth=3;c.stroke();}
 c.restore();}
module.exports={draw};
