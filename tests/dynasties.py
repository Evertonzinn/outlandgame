from pathlib import Path
from playwright.sync_api import sync_playwright
import json, math
root=Path(__file__).resolve().parent
raw=(root.parent/'index.html').read_text().replace('window.__outland={',"window.__testPlacement=(x,z)=>homesteadPlace('farm',x,z,0);window.__outland={")
stub=(root/'fauna.py').read_text().split("stub='''",1)[1].split("'''",1)[0]
def seed(**extra):
 d=dict(v=1,player=dict(x=0,z=0,hp=100,st=100,food=60,water=100,heading=math.pi/2),inv={},harvested=[],built=[],clock=12,stage=7,kills=0,xp=0,enemies=[],yaw=math.pi/2,pitch=.22,discovered=[]);d.update(extra);return d
def obj(kind,x,z,**kw):return dict(type=kind,x=x,z=z,id='build-test-'+kind+str(x),**kw)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']); errors=[]
 def load(d,cont=True):
  page=browser.new_page(viewport={'width':900,'height':500});page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(raw.replace('<script>',stub.replace('OLD',json.dumps(d))+'<script>',1),wait_until='domcontentloaded');assert page.evaluate('!!window.__outland'),page.locator('#errortext').text_content()
  if cont:page.locator('#continue').click()
  return page
 def state(p):return p.evaluate('__outland.state()')
 def home(p):return p.evaluate('__outland.homestead()')
 def save(p):return p.evaluate("JSON.parse(localStorage.getItem('outland.world.v1'))")
 page=load(seed());pos=page.evaluate("(()=>{for(let z=-12;z<=12;z++)for(let x=5;x<=20;x++)if(__testPlacement(x,z)&&!__outland.sampleTerrain(x-3.7,z).blocked)return [x-3.7,z]})()");page.close();assert pos;d=seed(inv={'berry':2,'wood':10,'fiber':5});d['player'].update(x=pos[0],z=pos[1]);page=load(d);page.keyboard.press('c');page.locator('[data-craft=seed]').click();page.locator('[data-craft=farm]').click();assert state(page)['inv']['seed']==3 and state(page)['inv']['farm']==1;page.locator('#close').click();page.keyboard.press('e');page.locator('[data-use=farm]').click();page.locator('#buildConfirm').click();print('placement',home(page),page.locator('#toast').text_content(),flush=True);assert len(home(page))==1;page.close();print('legacy migration, seed and plot craft, placement',flush=True)
 farm=obj('farm',2,0,planted=False,growth=0)
 page=load(seed(inv={'seed':3},built=[farm]));page.keyboard.press('f');assert home(page)[0]['planted'] and state(page)['inv']['seed']==2;page.wait_for_timeout(500);page.keyboard.press('f');assert state(page)['inv'].get('wheat',0)==0;d=save(page);assert d['built'][0]['planted'];page.close();d['built'][0]['growth']=59.98
 page=load(d);page.wait_for_function('__outland.homestead()[0].growth===60');page.keyboard.press('f');assert state(page)['inv']['wheat']==3 and state(page)['inv']['seed']==4;assert not home(page)[0]['planted'];d=save(page);page.close();page=load(d);assert not home(page)[0]['planted'] and state(page)['inv']['wheat']==3;page.close();print('planting, immature rejection, growth, harvest and reload',flush=True)
 chest=obj('storage',2,0,stock={});page=load(seed(inv={'wood':8,'stone':120},built=[chest]));page.keyboard.press('f');assert state(page)['mode']=='storage';page.locator('[data-store="in:wood:5"]').click();assert state(page)['inv']['wood']==3 and home(page)[0]['stock']['wood']==5;page.locator('[data-store="out:wood:1"]').click();assert state(page)['inv']['wood']==4 and home(page)[0]['stock']['wood']==4;d=save(page);page.close();page=load(d);page.keyboard.press('f');assert home(page)[0]['stock']['wood']==4;assert state(page)['inv']['wood']==4;page.close();print('storage deposits, withdrawals, conservation and reload',flush=True)
 chest['stock']={'stone':119};page=load(seed(inv={'wood':5},built=[chest]));page.keyboard.press('f');assert page.locator('[data-store="in:wood:5"]').is_disabled();page.locator('[data-store="in:wood:1"]').click();assert home(page)[0]['stock']['wood']==1 and page.locator('[data-store="in:wood:1"]').is_disabled();page.close();print('storage capacity',flush=True)
 chest['stock']={'stone':121};page=load(seed(built=[chest]),False);assert page.locator('#continue').is_disabled();page.close();print('invalid storage save rejected',flush=True)
 wall=obj('wall',2,0,rot=0);fence=obj('fence',0,2,rot=1);page=load(seed(built=[wall,fence],inv={'wheat':4}));assert page.evaluate('__outland.sampleTerrain(2,0).blocked') and page.evaluate('__outland.sampleTerrain(0,2).blocked');page.keyboard.press('c');assert page.locator('[data-craft=bread]').is_disabled();page.close();page=load(seed(built=[obj('campfire',2,0)],inv={'wheat':4}));page.keyboard.press('c');page.locator('[data-craft=bread]').click();assert state(page)['inv']['wheat']==2 and state(page)['inv']['bread']==1;page.locator('#close').click();page.keyboard.press('e');page.locator('[data-use=bread]').click();assert state(page)['player']['food']>94;page.close();print('wall/fence collision, cooking and food',flush=True)
 assert not errors,errors;browser.close()
