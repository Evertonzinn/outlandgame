precision ${sharedPrecision} float;varying ${sharedPrecision} vec2 vUV;uniform sampler2D uTexture;uniform float uUseTexture;uniform float uMetallic;uniform float uRoughness;uniform float uExposure;uniform sampler2D uSurface;uniform sampler2D uNormalAtlas;uniform float uDetail;uniform vec4 uContact;uniform float uContactHeight;uniform vec4 uContactOthers[2];uniform float uSunWarm;uniform float uSunEnergy;uniform vec4 uAtmosphere;uniform vec3 uAtmosphereCamShadow;uniform sampler2D uTailor;uniform float uTailorReady;uniform vec4 uTorchA;uniform vec4 uTorchB;uniform ${sharedPrecision} float uStorm;uniform sampler2D uLeaves;uniform ${sharedPrecision} float uTerrain;uniform float uFire;uniform ${sharedPrecision} float uFoliage;uniform float uAssetsReady;varying ${sharedPrecision} vec3 vColor;varying ${sharedPrecision} vec3 vNorm;varying ${sharedPrecision} float vDist;varying ${sharedPrecision} vec3 vWorld;varying ${sharedPrecision} vec3 vLocal;varying ${sharedPrecision} float vMaterial;uniform vec3 uFog;uniform float uLight;uniform vec3 uSun;uniform float uFar;uniform ${sharedPrecision} float uTime;uniform ${sharedPrecision} float uWater;uniform ${sharedPrecision} float uVegetation;uniform sampler2D uShadowMap;uniform float uShadowPass;uniform float uShadowEnabled;uniform float uShadowTexel;varying ${sharedPrecision} vec4 vShadow;uniform ${sharedPrecision} vec3 uCam;float terrain(vec2 p){float x=p.x,z=p.y;float h=2.6+2.1*sin(x*.031)*cos(z*.026)+1.25*sin((x+z)*.075)+.6*cos(z*.17)*sin(x*.11);vec2 l=(p-vec2(-52.,-65.))*vec2(.83,1.);return h-8.*exp(-dot(l,l)/620.);}
// Nine-tap weighted PCF; use geometric normals, not material micro-relief,
// for depth bias. Fade at the map border to avoid hard shadow boundaries.
float visibility(vec3 n){
 if(uShadowEnabled<.5)return 1.;
 vec3 p=vShadow.xyz/vShadow.w*.5+.5;
 if(p.x<0.||p.y<0.||p.x>1.||p.y>1.||p.z>1.||p.z<0.)return 1.;
 float edge=min(min(p.x,1.-p.x),min(p.y,1.-p.y));
 float fade=smoothstep(.015,.13,edge);
 if(fade<=0.)return 1.;
 float slope=1.-clamp(abs(dot(n,uSun)),0.,1.);
 float bias=.00043+.00105*slope;
 float spacing=uShadowTexel*(1.+uStorm*.35),sum=0.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
   vec2 uv=clamp(p.xy+vec2(float(x),float(y))*spacing,vec2(.001),vec2(.999));
   vec2 rg=texture2D(uShadowMap,uv).rg;
   float depth=rg.x+rg.y/255.;
   float w=(2.-abs(float(x)))*(2.-abs(float(y)));
   sum+=w*(p.z-bias<=depth?1.:.19);
 }
 return mix(1.,sum/16.,fade);
}
vec3 surface(vec2 p,vec2 tile){return texture2D(uSurface,(tile+(.015+.97*fract(p)))*.5).rgb;}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 normalTile(vec2 p,vec2 tile){return texture2D(uNormalAtlas,(tile+(.015+.97*fract(p)))*.5).rgb*2.-1.;}
vec3 bump(vec3 n,vec3 detail,float strength,vec3 axis){vec3 t=axis-n*dot(axis,n);t=normalize(t+vec3(.00001,.00001,.00001));vec3 b=normalize(cross(n,t));vec3 align=abs(n.y)>.70?vec3(0.,0.,1.):vec3(0.,1.,0.);if(dot(b,align)<0.)b=-b;return normalize(n+(t*detail.x+b*detail.y)*strength);}
float softContact(vec2 center,float radius,float opacity){
 if(opacity<=.001)return 0.;
 vec2 offset=(vWorld.xz-center)/max(.25,radius);
 float dd=dot(offset,offset);
 return (.74*exp(-dd*3.2)+.26*exp(-dd*.95))*opacity;
}
vec3 filmic(vec3 x){x=max(x,vec3(0.));return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}

