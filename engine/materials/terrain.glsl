// G03.02 — spatial material weights and relief, independent of collision geometry.
// Continuous world coordinates prevent chunk seams; no time-driven noise.
vec2 terrainWarp(vec2 q){
 return vec2(sin(q.y*.61+sin(q.x*.24)),sin(q.x*.57+sin(q.y*.21)));
}
void terrainMaterial(inout vec3 base,inout vec3 n,out float rough,out float wetResponse){
 vec2 q=vWorld.xz;
 float macro=sin(q.x*.079+sin(q.y*.061))*cos(q.y*.083+sin(q.x*.051));
 float patch=sin(q.x*.39+sin(q.y*.27))*sin(q.y*.31+sin(q.x*.17));
 float edge=.27*patch+.13*macro;
 float mainPath=(1.-smoothstep(1.65,3.15,abs(q.x-(.3*q.y+5.+5.*sin(q.y*.045)))+edge))
   *smoothstep(-101.,-98.,q.y)*(1.-smoothstep(28.,31.,q.y));
 float trail=(1.-smoothstep(1.15,2.75,abs(q.x-(1.07*q.y+3.2*sin(q.y*.12)))+edge))
   *smoothstep(0.,3.,q.y)*(1.-smoothstep(65.,68.,q.y));
 float path=max(mainPath,trail);
 float village=1.-smoothstep(8.,17.,length(q-vec2(74.,67.)));
 float rx=132.+7.*sin(q.y*.025)+3.*sin(q.y*.067);
 float rw=(4.1+.65*sin(q.y*.042))*clamp(min(q.y+152.,152.-q.y)/8.,0.,1.);
 float bank=(1.-smoothstep(rw+.6,rw+2.5,abs(q.x-rx)+edge))*smoothstep(0.,1.,rw);
 float sand=max(1.-smoothstep(.35,.85,vWorld.y+edge*.25),bank);
 float stone=max(smoothstep(12.,19.,vWorld.y+patch*.8),1.-smoothstep(.48,.74,n.y+patch*.06));
 float crypt=(1.-smoothstep(8.,10.,abs(q.x+128.)))*(1.-smoothstep(12.,14.,abs(q.y-48.)));
 float snow=smoothstep(19.5,21.5,vWorld.y);
 float exposed=smoothstep(.38,.90,patch+macro*.23)*.42;
 float dirt=clamp(max(max(path,sand),max(village*.83,exposed)),0.,1.);
 stone=clamp(max(stone*(1.-path*.65)*(1.-sand*.8),crypt*.9),0.,1.);
 vec3 weights=vec3((1.-dirt)*(1.-stone),dirt*(1.-stone),stone);
 // Preserve vertex tint (regional palette and baked occlusion) instead of replacing it.
 vec3 grassTint=mix(vec3(.94,1.04,.88),vec3(1.06,.98,.86),macro*.5+.5);
 vec3 dirtTint=mix(vec3(.99,.94,.86),vec3(1.05,1.02,.91),sand);
 vec3 rockTint=mix(vec3(.94,.99,1.03),vec3(1.03,1.01,.93),patch*.5+.5);
 vec3 materialTint=grassTint*weights.x+dirtTint*weights.y+rockTint*weights.z;
 base*=mix(materialTint,vec3(1.),snow*.82)*(1.+macro*.09+patch*.06);
 rough=dot(weights,vec3(.94,.86,.77));
 rough=mix(rough,.72,path*.45);
 wetResponse=dot(weights,vec3(.35,.88,.68))*(1.-snow*.8);
 float detail=1.-smoothstep(25.,80.,vDist);
 if(uAssetsReady>.5&&detail>.005){
   vec2 warped=q+terrainWarp(q)*.21;
   vec2 pg=warped*.92,pd=warped*.76,pr=warped*.61;
   vec3 g=surface(pg,vec2(0.,0.)),d=surface(pd,vec2(1.,0.)),r=surface(pr,vec2(0.,1.));
   float gv=clamp(lum(g)/.43,.48,1.55),dv=clamp(lum(d)/.43,.50,1.50),rv=clamp(lum(r)/.54,.48,1.50);
   float mask=dot(weights,vec3(gv,dv,rv));
   base*=mix(1.,mask,detail*mix(.86,.32,snow));
   // Micro hue contrast without adding texture fetches or changing regional color.
   vec3 tex=g*weights.x+d*weights.y+r*weights.z;
   vec3 chroma=tex/max(.17,lum(tex));
   base*=mix(vec3(1.),clamp(chroma,vec3(.78),vec3(1.24)),detail*.26*(1.-snow));
   if(uDetail>.5&&vDist<42.){
     vec3 nm=normalTile(pg,vec2(0.,0.))*weights.x+
       normalTile(pd,vec2(1.,0.))*weights.y+normalTile(pr,vec2(0.,1.))*weights.z;
     float strength=dot(weights,vec3(.84,1.10,1.36))*(1.-smoothstep(12.,42.,vDist));
     n=bump(n,nm,strength*mix(1.,.42,snow),vec3(1.,0.,0.));
   }
 }
}
void naturalRockMaterial(inout vec3 base,inout vec3 n,out float rough,out float wetResponse){
 vec3 q=vWorld;
 float band=sin(q.y*5.2+q.x*.83+sin(q.z*1.1)*.75);
 float mineral=sin(q.x*1.7+sin(q.z*.9))*sin(q.z*1.3+q.y*.8);
 base*=mix(vec3(.85,.88,.91),vec3(1.10,1.04,.92),mineral*.5+.5);
 base*=1.-.11*smoothstep(.84,.98,band);
 rough=.79+mineral*.07;wetResponse=.72;
 float detail=1.-smoothstep(10.,34.,vDist);
 if(uAssetsReady>.5&&detail>.005){
   vec2 p=abs(n.y)>.68?q.xz:vec2(abs(n.x)>.63?q.z:q.x,q.y);
   p*=vec2(1.15,.83);
   vec3 tex=surface(p,vec2(0.,1.));
   base*=mix(1.,clamp(lum(tex)/.54,.46,1.56),detail*.85);
   if(uDetail>1.5&&vDist<25.){
     vec3 axis=abs(n.x)>.63?vec3(0.,0.,1.):vec3(1.,0.,0.);
     n=bump(n,normalTile(p,vec2(0.,1.)),1.25*(1.-smoothstep(7.,25.,vDist)),axis);
   }
 }
}
