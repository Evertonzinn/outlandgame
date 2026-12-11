from playwright.sync_api import sync_playwright
from pathlib import Path
import json
old={'v':1,'player':{'x':0,'z':0,'hp':100,'st':100,'food':100,'water':100,'heading':0},'inv':{'axe':1,'wood':10,'stone':10,'fiber':10},'harvested':[],'built':[],'clock':12,'stage':0,'kills':0,'xp':0,'enemies':[{'id':'e0','x':0,'z':1.7,'hp':60,'yaw':3.14,'homeX':0,'homeZ':1.7,'cd':10}],'yaw':0,'pitch':.22,'discovered':[]}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':900,'height':500});errs=[]
 page.on('pageerror',lambda e:errs.append(str(e)))
 raw=(Path(__file__).resolve().parent.parent / 'index.html').read_text()
 print('WEBGL',page.evaluate("!!document.createElement('canvas').getContext('webgl')"),flush=True)
 stub='''<script>const __store=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>__store.get(k)||null,setItem:(k,v)=>__store.set(k,String(v)),removeItem:k=>__store.delete(k)}});localStorage.setItem('outland.world.v1',JSON.stringify(OLD));</script>'''.replace('OLD',json.dumps(old))
 # emulate graphics if browser denies it, retain native canvas 2D
 if not page.evaluate("!!document.createElement('canvas').getContext('webgl')"):
  stub+='''<script>let __get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){if(t!=='webgl')return __get.call(this,t,...a);let i=0;let constants=new Map();return new Proxy({getShaderPrecisionFormat:()=>({precision:23}),getShaderParameter:()=>true,getProgramParameter:()=>true,getAttribLocation:()=>i++,getUniformLocation:()=>({}),getParameter:()=>4096,checkFramebufferStatus:()=>123,getExtension:()=>null,getError:()=>0,FRAMEBUFFER_COMPLETE:123},{get(o,k){if(k in o)return o[k];if(k.match(/^[A-Z0-9_]+$/)){if(!constants.has(k))constants.set(k,++i+100);return constants.get(k)}if(k.startsWith('create'))return ()=>({});return ()=>{}}})};</script>'''
 page.set_content(raw.replace('<script>',stub+'<script>',1),wait_until='domcontentloaded');page.wait_for_timeout(500)
 print('ERROR',page.locator('#errortext').text_content(),errs,flush=True)
 assert page.evaluate('!!window.__outland')
 page.locator('#continue').click();page.wait_for_timeout(500)
 state=lambda:page.evaluate('window.__outland.state()')
 print('START',state(),flush=True)
 page.keyboard.press('q');page.wait_for_function('window.__outland.state().enemies[0].hp===28',timeout=5000);page.wait_for_function('window.__outland.state().attackAnim===0',timeout=5000)
 page.keyboard.press('q');page.wait_for_function('window.__outland.state().kills===1',timeout=5000);print('KILL',state(),flush=True)
 page.wait_for_function('window.__outland.state().attackAnim===0',timeout=5000);page.keyboard.press('r');page.wait_for_timeout(100);print('DODGE',state()['dodgeTime'],flush=True)
 assert not errs,errs
 # Re-open from previous-format save at Valbruma, standing beside merchant.
 old['player'].update(x=73,z=61.5);old['enemies'][0].update(x=0,z=1.7)
 import re
 stub=re.sub(r"localStorage.setItem\('outland.world.v1',JSON.stringify\(.*?\)\);",lambda _: "localStorage.setItem('outland.world.v1',JSON.stringify("+json.dumps(old)+"));",stub,count=1)
 page2=b.new_page(viewport={'width':900,'height':500});page2.on('pageerror',lambda e:errs.append(str(e)))
 page2.set_content(raw.replace('<script>',stub+'<script>',1),wait_until='domcontentloaded');page2.locator('#continue').click();page2.keyboard.press('f');page2.wait_for_timeout(250)
 print('DIALOG',page2.locator('#panel').inner_text(),flush=True)
 assert page2.evaluate('window.__outland.state().mode')=='dialog'
 page2.locator('[data-trade=berry]').click();q=page2.evaluate('window.__outland.state()');assert q['inv']['berry']==3 and q['inv']['wood']==8,q
 assert page2.evaluate("JSON.parse(localStorage.getItem('outland.world.v1')).inv.berry") == 3
 print('TRADE OK',q['inv'],flush=True)
 assert not errs,errs
 b.close()