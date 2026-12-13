// Architecture: explicit wood / masonry / roof / iron rather than color heuristics.
void architectureMaterial(inout vec3 base,inout vec3 n,out float rough,out float wetResponse){
 float kind=floor(vMaterial+.5);
 bool timber=kind<7.5,stone=kind>7.5&&kind<8.5,roof=kind>8.5&&kind<9.5;
 rough=timber?.87:stone?.91:roof?.79:.46;
 wetResponse=timber?.55:stone?.73:roof?.64:.30;
 vec3 q=vWorld;
 float detail=1.-smoothstep(18.,54.,vDist);
 float macro=sin(q.x*.43+q.z*.35+sin(q.y*.61));
 base*=1.+macro*(timber?.055:.035);
 if(kind>9.5){
   base*=.94+.06*sin(q.x*5.1+q.y*7.2+q.z*4.7);
   return;
 }
 if(uAssetsReady>.5&&detail>.005){
   vec2 p=abs(n.y)>.72?q.xz:vec2(abs(n.x)>.63?q.z:q.x,q.y);
   vec2 tile=timber?vec2(1.,1.):vec2(0.,1.);
   p*=timber?vec2(1.85,.58):roof?vec2(2.5,2.1):vec2(1.35,1.15);
   vec3 tex=surface(p,tile);
   float ref=timber?.34:.54;
   base*=mix(1.,clamp(lum(tex)/ref,.54,1.50),detail*(timber?.84:.73));
   if(uDetail>1.5&&vDist<25.){
     vec3 axis=abs(n.x)>.63?vec3(0.,0.,1.):vec3(1.,0.,0.);
     float strength=(timber?.85:stone?1.08:.64)*(1.-smoothstep(7.,25.,vDist));
     n=bump(n,normalTile(p,tile),strength,axis);
   }
 }
}
