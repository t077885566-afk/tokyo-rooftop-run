// Screen-space half of the picture: ambient occlusion, reflections, night air, temporal
// anti-aliasing, bloom and tone mapping. The scene is rendered in linear HDR; its alpha
// holds 1 - wetness, so reflections only run where a surface is wet or glazed.
import * as T from 'three'
const VERT='out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}'
const COMMON=`precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D tDepth;uniform mat4 invProj,proj,camWorld;uniform vec2 px;uniform float frame;
 float ign(vec2 p){p+=5.588238*mod(frame,64.);return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
 vec3 viewAt(vec2 uv){uv=(floor(uv/px+.01)+.5)*px;float d=texture(tDepth,uv).r;vec4 q=invProj*vec4(uv*2.-1.,d*2.-1.,1.);return q.xyz/q.w;}
 vec3 normalAt(vec2 uv,vec3 c){vec3 r=viewAt(uv+vec2(px.x,0.))-c,l=c-viewAt(uv-vec2(px.x,0.)),u=viewAt(uv+vec2(0.,px.y))-c,d=c-viewAt(uv-vec2(0.,px.y));return normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d));}
`
const AO=COMMON+`uniform float radius;uniform int taps;
 void main(){vec3 c=viewAt(vUv);if(c.z<-160.){o=vec4(1.);return;}vec3 n=normalAt(vUv,c);float r=ign(gl_FragCoord.xy)*6.2832,sum=0.,R=radius*proj[1][1]*.5/-c.z;R=min(R,.22);float j=fract(ign(gl_FragCoord.yx+17.)+.618*mod(frame,8.));
  for(int i=0;i<taps;i++){float k=(float(i)+j)/float(taps),a=r+float(i)*2.39996;vec2 s=vUv+vec2(cos(a)*px.x/px.y,sin(a))*R*k;if(s.x<0.||s.y<0.||s.x>1.||s.y>1.)continue;vec3 v=viewAt(s)-c;float d2=dot(v,v),vn=dot(v,n)-.012-.0016*-c.z;sum+=max(0.,vn)/(d2+.012)*smoothstep(radius*radius*1.4,0.,d2);}
  float ao=max(0.,1.-sum*1.7*radius/float(taps));o=vec4(ao,-c.z,0.,1.);}`
const SSR=COMMON+`uniform sampler2D tScene,rainGrain;uniform int steps;
 void main(){vec4 s=texture(tScene,vUv);float wet=1.-s.a;o=vec4(0.);if(wet<.03||texture(tDepth,vUv).r>.99999)return;
  vec3 c=viewAt(vUv),n=normalAt(vUv,c),w=(camWorld*vec4(c,1.)).xyz;vec3 up=(vec4(0.,1.,0.,0.)*camWorld).xyz;
  float level=smoothstep(.6,.95,dot(n,up)),mirror=smoothstep(.62,.98,wet);
  // Water is never quite still, damp concrete scatters: jitter the ray and let the TAA average it.
  vec2 rip=(texture(rainGrain,w.xz*.05).rg-.5)*.02*mirror+(vec2(ign(gl_FragCoord.xy),ign(gl_FragCoord.yx+31.))-.5)*mix(.3,.014,mirror)*vec2(.35,1.);
  n=normalize(n+(vec4(rip.x,0.,rip.y,0.)*camWorld).xyz*level);
  vec3 v=normalize(c),r=reflect(v,n);if(r.z>.35)return;float jit=ign(gl_FragCoord.xy+7.),t=.06+.02*-c.z,last=0.;bool hit=false;vec2 uv=vUv;
  for(int i=0;i<steps;i++){float grow=1.+float(i)*.5;last=t;t+=(.10+.012*-c.z)*grow*(i==0?.3+jit:1.);vec3 p=c+r*t;if(p.z>-.1)break;vec4 q=proj*vec4(p,1.);uv=q.xy/q.w*.5+.5;if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))break;
   float z=viewAt(uv).z,gap=z-p.z;if(gap>0.&&gap<.35+t*.16){hit=true;break;}}
  if(!hit)return;
  for(int i=0;i<5;i++){float m=(last+t)*.5;vec3 p=c+r*m;vec4 q=proj*vec4(p,1.);vec2 u=q.xy/q.w*.5+.5;if(viewAt(u).z>p.z){t=m;uv=u;}else last=m;}
  vec2 e=smoothstep(vec2(0.),vec2(.1,.14),uv)*smoothstep(vec2(0.),vec2(.1,.05),1.-uv);float f=pow(1.-max(0.,dot(-v,n)),5.),k=(.05+.95*f)*mix(.55,1.,mirror)*wet*mix(.75,1.,level);
  float a=clamp(k*1.35,0.,.92)*e.x*e.y*(1.-smoothstep(30.,60.,t));o=vec4(min(texture(tScene,uv).rgb,vec3(14.))*a,a);}`
