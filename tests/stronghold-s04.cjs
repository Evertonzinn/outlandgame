const fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync(require('node:path').join(__dirname,'../game/runtime.js'),'utf8').split('\n');
const names=['roofType','roofWalls','roofSupported','roofHeight','roofPlace','validRoofGraph','houseType','houseSupport','houseHeight','foundationType','floorType','sameTile','platformBounds','validHomestead','modular','footprint'];
const T=new Function(src.find(l=>l.startsWith('const BUILD_TYPES='))+'\nconst height=()=>2;\n'+names.map(n=>src.find(l=>l.startsWith('function '+n+'('))).join('\n')+'\nreturn {'+names.join(',')+'};')();
const f={type:'woodFoundation',x:0,z:0},roof={type:'houseRoof',x:0,z:0,rot:0};
const walls=[[0,-1.25,0],[0,1.25,0],[-1.25,0,1],[1.25,0,1]].map(([x,z,rot])=>({type:'houseWoodWall',x,z,rot}));
const list=[f,...walls];
assert.ok(T.roofPlace(roof,list));assert.ok(T.roofPlace({...roof,rot:1},list));assert.ok(!T.roofPlace(roof,list.slice(0,-1)));assert.ok(!T.roofPlace(roof,[...list,roof]));assert.ok(!T.roofPlace({...roof,rot:2},list));assert.ok(T.validRoofGraph([...list,roof]));assert.ok(!T.validRoofGraph([...list.slice(0,-1),roof]));assert.ok(!T.validRoofGraph([...list,roof,{...roof}]));assert.ok(Math.abs(T.roofHeight(roof,list)-4.6)<1e-9);assert.ok(T.validHomestead(roof));assert.ok(!T.validHomestead({...roof,rot:3}));assert.ok(T.modular('houseRoof'));assert.deepEqual(T.footprint('houseRoof',1),[1.25,1.25]);console.log('PASS S04 roofing support, orientation, elevation, duplicates and save graph');
