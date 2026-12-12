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
  const f=foeMoves.get(e.id),profile=f?.profile||enemyCombatProfile(e);
  const remaining=f?.wind>0?f.wind+profile.active+profile.recovery:f?.recover||0;
  return CombatCore.phase(profile,remaining);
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
  if(result.damage>3)characterAnimation.cue(player,'HIT_REACTION',result.reaction);
  hitEffects.push({x:player.x,z:player.z,life:.7,kind:'hurt',text:'−'+result.damage});sound('hurt');
}
function projectileCombatHit(arrow,target){
  const defender=combatActor(target),evidence=CombatDetection.projectile(defender,{x:arrow.vx,z:arrow.vz},true);
  const result=CombatCore.resolve(arrow.combatSource,defender,arrow.combatProfile,evidence,{projectile:true});
  if(result.hit)deliverCombatHit(target,result);
}
