// Typed adapters make cross-carrier conversions explicit. No lookup of a
// random nearby source, no timer/stack aliasing, no free cyclic production.
const types=require('../config/ports');
function ledger(cast){return cast.conversions||(cast.conversions={left:2,events:{}});}
function convert({cast,eventId,sourceId,targetId,from,to,amount=1,source,target,depth=0,visited=[]}){
 if(!cast||!eventId||sourceId==null||targetId==null||depth>=2||!Number.isFinite(amount)||amount<=0||!types[from]||!types[to]||from===to)return null;
 const l=ledger(cast),key=from+'>'+to,seen=l.events[eventId]||(l.events[eventId]=[]);
 if(l.left<=0||seen.includes(key)||visited.includes(key)||source.read()<amount||!target.canAccept(amount))return null;
 const saved=source.read();
 if(!source.consume(amount))return null;
 try{if(target.accept(amount)===false){source.restore(saved);return null;}}catch(error){source.restore(saved);throw error;}
 source.commit?.();l.left--;seen.push(key);return{depth:depth+1,visited:[...visited,key],from:to,eventId,sourceId:targetId};
}
module.exports={convert,ledger};
