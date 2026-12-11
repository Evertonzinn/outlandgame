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
 page=load(seed());w=page.evaluate('__outland.waterways()');print(w,flush=True);assert len(w['bridges'])==2 and w['fall']['drop']>4.5
 bridge=w['bridges'][1];x,z=bridge['x'],bridge['z'];hs=state(page)['horses'];
 for br in w['bridges']:
  for dx in [-9,-6,-3,0,3,6,9]:
   a=sample(page,br['x']+dx,br['z']);assert a['bridge'] and not a['blocked'] and a['mountable'],(br,dx,a);assert abs(a['ground']-br['y'])<.1,a
  assert sample(page,br['x'],br['z']+2.12)['blocked']
 r=132+7*math.sin(90*.025)+3*math.sin(90*.067);a=sample(page,r,90);assert a['wet'] and not a['mountable'] and a['ground']>a['height'];assert sample(page,w['fall']['x'],w['fall']['z'])['blocked'];print('bridge deck, rails, wading, cascade and mount collision OK',flush=True)
 page.close()
 hs[0].update(x=x-11.5,z=z,yaw=math.pi/2,trust=3);page=load(seed(x-11.5,z,horses=hs,mounted='h0'));assert state(page)['mounted']=='h0',state(page);page.keyboard.down('w');page.wait_for_function(f'__outland.state().player.x>{x+11.5}',timeout=18000);page.keyboard.up('w');st=state(page);assert abs(st['player']['z']-z)<.15 and st['mounted']=='h0';assert abs(st['horses'][0]['x']-st['player']['x'])<.001;print('mounted bridge traversal:',st['player']['x'],flush=True);page.close()
 page=load(seed(x,z+2.12));st=state(page);assert not sample(page,st['player']['x'],st['player']['z'])['blocked'];page.close();print('old save on rail relocated',flush=True)
 page=load(seed(r,90,inv={'campfire':1}));page.keyboard.press('f');st=state(page);assert st['inv'].get('water')==1,st;print('river water collection',flush=True);page.close()
 assert not errors,errors;b.close()
