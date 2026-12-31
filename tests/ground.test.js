import test from 'node:test';import assert from 'node:assert/strict'
import {meshes} from '../tools/check/load.mjs';import {World} from '../src/world.js';import {Player,TUNE} from '../src/player.js';import {world,course} from './course.test.js'
const m=await meshes(new URL('../public/assets/district.glb',import.meta.url).pathname),land=new World(m.ground),top=(x,z)=>land.down(x,120,z,200)?.point.y
test('there is ground everywhere, on a 0.75 m grid and across the tile seams, to beyond the fence',()=>{for(let z=-200;z<200;z+=.37)for(let x=-97.6;x<-97.1;x+=.02)assert.ok(top(x,z)!==undefined,`crack at ${x},${z}`);const R=TUNE.edge+20;let miss=[];for(let x=-R;x<=R;x+=.75)for(let z=-R;z<=R;z+=.75)if(Math.hypot(x,z)<R&&top(x+.013,z+.017)===undefined)miss.push([x,z]);assert.equal(miss.length,0,`holes at ${JSON.stringify(miss.slice(0,5))}`)})
test('runners let loose in every direction never fall out of the world',()=>{
 let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,lost=[];let far=0,n=0
 for(let b=0;b<140;b++){const a=rnd()*6.283,r=Math.sqrt(rnd())*(TUNE.edge-5);let x=Math.cos(a)*r,z=Math.sin(a)*r;const h=world.down(x,120,z,200);if(!h)assert.fail(`nothing below ${x},${z}`);n++
  const p=new Player(world,course);p.pos.set(x,h.point.y+.1,z);p.peak=p.pos.y;let dir=rnd()*6.283,next=0
  for(let t=0;t<24;t+=1/60){if(t>next){dir+=(rnd()-.5)*2.4;next=t+.8+rnd()*2}p.update(1/60,{move:{x:Math.sin(dir),z:Math.cos(dir)},up:0,side:0,sprint:true,jump:rnd()<.012,crouch:false});p.events.length=0;const q=Math.hypot(p.pos.x,p.pos.z);far=Math.max(far,q);if(p.lost||p.pos.y<(top(p.pos.x,p.pos.z)??99)-.7){lost.push([b,...p.pos.toArray().map(v=>+v.toFixed(1))]);break}p.dead=false}}
 assert.ok(n>100&&far<=TUNE.edge+.01);assert.equal(lost.length,0,JSON.stringify(lost.slice(0,8)))})
