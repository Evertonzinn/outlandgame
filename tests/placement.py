from pathlib import Path
from playwright.sync_api import sync_playwright
import json, math
root=Path(__file__).resolve().parent
raw=(root.parent/'index.html').read_text().replace('window.__outland={', "window.__placementTest={reason:placementReason,screen:(x,z)=>projectActor(x,height(x,z),z)};window.__outland={")
stub=(root/'fauna.py').read_text().split("stub='''",1)[1].split("'''",1)[0]
def seed():return dict(v=1,player=dict(x=0,z=0,hp=100,st=100,food=100,water=100,heading=math.pi/2),inv={'fence':4,'wall':2,'farm':1},harvested=[],built=[],clock=12,stage=7,kills=0,xp=0,enemies=[],yaw=math.pi/2,pitch=.48,discovered=[])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);errors=[]
 page=b.new_page(viewport={'width':1100,'height':650},has_touch=True,is_mobile=True)
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(raw.replace('<script>',stub.replace('OLD',json.dumps(seed()))+'<script>',1),wait_until='domcontentloaded');page.locator('#continue').click();page.wait_for_timeout(400)
 def state():return page.evaluate('__outland.state()')
 def preview():return page.evaluate('__outland.construction()')
 def home():return page.evaluate('__outland.homestead()')
 def enter(id):page.keyboard.press('e');page.locator('[data-use='+id+']').click()
 enter('fence');assert state()['inv']['fence']==4 and len(home())==0 and preview() is not None
 # actual screen coordinates from renderer projection, not a direct call to placement
 pos=page.evaluate('''(()=>{let p=__outland.construction(),w=innerWidth,h=innerHeight;for(let x=2.5;x<=10;x+=1.25)for(let z=-5;z<=5;z+=1.25){if(x===p.x&&z===p.z)continue;let a=__placementTest.screen(x,z);if(!a||a[0]<w*.20||a[0]>w*.77||a[1]<h*.20||a[1]>h*.66)continue;if(!__placementTest.reason('fence',x,z,1)&&!__placementTest.reason('fence',x,z,0))return {x,z,a}}})()''')
 assert pos,'no visible site'
 page.touchscreen.tap(*pos['a']);v=preview();assert (v['x'],v['z'])==(pos['x'],pos['z']),(v,pos);assert not v['error'],v
 assert len(home())==0 and state()['inv']['fence']==4
 page.locator('#buildRotate').tap();assert preview()['rot']==0
 page.locator('#buildConfirm').tap();assert len(home())==1 and state()['inv']['fence']==3 and home()[0]['rot']==0 and home()[0]['x']==pos['x'] and home()[0]['z']==pos['z']
 assert page.locator('#buildConfirm').is_disabled();page.locator('#buildCancel').tap();assert preview() is None and state()['inv']['fence']==3
 print('actual touchscreen ray, no pre-confirm consumption, rotate, exact placement, overlap and cancel passed',flush=True)
 # choose an adjacent corner on any valid side; use arrow nudge UI (no direct mutation)
 enter('fence');assert preview()['rot']==1
 corner=page.evaluate('''(()=>{let e=__outland.homestead()[0];for(let dx of [-1.25,1.25])for(let dz of [-1.25,1.25]){let x=e.x+dx,z=e.z+dz;if(!__placementTest.reason('fence',x,z,1))return {x,z}}})()''')
 assert corner,'no valid corner near selected segment'
 def nudge_to(target):
  for axis,neg,posi in [('x','-1,0','1,0'),('z','0,-1','0,1')]:
   delta=round((target[axis]-preview()[axis])/1.25)
   for _ in range(abs(delta)):page.locator('[data-nudge="'+(neg if delta<0 else posi)+'"]').tap()
 nudge_to(corner);assert not preview()['error'],preview();page.locator('#buildConfirm').tap();assert len(home())==2 and state()['inv']['fence']==2
 page.locator('#buildCancel').tap();
 d=page.evaluate("JSON.parse(localStorage.getItem('outland.world.v1'))");assert len(d['built'])==2 and d['built'][1]['rot']==1 and d['inv']['fence']==2
 print('L-shaped corner, nudge controls, persistent placement passed',flush=True)
 # cancelling a farm preview does not spend item or alter built
 enter('farm');page.locator('#buildCancel').tap();assert state()['inv']['farm']==1 and len(home())==2
 # menu interruption clears preview safely
 enter('wall');page.keyboard.press('e');assert preview() is None and state()['inv']['wall']==2
 assert not errors,errors;b.close();print('farm cancellation and panel interruption passed',flush=True)
