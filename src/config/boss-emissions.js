// Normalized points inside the actual cropped actor cel, not world offsets.
// Pairs alternate hands/tires; four points follow a prop's authored four poses.
const p=(x,y,dx=0,dy=1)=>({uv:[x,y],direction:[dx,dy]});
module.exports={
 barista:{coffee:p(.30,.35,.12,1),refuse:[p(.18,.52,-.7,.7),p(.82,.52,.7,.7)],notes:p(.51,.64),turn:p(.51,.64),phaseTwo:null},
 'loofah-granny':{ladle:{frames:[p(.11,.12,-.3,1),p(.10,.32,-.3,1),p(.10,.15,-.3,1),p(.88,.60,.3,1)]},steam:[p(.24,.27,-.5,-.8),p(.78,.27,.5,-.8)],pressure:p(.52,.19,0,-1),phaseTwo:p(.52,.19,0,-1)},
 'trick-board':{stones:[p(.83,.61,.5,.8),p(.18,.55,-.5,.8)],waterfall:p(.52,.78),rules:[p(.23,.75,-.5,1),p(.81,.75,.5,1)],phaseTwo:[p(.23,.75,-.5,1),p(.81,.75,.5,1)]},
 'elegant-penguin':{'ice-step':p(.27,.84,.5,.8),sing:p(.52,.24,.2,1),stagefall:p(.56,.52,.7,.6),phaseTwo:p(.56,.52,.7,.6)},
 'roaring-sword':{shout:p(.49,.60),ban:p(.49,.60),cable:{frames:[p(.80,.80,.5,1),p(.86,.38,.5,1),p(.81,.12,.5,1),p(.84,.76,.5,1)]},phaseTwo:p(.49,.61)},
 'zipper-bun':{ingredients:p(.51,.64),stamp:p(.62,.69),zipper:p(.51,.59),phaseTwo:p(.51,.59)},
 'vintage-car':{drift:p(.10,.45,-.8,.4),lastlap:[p(.22,.74,-.3,1),p(.83,.72,.3,1)],engine:p(.67,.65,.4,1)},
 'city-bus':{landmark:p(.41,.31),camera:[p(.47,.26),p(.78,.30)],tourists:p(.51,.38)},
 'affirmation-sheep':{affirm:p(.47,.67),doubt:[p(.20,.51,-.6,1),p(.82,.51,.6,1)],trophy:[p(.21,.27,-.5,1),p(.81,.27,.5,1)],phaseTwo:p(.51,.40)},
 'emperor-seal':{money:p(.47,.15,.4,1),soldiers:[p(.15,.52,-.3,1),p(.85,.57,.3,1)],confirm:p(.51,.60)}
};


