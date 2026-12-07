// Simulation retains its 120 Hz fixed step; only presentation/update batches vary.
class FrameBudget{
 constructor(){this.last=null;this.cpu=0;this.slow=0;this.cool=0;this.conserve=false;this.draws=0;this.samples=[];this.sampleAt=0;this.longFrames=0;this.total=0;}
 fps(game,loading=false){
  if(game.suspended)return 0;
  if(game.mode==='paused'||!['running','ready','upgrade','won','lost'].includes(game.mode))return 0;
  if(loading)return 20;
  if(game.resultOpen)return 30;
  if(['ready','won','lost'].includes(game.mode))return game.homePerformance||game.lotteryShow&&game.lotteryShow.age<game.lotteryShow.total?60:game.homeMotionReady?30:20;
  if(game.mode==='upgrade'&&!game.upgradeSelection)return 30;
  return this.conserve?30:60;
 }
 due(now,fps){
  if(!fps)return false;
  const interval=1000/fps;
  if(this.last!==null&&now-this.last<interval-.9)return false;
  this.last=this.last===null||now-this.last<interval||now-this.last>interval*2?now:now-((now-this.last)%interval);
  this.draws++;return true;
 }
 sample(ms,dt,active){
  if(!active)return;
  this.samples[this.sampleAt++%600]={ms,dt};this.total++;if(dt>1/30+.002)this.longFrames++;
  this.cpu=this.cpu?this.cpu*.94+ms*.06:ms;
  this.slow=this.cpu>12?this.slow+dt:Math.max(0,this.slow-dt);
  this.cool=this.cpu<7?this.cool+dt:0;
  if(this.slow>2){this.conserve=true;this.slow=0;}
  if(this.conserve&&this.cool>15){this.conserve=false;this.cool=0;}
 }
 snapshot(){const n=this.samples.length;if(!n)return{fps:0,cpuP95:0,frameP95:0,longFrames:0,samples:0};const cpu=this.samples.map(x=>x.ms).sort((a,b)=>a-b),frame=this.samples.map(x=>x.dt*1000).sort((a,b)=>a-b),seconds=this.samples.reduce((a,x)=>a+x.dt,0);return{fps:+(n/Math.max(.001,seconds)).toFixed(1),cpuP95:+cpu[Math.floor((n-1)*.95)].toFixed(2),frameP95:+frame[Math.floor((n-1)*.95)].toFixed(2),longFrames:this.longFrames,samples:this.total,conserve:this.conserve};}
}
module.exports={FrameBudget};
