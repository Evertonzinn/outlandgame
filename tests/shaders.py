import ctypes as C, os, re
from pathlib import Path
os.environ['EGL_PLATFORM']='surfaceless';os.environ['LIBGL_ALWAYS_SOFTWARE']='1'
e=C.CDLL('libEGL.so.1'); I=C.c_int; P=C.c_void_p; S=C.c_char_p; U=C.c_uint
def fn(n,r,args):
 f=getattr(e,n);f.restype=r;f.argtypes=args;return f
get=fn('eglGetDisplay',P,[P]); init=fn('eglInitialize',U,[P,C.POINTER(I),C.POINTER(I)]); bind=fn('eglBindAPI',U,[U]); choose=fn('eglChooseConfig',U,[P,C.POINTER(I),C.POINTER(P),I,C.POINTER(I)]); ctx=fn('eglCreateContext',P,[P,P,P,C.POINTER(I)]); surf=fn('eglCreatePbufferSurface',P,[P,P,C.POINTER(I)]); current=fn('eglMakeCurrent',U,[P,P,P,P]); proc=fn('eglGetProcAddress',P,[S])
def arr(*v):return (I*len(v))(*v)
d=get(None);major=I();minor=I();assert init(d,C.byref(major),C.byref(minor));assert bind(0x30A0);cfg=P();num=I();assert choose(d,arr(0x3033,1,0x3040,4,0x3024,8,0x3023,8,0x3022,8,0x3038),C.byref(cfg),1,C.byref(num)) and num.value; c=ctx(d,cfg,None,arr(0x3098,2,0x3038));s=surf(d,cfg,arr(0x3057,16,0x3056,16,0x3038));assert c and s and current(d,s,s,c)
def gl(n,r,*a):return C.CFUNCTYPE(r,*a)(proc(n.encode()))
print(gl('glGetString',S,U)(0x1F01),gl('glGetString',S,U)(0x1F02))
create=gl('glCreateShader',U,U);source=gl('glShaderSource',None,U,I,C.POINTER(S),C.POINTER(I));compile_=gl('glCompileShader',None,U);getsh=gl('glGetShaderiv',None,U,U,C.POINTER(I));logsh=gl('glGetShaderInfoLog',None,U,I,C.POINTER(I),P);new=gl('glCreateProgram',U);attach=gl('glAttachShader',None,U,U);link=gl('glLinkProgram',None,U);getpr=gl('glGetProgramiv',None,U,U,C.POINTER(I));logpr=gl('glGetProgramInfoLog',None,U,I,C.POINTER(I),P)
def shaders(html):
 v=re.search(r'const VS=`(.*?)`;',html,re.S).group(1);f=re.search(r'const FS=`(.*?)`;',html,re.S).group(1);sky=re.findall(r'shader\(gl\.(?:VERTEX|FRAGMENT)_SHADER,`(.*?)`\)',html,re.S);return [('world',v,f),('sky',*sky)]
def test(v,f):
 pr=new()
 for t,x in [(0x8B31,v),(0x8B30,f)]:
  sh=create(t); st=S(x.encode());source(sh,1,C.byref(st),None);compile_(sh);ok=I();getsh(sh,0x8B81,C.byref(ok));buf=C.create_string_buffer(4096);logsh(sh,4096,None,buf);assert ok.value,buf.value;attach(pr,sh)
 link(pr);ok=I();getpr(pr,0x8B82,C.byref(ok));buf=C.create_string_buffer(4096);logpr(pr,4096,None,buf);return bool(ok.value),buf.value.decode()
for path,prec in [('outland-v0160.html','highp'),('outland-v0160.html','mediump')]:
 for name,v,f in shaders((Path(__file__).resolve().parent.parent/'index.html').read_text()):
  if prec:v=v.replace('${sharedPrecision}',prec);f=f.replace('${sharedPrecision}',prec)
  ok,log=test(v,f);print(path,prec,name,ok,log)
  if prec:assert ok
