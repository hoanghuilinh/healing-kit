#version 300 es
// Chảo trứng sốt cà chua nhìn từ trên xuống, cho Recipe Page. K 0: chảo và nước sốt trên khăn. K 1: một quả trứng rời, nền trong suốt. V: dáng trứng.
// Mọi thứ là một bản đồ độ cao. 1 đơn vị là bán kính lòng chảo.
precision highp float;
uniform vec2 R; uniform float T,AA,V,K; out vec4 O;
const vec3 L=normalize(vec3(-.62,.50,.66));
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+37.7));}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec3 hex(int c){return pow(vec3(c>>16&255,c>>8&255,c&255)/255.,vec3(2.2));}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}

// Outside of the pan, with a spout on both sides and a handle.
float pan(vec2 p){
  float a=atan(p.y,p.x)-.72,r=1.125+.045*(exp(-pow((abs(mod(a+3.1416,6.2832)-3.1416)-1.5708)/.15,2.)));
  float d=length(p)-r;vec2 q=rot(.72)*p;
  float w=mix(.115,.15,smoothstep(1.3,2.1,q.x)),t=max(abs(q.y)-w,1.-q.x);t=max(t,q.x-2.35);
  float hole=length(vec2(max(abs(q.x-2.05)-.12,0.),q.y))-.055;
  return smin(d,max(t,-hole),.16);
}
float sauceEdge(vec2 p){return length(p)-1.-.012*(fbm(p*7.)-.5)*2.;}
// Pieces that lie about: one per cell of a loose grid.
struct Bit{float d;float id;vec2 q;};
Bit bits(vec2 p,float s,float seed,float many){
  Bit b=Bit(9.,0.,vec2(0));vec2 g=floor(p/s);
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){
    vec2 c=g+vec2(x,y);float id=h1(c+seed);if(id>many)continue;id/=many;
    vec2 q=p-(c+.5+(h2(c+seed*1.7)-.5)*.9)*s;float d=length(q)/s;if(d<b.d)b=Bit(d,id,rot(id*61.)*q);
  }
  return b;
}
// Chopped parsley: three lobes with a fold in the middle.
float leaf(vec2 q,float id){float s=.034+.026*fract(id*7.3);q/=s;float a=atan(q.x,q.y+.35),r=length(q+vec2(0,.35));return (r-(.62+.55*pow(abs(cos(a*2.6)),.7))*(1.-.22*abs(a)))*s*step(abs(a),2.2)+step(2.2,abs(a))*.05;}
float cheese(vec2 q,float id){float d=-9.;for(int i=0;i<6;i++){float a=float(i)*1.047+fract(id*(9.+float(i)))*.8;d=max(d,dot(q,vec2(cos(a),sin(a)))-(.024+.020*fract(id*(17.+float(i)*3.))));}return d;}
bool wet(vec2 p){return sauceEdge(p)<0.;}

float sauce(vec2 p){
  float h=.030*fbm(p*4.2+3.)+.020*fbm(p*11.)+.006*n2(p*42.);
  Bit c=bits(p,.17,3.,.62);h+=.026*smoothstep(.40,.10,c.d+.10*n2(c.q*50.));
  Bit o=bits(p,.150,11.,.30);float a=max(abs(length(o.q*vec2(1.,1.25))-.046)-.0055,-o.q.y+.002);h+=.004*smoothstep(.007,-.004,a);
  // It climbs a little where it meets the pan.
  return h+.02*smoothstep(-.09,0.,length(p)-1.);
}
float H(vec2 p){
  float d=pan(p),r=length(p);
  if(d>0.){// Linen.
    float z=.012*sin(p.x*2.1+1.6*sin(p.y*1.3+.4))+.020*fbm(p*1.7);
    return z+.0012*(sin(p.x*330.)*step(.5,fract(p.y*52.5))+sin(p.y*330.)*step(.5,fract(p.x*52.5)));
  }
  float rim=.40*smoothstep(0.,-.035,d),wall=smoothstep(1.075,.985,r);
  vec2 q=rot(.72)*p;float hand=smoothstep(1.10,1.25,q.x);
  float iron=mix(rim*mix(1.,.86,hand)-.05*hand*smoothstep(-.03,-.10,d),.10,wall)+.0022*n2(p*95.)+.0014*n2(p*210.);
  if(!wet(p))return iron;
  float h=.17+sauce(p);
  Bit l=bits(p,.155,29.,.50);if(l.d<.6){float e=leaf(l.q,l.id);h+=(.016-.10*abs(l.q.x)*.3+.012*sin(l.q.y*70.+l.id*9.))*smoothstep(.003,-.003,e);}
  Bit f=bits(p,.26,51.,.44);if(f.d<.5){float e=cheese(f.q,f.id);h+=(.030+.012*n2(f.q*70.))*smoothstep(.004,-.006,e);}
  return h;
}
// The egg. Its outline wanders, and thins out at the end.
float white(vec2 p){float a=atan(p.y,p.x),r=length(p),s=V*13.7;
  vec2 k=vec2(cos(a),sin(a));float w=.70+.060*sin(a*2.+s)+.035*sin(a*3.+s*2.1)+.050*(n2(k*2.2+s)-.5)*2.+.012*(n2(k*9.+s)-.5)*2.;return r-w;}
