// Existing balance, expressed once. No renderer, DOM or world dependencies.
const CombatBalance = (() => {
  const weapon=(damage,reach,type,extra={})=>Object.freeze({damage,reach,type,
    stamina:9,windup:.29,active:.15,recovery:.24,cooldown:0,cone:.35,height:1.8,...extra});
  const enemy=(damage,type='blunt',extra={})=>weapon(damage,2.25,type,
    {stamina:0,windup:.58,active:.1,recovery:.25,cooldown:1.2,...extra});
  const weapons=Object.freeze({
    fist:weapon(16,1.85,'blunt',{weapon:'fist',stamina:6,windup:.18,active:.15,recovery:.19}),axe:weapon(32,2.55,'slash',{weapon:'axe',stamina:13,windup:.38,active:.20,recovery:.36}),sword:weapon(40,2.85,'slash',{weapon:'sword',stamina:9,windup:.27,active:.19,recovery:.24}),
    bow:weapon(28,24,'pierce',{weapon:'bow',stamina:12,windup:0,active:.1,recovery:.75,cone:.7})
  });
  // Three light strikes and a separate committed heavy strike, per existing weapon.
  const heavyTuning=Object.freeze({
    fist:{damage:24,stamina:12,windup:.32,active:.18,recovery:.36},
    axe:{damage:52,stamina:23,windup:.58,active:.24,recovery:.52},
    sword:{damage:60,stamina:18,windup:.44,active:.22,recovery:.42}
  });
  const combo=Object.freeze({max:3});
  const moves=Object.freeze(Object.fromEntries(['fist','axe','sword'].map(id=>{
    const base=weapons[id];
    const light=Object.freeze([1,2,3].map(step=>Object.freeze({...base,kind:'light',step,
      damage:Math.round(base.damage*[1,1.10,1.20][step-1]),
      stamina:base.stamina+(step-1)*2,
      recovery:base.recovery+(step===3?.10:0)})));
    return [id,Object.freeze({light,heavy:Object.freeze({...base,...heavyTuning[id],kind:'heavy',step:1})})];
  })));
  function playerMove(id,kind='light',step=1){
    const m=moves[id];
    return kind==='heavy'?m?.heavy:m?.light[step-1];
  }
  const enemies=Object.freeze({
    wanderer:enemy(10,'blunt',{weapon:'fist'}),wolf:enemy(12,'pierce'),boar:enemy(15),
    bandit:enemy(13,'slash',{weapon:'sword'}),captain:enemy(18,'slash',{weapon:'sword'}),
    sentinel:enemy(14,'slash',{weapon:'sword'}),knight:enemy(20,'slash',{weapon:'sword'}),boss:enemy(18,'blunt',{weapon:'sword'}),
    enragedBoss:enemy(24,'blunt',{windup:.42,weapon:'sword'}),
    guard:enemy(14,'slash',{reach:2.15,windup:0,cooldown:1.8}),
    raidGuard:enemy(12,'blunt',{reach:1.9,windup:0,cooldown:1.8}),
    boarGuard:enemy(18,'blunt',{reach:1.9,windup:0,cooldown:1.8}),
    raidStructure:enemy(12,'blunt',{reach:1.1,windup:0,cooldown:1.8}),
    boarStructure:enemy(20,'blunt',{reach:1.1,windup:0,cooldown:1.8})
  });
  const armor=Object.freeze({leatherArmor:Object.freeze({reduction:.20}),wardenArmor:Object.freeze({reduction:.35})});
  const shield=Object.freeze({minimum:5,cost:12,damageFactor:.2,cone:.25,drain:5});
  const dodge=Object.freeze({cost:17,duration:.32,cooldown:.85});
  const hit=Object.freeze({reaction:.3,recovery:.35,cooldown:.55});
  const parry=Object.freeze({window:.22,cooldown:.75,cost:8,stagger:1.25,strain:35});
  const posture=Object.freeze({max:100,delay:1.4,regen:24,playerStagger:.85,enemyStagger:1.15,
    counterWindow:1.8,counterFactor:1.25,blockedFactor:1.4,
    light:Object.freeze({fist:15,axe:25,sword:20}),
    heavy:Object.freeze({fist:35,axe:58,sword:46})});
  // Human opponents only: defensive actions have bounded duration and a shared cooldown.
  const ai=Object.freeze({maxAttackers:2,guardFactor:.55,guardTime:.48,dodgeTime:.30,
    dodgeSpeed:4.4,defenseCooldown:2.2,retreatTime:.60,retreatCooldown:5,
    profiles:Object.freeze({
      aggressive:Object.freeze({reaction:.22,block:.18,dodge:.18,retreat:.20,pace:2.45}),
      defensive:Object.freeze({reaction:.20,block:.42,dodge:.20,retreat:.30,pace:2.15}),
      opportunist:Object.freeze({reaction:.18,block:.27,dodge:.32,retreat:.25,pace:2.55}),
      boss:Object.freeze({reaction:.20,block:.26,dodge:.12,retreat:.12,pace:2.35})
    })});
  const duration=p=>p.windup+p.active+p.recovery;
  return Object.freeze({weapons,enemies,armor,shield,dodge,hit,duration,combo,playerMove,parry,posture,ai});
})();
