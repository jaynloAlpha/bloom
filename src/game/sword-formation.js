// Each .22s stroke locks its direction. Successive strokes advance around the
// circle; individual energy lances extend straight rather than sweeping arcs.
const period=.22;
function pose(age,radius){
 const beat=Math.floor(Math.max(0,age)/period),phase=(Math.max(0,age)-beat*period)/period;
 return{angle:beat*period*5,phase,radius};
}
module.exports={period,pose};
