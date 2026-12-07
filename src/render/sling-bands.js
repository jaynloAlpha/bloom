const styles={
 classic:['#33241E','#A67649','#DEC095',0],ember:['#48251F','#C45335','#ECA76E',0],frost:['#356070','#98D7DE','#F0FCF0',1],jade:['#354A29','#83A456','#D7DC8E',0],
 violet:['#7962A3','#BB9DDF','#F4E5FF',1],gold:['#936431','#E7BD5F','#FFF1C5',1],storm:['#28778A','#69D8E5','#F1FFFF',2],solar:['#B85C2F','#F2B450','#FFF5D0',2],lunar:['#4C709D','#AAD5EA','#F0FBF5',1],seraph:['#B79958','#EFDA9F','#FFF8DE',1]
};
function band(r,points,id='classic',tension=0,time=0){const s=styles[id]||styles.classic,c=r.ctx;
 if(s[3]){c.save();c.globalAlpha*=.12+tension*.1;r.line(points,s[1],11-tension*3);r.line(points,s[1],7-tension*2);c.restore();}
 r.line(points,s[0],Math.max(2,6-tension*2));r.line(points,s[1],Math.max(1.3,3-tension));
 if(s[3])r.line(points,s[2],1.1+tension*.4);
 for(let side=0;side<2;side++){const a=points[side?2:0],b=points[1];
  if(s[3]===2){const spark=[];for(let i=0;i<=12;i++){const u=i/12,w=Math.sin(u*Math.PI)*(2+tension*2),j=Math.sin(i*2.7+time*23)*w;spark.push([a[0]+(b[0]-a[0])*u+j,a[1]+(b[1]-a[1])*u-j*.4]);}c.save();c.globalAlpha*=.7;r.line(spark,s[2],1.3);c.restore();}
  if(s[3]||id==='jade')for(let i=0;i<3;i++){const u=(time*.7+i/3+side*.11)%1,x=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u;c.save();c.globalAlpha*=s[3]?.55:.35;r.circle(x,y,id==='jade'?2.1:1.4,s[2]);c.restore();}
 }
}
module.exports={band,styles};
