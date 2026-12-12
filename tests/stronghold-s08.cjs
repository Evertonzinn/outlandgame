const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../game/runtime.js'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
function extract(name){const start=src.indexOf('function '+name+'(');assert(start>=0,'missing '+name);let d=0,i=src.indexOf('{',start);for(;i<src.length;i++){if(src[i]==='{')d++;if(src[i]==='}'&&!--d)return src.slice(start,i+1)}throw Error('incomplete '+name)}
const ctx={harvested:new Set(),regrowth:new Map(),ecologyClock:0,ecologySweep:0,RENEWAL_SECONDS:{pine:1200,tree:1200,berry:360,fiber:240},DEEP_QUARRY_SECONDS:120,player:{x:100,z:100},built:[],horses:[],residents:[],byId:new Map(),chunks:new Map(),key:(x,z)=>x+':'+z,CS:32,rebuild(){},save(){},height(){return 2},riverWet(){return false},campReserved(){return false},cryptInside(){return false}};
vm.createContext(ctx);vm.runInContext(['markResourceDepleted','quarryValid','ecologyCanRegrow','tickEcology'].map(extract).join('\n'),ctx);
const fruit={id:'fruit-1',type:'berry',x:0,z:0,dead:false},stone={id:'stone-1',type:'stone',x:12,z:12,dead:false};
ctx.byId.set(fruit.id,fruit);ctx.byId.set(stone.id,stone);
assert.equal(ctx.markResourceDepleted(fruit),true);assert.equal(ctx.markResourceDepleted(fruit),false);assert.equal(ctx.regrowth.get(fruit.id),360);
ctx.tickEcology(355);assert.equal(fruit.dead,true);ctx.tickEcology(9);assert.equal(fruit.dead,false);assert.equal(ctx.harvested.has(fruit.id),false);
ctx.markResourceDepleted(fruit);ctx.built=[{x:0,z:0,type:'wall'}];ctx.tickEcology(364);assert.equal(fruit.dead,true);ctx.built=[];ctx.tickEcology(5);assert.equal(fruit.dead,false);
assert.equal(ctx.markResourceDepleted(stone),true);assert.equal(ctx.regrowth.has(stone.id),false);
assert.equal(ctx.quarryValid({type:'stonepost',x:4,z:5}),true);assert.equal(ctx.quarryValid({type:'woodpost',x:4,z:5}),false);
assert.match(src,/regrowth:\[\.\.\.regrowth\],ecologyClock/);assert.match(src,/ecologyClock=s\.ecologyClock\?\?0/);
assert.match(src,/s\.regrowth===undefined/);assert.match(src,/tickEcology\(dt\);workSettlers\(dt\)/);
assert.match(src,/deep\?1:3/);assert.ok(html.includes('function tickEcology(dt)'));
console.log('PASS S08 ecology, regeneration, obstruction, quarry and save guards');
