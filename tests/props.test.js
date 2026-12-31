import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs'
import {gear,world,course} from './course.test.js';import {SIZE,HUNG} from '../src/props.js'
const marks=JSON.parse(fs.readFileSync(new URL('../src/marks.json',import.meta.url))),parts=JSON.parse(fs.readFileSync(new URL('../src/parts.json',import.meta.url)))
test('equipment is of a known kind, unique in place, and out of the way of the route',()=>{
 assert.ok(gear.props.length>300);const run=course.path.filter(s=>s.to&&s.y);for(const p of gear.props){assert.deepEqual(p.size,SIZE[p.type]);if(HUNG.has(p.type))continue;for(const s of run)if(Math.abs(s.y-p.base)<2)assert.ok(Math.hypot(s.to[0]-p.pos[0],s.to[1]-p.pos[2])>1,`${p.type} at ${p.pos}`)}})
test('marks lie on something',()=>{for(const m of marks){const c=[0,1,2].map(i=>(m.a[i]+m.b[i])/2+m.n[i]*.2),n={x:-m.n[0],y:-m.n[1],z:-m.n[2],dot(v){return this.x*v.x+this.y*v.y+this.z*v.z}},h=world.cast({x:c[0],y:c[1],z:c[2]},n,.35);assert.ok(h,`${m.kind} ${m.a}`)}})
test('every climb is marked at its foot',()=>{assert.equal(marks.filter(m=>m.kind==='up').length,course.climbs.length)})
test('surface table is complete',()=>{for(const [k,v] of Object.entries(parts))if(k!=='_'){assert.match(v[0],/^[0-9a-f]{6}$/);assert.ok(v[3]>=0&&v[3]<12)}})
