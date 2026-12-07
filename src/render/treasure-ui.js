const E=require('../config/economy'),coins=require('./economy');
const C=require('../config/collection'),P=require('../game/run-profile'),show=require('../game/treasure-show'),art=require('./collection-art');
function cel(r,index,x,y,w,h=w,alpha=1,angle=0){if(alpha<=.001)return;const c=r.ctx;c.save();c.globalAlpha*=alpha;c.translate(x,y);c.rotate(angle);r.art.frame(c,'treasure_fx',index,0,0,w,h);c.restore();}
function button(r,id,text,x,y,w=104,h=32){r.button(id,text,x,y,w,h,false);}
function draw(r,g){
 const c=r.ctx,h=r.height,top=(844-h)/2+12,bottom=top+h-24,cy=top+(h-24)*.45;
 const batch=g.profile.pendingLottery,act=g.lotteryShow,n=batch?.items.length||g.lotteryCount||2,t=act?.age||0,done=show.ready(g),tier=batch?Math.max(...batch.items.map(i=>i.tier)):0;
 r.box(14,top,362,h-24,17,'#153B46','#D9B46B');r.box(20,top+6,350,h-36,12,null,'#59746B');
 cel(r,7,195,cy,325,325,.035,r.time*.02);
 r.text('宝箱剧场',195,top+31,22,'#F3DBA5','center',true);
 coins.bag(r,43,top+66,31);r.text(g.profile.coins||0,65,top+66,11,'#D8C29A');r.text('宝箱 ×'+Math.floor(g.profile.tokens/C.cost),315,top+66,11,'#D8C29A','right');
 r.circle(346,top+31,17,'#F0DEB6');r.line([[340,top+25],[352,top+37]],'#28464A',2);r.line([[352,top+25],[340,top+37]],'#28464A',2);
 r.actions.push({action:'home-close',x:324,y:top+9,w:44,h:44});
 if(g.homePanel.pool){
  const pages=Math.ceil(C.pool.length/12),page=Math.max(0,Math.min(pages-1,g.homePanel.poolPage||0));
  C.pool.slice(page*12,page*12+12).forEach((spec,i)=>{const x=64+(i%4)*87,y=top+119+Math.floor(i/4)*Math.min(110,(h-300)/3);art.item(r,spec,x,y,58);r.text(spec.name,x,y+37,10,'#F3DEB6','center');r.text((spec.weight*E.collectionChance).toFixed(2)+'%',x,y+53,10,'#ACC8C8','center');});
  r.text('基础概率：收藏60% · 金币15%',195,bottom-164,11,'#DFC78D','center');
  r.text('再来一箱15% · 七折券10%（不过期）',195,bottom-146,11,'#DFC78D','center');
  r.text('金币600 / 900 / 1350；连续4箱无新收藏，下箱保底',195,bottom-128,10,'#DFC78D','center');
  r.text('保底按未拥有物重算概率；全收藏改送900金币',195,bottom-110,10,'#ACC8C8','center');
  button(r,'lottery-pool-prev','‹',57,bottom-101,48);r.text((page+1)+' / '+pages,195,bottom-84,12,'#DFC78D','center');button(r,'lottery-pool-next','›',285,bottom-101,48);
  button(r,'lottery-pool','返回宝箱',135,bottom-48,120);return;
 }
 if(done&&batch){
  r.text('好戏入藏',195,top+100,19,'#F4D481','center',true);
  const columns=n===1?1:n===2?2:3,gap=n<=2?112:103,start=195-(columns-1)*gap/2,base=top+Math.min(205,(h-120)*.36),step=Math.min(158,(h-190)*.37);
  batch.items.forEach((spec,i)=>{const x=start+(i%columns)*gap,y=base+Math.floor(i/columns)*step,size=n<=2?94:78;art.item(r,spec,x,y,size);if(spec.tier>=2)cel(r,8,x+size*.35,y-size*.35,20,20,.35+.15*Math.sin(r.time*2+i));r.text(spec.name,x,y+size*.62,12,'#F3DEB6','center',true);const desc=spec.type==='coins'?'金币 +'+spec.amount:spec.type==='retry'?'宝箱已放回货架':spec.type==='coupon'?'下次630金币兑换':spec.duplicate?'已入藏 · +'+spec.refund+'金币':spec.guaranteed?'保底 · 新入藏':'新入藏';r.text(desc,x,y+size*.62+19,10,art.colors[spec.tier],'center');const equipped=(spec.type==='skin'?g.profile.skin:g.profile.keepsake)===spec.id;if(equipped)r.text('已装备',x,y-size*.65,10,'#AED6BA','center');if(['skin','ability'].includes(spec.type))r.actions.push({action:(spec.type==='skin'?'skin:':'keepsake:')+spec.id,x:x-size*.55,y:y-size*.55,w:size*1.1,h:size+48});});
  r.text(batch.items.some(i=>['skin','ability'].includes(i.type))?'点选藏品即可装备':'奖励已入账，随时可以离开',195,bottom-113,10,'#ABC4BF','center');button(r,'lottery-claim','全部收下',115,bottom-77,160,42);return;
 }
 require('./treasure-performance').draw(r,g,{top,bottom,cy,n,t,tier,act});
 if(!act){
  const ready=g.treasureArtReady!==false&&r.art.available(require('../config/art-packs').collection);
  if(!ready){const p=r.art.progress(require('../config/art-packs').collection);r.text('布置宝箱 '+Math.floor(p*100)+'%',195,cy+128,11,'#B4CFC9','center');r.box(95,cy+142,200,5,2,'#284D54',null);r.box(95,cy+142,Math.max(2,200*p),5,2,'#E0B86B',null);}
  else if(g.profile.tokens>=n*C.cost)r.actions.push({action:'lottery-draw',x:100,y:cy-92,w:190,h:190});
  else r.text('先用金币兑换宝箱',195,cy+128,11,'#DCAD9B','center');
  [1,2,5].forEach((k,i)=>{button(r,'lottery-count:'+k,'× '+k,77+i*82,bottom-111,72,31);if(k===n)r.line([[88+i*82,bottom-76],[138+i*82,bottom-76]],'#F1C55D',2);});
  const price=E.price(g.profile);button(r,'lottery-exchange',price+' 金币换一箱'+(g.profile.chestCoupons>0?' · 七折':''),65,bottom-163,260,36);
  r.text((g.profile.chestCoupons>0?'七折券 ×'+g.profile.chestCoupons+' · ':'')+'新收藏保底 '+(g.profile.chestMisses||0)+'/4',195,bottom-180,10,'#A9C5BF','center');
  button(r,'lottery-pool','看看宝藏',135,bottom-48,120);
 }else r.text(t<.86?'拉满这一弓':t<2?'打中啦，别装了！':t<act.total-.5?'憋不住啦！':'就位，收下好戏',195,t<1.6?top+106:bottom-42,13,'#F4DCA7','center',true);
}
module.exports={draw};
