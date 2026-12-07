// The ordinary volley's exact projectile count and damage mass. Used to make
// special manual attacks scale with the whole build, including extra companions.
function layout(game,profile){const run=game.run,active=require('./build-seal').effective(run),baseCount=Math.min(5,active.stats.projectiles),third=require('./depth-support').third(game),b=active.build;
 const suppressCadence=third&&(b['momentum-hammer']||b['momentum-pool']&&!run.depth?.store),thousand=b.thousand&&third&&!suppressCadence?2:0,crit=b.crit&&third&&!suppressCadence?1:0,glass=b.glass?2:0,glassAt=baseCount+thousand,seedAt=glassAt+glass,normalCount=baseCount+thousand+crit+glass+profile.seedStage;let mass=0;
 for(let i=0;i<normalCount;i++){const companion=i>=seedAt||b.glass&&i>=glassAt;mass+=companion?(i<seedAt?.45:.35):1;}return{baseCount,third,suppressCadence,normalCount,glassAt,seedAt,mass};
}
module.exports={layout};
