import test from 'node:test';import assert from 'node:assert/strict'
import {gait,foot,stretch} from '../src/view/gait.js'
const V=[.8,1.5,2.4,3,4,5.5,7,9,11]
test('a foot on the ground does not slide, at any pace',()=>{for(const v of V){const g=gait(v),dt=1/120;let slip=0;for(let ph=0;ph+g.rate*dt<g.down;ph+=g.rate*dt){const a=foot(g,ph),b=foot(g,ph+g.rate*dt);slip=Math.max(slip,Math.abs((b[0]-a[0])/dt+v))}assert.ok(slip<.02,`${v} m/s slides ${slip}`)}})
test('walking always has a foot down, running has both in the air',()=>{for(const v of [.8,1.5,2.4,3])assert.ok(gait(v).down>=.5,`${v}: ${gait(v).down}`);for(const v of [7,9,11])assert.ok(gait(v).down<.35)})
test('no jerks: feet move smoothly through the whole stride',()=>{for(const v of V){const g=gait(v),n=240;for(let i=0;i<n;i++){const a=foot(g,i/n),b=foot(g,(i+1)%n/n);assert.ok(Math.hypot(b[0]-a[0],b[1]-a[1])<.07,`${v} m/s at ${i/n}: ${Math.hypot(b[0]-a[0],b[1]-a[1])}`);assert.ok(Math.abs(b[2]-a[2])<.12);assert.ok(a[1]>.08,`${v} below the ground at ${i/n}: ${a[1]}`)}}})
test('sprint: both legs are at their widest in the same moment, off the ground',()=>{const g=gait(11),s=stretch(g),a=foot(g,s),b=foot(g,(s+.5)%1);assert.ok(!a[3]&&!b[3]);assert.ok(b[0]-a[0]>1.45,'spread '+(b[0]-a[0]))})
