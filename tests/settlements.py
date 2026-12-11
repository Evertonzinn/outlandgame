from pathlib import Path
from playwright.sync_api import sync_playwright
import json, math
root=Path(__file__).resolve().parent
raw=(root.parent/'index.html').read_text().replace('window.__outland={',"window.__s20={resource:(x,z,type)=>workerResource({x,z,type})?.id,reason:placementReason,clear:lineClear};window.__outland={")
stub=(root/'fauna.py').read_text().split("stub='''",1)[1].split("'''",1)[0]
def seed(**extra):
 d=dict(v=1,player=dict(x=0,z=0,hp=100,st=100,food=100,water=100,heading=math.pi/2),inv={'gold':20,'bread':4},harvested=[],built=[],clock=12,stage=7,kills=0,xp=0,enemies=[],yaw=math.pi/2,pitch=.22,discovered=[]);d.update(extra);return d
def obj(kind,x,z,**kw):return dict(type=kind,x=x,z=z,id='build-test-'+kind,**kw)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);errors=[]
 def load(d):
  page=browser.new_page(viewport={'width':1000,'height':600},has_touch=True,is_mobile=True);page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(raw.replace('<script>',stub.replace('OLD',json.dumps(d))+'<script>',1),wait_until='domcontentloaded');assert page.evaluate('!!window.__outland'),page.locator('#errortext').text_content();page.locator('#continue').click();return page
 def save(p):return p.evaluate("JSON.parse(localStorage.getItem('outland.world.v1'))")
 def structures(p):return p.evaluate('__outland.structures()')
 def edit(p):p.locator('[data-panel=journal]').click();p.locator('#structuresMenu').click()
 d=seed(built=[obj('fence',2.5,0,rot=1),obj('storage',-2,0,stock={'wood':5}),obj('farm',0,4,planted=True,growth=30)])
 page=load(d);edit(page);assert page.locator('[data-remove="1"]').is_disabled();assert page.locator('[data-remove="2"]').is_disabled();page.locator('[data-move="0"]').click();page.locator('#buildCancel').click();assert structures(page)[0]==d['built'][0];edit(page);page.locator('[data-move="0"]').click();page.locator('#buildRotate').click();# find valid target using real validator, then nudge via UI
 target=page.evaluate('''(()=>{for(let x=2.5;x<=10;x+=1.25)for(let z=-5;z<=5;z+=1.25)if((x!==2.5||z!==0)&&!__s20.reason('fence',x,z,0))return {x,z}})()''');assert target
 for axis,neg,posi in [('x','-1,0','1,0'),('z','0,-1','0,1')]:
  delta=round((target[axis]-page.evaluate('__outland.construction()')[axis])/1.25)
  for _ in range(abs(delta)):page.locator('[data-nudge="'+(neg if delta<0 else posi)+'"]').click()
 assert not page.evaluate('__outland.construction().error');page.locator('#buildConfirm').click();b=structures(page)[0];assert b['id']==d['built'][0]['id'] and b['rot']==0 and b['x']==target['x'] and b['z']==target['z'];assert page.evaluate('__outland.state().inv.fence||0')==0;d2=save(page);page.close();print('cancel, occupied chest/crop protection, rotation and exact move with same ID',flush=True)
 # recover fence item, no raw resource grant
 d2['player'].update(x=target['x'],z=target['z']+2);page=load(d2);edit(page);page.locator('[data-remove="0"]').click();assert not any(b['type']=='fence' for b in structures(page));assert page.evaluate('__outland.state().inv.fence')==1;page.close();print('dismantle returns one crafted structure',flush=True)
 d=seed(built=[obj('gate',2.5,0,rot=1,open=False)]);page=load(d);assert page.evaluate('__outland.sampleTerrain(2.5,0).blocked');page.keyboard.press('f');assert structures(page)[0]['open'];assert not page.evaluate('__outland.sampleTerrain(2.5,0).blocked');d=save(page);page.close();page=load(d);assert structures(page)[0]['open'];page.keyboard.press('f');assert not structures(page)[0]['open'];assert page.evaluate('__outland.sampleTerrain(2.5,0).blocked');page.close();print('gate opening, central passage, saved open state, closing',flush=True)
 # Occupied passage cannot be closed.
 d['player'].update(x=2.5,z=0);page=load(d);page.keyboard.press('f');assert structures(page)[0]['open'];page.close();print('occupied gate cannot close',flush=True)
 # moving a nonempty chest retains all stock, only moving is allowed
 d=seed(built=[obj('storage',-2,0,stock={'wood':5,'gold':7})]);page=load(d);edit(page);assert page.locator('[data-remove="0"]').is_disabled();page.locator('[data-move="0"]').click();target=page.evaluate("(()=>{for(let x=-4;x<=4;x+=.25)for(let z=-4;z<=4;z+=.25)if((x!==-2||z!==0)&&!__s20.reason('storage',x,z,0))return {x,z}})()");assert target
 for axis,neg,posi in [('x','-1,0','1,0'),('z','0,-1','0,1')]:
  delta=round((target[axis]-page.evaluate('__outland.construction()')[axis])/.25)
  for _ in range(abs(delta)):page.locator('[data-nudge="'+(neg if delta<0 else posi)+'"]').click()
 page.locator('#buildConfirm').click();assert structures(page)[0]['stock']=={'wood':5,'gold':7} and structures(page)[0]['x']==target['x'];page.close();print('moving stocked chest preserves contents',flush=True)
 # direct test seed near production with valid site and nearby resource found in real world
 for kind,resource in [('woodpost','wood'),('stonepost','stone')]:
  built=[obj(kind,2,0),obj('shelter',-5,0),obj('storage',4,4,stock={})];d=seed(built=built);page=load(d);rid=page.evaluate(f"__s20.resource(2,0,'{kind}')");assert rid,kind
  page.keyboard.press('n');page.locator('#hireWorker').click();assert len(page.evaluate('__outland.settlement()'))==1;assert page.locator('[data-worker="0"]').count()==1;d=save(page);page.close();d['settlers'][0]['progress']=44;page=load(d);page.wait_for_function('__outland.settlement()[0].harvests===1');d=save(page);assert d['built'][2]['stock']=={resource:3} and rid in d['harvested'];page.close();print(kind,'recruitment, finite resource extraction, exact persisted stock',flush=True)
 # Check full extraction chest and release of linked structures without discarding stock.
 d['built'][2]['stock']={'stone':118};d['settlers'][0]['progress']=44;page=load(d);page.wait_for_timeout(1500);assert structures(page)[2]['stock']=={'stone':118};assert page.evaluate('__outland.settlement()[0].harvests')==1;edit(page);assert page.locator('[data-move="0"]').is_disabled();page.locator('#close').click();page.keyboard.press('n');page.once('dialog',lambda dialog:dialog.accept());page.locator('[data-dismiss="0"]').click();assert page.evaluate('__outland.settlement().length')==0;assert structures(page)[2]['stock']=={'stone':118};page.close();print('full extraction chest, linked structure protection, dismissal preserves stock',flush=True)
 assert not errors,errors;browser.close()
