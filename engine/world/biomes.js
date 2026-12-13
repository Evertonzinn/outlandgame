// W01.02 — deterministic region field. No new gameplay resource types or terrain height changes.
const WorldBiomes=(()=>{
 const regions=[
  {id:'frost',name:'Coroa de Gelo',x:-340,z:-390,color:[.73,.79,.81],grass:.15,weights:[.30,.04,.51,.04,.11],tree:[.85,.98,1.10]},
  {id:'rock',name:'Serra de Ferro',x:390,z:-370,color:[.47,.48,.44],grass:.22,weights:[.18,.06,.61,.05,.10],tree:[.92,.91,.85]},
  {id:'fields',name:'Campos de Aurélia',x:405,z:160,color:[.62,.59,.34],grass:1,weights:[.09,.14,.20,.32,.25],tree:[1.10,1.03,.80]},
  {id:'marsh',name:'Brejo dos Salgueiros',x:200,z:405,color:[.29,.39,.27],grass:.72,weights:[.10,.24,.12,.29,.25],tree:[.78,.96,.80]},
  {id:'forest',name:'Bosque de Eldervale',x:-405,z:190,color:[.27,.43,.28],grass:.85,weights:[.42,.31,.12,.09,.06],tree:[.83,1.04,.83]}
 ];
 const types=['pine','tree','stone','berry','fiber'];
 const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
 function blend(x,z){return smooth((Math.max(Math.abs(x),Math.abs(z))-256)/80);}
 function sample(x,z){
   const weights=[],total=regions.reduce((sum,r)=>{const d=(x-r.x)**2+(z-r.z)**2;const w=1/(d+1800)**2;weights.push(w);return sum+w;},0);
   let i=0;for(let j=1;j<weights.length;j++)if(weights[j]>weights[i])i=j;
   return {region:regions[i],weights:weights.map(w=>w/total),blend:blend(x,z)};
 }
 function palette(x,z,base){
   if(blend(x,z)===0)return base;
   const s=sample(x,z),patch=.92+.08*Math.sin(x*.17+Math.sin(z*.13));
   return base.map((v,i)=>v*(1-s.blend)+s.blend*patch*regions.reduce((a,r,j)=>a+r.color[i]*s.weights[j],0));
 }
 function resource(x,z,t){
   const base=[.34,.18,.18,.15,.15],s=sample(x,z);let end=0;
   for(let i=0;i<types.length;i++){end+=base[i]*(1-s.blend)+s.blend*regions.reduce((a,r,j)=>a+r.weights[i]*s.weights[j],0);if(t<end||i===types.length-1)return types[i];}
 }
 function grass(x,z){const s=sample(x,z);return 1-s.blend+s.blend*regions.reduce((a,r,j)=>a+r.grass*s.weights[j],0);}
 function treeTint(x,z,base){if(blend(x,z)===0)return base;const s=sample(x,z);return base.map((v,i)=>v*(1-s.blend+s.blend*regions.reduce((a,r,j)=>a+r.tree[i]*s.weights[j],0)));}
 function name(x,z){return sample(x,z).region.name;}
 return Object.freeze({sample,palette,resource,grass,treeTint,name,blend,regions:Object.freeze(regions.map(r=>Object.freeze({...r,color:Object.freeze(r.color),weights:Object.freeze(r.weights),tree:Object.freeze(r.tree)})))});
})();