const COUNT=[6,10,12]
const compose=LAMPS=>COMMON+`uniform sampler2D tScene,tAO,tSSR,rainGrain;uniform vec2 half_;uniform float useAO,useSSR,density,time;uniform vec4 lampPos[${LAMPS}];uniform vec3 lampCol[${LAMPS}];uniform vec3 moonDir;
 void main(){vec4 s=texture(tScene,vUv);vec3 c=viewAt(vUv),col=s.rgb;bool sky=texture(tDepth,vUv).r>.99999;
  if(useSSR>.5&&!sky){vec4 r=vec4(0.);float w=0.;for(int i=0;i<5;i++){vec2 d=i==0?vec2(0.):i==1?vec2(1.,0.):i==2?vec2(-1.,0.):i==3?vec2(0.,1.):vec2(0.,-1.);float k=i==0?2.:1.;r+=texture(tSSR,vUv+d*half_)*k;w+=k;}r/=w;col=r.rgb+col*(1.-r.a);}
  if(useAO>.5&&!sky){float a=0.,w=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 q=texture(tAO,vUv+vec2(x,y)*half_).rg;float k=exp(-abs(q.g+c.z)*3./(1.-c.z*.06));a+=q.r*k;w+=k;}a=w>.001?a/w:1.;a=mix(a,1.,smoothstep(.7,2.6,dot(col,vec3(.3,.5,.2))));col*=mix(vec3(1.),vec3(a)*vec3(1.,1.,1.02),.92);}
  // Air: damp haze that thickens towards the street and takes the colour of what lights it.
  vec3 eye=camWorld[3].xyz,ray=mat3(camWorld)*c;float len=sky?900.:length(ray);vec3 d=normalize(ray);len=min(len,900.);
  float hs=15.,base=density*exp(-(eye.y-5.)/hs),ky=d.y/hs;float od=abs(ky*len)<.001?base*len:base*(1.-exp(-ky*len))/ky;od=min(max(od,0.),6.)+len*density*.035;
  vec3 low=vec3(.066,.050,.060),high=vec3(.013,.020,.038),haze=mix(low,high,smoothstep(-.12,.35,d.y+eye.y*.004));haze+=vec3(.03,.04,.062)*pow(max(0.,dot(d,moonDir)),14.);
  float tr=exp(-od);vec3 glow=vec3(0.);
  for(int i=0;i<${LAMPS};i++){vec3 l=lampPos[i].xyz-eye;float b=dot(l,d),h=sqrt(max(dot(l,l)-b*b,.02)),A=(atan((len-b)/h)+atan(b/h))/h;float dl=length(l);glow+=lampCol[i]*A*exp(-dl*.012);}
  float puff=.72+.5*texture(rainGrain,(eye.xz+d.xz*18.)*.006+time*.0016).r;
  col=col*tr+haze*(1.-tr)*1.15+glow*density*1.05*puff*(sky?.8:1.);
  o=vec4(max(col,0.),1.);}`
