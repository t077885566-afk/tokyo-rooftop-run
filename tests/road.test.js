import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs'
import {world,course} from './course.test.js';import {summary} from '../src/bench.js'
const road=JSON.parse(fs.readFileSync(new URL('../src/road.json',import.meta.url))),street=JSON.parse(fs.readFileSync(new URL('../src/street.json',import.meta.url)))
test('street parts lie on the ground, not above or below it',()=>{
 const pts=[...road.kerbs.flat(),...road.gutters.flatMap(g=>g.pts),...road.lines.flatMap(l=>l.pts),...road.zebra.flatMap(z=>z.pts),...road.patches.flatMap(p=>p.pts),...road.covers.map(c=>c.at),...road.drains.map(d=>d.at),...road.marks.map(m=>m.at)];assert.ok(pts.length>1500)
 for(const [x,y,z] of pts){const h=world.down(x,y+.25,z,.6);assert.ok(h,`nothing under ${x},${z}`)}
})
test('the first stretch of the route is clear of street furniture',()=>{const A=[36,-70],B=[36,-40],C=[33,-14];for(const s of street.solids){for(const [p,q] of [[A,B],[B,C]])for(let t=0;t<=1;t+=.05){const x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t,c=Math.cos(s.yaw),n=Math.sin(s.yaw),dx=x-s.pos[0],dz=z-s.pos[2],u=dx*c-dz*n,v=dx*n+dz*c;assert.ok(Math.abs(u)>s.size[0]/2+.5||Math.abs(v)>s.size[2]/2+.5,`blocked at ${x.toFixed(1)},${z.toFixed(1)} by ${s.pos}`)}}void course})
test('frame statistics',()=>{const s=summary([...Array(99).fill(10),50]);assert.equal(s.fps,96.2);assert.equal(s.low1,20);assert.equal(s.max,50)})
