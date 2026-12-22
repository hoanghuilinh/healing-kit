// Vẽ bộ ảnh minh hoạ cho demo bằng shader tự viết (không dùng ảnh của ai).
// Chạy: node scripts/make-art.mjs [tên...]. Ảnh ra public/art/*.webp, commit cùng PR.
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const COMMON = `#version 300 es
precision highp float;uniform vec2 R;out vec4 O;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec3 hex(int c){return pow(vec3(c>>16&255,c>>8&255,c&255)/255.,vec3(2.2));}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cyl(vec3 p,float r,float h,float e){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h)+e;return min(max(d.x,d.y),0.)+length(max(d,0.))-e;}
void put(vec3 c,vec2 f){c=pow(clamp(c,0.,1.),vec3(1./2.2));c+=(h1(f)-.5)*.022;O=vec4(c,1.);}
`;
// Cảnh 3D: map(p) trả về (khoảng cách, chất liệu); mat(id,p) trả về màu.
const scene = (map, mat, o) => `${COMMON}
${o.fn ?? ""}
vec2 u(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 map(vec3 p){${map}}
vec3 mat(float id,vec3 p){${mat}}
vec3 nor(vec3 p){vec2 e=vec2(.0008,0);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
float sh(vec3 p,vec3 l){float t=.02,r=1.;for(int i=0;i<70;i++){float d=map(p+l*t).x;r=min(r,${o.soft ?? "14."}*d/t);t+=clamp(d,.01,.25);if(r<.002||t>12.)break;}return clamp(r,0.,1.);}
float ao(vec3 p,vec3 n){float s=0.,w=1.;for(int i=1;i<6;i++){float d=.07*float(i);s+=(d-map(p+n*d).x)*w;w*=.65;}return clamp(1.-1.6*s,0.,1.);}
vec3 shade(vec2 f){vec2 q=(f-.5*R)/R.y;vec3 ro=${o.eye},ta=${o.at};vec3 w=normalize(ta-ro),x=normalize(cross(w,vec3(0,1,0))),y=cross(x,w);
vec3 rd=normalize(q.x*x+q.y*y+${o.zoom ?? "2.2"}*w);float t=0.;vec2 h;for(int i=0;i<220;i++){h=map(ro+rd*t);if(h.x<.0006*t||t>40.)break;t+=h.x*.85;}
vec3 bg=${o.bg};if(t>40.)return bg;vec3 p=ro+rd*t,n=nor(p),l=normalize(${o.sun});vec3 c=mat(h.y,p);
float d=max(dot(n,l),0.)*sh(p+n*.004,l),a=ao(p,n);vec3 v=normalize(l-rd);float sp=pow(max(dot(n,v),0.),${o.gloss ?? "40."})*${o.spec ?? ".12"};
c=c*(d*${o.key ?? "vec3(2.1,1.85,1.55)"}+a*${o.fill ?? "vec3(.34,.38,.48)"}*(.6+.4*n.y)+a*.12*max(dot(n,-l),0.)*vec3(1.,.8,.7))+sp*d;return mix(c,bg,smoothstep(${o.fog ?? "12.,40."},t));}
void main(){vec3 c=vec3(0);for(int i=0;i<4;i++)c+=shade(gl_FragCoord.xy+vec2(i&1,i>>1)*.5-.25);put(c/4.,gl_FragCoord.xy);}`;
const flat = (body) => `${COMMON}void main(){vec2 f=gl_FragCoord.xy,q=f/R.y;float A=R.x/R.y;vec3 c;${body}put(c,f);}`;