const TAA=`precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D tNow,tPast,tDepth;uniform mat4 invVP,pastVP;uniform vec2 px,jitter;uniform float keep;
 vec3 enc(vec3 c){c=c/(1.+max(c.r,max(c.g,c.b)));return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}
 vec3 dec(vec3 y){vec3 c=vec3(y.x+y.y-y.z,y.x+y.z,y.x-y.y-y.z);return c/max(1.-max(c.r,max(c.g,c.b)),.004);}
 vec3 past(vec2 uv){vec2 S=1./px,p=uv*S,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2;vec2 a=(c-1.)*px,b=(c+w2/w)*px,d=(c+2.)*px;
  vec4 r=vec4(texture(tPast,vec2(b.x,a.y)).rgb,1.)*(w.x*w0.y)+vec4(texture(tPast,vec2(a.x,b.y)).rgb,1.)*(w0.x*w.y)+vec4(texture(tPast,b).rgb,1.)*(w.x*w.y)+vec4(texture(tPast,vec2(d.x,b.y)).rgb,1.)*(w3.x*w.y)+vec4(texture(tPast,vec2(b.x,d.y)).rgb,1.)*(w.x*w3.y);return max(r.rgb/r.a,0.);}
 void main(){vec3 c=enc(texture(tNow,vUv).rgb),m=c,q=c*c;float near=1.;vec2 at=vUv;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 u=vUv+vec2(x,y)*px;float z=texture(tDepth,u).r;if(z<near){near=z;at=u;}if(x!=0||y!=0){vec3 s=enc(texture(tNow,u).rgb);m+=s;q+=s*s;}}
  m/=9.;vec3 sd=sqrt(max(q/9.-m*m,0.));vec4 w=invVP*vec4(at*2.-1.,near*2.-1.,1.);w/=w.w;vec4 p=pastVP*w;vec2 uv=p.xy/p.w*.5+.5+(vUv-at);
  if(keep<.5||any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.)))){o=vec4(dec(c),1.);return;}
  vec3 h=enc(past(uv)),e=sd*1.3+.0025,r=h-m;vec3 k=abs(r/e);float g=max(k.x,max(k.y,k.z));if(g>1.)h=m+r/g;float speed=length((uv-vUv)/px);o=vec4(dec(mix(h,c,mix(.085,.2,clamp(speed*.05,0.,1.)))),1.);}`
const DOWN=`precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D t;uniform vec2 px;uniform float first;
 vec3 g(vec2 d){return min(texture(t,vUv+d*px).rgb,vec3(40.));}
 void main(){vec3 a=g(vec2(-1.,-1.)),b=g(vec2(1.,-1.)),c=g(vec2(-1.,1.)),d=g(vec2(1.,1.)),e=g(vec2(0.))*2.;if(first>.5){float A=1./(1.+max(a.r,max(a.g,a.b))),B=1./(1.+max(b.r,max(b.g,b.b))),C=1./(1.+max(c.r,max(c.g,c.b))),D=1./(1.+max(d.r,max(d.g,d.b)));vec3 s=(a*A+b*B+c*C+d*D)/(A+B+C+D);o=vec4(s*smoothstep(.35,1.7,max(s.r,max(s.g,s.b))),1.);}else o=vec4((a+b+c+d+e)/6.,1.);}`
const UP=`precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D t,same;uniform vec2 px;uniform float k;
 void main(){vec3 s=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)s+=texture(t,vUv+vec2(x,y)*px).rgb*float((2-abs(x))*(2-abs(y)));o=vec4(texture(same,vUv).rgb+s/16.*k,1.);}`
