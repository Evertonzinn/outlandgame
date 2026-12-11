"""Exact source-line guard for gameplay entrypoints; complements mocked runtime tests."""
from pathlib import Path
import subprocess,re
root=Path(__file__).resolve().parent.parent
before=subprocess.check_output(['git','show','8b2eb11:index.html'],cwd=root).decode()
after=(root/'index.html').read_text()
names=['validSave','readSave','save','restore','snapshot','craft','build','attack','jump','update','harvest','collides','placementReason','confirmBuild','cancelBuild','growFarms','workSettlers','newState','enemyReset','use','collect','lineClear','begin','count','add','can','horseSnapshot']
checked=[]
for name in names:
 old=[line for line in before.splitlines() if re.search(r'function '+name+r'\(',line)]
 if not old:continue
 for line in old:assert line in after.splitlines(),f'Gameplay source changed: {name}'
 checked.append(name)
assert len(checked)>=20
print('PASS exact gameplay source preserved:',len(checked),'entrypoints:',', '.join(checked))
