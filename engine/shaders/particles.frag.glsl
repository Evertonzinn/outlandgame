precision ${sharedPrecision} float;
varying ${sharedPrecision} vec4 vColor;
varying ${sharedPrecision} vec3 vUvKind;
void main(){
 vec2 q=vUvKind.xy;float kind=vUvKind.z;
 float r=dot(q,q),alpha=0.;vec3 color=vColor.rgb;
 if(kind>1.5&&kind<2.5){
   alpha=1.-smoothstep(.65,1.,abs(q.x)+abs(q.y)*.72);
   color*=.78+.22*smoothstep(.015,.12,abs(q.y));
 }else if(kind>.5&&kind<1.5||kind>4.5&&kind<5.5){
   alpha=exp(-r*4.5)*(1.-smoothstep(.72,1.,r));
   color=mix(color,vec3(1.,1.,.78),exp(-r*14.)*.45);
 }else if(kind>3.5&&kind<4.5){
   alpha=(1.-smoothstep(.28,1.,r))*.85;
 }else{
   alpha=exp(-r*2.8)*(1.-smoothstep(.55,1.,r));
 }
 alpha*=vColor.a;if(alpha<.006)discard;
 gl_FragColor=vec4(color,alpha);
}
