precision ${sharedPrecision} float;varying ${sharedPrecision} vec2 uv;uniform vec3 fog;uniform float day;uniform float pitch;uniform float heading;uniform float time;uniform float aspect;uniform vec3 sunDir;uniform float storm;uniform float sunEnergy;
float hash(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.52+noise(p*2.07)*.27+noise(p*4.13)*.14+noise(p*8.22)*.07;}
void main(){vec3 f=normalize(vec3(sin(heading)*cos(pitch),-sin(pitch),cos(heading)*cos(pitch)));vec3 r=normalize(cross(f,vec3(0.,1.,0.))),u=cross(r,f);vec3 d=normalize(f+r*uv.x*aspect*.637+u*uv.y*.637);float h=max(0.,d.y);float daylight=smoothstep(.15,.86,day);
vec3 zenith=mix(vec3(.018,.035,.085),vec3(.115,.31,.55),daylight);
zenith=mix(zenith,mix(vec3(.045,.067,.11),vec3(.30,.36,.43),daylight),storm*.78);
float grad=pow(clamp(h*1.7,0.,1.),.65);
vec3 col=mix(fog,zenith,grad);
float sun=max(0.,dot(d,sunDir));
float dusk=(1.-smoothstep(.08,.48,abs(sunDir.y)))*smoothstep(-.18,.04,sunDir.y)*(1.-storm*.65);
col=mix(col,vec3(.82,.45,.24),dusk*pow(1.-clamp(h,0.,1.),3.)*pow(sun,4.)*grad*.6);
float disc=smoothstep(.99975,.99991,sun);
col+=vec3(1.,.77,.49)*sunEnergy*(pow(sun,22.)*.13+pow(sun,180.)*.16+disc*.82);vec3 moonDir=normalize(vec3(-sunDir.x,.48,-sunDir.z));float moon=max(0.,dot(d,moonDir));float night=(1.-smoothstep(.15,.40,day))*(1.-storm*.75);col+=night*vec3(.62,.74,.92)*(pow(moon,120.)*.11+smoothstep(.99945,.9998,moon)*.78);if(d.y>.015){vec2 p=d.xz/(h+.25)*2.8+vec2(time*.013,time*.005);float n=fbm(p),a=smoothstep(mix(.49,.36,storm),mix(.72,.65,storm),n)*smoothstep(.015,.16,h);float edge=fbm(p+sunDir.xz*.10);vec3 cloud=mix(vec3(.38,.43,.48),vec3(.94,.89,.78),smoothstep(.43,.71,n+(n-edge)*.9));cloud=mix(cloud,vec3(.89,.46,.25),dusk*.5);cloud=mix(cloud,vec3(.38,.43,.49),storm*.7);col=mix(col,cloud*mix(.15,1.,day),a*.88);}float star=step(.998,hash(floor(d.xz*280.)));col+=star*night*pow(1.-day,3.)*smoothstep(.1,.5,h)*(1.-storm*.7);gl_FragColor=vec4(clamp(col,0.,1.),1.);}