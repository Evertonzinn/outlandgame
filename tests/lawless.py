from pathlib import Path
from playwright.sync_api import sync_playwright
import json,math
root=Path(__file__).resolve().parent
raw=(root.parent/'index.html').read_text()
stub=(root/'fauna.py').read_text().split("stub='''",1)[1].split("'''",1)[0]
def seed(x=0,z=0,**extra):
 d=dict(v=1,player=dict(x=x,z=z,hp=100,st=100,food=100,water=100,heading=math.pi/2),inv={},harvested=[],built=[],clock=12,stage=0,kills=0,xp=0,enemies=[],yaw=math.pi/2,pitch=.22,discovered=[]);d.update(extra);return d
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']); errors=[]
 def load(data):
  page=b.new_page(viewport={'width':900,'height':500});page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(raw.replace('<script>',stub.replace('OLD',json.dumps(data))+'<script>',1),wait_until='domcontentloaded');assert page.evaluate('!!window.__outland'),page.locator('#errortext').text_content();page.locator('#continue').click();return page
 def state(page):return page.evaluate('__outland.state()')
 def sample(page,x,z):return page.evaluate('([x,z])=>__outland.sampleTerrain(x,z)',[x,z])
 page=load(seed(174,100));s=state(page);assert len(s['enemies'])==27,s;assert page.evaluate('__outland.factions().reputation')==0
 for x,z in [(174,69),(-73,100)]:
  assert sample(page,x+9,z)['blocked'];assert not sample(page,x,z+9)['blocked'];assert sample(page,x-5,z-4)['blocked']
 old=next(e for e in s['enemies'] if e['id']=='bandit-east-0');page.wait_for_function(f"Math.hypot(__outland.state().enemies.find(e=>e.id==='bandit-east-0').x-{old['x']},__outland.state().enemies.find(e=>e.id==='bandit-east-0').z-{old['z']})>.3",timeout=10000);page.close();print('migration, palisades, gates, patrol OK',flush=True)
 page=load(seed(174,63.9));page.keyboard.press('f');assert 'camp-east' not in state(page)['chestClaims'];page.close();print('camp chest locked',flush=True)
 dead=[dict(id=f'bandit-{c}-{i}',x=x,z=z,hp=0,yaw=0,homeX=x,homeZ=z,cd=10) for c,x,z in [('east',174,69),('west',-73,100)] for i in range(3)]
 page=load(seed(174,63.9,enemies=dead));page.keyboard.press('f');s=state(page);assert s['inv']['gold']==24 and 'camp-east' in s['chestClaims'],s;assert page.evaluate('__outland.factions().reputation')==60;d=page.evaluate("JSON.parse(localStorage.getItem('outland.world.v1'))");page.close();page=load(d);page.keyboard.press('f');assert state(page)['inv']['gold']==24;page.close();print('camp chest one-time, reputation derived on reload',flush=True)
 page=load(seed(174,72,inv={'sword':1},enemies=[dict(id='bandit-east-0',x=174,z=70.4,hp=40,yaw=0,homeX=174,homeZ=70.4,cd=10)]));page.keyboard.press('q');page.wait_for_function("__outland.factions().reputation===10",timeout=7000);assert state(page)['inv']['gold']==9;page.close();print('captain melee kill and reward',flush=True)
 page=load(seed(69,58.9,enemies=dead,sideQuests={'lawless':1}));page.keyboard.press('f');assert state(page)['mode']=='dialog',state(page);page.locator('[data-side=lawless]').click();assert state(page)['inv']['gold']==50 and page.evaluate('__outland.factions().reputation')==100;assert page.locator('[data-side=lawless]').is_disabled();page.close();print('quest reward once',flush=True)
 page=load(seed(73,61.5,inv={'gold':10},enemies=dead));page.keyboard.press('f');assert state(page)['mode']=='dialog',state(page);page.locator('[data-coin="buy:berry"]').click();assert state(page)['inv']['gold']==7 and state(page)['inv']['berry']==3,state(page);page.close();print('ally market discount applied',flush=True)
 assert not errors,errors;b.close()
