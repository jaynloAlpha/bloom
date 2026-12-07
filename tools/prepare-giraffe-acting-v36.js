// All twenty cels come from the same reviewed four-leg revision. No fallback
// to the v35 source whose other rows still contained a fifth dangling hoof.
const main=()=>require('./prepare-giraffe-acting-v35').main({version:36,sources:[{name:'four-legs-v36',file:'vfx/sources/boss-acting-v36/giraffe-four-legs-v36-final.png'}]});
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});module.exports={main};
