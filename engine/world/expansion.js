// W01.01 — deterministic world dimensions and continuous outer terrain.
const WorldExpansion=(()=>{
 const size=1024,half=size/2,chunkSize=32,legacyHalf=256,legacyChunks=legacyHalf/chunkSize;
 const limit=half-6,buildLimit=half-9,actorLimit=half-8,accessLimit=half-7;
 const validChunk=(x,z)=>Number.isInteger(x)&&Number.isInteger(z)&&x>=-half/chunkSize&&x<half/chunkSize&&z>=-half/chunkSize&&z<half/chunkSize;
 const legacyChunk=(x,z)=>x>=-legacyChunks&&x<legacyChunks&&z>=-legacyChunks&&z<legacyChunks;
 const clamp01=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp01(t);return t*t*(3-2*t);};
 function outerHeight(x,z,legacyHeight){
   const d=Math.max(Math.abs(x),Math.abs(z));
   if(d<=legacyHalf)return legacyHeight;
   const blend=smooth((d-legacyHalf)/80);
   const hills=Math.max(.9,5.5+3.4*Math.sin(x*.021)*Math.cos(z*.018)+1.7*Math.sin((x-z)*.038)+.55*Math.cos(x*.105)*Math.sin(z*.09));
   const rim=smooth((d-(half-55))/55);
   return legacyHeight+(hills-legacyHeight)*blend+rim*rim*12;
 }
 function cells(x,z,radius){
   const result=[];
   if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(radius)||radius<0)return result;
   for(let cz=Math.max(-half/chunkSize,Math.floor((z-radius)/chunkSize));cz<=Math.min(half/chunkSize-1,Math.floor((z+radius)/chunkSize));cz++)
     for(let cx=Math.max(-half/chunkSize,Math.floor((x-radius)/chunkSize));cx<=Math.min(half/chunkSize-1,Math.floor((x+radius)/chunkSize));cx++)result.push([cx,cz]);
   return result;
 }
 return Object.freeze({size,half,chunkSize,legacyHalf,limit,buildLimit,actorLimit,accessLimit,validChunk,legacyChunk,outerHeight,cells});
})();
