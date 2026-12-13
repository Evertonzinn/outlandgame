// G03.07 — architecture material IDs, independent of gameplay/collision.
function architectureColor(id,hex){const c=rgb(hex);return [c[0]+id*2,c[1],c[2]];}
function architecturePalette(){
 return {wood:architectureColor(7,'95734f'),trim:architectureColor(7,'5d4633'),
   stone:architectureColor(8,'96938a'),mortar:architectureColor(8,'6c6a60'),
   roof:architectureColor(9,'85533e'),iron:architectureColor(10,'646967')};
}
// Local rectangular part with cladding bounded by its original collision envelope.
// Door leaves opened along V use the same helper with swapped local axes.
function architecturalPart(m,e,part,lod,stone,door=false){
 const pal=architecturePalette(),swapped=part.d>part.w;
 const w=swapped?part.d:part.w,d=swapped?part.w:part.d,h=part.h;
 const originU=part.u,originV=part.v,baseY=part.y;
 const block=(u,y,v,ww,hh,dd,c)=>{
   if(ww<=0||hh<=0||dd<=0)return;
   const U=originU+(swapped?v:u),V=originV+(swapped?u:v);
   const W=swapped?dd:ww,D=swapped?ww:dd;
   box(m,e.x+(e.rot?V:U),e.y+baseY+y,e.z+(e.rot?U:V),e.rot?D:W,hh,e.rot?W:D,c);
 };
 const color=stone?pal.stone:pal.wood,core=stone?pal.mortar:pal.trim;
 if(w<.25||d<.08||h<.28){block(0,0,0,w,h,d,color);return;}
 const skin=Math.min(d*.18,.025);
 block(0,0,0,w,h,d-2*skin,core);
 if(stone){
   const rows=Math.max(1,Math.ceil(h/(lod?.57:.34))),rh=h/rows;
   const cols=Math.max(1,Math.ceil(w/(lod?.83:.48))),cw=w/cols;
   for(let row=0;row<rows;row++){
     const shift=row%2?cw*.5:0;
     for(let i=-1;i<cols;i++){
       const left=Math.max(-w/2,-w/2+i*cw+shift),right=Math.min(w/2,-w/2+(i+1)*cw+shift);
       if(right-left<.055)continue;
       const tint=shade(color,.84+.22*Math.sin(row*13+i*7+e.x*.13+e.z*.11)**2);
       const gap=Math.min(.022,(right-left)*.15);
       for(const side of [-1,1])block((left+right)/2,row*rh+.012,side*(d/2-skin/2),right-left-gap,rh-.024,skin,tint);
     }
   }
 }else{
   const cols=Math.max(1,Math.ceil(w/(lod?.50:.24))),cw=w/cols;
   for(let i=0;i<cols;i++){
     const u=-w/2+(i+.5)*cw,tint=shade(color,.83+.22*Math.sin(i*7.1+e.x*.13+e.z*.11)**2);
     for(const side of [-1,1])block(u,.008,side*(d/2-skin/2-(door&&!lod?Math.min(.006,skin*.25):0)),cw-.012,h-.016,skin,tint);
   }
   if(!lod&&door){
     // Iron straps and a latch stay within the original leaf envelope.
     for(const side of [-1,1]){
       for(const yy of [h*.21,h*.79])block(0,yy,side*(d/2-skin*.2),w*.82,.052,skin*.4,pal.iron);
       block(w*.29,h*.50,side*(d/2-skin*.22),Math.min(.13,w*.2),.12,skin*.44,pal.iron);
     }
   }
 }
}
// Tiled roof: staggered courses, geometry confined to existing module bounds.
function architecturalRoof(m,e,lod){
 const pal=architecturePalette(),p=(u,h,v)=>[e.x+(e.rot?v:u),e.y+h,e.z+(e.rot?u:v)];
 const rise=u=>.92*(1-Math.abs(u)/1.25);
 const face=(a,b,c,d,color)=>{
   const n=cross(sub(b,a),sub(c,a));if(n[1]<0)quad(m,a,d,c,b,color);else quad(m,a,b,c,d,color);
 };
 const rows=lod?3:7,cols=lod?3:7,step=2.5/cols;
 for(const side of [-1,1]){
   face(p(0,.90,-1.25),p(side*1.25,-.02,-1.25),p(side*1.25,-.02,1.25),p(0,.90,1.25),pal.trim);
   for(let row=0;row<rows;row++){
     const u0=side*row*1.25/rows,u1=side*(row+1)*1.25/rows,shift=row%2?step*.5:0;
     for(let j=-1;j<cols;j++){
       const left=Math.max(-1.25,-1.25+j*step+shift),right=Math.min(1.25,-1.25+(j+1)*step+shift);
       if(right-left<.035)continue;
       const gap=Math.min(.009,(right-left)*.12),v0=left+gap,v1=right-gap;
       const col=shade(pal.roof,.80+.23*Math.sin(row*9.17+j*4.7+e.x*.1+e.z*.2)**2);
       face(p(u0,rise(u0)-.012,v0),p(u1,rise(u1)+.020,v0),p(u1,rise(u1)+.020,v1),p(u0,rise(u0)-.012,v1),col);
       if(!lod)quad(m,p(u1,rise(u1)+.020,v0),p(u1,rise(u1)-.017,v0),p(u1,rise(u1)-.017,v1),p(u1,rise(u1)+.020,v1),shade(col,.69));
     }
   }
   branch(m,p(side*1.25,0,-1.25),p(side*1.25,0,1.25),.065,.065,pal.trim,5);
 }
 for(const v of [-1.25,1.25]){
   const q=[p(-1.25,0,v),p(0,.92,v),p(1.25,0,v)];
   if((v>0)!==!!e.rot)q.reverse();tri(m,...q,pal.trim);
 }
 branch(m,p(0,.92,-1.25),p(0,.92,1.25),.075,.075,pal.roof,6);
}
function architecturalPlatform(m,e,lod){
 const {x,y,z,depth}=e,pal=architecturePalette(),wood=e.type.startsWith('wood'),col=wood?pal.wood:pal.stone;
 const cap=Math.min(.035,depth*.42),top=y+depth-cap;
 box(m,x,y,z,2.5,depth-cap,2.5,wood?pal.trim:pal.mortar);
 if(wood){
   const n=lod?5:9,w=2.5/n;
   for(let i=0;i<n;i++)box(m,x-1.25+(i+.5)*w,top,z,w-.012,cap,2.48,shade(col,.82+.18*Math.sin(i*3.1+x*.1)**2));
 }else{
   const rows=lod?2:4,cols=lod?2:4,step=2.5/cols;
   for(let row=0;row<rows;row++){
     const shift=row%2?step*.5:0;
     for(let j=-1;j<cols;j++){
       const left=Math.max(-1.25,-1.25+j*step+shift),right=Math.min(1.25,-1.25+(j+1)*step+shift);
       if(right-left<.045)continue;
       box(m,x+(left+right)/2,top,z-1.25+(row+.5)*2.5/rows,right-left-.018,cap,2.5/rows-.018,shade(col,.81+.20*Math.sin(row*7+j*3)**2));
     }
   }
 }
}
// Dimensions match the existing 2.5 m wall footprint. rot remains the save's 0/1 flag.
function woodWall(m,e,lod=0){
 const {x,y,z}=e,rot=e.rot||0,wood=architectureColor(7,'88623e'),dark=architectureColor(7,'503b29'),iron=architectureColor(10,'596263');
 const point=(u,yy,v)=>rot?[x+v,y+yy,z+u]:[x+u,y+yy,z+v];
 const block=(u,v,yy,w,h,d,c)=>{const p=point(u,yy,v);box(m,...p,rot?d:w,h,rot?w:d,c)};
 for(const side of [-1,1])block(side*1.12,0,0,.20,2.18,.24,dark);
 for(let i=0;i<10;i++){const u=-1.125+i*.25,h=2.-.022*(.5+.5*Math.sin(i*5.31));block(u,0,0,.239,h,.18,shade(wood,.79+.19*Math.sin(i*7)**2));if(!lod){block(u+.09,-.094,.12,.014,h-.16,.012,shade(wood,.60));}}
 for(const h of [.25,1.68])block(0,-.11,h,2.5,.14,.15,dark);
 if(!lod){branch(m,point(-.96,.43,-.13),point(.96,1.68,-.13),.047,.047,dark,4);for(const u of [-1.05,-.55,0,.55,1.05])for(const h of [.32,1.75]){const p=point(u,h,-.184);box(m,p[0],p[1]-.018,p[2],rot?.018:.038,.036,rot?.038:.018,iron)}}
}
// Graphic asset only: no item, recipe, collision or save type introduced by G01.
function stoneWall(m,e,lod=0){
 const {x,y,z}=e,rot=e.rot||0,mortar=architectureColor(8,'67665c'),stone=architectureColor(8,'92928a');
 const block=(u,v,yy,w,h,d,c)=>box(m,x+(rot?v:u),y+yy,z+(rot?u:v),rot?d:w,h,rot?w:d,c);
 block(0,0,0,2.5,2.05,.48,mortar);
 for(let row=0;row<6;row++){const n=lod?3:5,step=2.5/n,offset=row%2?step*.5:0;for(let i=-1;i<n;i++){const left=Math.max(-1.25,-1.25+i*step+offset),right=Math.min(1.25,-1.25+(i+1)*step+offset);if(right-left<.06)continue;const color=shade(stone,.80+.23*Math.sin(row*13+i*7+x*.1+z*.13)**2),u=(left+right)/2;block(u,0,.025+row*.33,right-left-.025,.30,.54,color);if(!lod)for(const side of [-1,1])block(u,side*.276,.08+row*.33,right-left-.065,.19,.018,shade(color,1.04));}}
 for(let i=0;i<5;i++)block(-1+i*.5,0,2.02,.48,.15,.61,shade(stone,.88+i%2*.08));
}
