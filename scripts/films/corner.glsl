#version 300 es
// Góc đọc sách của Look Closer: ghế nhung gân, đèn cây, bàn nhỏ, chậu cây, tranh treo và một con mèo đang ngủ. Ảnh tĩnh.
precision highp float;
uniform vec2 R; uniform float T; uniform float AA; out vec4 O;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec3 hex(int c){return pow(vec3(c>>16&255,c>>8&255,c&255)/255.,vec3(2.2));}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float cyl(vec3 p,float r,float h,float e){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h)+e;return min(max(d.x,d.y),0.)+length(max(d,0.))-e;}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/max(b,1e-4);}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,s=b-a;return length(q-s*clamp(dot(q,s)/dot(s,s),0.,1.))-r;}
// A flat oval with a rounded edge: an honest distance, unlike a squashed ball.
float leaf(vec3 p,vec2 r,float h){float a=length(p.xz/r),b=length(p.xz/(r*r));vec2 w=vec2(a*(a-1.)/max(b,1e-4),abs(p.y)-h);return min(max(w.x,w.y),0.)+length(max(w,0.))-.003;}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,s=b-a;return length(q-s*clamp(dot(q,s)/dot(s,s),0.,1.));}
vec2 u(vec2 a,vec2 b){return a.x<b.x?a:b;}
const vec3 CH=vec3(.28,0,.55),LA=vec3(1.72,0,1.25),TA=vec3(-1.12,0,.30),PL=vec3(-1.98,0,1.35),CA=vec3(1.18,0,-.86),PI=vec3(-.62,2.42,2.08);
vec3 inChair(vec3 p){p-=CH;p.xz=rot(.30)*p.xz;return p;}
vec2 chair(vec3 p){
  p=inChair(p);
  float far=length(p-vec3(0,.7,0))-1.35;if(far>.45)return vec2(far,1.);
  vec3 a=p;a.x=abs(a.x);
  float d=box(p-vec3(0,.34,.02),vec3(.60,.11,.56),.06);
  // The arms roll outward a little at the top.
  float ar=box(a-vec3(.67,.47,-.03),vec3(.125,.27,.59),.115);ar=smin(ar,cap(a,vec3(.71,.70,-.50),vec3(.71,.70,.46),.115),.10);
  vec3 b=p-vec3(0,1.02,.50);b.yz=rot(.17)*b.yz;float bk=box(b,vec3(.66,.56,.16),.15);
  d=min(d,min(ar,bk));
  vec3 s=p-vec3(0,.545,-.10);float puff=.035*(1.-smoothstep(0.,.55,length(s.xz)));
  float se=box(s-vec3(0,puff*.4,0),vec3(.535,.115+puff*.5,.53),.10);se+=.010*smoothstep(.018,0.,abs(s.y));
  vec2 r=vec2(min(d,se),1.);
  vec3 l=p;l.xz=abs(l.xz);float t=cyl(l-vec3(.50,.12,.44),.030+.012*clamp(l.y/.24,0.,1.),.12,.008);
  r=u(r,vec2(t,2.));
  vec3 c=p-vec3(-.24,.83,.12);c.yz=rot(.48)*c.yz;c.xy=rot(-.30)*c.xy;
  float w=.10*(1.-smoothstep(.0,.36,max(abs(c.x),abs(c.y))));float cu=box(c,vec3(.27,.25,.035+w),.035);
  return u(r,vec2(cu*.75,3.));
}
vec2 lamp(vec3 p){
  p-=LA;float far=length(p.xz)-.52;if(far>.45)return vec2(far,4.);
  float d=cyl(p-vec3(0,.02,0),.27,.022,.012);d=min(d,cyl(p-vec3(0,1.22,0),.017,1.2,.004));d=min(d,cyl(p-vec3(0,2.44,0),.035,.03,.012));
  vec2 q=vec2(length(p.xz),p.y-2.32);float s=seg(q,vec2(.44,-.24),vec2(.27,.20))-.010;
  vec2 r=u(vec2(d,4.),vec2(s,5.));
  float b=length(p-vec3(0,2.27,0))-.075;return u(r,vec2(b,6.));
}
vec3 inBook(vec3 p){p-=TA+vec3(.13,.705,-.05);p.xz=rot(-.42)*p.xz;return p;}
vec2 table(vec3 p){
  vec3 q=p-TA;float far=length(q-vec3(0,.5,0))-.85;if(far>.45)return vec2(far,7.);
  float d=cyl(q-vec3(0,.66,0),.40,.022,.016);d=min(d,cyl(q-vec3(0,.33,0),.026,.33,.006));d=min(d,cyl(q-vec3(0,.02,0),.23,.018,.012));
  vec2 r=vec2(d,7.);
  vec3 c=q-vec3(-.15,.682,-.10);
  float o=cyl(c-vec3(0,.075,0),.078,.075,.016);o=max(o,-cyl(c-vec3(0,.10,0),.066,.08,.012));
  vec3 e=c-vec3(-.095,.078,-.012);e.xz=rot(.15)*e.xz;vec2 t=vec2(length(e.xy*vec2(1.,.92))-.038,e.z);o=smin(o,max(length(t)-.0115,-(length(c.xz)-.070)),.012);
  r=u(r,vec2(o,8.));r=u(r,vec2(cyl(c-vec3(0,.112,0),.069,.004,.001),9.));
  vec3 k=inBook(p);float cv=box(k,vec3(.150,.024,.105),.006);cv=max(cv,-box(k-vec3(.012,0,0),vec3(.146,.0175,.115),.002));
  r=u(r,vec2(cv,10.));r=u(r,vec2(box(k-vec3(.004,0,0),vec3(.139,.018,.0985),.003),11.));
  return r;
}
vec2 plant(vec3 p){
  p-=PL;float far=length((p-vec3(0,1.05,0))*vec3(1.,.72,1.))-1.0;if(far>.45)return vec2(far,12.);
  float t=clamp(p.y/.46,0.,1.);vec3 q=p-vec3(0,.24,0);float d=cyl(q,mix(.18,.27,t),.24,.03)*.85;d=max(d,-cyl(q-vec3(0,.16,0),.215,.12,.02));
  vec2 r=vec2(d,12.);r=u(r,vec2(cyl(q-vec3(0,.12,0),.23,.03,.01),13.));
  float s=1e3,v=1e3;
  for(int i=0;i<13;i++){
    float f=float(i),k=f/12.,g=f*2.4+.9,out_=mix(.40,.07,k*k),hh=mix(.66,1.62,pow(k,.85)),le=mix(.27,.20,k)+.03*sin(f*1.7);
    vec3 dir=vec3(sin(g),0,cos(g)),a=vec3(0,.38,0)+dir*.05,m=vec3(0,mix(.40,hh,.62),0)+dir*out_*.42,b=vec3(0,hh,0)+dir*out_;
    s=min(s,min(cap(p,a,m,.0105),cap(p,m,b,.0095)));
    vec3 z=p-b;z.xz=rot(g)*z.xz;z.yz=rot(-mix(.55,1.0,k)+.12*sin(f*3.1))*z.yz;z.z-=le*.94;
    float w=le*.62,zz=clamp(z.z,-le,le),xx=min(abs(z.x),w);
    z.y+=.9*zz*zz+.18*xx;w*=1.-.40*smoothstep(-.2,1.,zz/le);
    v=min(v,leaf(z,vec2(w,le),.004)*.70);
  }
  r=u(r,vec2(s,14.));return u(r,vec2(v,15.));
}
vec3 inCat(vec3 p){p-=CA;p.xz=rot(-.55)*p.xz;return p/1.12;}
vec2 cat(vec3 p){
  p=inCat(p);float far=length(p-vec3(0,.12,0))-.55;if(far>.45)return vec2(far,16.);
  // Curled up: a thick ring that closes on itself, with the head laid over the end of it.
  float a=atan(p.z,p.x);float th=mix(.125,.165,.5+.5*sin(a+.9));
  vec2 q=vec2(length(p.xz)-.215,p.y-.128);float b=length(q*vec2(1.,1.06))-th;b=max(b,-p.y);
  b=smin(b,ell(p-vec3(0,.10,.02),vec3(.20,.12,.20)),.08);
  vec3 h=p-vec3(-.115,.165,-.285);h.xz=rot(.45)*h.xz;h.xy=rot(.16)*h.xy;
  float hd=ell(h,vec3(.128,.100,.108));hd=smin(hd,ell(h-vec3(0,-.028,-.085),vec3(.056,.040,.046)),.045);
  vec3 e=h;e.x=abs(e.x);e-=vec3(.075,.085,.018);e.xy=rot(.28)*e.xy;float ea=max(ell(e,vec3(.045,.078,.020)),-(e.y+.045));hd=smin(hd,ea,.022);
  b=smin(b,hd,.035);
  float ta=max(length(vec2(length(p.xz)-.345,p.y-.062))-.050*smoothstep(-.1,.9,sin(a-2.35)+.75),-1.);ta=a>-2.9&&a<.55?ta:1e3;
  b=smin(b,ta,.02);
  return vec2(b*1.12*.8,16.);
}
vec3 inStack(vec3 p,int i){float f=float(i);p-=vec3(-.62,.045+f*.083,-.62);p.xz=rot(.5+.33*sin(f*2.6+1.))*p.xz;return p;}
vec2 books(vec3 p){
  float far=length(p-vec3(-.62,.15,-.62))-.42;if(far>.45)return vec2(far,20.);
  vec2 r=vec2(1e3,0.);
  for(int i=0;i<3;i++){vec3 q=inStack(p,i);vec3 b=vec3(.235-.02*float(i),.040,.165-.012*float(i));float cv=box(q,b,.008);cv=max(cv,-box(q-vec3(.02,0,0),b+vec3(-.004,-.009,.02),.003));r=u(r,vec2(cv,20.+float(i)));r=u(r,vec2(box(q-vec3(.004,0,0),b-vec3(.012,.0085,.010),.004),11.));}
  return r;
}
vec2 rug(vec3 p){vec3 q=p-vec3(.10,.008,-.15);float e=length(q.xz/vec2(2.05,1.28));float d=max((e-1.)*1.2,abs(q.y)-.012);return vec2(d*.8,17.);}
vec2 picture(vec3 p){vec3 q=p-PI;float f=max(box(q,vec3(.44,.56,.035),.008),-box(q+vec3(0,0,.04),vec3(.405,.525,.035),.002));vec2 r=vec2(f,18.);return u(r,vec2(box(q-vec3(0,0,.006),vec3(.42,.54,.012),.001),19.));}
vec2 things(vec3 p){vec2 r=chair(p);r=u(r,lamp(p));r=u(r,table(p));r=u(r,plant(p));r=u(r,cat(p));r=u(r,books(p));r=u(r,picture(p));return u(r,rug(p));}
vec2 map(vec3 p){vec2 r=things(p);float c=smin(p.y,2.12-p.z,.02);
  // A skirting board.
  float s=box(p-vec3(0,.0,2.12),vec3(9.,.17,.035),.012);r=u(r,vec2(s,24.));return u(r,vec2(c,p.z>2.03&&p.y>.025?25.:26.));}
