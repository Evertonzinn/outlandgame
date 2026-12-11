from pathlib import Path
from playwright.sync_api import sync_playwright
import json, math
root=Path(__file__).resolve().parent
raw=(root.parent/'index.html').read_text()
stub=(root/'fauna.py').read_text().split("stub='''",1)[1].split("'''",1)[0]
def seed(**extra):
 d=dict(v=1,player=dict(x=0,z=0,hp=100,st=100,food=100,water=100,heading=math.pi/2),inv={'gold':20,'bread':4},harvested=[],built=[],clock=12,stage=7,kills=0,xp=0,enemies=[],yaw=math.pi/2,pitch=.22,discovered=[]);d.update(extra);return d
def obj(kind,x,z,**kw):return dict(type=kind,x=x,z=z,id='build-test-'+kind,**kw)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);errors=[]
 def load(d,cont=True):
  page=browser.new_page(viewport={'width':900,'height':500});page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(raw.replace('<script>',stub.replace('OLD',json.dumps(d))+'<script>',1),wait_until='domcontentloaded');assert page.evaluate('!!window.__outland'),page.locator('#errortext').text_content()
  if cont:page.locator('#continue').click()
  return page
 def state(p):return p.evaluate('__outland.state()')
 def home(p):return p.evaluate('__outland.homestead()')
 def workers(p):return p.evaluate('__outland.settlement()')
 def save(p):return p.evaluate("JSON.parse(localStorage.getItem('outland.world.v1'))")
 built=[obj('farm',2,0,planted=False,growth=0),obj('shelter',-5,0),obj('storage',4,4,stock={'seed':3})]
 page=load(seed(built=built));assert workers(page)==[];page.locator('[data-panel=journal]').click();page.locator('#settlementMenu').click();page.locator('#hireWorker').click();assert len(workers(page))==1,(page.locator('#toast').text_content(),workers(page));assert state(page)['inv']['gold']==10 and state(page)['inv']['bread']==2;assert any(n['name']=='Lena' for n in state(page)['residents']);assert page.locator('#hireWorker').count()==0;page.locator('#close').click();page.wait_for_function('__outland.homestead()[0].planted');assert home(page)[1]['stock']['seed']==2;d=save(page);page.close();print('legacy save, recruitment payment, visible NPC, seed consumption',flush=True)
 d['built'][0]['growth']=59.98;page=load(d);page.wait_for_function('__outland.settlement()[0].harvests===1');assert home(page)[1]['stock']=={'seed':4,'wheat':3};d=save(page);page.close();print('automatic harvest, exact output and persisted state',flush=True)
 page=load(d);assert workers(page)[0]['harvests']==1;page.keyboard.press('n');page.locator('[data-worker="0"]').click();assert workers(page)[0]['paused'];page.locator('#close').click();page.wait_for_timeout(1500);assert not home(page)[0]['planted'];d=save(page);page.close();assert d['settlers'][0]['paused'];print('pause persists and prevents planting',flush=True)
 d['settlers'][0]['paused']=False;d['built'][0].update(planted=True,growth=60);d['built'][2]['stock']={'stone':116,'seed':1};page=load(d);page.wait_for_timeout(1500);assert workers(page)[0]['harvests']==1 and home(page)[0]['planted'] and home(page)[1]['stock']=={'stone':116,'seed':1};page.close();print('full chest blocks harvest without loss',flush=True)
 d['settlers'].append(dict(d['settlers'][0],id=1));page=load(d,False);assert page.locator('#continue').is_disabled();page.close();print('duplicate farm and home assignment rejected',flush=True)
 assert not errors,errors;browser.close()
