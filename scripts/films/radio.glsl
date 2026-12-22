#version 300 es
// Chiếc radio nhỏ của All Around, Life Size và Product Page. T: góc xoay (0 tới 1 là một vòng). V: màu. K: góc máy. Z: 1 thì nền trong suốt.
// 1 đơn vị là 100 mm. Thân máy 136 x 84 x 42 mm.
precision highp float;
uniform vec2 R; uniform float T,AA,V,K,Z; out vec4 O;
const vec3 B=vec3(.68,.42,.21); const vec2 DI=vec2(.36,.085),VO=vec2(.36,-.255); const float GR=-.448;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec3 hex(int c){return pow(vec3(c>>16&255,c>>8&255,c&255)/255.,vec3(2.2));}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float rr(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float ext(float d,float z,float h,float e){vec2 w=vec2(d,abs(z)-h)+e;return min(max(w.x,w.y),0.)+length(max(w,0.))-e;}
vec2 u(vec2 a,vec2 b){return a.x<b.x?a:b;}
float spin;
// Rings of holes, six more in every ring.
float holes(vec2 p){
  const float s=.0445;float k=clamp(floor(length(p)/s+.5),0.,6.),n=max(1.,6.*k),a=atan(p.y,p.x),t=floor(a/6.2832*n+.5)/n*6.2832;
  return length(p-k*s*vec2(cos(t),sin(t)))-.0125;
}
vec2 parts(vec3 p){
  p.xz=rot(spin)*p.xz;
  float far=length(max(abs(p-vec3(0,.08,0))-vec3(.76,.56,.30),0.));if(far>.25)return vec2(far+.02,1.);
  float o=rr(p.xy,B.xy,.13),d=ext(o,p.z,B.z,.030);
  // The seam between the front and the back.
  d=max(d,-max(abs(p.z-.07)-.0032,-(d+.012)));
  float f=p.z+B.z,b=B.z-p.z;
  if(f<.1){d=max(d,-max(holes(p.xy-vec2(-.285,0.)),f-.05));}
  if(b<.1){
    float door=rr(p.xy-vec2(0,-.135),vec2(.37,.165),.035);d=max(d,-max(abs(door)-.0032,b-.012));
    float sc=length(p.xy-vec2(.29,-.135));d=max(d,-max(abs(sc-.036)-.0025,b-.010));d=max(d,-max(rr(rot(.5)*(p.xy-vec2(.29,-.135)),vec2(.026,.0055),.003),b-.014));
    float vx=clamp(floor(p.x/.052+.5),-6.,6.)*.052;d=max(d,-max(rr(p.xy-vec2(vx,.20),vec2(.0085,.085),.008),b-.05));
  }
  if(p.x>.6){float s=B.x-p.x;d=max(d,-max(rr(p.yz-vec2(-.20,-.02),vec2(.046,.017),.0165),s-.05));d=max(d,-max(length(p.yz-vec2(-.05,-.02))-.021,s-.06));}
  vec2 r=vec2(d,1.);
  // Tuning dial, with a grip around it and a shallow dish on top.
  vec2 q=p.xy-DI;float l=length(q),a=atan(q.y,q.x);
  if(l<.30&&f<.2){
    float di=ext(l-.178-.0032*cos(a*64.),p.z+B.z+.030,.038,.010);di=max(di,-(length(vec3(q,p.z+B.z+.068+.55))-.5605));
    vec2 z=rot(-.72)*q;float no=rr(z-vec2(.118,0),vec2(.032,.0062),.006);di=max(di,-max(no,-(p.z+B.z+.060)-.004));
    r=u(r,vec2(di*.8,no<.003&&p.z<-B.z-.045?7.:2.));
  }
  q=p.xy-VO;l=length(q);
  if(l<.2&&f<.2){float v=ext(l-.052-.0018*cos(atan(q.y,q.x)*26.),p.z+B.z+.018,.028,.007);r=u(r,vec2(v*.8,2.));}
  r=u(r,vec2(ext(length(p.xy-vec2(.52,-.255))-.0115,p.z+B.z,.004,.003),8.));
  // A leather strap, held by two brass pins.
  vec2 y=vec2(p.x,p.y-.17);float st=max(abs(rr(y,vec2(.697,.415),.22))-.0105,-(y.y+.045));st=max(st,abs(p.z)-.050);
  r=u(r,vec2(st*.9-.002,3.));
  vec3 g=vec3(abs(p.x)-.712,p.y-.17,p.z);r=u(r,vec2(ext(length(g.yz)-.0235,g.x,.010,.005),4.));
  vec3 e=vec3(abs(p.x)-.44,p.y-GR-.013,p.z);r=u(r,vec2(ext(rr(e.xz,vec2(.085,.13),.03),e.y,.016,.006),5.));
  // The maker's plate on the back.
  if(b<.1)r=u(r,vec2(ext(rr(p.xy-vec2(.47,.215),vec2(.085,.040),.010),p.z-B.z,.0035,.002),6.));
  return r;
}
vec2 map(vec3 p){return u(parts(p),vec2(p.y-GR,9.));}
vec3 nor(vec3 p){vec2 e=vec2(.0006,0);return normalize(vec3(parts(p+e.xyy).x-parts(p-e.xyy).x,parts(p+e.yxy).x-parts(p-e.yxy).x,parts(p+e.yyx).x-parts(p-e.yyx).x));}
float sh(vec3 p,vec3 l,float k){float t=.01,r=1.;for(int i=0;i<60;i++){float d=parts(p+l*t).x;r=min(r,k*d/t);t+=clamp(d*.8,.006,.12);if(r<.002||t>2.6)break;}r=clamp(r,0.,1.);return r*r*(3.-2.*r);}
float ao(vec3 p,vec3 n){float s=0.,w=1.;for(int i=1;i<6;i++){float d=.028*float(i);s+=(d-map(p+n*d).x)*w;w*=.70;}return clamp(1.-3.2*s,0.,1.);}
// The shadow on the ground is wide, so it is walked in small uneven steps. Big ones leave rings in it.
float soft(vec3 p,vec3 l,float k){float j=h1(p.xz*917.),t=.004+.012*j,r=1.;for(int i=0;i<150;i++){float d=parts(p+l*t).x;r=min(r,k*d/t);t+=clamp(d*.30,.004,.045)*(.75+.5*j);if(r<.002||t>2.4)break;}r=clamp(r,0.,1.);return r*r*(3.-2.*r);}
// What the paint reflects: a wide soft light on the left, a strip on the right, a pale floor.
vec3 studio(vec3 r){vec3 c=mix(vec3(.55,.52,.48),vec3(.80,.82,.86),smoothstep(-.3,.8,r.y));
  c+=vec3(2.6,2.5,2.3)*smoothstep(.72,.90,dot(r,normalize(vec3(-.72,.52,-.55))));c+=vec3(1.4,1.45,1.55)*smoothstep(.93,.98,dot(r,normalize(vec3(.93,.22,-.12))));return c;}
vec4 shade(vec2 fr){
  vec2 q=(fr-.5*R)/R.y;vec3 ta=vec3(0,.045,0),ro;float F;
  // 0: turntable. 1: portrait. 2: straight at it from far away, 160 x 120 mm, for measuring. 3: the dial, from up close.
  if(K<.5){float a=.215;ta.y=-.03;ro=ta+7.2*vec3(0,sin(a),-cos(a));F=4.0;}
  else if(K<1.5){float a=.15;ta.y=.045;ro=ta+6.2*vec3(0,sin(a),-cos(a));F=3.35;}
  else if(K<2.5){ta.y=.074;ro=ta+vec3(0,0,-40.);F=40./1.2;}
  else{ta=vec3(.30,-.03,-.24);ro=ta+2.9*normalize(vec3(-.62,.55,-1.));F=2.75;}
  vec3 w=normalize(ta-ro),x=normalize(cross(vec3(0,1,0),w)),y=cross(w,x),rd=normalize(q.x*x+q.y*y+F*w);
  float t=length(ro-ta)-1.3;vec2 h=vec2(1.);bool hit=false;
  for(int i=0;i<150;i++){h=parts(ro+rd*t);if(h.x<.00035){hit=true;break;}t+=h.x*.85;if(t>length(ro)+1.6)break;}
  vec3 l=normalize(vec3(-.40,.95,-.55));
  if(!hit){
    float tf=(GR-ro.y)/rd.y;if(tf<0.||K>1.5&&K<2.5)return vec4(0);
    vec3 p=ro+rd*tf;vec3 n=vec3(0,1,0);float S=soft(p+n*.002,l,5.),A=ao(p,n);
    // Two shadows: a wide soft one from the light, a tight one where it touches the ground.
    float dark=(1.-S)*.30+(1.-A)*.42;return vec4(0,0,0,clamp(dark,0.,.8)*smoothstep(2.6,1.2,length(p.xz)));
  }
  vec3 p=ro+rd*t,n=nor(p);vec3 c=p;c.xz=rot(spin)*c.xz;vec3 m=n;m.xz=rot(spin)*m.xz;float id=h.y,spec=.25,gloss=.5,metal=0.;vec3 base;
  vec3 body=V<.5?hex(0xb9472c):V<1.5?hex(0x7f9a83):hex(0xdacdb4),knob=V<1.5?hex(0xf2e8d5):hex(0xd2612f),hide=V<.5?hex(0x7c4a2b):V<1.5?hex(0x5e4230):hex(0xa56f3f);
  if(id<1.5){base=body;
    // Paint does not go into the holes.
    float f=c.z+B.z,b=B.z-c.z;if(min(f,b)>.006&&abs(m.z)<.7&&rr(c.xy,B.xy,.13)<-.03||min(f,b)>.02&&rr(c.xy,B.xy,.13)<-.03)base=vec3(.012);
    if(c.x>.6&&B.x-c.x>.006&&abs(c.z+.02)<.03&&c.y<0.&&c.y>-.30&&m.x<.99)base=vec3(.02);
    // The scale is printed around the dial.
    if(f<.004&&m.z<-.9){vec2 z=c.xy-DI;float a=atan(z.y,z.x),L=length(z),k=6.2832/36.,g=abs(mod(a+k*.5,k)-k*.5)*L;float big=step(abs(mod(a+k*1.5,k*3.)-k*1.5)*L,k*.5*L);
      float ink=smoothstep(.0032,.0018,g)*smoothstep(.0015,-.0015,abs(L-.2225)-mix(.008,.014,big));ink*=step(-1.18,sin(a)*1.6);base=mix(base,V<1.5?hex(0xf6eddc):hex(0x3a332b),ink*.9);}
    float gr=n2(c.xy*260.)*n2(c.yz*230.+7.);n=normalize(n+(gr-.25)*.018*x);spec=.55;gloss=.35;}
  else if(id<2.5){base=knob;spec=.8;gloss=.7;}
  else if(id<3.5){base=hide*(.82+.36*n2(c.xy*34.+c.z*20.));float ed=smoothstep(.036,.041,abs(c.z));base*=1.-.25*ed;float s=c.x*.7+c.y;base=mix(base,hex(0xe8d8b8),smoothstep(.0035,.002,abs(abs(c.z)-.036))*step(.35,fract(s*26.))*.85);spec=.18;gloss=.2;}
  else if(id<4.5||id>5.5&&id<6.5){base=hex(0xc79a4b);metal=1.;if(id>5.5){vec2 z=c.xy-vec2(.47,.215);float ln=smoothstep(.0028,.0016,min(abs(z.y-.014),min(abs(z.y+.002),abs(z.y+.018))))*step(abs(z.x),z.y<-.01?.028:.056);base*=1.-.75*ln;}}
  else if(id<5.5){base=vec3(.02);spec=.1;}
  else if(id<7.5){base=V<1.5?hex(0xd2612f):hex(0xf2e8d5);spec=.2;}
  else{base=hex(0xe8b04a)*.9;spec=1.;gloss=.9;}
  float A=ao(p,n),nl=max(dot(n,l),0.),S=nl>0.?sh(p+n*.003,l,9.):0.;
  vec3 col=base*(nl*S*vec3(1.95,1.86,1.72)+A*mix(vec3(.38,.35,.31),vec3(.60,.63,.68),.5+.5*n.y)+.16*A*max(dot(n,normalize(vec3(.9,.1,.2))),0.));
  vec3 r=reflect(rd,n);float fres=.04+.96*pow(1.-max(dot(n,-rd),0.),5.);
  float occ=smoothstep(0.,.25,parts(p+r*.25).x)*.7+.3;
  if(metal>.5)col=base*studio(r)*(.35+.65*A)*occ*1.15;else col+=spec*fres*studio(r)*A*occ;
  vec3 v=normalize(l-rd);col+=spec*mix(.05,.35,gloss)*pow(max(dot(n,v),0.),mix(14.,90.,gloss))*S*vec3(1.6,1.5,1.4);
  if(id>7.5)col+=hex(0xffb545)*.5;
  col=col/(1.+col*.30)*1.16;
  return vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.);
}
void main(){
  spin=6.28318*T;vec4 c=vec4(0);float n=0.;
  for(int i=0;i<int(AA);i++){vec2 o=AA<1.5?vec2(0.):(vec2(i&1,i>>1)*.5-.25)*mat2(.89,.45,-.45,.89);vec4 s=shade(gl_FragCoord.xy+o);c+=vec4(s.rgb*s.a,s.a);n++;}
  c/=n;if(Z>.5){O=c;return;}
  vec2 q=gl_FragCoord.xy/R-.5;vec3 bg=vec3(.918,.897,.862)*(1.+.035*q.y)*(1.-.10*dot(q,q));
  O=vec4(c.rgb+bg*(1.-c.a)+(h1(gl_FragCoord.xy)-.5)*.006,1.);
}
