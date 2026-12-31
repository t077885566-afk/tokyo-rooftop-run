// Shared by the game, the tests and tools/map/walls.mjs: which wall cell uses which module, and what of it is solid.
export const MODULES=['blank','blank_unit','pipe','slide','closed','small','tall','patio','strip','punch','curtain','loggia','shutter','shop','door','lobby','factory']
export const FINISH={paint:0,siding:1,tile:2,brick:3,concrete:4,sheet:5,glass:6}
/** How far each module stands out from the wall, in metres. */
export const REACH={blank:0,blank_unit:.37,pipe:.12,slide:.14,closed:.14,small:.1,tall:.3,patio:.02,strip:.05,punch:.05,curtain:.08,loggia:.03,shutter:.17,shop:.64,door:.71,lobby:.02,factory:.02}
/** Solid parts: anchor and offset in x, bottom in y, then width, height, depth. */
const SOLID={blank_unit:[[.1,0,-1,.75,.9,.6,.36]],tall:[[0,0,-.82,-.08,[.54,.08],1.12,.29]],shop:[[0,0,1,-.62,[.86,0],.2,.6]],door:[[-.1,0,-1,2.3,1.42,.08,.7]]}
/** Which ends of a wall are outer corners of the building: bit 1 the end at -u, bit 2 the end at +u. */
export function corners(walls){
 const end=(w,s)=>[w.at[0]+w.n[1]*w.l/2*s,w.at[1]-w.n[0]*w.l/2*s];return walls.map(w=>{let k=0;for(const s of [-1,1]){const e=end(w,s),d=[w.n[1]*s,-w.n[0]*s];if(walls.some(o=>o!==w&&o.hi>w.lo&&o.lo<w.hi&&o.n[0]*d[0]+o.n[1]*d[1]>.3&&[-1,1].some(q=>{const f=end(o,q);return Math.hypot(f[0]-e[0],f[1]-e[1])<.12})))k|=s<0?1:2}return k})
}
/** walls: rows of module codes, one letter per bay, ground floor first. */
export function cells(walls){
 const out=[],blank=0,ends=corners(walls);let first=0
 walls.forEach((w,wi)=>{first=out.length
  const n=w.rows[0]?.length??0,bw=w.l/Math.max(1,n),at=(u,y,ww,hh,m,row)=>out.push({m,x:w.at[0]+w.n[1]*u,y:y+hh/2,z:w.at[1]-w.n[0]*u,n:w.n,w:ww,h:hh,seed:w.seed,finish:row<0?FINISH.concrete:w.finish,tint:w.tint,row,key:out.length,floor:w.floor})
  if(w.floor-w.lo>.02)at(0,w.lo,w.l,w.floor-w.lo,blank,-1)
  let open=null;const flush=()=>{if(open){at(0,open.y,w.l,open.h,blank,open.row);open=null}}
  w.rows.forEach((r,j)=>{const y=w.floor+j*w.h,h=j===w.rows.length-1&&!w.crown?w.hi-y:w.h
   if(/^a+$/.test(r)){if(open&&open.row>0)open.h+=h;else{flush();open={y,h,row:j}}return}
   flush();for(let i=0;i<n;){const m=r.charCodeAt(i)-97;let k=1;if(!m)while(r[i+k]==='a')k++;at((i+k/2)*bw-w.l/2,y,bw*k,h,m,j);i+=k}
  })
  if(w.crown){const y=w.floor+w.rows.length*w.h;if(open){open.h+=w.hi-y}else open={y,h:w.hi-y,row:w.rows.length}}
  flush()
  for(let i=first;i<out.length;i++){const c=out[i],u=(c.x-w.at[0])*w.n[1]-(c.z-w.at[1])*w.n[0];c.edge=(ends[wi]&1&&u-c.w/2<-w.l/2+.02?1:0)|(ends[wi]&2&&u+c.w/2>w.l/2-.02?2:0);c.top=c.y+c.h/2>w.hi-.03?1:0}
 })
 return out
}
/** Boxes the runner can bump into, in the form of the roof plant. */
export function wallBoxes(list){
 const out=[];for(const c of list)for(const [ax,ox,ay,oy,l,h,d] of SOLID[MODULES[c.m]]??[]){const u=ax*c.w/2+ox,L=Array.isArray(l)?l[0]*c.w+2*l[1]:l,y=c.y+ay*c.h/2+oy;out.push({x:c.x+c.n[1]*u+c.n[0]*d/2,y,z:c.z-c.n[0]*u+c.n[1]*d/2,yaw:Math.atan2(c.n[0],c.n[1]),l:L,h,d})}
 return out
}
