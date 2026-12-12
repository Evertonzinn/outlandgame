// Tint is RGB (or a legacy scalar); card root is darker than its exposed tip.
function leafCard(m,a,b,width,twist,kind,tint){
 let d=norm(sub(b,a)),u=norm(cross(d,[0,1,0]));if(Math.hypot(...u)<.1)u=[1,0,0];
 let v=norm(cross(d,u)),w=u.map((x,i)=>(x*Math.cos(twist)+v[i]*Math.sin(twist))*width*.5),n=norm(cross(d,w));
 if(n[1]<0)n=n.map(x=>-x);
 let p=[a.map((x,i)=>x-w[i]),a.map((x,i)=>x+w[i]),b.map((x,i)=>x+w[i]),b.map((x,i)=>x-w[i])];
 let u0=kind*.5+.003,u1=kind*.5+.497,uv=[[u0,.004],[u0,.996],[u1,.996],[u1,.004]];
 const color=Array.isArray(tint)?tint:[tint,tint,tint];
 for(let j of [0,1,2,0,2,3]){
   const f=j<2?.88:1;
   m.push(...p[j],...n,...color.map(c=>clamp(c*f,0,1.6)),...uv[j]);
 }
}
// Material 6 marks rooted vegetation. Green packs wind level (0,1,2)
// independently of the actual color, within the existing nine-float vertex.
function vegetationTriangle(m,a,b,c,col,levels){
 const n=norm(cross(sub(b,a),sub(c,a)));
 for(const [i,v] of [a,b,c].entries()){
   const color=shade(col,[.82,.96,1.08][levels[i]]);
   m.push(...v,...n,color[0]+12,color[1]+levels[i]*2,color[2]);
 }
}
function grassBlade(m,x,y,z,h,width,angle,bend,col){
 const dx=Math.cos(angle)*width,dz=Math.sin(angle)*width,fx=Math.sin(angle),fz=Math.cos(angle);
 const a=V(x-dx,y,z-dz),b=V(x+dx,y,z+dz),
   p=V(x+fx*bend*.37-dx*.57,y+h*.58,z+fz*bend*.37-dz*.57),
   q=V(x+fx*bend*.37+dx*.57,y+h*.58,z+fz*bend*.37+dz*.57),
   tip=V(x+fx*bend,y+h,z+fz*bend);
 vegetationTriangle(m,a,b,q,col,[0,0,1]);
 vegetationTriangle(m,a,q,p,col,[0,1,1]);
 vegetationTriangle(m,p,q,tip,col,[1,1,2]);
}
