from ctypes import *
e=CDLL('libEGL.so.1');g=CDLL('libGLESv2.so.2')
I=c_int;P=c_void_p
def ptr(f,*a):
 f.restype=P
 return P(f(*a))
d=ptr(e.eglGetPlatformDisplay,0x31DD,None,None)
assert e.eglInitialize(d,None,None)
cfg=P();n=I()
assert e.eglChooseConfig(d,(I*15)(0x3033,1,0x3040,4,0x3025,24,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3038),byref(cfg),1,byref(n)) and n.value
W,H=1200,900
s=ptr(e.eglCreatePbufferSurface,d,cfg,(I*5)(0x3057,W,0x3056,H,0x3038))
c=ptr(e.eglCreateContext,d,cfg,None,(I*3)(0x3098,2,0x3038))
assert e.eglMakeCurrent(d,s,s,c)
g.glGetString.restype=c_char_p
print(g.glGetString(0x1f01),g.glGetString(0x1f02))
from PIL import Image
import json,time,statistics,sys
def shader(typ,path):
 a=g.glCreateShader(typ);src=c_char_p(open(path,'rb').read());g.glShaderSource(a,1,byref(src),None);g.glCompileShader(a)
 status=I();g.glGetShaderiv(a,0x8B81,byref(status));log=create_string_buffer(4096);g.glGetShaderInfoLog(a,4096,None,log);assert status.value,log.value
 return a
p=g.glCreateProgram()
for i,k in enumerate([b'aPos',b'aColor',b'aPick']):g.glBindAttribLocation(p,i,k)
g.glAttachShader(p,shader(35633,'atlas.vert'));g.glAttachShader(p,shader(35632,'atlas.frag'));g.glLinkProgram(p);g.glUseProgram(p)
g.glEnable(2929);g.glDisable(3024);g.glViewport(0,0,W,H)
def loc(k):return g.glGetUniformLocation(p,k.encode())
def save(img,path,name):
 bg=Image.new('RGBA',(W,H),'#ded5ca' if name=='Light' else '#141823')
 bg.alpha_composite(img);bg.convert('RGB').save(path)
report=[]
for name in 'Tower Section S0 Corridor Studio Desk Light'.split():
 save(Image.frombytes('RGBA',(W,H),open(name+'.rgba','rb').read()),name+'-CPU.png',name)
 m=json.load(open(name+'.json'));v=open(name+'.bin','rb').read();base=cast(c_char_p(v),P).value
 for i in range(3):
  g.glEnableVertexAttribArray(i);g.glVertexAttribPointer(i,3,5126,0,36,P(base+12*i))
 g.glUniformMatrix4fv(loc('uVP'),1,0,(c_float*16)(*m['matrix']));g.glUniform3fv(loc('eye'),1,(c_float*3)(*m['eye']));g.glUniform1f(loc('exposure'),c_float(1.25))
 g.glUniform1f(loc('studio'),c_float(m['room']))
 g.glUniform1f(loc('daylight'),c_float(name=='Light'))
 def draw(pick=0):
  g.glClear(16640);g.glUniform1i(loc('uPick'),pick);g.glDrawArrays(4,0,len(v)//36);g.glFinish()
 def pixels():
  buf=create_string_buffer(W*H*4);g.glReadPixels(0,0,W,H,6408,5121,buf);assert not g.glGetError()
  return Image.frombytes('RGBA',(W,H),buf.raw).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
 draw();save(pixels(),name+'-ES.png',name)
 samples=[]
 for i in range(12):
  t=time.perf_counter();draw();samples.append(round((time.perf_counter()-t)*1000,3))
 draw(1);ids={r+256*b+65536*z for _,(r,b,z,a) in pixels().getcolors(100000) if r+b+z}
 hits=[m['ids'][i-1] for i in ids];assert hits
 actual=sorted(set(h.get('display') or h.get('id') or h.get('floor') for h in hits))
 expected={'Tower':[1,66],'S0':['S0'],'Studio':['rule','source','links']}.get(name,[])
 print(name,len(ids),statistics.median(samples),actual[:4],actual[-2:]);assert set(expected)<=set(actual)
 report.append(dict(scene=name,expectedSubset=expected,actual=actual,ms_draw_finish=samples,timestamp=time.time()))
json.dump(report,open('gles-log.json','w'),indent=2)
