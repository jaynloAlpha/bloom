const {acting,spin}=require('./giraffe-art-v40');
module.exports={giraffe_acting:acting,giraffe_spin:spin,
 giraffe_idle:{...acting,rows:4,frames:Array.from({length:16},(_,i)=>acting.frames[i%4])},
 giraffe_cast:{...acting,rows:4,frames:Array.from({length:16},(_,i)=>acting.frames[i<8?12+[0,1,2,3,2,1,0,1][i]:8+i%4])}
};
