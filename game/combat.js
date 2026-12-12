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
    weaponGuard:!isPlayer&&!!(f?.tactic==='guard'&&f.tacticLeft>0&&!f.stagger&&!f.swing),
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
  clearEnemyTactic(f);cancelEnemyMelee(f);f.walking=false;f.stagger=Math.max(f.stagger||0,duration);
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
// C01.06: local tactical policy, using visible wind-up rather than a predicted hit.
// These fields are transient and are never serialized with the enemy entity.
function enemyPersonality(e){
  if(e.id==='boss0')return 'boss';
  if(e.id.startsWith('crypt'))return 'defensive';
  if(banditCamp(e)&&e.id.endsWith('-0'))return 'opportunist';
  return 'aggressive';
}
function clearEnemyTactic(f){
  f.tactic=null;f.tacticLeft=0;f.reactionLeft=0;f.reactionAction=null;
}
function tickEnemyTactics(f,dt){
  f.defenseCD=Math.max(0,(f.defenseCD||0)-dt);
  f.retreatCD=Math.max(0,(f.retreatCD||0)-dt);
  f.retreatCheck=Math.max(0,(f.retreatCheck||0)-dt);
  f.tacticLeft=Math.max(0,(f.tacticLeft||0)-dt);
  if(!f.tacticLeft)f.tactic=null;
}
function enemyPlayerAttackSlots(){
  let count=0;
  for(const e of enemies){
    const swing=foeMoves.get(e.id)?.swing;
    if(e.hp>0&&swing&&!swing.spent&&dist(e,player)<8)count++;
  }
  return count;
}
function tacticalStep(e,f,angle,speed,dt,facePlayer=true){
  const x=e.x+Math.sin(angle)*speed*dt,z=e.z+Math.cos(angle)*speed*dt;
  if(Math.abs(x)>=248||Math.abs(z)>=248||height(x,z)<=.35||collides(x,z)||
    !OutlandNavigation.segment(e,{x,z},collides))return false;
  const camp=banditCamp(e);
  if(camp&&dist(camp,{x,z})>25)return false;
  if(e.id.startsWith('crypt')&&!cryptInside(x,z))return false;
  if(enemies.some(other=>other!==e&&other.hp>0&&Math.hypot(other.x-x,other.z-z)<.68&&
    Math.hypot(other.x-x,other.z-z)<dist(e,other)))return false;
  if(Math.hypot(player.x-x,player.z-z)<.85)return false;
  e.x=x;e.z=z;e.yaw=facePlayer?Math.atan2(player.x-x,player.z-z):angle;
  f.walking=true;return true;
}
function updateHumanTactics(e,f,d,dt){
  const tuning=CombatBalance.ai,t=tuning.profiles[enemyPersonality(e)],profile=enemyCombatProfile(e);
  const heading=Math.atan2(player.x-e.x,player.z-e.z);
  e.yaw=heading;
  if(f.tactic==='guard')return true;
  if(f.tactic==='dodge'||f.tactic==='retreat'){
    const angle=f.tactic==='dodge'?heading+Math.PI*.75*f.side:heading+Math.PI;
    const speed=f.tactic==='dodge'?tuning.dodgeSpeed:t.pace;
    if(!tacticalStep(e,f,angle,speed,dt))clearEnemyTactic(f);
    return true;
  }
  const swing=attackPending,elapsed=swing?swing.duration-attackAnim:0;
  const visible=swing&&d<=swing.profile.reach+.7&&elapsed<=swing.profile.windup+swing.profile.active&&
    Math.cos(Math.atan2(e.x-player.x,e.z-player.z)-swing.heading)>.45;
  if(visible&&f.seenSwing!==swing){
    f.seenSwing=swing;f.reactionAction=null;f.reactionLeft=0;
    if(!(f.defenseCD>0)&&!(f.counter>0)){
      const roll=Math.random(),heavy=swing.profile.kind==='heavy';
      const dodge=t.dodge*(heavy?1.35:.7),block=profile.weapon==='sword'?t.block:0;
      f.reactionAction=roll<dodge?'dodge':roll<dodge+block?'guard':null;
      f.reactionLeft=t.reaction+Math.random()*.10;
    }
  }
  if(f.reactionAction){
    if(!visible||f.seenSwing!==swing){f.reactionAction=null;}
    else{
      f.reactionLeft-=dt;
      if(f.reactionLeft<=0){
        f.tactic=f.reactionAction;f.reactionAction=null;f.defenseCD=tuning.defenseCooldown;
        f.side=Math.random()<.5?-1:1;
        f.tacticLeft=f.tactic==='guard'?tuning.guardTime:tuning.dodgeTime;
        if(f.tactic==='dodge')tacticalStep(e,f,heading+Math.PI*.75*f.side,tuning.dodgeSpeed,dt);
        return true;
      }
      // A pending reaction is a commitment to wait, not an instant defense.
      return true;
    }
  }
  const exposed=attackAnim>0&&combatVisual(player).name==='recovery';
  const low=e.hp<=(e.id==='boss0'?25:20),strained=(f.posture||0)>=70;
  if((low||strained)&&!(f.retreatCD>0)&&!(f.retreatCheck>0)&&!(f.counter>0)&&d<2.4){
    f.retreatCheck=.5;
    if(Math.random()<t.retreat){
      f.tactic='retreat';f.tacticLeft=tuning.retreatTime;f.retreatCD=tuning.retreatCooldown;
      return true;
    }
  }
  const slots=enemyPlayerAttackSlots();
  if(d<1.8&&e.cd<=0&&slots<tuning.maxAttackers&&!(f.counter>0)){
    // Commit immediately into an observable recovery opening; otherwise use
    // a small bounded decision delay to vary attack starts.
    if(exposed||playerStagger>0||f.attackWait===0){
      f.attackWait=null;
      if(beginEnemyMelee(e,f,profile))return true;
    }else{
      f.attackWait=Math.max(0,(f.attackWait??(.12+Math.random()*.30))-dt);
      return true;
    }
  }else f.attackWait=null;
  if((d>2.0||d>=1.8&&e.cd<=0&&!(f.counter>0))&&slots<tuning.maxAttackers){
    f.walking=actorStep(e,player,t.pace,dt);return true;
  }
  // During cooldown or when another opponent owns the attack slot, circle
  // instead of entering the same line. Direction changes only on obstruction.
  if(!f.orbitSide)f.orbitSide=Math.random()<.5?-1:1;
  const radial=d<1.2?-.45:d>2.5?.45:0;
  const orbit=heading+Math.PI*.5*f.orbitSide-radial*f.orbitSide;
  if(!tacticalStep(e,f,orbit,t.pace*.65,dt)){
    f.orbitSide*=-1;
    tacticalStep(e,f,heading+Math.PI*.5*f.orbitSide,t.pace*.65,dt);
  }
  return true;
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
