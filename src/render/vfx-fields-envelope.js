const { smooth }=require('./vfx-shapes');
const art=require('../config/vfx');
function envelope(f){const age=f.age===undefined?f.total-f.life:f.age;return{age,enter:smooth(age/art.field.enter),fade:smooth(f.life/art.field.exit)};}
module.exports={envelope};
