// File-only offscreen QA. Does not open or automate a browser or native app.
const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
function runtime(){try{return require('@napi-rs/canvas');}catch(_){return require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/@napi-rs/canvas'));}}
async function main(){
 const source=process.argv.includes('--package')?path.join(root,'dist/release'):root,from=p=>require(path.join(source,p)),{createCanvas,loadImage,GlobalFonts}=runtime(),{Game}=from('src/game/game'),{Renderer}=from('src/render/renderer'),C=from('src/config/boss-summons'),A=from('src/game/boss-acting'),E=from('src/game/boss-summon-encounters'),F=from('src/game/factory');
 GlobalFonts.registerFromPath('C:/Windows/Fonts/msyh.ttc','Microsoft YaHei');
 const canvas=createCanvas(660,1200),ctx=canvas.getContext('2d'),r=new Renderer(canvas,()=>createCanvas(1,1));r.resize({width:390,height:844,dpr:1});r.art.state='ready';canvas.width=660;canvas.height=1200;
 for(const[id,spec]of Object.entries(from('src/config/illustrations')))r.art.entries[id]={id,spec,ready:true,image:await loadImage(path.join(source,spec.image))};
 const dir=path.join(root,'vfx/previews');fs.mkdirSync(dir,{recursive:true});let count=0;
 for(const phaseTwo of[false,true])for(let page=0;page<3;page++){
  ctx.fillStyle='#EFE1C2';ctx.fillRect(0,0,660,1200);
  for(let row=0;row<5;row++)for(let move=0;move<3;move++){
   const kind=C.kinds[page*5+row],g=new Game({rng:()=>.5});g.reset();g.world.clear();g.run.encounters=page*5+row;F.spawnBoss(g);const e=g.world.query('boss')[0][1];E.start(g,e,move,true);e.position={x:110,y:110};e.boss.age=4;e.boss.encounter.clock=1;e.boss.encounter.phaseTwo=phaseTwo;A.cue(e);r.sceneGame=g;
   const before=JSON.stringify(e),port=A.origin(e,{slot:move}),x=move*220,y=row*240;ctx.save();ctx.translate(x,y);from('src/render/boss-art').drawBoss(r,e);
   ctx.strokeStyle='#DA3C39';ctx.lineWidth=2;ctx.beginPath();ctx.arc(port.x,port.y,4,0,Math.PI*2);ctx.stroke();ctx.font='12px Microsoft YaHei';ctx.fillStyle='#372B26';ctx.fillText(kind,8,212);ctx.fillText(C.spec(kind).moves[move].name,8,230);ctx.restore();if(JSON.stringify(e)!==before)throw Error('Renderer mutation '+kind);count++;
  }
  fs.writeFileSync(path.join(dir,'boss-emissions-v39-'+(phaseTwo?'phase2':'phase1')+'-'+page+'.png'),canvas.toBuffer('image/png'));
 }
 // Four real simulation instants verify mouth contact, front layer, launch and
 // the transition into the ordinary formation, with no synthetic artwork.
 const S=from('src/game/systems'),g=new Game({rng:()=>.5});g.reset();g.world.clear();g.run.level=999;g.run.spawnIn=g.run.nextBossAt=1e8;F.spawnBoss(g);const e=g.world.query('boss')[0][1];E.start(g,e,0,true);canvas.width=390;canvas.height=844;r.resize({width:390,height:844,dpr:1});
 for(const time of[.36,.46,.60,.95]){while(e.boss.encounter.clock<time){g.run.time+=1/120;E.step(g,e,1/120);S.balloonSystem(g,1/120);}r.draw(g,0);fs.writeFileSync(path.join(dir,'boss-emissions-v39-capybara-'+time+'.png'),canvas.toBuffer('image/png'));}
 for(let move=0;move<3;move++){g.reset();g.world.clear();g.run.encounters=1;g.run.level=999;g.run.spawnIn=g.run.nextBossAt=1e8;F.spawnBoss(g);const giraffe=g.world.query('boss')[0][1];E.start(g,giraffe,move,true);giraffe.boss.encounter.clock=move===1?1.1:.4;giraffe.boss.age=4;E.position(g,giraffe,1/120);A.cue(giraffe);r.draw(g,0);fs.writeFileSync(path.join(dir,'giraffe-v40-game-'+move+'.png'),canvas.toBuffer('image/png'));}
 const report={passed:true,source:process.argv.includes('--package')?'release':'source',samples:count,launchFrames:4,giraffeFrames:3,note:'Offscreen Skia actor/port calibration and real launch sequence, not device GPU verification.'};fs.writeFileSync(path.join(root,'docs/boss-emissions-v39-qa.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});module.exports={main};

