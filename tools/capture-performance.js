// Desktop proxy only: draw submission cost is not a phone temperature measurement.
module.exports=async function(call,fs,root,label){
 const result=await call('Runtime.evaluate',{returnByValue:true,expression:`(()=>{
  const a=globalThis.__app,g=a.game,r=a.renderer;g.reset();g.suspended=true;
  const original=r.draw.bind(r);r.draw=(game,dt)=>dt>0?undefined:original(game,dt);
  r.resize({width:390,height:844,dpr:3,top:0,bottom:0});g.resize(r.height,r.pullGain);
  g.world.clear();for(let i=0;i<40;i++)g.world.create({position:{x:30+(i%7)*54,y:90+Math.floor(i/7)*70},collider:{radius:20},balloon:{type:['red','green','blue'][i%3],hp:1,phase:i,age:i*.3}});
  const proto=CanvasRenderingContext2D.prototype,methods=['drawImage','fillRect','fill','stroke'],counts={};
  const saved={};for(const key of methods){saved[key]=proto[key];counts[key]=0;proto[key]=function(...args){counts[key]++;return saved[key].apply(this,args);};}
  const costs=[];try{for(let i=0;i<180;i++){r.time=i/60;g.run.scenery.age=i/60;const t=performance.now();original(g,0);if(i>=60)costs.push(performance.now()-t);}}finally{for(const key of methods)proto[key]=saved[key];}
  costs.sort((a,b)=>a-b);return{canvas:[r.canvas.width,r.canvas.height],pixels:r.canvas.width*r.canvas.height,frames:180,perFrame:Object.fromEntries(Object.entries(counts).map(([k,v])=>[k,+(v/180).toFixed(2)])),medianSubmitMs:costs[60],p95SubmitMs:costs[114],note:'Headless desktop Canvas submission; excludes phone GPU/temperature and network'};
 })()`});
 if(result.exceptionDetails)throw new Error(JSON.stringify(result.exceptionDetails));
 fs.mkdirSync(root+'/vfx/previews',{recursive:true});fs.writeFileSync(root+'/vfx/previews/performance-'+label+'.json',JSON.stringify(result.result.value,null,2));
 console.log(JSON.stringify(result.result.value));
};
