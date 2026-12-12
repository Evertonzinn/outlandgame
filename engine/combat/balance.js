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
  const duration=p=>p.windup+p.active+p.recovery;
  return Object.freeze({weapons,enemies,armor,shield,dodge,hit,duration});
})();
