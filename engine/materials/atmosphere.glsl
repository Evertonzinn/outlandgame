// G03.05: approximate height-dependent optical depth and solar in-scattering.
// No volume textures, post-processing buffers or full-screen extra pass.
float atmosphericFog(){
 float distanceToSurface=max(0.,vDist);
 float middle=(uCam.y+vWorld.y)*.5;
 float falloff=uAtmosphere.z;
 float lowAir=(exp(-max(0.,uCam.y)*falloff)+4.*exp(-max(0.,middle)*falloff)+exp(-max(0.,vWorld.y)*falloff))/6.;
 float rangeFog=pow(distanceToSurface/max(uFar*.96,1.),1.65)*(.82+uStorm*.88);
 float groundFog=max(0.,distanceToSurface-4.)*uAtmosphere.x*lowAir;
 if(uAtmosphere.w>.5)rangeFog*=.65;
 return min(.94,1.-exp(-min(5.,rangeFog+groundFog)));
}
float airVisibility(vec3 p){
 float edge=min(min(p.x,1.-p.x),min(p.y,1.-p.y));
 if(edge<=0.||p.z<=0.||p.z>=1.)return 1.;
 vec2 rg=texture2D(uShadowMap,p.xy).rg;
 float depth=rg.x+rg.y/255.;
 float lit=p.z-.0012<=depth?1.:0.;
 return mix(1.,lit,smoothstep(.015,.13,edge));
}
vec3 atmosphericScattering(vec3 eyeDir,float fogAmount){
 if(uAtmosphere.y<=.001||uShadowEnabled<.5||uSunEnergy<=.015||vDist<4.||uAtmosphere.w>.5)return vec3(0.);
 float rayLength=min(vDist,34.);
 vec3 endpoint=vShadow.xyz/vShadow.w*.5+.5;
 float sum=0.;
 // Three fixed samples; integrate only the first 34 m of the camera ray.
 for(int i=0;i<3;i++){
   float t=(float(i)+.5)/3.*rayLength/max(vDist,.01);
   vec3 p=mix(uAtmosphereCamShadow,endpoint,t);
   float altitude=max(0.,mix(uCam.y,vWorld.y,t));
   sum+=airVisibility(p)*exp(-altitude*uAtmosphere.z);
 }
 float forward=max(0.,dot(-eyeDir,uSun));
 float phase=.22+.78*pow(forward,7.);
 float optical=1.-exp(-rayLength*(.012+uAtmosphere.x*2.8));
 float strength=uAtmosphere.y*uSunEnergy*phase*optical*(sum/3.)*(1.-fogAmount*.55);
 vec3 tint=mix(vec3(.66,.75,.84),vec3(.91,.60,.30),uSunWarm);
 return tint*strength;
}
