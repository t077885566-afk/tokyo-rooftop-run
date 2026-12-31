// Keyboard, mouse and touch become one intent: stick, look, sprint, crouch, jump.
export class Input{
 constructor(canvas){
  this.keys=new Set();this.x=0;this.y=0;this.look=[0,0];this.pressed=false;this.slideHeld=false;this.touching=matchMedia('(pointer:coarse)').matches;this.active=false;this.onRespawn=this.onPause=()=>{};this.idle=0
  const $=id=>document.getElementById(id),stick=$('stick'),knob=stick.firstElementChild;let left=null,right=null
  addEventListener('keydown',e=>{if(!this.active)return;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.repeat)return;this.keys.add(e.code);if(e.code==='Space')this.pressed=true;if(e.code==='KeyR')this.onRespawn();if(e.code==='KeyP')this.onPause()})
  addEventListener('keyup',e=>this.keys.delete(e.code));addEventListener('blur',()=>this.keys.clear())
  document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas&&this.active){this.look[0]-=e.movementX*.0023;this.look[1]-=e.movementY*.002;this.idle=0}})
  // Without pointer lock (embedded pages) dragging turns the view.
  let drag=false;canvas.addEventListener('mousedown',e=>{drag=true;if(this.active&&!this.touching)try{canvas.requestPointerLock?.()?.catch?.(()=>{})}catch{}});addEventListener('mouseup',()=>drag=false);addEventListener('mousemove',e=>{if(drag&&this.active&&document.pointerLockElement!==canvas){this.look[0]-=e.movementX*.005;this.look[1]-=e.movementY*.004;this.idle=0}})
  const centre=()=>{const r=stick.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width/2]}
  const move=t=>{const [cx,cy,R]=left.c,dx=(t.clientX-cx)/R,dy=(t.clientY-cy)/R,l=Math.hypot(dx,dy),k=l>1?1/l:1;this.x=dx*k;this.y=-dy*k;knob.style.transform=`translate(${dx*k*34}px,${dy*k*34}px)`}
  canvas.addEventListener('touchstart',e=>{e.preventDefault();if(!this.active)return;for(const t of e.changedTouches){if(t.clientX<innerWidth*.45&&!left){const [cx,cy,R]=centre();left={id:t.identifier,c:Math.hypot(t.clientX-cx,t.clientY-cy)<R*1.5?[cx,cy,R]:[t.clientX,t.clientY,R]};move(t)}else if(!right)right={id:t.identifier,x:t.clientX,y:t.clientY}}},{passive:false})
  canvas.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches){if(left?.id===t.identifier)move(t);else if(right?.id===t.identifier){this.look[0]-=(t.clientX-right.x)*.0062;this.look[1]-=(t.clientY-right.y)*.0046;right.x=t.clientX;right.y=t.clientY;this.idle=0}}},{passive:false})
  const end=e=>{for(const t of e.changedTouches){if(left?.id===t.identifier){left=null;this.x=this.y=0;knob.style.transform=''}if(right?.id===t.identifier)right=null}};canvas.addEventListener('touchend',end);canvas.addEventListener('touchcancel',end)
  const hold=(b,down,up)=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('on');down()});for(const n of ['pointerup','pointercancel','pointerleave'])b.addEventListener(n,()=>{b.classList.remove('on');up()})}
  hold($('jump'),()=>this.pressed=true,()=>{});hold($('slide'),()=>this.slideHeld=true,()=>this.slideHeld=false)
 }
 /** yaw: heading of the camera. */
 read(yaw){
  const k=c=>this.keys.has(c)?1:0;let x=this.x+k('KeyD')+k('ArrowRight')-k('KeyA')-k('ArrowLeft'),y=this.y+k('KeyW')+k('ArrowUp')-k('KeyS')-k('ArrowDown');const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}if(l<.12)x=y=0
  const s=Math.sin(yaw),c=Math.cos(yaw),jump=this.pressed;this.pressed=false
  return {move:{x:s*y-c*x,z:c*y+s*x},up:y,side:-x,sprint:!!(k('ShiftLeft')||k('ShiftRight'))||Math.hypot(this.x,this.y)>.86,crouch:!!(k('KeyC')||k('ControlLeft'))||this.slideHeld,jump}
 }
 clear(){this.keys.clear();this.x=this.y=0;this.pressed=false;this.slideHeld=false;this.look[0]=this.look[1]=0}
}
