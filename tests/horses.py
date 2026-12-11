from pathlib import Path
from playwright.sync_api import sync_playwright
import json, math
root=Path(__file__).resolve().parent
raw=(root.parent/'index.html').read_text()
stub=(root/'fauna.py').read_text().split("stub='''",1)[1].split("'''",1)[0]
def seed(x=0,z=0,inv=None,**extra):return dict(v=1,player=dict(x=x,z=z,hp=100,st=100,food=100,water=100,heading=0),inv=inv or {},harvested=[],built=[],clock=12,stage=0,kills=0,xp=0,enemies=[],yaw=0,pitch=.22,discovered=[],**extra)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']); errors=[]
 def load(data, mobile=False):
  page=b.new_page(viewport={'width':1000,'height':600},has_touch=mobile,is_mobile=mobile);page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(raw.replace('<script>',stub.replace('OLD',json.dumps(data))+'<script>',1),wait_until='domcontentloaded');assert page.evaluate('!!window.__outland'),page.locator('#errortext').text_content();page.locator('#continue').click();return page
 def state(page):return page.evaluate('window.__outland.state()')
 def save(page):return page.evaluate("JSON.parse(localStorage.getItem('outland.world.v1'))")
 page=load(seed());s=state(page);assert len(s['horses'])==3 and not s['mounted']; h=s['horses'][0];page.close();print('migration + horses:',s['horses'],flush=True)
 page=load(seed(h['x'],h['z']));page.keyboard.press('h');assert state(page)['horses'][0]['trust']==0;page.close()
 page=load(seed(h['x'],h['z'],{'berry':3}));
 for i in range(3):
  page.keyboard.press('h');page.wait_for_function(f'window.__outland.state().horses[0].trust==={i+1}',timeout=5000);page.wait_for_timeout(850)
 s=state(page);assert s['horses'][0]['trust']==3 and s['inv'].get('berry',0)==0 and s['xp']==35,s;print('tame: consumes 3 berries, 35 XP once',flush=True)
 page.keyboard.press('h');page.wait_for_function("window.__outland.state().mounted==='h0'",timeout=6000);s=state(page);data=save(page);assert data['mounted']=='h0';assert math.hypot(s['player']['x']-s['horses'][0]['x'],s['player']['z']-s['horses'][0]['z'])<.01;page.close();print('mount and save',flush=True)
 page=load(data,True);assert state(page)['mounted']=='h0';assert page.locator('#mountStatus').is_visible();page.keyboard.press('q');assert state(page)['attackAnim']==0;page.keyboard.press('Space');assert state(page)['player']['grounded'];page.wait_for_timeout(600);page.locator('#mount').dispatch_event('pointerdown',{'pointerId':3,'pointerType':'touch'});page.wait_for_function('window.__outland.state().mounted===null',timeout=6000);d=state(page);assert math.hypot(d['player']['x']-d['horses'][0]['x'],d['player']['z']-d['horses'][0]['z'])>1.2;assert save(page)['mounted'] is None;assert d['xp']==35;page.close();print('mobile dismount + save + no combat on mount',flush=True)
 hs=s['horses'];h=hs[1];h['trust']=3;data=seed(h['x'],h['z'],horses=hs,mounted=h['id']);page=load(data);a=state(page);assert a['mounted']=='h1';page.keyboard.down('w');page.wait_for_timeout(1300);page.keyboard.up('w');d=state(page);assert math.hypot(d['player']['x']-a['player']['x'],d['player']['z']-a['player']['z'])>.25,(a,d);assert math.hypot(d['player']['x']-d['horses'][1]['x'],d['player']['z']-d['horses'][1]['z'])<.001;page.close();print('mounted movement synchronized',flush=True)
 # Rear wall at z=79.4; a mount must stop short of it.
 hs[1].update(x=89,z=76,yaw=0,trust=3);page=load(seed(89,76,horses=hs,mounted='h1'));assert state(page)['mounted']=='h1';page.keyboard.down('w');page.wait_for_timeout(1700);page.keyboard.up('w');d=state(page);assert 76.1<d['player']['z']<78.5,d;page.close();print('stable rear wall blocks horse footprint',flush=True)
 assert not errors,errors;b.close()
