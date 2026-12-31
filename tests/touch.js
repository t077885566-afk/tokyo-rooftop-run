// A page just real enough for src/input.js, and two thumbs to play with. Used by the control tests.
import {Player} from '../src/player.js';import {Input} from '../src/input.js';import {world,course} from './course.test.js'
class El{constructor(id,box){this.id=id;this.box=box;this.on={};this.style={};this.firstElementChild={style:{}};const c=new Set();this.classList={add:x=>c.add(x),remove:x=>c.delete(x),toggle:(x,v)=>v?c.add(x):c.delete(x),contains:x=>c.has(x)}}
 addEventListener(n,f){(this.on[n]??=[]).push(f)}getBoundingClientRect(){return this.box}fire(n,e){for(const f of this.on[n]??[])f(e)}}
export class Phone{
 constructor({w=390,h=700,settings}={}){
  const box=(left,top,width)=>({left,top,width,height:width}),els=this.els={view:new El('view'),stick:new El('stick',box(28,h-150,116)),jump:new El('jump'),slide:new El('slide'),sprint:new El('sprint')};this.win=new El('win')
  Object.assign(globalThis,{innerWidth:w,innerHeight:h,matchMedia:()=>({matches:true}),addEventListener:(n,f)=>this.win.addEventListener(n,f),document:{getElementById:i=>els[i],addEventListener(){},pointerLockElement:null}})
  this.input=new Input(els.view,settings);this.input.active=true;this.touches=new Map();this.player=new Player(world,course);this.centre=[86,h-92];this.R=58;this.trail=[]
 }
 send(n,id,x,y,el='view'){const t={identifier:id,clientX:x,clientY:y};if(n==='touchend')this.touches.delete(id);else this.touches.set(id,{...t,el});this.els[el].fire(n,{preventDefault(){},changedTouches:[t],touches:[...this.touches.values()]})}
 /** Left thumb: angle 0 is ahead, positive to the right. */
 stick(angle,push=1){const x=this.centre[0]+Math.sin(angle)*this.R*push,y=this.centre[1]-Math.cos(angle)*this.R*push;this.send(this.touches.has(1)?'touchmove':'touchstart',1,x,y)}
 lift(id=1){const t=this.touches.get(id);if(t)this.send('touchend',id,t.clientX,t.clientY,t.el)}
 press(name){this.send('touchstart',9,330,this.els.view?600:0,name);this.lift(9)}
 /** Right thumb: starts, or moves by some pixels. */
 swipe(dx,dy=0){const t=this.touches.get(2);if(!t)this.send('touchstart',2,300,300);else this.send('touchmove',2,t.clientX+dx,t.clientY+dy)}
 at(x,z,yaw,y){const p=this.player,h=world.down(x,(y??5)+2,z,12);p.reset(0);p.pos.set(x,h.point.y+.02,z);p.yaw=p.heading=yaw;p.state='ground';p.vel.set(0,0,0);this.input.look.yaw=yaw;this.input.clear();this.touches.clear();return this}
 /** Plays for some seconds at a picture rate; the simulation itself always runs at 120 Hz, like in the game. */
 run(seconds,fps=60,each){const H=1/120;let rest=0;for(let i=0;i<Math.round(seconds*fps);i++){each?.(i/fps,i);rest+=1/fps;while(rest>=H-1e-9){rest-=H;this.input.step(H);this.player.update(H,this.input.read());const p=this.player;this.trail.push({x:p.pos.x,y:p.pos.y,z:p.pos.z,v:p.speed,yaw:p.yaw,head:Math.atan2(p.vel.x,p.vel.z),cam:this.input.look.yaw,state:p.state,gait:p.gait})}}return this.player}
}
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
