// Crops the start district out of the processed PLATEAU assets of tokyo-night-racing.
// usage: node tools/map/extract.mjs <tokyo-night-racing>/public/assets/c1 public/assets
import fs from 'node:fs';import path from 'node:path'
import {NodeIO,Document} from '@gltf-transform/core';import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions'
import {quantize,reorder,weld} from '@gltf-transform/functions';import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';import sharp from 'sharp';import * as T from 'three';import {World} from '../../src/world.js'
const [src,out]=process.argv.slice(2)
/** Each zone has its own road map (distances to carriageway, footway, greenery) with a plain planar uv. */
async function control(M,p){
 const P=p.getAttribute('POSITION'),U=p.getAttribute('TEXCOORD_0'),at=i=>{const e=P.getElement(i,[]);return [M[0]*e[0]+M[12]-ORIGIN[0],M[10]*e[2]+M[14]-ORIGIN[2],...U.getElement(i,[])]};let lo=at(0),hi=lo,l2=lo,h2=lo
 for(let i=1;i<P.getCount();i++){const q=at(i);if(q[0]<lo[0])lo=q;if(q[0]>hi[0])hi=q;if(q[1]<l2[1])l2=q;if(q[1]>h2[1])h2=q}
 const a=(hi[2]-lo[2])/(hi[0]-lo[0]),b=(h2[3]-l2[3])/(h2[1]-l2[1]),{data,info}=await sharp(Buffer.from(p.getMaterial().getBaseColorTexture().getImage())).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 return {box:[lo[0],l2[1],hi[0],h2[1]],data,w:info.width,h:info.height,a,b,u:lo[2]-lo[0]*a,v:l2[3]-l2[1]*b}
}
await MeshoptDecoder.ready;await MeshoptEncoder.ready
const ORIGIN=[-580,0,380],NEAR=300,FAR=1150,MAP=336,SIZE=2048
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder})
const NAMES=['POSITION','NORMAL','TEXCOORD_0','_INFO','_TINT'],groups=new Map()
const add=(key,prim,M,keep)=>{
 const A=NAMES.map(n=>prim.getAttribute(n)),I=prim.getIndices(),e=[],n=I?I.getCount():A[0].getCount()
 let g=groups.get(key);if(!g)groups.set(key,g={d:A.map(()=>[]),size:A.map(a=>a?.getElementSize())})
 for(let i=0;i<n;i+=3){
  const v=[0,1,2].map(k=>{const o=I?I.getScalar(i+k):i+k;A[0].getElement(o,e);return [o,M[0]*e[0]+M[12]-ORIGIN[0],M[5]*e[1]+M[13],M[10]*e[2]+M[14]-ORIGIN[2]]})
  if(!keep(v))continue
  for(const [o,x,y,z] of v)A.forEach((a,k)=>{if(!a)return;if(!k)return g.d[0].push(x,y,z);if(k>2)a.setNormalized(false);a.getElement(o,e);for(let j=0;j<a.getElementSize();j++)g.d[k].push(e[j])})
 }}
const rad=v=>Math.hypot((v[0][1]+v[1][1]+v[2][1])/3,(v[0][3]+v[1][3]+v[2][3])/3),top=v=>Math.max(v[0][2],v[1][2],v[2][2])
const fields=[]
for(const f of fs.readdirSync(src).filter(f=>/^zone_.*glb$/.test(f))){
 const d=await io.read(path.join(src,f))
 for(const n of d.getRoot().listNodes()){const m=n.getMesh();if(!m)continue;const M=n.getWorldMatrix(),name=n.getName(),p=m.listPrimitives()[0]
  if(name.startsWith('bldg')){
   add('near',p,M,v=>rad(v)<NEAR)
   add('far',p,M,v=>{const r=rad(v);return r>=NEAR&&r<FAR&&top(v)>(r<520?17:31)})
  }else if(/^(Ground|Paint)_/.test(name)){const k=name.split('_')[0].toLowerCase();add(k,p,M,v=>rad(v)<NEAR+30);if(k==='ground')fields.push(await control(M,p))}
 }}
