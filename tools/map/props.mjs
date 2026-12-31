// Places street and roof equipment (src/props.json) and the painted course marks (src/marks.json). Run after walls.mjs.
// Positions are a plausible guess, seeded; nothing may stand within reach of the route or in front of a door.
import fs from 'node:fs';import * as T from 'three';import {meshes} from '../check/load.mjs';import {World,solidGeometry,boxGeometry,readBoxes,clearPlant} from '../../src/world.js';import {cells,wallBoxes,MODULES} from '../../src/walls.js';import {SIZE,HUNG} from '../../src/props.js'
const json=f=>JSON.parse(fs.readFileSync(f)),course=json('src/course.json'),street=json('src/street.json'),roofs=json('src/roofs.json'),plan=json('src/facades.json'),bin=fs.readFileSync('public/assets/kit.bin'),kit=clearPlant(readBoxes(bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.length)),course).filter(k=>Math.hypot(k.x,k.z)<150),m=await meshes('public/assets/district.glb'),wall=cells(plan.walls)
const base=[...m.near,...m.ground,...street.solids.map(solidGeometry),...roofs.map(solidGeometry),...course.solids.map(solidGeometry),...kit.map(boxGeometry),...plan.steps.map(boxGeometry),...wallBoxes(wall).map(boxGeometry)],all=new World(base),land=new World(m.ground),city=new World([...m.near,...m.ground])
const r3=v=>Math.round(v*1000)/1000,V=(...a)=>new T.Vector3(...a);let seed=77;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,pick=o=>{let s=0;for(const k in o)s+=o[k];let r=rnd()*s;for(const k in o)if((r-=o[k])<0)return k;return Object.keys(o)[0]}
// The route as a line in space: feet positions, climbs, bars and the wire.
const line=[],put=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=Math.max(1,Math.ceil(l/.5));for(let i=0;i<=n;i++)line.push([0,1,2].map(j=>a[j]+(b[j]-a[j])*i/n))}
{let last=course.checkpoints[0].pos,h=last[1];for(const s of course.path){let to;if(s.to)to=[s.to[0],s.y??h,s.to[1]];else if(s.climb!==undefined){const c=course.climbs[s.climb];put(last,c.base);put(c.base,c.exit);to=c.exit}else if(s.bar!==undefined){const b=course.bars[s.bar];put(last,b.a);to=b.b.map((v,i)=>i===1?b.floor[1]:v);put(b.a,to)}else{const z=course.zips[0];put(last,z.a);put(z.a,[z.b[0],z.b[1]-2.5,z.b[2]]);to=[z.b[0],5,z.b[2]]}put(last,to);last=to;h=to[1]}}
const away=(x,y,z)=>{let d=1e9;for(const p of line)if(Math.abs(p[1]-y)<4)d=Math.min(d,Math.hypot(p[0]-x,p[2]-z));return d}
const out=[],overlap=(x,z,y,r)=>out.some(p=>Math.abs(p.base-y)<3&&Math.hypot(p.pos[0]-x,p.pos[2]-z)<r+Math.hypot(p.size[0],p.size[2])/2+.15),count={}
/** Tests the footprint: level floor, nothing above it, clear of the route. */
function place(type,x,z,yaw,y,gap=1,slope=.1){
 const S=SIZE[type],r=Math.hypot(S[0],S[2])/2;if(away(x,y,z)<r+gap||overlap(x,z,y,r*.8))return false;const c=Math.cos(yaw),s=Math.sin(yaw),hs=[]
 for(const u of [-.5,0,.5])for(const v of [-.5,0,.5]){const px=x+u*(S[0]+.1)*c+v*(S[2]+.06)*s,pz=z-u*(S[0]+.1)*s+v*(S[2]+.06)*c,h=all.down(px,y+Math.max(S[1],1.2)+.3,pz,Math.max(S[1],1.2)+1.2);if(!h||h.normal.y<.95||Math.abs(h.point.y-y)>slope)return false;hs.push(h.point.y)
  for(const a of [0,1.57,3.14,4.71]){const q=all.cast(V(px,h.point.y+Math.min(.5,S[1]/2),pz),V(Math.cos(a),0,Math.sin(a)),.06);if(q&&(u||v)&&type!=='pipes')return false}}
 const b=Math.min(...hs);out.push({type,pos:[r3(x),r3(b+S[1]/2),r3(z)],size:S,yaw:r3(yaw),base:r3(b)});count[type]=(count[type]??0)+1;return true}
