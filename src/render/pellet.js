// A little fired-clay marble: ink contour, offset printed crescent and hatch.
function draw(r,x,y,radius,time=0,options={}){const c=r.ctx;c.save();c.translate(x,y);c.rotate(options.loaded?-.22:time*3.4);c.globalAlpha*=options.alpha??1;const a=radius;
 c.beginPath();c.ellipse(0,0,a,a*.96,0,0,Math.PI*2);c.fillStyle='#D9B77C';c.fill();c.strokeStyle='#352B25';c.lineWidth=Math.max(1.4,a*.13);c.stroke();
 c.beginPath();c.arc(-a*.04,-a*.01,a*.74,.05,Math.PI*.76);c.strokeStyle='#9C7045';c.lineWidth=Math.max(1,a*.16);c.stroke();
 c.beginPath();c.ellipse(-a*.27,-a*.34,a*.25,a*.12,-.55,0,Math.PI*2);c.fillStyle='#FFF1CB';c.fill();
 for(let i=0;i<3;i++){c.beginPath();c.moveTo(a*(.1+i*.16),a*.29);c.lineTo(a*(.03+i*.16),a*.48);c.strokeStyle='#795335';c.lineWidth=Math.max(.65,a*.055);c.stroke();}c.restore();}
module.exports={draw};
