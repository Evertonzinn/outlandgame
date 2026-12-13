// G03.08: display-space atmospheric palette, shared by sky and water.
// The horizon is exactly the world fog color. No fake terrain silhouettes.
vec3 celestialPalette(vec3 ray,vec3 horizon,float light,float rain,vec3 solarDir,float energy){
 float h=clamp(ray.y,0.,1.);
 float day=smoothstep(.15,.86,light);
 vec3 zenith=mix(vec3(.012,.023,.065),vec3(.105,.285,.53),day);
 zenith=mix(zenith,mix(vec3(.042,.061,.10),vec3(.29,.35,.43),day),rain*.80);
 float grad=pow(clamp(h*1.45,0.,1.),.68);
 vec3 color=mix(horizon,zenith,grad);
 float twilight=(1.-smoothstep(.07,.48,abs(solarDir.y)))*smoothstep(-.22,.025,solarDir.y)*(1.-rain*.76);
 float facing=max(0.,dot(ray,solarDir));
 float belt=grad*exp(-h*4.8);
 color+=vec3(.32,.105,.025)*twilight*belt*(.18+.82*pow(facing,3.));
 color+=vec3(.15,.052,.019)*twilight*belt*pow(max(0.,dot(ray,-solarDir)),2.);
 float halo=pow(facing,18.);
 color+=vec3(1.,.76,.45)*energy*halo*.12*smoothstep(0.,.045,h);
 return clamp(color,vec3(0.),vec3(1.));
}