// PLATEAU models stand level on the lowest corner of their plot. On a slope the uphill side is then buried
// and its doors are cut off. The storeys are moved up to just above the highest ground at the walls; what is
// below becomes a concrete base. Outline, position and total height of the buildings stay as surveyed.
{
 const gd=groups.get('ground').d[0],gg=new T.BufferGeometry();gg.setAttribute('position',new T.BufferAttribute(new Float32Array(gd),3));gg.setIndex([...Array(gd.length/3).keys()]);const land=new World([gg]),ground=(x,z)=>land.down(x,90,z,140)?.point.y
 const {d}=groups.get('near'),n=d[0].length/3,ids=new Map(),par=[],who=new Int32Array(n),find=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i}
 for(let i=0;i<n;i++){const k=[0,1,2].map(j=>Math.round(d[0][i*3+j]*20)).join()+'/'+d[3][i*4+2]+'/'+d[4].slice(i*4,i*4+3).join();let j=ids.get(k);if(j===undefined){j=par.length;par.push(j);ids.set(k,j)}who[i]=j}
 for(let i=0;i<n;i+=3){const a=find(who[i]);par[find(who[i+1])]=a;par[find(who[i+2])]=a}
 const B=new Map();for(let i=0;i<n;i++){const r=find(who[i]);if(!B.has(r))B.set(r,{lo:1e9,hi:-1e9,v:[]});const b=B.get(r),y=d[0][i*3+1];b.lo=Math.min(b.lo,y);b.hi=Math.max(b.hi,y);b.v.push(i)}
 const edges=[];let moved=0,most=0
 for(const b of B.values()){if(b.hi-b.lo<2.4)continue;const foot=b.v.filter(i=>d[0][i*3+1]<b.lo+.05&&d[3][i*4+1]<254.5),h=[]
  for(const i of foot){const y=ground(d[0][i*3],d[0][i*3+2]);if(y!==undefined)h.push(y)}
  if(!h.length)continue;const top=Math.max(...h),floor=Math.max(b.lo+.12,Math.min(top+.14,b.lo+1.7,b.hi-2.2)),stretch=(b.hi-b.lo)/(b.hi-floor);let K=0
  for(const i of b.v)if(d[3][i*4+1]<254.5&&d[0][i*3+1]>b.hi-.6)K=Math.max(K,d[2][i*2+1]/(d[0][i*3+1]-b.lo));if(!K)continue
  for(const i of b.v)if(d[3][i*4+1]<254.5&&Math.abs(d[2][i*2+1]-(d[0][i*3+1]-b.lo)*K)*128<.3)d[2][i*2+1]=(d[0][i*3+1]-floor)*K*stretch
  moved++;most=Math.max(most,floor-b.lo)
  for(let t=0;t<b.v.length;t+=3){const q=b.v.slice(t,t+3);if(d[3][q[0]*4+1]>254.5)continue;const f=q.filter(i=>d[0][i*3+1]<b.lo+.05);if(f.length!==2)continue;const P=f.map(i=>[d[0][i*3],d[0][i*3+2]]);if(Math.hypot(P[0][0]+4,P[0][1]+14)>95)continue;const l=Math.hypot(P[1][0]-P[0][0],P[1][1]-P[0][1]);if(l<.25)continue
   const m=Math.max(1,Math.round(l/2.2)),ys=Array.from({length:m+1},(_,i)=>{const s=i/m;return ground(P[0][0]+(P[1][0]-P[0][0])*s,P[0][1]+(P[1][1]-P[0][1])*s)});if(ys.some(y=>y===undefined))continue;const r=v=>Math.round(v*1000)/1000;edges.push({a:P[0].map(r),b:P[1].map(r),n:[r(d[1][f[0]*3]),r(d[1][f[0]*3+2])],floor:r(floor),y:ys.map(r)})}
 }
 fs.writeFileSync('src/foundations.json',JSON.stringify(edges));console.log('ground floors lifted',moved,'most',most.toFixed(2),'m; base edges',edges.length)
}
const doc=new Document(),buf=doc.createBuffer(),scene=doc.createScene()
for(const [key,g] of groups){
 if(key==='ground'){g.d[2]=[];g.d.forEach((_,k)=>k>1&&(g.d[k]=[]))}
 const prim=doc.createPrimitive()
 g.d.forEach((d,k)=>{if(!d.length)return;const s=g.size[k],arr=k>2?new Uint8Array(d):new Float32Array(d);prim.setAttribute(NAMES[k],doc.createAccessor().setType(s===4?'VEC4':s===3?'VEC3':'VEC2').setArray(arr).setNormalized(k===4).setBuffer(buf))})
 scene.addChild(doc.createNode(key).setMesh(doc.createMesh(key).addPrimitive(prim)));console.log(key,g.d[0].length/9,'tris',g.size.join())
}
await doc.transform(weld(),quantize({quantizePosition:16,quantizeNormal:10,quantizeTexcoord:16,pattern:/^(POSITION|NORMAL)$/}),reorder({encoder:MeshoptEncoder}))
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE})
await io.write(path.join(out,'district.glb'),doc)
// One road map for the whole district, 2 x MAP metres wide around the origin; the shader reads it by position.
const px=Buffer.alloc(SIZE*SIZE*4);for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
 const X=((x+.5)/SIZE*2-1)*MAP,Z=((y+.5)/SIZE*2-1)*MAP,f=fields.find(f=>X>=f.box[0]&&X<=f.box[2]&&Z>=f.box[1]&&Z<=f.box[3]);if(!f){px.set([0,0,0,255],(y*SIZE+x)*4);continue}
 const U=(X*f.a+f.u)*f.w-.5,V=(Z*f.b+f.v)*f.h-.5,i=Math.floor(U),j=Math.floor(V),s=U-i,t=V-j,q=(i,j,c)=>f.data[(Math.max(0,Math.min(f.h-1,j))*f.w+Math.max(0,Math.min(f.w-1,i)))*4+c]
 for(let c=0;c<4;c++)px[(y*SIZE+x)*4+c]=Math.round((q(i,j,c)*(1-s)+q(i+1,j,c)*s)*(1-t)+(q(i,j+1,c)*(1-s)+q(i+1,j+1,c)*s)*t)
}
await sharp(px,{raw:{width:SIZE,height:SIZE,channels:4}}).webp({lossless:true}).toFile('data/roadmap.webp');console.log('road map',SIZE,'px,',(2*MAP/SIZE).toFixed(3),'m per pixel, zones',fields.length)
// Boxes: parapets, plant, balconies, lamps, vending machines ... x y z yaw l h d | r g b kind
for(const [kind,R] of [['kit',190],['trees',NEAR]]){
 const rows=[],cols=[]
 for(const f of fs.readdirSync(src).filter(f=>f.startsWith(kind+'_')&&f.endsWith('.bin'))){
  const b=fs.readFileSync(path.join(src,f)),n=b.readUInt32LE(0),head=JSON.parse(b.subarray(4,4+n).toString()),from=4+n,total=head.reduce((s,c)=>s+c.count,0)
  for(const c of head)for(let i=c.from;i<c.from+c.count;i++){const o=from+i*16,q=k=>b.readUInt16LE(o+k*2)
   const x=c.x+q(0)/65535*255.99609-ORIGIN[0],z=-c.y-q(1)/65535*255.99609-ORIGIN[2],y=q(2)/65535*511.99219-20;if(Math.hypot(x,z)>R)continue
   rows.push(x,y,z,q(3)/65535*Math.PI*2,q(4)*.005,q(5)*.005,q(6)*.005);const t=from+total*16+i*4;cols.push(b[t],b[t+1],b[t+2],b[t+3])}
 }
 const N=rows.length/7;fs.writeFileSync(path.join(out,kind+'.bin'),Buffer.concat([Buffer.from(new Uint32Array([N]).buffer),Buffer.from(new Float32Array(rows).buffer),Buffer.from(new Uint8Array(cols).buffer)]));console.log(kind,N)
}
