// Runtime adapter: world snapshots, collision evidence and effect delivery.
// The core never reads inventory, WebGL, DOM, saves or AI collections.
function combatActor(e,structure=false){
  const isPlayer=e===player,g=e.guardId===undefined?null:hiredGuards.find(g=>g.id===e.guardId),f=foeMoves.get(e.id);
  return {entity:e,x:e.x,z:e.z,y:structure?(byId.get(e.id)?.y??height(e.x,e.z)):isPlayer?player.y:ground(e.x,e.z),
    heading:e.heading??e.yaw??0,hp:structure?structureHP(e):isPlayer?player.hp:g?guardHP(g):e.hp??0,
    team:isPlayer||g||structure?'allied':'hostile',
    enabled:mode==='play'&&(isPlayer?!mounted&&!placement:g?!g.paused: true),
    stamina:isPlayer?player.st:null,armor:isPlayer&&equippedArmor&&count(equippedArmor)?equippedArmor:null,
    shield:isPlayer&&count('shield')>0,guarding:isPlayer&&guarding,dodging:isPlayer&&dodgeTime>0,
    attacking:isPlayer?attackAnim>0:!!f?.wind,
    recovery:isPlayer?bowCD:Math.max(f?.recover||0,g?e.guardCD||0:e.cd||0),
    invulnerable:isPlayer&&dist(player,SITES[1])<16};
}
function enemyCombatProfile(e){
  const profiles=CombatBalance.enemies,kind=animalKind(e);
  return e.id==='boss0'?(e.hp<=50?profiles.enragedBoss:profiles.boss):
    e.id==='crypt0'?profiles.sentinel:e.id==='crypt1'?profiles.knight:
    banditCamp(e)?(e.id.endsWith('-0')?profiles.captain:profiles.bandit):profiles[kind]||profiles.wanderer;
}
function combatVisual(e){
  if(e===player)return CombatCore.phase(playerAttackProfile,attackAnim);
  const f=foeMoves.get(e.id),profile=f?.swing?.profile||f?.profile||enemyCombatProfile(e);
  if(f?.swing)return CombatCore.phase(profile,f.swing.duration-f.swing.elapsed);
  const remaining=f?.wind>0?f.wind+profile.active+profile.recovery:f?.recover||0;
  return CombatCore.phase(profile,remaining);
}
// C01.03: humanoid attacks against the player use the same rig-driven active window.
function beginEnemyMelee(e,f,profile){
  const actor=combatActor(e),start=CombatCore.begin(actor,profile,actor.heading,player);
  if(!start.ok)return false;
  f.profile=profile;f.swing={...start.attack,elapsed:0};f.wind=profile.windup;f.recover=0;
  return true;
}
function cancelEnemyMelee(f){
  f.swing=null;f.wind=0;
}
function advanceEnemyMelee(e,f,dt){
  const swing=f.swing,profile=swing.profile,previous=swing.elapsed;
  const activeEnd=profile.windup+profile.active;
  swing.elapsed=Math.min(swing.duration,previous+dt);
  f.wind=Math.max(0,profile.windup-swing.elapsed);
  f.recover=f.wind>0?0:Math.max(0,swing.duration-swing.elapsed);
  if(previous<profile.windup&&swing.elapsed>=profile.windup)e.cd=profile.cooldown;
  const from=Math.max(previous,profile.windup),to=Math.min(swing.elapsed,activeEnd);
  if(!swing.spent&&to>=from){
    const source=combatActor(e),target=combatActor(player);
    const eligible=source.enabled&&source.hp>0&&target.hp>0&&!target.invulnerable&&!target.dodging&&
      dist(e,player)<profile.reach&&Math.abs(source.y-target.y)<=profile.height&&
      (!e.id.startsWith('crypt')||cryptInside(player.x,player.z))&&lineClear(e,player);
    let selected=null,method='miss';
    if(eligible&&!mounted){
      target.hurtboxes=characterAnimation.hurtboxes(target);
      selected=CombatDetection.sweepMelee(source,[target],profile,swing.heading,from,to,
        t=>characterAnimation.meleeSample(source,profile,swing.heading,t),
        (_defender,hand,point)=>combatWeaponClear(hand,point));
      if(selected)method='physical';
    }
    // Match the C01.02.1 gameplay compatibility policy. No assistance before
    // the end of the active window, and never extend range or ignore obstacles.
    if(!selected&&eligible&&swing.elapsed>=activeEnd){
      const contact=CombatDetection.melee(source,target,profile,swing.heading,
        combatWeaponClear([source.x,source.y+1,source.z],[target.x,target.y+.8,target.z]));
      if(contact.connected){selected={defender:target,contact};method='assisted';}
    }
    if(selected||swing.elapsed>=activeEnd){
      swing.spent=true;
      const result=selected?CombatCore.resolve(source,target,profile,selected.contact):null;
      lastEnemyMeleeResult={attacker:e.id,weapon:profile.weapon,method,damage:result?.damage??0,
        reason:result?.reason??(selected?null:'no-contact'),blocked:!!result?.blocked};
      if(result?.hit){
        if(selected.contact.point)result.impact=selected.contact.point;
        const side=Math.sin(Math.atan2(source.x-target.x,source.z-target.z)-target.heading);
        result.reactionSide=side>.25?'right':side<-.25?'left':'';
        deliverCombatHit(player,result);
      }
    }
  }
  if(swing.elapsed>=swing.duration){cancelEnemyMelee(f);f.recover=0;}
}
function combatPair(attacker,target,profile,structure=false){
  const a=combatActor(attacker),d=combatActor(target,structure);
  const evidence=CombatDetection.melee(a,d,profile,a.heading,
    structure?defenseLine(attacker,target):lineClear(attacker,target),
    structure?defenseReach(attacker,target):undefined);
  const result=CombatCore.resolve(a,d,profile,evidence);
  if(result.hit)deliverCombatHit(target,result,structure);
  return result;
}
function deliverCombatHit(target,result,structure=false){
  if(!result.hit)return;
  if(structure){defenseDamage(target,result);return;}
  if(target.guardId!==undefined){hurtGuard(target,result);return;}
  if(target!==player){damageEnemy(target,result);return;}
  player.hp=result.nextHP;player.st=Math.max(0,player.st-result.staminaCost);
  if(result.guardBroken||player.st<=CombatBalance.shield.minimum)setGuard(false);
  if(result.blocked){hitEffects.push({x:player.x,z:player.z,life:.7,kind:'guard',text:'BLOQUEIO'});sound('hit');}
  hurtFlash=result.damage>3?.38:.09;
  if(result.damage>3)characterAnimation.cue(player,'HIT_REACTION',result.reaction,result.reactionSide||'');
  hitEffects.push({x:result.impact?.[0]??player.x,y:result.impact?.[1],z:result.impact?.[2]??player.z,life:.7,kind:'hurt',text:'−'+result.damage});sound('hurt');
}
function projectileCombatHit(arrow,target){
  const defender=combatActor(target),evidence=CombatDetection.projectile(defender,{x:arrow.vx,z:arrow.vz},true);
  const result=CombatCore.resolve(arrow.combatSource,defender,arrow.combatProfile,evidence,{projectile:true});
  if(result.hit)deliverCombatHit(target,result);
}
