from pathlib import Path
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parent
raw=(root.parent/'index.html').read_text()
stub=(root/'fauna.py').read_text().split("stub='''",1)[1].split("'''",1)[0]
seed=dict(v=1,player=dict(x=0,z=0,hp=100,st=100,food=100,water=100,heading=0),inv={},harvested=[],built=[],clock=12,stage=0,kills=0,xp=0,enemies=[],yaw=0,pitch=.22,discovered=[])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=b.new_page(viewport={'width':900,'height':500},has_touch=True,is_mobile=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(raw.replace('<script>',stub.replace('OLD',json.dumps(seed))+'<script>',1),wait_until='domcontentloaded');page.wait_for_function('window.__outland && __outland.metrics().normalReady && __outland.metrics().visualAssetsReady && __outland.metrics().tailorReady',timeout=15000);page.locator('#continue').click();page.wait_for_function('__outland.metrics().shadowMapBytes===768*768*6');print('normal atlas and previous atlases loaded; medium shadow 768',flush=True)
 page.locator('[data-panel=pause]').click()
 for name,size in [('high',1024),('ultra',2048),('potato',0),('mobile',0),('medium',768)]:
  page.locator('#quality').click();page.wait_for_function(f'__outland.metrics().shadowMapBytes==={size*size*6}',timeout=10000);assert page.evaluate('__outland.metrics().shadowMapping')==bool(size);print(name,size,'shadow target OK',flush=True)
 assert not errors,errors;b.close()
