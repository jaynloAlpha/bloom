// Authoring UVs in each complete skin cel. Forks deliberately differ in shape.
const rigs={
 classic:{left:[.25,.075],right:[.85,.075]},
 ember:{left:[.235,.25],right:[.82,.25]},
 frost:{left:[.20,.285],right:[.86,.285]},
 jade:{left:[.17,.28],right:[.82,.28]},
 violet:{left:[.15,.245],right:[.85,.245]},
 gold:{left:[.22,.30],right:[.82,.30]},
 storm:{left:[.26,.255],right:[.80,.255]},
 solar:{left:[.22,.285],right:[.81,.285]},
 lunar:{left:[.18,.265],right:[.82,.265]},
 seraph:{left:[.23,.26],right:[.80,.26]}
};
const rect={x:-105,y:-220,w:210,h:220};
const point=uv=>({x:rect.x+uv[0]*rect.w,y:rect.y+uv[1]*rect.h});
const get=id=>rigs[id]||rigs.classic;
module.exports={rigs,rect,point,get};
