// Runtime adapter: world snapshots, collision evidence and effect delivery.
// The core never reads inventory, WebGL, DOM, saves or AI collections.
function combatActor(e,structure=false){
  const isPlayer=e===player,g=e.guardId===undefined?null:hiredGuards.find(g=>g.id===e.guardId),f=foeMoves.get(e.id);
  return {entity:e,x:e.x,z:e.z,y:structure?(byId.get(e.id)?.y??height(e.x,e.z)):isPlayer?player.y:ground(e.x,e.z),
    heading:e.heading??e.yaw??0,hp:structure?structureHP(e):isPlayer?player.hp:g?guardHP(g):e.hp??0,
    team:isPlayer||g||structure?'allied':'hostile',
    isPlayer,parryable:!isPlayer&&!g&&!structure&&!animalKind(e),
    postureEnabled:!isPlayer&&!g&&!structure&&!animalKind(e),
    parryWindow:isPlayer?parryWindow:0,counterOpen:!isPlayer&&!!(f?.counter>0),
    enabled:mode==='play'&&(isPlayer?!mounted&&!placement:g?!g.paused: true),
    stamina:isPlayer?player.st:null,armor:isPlayer&&equippedArmor&&count(equippedArmor)?equippedArmor:null,
    shield:isPlayer&&count('shield')>0,guarding:isPlayer&&guarding,dodging:isPlayer&&dodgeTime>0,
    attacking:isPlayer?attackAnim>0:!!f?.wind,
    recovery:isPlayer?Math.max(bowCD,playerStagger):Math.max(f?.recover||0,g?e.guardCD||0:e.cd||0),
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
// C01.05: transient combat posture is deliberately outside save data.
function enemyCombatState(e){
  let f=foeMoves.get(e.id);
  if(!f){f={wind:0,recover:0,walking:false};foeMoves.set(e.id,f);}
  return f;
}
function tickEnemyPosture(f,dt){
  f.counter=Math.max(0,(f.counter||0)-dt);
  f.stagger=Math.max(0,(f.stagger||0)-dt);
  f.postureDelay=Math.max(0,(f.postureDelay||0)-dt);
  if(!f.postureDelay&&!f.stagger)f.posture=Math.max(0,(f.posture||0)-CombatBalance.posture.regen*dt);
}
function staggerEnemy(e,f,duration,openCounter){
  cancelEnemyMelee(f);f.walking=false;f.stagger=Math.max(f.stagger||0,duration);
  f.recover=Math.max(f.recover||0,duration);
  e.cd=Math.max(e.cd||0,duration);
  if(openCounter)f.counter=CombatBalance.posture.counterWindow;
  characterAnimation.cue(e,'HIT_REACTION',duration);
}
function applyEnemyPosture(e,result){
  if(e.hp<=0||animalKind(e)||(!result.postureDamage&&!result.counter))return;
  const f=enemyCombatState(e),t=CombatBalance.posture;
  if(result.counter){f.counter=0;hitEffects.push({x:e.x,z:e.z,life:.8,kind:'counter',text:'CONTRA-ATAQUE'});}
  if(result.postureDamage>0){
    const next=CombatCore.postureImpact(f.posture,result.postureDamage);
    f.posture=next.strain;f.postureDelay=t.delay;
    if(next.broken){
      result.postureBroken=true;staggerEnemy(e,f,t.enemyStagger,true);
      hitEffects.push({x:e.x,z:e.z,life:.8,kind:'posture',text:'POSTURA QUEBRADA'});
    }
  }
}
function tickPlayerPosture(dt){
  parryWindow=Math.max(0,parryWindow-dt);parryCooldown=Math.max(0,parryCooldown-dt);
  playerStagger=Math.max(0,playerStagger-dt);playerPostureDelay=Math.max(0,playerPostureDelay-dt);
  if(!playerPostureDelay&&!playerStagger&&!guarding)playerPosture=Math.max(0,playerPosture-CombatBalance.posture.regen*dt);
}
function applyPlayerPosture(result){
  if(!result.postureDamage)return;
  const t=CombatBalance.posture,next=CombatCore.postureImpact(playerPosture,result.postureDamage);
  playerPosture=next.strain;playerPostureDelay=t.delay;
  if(!next.broken)return;
  result.postureBroken=true;playerStagger=Math.max(playerStagger,t.playerStagger);
  queuedMelee=null;attackPending=null;attackAnim=0;dodgeTime=0;parryWindow=0;tapTarget=tapPath=null;
  setGuard(false);characterAnimation.cue(player,'HIT_REACTION',t.playerStagger);
  hitEffects.push({x:player.x,z:player.z,life:.8,kind:'posture',text:'GUARDA QUEBRADA'});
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
        reason:result?.reason??(selected?null:'no-contact'),blocked:!!result?.blocked,parried:!!result?.parried};
      if(result?.hit){
        if(selected.contact.point)result.impact=selected.contact.point;
        const side=Math.sin(Math.atan2(source.x-target.x,source.z-target.z)-target.heading);
        result.reactionSide=side>.25?'right':side<-.25?'left':'';
        deliverCombatHit(player,result,false,e);
        lastEnemyMeleeResult.postureBroken=!!result.postureBroken;
      }
    }
  }
  if(f.swing===swing&&swing.elapsed>=swing.duration){cancelEnemyMelee(f);f.recover=0;}
}
function combatPair(attacker,target,profile,structure=false){
  const a=combatActor(attacker),d=combatActor(target,structure);
  const evidence=CombatDetection.melee(a,d,profile,a.heading,
    structure?defenseLine(attacker,target):lineClear(attacker,target),
    structure?defenseReach(attacker,target):undefined);
  const result=CombatCore.resolve(a,d,profile,evidence);
  if(result.hit)deliverCombatHit(target,result,structure,attacker);
  return result;
}
function deliverCombatHit(target,result,structure=false,attacker=null){
  if(!result.hit)return;
  if(structure){defenseDamage(target,result);return;}
  if(target.guardId!==undefined){hurtGuard(target,result);return;}
  if(target!==player){damageEnemy(target,result);return;}
  player.hp=result.nextHP;player.st=Math.max(0,player.st-result.staminaCost);
  if(result.parried&&attacker){
    parryWindow=0;
    const f=enemyCombatState(attacker),next=CombatCore.postureImpact(f.posture,CombatBalance.parry.strain);
    f.posture=next.strain;f.postureDelay=CombatBalance.posture.delay;
    staggerEnemy(attacker,f,CombatBalance.parry.stagger,true);
    locked=attacker;
    hitEffects.push({x:result.impact?.[0]??player.x,y:result.impact?.[1],z:result.impact?.[2]??player.z,life:.8,kind:'parry',text:'PARRY!'});
    sound('hit');if(player.st<=CombatBalance.shield.minimum)setGuard(false);return;
  }
  applyPlayerPosture(result);
  if(result.guardBroken||player.st<=CombatBalance.shield.minimum)setGuard(false);
  if(result.blocked){hitEffects.push({x:player.x,z:player.z,life:.7,kind:'guard',text:'BLOQUEIO'});sound('hit');}
  hurtFlash=result.damage>3?.38:.09;
  if(result.damage>3&&!result.postureBroken)characterAnimation.cue(player,'HIT_REACTION',result.reaction,result.reactionSide||'');
  hitEffects.push({x:result.impact?.[0]??player.x,y:result.impact?.[1],z:result.impact?.[2]??player.z,life:.7,kind:'hurt',text:'−'+result.damage});sound('hurt');
}
function projectileCombatHit(arrow,target){
  const defender=combatActor(target),evidence=CombatDetection.projectile(defender,{x:arrow.vx,z:arrow.vz},true);
  const result=CombatCore.resolve(arrow.combatSource,defender,arrow.combatProfile,evidence,{projectile:true});
  if(result.hit)deliverCombatHit(target,result);
}
