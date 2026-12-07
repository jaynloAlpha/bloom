// WebGL 1.0 GLSL ES. Dedicated programs share authored raster silhouettes;
// alpha remains the authority, so materials never become opaque rectangles.
const vertex=`attribute vec2 a_position;
varying vec2 v_uv;
void main(){v_uv=vec2(a_position.x*.5+.5,.5-a_position.y*.5);gl_Position=vec4(a_position,0.,1.);}`;
const header=`precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_image;
uniform vec4 u_rect;
uniform vec2 u_texel;
uniform vec3 u_tint;
uniform float u_time;
uniform float u_progress;
uniform float u_strength;
uniform float u_hit;
vec4 sampleCel(vec2 q){if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return vec4(0.);return texture2D(u_image,u_rect.xy+q*u_rect.zw);}
float noise(vec2 p){return fract(sin(dot(floor(p*48.),vec2(127.1,311.7)))*43758.5453);}
vec4 inkLight(vec2 q,vec4 base,float light){float a=base.a;
float edge=max(max(sampleCel(q+vec2(u_texel.x,0.)).a,sampleCel(q-vec2(u_texel.x,0.)).a),max(sampleCel(q+vec2(0.,u_texel.y)).a,sampleCel(q-vec2(0.,u_texel.y)).a));
vec3 rgb=base.rgb*(.92+.08*q.y);float sweep=pow(max(0.,1.-abs(fract(q.x*.55+q.y*.2-u_time*.23)*2.-1.)),9.);
rgb=mix(rgb,vec3(.75)+u_tint*.25,clamp(light+sweep*.24+u_hit*.32,0.,.62)*u_strength);
float rim=max(0.,edge-a);rgb=mix(rgb,u_tint,rim*.8);
float outline=max(a,rim*.72);float shadow=sampleCel(q-vec2(.012,.025)).a*.18;
float alpha=outline+shadow*(1.-outline);rgb=(rgb*outline+vec3(.12,.10,.09)*shadow*(1.-outline))/max(.001,alpha);
return vec4(rgb,alpha);}
`;
const boss=header+`void main(){vec2 q=v_uv;float pulse=sin(u_time*8.+q.y*9.)*.006*u_strength;q.x+=(q.x-.5)*pulse;vec4 b=sampleCel(q);vec4 outColor=inkLight(q,b,0.);float hatch=step(.93,fract((q.x+q.y)*55.))*step(q.x,.28);outColor.rgb*=1.-hatch*.07*u_strength;gl_FragColor=outColor;}`;
const ultimate=header+`void main(){vec2 q=v_uv,p=q-.5;float radius=length(p);float angle=sin(radius*15.-u_time*5.)*.035*u_strength*(1.-smoothstep(.1,.65,radius));float cs=cos(angle),sn=sin(angle);q=mat2(cs,-sn,sn,cs)*p+.5;
vec4 b=sampleCel(q);float sector=pow(max(0.,cos(atan(p.y,p.x)-u_time*2.)),12.)*.24;vec4 outColor=inkLight(q,b,sector);
float tail=1.-smoothstep(.78,1.,u_progress);float dissolve=smoothstep(1.-tail-.1,1.-tail+.1,noise(v_uv));if(u_progress>.78)outColor.a*=dissolve;outColor.rgb=mix(outColor.rgb,u_tint,.08*u_strength);gl_FragColor=outColor;}`;
const lane=header+`void main(){vec2 q=v_uv;vec4 b=sampleCel(q);float run=pow(max(0.,sin(q.y*18.-u_time*7.)),5.)*.25;gl_FragColor=inkLight(q,b,run);}`;
module.exports={vertex,fragments:{boss,ultimate,lane}};
