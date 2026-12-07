// Shared, deterministic fracture topology. Segments reveal along their own
// length: old fissures stay still while their tips propagate outwards.
const TAU=Math.PI*2,contact=.18,spread=.48;
const clamp=n=>Math.max(0,Math.min(1,n)),smooth=n=>{n=clamp(n);return n*n*(3-2*n);};
const noise=(a,b)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n);};
function build(){
 const segments=[],rays=[];
 function add(a,b,start,width){const length=Math.hypot(b.x-a.x,b.y-a.y);segments.push({a,b,start,length,width});return start+length;}
 for(let i=0;i<9;i++){
  const angle=i*TAU/9+.15+(noise(i,1)-.5)*.32,reach=168+noise(i,2)*36,nodes=[{x:0,y:0,travel:0}];
  for(let j=1;j<=6;j++){
   const radius=[0,9,23,44,77,123,reach][j]*(j===6?1:.87+noise(i,j+6)*.24),a=angle+(noise(i,j+20)-.5)*(j<4?.37:.19),p={x:Math.cos(a)*radius,y:Math.sin(a)*radius};
   p.travel=add(nodes[j-1],p,nodes[j-1].travel,1.7-j*.2);nodes.push(p);
  }rays.push({angle,nodes});
 }
 // Uneven polygonal shards around the puncture. Omit links deliberately:
 // perfect rings would read as a spider web instead of fractured glass.
 for(let i=0;i<9;i++)for(const ring of[1,2,3]){
  if(ring===1&&i%4===2||ring===2&&i%3===1||ring===3&&i%3!==0)continue;
  const a=rays[i].nodes[ring],b=rays[(i+1)%9].nodes[ring],mid={x:(a.x+b.x)/2+(noise(i,ring+41)-.5)*5,y:(a.y+b.y)/2+(noise(i,ring+51)-.5)*5};
  const travel=add(a,mid,Math.max(a.travel,b.travel),ring===1?.85:.6);add(mid,b,travel,ring===1?.8:.5);
 }
 for(let i=0;i<9;i++){
  const{angle,nodes}=rays[i];
  for(const j of[2,3,4]){
   const a=nodes[j],side=(i+j)%2?1:-1,direction=angle+side*(.55+noise(i,j+60)*.6),length=(j===2?10:j===3?18:24)+noise(i,j+70)*13;
   const b={x:a.x+Math.cos(direction)*length*.54,y:a.y+Math.sin(direction)*length*.54},c={x:b.x+Math.cos(direction+side*.42)*length*.46,y:b.y+Math.sin(direction+side*.42)*length*.46};
   const travel=add(a,b,a.travel,.62);add(b,c,travel,.34);
  }
  if(i%2===0){const a=nodes[1],b=rays[(i+1)%9].nodes[2];add(a,b,Math.max(a.travel,b.travel),.52);}
 }
 const distance=Math.max(...segments.map(s=>s.start+s.length));return{segments,distance};
}
const network=build();
function visible(age,origin={x:0,y:0}){
 const front=clamp((age-contact)/spread)*network.distance,result=[];
 for(let id=0;id<network.segments.length;id++){const s=network.segments[id];
  const u=clamp((front-s.start)/s.length);if(u<=0)continue;
  result.push({id,a:{x:origin.x+s.a.x,y:origin.y+s.a.y},b:{x:origin.x+s.a.x+(s.b.x-s.a.x)*u,y:origin.y+s.a.y+(s.b.y-s.a.y)*u},width:s.width});
 }return result;
}
function pose(age){
 const approach=clamp(age/contact),penetration=smooth((age-contact)/.14),settle=Math.max(0,age-contact-.14);
 return{contact:age>=contact,tip:age<contact?-210*(1-approach*approach):86*penetration,
  angle:-.12+(age<contact?(1-approach)*.1:Math.sin(settle*32)*Math.exp(-settle*17)*.035),width:62,height:174};
}
module.exports={contact,spread,visible,pose};
