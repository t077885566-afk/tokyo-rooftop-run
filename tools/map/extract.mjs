// Crops the start district out of the processed PLATEAU assets of tokyo-night-racing.
// usage: node tools/map/extract.mjs <tokyo-night-racing>/public/assets/c1 public/assets
import fs from 'node:fs';import path from 'node:path'
import {NodeIO,Document} from '@gltf-transform/core';import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions'
import {quantize,reorder,weld} from '@gltf-transform/functions';import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';import sharp from 'sharp'
const [src,out]=process.argv.slice(2);await MeshoptDecoder.ready;await MeshoptEncoder.ready
export const ORIGIN=[-580,0,380],NEAR=300,FAR=1150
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
let field
for(const f of fs.readdirSync(src).filter(f=>/^zone_.*glb$/.test(f))){
 const d=await io.read(path.join(src,f))
 for(const n of d.getRoot().listNodes()){const m=n.getMesh();if(!m)continue;const M=n.getWorldMatrix(),name=n.getName(),p=m.listPrimitives()[0]
  if(name.startsWith('bldg')){
   add('near',p,M,v=>rad(v)<NEAR)
   add('far',p,M,v=>{const r=rad(v);return r>=NEAR&&r<FAR&&top(v)>(r<520?17:31)})
  }else if(/^(Ground|Paint)_/.test(name)){const k=name.split('_')[0].toLowerCase();add(k,p,M,v=>rad(v)<NEAR+30);if(k==='ground'&&f.includes('city'))field=[M,p.getMaterial().getBaseColorTexture().getImage(),p]}
 }}
const doc=new Document(),buf=doc.createBuffer(),scene=doc.createScene()
for(const [key,g] of groups){
 if(key==='ground'){ // the control map: distances to carriageway, footway, greenery
  const u=g.d[2],q=g.d[0];let a=1,b=1,c=0,e=0;for(let i=0;i<u.length;i+=2){if(Math.hypot(q[i*1.5],q[i*1.5+2])>200)continue;a=Math.min(a,u[i]);c=Math.max(c,u[i]);b=Math.min(b,u[i+1]);e=Math.max(e,u[i+1])}
  const S=4096,x=Math.floor(a*S),y=Math.floor(b*S),w=Math.ceil(c*S)-x,h=Math.ceil(e*S)-y
  await sharp(Buffer.from(field[1])).extract({left:x,top:y,width:w,height:h}).webp({lossless:true}).toFile(path.join(out,'ground.webp'))
  for(let i=0;i<u.length;i+=2){u[i]=(u[i]*S-x)/w;u[i+1]=(u[i+1]*S-y)/h}
  console.log('field',w,h)
 }
 const prim=doc.createPrimitive()
 g.d.forEach((d,k)=>{if(!d.length)return;const s=g.size[k],arr=k>2?new Uint8Array(d):new Float32Array(d);prim.setAttribute(NAMES[k],doc.createAccessor().setType(s===4?'VEC4':s===3?'VEC3':'VEC2').setArray(arr).setNormalized(k===4).setBuffer(buf))})
 scene.addChild(doc.createNode(key).setMesh(doc.createMesh(key).addPrimitive(prim)));console.log(key,g.d[0].length/9,'tris',g.size.join())
}
await doc.transform(weld(),quantize({quantizePosition:16,quantizeNormal:10,quantizeTexcoord:16,pattern:/^(POSITION|NORMAL)$/}),reorder({encoder:MeshoptEncoder}))
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE})
await io.write(path.join(out,'district.glb'),doc)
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
