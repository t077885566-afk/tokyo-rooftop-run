// Ground and trees, taken over from tokyo-night-racing (same author); the street is wet here. The control map written by tools/c1/ground.mjs holds
// distances to carriageway, footway and greenery, so edges are exact at any viewing range.
import * as T from 'three'
// Smooth noise from a small tiling texture: far cheaper than hashing, and its mipmaps fade it out.
const NOISE=`uniform sampler2D grain;float gh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float gn(vec2 p){return texture2D(grain,p/64.).r;}
`
let shared=null
function grain(){
 if(shared)return shared
 const n=256,d=new Uint8Array(n*n*4),v=Float32Array.from({length:64*64},(_,i)=>hash(i)),at=(x,y)=>v[(y&63)*64+(x&63)]
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const X=x/4,Y=y/4,i=X|0,j=Y|0,s=t=>t*t*(3-2*t),a=s(X-i),b=s(Y-j),o=(at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b;d.fill(o*255,(y*n+x)*4,(y*n+x)*4+3);d[(y*n+x)*4+3]=255}
 shared=new T.DataTexture(d,n,n);shared.wrapS=shared.wrapT=T.RepeatWrapping;shared.magFilter=T.LinearFilter;shared.minFilter=T.LinearMipmapLinearFilter;shared.generateMipmaps=true;shared.needsUpdate=true;return shared
}
export {grain}
const world=s=>{s.uniforms.grain={value:grain()};s.vertexShader='varying vec3 vWorld;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vWorld=(modelMatrix*vec4(transformed,1.)).xyz;')}
/** Shared by everything that lies on the street, so rain falls on all of it alike.
 * damp: how dark and slick the surface is; pool: standing water. They are set separately. */
