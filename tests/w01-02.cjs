const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../engine/world/biomes.js'),'utf8');
const B=vm.runInNewContext(src+'\nWorldBiomes');
const base=[.4,.5,.6];
for(let x=-256;x<=256;x+=16)for(let z=-256;z<=256;z+=16){assert.equal(B.palette(x,z,base),base);assert.equal(B.grass(x,z),1);}
for(const r of B.regions){assert.equal(B.name(r.x,r.z),r.name);assert.ok(Math.abs(r.weights.reduce((a,b)=>a+b,0)-1)<1e-9);}
for(let x=-512;x<=512;x+=8)for(let z=-512;z<=512;z+=8){const s=B.sample(x,z);assert.ok(Math.abs(s.weights.reduce((a,b)=>a+b,0)-1)<1e-9);assert.ok(B.palette(x,z,base).every(v=>Number.isFinite(v)&&v>=0&&v<=1));assert.ok(B.grass(x,z)>=0&&B.grass(x,z)<=1);assert.ok(['pine','tree','stone','berry','fiber'].includes(B.resource(x,z,.99)));}
console.log('PASS W01.02 biome fields, legacy palette and resource distribution');
