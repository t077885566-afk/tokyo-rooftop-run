// Plans the modular facades of the buildings beside the route (grade A).
// The surveyed walls stay in the file as "shell": they are what the runner collides with, but are no longer drawn.
// What stands behind the openings is a plausible guess, not a survey. Same input, same result: all choices are seeded.
import fs from 'node:fs';import * as T from 'three'
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer'
import {World,boxGeometry,readBoxes,clearPlant,solidGeometry} from '../../src/world.js';import {meshes} from '../check/load.mjs';import {MODULES,FINISH,REACH} from '../../src/walls.js'
/** Grade A: right beside the route at any height, low houses also further down the streets. */
const GRADE=[[14,999],[24,45],[36,18]],LOW=9, // storeys that get modules on a tower; the rest stays painted
 file='public/assets/district.glb',json=f=>JSON.parse(fs.readFileSync(f)),course=json('src/course.json'),street=json('src/street.json')
await MeshoptDecoder.ready;await MeshoptEncoder.ready
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder}),doc=await io.read(file),nodes=doc.getRoot().listNodes(),near=nodes.find(n=>n.getName()==='near'),old=nodes.find(n=>n.getName()==='shell'),above=nodes.find(n=>n.getName()==='upper'),M=near.getWorldMatrix(),prim=near.getMesh().listPrimitives()[0]
let I=[...prim.getIndices().getArray()];if(old){I=I.concat([...old.getMesh().listPrimitives()[0].getIndices().getArray()]);old.getMesh().dispose();old.dispose()}
if(above){for(const a of above.getMesh().listPrimitives()[0].listAttributes())a.dispose();above.getMesh().listPrimitives()[0].getIndices().dispose();above.getMesh().dispose();above.dispose()}
// a fixed order, so that a second run starts from the same list
{const t=[];for(let i=0;i<I.length;i+=3)t.push(I.slice(i,i+3));t.sort((a,b)=>Math.min(...a)-Math.min(...b)||Math.max(...a)-Math.max(...b)||a[0]-b[0]);I=t.flat()}
const A=k=>prim.getAttribute(k),P=A('POSITION'),N=A('NORMAL'),U=A('TEXCOORD_0'),F=A('_INFO'),C=A('_TINT'),e=[],pos=i=>{P.getElement(i,e);return [M[0]*e[0]+M[12],M[5]*e[1]+M[13],M[10]*e[2]+M[14]]}
const V=I.map(i=>({p:pos(i),n:N.getElement(i,[]),uv:U.getElement(i,[]),i:F.getElement(i,[]),t:C.getElement(i,[])}))
const par=[],ids=new Map(),find=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i},who=V.map(v=>{const k=v.p.map(x=>Math.round(x*20)).join()+'/'+v.i[2]+'/'+v.t.slice(0,3).map(x=>x.toFixed(2)).join();let j=ids.get(k);if(j===undefined){j=par.length;par.push(j);ids.set(k,j)}return j})
for(let i=0;i<V.length;i+=3){const a=find(who[i]);par[find(who[i+1])]=a;par[find(who[i+2])]=a}
// points along the route, on roofs, walls and bars alike
const first=course.checkpoints[0].pos,pts=[[first[0],first[2]],...course.path.filter(s=>s.to).map(s=>s.to)],line=course.climbs.map(c=>[c.base[0],c.base[2]]);for(let i=1;i<pts.length;i++){const [a,b]=[pts[i-1],pts[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>45)continue;for(let t=0;t<=l;t+=1)line.push([a[0]+(b[0]-a[0])*t/l,a[1]+(b[1]-a[1])*t/l])}
const B=new Map();for(let t=0;t<V.length;t+=3){if(V[t].i[1]>254.5)continue;const r=find(who[t]);if(!B.has(r))B.set(r,{d:1e9,tris:[]});const b=B.get(r),q=[V[t].p,V[t+1].p,V[t+2].p];b.tris.push(t)
 for(let i=0;i<3;i++){const p=q[i],s=q[(i+1)%3],dx=s[0]-p[0],dz=s[2]-p[2],l=dx*dx+dz*dz;if(l<.01)continue;for(const [x,z] of line){const k=Math.max(0,Math.min(1,((x-p[0])*dx+(z-p[2])*dz)/l));b.d=Math.min(b.d,Math.hypot(p[0]+dx*k-x,p[2]+dz*k-z))}}}
// everything that can stand in front of a wall
const load=async n=>Object.values(await meshes(`public/assets/${n}.glb`)).flat(),bin=fs.readFileSync('public/assets/kit.bin'),kit=clearPlant(readBoxes(bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.length)),course),d=await meshes(file)
const things=new World([...await load('street'),...await load('course'),...json('src/roofs.json').map(solidGeometry),...kit.map(boxGeometry)]),houses=new World(d.near),land=new World(d.ground)
const hash=(...a)=>{let h=2166136261;for(const v of a){h=Math.imul(h^Math.round(v*100),16777619);h^=h>>>13}h=Math.imul(h^h>>>15,2246822519);return ((h^h>>>13)>>>0)/4294967296},pick=(r,o)=>{let s=0;for(const k in o)s+=o[k];r*=s;for(const k in o)if((r-=o[k])<0)return k;return Object.keys(o)[0]}
/** What a storey is made of, by the building type that the survey pipeline assigned. */
const UPPER={0:{blank:58,small:13,slide:8,closed:4,blank_unit:9},1:{punch:80,small:8,blank_unit:5},2:{strip:92,blank:4},3:{curtain:1},4:{loggia:88,small:6,tall:6},5:{slide:34,small:20,closed:12,tall:16,blank_unit:10,blank:6},6:{slide:36,closed:15,small:19,tall:17,blank_unit:8,blank:7},7:{strip:70,punch:30},8:{punch:86,small:7,blank_unit:4},9:{strip:92,blank:4},10:{factory:46,blank:50,blank_unit:6},15:{blank:1}}
const STREET={0:{blank:66,small:14,blank_unit:14,closed:6},7:{lobby:35,shutter:45,punch:20},11:{shop:34,shutter:58,lobby:8},12:{lobby:60,strip:30,shutter:10},13:{closed:26,small:26,shutter:20,blank_unit:12,slide:8,blank:8}}
const SKIN={0:{paint:4,concrete:2},1:{tile:3,concrete:2},2:{tile:3,concrete:1},3:{glass:1},4:{tile:4,paint:2},5:{tile:3,paint:3,brick:1},6:{siding:4,paint:4},7:{tile:2,concrete:2},8:{tile:4,brick:1},9:{tile:3,concrete:1},10:{sheet:1},15:{sheet:1}}
const code=m=>String.fromCharCode(97+MODULES.indexOf(m)),r3=v=>Math.round(v*1000)/1000,walls=[],steps=[],shell=new Set(),count={};const upper={p:[],n:[],u:[],i:[],t:[],x:[]};let buildings=0,odd=0
const o=new T.Vector3(),dir=new T.Vector3()
for(const b of [...B.values()].filter(b=>{const y=b.tris.flatMap(t=>[0,1,2].map(k=>V[t+k].p[1])),h=Math.max(...y)-Math.min(...y);return GRADE.some(([d,t])=>b.d<=d&&h<=t)})){
 const parts=new Map();for(const t of b.tris){const v=V[t],k=v.n.map(x=>x.toFixed(2)).join()+'/'+(v.n[0]*v.p[0]+v.n[2]*v.p[2]).toFixed(1)+'/'+v.i[0];(parts.get(k)??parts.set(k,[]).get(k)).push(t)}
 const mine=[]
 for(const list of parts.values()){ // walls in one plane are split where they do not touch
  const left=[...list];while(left.length){const g=[left.pop()];for(let grown=true;grown;){grown=false;for(let i=left.length-1;i>=0;i--){const touch=g.some(t=>{let n=0;for(let a=0;a<3;a++)for(let c=0;c<3;c++)if(Math.hypot(...V[t+a].p.map((x,k)=>x-V[left[i]+c].p[k]))<.03)n++;return n>1});if(touch){g.push(...left.splice(i,1));grown=true}}}mine.push(g)}}
 const skin=()=>{const f=b.tris.map(t=>Math.round(V[t].i[0])%16).filter(x=>x);return f[0]??0},family=skin(),v0=V[b.tris[0]],finish=FINISH[pick(hash(v0.i[2],v0.p[0],1),SKIN[family]??SKIN[0])];let doors=0,any=false
 mine.sort((p,q)=>Math.round(V[q[0]].i[0]/16)-Math.round(V[p[0]].i[0]/16))
 for(const g of mine){
  const vs=g.flatMap(t=>[V[t],V[t+1],V[t+2]]),v=vs[0],nl=Math.hypot(v.n[0],v.n[2]),n=[v.n[0]/nl,v.n[2]/nl],along=q=>q.p[0]*n[1]-q.p[2]*n[0],s=vs.map(along),a0=Math.min(...s),a1=Math.max(...s),ys=vs.map(q=>q.p[1]),lo=Math.min(...ys),hi=Math.max(...ys),L=a1-a0,area=g.reduce((s,t)=>{const [p,q,r]=[V[t].p,V[t+1].p,V[t+2].p];return s+new T.Vector3(...q).sub(new T.Vector3(...p)).cross(new T.Vector3(...r).sub(new T.Vector3(...p))).length()/2},0)
  if(L<.05||Math.abs(area-L*(hi-lo))>.04*L*(hi-lo)+.05){odd++;continue} // gables and slivers keep their painted wall
  const vv=vs.map(q=>q.uv[1]*128),vlo=Math.min(...vv),vhi=Math.max(...vv),h=(hi-lo)/(vhi-vlo),floor=lo-vlo*h,full=Math.max(1,Math.min(Math.round(v.i[1]),Math.round(vhi))),tower=hi-lo>45,storeys=tower?Math.min(full,LOW):full
  const uu=vs.map(q=>q.uv[0]*256);let bays=Math.max(1,Math.round(Math.max(...uu)-Math.min(...uu)));if(L/bays>4.2)bays=Math.round(L/3.2);if(L/bays<1.7)bays=Math.max(1,Math.floor(L/1.9))
  const bw=L/bays,off=v.p[0]*n[0]+v.p[2]*n[1],mid=(a0+a1)/2,at=[n[0]*off+n[1]*mid,n[1]*off-n[0]*mid],pack=Math.round(v.i[0]),layer=pack%16,foot=Math.floor(pack/16),seed=Math.round(v.i[2]),K=[seed,at[0],at[1]]
  const where=(u,y,z)=>o.set(at[0]+n[1]*u+n[0]*z,y,at[1]-n[0]*u+n[1]*z),split=floor+storeys*h,crown=!tower&&split<hi-.3,rows=[],pipeAt=hash(...K,3)<.5?0:bays-1
  dir.set(n[0],0,n[1]);let doorAt=-1,least=9
  const drop=u=>{const g=land.down(at[0]+n[1]*u+n[0]*.5,floor+2,at[1]-n[0]*u+n[1]*.5,8);return g?floor-g.point.y:9}
  if(foot===13&&doors<1&&L>2.2)for(let i=0;i<bays;i++){const q=drop((i+.5)*bw-L/2)+hash(...K,i,5)*.1;if(q<least&&q<1.25){least=q;doorAt=i}}
  for(let j=0;j<storeys;j++){let row='';const y0=floor+j*h
   for(let i=0;i<bays;i++){
    const u=(i+.5)*bw-L/2;let gap=2,hits=0
    for(const a of [-.42,0,.42])for(const c of [.12,.35,.6,.85]){where(u+a*bw,y0+c*h,.004);const f=Math.min(things.cast(o,dir,1.2)?.distance??9,houses.cast(where(u+a*bw,y0+c*h,.03),dir,1.2)?.distance??9);if(f<.9)hits++;gap=Math.min(gap,f)}
    const climb=course.climbs.some(k=>Math.abs((k.base[0]-at[0])*n[0]+(k.base[2]-at[1])*n[1])<1.2&&Math.abs((k.base[0]-at[0])*n[1]-(k.base[2]-at[1])*n[0]-u)<bw/2+1&&y0+h>k.base[1]-.3&&y0<k.base[1]+k.height+1.6)
    const table=j?UPPER[layer]??UPPER[0]:STREET[foot]??UPPER[foot]??STREET[0],q=hash(...K,i,j);let m=pick(q,table)
    if(layer===6||layer===5||!layer){const c=hash(...K,i,17);if(j&&hash(...K,i,j,8)<.55)m=pick(c,table)} // windows tend to stack
    if(j===0&&i===doorAt)m='door'
    if(!layer&&i===pipeAt&&bays>1&&storeys>1&&hash(...K,9)<.55)m='pipe'
    if(climb||hits>=9||gap<.14&&m!=='blank'&&hits>5)m='blank'
    else if(gap<REACH[m]+.06){if(j&&gap>.35&&hits>1)m='patio';else m=({slide:'patio',tall:'patio',shop:'shutter',door:'blank',closed:'blank',blank_unit:'blank'})[m]??m;if(gap<REACH[m]+.03)m=gap>.06?'punch':'blank'}
    if(bw<1.9&&!/small|curtain|strip|pipe/.test(m)&&m!=='door')m=m==='blank'?m:'blank'
    if(j===0&&/shop|lobby|door|shutter/.test(m)){const q=drop(u);if(q>(m==='door'?1.25:.62))m=m==='door'?'blank':'closed';else if(q>.07&&m!=='shutter')steps.push({u,at,n,w:m==='door'?1.5:bw-.3,floor,q})}
    if(j===0&&h<2.7&&/shop|door|lobby/.test(m))m='closed'
    if(m==='door')doors++
    row+=code(m);count[m]=(count[m]??0)+1
   }rows.push(row)}
  walls.push({at:at.map(r3),n:n.map(x=>Math.round(x*1e5)/1e5),l:r3(L),lo:r3(lo),hi:r3(tower?split:hi),floor:r3(floor),h:r3(h),crown:crown?1:0,seed,finish,tint:v.t.slice(0,3).map(r3),rows});for(const t of g)shell.add(t);any=true
  if(tower){const u0=Math.min(...uu),u1=Math.max(...uu),flip=vs.reduce((b,q)=>along(q)<along(b)?q:b).uv[0]*256>(u0+u1)/2,k=upper.p.length/3;for(const [u,y,vv] of [[-L/2,split,storeys],[L/2,split,storeys],[L/2,hi,vhi],[-L/2,hi,vhi]]){upper.p.push(at[0]+n[1]*u,y,at[1]-n[0]*u);upper.n.push(n[0],0,n[1]);upper.u.push(((u<0)!==flip?u0:u1)/256,vv/128);upper.i.push(...v.i.map(Math.round));upper.t.push(...v.t.map(x=>Math.round(x*255)))}upper.x.push(k,k+1,k+2,k,k+2,k+3)}
 }
 if(any)buildings++
}
// Front steps down to the pavement, clear of the route and of the street furniture.
const keep=[],solid=new World([...await load('street'),...street.solids.map(solidGeometry)]);for(const s of steps){const k=Math.max(1,Math.ceil(s.q/.19)-1),out=k*.3+(s.w>2?.1:.35);let ok=true;const list=[]
 for(let i=0;i<k;i++){const depth=out-i*.3,top=s.floor-s.q+(i+1)*s.q/(k+1);if(depth<=.05)break;const c=[s.at[0]+s.n[1]*s.u+s.n[0]*depth/2,s.at[1]-s.n[0]*s.u+s.n[1]*depth/2],h=s.q/(k+1)+(i?0:.35);list.push({x:r3(c[0]),y:r3(top-h),z:r3(c[1]),yaw:r3(Math.atan2(s.n[0],s.n[1])),l:r3(s.w),h:r3(h),d:r3(depth),r:150,g:148,b:142,kind:0});for(const [x,z] of line)if(Math.hypot(x-c[0],z-c[1])<s.w/2+.9)ok=false}
 for(const f of [-.45,0,.45]){o.set(s.at[0]+s.n[1]*(s.u+f*s.w),s.floor+.5,s.at[1]-s.n[0]*(s.u+f*s.w)).addScaledVector(new T.Vector3(s.n[0],0,s.n[1]),out*.7);const g=solid.down(o.x,o.y,o.z,3);if(g&&g.point.y>s.floor-s.q+.25)ok=false}
 if(ok)keep.push(...list)}
