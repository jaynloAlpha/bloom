const CACHE_VERSION='balloon-art-v1';
const CACHE_BUDGET=64*1048576;
function createArtDownloads(wx,delivery){
  const packs=delivery.packs||{},tasks={},files={},queue=[];
  let active=0;
  const fs=wx.getFileSystemManager?.(),folder=wx.env?.USER_DATA_PATH+'/'+CACHE_VERSION;
  function remove(file){try{fs.unlinkSync(file);}catch(_){/* Already absent. */}}
  function valid(path,spec){try{return fs.statSync(path).size===spec.bytes;}catch(_){return false;}}
  function evict(required){
    let entries;
    try{entries=fs.readdirSync(folder).filter(name=>/^[a-f0-9]{64}\.png$/.test(name)).map(name=>{
      const path=folder+'/'+name,s=fs.statSync(path);return{path,size:s.size,time:s.lastModifiedTime||0};
    });}catch(_){return;}
    let bytes=entries.reduce((n,e)=>n+e.size,0);
    for(const e of entries.sort((a,b)=>a.time-b.time)){if(bytes+required<=CACHE_BUDGET)break;if(Object.values(files).some(f=>f.path===e.path&&f.busy))continue;remove(e.path);bytes-=e.size;}
  }
  function checksum(file,spec){
    if(!valid(file,spec))return Promise.reject(Error('Art download size mismatch: '+spec.path));
    if(!fs.getFileInfo)return Promise.resolve();
    return new Promise((resolve,reject)=>fs.getFileInfo({filePath:file,digestAlgorithm:'md5',
      success:info=>info.digest===spec.md5?resolve():reject(Error('Art checksum mismatch: '+spec.path)),fail:reject}));
  }
  function pump(){while(active<2&&queue.length){const job=queue.shift();active++;job().finally(()=>{active--;pump();});}}
  function download(spec,onProgress){
    if(!fs||!wx.downloadFile||!wx.env?.USER_DATA_PATH)return Promise.reject(Error('Remote art filesystem unavailable'));
    const path=folder+'/'+spec.sha256+'.png';
    let old=files[spec.sha256];
    if(old){if(onProgress){old.listeners.push(onProgress);onProgress(old.progress);}return old.promise;}
    const entry=files[spec.sha256]={path,progress:0,listeners:onProgress?[onProgress]:[],busy:true};
    const emit=p=>{entry.progress=Math.max(entry.progress,Math.min(1,p));entry.listeners.forEach(fn=>fn(entry.progress));};
    entry.promise=new Promise((resolve,reject)=>{
      queue.push(async()=>{let timer,settled=false,task;
        const done=(error,value)=>{if(settled)return;settled=true;if(timer)clearTimeout(timer);entry.busy=false;
          if(error){remove(path+'.part');delete files[spec.sha256];reject(error);}else{emit(1);resolve(value);}
          entry.listeners=[];delete files[spec.sha256];};
        try{
          fs.mkdirSync(folder,true);
          if(valid(path,spec)){try{await checksum(path,spec);done(null,path);return;}catch(_){remove(path);}}
          remove(path);evict(spec.bytes);
          await new Promise(finished=>{
            timer=setTimeout(()=>{task?.abort?.();done(Error('Art download timed out: '+spec.path));finished();},25000);
            if(timer?.unref)timer.unref();
            task=wx.downloadFile({url:delivery.baseUrl+'/'+spec.url,filePath:path+'.part',timeout:25000,
              success:async result=>{try{
                if(settled)return;
                if(result.statusCode!==200)throw Error('Art HTTP '+result.statusCode+': '+spec.path);
                const temp=result.filePath||result.tempFilePath||path+'.part';await checksum(temp,spec);
                if(settled)return;fs.renameSync(temp,path);done(null,path);
              }catch(error){done(error);}finally{finished();}},fail:error=>{done(error);finished();}});
            task?.onProgressUpdate?.(e=>{if(!settled)emit((e.progress||0)/100);});
          });
        }catch(error){remove(path);done(error);}
      });pump();
    });
    return entry.promise;
  }
  function prepare(name,onProgress){
    const specs=packs[name];if(!specs)return null;
    if(tasks[name]){const t=tasks[name];if(onProgress){t.listeners.push(onProgress);onProgress(t.progress);}return t.promise;}
    const entry=tasks[name]={progress:0,listeners:onProgress?[onProgress]:[]},progress={},total=specs.reduce((n,s)=>n+s.bytes,0);
    entry.promise=Promise.all(specs.map(spec=>download(spec,value=>{
      progress[spec.path]=value;entry.progress=specs.reduce((n,s)=>n+s.bytes*(progress[s.path]||0),0)/total;entry.listeners.forEach(fn=>fn(entry.progress));
    }).then(local=>[spec.path,local]))).then(values=>{entry.listeners=[];delete tasks[name];return Object.fromEntries(values);},error=>{entry.listeners=[];delete tasks[name];throw error;});
    return entry.promise;
  }
  return{has:name=>Object.prototype.hasOwnProperty.call(packs,name),prepare};
}
module.exports={createArtDownloads,CACHE_BUDGET};
