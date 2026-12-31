// Closes the ground. The survey has no surface where the river runs, and stops at the edge of the crop. Run after road.mjs.
// "fill": a paved green way over the covered river, generated here, not a survey. "skirt": plain land out to the skyline.
// Rewrites both nodes in district.glb, their surface kinds in ground.webp, and src/green.json (trees along the way).
import fs from 'node:fs';import sharp from 'sharp';import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';import {meshes} from '../check/load.mjs';import {World} from '../../src/world.js'
const file='public/assets/district.glb';await MeshoptDecoder.ready;await MeshoptEncoder.ready
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder}),doc=await io.read(file)
for(const n of doc.getRoot().listNodes())if(/^(fill|skirt)$/.test(n.getName())){const p=n.getMesh().listPrimitives()[0];for(const a of [...p.listAttributes(),p.getIndices()])a.dispose();n.getMesh().dispose();n.dispose()}
await io.write(file,doc)
const m=await meshes(file),land=new World(m.ground),city=new World(m.near),at=(x,z)=>land.down(x,120,z,200)?.point.y,S=2.5,R=300,n=Math.ceil(2*(R+10)/S)+1,o=-(n-1)/2*S,X=i=>o+i*S,H=new Float64Array(n*n),K=new Uint8Array(n*n) // 0 survey, 1 bank, 2 open
for(let j=0;j<n;j++)for(let i=0;i<n;i++){const y=at(X(i),X(j));if(y===undefined)K[j*n+i]=2;else H[j*n+i]=y}
const near=(x,z)=>{for(let r=.25;r<=S*1.5;r+=.25)for(let a=0;a<16;a++){const y=at(x+Math.cos(a*.3927)*r,z+Math.sin(a*.3927)*r);if(y!==undefined)return y}}
const open=[];for(let k=0;k<n*n;k++)if(K[k]===2){const y=near(X(k%n),X(k/n|0));if(y!==undefined){K[k]=1;H[k]=y}else{open.push(k);H[k]=6}}
for(let t=0;t<900;t++)for(const k of open){let s=0,c=0;const i=k%n,j=k/n|0;for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]])if(i+u>=0&&j+v>=0&&i+u<n&&j+v<n){s+=H[k+u+v*n];c++}H[k]+=1.7*(s/c-H[k])}
const P=[],I=[],id=new Map(),need=k=>{if(!id.has(k)){id.set(k,P.length/3);P.push(X(k%n),H[k]-(K[k]?0:.05),X(k/n|0))}return id.get(k)}
for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const q=[j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i];if(Math.hypot(X(i),X(j))>R+6)continue
 // a cell is needed when any point of it, or of its surroundings, lacks ground
 let gap=q.some(k=>K[k]);for(let a=-1;a<=5&&!gap;a++)for(let b=-1;b<=5&&!gap;b++)gap=at(X(i)+a*S/4,X(j)+b*S/4)===undefined;if(!gap)continue
 const v=q.map(need);I.push(v[0],v[2],v[1],v[0],v[3],v[2])}
// Seams between the survey tiles leave hairline cracks: a narrow strip just below closes each of them.
{let seams=0;for(const g of m.ground){const p=g.attributes.position,ix=g.index,key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*500)).join(),E=new Map();for(let t=0;t<ix.count;t+=3)for(let e=0;e<3;e++){const a=ix.getX(t+e),b=ix.getX(t+(e+1)%3),A=key(a),B=key(b);if(A===B)continue;const k=A<B?A+'|'+B:B+'|'+A;E.set(k,E.has(k)?null:[a,b])}
 for(const e of E.values()){if(!e)continue;const [a,b]=e.map(i=>[p.getX(i),p.getY(i),p.getZ(i)]),l=Math.hypot(b[0]-a[0],b[2]-a[2]);if(l<.01||Math.hypot(a[0],a[2])>R+20)continue;const nx=(b[2]-a[2])/l*.2,nz=-(b[0]-a[0])/l*.2,mx=(a[0]+b[0])/2,mz=(a[2]+b[2])/2;if(at(mx+nx,mz+nz)===undefined||at(mx-nx,mz-nz)===undefined)continue
  const c=P.length/3;for(const [q,s] of [[a,1],[b,1],[b,-1],[a,-1]])P.push(q[0]+nx*s,Math.min(q[1],at(q[0]+nx*s,q[2]+nz*s)??q[1])-.012,q[2]+nz*s);I.push(c,c+1,c+2,c,c+2,c+3);seams++}}console.log('seam strips',seams)}
