// GGX distribution, Schlick Fresnel, correlated roughness approximation.
// Clamp roughness/denominators for the mediump fallback. Albedo is linear here.
vec3 directBRDF(vec3 albedo,vec3 n,vec3 v,vec3 light,float rough,float metal){
 vec3 h=normalize(v+light);float nl=max(dot(n,light),0.),nv=max(dot(n,v),.001),nh=max(dot(n,h),0.),vh=max(dot(v,h),0.);
 float a=max(.18,rough);a*=a;float a2=a*a;float d=nh*nh*(a2-1.)+1.;float distribution=a2/max(.00002,3.141593*d*d);
 float k=(rough+1.)*(rough+1.)*.125;float geometry=nv/(nv*(1.-k)+k)*nl/max(.001,nl*(1.-k)+k);
 vec3 f0=mix(vec3(.04),albedo,metal),f=f0+(1.-f0)*pow(1.-vh,5.);
 vec3 spec=distribution*geometry*f/max(.004,4.*nv*nl);
 return ((1.-f)*(1.-metal)*albedo/3.141593+spec)*nl*3.141593;
}