const L = [1200, 800];
const P = [900, 1200];
const S = [1000, 1000];
const ART = {
  tide: [L, flat(`float y=q.y,H=.46;vec2 s=vec2(A*.62,.56);
    c=mix(hex(0xf6b98a),hex(0x4f7f9c),smoothstep(H,1.05,y));c=mix(c,hex(0xf3d9b4),exp(-3.*distance(q,s)));
    float cl=fbm(vec2(q.x*1.6,y*9.));c=mix(c,hex(0xf2a07c),smoothstep(.52,.8,cl)*smoothstep(H,.7,y)*.55);
    c=mix(c,hex(0xfff0cf),smoothstep(.0535,.051,distance(q,s)));
    if(y<H){float z=1./(H-y+.012);float w=fbm(vec2(q.x*z*.55,z*1.4));float w2=n2(vec2(q.x*z*1.7,z*5.));vec3 d=mix(hex(0x123f52),hex(0x5b94a0),smoothstep(0.,H,y));
    c=mix(d,hex(0xe9b58f),smoothstep(.35,.8,w*.7+w2*.3)*.55*smoothstep(-.1,H,y));float g=exp(-pow((q.x-s.x)*(5.+2.*(H-y)*-4.),2.));c+=hex(0xffd9a0)*g*smoothstep(.5,.72,w2*.6+w*.4)*1.1;
    float sh=.10+.02*sin(q.x*3.)+.012*fbm(q*9.);c=mix(c,hex(0xd9b48f)*(.85+.25*fbm(q*vec2(30,90))),smoothstep(sh+.004,sh-.004,y));c=mix(c,hex(0xfbeedd),smoothstep(.012,0.,abs(y-sh-.004))*.9);}`)],
  dunes: [L, scene(`float h=.55*sin(p.x*.55+1.2*sin(p.z*.32))+.35*sin(p.z*.7+p.x*.35);h=h*.8+.25*(1.-abs(sin(p.x*.8+p.z*.55+.6*sin(p.z*.5))))*1.4;h+=.006*sin((p.x*1.2+p.z*.4+.25*fbm(p.xz*2.))*46.);return vec2((p.y-h)*.55,1.);`,
    `return mix(hex(0xd98a5a),hex(0xedb183),fbm(p.xz*.7));`, { eye: "vec3(0.,2.5,-7.)", at: "vec3(0.,.75,1.)", zoom: "1.7", sun: "vec3(-.85,.34,.25)", bg: "mix(hex(0xf5d9b6),hex(0x8fb8c4),smoothstep(-.02,.42,rd.y))", fog: "7.,36.", key: "vec3(2.0,1.6,1.25)", fill: "vec3(.42,.36,.5)" })],
  ridges: [L, flat(`c=mix(hex(0xf0e2cf),hex(0x9fb9bf),smoothstep(.45,1.,q.y));c=mix(c,hex(0xfdf0da),exp(-5.*distance(q,vec2(A*.3,.74))));
    for(float i=0.;i<7.;i++){float b=.68-i*.092;float r=b+.17*(fbm(vec2(q.x*(1.1+i*.28)+i*7.3,i))-.5)*(1.+i*.12)+.012*fbm(vec2(q.x*(18.+i*9.),i*3.));vec3 m=mix(hex(0xa9bfc0),hex(0x163234),pow(i/6.,.85));
    float k=smoothstep(r+.0015,r-.0015,q.y);vec3 fogc=mix(hex(0xe6ddd0),m,smoothstep(r-.19,r,q.y)*.75+.22*i/6.);c=mix(c,fogc,k);}`)],
  arches: [P, scene(`float w=box(p-vec3(0,2.,1.2),vec3(5.,4.,.35),.01);vec2 k=p.xy-vec2(.1,1.75);float a=max(k.y>0.?length(k)-.85:abs(k.x)-.85,-.97-p.y);w=max(w,-a);
    vec2 r=vec2(w,1.);r=u(r,vec2(p.y+.98,2.));for(int i=0;i<5;i++){float f=float(i);r=u(r,vec2(box(p-vec3(-1.35+f*.0,-.86+f*.24,.55-f*.0+.0)-vec3(-f*.34,0,0),vec3(.62,.13+.0*f,.34),.006),3.));}
    r=u(r,vec2(length(p-vec3(1.18,-.64,-.05))-.34,4.));r=u(r,vec2(box(p-vec3(0,2.,5.),vec3(9.,6.,.2),0.),5.));return r;`,
    `return id<1.5?hex(0xd9694a):id<2.5?hex(0xe6a07f):id<3.5?hex(0xf0c39a):id<4.5?hex(0x2f6f73):hex(0x6fa6b0);`, { eye: "vec3(.2,.95,-7.5)", at: "vec3(0.,.95,0.)", zoom: "1.95", sun: "vec3(-.7,.95,-.75)", bg: "hex(0x8dbac2)", soft: "40.", spec: ".03" })],
  stones: [P, scene(`vec2 r=vec2(p.y+1.,1.);vec3 q=p-vec3(0,-.62,0);r=u(r,vec2((length(q/vec3(1.15,.4,.9))-1.)*.38,2.));q=p-vec3(.08,.02,0);r=u(r,vec2((length(q/vec3(.82,.3,.68))-1.)*.29,3.));q=p-vec3(-.07,.5,0);r=u(r,vec2((length(q/vec3(.55,.21,.5))-1.)*.2,4.));q=p-vec3(.05,.86,0);r=u(r,vec2((length(q/vec3(.31,.17,.3))-1.)*.16,5.));return r;`,
    `float v=fbm(p.xz*9.+p.y*14.);vec3 c=id<1.5?hex(0xdcd6c8):id<2.5?hex(0x5f6b69):id<3.5?hex(0xc9b59a):id<4.5?hex(0x8c4a35):hex(0xe9e2d4);return c*(.82+.36*v);`, { eye: "vec3(0.,.55,-6.)", at: "vec3(0.,.1,0.)", zoom: "1.8", sun: "vec3(-.8,.9,-.55)", bg: "hex(0xdcd6c8)", fog: "6.,16.", spec: ".05" })],
  vase: [P, scene(`vec2 r=vec2(min(p.y+1.2,3.-p.z),1.);float y=p.y+.35;float R0=.5+.24*sin(y*2.1+.9)-.12*smoothstep(.35,.8,y);float b=(length(p.xz)-R0)*.6;b=max(b,abs(y)-.84);b=max(b,-((length(p.xz)-R0+.05)*.6+step(y,.2)*1.));r=u(r,vec2(b-.012,2.));
    vec3 q=p-vec3(.03,1.05,0);q.x-=.22*q.y*q.y;r=u(r,vec2((length(q.xz)-.014)*.7+max(0.,abs(q.y)-.72),3.));for(int i=0;i<5;i++){float f=float(i);vec3 l=p-vec3(.03+(mod(f,2.)*2.-1.)*.24,.78+f*.2,.03*f);float g=(mod(f,2.)*2.-1.);l.xy=mat2(.72,-.69*g,.69*g,.72)*l.xy;r=u(r,vec2((length(l/vec3(.24,.075,.09))-1.)*.07,4.));}
    r=u(r,vec2((length(p-vec3(.98,-.93,-.3))-.27),5.));return r;`,
    `return id<1.5?hex(0xe9c9a6):id<2.5?hex(0x1f4e4a)*(.9+.2*n2(p.xy*vec2(6.,60.))):id<3.5?hex(0x5a4a2f):id<4.5?hex(0x6f8a4a):hex(0xe2683c);`, { eye: "vec3(.1,.35,-7.)", at: "vec3(.1,.35,0.)", zoom: "1.85", sun: "vec3(-.75,.8,-.7)", bg: "hex(0xe9c9a6)", spec: ".25", gloss: "60." })],
  cup: [S, scene(`vec2 r=vec2(p.y+.7,1.);float o=cyl(p,.72,.7,.05);float i=cyl(p-vec3(0,.12,0),.64,.72,.04);float c=max(o,-i);vec3 h=p-vec3(.84,.02,0);float ha=length(vec2(length(h.xy*vec2(1.,.82))-.34,h.z))-.075;c=smin(c,max(ha,-(length(p.xz)-.68)),.06);r=u(r,vec2(c*.8,2.));r=u(r,vec2(cyl(p-vec3(0,.36,0),.65,.03,.0),3.));r=u(r,vec2(cyl(p-vec3(0,-.72,0),1.35,.05,.04),4.));vec3 b=p-vec3(-1.45,-.56,-.75);b.xz=mat2(.8,.6,-.6,.8)*b.xz;r=u(r,vec2(box(b,vec3(.33,.13,.2),.05),5.));return r;`,
    `return id<1.5?hex(0x3f6d74):id<2.5?hex(0xf4ead8):id<3.5?hex(0x4a2413):id<4.5?hex(0xe07a4b):hex(0xc98a4e)*(.7+.5*fbm(p.xz*14.));`, { eye: "vec3(-1.2,3.6,-5.2)", at: "vec3(-.1,-.18,0.)", zoom: "2.05", sun: "vec3(-.9,1.1,.5)", bg: "hex(0x3f6d74)", spec: ".3", gloss: "70." })],
  blocks: [S, scene(`vec2 r=vec2(p.y+1.,1.);r=u(r,vec2(box(p-vec3(-.55,-.35,.2),vec3(.5,.65,.5),.03),2.));r=u(r,vec2(length(p-vec3(-.55,.72,.2))-.42,3.));r=u(r,vec2(cyl(p-vec3(.72,-.5,-.25),.45,.5,.02),4.));float c=max(dot(vec2(length(p.xz-vec2(.72,-.25)),p.y-.95),normalize(vec2(.95,.42))),-(p.y-.0));r=u(r,vec2(c,5.));r=u(r,vec2(box(p-vec3(1.55,.0,1.1),vec3(.16,1.,.16),.02),6.));return r;`,
    `return id<1.5?hex(0xf0d9c0):id<2.5?hex(0x2d5f8a):id<3.5?hex(0xf0b23e):id<4.5?hex(0xf7efe2):id<5.5?hex(0xd9482f):hex(0x20343c);`, { eye: "vec3(2.4,2.1,-6.4)", at: "vec3(.2,-.05,0.)", zoom: "2.05", sun: "vec3(-.8,1.,-.45)", bg: "hex(0xf0d9c0)", fog: "7.,18.", spec: ".08" })],
  silk: [L, flat(`vec2 p=(f-.5*R)/R.y*2.2;vec2 k=p;for(float i=1.;i<6.;i++){k.x+=.55/i*sin(i*1.25*k.y+i*1.9+.4);k.y+=.45/i*cos(i*1.35*k.x+i*.7);}float v=.5+.5*sin(k.x*1.7+k.y*1.2);float e=dFdx(v)*R.y*.09+dFdy(v)*R.y*.06;
    c=mix(hex(0x5c1f33),hex(0xd9593f),smoothstep(0.,.75,v));c=mix(c,hex(0xf6c7a0),smoothstep(.72,1.,v)*.8);c*=.8+.55*clamp(e,-1.,1.);c+=pow(clamp(e,0.,1.),4.)*.25;`)],
  meadow: [L, flat(`float y=q.y;c=mix(hex(0x243b5a),hex(0x0d1a33),smoothstep(.35,1.,y));c=mix(c,hex(0xb88a86),exp(-7.*max(y-.36,0.))*.55);vec2 m=vec2(A*.7,.74);c+=hex(0xf7e6c4)*exp(-7.*distance(q,m))*.35;c=mix(c,hex(0xf9efd9)*(.88+.16*fbm(q*22.)),smoothstep(.078,.075,distance(q,m)));
    vec2 g=floor(f/3.);float st=step(.9985,h1(g))*smoothstep(.5,.8,y);c+=st*.8;for(float i=0.;i<4.;i++){float r=.4-i*.085+.07*(fbm(vec2(q.x*(1.3+i)+i*4.,i))-.5);vec3 d=mix(hex(0x3f5a6b),hex(0x0a1c22),i/3.);c=mix(c,mix(d,hex(0x9a8a94),smoothstep(r-.12,r,y)*.18*(3.-i)/3.),smoothstep(r+.002,r-.002,y));}
    for(float i=0.;i<90.;i++){float x=h1(vec2(i,3.))*A,b=.02+.12*h1(vec2(i,9.)),z=.05+.1*h1(vec2(i,5.));float bend=(y-b)*(y-b)*1.4*(h1(vec2(i,7.))-.4);if(y>b-.2&&y<b+z)c=mix(c,hex(0x061216),smoothstep(.0022,.0008,abs(q.x-x-bend)));c=mix(c,mix(hex(0xe9a27a),hex(0xf3e3c3),h1(vec2(i,1.))),smoothstep(.0075,.006,distance(q,vec2(x+z*z*1.4*(h1(vec2(i,7.))-.4),b+z))));}`)],
  petals: [S, flat(`vec2 p=(f-.5*R)/R.y*2.;c=hex(0xf1e6d6);for(float i=0.;i<5.;i++){float r=1.02-i*.19;float a=atan(p.y,p.x)+i*.37;float N=9.;float s=6.28318/N;float k=mod(a,s)-s*.5;vec2 l=length(p)*vec2(cos(k),sin(k));float d=length((l-vec2(r*.52,0))/vec2(r*.5,r*.17))-1.;vec3 pc=mix(hex(0xe5533a),hex(0xf8c9a4),i/4.);pc*=.72+.4*smoothstep(0.,r,l.x)+.1*smoothstep(.03,0.,abs(l.y));float sd=smoothstep(.22,-.05,d);c*=1.-.28*sd*step(0.,d);c=mix(c,pc,smoothstep(.012,-.012,d));}float o=length(p);c=mix(c,hex(0x3b2417)*(.7+.8*n2(p*70.)),smoothstep(.135,.125,o));`)],
  night: [P, flat(`float y=q.y;c=mix(hex(0xe58a5f),hex(0x24304f),smoothstep(.45,1.05,y));c=mix(c,hex(0xf6c58f),exp(-9.*abs(y-.5))*.5);for(float i=0.;i<4.;i++){float W=.17-i*.012;float id=floor((q.x+i*.37)/W);float hh=.6-i*.105+.2*h1(vec2(id,i*7.));float inx=fract((q.x+i*.37)/W);vec3 b=mix(hex(0x8f6470),hex(0x10182c),i/3.);if(y<hh){c=b;vec2 g=vec2(inx*(4.+i),(hh-y)*(24.-i*2.));vec2 k=fract(g);float on=step(.52,h1(floor(g)+id*13.+i*31.));float w=step(.22,k.x)*step(k.x,.78)*step(.25,k.y)*step(k.y,.72)*step(.5,g.y);c=mix(c,mix(hex(0xf7c26b),hex(0xf09a5a),h1(floor(g)+id)),w*on*(.25+.25*i));}}`)],
};

