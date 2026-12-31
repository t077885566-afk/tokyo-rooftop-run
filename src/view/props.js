// Street and roof equipment: a light version per ground cell, the detailed one around the camera. One material for all.
import * as T from 'three'
import PARTS from '../parts.json'
import {group,sphere} from './lod.js'
const LIST=Object.entries(PARTS).filter(([n])=>n!=='_').map(([,v])=>v),N=LIST.length
const PLACE='float ca=cos(place.w),sa=sin(place.w);mat3 spin=mat3(ca,0.,-sa,0.,1.,0.,sa,0.,ca);\n'
const vertex=(hide,shadow)=>s=>{s.vertexShader=(hide?'uniform vec4 focus;\n':'')+'attribute vec4 place;\n'+(shadow?'':`attribute float _part,seed;uniform vec4 partA[${N}],partB[${N}];varying vec3 vAt,vOwn;flat varying vec4 vA,vB;flat varying float vSeed;\n`)+s.vertexShader
  .replace('#include <beginnormal_vertex>',PLACE+'vec3 objectNormal=spin*normal;')
  .replace('#include <begin_vertex>',(shadow?PLACE:'')+'vec3 transformed=spin*position+place.xyz;'+(hide?'if(distance(place.xyz,focus.xyz)<focus.w)transformed=vec3(0.,-900.,0.);':'')+(shadow?'':'vAt=transformed;vOwn=position;int pi=int(_part+.5);vA=partA[pi];vB=partB[pi];vSeed=seed;'))}