// --- streets: along the ground floors of the detailed buildings -------------------------------------------
const entry=c=>/door|shop|shutter|lobby/.test(MODULES[c.m]),floorCells=wall.filter(c=>c.row===0&&c.w<99),doors=floorCells.filter(entry)
for(const w of plan.walls){
 const n=w.n,at=u=>[w.at[0]+n[1]*u,w.at[1]-n[0]*u],yaw=Math.atan2(-n[0],-n[1]);if(w.l<1.6||w.floor-w.lo>1.9)continue;const bw=w.l/w.rows[0].length
 // meters hang on blank stretches
 w.rows[0].split('').forEach((ch,i)=>{const mod=MODULES[ch.charCodeAt(0)-97];if(!/^(blank|small|closed)$/.test(mod)||rnd()>.34)return;const type=rnd()<.6?'gas':'meter',u=(i+(mod==='blank'?.5:.1))*bw-w.l/2,[x,z]=at(u),g=land.down(x+n[0]*.4,w.floor+2,z+n[1]*.4,6);if(!g)return;const y=g.point.y+(type==='gas'?.35:1.25);if(y+.7>w.floor+w.h)return
  for(const h of [0,.6])if(all.cast(V(x+n[0]*.02,y+h,z+n[1]*.02),V(n[0],0,n[1]),1.4))return;if(away(x+n[0]*.2,y,z+n[1]*.2)<1||overlap(x,z,y,.3))return
  out.push({type,pos:[r3(x),r3(y+SIZE[type][1]/2),r3(z)],size:SIZE[type],yaw:r3(yaw),base:r3(y)});count[type]=(count[type]??0)+1})
 for(let u=-w.l/2+.6;u<w.l/2-.5;u+=.7){
  if(rnd()>.62)continue;const [wx,wz]=at(u),type=pick({pots:30,bike:19,beer:7,bags:8,bin:8,scooter:6,postbox:1.2,cabinet:3,hydrant:2.5,cone:5}),S=SIZE[type],o=S[2]/2+.17,x=wx+n[0]*o,z=wz+n[1]*o
  const shut=doors.find(c=>Math.hypot(c.x-x,c.z-z)<S[0]/2+c.w*.5-.05);if(shut&&(MODULES[shut.m]!=='shutter'||!/bike|beer|bags|cone|scooter|bin/.test(type)||rnd()<.45))continue
  const g=land.down(x,w.floor+2,z,7);if(!g||Math.abs(w.floor-g.point.y)>1.9)continue
  const free=all.cast(V(wx+n[0]*.03,g.point.y+.45,wz+n[1]*.03),V(n[0],0,n[1]),9)?.distance??9;if(free<S[2]+2)continue // leave the lane passable
  place(type,x,z,yaw+(rnd()-.5)*.08,g.point.y,1.15,.13)
 }
}
// lane poles, mirrors and guard rails
const poles=[];for(const w of plan.walls){if(w.l<4||poles.length>=22)continue;const n=w.n,u=w.l/2-.35,x=w.at[0]+n[1]*u+n[0]*.32,z=w.at[1]-n[0]*u+n[1]*.32,yaw=Math.atan2(-n[0],-n[1]),g=land.down(x,w.floor+2,z,7);if(!g||x>25.5&&x<40&&z<0)continue
 if(poles.some(p=>Math.hypot(p[0]-x,p[2]-z)<15)||doors.some(c=>Math.hypot(c.x-x,c.z-z)<c.w/2+.2)||(all.cast(V(x+n[0]*.3,g.point.y+1,z+n[1]*.3),V(n[0],0,n[1]),9)?.distance??9)<2.2)continue
 if(all.cast(V(x,g.point.y+.3,z),V(0,1,0),9))continue;if(line.some(p=>Math.hypot(p[0]-x,p[2]-z)<2.4))continue
 if(place('pole',x,z,yaw,g.point.y,1.4,.15))poles.push([x,g.point.y,z,yaw])}
