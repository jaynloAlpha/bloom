const active=require('../../src/game/active-cards'),cards=require('../../src/config/active-cards');
const {context,choose}=require('./policies');
function planCard(g,rng,mode='smart'){
 if(mode==='none'||g.mode!=='running')return null;
 const r=g.run,a=r.active,c=context(g),balls=g.world.query('balloon');
 const near=balls.reduce((best,p)=>!best||p[1].position.y>best[1].position.y?p:best,null)?.[1];
 const progress=near?(near.position.y-64)/(g.layout.dangerY-64):0;
 const urgent=progress>.76&&(c.near>=2||r.lives<=2),full=a.hand.length>=4;
 const available=a.hand.filter(item=>!active.reason(g,cards.byId(item.id)));
 let item,score=-Infinity;
 for(const candidate of available){
  const spec=cards.byId(candidate.id),id=candidate.id;let v=-1;
  if(mode==='random')v=rng();
  else if(spec.heal)v=c.missing>=spec.heal||r.lives<=2&&c.missing>0?100+spec.heal:-1;
  else if(id==='blood-oath')v=r.maxLives>=5&&r.lives>=4&&r.stats.damage<3&&r.time<300?80:-1;
  else if(id==='last-heart')v=r.lives===1&&!available.some(i=>cards.byId(i.id).heal)&&r.stats.damage<4&&urgent?75:-1;
  else if(id==='forget-five')v=-1;
  else if(id==='frost-haven')v=c.missing>0&&!c.boss&&progress<.6?70:-1;
  else if(id==='fervor')v=!a.fervor&&(c.count>=4||c.boss)?60:-1;
  else if(id==='bomb-volley')v=!a.nextShot&&(c.count>=4||c.boss)?55:-1;
  else if(['shock-trail','frost-volley','glacial-arrow','magma-trail'].includes(id))v=c.count>=3||c.boss?45:-1;
  else if(['ninja-pair','thorn-twins'].includes(id))v=c.count>=6||c.boss?40:-1;
  else if(id==='aegis')v=urgent&&!a.invulnerable?95:-1;
  else if(['sword-rain','black-hole','hurricane','ice-plow','absolute-winter'].includes(id))v=urgent?90:full&&c.count>=12?35:-1;
  else if(['stone-prison','taiji-circle','scarlet-moon'].includes(id))v=c.count>=8&&(urgent||full)?55:-1;
  else if(id==='leech-circle')v=c.count>=8&&(c.missing>0||full)?65:-1;
  else if(id==='trick-clown')v=c.count>=5&&!urgent?30:-1;
  else v=c.count>=6&&(full||progress>.55)||c.boss&&c.count>=3?35:-1;
  if(v>score){score=v;item=candidate;}
 }
 if(!item||score<0)return null;
 // Aim local spells at the densest visible cluster, weighted toward the line.
 let point={x:195,y:(64+g.layout.dangerY)/2},best=0;
 for(const[,e]of balls){
  let n=0;for(const[,other]of balls)if(Math.hypot(e.position.x-other.position.x,e.position.y-other.position.y)<110)n+=1+Math.max(0,(other.position.y-300)/300);
  if(n>best){best=n;point={...e.position};}
 }
 point.x=Math.max(45,Math.min(345,point.x));point.y=Math.max(110,Math.min(g.layout.slingY-90,point.y));
 if(item.id==='trick-clown')point={x:g.slingX,y:Math.max(250,g.layout.dangerY-170)};
 return{uid:item.uid,id:item.id,...point};
}
function controller(g,options={}){
 const state={age:0,key:null,choiceAge:0,cardIn:0,drag:null,decisions:0,manualWait:.4,manualShots:0};
 const rng=options.rng||(()=>.5),policy=options.policy||'greedy';
 return{state,tick(dt){
  state.age+=dt;state.cardIn-=dt;
  if(g.mode==='upgrade'){
   if(state.drag){active.cancel(g);state.drag=null;}
   const key=g.run.pending+':'+g.run.choices.join(',');if(key!==state.key){state.key=key;state.choiceAge=0;}
   state.choiceAge+=dt;
   if(!g.upgradeSelection&&state.choiceAge>=(options.delay??.35)){
    const allowed=options.mutations==='off'?g.run.choices.filter(id=>require('../../src/config/upgrades').find(u=>u.id===id).role!=='mutation'):g.run.choices;
    const choices=allowed.length?allowed:g.run.choices;
    const selection=options.select?options.select(g,state.decisions,choices):{id:choose(g,policy,rng,choices)};
    if(g.selectUpgrade(selection.id)){state.decisions++;options.onChoice?.({...selection,rank:(g.run.build[selection.id]||0)+1,time:g.run.time,offered:[...g.run.choices]});}
   }
   return;
  }
  state.key=null;
  if(g.mode!=='running')return;
  if(options.aim==='novice'&&!g.autoEnabled){
   if(state.manual){
    state.manual.age+=dt;g.moveAim(g.slingX+state.manual.x/g.pullGain,g.layout.slingY+state.manual.y/g.pullGain);
    if(state.manual.age>=state.manual.hold){if(g.releaseAim())state.manualShots++;state.manual=null;state.manualWait=.8+rng()*.9+(rng()<.12?2.5:0);}
   }else{
    state.manualWait-=dt;
    if(state.manualWait<=0&&!g.run.cooldown){
     const auto=require('../../src/game/auto-bow'),target=auto.target(g);
     if(target&&g.beginAim(g.slingX+(rng()-.5)*80,g.layout.slingY)){
      const v=auto.aim(g,target,{lead:0,error:0,power:1}),angle=Math.atan2(v.y,v.x)+(rng()-.5)*.9,pull=14+rng()*16;
      state.manual={x:Math.cos(angle)*pull,y:Math.max(1,Math.sin(angle)*pull),age:0,hold:.2+rng()*.2};
     }else state.manualWait=.2;
    }
   }
  }
  if(state.drag){
   const d=state.drag;d.age+=dt;const u=Math.min(1,d.age/.22);
   active.move(g,d.from.x+(d.x-d.from.x)*u,d.from.y+(d.y-d.from.y)*u);
   if(u===1){const ok=active.release(g,d.x,d.y);if(ok)options.onCard?.({id:d.id,time:g.run.time,x:d.x,y:d.y});state.drag=null;state.cardIn=1.1;}
  }else if(state.cardIn<=0&&!g.run.active.selection){
   state.cardIn=.25;const plan=planCard(g,rng,options.cards||'smart');
   if(plan){const from={x:330,y:g.layout.height-50};if(active.begin(g,plan.uid,from.x,from.y))state.drag={...plan,from,age:0};}
  }
 }};
}
module.exports={controller,planCard};
