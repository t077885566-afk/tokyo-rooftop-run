// Lays out the street surface: kerbs, gutters, covers, drains, markings and patches.
// Carriageway outlines come from PLATEAU (data/roadmap.webp). The kerb line in front of the shops, all
// markings, covers and patches are plausible inventions, not a survey. Writes src/road.json for Blender
// and public/assets/ground.webp for the ground shader.
import fs from 'node:fs';import sharp from 'sharp';import {meshes} from '../check/load.mjs';import {World} from '../../src/world.js'
const MAP=336,SIZE=2048,world=new World((await meshes('public/assets/district.glb')).ground),{data}=await sharp('data/roadmap.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true})
const val=(x,z,c)=>{const X=(x/MAP+1)/2*SIZE-.5,Y=(z/MAP+1)/2*SIZE-.5,a=Math.floor(X),b=Math.floor(Y),f=X-a,g=Y-b,q=(i,j)=>data[(j*SIZE+i)*4+c];return (((q(a,b)*(1-f)+q(a+1,b)*f)*(1-g)+(q(a,b+1)*(1-f)+q(a+1,b+1)*f)*g)/255-.50196)*12}
const ground=(x,z)=>world.down(x,30,z,60)?.point.y??null,r3=v=>Math.round(v*1000)/1000
let seed=20261231;const rnd=()=>(seed=(Math.imul(seed,48271)>>>0)%2147483647)/2147483647
// --- main street: centre line from the map, smoothed ---------------------------------
const Z0=-93,Z1=-13.5,rows=[];for(let z=Z0;z<=Z1;z+=.5){let a=null,b=null;for(let x=24;x<44;x+=.05){if(val(x,z,0)>0){a??=x;b=x}}rows.push([z,a,b])}
const smooth=(f,n=14)=>rows.map((_,i)=>{let s=0,k=0;for(let j=-n;j<=n;j++){const r=rows[Math.max(0,Math.min(rows.length-1,i+j))];s+=f(r);k++}return s/k}),side=smooth(r=>r[2],24),mid=side.map((_,i)=>{let a=0,k=0;for(let j=-16;j<=16;j++){a+=side[Math.max(0,Math.min(side.length-1,i+j))];k++}return a/k-4.72}),pick=(arr,z)=>{const t=Math.max(0,Math.min(rows.length-1.001,(z-Z0)*2)),i=Math.floor(t);return arr[i]+(arr[i+1]-arr[i])*(t-i)}
const C=z=>pick(mid,z),kerb=z=>C(z)-2.55,east=z=>C(z)+4.25,lane=[east(-50)-kerb(-50)]
const P=(x,z)=>{const y=ground(x,z);return [r3(x),y===null?null:r3(y),r3(z)]},line=(f,a,b,step=1)=>{const o=[];for(let z=a;z<b;z+=step)o.push(P(f(z),z));o.push(P(f(b),b));return o.filter(p=>p[1]!==null)}
const out={kerbs:[],gutters:[],lines:[],marks:[],covers:[],drains:[],patches:[],tactile:[],zebra:[]}
// Side lanes meet the shop side here: the kerb drops and ends.
const lanes=[];for(let z=Z0,open=null;z<=Z1;z+=.25){const o=val(26.2,z,0)>.3&&z>-80;if(o&&open===null)open=z;if(!o&&open!==null){lanes.push([open-.6,z+.6]);open=null}}
const runs=[];let a=-79.2;for(const [p,q] of lanes){if(p>a)runs.push([a,p]);a=q}if(a<-15.2)runs.push([a,-15.2]);for(const [p,q] of runs)if(q-p>1.5)out.kerbs.push(line(kerb,p,q,.8))
// --- control map for the shader: carve the footway in front of the shops --------------
const px=Buffer.from(data),put=(i,c,v)=>px[i+c]=Math.max(0,Math.min(255,Math.round((v/12+.50196)*255)))
for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){const X=((x+.5)/SIZE*2-1)*MAP,Z=((y+.5)/SIZE*2-1)*MAP;if(X<18||X>48||Z<-100||Z>-6)continue;const i=(y*SIZE+x)*4,z=Math.max(-92,Math.min(-14,Z)),k=X-kerb(z);let strip=-9;for(const [p,q] of runs)strip=Math.max(strip,Math.min(Z-p,q-Z));const walk=Math.min(-k,strip,X-26.3+Math.max(0,(-Z-60)*.06));if(walk>-6){put(i,1,walk);if(walk>-1.5)put(i,0,Math.min(val(X,Z,0),-walk))}
 const e=east(z)+.42-X;if(Z>-92&&Z<-14&&X>C(z))put(i,0,Math.min(6,Math.max(val(X,Z,0),-6),e))}
