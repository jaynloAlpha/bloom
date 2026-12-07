const path=require('node:path');
module.exports=function(){
  const candidates=[process.env.SHARP_MODULE,'sharp',process.env.USERPROFILE&&path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp')].filter(Boolean);
  for(const name of candidates){try{return require(name);}catch(error){if(error.code!=='MODULE_NOT_FOUND')throw error;}}
  throw Error('Image packaging requires sharp. Install the project devDependencies, or set SHARP_MODULE to an installed sharp module.');
};
