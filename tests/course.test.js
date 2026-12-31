import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs'
import {meshes} from '../tools/check/load.mjs';import {World,solidGeometry,boxGeometry,readBoxes,clearPlant} from '../src/world.js'
import {cells,wallBoxes} from '../src/walls.js'
import {solidProp} from '../src/props.js'
import {Player} from '../src/player.js';import {Runner} from '../src/runner.js'
export const course=JSON.parse(fs.readFileSync(new URL('../src/course.json',import.meta.url)))
const bin=fs.readFileSync(new URL('../public/assets/kit.bin',import.meta.url)),kit=clearPlant(readBoxes(bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.length)),course)
const m=await meshes(new URL('../public/assets/district.glb',import.meta.url).pathname)
const street=JSON.parse(fs.readFileSync(new URL('../src/street.json',import.meta.url))),roofs=JSON.parse(fs.readFileSync(new URL('../src/roofs.json',import.meta.url)))
export const plan=JSON.parse(fs.readFileSync(new URL('../src/facades.json',import.meta.url)))
export const gear=JSON.parse(fs.readFileSync(new URL('../src/props.json',import.meta.url)))
export const world=new World([...street.solids.map(solidGeometry),...roofs.map(solidGeometry),...m.near,...wallBoxes(cells(plan.walls)).map(boxGeometry),...plan.steps.map(boxGeometry),...gear.props.filter(solidProp).map(solidGeometry),...m.ground,...course.solids.map(solidGeometry),...kit.filter(k=>k.kind!==4&&k.h>.12&&Math.min(k.l,k.d)>.06&&Math.hypot(k.x,k.z)<150).map(boxGeometry)])
function play(limit=240,log=false){
 const p=new Player(world,course),r=new Runner(course),dt=1/120;let t=0,stuck=0,last=-1,deaths=0,jump=false;const splits=[]
 for(;t<limit;t+=dt){const q=r.input(p);p.update(dt,q);p.events.length=0
  if(r.i!==last){splits.push([t.toFixed(1),last,p.state,p.pos.toArray().map(v=>+v.toFixed(1)).join()]);last=r.i;stuck=0}else stuck+=dt
  if(p.dead||stuck>14){return {done:false,t,at:r.i,step:course.path[r.i],pos:p.pos.toArray(),state:p.state,dead:p.dead,splits}}
  if(r.i>=course.path.length)return {done:true,t,splits}}
 return {done:false,t,at:r.i,splits}
}
test('the runner finishes the whole course without a fall',()=>{const r=play();if(!r.done)console.log(r.splits.slice(-6),{...r,splits:0});else console.log('lap',r.t.toFixed(1),'s');assert.ok(r.done)})
test('checkpoints stand on solid ground with headroom',()=>{for(const c of course.checkpoints){const h=world.down(c.pos[0],c.pos[1]+1,c.pos[2],3);assert.ok(h,c.name);assert.ok(Math.abs(h.point.y-c.pos[1])<.35,c.name+' '+h.point.y+' '+c.pos[1])}})