const SP=[],SI=[],seg=128,rings=[292,304,316,328,342,365,410,500,680,1250];let edge=[];for(let a=0;a<seg;a++){let y;for(let r=334;r>280&&y===undefined;r-=2)y=at(Math.cos(a/seg*6.28318)*r,Math.sin(a/seg*6.28318)*r);edge.push(y??5)}
rings.forEach((r,q)=>{for(let a=0;a<seg;a++){const x=Math.cos(a/seg*6.28318)*r,z=Math.sin(a/seg*6.28318)*r,y=at(x,z),f=Math.min(1,Math.max(0,(r-342)/260));SP.push(x,(y??edge[a])*(1-f)+5*f-(y!==undefined?.3:.02),z);if(q){const b=(a+1)%seg,u=(q-1)*seg,w=q*seg;SI.push(u+a,u+b,w+b,u+a,w+b,w+a)}}})
const buf=doc.getRoot().listBuffers()[0],add=(name,p,ix)=>{const N=new Float32Array(p.length);for(let t=0;t<ix.length;t+=3){const [a,b,c]=[ix[t]*3,ix[t+1]*3,ix[t+2]*3],u=[0,1,2].map(k=>p[b+k]-p[a+k]),v=[0,1,2].map(k=>p[c+k]-p[a+k]),w=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];if(w[1]<0)[ix[t+1],ix[t+2]]=[ix[t+2],ix[t+1]];const s=w[1]<0?-1:1;for(const q of [a,b,c])for(let k=0;k<3;k++)N[q+k]+=w[k]*s}
 for(let k=0;k<N.length;k+=3){const l=Math.hypot(N[k],N[k+1],N[k+2])||1;for(let q=0;q<3;q++)N[k+q]/=l}const acc=(t,a)=>doc.createAccessor().setType(t).setArray(a).setBuffer(buf)
 doc.getRoot().listScenes()[0].addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(doc.createPrimitive().setIndices(acc('SCALAR',new Uint32Array(ix))).setAttribute('POSITION',acc('VEC3',new Float32Array(p))).setAttribute('NORMAL',acc('VEC3',N)))))}
add('fill',P,I);add('skirt',SP,SI);await io.write(file,doc)
// what it is paved with: distance fields in metres, positive inside (carriageway, footway, greenery)
const MAP=336,SIZE=2048,{data}=await sharp('public/assets/ground.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true}),px=Buffer.from(data),N2=new Uint8Array(SIZE*SIZE);let area=0
for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){const wx=((x+.5)/SIZE*2-1)*MAP,wz=((y+.5)/SIZE*2-1)*MAP;if(Math.hypot(wx,wz)>R+4)continue;const i=(wx-o)/S,j=(wz-o)/S,k=Math.round(j)*n+Math.round(i);if(!K[k]&&!K[k+1]&&!K[k-1]&&!K[k+n]&&!K[k-n])continue;if(at(wx,wz)===undefined){N2[y*SIZE+x]=1;area++}}
// distance to the banks, two passes
const D=new Float32Array(SIZE*SIZE).fill(1e6),mpp=2*MAP/SIZE;for(let k=0;k<D.length;k++)if(!N2[k])D[k]=0;const pass=(a,b,c,off)=>{for(let y=a;y!==b;y+=c)for(let x=a;x!==b;x+=c){const k=y*SIZE+x;if(!D[k])continue;for(const [u,v,w] of off){const X2=x+u*-c,Y2=y+v*-c;if(X2>=0&&Y2>=0&&X2<SIZE&&Y2<SIZE)D[k]=Math.min(D[k],D[Y2*SIZE+X2]+w)}}};const off=[[1,0,1],[0,1,1],[1,1,1.414],[-1,1,1.414]];pass(0,SIZE,1,off);pass(SIZE-1,-1,-1,off)
const put=(k,c,v)=>{px[k*4+c]=Math.max(0,Math.min(255,Math.round((v/12+.50196)*255)))},spots=[]
for(let k=0;k<D.length;k++)if(N2[k]){const d=D[k]*mpp,x=((k%SIZE+.5)/SIZE*2-1)*MAP,z=((Math.floor(k/SIZE)+.5)/SIZE*2-1)*MAP,cut=Math.abs((((x+z*1.0)%26)+26)%26-13)-2.2 // crossings through the beds
 const bed=Math.min(d-1.6,4.6-d,cut);put(k,0,-6);put(k,1,Math.min(6,Math.max(-6,-bed)));put(k,2,Math.max(-6,Math.min(6,bed)));if(bed>1.05&&bed<1.5)spots.push([x,z])}
await sharp(px,{raw:{width:SIZE,height:SIZE,channels:4}}).webp({lossless:true}).toFile('public/assets/ground.webp')
let seed=99;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,trees=[],all=new World((await meshes(file)).ground);for(const [x,z] of spots.sort(()=>rnd()-.5)){if(trees.some(t=>Math.hypot(t.x-x,t.z-z)<8.5)||city.down(x,150,z,200))continue;const h=5+rnd()*2.6,g=all.down(x,120,z,200);if(g)trees.push({x:+x.toFixed(2),y:+(g.point.y-.08).toFixed(2),z:+z.toFixed(2),yaw:+(rnd()*6.28).toFixed(2),l:+(h*.75).toFixed(2),h:+h.toFixed(2),d:+(h*.75).toFixed(2),r:84+Math.round(rnd()*20),g:102+Math.round(rnd()*8),b:59,kind:0})}
fs.writeFileSync('src/green.json',JSON.stringify(trees));console.log('fill',I.length/3,'tris, skirt',SI.length/3,'tris, paved',Math.round(area*mpp*mpp),'m2, trees',trees.length)
