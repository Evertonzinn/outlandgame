"""Expand local source fragments into the existing four-script offline distribution."""
from pathlib import Path
import re,sys,hashlib,base64
root=Path(__file__).resolve().parent.parent
pattern=re.compile(r'/\* @include:([\w./-]+) \*/')
def expand(path,stack=()):
 path=(root/path).resolve()
 if not path.is_relative_to(root) or path in stack:raise ValueError('Invalid/cyclic include: '+str(path))
 text=pattern.sub(lambda m:expand(m[1],(*stack,path)),path.read_text())
 def binary(m):
  asset=(root/m[1]).resolve()
  if not asset.is_relative_to(root):raise ValueError('Invalid binary include')
  return base64.b64encode(asset.read_bytes()).decode()
 return re.sub(r'/\* @base64:([\w./-]+) \*/',binary,text)
result=expand('game/shell.html')
if '--check' in sys.argv:
 assert (root/'index.html').read_text()==result,'index.html is stale: run python3 tools/build.py'
else:(root/'index.html').write_text(result)
print('offline HTML:',len(result.encode()),'bytes; sha256',hashlib.sha256(result.encode()).hexdigest())
