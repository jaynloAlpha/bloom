const clamp=x=>Math.max(0,Math.min(1,x));
// Three continuous ballistic arcs: a long throw, a shorter rebound, a final
// little hop. Velocity reverses at contact; position never jumps at a seam.
function pose(f){
 const age=Math.max(0,f.age),times=[0,.72,1.18,1.5],stops=[0,.64,.88,1],heights=[112,63,29];
 const hop=age<times[1]?0:age<times[2]?1:2,local=clamp((age-times[hop])/(times[hop+1]-times[hop]));
 const progress=stops[hop]+(stops[hop+1]-stops[hop])*local;
 const baseY=f.originY+(f.targetY-f.originY)*progress;
 const lift=4*heights[hop]*local*(1-local),landing=Math.max(0,1-local/.13),approach=Math.max(0,1-(1-local)/.1);
 const squash=Math.max(hop>0?landing:0,approach)*.22,stretch=Math.sin(Math.PI*local)*.075;
 return{x:f.originX+(f.targetX-f.originX)*progress,y:baseY-lift,baseY,lift,hop,local,sx:1+squash-stretch,sy:1-squash+stretch,angle:(f.targetX-f.originX)*.002+Math.sin(age*7)*.1};
}
module.exports={pose};
