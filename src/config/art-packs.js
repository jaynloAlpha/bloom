// Each independently downloadable package stays below the project's 4 MiB limit.
const groups={
 stage:['stage','stage_motion','scene_ambience'], actors:['balloons','sling'], foundation:['status','utility'],
 elements:['fields','impacts','energy'], icons:['sigils','card_art','card_fx','card_tall_fx','rituals','ice_arrow','rift','arcana','hammer','rush_car'], capybara:['capybara'],
 giraffe:['giraffe_idle','giraffe_spin','giraffe_cast'], wildlife:['bear','enemies','carousel'],menagerie:['bat','menagerie']
};
groups.depthicons=['depth_icons'];groups.depthfx=['depth_fx'];
// Start two different package downloads, rather than two sheets of one package.
const core=['stage','balloons','sling','status','utility','stage_motion'];
const combat=['fields','impacts','sigils'];
const depth=['depth_icons','depth_fx','fusion_fx','fusion_legacy'];
// Cosmetic alpha materials always have the original cel as a fallback.
const cosmetic=['energy'];
const cards=['card_art','card_fx','card_tall_fx','rituals','ice_arrow','rift','arcana','hammer','rush_car',...combat];
const files={stage:'stage-v3.png',stage_motion:'stage-motion.png',balloons:'balloons-v3.png',sling:'sling-v12.png',status:'status-v3.png',utility:'utility-v3.png',fields:'fields-v3.png',impacts:'impacts-v3.png',sigils:'sigils-v3.png',capybara:'capybara-v3.png',giraffe_idle:'giraffe-idle-v3.png',giraffe_spin:'giraffe-spin-v3.png',giraffe_cast:'giraffe-cast-v3.png',bear:'bear-v6.png',enemies:'enemies-v6.png'};
files.bat='bat-v7.png';files.menagerie='menagerie-v7.png';
files.card_art='card-art-v9.png';
files.scene_ambience='scene-ambience-'+require('./boss-scenes').artVersion+'.png';
files.card_fx='card-fx-v31.png';
files.card_tall_fx='card-tall-fx-v10.png';
files.carousel='carousel-v11.png';files.rituals='rituals-v11.png';
files.ice_arrow='ice-arrow-v11.png';
groups.worlds=[];
for(const theme of require('./boss-scenes').themes){files[theme.sheet]=theme.file;if(theme.sheet!=='stage')groups.worlds.push(theme.sheet);}
files.energy='energy-v12.png';
for(const id of['rift','arcana','hammer','rush_car'])files[id]=id+'-v15.png';
files.depth_icons='depth-icons-v18.png';files.depth_fx='depth-fx-v18.png';
for(const [pack,spec]of Object.entries(require('./festival-art-packs'))){groups[pack]=[spec.id];files[spec.id]=spec.file;}
groups.lobbymascot.push('lobby_motion');files.lobby_motion='lobby-motion-v24.png';
const collection=['skin_art','relic_art','treasure_chest','treasure_fx','sling_glove'];
groups.treasure=collection;for(const id of collection)files[id]=id.split('_').join('-')+'-v27.png';files.lobby_icons='lobby-icons-v27.png';
files.skin_art='skin-art-v28.png';
files.relic_art='relic-art-v42.png';
groups.relicstage=['relic_stage'];files.relic_stage='relic-stage-v42.png';
files.sling_glove='sling-glove-v29.png';
for(const s of Object.values(require('./boss-skill-art'))){groups[s.pack].push(s.id);files[s.id]=s.file;}
groups.results=['result_victory','result_defeat'];files.result_victory='result-victory-v32.png';files.result_defeat='result-defeat-v32.png';
for(const n of[1,2,3])files['festival_'+n]='festival-'+n+'-v32.png';
groups.formations=['formation_a','formation_b'];files.formation_a='formation-a-v33.png';files.formation_b='formation-b-v33.png';cards.push(...groups.formations);
groups.lobbyicons.push('training_badge');files.training_badge='training-badge-v33.png';
for(const n of[4,5,6])files['festival_'+n]='festival-'+n+'-v33.png';
files.arcana='arcana-v33.png';files.rituals='rituals-v33.png';
groups.giraffe.push('giraffe_acting');
for(const id of ['giraffe_idle','giraffe_cast','giraffe_acting'])files[id]='giraffe-acting-v40.png';
files.giraffe_spin='giraffe-spin-v40.png';
groups.bosssummons=['boss_balloons_a','boss_balloons_b','boss_balloons_c','boss_lanes'];
for(const key of ['a','b','c'])files['boss_balloons_'+key]='boss-balloons-'+key+'-v37.png';files.boss_lanes='boss-lanes-v37.png';
groups.terminals=['terminal_a','terminal_b','terminal_c'];for(const key of['a','b','c'])files['terminal_'+key]='terminal-'+key+'-v38.png';
for(const[kind,s]of Object.entries(require('./boss-skill-art')))files[s.id]='props-'+kind+'-v38.png';
function group(id){return Object.keys(groups).find(key=>groups[key].includes(id));}
function image(id){return 'art/'+group(id)+'/'+files[id];}
function pathFor(file){const id=Object.keys(files).find(id=>file.endsWith(files[id]));if(!id)throw new Error('Unknown art: '+file);return image(id);}
function apply(sheets){for(const [id,spec]of Object.entries(sheets)){spec.image=image(id);spec.pack=group(id);}return sheets;}
module.exports={groups,core,combat,cosmetic,cards,depth,collection,group,image,pathFor,apply};
