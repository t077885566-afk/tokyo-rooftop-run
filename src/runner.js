// Plays the course by its waypoints. Used by the automated test and by the title-screen demo.
export class Runner{
 constructor(course){this.course=course;this.i=0;this.wait=0}
 input(p){
  const none={move:{x:0,z:0},up:0,side:0,sprint:true,crouch:false,jump:false},step=this.course.path[this.i];if(!step)return none
  const toward=(x,z,k=1)=>{const dx=x-p.pos.x,dz=z-p.pos.z,l=Math.hypot(dx,dz)||1;return {x:dx/l*k,z:dz/l*k}}
  if('climb' in step){const c=this.course.climbs[step.climb]
   if(this.held===this.i&&p.state!=='climb'&&p.state!=='rise'){this.held=null;this.i++;return none}
   if(p.state==='climb'){this.held=this.i;return {...none,up:1}}
   if(p.state==='rise')return none
   return {...none,sprint:false,move:toward(c.base[0],c.base[2])}}
  if('bar' in step){const b=this.course.bars[step.bar];if(this.held===this.i&&p.state!=='bar'){this.held=null;this.i++;return none}if(p.state==='bar')this.held=this.i;return {...none,move:toward(b.b[0]+(b.b[0]-b.a[0]),b.b[2]+(b.b[2]-b.a[2]),1)}}
  if('zip' in step){if(this.held===this.i&&p.state!=='zip'){this.held=null;this.i++;return none}if(p.state==='zip')this.held=this.i;return none}
  // A gap that the edge guard stops at is jumped, as a player would.
  if(p.state==='ground'&&p.assist&&p.brink&&p.urge&&p.brink.gap<.6&&(p.speed<2.5||step.jump&&Math.hypot(step.to[0]-p.pos.x,step.to[1]-p.pos.z)<3)){const m=toward(...step.to);if(m.x*p.brink.nx+m.z*p.brink.nz>.3){if(step.jump&&Math.hypot(step.to[0]-p.pos.x,step.to[1]-p.pos.z)<3)this.i++;return {...none,move:m,jump:true}}}
  const d=Math.hypot(step.to[0]-p.pos.x,step.to[1]-p.pos.z),r=step.jump||step.slide?.55:.8
  if(d<r&&(p.state==='ground'||!step.y&&!step.jump)){this.i++;return {...none,move:toward(...step.to),jump:!!step.jump,crouch:!!step.slide}}
  const narrow=this.course.beams.some(b=>{const l=(b.b[0]-b.a[0])**2+(b.b[2]-b.a[2])**2,t=((p.pos.x-b.a[0])*(b.b[0]-b.a[0])+(p.pos.z-b.a[2])*(b.b[2]-b.a[2]))/l;return t>-.4&&t<1.2&&Math.hypot(b.a[0]+(b.b[0]-b.a[0])*t-p.pos.x,b.a[2]+(b.b[2]-b.a[2])*t-p.pos.z)<1.2&&Math.abs(p.pos.y-b.a[1])<.6})
  return {...none,crouch:p.state==='slide',sprint:!narrow&&d>1.6||p.state==='air'||!!step.jump,move:toward(...step.to)}
 }
}
