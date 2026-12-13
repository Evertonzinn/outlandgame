// G03.09 — bounded, transient environmental particles. No gameplay RNG or save data.
const environmentFX=(()=>{
 const MAX=192,STRIDE=10,pool=Array.from({length:MAX},()=>({})),active=[],free=pool.slice(),sorted=[];
 const data=new Float32Array(MAX*6*STRIDE),emitters=[];
 const corners=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
 let random=rng(0x431a92),renderer=null,attempted=false,failed=false;
 let sourceClock=0,fireClock=0,ambientClock=0,stepDistance=0,mistClock=0;
 let leafSource=null,covered=false,lastDrawn=0;
 const budget=()=>OutlandPerformance.environmentFXPresets[quality]||OutlandPerformance.environmentFXPresets.mobile;
 const range=(lo,hi)=>lo+(hi-lo)*random();
 function release(i){free.push(active[i]);active[i]=active[active.length-1];active.pop();}
 function reset(){
   while(active.length)release(active.length-1);
   emitters.length=0;leafSource=null;covered=false;
   sourceClock=fireClock=ambientClock=stepDistance=mistClock=0;lastDrawn=0;random=rng(0x431a92);
 }
 function spawn(kind,x,y,z,life,size,vx,vy,vz,opacity){
   if(active.length>=budget().limit||!free.length)return;
   const p=free.pop();
   Object.assign(p,{kind,x,y,z,life,maxLife:life,size,vx,vy,vz,opacity,
     angle:range(0,TAU),spin:range(-1.8,1.8),phase:range(0,TAU)});
   active.push(p);
 }
 function roofCover(){
   if(cryptInside(player.x,player.z)||Math.abs(player.x-66)<1.85&&Math.abs(player.z-64)<1.8)return true;
   const c=chunks.get(key(Math.floor(player.x/CS),Math.floor(player.z/CS)));
   // Inspect only nearby chunks; use the existing roof/structure footprint.
   if(!c)return false;
   for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
     const neighbor=chunks.get(key(c.cx+dx,c.cz+dz));if(!neighbor)continue;
     for(const e of neighbor.entities){
       if(e.dead)continue;
       if(e.type==='houseRoof'&&Math.abs(e.x-player.x)<=1.25&&Math.abs(e.z-player.z)<=1.25&&
         e.y>player.y+1.2&&e.y<player.y+6)return true;
       if(e.type==='shelter'&&Math.abs(e.x-player.x)<1.75&&Math.abs(e.z-player.z)<1.6&&
         e.y+2.5>player.y+1.2&&e.y<player.y+1)return true;
     }
   }
   return false;
 }
 function refreshSources(){
   emitters.length=0;leafSource=null;covered=roofCover();
   for(const t of TORCHES)if(dist(t,player)<28)emitters.push({x:t.x,y:t.y+.15,z:t.z,torch:true,d:dist(t,player)});
   for(const e of built)if(e.type==='campfire'&&dist(e,player)<28)emitters.push({x:e.x,y:height(e.x,e.z)+.58,z:e.z,torch:false,d:dist(e,player)});
   emitters.sort((a,b)=>a.d-b.d);emitters.length=Math.min(emitters.length,budget().emitters);
   if(covered)return;
   let nearest=20;
   const cx=Math.floor(player.x/CS),cz=Math.floor(player.z/CS);
   for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
     const c=chunks.get(key(cx+dx,cz+dz));if(!c)continue;
     for(const e of c.entities)if(!e.dead&&(e.type==='tree'||e.type==='pine')){
       const d=dist(e,player);if(d<nearest){nearest=d;leafSource=e;}
     }
   }
 }
 function update(dt,travel){
   if(failed)return;
   const cfg=budget();
   while(active.length>cfg.limit)release(active.length-1);
   for(let i=active.length-1;i>=0;i--){
     const p=active[i];p.life-=dt;
     if(p.life<=0||Math.hypot(p.x-player.x,p.z-player.z)>36){release(i);continue;}
     if(p.kind===2||p.kind===4)p.vy-=dt*(p.kind===4?4.8:.22);
     p.x+=(p.vx+Math.sin(p.phase+p.life*1.9)*.08)*dt;
     p.y+=p.vy*dt;p.z+=p.vz*dt;p.angle+=p.spin*dt;
     // Only falling leaves and water droplets need a ground intersection.
     if((p.kind===2||p.kind===4)&&p.y<=height(p.x,p.z)+.02)release(i);
   }
   sourceClock-=dt;if(sourceClock<=0){sourceClock=.48;refreshSources();}
   const wind=.24+weatherIntensity*.62;
   fireClock-=dt;
   if(fireClock<=0){
     fireClock=.24/cfg.ambient;
     for(const e of emitters){
       if(!e.torch||random()<.48)
         spawn(0,e.x+range(-.08,.08),e.y,e.z+range(-.08,.08),range(1.9,3.4),e.torch?.15:.24,wind*.50,range(.40,.72),wind*.22,e.torch?.22:.29);
       spawn(1,e.x+range(-.12,.12),e.y,e.z+range(-.12,.12),range(.6,1.5),range(.018,.042),range(-.18,.18)+wind*.4,range(.65,1.25),range(-.18,.18),.86);
     }
   }
   const wet=height(player.x,player.z)<.25||riverWet(player.x,player.z)&&!bridgeAt(player.x,player.z);
   if(player.grounded&&travel>0&&travel<1){
     stepDistance+=travel;
     if(stepDistance>=(mounted?.52:.46)){
       stepDistance=0;
       const y=ground(player.x,player.z),count=mounted?4:2;
       for(let i=0;i<count;i++){
         const x=player.x+range(-.22,.22),z=player.z+range(-.22,.22);
         if(wet)spawn(4,x,y+.06,z,.45,range(.025,.055),range(-.65,.65),range(.65,1.2),range(-.65,.65),.72);
         else if(!covered&&weatherIntensity<.22)
           spawn(3,x,y+.045,z,range(.45,.85),range(.10,.18),range(-.25,.25),range(.07,.18),range(-.25,.25),.24);
       }
     }
   }else stepDistance=0;
   ambientClock-=dt;
   if(ambientClock<=0){
     ambientClock=.48/cfg.ambient;
     if(!covered){
       if(leafSource&&!leafSource.dead&&weatherIntensity<.85&&random()<.68){
         const e=leafSource;
         spawn(2,e.x+range(-1.1,1.1),e.y+e.size*range(2.5,4.1),e.z+range(-1.1,1.1),range(2.6,4.4),range(.045,.10),wind+range(-.12,.12),range(-.40,-.22),wind*.34,.83);
       }
       if((clock>=19.5||clock<5.5)&&weatherIntensity<.12&&cfg.limit>=48){
         const x=player.x+range(-9,9),z=player.z+range(-9,9),y=height(x,z);
         if(y>.65&&y<12)spawn(5,x,y+range(.5,1.6),z,range(2.2,4.3),.045,range(-.16,.16),range(-.03,.08),range(-.16,.16),.72);
       }
       if(Math.hypot(player.x-riverX(RIVER.fall),player.z-RIVER.fall)<24){
         const z=RIVER.fall+2.2+range(0,1.2),x=riverX(z)+range(-1.7,1.7);
         spawn(4,x,riverLevel(z)+.16,z,range(.45,.9),range(.04,.09),range(-.7,.7),range(.8,1.7),range(.15,.65),.64);
       }
     }
   }
   mistClock-=dt;
   if(mistClock<=0){
     mistClock=1.6/cfg.ambient;
     if(!covered&&cfg.limit>=80&&(weatherIntensity>.35||clock>4.7&&clock<8.2)){
       const x=player.x+range(-12,12),z=player.z+range(-12,12),y=height(x,z);
       if(y<2.0&&!riverWet(x,z)&&y>.28)spawn(6,x,y+.48,z,range(3.8,6.0),range(.7,1.4),wind*.28,.015,wind*.12,.095);
     }
   }
 }
 function init(){
   if(attempted)return renderer;
   attempted=true;
   let vs=null,fs=null,program=null,buffer=null;
   try{
     vs=shader(gl.VERTEX_SHADER,`/* @include:engine/shaders/particles.vert.glsl */`);
     fs=shader(gl.FRAGMENT_SHADER,`/* @include:engine/shaders/particles.frag.glsl */`);
     program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
     if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
     const attrs=['p','color','uvKind'].map(k=>gl.getAttribLocation(program,k));
     if(attrs.some(a=>a<0))throw Error('particle attribute unavailable');
     buffer=gl.createBuffer();if(!buffer)throw Error('particle buffer unavailable');
     gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
     renderer={program,buffer,attrs,vp:gl.getUniformLocation(program,'vp')};
   }catch(e){
     failed=true;reset();if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);
     console.warn('Environmental FX unavailable:',e.message||e);
   }finally{if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);}
   return renderer;
 }
 function drawBatch(vp,cam,at,lighting){
   lastDrawn=0;
   if(!active.length||mode!=='play')return;
   const r=init();if(!r)return;
   const f=norm(sub(at,cam)),right=norm(cross(f,[0,1,0])),up=cross(right,f);
   sorted.length=0;
   for(const p of active){
     p.depth=(p.x-cam[0])*f[0]+(p.y-cam[1])*f[1]+(p.z-cam[2])*f[2];
     if(p.depth>.15)sorted.push(p);
   }
   sorted.sort((a,b)=>b.depth-a.depth);
   let offset=0;
   const daylight=lighting.daylight;
   for(const p of sorted){
     const t=1-p.life/p.maxLife,fade=Math.min(1,t*8,(1-t)*4);
     let size=p.size,aspect=1,alpha=p.opacity*fade,color;
     if(p.kind===0){size*=1+t*2.4;color=[.48,.47,.45].map(v=>v*(.45+.55*daylight));}
     else if(p.kind===1){color=[1,.58+.25*(1-t),.16];size*=1-t*.4;}
     else if(p.kind===2){color=[.45,.52,.18].map(v=>v*(.5+.5*daylight));aspect=.56;}
     else if(p.kind===3){size*=1+t*1.8;color=[.52,.43,.31].map(v=>v*(.45+.55*daylight));}
     else if(p.kind===4){color=[.66,.81,.86].map(v=>v*(.48+.52*daylight));aspect=.66;}
     else if(p.kind===5){color=[.77,1,.31];alpha*=.3+.7*Math.sin(p.phase+p.life*4)**2;size*=1.4;}
     else{size*=1+t*.6;aspect=.32;color=lighting.fog;}
     const co=Math.cos(p.angle),si=Math.sin(p.angle);
     for(const [u,v] of corners){
       const dx=(u*co-v*si*aspect)*size,dy=(u*si+v*co*aspect)*size;
       data[offset++]=p.x+right[0]*dx+up[0]*dy;
       data[offset++]=p.y+right[1]*dx+up[1]*dy;
       data[offset++]=p.z+right[2]*dx+up[2]*dy;
       data[offset++]=color[0];data[offset++]=color[1];data[offset++]=color[2];data[offset++]=alpha;
       data[offset++]=u;data[offset++]=v;data[offset++]=p.kind;
     }
   }
   if(!offset)return;
   // End-of-frame pass: restore world program, attributes, blend and depth state.
   for(const loc of new Set([...Object.values(A),morphA.p,morphA.n,...r.attrs]))if(loc>=0)gl.disableVertexAttribArray(loc);
   try{
     gl.useProgram(r.program);gl.bindBuffer(gl.ARRAY_BUFFER,r.buffer);
     gl.bufferSubData(gl.ARRAY_BUFFER,0,data.subarray(0,offset));
     for(let i=0;i<3;i++){gl.enableVertexAttribArray(r.attrs[i]);gl.vertexAttribPointer(r.attrs[i],[3,4,3][i],gl.FLOAT,false,STRIDE*4,[0,12,28][i]);}
     gl.uniformMatrix4fv(r.vp,false,new Float32Array(vp));gl.enable(gl.BLEND);
     gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
     gl.drawArrays(gl.TRIANGLES,0,offset/STRIDE);lastDrawn=offset/(STRIDE*6);
   }finally{
     gl.depthMask(true);gl.disable(gl.BLEND);for(const a of r.attrs)gl.disableVertexAttribArray(a);
     gl.useProgram(pr);for(const k of ['aPos','aNormal','aColor'])gl.enableVertexAttribArray(A[k]);
     gl.disableVertexAttribArray(A.aUV);
   }
 }
 return {reset,update,draw:drawBatch,ready:()=>!!renderer,covered:()=>covered,
   stats:()=>({active:active.length,drawn:lastDrawn,limit:budget().limit,emitters:emitters.length,ready:!!renderer,failed,covered,bufferBytes:renderer?data.byteLength:0})};
})();
