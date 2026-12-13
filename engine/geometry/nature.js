// G03.03: seeded silhouettes, tapered trunks and branch-supported foliage.
// Resource position, size and collision geometry remain owned by gameplay.
function tree(m,e,lod=0){
 const {x,y,z,size:s}=e,pine=e.type==='pine',phase=x*.17+z*.23;
 const random=rng(Math.floor(x*511+z*1099)^seed),variant=random();
 const h=(pine?5.5:4.65)*s*(.94+.12*variant),lean=(random()-.5)*.28*s;
 const az=phase+random()*TAU,dx=Math.cos(az),dz=Math.sin(az);
 const bark=rgb(pine?'695742':variant>.5?'75624c':'6c5b49');
 const at=t=>[x+dx*lean*t*t,y+h*t,z+dz*lean*t*t];
 const trunk=[at(0),at(.24),at(.58),at(1)];
 const radius=[.29,.19,.11,.018].map(v=>v*s);
 for(let i=0;i<3;i++)branch(m,trunk[i],trunk[i+1],radius[i],radius[i+1],shade(bark,.94+i*.025),lod?5:[9,8,6][i]);
 if(!lod){
   for(let i=0;i<5;i++){
     const a=phase+i*TAU/5+.15*Math.sin(i*3),length=(.48+.16*random())*s;
     const xx=x+Math.cos(a)*length,zz=z+Math.sin(a)*length;
     branch(m,[x,y+.27*s,z],[xx,height(xx,zz)+.025,zz],.105*s,.018*s,shade(bark,.86+.1*random()),5);
   }
 }
 if(!visualAssets.ready){
   for(let i=0;i<4;i++)crown(m,x,y+(1.4+i*.77)*s,z,(1.5-i*.25)*s,1.4*s,pine?C.pine:C.leaf,phase+i);
   return;
 }
 const regional=clamp((x+100)/200,0,1),green=pine?[.88,.99,.94]:[.94+regional*.08,1.04,1.02-regional*.13];
 const regionalGreen=WorldBiomes.treeTint(x,z,green),tint=f=>regionalGreen.map(v=>v*f);
 if(!pine){
   const wide=variant>.48,clusters=lod?7:12;
   for(let j=0;j<clusters;j++){
     const t=(j+.5)/clusters,a=phase+j*2.399,spread=(wide?1.86:1.43)*s*Math.sin(Math.PI*t)*(.86+.25*random());
     const start=at(.31+.34*t),tip=[x+Math.cos(a)*spread,y+h*(.48+.46*t),z+Math.sin(a)*spread];
     const bend=start.map((v,i)=>v+(tip[i]-v)*.58);bend[1]-=.10*s;
     if(lod)branch(m,start,tip,.085*s*(1-t*.52),.014*s,bark,3);
     else{
       branch(m,start,bend,.085*s*(1-t*.52),.042*s,bark,6);
       branch(m,bend,tip,.042*s,.014*s,shade(bark,1.03),4);
     }
     const cards=lod?3:5;
     for(let k=0;k<cards;k++){
       const a2=a+k*2.399,rr=(wide?.76:.62)*s*(.86+.26*random());
       const root=[tip[0]-Math.cos(a2)*rr*.38,tip[1]-.12*s,tip[2]-Math.sin(a2)*rr*.38];
       const end=[tip[0]+Math.cos(a2)*rr,tip[1]+(.13+.26*Math.sin(k*2.3+j))*s,tip[2]+Math.sin(a2)*rr];
       leafCard(activeFoliage,root,end,(wide?1.25:1.04)*s,.30+Math.sin(k*2.1+j)*.95,1,tint(.86+.23*random()));
       if(!lod&&k<3)leafCard(activeFoliage,root,end,.98*s,-1.02,1,tint(.90+.16*random()));
     }
   }
   return;
 }
 // Alternating, slightly drooping pine whorls; no uniform stacked cones.
 const layers=lod?7:9,count=lod?4:6;
 for(let i=0;i<layers;i++){
   const t=i/(layers-1),start=at(.18+.77*t),r=s*1.74*(1-t*.89);
   for(let j=0;j<count;j++){
     const a=phase+i*2.399+j*TAU/count+(random()-.5)*.27,ux=Math.cos(a),uz=Math.sin(a);
     const len=r*(.86+random()*.24);
     const mid=[start[0]+ux*len*.55,start[1]-.12*s*(1-t),start[2]+uz*len*.55];
     const tip=[start[0]+ux*len,start[1]+s*(.04+.18*t),start[2]+uz*len];
     if(lod)branch(m,start,tip,.043*s*(1-t*.55),.007*s,bark,3);
     else{
       branch(m,start,mid,.043*s*(1-t*.55),.021*s,bark,4);
       branch(m,mid,tip,.021*s,.007*s,bark,3);
     }
     const color=tint(.84+.24*random());
     leafCard(activeFoliage,start,tip,len*.99,.32+random()*.34,0,color);
     if(!lod){
       leafCard(activeFoliage,mid,tip,len*.78,-.92,0,tint(.88+.18*random()));
       const end=[tip[0]-ux*len*.12,tip[1]+.32*s,tip[2]-uz*len*.12];
       leafCard(activeFoliage,start,end,len*.73,1.16,0,color);
     }
   }
 }
}
function berryBush(m,e,lod=0){
 const {x,y,z,size:s}=e,random=rng(Math.floor(x*731+z*1399)^seed);
 if(!visualAssets.ready){
   for(let i=0;i<3;i++)rock(m,x+Math.sin(i*2)*.35,y,z+Math.cos(i*2)*.35,.48*s,C.leaf);
   for(let i=0;i<4;i++)rock(m,x+Math.sin(i*2)*.42,y+.24,z+Math.cos(i*2)*.42,.13,rgb('bb6652'));
   return;
 }
 const n=lod?5:9;
 for(let i=0;i<n;i++){
   const a=i*2.399+x*.13,dx=Math.cos(a),dz=Math.sin(a),r=(.32+.32*random())*s;
   const root=[x+dx*.05*s,y+.05*s,z+dz*.05*s],tip=[x+dx*r,y+(.30+.34*random())*s,z+dz*r];
   if(!lod)branch(m,root,tip,.019*s,.005*s,rgb('645139'),3);
   leafCard(activeFoliage,root,tip,.56*s,.38+random()*.8,1,[.87,1.02,.84]);
   if(!lod)leafCard(activeFoliage,root,tip,.42*s,-.85,1,[.92,1.02,.88]);
 }
 for(let i=0;i<(lod?3:5);i++){
   const a=i*2.399+x*.13,r=(.36+.11*random())*s;
   oval(m,x+Math.cos(a)*r,y+(.27+.15*random())*s,z+Math.sin(a)*r,.075*s,.083*s,.075*s,rgb(i%2?'b84a3e':'cf6550'),lod?5:6,3);
 }
}
function roofRelief(m,x,y,z,w,d,h,drop,lod=0){let count=lod?6:10,cols=lod?8:14;for(let side of [-1,1])for(let row=0;row<count;row++){let t=row/count,t2=(row+1)/count;for(let j=0;j<cols;j++){let zz=z-d+2*d*j/cols,ze=zz+2*d/cols-.025;let top=(f,zz,lift)=>[x+side*w*f,y+h-drop*f+lift,zz];let col=shade(architectureColor(9,'80513a'),.72+.25*Math.sin(row*17.2+j*3.7+z)**2);quad(m,top(t,zz,.037),top(t2,zz,.075),top(t2,ze,.075),top(t,ze,.037),col);quad(m,top(t2,zz,.075),top(t2,zz,.012),top(t2,ze,.012),top(t2,ze,.075),shade(col,.63));}}branch(m,[x,y+h+.075,z-d],[x,y+h+.075,z+d],.10,.10,architectureColor(9,'594431'),8)}
