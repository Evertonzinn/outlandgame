// Spatial evidence only. Obstacles and terrain are supplied by the world adapter.
const CombatDetection = (() => {
  function melee(attacker,defender,profile,heading,clear,distanceOverride) {
    const dx=defender.x-attacker.x,dz=defender.z-attacker.z;
    const distance=distanceOverride??Math.hypot(dx,dz);
    const bearing=Math.atan2(dx,dz),facing=Math.cos(bearing-heading);
    const defenseFacing=Math.cos(bearing+Math.PI-defender.heading);
    const height=Math.abs(defender.y-attacker.y);
    return {connected:Number.isFinite(distance)&&Number.isFinite(height)&&Number.isFinite(facing)&&
      distance<=profile.reach&&height<=profile.height&&facing>profile.cone&&clear,
      distance,facing,defenseFacing,angle:Math.acos(Math.max(-1,Math.min(1,facing)))};
  }
  function projectile(defender,velocity,connected) {
    const bearing=Math.atan2(-velocity.x,-velocity.z);
    return {connected:!!connected,distance:0,facing:1,
      defenseFacing:Math.cos(bearing-defender.heading),angle:0};
  }
  function nearest(attacker,candidates,profile,heading,clear,preferred=null) {
    let best=null,bestDistance=Infinity;
    for(const defender of candidates){
      if(defender.hp<=0||defender.team===attacker.team)continue;
      // Distance/height/cone before the more expensive world ray.
      const contact=melee(attacker,defender,profile,heading,true);
      if(!contact.connected||!clear(defender))continue;
      if(defender.entity===preferred)return {defender,contact};
      if(contact.distance<bestDistance){best={defender,contact};bestDistance=contact.distance;}
    }
    return best;
  }
  // Closest points of two finite segments, including degenerate capsules.
  function segmentContact(a,b,c,d){
    const sub=(x,y)=>x.map((v,i)=>v-y[i]),dot=(x,y)=>x.reduce((s,v,i)=>s+v*y[i],0);
    const u=sub(b,a),v=sub(d,c),w=sub(a,c),aa=dot(u,u),bb=dot(u,v),cc=dot(v,v),dd=dot(u,w),ee=dot(v,w);
    const sat=t=>Math.max(0,Math.min(1,t)),eps=1e-10;
    let s=0,t=0;
    if(aa<=eps&&cc<=eps){}
    else if(aa<=eps)t=sat(ee/cc);
    else if(cc<=eps)s=sat(-dd/aa);
    else {
      const den=aa*cc-bb*bb;
      s=den>eps?sat((bb*ee-cc*dd)/den):0;
      t=(bb*s+ee)/cc;
      if(t<0){t=0;s=sat(-dd/aa);}
      else if(t>1){t=1;s=sat((bb-dd)/aa);}
    }
    const p=a.map((x,i)=>x+u[i]*s),q=c.map((x,i)=>x+v[i]*t),delta=sub(p,q);
    return {distance2:dot(delta,delta),point:p};
  }
  // Subsample only the interval inside the active window, not the whole swing.
  // The caller supplies the same rig pose used by the visual character.
  function sweepMelee(attacker,candidates,profile,heading,from,to,sample,clear){
    if(to<from)return null;
    const steps=Math.max(1,Math.ceil((to-from)*180));
    for(let i=0;i<=steps;i++){
      const time=from+(to-from)*i/steps,weapon=sample(time);
      let best=null,bestDistance=Infinity;
      for(const defender of candidates){
        let contact=null;
        for(const body of defender.hurtboxes){
          const hit=segmentContact(weapon.a,weapon.b,body.a,body.b);
          if(hit.distance2>(weapon.radius+body.radius)**2)continue;
          if(!contact||hit.distance2<contact.distance2)contact={...hit,part:body.part};
        }
        if(!contact||!clear(defender,weapon.hand,contact.point))continue;
        const dx=defender.x-attacker.x,dz=defender.z-attacker.z,distance=Math.hypot(dx,dz);
        if(distance>=bestDistance)continue;
        const bearing=Math.atan2(dx,dz),facing=Math.cos(bearing-heading);
        bestDistance=distance;
        best={defender,contact:{connected:true,point:contact.point,part:contact.part,distance,
          defenseFacing:Math.cos(bearing+Math.PI-defender.heading),angle:Math.acos(Math.max(-1,Math.min(1,facing)))}};
      }
      if(best)return best;
    }
    return null;
  }
  return Object.freeze({melee,projectile,nearest,segmentContact,sweepMelee});
})();