const FINAL=`precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D t,bloom;uniform vec2 px;uniform float time,exposure,fade,speed;
 vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
 void main(){vec2 q=vUv-.5;float r2=dot(q,q);vec3 c=texture(t,vUv).rgb;
  if(speed>.01){vec3 b=c;for(int i=1;i<6;i++)b+=texture(t,vUv-q*float(i)*.011*speed*smoothstep(.03,.3,r2)).rgb;c=b/6.;}
  vec3 n=texture(t,vUv+vec2(px.x,0.)).rgb+texture(t,vUv-vec2(px.x,0.)).rgb+texture(t,vUv+vec2(0.,px.y)).rgb+texture(t,vUv-vec2(0.,px.y)).rgb;vec3 lo=min(c,n*.25);c=max(c+(c-n*.25)*.35,lo*.6);
  c=c*.94+texture(bloom,vUv).rgb*.085;c*=exposure*(1.-r2*.85);c=aces(c);
  float y=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(y),c,1.09);c=mix(c,c*vec3(.93,1.,1.07),(1.-y)*.35);c=pow(c,vec3(1./2.2));
  float g=fract(sin(dot(gl_FragCoord.xy+fract(time)*61.,vec2(12.9898,78.233)))*43758.5453)-.5;c+=g*.022*(1.-y);o=vec4(c*fade,1.);}`
const halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r}
export class Post{
 constructor(renderer,camera,tex,level){
  this.r=renderer;this.camera=camera;this.level=level;this.frame=0;this.exposure=1.95;this.fade=1;this.speed=0;this.lamps=[];this.count=COUNT[level]
  this.quad=new T.Mesh(new T.PlaneGeometry(2,2));this.quad.frustumCulled=false;this.scene=new T.Scene();this.scene.add(this.quad);this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const shared=this.u={tDepth:{value:null},invProj:{value:new T.Matrix4()},proj:{value:new T.Matrix4()},camWorld:{value:new T.Matrix4()},px:{value:new T.Vector2()},frame:{value:0},rainGrain:{value:tex.grain}}
  const mat=(f,u={})=>new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:VERT,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false,blending:T.NoBlending}),v=x=>({value:x})
  this.ao=mat(AO,{...shared,radius:v(1.1),taps:v([6,10,14][level])});this.ssr=mat(SSR,{...shared,tScene:v(null),steps:v([12,18,26][level])})
  this.compose=mat(compose(this.count).replace(level?'@':'float a=0.,w=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 q=','float a=0.,w=0.;for(int i=0;i<5;i++){int x=i==1?1:i==2?-1:0,y=i==3?1:i==4?-1:0;vec2 q='),{...shared,tScene:v(null),tAO:v(null),tSSR:v(null),half_:v(new T.Vector2()),useAO:v(1),useSSR:v(level>0?1:0),density:v(.0062),time:v(0),lampPos:v(Array.from({length:this.count},()=>new T.Vector4())),lampCol:v(Array.from({length:this.count},()=>new T.Vector3())),moonDir:v(new T.Vector3(0,1,0))})
  this.taa=mat(level?TAA:TAA.replace('for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 u=vUv+vec2(x,y)*px;','for(int i=0;i<5;i++){int x=i==1?1:i==2?-1:0,y=i==3?1:i==4?-1:0;vec2 u=vUv+vec2(x,y)*px;').replace('m/=9.','m/=5.').replace('q/9.','q/5.').replace('sd*1.3','sd*1.55'),{tNow:v(null),tPast:v(null),tDepth:shared.tDepth,invVP:v(new T.Matrix4()),pastVP:v(new T.Matrix4()),px:v(new T.Vector2()),jitter:v(new T.Vector2()),keep:v(0)})
  this.down=mat(DOWN,{t:v(null),px:v(new T.Vector2()),first:v(0)});this.up=mat(UP,{t:v(null),same:v(null),px:v(new T.Vector2()),k:v(1)});this.final=mat(FINAL,{t:v(null),bloom:v(null),px:v(new T.Vector2()),time:v(0),exposure:v(1),fade:v(1),speed:v(0)})
  this.vp=new T.Matrix4()
 }
 size(w,h){
  if(w===this.w&&h===this.h)return;this.free();this.w=w;this.h=h
  const rt=(a,b,filter=T.LinearFilter,type=T.HalfFloatType)=>new T.WebGLRenderTarget(Math.max(1,a),Math.max(1,b),{type,minFilter:filter,magFilter:filter,depthBuffer:false})
  this.main=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType)});const a=this.level===2?1:.5,W=Math.ceil(w*a),H=Math.ceil(h*a)
  this.rtAO=rt(Math.ceil(w/2),Math.ceil(h/2),T.NearestFilter);this.rtSSR=rt(W,H);this.rtMix=rt(w,h);this.past=[rt(w,h),rt(w,h)];this.mips=[];let x=w,y=h;for(let i=0;i<6;i++){x=Math.ceil(x/2);y=Math.ceil(y/2);this.mips.push([rt(x,y),rt(x,y)])}
  this.u.tDepth.value=this.main.depthTexture;this.u.px.value.set(1/w,1/h);this.compose.uniforms.half_.value.set(2/w,2/h);this.taa.uniforms.px.value.set(1/w,1/h);this.final.uniforms.px.value.set(1/w,1/h);this.fresh=true
 }
 free(){for(const t of [this.main,this.rtAO,this.rtSSR,this.rtMix,...(this.past??[]),...(this.mips??[]).flat()])t?.dispose();this.main?.depthTexture?.dispose()}
 pass(m,target){this.quad.material=m;this.r.setRenderTarget(target);this.r.render(this.scene,this.cam)}
 cut(){this.fresh=true}
 render(scene,time){
  const {r,camera:c,w,h}=this,i=this.frame++;c.clearViewOffset();c.updateProjectionMatrix();c.updateMatrixWorld()
  const clean=new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse),jx=halton(i%16+1,2)-.5,jy=halton(i%16+1,3)-.5
  c.setViewOffset(w,h,jx,jy,w,h);c.updateProjectionMatrix();r.setRenderTarget(this.main);r.render(scene,c)
  const u=this.u;u.proj.value.copy(c.projectionMatrix);u.invProj.value.copy(c.projectionMatrixInverse);u.camWorld.value.copy(c.matrixWorld);u.frame.value=i
  this.pass(this.ao,this.rtAO)
  const q=this.compose.uniforms;if(q.useSSR.value){this.ssr.uniforms.tScene.value=this.main.texture;this.pass(this.ssr,this.rtSSR)}
  q.tScene.value=this.main.texture;q.tAO.value=this.rtAO.texture;q.tSSR.value=this.rtSSR.texture;q.time.value=time;for(let k=0;k<this.count;k++){const l=this.lamps[k];if(l){q.lampPos.value[k].set(l.x,l.y,l.z,1);q.lampCol.value[k].set(l.r,l.g,l.b)}else q.lampCol.value[k].set(0,0,0)}
  this.pass(this.compose,this.rtMix)
  const [now,old]=[this.past[i%2],this.past[(i+1)%2]],t=this.taa.uniforms;t.tNow.value=this.rtMix.texture;t.tPast.value=old.texture;t.invVP.value.copy(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)).invert();t.pastVP.value.copy(this.vp);t.keep.value=this.fresh?0:1;this.fresh=false;this.pass(this.taa,now);this.vp.copy(clean)
  let src=now.texture,sw=w,sh=h;this.mips.forEach(([m],k)=>{const d=this.down.uniforms;d.t.value=src;d.px.value.set(1/sw,1/sh);d.first.value=k?0:1;this.pass(this.down,m);src=m.texture;sw=m.width;sh=m.height})
  for(let k=this.mips.length-2;k>=0;k--){const d=this.up.uniforms,below=k===this.mips.length-2?this.mips[k+1][0]:this.mips[k+1][1];d.t.value=below.texture;d.same.value=this.mips[k][0].texture;d.px.value.set(1/below.width,1/below.height);d.k.value=.95;this.pass(this.up,this.mips[k][1])}
  const f=this.final.uniforms;f.t.value=now.texture;f.bloom.value=this.mips[0][1].texture;f.time.value=time;f.exposure.value=this.exposure;f.fade.value=this.fade;f.speed.value=this.speed;this.pass(this.final,null)
  c.clearViewOffset();c.updateProjectionMatrix()
 }
}
