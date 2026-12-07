const sheets = require('../config/illustrations');
const log = require('../core/log');
const packs=require('../config/art-packs'),bytes=require('../config/art-bytes');
const centerPivot={x:.5,y:.5};
function samples(spec){
  const w=spec.frameWidth||spec.width/spec.cols,h=spec.frameHeight||spec.height/spec.rows;
  return Array.from({length:spec.cols*spec.rows},(_,index)=>{
    const frame=spec.frames?.[index],rect=frame?.rect||{x:index%spec.cols*w,y:Math.floor(index/spec.cols)*h,w,h};
    return{sx:rect.x+1,sy:rect.y+1,sw:rect.w-2,sh:rect.h-2,pivot:frame?.pivot,
      scaleX:frame?.sourceScale?rect.w/w:1,scaleY:frame?.sourceScale?rect.h/h:1};
  });
}

// One image per sheet, explicit authored frames. Canvas only samples complete
// raster cels; it never assembles the giraffe from a head, torso or neck pieces.
class IllustrationAtlas {
  constructor(createImage, prepare, policy={}) {
    this.createImage = createImage; this.prepare = prepare; this.entries = {};
    this.concurrency=policy.decodeConcurrency===1?1:2;
    this.loaded = 0; this.total = Object.keys(sheets).length;this.queue=[];this.active=0;this.revision=0;
    this.drawCalls=0;this.state = createImage ? 'loading' : 'disabled';
    if (createImage) this.ensure(packs.core);
  }
  refresh(){
    this.state=packs.core.some(id=>this.entries[id]?.error)?'error':packs.core.every(id=>this.ready(id))?'ready':'loading';this.revision++;
  }
  ensure(ids, priority=false){
    if(!this.createImage)return;
    for(const id of ids){
      if(!sheets[id])continue;
      const old=this.entries[id];
      if(old){if(priority&&this.queue.includes(old)){this.queue.splice(this.queue.indexOf(old),1);this.queue.unshift(old);}continue;}
      const entry=this.entries[id]={id,spec:sheets[id],samples:samples(sheets[id]),ready:false,download:0,error:null};
      if(priority)this.queue.unshift(entry);else this.queue.push(entry);
    }
    this.pump();
  }
  prefetch(ids,now){
    this.ensure(ids);
    for(const id of ids){
      const entry=this.entries[id];if(!entry?.error)continue;
      // Retry future resources quietly with backoff; never re-download a
      // successful sheet or turn a failed future boss into a battle modal.
      if(entry.retryAt===undefined)entry.retryAt=now+Math.min(30000,2000*Math.pow(4,Math.min(2,entry.retries||0)));
      if(now>=entry.retryAt)this.retry([id],false);
    }
  }
  pump(){
    // Limit decoding pressure. Completion callbacks release a slot once only.
    while(this.active<this.concurrency&&this.queue.length){
      const entry=this.queue.shift();this.active++;let settled=false,timer,localProbe=!!this.prepare?.localFirst&&!entry.reloadPackage;
      const arm=(ms,fn)=>{if(timer)clearTimeout(timer);if(typeof setTimeout==='function'){timer=setTimeout(fn,ms);if(timer?.unref)timer.unref();}};
      const finish=error=>{
        if(settled)return;settled=true;if(timer)clearTimeout(timer);this.active--;
        entry.error=error||null;entry.ready=!error;
        if(!error)this.loaded++;else{entry.errorPhase=entry.phase;entry.image=null;log.warn('art',entry.id,entry.spec.pack,entry.spec.image,'phase='+entry.phase,String(error?.errMsg||error?.message||error));}
        this.refresh();this.pump();
      };
      const expired=()=>finish(new Error('timeout '+entry.phase+' '+entry.id));
      const load=prepared=>{
        if(settled)return;
        if(!localProbe){entry.download=1;entry.phase='decode';arm(15000,expired);}
        try{const img=entry.image=this.createImage();img.onload=()=>{if(entry.image===img)finish();};img.onerror=error=>{if(settled||entry.image!==img)return;if(localProbe)fallback();else finish(new Error('decode '+entry.id+': '+String(error?.errMsg||error?.message||error||'image.onerror')));};img.src=prepared?.[entry.spec.image]||entry.spec.image;this.revision++;}
        catch(error){if(localProbe)fallback();else finish(error);}
      };
      const prepare=()=>{entry.phase='package';arm(30000,expired);try{if(this.prepare)Promise.resolve(this.prepare(entry.spec.pack,value=>{if(!settled){entry.download=Math.max(entry.download,Math.min(1,value));this.revision++;}},entry.spec.image,{forcePackage:!!this.prepare.localFirst,reloadPackage:!!entry.reloadPackage})).then(load,finish);else load();}catch(error){finish(error);}};
      // A missing native image callback must not consume the whole loading
      // timeout forever on every retry. A successful file stat is not a decode.
      const fallback=()=>{if(settled||!localProbe)return;localProbe=false;entry.image=null;prepare();};
      if(localProbe){entry.phase='local';arm(1500,fallback);load();}else prepare();
    }
  }
  retry(ids=Object.keys(this.entries),priority=true){
    const retries={};
    for(const id of ids){const e=this.entries[id];if(e?.error){retries[id]=(e.retries||0)+1;delete this.entries[id];}}
    // Install retry state before ensure starts decoding (including sync SDKs).
    for(const id of Object.keys(retries))this.entries[id]={id,spec:sheets[id],samples:samples(sheets[id]),ready:false,download:0,error:null,retries:retries[id],reloadPackage:true};
    for(const id of Object.keys(retries))priority?this.queue.unshift(this.entries[id]):this.queue.push(this.entries[id]);
    this.ensure(ids,priority);
    this.refresh();
  }
  progress(ids=packs.core){
    if(this.state==='disabled')return 1;
    let done=0,total=0;for(const id of ids){const weight=bytes[id]||1,e=this.entries[id];total+=weight;done+=weight*(e?.ready?1:(e?.download||0)*.85);}
    return total?done/total:1;
  }
  available(ids){return this.state==='disabled'||ids.every(id=>this.ready(id));}
  failed(ids){return ids.some(id=>this.entries[id]?.error);}
  release(ids){
    let changed=false;
    for(const id of ids){const e=this.entries[id];if(!e?.ready)continue;e.image.onload=e.image.onerror=null;e.image=null;delete this.entries[id];this.loaded--;changed=true;}
    if(changed)this.refresh();
  }
  retain(ids){
    const keep=new Set(ids);this.release(Object.keys(this.entries).filter(id=>!keep.has(id)));
    this.queue=this.queue.filter(e=>{if(keep.has(e.id))return true;delete this.entries[e.id];return false;});
  }
  snapshot(){
    const resident=Object.values(this.entries).filter(e=>e.ready);
    const decodedBytes=resident.reduce((n,e)=>n+e.spec.width*e.spec.height*4,0);
    return{residentSheets:resident.length,estimatedDecodedMiB:+(decodedBytes/1048576).toFixed(2),drawCalls:this.drawCalls,decoding:this.active,queued:this.queue.length,failures:Object.values(this.entries).filter(e=>e.error).map(e=>({id:e.id,phase:e.errorPhase,error:String(e.error?.errMsg||e.error?.message||e.error)}))};
  }
  loadAll(){
    if(this.state==='disabled')return Promise.resolve();
    this.ensure(Object.keys(sheets));
    return new Promise((resolve,reject)=>{
      const check=()=>{if(this.failed(Object.keys(sheets)))reject(new Error('Art load failed'));else if(this.loaded===this.total)resolve();else setTimeout(check,20);};check();
    });
  }
  ready(id) { return !!(this.entries[id] && this.entries[id].ready); }
  frame(ctx, id, index, x, y, width, height = width, pivot = centerPivot) {
    const entry = this.entries[id];
    if (!entry || !entry.ready || !Number.isFinite(index)) return false;
    const table=entry.samples||(entry.samples=samples(entry.spec)),count=table.length;
    index = ((Math.floor(index) % count) + count) % count;
    const sample=table[index],p=sample.pivot||pivot;
    width*=sample.scaleX;height*=sample.scaleY;
    // A one-pixel inset prevents adjacent cells bleeding during subpixel scaling.
    try {
      ctx.drawImage(entry.image,sample.sx,sample.sy,sample.sw,sample.sh,
        x-width*p.x,y-height*p.y,width,height);this.drawCalls++;
      return true;
    } catch (_) { if(entry.ready)this.loaded--;entry.ready=false;entry.error=new Error('draw '+id);this.refresh();return false; }
  }
  sequence(ctx, id, start, count, seconds, fps, x, y, width, height = width, pivot) {
    return this.frame(ctx, id, start + Math.floor(Math.max(0, seconds) * fps) % count, x, y, width, height, pivot);
  }
}
module.exports = { IllustrationAtlas };