const SURFACE=`
 vec3 face=normalize(cross(dFdx(vAt),dFdy(vAt)));vec3 an=abs(face);vec2 q=an.y>.6?vAt.xz:an.x>an.z?vAt.zy:vAt.xy;float kind=floor(vB.y+.5),rough=vA.w,metal=vB.x,mask=.12;vec3 col=vA.rgb,shine=vec3(0.);
 float w1=dot(texture2D(scan,q*.31).rgb,vec3(.33)),w2=texture2D(rainGrain,q*vec2(.09,.011)+vSeed).r,w3=texture2D(rainGrain,q*.31+vSeed).r,near=1.-smoothstep(.01,.05,length(fwidth(vAt)));
 if(kind==8.){float t=fract(vSeed*7.13);col=t<.24?vec3(.40,.39,.35):t<.42?vec3(.16,.19,.2):t<.56?vec3(.06,.13,.1):t<.7?vec3(.22,.05,.035):t<.84?vec3(.045,.09,.19):vec3(.46,.42,.3);}
 if(kind==0.||kind==8.){col*=(.62+.85*w1)*(1.-.24*smoothstep(.5,.8,w2));mask=.16;}
 else if(kind==1.){float sp=floor(w3*7.)/7.;col*=.72+.5*sp*near+.24*(1.-near);float rust=smoothstep(.66,.84,w2+w1*.12);col=mix(col,vec3(.13,.055,.022),rust*.6);metal*=1.-rust*.8;rough+=rust*.35;mask=.25;}
 else if(kind==2.){float t=fract(vSeed*3.7+floor(vOwn.x*1.4+9.)*.37);col=mix(col,mix(vec3(.42,.4,.35),vec3(.09,.12,.16),step(.55,t)),step(.35,t)*.75);col*=(.8+.3*texture2D(rainGrain,q*1.7).r)*(.86+.14*sin(vOwn.x*31.+vOwn.y*3.));mask=0.;}
 else if(kind==3.){float t=fract(sin(dot(floor(vOwn*9.),vec3(12.9,78.2,37.7)))*43758.5);col=mix(col*.55,vec3(.075,.13,.03),t);mask=.1;}
 else if(kind==4.){shine=vA.rgb*(vA.b<.1?5.:3.4)*night;col=vec3(0.);}
 else if(kind==5.){mask=.5;}
 else if(kind==6.){float a=(q.x+q.y)*5.,w=fwidth(a),k=smoothstep(.5-w,.5+w,abs(fract(a)-.5)*2.);col=mix(vec3(.78,.42,.012),vec3(.018),k)*(.7+.6*w1);}
 else if(kind==7.){col*=.45+1.35*w1;col*=1.-.3*smoothstep(.45,.75,w2);mask=.2;}
 else if(kind==9.){mask=.5;}
 else if(kind==10.){vec2 g=abs(fract(vOwn.xz/vec2(.166,.158))-.5);col+=vec3(.16)*smoothstep(.47,.49,max(g.x,g.y))*near;mask=.5;}
 else if(kind==11.){float a=(vOwn.x+vOwn.y)*3.2,w=fwidth(a),k=smoothstep(.5-w,.5+w,abs(fract(a)-.5)*2.);col=mix(vec3(.68,.66,.62),vec3(.5,.02,.015),k)*(.7+.6*w1);shine=col*.12*night;}
 diffuseColor.rgb=col;
`
export class Props{
 constructor(list,raw,tex,night,level,wires){
  this.radius=[12,18,26][level];this.focus=new T.Vector4(0,-999,0,0);this.at=new T.Vector3(1e6,0,0);this.group=new T.Group();this.group.name='props'
  this.list=list.map(p=>({type:p.type,x:p.pos[0],y:p.base,z:p.pos[2],yaw:p.yaw,seed:Math.abs(p.pos[0]*.731+p.pos[2]*.377)%1}))
  const parts=new Map();raw.updateMatrixWorld(true);raw.traverse(o=>{if(o.isMesh)parts.set(o.name,o.geometry)})
  const c=new T.Color(),A=LIST.map(([h,r])=>{c.set('#'+h);return new T.Vector4(c.r,c.g,c.b,r)}),B=LIST.map(([, ,m,k])=>new T.Vector4(m,k,0,0))
  const surface=hide=>{const m=new T.MeshStandardMaterial({roughness:1,metalness:0,side:T.DoubleSide}),place=vertex(hide,false);m.onBeforeCompile=s=>{Object.assign(s.uniforms,{partA:{value:A},partB:{value:B},scan:{value:tex.concrete_col},rainGrain:{value:tex.grain},night,focus:{value:this.focus}});place(s)
   s.fragmentShader='uniform sampler2D scan,rainGrain;uniform float night;varying vec3 vAt,vOwn;flat varying vec4 vA,vB;flat varying float vSeed;\n'+s.fragmentShader.replace('#include <map_fragment>',SURFACE).replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(rough,.03,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=clamp(metal,0.,1.);').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=shine;').replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.a=1.-mask;')};m.customProgramCacheKey=()=>'props'+hide;return m}
  const light=surface(true),fine=surface(false),depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});depth.onBeforeCompile=vertex(false,true);depth.customProgramCacheKey=()=>'props-depth'
  for(const cell of group(this.list,60)){
   let nv=0,ni=0;for(const p of cell){const g=parts.get(p.type+'_1');nv+=g.attributes.position.count;ni+=g.index.count}
   const P=new Float32Array(nv*3),Q=new Int8Array(nv*3),K=new Uint8Array(nv),L=new Float32Array(nv*4),S=new Float32Array(nv),I=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let v=0,k=0
   for(const p of cell){const g=parts.get(p.type+'_1'),a=g.attributes,n=a.position.count;for(let i=0;i<n;i++){P.set([a.position.getX(i),a.position.getY(i),a.position.getZ(i)],(v+i)*3);Q.set([a.normal.getX(i)*127,a.normal.getY(i)*127,a.normal.getZ(i)*127],(v+i)*3);K[v+i]=Math.round(a._part.getX(i));L.set([p.x,p.y,p.z,p.yaw],(v+i)*4);S[v+i]=p.seed}for(let i=0;i<g.index.count;i++)I[k++]=g.index.getX(i)+v;v+=n}
   const g=new T.BufferGeometry();for(const [n,a,s,norm] of [['position',P,3],['normal',Q,3,true],['_part',K,1],['place',L,4],['seed',S,1]])g.setAttribute(n,new T.BufferAttribute(a,s,!!norm));g.setIndex(new T.BufferAttribute(I,1));g.boundingSphere=sphere(cell,5)
   const m=new T.Mesh(g,light);m.castShadow=m.receiveShadow=true;m.customDepthMaterial=depth;this.group.add(m)}
  this.near=[...new Set(this.list.map(p=>p.type))].map(t=>{const mine=this.list.filter(p=>p.type===t),g=parts.get(t+'_0'),q=new T.InstancedBufferGeometry(),place=new Float32Array(mine.length*4),seed=new Float32Array(mine.length);q.setIndex(g.index);for(const n of ['position','normal','_part'])q.setAttribute(n,g.attributes[n]);q.setAttribute('place',new T.InstancedBufferAttribute(place,4).setUsage(T.DynamicDrawUsage));q.setAttribute('seed',new T.InstancedBufferAttribute(seed,1).setUsage(T.DynamicDrawUsage));q.instanceCount=0;q.boundingSphere=new T.Sphere()
   const o=new T.Mesh(q,fine);o.receiveShadow=true;o.visible=false;this.group.add(o);return {mine,q,o,place,seed}})
  if(wires.length)this.group.add(this.lines(wires))
 }
 lines(wires){const P=[],I=[];for(const [a,b] of wires)for(const [dy,side] of [[0,-.5],[0,0],[0,.5],[-.7,.3]]){const A=new T.Vector3(...a),B=new T.Vector3(...b),t=B.clone().sub(A).setY(0).normalize(),s=new T.Vector3(t.z,0,-t.x),sag=A.distanceTo(B)*.02,r=.011
   for(let i=0;i<=10;i++){const c=A.clone().lerp(B,i/10).addScaledVector(s,side);c.y+=dy-Math.sin(i/10*Math.PI)*sag;const o=P.length/3;for(const [u,v] of [[0,r],[r,-r],[-r,-r]])P.push(c.x+s.x*u,c.y+v,c.z+s.z*u);if(i<10)for(let k=0;k<3;k++){const n=(k+1)%3;I.push(o+k,o+n,o+3+n,o+k,o+3+n,o+3+k)}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return new T.Mesh(g,new T.MeshStandardMaterial({color:0x0c0d0e,roughness:.6,side:T.DoubleSide}))}
 update(p){if(this.at.distanceTo(p)<2.5)return;this.at.copy(p);this.focus.set(p.x,p.y,p.z,this.radius)
  for(const s of this.near){let n=0;const v=[];for(const c of s.mine)if(Math.hypot(Math.fround(c.x)-p.x,Math.fround(c.y)-p.y,Math.fround(c.z)-p.z)<this.radius){s.place.set([c.x,c.y,c.z,c.yaw],n*4);s.seed[n++]=c.seed;v.push(c)}s.q.instanceCount=n;s.o.visible=n>0;if(n){s.q.attributes.place.needsUpdate=s.q.attributes.seed.needsUpdate=true;s.q.boundingSphere.copy(sphere(v,5))}}}
}
