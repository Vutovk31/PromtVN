#extension GL_OES_standard_derivatives : enable
precision highp float;
varying highp vec3 pos,col,ident;
varying highp float mat;
uniform bool uPick;
uniform vec3 eye;
uniform float exposure,studio;
uniform float daylight;
float rnd(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float cloud(vec2 p){
 vec2 u=fract(p),i=floor(p);u=u*u*(3.-2.*u);
 return mix(mix(rnd(i),rnd(i+vec2(1,0)),u.x),mix(rnd(i+vec2(0,1)),rnd(i+1.),u.x),u.y);
}
vec3 world(vec3 d){
 float az=atan(d.x,-d.z),h=d.y+.21*(1.-studio);
 float glow=exp(-abs(h-.025)*9.);
 float sun=length(vec2(az+.31,h-.055));
 vec3 sky=mix(vec3(.022,.046,.104),vec3(.27,.405,.61),clamp(1.-h*3.,0.,1.));
 sky+=vec3(.67,.26,.081)*glow*(.45+.75*exp(-sun*2.));
 vec2 uv=vec2(az*6.,h*42.);
 sky+=.095*(cloud(uv)+.4*cloud(uv*3.)-.72);
 sky+=vec3(1.,.58,.23)*(.56*exp(-sun*12.)+.59*(1.-smoothstep(.012,.014,sun)));
 sky=mix(sky,vec3(.52,.66,.78)+vec3(.45,.32,.18)*glow,daylight*.75);
 for(int j=0;j<4;j++){
  float i=float(j),sc=40.-i*10.,x=az*sc+i*352.;
  float id=floor(x),f=fract(x),r=rnd(vec2(id,sc)),v=h+.018+i*.039;
  float roof=.023+.11*r*r+.065*step(.96,r)-.012*step(.24,abs(f-.5));
  if(v<roof&&f>.035){
   vec2 p=vec2(f*10.,v*sc*5.);
   float a=rnd(floor(p)+id);
   vec2 b=abs(fract(p)-.5);
   float lit=step(.78,a)*(1.-smoothstep(.21,.43,b.x))*(1.-smoothstep(.08,.34,b.y));
   vec3 wall=mix(vec3(.215,.264,.366),vec3(.043,.063,.114),i/3.)*(.68+.43*r+.28*step(.67,f));
   wall+=vec3(.93,.56,.29)*glow*.21*(1.-i/4.);
   sky=wall+daylight*.23+lit*mix(vec3(.21,.38,.63),vec3(.99,.65,.32),step(.88,a))*.81;
  }
 }
 if(h<-.17){
  vec2 grid=d.xz/max(.01,-h)*4.;
  vec2 g=abs(fract(grid)-.5);
  float lane=exp(-55.*min(g.x,g.y));
  sky=mix(sky,vec3(.058,.072,.104)+.049*rnd(floor(grid*vec2(3.,2.)))+lane*vec3(.29,.17,.08)*(.34+.66*rnd(floor(grid*6.)))+daylight*.19,smoothstep(.17,.245,-h));
 }
 return sky;
}

void main(){
 vec3 N=normalize(cross(dFdx(pos),dFdy(pos)));
 if(uPick){gl_FragColor=vec4(ident,1.);return;}
 vec3 V=normalize(eye-pos), R=reflect(-V,N);
 if(mat>4.5){gl_FragColor=vec4(world(-V),1.);return;}
 float metal=step(.5,mat)*(1.-step(1.5,mat)),glass=step(1.5,mat)*(1.-step(2.5,mat));
 float rough=.73-.42*metal-.59*glass;
 vec3 base=col*col;
 if(mat>2.5&&mat<3.5)base*=.93+.075*sin(pos.z*84.+3.*sin(pos.x*2.+pos.y*17.));
 vec3 sky=mix(vec3(.025,.045,.105),vec3(.41,.34,.32),exp(-abs(R.y-.07)*5.));
 sky+=vec3(.32,.47,.79)*max(R.y,0.);
 float fres=pow(1.-clamp(dot(N,V),0.,1.),5.);
 vec3 F=mix(mix(vec3(.04),base,metal),vec3(1.),fres);
 vec3 L=normalize(vec3(-.65,.77,.48));
 float spec=pow(max(0.,dot(R,L)),2./(rough*rough));
 vec3 c=base*(.62+.69*max(dot(N,L),0.))*(1.-.54*metal)+F*(sky+spec*3.)+glass*sky*.18;
 if(glass>.5){
  vec3 reflection=world(R);
  float lit=step(col.b+.065,col.r);
  c=mix(.023*base+reflection*reflection*(.36+fres)+vec3(.006,.022,.051),vec3(.68,.34,.114)*(.65+.35*sin(pos.y*3.)),lit);
 }
 if(metal>.5)c=c*.48+vec3(.95,.51,.21)*pow(max(dot(R,normalize(vec3(.24,.12,-.91))),0.),18.)*.54;
 if(mat>2.5&&mat<3.5){
  float grain=cloud(vec2(pos.x*3.+pos.y*32.,pos.z*65.+sin(pos.x*3.)));
  c*=vec3(1.27,.86,.61)*(.55+.85*grain);
 }
 if(studio>.5){
  vec3 q=pos-vec3(0.,3.12,-.8);
  float warm=exp(-.24*dot(q,q));
  float side=exp(-.65*abs(pos.x+5.55));
  float pool=exp(-.55*abs(pos.z+3.9));
  c*=vec3(.51,.59,.78)+vec3(1.9,1.21,.68)*(warm+side+.58*pool);
  if(pos.y<.12){
   float desk=length(max(abs(pos.xz-vec2(.14,-.53))-vec2(1.94,.64),0.));
   c*=1.-.63*exp(-3.*desk)-.29*exp(-distance(pos.xz,vec2(0.,.7))*2.);
  }
  float pool2=length((pos.xz-vec2(0.,-.76))*vec2(.4,.94));
  c+=vec3(.26,.115,.024)*exp(-abs(pool2-1.)*5.)*max(N.y,0.)*smoothstep(.1,1.,pos.y);
  c+=vec3(.021,.056,.142)*exp(-abs(pos.z+1.38)*2.);
  c*=.7+.3*smoothstep(0.,.5,5.9-abs(pos.x));
  if(pos.y<.12)c*=.69+.21*rnd(floor(pos.xz*340.));
  if(pos.y>.955&&pos.y<.975)c*=.45+.55*smoothstep(.1,.42,length(max(abs(pos.xz-vec2(0.,-.34))-vec2(.61,.16),0.)));
  if(pos.z< -1.30&&pos.z> -1.39&&pos.y>1.28&&pos.y<2.02&&abs(pos.x)<2.15){
    vec2 p=vec2(fract(pos.x/1.48+.5),(pos.y-1.29)/.72);
    c=vec3(.006,.016,.047)+vec3(.018,.067,.165)*p.y;
    if(p.x<.15)c*=.29;
    if(p.y>.85)c+=vec3(.02,.049,.1);
    vec2 z=vec2((p.x-.18)*3.6,(p.y-.23)*4.);
    vec2 cell=fract(z);
    float active=step(.2,z.y)*step(z.y,2.24);
    if(active>.5&&z.x>=0.&&z.x<3.){
     if(abs(cell.y-.5)<.018)c=vec3(.26,.41,.83);
     if(abs(cell.y-.5)<.22&&abs(cell.x-.48)<.32){
      c=vec3(.054,.097,.19);
      if(abs(cell.y-.5)>.185||abs(cell.x-.48)>.28)c=vec3(.32,.53,.88);
      if(abs(cell.y-.5)<.04&&cell.x<.65)c=vec3(.65,.71,.85);
      if(floor(z.x)==floor(pos.x/1.48+1.5))c*=vec3(2.1,1.45,.8);
     }
    }
    if(p.x>.2&&p.x<.88&&p.y<.21&&fract(p.x*14.)<.72)c+=vec3(.18,.26,.43);
  }
 }
 if(mat>3.5)c=base*vec3(5.,3.6,2.3);
 if(studio<.5&&pos.y<-.08&&length(eye)>42.){
  float dist=length(max(abs(pos.xz)-vec2(18.,14.),0.));
  c*=.58+.32*smoothstep(0.,28.,dist);
  c+=vec3(.118,.064,.021)*exp(-abs(dist-5.)*.24);
  c=mix(c,vec3(.13,.12,.177),smoothstep(135.,375.,length(pos.xz))*.85);
 }
 c*=exposure*(.79+.63*daylight);
 gl_FragColor=vec4(pow(c/(1.+c),vec3(.45455)),1.);
}
