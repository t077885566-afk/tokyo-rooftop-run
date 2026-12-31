// node tools/check/trace.mjs <from step> : prints the runner's track from that step on.
import fs from 'node:fs';process.env.TRACE='1';const {world,course}=await import('../../tests/course.test.js');const {Player}=await import('../../src/player.js');const {Runner}=await import('../../src/runner.js')
const p=new Player(world,course),r=new Runner(course),from=+process.argv[2]||0,to=+process.argv[3]||from+2;let t=0
for(let i=0;i<120*200;i++){t+=1/120;p.update(1/120,r.input(p));for(const e of p.events)if(r.i>=from)console.log('  T',e.type,e.kind??'',e.drop??'');p.events.length=0;if(r.i>=from&&i%12===0)console.log('T',t.toFixed(1),r.i,p.state,p.pos.toArray().map(v=>v.toFixed(2)).join(),p.vel.toArray().map(v=>v.toFixed(1)).join());if(r.i>to||p.dead)break}
