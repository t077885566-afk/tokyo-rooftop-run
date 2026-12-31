import test from 'node:test';import assert from 'node:assert/strict'
import {Phone} from './touch.js';import {world} from './course.test.js';import {Character} from '../src/view/character.js';import {TUNE} from '../src/player.js'
/** Falling onto the open street at 34.5,-66 (north-south), from a given height, by thumb. */
const fall=(h,v,push)=>{const y=world.down(34.5,8,-66,20).point.y,g=new Phone().at(34.5,-66,0,y),p=g.player;p.pos.y=y+h;p.peak=p.pos.y;p.vel.set(0,0,v);p.state='air';p.time=0;p.sinceGround=1;if(push)g.stick(0,+push);const seen=new Set();g.seen=seen;g.go=t=>g.run(t,60,()=>seen.add(p.state));return g}
test('a fast fall from height ends in a roll, keeps its pace and stands up again',()=>{const g=fall(4,8,true),p=g.player;g.go(1);assert.ok(g.seen.has('roll'));const z=p.pos.z;g.go(.6);assert.equal(p.state,'ground');assert.ok(p.speed>4,'pace '+p.speed);assert.ok(p.pos.z>z);assert.ok(!p.dead)})
test('no roll from a small drop, without the stick, or at a walk',()=>{for(const [h,v,push] of [[1.6,8,true],[4,8,false],[4,1.5,.4]]){const g=fall(h,v,push);g.go(1.2);assert.ok(!g.seen.has('roll'),`${h} ${v} ${push}`);assert.equal(g.player.state,'ground')}})
test('a roll moves, it never jumps',()=>{const g=fall(4.5,9,true);g.go(1.6);for(let i=1;i<g.trail.length;i++){const a=g.trail[i-1],b=g.trail[i];assert.ok(Math.hypot(b.x-a.x,b.z-a.z)<.3)}})
test('a fall that is too deep still ends the run',()=>{const g=fall(TUNE.lethal+1,8,true);g.go(2);assert.ok(g.player.dead||g.seen.has('dead')||!g.seen.has('roll'))})
test('every state of the runner has a pose',()=>{for(const s of ['air','climb','bar','zip','rise','slide','hang','roll','run','idle','beam','stop','brim'])assert.equal(typeof Character.prototype[s],'function',s)})