const wires=[],why={};for(let i=0;i<poles.length;i++){const near=poles.map((p,j)=>[Math.hypot(p[0]-poles[i][0],p[2]-poles[i][2]),j]).filter(q=>q[1]>i&&q[0]<42).sort((a,b)=>a[0]-b[0]).slice(0,2);for(const [d,j] of near){const a=V(poles[i][0],poles[i][1]+8.4,poles[i][2]),b=V(poles[j][0],poles[j][1]+8.4,poles[j][2]),dir=b.clone().sub(a).normalize();const sag=a.clone().lerp(b,.5).setY((a.y+b.y)/2-.02*d);if(all.cast(a,sag.clone().sub(a).normalize(),d/2)||all.cast(sag,b.clone().sub(sag).normalize(),d/2-.2)){why.cut=(why.cut??0)+1;continue}
  let ok=true;for(let t=0;t<=1;t+=.05){const p=a.clone().lerp(b,t);if(line.some(q=>Math.hypot(q[0]-p.x,q[2]-p.z)<2&&Math.abs(q[1]+1-p.y)<3.2))ok=false}if(!ok)why.route=(why.route??0)+1;if(ok)wires.push([a.toArray().map(r3),b.toArray().map(r3)])}}
for(const [x,z,yaw] of [[24.4,-9.6,1.4],[24.9,4.6,2.2]])place('mirror',x,z,yaw,land.down(x,9,z,8)?.point.y??5,.9)
// --- roofs: upward faces of the buildings around the route -----------------------------------------------
const tall=(x,z)=>{const h=city.down(x,70,z,70),g=land.down(x,70,z,75);return h&&g&&h.point.y-g.point.y>3?{y:h.point.y,h:h.point.y-g.point.y,n:h.normal}:null}
for(let gx=-72;gx<=62;gx+=2.3)for(let gz=-66;gz<=66;gz+=2.3){
 const x=gx+(rnd()-.5)*1.2,z=gz+(rnd()-.5)*1.2,dense=rnd();if(Math.hypot(x+5,z)>78||dense>.36)continue;const q=tall(x,z);if(!q||q.n.y<.99||q.y>48)continue
 const wallNear=plan.walls.reduce((b,w)=>{const d=Math.hypot(w.at[0]-x,w.at[1]-z);return d<b[0]?[d,w]:b},[1e9,null])[1],a=wallNear?Math.atan2(-wallNear.n[0],-wallNear.n[1]):0,yaw=a+Math.floor(rnd()*4)*Math.PI/2
 const type=q.h<9?pick({ac:22,antenna:12,laundry:5,dish:9,solar:12,shed:6,vent:9,plants:10,skylight:6,hatch:4}):pick({vrf:22,pipes:15,exhaust:11,doghouse:10,hatch:7,cubicle:7,pump:6,vent:12,ac2:8,skylight:5,shed:4,tank:5,solar:6})
 const n=type==='vrf'?1+Math.floor(rnd()*3):1;for(let i=0;i<n;i++)place(type,x+Math.cos(yaw)*i*1.12,z-Math.sin(yaw)*i*1.12,yaw,q.y,type==='antenna'?1.6:1.9,.03)
}
// --- marks ---------------------------------------------------------------------------------------------
// up: climb here; grab: edge to catch; step: walk on it; stop: do not go this way. Vault and slide keep the yellow-black tape of the models.
const full=new World([...base,...out.filter(p=>!HUNG.has(p.type)).map(solidGeometry)]),marks=[],mark=(kind,a,b,n,w)=>marks.push({kind,a:a.map(r3),b:b.map(r3),n:n.map(r3),w})
const drop=(x,y,z)=>{const h=full.down(x,y+1.6,z,30);return h?h.point.y:-99}
/** Tape along a roof edge: finds the edge line around a point, and follows it to both sides. */
function edge(kind,p,d,y,half=1.3){ // p a point beyond the edge, d the direction that leads back onto the roof
 const h=full.cast(V(p[0],y-.12,p[1]),V(d[0],0,d[1]),2.5);if(!h||Math.abs(h.normal.y)>.2)return false;const n=[h.normal.x,h.normal.z],l=Math.hypot(...n);n[0]/=l;n[1]/=l;const t=[n[1],-n[0]],c=[h.point.x,h.point.z];let lo=0,hi=0
 for(const s of [-1,1])for(let u=.1;u<=half;u+=.1){const x=c[0]+t[0]*u*s-n[0]*.07,z=c[1]+t[1]*u*s-n[1]*.07;if(Math.abs(drop(x,y,z)-y)>.04)break;const f=full.cast(V(c[0]+t[0]*u*s+n[0]*.3,y-.12,c[1]+t[1]*u*s+n[1]*.3),V(-n[0],0,-n[1]),.4);if(!f||Math.abs(f.distance-.3)>.04)break;if(s<0)lo=u;else hi=u}
 if(lo+hi<.5)return false;const at=u=>[c[0]+t[0]*u,c[1]+t[1]*u],A=at(-lo),B=at(hi),e=.012
 mark(kind,[A[0]-n[0]*.055,y+e,A[1]-n[1]*.055],[B[0]-n[0]*.055,y+e,B[1]-n[1]*.055],[0,1,0],.11);mark(kind,[A[0]+n[0]*e,y-.075,A[1]+n[1]*e],[B[0]+n[0]*e,y-.075,B[1]+n[1]*e],[n[0],0,n[1]],.15);return true}