/* @include:engine/materials/brdf.glsl */
/* @include:engine/materials/terrain.glsl */
/* @include:engine/materials/atmosphere.glsl */
void main(){if(uFire>.5){gl_FragColor=vec4(vColor,1.);return;}vec4 leaf=vec4(1.);if(uFoliage>.5){leaf=texture2D(uLeaves,vUV);if(leaf.a<.38)discard;}if(uShadowPass>.5){vec2 depthRG=fract(min(gl_FragCoord.z,.99998)*vec2(1.,255.));depthRG.x-=depthRG.y/255.;gl_FragColor=vec4(depthRG,0.,1.);return;}vec3 geometricNormal=normalize(vNorm);vec3 n=geometricNormal;vec3 base=vColor;float naturalRough=-1.;float wetResponse=0.;
if(uFoliage>.5){base=leaf.rgb*vColor; n=normalize(mix(n,vec3(0.,1.,0.),vUV.x<.5?.45:.58));naturalRough=.93;wetResponse=.24;}
else if(vMaterial>5.5&&vMaterial<6.5){n=normalize(mix(n,vec3(0.,1.,0.),.76));naturalRough=.96;wetResponse=.30;}
else if(uUseTexture>.5){if(uUseTexture<1.5)base*=pow(texture2D(uTexture,vUV).rgb,vec3(2.2));}
else if(vMaterial>4.5&&vMaterial<5.5){naturalRockMaterial(base,n,naturalRough,wetResponse);}
else if(uTerrain>.5&&uWater<.5){terrainMaterial(base,n,naturalRough,wetResponse);}
else if(vMaterial>.5){
 float material=floor(vMaterial+.5);vec2 tile=vec2(mod(material-1.,2.),floor((material-1.)*.5));
 vec2 uv=vec2(abs(n.x)>.65?vLocal.z:vLocal.x,vLocal.y);if(abs(n.y)>.72)uv=vLocal.xz;
 float detail=1.-smoothstep(7.,22.,vDist);if(uTailorReady>.5){float sample=texture2D(uTailor,(tile+.015+.97*fract(uv*vec2(2.5,3.5)))*.5).r;float ref=material<1.5?.66:material<2.5?.59:material<3.5?.56:.70;base*=mix(1.,clamp(sample/ref,.60,1.5),detail*.9);if(uDetail>1.5&&vDist<12.){vec2 atlasUV=(tile+.015+.97*fract(uv*vec2(2.5,3.5)))*.5;vec2 lo=(tile+.014)*.5,hi=(tile+.986)*.5;float sx=texture2D(uTailor,clamp(atlasUV+vec2(.00195,0.),lo,hi)).r;float sy=texture2D(uTailor,clamp(atlasUV+vec2(0.,.00195),lo,hi)).r;float str=material>3.5?.42:material<1.5?.26:.68;n=bump(n,vec3((sample-sx)*2.,(sample-sy)*2.,1.),str*(1.-smoothstep(5.,12.,vDist)),abs(n.x)>.65?vec3(0.,0.,1.):vec3(1.,0.,0.));}}
}
else if(uAssetsReady>.5&&uWater<.5){
 float detail=1.-smoothstep(32.,83.,vDist);vec3 tex;
 {vec2 p=vec2(abs(n.x)>.63?vLocal.z:vLocal.x,vLocal.y);if(abs(n.y)>.7)p=vLocal.xz;float green=step(vColor.r*1.12,vColor.g)*step(vColor.b*1.04,vColor.g);float wood=step(vColor.g*1.12,vColor.r)*step(vColor.b*1.09,vColor.g);vec2 tile=green>.5?vec2(0.,0.):wood>.5?vec2(1.,1.):vec2(0.,1.);tex=surface(p*vec2(1.6,.75),tile);float avg=wood>.5?.34:green>.5?.43:.54;base*=mix(1.,clamp(lum(tex)/avg,.50,1.62),.78*detail);if(uDetail>1.5&&vDist<25.){vec3 nm=normalTile(p*vec2(1.6,.75),tile);vec3 axis=abs(n.x)>.63?vec3(0.,0.,1.):vec3(1.,0.,0.);n=bump(n,nm,.85*(1.-smoothstep(8.,25.,vDist)),axis);}}
}
// Work in linear light; derive the hemisphere after material normal perturbation.
if(uUseTexture<.5||uFoliage>.5)base=pow(max(base,vec3(0.)),vec3(2.2));
float hemi=clamp(n.y*.5+.5,0.,1.);
vec3 sunTint=mix(vec3(1.04,1.00,.91),vec3(1.38,.83,.45),uSunWarm);
sunTint=mix(sunTint,vec3(.91,.96,1.04),uStorm*.58);
vec3 skyNight=vec3(.105,.15,.24),skyDay=vec3(.35,.42,.50);
vec3 skyFill=mix(skyNight,skyDay,uLight);
vec3 groundFill=mix(vec3(.045,.052,.073),vec3(.15,.135,.105),uLight);
skyFill=mix(skyFill,vec3(.29,.33,.37)*mix(.45,1.,uLight),uStorm*.6);
vec3 ambient=mix(groundFill,skyFill,hemi);
vec3 eyeDir=normalize(uCam-vWorld);
float rough=vMaterial>3.5?.30:(vMaterial>2.5?.75:(vMaterial>.5?.84:uRoughness));
if(naturalRough>=0.){
 float wet=clamp(uStorm*wetResponse,0.,1.);
 rough=mix(naturalRough,max(.40,naturalRough*.57),wet);
 base*=mix(1.,.73,wet);
}else rough=mix(rough,rough*.48,uStorm*.7);
float metallic=vMaterial>4.5?0.:vMaterial>3.5?.58:uMetallic;
// GGX already provides the cosine term; do not add a second diffuse lobe.
float vis=uSunEnergy>.015?visibility(geometricNormal):1.;
vec3 direct=directBRDF(base,n,eyeDir,uSun,rough,metallic);
// Terrain AO is baked in a decoded vertex value; do not darken direct sunlight twice.
float ao=uTerrain>.5?1.-clamp(-vMaterial,0.,1.)*.42:1.;
float skyOcclusion=mix(1.,mix(.88,1.,vis),clamp(uSunEnergy,0.,1.));
vec3 color=base*(ambient*ao*skyOcclusion+vec3(.018))*(1.-metallic*.65)+direct*sunTint*1.62*uSunEnergy*vis;
if(uFoliage>.5||vMaterial>5.5&&vMaterial<6.5){
 float transmission=max(0.,dot(-n,uSun)+.45);
 float thin=uFoliage>.5?mix(.7,1.,step(.5,vUV.x)):.76;
 color+=base*vec3(.25,.35,.10)*uSunEnergy*transmission*thin*mix(.5,1.,vis);
}
float mottled=sin(vWorld.x*.71+sin(vWorld.z*.91))*sin(vWorld.z*.82+sin(vWorld.x*.63));
color*=1.+mottled*.06;
float rim=pow(1.-max(0.,dot(eyeDir,n)),3.);
color+=base*skyFill*rim*.10;
if(vMaterial>.5&&vMaterial<4.5)color*=mix(.82,1.,smoothstep(.04,.38,vLocal.y));
if(uWater<.5&&vDist<26.){
 float contact=0.;
 bool groundSurface=uTerrain>.5;
 bool lowVegetation=vMaterial>5.5&&vMaterial<6.5;
 bool floorSurface=uFoliage<.5&&uVegetation<.5&&vMaterial<.5&&geometricNormal.y>.65;
 if(groundSurface||lowVegetation||floorSurface){
   float vertical=1.-smoothstep(.14,groundSurface||lowVegetation?.65:.28,abs(vWorld.y-uContactHeight));
   contact=softContact(uContact.xz,uContact.y,uContact.w)*vertical;
   if(groundSurface||lowVegetation){
     for(int i=0;i<2;i++){
       vec4 c=uContactOthers[i];
       contact=max(contact,softContact(c.xy,c.z,c.w));
     }
   }
 }
 color*=1.-min(1.,contact)*.36;
}
if(uWater>.5){float wave=sin(vWorld.x*2.8+vWorld.z*1.55+uTime*1.6)+sin(vWorld.z*3.2-vWorld.x*1.34-uTime*1.15);vec3 wn=normalize(vec3(.08*cos(vWorld.x*2.8+vWorld.z*1.55+uTime*1.6)+.04*sin(vWorld.z*7.),1.,.11*cos(vWorld.z*3.2-vWorld.x*1.34-uTime*1.15)+.04*sin(vWorld.x*6.)));vec3 eye=normalize(uCam-vWorld);float fres=pow(1.-clamp(dot(eye,wn),0.,1.),3.);float glint=pow(max(0.,dot(reflect(-uSun,wn),eye)),35.);float rx=132.+7.*sin(vWorld.z*.025)+3.*sin(vWorld.z*.067);float rw=(4.1+.65*sin(vWorld.z*.042))*clamp(min(vWorld.z+152.,152.-vWorld.z)/8.,0.,1.);float depth=uWater>1.5?max(0.,rw-abs(vWorld.x-rx))*.38:max(0.,.25-terrain(vWorld.xz));vec3 water=mix(vec3(.095,.27,.20),vec3(.012,.065,.105),clamp(depth/5.,0.,1.));float foam=(1.-smoothstep(.03,.42,depth))*(.5+.5*sin(vWorld.x*4.+vWorld.z*3.+uTime*2.));vec3 reflected=reflect(-eye,wn);vec3 skyColor=mix(pow(uFog,vec3(2.2)),vec3(.045,.17,.33)*max(.13,uLight),smoothstep(0.,.75,reflected.y));color=mix(water*(.25+.75*uLight),skyColor,.05+.86*fres)+sunTint*glint*uSunEnergy*1.4+wave*.009+foam*.19;if(uWater>1.5){float flow=sin(vWorld.x*10.+sin(vWorld.z*2.-uTime*2.))+sin(vWorld.z*2.3-uTime*5.+sin(vWorld.x*3.));float streak=smoothstep(1.1,1.92,flow);float rapid=uWater>2.5?1.:exp(-abs(vWorld.z+114.)*.34);color+=vec3(.33,.43,.43)*(streak*.14+rapid*(.26+.36*streak));}}vec3 da=uTorchA.xyz-vWorld,db=uTorchB.xyz-vWorld;float la=max(0.,1.-length(da)/7.),lb=max(0.,1.-length(db)/7.);float lightLocal=la*la*uTorchA.w*(.30+.70*max(0.,dot(n,da/max(.01,length(da)))))+lb*lb*uTorchB.w*(.30+.70*max(0.,dot(n,db/max(.01,length(db)))));color+=base*vec3(2.2,1.15,.40)*lightLocal;float f=atmosphericFog();color=filmic(color*uExposure);float highlight=smoothstep(.58,1.,max(color.r,max(color.g,color.b)));color=mix(color,vec3(lum(color)),highlight*.09);vec3 fogLinear=pow(max(uFog,vec3(0.)),vec3(2.2));color=mix(color,fogLinear,f);color+=atmosphericScattering(eyeDir,f);gl_FragColor=vec4(pow(clamp(color,vec3(0.),vec3(1.)),vec3(1./2.2)),1.);}