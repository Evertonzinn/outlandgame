precision highp float;
attribute vec3 p;
attribute vec4 color;
attribute vec3 uvKind;
uniform mat4 vp;
varying ${sharedPrecision} vec4 vColor;
varying ${sharedPrecision} vec3 vUvKind;
void main(){vColor=color;vUvKind=uvKind;gl_Position=vp*vec4(p,1.);}
