// Keyboard, mouse and touch become one intent: stick, look, sprint, crouch, jump. The meaning is in control.js.
import {Look,Sprint,intent,DEFAULTS} from './control.js'
export class Input{
 constructor(canvas,settings={}){
  this.set={...DEFAULTS,...settings};this.look=new Look();this.dash=new Sprint();this.keys=new Set();this.x=0;this.y=0;this.pressed=false;this.slideHeld=false;this.touching=matchMedia('(pointer:coarse)').matches;this.active=false;this.onRespawn=this.onPause=()=>{}
  const $=id=>document.getElementById(id),stick=this.stick=$('stick'),knob=stick.firstElementChild;this.left=this.right=null
  addEventListener('keydown',e=>{if(!this.active)return;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.repeat)return;this.keys.add(e.code);if(e.code==='Space')this.pressed=true;if(e.code==='KeyR')this.onRespawn();if(e.code==='KeyP')this.onPause()})
  addEventListener('keyup',e=>this.keys.delete(e.code));addEventListener('blur',()=>this.clear())
  const mouse=(e,k)=>this.look.add(-e.movementX*k*this.set.h/DEFAULTS.h,-e.movementY*k*.87*this.set.v/DEFAULTS.v,true)
  document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas&&this.active)mouse(e,.0023)})
  // Without pointer lock (embedded pages) dragging turns the view.
  let drag=false;canvas.addEventListener('mousedown',e=>{drag=true;if(this.active&&!this.touching)try{canvas.requestPointerLock?.()?.catch?.(()=>{})}catch{}});addEventListener('mouseup',()=>drag=false);addEventListener('mousemove',e=>{if(drag&&this.active&&document.pointerLockElement!==canvas)mouse(e,.005)})
  const move=t=>{const [cx,cy,R]=this.left.c,dx=(t.clientX-cx)/R,dy=(t.clientY-cy)/R,l=Math.hypot(dx,dy),k=l>1?1/l:1;this.x=dx*k;this.y=-dy*k;knob.style.transform=`translate(${dx*k*34}px,${dy*k*34}px)`}
  const drop=side=>{if(side==='left'){this.left=null;this.x=this.y=0;knob.style.transform=''}else{this.right=null;this.look.held=false}};this.drop=drop
  // A finger that the system took away (gesture, call, rotation) never sends its end: forget it.
  const settle=e=>{const live=new Set([...e.touches].map(t=>t.identifier));for(const s of ['left','right'])if(this[s]&&!live.has(this[s].id))drop(s)}
  canvas.addEventListener('touchstart',e=>{e.preventDefault();if(!this.active)return;settle(e)
   for(const t of e.changedTouches){if(t.clientX<innerWidth*.45&&!this.left){const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,R=r.width/2;this.left={id:t.identifier,c:Math.hypot(t.clientX-cx,t.clientY-cy)<R*1.5?[cx,cy,R]:[t.clientX,t.clientY,R]};move(t)}else if((!this.right||this.right.button)&&this.left?.id!==t.identifier)this.aim(t)}},{passive:false})
  const glide=e=>{e.preventDefault();for(const t of e.changedTouches){if(this.left?.id===t.identifier)move(t);else if(this.right?.id===t.identifier){this.look.add(-(t.clientX-this.right.x)*this.set.h,-(t.clientY-this.right.y)*this.set.v);this.right.x=t.clientX;this.right.y=t.clientY}}}
  const end=e=>{for(const t of e.changedTouches)for(const s of ['left','right'])if(this[s]?.id===t.identifier)drop(s)}
  // Buttons listen themselves; a thumb that slides off one goes on turning the view.
  const on=(el,f)=>el.addEventListener('touchstart',e=>{e.preventDefault();if(!this.active)return;el.classList.add('on');f();const t=e.changedTouches[0];settle(e);if(!this.right)this.aim(t,true)},{passive:false})
  for(const el of [canvas,$('jump'),$('slide'),$('sprint')]){el.addEventListener('touchmove',glide,{passive:false});for(const n of ['touchend','touchcancel'])el.addEventListener(n,e=>{end(e);if(el!==canvas&&el.id!=='sprint')el.classList.remove('on');if(el.id==='slide')this.slideHeld=false})}
  on($('jump'),()=>{this.pressed=true});on($('slide'),()=>{this.slideHeld=true});on($('sprint'),()=>this.dash.tap());this.button=$('sprint')
  for(const n of ['resize','orientationchange'])addEventListener(n,()=>{if(this.left||this.right){drop('left');drop('right')}})
 }
 aim(t,button=false){this.right={button,id:t.identifier,x:t.clientX,y:t.clientY};this.look.held=true}
 /** Advances the camera and the sprint lock by one step of the simulation. */
 step(dt){this.look.step(dt);this.dash.step(dt,Math.hypot(this.x,this.y));const lit=this.dash.on;if(lit!==this.lit){this.lit=lit;this.button.classList.toggle('on',lit)}}
 /** Angle of the stick against the view: 0 ahead, pi towards the camera; null when it is at rest. */
 get bearing(){const [x,y]=this.axes();return Math.hypot(x,y)<.12?null:Math.atan2(x,y)}
 axes(){const k=c=>this.keys.has(c)?1:0;return [this.x+k('KeyD')+k('ArrowRight')-k('KeyA')-k('ArrowLeft'),this.y+k('KeyW')+k('ArrowUp')-k('KeyS')-k('ArrowDown')]}
 read(){
  const [x,y]=this.axes(),k=c=>this.keys.has(c),jump=this.pressed;this.pressed=false
  return intent(this.look.yaw,x,y,{jump,digital:!this.x&&!this.y,walk:k('KeyZ'),sprint:k('ShiftLeft')||k('ShiftRight')||this.dash.on||this.set.auto&&Math.hypot(this.x,this.y)>.92,crouch:k('KeyC')||k('ControlLeft')||this.slideHeld})
 }
 clear(){this.keys.clear();this.drop('left');this.drop('right');this.pressed=this.slideHeld=false;this.dash.clear();this.look.clear();this.button.classList.remove('on');this.lit=false}
}
