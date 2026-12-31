// Every lamp of the district in one list: the light bake, the haze and the lamp posts read the same data.
import {MODULES} from './walls.js'
const WARM=[1,.74,.45],COOL=[.75,.9,1]
export const standAt=p=>{const a=p.yaw+Math.PI/2;return [p.pos[0]+Math.sin(a)*1.7,p.pos[2]+Math.cos(a)*1.7]}
/** Seeded choice of the shops that are still open. */
export const open=c=>MODULES[c.m]==='shop'&&(Math.imul(c.seed*7+Math.round(c.x*3)+Math.round(c.z*5),2654435761)>>>24)<170
/** Site lamps that make the way over the roofs readable. */
export function workLights(c){
 const L=[],add=(x,y,z,color,power,r=9,air=false)=>L.push({pos:[x,y,z],color,power,r,air})
 for(const k of c.climbs){const o=k.type==='wall'?1.6:1.1;add(k.base[0]+k.n[0]*o,k.base[1]+1.8,k.base[2]+k.n[1]*o,WARM,6);if(k.height>5)add(k.base[0]+k.n[0]*o,k.base[1]+k.height-.6,k.base[2]+k.n[1]*o,WARM,6)}
 c.checkpoints.forEach((p,i)=>{if(!i)return;const high=i===6||i===7,[x,z]=high?[p.pos[0],p.pos[2]]:standAt(p);add(x+(p.pos[0]-x)*.25,p.pos[1]+2.4,z+(p.pos[2]-z)*.25,WARM,high?6:15,11,!high)})
 for(const b of c.bars)add((b.a[0]+b.b[0])/2,b.a[1]+.3,(b.a[2]+b.b[2])/2,COOL,6)
 add(8,14.6,22,WARM,10);add(16,16.8,31.6,COOL,9);add(36,43.4,30,WARM,16,12);add(40.4,47.6,28.2,[1,.12,.06],14,12,true);add(-24,13.4,-8,COOL,9);add(-28,13.4,26,COOL,10);return L
}
/** Lane poles, open shops and door lamps. */
export function houseLights(cells,props){
 const L=[],at=(c,u,y,o)=>[c.x+c.n[1]*u+c.n[0]*o,c.y-c.h/2+y,c.z-c.n[0]*u+c.n[1]*o]
 for(const p of props)if(p.type==='pole'){const s=Math.sin(p.yaw),c=Math.cos(p.yaw);L.push({pos:[p.pos[0]-s*1.05,p.base+4.95,p.pos[2]-c*1.05],color:[1,.8,.55],power:17,r:12,air:true})}
 for(const c of cells){if(c.row)continue;if(open(c))L.push({pos:at(c,0,1.7,.9),color:[1,.72,.42],power:9,r:8,air:true});else if(MODULES[c.m]==='door')L.push({pos:at(c,-.05*c.w+.78,1.8,.32),color:[1,.74,.46],power:2.2,r:6,air:false})}
 return L
}
/** The baked volume: metres, one texel per cell; light is stored as sqrt(value/RANGE). */
export const GRID={min:[-72,3,-92],cell:[1,1.5,1],size:[136,32,160],range:16}
