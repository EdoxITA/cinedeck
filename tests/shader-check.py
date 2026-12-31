"""Compile/link the AR GLSL and check actual raster output using EGL/Mesa (no camera)."""
import ctypes as C,os,re
from PIL import Image
import numpy as np
os.environ['EGL_PLATFORM']='surfaceless'
E=C.CDLL('libEGL.so.1');G=C.CDLL('libGLESv2.so.2')
I=C.c_int;U=C.c_uint;P=C.c_void_p;F=C.c_float;B=C.c_char_p
def bind(lib,n,r,*a):
 f=getattr(lib,n);f.restype=r;f.argtypes=list(a);return f
def ef(n,r,*a):return bind(E,n,r,*a)
def gf(n,r,*a):return bind(G,n,r,*a)
d=ef('eglGetDisplay',P,P)(None)
assert ef('eglInitialize',U,P,P,P)(d,None,None)
assert ef('eglBindAPI',U,U)(0x30A0)
attrs=(I*15)(0x3033,1,0x3040,4,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3038,0,0)
cfg=P();num=I()
assert ef('eglChooseConfig',U,P,P,P,I,P)(d,attrs,C.byref(cfg),1,C.byref(num)) and num.value
surf=ef('eglCreatePbufferSurface',P,P,P,P)(d,cfg,(I*5)(0x3057,630,0x3056,880,0x3038))
ctx=ef('eglCreateContext',P,P,P,P,P)(d,cfg,None,(I*3)(0x3098,2,0x3038))
assert ef('eglMakeCurrent',U,P,P,P,P)(d,surf,surf,ctx)
def shader(kind,src):
 s=gf('glCreateShader',U,U)(kind);ss=B(src.encode())
 gf('glShaderSource',None,U,I,P,P)(s,1,C.byref(ss),None);gf('glCompileShader',None,U)(s)
 ok=I();gf('glGetShaderiv',None,U,U,P)(s,0x8B81,C.byref(ok))
 log=C.create_string_buffer(8192);gf('glGetShaderInfoLog',None,U,I,P,P)(s,8192,None,log)
 assert ok.value,log.value.decode()
 return s
source=open('ar-component.js').read();frag=re.search(r'const frag=`(.*?)`;',source,re.S).group(1)
vert='attribute vec2 position;attribute vec2 uv;varying vec2 vUV;void main(){vUV=uv;gl_Position=vec4(position,0.,1.);}'
vs,fs=shader(0x8B31,vert),shader(0x8B30,frag)
pr=gf('glCreateProgram',U)()
for s in (vs,fs):gf('glAttachShader',None,U,U)(pr,s)
gf('glLinkProgram',None,U)(pr);ok=I();gf('glGetProgramiv',None,U,U,P)(pr,0x8B82,C.byref(ok));assert ok.value
gf('glUseProgram',None,U)(pr)
loc=lambda name:gf('glGetUniformLocation',I,U,B)(pr,name.encode())
for n,(name,file) in enumerate([('plateMap','plate-hd.png'),('actorMap','actor-hd.png'),('lightMap','lights.png'),('titleMap','title-mask.png'),('cardMap','card-digital-hd.png')]):
 im=Image.open(''+file).convert('RGBA').transpose(Image.Transpose.FLIP_TOP_BOTTOM);arr=np.ascontiguousarray(im);tex=U()
 gf('glGenTextures',None,I,P)(1,C.byref(tex))
 gf('glActiveTexture',None,U)(0x84C0+n);gf('glBindTexture',None,U,U)(0x0DE1,tex)
 gf('glTexImage2D',None,U,I,I,I,I,I,U,U,P)(0x0DE1,0,0x1908,im.width,im.height,0,0x1908,0x1401,arr.ctypes.data)
 for p,v in [(0x2801,0x2601),(0x2800,0x2601),(0x2802,0x812F),(0x2803,0x812F)]:gf('glTexParameteri',None,U,U,I)(0x0DE1,p,v)
 gf('glUniform1i',None,I,I)(loc(name),n)
data=np.array([[-1,-1,0,0],[1,-1,1,0],[-1,1,0,1],[1,1,1,1]],dtype=np.float32)
for name,offset in [('position',0),('uv',8)]:
 a=gf('glGetAttribLocation',I,U,B)(pr,name.encode());gf('glEnableVertexAttribArray',None,U)(a);gf('glVertexAttribPointer',None,U,I,U,U,I,P)(a,2,0x1406,0,16,data.ctypes.data+offset)
gf('glViewport',None,I,I,I,I)(0,0,630,880)
gf('glUniform1f',None,I,F)(loc('motion'),1.)
base=Image.open('card.png').convert('RGBA');out=Image.new('RGB',(630*4,880));rendered=[]
for k,phase in enumerate([0.,.26,.5,.75,1.]):
 gf('glUniform1f',None,I,F)(loc('phase'),phase)
 gf('glDrawArrays',None,U,I,I)(5,0,4)
 arr=np.empty((880,630,4),dtype=np.uint8);gf('glReadPixels',None,I,I,I,I,U,U,P)(0,0,630,880,0x1908,0x1401,arr.ctypes.data)
 image=Image.fromarray(np.flipud(arr));rendered.append(np.array(image))
 if k<4:out.paste(image.convert('RGB'),(630*k,0))
assert all((a[:,:,3]==255).all() for a in rendered), 'Digital card must cover all physical ink'
assert all(np.array_equal(a[715:,:,:],rendered[0][715:,:,:]) for a in rendered), 'Bottom typography must never animate'
assert all(np.array_equal(a[100:700,:120,:],rendered[0][100:700,:120,:]) for a in rendered), 'Row/seat column must remain static'
assert np.mean(np.abs(rendered[0].astype(float)-rendered[-1].astype(float)))<.02
assert np.mean(np.abs(rendered[0].astype(float)-rendered[2].astype(float)))>1
out.resize((1260,440),Image.Resampling.LANCZOS).save('/tmp/cinema-gpu-check.png')
print('PASS: GLSL ES compiled/linked; four opaque frames; invariant lower text and side column; seamless frame 0/1; distinct central motion.')
