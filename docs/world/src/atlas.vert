attribute vec3 aPos,aColor,aPick;
uniform mat4 uVP;
varying highp vec3 pos,col,ident;
varying highp float mat;
void main(){
 gl_Position=uVP*vec4(aPos,1.);
 pos=aPos;ident=aPick;mat=floor(aColor.r*.5);
 col=vec3(aColor.r-2.*mat,aColor.gb);
}
