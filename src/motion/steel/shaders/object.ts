/**
 * The steel object. The text of both shaders is identical to the approved prototype: reflections of six rectangular lamps
 * with linearly transformed cosines, shadows and reflections between plates traced against the exact plate shapes.
 * Do not reformat or "improve" it. The constants HH, NX, NW and ND describe the shape of a plate, see scene.ts.
 */
export const objectVertexShader = `#version 300 es
  layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
  uniform mat4 uVP; uniform vec4 uPl; uniform vec4 uScr; centroid out vec3 vP; centroid out vec3 vN; centroid out vec3 vL;
  void main(){ vec3 p=aP*(32767./32000.); vL=p; vec3 n=aN; float c=uPl.x,s=uPl.y;
    p=vec3(c*p.x+s*p.z,p.y+uPl.z,-s*p.x+c*p.z); n=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z); vP=p; vN=n;
    vec4 q=uVP*vec4(p,1.); q.xy=q.xy*uScr.zw+uScr.xy*q.w; gl_Position=q; }`;

export const objectFragmentShader = `#version 300 es
  precision highp float; precision highp int;
  centroid in vec3 vP; centroid in vec3 vN; centroid in vec3 vL; out vec4 o;
  uniform sampler2D uT1,uT2,uTone,uBlue; uniform vec3 uFr; uniform vec4 uP[7]; uniform float uTh[7]; uniform vec4 uMt[7];
  uniform vec3 uLc[6],uLx[6],uLy[6],uLe[6]; uniform vec3 uCam; uniform vec3 uShift; uniform int uId,uRays,uSh,uS2; uniform float uSolo,uGrain,uGain;
  const float HH=.95, NX=-.32, NW=.1, ND=-.12, PI=3.14159265;
  vec2 rot(vec2 v,vec4 p){ return vec2(p.x*v.x-p.y*v.y, p.y*v.x+p.x*v.y); }          // group -> plate
  vec2 unrot(vec2 v,vec4 p){ return vec2(p.x*v.x+p.y*v.y, -p.y*v.x+p.x*v.y); }
  float box(vec3 ro,vec3 iv,vec3 a,vec3 b,out vec3 n){ vec3 t0=(a-ro)*iv,t1=(b-ro)*iv,m=min(t0,t1),M=max(t0,t1); float tn=max(max(m.x,m.y),m.z),tf=min(min(M.x,M.y),M.z);
    if(tn>tf||tf<=0.||tn<=0.) return 1e9; n=step(vec3(tn),m)*-sign(iv); return tn; }
  float trace(vec3 ro,vec3 rd,float mx,int self,bool any,out vec3 N,out int id){ float T=mx; id=-1; vec3 n;
    for(int k=0;k<7;k++){ if(uSolo>.5&&k!=uId) continue; if(k==self) continue; vec4 p=uP[k]; float y0=p.z,y1=y0+uTh[k];
      float ty0=(y0-ro.y)/rd.y,ty1=(y1-ro.y)/rd.y; if(max(ty0,ty1)<0.) continue; if((ro.y<y0||ro.y>y1)&&min(ty0,ty1)>T) continue;
      vec3 a=vec3(rot(ro.xz,p),ro.y).xzy, d=vec3(rot(rd.xz,p),rd.y).xzy; vec3 iv=1./(d+vec3(1e-7)); vec3 nn;
      if(box(a,iv,vec3(-HH,y0,-HH),vec3(HH,y1,HH),nn)>1e8 && !(abs(a.x)<HH&&abs(a.z)<HH&&a.y>y0&&a.y<y1)) continue;
      float t=box(a,iv,vec3(-HH,y0,-HH),vec3(NX-NW,y1,HH),nn); if(t<T){T=t;n=nn;id=k;}
      t=box(a,iv,vec3(NX+NW,y0,-HH),vec3(HH,y1,HH),nn); if(t<T){T=t;n=nn;id=k;}
      t=box(a,iv,vec3(NX-NW,y0,-HH),vec3(NX+NW,y1,ND),nn); if(t<T){T=t;n=nn;id=k;}
      if(any&&id>=0) return T;
      if(id==k) N=vec3(unrot(n.xz,p),n.y).xzy; }
    return T; }
  vec3 edge(vec3 a,vec3 b){ float x=dot(a,b),y=abs(x),A=.8543985+(.4965155+.0145206*y)*y,B=3.4175940+(4.1616724+y)*y,v=A/B; float ts=x>0.?v:.5*inversesqrt(max(1.-x*x,1e-7))-v; return cross(a,b)*ts; }
  float ltc(vec3 N,vec3 T1,vec3 T2,vec3 P,mat3 Mi,vec3 c,vec3 x,vec3 y){ vec3 nl=cross(x,y); if(dot(nl,P-c)>0.) return 0.;
    mat3 m=Mi*transpose(mat3(T1,T2,N)); vec3 a=normalize(m*(c+x-y-P)),b=normalize(m*(c-x-y-P)),d=normalize(m*(c-x+y-P)),e=normalize(m*(c+x+y-P));
    vec3 v=edge(a,b)+edge(b,d)+edge(d,e)+edge(e,a); float l=length(v); return max((l*l+v.z)/(l+1.),0.); }
  vec3 lit(vec3 P,vec3 N,vec3 V,vec3 F0,float r,int nsh,float jit,int self){
    float nv=clamp(dot(N,V),.02,1.); vec2 uv=vec2(r,sqrt(1.-nv))*(63./64.)+.5/64.; vec4 a=texture(uT1,uv),b=texture(uT2,uv);
    mat3 Mi=mat3(vec3(a.x,0,a.y),vec3(0,1,0),vec3(a.z,0,a.w)); vec3 T1=normalize(V-N*dot(V,N)),T2=-cross(N,T1); vec3 F=F0*b.x+(1.-F0)*b.y; F*=1.+F0*(1./max(b.x+b.y,.3)-1.);
    vec3 S=vec3(0),R=reflect(-V,N);
    for(int i=0;i<6;i++){ vec3 c=uLc[i]+uShift; float f=ltc(N,T1,T2,P,Mi,c,uLx[i],uLy[i]); if(f*uLe[i].r<.0025) continue; float vis=1.;
      if(nsh>0){ float lx=length(uLx[i]),ly=length(uLy[i]); bool wide=lx>ly; float al=r*r,a2=al*al,W=0.,Z=0.;                // stochastic shadow as a ratio, weighted by the reflection lobe
        vec2 k=vec2(0); float sp=1.; if(r<.16){ vec3 nl=cross(uLx[i],uLy[i]); float t=dot(c-P,nl)/dot(R,nl); vec3 d=(t>0.?P+R*t:c)-c; k=clamp(vec2(dot(d,uLx[i])/(lx*lx),dot(d,uLy[i])/(ly*ly)),-1.,1.); sp=.06; }
        for(int s=0;s<nsh;s++){ float u=(float(s)+jit)/float(nsh)*2.-1.,v=fract(jit*5.3+float(s)*.618034)*2.-1.; vec2 h=clamp(k+sp*(wide?vec2(u,v):vec2(v,u)),-1.,1.);
          vec3 L=c+uLx[i]*h.x+uLy[i]*h.y-P; float D=length(L); L/=D; float nd=dot(N,L); if(nd<=.001) continue; vec3 H=normalize(L+V); float nh=max(dot(N,H),0.),q=nh*nh*(a2-1.)+1.,w=r<.16?1.:nd*a2/(q*q)+1e-5;
          vec3 dm; int di; trace(P,L,D,self,true,dm,di); W+=w; if(di<0) Z+=w; }
        vis=W>0.?Z/W:0.; }
      S+=uLe[i]*f*vis; }
    return S*F; }
  float h3(vec3 p){ p=fract(p*.3183099+vec3(.71,.113,.419)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float ns(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
  vec3 tone(vec3 c){ float l=max(dot(c,vec3(.2126,.7152,.0722)),1e-6); float v=texture(uTone,vec2((log2(l)+12.)/20.*(255./256.)+.5/256.,.5)).r; vec3 k=c/l; return clamp(v*mix(vec3(1.),pow(k,vec3(.4545)),.85),0.,1.); }
  void main(){
    vec3 N=normalize(vN),P=vP,V=normalize(uCam-P); vec4 mt=uMt[uId]; float r=mt.w; vec3 F0=mt.rgb;
    float px=length(fwidth(vL)); float gr=clamp(1.3-px*150.,0.,1.)*uGrain;
    r*=mix(.985,1.02,smoothstep(.2,.8,ns(vL*1.1+3.)*.65+ns(vL*2.3)*.35));
    if(gr>.01&&r>.15){ vec3 q=vL*240.; vec3 g=vec3(ns(q),ns(q+31.7),ns(q+77.1))-.5; N=normalize(N+(g-N*dot(g,N))*.085*gr); }
    if(dot(N,V)<.0) N=normalize(N-V*dot(N,V)*1.02);
    vec3 dx=dFdx(vN),dy=dFdy(vN); float kv=min(.16*(dot(dx,dx)+dot(dy,dy)),.035); r=pow(r*r*r*r+kv,.25);      // specular antialiasing on thin bevels
    ivec2 fc=ivec2(gl_FragCoord.xy+uFr.xy); float jit=fract(texelFetch(uBlue,fc&63,0).r+uFr.z), j2=fract(texelFetch(uBlue,(fc+ivec2(37,17))&63,0).r+uFr.z);
    vec3 Q=P+normalize(vN)*.0012; vec3 C=lit(Q,N,V,F0,r,uSh,jit,-1);
    vec3 t1=normalize(abs(N.y)<.9?cross(N,vec3(0,1,0)):cross(N,vec3(1,0,0))),t2=cross(N,t1); float al=r*r; vec3 S=vec3(0);
    for(int i=0;i<uRays;i++){ float u=(float(i)+jit)/float(uRays)*.86,ph=6.2831853*fract(float(i)*.618034+j2); float ct=sqrt((1.-u)/(1.+(al*al-1.)*u)),st=sqrt(1.-ct*ct);
      vec3 H=N*ct+(t1*cos(ph)+t2*sin(ph))*st; vec3 L=reflect(-V,H); if(dot(L,N)<=0.) continue; vec3 hn; int id; float t=trace(Q,L,30.,-1,false,hn,id);
      if(id>=0){ vec3 X=Q+L*t; vec4 m2=uMt[id]; vec3 z=lit(X+hn*.001,hn,-L,m2.rgb,min(sqrt(m2.w*m2.w+r*r*.7),.6),uS2,j2,-1); S+=min(z,vec3(1.2))+m2.rgb*(1.-r)*.05*clamp(t*.6,0.,1.); } }
    C+=S*F0/float(max(uRays,1));
    vec3 c=tone(C*uGain); o=vec4(c+(jit-.5)/255.,1.); }`;
