const fs=require('node:fs'),path=require('node:path');const root=path.join(__dirname,'..');
const source=p=>fs.readFileSync(path.join(root,p),'utf8');
const body=`const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),TAU=Math.PI*2,seed=73423,height=()=>0;
function rng(s){return ()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
${source('engine/geometry/primitives.js')}
const C={pine:rgb('476948'),leaf:rgb('718353')},visualAssets={ready:true};let activeFoliage=[];
${source('engine/geometry/foliage.js')}
${source('engine/geometry/nature.js')}
${source('engine/geometry/buildings.js')}
return function(name,lod=0){let m=[];activeFoliage=[];const e={x:0,y:0,z:0,size:1,type:'tree',rot:0};
if(name==='tree')tree(m,e,lod);else if(name==='rock')rock(m,0,0,0,1,rgb('8b8b7e'),lod);else if(name==='wood-wall')woodWall(m,e,lod);else if(name==='stone-wall')stoneWall(m,e,lod);else if(name==='medieval-roof')roofRelief(m,0,0,0,1.4,1.5,1.2,1.1,lod);else throw Error('Unknown model');return {solid:m,foliage:activeFoliage};};`;
const generate=new Function(body)();module.exports={generate};
if(require.main===module){const out=path.join(root,'assets/g01');fs.mkdirSync(out,{recursive:true});for(const name of ['tree','rock','wood-wall','stone-wall','medieval-roof']){let {solid,foliage}=generate(name),lines=['# Original procedural OUTLAND G01 model','mtllib materials.mtl'];let v=0;for(const [data,stride,material] of [[solid,9,'solid'],[foliage,11,'foliage']]){lines.push('usemtl '+material);for(let i=0;i<data.length;i+=stride){lines.push('v '+data.slice(i,i+3).map(x=>Number(x.toFixed(5))).join(' ')+' '+data.slice(i+6,i+9).join(' '));lines.push('vn '+data.slice(i+3,i+6).map(x=>Number(x.toFixed(5))).join(' '));lines.push('vt '+(stride===11?data.slice(i+9,i+11):[0,0]).join(' '));v++;if(v%3===0)lines.push('f '+[v-2,v-1,v].map(n=>`${n}/${n}/${n}`).join(' '))}}fs.writeFileSync(path.join(out,name+'.obj'),lines.join('\n'));console.log(name,solid.length/27+foliage.length/33,'triangles')}
fs.writeFileSync(path.join(out,'materials.mtl'),'newmtl solid\nKd 0.7 0.65 0.55\nnewmtl foliage\nKd 1 1 1\nmap_Kd ../foliage-atlas.png\nmap_d ../foliage-atlas.png\n');}
