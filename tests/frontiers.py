from pathlib import Path
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parent
raw=(root.parent/'index.html').read_text()
stub=(root/'fauna.py').read_text().split("stub='''",1)[1].split("'''",1)[0]
def enemy(id,x,z,hp,cd=10):return dict(id=id,x=x,z=z,hp=hp,yaw=0,homeX=x,homeZ=z,cd=cd)
def seed(x,z,inv=None,foes=None,**extra):return dict(v=1,player=dict(x=x,z=z,hp=100,st=100,food=100,water=100,heading=3.14159),inv=inv or {},harvested=[],built=[],clock=12,stage=0,kills=0,xp=0,enemies=foes or [],yaw=3.14159,pitch=.22,discovered=[],**extra)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);errors=[]
 def load(data):
  page=b.new_page(viewport={'width':1000,'height':600});page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(raw.replace('<script>',stub.replace('OLD',json.dumps(data))+'<script>',1),wait_until='domcontentloaded');assert page.evaluate('!!window.__outland'),page.locator('#errortext').text_content();page.locator('#continue').click();return page
 def state(page):return page.evaluate('window.__outland.state()')
 def save(page):return page.evaluate("JSON.parse(localStorage.getItem('outland.world.v1'))")
 page=load(seed(-133.4,58));assert len(state(page)['enemies'])==27;page.keyboard.press('f');s=state(page);assert s['chestClaims']==['crypt-supply'] and s['inv']['gold']==12 and s['inv']['hide']==3,s;page.wait_for_timeout(650);page.keyboard.press('f');assert state(page)['inv']['gold']==12;data=save(page);page.close();page=load(data);page.keyboard.press('f');assert state(page)['inv']['gold']==12;page.close();print('SUPPLY: old save migration, one-time chest, reload OK',flush=True)
 page=load(seed(-128,50.5,{'sword':1},[enemy('crypt0',-128,53,40)]));page.keyboard.down('w');page.wait_for_timeout(1250);page.keyboard.up('w');s=state(page);assert s['player']['z']>=48.4 and not s['cryptGateOpen'],s;page.close();print('GATE: closed blocks movement',flush=True)
 page=load(seed(-128,54.7,{'sword':1},[enemy('crypt0',-128,53,40)]));page.keyboard.press('q');page.wait_for_function("window.__outland.state().cryptGateOpen",timeout=7000);assert next(e for e in state(page)['enemies'] if e['id']=='crypt0')['hp']==0;assert save(page)['enemies'][0]['hp']==0;page.close();print('SENTINEL: melee kill, gate opened and death persisted',flush=True)
 dead=[enemy('crypt0',-128,53,0),enemy('crypt1',-128,42,0)]
 page=load(seed(-128,50.5,foes=dead));page.keyboard.down('w');page.wait_for_function('window.__outland.state().player.z<47.5',timeout=10000);page.keyboard.up('w');page.close();print('GATE: open passage traversed',flush=True)
 page=load(seed(-128,40.3,foes=[dead[0],enemy('crypt1',-128,42,100)]));page.keyboard.press('f');assert not state(page)['chestClaims'];page.close();print('SEALED CHEST: requires both guards defeated',flush=True)
 page=load(seed(-128,40.3,foes=dead));page.keyboard.press('f');s=state(page);assert s['chestClaims']==['crypt-relic'] and s['inv']['wardenArmor']==1 and s['inv']['gold']==32 and s['inv']['arrow']==12,s;page.keyboard.press('e');page.locator('[data-use=wardenArmor]').click();assert state(page)['equippedArmor']=='wardenArmor';assert 'EQUIPADA' in page.locator('[data-use=wardenArmor]').inner_text();data=save(page);page.close();page=load(data);assert state(page)['equippedArmor']=='wardenArmor';page.keyboard.press('f');assert state(page)['inv']['gold']==32;page.keyboard.press('e');page.locator('[data-use=wardenArmor]').click();assert state(page)['equippedArmor'] is None;page.close();print('RELIC: treasure once, armor equipped, persisted and unequipped',flush=True)
 page=load(seed(0,0,{'hide':5,'fiber':4,'stone':2}));page.keyboard.press('c');page.locator('[data-craft=leatherArmor]').click();assert state(page)['inv']['leatherArmor']==1 and page.locator('[data-craft=leatherArmor]').is_disabled();page.locator('#close').click();page.keyboard.press('e');page.locator('[data-use=leatherArmor]').click();assert state(page)['equippedArmor']=='leatherArmor';page.close();print('CRAFT: leather armor recipe, no duplicate',flush=True)
 for armor,expected in [('leatherArmor',92),('wardenArmor',93)]:
  page=load(seed(0,0,{armor:1},[enemy('e0',0,-1.65,60,0)],equippedArmor=armor));page.wait_for_function('window.__outland.state().player.hp<100',timeout=8000);assert state(page)['player']['hp']==expected,state(page);page.close()
 print('DEFENSE: melee damage 10 -> 8 (leather) / 7 (warden)',flush=True)
 # The crypt wall/gate must intercept an arrow even when an actor is directly behind it.
 page=load(seed(-128,50.2,{'bow':1,'arrow':1},[enemy('crypt0',-133,54,80),enemy('crypt1',-128,45.5,100)]));page.keyboard.press('6');page.keyboard.press('q');page.wait_for_timeout(1800);s=state(page);assert next(e for e in s['enemies'] if e['id']=='crypt1')['hp']==100 and s['inv'].get('arrow',0)==0,s;page.close();print('PROJECTILE: gate blocks arrow',flush=True)
 # Quest reward with a previously claimed relic, then reload to prevent repeats.
 page=load(seed(80,75.9,{'gold':32},dead,chestClaims=['crypt-relic'],sideQuests={'crypt':1}));page.keyboard.press('f');assert state(page)['mode']=='dialog',state(page);page.locator('[data-side=crypt]').click();assert state(page)['sideQuests']['crypt']==2 and state(page)['inv']['gold']==60;assert page.locator('[data-side=crypt]').is_disabled();data=save(page);page.close();page=load(data);page.keyboard.press('f');assert page.locator('[data-side=crypt]').is_disabled();page.close();print('QUEST: crypt reward once after reload',flush=True)
 assert not errors,errors;b.close()
