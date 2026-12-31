// Photographs the fixed views and measures each one, so two versions can be compared like for like.
// usage: node tools/check/views.mjs <dist dir> <out dir> [quality 0-2] [ids,...]
import {preview} from 'vite';import {chromium} from 'playwright-core';import fs from 'node:fs';import path from 'node:path'
const [dist,out,q='2',only]=process.argv.slice(2),all=JSON.parse(fs.readFileSync(new URL('views.json',import.meta.url))),views=only?all.filter(v=>only.split(',').includes(v.id)):all
fs.mkdirSync(out,{recursive:true});const s=await preview({build:{outDir:path.resolve(dist)},preview:{port:4190+Math.floor(Math.random()*9),host:'127.0.0.1'},logLevel:'error'}),url=s.resolvedUrls.local[0]
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:1280,height:720}})
p.setDefaultTimeout(280000);p.on('pageerror',e=>console.log('PAGE',e.message));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))console.log('CONSOLE',m.text().slice(0,1500))})
await p.goto(`${url}?manual&q=${q}`);await p.waitForFunction(()=>window.__roof,null,{timeout:240000});await p.evaluate(()=>{document.getElementById('menu').style.display='none'})
const rows=[]
for(const v of views){
 const r=await p.evaluate(async v=>{const g=__roof,q=g.player;g.freeze(true);q.reset(v.checkpoint);q.pos.set(...v.player);q.yaw=v.yaw;const V8=v.pose?0:8;q.vel.set(Math.sin(v.yaw)*V8,0,Math.cos(v.yaw)*V8);q.speed=V8;q.state=v.state??'ground'
  if(v.state==='climb'){q.on=g.course.climbs[2];q.y=q.pos.y-q.on.base[1];q.side=0;q.vel.set(0,2,0)}
  g.figure.smoothY=null;g.figure.yaw=v.yaw;g.figure.phase=.12;g.figure.state='';for(let i=0;i<20;i++)g.figure.update(q,.0001+(i<19?.05*(v.state?1:0):0),1);g.figure.blend=1;g.figure.update(q,.0001,1);g.figure.root.visible=true
  g.camera.fov=v.fov;g.camera.position.set(...v.eye);g.camera.lookAt(...v.at);g.camera.updateMatrixWorld();g.set({demo:0});if(g.lookFrom)g.lookFrom(v.fov)
  for(let i=0;i<8;i++)g.stage.light(q.pos,.5,g.post);g.post.cut();q.vel.set(0,0,0)
  for(let i=0;i<12;i++){g.frame(performance.now(),1/60);g.camera.fov=v.fov;await new Promise(r=>setTimeout(r))}
  const i=g.renderer.info;return {id:v.id,calls:i.render.calls,triangles:i.render.triangles,geometries:i.memory.geometries,textures:i.memory.textures,programs:i.programs.length}},v)
 await p.screenshot({path:`${out}/${v.id}.png`});rows.push(r);console.log(JSON.stringify(r))}
fs.writeFileSync(`${out}/stats.json`,JSON.stringify(rows,null,1));await b.close();await s.close()
