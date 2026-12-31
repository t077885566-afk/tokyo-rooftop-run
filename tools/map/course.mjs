// Lays out the parkour course and writes src/course.json. Metres; x east, y up, z south.
// The Blender build and the game's collision both read that one file.
import fs from 'node:fs'
const solids=[],climbs=[],bars=[],zips=[],beams=[],props=[]
const r=v=>Math.round(v*1000)/1000,p3=a=>a.map(r)
// West wall of the 40 m tower: s runs south along the wall, o is the distance out from it.
const N=[-.968,-.25],U=[-.25,.968],at=(s,o,y)=>[24.06+U[0]*s+N[0]*o,y,29.19+U[1]*s+N[1]*o]
const yawOf=([x,z])=>Math.atan2(x,z) // heading whose forward is (x,z)
/** style: how Blender dresses the box. size: [along local x, up, along local z], y is the top. */
const solid=(style,[x,y,z],size,yaw=0)=>solids.push({style,pos:p3([x,y-size[1]/2,z]),size:p3(size),yaw:r(yaw)})
const deck=(s0,s1,y,depth=1.7)=>solid('deck',at((s0+s1)/2,depth/2+.02,y),[depth,.12,s1-s0],Math.atan2(-N[1],N[0])+Math.PI)
const climb=(type,base,height,width,n,exit)=>{const l=Math.hypot(...n);climbs.push({type,base:p3(base),height:r(height),width,n:[r(n[0]/l),r(n[1]/l)],exit:p3(exit)})}

// 1 Street to the first roof: drain pipe.
climb('pipe',[23.23,5.3,-1.1],6.5,.5,[.859,.511],[22.2,11.8,-1.75])
// 2 Springboard towards the corner house.
solid('plank',[12.7,12.28,-4.02],[3.4,.09,.9],-.408)
// 3 Pipe across the lane.
const lane=13.02;bars.push({a:p3([-35.2,lane,1.6]),b:p3([-35.2,lane,13.6]),floor:[10.72,10.52]})
// 4 Steel beam to the long roof, short ladder.
beams.push({a:p3([9.1,12.42,24.2]),b:p3([13.4,12.42,24.2]),w:.34})
solid('beam',[11.25,12.42,24.2],[4.6,.3,.34])
solid('deck',[14.05,12.42,24.2],[1.75,.12,2.4],0)
climb('ladder',[15.0,12.42,24.2],2.45,.6,[-.969,-.247],[16.1,14.78,24.45])
// 5 Duct to slide under on the long roof.
solid('duct',[15.9,16.35,31.6],[8.6,.55,.7],-.25)
// 6 Tower face: wall, bars, ladder, beam, wall.
climb('wall',at(6,0,14.78),7.82,3.6,N,at(3.4,.95,22.6));deck(.6,4.1,22.6)
bars.push({a:p3(at(1.5,.95,24.92)),b:p3(at(-5.6,.95,24.92)),floor:[22.6,22.6],wall:1});deck(-8,-4.6,22.6)
// Edge protection: the rail is drawn 1.05 m high but nobody falls over it.
for(const [a,b,y] of [[.6,4.1,22.6],[-8,-4.6,22.6],[-6.4,-2.2,31],[2.9,7.6,31]])solid('rail',at((a+b)/2,1.75,y+2.2),[.06,2.2,b-a],Math.atan2(-N[1],N[0])+Math.PI)
climb('ladder',at(-7,0,22.6),8.4,.6,N,at(-5.8,.95,31));deck(-6.4,-2.2,31)
beams.push({a:p3(at(-2.3,.95,31)),b:p3(at(3,.95,31)),w:.34});solid('beam',at(.35,.95,31),[.34,.3,5.5],Math.atan2(-N[1],N[0])+Math.PI);deck(2.9,7.6,31)
climb('wall',at(5.6,0,31),9.44,3.4,N,at(5.2,-1.5,40.44))
// 7 Roof podium and the wire back to the street.
solid('podium',[36,42.04,27],[2.6,1.6,2.4],0);solid('podium',[36,41.24,28.8],[2.6,.8,1.2],0)
zips.push({a:p3([36,44.75,26.4]),b:p3([36.4,8.1,-66])})

