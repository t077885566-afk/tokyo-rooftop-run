// Collision world: one BVH over buildings, ground, rooftop plant and the course.
import * as T from 'three'
import {MeshBVH} from 'three-mesh-bvh'
const box=new T.Box3(),seg=new T.Line3(),a=new T.Vector3(),b=new T.Vector3(),ray=new T.Ray()
export class World{
 constructor(geometries){
  let n=0,m=0;for(const g of geometries){n+=g.attributes.position.count;m+=g.index.count}
  const P=new Float32Array(n*3),I=new Uint32Array(m);let o=0,q=0
  for(const g of geometries){const p=g.attributes.position,ix=g.index;for(let i=0;i<p.count;i++){P[(o+i)*3]=p.getX(i);P[(o+i)*3+1]=p.getY(i);P[(o+i)*3+2]=p.getZ(i)}for(let i=0;i<ix.count;i++)I[q++]=ix.getX(i)+o;o+=p.count}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setIndex(new T.BufferAttribute(I,1));this.geometry=g;this.bvh=new MeshBVH(g)
 }
 /** Nearest hit along a unit direction, or null. */
 cast(o,d,far=100){ray.origin.copy(o);ray.direction.copy(d);const h=this.bvh.raycastFirst(ray,T.DoubleSide,0,far);if(!h)return null
  if(h.face.normal.dot(d)>0)h.face.normal.negate();return {distance:h.distance,point:h.point,normal:h.face.normal}}
 down(x,y,z,far=50){return this.cast(a.set(x,y,z),b.set(0,-1,0),far)}
 /** Pushes an upright capsule (feet at pos) out of the world. Returns the push. */
 push(pos,radius,height,out){
  seg.start.set(pos.x,pos.y+radius,pos.z);seg.end.set(pos.x,pos.y+height-radius,pos.z);box.makeEmpty();box.expandByPoint(seg.start);box.expandByPoint(seg.end);box.min.addScalar(-radius);box.max.addScalar(radius)
  const x=seg.start.x,y=seg.start.y,z=seg.start.z
  this.bvh.shapecast({intersectsBounds:q=>q.intersectsBox(box),intersectsTriangle:t=>{const d=t.closestPointToSegment(seg,a,b);if(d<radius){b.sub(a);if(d>1e-6)b.multiplyScalar(1/d);else t.getNormal(b);b.multiplyScalar(radius-d);seg.start.add(b);seg.end.add(b)}}})
  return out.set(seg.start.x-x,seg.start.y-y,seg.start.z-z)
 }
 free(pos,radius,height){return this.push(pos,radius,height,new T.Vector3()).lengthSq()<1e-6}
}
/** Course boxes as geometry. */
export function solidGeometry(s){const g=new T.BoxGeometry(...s.size);g.rotateY(s.yaw);g.translate(...s.pos);return g}
export function boxGeometry(k){const g=new T.BoxGeometry(k.l,k.h,k.d);g.translate(0,k.h/2,0);g.rotateY(k.yaw);g.translate(k.x,k.y,k.z);return g}
export function readBoxes(buffer){const n=new Uint32Array(buffer,0,1)[0],f=new Float32Array(buffer,4,n*7),c=new Uint8Array(buffer,4+n*28);return Array.from({length:n},(_,i)=>({x:f[i*7],y:f[i*7+1],z:f[i*7+2],yaw:f[i*7+3],l:f[i*7+4],h:f[i*7+5],d:f[i*7+6],r:c[i*4],g:c[i*4+1],b:c[i*4+2],kind:c[i*4+3]}))}
/** The roof plant is generated, not surveyed: whatever stands in the course's way is left out. */
export function clearPlant(boxes,course){
 const line=[];for(const p of course.path)if(p.to)line.push(p.to);for(const c of course.climbs)line.push([c.base[0]+c.n[0],c.base[2]+c.n[1]],[c.exit[0],c.exit[2]])
 const pts=course.path.filter(p=>p.to).map(p=>p.to),near=(x,z)=>{let m=1e9;for(let i=1;i<pts.length;i++){const [ax,az]=pts[i-1],[bx,bz]=pts[i],l=(bx-ax)**2+(bz-az)**2;if(l>1600)continue;const t=Math.max(0,Math.min(1,((x-ax)*(bx-ax)+(z-az)*(bz-az))/l));m=Math.min(m,Math.hypot(ax+t*(bx-ax)-x,az+t*(bz-az)-z))}for(const [a,b] of line)m=Math.min(m,Math.hypot(a-x,b-z));return m}
 return boxes.filter(k=>{
  if(k.y<8&&k.h<9)return true
  const c=Math.cos(k.yaw),s=Math.sin(k.yaw),rim=k.d<.35&&k.h<1.3||k.l<.35&&k.h<1.3;if(rim&&k.h<.5)return true
  const n=Math.ceil(k.l/.5),m=Math.ceil(k.d/.5);for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const u=(i/n-.5)*k.l,v=(j/m-.5)*k.d;if(near(k.x+u*c+v*s,k.z-u*s+v*c)<(rim?1.1:1.5))return false}
  return true})
}
