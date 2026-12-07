// Complete generated poses replace the original actor. The existing sixteen
// authored rotation cels still supply the continuous full-neck spin.
const {sample}=require('./boss-acting'),clamp=v=>Math.max(0,Math.min(1,v));
function frame(b){const s=b.encounter;if(!s)return null;const u=clamp(s.clock/(s.phaseTotal||1)),idle=()=>s.phaseTwo?19:[0,1,2,3,2,1][Math.floor((b.age||0)*5)%6];
 if(s.stage==='transform')return 16+Math.min(3,Math.floor(u*4));
 if(s.stage==='enter'||!s.move||s.stage==='recover'&&u>.82)return idle();
 if(s.move==='neck-spin'){if(s.stage==='active')return null;if(s.stage==='tell')return 4+Math.min(3,Math.floor(u*4));return u<.3?7:u<.6?5:idle();}
 if(s.move==='juggle'&&s.stage==='tell')return 8;
 return(s.move==='leaf-breath'?12:8)+sample({boss:b}).frame;
}
module.exports={frame,width:260};
