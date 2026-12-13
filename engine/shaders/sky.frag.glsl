precision ${sharedPrecision} float;
varying ${sharedPrecision} vec2 uv;
uniform vec3 fog;
uniform float day;
uniform float pitch;
uniform float heading;
uniform float time;
uniform float aspect;
uniform vec3 sunDir;
uniform float storm;
uniform float sunEnergy;
uniform float skyQuality;
uniform float flash;
/* @include:engine/materials/celestial.glsl */
float skyHash(vec2 p){
 p=fract(p*vec2(.1031,.11369));
 p+=dot(p,p.yx+19.19);
 return fract((p.x+p.y)*p.x);
}
float skyNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(skyHash(i),skyHash(i+vec2(1.,0.)),f.x),
   mix(skyHash(i+vec2(0.,1.)),skyHash(i+vec2(1.,1.)),f.x),f.y);
}
float cloudField(vec2 p){
 float n=skyNoise(p)*.59+skyNoise(p*2.03+vec2(9.3,2.7))*.29;
 if(skyQuality>.5)n+=skyNoise(p*4.09+vec2(3.7,8.2))*.12;
 else n+=.06;
 if(skyQuality>1.5)n=mix(n,skyNoise(p*8.13+vec2(1.9,4.1)),.07);
 return n;
}
float starField(vec3 d){
 // Stereographic upper hemisphere: stable in world directions, no screen-space stars.
 vec2 cell=d.xz/max(.5,1.+d.y)*92.;
 vec2 id=floor(cell),local=fract(cell);
 float seed=skyHash(id+vec2(7.3,13.7));
 vec2 center=vec2(skyHash(id+vec2(1.8,4.5)),skyHash(id+vec2(5.7,2.1)))*.62+.19;
 float radius=mix(.055,.13,skyHash(id+vec2(3.1,9.6)));
 float point=1.-smoothstep(radius*.35,radius,length(local-center));
 return step(.971,seed)*point*mix(.35,1.,skyHash(id+vec2(8.2,6.4)));
}
void main(){
 vec3 f=normalize(vec3(sin(heading)*cos(pitch),-sin(pitch),cos(heading)*cos(pitch)));
 vec3 r=normalize(cross(f,vec3(0.,1.,0.))),u=cross(r,f);
 vec3 d=normalize(f+r*uv.x*aspect*.637+u*uv.y*.637);
 float h=max(0.,d.y);
 vec3 col=celestialPalette(d,fog,day,storm,sunDir,sunEnergy);
 if(d.y>0.){
   float night=(1.-smoothstep(.15,.42,day));
   float sun=max(0.,dot(d,sunDir));
   float solarMask=smoothstep(-.02,.04,sunDir.y)*smoothstep(0.,.02,h);
   float solarDisc=smoothstep(.9985,.9995,sun);
   col+=vec3(1.,.79,.53)*sunEnergy*solarMask*(pow(sun,160.)*.13+solarDisc*.78);
   // The moon traverses the opposite hemisphere of the stylized sun orbit.
   vec3 moonDir=-sunDir;
   float moon=max(0.,dot(d,moonDir));
   float moonDisc=smoothstep(.9985,.9995,moon);
   vec3 moonRight=normalize(cross(vec3(0.,1.,0.),moonDir));
   vec3 moonUp=cross(moonDir,moonRight);
   vec2 mp=vec2(dot(d,moonRight),dot(d,moonUp))*25.;
   float maria=.78+.18*skyNoise(mp*3.+vec2(4.1,2.7));
   col+=vec3(.66,.77,.94)*night*smoothstep(-.015,.04,moonDir.y)*(pow(moon,110.)*.075+moonDisc*maria*.72);
   if(night>.015){
     float stars=starField(d);
     col+=vec3(.76,.84,1.)*stars*night*night*smoothstep(.045,.24,h)*(1.-moonDisc);
   }
   // A periodic drift (600 s) keeps the existing wrapped time continuous.
   float cycle=time*.0104719755;
   vec2 drift=vec2(sin(cycle),cos(cycle))*(.85+storm*.35);
   vec2 p=d.xz/(h+.24)*3.5+drift;
   float density=cloudField(p);
   float cover=mix(.53,.32,storm);
   float cloud=smoothstep(cover,cover+.20,density)*smoothstep(.012,.15,h);
   float sunSide=skyNoise(p+sunDir.xz*.15);
   float shade=smoothstep(.32,.76,density+(density-sunSide)*.22);
   float twilight=(1.-smoothstep(.08,.48,abs(sunDir.y)))*smoothstep(-.18,.04,sunDir.y);
   vec3 dark=mix(vec3(.36,.43,.53),vec3(.26,.30,.35),storm);
   vec3 bright=mix(vec3(.93,.94,.91),vec3(.62,.66,.70),storm);
   bright=mix(bright,vec3(1.,.60,.36),twilight*(1.-storm)*.70);
   vec3 cloudColor=mix(dark,bright,shade)*mix(.16,1.,smoothstep(.12,.85,day));
   cloudColor+=vec3(.15,.17,.20)*flash;
   if(skyQuality>1.5){
     vec2 highP=d.xz/(h+.35)*7.2+vec2(drift.y,-drift.x)*.48;
     float wisps=smoothstep(.64,.85,skyNoise(highP)*.68+skyNoise(highP*2.2)*.32);
     col=mix(col,bright*mix(.19,.90,day),wisps*(1.-storm)*smoothstep(.04,.25,h)*.28);
   }
   col=mix(col,cloudColor,cloud*.96);
 }
 gl_FragColor=vec4(clamp(col,0.,1.),1.);
}
