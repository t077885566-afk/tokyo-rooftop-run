// Pipes, cable looms and roof outlets on the detailed buildings (src/trims.json). Run after props.mjs.
// They are drawn only: nothing here is ever solid, and nothing hangs within 1.3 m of the route or on an opening. Seeded.
import fs from 'node:fs';import * as T from 'three';import {meshes} from '../check/load.mjs';import {World,solidGeometry,boxGeometry,readBoxes,clearPlant} from '../../src/world.js';import {cells,wallBoxes,MODULES} from '../../src/walls.js'
const json=f=>JSON.parse(fs.readFileSync(f)),course=json('src/course.json'),plan=json('src/facades.json'),gear=json('src/props.json').props,bin=fs.readFileSync('public/assets/kit.bin'),kit=clearPlant(readBoxes(bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.length)),course).filter(k=>Math.hypot(k.x,k.z)<150),m=await meshes('public/assets/district.glb')
const all=new World([...m.near,...m.ground,...json('src/street.json').solids.map(solidGeometry),...json('src/roofs.json').map(solidGeometry),...course.solids.map(solidGeometry),...kit.map(boxGeometry),...plan.steps.map(boxGeometry),...gear.map(solidGeometry),...wallBoxes(cells(plan.walls)).map(boxGeometry)])
const r3=v=>Math.round(v*1000)/1000,V=(...a)=>new T.Vector3(...a);let seed=4711;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
const line=[],put=(a,b)=>{const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/.5));for(let i=0;i<=n;i++)line.push([0,1,2].map(j=>a[j]+(b[j]-a[j])*i/n))}
{let last=course.checkpoints[0].pos,h=last[1];for(const s of course.path){let to;if(s.to)to=[s.to[0],s.y??h,s.to[1]];else if(s.climb!==undefined){const c=course.climbs[s.climb];put(last,c.base);put(c.base,c.exit);to=c.exit}else if(s.bar!==undefined){const b=course.bars[s.bar];put(last,b.a);put(b.a,b.b);to=b.b.map((v,i)=>i===1?b.floor[1]:v)}else{const z=course.zips[0];put(last,z.a);put(z.a,[z.b[0],z.b[1]-2.5,z.b[2]]);to=[z.b[0],5,z.b[2]]}put(last,to);last=to;h=to[1]}}
const clear=(x,y,z,h,gap)=>line.every(p=>p[1]>y+h+2.2||p[1]<y-2.4||Math.hypot(p[0]-x,p[2]-z)>gap),out=[],count={},add=(type,x,y,z,yaw)=>{out.push({type,pos:[r3(x),r3(y),r3(z)],base:r3(y),yaw:r3(yaw)});count[type]=(count[type]??0)+1}
/** Nothing in front of a strip of wall: no pole, box, sign or second house within reach. */
const open=(w,u,y,h)=>[.1,.5,.9].every(k=>!all.cast(V(w.at[0]+w.n[1]*u+w.n[0]*.03,y+h*k,w.at[1]-w.n[0]*u+w.n[1]*.03),V(w.n[0],0,w.n[1]),.32))
for(const w of plan.walls){
 const n=w.n,at=(u,o=0)=>[w.at[0]+n[1]*u+n[0]*o,w.at[1]-n[0]*u+n[1]*o],yaw=Math.atan2(-n[0],-n[1]),rows=w.rows,k=rows[0]?.length??0,bw=w.l/Math.max(1,k),H=w.hi-w.floor;if(!k||w.l<1.4||H<3)continue
 const mod=(j,i)=>MODULES[(rows[j]?.charCodeAt(i)??97)-97],flat=/^(blank|small|slide|closed|punch|pipe|tall)$/,names=rows.flatMap(r=>[...r].map(c=>MODULES[c.charCodeAt(0)-97])),sheet=names.some(x=>/curtain|strip|loggia|factory/.test(x))
 // a stack of pipes at the joint between two bays, from the ground floor to the parapet
 if(!sheet&&w.l>2.6&&rnd()<.55){const i=1+Math.floor(rnd()*Math.max(1,k-1)),u=Math.min(w.l/2-.32,i*bw-w.l/2),fits=rows.every((r,j)=>[i-1,i].every(q=>q>=k||flat.test(mod(j,q)))),[x,z]=at(u);if(fits&&H>3.4&&clear(x,w.floor,z,H,1.3)&&open(w,u,w.floor,H)){const c=Math.ceil(H/3.4);for(let q=0;q<c;q++)add('riser',x,w.floor+(c>1?q*(H-3.4)/(c-1):0),z,yaw)}}
 rows.forEach((r,j)=>{const y=w.floor+j*w.h;for(let i=0;i<k;i++){const type=mod(j,i),u=(i+.5)*bw-w.l/2
  if(type==='blank_unit'&&bw>2){const v=u+.1*bw/2+.62,[x,z]=at(v);if(v<w.l/2-.1&&clear(x,y,z,3,1.3)&&open(w,v,y+.4,2))add('duct',x,y+.12,z,yaw)}
  if(type==='blank'&&rnd()<(j?.06:.22)){const v=u+(rnd()-.5)*bw*.5,[x,z]=at(v);if(Math.abs(v)<w.l/2-.3&&clear(x,y,z,2.6,1.3)&&open(w,v,y+.5,2)&&!out.some(p=>Math.hypot(p.pos[0]-x,p.pos[2]-z)<.45&&Math.abs(p.base-y)<3))add('pullbox',x,y+(j?.4:.9),z,yaw)}}
  if(j&&!sheet&&w.l>3&&rnd()<.16){const v=(rnd()-.5)*(w.l-2.6),[x,z]=at(v);if(clear(x,y,z,.5,1.5)&&[-1,-.5,0,.5,1].every(q=>open(w,v+q,y-.12,.1)))add('loom',x,y-.04,z,yaw)}})
 // the roof behind the wall: outlets in the corner, conduits along the parapet
 for(const s of [-1,1]){if(w.l<3||rnd()>.42)continue;const [x,z]=at(s*(w.l/2-.75),-.72),h=all.down(x,w.hi+2,z,4);if(!h||h.normal.y<.99||Math.abs(h.point.y-w.hi)>1.4||!clear(x,h.point.y,z,.3,.8))continue;if([[.25,.25],[-.25,.25],[.25,-.25],[-.25,-.25]].every(([a,b])=>Math.abs((all.down(x+a,h.point.y+1,z+b,2)?.point.y??-9)-h.point.y)<.02)&&!out.some(p=>p.type==='drain'&&Math.hypot(p.pos[0]-x,p.pos[2]-z)<2.5))add('drain',x,h.point.y,z,yaw)}
 if(w.l>5&&rnd()<.4){const v=(rnd()-.5)*(w.l-4.4),[x,z]=at(v,-.62),h=all.down(x,w.hi+2,z,4);if(h&&h.normal.y>.99&&Math.abs(h.point.y-w.hi)<1.4&&clear(x,h.point.y,z,.3,2.2)&&[-1.5,-.75,0,.75,1.5].every(q=>{const [a,b]=at(v+q,-.62);return Math.abs((all.down(a,h.point.y+1,b,2)?.point.y??-9)-h.point.y)<.02}))add('tray',x,h.point.y,z,yaw)}
}
fs.writeFileSync('src/trims.json',JSON.stringify(out));console.log(out.length,'trims',JSON.stringify(count))