vec3 nor(vec3 p){vec2 e=vec2(.0008,0);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
const vec3 SUN=vec3(-.66,.62,-.66);
float sh(vec3 p,vec3 l,float far,float k){float t=.015,r=1.;for(int i=0;i<90;i++){float d=things(p+l*t).x;r=min(r,k*d/t);t+=clamp(d*.85,.008,.25);if(r<.003||t>far)break;}r=clamp(r,0.,1.);return r*r*(3.-2.*r);}
float ao(vec3 p,vec3 n){float s=0.,w=1.;for(int i=1;i<7;i++){float d=.055*float(i);s+=(d-map(p+n*d).x)*w;w*=.68;}return clamp(1.-1.35*s,0.,1.);}
// Sunlight comes through a window we do not see: two sashes with a bar across.
float pane(vec3 p){
  vec3 l=normalize(SUN),x=normalize(cross(vec3(0,1,0),l)),y=cross(l,x);vec2 q=vec2(dot(p-vec3(-.05,1.32,.9),x),dot(p-vec3(-.05,1.32,.9),y));
  q.x=abs(q.x);float e=.035;float m=smoothstep(1.02+e,1.02-e,q.x)*smoothstep(.045-e*.6,.045+e*.6,q.x);
  float v=abs(q.y);m*=smoothstep(1.28+e,1.28-e,v)*smoothstep(.035-e*.6,.035+e*.6,abs(abs(q.y)-.43));return m;
}
// Light from the lamp leaves through the top and the bottom of the shade, never through its side.
float lampAt(vec3 p,vec3 n){vec3 b=LA+vec3(0,2.27,0),d=p-b;float r=length(d);vec3 w=d/r;float k=length(w.xz)/max(abs(w.y),.001);
  float o=w.y<0.?smoothstep(2.42,2.15,k):smoothstep(1.06,.92,k);return o*max(dot(n,-w),0.)/(.18+r*r);}
vec3 shade(vec2 f){
  vec2 q=(f-.5*R)/R.y;
  vec3 ta=vec3(-.06,1.36,.35),ro=ta+vec3(-1.55,1.10,-8.1);
  vec3 w=normalize(ta-ro),x=normalize(cross(vec3(0,1,0),w)),y=cross(w,x);
  vec3 rd=normalize(q.x*x+q.y*y+2.30*w);float t=4.5;vec2 h;
  for(int i=0;i<220;i++){h=map(ro+rd*t);if(h.x<.0005*t||t>30.)break;t+=h.x*.88;}
  vec3 p=ro+rd*t,n=nor(p),l=normalize(SUN);if(dot(n,rd)>0.)n=-n;
  float id=h.y,spec=0.,gloss=20.,sheen=0.;vec3 base=vec3(.5),glow=vec3(0);float A=ao(p,n);
  if(id<1.5){vec3 c=inChair(p);vec3 k=n;k.xz=rot(.30)*k.xz;
    // Corduroy. The ribs run up the back, along the seat and over the arms.
    float s=abs(k.x)>.72?c.z:c.x;float rib=sin(s*6.2832/.0262);base=hex(0xb9472f)*(1.+.13*rib)*(1.+.10*(n2(c.xy*9.+c.z*7.)-.5));n=normalize(n+x*.13*cos(s*6.2832/.0262));sheen=.55;}
  else if(id<2.5){base=hex(0x6b4226);spec=.12;gloss=40.;}
  else if(id<3.5){vec3 c=inChair(p);base=mix(hex(0xe2ad42),hex(0xf3ddb0),smoothstep(.45,.55,.5+.5*sin((c.x*.95+c.y*.30)*52.)));sheen=.25;}
  else if(id<4.5){base=hex(0xc9973f);spec=.9;gloss=70.;}
  else if(id<5.5){vec3 c=p-LA;float in_=step(length(c.xz),mix(.44,.27,clamp((c.y-2.08)/.44,0.,1.))-.001);base=mix(hex(0xf1e3c6),hex(0xfff3da),in_);glow=mix(vec3(.46,.30,.13)*(.75+.45*smoothstep(.5,.0,abs(c.y-2.26)*2.)),vec3(2.1,1.45,.72),in_);}
  else if(id<6.5){base=vec3(1.);glow=vec3(5.,3.8,2.2);}
  else if(id<7.5){vec3 c=p-TA;float g=n2(vec2(c.x*3.,c.z*26.)+n2(c.xz*4.)*2.);base=mix(hex(0x54321f),hex(0x7b4d30),g);spec=.14;gloss=46.;}
  else if(id<8.5){base=hex(0xf4f0e6);vec3 c=p-TA-vec3(-.15,.682,-.10);base=mix(base,hex(0x2f6f73),smoothstep(.046,.044,c.y));spec=.35;gloss=90.;}
  else if(id<9.5){base=hex(0x3a1e10);spec=.5;gloss=120.;}
  else if(id<10.5){base=hex(0x2b5560);spec=.06;}
  else if(id<11.5){base=hex(0xefe5cf)*(.90+.10*sin(p.y*1400.));}
  else if(id<12.5){base=hex(0xd8cfc0)*(.94+.12*n2(p.xy*vec2(9.,60.)));spec=.05;}
  else if(id<13.5){base=hex(0x3b2a1e)*(.7+.6*n2(p.xz*60.));}
  else if(id<14.5){base=hex(0x4a6b34);}
  else if(id<15.5){base=mix(hex(0x2f5d3a),hex(0x5b8a47),.45+.55*n2(p.xy*5.));spec=.22;gloss=26.;sheen=.10;}
  else if(id<16.5){vec3 c=inCat(p);float a=atan(c.z,c.x);float far_=length(c.xz);float s=smoothstep(.30,.80,.5+.5*sin(a*13.+4.*n2(c.xz*8.)+2.*far_))*smoothstep(.09,.21,far_)*smoothstep(.04,.13,c.y);
    // A darker line along the back, and a soft pale belly in the middle.
    s=max(s,.8*smoothstep(.030,.012,abs(far_-.215-.012*sin(a*5.)))*smoothstep(.2,.26,c.y));vec3 hh=c-vec3(-.115,.165,-.285);float head=smoothstep(.16,.12,length(hh));s=mix(s,smoothstep(.55,.9,.5+.5*sin(hh.x*95.))*step(.03,hh.y),head);
    base=mix(mix(hex(0xb9b3ab),hex(0x8f8a85),smoothstep(.02,.16,far_)),hex(0x4d4a49),s*.8);base=mix(base,hex(0xe9e4dc),smoothstep(.055,.02,length(hh-vec3(-.035,-.03,-.095))));
    // Eyes shut, nose pink.
    vec3 k=hh;k.xz=rot(.45)*k.xz;k.xy=rot(.16)*k.xy;float ey=abs(length(vec2(abs(k.x)-.052,k.y-.010))-.021);base=mix(base,hex(0x1d1a19),smoothstep(.0055,.0025,ey)*step(k.y,.004)*step(k.z,-.05));base=mix(base,hex(0xd98a86),smoothstep(.012,.008,length(k.xy-vec2(0,-.014)))*step(k.z,-.09));
    vec3 ea=k;ea.x=abs(ea.x);ea-=vec3(.075,.085,.018);ea.xy=rot(.28)*ea.xy;base=mix(base,hex(0xc99089),smoothstep(1.,.7,length(ea.xy/vec2(.028,.052)))*step(ea.z,0.)*step(-.02,ea.y));
    base*=.88+.24*n2(vec2(a*70.,length(c.xz)*60.+c.y*40.));sheen=.32;}
  else if(id<17.5){vec2 c=(p.xz-vec2(.10,-.15))/vec2(2.05,1.28);float e=length(c);base=hex(0xefe4cf);base=mix(base,hex(0x2f6f73),smoothstep(.006,.0,abs(e-.86)-.022));base=mix(base,hex(0xd99a3a),smoothstep(.006,.0,abs(e-.76)-.010));base*=.90+.16*n2(p.xz*vec2(120.,40.))+.03*sin(p.x*190.);}
  else if(id<18.5){base=hex(0x33241a);spec=.15;}
  else if(id<19.5){vec2 c=(p.xy-PI.xy);base=hex(0xf6f1e6);vec2 g=abs(c)-vec2(.27,.38);if(max(g.x,g.y)<0.){float yy=(c.y+.38)/.76;vec3 sky=mix(hex(0xf6d9a8),hex(0xe58a5e),smoothstep(.35,1.,yy));base=sky;base=mix(base,hex(0xfff2cf),smoothstep(.004,0.,length(c-vec2(.05,.10))-.095));base=mix(base,hex(0x2f6f73),smoothstep(.002,-.002,c.y+.06+.012*sin(c.x*14.)));base=mix(base,hex(0x1d4a52),smoothstep(.002,-.002,c.y+.17+.02*sin(c.x*9.+1.)));base=mix(base,hex(0xf6d9a8),smoothstep(.0025,0.,abs(c.y+.105)-.0022)*step(abs(c.x-.05),.07)+smoothstep(.0025,0.,abs(c.y+.135)-.0022)*step(abs(c.x-.05),.045));}spec=.03;}
  else if(id<23.5){base=id<20.5?hex(0x2f6f73):id<21.5?hex(0xd99a3a):hex(0xe9ddc6);spec=.05;}
  else if(id<24.5){base=hex(0xe6e0d2);}
  else if(id<25.5){base=hex(0x8fa596)*(.985+.03*n2(p.xy*28.));}
  else{// Floor boards, each with its own tone.
    float b=floor(p.z/.30),o=h1(vec2(b,3.))*2.;float c=floor((p.x+o)/2.1);float g=n2(vec2(p.x*2.2+c*9.,p.z*38.+b*3.));base=hex(0xd2a877)*(.80+.20*h1(vec2(b,c))+.16*(g-.5));
    float e=min(abs(fract(p.z/.30)-.5),1.);base*=1.-.55*smoothstep(.492,.4995,e);base*=1.-.5*smoothstep(.4988,.4996,abs(fract((p.x+o)/2.1)-.5));spec=.05;gloss=24.;}
  vec3 key=vec3(3.05,2.60,1.95),fill=vec3(.50,.56,.62);
  float nl=max(dot(n,l),0.),win=pane(p),S=nl*win>.001?sh(p+n*.004,l,7.,16.):0.;
  vec3 col=base*(nl*S*win*key+A*fill*(.60+.40*n.y)+A*.10*max(dot(n,normalize(vec3(.7,.15,-.5))),0.)*vec3(1.,.78,.6));
  // The floor throws some of the sun back up.
  col+=base*A*vec3(.20,.13,.075)*(.55-.45*n.y)*smoothstep(1.8,.0,p.y);
  col+=base*lampAt(p,n)*vec3(1.55,1.0,.46)*(.4+.6*A);
  float fr=pow(1.-max(dot(n,-rd),0.),3.);col+=sheen*fr*base*(fill+key*.35*S*win)*A;
  vec3 v=normalize(l-rd);col+=spec*pow(max(dot(n,v),0.),gloss)*(S*win*1.6+.25*A)*vec3(1.,.95,.85);
  if(id>3.5&&id<4.5){vec3 r=reflect(rd,n);col=base*(.30+.9*smoothstep(-.4,.8,r.y)+1.8*smoothstep(.86,.95,dot(r,normalize(vec3(-.8,.45,-.45)))))*(.4+.6*A)+base*nl*S*win*1.2;}
  return col+glow;
}
void main(){
  vec3 c=vec3(0);float n=0.;
  for(int i=0;i<int(AA);i++){vec2 o=AA<1.5?vec2(0.):vec2(i&1,i>>1)*.5-.25;vec3 s=shade(gl_FragCoord.xy+o);c+=s/(1.+max(s.r,max(s.g,s.b))*.18);n++;}
  c/=n;c*=1.08;c=c/(1.+c*.14);
  vec2 q=gl_FragCoord.xy/R-.5;c*=1.-.30*dot(q,q);
  c=pow(clamp(c,0.,1.),vec3(1./2.2));c+=(h1(gl_FragCoord.xy)-.5)*.008;O=vec4(c,1.);
}