export const RAIN=`uniform sampler2D roadMap,roadCol,roadNor,roadOrm,roadWear;uniform float dampness,poolLevel,wetDark;
 vec4 roadField(vec2 p){vec4 f=texture2D(roadMap,p/672.+.5);return vec4((f.rgb-.50196)*12.,f.a);}
 // x damp, y pool, z edge of the pool where the ground is soaked
 vec3 rain(vec2 p,float d){
  float low=texture2D(roadWear,p*.125).b*.55+texture2D(roadWear,p.yx*.037+.31).b*.45,big=texture2D(grain,p*.0043).r,mid=texture2D(grain,p*.021).r;
  float rut=exp(-pow((d-1.35)/.34,2.))+exp(-pow((d-2.95)/.38,2.)),edge=smoothstep(.95,.3,d)*smoothstep(-.35,.1,d);
  float level=low+.055*rut+.10*edge+(big-.5)*.30+(mid-.5)*.12-poolLevel,pool=smoothstep(.0,.035,level),soak=smoothstep(-.09,.0,level);
  float damp=clamp(dampness+(big-.5)*.9+(mid-.5)*.5-.16*rut,.12,.95);return vec3(max(damp,soak),pool,soak);}
 vec3 turn(vec3 n,vec3 tilt){return normalize(n+(viewMatrix*vec4(tilt.x,0.,-tilt.y,0.)).xyz);}
`
export const street={dampness:{value:.38},poolLevel:{value:.70},wetDark:{value:.56}}
export const roadUniforms=(s,tex)=>Object.assign(s.uniforms,{roadMap:{value:tex.road},roadCol:{value:tex.asphalt_col},roadNor:{value:tex.asphalt_nor},roadOrm:{value:tex.asphalt_orm},roadWear:{value:tex.asphalt_wear},scan:{value:tex.concrete_col},scanN:{value:tex.concrete_nor}},street)
const HEAD='uniform sampler2D scan,scanN;uniform float night;varying vec3 vWorld;\n'
/** Asphalt as seen from standing height: two overlapping tilings, polished wheel tracks, cracks, stains. */
const ASPHALT=`vec3 asphalt(vec2 p,float d,float tone,out vec3 nor,out float rough,float near){
  float k=smoothstep(.35,.65,texture2D(grain,p*.031).r);vec2 q=mat2(.8,.6,-.6,.8)*p*.74+.37;
  vec3 col=mix(texture2D(roadCol,p*.74).rgb,texture2D(roadCol,q).rgb,k),orm=mix(texture2D(roadOrm,p*.74).rgb,texture2D(roadOrm,q).rgb,k);nor=mix(texture2D(roadNor,p*.74).xyz,texture2D(roadNor,q).xyz,k)*2.-1.;
  vec3 even=vec3(.0837);float age=texture2D(grain,p*.0061+.7).r;col=mix(even,col,mix(.30,.62,smoothstep(.35,.65,age)))*mix(.80,1.22,age);nor.xy*=mix(.38,.72,age);
  vec3 wear=texture2D(roadWear,p*.125).rgb,wear2=texture2D(roadWear,p.yx*.043+.2).rgb;float rut=exp(-pow((d-1.35)/.34,2.))+exp(-pow((d-2.95)/.38,2.));
  col*=(.72+.62*wear.g)*(.78+.5*wear2.g)*tone;col=mix(col,col*1.22+.006,rut*.6);col=mix(col,vec3(.012),wear.r*.85*near);
  rough=mix(orm.g,.80,rut*.5);nor.xy*=mix(1.,.55,rut)*near;return col;}
`
export function groundMaterial(night,tex){
 const m=new T.MeshStandardMaterial({roughness:.95,metalness:0,side:T.DoubleSide})
 m.onBeforeCompile=s=>{world(s);s.uniforms.night=night;roadUniforms(s,tex)
  s.fragmentShader=HEAD+NOISE+RAIN+ASPHALT+'float lampLight,pool,wet,road,walk,green;vec3 tilt;float groundRough;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec2 p=vWorld.xz;vec4 f=roadField(p);vec3 dist=f.xyz;lampLight=(1.-f.a)*1.2;
   float px=max(length(dFdx(p)),length(dFdy(p))),fine=1.-smoothstep(.02,.16,px),mid=1.-smoothstep(.3,2.5,px),aa=max(px*.6,.015);
   road=smoothstep(-aa,aa,dist.r);walk=smoothstep(-aa,aa,dist.g)*(1.-road);float n2=gn(p*2.3);green=smoothstep(-aa-.15,aa+.15,dist.b+(n2-.5)*.5)*(1.-road)*(1.-walk);
   vec3 r=rain(p,mix(9.,dist.r,road));
   vec3 nr;float rr;vec3 tar=asphalt(p,max(dist.r,0.),1.,nr,rr,fine);
   // Private lots: poured concrete, tired asphalt and gravel in large patches.
   float s1=texture2D(scan,p*.42).g,s2=texture2D(scan,p*.09+.3).g,kind=smoothstep(.44,.56,gn(p*.045));vec3 lot=mix(vec3(.215,.208,.196)*clamp((s1+s2)*1.05,.45,1.5),tar*1.25,kind);
   vec2 slab=abs(fract(p/3.)-.5);lot*=1.-.35*(1.-kind)*fine*smoothstep(.487,.495,max(slab.x,slab.y));vec3 cn=texture2D(scanN,p*.9).xyz*2.-1.;tilt=mix(cn*.55*fine,nr*.9,kind);groundRough=mix(.9,rr,kind);
   vec3 grass=mix(vec3(.05,.078,.026),vec3(.1,.115,.045),gn(p*.35))*(.7+.6*mix(.5,gn(p*5.),mid));grass=mix(grass,vec3(.13,.1,.066),smoothstep(.62,.82,gn(p*.13+7.))*.8);
   // Footway: interlocking 20 x 10 cm blocks, laid herringbone, a few replaced.
   vec2 h=p*5.;float row=floor(h.y*2.);vec2 blk=vec2(h.x+row*.5,h.y*2.),bf=fract(blk),bi=floor(blk),jd=min(bf,1.-bf)*vec2(.2,.1);float joint=smoothstep(.0055,.0025,min(jd.x,jd.y))*fine,id=gh(bi);vec3 pave=mix(vec3(.225,.205,.188),vec3(.29,.27,.245),id)*(.72+.5*s1+.2*s2);pave=mix(pave,vec3(.165,.12,.105)*(.8+.4*id),step(.86,gh(bi+7.)));pave*=1.-.62*joint;
   vec3 pn=vec3((step(bf.x,.5)*2.-1.)*-smoothstep(.02,.004,jd.x),(step(bf.y,.5)*2.-1.)*smoothstep(.02,.004,jd.y),0.)*.5+cn*.35+vec3((gh(bi+3.)-.5)*.07,(gh(bi+11.)-.5)*.07,0.);
   vec3 col=mix(lot,grass,green);col=mix(col,pave,walk);tilt=mix(tilt,pn*fine,walk);groundRough=mix(groundRough,.82,walk);col=mix(col,tar,road);tilt=mix(tilt,nr*.95,road);groundRough=mix(groundRough,rr,road);tilt*=1.-green;
   pool=r.y*(1.-green)*mix(1.,.55,walk);float damp=r.x*(1.-green*.8);
   col*=mix(1.,wetDark,damp);col=mix(col,col*vec3(.78,.82,.86),pool);groundRough=mix(groundRough,groundRough*.66,damp);groundRough=mix(groundRough,.42,r.z*(1.-pool)*(1.-green));groundRough=mix(groundRough,.045,pool);wet=max(pool*.97,damp*.17*(1.-green)+r.z*.12*(1.-green));diffuseColor.rgb=col;`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=groundRough;')
   .replace('#include <normal_fragment_maps>','normal=turn(normal,tilt*(1.-pool));')
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.44)*lampLight*night*.35;').replace('#include <opaque_fragment>','#include <opaque_fragment>\n gl_FragColor.a=1.-wet;')
 }
 m.customProgramCacheKey=()=>'roof-ground2';return m
}
/** Paint, patches, gutters, kerbs and iron: same rain as the ground they lie on. */
export function roadPart(name,night,tex){
 const flat=/Paint|Mark|Patch|Seal/.test(name),m=new T.MeshStandardMaterial({roughness:.8,metalness:0,side:T.DoubleSide,polygonOffset:flat,polygonOffsetFactor:-2,polygonOffsetUnits:-4});m.defines={...m.defines,USE_UV:''}
 const body={
  RoadPaint:'float h=texture2D(roadOrm,p*.5).b,w=texture2D(roadWear,p*.21).g*.55+texture2D(grain,p*.09).r*.45;if(h*.55+w<.50+.10*gn(p*9.))discard;c=vec3(.62,.61,.57)*(.66+.42*w)*(.82+.25*texture2D(scan,p*.7).g);t=(texture2D(roadNor,p*.5).xyz*2.-1.)*.35*near;ro=.62;',
  RoadMark:'if(texture2D(marks,vUv).r<.5)discard;float h=texture2D(roadOrm,p*.5).b,w=texture2D(roadWear,p*.21).g*.55+texture2D(grain,p*.09).r*.45;if(h*.55+w<.39+.10*gn(p*9.))discard;c=vec3(.6,.59,.55)*(.66+.42*w);t=(texture2D(roadNor,p*.5).xyz*2.-1.)*.35*near;ro=.62;',
  Patch:'c=asphalt(p+3.1,9.,.62,t,ro,near);',PatchOld:'c=asphalt(p+5.7,9.,1.45,t,ro,near);',Seal:'c=vec3(.022)*(.8+.5*gn(p*6.));ro=.5;t=vec3(0.);',
  Gutter:'float j=abs(fract(vUv.x/.6)-.5)*.6;c=vec3(.235,.23,.215)*(.35+.75*texture2D(scan,vUv*.8).g+.35*texture2D(scan,p*.11).g)*(.82+.3*gh(vec2(floor(vUv.x/.6),3.)));c*=1.-.7*smoothstep(.294,.298,j)*near;c*=mix(1.,.62,smoothstep(.55,.75,gn(p*.8))*.8);t=(texture2D(scanN,vUv*.8).xyz*2.-1.)*.6*near;ro=.8;',
  Kerb:'float j=abs(fract(vUv.x/.6)-.5)*.6;c=vec3(.33,.325,.305)*(.4+.75*texture2D(scan,vUv*.9).g+.3*texture2D(scan,p*.13).g)*(.84+.28*gh(vec2(floor(vUv.x/.6),5.)));c*=1.-.72*smoothstep(.294,.298,j)*near;c*=mix(1.,.5,smoothstep(.62,.8,gn(p*1.7)));t=(texture2D(scanN,vUv*.9).xyz*2.-1.)*.6*near;ro=.78;',
  Base:'float s2=texture2D(scan,vUv*.07+.4).g;c=vec3(.40,.393,.375)*(.4+.7*texture2D(scan,vUv*.45).g+.4*s2);c*=mix(.62,1.,smoothstep(.0,.22,vUv.y+.05*gn(vUv*vec2(3.,1.))));c*=1.-.25*smoothstep(.5,.75,texture2D(grain,vec2(vUv.x*.03,vUv.y*.004)).r);t=vec3(0.);ro=.88;',
  Apron:'float j=abs(fract(vUv.x/1.8)-.5)*1.8;c=vec3(.25,.245,.232)*(.4+.75*texture2D(scan,p*.5).g+.35*texture2D(scan,p*.1).g);c*=1.-.5*smoothstep(.894,.898,j)*near;t=(texture2D(scanN,p*.9).xyz*2.-1.)*.5*near;ro=.86;',
  Iron:'c=mix(vec3(.10,.098,.094),vec3(.13,.075,.045),smoothstep(.5,.75,gn(p*4.))*.7);t=vec3(0.);ro=.52;me=.72;',IronB:'c=mix(vec3(.42,.27,.03),vec3(.1,.07,.05),smoothstep(.45,.7,gn(p*5.)));t=vec3(0.);ro=.6;me=.3;',
  Tactile:'c=vec3(.52,.36,.045)*(.62+.6*texture2D(scan,p*.8).g);t=vec3(0.);ro=.7;'}[name]
 m.onBeforeCompile=s=>{world(s);s.uniforms.night=night;roadUniforms(s,tex);s.uniforms.marks={value:tex.marks}
  s.fragmentShader='uniform sampler2D marks;\n'+HEAD+NOISE+RAIN+ASPHALT+'float pool,wet,ro,me=0.;vec3 t;\n'+s.fragmentShader.replace('#include <map_fragment>',`vec2 p=vWorld.xz;float px=max(length(dFdx(p)),length(dFdy(p))),near=1.-smoothstep(.02,.16,px);vec3 c;{${body}}
   float d=roadField(p).r;vec3 r=rain(p,max(d,0.));pool=r.y*${/Kerb|Tactile|Base|Apron/.test(name)?'0.':name==='Gutter'?'.8':'1.'};c*=mix(1.,min(1.,wetDark*1.1),r.x);ro=mix(ro*mix(1.,.68,r.x),.05,pool);me*=1.-pool;wet=max(pool*.97,r.x*.17);diffuseColor.rgb=c;`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=ro;').replace('#include <metalnessmap_fragment>','float metalnessFactor=me;')
   .replace('#include <normal_fragment_maps>','normal=turn(normal,t*(1.-pool));').replace('#include <opaque_fragment>','#include <opaque_fragment>\n gl_FragColor.a=1.-wet;')}
 m.customProgramCacheKey=()=>'road-'+name;return m
}
export function paintMaterial(night){
 const m=new T.MeshStandardMaterial({color:0xd8d6cc,roughness:.75,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,side:T.DoubleSide})
 m.onBeforeCompile=s=>{world(s);s.uniforms.night=night;s.fragmentShader='uniform float night;varying vec3 vWorld;\n'+NOISE+s.fragmentShader.replace('#include <map_fragment>','float worn=gn(vWorld.xz*3.1)*.6+gn(vWorld.xz*17.)*.4;diffuseColor.rgb*=mix(.42,1.,smoothstep(.22,.5,worn));').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.82,.58)*night*.1;')}
 m.customProgramCacheKey=()=>'c1-paint';return m
}
const hash=n=>{const v=Math.sin(n*91.7+3.1)*43758.5;return v-Math.floor(v)}
/** Unit tree, one metre tall: tapered trunk plus leaf cards on a rounded crown. */
export const FAR_CARDS=9
export function treeGeometry(cards=26){
 const p=[],n=[],u=[],ix=[],kind=[]
 for(const [a,b,w0,w1] of [[0,.42,.028,.018]])for(let i=0;i<5;i++){const o=p.length/3;for(const [t,h,w] of [[i,a,w0],[i+1,a,w0],[i+1,b,w1],[i,b,w1]]){const q=t/5*Math.PI*2;p.push(Math.cos(q)*w,h,Math.sin(q)*w);n.push(Math.cos(q),0,Math.sin(q));u.push(0,0);kind.push(0)}ix.push(o,o+2,o+1,o,o+3,o+2)}
 for(let i=0;i<cards;i++){
  const big=i<FAR_CARDS,m0=big?FAR_CARDS:cards-FAR_CARDS,j0=big?i:i-FAR_CARDS,y=1-2*(j0+.5)/m0,r=Math.sqrt(1-y*y),a=i*2.39996,k=big?.62:.72+.28*hash(i),c=[Math.cos(a)*r*.33*k,.66+y*.27*k,Math.sin(a)*r*.33*k],s=big?.23:.14+.06*hash(i+40)
  const t=hash(i+7)*Math.PI*2,e=(hash(i+17)-.5)*1.7,f=[Math.cos(t)*Math.cos(e),Math.sin(e),Math.sin(t)*Math.cos(e)],g=[-Math.sin(t),0,Math.cos(t)],h=[f[1]*g[2]-f[2]*g[1],f[2]*g[0]-f[0]*g[2],f[0]*g[1]-f[1]*g[0]],o=p.length/3
  for(const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const v=[0,1,2].map(j=>c[j]+(g[j]*x+h[j]*z)*s),m=[v[0],(v[1]-.6)*1.1,v[2]],l=Math.hypot(...m)||1;p.push(...v);n.push(m[0]/l,m[1]/l,m[2]/l);u.push((x+1)/2,(z+1)/2);kind.push(1)}ix.push(o,o+1,o+2,o,o+2,o+3)
 }
 const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(p,3));q.setAttribute('normal',new T.Float32BufferAttribute(n,3));q.setAttribute('uv',new T.Float32BufferAttribute(u,2));q.setAttribute('leafy',new T.Float32BufferAttribute(kind,1));q.setIndex(ix);q.userData.far=30+FAR_CARDS*6;return q
}
export const releaseGrain=()=>{shared?.dispose();shared=null}
export function treeMaterial(night){
 const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');let seed=5;const r=()=>hash(seed++)
 for(let i=0;i<330;i++){const a=r()*Math.PI*2,d=Math.sqrt(r())*104,g=120+r()*135;x.save();x.translate(128+Math.cos(a)*d,128+Math.sin(a)*d);x.rotate(r()*6.3);x.fillStyle=`rgb(${g},${g},${g})`;x.beginPath();x.ellipse(0,0,8+r()*7,3.5+r()*3,0,0,7);x.fill();x.restore()}
 const map=new T.CanvasTexture(c);map.anisotropy=4
 const m=new T.MeshStandardMaterial({map,roughness:.9,side:T.DoubleSide,alphaTest:.4})
 m.onBeforeCompile=s=>{s.uniforms.night=night
  s.vertexShader='attribute vec4 place,shade;attribute vec3 extent;attribute float leafy;varying vec3 vShade;varying float vLeaf,vUp;\n'+s.vertexShader
   .replace('#include <beginnormal_vertex>','float ya=place.w;mat3 turn=mat3(cos(ya),0.,-sin(ya),0.,1.,0.,sin(ya),0.,cos(ya));vec3 objectNormal=turn*normal;')
   .replace('#include <begin_vertex>','vec3 size=extent;float form=floor(shade.a*255.+.5);vec3 q=position;if(form==1.){q.xz*=.72;q.y=mix(q.y,q.y*1.04,leafy);}if(form==2.)q.y=(q.y-.36)*1.35;vShade=shade.rgb;vLeaf=leafy;vUp=position.y;vec3 transformed=turn*(q*size)+place.xyz;')
  s.fragmentShader='uniform float night;varying vec3 vShade;varying float vLeaf,vUp;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec4 leaf=texture2D(map,vMapUv);float level=max(0.,log2(max(length(dFdx(vMapUv)),length(dFdy(vMapUv)))*256.));
   if(vLeaf>.5){diffuseColor.rgb=pow(vShade,vec3(2.2))*(.4+.7*leaf.r/max(leaf.a,.2))*mix(1.,.55,night)*mix(.5,1.15,smoothstep(.36,.95,vUp));diffuseColor.a=leaf.a*(1.+level*.3);}
   else diffuseColor.rgb=vec3(.085,.066,.05);`)
   .replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection=1.;'))
 }
 m.customProgramCacheKey=()=>'c1-tree';const free=m.dispose.bind(m);m.dispose=()=>{map.dispose();free()};return m
}
