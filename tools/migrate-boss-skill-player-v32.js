const fs=require('node:fs'),path=require('node:path');const file=path.join(__dirname,'../src/render/boss-encounter-art.js');let text=fs.readFileSync(file,'utf8');
if(!text.includes("require('./boss-skill-player')")){
 const begin=text.indexOf('function pressureCore('),end=text.indexOf('function boss(',begin);if(begin<0||end<0)throw Error('Actor section not found');text=text.slice(0,begin)+text.slice(end);
 text=text.replace('pressureCore(c,0,12,s.gauge||0);',"require('./boss-skill-player').cel(r,b.kind,15,0,12,85);");
 text=text.replace("if(b.kind==='loofah-granny'&&s.phaseTwo){pressureCore(c,0,37,s.pressure);line(c,[[-46,5],[-36,15],[-42,29]],'#CE8B61',2);line(c,[[46,5],[36,15],[42,29]],'#CE8B61',2);}","if(b.kind==='loofah-granny'&&s.phaseTwo)require('./boss-skill-player').cel(r,b.kind,14,0,37,84);");
 text=text.replace(/if\(b\.kind==='vintage-car'\)for\(const side of\[-1,1\]\)if\(s\.broken\['tire'\+side\]\)\{[^\n]+\}/,"if(b.kind==='vintage-car')for(const side of[-1,1])if(s.broken['tire'+side])require('./boss-skill-player').cel(r,b.kind,1,side*60,48,48,30);");
 text=text.replace('if(response)responseArt(r,e,response);',"require('./boss-skill-player').cast(r,e);\n if(response)require('./boss-skill-player').response(r,e,response);");
 const cut=text.indexOf('function responseArt(');if(cut<0)throw Error('Skill section not found');text=text.slice(0,cut)+"const player=require('./boss-skill-player');\nmodule.exports={boss,pose,part:player.part,hazard:player.hazard,scenery:player.scenery};\n";
 for(const[name,next]of[['box','star'],['star','cel'],['arrow','pose']]){const a=text.indexOf('function '+name+'('),b=text.indexOf('function '+next+'(',a);if(a>=0&&b>a)text=text.slice(0,a)+text.slice(b);}
 fs.writeFileSync(file,text);
}
