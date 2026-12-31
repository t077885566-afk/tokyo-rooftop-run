// The runner: a kinematic capsule with parkour states. No rendering in here, so the
// same code runs in the browser and in the automated course test.
import * as T from 'three'
export const TUNE={
 stroll:3,walk:7,sprint:11,jump:1.4,gravity:24,maxFall:35,accel:26,brake:30,airAccel:14,coyote:.12,buffer:.15,
 radius:.34,height:1.74,low:.92,step:.5,reach:2.3,vault:1.2,mount:2.1,maxGrabFall:14,
 climb:{pipe:3,ladder:3.6,wall:2.7},side:2,bar:3,slide:.95,lethal:9.5,edge:270
}
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),UP=V(0,1,0)
const ease=t=>t*t*(3-2*t),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export class Player{
 constructor(world,course){
  this.world=world;this.course=course;this.pos=V();this.vel=V();this.yaw=0;this.events=[]
  this.zips=course.zips.map(z=>({a:V(...z.a),b:V(...z.b)}));this.bars=course.bars.map(z=>({a:V(...z.a),b:V(...z.b)}))
  this.reset(0)
 }
 reset(i){
  const c=this.course.checkpoints[i];this.checkpoint=i;this.pos.set(...c.pos);this.pos.y+=.05;this.vel.set(0,0,0);this.yaw=c.yaw
  this.state='air';this.time=0;this.sinceGround=0;this.buffer=0;this.cool=0;this.peak=this.pos.y;this.grounded=false;this.on=null;this.speed=0;this.heading=this.yaw;this.touch=null;this.skid=this.held=0;this.dead=this.lost=this.fenced=false;this.lean=0;this.zipDone=false;this.landed=0
 }
 say(type,data){this.events.push({type,...data})}
 set(state,on=null){this.touch=null;this.buffer=0;this.state=state;this.on=on;this.time=0}
 forward(out){return out.set(Math.sin(this.yaw),0,Math.cos(this.yaw))}
 /** input: move {x,z} in world space (length up to 1), up/side for climbing, sprint, crouch, jump (edge). */
 update(dt,input){
  this.time+=dt;this.cool=Math.max(0,this.cool-dt);this.landed=Math.max(0,this.landed-dt);this.buffer=input.jump?TUNE.buffer:Math.max(0,this.buffer-dt)
  this[this.state](dt,input)
  this.speed=Math.hypot(this.vel.x,this.vel.z)
  // The street ends in an invisible fence, well before the detailed map does.
  const r=Math.hypot(this.pos.x,this.pos.z);if(r>TUNE.edge){const k=TUNE.edge/r,nx=this.pos.x/r,nz=this.pos.z/r,out=this.vel.x*nx+this.vel.z*nz;this.pos.x*=k;this.pos.z*=k;if(out>0){this.vel.x-=nx*out;this.vel.z-=nz*out;if(!this.fenced)this.say('edge')}this.fenced=true}else if(r<TUNE.edge-3)this.fenced=false
  // Below every street there is nothing to land on: bring the runner back at once.
  if(this.pos.y<-3)this.dead=this.lost=true
 }
 /** Pace the way it is shown and heard: standing, walking, jogging, sprinting. */
 get gait(){return this.speed<.4?'stand':this.speed<TUNE.stroll+.8?'walk':this.speed<TUNE.walk+1.2?'jog':'sprint'}
 turn(dt,x,z,rate=12){const d=wrap(Math.atan2(x,z)-this.yaw);this.yaw+=clamp(d*(1-Math.exp(-rate*dt)),-10*dt,10*dt);this.lean+=(clamp(d,-1,1)-this.lean)*(1-Math.exp(-6*dt))}
 /** On foot the velocity has a direction and a pace. The direction swings round, slower the faster the runner is;
  * sharp corners cost pace, and turning back means stopping first. */
 drive(dt,input,max){
  const m=Math.min(1,Math.hypot(input.move.x,input.move.z));let v=Math.hypot(this.vel.x,this.vel.z);this.skid=Math.max(0,this.skid-dt)
  if(m<.05){v=Math.max(0,v-TUNE.brake*dt);this.lean*=Math.exp(-6*dt);this.vel.x=Math.sin(this.heading)*v;this.vel.z=Math.cos(this.heading)*v;if(v>.5)this.turn(dt,this.vel.x,this.vel.z);return}
  let x=input.move.x/m,z=input.move.z/m,pace=max*m
  if(this.touch&&this.time-this.touch.at<.12){const {nx,nz}=this.touch,into=-(x*nx+z*nz);if(into>.05){const tx=x+nx*into,tz=z+nz*into,t=Math.hypot(tx,tz);if(t>.3){x=tx/t;z=tz/t;pace*=.35+.65*t}else{const s=this.around(x,z,nx,nz);if(s){x=-nz*s;z=nx*s;pace=Math.min(pace,4)}else pace=Math.min(pace,1.3)}}} // along the wall, or just lean on it
  const want=Math.atan2(x,z);this.desired=want;if(v>.8)this.heading=Math.atan2(this.vel.x,this.vel.z);else this.heading=want
  const err=wrap(want-this.heading),bend=Math.abs(err)
  if(bend>2.15&&v>3.5){if(!this.skid)this.say('skid');this.skid=.12;v=Math.max(3.4,v-TUNE.brake*1.15*dt);if(v<=3.41)this.heading+=Math.sign(err)*14*dt}
  else{const grip=11.5-7.6*clamp((v-3)/8,0,1);this.heading+=Math.sign(err)*Math.min(bend,grip*dt,bend*(1-Math.exp(-16*dt)));pace*=1-.6*clamp((bend-.35)/1.5,0,1);if(v<.8)pace*=.35+.65*Math.max(0,Math.cos(wrap(want-this.yaw)));v=v<pace?Math.min(pace,v+TUNE.accel*dt):Math.max(pace,v-TUNE.brake*1.1*dt)}
  this.vel.x=Math.sin(this.heading)*v;this.vel.z=Math.cos(this.heading)*v;this.turn(dt,x,z,v>4?9:12)
 }
 /** Turned a moment too early and caught the corner of a house: which way along the wall is the opening, if it is within arm's reach? */
 around(x,z,nx,nz){const free=s=>{const d=V(-nz*s,0,nx*s),o=V(this.pos.x,this.pos.y+.9,this.pos.z);if(this.world.cast(o,d,1.35))return false;o.addScaledVector(d,1);return !this.world.cast(o,V(x,0,z),1.7)},a=free(1),b=free(-1);return a===b?0:a?1:-1}
 /** Eases off in front of a wall that is too high to go over, instead of running flat into it. */
 easeOff(input){
  const v=Math.hypot(this.vel.x,this.vel.z);if(v<3)return;const d=V(this.vel.x/v,0,this.vel.z/v),h=this.world.cast(V(this.pos.x,this.pos.y+TUNE.reach+.05,this.pos.z),d,TUNE.radius+v*v/90+.1);if(!h||Math.abs(h.normal.y)>.4)return
  if(this.course.climbs.some(c=>Math.hypot(c.base[0]-this.pos.x,c.base[2]-this.pos.z)<3))return
  const n=Math.hypot(h.normal.x,h.normal.z),nx=h.normal.x/n,nz=h.normal.z/n,into=-(this.vel.x*nx+this.vel.z*nz),gap=Math.max(0,h.distance*-(d.x*nx+d.z*nz)-TUNE.radius),most=Math.max(1.5,Math.sqrt(90*gap));if(into>most){const k=into-most;this.vel.x+=nx*k;this.vel.z+=nz*k}
 }
 steer(dt,input,max,accel,brake){
  const m=Math.hypot(input.move.x,input.move.z),tx=input.move.x*max,tz=input.move.z*max,dx=tx-this.vel.x,dz=tz-this.vel.z,l=Math.hypot(dx,dz),a=(m>.05?accel:brake)*dt
  if(l>a){this.vel.x+=dx/l*a;this.vel.z+=dz/l*a}else{this.vel.x=tx;this.vel.z=tz}
  if(m>.05)this.turn(dt,input.move.x,input.move.z);else this.lean*=1-Math.min(1,dt*6)
 }
 /** Moves the capsule in short steps and slides along whatever it meets. */
 travel(dt,height){
  const p=V(),d=V(this.vel.x*dt,this.vel.y*dt,this.vel.z*dt),n=Math.max(1,Math.ceil(d.length()/(TUNE.radius*.45)));d.multiplyScalar(1/n);let ground=false,wall=null
  for(let i=0;i<n;i++){
   this.pos.add(d);this.world.push(this.pos,TUNE.radius,height,p);const l=p.length()
   if(l>1e-7){this.pos.add(p);p.multiplyScalar(1/l)
    if(p.y>.6&&this.vel.y<=.01){ground=true;this.vel.y=0;d.y=0}
    else if(p.y<-.5&&this.vel.y>0){this.vel.y=0;d.y=0}
    else if(Math.abs(p.y)<=.6){wall=p.clone();const k=this.vel.x*p.x+this.vel.z*p.z;if(k<0){this.vel.x-=p.x*k;this.vel.z-=p.z*k}}
   }
  }
  return {ground,wall}
 }
 jump(){this.vel.y=Math.sqrt(2*TUNE.gravity*TUNE.jump);this.buffer=0;this.sinceGround=9;this.peak=this.pos.y;this.set('air');this.grounded=false;this.say('jump')}
 ground(dt,input){
  const sprint=input.sprint,max=sprint?TUNE.sprint:TUNE.walk,want=V(input.move.x,0,input.move.z)
  const before=V(this.vel.x,0,this.vel.z);this.drive(dt,input,max);this.speed=Math.hypot(this.vel.x,this.vel.z);this.easeOff(input)
  if(input.crouch&&this.speed>5){this.forward(want);this.vel.x=want.x*Math.max(this.speed,8.5);this.vel.z=want.z*Math.max(this.speed,8.5);this.set('slide');this.say('slide');return}
  if(this.buffer>0){if(this.bar(0,input,true)||this.zip(0,input,true))return;if(this.mantle(want,TUNE.vault,TUNE.mount))return;this.jump();return}
  const x=this.pos.x,z=this.pos.z,plan=Math.hypot(this.vel.x,this.vel.z)*dt;this.vel.y=-3;const {ground,wall}=this.travel(dt,TUNE.height);this.vel.y=Math.max(this.vel.y,0)
  // Floor and wall pushes merge into one vector, so lack of progress counts as a wall too.
  const l=want.length(),gone=((this.pos.x-x)*want.x+(this.pos.z-z)*want.z)/(l||1),blocked=wall||gone<plan*.6
  // Pressed against a wall the push may be mostly floor: ask for the wall itself.
  let side=wall;if(l>.05&&(blocked||this.touch)&&(!wall||Math.hypot(wall.x,wall.z)<.8)){const d=V(want.x/l,0,want.z/l);for(const y of [1,.45]){const h=this.world.cast(V(this.pos.x,this.pos.y+y,this.pos.z),d,TUNE.radius/.3);if(h&&Math.abs(h.normal.y)<.3&&(this.pos.x-h.point.x)*h.normal.x+(this.pos.z-h.point.z)*h.normal.z<TUNE.radius+.08){side=h.normal;break}}}
  if(!blocked)this.held=0
  if(side){const wall=side,n=Math.hypot(wall.x,wall.z);if(n>.3)this.touch={nx:wall.x/n,nz:wall.z/n,at:this.time}}
  if(blocked&&want.lengthSq()>.05){
   if(this.grab(input))return
   if(this.stepUp(want)){this.vel.x=before.x;this.vel.z=before.z;return}
   if(this.mantle(want,TUNE.step,TUNE.vault))return
   // Held up: the velocity is what the runner really covers, so the legs do not race on the spot.
   const v=Math.hypot(this.vel.x,this.vel.z),real=Math.hypot(this.pos.x-x,this.pos.z-z)/dt+1.2;this.held=real<v?this.held+dt:0;if(this.held>.12){this.vel.x*=real/v;this.vel.z*=real/v}
  }
  if(!ground){const h=this.world.down(this.pos.x,this.pos.y+.4,this.pos.z,.95);if(h&&h.normal.y>.6){this.pos.y=h.point.y;return}
   this.sinceGround=0;this.peak=this.pos.y;this.set('air');this.grounded=false;this.vel.y=0}
  else{this.grounded=true;this.peak=this.pos.y}
 }
 stepUp(dir){const l=Math.hypot(dir.x,dir.z)||1,x=this.pos.x+dir.x/l*(TUNE.radius+.14),z=this.pos.z+dir.z/l*(TUNE.radius+.14),h=this.world.down(x,this.pos.y+TUNE.step+.02,z,TUNE.step);if(!h||h.normal.y<.7)return false
  const rise=h.point.y-this.pos.y;if(rise<.02||rise>TUNE.step)return false;const q=this.pos.clone();q.y=h.point.y+.02;q.x+=dir.x/l*.36;q.z+=dir.z/l*.36;if(!this.world.free(q.clone().setY(q.y+.02),TUNE.radius*.9,TUNE.height))return false;this.pos.copy(q);return true}
 /** Looks for a ledge ahead whose top is between lo and hi above the feet, and climbs onto it. */
 mantle(dir,lo,hi){
  const l=Math.hypot(dir.x,dir.z);if(l<.2)return false;const d=V(dir.x/l,0,dir.z/l);let wall=null
  for(const y of [.35,.8,1.3,1.8]){const h=this.world.cast(V(this.pos.x,this.pos.y+y,this.pos.z),d,TUNE.radius+.55);if(h&&Math.abs(h.normal.y)<.4&&h.normal.dot(d)<-.45&&(!wall||h.distance<wall.distance))wall=h}
  if(!wall)return false
  const x=this.pos.x+d.x*(wall.distance+.16),z=this.pos.z+d.z*(wall.distance+.16),h=this.world.down(x,this.pos.y+hi+.05,z,hi+.05-lo);if(!h||h.normal.y<.7)return false
  const rise=h.point.y-this.pos.y;if(rise<lo||rise>hi)return false
  const to=V(this.pos.x+d.x*(wall.distance+.42),h.point.y+.03,this.pos.z+d.z*(wall.distance+.42));if(!this.world.free(to.clone().setY(to.y+.02),TUNE.radius*.8,TUNE.height*.8))return false
  const over=!this.world.down(to.x+d.x*.5,to.y+.2,to.z+d.z*.5,.5)
  this.set('rise',{from:this.pos.clone(),to,dir:d,rise,length:rise<TUNE.vault?.3:rise<TUNE.mount?.5:.72,speed:rise<TUNE.vault?Math.max(6,this.speed*.85):4.5,over});this.yaw=Math.atan2(d.x,d.z);this.say(rise<TUNE.vault?'vault':'grab');return true
 }
 rise(){const {from,to,dir,length,speed}=this.on,t=Math.min(1,this.time/length),y=ease(Math.min(1,t/.72)),k=ease(clamp((t-.45)/.55,0,1));this.pos.set(from.x+(to.x-from.x)*k,from.y+(to.y-from.y)*y,from.z+(to.z-from.z)*k);this.vel.set(0,0,0)
  if(t>=1){this.vel.set(dir.x*speed,0,dir.z*speed);this.peak=this.pos.y;this.grounded=true;this.sinceGround=0;this.set('ground')}}
 slide(dt,input){
  const f=this.forward(V()),k=Math.max(5,Math.hypot(this.vel.x,this.vel.z)-6*dt);if(Math.hypot(input.move.x,input.move.z)>.1)this.turn(dt,input.move.x,input.move.z,2.5);this.vel.set(f.x*k,-3,f.z*k)
  const {ground}=this.travel(dt,TUNE.low);this.vel.y=0;const room=this.world.free(V(this.pos.x,this.pos.y+.03,this.pos.z),TUNE.radius*.9,TUNE.height)
  if(!ground&&!this.world.down(this.pos.x,this.pos.y+.3,this.pos.z,.7)){this.sinceGround=0;this.peak=this.pos.y;this.set('air');this.grounded=false;return}
  if(room&&(this.time>TUNE.slide||!input.crouch&&this.time>.35))this.set('ground');else if(room&&this.buffer>0)this.jump()
 }
 air(dt,input){
  this.sinceGround+=dt;if(this.buffer>0&&this.sinceGround<TUNE.coyote){this.jump();return}
  this.vel.y=Math.max(-TUNE.maxFall,this.vel.y-TUNE.gravity*dt)
  const keep=Math.hypot(this.vel.x,this.vel.z);if(Math.hypot(input.move.x,input.move.z)>.05)this.steer(dt,input,Math.max(keep,input.sprint?TUNE.sprint:TUNE.walk),TUNE.airAccel,0)
  if(this.bar(dt,input)||this.zip(dt,input)||this.grab(input))return
  const want=V(input.move.x,0,input.move.z);this.peak=Math.max(this.peak,this.pos.y)
  if(this.vel.y<4&&this.vel.y>-TUNE.maxGrabFall&&this.time>.08&&want.lengthSq()>.1&&this.mantle(want,.2,TUNE.reach))return
  const {ground}=this.travel(dt,TUNE.height)
  if(ground){const drop=this.peak-this.pos.y;this.grounded=true;this.landed=drop>1.6?.32:.14;this.say('land',{drop});if(drop>TUNE.lethal)this.dead=true;this.peak=this.pos.y;this.set('ground')}
 }
 /** Pipes, ladders and holds. */
 grab(input){
  if(this.cool>0)return false
  for(const c of this.course.climbs){
   const dx=this.pos.x-c.base[0],dz=this.pos.z-c.base[2],out=dx*c.n[0]+dz*c.n[1],side=dx*-c.n[1]+dz*c.n[0],y=this.pos.y-c.base[1]
   if(out<0||out>.95||Math.abs(side)>c.width/2+.35||y<-.4||y>c.height-.7)continue
   if(-(input.move.x*c.n[0]+input.move.z*c.n[1])<.25)continue
   this.vel.set(0,0,0);this.set('climb',c);this.y=clamp(y,0,c.height);this.side=clamp(side,-Math.max(0,c.width/2-.3),Math.max(0,c.width/2-.3));this.yaw=Math.atan2(-c.n[0],-c.n[1]);this.say('hold',{kind:c.type});return true
  }
  return false
 }
 climb(dt,input){
  const c=this.on,v=TUNE.climb[c.type]*clamp(input.up,-1,1),lim=Math.max(0,c.width/2-.3)
  this.y+=v*dt;const s=c.type==='wall'?clamp(input.side,-1,1)*TUNE.side:0;this.side=clamp(this.side+s*dt,-lim,lim);this.vel.set(-c.n[1]*s,v,c.n[0]*s)
  if(this.buffer>0){this.buffer=0;this.vel.set(c.n[0]*5,5.5,c.n[1]*5);this.cool=.45;this.peak=this.pos.y;this.yaw+=Math.PI;this.set('air');this.say('jump');return}
  if(this.y<=0&&v<0||input.crouch){this.cool=.4;this.peak=this.pos.y;this.vel.set(c.n[0]*.8,0,c.n[1]*.8);this.set('air');return}
  if(this.y<0)this.y=0
  this.place(dt)
  if(this.y>=c.height-1.25&&v>0){const to=V(...c.exit);to.y+=.03;const d=V(to.x-this.pos.x,0,to.z-this.pos.z);d.normalize();this.set('rise',{from:this.pos.clone(),to,dir:d,rise:to.y-this.pos.y,length:.85,speed:0});this.yaw=Math.atan2(d.x,d.z);this.say('grab')}
 }
 place(dt){const c=this.on,o=c.type==='wall'?.42:.46,k=Math.min(1,dt*14),x=c.base[0]+c.n[0]*o-c.n[1]*this.side,z=c.base[2]+c.n[1]*o+c.n[0]*this.side;this.pos.x+=(x-this.pos.x)*k;this.pos.z+=(z-this.pos.z)*k;this.pos.y+=(c.base[1]+this.y-this.pos.y)*k}
 /** Horizontal pipe: hang and go hand over hand. */
 bar(dt,input,fromGround){
  if(this.state==='bar'){
   const {a,b,length,dir}=this.on,go=clamp((input.move.x*dir.x+input.move.z*dir.z)*1.4,-1,1)*TUNE.bar*(input.sprint?1.15:1);this.t=this.t+go*dt
   const end=this.t<0||this.t>length;this.t=clamp(this.t,0,length);this.vel.set(dir.x*go,0,dir.z*go);if(Math.abs(go)>.1)this.turn(dt,dir.x*Math.sign(go),dir.z*Math.sign(go),8)
   const k=Math.min(1,dt*16);this.pos.x+=(a.x+dir.x*this.t-this.pos.x)*k;this.pos.z+=(a.z+dir.z*this.t-this.pos.z)*k;this.pos.y+=(a.y+(b.y-a.y)*this.t/length-2.16-this.pos.y)*k
   if(end&&Math.abs(go)>.1||this.buffer>0||input.crouch){const j=this.buffer>0;this.buffer=0;this.vel.multiplyScalar(j?1.6:1);this.vel.y=j?2.5:0;this.cool=.6;this.peak=this.pos.y;this.sinceGround=9;this.set('air')}
   return true
  }
  if(this.cool>0)return false
  for(const {a,b} of this.bars){const dir=V(b.x-a.x,0,b.z-a.z),length=dir.length();dir.multiplyScalar(1/length);const t=(this.pos.x-a.x)*dir.x+(this.pos.z-a.z)*dir.z,off=Math.abs((this.pos.x-a.x)*dir.z-(this.pos.z-a.z)*dir.x),dy=a.y-2.16-this.pos.y
   if(t<-.4||t>length+.4||off>.75||dy>(fromGround?1.3:.45)||dy<-.5)continue
   if(!fromGround&&this.vel.y>3)continue
   this.vel.set(0,0,0);this.t=clamp(t,0,length);this.set('bar',{a,b,length,dir});this.say('hold',{kind:'bar'});return true}
  return false
 }
 /** Wire: hands on the pulley, gravity does the rest. */
 zip(dt,input,fromGround){
  if(this.state==='zip'){
   const {a,b,length,dir}=this.on,left=length-this.t,top=clamp(left*.75+4.5,0,19);this.v+=(top-this.v)*Math.min(1,dt*(top>this.v?.75:3));this.t+=this.v*dt
   const k=Math.min(1,dt*16),q=a.clone().addScaledVector(dir,Math.min(this.t,length));this.pos.x+=(q.x-this.pos.x)*k;this.pos.z+=(q.z-this.pos.z)*k;this.pos.y+=(q.y-2.2-this.pos.y)*k;this.vel.copy(dir).multiplyScalar(this.v);this.turn(dt,dir.x,dir.z,8)
   if(this.t>=length){this.vel.y=0;this.cool=1;this.peak=this.pos.y;this.sinceGround=9;this.zipDone=true;this.set('air')}
   return true
  }
  if(this.cool>0)return false
  for(const {a,b} of this.zips){if(Math.hypot(this.pos.x-a.x,this.pos.z-a.z)>(fromGround?1.5:1.1)||Math.abs(a.y-2.2-this.pos.y)>1.4)continue
   const dir=b.clone().sub(a),length=dir.length();dir.multiplyScalar(1/length);this.t=0;this.v=1.5;this.vel.set(0,0,0);this.set('zip',{a,b,length,dir});this.say('zip');return true}
  return false
 }
}
