// Rules produce decisions; the adapter alone commits world and audiovisual effects.
const CombatCore = (() => {
  function canStart(actor,profile) {
    if(!profile||!Number.isFinite(actor.hp)||actor.hp<=0)return 'dead';
    if(!actor.enabled)return 'disabled';
    if(actor.attacking||actor.recovery>0)return 'recovery';
    if(actor.dodging||actor.guarding)return 'defending';
    if(actor.stamina!==null&&(!Number.isFinite(actor.stamina)||actor.stamina<profile.stamina))return 'stamina';
    return null;
  }
  function begin(actor,profile,heading,target=null) {
    const reason=canStart(actor,profile);
    if(reason||!Number.isFinite(heading))return {ok:false,reason:reason||'heading'};
    return {ok:true,staminaCost:profile.stamina,attack:{profile,heading,target,spent:false,
      duration:CombatBalance.duration(profile)}};
  }
  function phase(profile,remaining) {
    const duration=CombatBalance.duration(profile),elapsed=Math.max(0,Math.min(duration,duration-remaining));
    return {progress:elapsed/duration,activeStart:profile.windup/duration,
      recoveryStart:(profile.windup+profile.active)/duration,
      name:remaining<=0?'idle':elapsed<profile.windup?'wind-up':elapsed<profile.windup+profile.active?'active':'recovery'};
  }
  function consume(attack,elapsed) {
    if(!attack||attack.spent||!Number.isFinite(elapsed)||elapsed<attack.profile.windup)return false;
    // Consume before hit selection: an empty swing cannot hit later or damage twice.
    attack.spent=true;return true;
  }
  function resolve(attacker,defender,profile,contact,{projectile=false}={}) {
    const miss=reason=>({hit:false,reason,damage:0,staminaCost:0});
    if(!profile||!contact?.connected)return miss('geometry');
    if(!Number.isFinite(defender.hp)||defender.hp<=0)return miss('dead');
    if(attacker.team===defender.team)return miss('friendly');
    if(!projectile&&(!attacker.enabled||!Number.isFinite(attacker.hp)||attacker.hp<=0))return miss('attacker');
    if(defender.invulnerable||defender.dodging)return miss('evaded');
    const reduction=CombatBalance.armor[defender.armor]?.reduction??0;
    const resistance=defender.resistances?.[profile.type]??0;
    if(!Number.isFinite(resistance)||resistance<0||resistance>1)return miss('resistance');
    const shield=CombatBalance.shield;
    const frontal=Number.isFinite(contact.defenseFacing)&&contact.defenseFacing>shield.cone;
    const defending=defender.guarding&&defender.shield&&frontal;
    const blocked=defending&&defender.stamina!==null&&defender.stamina>=shield.cost;
    const guardBroken=defending&&!blocked;
    const raw=profile.damage*(1-reduction)*(1-resistance)*(blocked?shield.damageFactor:1);
    if(!Number.isFinite(raw)||raw<0)return miss('damage');
    const damage=Math.min(defender.hp,Math.ceil(raw));
    return {hit:true,damage,nextHP:defender.hp-damage,killed:damage>=defender.hp,
      blocked,guardBroken,staminaCost:blocked?shield.cost:0,type:profile.type,
      angle:contact.angle,distance:contact.distance,reaction:CombatBalance.hit.reaction};
  }
  function canGuard(actor,hasShield) {
    return actor.enabled&&actor.hp>0&&hasShield&&!actor.attacking&&!actor.dodging&&
      actor.recovery<=0&&actor.stamina>CombatBalance.shield.minimum;
  }
  function canDodge(actor,cooldown) {
    return actor.enabled&&actor.hp>0&&!actor.attacking&&actor.recovery<=0&&cooldown<=0&&actor.stamina>=CombatBalance.dodge.cost;
  }
  return Object.freeze({canStart,begin,phase,consume,resolve,canGuard,canDodge});
})();
