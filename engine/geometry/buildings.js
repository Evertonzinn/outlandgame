// Dimensions match the existing 2.5 m wall footprint. rot remains the save's 0/1 flag.
function woodWall(m,e,lod=0){
 const {x,y,z}=e,rot=e.rot||0,wood=rgb('88623e'),dark=rgb('503b29'),iron=rgb('596263');
 const point=(u,yy,v)=>rot?[x+v,y+yy,z+u]:[x+u,y+yy,z+v];
 const block=(u,v,yy,w,h,d,c)=>{const p=point(u,yy,v);box(m,...p,rot?d:w,h,rot?w:d,c)};
 for(const side of [-1,1])block(side*1.12,0,0,.20,2.18,.24,dark);
 for(let i=0;i<10;i++){const u=-1.125+i*.25,h=2.-.022*(.5+.5*Math.sin(i*5.31));block(u,0,0,.239,h,.18,shade(wood,.79+.19*Math.sin(i*7)**2));if(!lod){block(u+.09,-.094,.12,.014,h-.16,.012,shade(wood,.60));}}
 for(const h of [.25,1.68])block(0,-.11,h,2.5,.14,.15,dark);
 if(!lod){branch(m,point(-.96,.43,-.13),point(.96,1.68,-.13),.047,.047,dark,4);for(const u of [-1.05,-.55,0,.55,1.05])for(const h of [.32,1.75]){const p=point(u,h,-.184);oval(m,...p,rot?.009:.022,.022,rot?.022:.009,iron,6,4)}}
}
// Graphic asset only: no item, recipe, collision or save type introduced by G01.
function stoneWall(m,e,lod=0){
 const {x,y,z}=e,rot=e.rot||0,mortar=rgb('67665c'),stone=rgb('92928a');
 const block=(u,v,yy,w,h,d,c)=>box(m,x+(rot?v:u),y+yy,z+(rot?u:v),rot?d:w,h,rot?w:d,c);
 block(0,0,0,2.5,2.05,.48,mortar);
 for(let row=0;row<6;row++){const n=lod?3:5,step=2.5/n,offset=row%2?step*.5:0;for(let i=-1;i<n;i++){const left=Math.max(-1.25,-1.25+i*step+offset),right=Math.min(1.25,-1.25+(i+1)*step+offset);if(right-left<.06)continue;const color=shade(stone,.82+.19*Math.sin(row*13+i*7)**2),u=(left+right)/2;block(u,0,.025+row*.33,right-left-.025,.30,.54,color);if(!lod)for(const side of [-1,1])block(u,side*.276,.08+row*.33,right-left-.065,.19,.018,shade(color,1.04));}}
 for(let i=0;i<5;i++)block(-1+i*.5,0,2.02,.48,.15,.61,shade(stone,.88+i%2*.08));
}
