// What fingers and keys mean, without any browser in it, so that tests can play like a person.
//   camera yaw       Look.yaw         turns with the finger, smoothed and capped
//   desired heading  intent().move    stick direction seen from the camera
//   velocity         Player.vel       turns towards the desired heading as fast as the speed allows
//   character yaw    Player.yaw       follows the velocity
export const DEFAULTS={h:.0032,v:.0026,auto:false,assist:true},LIMITS={h:[.0012,.0064],v:[.001,.0052]}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
/** Camera direction. Finger travel is paid out over a few hundredths of a second; the total angle does not depend on the frame rate. */
export class Look{
 constructor(){this.yaw=0;this.pitch=-.08;this.due=[0,0];this.idle=0;this.held=false}
 add(dx,dy,direct=false){if(direct){this.yaw+=dx;this.tilt(dy)}else{this.due[0]+=dx;this.due[1]+=dy}this.idle=0}
 tilt(d){this.pitch=clamp(this.pitch+d,-1.15,.85)}
 step(dt){
  const k=1-Math.exp(-dt/.045),cap=6.5*dt;for(const i of [0,1]){const d=clamp(this.due[i]*k,-cap,cap);this.due[i]-=d;if(Math.abs(this.due[i])>.9)this.due[i]=Math.sign(this.due[i])*.9;if(i)this.tilt(d);else this.yaw+=d}
  this.idle=this.held?0:this.idle+dt
 }
 /** Eases towards a heading by itself. */
 follow(to,rate,dt){this.yaw+=wrap(to-this.yaw)*(1-Math.exp(-rate*dt))}
 clear(){this.due[0]=this.due[1]=0;this.held=false}
}
/** Stick travel to pace, 1 being a jog: a wide, steady walking range, then a gradual rise. */
export const pace=m=>{if(m<.12)return 0;if(m<.4)return .2+(m-.12)/.28*.23;if(m<.58)return .43;return Math.min(1,.43+(m-.58)/.3*.57)}
/** Sprint button: a tap locks it on until the stick is let go, so the right thumb is free to look around. */
export class Sprint{
 constructor(){this.on=false;this.rest=0}
 tap(){this.on=!this.on;this.rest=0}
 step(dt,m){if(!this.on)return;if(m<.3){this.rest+=dt;if(this.rest>.3)this.on=false}else this.rest=0}
 clear(){this.on=false;this.rest=0}
}
/** Stick and keys to the intent that the player understands. x right, y forward, both -1..1. */
export function intent(yaw,x,y,{sprint=false,crouch=false,jump=false,walk=false,digital=false}={}){
 const l=Math.hypot(x,y),k=sprint&&l>.3?1:digital?(walk?.43:1):pace(Math.min(1,l)),u=l>.12?x/l*k:0,v=l>.12?y/l*k:0,s=Math.sin(yaw),c=Math.cos(yaw)
 return {move:{x:s*v-c*u,z:c*v+s*u},up:v,side:-u,sprint:sprint&&l>.3,crouch,jump}
}
