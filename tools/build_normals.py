"""Generate the offline normal atlas from the actual embedded surface atlas."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
import base64,re
root=Path(__file__).resolve().parent.parent
image=Image.open(root/'assets/surface-atlas.png').convert('RGB')
assert image.size==(512,512)
n=np.zeros((512,512,3),dtype=np.float32)
for j in range(2):
 for i in range(2):
  tile=image.crop((i*256,j*256,(i+1)*256,(j+1)*256))
  h=np.asarray(tile.convert('L').filter(ImageFilter.GaussianBlur(.7)),dtype=np.float32)/255
  gy,gx=np.gradient(h); strength=[4.0,3.4,6.2,5.6][j*2+i]
  x=-gx*strength;y=-gy*strength;z=np.ones_like(x);length=np.sqrt(x*x+y*y+z*z)
  n[j*256:(j+1)*256,i*256:(i+1)*256]=np.stack([x/length,y/length,z/length],axis=-1)*.5+.5
path=root/'assets/normal-atlas.png';Image.fromarray((n*255+.5).astype('uint8'),'RGB').save(path,optimize=True)
encoded=base64.b64encode(path.read_bytes()).decode()
html=root/'index.html';s=html.read_text();s,count=re.subn(r"(initVisualTexture\(5,')[A-Za-z0-9+/=]+(')",lambda m:m[1]+encoded+m[2],s);assert count==1;html.write_text(s)
