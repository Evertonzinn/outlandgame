const fs=require('fs'), assert=require('assert/strict');
const html=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8');
const cut=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const code=`const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;${cut('const rgb=h=>','function mesh(a)')}
function mesh(a){return a;}
${cut('function makeHuman(', 'const humans=')}
${cut('function attackHand(', 'const combatAngles=')}
${cut('function makeAnimal(', 'const animalMeshes=')}
return {makeHuman,makeAnimal};`;
const {makeHuman,makeAnimal}=new Function(code)();
function validate(a){assert(a.length%27===0);for(let i=0;i<a.length;i+=9){assert(a.slice(i,i+9).every(Number.isFinite));const n=Math.hypot(...a.slice(i+3,i+6));assert(n>.95&&n<1.05,`normal ${n}`);const id=Math.floor(a[i+6]/2);assert(id>=0&&id<=4);assert(a[i+6]-id*2>=0&&a[i+6]-id*2<=1.00001);assert(a[i+7]>=0&&a[i+7]<=1.00001);assert(a[i+8]>=0&&a[i+8]<=1.00001);if(i%27!==0)assert.equal(id,Math.floor(a[i-i%27+6]/2),'material should be constant on each triangle');}}
for(const [enemy,role] of [[false,''],[true,''],...["guard","merchant","villager","smith","traveler"].map(r=>[false,r])]){const base=makeHuman(enemy,0,role,0);validate(base);for(let pose of [-1,-.5,.5,1]){const frame=makeHuman(enemy,pose,role,0);validate(frame);assert.equal(frame.length,base.length);}for(let swing of [-1.2,-.65,.65,1.2]){const frame=makeHuman(enemy,0,role,swing);validate(frame);assert.equal(frame.length,base.length);} console.log(role|| (enemy?'errante':'jogador'),base.length/27,'triangles/frame');}
for(const animal of ['wolf','deer','boar']){const base=makeAnimal(animal,0);validate(base);for(const p of [-1,1]){let frame=makeAnimal(animal,p);validate(frame);assert.equal(frame.length,base.length)} console.log(animal,base.length/27,'triangles/frame');}
console.log('PASS: geometry, finite unit normals, material IDs, and stable morph vertex counts');
