from pathlib import Path
from playwright.sync_api import sync_playwright
import json,math
root=Path(__file__).resolve().parent
raw=(root.parent/'index.html').read_text().replace('window.__outland={',"window.__testPlace=(id,x,z,rot)=>homesteadPlace(id,x,z,rot);window.__outland={")
stub=(root/'fauna.py').read_text().split("stub='''",1)[1].split("'''",1)[0]
def seed(x=0,z=0,built=None):return dict(v=1,player=dict(x=x,z=z,hp=100,st=100,food=100,water=100,heading=math.pi/2),inv={'wall':1},harvested=[],built=built or [],clock=12,stage=7,kills=0,xp=0,enemies=[],yaw=math.pi/2,pitch=.22,discovered=[])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 def load(d):
  page=b.new_page();page.set_content(raw.replace('<script>',stub.replace('OLD',json.dumps(d))+'<script>',1),wait_until='domcontentloaded');page.locator('#continue').click();return page
 page=load(seed());pos=page.evaluate("(()=>{for(let x=5;x<=50;x+=2.5)for(let z=-25;z<25;z+=2.5)if(__testPlace('wall',x,z,1)&&__testPlace('wall',x,z+2.5,1)&&!__outland.sampleTerrain(x-3.7,z).blocked)return [x,z]})()");page.close();assert pos
 x,z=pos;page=load(seed(x-3.7,z,[dict(type='wall',x=x,z=z+2.5,rot=1,id='build-test-adjacent')]))
 assert page.evaluate("([x,z])=>__testPlace('wall',x,z,1)",[x,z]);page.keyboard.press('e');page.locator('[data-use=wall]').click();page.locator('#buildConfirm').click();built=page.evaluate('__outland.homestead()');assert len(built)==2 and built[1]['x']==x and built[1]['z']==z and built[1]['rot']==1,built
 assert page.evaluate('([x,z])=>__outland.sampleTerrain(x,z+1.25).blocked',[x,z]);assert not page.evaluate("([x,z])=>__testPlace('wall',x,z,1)",[x,z]);print('adjacent walls snap end-to-end, seam blocks, overlap rejected',flush=True);b.close()
