import * as T from 'three'
import course from './course.json'
import street from './street.json'
import roofs from './roofs.json'
import {World,solidGeometry,boxGeometry} from './world.js'
import {wallBoxes} from './walls.js'
import {solidProp} from './props.js'
import equipment from './props.json'
import {Player,TUNE} from './player.js'
import {Runner} from './runner.js'
import {Stage} from './view/stage.js'
import {Post} from './view/post.js'
import {Character} from './view/character.js'
import {Input} from './input.js'
import {DEFAULTS,LIMITS} from './control.js'
import {Sound} from './audio.js'
import {summary,footprint} from './bench.js'
import {Scaler} from './scaler.js'
const $=id=>document.getElementById(id),canvas=$('view'),params=new URLSearchParams(location.search),store={get(k){try{return localStorage.getItem('roof:'+k)}catch{return null}},set(k,v){try{localStorage.setItem('roof:'+k,v)}catch{}}}
const coarse=matchMedia('(pointer:coarse)').matches,clock=t=>`${Math.floor(t/60)}:${(t%60).toFixed(1).padStart(4,'0')}`,V=(...a)=>new T.Vector3(...a),clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
$('quality').value=params.get('q')??store.get('quality')??'auto'
const guess=()=>{if(coarse)return 0;try{const g=document.createElement('canvas').getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info'),n=e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'';if(/SwiftShader|llvmpipe|Intel|Mali|Adreno/i.test(n))return /Arc/i.test(n)?2:/SwiftShader|llvmpipe/i.test(n)?0:1;return 2}catch{return 1}}
const level=$('quality').value==='auto'?guess():+$('quality').value
$('quality').onchange=e=>{store.set('quality',e.target.value);location.reload()}
if(coarse)$('note').textContent='左手搖桿輕推是走、推到底是跑；點一下「衝刺」就會一直衝，放開搖桿才停。右側滑動轉視角。碰到爬梯、鋼管、岩點會自動抓住。'
const fail=m=>{$('play').textContent='無法開始';$('lead').textContent=m}
let renderer;try{renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})}catch{fail('這個瀏覽器不支援 WebGL 2，請改用新版 Chrome、Edge 或 Safari。')}
if(renderer)boot().catch(e=>{console.error(e);fail('載入時發生問題：'+e.message)})
async function boot(){
 renderer.toneMapping=T.NoToneMapping;renderer.outputColorSpace=T.LinearSRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.info.autoReset=false
 const camera=new T.PerspectiveCamera(64,1,.12,1700),stage=new Stage(renderer,level),input=new Input(canvas,JSON.parse(store.get('control')??'{}')),look=input.look,sound=new Sound()
 await stage.load('./assets/',course,street,roofs,k=>$('load').firstElementChild.style.width=k*100+'%')
 const fixed=[...stage.solids,...street.solids.map(solidGeometry),...roofs.map(solidGeometry),...stage.boxes.filter(k=>k.kind!==4&&k.h>.12&&Math.min(k.l,k.d)>.06&&Math.hypot(k.x,k.z)<150).map(boxGeometry)],props=equipment.props.filter(solidProp),bulky=props.filter(p=>Math.min(...p.size)>.6),world=new World([...fixed,...props.map(solidGeometry),...wallBoxes(stage.wallCells).map(boxGeometry),...course.solids.map(solidGeometry)]),sight=new World([...fixed,...bulky.map(solidGeometry),...course.solids.filter(s=>s.style==='podium').map(solidGeometry)]);stage.ground(world,course)
 const figure=new Character(stage.runner,n=>stage.material(n),(x,y,z)=>{const h=world.down(x,y+.45,z,.85);return h&&h.normal.y>.6?h.point.y:null});stage.scene.add(figure.root,figure.shade);const player=new Player(world,course),post=new Post(renderer,camera,stage.tex,level);post.compose.uniforms.moonDir.value.copy(stage.moon)
 // Lanterns
 const lanterns=course.lanterns.map(p=>{const m=stage.lantern([0, 0.673828125, 0.1875, 0.125]);m.position.set(...p);m.userData.y=p[1];stage.scene.add(m);return m})
 let mode='title',time=0,runTime=0,started=false,found=0,dist=4,fov=64,shake=0,fade=0,want=1,demo=new Runner(course),probeAt=-1,hint=0,scale=1,frames=[],eye=V(),aim=V(),orbit=0
 look.yaw=course.checkpoints[0].yaw;let near=0,hold=0,lift=0,shoulder=.5
 const say=(t,s=2.4)=>{$('hint').textContent=t;$('hint').classList.add('on');hint=s},best=()=>+store.get('best')||0,showBest=()=>$('best').textContent=best()?`最佳紀錄 ${clock(best())}`:''
 const probe=now=>{const c=course.checkpoints[player.checkpoint];stage.probe(V(c.pos[0],c.pos[1]+2.1,c.pos[2]),[figure.root,...lanterns],now===true);probeAt=player.checkpoint}
 function respawn(why){fade=1;want=0;setTimeout(()=>{player.reset(player.checkpoint);input.clear();look.yaw=course.checkpoints[player.checkpoint].yaw;look.pitch=-.1;figure.smoothY=null;figure.yaw=player.yaw;post.cut();want=1},260);if(why)say(why)}
 function restart(){player.reset(0);$('area').textContent=course.checkpoints[0].name;runTime=0;started=false;found=0;for(const l of lanterns)l.visible=true;$('lan').textContent=0;look.yaw=course.checkpoints[0].yaw;look.pitch=-.08;figure.smoothY=null;figure.yaw=player.yaw;post.cut();probe()}
 function play(){$('report').hidden=true;if(mode==='title'||mode==='done')restart();mode='play';player.assist=input.set.assist!==false;$('menu').hidden=true;$('hud').hidden=false;$('touch').hidden=!coarse;input.clear();input.active=true;if($('sound').checked)sound.start();if(!coarse)try{canvas.requestPointerLock?.()?.catch?.(()=>{})}catch{};say(player.checkpoint?course.checkpoints[player.checkpoint].name:'沿著橘色箭頭往前跑')}
 function pause(){if(mode!=='play')return;mode='pause';input.active=false;$('menu').hidden=false;$('touch').hidden=true;$('play').textContent='繼續';$('again').hidden=false;document.exitPointerLock?.()}
 function finish(){mode='done';input.active=false;const old=best();if(!old||runTime<old)store.set('best',runTime.toFixed(2));$('menu').hidden=false;$('touch').hidden=true;$('hud').hidden=true;document.exitPointerLock?.();$('lead').textContent=`抵達終點：${clock(runTime)}，燈籠 ${found}／${lanterns.length}。`+(!old?'':runTime<old?'刷新最佳紀錄！':'');showBest();$('play').textContent='再跑一次';$('again').hidden=true;demo=null;orbit=0}
 // Control settings, kept on this device.
 const keep=()=>store.set('control',JSON.stringify(input.set)),range=(id,k)=>{const e=$(id),o=$(id+'v'),show=()=>{o.textContent=Math.round(input.set[k]/DEFAULTS[k]*100)+'%'};e.min=LIMITS[k][0];e.max=LIMITS[k][1];e.step=.0001;input.set[k]=clamp(+input.set[k]||DEFAULTS[k],...LIMITS[k]);e.value=input.set[k];show();e.oninput=()=>{input.set[k]=+e.value;show();keep()};return ()=>{e.value=input.set[k]=DEFAULTS[k];show()}}
 const resets=[range('sensh','h'),range('sensv','v')];$('mode').value=input.set.assist===false?'free':'assist';$('mode').onchange=e=>{input.set.assist=e.target.value==='assist';keep()};$('autorun').checked=!!input.set.auto;$('autorun').onchange=e=>{input.set.auto=e.target.checked;keep()};$('resetc').onclick=()=>{for(const f of resets)f();$('autorun').checked=input.set.auto=false;input.set.assist=true;$('mode').value='assist';keep()}
 $('play').onclick=play;$('again').onclick=()=>{mode='title';play()};$('pause').onclick=pause;input.onPause=pause;input.onRespawn=()=>respawn();$('sound').onchange=e=>{e.target.checked?sound.start():0;sound.mute(!e.target.checked)}
 document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&mode==='play'&&!coarse)pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden){if(bench){bench=null;$('hint').classList.remove('on');$('clock').hidden=$('count').hidden=$('pause').hidden=false;$('hud').hidden=true;$('menu').hidden=false}pause()}})
 // Said when it first matters, twice at most.
 const told={},once=(k,t)=>{if((told[k]=(told[k]??0)+1)<=2)say(t,3.2)};function tip(e){const key=coarse?'「跳」':'空白鍵',duck=coarse?'「滑鏟」':'C';if(e.type==='brink'&&player.assist)e.kind==='jump'?once('jump',`按${key}跨過去`):once('deep',`到邊緣了，按${duck}可以攀著牆緣下去`);if(e.type==='grab'&&player.state==='hang')once('hang','往前推爬上去，左右可以移動，往後拉放手')}
 function rules(){
  for(const e of player.events){if(mode==='play')tip(e);if(e.type==='edge'){if(mode==='play')say('前面封閉中，請往回走');continue}sound.event(e);if(e.type==='land'&&e.drop>1.5)shake=Math.min(.12,e.drop*.02)}player.events.length=0
  const c=player.checkpoint;for(let i=c+1;i<=Math.min(c+2,course.checkpoints.length-1);i++){const q=course.checkpoints[i].pos;if(Math.hypot(player.pos.x-q[0],player.pos.z-q[2])<3.6&&Math.abs(player.pos.y-q[1])<1.6&&player.state!=='air'){player.checkpoint=i;$('area').textContent=course.checkpoints[i].name;if(mode==='play'){sound.event({type:'check'});say(course.checkpoints[i].name)}break}}
  lanterns.forEach((l,i)=>{if(l.visible&&l.position.distanceTo(aim.set(player.pos.x,player.pos.y+1,player.pos.z))<1.5&&mode==='play'){l.visible=false;found++;$('lan').textContent=found;sound.event({type:'lantern'})}})
  if(player.dead)return respawn(player.lost?'離開地圖了，回到檢查點':'摔得太重，回到檢查點');if(player.checkpoint>0&&!player.zipDone&&player.state==='ground'&&player.pos.y<8.6)return respawn('掉到街上了，回到檢查點')
  if(player.zipDone&&Math.hypot(player.pos.x-course.finish.pos[0],player.pos.z-course.finish.pos[2])<course.finish.r&&mode==='play')finish()
 }
 function view(dt){
  const s=player.state,p=player.pos;let d=4.05,side=.5,up=1.5
  const auto=mode!=='play',turn=(to,k)=>look.follow(to,k,dt),level=(to,k)=>look.tilt((to-look.pitch)*(1-Math.exp(-k*dt)))
  if(s==='climb'||s==='hang'){if(look.idle>.7||auto){turn(player.yaw+(auto?.5:.32),2.6);level(auto?.05:.12,1.6)}d=4.7;up=1.35;side=.2}
  else if(s==='bar'||s==='zip'){if(look.idle>.9||auto){let q=.1;if(s==='bar'){const room=a=>sight.cast(V(p.x,p.y+1.4,p.z),V(-Math.sin(player.yaw+a),0,-Math.cos(player.yaw+a)),6)?.distance??6;q=room(.5)>=room(-.5)?.5:-.5}turn(player.yaw+q,2.2)};d=s==='zip'?4.6:4.4;up=1.3}
  else if((look.idle>1.2||auto)&&player.speed>3&&s!=='rise'){ // swings in behind the runner, but never while a finger rests on the view or the stick points back
   const ahead=auto?1:Math.max(0,Math.cos(input.bearing??0));turn(player.yaw,(coarse||auto?auto?2.3:1.5:.9)*ahead);level(-.13,(auto?1.4:.5)*ahead)}
  const yaw=look.yaw,pitch=look.pitch
  const f=V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)),r=V(-Math.cos(yaw),0,Math.sin(yaw));aim.set(p.x,(figure.smoothY??p.y)+(s==='slide'||s==='roll'?1.05:up),p.z)
  // Between close walls the camera comes in over the head instead of scraping along one side.
  const right=sight.cast(aim,r,2.4)?.distance??2.4,left=sight.cast(aim,r.clone().negate(),2.4)?.distance??2.4,tight=s==='ground'||s==='slide'?1-clamp((right+left-2)/2.2,0,1):0;near+=(tight-near)*(1-Math.exp(-5*dt));d-=.9*near
  const room=Math.max(0,Math.min(side*(1-near*.8),right-.3));shoulder=room<shoulder?room:shoulder+(room-shoulder)*(1-Math.exp(-5*dt));aim.y+=lift
  const pivot=aim.clone().addScaledVector(r,shoulder),back=f.clone().negate();let free=d
  for(const [a,b] of [[0,0],[.18,0],[-.18,0],[0,.16],[0,-.16]]){const o=pivot.clone().addScaledVector(r,a);o.y+=b;const h=sight.cast(o,back,d+.25);if(h)free=Math.min(free,Math.max(.7,h.distance-.25))}
  // Comes in at once, waits a moment, then goes out gently: no pumping along a row of posts. Very close, it looks over the shoulder from above.
  if(free<dist){dist=free;hold=.22}else if((hold-=dt)<=0)dist+=(free-dist)*(1-Math.exp(-4*dt));const over=sight.cast(V(p.x,p.y+1.6,p.z),V(0,1,0),1.2);lift+=(((over?0:.5)*clamp((2.4-dist)/1.4,0,1))-lift)*(1-Math.exp(-6*dt))
  eye.copy(pivot).addScaledVector(back,dist);if(shake>.001){eye.y-=shake*Math.abs(Math.sin(time*38));shake*=Math.exp(-dt*9)}
  camera.position.copy(eye);camera.lookAt(pivot.clone().addScaledVector(f,8));fov+=((s==='zip'?80:62+clamp(player.speed-5,0,7)*1.5)+(innerHeight>innerWidth?12:0)-fov)*(1-Math.exp(-3.5*dt));camera.fov=fov;figure.root.visible=dist>1.3
 }
 function resize(){const dpr=Math.min(devicePixelRatio||1,[1.5,1.25,1.5][level]),w=Math.max(2,Math.floor(innerWidth*dpr*scale)),h=Math.max(2,Math.floor(innerHeight*dpr*scale));renderer.setPixelRatio(1);renderer.setSize(w,h,false);post.size(w,h);camera.aspect=innerWidth/innerHeight}
 const cap=[1.7e6,2.4e6,4.2e6][level];scale=Math.min(1,Math.sqrt(cap/(innerWidth*innerHeight*Math.min(devicePixelRatio||1,1.5)**2)));const top=scale,scaler=new Scaler(top,top*(+store.get('scale:'+level)||1));scale=scaler.scale;addEventListener('resize',resize);resize()
 player.update(1/120,{move:{x:0,z:0},up:0,side:0});figure.update(player,.016,0);figure.settle();stage.grid.light(stage.scene);probe(true)
 let last=performance.now(),rest=0,bench=null;const H=1/120
 /** One automatic lap at a fixed resolution, so two versions or two devices can be compared. */
 function measure(){mode='title';player.assist=true;demo=new Runner(course);restart();scale=top;resize();$('menu').hidden=true;$('hud').hidden=true;$('touch').hidden=true;$('hint').textContent='效能測試中，約一分鐘';$('hint').classList.add('on');$('hud').hidden=false;$('clock').hidden=$('count').hidden=$('pause').hidden=true;bench={ms:[],cpu:[],calls:0,tris:0,skip:30}}
 function measured(){const s=summary(bench.ms),shown=`${post.w}×${post.h}`,f=footprint(stage.scene,post,stage.shared),b=bench;bench=null;scaler.scale=top;scaler.feed(s.mean/1000);scale=scaler.scale;resize();store.set('scale:'+level,(scale/top).toFixed(3));frames=[];$('hint').classList.remove('on');$('clock').hidden=$('count').hidden=$('pause').hidden=false;$('hud').hidden=true;$('menu').hidden=false
  const rows=[['版本',__VERSION__],['畫質／解析度',`${['低','中','高'][level]}　${shown}`],['平均 FPS',s.fps],['遊玩時改用的解析度',`${post.w}×${post.h}`],['最慢 1% FPS',s.low1],['影格時間 平均／P99／最長',`${s.mean}／${s.p99}／${s.max} ms`],['其中程式運算 平均',`${(b.cpu.reduce((x,y)=>x+y,0)/Math.max(1,b.cpu.length)).toFixed(1)} ms`],['最多繪製呼叫／三角面',`${b.calls}／${b.tris.toLocaleString()}`],['場景三角面',f.triangles.toLocaleString()],['記憶體估計 材質／模型／畫面緩衝',`${f.texturesMB}／${f.geometryMB}／${f.targetsMB} MB`]]
  $('report').hidden=false;$('result').textContent=rows.map(r=>r.join('：')).join('\n')}
 $('bench').onclick=measure;$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('result').textContent);$('copy').textContent='已複製'}catch{getSelection().selectAllChildren($('result'));$('copy').textContent='請長按文字複製'}}
 let frozen=false,tick=0
 /** Simulation without a picture, for the checks. */
 function step(dt){time+=dt;rest+=dt;while(rest>=H){rest-=H;player.update(H,demo.input(player))}rules();figure.update(player,dt,time);figure.settle();view(dt)}
 function frame(now,force){
  const begun=performance.now(),raw=(now-last)/1000;last=now;const dt=force??Math.min(raw,.05);time+=dt;renderer.info.reset()
  if(bench){if(bench.skip-->0);else if(!force)bench.ms.push(raw*1000)}else if(!force&&raw<.2){frames.push(raw);if(frames.length>=50){const a=frames.reduce((x,y)=>x+y)/frames.length;frames=[];if(scaler.feed(a)){scale=scaler.scale;resize();store.set('scale:'+level,(scale/top).toFixed(3))}}}
  if(frozen){camera.fov=fov}else if(mode!=='pause'){rest+=dt;while(rest>=H){rest-=H;if(mode==='play'){input.step(H);const i=input.read();if(!started&&(i.move.x||i.move.z||i.jump))started=true;player.update(H,i)}else if(demo){player.update(H,demo.input(player));if(demo.i>=course.path.length||player.dead){if(bench&&bench.ms.length)measured();demo=new Runner(course);player.reset(0);figure.smoothY=null;post.cut();probe()}}else player.update(H,{move:{x:0,z:0},up:0,side:0})}
   if(mode==='play'&&started&&want)runTime+=dt;rules();figure.update(player,dt,time);figure.settle();view(dt);sound.update(player,figure.phase)}
  if(probeAt!==player.checkpoint)probe();stage.probeStep()
  for(const l of lanterns){l.position.y=l.userData.y+Math.sin(time*1.6+l.position.x)*.06;l.rotation.y=time*.5}
  fade+=(1-want-fade)*Math.min(1,dt*9);post.fade=1-fade;post.speed=clamp((player.vel.length()-9)/14,0,1)*(player.state==='zip'?1:.35);stage.time.value=time;stage.sky.position.copy(camera.position);stage.light(player.pos,dt,post);if(level<2){renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=(tick++&1)===0}post.render(stage.scene,time);if(bench&&bench.skip<=0&&!force)bench.cpu.push(performance.now()-begun);if(bench){bench.calls=Math.max(bench.calls,renderer.info.render.calls);bench.tris=Math.max(bench.tris,renderer.info.render.triangles)}
  if(hint>0&&(hint-=dt)<=0)$('hint').classList.remove('on');if(mode==='play')$('time').textContent=clock(runTime)
 }
 frame(performance.now(),.016);$('play').disabled=false;$('play').textContent='開始跑';$('load').style.visibility='hidden';showBest()
 window.__roof={measure,footprint:()=>footprint(stage.scene,post,stage.shared),player,camera,stage,post,course,world,renderer,frame,play,figure,state:()=>({mode,time:runTime,checkpoint:player.checkpoint,scale,level}),set:o=>{if('demo' in o)demo=o.demo?new Runner(course):null;if(o.view)[look.yaw,look.pitch]=o.view},input,cam:()=>({dist,shoulder,lift,near}),Runner,step,freeze:(on,dy=null,p=null)=>{frozen=on;if(on&&(dy!==null||p!==null)){look.yaw+=dy??0;look.pitch=p??look.pitch;look.idle=0;for(let i=0;i<9;i++)view(.0001);dist=9;view(.2)}}}
 if(!params.has('manual'))renderer.setAnimationLoop(t=>frame(t))
}
