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
  return Object.freeze({melee,projectile,nearest});
})();
