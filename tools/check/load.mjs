// Loads the district for node-side checks: same triangles as the browser collides with.
import fs from 'node:fs';import * as T from 'three';import {MeshBVH} from 'three-mesh-bvh'
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder} from 'meshoptimizer'
export async function meshes(file){
 await MeshoptDecoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder}),d=await io.read(file),out={}
 for(const n of d.getRoot().listNodes()){const m=n.getMesh();if(!m)continue
  for(const p of m.listPrimitives()){const P=p.getAttribute('POSITION'),I=p.getIndices(),a=new Float32Array(P.getCount()*3),e=[];for(let i=0;i<P.getCount();i++){P.getElement(i,e);a.set(e,i*3)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));g.setIndex(I?Array.from(I.getArray()):[...Array(P.getCount()).keys()]);g.applyMatrix4(new T.Matrix4().fromArray(n.getWorldMatrix()));(out[n.getName()]??=[]).push(g)}}
 // walls drawn from modules are kept apart in the file, but the runner still meets them
 if(out.shell){out.near.push(...out.shell);delete out.shell}
 // the generated ground closes the gaps of the surveyed one
 for(const k of ['fill','skirt'])if(out[k]){out.ground.push(...out[k]);delete out[k]}
 return out
}
export function boxes(file){const b=fs.readFileSync(file),N=b.readUInt32LE(0),f=new Float32Array(b.buffer.slice(b.byteOffset+4,b.byteOffset+4+N*28)),c=b.subarray(4+N*28);return Array.from({length:N},(_,i)=>({x:f[i*7],y:f[i*7+1],z:f[i*7+2],yaw:f[i*7+3],l:f[i*7+4],h:f[i*7+5],d:f[i*7+6],kind:c[i*4+3]}))}