await sharp(px,{raw:{width:SIZE,height:SIZE,channels:4}}).webp({lossless:true}).toFile('public/assets/ground.webp')
// --- gutters: L-shaped concrete blocks along every other road edge ----------------------
{ // contour of the distance field at 0.2 m, traced with marching squares
 const S=.4,x0=-72,z0=-95,w=Math.ceil(146/S),h=Math.ceil(158/S),iso=.22,g=new Float32Array((w+1)*(h+1));for(let j=0;j<=h;j++)for(let i=0;i<=w;i++)g[j*(w+1)+i]=val(x0+i*S,z0+j*S,0)-iso
 const segs=[];for(let j=0;j<h;j++)for(let i=0;i<w;i++){const v=[g[j*(w+1)+i],g[j*(w+1)+i+1],g[(j+1)*(w+1)+i+1],g[(j+1)*(w+1)+i]],c=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]],e=[];for(let k=0;k<4;k++){const p=v[k],q=v[(k+1)%4];if(p>0!==q>0){const t=p/(p-q),A=c[k],B=c[(k+1)%4];e.push([A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,p>0])}}if(e.length===2)segs.push(e[0][2]?[e[0],e[1]]:[e[1],e[0]])}
 const key=p=>p[0].toFixed(3)+','+p[1].toFixed(3),next=new Map(segs.map(s=>[key(s[0]),s])),ends=new Set(segs.map(s=>key(s[1]))),used=new Set();const chains=[]
 for(const s of [...segs.filter(s=>!ends.has(key(s[0]))),...segs]){if(used.has(s))continue;const c=[s[0]];let n=s;while(n&&!used.has(n)){used.add(n);c.push(n[1]);n=next.get(key(n[1]))}if(c.length>12)chains.push(c.map(p=>[x0+p[0]*S,z0+p[1]*S]))}
 for(let c of chains){for(let k=0;k<14;k++)c=c.map((p,i)=>i&&i<c.length-1?[(c[i-1][0]+p[0]*2+c[i+1][0])/4,(c[i-1][1]+p[1]*2+c[i+1][1])/4]:p)
  const o=[c[0]];let d=0;for(let i=1;i<c.length;i++){d+=Math.hypot(c[i][0]-c[i-1][0],c[i][1]-c[i-1][1]);if(d>=.8){o.push(c[i]);d=0}}
  let run=[];const flush=()=>{if(run.length>3)out.gutters.push(run);run=[]};for(const [x,z] of o){const main=z>-94&&z<-13.6&&x>25.9;if(main){flush();continue}const y=ground(x,z);if(y===null){flush();continue}run.push([r3(x),r3(y),r3(z)])}flush()}
}
out.gutters.push(line(z=>east(z)+.02,-92,-15,1).reverse())
// --- markings ---------------------------------------------------------------------------
const ribbon=(f,p,q,w=.15)=>out.lines.push({w,pts:line(f,p,q,1)})
ribbon(z=>east(z)-.5,-92,-24.4);for(const [p,q] of runs)ribbon(z=>kerb(z)+.42,Math.max(p,-79),Math.min(q,-24.4))
ribbon(z=>east(z)-.5,-19.2,-15);
const band=(z,w,a=.42,b=-.5)=>{const pts=[];for(let x=kerb(z)+a;x<=east(z)+b+.01;x+=.7)pts.push(P(x,z));pts.push(P(east(z)+b,z));out.lines.push({w,pts})}
const cross=z=>{for(let x=kerb(z)+.75;x<east(z)-.8;x+=.9)out.zebra.push({pts:[P(x+.225,z-1.7),P(x+.225,z-.85),P(x+.225,z),P(x+.225,z+.85),P(x+.225,z+1.7)],w:.45})};cross(-21.8)
band(-25.2,.3);out.marks.push({name:'tomare',at:P(C(-28.6)+1.85,-28.6),w:1.9,l:4.4,yaw:0});out.marks.push({name:'speed30',at:P(C(-46)+1.9,-46),w:1.9,l:3.6,yaw:0},{name:'speed30',at:P(C(-84)+1.9,-84),w:1.9,l:3.6,yaw:0})
for(const [x,z] of [[26.4,-32.9],[25.8,-54.1],[26.6,-11.6]])if(ground(x,z)!==null)out.marks.push({name:'tomare',at:P(x-1.8,z),w:1.5,l:2.6,yaw:Math.PI/2+.08})
out.tactile.push({at:P(kerb(-21.8)-.34,-21.8),w:.6,l:3.0},{at:P(east(-21.8)+.8,-21.8),w:.6,l:3.0})
// --- covers and drains ---------------------------------------------------------------------
for(const [dx,z,d,t] of [[1.5,-79,.66,'sewer'],[1.35,-58.5,.66,'sewer'],[1.45,-39.5,.66,'sewer'],[1.3,-18.6,.66,'sewer'],[-1.2,-67.5,.44,'water'],[-1.35,-49.2,.24,'valve'],[-1.35,-48.7,.24,'valve'],[3.0,-54,.44,'water'],[-1.6,-30.4,.6,'cable'],[2.8,-72.5,.24,'valve'],[2.6,-35,.44,'hydrant']])out.covers.push({at:P(C(z)+dx,z),d,type:t})
for(const [x,z,d,t] of [[-12,-14.4,.6,'sewer'],[8,-12.6,.44,'water'],[-34.6,8.2,.6,'sewer'],[-22,8.9,.44,'water'],[-9,11,.6,'sewer'],[12,-9.8,.24,'valve'],[-30,-35.6,.6,'sewer'],[-4,-33.8,.44,'water'],[3,11.8,.6,'sewer'],[20,-9.3,.6,'sewer']]){if(val(x,z,0)<.35)continue;out.covers.push({at:P(x,z),d,type:t})}
for(const z of [-88,-76,-64,-52,-40,-28.5,-17])out.drains.push({at:P(east(z)-.0,z),yaw:0,l:.9,w:.4});for(const z of [-71.5,-56.6,-44.6,-35.5,-23.8])if(runs.some(([p,q])=>z>p&&z<q))out.drains.push({at:P(kerb(z)+.24,z),yaw:0,l:.5,w:.36})
for(const g of out.gutters.slice(0,-1)){let d=4+rnd()*6;for(let i=1;i<g.length;i++){d-=Math.hypot(g[i][0]-g[i-1][0],g[i][2]-g[i-1][2]);if(d<0){d=11+rnd()*7;out.drains.push({at:g[i],yaw:r3(Math.atan2(g[i][0]-g[i-1][0],g[i][2]-g[i-1][2])),l:.6,w:.34})}}}
// --- repairs: trenches along the pipes and squares around the covers --------------------------
const patch=(x,z,w,l,yaw,tone)=>{const n=Math.max(1,Math.round(l/1.2)),pts=[];for(let i=0;i<=n;i++)for(const s of [-.5,.5]){const u=s*w,v=(i/n-.5)*l;pts.push(P(x+u*Math.cos(yaw)+v*Math.sin(yaw),z-u*Math.sin(yaw)+v*Math.cos(yaw)))}if(pts.every(p=>p[1]!==null))out.patches.push({pts,w,l,tone})}
const slope=z=>Math.atan2(C(z+2)-C(z-2),4);patch(C(-49)+2.0,-49,.8,17,slope(-49),.72);patch(C(-72)-.6,-72,1.1,7.5,slope(-72),1.25);patch(C(-33.5)+2.1,-33.5,2.2,3.4,slope(-33),.66);patch(C(-61)+.6,-61,4.2,.75,slope(-61),.8);patch(C(-41)+1.45,-39.5,1.35,1.4,slope(-40),.62);patch(C(-86)-.5,-86,1.9,5,slope(-86),.7);patch(-25,-14.0,1.0,9,Math.PI/2-.08,.75);patch(-29,8.4,1.1,8,Math.PI/2-.07,1.2)
// Which side of each gutter the carriageway lies on (+1: to the left when walking along it).
out.gutters=out.gutters.map(pts=>{let v=0;for(let i=1;i<pts.length;i++){const [a,,b]=pts[i-1],[c,,d]=pts[i],l=Math.hypot(c-a,d-b)||1,nx=(d-b)/l,nz=-(c-a)/l,x=(a+c)/2,z=(b+d)/2;v+=val(x+nx*.6,z+nz*.6,0)-val(x-nx*.6,z-nz*.6,0)}return {side:v>0?1:-1,pts}})
fs.writeFileSync('src/road.json',JSON.stringify(out));// The paved strip along a wall is left out where it would lie on the carriageway, the footway or a neighbour.
const homes=new World((await meshes('public/assets/district.glb')).near),F=JSON.parse(fs.readFileSync('src/foundations.json'));let strips=0
for(const e of F){const L=Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1]);delete e.strip;let ok=L>.8;for(const t of [.05,.5,.95]){const x=e.a[0]+(e.b[0]-e.a[0])*t+e.n[0]*.5,z=e.a[1]+(e.b[1]-e.a[1])*t+e.n[1]*.5;if(val(x,z,0)>-.05||x>26&&x<34&&z>-80&&z<-12||homes.down(x,90,z,120))ok=false}if(ok){e.strip=1;strips++}}
fs.writeFileSync('src/foundations.json',JSON.stringify(F));console.log('wall bases',F.length,'with paved strip',strips)
const len=g=>g.reduce((s,p,i)=>i?s+Math.hypot(p[0]-g[i-1][0],p[2]-g[i-1][2]):0,0)
console.log('carriageway',lane[0].toFixed(1),'m; kerb runs',runs.map(r=>r.map(v=>v.toFixed(1)).join('..')).join(' '),'; gutters',out.gutters.length,out.gutters.reduce((s,g)=>s+len(g.pts),0).toFixed(0),'m; covers',out.covers.length,'drains',out.drains.length)
