precision highp float;attribute vec3 aPos;attribute vec3 aNormal;attribute vec3 aColor;attribute vec2 aUV;attribute vec3 aNextPos;attribute vec3 aNextNormal;uniform float uMorph;uniform mat4 uLightVP;uniform ${sharedPrecision} float uTime;uniform ${sharedPrecision} float uVegetation;uniform ${sharedPrecision} float uFoliage;uniform ${sharedPrecision} float uWater;uniform ${sharedPrecision} float uStorm;uniform ${sharedPrecision} float uTerrain;varying ${sharedPrecision} vec4 vShadow;varying ${sharedPrecision} vec2 vUV;uniform mat4 uVP;uniform vec3 uOffset;uniform float uYaw;uniform float uScale;uniform ${sharedPrecision} vec3 uCam;varying ${sharedPrecision} vec3 vColor;varying ${sharedPrecision} vec3 vNorm;varying ${sharedPrecision} float vDist;varying ${sharedPrecision} vec3 vWorld;varying ${sharedPrecision} vec3 vLocal;varying ${sharedPrecision} float vMaterial;void main(){float c=cos(uYaw),s=sin(uYaw);vec3 q=mix(aPos,aNextPos,uMorph)*uScale;vec3 p=vec3(q.x*c+q.z*s,q.y,-q.x*s+q.z*c)+uOffset;vec3 an=mix(aNormal,aNextNormal,uMorph);vNorm=vec3(an.x*c+an.z*s,an.y,-an.x*s+an.z*c);float material=floor(aColor.r/2.);
float green=aColor.g;
if(material>5.5&&material<6.5)green-=floor(green/2.)*2.;
if(uVegetation>.5){
 if(uFoliage>.5){
   // U runs from branch root to leaf-card tip within each atlas half.
   float tip=clamp(fract(aUV.x*2.)*1.02,0.,1.);
   float strength=(.09+.13*uStorm)*tip*tip;
   float gust=sin(p.x*.31+p.z*.23+uTime*1.1);
   p.x+=strength*(gust+.24*sin(p.z*1.7+uTime*3.2));
   p.z+=strength*.53*cos(p.x*.43+p.z*.29+uTime*1.5);
 }else if(material>5.5&&material<6.5){
   float weight=floor(aColor.g/2.)*.5;
   float strength=(.10+.12*uStorm)*weight*weight;
   p.x+=strength*sin(p.x*.67+p.z*.39+uTime*2.0);
   p.z+=strength*.62*cos(p.z*.52+p.x*.31+uTime*1.7);
 }else if(material<.5&&aColor.g>aColor.r*1.12&&aColor.g>aColor.b*1.02){
   // Legacy non-rooted fallback vegetation.
   p.x+=sin(p.x*.7+p.z*.43+uTime*1.3)*.055;
   p.z+=cos(p.z*.6+uTime)*.028;
 }
}
if(uWater>.5){float depth=aColor.r*8.;float shore=smoothstep(.03,.40,depth);if(uWater<2.5){float wave=sin(p.x*.8+p.z*.55-uTime*1.6)+.42*sin(p.x*.34-p.z*.93+uTime*1.1);p.y+=wave*(.018+.019*uStorm)*shore;}}vShadow=uLightVP*vec4(p,1.);vMaterial=uTerrain>.5?-material/7.:material;vColor=vec3(aColor.r-material*2.,uTerrain>.5?aColor.g:green,aColor.b);vUV=aUV;vWorld=p;vLocal=q;vDist=distance(p,uCam);gl_Position=uVP*vec4(p,1.);}