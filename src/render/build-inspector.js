const catalog=require('../config/upgrades'),ranks=require('../game/build-ranks'),L=require('../game/loadout'),labels=require('../config/rogue').labels;
function entries(g,role){return catalog.filter(u=>g.run.build[u.id]&&(!role||u.role===role));}
function draw(r,g){
 const v=g.loadoutView;if(!v)return false;
 r.actions=[];r.poster(21,188,348,476);r.text('当前构筑 · '+(labels[v.role]||'全部'),195,220,21,'#352A22','center',true);
 const s=require('../game/build-seal').effective(g.run).stats;r.text('伤害 '+Number(s.damage).toFixed(1)+' · 弹丸 '+s.projectiles+' · 已选 '+g.run.buildPicks+' 次',195,248,11,'#8C7051','center');
 if(!v.id){const loot=require('../game/relic-effects').resources(g.run),mult=require('../game/relic-effects').multiplier(g.run),k=g.run.relicEffects;r.text((k?.name||'幸运票根')+' · 总伤害×'+mult.toFixed(2)+' · 掉币'+Math.round(loot.chance*100)+'%',195,266,11,'#6D5840','center');}
 if(v.id){const u=L.byId(v.id);if(u){const n=g.run.build[u.id]||0;require('./upgrade-cards').icon(r,u.icon,195,291,u.color,.8);r.text(u.name+'  '+n+'阶',195,330,19,u.color,'center',true);
  const text=ranks.ranks(u).slice(0,n).flatMap((rank,i)=>[(i+1)+'阶：'+(rank.details||u.details||[]).join(' ')]).join(' '),lines=text.match(/.{1,23}/g)||[];
  lines.slice(0,13).forEach((t,i)=>r.text(t,48,363+i*16,11,'#534333','left'));
  if(g.run.seal?.ids.includes(u.id))r.text('暂时封印中 · 技能结束恢复',195,584,12,'#A35C70','center',true);
  else r.text('精修券：第3、6、9、12位Boss有机会掉落',195,584,9,'#8C7051','center');
 }r.button('build-list','返回列表',111,616,168,32,false);return true;}
 const list=entries(g,v.role),page=v.page||0;
 list.slice(page*4,page*4+4).forEach((u,i)=>{const y=282+i*70,n=g.run.build[u.id];r.box(39,y,312,64,8,'#F3E6CA','#C4AC82');require('./upgrade-cards').icon(r,u.icon,65,y+30,u.color,.6);r.text(u.name+' · '+n+'阶',92,y+22,14,u.color,'left',true);r.text((ranks.ranks(u)[n-1]?.short||u.short||[]).join(' · '),92,y+44,10,'#6A533D','left');r.actions.push({action:'build-item:'+u.id,x:39,y,w:312,h:64});});
 if(!list.length)r.text('这一栏还没有能力',195,386,15,'#9A8464','center');
 if(list.length>4){r.button('build-prev','‹',48,579,44,29,false);r.text((page+1)+' / '+Math.ceil(list.length/4),195,594,11,'#8C7051','center');r.button('build-next','›',298,579,44,29,false);}
 r.button('build-close','返回游戏界面',98,616,194,32,false);return true;
}
module.exports={draw,entries};
