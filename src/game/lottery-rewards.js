const E=require('../config/economy'),C=require('../config/collection'),{weighted}=require('../core/math');
function clean(row){
 if(!row||typeof row!=='object')return null;
 if(row.type==='coins')return{id:'coins',type:'coins',name:row.guaranteed?'全收藏礼金':'金币',tier:row.guaranteed?1:0,amount:Math.max(1,Math.min(10000,Math.floor(Number(row.amount)||600))),duplicate:false,guaranteed:!!row.guaranteed};
 if(row.type==='retry'||row.type==='coupon')return{...bonus(row.type),guaranteed:!!row.guaranteed};
 const item=C.find(row.type,C.legacy[row.id]||row.id);return item?{...item,duplicate:!!row.duplicate,refund:row.duplicate?Math.max(0,Math.min(10000,Math.floor(Number(row.refund)||E.duplicates[item.tier]))):0,guaranteed:!!row.guaranteed}:null;
}
function bonus(type){return type==='retry'?{id:'retry',type,name:'再来一箱',tier:1,amount:1,duplicate:false}:{id:'coupon',type:'coupon',name:'宝箱七折券',tier:1,amount:1,duplicate:false};}
function grant(p,random,available){
 const unowned=C.pool.filter(i=>i.type==='skin'?!p.skins.includes(i.id):!available.includes(i.id)),guaranteed=(p.chestMisses||0)>=E.pityAfter;
 const roll=guaranteed?1:random();let row;
 if(guaranteed&&!unowned.length)row={id:'coins',type:'coins',name:'全收藏礼金',tier:1,amount:900,duplicate:false,guaranteed:true};
 else if(roll<E.coinChance)row={id:'coins',type:'coins',name:'金币',tier:0,amount:weighted(E.coinPrizes,random).amount,duplicate:false};
 else if(roll<E.coinChance+E.retryChance){row=bonus('retry');p.tokens=Math.min(999998,p.tokens+2);}
 else if(roll<E.coinChance+E.retryChance+E.couponChance){row=bonus('coupon');p.chestCoupons=Math.min(99,(p.chestCoupons||0)+1);}
 else{
  const item=weighted(guaranteed?unowned:C.pool,random),duplicate=item.type==='skin'?p.skins.includes(item.id):available.includes(item.id);
  row={...item,duplicate,refund:duplicate?E.duplicates[item.tier]:0,guaranteed};
  if(!duplicate){if(item.type==='skin')p.skins.push(item.id);else p.unlocked.push(item.id);}
 }
 const credit=row.type==='coins'?row.amount:row.duplicate?row.refund:0;p.coins=Math.min(99999999,p.coins+credit);
 p.chestMisses=guaranteed||['skin','ability'].includes(row.type)&&!row.duplicate?0:Math.min(E.pityAfter,(p.chestMisses||0)+1);
 return row;
}
module.exports={grant,clean};
