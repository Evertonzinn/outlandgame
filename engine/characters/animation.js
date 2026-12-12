// G02: visual-only hierarchy. Simulation, hit timing and saves remain owned by runtime.
const characterAnimation = (() => {
  const bones = [
    ['Root',-1,0,0,0], ['Pelvis',0,0,.88,0],
    ['Spine',1,0,1.04,0], ['Chest',2,0,1.26,0],
    ['Neck',3,0,1.435,0], ['Head',4,0,1.55,0],
    ['LeftShoulder',3,-.257,1.355,0], ['LeftElbow',6,-.33,1.07,0],
    ['LeftHand',7,-.33,.84,.08], ['RightShoulder',3,.257,1.355,0],
    ['RightElbow',9,.33,1.07,0], ['RightHand',10,.33,.84,.08],
    ['LeftHip',1,-.145,.88,0], ['LeftKnee',12,-.145,.49,0],
    ['LeftFoot',13,-.145,.14,0], ['RightHip',1,.145,.88,0],
    ['RightKnee',15,.145,.49,0], ['RightFoot',16,.145,.14,0]
  ];
  const boneIndex = Object.fromEntries(bones.map((b,i)=>[b[0],i]));
  const sockets = Object.freeze({rightHand:11,leftHand:8,back:3,waist:1});
  const priorities = Object.freeze({IDLE:0,WALK:1,RUN:1,SPRINT:1,TURN:2,
    LAND:3,JUMP:4,INTERACT:5,GATHER:6,BLOCK:7,ATTACK:8,HIT_REACTION:9,DEAD:10});
  const actors = new Map(), templates = new Map();
  let time = 0, sweep = 0;
  const wrap = a => Math.atan2(Math.sin(a),Math.cos(a));
  const smooth = t => {t=clamp(t,0,1);return t*t*(3-2*t);};
  const material = (hex,id) => {let c=rgb(hex);c[0]+=id*2;return c;};
  function matrices(s) {
    for(let i=0;i<bones.length;i++) {
      const b=bones[i], m=s.world[i], k=i*3, a=s.pose;
      const cx=Math.cos(a[k]),sx=Math.sin(a[k]),cy=Math.cos(a[k+1]),sy=Math.sin(a[k+1]),cz=Math.cos(a[k+2]),sz=Math.sin(a[k+2]);
      const r=s.rotation;
      r[0]=cz*cy;r[1]=cz*sy*sx-sz*cx;r[2]=cz*sy*cx+sz*sx;
      r[3]=sz*cy;r[4]=sz*sy*sx+cz*cx;r[5]=sz*sy*cx-cz*sx;
      r[6]=-sy;r[7]=cy*sx;r[8]=cy*cx;
      if(b[1]<0) {m.set(r,0);m[9]=0;m[10]=s.lift;m[11]=0;continue;}
      const p=s.world[b[1]], pb=bones[b[1]], x=b[2]-pb[2],y=b[3]-pb[3],z=b[4]-pb[4];
      for(let row=0;row<3;row++)for(let col=0;col<3;col++)m[row*3+col]=p[row*3]*r[col]+p[row*3+1]*r[3+col]+p[row*3+2]*r[6+col];
      m[9]=p[0]*x+p[1]*y+p[2]*z+p[9];
      m[10]=p[3]*x+p[4]*y+p[5]*z+p[10];
      m[11]=p[6]*x+p[7]*y+p[8]*z+p[11];
    }
  }
  function state(e) {
    let s=actors.get(e);if(s)return s;
    s={x:e.x,z:e.z,yaw:e.heading??e.yaw??0,speed:0,forward:0,lateral:0,turn:0,
      gait:0,age:0,name:'IDLE',progress:0,phase:'',cue:null,grounded:e.grounded!==false,land:0,
      pose:new Float32Array(bones.length*3),target:new Float32Array(bones.length*3),
      world:bones.map(()=>new Float32Array(12)),rotation:new Float32Array(9),lift:0,
      revision:0,elapsed:0,attackSeen:false,parts:new Map(),events:[],seen:time};
    matrices(s);actors.set(e,s);return s;
  }
  function event(s,name) {
    if(s.events.length===8)s.events.shift();
    s.events.push({name,state:s.name,progress:s.progress,time});
  }
  function cue(e,name,duration,kind='') {
    if(animalKind(e))return;
    if(!(name in priorities)||!Number.isFinite(duration)||duration<=0)return;
    const s=state(e);
    if(s.name==='DEAD'||(s.cue&&priorities[s.cue.name]>priorities[name]))return;
    s.cue={name,duration,left:duration,kind};
  }
  // C01.02: one deterministic local pose for both skinning and melee queries.
  function meleePose(out,profile,progress) {
    out.fill(0);
    const set=(name,x=0,y=0,z=0)=>{const k=boneIndex[name]*3;out[k]=x;out[k+1]=y;out[k+2]=z;};
    const total=CombatBalance.duration(profile),a=profile.windup/total,b=(profile.windup+profile.active)/total;
    const p=clamp(progress,0,1),wind=p<a?smooth(p/a):1,release=p>b?1-smooth((p-b)/(1-b)):1;
    const w=wind*release, swing=smooth((p-a)/(b-a)),direction=profile.step===2?-1:1,yaw=mix(1.05,-1.1,swing)*direction;
    const fist=profile.weapon==='fist',axe=profile.weapon==='axe';
    if(profile.kind==='heavy'&&!fist){
      // An overhead strike uses the same deterministic pose for visuals and contact.
      const angle=mix(-2.45,-.85,swing);
      set('Pelvis',.06*w,.08*w);set('Spine',.11*swing*w);
      set('Chest',.18*swing*w,-.12*w);
      set('RightShoulder',angle*w,.06*w,.12*w);
      set('RightElbow',mix(-.65,-.12,swing)*w);
      set('RightHand',2.95*w);
    }else if(fist){
      const heavy=profile.kind==='heavy',punch=p<a?.45:mix(.45,1,smooth((p-a)/(b-a)));
      set('Chest',(heavy?.20:.06)*w,.12*w*direction);
      set('RightShoulder',-1.45*punch*w,.08*w*direction,.02*w);
      set('RightElbow',(-.85+.72*punch)*w);
      set('RightHand',.08*w);
    }else{
      set('Pelvis',0,yaw*.13*w);
      set('Spine',.04*w,0);
      set('Chest',.04*w,yaw*.22*w);
      set('RightShoulder',-(axe?1.36:1.25)*w,yaw*.83*w,.035*w);
      set('RightElbow',-.2*w);
      set('RightHand',(axe?3.02:2.95)*w);
    }
    set('LeftShoulder',-.4*w,0,-.17*w);set('LeftElbow',-.65*w);
    set('LeftHip',-.08*w);set('RightHip',.1*w);set('LeftKnee',.12*w);set('RightKnee',.08*w);
  }
  const meleeScratch={pose:new Float32Array(bones.length*3),world:bones.map(()=>new Float32Array(12)),rotation:new Float32Array(9),lift:0};
  function worldPoint(actor,heading,scale,p){
    const c=Math.cos(heading),s=Math.sin(heading);
    return [actor.x+(p[0]*c+p[2]*s)*scale,actor.y+p[1]*scale,actor.z+(-p[0]*s+p[2]*c)*scale];
  }
  function socketPoint(s,index,p,actor,heading,scale=1){
    const m=s.world[index], [x,y,z]=p;
    return worldPoint(actor,heading,scale,[m[0]*x+m[1]*y+m[2]*z+m[9],m[3]*x+m[4]*y+m[5]*z+m[10],m[6]*x+m[7]*y+m[8]*z+m[11]]);
  }
  function characterScale(e){
    if(e===player||e.role)return 1;
    return e.id==='boss0'||e.id?.startsWith('crypt')?1.35:1.08;
  }
  function meleeSample(actor,profile,heading,elapsed){
    meleePose(meleeScratch.pose,profile,elapsed/CombatBalance.duration(profile));matrices(meleeScratch);
    const scale=characterScale(actor.entity),point=p=>socketPoint(meleeScratch,sockets.rightHand,p,actor,heading,scale);
    const hand=point([0,0,0]);
    // Coordinates match the G02 weapon mesh: sword blade, axe cutting edge, bare hand.
    if(profile.weapon==='sword')return {hand,a:point([0,.14,0]),b:point([0,.92,0]),radius:.055*scale};
    if(profile.weapon==='axe')return {hand,a:point([.10,.32,0]),b:point([.24,.45,0]),radius:.105*scale};
    return {hand,a:hand,b:point([0,-.08,0]),radius:.12*scale};
  }
  function hurtboxes(actor){
    const e=actor.entity,kind=animalKind(e),heading=actor.heading;
    if(kind){
      const deer=kind==='deer',boar=kind==='boar',h=deer?1.03:boar?.64:.78,l=deer?.64:boar?.59:.63,w=deer?.21:boar?.32:.23;
      const p=v=>worldPoint(actor,heading,1,v),capsule=(a,b,r,part)=>({a:p(a),b:p(b),radius:r,part});
      return [capsule([0,h,-l*.65],[0,h,l*.65],w,'body'),
        capsule([0,h,.37],[0,h+(deer?.43:boar?.05:.19),l+.32],.17,'head')];
    }
    const scale=characterScale(e),s=state(e);
    const p=(name,offset=[0,0,0])=>socketPoint(s,boneIndex[name],offset,actor,heading,scale);
    const capsule=(a,b,r,part)=>({a:p(a),b:p(b),radius:r*scale,part});
    const result=[capsule('Pelvis','Chest',.24,'torso'),
      {a:p('Head'),b:p('Head',[0,.16,0]),radius:.15*scale,part:'head'}];
    for(const side of ['Left','Right']){
      result.push(capsule(side+'Shoulder',side+'Elbow',.10,'arm'),capsule(side+'Elbow',side+'Hand',.09,'arm'),
        capsule(side+'Hip',side+'Knee',.115,'leg'),capsule(side+'Knee',side+'Foot',.095,'leg'));
    }
    return result;
  }
  function animate(e,s,dt) {
    const isPlayer=e===player, yawNow=e.heading??e.yaw??0,physicalEnemy=!isPlayer&&!!foeMoves.get(e.id)?.swing;
    s.seen=time;s.elapsed+=dt;
    const distanceToPlayer=isPlayer?0:dist(e,player);
    const hz=distanceToPlayer>28?6:distanceToPlayer>16?15:touch?30:60;
    if(s.elapsed<1/hz&&!(e.hp<=0)&&!(isPlayer&&attackAnim>0)&&!physicalEnemy)return;
    dt=s.elapsed;s.elapsed=0;
    const dx=e.x-s.x,dz=e.z-s.z,distance=Math.hypot(dx,dz);
    const travel=distance<Math.max(2,dt*16)?distance:0, blend=1-Math.exp(-dt*12);
    const velocity=travel/Math.max(dt,.001), sn=Math.sin(yawNow),cs=Math.cos(yawNow);
    s.speed=mix(s.speed,velocity,blend);
    s.forward=mix(s.forward,travel?(dx*sn+dz*cs)/Math.max(distance,.001):0,blend);
    s.lateral=mix(s.lateral,travel?(dx*cs-dz*sn)/Math.max(distance,.001):0,blend);
    s.turn=mix(s.turn,clamp(wrap(yawNow-s.yaw)/Math.max(dt,.001),-5,5),blend);
    s.x=e.x;s.z=e.z;s.yaw=yawNow;s.age+=dt;s.seen=time;
    // Phase follows displacement, including blocked movement; no frame-based walking.
    s.gait+=travel*TAU/(s.speed>4.5?2.8:1.9);
    if(isPlayer&&e.grounded&&!s.grounded)s.land=.2;
    s.grounded=e.grounded!==false;s.land=Math.max(0,s.land-dt);
    if(s.cue){s.cue.left-=dt;if(s.cue.left<=0)s.cue=null;}
    let name=s.speed>.12?(s.speed>4.5?'SPRINT':s.speed>2.1?'RUN':'WALK'):Math.abs(s.turn)>.7?'TURN':'IDLE', progress=0;
    const f=isPlayer?null:foeMoves.get(e.id);
    if(f?.wind>0)s.attackSeen=true;
    if(s.cue?.name==='HIT_REACTION'||!f||(!f.wind&&!f.recover))s.attackSeen=false;
    const attacking=isPlayer?attackAnim>0:physicalEnemy||!!(s.attackSeen&&f&&(f.wind>0||f.recover>0));
    if(isPlayer&&!e.grounded)name='JUMP';else if(s.land>0)name='LAND';
    if(s.cue){name=s.cue.name;progress=1-s.cue.left/s.cue.duration;}
    if(isPlayer&&guarding||!isPlayer&&f?.tactic==='guard'&&f.tacticLeft>0){name='BLOCK';progress=0;}
    if(attacking){name='ATTACK';progress=combatVisual(e).progress;}
    if(s.cue?.name==='HIT_REACTION'&&!(isPlayer&&attacking)&&!physicalEnemy){name='HIT_REACTION';progress=1-s.cue.left/s.cue.duration;}
    if(e.hp!==undefined&&e.hp<=0){name='DEAD';progress=1;}
    if(name!==s.name){event(s,'exit');s.name=name;s.age=0;s.phase='';s.progress=progress;event(s,'enter');}
    s.progress=progress;
    const profile=isPlayer?(s.cue?.kind==='bow'?CombatBalance.weapons.bow:playerAttackProfile):
      physicalEnemy?f.swing.profile:e.guardId!==undefined?CombatBalance.enemies.guard:s.cue?.kind==='defense'?CombatBalance.enemies.raidGuard:f?.profile||enemyCombatProfile(e);
    const total=CombatBalance.duration(profile),activeStart=profile.windup/total,recoveryStart=(profile.windup+profile.active)/total;
    if(name==='ATTACK') {
      // Visual markers read authoritative combat timing; they never apply damage.
      const active=activeStart,recovery=recoveryStart;
      const phase=progress<active?'wind-up':progress<recovery?'active':'recovery';
      if(phase!==s.phase){s.phase=phase;event(s,phase);}
    } else s.phase='';
    const a=s.target;a.fill(0);
    const set=(bone,x=0,y=0,z=0)=>{const k=boneIndex[bone]*3;a[k]=x;a[k+1]=y;a[k+2]=z;};
    const effort=clamp(s.speed/3.8,0,1),run=clamp((s.speed-3.8)/3.2,0,1);
    const stride=Math.sin(s.gait)*(.42+run*.2)*effort;
    const direction=s.forward<-.2?-1:1;
    set('Spine',.018*Math.sin(time*2.4)+run*.13,0,-s.lateral*.055*effort);
    set('Chest',0,-s.turn*.025,-s.turn*.012);
    set('Head',-.018*Math.sin(time*2.4),s.turn*.025);
    set('Pelvis',0,Math.sin(s.gait)*.035*effort,Math.cos(s.gait)*.025*effort);
    set('LeftHip',stride*direction,0,-s.lateral*.12*effort);
    set('RightHip',-stride*direction,0,-s.lateral*.12*effort);
    set('LeftKnee',.02+Math.max(0,-Math.sin(s.gait))*(.65+run*.35)*effort);
    set('RightKnee',.02+Math.max(0,Math.sin(s.gait))*(.65+run*.35)*effort);
    set('LeftFoot',-Math.max(0,-Math.sin(s.gait))*.25*effort);
    set('RightFoot',-Math.max(0,Math.sin(s.gait))*.25*effort);
    set('LeftShoulder',-stride*.72,0,-.045);set('RightShoulder',stride*.72,0,.045);
    set('LeftElbow',-.08-run*.6);set('RightElbow',-.08-run*.6);
    let lift=.006*Math.sin(time*2.4)+.018*Math.cos(s.gait*2)*effort;
    if(name==='JUMP'){set('LeftHip',-.2);set('RightHip',-.4);set('LeftKnee',.5);set('RightKnee',.65);set('LeftShoulder',-.3);set('RightShoulder',-.3);}
    if(name==='LAND'){let k=s.land/.2;lift-=.045*k;set('LeftHip',-.15*k);set('RightHip',-.15*k);set('LeftKnee',.35*k);set('RightKnee',.35*k);set('Spine',.12*k);}
    if(name==='ATTACK'||name==='GATHER') {
      const p=progress, gather=name==='GATHER', low=gather&&['fiber','berry','wheat'].includes(s.cue?.kind);
      const active=gather?.29/.68:activeStart, end=gather?.44/.68:recoveryStart;
      const swing=p<active?mix(.1,-2.25,smooth(p/active)):p<end?mix(-2.25,-.35,smooth((p-active)/(end-active))):mix(-.35,.1,smooth((p-end)/(1-end)));
      set('RightShoulder',low?-.55:swing,.12,low?.1:.22);
      set('RightElbow',low?-.6:-.3-Math.sin(p*Math.PI)*.5);
      set('RightHand',-.18,0,-.12);
      set('Chest',low?.42:.12*Math.sin(p*Math.PI),Math.sin(p*TAU)*.22);
      set('LeftShoulder',-.3,0,-.22);set('LeftElbow',-.6);
    }
    if(name==='ATTACK'&&s.cue?.kind==='bow'){
      set('RightShoulder',-1.35,0,.12);set('RightElbow',-.15);set('RightHand',1.2);
      set('LeftShoulder',-1.1,-.2,-.2);set('LeftElbow',-1.2*(1-smooth(progress)));set('Chest',0,-.12);
    }
    if(name==='BLOCK'){if(isPlayer){set('LeftShoulder',-1.05,.25,-.18);set('LeftElbow',-.45,0,.1);set('LeftHand',.35);set('RightShoulder',-.55);set('RightElbow',-.6);set('Chest',.06,-.14);}else{set('RightShoulder',-1.05,-.22,.18);set('RightElbow',-.65);set('RightHand',2.25,0,.25);set('LeftShoulder',-.5,0,-.18);set('LeftElbow',-.7);set('Chest',.08,.12);set('LeftKnee',.18);set('RightKnee',.18);lift=-.035;}}
    if(name==='INTERACT'){set('RightShoulder',-.8);set('RightElbow',-.45);set('Chest',.12);}
    if(name==='HIT_REACTION'){const recoil=Math.sin(progress*Math.PI);set('Spine',-.18*recoil);set('Chest',-.12*recoil,0,(s.cue?.kind==='right'?.2:s.cue?.kind==='left'?-.2:.08)*recoil);set('Head',.12*recoil);}
    if(name==='DEAD'){set('Root',-1.4);lift=.12;}
    const physicalMelee=(isPlayer&&attacking||physicalEnemy)&&name==='ATTACK';
    if(physicalMelee){meleePose(a,profile,progress);lift=0;}
    const weight=name==='DEAD'||physicalMelee?1:1-Math.exp(-dt*(name==='ATTACK'?24:14));
    for(let i=0;i<a.length;i++)s.pose[i]=mix(s.pose[i],a[i],weight);
    s.lift=mix(s.lift,lift,weight);matrices(s);s.revision++;
  }
  function update(dt) {
    time+=dt;
    animate(player,state(player),dt);
    for(const e of residents)if(dist(e,player)<65)animate(e,state(e),dt);
    for(const e of enemies)if(e.hp>0&&!animalKind(e)&&dist(e,player)<65)animate(e,state(e),dt);
    if(time-sweep>2){sweep=time;for(const [e,s] of actors)if(time-s.seen>3){dispose(s);actors.delete(e);}}
  }
  function template(key,create) {
    if(!templates.has(key)){const t=create();t.ranges=t.ranges.filter(r=>r.end>r.start).map(r=>({...r,index:boneIndex[r.bone]}));templates.set(key,t);}
    return templates.get(key);
  }
  function equipment(id,socket='rightHand') {
    return template(id+':'+socket,()=>{
      const v=[],wood=material('735037',3),steel=material('bac3c5',4),leather=material('4e3527',3);
      if(id==='sword'||id==='spear'){
        branch(v,[0,-.13,0],[0,id==='spear'?1.1:.16,0],.03,.026,wood,8);
        if(id==='sword')box(v,0,.08,0,.25,.045,.06,steel);
        const base=id==='spear'?1.1:.14,tip=id==='spear'?1.5:.92,w=id==='spear'?.07:.047;
        const q=[[-w,base,0],[0,base,.022],[w,base,0],[0,base,-.022]];
        for(let i=0;i<4;i++)tri(v,q[i],q[(i+1)%4],[0,tip,0],shade(steel,i%2?.85:1));
      }else if(id==='axe'||id==='pickaxe'){
        branch(v,[0,-.13,0],[0,.52,0],.035,.03,wood,8);
        if(id==='axe'){box(v,.07,.39,0,.32,.19,.055,steel);box(v,.23,.36,0,.025,.25,.07,steel);}
        else{branch(v,[-.27,.35,0],[0,.49,0],.013,.05,steel,6);branch(v,[0,.49,0],[.3,.37,0],.05,.012,steel,6);}
      }else if(id==='bow'){
        let prev=[0,-.48,.02];for(let i=1;i<=12;i++){const p=[0,-.48+i*.08,Math.sin(i/12*Math.PI)*.2+.02];branch(v,prev,p,.023,.023,wood,6);prev=p;}branch(v,[0,-.48,.02],[0,.48,.02],.004,.004,leather,4);
      }else if(id==='shield'){
        oval(v,0,0,.08,.26,.36,.06,wood,12,6);oval(v,0,0,.14,.075,.075,.04,steel,8,5);
        branch(v,[-.12,0,0],[.12,0,0],.025,.025,leather,6);
      }
      const bone=sockets[socket],b=bones[bone];
      const offset=socket==='back'?[0,0,-.31]:socket==='waist'?[.23,0,0]:[0,0,0];
      for(let i=0;i<v.length;i+=9){v[i]+=b[2]+offset[0];v[i+1]+=b[3]+offset[1];v[i+2]+=b[4]+offset[2];}
      return {vertices:new Float32Array(v),ranges:[{bone:b[0],start:0,end:v.length}]};
    });
  }
  function armor(id) {
    return template(id,()=>{
      const v=new Float32Array(makeArmor(id,true)),ranges=[];
      // Armor consists of independent primitives: classify triangles, never split their material.
      for(let i=0;i<v.length;i+=27){let x=(v[i]+v[i+9]+v[i+18])/3,y=(v[i+1]+v[i+10]+v[i+19])/3;
        const bone=y>1.52?'Head':Math.abs(x)>.22&&y>1.3?(x<0?'LeftShoulder':'RightShoulder'):'Chest';
        if(ranges.length&&ranges[ranges.length-1].bone===bone)ranges[ranges.length-1].end=i+27;
        else ranges.push({bone,start:i,end:i+27});
      }return {vertices:v,ranges};
    });
  }
  function skin(s,t,part) {
    const src=t.vertices,out=part.vertices;
    for(const range of t.ranges){const b=bones[range.index],m=s.world[range.index];
      for(let i=range.start;i<range.end;i+=9){const x=src[i]-b[2],y=src[i+1]-b[3],z=src[i+2]-b[4];
        out[i]=m[0]*x+m[1]*y+m[2]*z+m[9];out[i+1]=m[3]*x+m[4]*y+m[5]*z+m[10];out[i+2]=m[6]*x+m[7]*y+m[8]*z+m[11];
        const nx=src[i+3],ny=src[i+4],nz=src[i+5];out[i+3]=m[0]*nx+m[1]*ny+m[2]*nz;out[i+4]=m[3]*nx+m[4]*ny+m[5]*nz;out[i+5]=m[6]*nx+m[7]*ny+m[8]*nz;
        if(range.index===2){
          // Smooth torso binding between pelvis and chest avoids a rigid abdominal seam.
          const w=smooth((src[i+1]-.88)/.44);
          for(let axis=0;axis<3;axis++){
            const row=axis*3,lo=s.world[1],hi=s.world[3],lb=bones[1],hb=bones[3];
            const lp=lo[row]*(src[i]-lb[2])+lo[row+1]*(src[i+1]-lb[3])+lo[row+2]*(src[i+2]-lb[4])+lo[9+axis];
            const hp=hi[row]*(src[i]-hb[2])+hi[row+1]*(src[i+1]-hb[3])+hi[row+2]*(src[i+2]-hb[4])+hi[9+axis];
            out[i+axis]=mix(lp,hp,w);
            out[i+3+axis]=mix(lo[row]*nx+lo[row+1]*ny+lo[row+2]*nz,hi[row]*nx+hi[row+1]*ny+hi[row+2]*nz,w);
          }
        }
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,part.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,out);
  }
  function renderPart(s,t,e,y,scale,distant) {
    if(distant){t.staticMesh||=mesh(t.vertices);draw(t.staticMesh,e.x,y,e.z,s.yaw,scale);return;}
    let part=s.parts.get(t);
    if(!part){part={b:gl.createBuffer(),n:t.vertices.length/9,vertices:new Float32Array(t.vertices),revision:-1};gl.bindBuffer(gl.ARRAY_BUFFER,part.b);gl.bufferData(gl.ARRAY_BUFFER,part.vertices,gl.DYNAMIC_DRAW);s.parts.set(t,part);}
    part.seen=frame;
    if(part.revision!==s.revision){skin(s,t,part);part.revision=s.revision;}
    draw(part,e.x,y,e.z,s.yaw,scale);
  }
  function render(e,y) {
    const s=state(e),isPlayer=e===player,boss=!e.role&&!isPlayer&&(e.id==='boss0'||e.id?.startsWith('crypt'));
    const role=isPlayer?'':e.role||(boss?'guard':'enemy'),scale=characterScale(e);
    const distant=!isPlayer&&dist(e,player)>(['potato','low','mobile'].includes(quality)?16:28);
    const t=template('body:'+role,()=>makeHuman(role==='enemy',0,role==='enemy'?'':role,0,false,true));
    renderPart(s,t,e,y,scale,distant);
    if(isPlayer&&equippedArmor&&count(equippedArmor))renderPart(s,armor(equippedArmor),e,y,scale,distant);
    let weapon=isPlayer?(attackAnim>0?playerAttackProfile.weapon:s.cue?.kind==='bow'&&bowCD>0?'bow':weaponId()):foeMoves.get(e.id)?.swing?.profile.weapon||(e.role==='guard'||boss||banditCamp(e)?'sword':'fist');
    if(isPlayer&&s.name==='GATHER')weapon=['tree','pine'].includes(s.cue?.kind)&&count('axe')?'axe':'fist';
    const visible=!isPlayer||weapon==='bow'||selected===weapon||s.name==='ATTACK'||s.name==='GATHER';
    if(weapon!=='fist'&&visible)renderPart(s,equipment(weapon),e,y,scale,distant);
    if(isPlayer&&count('shield'))renderPart(s,equipment('shield','leftHand'),e,y,scale,distant);
    // Release unequipped buffers; shadow and color passes reuse the same revision.
    for(const [t,p] of s.parts)if(frame-p.seen>2){gl.deleteBuffer(p.b);s.parts.delete(t);}
  }
  function dispose(s){for(const p of s.parts.values())gl.deleteBuffer(p.b);s.parts.clear();}
  function reset(){for(const s of actors.values())dispose(s);actors.clear();time=sweep=0;}
  function snapshot(){const s=actors.get(player);return s?{state:s.name,progress:s.progress,phase:s.phase,speed:s.speed,events:s.events.map(e=>({...e}))}:null;}
  return {update,render,cue,reset,sockets,priorities,snapshot,meleeSample,hurtboxes};
})();
