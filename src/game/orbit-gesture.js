// A forgiving loop of the raw finger path. Beads show progress, never hit targets.
const count=5,tau=Math.PI*2,turnNeeded=4.6;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function create(g,x,y){const start=require('./sling-pose').ballCenter(g),radius=Math.max(8,Math.min(42/(g.pullGain||1),(g.layout.height-12-start.y)/2)),center={x:clamp(start.x,radius+12,390-radius-12),y:start.y+radius},angle=Math.PI/2-4*tau/count;
 return{center,radius,points:Array.from({length:count},(_,i)=>({x:center.x+Math.cos(angle+i*tau/count)*radius,y:center.y+Math.sin(angle+i*tau/count)*radius})),samples:[{x,y}],unit:1.5/(g.pullGain||1),progress:0,visited:[],direction:0,last:{x,y}};
}
function delta(a){while(a>Math.PI)a-=tau;while(a<-Math.PI)a+=tau;return a;}
function score(points,start,unit){let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity,length=0,area=0,turn=0,total=0,firstHeading,lastHeading;
 for(let i=start;i<points.length;i++){const p=points[i];left=Math.min(left,p.x);right=Math.max(right,p.x);top=Math.min(top,p.y);bottom=Math.max(bottom,p.y);if(i===start)continue;const q=points[i-1],dx=p.x-q.x,dy=p.y-q.y;length+=Math.hypot(dx,dy);area+=q.x*p.y-p.x*q.y;const heading=Math.atan2(dy,dx);if(firstHeading===undefined)firstHeading=heading;else{const d=delta(heading-lastHeading);turn+=d;total+=Math.abs(d);}lastHeading=heading;}
 const w=right-left,h=bottom-top,p=points[start],q=points[points.length-1];area+=q.x*p.y-p.x*q.y;
 if(Math.min(w,h)<10*unit||length<45*unit||Math.min(w,h)/Math.max(w,h)<.12||Math.abs(area)/2/(w*h)<.14)return null;
 if(Math.abs(turn)>=Math.PI&&Math.hypot(q.x-p.x,q.y-p.y)<Math.min(w,h)*.45){const d=delta(firstHeading-lastHeading);if(Math.sign(d)===Math.sign(turn)){turn+=d;total+=Math.abs(d);}}
 if(Math.abs(turn)<total*.45)return null;return{progress:Math.min(1,Math.abs(turn)/turnNeeded),direction:turn>=0?1:-1};
}
function move(a,x,y){const last=a.samples[a.samples.length-1];a.last={x,y};if(Math.hypot(x-last.x,y-last.y)<2.5*a.unit)return false;a.samples.push({x,y});if(a.samples.length>128)a.samples=a.samples.filter((_,i)=>i%2===0);if(a.samples.length<5)return false;
 const n=a.samples.length,starts=[...new Set([0,Math.floor(n*.25),Math.floor(n*.5),Math.floor(n*.75)])];let best=null;for(const start of starts){if(n-start<5)continue;const value=score(a.samples,start,a.unit);if(value&&(!best||value.progress>best.progress))best=value;}
 if(best&&best.progress>a.progress){a.progress=best.progress;a.direction=best.direction;const n=Math.min(count,Math.floor(a.progress*count+1e-6));a.visited=Array.from({length:n},(_,i)=>i);}return !!best&&best.progress>=1;
}
function aim(g,a,x,y){if(!a.aimAnchor)a.aimAnchor={x,y};const gain=g.pullGain||1,dx=(x-a.aimAnchor.x)*gain,dy=Math.max(6,96+(y-a.aimAnchor.y)*gain),length=Math.hypot(dx,dy);a.loadedAim={x:dx/length*96,y:dy/length*96};g.aim={...a.loadedAim};}
module.exports={count,create,move,aim};
