// Senses roof edges before the runner is over them, and ledges that hands can hold. Only asks the collision world; moves nothing.
import * as T from 'three'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
/** A drop deeper than this is a danger; anything less is simply walked off. */
export const SAFE=3
export class Senses{
 constructor(world){this.world=world}
 /** Height of the floor that a foot would find here, starting from level y, or null when it is more than SAFE below. */
 floor(x,y,z,deep=SAFE){return this.world.down(x,y+.55,z,.55+deep)?.point.y??null}
 /** Share of the points around the feet that have floor under them, and the way back to it. */
 support(p,r=.22,n=8){let x=0,z=0,c=0;for(let i=0;i<n;i++){const a=i/n*Math.PI*2,dx=Math.cos(a),dz=Math.sin(a);if(this.floor(p.x+dx*r,p.y,p.z+dz*r)!==null){c++;x+=dx;z+=dz}}const l=Math.hypot(x,z);return {share:c/n,x:l>.05?x/l:0,z:l>.05?z/l:0}}
 /** Follows the floor along a direction. Returns the first deep edge within reach: distance, outward normal, level. */
 ahead(p,dx,dz,reach){
  let y=p.y,ok=0;const step=.2;const wall=this.world.cast(V(p.x,p.y+.62,p.z),V(dx,0,dz),reach+.3);if(wall)reach=Math.min(reach,wall.distance) // a parapet in between holds anyway
  for(let t=step;t<=reach+step;t+=step){const f=this.floor(p.x+dx*t,y,p.z+dz*t);if(f!==null){y=f;ok=t;continue}
   let lo=ok,hi=t;for(let i=0;i<4;i++){const m=(lo+hi)/2;this.floor(p.x+dx*m,y,p.z+dz*m)!==null?lo=m:hi=m}
   if(wall&&wall.distance-lo<.6)return null // the gap in front of a wall is narrower than the body
   const q={x:p.x+dx*lo,y,z:p.z+dz*lo},n=this.normal(q,dx,dz);return {distance:lo,y,x:q.x,z:q.z,nx:n[0],nz:n[1]}}
  return null
 }
 normal(q,dx,dz){for(const d of [.06,.2]){const h=this.world.cast(V(q.x+dx*.35,q.y-d,q.z+dz*.35),V(-dx,0,-dz),.7);if(h&&Math.abs(h.normal.y)<.35){const l=Math.hypot(h.normal.x,h.normal.z),x=h.normal.x/l,z=h.normal.z/l;if(x*dx+z*dz>.05)return [x,z]}}
  const s=this.support(q,.2,12);return s.x||s.z?[-s.x,-s.z]:[dx,dz]}
 /** The deep edges around the feet, whatever way the runner moves; on a narrow top there are two. Nearest first. */
 beside(p,r=.55){
  const out=[];if(this.floor(p.x,p.y,p.z)===null){const s=this.support(p,r,12);return s.x||s.z?[{distance:0,y:p.y,x:p.x,z:p.z,nx:-s.x,nz:-s.z}]:out}
  for(let i=0;i<8;i++){const a=i*Math.PI/4,dx=Math.cos(a),dz=Math.sin(a);if(this.floor(p.x+dx*r,p.y,p.z+dz*r)!==null)continue;const e=this.ahead(p,dx,dz,r);if(!e)continue;e.distance*=Math.max(0,dx*e.nx+dz*e.nz);const same=out.find(o=>o.nx*e.nx+o.nz*e.nz>.8);if(!same)out.push(e);else if(e.distance<same.distance)Object.assign(same,e)}
  return out.sort((a,b)=>a.distance-b.distance)
 }
 /** Room to the left and right of a line of travel, up to `max`: narrow tops are balanced on. */
 width(p,dx,dz,max=.6){const side=s=>{for(let t=.08;t<=max;t+=.08)if(this.floor(p.x+dz*s*t,p.y,p.z-dx*s*t,.45)===null)return t-.04;return max};return {right:side(1),left:side(-1)}}
 /** Running straight off an edge at this pace: is there a safe roof under the arc? Tried a little slower as well, so it is never close. */
 carries(e,dx,dz,v,g=24){if(v<4)return false;for(const k of [1,.88]){let ok=false;for(let t=.06;t<=.52;t+=.04){const s=v*k*t,y=e.y-g/2*t*t,h=this.world.down(e.x+dx*s,y+.5,e.z+dz*s,.55);if(h&&s>.45){ok=h.normal.y>.7&&e.y-h.point.y<SAFE;break}if(this.world.cast(V(e.x+dx*s,y+.3,e.z+dz*s),V(dx,0,dz),.4))break}if(!ok)return false}return true}
 /** Is there somewhere to land within a jump in this direction? */
 landing(e,dx,dz){for(let t=.8;t<=6.2;t+=.3){const h=this.world.down(e.x+dx*t,e.y+1.4,e.z+dz*t,5.4);if(h&&h.normal.y>.7)return t}return 0}
 /** Plain words for what lies ahead: jump, grab, danger or drop. */
 kind(e,dx,dz,marks=[]){if(marks.some(m=>Math.hypot(m[0]-e.x,m[1]-e.z)<1.6)||this.landing(e,dx,dz))return 'jump';const h=this.world.down(e.x+dx*.5,e.y+.2,e.z+dz*.5,40);return !h||e.y-h.point.y>9?'danger':'drop'}
 /** A ledge in front of the hands: upright wall, level top, room for the body below it. d points into the wall. */
 ledge(p,dx,dz,lo,hi,reach=.95){
  let wall=null;const d=V(dx,0,dz);for(const y of [lo-.25,(lo+hi)/2,1.1]){const h=this.world.cast(V(p.x,p.y+y,p.z),d,reach);if(h&&Math.abs(h.normal.y)<.35&&h.normal.dot(d)<-.5&&(!wall||h.distance<wall.distance))wall=h}if(!wall)return null
  const l=Math.hypot(wall.normal.x,wall.normal.z),nx=wall.normal.x/l,nz=wall.normal.z/l,top=this.world.down(wall.point.x-nx*.1,p.y+hi+.05,wall.point.z-nz*.1,hi+.1-lo);if(!top||top.normal.y<.8)return null
  const y=top.point.y;if(y-p.y<lo||y-p.y>hi)return null
  const c=this.world.cast(V(wall.point.x+nx*.12,y+.1,wall.point.z+nz*.12),V(-nx,0,-nz),.3);if(c)return null // no room for the fingers
  const edge=this.world.cast(V(wall.point.x+nx*.3,y-.1,wall.point.z+nz*.3),V(-nx,0,-nz),.7);if(!edge||edge.normal.x*nx+edge.normal.z*nz<.85)return null
  return {nx,nz,y,x:edge.point.x,z:edge.point.z}
 }
}
