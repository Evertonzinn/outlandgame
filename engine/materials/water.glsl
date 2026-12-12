// G03.06: analytic water shading with depth-dependent absorption.
// Sky reflection and visible bed are approximations, not a scene-color capture.
vec3 waterSky(vec3 ray){
 float h=clamp(ray.y,0.,1.);
 float day=smoothstep(.15,.86,uLight);
 vec3 zenith=mix(vec3(.018,.035,.085),vec3(.115,.31,.55),day);
 zenith=mix(zenith,mix(vec3(.045,.067,.11),vec3(.30,.36,.43),day),uStorm*.78);
 vec3 sky=mix(uFog,zenith,pow(clamp(h*1.7,0.,1.),.65));
 float sun=max(0.,dot(ray,uSun));
 sky+=vec3(1.,.77,.49)*uSunEnergy*pow(sun,22.)*.13;
 return pow(clamp(sky,vec3(0.),vec3(1.)),vec3(2.2));
}
vec3 waterColor(vec3 eye){
 float depth=clamp(vColor.r*8.,0.,8.);
 bool river=uWater>1.5,fall=uWater>2.5;
 vec2 q=vWorld.xz;
 float t=uTime;
 float detail=1.-smoothstep(18.,70.,vDist);
 float shore=smoothstep(.035,.48,depth);
 // The river flows toward increasing Z; use its centerline tangent.
 float slope=.175*cos(q.y*.025)+.201*cos(q.y*.067);
 vec2 flow=river?normalize(vec2(slope,1.)):normalize(vec2(.81,.59));
 vec2 across=vec2(flow.y,-flow.x);
 // River coordinates follow its centerline, avoiding world-origin-dependent phase.
 float center=132.+7.*sin(q.y*.025)+3.*sin(q.y*.067);
 float along=river?q.y:dot(q,flow),side=river?(q.x-center):dot(q,across);
 float speed=river?2.25:.76;
 float phaseA=along*2.2+side*.85-t*speed;
 float phaseB=side*3.1-along*.72+t*(river?1.5:.83);
 vec2 ripple=flow*cos(phaseA)*.075+across*cos(phaseB)*.048;
 if(uWaterQuality>.5&&detail>.01){
   ripple+=detail*(across*cos(side*7.2+along*1.1-t*2.4)*.025+
      flow*cos(along*5.6-side*1.5-t*3.1)*.024);
 }
 float agitation=1.+uStorm*.85;
 vec3 geometric=normalize(vNorm);
 if(geometric.y<0.)geometric=-geometric;
 vec3 n=normalize(geometric+vec3(ripple.x,0.,ripple.y)*agitation*mix(.22,1.,shore));
 float fresnel=.02+.98*pow(1.-clamp(dot(n,eye),0.,1.),5.);
 vec3 reflected=reflect(-eye,n);
 vec3 reflectedSky=waterSky(reflected);
 // Absorption distance is increased at grazing angles, with a bounded path.
 float path=min(12.,depth/max(.24,abs(dot(n,eye))));
 vec3 transmit=exp(-path*vec3(.70,.31,.20));
 float sediment=.5+.5*sin(q.x*1.7+sin(q.y*.97))*sin(q.y*1.33+sin(q.x*.61));
 vec3 bed=mix(vec3(.21,.17,.105),vec3(.33,.29,.19),sediment);
 if(uWaterQuality>.5&&detail>.01&&!fall){
   float caustic=pow(max(0.,.5+.5*sin(q.x*6.3+q.y*3.7-t*1.1)*sin(q.y*5.4-q.x*2.3+t*.9)),5.);
   bed+=vec3(.18,.22,.14)*caustic*detail*shore*(1.-smoothstep(.55,2.1,depth))*uSunEnergy;
 }
 vec3 deep=mix(vec3(.012,.071,.085),vec3(.025,.115,.095),river?.52:.18);
 vec3 body=bed*transmit+deep*(1.-transmit);
 body*=mix(.24,1.,uLight)*(1.-uStorm*.15);
 float vis=uSunEnergy>.015?visibility(geometric):1.;
 float glint=pow(max(0.,dot(reflected,uSun)),mix(78.,22.,uStorm));
 vec3 sunTint=mix(vec3(1.,.91,.76),vec3(1.,.64,.34),uSunWarm);
 vec3 color=mix(body,reflectedSky,fresnel*.90)+sunTint*glint*uSunEnergy*vis*1.35;
 // Broken foam along shallow edges; turbulence is strongest below the fall.
 float foamPattern=.5+.5*sin(side*8.2+sin(along*2.1-t*1.8))*sin(along*4.6-t*speed*1.9);
 float bankFoam=(1.-smoothstep(.07,.38,depth))*smoothstep(.48,.86,foamPattern)*.42;
 float rapids=river?exp(-abs(q.y+114.)*.30):0.;
 float stream=.5+.5*sin(side*7.4+sin(along*2.2-t*1.3))*sin(along*2.6-t*4.5);
 float streak=smoothstep(.68,.92,stream);
 float foam=max(bankFoam,rapids*(.10+.50*streak));
 if(fall){
   float curtain=.5+.5*sin(q.x*8.1+sin(vWorld.y*2.5+t*1.9));
   float down=.5+.5*sin(vWorld.y*4.6+t*6.1+sin(q.x*3.2));
   foam=max(foam,.40+.43*curtain*down);
 }
 if(uWaterQuality>1.5&&detail>.01&&!fall){
   float rain=sin(q.x*13.1+t*4.2)*sin(q.y*11.7-t*3.9);
   color+=vec3(.025,.032,.034)*max(0.,rain)*uStorm*detail;
 }
 vec3 foamColor=vec3(.67,.76,.73)*mix(.32,1.,uLight);
 color=mix(color,foamColor,clamp(foam,0.,.92));
 // Preserve nearby firelight without running the full solid-material BRDF.
 vec3 da=uTorchA.xyz-vWorld,db=uTorchB.xyz-vWorld;
 float la=max(0.,1.-length(da)/7.),lb=max(0.,1.-length(db)/7.);
 color+=vec3(.16,.075,.025)*(la*la*uTorchA.w+lb*lb*uTorchB.w);
 return color;
}
