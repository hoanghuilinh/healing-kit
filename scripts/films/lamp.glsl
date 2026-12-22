#version 300 es
// Chiếc đèn của Frame by Frame: tháo rời, lắp lại, trời tối, rồi sáng. T chạy từ 0 tới 1, mỗi điểm ảnh là một tia đi vào cảnh.
precision highp float;
uniform vec2 R; uniform float T; uniform float AA; out vec4 O;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 hex(int c){return pow(vec3(c>>16&255,c>>8&255,c&255)/255.,vec3(2.2));}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float cyl(vec3 p,float r,float h,float e){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h)+e;return min(max(d.x,d.y),0.)+length(max(d,0.))-e;}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,s=b-a;return length(q-s*clamp(dot(q,s)/dot(s,s),0.,1.));}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float ramp(float a,float b){return smoothstep(a,b,T);}
// Each part leaves a beat after the one above it, and comes home in the opposite order.
float gone(float i){return ramp(.05+.016*i,.21+.016*i)*(1.-ramp(.61+.016*(5.-i),.72+.016*(5.-i)));}
float offs[6]; vec3 bulbAt; float night,glow,own=0.;
void setup(){
  offs[0]=gone(0.)*2.12; offs[1]=gone(1.)*1.72; offs[2]=gone(2.)*1.02; offs[3]=gone(3.)*.62; offs[4]=gone(4.)*.4; offs[5]=gone(5.);
  night=ramp(.79,.89); glow=smoothstep(.895,.915,T);
  bulbAt=vec3(0,1.86+offs[2],0);
}
vec2 u(vec2 a,vec2 b){return a.x<b.x?a:b;}
float shadeD(vec3 p){vec2 q=vec2(length(p.xz),p.y);float w=seg(q,vec2(.80,-.40),vec2(.46,.36));w=min(w,seg(q,vec2(.46,.36),vec2(.05,.40)));return w-.018;}
vec2 parts(vec3 p){
  vec3 q=p-vec3(0,2.33+offs[0],0); q.xy=rot(.10*gone(0.))*q.xy;
  vec2 r=vec2(min(cyl(q,.075,.055,.02),cyl(q+vec3(0,.11,0),.022,.09,.005)),1.);
  q=p-vec3(0,1.86+offs[1],0); q.xy=rot(-.16*gone(1.))*q.xy; q.yz=rot(.10*gone(1.))*q.yz;
  float s=shadeD(q); r=u(r,vec2(s,2.));
  q=p-bulbAt; q.xy=rot(.12*gone(2.))*q.xy;
  if(own<.5){float b=smin(length(q)-.205,cyl(q+vec3(0,.2,0),.085,.07,.02),.12); r=u(r,vec2(b,3.));
  float so=cyl(q+vec3(0,.31,0),.092,.055,.01); so+=.006*sin(q.y*190.)*step(.08,length(q.xz)); r=u(r,vec2(so*.8,1.));}
  q=p-vec3(0,offs[3],0); q.xy=rot(-.05*gone(3.))*q.xy;
  float st=cyl(q-vec3(0,.88,0),.036,.62,.01); st=min(st,cyl(q-vec3(0,1.47,0),.10,.03,.012)); st=min(st,cyl(q-vec3(0,.27,0),.07,.035,.015)); if(own<.5)r=u(r,vec2(st,1.));
  q=p-vec3(0,.135+offs[4],0); q.xy=rot(.07*gone(4.))*q.xy; q.yz=rot(-.10*gone(4.))*q.yz;
  float ba=cyl(q,.62,.115,.05); ba=max(ba,-cyl(q+vec3(0,.1,0),.44,.13,.02)); r=u(r,vec2(ba,4.));
  q=p-vec3(0,.085,-1.02*offs[5]);
  float bt=cyl(q,.40,.075,.03); r=u(r,vec2(bt,5.));
  r=u(r,vec2(cyl(q-vec3(0,.075,0),.13,.012,.006),1.));
  return r;
}
vec2 map(vec3 p){vec2 r=parts(p);float c=smin(p.y,2.1-p.z,1.7);return u(r,vec2(c,6.));}
vec3 nor(vec3 p){vec2 e=vec2(.0009,0);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
float sh(vec3 p,vec3 l,float far,float k){float t=.02,r=1.;for(int i=0;i<70;i++){float d=parts(p+l*t).x;r=min(r,k*d/t);t+=clamp(d*.8,.010,.3);if(r<.003||t>far)break;}return clamp(r,0.,1.);}
float ao(vec3 p,vec3 n){float s=0.,w=1.;for(int i=1;i<6;i++){float d=.07*float(i);s+=(d-map(p+n*d).x)*w;w*=.65;}return clamp(1.-1.5*s,0.,1.);}
// What metal sees: a window on the left, a strip on the right, a dark floor.
vec3 room(vec3 r){vec3 c=mix(vec3(.10,.085,.07),vec3(.78,.76,.72),smoothstep(-.35,.75,r.y));c+=vec3(2.2,2.05,1.8)*smoothstep(.86,.93,dot(r,normalize(vec3(-.8,.45,-.45))));c+=vec3(1.1,1.05,1.)*smoothstep(.90,.96,dot(r,normalize(vec3(.85,.25,-.35))))*.8;return c*mix(vec3(1.),vec3(.035,.05,.09),night);}
vec3 shade(vec2 f){
  vec2 q=(f-.5*R)/R.y;
  // Where the camera looks, how far away it stands and how high, along the way.
  float a=ramp(.08,.21),b=ramp(.30,.38),c=ramp(.45,.54),d=ramp(.61,.77);
  float ty=mix(mix(mix(mix(1.17,3.52,a),2.86,b),.42,c),1.17,d);
  float D =mix(mix(mix(mix(8.6,6.7,a),5.2,b),6.0,c),8.6,d)-.7*ramp(.80,1.);
  float up=mix(mix(mix(mix(.35,-1.25,a),.15,b),2.35,c),-.12,d);
  float ya=mix(mix(mix(mix(.0,.30,a),-.34,b),.22,c),0.,d)+.10*ramp(.77,1.);
  vec3 ta=vec3(0.,ty,mix(0.,-.42,c*(1.-d))),ro=ta+vec3(sin(ya)*D,up,-cos(ya)*D);
  vec3 w=normalize(ta-ro),x=normalize(cross(w,vec3(0,1,0))),y=cross(x,w);
  vec3 rd=normalize(q.x*x+q.y*y+2.2*w);float t=0.;vec2 h;
  for(int i=0;i<200;i++){h=map(ro+rd*t);if(h.x<.0007*t||t>40.)break;t+=h.x*.86;}
  vec3 p=ro+rd*t,n=nor(p),l=normalize(vec3(-.62,.95,-.62));
  if(dot(n,rd)>0.)n=-n;
  float day=1.-night,A=ao(p,n);
  vec3 r=reflect(rd,n),base;float metal=0.,spec=.06,gloss=30.,deep=0.,coat=0.;
  float id=h.y;
  if(id<1.5){base=hex(0xd9a441);metal=1.;}
  else if(id<2.5){vec3 z=p-vec3(0,1.86+offs[1],0);z.xy=rot(-.16*gone(1.))*z.xy;z.yz=rot(.10*gone(1.))*z.yz;vec2 k=vec2(length(z.xz),z.y);float inside=step(k.x,mix(.80,.46,clamp((k.y+.40)/.76,0.,1.))-.0)*step(k.y,.385);base=mix(hex(0xa63322),hex(0xf8eedd),inside);deep=inside;spec=.10;gloss=60.;coat=1.-inside;}
  else if(id<3.5){base=hex(0xfbf3e4);spec=.5;gloss=120.;}
  else if(id<4.5){base=hex(0x1b4641);spec=.10;gloss=50.;coat=1.;}
  else if(id<5.5){base=hex(0x2c2f31);spec=.18;gloss=26.;}
  else {base=hex(0xe6d3bd);spec=0.;}
  vec3 key=vec3(2.05,1.88,1.66)*(1.-night),fill=mix(vec3(.42,.44,.50),vec3(.010,.019,.042),night);
  float S=sh(p+n*.004,l,9.,12.),nl=max(dot(n,l),0.);
  vec3 col=base*(nl*S*key+A*fill*(.62+.38*n.y)+A*.14*day*max(dot(n,normalize(vec3(.6,.1,.6))),0.)*vec3(1.,.75,.6));
  // Milky glass keeps some of the light, and the inside of the shade gets it back from the table.
  if(id>2.5&&id<3.5)col+=base*vec3(.46,.43,.38)*day*(.55+.45*n.y);
  col+=deep*base*vec3(.34,.28,.22)*day*(.6+.4*A);
  vec3 v=normalize(l-rd);col+=spec*pow(max(dot(n,v),0.),gloss)*S*day*vec3(1.5);
  if(metal>.5){col=base*room(r)*(.35+.65*A)*1.05+base*nl*S*key*.12;}
  else if(id<4.5&&id>1.5){float fr=pow(1.-max(dot(n,-rd),0.),5.);col+=(coat*.045+fr*.5)*room(r)*A;}
  // The lamp itself.
  vec3 to=bulbAt-p;float dist=length(to);to/=dist;
  if(glow>0.){
    if(id>2.5&&id<3.5)col+=glow*vec3(6.,4.3,2.4);
    else{own=1.;float s=sh(p+n*.006,to,max(dist-.05,.03),22.);own=0.;float f2=1./(.12+dist*dist);col+=(metal>.5?base*.5:base)*glow*s*max(dot(n,to),0.)*f2*vec3(5.2,3.35,1.55);
      if(id>1.5&&id<2.5)col+=base*glow*vec3(.10,.03,.01)*A;
      col+=base*glow*A*vec3(.05,.03,.014);}
  }
  return col;
}
void main(){
  setup();vec3 c=vec3(0);float n=0.;
  for(int i=0;i<int(AA);i++){vec2 o=AA<1.5?vec2(0.):AA<2.5?(i==0?vec2(-.22,.22):vec2(.22,-.22)):vec2(i&1,i>>1)*.5-.25;vec3 s=shade(gl_FragCoord.xy+o);c+=s/(1.+max(s.r,max(s.g,s.b))*.18);n++;}
  c/=n;c=c*1.10;c=c/(1.+c*.12);
  vec2 q=gl_FragCoord.xy/R-.5;c*=1.-.35*dot(q,q);
  c=pow(clamp(c,0.,1.),vec3(1./2.2));c+=(h1(gl_FragCoord.xy)-.5)*.010;O=vec4(c,1.);
}