vec2 yolkAt(){return .10*vec2(cos(V*2.4+.6),sin(V*2.4+.6));}
float egg(vec2 p){
  float d=white(p);if(d>0.)return 0.;
  float h=.115*pow(clamp(-d/.42,0.,1.),.42)+.018*(fbm(p*3.4+V*5.)-.5)+.010*(n2(p*13.+V)-.5)*smoothstep(0.,-.2,d);
  vec2 y=p-yolkAt();float ry=.335+.012*sin(atan(y.y,y.x)*2.+V),k=dot(y,y)/(ry*ry);
  float dome=.125+.135*sqrt(max(1.-k,0.));
  // A small dent all around, where the white holds the yolk.
  h-=.016*smoothstep(.09,.0,abs(length(y)-ry));
  return k<1.?max(h,dome):h;
}
float Z(vec2 p){return K<.5?H(p):egg(p);}
vec3 nor(vec2 p,float e){float a=Z(p+vec2(e,0))-Z(p-vec2(e,0)),b=Z(p+vec2(0,e))-Z(p-vec2(0,e));return normalize(vec3(-a,-b,2.*e));}
float sun(vec2 p,float z){float s=1.,j=h1(gl_FragCoord.xy)*.5+.5;vec2 d=L.xy/L.z;float w=K<.5?.42:.85;for(int i=0;i<40;i++){float t=.004+.0105*(float(i)+j)*(1.+float(i)*.030);float o=Z(p+d*t)-z-t;s=min(s,1.-clamp(o/(t*w+.004),0.,1.));if(s<.01)break;}return s*s*(3.-2.*s);}
float ao(vec2 p,float z,float r){float s=0.,j=h1(gl_FragCoord.yx)*6.28;for(int i=0;i<12;i++){float a=float(i)*2.4+j,k=r*sqrt((float(i)+.6)/12.);s+=clamp((Z(p+k*vec2(cos(a),sin(a)))-z)/k,0.,1.4);}return clamp(1.-s/12.*1.25,0.,1.);}
// A tall window on the left, in two panes, and a pale room.
vec3 room(vec3 r){
  vec2 w=r.xy/max(r.z,.15)-vec2(-.95,.72);w=rot(.18)*w;vec2 a=abs(w)-vec2(.34,.50);
  float win=smoothstep(.06,-.06,max(a.x,a.y))*smoothstep(.015,.05,abs(w.y));
  return vec3(.30,.31,.33)*(.55+.45*r.z)+vec3(3.1,3.15,3.3)*win+vec3(.35,.33,.30)*smoothstep(.2,.9,dot(r,normalize(vec3(.75,-.35,.5))));
}
vec4 shade(vec2 fr){
  vec2 p=(fr-.5*R)/R.x*(K<.5?2.75:2.);
  float z=Z(p),e=K<.5?.0045:.006;vec3 n=nor(p,e),v=vec3(0,0,1),c;float gloss=0.,rough=40.,trans=0.;
  float d=pan(p);
  if(K>.5){
    float w=white(p);vec2 y=p-yolkAt();float ry=.335+.012*sin(atan(y.y,y.x)*2.+V),r=length(y)/ry;
    // Its shadow in the sauce.
    if(w>0.){float s=smoothstep(.13,0.,white(p-vec2(.030,-.026)));return vec4(0.,0.,0.,.38*s*s);}
    float thin=smoothstep(-.10,0.,w);
    float film=smoothstep(-.17,0.,w)*smoothstep(.34,.62,fbm(p*5.+V*9.)-.10*smoothstep(0.,-.17,w));vec3 alb=mix(vec3(.86,.835,.78),vec3(.80,.30,.09),.62*film);alb*=.93+.10*fbm(p*7.);
    // Clear jelly near the yolk.
    alb=mix(alb,vec3(.90,.77,.52),.40*smoothstep(1.28,1.02,r));
    vec3 yo=mix(vec3(.97,.36,.014),vec3(.86,.19,.006),smoothstep(.30,1.,r));
    float inY=smoothstep(1.005,.985,r);alb=mix(alb,yo,inY);
    vec2 g=floor(p*34.),o=fract(p*34.)-.5;float pp=h1(g+V*3.);alb=mix(alb,vec3(.045,.030,.020),step(.965,pp)*smoothstep(.10+.24*fract(pp*77.),.05,length((o-(h2(g)-.5)*.4)*vec2(1.,1.+fract(pp*31.)))));
    float A=ao(p,z,.30),S=sun(p,z),nl=max(dot(n,L),0.);
    vec3 col=alb*(nl*S*vec3(1.42,1.35,1.23)+A*mix(vec3(.46,.41,.36),vec3(.40,.42,.46),smoothstep(1.,1.7,r))+.10*A*max(dot(n,normalize(vec3(.8,-.5,.5))),0.));
    // Light travels inside both the white and the yolk.
    col+=alb*alb*mix(vec3(.13,.11,.09),vec3(.42,.16,.02),inY)*(1.-.5*nl);
    vec3 rf=reflect(-v,n);float f=.035+.965*pow(1.-max(n.z,0.),5.);col+=room(rf)*f*mix(.75,1.5,inY)*mix(.6,1.,S);
    vec3 hh=normalize(L+v);col+=vec3(1.5,1.45,1.35)*pow(max(dot(n,hh),0.),160.)*.35*S;
    col=col/(1.+col*.30)*1.16;return vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),smoothstep(0.,-.014,w)*mix(1.,.45,film));
  }
  if(d>0.){
    // Linen with three woven lines.
    c=hex(0xdfe1de);vec2 u=rot(-.18)*p;float s=min(abs(u.x+1.24)-.035,min(abs(u.x+1.13)-.012,abs(u.x+1.35)-.012));
    c=mix(c,hex(0x6d8796),.80*smoothstep(.004,-.004,s)*(.78+.22*sin(p.y*330.)));c*=.93+.10*n2(p*vec2(150.,14.))*n2(p*vec2(14.,150.));
  }else if(!wet(p)){
    c=vec3(.030,.029,.029)*(.8+.5*n2(p*60.));gloss=.55;rough=22.;
    float splash=smoothstep(.56,.66,fbm(p*9.+7.))*smoothstep(1.075,1.01,length(p));c=mix(c,vec3(.20,.022,.006),splash);
  }else{
    float deep=fbm(p*4.2+3.),fine=fbm(p*11.);
    c=mix(vec3(.30,.020,.005),vec3(.62,.070,.011),smoothstep(.25,.75,fine*.6+deep*.4));
    // Oil gathers in the low places, and it turns dark along the edge.
    float oil=smoothstep(.46,.30,deep*.55+fine*.45);c=mix(c,vec3(.78,.17,.016),oil*.55);c*=mix(1.,.45,smoothstep(-.13,0.,length(p)-1.));
    Bit t=bits(p,.17,3.,.62);float m=smoothstep(.40,.22,t.d+.10*n2(t.q*50.));c=mix(c,t.id<.5?vec3(.74,.070,.012):t.id<.75?vec3(.80,.13,.018):vec3(.50,.030,.008),m*.8);
    Bit o=bits(p,.150,11.,.30);float a=max(abs(length(o.q*vec2(1.,1.25))-.046)-.0055,-o.q.y+.002);c=mix(c,vec3(.78,.24,.055),.30*smoothstep(.004,-.003,a));
    c*=vec3(.88,.70,.70);
    float pep=h1(floor(p*88.));vec2 pc=fract(p*88.)-.5;c=mix(c,vec3(.02),step(.982,pep)*smoothstep(.42,.25,length(pc)));
    gloss=1.;rough=120.;trans=.5;
    Bit l=bits(p,.155,29.,.50);if(l.d<.6){float e2=leaf(l.q,l.id),k=smoothstep(.0025,-.0015,e2);c=mix(c,mix(vec3(.050,.135,.018),vec3(.13,.26,.035),fract(l.id*5.))*(1.-.35*smoothstep(.003,0.,abs(l.q.x))),k);gloss=mix(gloss,.35,k);rough=mix(rough,30.,k);trans*=1.-k;}
    Bit f=bits(p,.26,51.,.44);if(f.d<.5){float e2=cheese(f.q,f.id),k=smoothstep(.003,-.002,e2);c=mix(c,vec3(.86,.83,.75)*(.92+.1*n2(f.q*90.)),k);gloss*=1.-.9*k;trans*=1.-k;}
  }
  float A=ao(p,z,d>0.?.42:.10),S=sun(p,z),nl=max(dot(n,L),0.);
  if(d>0.)A*=mix(.45,1.,smoothstep(0.,.20,d));
  vec3 col=c*(nl*S*vec3(1.42,1.35,1.23)+A*vec3(.40,.42,.46));
  col+=c*c*trans*vec3(.9,.35,.2)*.55*A;
  vec3 rf=reflect(-v,n);float f=.04+.96*pow(1.-max(n.z,0.),5.);
  col+=gloss*(rough>60.?room(rf)*f*1.15*mix(.35,1.,S)*A:vec3(1.7,1.75,1.85)*f*pow(max(dot(rf,L),0.),2.)*mix(.3,1.,S));
  vec3 hh=normalize(L+v);col+=gloss*vec3(1.6,1.55,1.45)*pow(max(dot(n,hh),0.),rough)*(rough>60.?.40:.075)*S;
  col=col/(1.+col*.30)*1.16;return vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.);
}
void main(){
  vec4 c=vec4(0);float n=0.;
  for(int i=0;i<int(AA);i++){vec2 o=AA<1.5?vec2(0.):(vec2(i&1,i>>1)*.5-.25)*mat2(.89,.45,-.45,.89);vec4 s=shade(gl_FragCoord.xy+o);c+=vec4(s.rgb*s.a,s.a);n++;}
  O=c/n;
}
