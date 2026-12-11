const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),{parse,upload}=require('../engine/assets/glb.js'),{generate}=require('../tools/model-catalog.cjs');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');const encoded=html.match(/(?:const|let) embeddedStone=['"]([^'"]+)/)[1],bytes=Buffer.from(encoded,'base64');let checks=0;
function test(n,f){f();checks++;console.log('PASS',n)}
const len=bytes.readUInt32LE(12),original=JSON.parse(bytes.subarray(20,20+len)),bin=bytes.subarray(len+28);
function mutate(fn){let j=structuredClone(original);fn(j);let raw=Buffer.from(JSON.stringify(j)),json=Buffer.alloc(Math.ceil(raw.length/4)*4,32);raw.copy(json);let b=Buffer.alloc(28+json.length+bin.length);b.writeUInt32LE(0x46546c67,0);b.writeUInt32LE(2,4);b.writeUInt32LE(b.length,8);b.writeUInt32LE(json.length,12);b.writeUInt32LE(0x4e4f534a,16);json.copy(b,20);b.writeUInt32LE(bin.length,20+json.length);b.writeUInt32LE(0x004e4942,24+json.length);bin.copy(b,28+json.length);return b}
test('existing embedded GLB',()=>assert.equal(parse(bytes).triangles,336));
test('multiple nodes and hierarchy',()=>{let a=parse(mutate(j=>{j.nodes=[{translation:[4,0,0],children:[1,2]},{mesh:0},{mesh:0,translation:[3,0,0]}]}));assert.equal(a.primitives.length,2);assert.equal(a.triangles,672)});
test('invalid accessor bounds',()=>assert.throws(()=>parse(mutate(j=>j.accessors[0].byteOffset=9999999))));
test('normalized indices rejected',()=>assert.throws(()=>parse(mutate(j=>j.accessors[j.meshes[0].primitives[0].indices].normalized=true))));
test('invalid sampler filter rejected',()=>assert.throws(()=>parse(mutate(j=>{j.samplers=[{minFilter:1}];j.textures[0].sampler=0}))));
test('unknown required extension rejected',()=>assert.throws(()=>parse(mutate(j=>j.extensionsRequired=['invalid']))));
test('hierarchy cycle rejected',()=>assert.throws(()=>parse(mutate(j=>j.nodes[0].children=[0]))));
test('singular matrix rejected',()=>assert.throws(()=>parse(mutate(j=>j.nodes[0].scale=[0,1,1]))));
for(const name of ['tree','rock','wood-wall','stone-wall','medieval-roof'])test(name+' geometry and LOD',()=>{let high=generate(name,0),low=generate(name,1),count=m=>m.solid.length/27+m.foliage.length/33;assert.ok(count(high)>count(low));for(const [data,stride] of [[high.solid,9],[high.foliage,11]]){assert.equal(data.length%(stride*3),0);for(let i=0;i<data.length;i+=stride){assert.ok(data.slice(i,i+stride).every(Number.isFinite));assert.ok(Math.abs(Math.hypot(...data.slice(i+3,i+6))-1)<1e-6)}}});
// Hardware adapter tested in native, ANGLE and fallback paths without GPU claims.
const adapterSource=fs.readFileSync(path.join(root,'engine/renderer/instancing.js'),'utf8'),instancing=new Function(adapterSource+';return instancing')();
test('instancing fallback visits each instance',()=>{let list=[];instancing({getExtension:()=>null}).draw(4,0,3,3,i=>list.push(i));assert.deepEqual(list,[0,1,2])});
test('ANGLE adapter forwards divisor and draw',()=>{let list=[];const a=instancing({getExtension:()=>({drawArraysInstancedANGLE:(...x)=>list.push(x),vertexAttribDivisorANGLE:(...x)=>list.push(x)})});a.divisor(2,1);a.draw(4,0,3,5);assert.deepEqual(list,[[2,1],[4,0,3,5]])});
const config=fs.readFileSync(path.join(root,'engine/renderer/config.js'),'utf8'),perf=fs.readFileSync(path.join(root,'engine/renderer/performance.js'),'utf8').replace('/* @include:engine/renderer/config.js */',config).replace('/* @include:engine/renderer/instancing.js */',adapterSource);const vm=require('node:vm'),context={module:{exports:{}},performance:{now:()=>0}};vm.runInNewContext(perf,context);const graphics=context.module.exports;
test('frustum prepared once gives matching sphere decisions',()=>{const m=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],f=graphics.frustum(m);assert.ok(graphics.visible(f,0,0,0,.1));assert.equal(graphics.visible(f,3,0,0,.1),false);assert.equal(graphics.visible(m,3,0,0,.1),false)});
test('Mobile preset retains legacy low parameters',()=>{assert.equal(graphics.presets.low,graphics.presets.mobile);assert.ok(Object.keys(graphics.presets).includes('mobile'));assert.equal(graphics.presets.mobile.target,30)});
(async()=>{const state={active:'TEXTURE3',texture0:{original:true},texture3:{atlas:true},flip:true,premultiply:true,buffer:{old:true}},deleted=[],bindings=new Map([['TEXTURE0',state.texture0],['TEXTURE3',state.texture3]]);let active=state.active,bound=state.buffer,flip=true,premultiply=true;
const gl=new Proxy({getParameter:k=>k==='MAX_TEXTURE_SIZE'?4096:k==='ACTIVE_TEXTURE'?active:k==='TEXTURE_BINDING_2D'?bindings.get(active):k==='ARRAY_BUFFER_BINDING'?bound:k==='UNPACK_FLIP_Y_WEBGL'?flip:premultiply,activeTexture:t=>active=t,bindTexture:(t,b)=>bindings.set(active,b),pixelStorei:(k,v)=>{if(k==='UNPACK_FLIP_Y_WEBGL')flip=v;else premultiply=v},createTexture:()=>({tex:true}),createBuffer:()=>({buf:true}),bindBuffer:(t,b)=>bound=b,deleteBuffer:b=>deleted.push(b),deleteTexture:t=>deleted.push(t),isContextLost:()=>false},{get:(o,k)=>k in o?o[k]:/^[A-Z0-9_]+$/.test(k)?k:()=>{}});
global.Image=class{constructor(){this.width=this.height=4}set src(v){queueMicrotask(()=>this.onload())}};
const result=await upload(gl,parse(bytes),{});
test('GLB restores texture units pixel-store and buffer',()=>{assert.equal(active,state.active);assert.equal(bindings.get('TEXTURE0'),state.texture0);assert.equal(bindings.get('TEXTURE3'),state.texture3);assert.equal(bound,state.buffer);assert.equal(flip,true);assert.equal(premultiply,true)});
test('GLB dispose idempotent',()=>{result.dispose();result.dispose();assert.equal(deleted.length,2)});
await assert.rejects(()=>upload(gl,{primitives:[{data:{length:9000000},material:{}}]},{}),/orçamento/);checks++;console.log('PASS GPU budget rejected before allocation');console.log(checks+' G01 foundation checks passed');
})().catch(e=>{console.error(e);process.exit(1)});
