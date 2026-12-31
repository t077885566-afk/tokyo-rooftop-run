import test from 'node:test';import assert from 'node:assert/strict'
import {Scaler} from '../src/scaler.js'
/** A device whose frame time grows with the number of pixels, held to the 60 Hz beat. */
const play=(s,full,n)=>{let sum=0;for(let i=0;i<n;i++){const t=Math.max(1/60,full*(.25+.75*(s.scale/s.top)**2));sum+=t;s.feed(t)}return sum/n}
test('a phone that needs 22.5 ms settles close to 60 frames per second',()=>{const s=new Scaler(1);play(s,.0225,12);assert.ok(play(s,.0225,200)<.0174);assert.ok(s.scale>.7)})
test('a fast device keeps the full size, and a slow start is won back',()=>{const s=new Scaler(1);play(s,.01,50);assert.equal(s.scale,1);const q=new Scaler(1,.6);play(q,.012,60);assert.equal(q.scale,1)})
test('it never goes below the floor',()=>{const s=new Scaler(1);play(s,.09,50);assert.equal(s.scale,.6)})