const checkpoints=[
 {pos:[36,5.05,-70],yaw:Math.PI,name:'居酒屋街'},
 {pos:[21.4,11.8,-1.6],yaw:yawOf([-1,-.2]),name:'第一片屋頂'},
 {pos:[-18.6,13.61,-6.8],yaw:yawOf([-1,0]),name:'高台'},
 {pos:[-34.6,10.52,14.8],yaw:yawOf([.3,1]),name:'過巷鋼管'},
 {pos:[-14,11.04,18.5],yaw:yawOf([1,0]),name:'中庭屋頂'},
 {pos:[16.4,14.78,25.6],yaw:yawOf([0,1]),name:'長棟屋頂'},
 {pos:at(3,.95,22.6),yaw:yawOf([.25,-.968]),name:'外牆一段'},
 {pos:at(-5.2,.95,31),yaw:yawOf([-.25,.968]),name:'外牆二段'},
 {pos:[26,40.44,33],yaw:yawOf([1,-.6]),name:'40 公尺頂樓'}
].map(c=>({...c,pos:p3(c.pos),yaw:r(c.yaw)}))
// Paper lanterns to collect.
const lanterns=[[36,6.2,-40],[33,6.2,-16],[9.2,14.6,-5.6],[-6,12.9,-6],[-26,12.8,-8],[-35.2,12.1,7.6],[-28,12.6,27],[-19.8,12.7,21.6],[3.4,14.6,21],[11.3,13.6,24.2],at(-2,1.0,23.6),at(.4,.95,32.2),[31,41.8,34],[36.2,24.2,-24.5]].map(p3)
// Way for the test runner: [x,z] plus what to do on arrival. y is the expected height.
const path=[
 {to:[36,-40]},{to:[33,-14]},{to:[26.5,.9]},{climb:0},{to:[14.6,-3.2],y:11.8},{to:[10.9,-4.8],jump:1},{to:[6,-6.6],y:13.08},
 {to:[-6,-6],y:11.5},{to:[-12.4,-7.4],jump:1},{to:[-17,-7.6],y:13.6},{to:[-26,-8],y:11.4},{to:[-32.6,-8.2],y:10.5},{to:[-35.2,-.6],y:10.7},{to:[-35.2,2.4],jump:1},{bar:0},
 {to:[-34.4,15.5],y:10.5},{to:[-33.2,19.2],jump:1},{to:[-30,25],y:11.2},{to:[-22.6,22.9],jump:1},{to:[-15.5,19.6],y:11},{to:[-11,19.2],jump:1},{to:[-6.4,19.3],y:13.5},{to:[.1,20.4],jump:1},
 {to:[7.6,23.6],y:12.3},{to:[8.9,24.2],y:12.3},{to:[13.8,24.2],y:12.4},{climb:1},{to:[16.4,26.6],y:14.78},{to:[16,29.4],slide:1},{to:[15.4,33.6],y:14.78},{to:[20.2,35.6],y:14.78},{climb:2},
 {to:[at(2.4,.95,0)[0],at(2.4,.95,0)[2]],y:22.6},{to:[at(1.3,.95,0)[0],at(1.3,.95,0)[2]],jump:1},{bar:1},{to:[at(-6.2,1,0)[0],at(-6.2,1,0)[2]],y:22.6},{climb:3},
 {to:[at(-3,.95,0)[0],at(-3,.95,0)[2]],y:31},{to:[at(3.4,.95,0)[0],at(3.4,.95,0)[2]],y:31},{to:[at(5.4,1,0)[0],at(5.4,1,0)[2]],y:31},{climb:4},
 {to:[28,35.4],y:40.4},{to:[34,31],y:40.4},{to:[36,29.8],y:40.4},{to:[36,28.6]},{to:[36,26.9],jump:1},{zip:0},{to:[36,-73]}
]
fs.writeFileSync('src/course.json',JSON.stringify({solids,climbs,bars,beams,zips,checkpoints,finish:{pos:[36,5,-73],r:3.5},lanterns,path},null,1))
console.log('solids',solids.length,'climbs',climbs.length)
