from playwright.sync_api import sync_playwright
from pathlib import Path
import json
raw=(Path(__file__).resolve().parent.parent/'index.html').read_text()
# Keep the real game logic/DOM; only graphics and browser storage are simulated.
stub= (Path(__file__).with_name('fauna.py').read_text().split("stub='''",1)[1].split("'''",1)[0])
old={'v':1,'player':{'x':73,'z':61.5,'hp':100,'st':100,'food':100,'water':100,'heading':0},'inv':{'wood':12,'stone':10,'fiber':10,'hide':3},'harvested':[],'built':[],'clock':12,'stage':0,'kills':0,'xp':0,'enemies':[],'yaw':0,'pitch':.22,'discovered':[]}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']); errs=[]
 def load(data):
  page=b.new_page(viewport={'width':900,'height':500});page.on('pageerror',lambda e:errs.append(str(e)));page.set_content(raw.replace('<script>',stub.replace('OLD',json.dumps(data))+'<script>',1),wait_until='domcontentloaded');assert page.evaluate('!!window.__outland'),page.locator('#errortext').text_content();page.locator('#continue').click();return page
 def state(page):return page.evaluate('window.__outland.state()')
 page=load(old);page.keyboard.press('f');assert state(page)['mode']=='dialog',state(page);assert page.locator('[data-coin="buy:berry"]').is_disabled();page.locator('[data-coin="sell:wood"]').click();assert state(page)['inv']['gold']==2 and state(page)['inv']['wood']==9
 page.locator('[data-side=supplies]').click();assert state(page)['sideQuests']['supplies']==1;page.locator('[data-side=supplies]').click();st=state(page);assert st['sideQuests']['supplies']==2 and st['inv']['gold']==14 and st['inv']['wood']==3 and st['inv']['fiber']==6,st;assert page.locator('[data-side=supplies]').is_disabled()
 page.locator('[data-coin="buy:berry"]').click();st=state(page);assert st['inv']['gold']==10 and st['inv']['berry']==3,st
 page.locator('[data-trade=berry]').click();assert state(page)['inv']['berry']==6 and state(page)['inv']['wood']==1
 save=page.evaluate("JSON.parse(localStorage.getItem('outland.world.v1'))");assert save['sideQuests']['supplies']==2 and save['inv']['gold']==10;page.close()
 page=load(save);page.keyboard.press('f');assert page.locator('[data-side=supplies]').is_disabled();print('ECONOMY: sell, buy, barter, insufficient gold, quest acceptance/reward, duplicate prevention and restore OK',flush=True);page.close()
 old['player'].update(x=66,z=60.9);page=load(old);assert not state(page)['tavernOpen'];page.keyboard.down('w');page.wait_for_timeout(1100);page.keyboard.up('w');assert state(page)['player']['z']<61.8,state(page);page.keyboard.press('f');assert state(page)['tavernOpen'];page.keyboard.down('w');page.wait_for_function('window.__outland.state().player.z>62.8',timeout=12000);page.keyboard.up('w');print('DOOR: entered tavern at',state(page)['player'],flush=True)
 page.keyboard.press('Escape');page.locator('#save').click();save=page.evaluate("JSON.parse(localStorage.getItem('outland.world.v1'))");assert save['tavernOpen'];page.close();page=load(save);assert state(page)['tavernOpen'];print('DOOR: open state restored',flush=True);page.close()
 assert not errs,errs;b.close()
