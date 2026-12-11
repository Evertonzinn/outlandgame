
/* OUTLAND static glTF 2 pipeline. No network requests, executable payloads or external URIs. */
(function(root){'use strict';
const fail=m=>{throw Error('GLB: '+m)}, I=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const mul=(a,b)=>Array.from({length:16},(_,i)=>{let r=i%4,c=i>>2;return a[r]*b[c*4]+a[r+4]*b[c*4+1]+a[r+8]*b[c*4+2]+a[r+12]*b[c*4+3]});
const norm=a=>{let l=Math.hypot(...a);return l>1e-12?a.map(v=>v/l):[0,1,0]}, sub=(a,b)=>a.map((v,i)=>v-b[i]), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function vector(a,n,def){if(a===undefined)return def;if(!Array.isArray(a)||a.length!==n||!a.every(Number.isFinite))fail('transformação inválida');return a}
function local(n){if(n.matrix){if(n.translation||n.rotation||n.scale)fail('matrix e TRS simultâneos');let m=vector(n.matrix,16);if(m[3]||m[7]||m[11]||m[15]!==1)fail('matrix não afim');return m}
 let t=vector(n.translation,3,[0,0,0]),s=vector(n.scale,3,[1,1,1]),q=vector(n.rotation,4,[0,0,0,1]),len=Math.hypot(...q);if(Math.abs(len-1)>.001)fail('quaternion não unitário');let [x,y,z,w]=q;
 return [(1-2*y*y-2*z*z)*s[0],(2*x*y+2*z*w)*s[0],(2*x*z-2*y*w)*s[0],0,(2*x*y-2*z*w)*s[1],(1-2*x*x-2*z*z)*s[1],(2*y*z+2*x*w)*s[1],0,(2*x*z+2*y*w)*s[2],(2*y*z-2*x*w)*s[2],(1-2*x*x-2*y*y)*s[2],0,...t,1];
}
function parse(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length<28||bytes.length>16*1024*1024)fail('tamanho inválido');
 let d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==bytes.length)fail('cabeçalho inválido');
 let json,bin;for(let o=12;o<bytes.length;){if(o+8>bytes.length)fail('chunk truncado');let n=d.getUint32(o,true),t=d.getUint32(o+4,true);o+=8;if(n%4||o+n>bytes.length)fail('chunk inválido');if(t===0x4e4f534a&&!json&&!bin)json=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(o,o+n)));else if(t===0x004e4942&&json&&!bin)bin=bytes.subarray(o,o+n);else fail('chunk não suportado');o+=n}
 if(!json||!bin||json.asset?.version!=='2.0'||json.buffers?.length!==1||json.buffers[0].uri!==undefined||!Number.isSafeInteger(json.buffers[0].byteLength)||json.buffers[0].byteLength<0||json.buffers[0].byteLength>bin.length)fail('buffer inválido');
 if(json.extensionsRequired?.length||json.extensionsUsed?.length||json.skins?.length||json.animations?.length)fail('extensões, skinning e clips ainda não suportados');
 if((json.nodes?.length||0)>2048||(json.meshes?.length||0)>512)fail('orçamento de cena excedido');
 function range(i){let v=json.bufferViews?.[i];if(!Number.isInteger(i)||!v||v.buffer!==0||!Number.isSafeInteger(v.byteLength)||v.byteLength<0||!Number.isSafeInteger(v.byteOffset??0)||(v.byteOffset??0)<0||(v.byteOffset??0)+v.byteLength>json.buffers[0].byteLength)fail('bufferView inválido');return v}
 function read(i,type,allowed){let a=json.accessors?.[i];if(!Number.isInteger(i)||!a||!type.includes(a.type)||!allowed.includes(a.componentType)||a.sparse||!Number.isInteger(a.count)||a.count<1||a.count>300000)fail('accessor inválido');
 const size={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}[a.componentType],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],v=range(a.bufferView),stride=v.byteStride??n*size,o=a.byteOffset??0;
 if(!Number.isInteger(o)||o<0||o%size||(v.byteOffset??0)%size||!Number.isInteger(stride)||stride<n*size||stride%size||(v.byteStride!==undefined&&(stride>252||stride%4))||o+(a.count-1)*stride+n*size>v.byteLength)fail('accessor fora dos limites/alinhamento');
 if(a.type==='SCALAR'&&a.normalized)fail('índices normalizados não são permitidos');if(a.type!=='SCALAR'&&a.componentType!==5126&&!a.normalized)fail('atributo inteiro deve ser normalizado');if(a.normalized&&![5120,5121,5122,5123].includes(a.componentType))fail('normalização inválida');
 const dv=new DataView(bin.buffer,bin.byteOffset+(v.byteOffset??0),v.byteLength),getter={5120:'getInt8',5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[a.componentType];
 return Array.from({length:a.count},(_,k)=>{let row=Array.from({length:n},(_,j)=>{let value=dv[getter](o+k*stride+j*size,true);if(!Number.isFinite(value))fail('valor não finito');if(a.normalized){let max={5120:127,5121:255,5122:32767,5123:65535}[a.componentType];value=Math.max(-1,value/max)}return value});return n===1?row[0]:row});
 }
 let primitives=[],total=0,visited=new Set(),textures=new Map();
 function material(i){let m=i===undefined?{}:json.materials?.[i];if(!m||m.extensions||(m.alphaMode??'OPAQUE')!=='OPAQUE'||m.normalTexture||m.occlusionTexture||m.emissiveTexture||m.emissiveFactor?.some(v=>v!==0))fail('material não suportado');let p=m.pbrMetallicRoughness||{},factor=vector(p.baseColorFactor,4,[1,1,1,1]);if(factor.some(v=>v<0||v>1)||factor[3]!==1||p.metallicRoughnessTexture)fail('material incompatível');for(let value of [p.metallicFactor??1,p.roughnessFactor??1])if(!Number.isFinite(value)||value<0||value>1)fail('fator PBR inválido');let texture=null;
 if(p.baseColorTexture){let ref=p.baseColorTexture;if((ref.texCoord??0)!==0||ref.extensions)fail('canal UV não suportado');let t=json.textures?.[ref.index],im=json.images?.[t?.source];if(!im||im.uri!==undefined||!['image/png','image/jpeg'].includes(im.mimeType))fail('imagem embutida inválida');let v=range(im.bufferView),sam=json.samplers?.[t.sampler]||{};if(sam.wrapS!==undefined&&![33071,10497,33648].includes(sam.wrapS)||sam.wrapT!==undefined&&![33071,10497,33648].includes(sam.wrapT))fail('sampler inválido');if(sam.magFilter!==undefined&&![9728,9729].includes(sam.magFilter)||sam.minFilter!==undefined&&![9728,9729,9984,9985,9986,9987].includes(sam.minFilter))fail('filtro inválido');texture={key:t.source,image:bin.slice(v.byteOffset??0,(v.byteOffset??0)+v.byteLength),mime:im.mimeType,sampler:sam};textures.set(t.source,texture)}
 return {factor,texture,metallic:p.metallicFactor??1,roughness:p.roughnessFactor??1};
 }
 function node(index,parent,depth){if(depth>64||visited.has(index)||!Number.isInteger(index))fail('hierarquia cíclica ou reutilização de nó');let n=json.nodes?.[index];if(!n||n.skin!==undefined||n.weights||n.extensions)fail('nó inválido');visited.add(index);let m=mul(parent,local(n)),a=[m[0],m[1],m[2]],b=[m[4],m[5],m[6]],c=[m[8],m[9],m[10]],co=[cross(b,c),cross(c,a),cross(a,b)],det=a.reduce((v,x,i)=>v+x*co[0][i],0);if(Math.abs(det)<1e-10)fail('escala singular');
 const point=p=>[0,1,2].map(i=>m[i]*p[0]+m[i+4]*p[1]+m[i+8]*p[2]+m[i+12]),normal=p=>norm([0,1,2].map(i=>(co[0][i]*p[0]+co[1][i]*p[1]+co[2][i]*p[2])/det));
 if(n.mesh!==undefined){let mesh=json.meshes?.[n.mesh];if(!mesh?.primitives?.length)fail('malha inválida');for(let p of mesh.primitives){if((p.mode??4)!==4||p.targets||p.extensions||!p.attributes)fail('primitiva não suportada');if(primitives.length>=256)fail('muitas primitivas');for(let k of Object.keys(p.attributes))if(!['POSITION','NORMAL','TEXCOORD_0','COLOR_0','TANGENT'].includes(k))fail('atributo não suportado: '+k);
 let pos=read(p.attributes.POSITION,['VEC3'],[5126]).map(point),get=(k,types,components)=>p.attributes[k]===undefined?null:read(p.attributes[k],types,components),ns=get('NORMAL',['VEC3'],[5126]),uv=get('TEXCOORD_0',['VEC2'],[5126,5121,5123]),colors=get('COLOR_0',['VEC3','VEC4'],[5126,5121,5123]),tangents=get('TANGENT',['VEC4'],[5126]);for(let rows of [ns,uv,colors,tangents])if(rows&&rows.length!==pos.length)fail('contagem inconsistente');let ids=p.indices===undefined?Array.from({length:pos.length},(_,i)=>i):read(p.indices,['SCALAR'],[5121,5123,5125]);if(ids.length%3||ids.some(i=>!Number.isInteger(i)||i>=pos.length))fail('índice inválido');total+=ids.length/3;if(total>100000)fail('orçamento de triângulos excedido');if(pos.some(p=>p.some(x=>!Number.isFinite(x)||Math.abs(x)>1000000)))fail('transformação excede limite');let mat=material(p.material);if(mat.texture&&!uv)fail('UV ausente');let data=[];
 for(let k=0;k<ids.length;k+=3){let order=ids.slice(k,k+3);if(det<0)order.reverse();let face=norm(cross(sub(pos[order[1]],pos[order[0]]),sub(pos[order[2]],pos[order[0]])));for(let id of order){let col=colors?.[id]||[1,1,1];if(col.some(v=>v<0||v>1)||(col.length===4&&col[3]!==1))fail('cor inválida/transparente');data.push(...pos[id],...(ns?normal(ns[id]):face),...mat.factor.slice(0,3).map((v,i)=>v*col[i]),...(uv?.[id]||[0,0]))}}
 primitives.push({data,triangles:ids.length/3,material:mat,tangents});}}
 if(n.children!==undefined&&!Array.isArray(n.children))fail('children inválido');for(let child of n.children||[])node(child,m,depth+1);
 }
 let scene=json.scenes?.[json.scene??0];if(!Array.isArray(scene?.nodes)||!scene.nodes.length)fail('cena ausente');for(let id of scene.nodes)node(id,I(),0);if(!primitives.length)fail('cena sem geometria');return {primitives,triangles:total,textures:[...textures.values()]};
}
async function upload(gl,asset,white){
 const parts=[],textures=[],cache=new Map();let memory=0,textureBytes=0,bufferBytes=0;
 const reserve=n=>{if(!Number.isSafeInteger(n)||n<0||memory+n>32*1024*1024)fail('orçamento GPU de 32 MiB excedido');};
 try{for(const p of asset.primitives){let texture=white,t=p.material.texture;
 if(t){const key=JSON.stringify([t.key,t.sampler]);if(cache.has(key))texture=cache.get(key);else{
  const url=URL.createObjectURL(new Blob([t.image],{type:t.mime})),img=new Image();
  try{await new Promise((ok,no)=>{img.onload=ok;img.onerror=()=>no(Error('GLB: imagem ilegível'));img.src=url});
   if(gl.isContextLost?.())fail('contexto perdido');const limit=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE));
   if(!img.width||!img.height||img.width>limit||img.height>limit)fail('textura excede limite');
   const pot=!(img.width&(img.width-1))&&!(img.height&(img.height-1)),sam=t.sampler||{},min=sam.minFilter??9729,mips=pot&&min>=9984;
   const bytes=Math.ceil(img.width*img.height*4*(mips?4/3:1));reserve(bytes);
   // Save state after await: do not restore stale bindings from a previous frame.
   const active=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0);
   const previous=gl.getParameter(gl.TEXTURE_BINDING_2D),flip=gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL),premultiply=gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL);
   try{texture=gl.createTexture();if(!texture)fail('falha ao criar textura');textures.push(texture);gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    for(const [axis,name] of [[gl.TEXTURE_WRAP_S,'wrapS'],[gl.TEXTURE_WRAP_T,'wrapT']])gl.texParameteri(gl.TEXTURE_2D,axis,pot?(sam[name]??gl.REPEAT):gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,pot?min:(min===9728?9728:9729));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,sam.magFilter??9729);if(mips)gl.generateMipmap(gl.TEXTURE_2D);
   }finally{gl.bindTexture(gl.TEXTURE_2D,previous);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,flip);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,premultiply);gl.activeTexture(active)}
   memory+=bytes;textureBytes+=bytes;cache.set(key,texture);
  }finally{URL.revokeObjectURL(url)}
 }}
 const bytes=p.data.length*4;reserve(bytes);const previous=gl.getParameter(gl.ARRAY_BUFFER_BINDING),b=gl.createBuffer();if(!b)fail('falha ao criar buffer');
 parts.push({b,n:p.data.length/11,texture,textured:!!t,metallic:p.material.metallic,roughness:p.material.roughness});
 try{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(p.data),gl.STATIC_DRAW)}finally{gl.bindBuffer(gl.ARRAY_BUFFER,previous)}
 memory+=bytes;bufferBytes+=bytes;
 }
 let disposed=false;return {parts,triangles:asset.triangles,bytes:memory,bufferBytes,textureBytes,dispose(){if(disposed)return;disposed=true;for(const p of parts)gl.deleteBuffer(p.b);for(const t of textures)gl.deleteTexture(t);parts.length=0}};
 }catch(e){for(const p of parts)gl.deleteBuffer(p.b);for(const t of textures)gl.deleteTexture(t);throw e}
}
root.OutlandGLB={parse,upload};if(typeof module!=='undefined')module.exports=root.OutlandGLB;
})(globalThis);
