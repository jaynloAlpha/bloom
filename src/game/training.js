const cfg=require('../config/training');
const integer=(v,max)=>{const n=Number(v);return Number.isFinite(n)?Math.max(0,Math.min(max,Math.floor(n))):0;};
function clean(input){const p=input&&typeof input==='object'?input:{},points=integer(p.points,cfg.maxPoints),allocation={};let left=points;
 for(const s of cfg.stats){allocation[s.id]=Math.min(left,integer(p.allocation?.[s.id],s.cap));left-=allocation[s.id];}return{points,allocation};}
const spent=t=>cfg.stats.reduce((n,s)=>n+(t.allocation[s.id]||0),0);
function effects(input){const {allocation:a}=clean(input);return{damage:1+a.damage*.03,cooldown:1-a.haste*.02,hearts:a.hearts,xp:1+a.xp*.02,coinChance:a.coins*.01,coinCap:a.coins*10,rerolls:a.rerolls};}
function editable(g){return ['ready','won','lost'].includes(g.mode)&&g.homePanel?.kind==='training';}
function buy(g){if(!editable(g))return false;const t=clean(g.profile.training),cost=cfg.price(t.points);if(t.points>=cfg.maxPoints||g.profile.coins<cost)return false;g.profile.coins-=cost;t.points++;g.profile.training=t;g.saveProfile(g.profile);g.sound('choose');return true;}
function allocate(g,id,delta){const s=cfg.stats.find(s=>s.id===id);if(!editable(g)||!s||![1,-1].includes(delta))return false;const t=clean(g.profile.training),n=t.allocation[id];if(delta===1&&(spent(t)>=t.points||n>=s.cap)||delta===-1&&n<=0)return false;t.allocation[id]+=delta;g.profile.training=t;g.saveProfile(g.profile);g.sound('choose');return true;}
function reset(g){if(!editable(g))return false;const t=clean(g.profile.training);if(!spent(t))return false;t.allocation=clean().allocation;g.profile.training=t;g.saveProfile(g.profile);g.sound('choose');return true;}
module.exports={clean,spent,effects,buy,allocate,reset};