const only = process.argv.slice(2);
mkdirSync("public/art", { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
await Promise.all(
  Object.entries(ART)
    .filter(([name]) => !only.length || only.includes(name))
    .map(async ([name, [[w, h], fragment]]) => {
      const page = await browser.newPage();
      const out = await page.evaluate(
        async ([w, h, fragment]) => {
          const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
          const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true });
          const program = gl.createProgram();
          for (const [type, source] of [
            [gl.VERTEX_SHADER, "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0,1);}"],
            [gl.FRAGMENT_SHADER, fragment],
          ]) {
            const shader = gl.createShader(type);
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return "ERR " + gl.getShaderInfoLog(shader);
            gl.attachShader(program, shader);
          }
          gl.linkProgram(program);
          gl.useProgram(program);
          gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
          gl.enableVertexAttribArray(0);
          gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
          gl.uniform2f(gl.getUniformLocation(program, "R"), w, h);
          // Vẽ từng ô nhỏ để GPU phần mềm không quá giờ.
          gl.enable(gl.SCISSOR_TEST);
          for (let y = 0; y < h; y += 100)
            for (let x = 0; x < w; x += 200) {
              gl.scissor(x, y, 200, 100);
              gl.drawArrays(gl.TRIANGLES, 0, 3);
              gl.finish();
            }
          return canvas.toDataURL("image/webp", 0.82);
        },
        [w, h, fragment],
      );
      if (out.startsWith("ERR")) return console.error(name, out);
      const file = Buffer.from(out.split(",")[1], "base64");
      writeFileSync(`public/art/${name}.webp`, file);
      console.log(name, Math.round(file.length / 1024) + "KB");
      await page.close();
    }),
);
await browser.close();
