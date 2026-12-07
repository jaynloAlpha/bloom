const E=require('../config/economy');
const target={x:350,y:76};
function credit(g,n){n=Math.max(0,Math.floor(n));g.profile.coins=Math.min(99999999,(g.profile.coins||0)+n);g.saveProfile(g.profile);}
function burst(g,p,amount){const n=Math.max(0,Math.floor(amount));if(!n)return;g.run.bonusCoins=(g.run.bonusCoins||0)+n;credit(g,n);const list=g.coinFlights||(g.coinFlights=[]),count=Math.min(20,48-list.length);if(count<=0){list[list.length-1].value+=n;return;}let left=n;for(let i=0;i<count;i++){const value=Math.floor(left/(count-i));left-=value;list.push({x:p.x+(i%5-2)*5,y:p.y,age:-i*.025,life:1.05+i*.012,side:i%2?1:-1,bend:70+i%6*20,burst:true,value});}g.coinBurst={x:p.x,y:p.y,amount:n,age:0};g.sound('charge_ready',.65);}
function onPop(g,p){
 const r=g.run,loot=require('./relic-effects').resources(r);if((r.coinEarned||0)>=loot.cap||(g.metaRng||Math.random)()>=loot.chance)return 0;
 const n=Math.min(loot.value,loot.cap-(r.coinEarned||0));r.coinEarned=(r.coinEarned||0)+n;credit(g,n);
 const list=g.coinFlights||(g.coinFlights=[]);if(list.length<24)list.push({x:p.x,y:p.y,age:0,life:1.05,side:list.length%2?1:-1,value:n});
 else list[list.length-1].value+=n;
 return n;
}
function step(g,dt){
 if(g.mode!=='running'||g.suspended)return;
 dt=Math.max(0,Math.min(.05,dt));const hud=g.coinHud||(g.coinHud={age:1,amount:0,pending:0,wait:0});hud.age+=dt;hud.wait=Math.max(0,hud.wait-dt);
 if(g.coinBurst){g.coinBurst.age+=dt;if(g.coinBurst.age>1.2)g.coinBurst=null;}
 g.coinFlights=(g.coinFlights||[]).filter(f=>{f.age+=dt;if(f.age<f.life)return true;hud.pending+=f.value;return false;});
 if(hud.pending&&hud.wait<=0){hud.amount=hud.pending;hud.pending=0;hud.age=0;hud.wait=.32;g.sound('coin_collect');}
}
function point(f){const u=Math.max(0,Math.min(1,f.age/f.life)),t=u*u*(3-2*u),v=1-t,c1={x:f.x+f.side*(f.bend||85),y:f.y-110},c2={x:target.x-f.side*100,y:target.y+90};return{x:v*v*v*f.x+3*v*v*t*c1.x+3*v*t*t*c2.x+t*t*t*target.x,y:v*v*v*f.y+3*v*v*t*c1.y+3*v*t*t*c2.y+t*t*t*target.y,size:(26+Math.sin(u*Math.PI)*12)*(1-.72*u),u};}
function exchange(g){const cost=E.price(g.profile);if(!require('./run-profile').home(g)||g.homePanel?.kind!=='lottery'||g.lotteryShow||g.profile.pendingLottery||g.profile.coins<cost)return false;g.profile.coins-=cost;if(g.profile.chestCoupons>0)g.profile.chestCoupons--;g.profile.tokens+=2;if(g.profile.tokens<(g.lotteryCount||2)*2)g.lotteryCount=1;g.saveProfile(g.profile);g.sound('choose');return true;}
module.exports={onPop,step,point,credit,burst,exchange,target};
