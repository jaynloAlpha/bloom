// Native pointer fixture, independent of decorative beads and ball geometry.
function traceLoop(g,options={}){const a=g.relicGesture,unit=a.guide.unit,r=(options.radius||28)*unit,ry=(options.ry||options.radius||28)*unit,ox=a.origin.x,oy=a.origin.y,start=options.angle??-Math.PI/2,dir=options.reverse?-1:1,steps=options.steps||36,cx=ox-Math.cos(start)*r,cy=oy-Math.sin(start)*ry;for(let i=1;i<=steps;i++){const angle=start+dir*i/steps*Math.PI*2;g.moveAim(cx+Math.cos(angle)*r,cy+Math.sin(angle)*ry);}}
module.exports={traceLoop};
