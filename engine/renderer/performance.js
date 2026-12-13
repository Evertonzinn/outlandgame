
(function(root){'use strict';
/* @include:engine/renderer/config.js */
function frustum(m){const planes=[[m[3]+m[0],m[7]+m[4],m[11]+m[8],m[15]+m[12]],[m[3]-m[0],m[7]-m[4],m[11]-m[8],m[15]-m[12]],[m[3]+m[1],m[7]+m[5],m[11]+m[9],m[15]+m[13]],[m[3]-m[1],m[7]-m[5],m[11]-m[9],m[15]-m[13]],[m[3]+m[2],m[7]+m[6],m[11]+m[10],m[15]+m[14]],[m[3]-m[2],m[7]-m[6],m[11]-m[10],m[15]-m[14]]];return {planes:planes.map(p=>{const n=Math.hypot(p[0],p[1],p[2])||1;return p.map(v=>v/n)})}}
function visible(matrix,x,y,z,r){return (matrix.planes?matrix:frustum(matrix)).planes.every(p=>p[0]*x+p[1]*y+p[2]*z+p[3]>=-r)}
function meter(gl){let buffers=new Map(),bound=null,stats={drawCalls:0,triangles:0,bufferBytes:0,frameMs:0,fps:0,scale:1,start:performance.now()},draw=gl.drawArrays.bind(gl),bind=gl.bindBuffer.bind(gl),data=gl.bufferData.bind(gl),del=gl.deleteBuffer.bind(gl);
 gl.drawArrays=(mode,first,count)=>{stats.drawCalls++;if(mode===gl.TRIANGLES)stats.triangles+=count/3;return draw(mode,first,count)};gl.bindBuffer=(target,b)=>{if(target===gl.ARRAY_BUFFER)bound=b;return bind(target,b)};gl.bufferData=(target,value,usage)=>{if(target===gl.ARRAY_BUFFER&&bound){stats.bufferBytes-=buffers.get(bound)||0;let bytes=typeof value==='number'?value:value.byteLength;buffers.set(bound,bytes);stats.bufferBytes+=bytes}return data(target,value,usage)};gl.deleteBuffer=b=>{stats.bufferBytes-=buffers.get(b)||0;buffers.delete(b);return del(b)};
 return {stats,begin(){stats.drawCalls=stats.triangles=0},sample(ms){stats.frameMs=stats.frameMs?stats.frameMs*.95+ms*.05:ms;stats.fps=1000/stats.frameMs}};
}
/* @include:engine/renderer/instancing.js */
root.OutlandPerformance={presets,settings:graphicsSettings,visible,frustum,meter,instancing,sceneLighting,sceneAtmosphere,environmentFXPresets};if(typeof module!=='undefined')module.exports=root.OutlandPerformance;
})(globalThis);
