// Capability adapter only. Callers supply/divide their own instance attributes.
// Geometry and gameplay stay on the established batched path until GPU benchmarks.
function instancing(gl){
 const native=typeof gl.drawArraysInstanced==='function'&&typeof gl.vertexAttribDivisor==='function';
 const ext=native?null:gl.getExtension('ANGLE_instanced_arrays');
 return {available:native||!!ext,
  divisor(location,value){if(native)gl.vertexAttribDivisor(location,value);else if(ext)ext.vertexAttribDivisorANGLE(location,value);else if(value)throw Error('Instancing unavailable')},
  draw(mode,first,count,instances,fallback){
   if(!Number.isInteger(instances)||instances<0)throw Error('Invalid instance count');
   if(native)gl.drawArraysInstanced(mode,first,count,instances);
   else if(ext)ext.drawArraysInstancedANGLE(mode,first,count,instances);
   else {if(typeof fallback!=='function')throw Error('Instancing requires a per-instance fallback');for(let i=0;i<instances;i++)fallback(i)}
  }};
}