const index=a=>doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(a)).setBuffer(doc.getRoot().listBuffers()[0]),inn=[],off=[];for(let t=0;t<I.length;t+=3)(shell.has(t)?off:inn).push(I[t],I[t+1],I[t+2])
prim.getIndices().dispose();prim.setIndices(index(inn));const q=doc.createPrimitive().setIndices(index(off)).setAttribute('POSITION',P),node=doc.createNode('shell').setMesh(doc.createMesh('shell').addPrimitive(q)).setTranslation(near.getTranslation()).setRotation(near.getRotation()).setScale(near.getScale());doc.getRoot().listScenes()[0].addChild(node)
if(upper.x.length){const acc=(type,a,norm=false)=>doc.createAccessor().setType(type).setArray(a).setNormalized(norm).setBuffer(doc.getRoot().listBuffers()[0]),u=doc.createPrimitive().setIndices(index(upper.x)).setAttribute('POSITION',acc('VEC3',new Float32Array(upper.p))).setAttribute('NORMAL',acc('VEC3',new Float32Array(upper.n))).setAttribute('TEXCOORD_0',acc('VEC2',new Float32Array(upper.u))).setAttribute('_INFO',acc('VEC4',new Uint8Array(upper.i))).setAttribute('_TINT',acc('VEC4',new Uint8Array(upper.t),true));doc.getRoot().listScenes()[0].addChild(doc.createNode('upper').setMesh(doc.createMesh('upper').addPrimitive(u)))}
await io.write(file,doc);fs.writeFileSync('src/facades.json',JSON.stringify({walls,steps:keep}))
console.log('buildings',buildings,'walls',walls.length,'kept painted',odd,'shell tris',off.length/3,'of',I.length/3,'steps',keep.length,'json',Math.round(fs.statSync('src/facades.json').size/1024),'KB');console.log(count)