for(const c of course.climbs){const o=c.type==='wall'?.75:.62,x=c.base[0]+c.n[0]*o,z=c.base[2]+c.n[1]*o,h=full.down(x,c.base[1]+1,z,2);if(h&&h.normal.y>.95)mark('up',[x+c.n[0]*.45,h.point.y+.012,z+c.n[1]*.45],[x-c.n[0]*.45,h.point.y+.012,z-c.n[1]*.45],[0,1,0],Math.min(1.2,c.width+.3))}
const N=course.path,pos=s=>s.to??(s.bar!==undefined?[course.bars[s.bar].a[0],course.bars[s.bar].a[2]]:s.climb!==undefined?[course.climbs[s.climb].base[0],course.climbs[s.climb].base[2]]:null),done={grab:0,stop:0}
for(let i=0;i<N.length-1;i++){const a=N[i].to,b=pos(N[i+1]);if(!a||!b)continue;let l=Math.hypot(b[0]-a[0],b[1]-a[1]);const d=[(b[0]-a[0])/l,(b[1]-a[1])/l]
 if(N[i].jump&&N[i+1].to){let y=drop(a[0],20,a[1]);y=N[i].y??N[i-1]?.y??y;let gone=false,peak=null // landing edge
  for(let t=0;t<=l+.6;t+=.05){const x=a[0]+d[0]*t,z=a[1]+d[1]*t,h=drop(x,Math.max(y,N[i+1].y??y)+.6,z);if(!gone){if(h<y-1.5)gone=true}else if(h>y-2.6&&h>-90){peak=[x,z,h];break}}
  if(!peak)console.log('no landing edge',i);if(peak&&!edge('grab',[peak[0]-d[0]*.6,peak[1]-d[1]*.6],d,peak[2]))console.log('edge not found',i,peak);else done.grab++}
 // straight on past a bend: a deep edge that is not the way
 const p=N[i-1]?.to;if(p&&(N[i].y??0)>8){const k=Math.hypot(a[0]-p[0],a[1]-p[1]),e=[(a[0]-p[0])/k,(a[1]-p[1])/k];if(k>1.5&&e[0]*d[0]+e[1]*d[1]<.8){let y=drop(a[0],N[i].y,a[1]);for(let t=.2;t<8;t+=.05){const x=a[0]+e[0]*t,z=a[1]+e[1]*t,h=drop(x,y+1.2,z);if(h<y-2.6){if(course.climbs.some(c=>Math.hypot(c.base[0]-x,c.base[2]-z)<3.2))break;if(edge('stop',[x+e[0]*.3,z+e[1]*.3],[-e[0],-e[1]],y,1.6))done.stop++;break}if(Math.abs(h-y)>1.4)break;y=h}}}
}
for(const s of course.solids)if(/beam|plank|podium/.test(s.style)){const [X,H,Z]=s.size,c=Math.cos(s.yaw),q=Math.sin(s.yaw),top=s.pos[1]+H/2+.036,at=(u,v)=>[s.pos[0]+u*c+v*q,top,s.pos[2]-u*q+v*c];if(s.style==='podium')continue;const w=.045;if(X>=Z)for(const v of [-Z/2+w,Z/2-w])mark('step',at(-X/2+.05,v),at(X/2-.05,v),[0,1,0],.05);else for(const u of [-X/2+w,X/2-w])mark('step',at(u,-Z/2+.05),at(u,Z/2-.05),[0,1,0],.05)}
fs.writeFileSync('src/props.json',JSON.stringify({props:out,wires}));fs.writeFileSync('src/marks.json',JSON.stringify(marks));console.log(out.length,'props',JSON.stringify(count),'poles',poles.length,'wires',wires.length,why,'marks',marks.length,done)
