// Splits large scenes into cells, so that what lies behind the camera or far away costs nothing.
import * as T from 'three'
/** Cuts a merged mesh into ground cells that share its vertices. `reach`: metres beyond which a cell is not drawn. */
export function split(mesh,size,reach=0){
 const g=mesh.geometry,p=g.attributes.position,ix=g.index,cells=new Map(),v=new T.Vector3(),c=new T.Vector3();mesh.updateMatrixWorld(true)
 for(let i=0;i<ix.count;i+=3){c.set(0,0,0);for(let k=0;k<3;k++)c.add(v.fromBufferAttribute(p,ix.getX(i+k)));c.divideScalar(3).applyMatrix4(mesh.matrixWorld);const key=Math.floor(c.x/size)+','+Math.floor(c.z/size);(cells.get(key)??cells.set(key,[]).get(key)).push(ix.getX(i),ix.getX(i+1),ix.getX(i+2))}
 const out=[];for(const list of cells.values()){const q=new T.BufferGeometry();for(const n in g.attributes)q.setAttribute(n,g.attributes[n]);q.setIndex(new T.BufferAttribute(p.count>65535?new Uint32Array(list):new Uint16Array(list),1))
  const box=new T.Box3();for(const i of list)box.expandByPoint(v.fromBufferAttribute(p,i));q.boundingBox=box;q.boundingSphere=box.getBoundingSphere(new T.Sphere())
  const o=new T.Mesh(q,mesh.material);o.name=mesh.name;o.position.copy(mesh.position);o.quaternion.copy(mesh.quaternion);o.scale.copy(mesh.scale);o.castShadow=mesh.castShadow;o.receiveShadow=mesh.receiveShadow;const s=q.boundingSphere.clone().applyMatrix4(mesh.matrixWorld);if(reach)o.userData.lod={at:s.center,r:s.radius+reach};out.push(o)}
 mesh.parent.add(...out);mesh.parent.remove(mesh);return out
}
/** Groups instances by ground cell. */
export const group=(list,size)=>{const m=new Map();for(const c of list){const k=Math.floor(c.x/size)+','+Math.floor(c.z/size);(m.get(k)??m.set(k,[]).get(k)).push(c)}return [...m.values()]}
export const sphere=(list,pad)=>{const b=new T.Box3();for(const c of list)b.expandByPoint(new T.Vector3(c.x,c.y,c.z));const s=b.getBoundingSphere(new T.Sphere());s.radius+=pad;return s}
export const showNear=(list,p)=>{for(const o of list)o.visible=o.userData.lod.at.distanceTo(p)<o.userData.lod.r}
