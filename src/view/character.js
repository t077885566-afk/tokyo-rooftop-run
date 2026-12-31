// Poses the skinned runner. Every pose is a handful of targets in the figure's own space
// (y up, z forward, +x its left); limbs follow by two-bone IK, state changes cross-fade.
import * as T from 'three'
import {gait,foot,stretch} from './gait.js'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),UP=new T.Vector3(0,1,0),Q=()=>new T.Quaternion(),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t)
const frame=(d,p)=>{const y=d.clone().normalize(),z=p.clone().addScaledVector(y,-p.dot(y));if(z.lengthSq()<1e-6)z.set(1,0,0).addScaledVector(y,-y.x);z.normalize();return new T.Matrix4().makeBasis(V().crossVectors(y,z),y,z)}
const between=(d0,p0,d1,p1)=>Q().setFromRotationMatrix(frame(d1,p1).multiply(frame(d0,p0).transpose()))
const euler=(x,y,z)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ'))
/** Soft dark patches where body and feet are close to the ground: the lamps come from a baked volume and cast no shadow of their own. */
function contact(){
 const m=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
  vertexShader:'attribute float dark;varying float vDark;varying vec2 vP;void main(){vP=position.xz*2.;vDark=dark;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'varying float vDark;varying vec2 vP;void main(){float k=max(0.,1.-dot(vP,vP));gl_FragColor=vec4(vec3(1.-vDark*k*k),1.);}'}),3)
 m.geometry.setAttribute('dark',new T.InstancedBufferAttribute(new Float32Array(3),1));m.frustumCulled=false;m.renderOrder=2;return m}
const PATCH=new T.Matrix4(),TURN=new T.Quaternion(),SPOT=new T.Vector3(),SIZE=new T.Vector3()
export class Character{
 /** @param floor (x,y,z) -> height of the floor there, or null; puts the feet on steps, slopes and beams */
 constructor(gltf,materials,floor=()=>null){
  this.floor=floor;this.shade=contact();this.root=new T.Group();this.tumble=new T.Group();this.model=gltf;this.tumble.add(gltf);this.root.add(this.tumble);this.bones={};this.rest={};this.root.updateMatrixWorld(true)
  gltf.traverse(o=>{if(o.isBone){this.bones[o.name]=o;this.rest[o.name]={p:o.getWorldPosition(V()),q:o.getWorldQuaternion(Q())}}if(o.isMesh){o.material=materials(o.material.name);o.castShadow=o.receiveShadow=true;o.frustumCulled=false}})
  const r=this.rest,d=(a,b)=>r[b].p.clone().sub(r[a].p);this.len={arm:d('upperarmL','forearmL').length(),fore:d('forearmL','handL').length(),thigh:d('thighL','shinL').length(),shin:d('shinL','footL').length()}
  this.dir={};for(const s of ['L','R'])Object.assign(this.dir,{['upperarm'+s]:d('upperarm'+s,'forearm'+s),['forearm'+s]:d('forearm'+s,'hand'+s),['thigh'+s]:d('thigh'+s,'shin'+s),['shin'+s]:d('shin'+s,'foot'+s)})
  this.phase=0;this.now=this.idle(0);this.from=null;this.blend=1;this.state='';this.smoothY=null;this.yaw=0;this.feet={l:null,r:null};this.w={stop:0,edge:0,beam:0,deep:0};this.v0=0;this.wide=0
 }
 // numbers only, so poses can be mixed
 pose(o){return {hx:0,hy:.95,hz:0,lean:0,twist:0,roll:0,chest:0,ctwist:0,head:0,lhx:.27,lhy:.93,lhz:.06,rhx:-.27,rhy:.93,rhz:.06,lfx:.1,lfy:.095,lfz:.02,rfx:-.1,rfy:.095,rfz:-.02,lfp:0,rfp:0,pole:-1,out:.35,knee:.12,fk:0,lsw:-.05,lel:.4,lin:.1,rsw:-.05,rel:.4,rin:.1,spin:0,...o}}
 idle(t){const b=Math.sin(t*1.7)*.006;return this.pose({hy:.935+b,lean:.03,chest:.03+b*2,head:-.02,lhx:.25,lhy:.86+b,lhz:.1,rhx:-.25,rhy:.86+b,rhz:.1,lfx:.13,rfx:-.12,lfz:.08,rfz:-.06})}
 /** Walking, jogging and sprinting from one model (gait.js). The sprint is exaggerated on purpose: a copy of a real
  * runner looks weak at the size it has on screen. Arms and legs reach their widest together, in the air, chest out. */
 run(p,dt){
  const v=p.speed,g=gait(v),k=clamp(v/11,0,1),r=g.run,o={};this.phase=(this.phase+dt*g.rate)%1;const w=this.phase*Math.PI*2,S=stretch(g)
  for(const [s,sg,ph] of [['l',1,this.phase],['r',-1,(this.phase+.5)%1]]){const [z,y,pitch,down]=foot(g,ph);o[s+'fx']=sg*mix(.095,.07,k);o[s+'fy']=y;o[s+'fz']=z+mix(.02,-.04,r);o[s+'fp']=pitch;o[s+'down']=down}
  const c0=Math.cos(w-S*Math.PI*2),walk=-Math.cos(w-.25),hold=mix(walk,c0*(1.18-.18*c0*c0),r),bounce=mix(-Math.cos(2*w),Math.cos(2*(w-S*Math.PI*2)),r),open=r*(bounce+1)/2
  // Straight down is 0, forward positive. Behind, the elbow is pulled up high; in front, the fist comes to the chin.
  for(const [s,c] of [['l',hold],['r',-hold]]){const e=(c+1)/2;o[s+'sw']=mix(.02,-.26,k*r)+c*mix(mix(.12,.42,clamp(v/3,0,1)),mix(.62,1.06,k),r);o[s+'el']=mix(mix(.22,mix(.95,1.12,k),r),mix(.42,mix(1.45,1.72,k),r),e);o[s+'in']=mix(mix(.04,.02,r),mix(.12,.42,r),e)*mix(.6,1,k)}o.fk=1
  return this.pose({...o,hy:mix(.925+.012*bounce,.905+(.03+.03*k)*bounce+.008,r),hz:.03*k*open,hx:.018*Math.sin(w)*(1-r*.4),lean:mix(mix(.02,.07,clamp(v/3,0,1)),mix(.16,.40,k)-.04*k*open,r),twist:mix(.07,.21*k+.03,r)*hold,ctwist:-mix(.09,.30*k+.04,r)*hold,roll:.035*Math.sin(w)-p.lean*.22*k,chest:mix(.03,-.05*k-.09*k*open,r),head:-mix(.03,.24*k+.04*k*open,r),knee:.05,out:.45})
 }
 /** Arms out, one foot in front of the other, a slow sway that grows when the runner has just landed or turned. */
 beam(p,dt){
  const v=p.speed,g=gait(Math.max(v,.01)),go=clamp(v/1.2,0,1),o={};if(v>.3)this.phase=(this.phase+dt*g.rate)%1;const w=this.phase*Math.PI*2,n=Math.sin(this.t*2.3)*.6+Math.sin(this.t*3.7)*.4,wob=n*(.05+(p.landed>0?.18:0)+Math.min(.1,Math.abs(p.lean)*.25))
  for(const [s,sg,ph] of [['l',1,this.phase],['r',-1,(this.phase+.5)%1]]){const [z,y,pitch,down]=foot(g,ph);o[s+'fx']=sg*mix(.05,.012,go);o[s+'fy']=mix(.095,y*.8+.02,go);o[s+'fz']=mix(sg*.13,z*.92,go);o[s+'fp']=pitch*.7*go;o[s+'down']=down||go<.5}
  return this.pose({...o,hy:.905,hx:-wob*.25,lean:.06,chest:.02,head:.16,roll:wob*.8,ctwist:.05*Math.sin(w)*go,lhx:.66,rhx:-.66,lhy:1.32+wob*1.6,rhy:1.32-wob*1.6,lhz:.08+.08*Math.sin(w)*go,rhz:.08-.08*Math.sin(w)*go,pole:-.6,out:.3,knee:.12})
 }
 /** Heels in: the weight stays behind the feet until the speed is gone. */
 stop(p){const k=clamp(p.speed/8,.25,1),s=Math.sin(this.t*17)*.012*k;return this.pose({hy:.9-.13*k,hz:-.17*k,lean:-.16*k,chest:.2*k,head:.02,twist:.16,ctwist:-.2,lfx:.12,lfy:.1+s,lfz:.44*k,lfp:-.34*k,rfx:-.13,rfy:.095,rfz:.08*k,rfp:0,lhx:.5,lhy:1.2,lhz:.3,rhx:-.52,rhy:1.12,rhz:.12,out:.7,pole:-.5,knee:.25,roll:-p.lean*.25})}
 /** Toes at the edge: leaning back from it, arms searching for balance, eyes down. */
 brim(){const a=this.t*7,q=Math.exp(-this.edgeTime*1.6);return this.pose({hy:.9,hz:-.09,lean:-.05-.1*q+.05*Math.sin(a*.7)*q,chest:.06,head:.34,lfx:.12,lfz:.06,rfx:-.12,rfz:-.12,lhx:.42+.14*q+.12*Math.cos(a)*q,lhy:1.0+.22*q+.16*Math.sin(a)*q,lhz:.12,rhx:-.42-.14*q-.12*Math.cos(a+1)*q,rhy:1.0+.22*q+.16*Math.sin(a+1)*q,rhz:.12,out:.6,pole:-.5,knee:.2})}
 /** Over one shoulder, tucked; the turn itself is done by the whole figure. */
 roll(p){const t=clamp(p.time/.54,0,1),tuck=Math.sin(clamp(t*1.12,0,1)*Math.PI)**.6;return this.pose({spin:ease(clamp((t-.04)/.86,0,1))*Math.PI*2,hy:mix(.84,.5,tuck),lean:mix(.4,1.0,tuck),chest:.5*tuck,head:.55*tuck,twist:.25*tuck,lhx:.2,lhy:mix(.5,.42,tuck),lhz:.42,rhx:-.24,rhy:mix(.6,.4,tuck),rhz:.36,lfx:.12,rfx:-.1,lfy:mix(.1,.24,tuck),rfy:mix(.12,.3,tuck),lfz:mix(.36,.24,tuck),rfz:mix(-.44,.1,tuck),lfp:.3*tuck,rfp:.4*tuck,out:.8,pole:-.4,knee:.35})}
 air(p){const up=clamp(p.vel.y/8,-1,1),t=(1-up)/2,l=this.lead?1:-1,s=l>0?['l','r']:['r','l'],o={};o[s[0]+'fx']=.09*l;o[s[1]+'fx']=-.09*l
  o[s[0]+'fy']=mix(.52,.30,t);o[s[0]+'fz']=mix(.30,.24,t);o[s[1]+'fy']=mix(.16,.26,t);o[s[1]+'fz']=mix(-.42,-.12,t);o[s[1]+'fp']=.7*(1-t);o[s[0]+'fp']=-.1
  o.lhx=mix(.34,.52,t);o.rhx=-mix(.34,.52,t);o[s[0]+'hy']=mix(1.18,1.42,t);o[s[1]+'hy']=mix(1.62,1.5,t);o[s[0]+'hz']=mix(-.12,.02,t);o[s[1]+'hz']=mix(.34,.2,t);return this.pose({...o,lean:mix(.2,.12,t),chest:.06,head:-.12+.2*t,hy:.97,out:.6})}
 climb(p){const c=p.on,y=p.y,L=.686,o={},hx={pipe:.05,ladder:.19,wall:.3}[c.type],fx={pipe:.1,ladder:.13,wall:.22}[c.type],hz={pipe:.29,ladder:.27,wall:.3}[c.type],side=c.type==='wall'?p.side*.9:0
  const hold=(u,hi,lo)=>{u=((u%1)+1)%1;return u<.7?mix(hi,lo,u/.7):mix(lo,hi,ease((u-.7)/.3))},off=u=>{u=((u%1)+1)%1;return u>.7?Math.sin((u-.7)/.3*Math.PI)*.09:0}
  for(const [s,g,h] of [['l',1,0],['r',-1,.5]]){const u=y/L+h,w=y/L+h+.42,wob=c.type==='wall'?Math.sin(Math.floor(u)*7.3+h*9+Math.round(side*2))*.09:0;o[s+'hx']=g*hx+wob;o[s+'hy']=hold(u,1.98,1.5);o[s+'hz']=hz-off(u);o[s+'fx']=g*fx+wob*.5;o[s+'fy']=hold(w,.62,.14);o[s+'fz']=hz-.10-off(w);o[s+'fp']=-.15}
  const sway=Math.cos(y/L*Math.PI*2);return this.pose({...o,hy:.93,hz:-.04,hx:sway*.03,lean:-.04,chest:.08,roll:sway*.04,twist:sway*.08,head:-.35,pole:-.55,out:.9,knee:.55})}
 /** Hands over the edge, feet against the wall; sideways the hands go one after the other. */
 hang(p){const l=p.on,v=(p.vel.x*-l.nz+p.vel.z*l.nx)||0,go=Math.abs(v)>.2;this.reach=((this.reach??0)+(go?.028:0))%1;const w=this.reach*Math.PI*2,k=go?1:0,a=Math.max(0,Math.sin(w))*k,b=Math.max(0,-Math.sin(w))*k,z=.36,s=Math.sin(this.t*1.9)*.012,y=l.y-p.pos.y+.01
  return this.pose({lhx:.23+a*.1,rhx:-.23-b*.1,lhy:y+a*.05,rhy:y+b*.05,lhz:z,rhz:z,hy:.93+s,hz:-.02,hx:Math.sin(w)*.03*k,lean:-.03,chest:.1,head:-.3,lfx:.14,rfx:-.12,lfy:.34+a*.06,rfy:.2+b*.06,lfz:.2,rfz:.17,lfp:-.3,rfp:-.2,pole:-.45,out:.9,knee:.5,roll:Math.sin(w)*.04*k})}
 bar(p){const go=p.t/.62,o={},u=h=>(((go+h)%1)+1)%1,z=h=>{const q=u(h);return q<.65?mix(.26,-.16,q/.65):mix(-.16,.26,ease((q-.65)/.35))},dip=h=>{const q=u(h);return q>.65?Math.sin((q-.65)/.35*Math.PI)*.10:0},sw=Math.sin(go*Math.PI*2)*.12+Math.sin(this.t*1.6)*.03
  return this.pose({lhx:.03,lhy:2.13-dip(0),lhz:z(0),rhx:-.03,rhy:2.13-dip(.5),rhz:z(.5),hy:.98,hz:sw*.35,lean:sw,twist:sw*1.2,chest:-.03,head:-.15,lfx:.1,rfx:-.1,lfy:.17,rfy:.24,lfz:-.12-sw,rfz:-.02-sw*.6,lfp:.7,rfp:.6,pole:-.2,out:1})}
 zip(p){const s=Math.sin(this.t*2.1)*.03;return this.pose({lhx:.09,lhy:2.17,lhz:.02,rhx:-.09,rhy:2.17,rhz:.05,hy:1.02,hz:-.13+s,lean:.34+s,chest:.04,head:-.4,lfx:.1,rfx:-.1,lfy:.36,rfy:.27,lfz:-.38,rfz:-.52,lfp:.9,rfp:.9,pole:-.2,out:1})}
 /** Hands stay on the edge they took hold of while the body goes past them. Low walls are vaulted on one hand. */
 rise(p){
  const on=p.on,t=clamp(p.time/on.length,0,1),e=on.edge,l=this.lead?1:-1,a=l>0?'l':'r',b=l>0?'r':'l',o={}
  if(!e){const dy=on.to.y-p.pos.y,z=clamp(Math.hypot(on.to.x-p.pos.x,on.to.z-p.pos.z)-.2,-.25,.42),h=clamp(dy+.03,.12,2.1),tuck=Math.sin(clamp(t*1.15,0,1)*Math.PI),q=clamp((t-.8)/.2,0,1);return this.pose({lhx:.23,rhx:-.23,lhy:mix(h,1,q),rhy:mix(h,1,q),lhz:z,rhz:z,[a+'fx']:.12*l,[b+'fx']:-.1*l,[a+'fy']:.1+tuck*.5,[a+'fz']:.05+tuck*.22,[b+'fy']:.1+tuck*.22,[b+'fz']:-.1*tuck,[b+'fp']:.5*tuck,lean:.1+tuck*.5,chest:.1,hy:.95-tuck*.12,hz:-.05*tuck,head:-.25*tuck,out:.8,pole:-.8})}
  const y=e.y-p.pos.y,z=(e.x-p.pos.x)*on.dir.x+(e.z-p.pos.z)*on.dir.z
  if(on.rise<1.25&&on.speed>2){ // speed vault: near hand on top, legs swung past the other side
   const k=Math.sin(t*Math.PI),h=clamp(z+.1,-.5,.5);return this.pose({[a+'hx']:.3*l,[a+'hy']:mix(y+.03,.95,clamp((t-.75)/.25,0,1)),[a+'hz']:h,[b+'hx']:-.5*l,[b+'hy']:1.25,[b+'hz']:.3,hx:-.1*l*k,hy:.95+.05*k,lean:.12+.42*k,roll:-.3*l*k,twist:.35*l*k,ctwist:-.1*l*k,head:-.35*k,[a+'fx']:mix(.1*l,-.22*l,k),[a+'fy']:mix(.12,.62,k),[a+'fz']:mix(-.25,.32,t),[b+'fx']:-.3*l,[b+'fy']:mix(.12,.74,k),[b+'fz']:mix(.1,.42,k),[a+'fp']:.4*k,[b+'fp']:.2*k,out:.7,pole:-.5,knee:.2})}
  const pull=clamp(t/.42,0,1),step=ease(clamp((t-.34)/.34,0,1)),up=ease(clamp((t-.68)/.32,0,1)),face=z-.13 // the wall's face, for the feet
  const hy=mix(clamp(y+.02,.1,2.15),mix(.95,1.0,up),up),hz=clamp(z+.07,-.4,.5)
  return this.pose({lhx:mix(.24,.27,up),rhx:-mix(.24,.27,up),lhy:hy,rhy:hy,lhz:mix(hz,.06,up),rhz:mix(hz,.06,up),
   [a+'fx']:.14*l,[a+'fy']:mix(mix(.3,.42,pull),Math.max(.095,y+.095),step)*(1-up)+.095*up,[a+'fz']:mix(Math.min(face,.16),z+.2,step)*(1-up)+.03*up,[a+'fp']:mix(.45,-.05,step),
   [b+'fx']:-.11*l,[b+'fy']:mix(.2,.24,pull)*(1-up)+.095*up,[b+'fz']:Math.min(face,.1)*(1-up)-.03*up,[b+'fp']:.7*(1-up),
   lean:.05+.62*Math.sin(clamp(t*1.1,0,1)*Math.PI),chest:.12,hy:.95-.14*Math.sin(t*Math.PI),hz:-.06*(1-step),head:-.32*(1-t),out:.85,pole:-.75,knee:.42})}
 slide(){return this.pose({hy:.3,hz:-.12,lean:-.62,chest:.12,head:.5,twist:.2,lfx:.1,lfy:.13,lfz:.66,lfp:-.5,rfx:-.16,rfy:.14,rfz:.16,rfp:.2,lhx:.4,lhy:.95,lhz:.0,rhx:-.38,rhy:.12,rhz:-.42,out:.8,knee:.4})}
 update(p,dt,t){
  this.t=t;const s=p.state==='ground'?(p.balance?'beam':p.speed>.35?'run':'idle'):p.state
  if(s!==this.state){if(s==='air'||s==='rise')this.lead=!this.lead;this.from={...this.now};this.blend=0;this.length=s==='roll'?.09:s==='run'&&this.state==='roll'?.2:s==='run'&&this.state==='idle'||s==='idle'?.18:s==='climb'||s==='bar'||s==='zip'||s==='hang'?.2:s==='beam'||this.state==='beam'?.24:.13;if(this.from.spin>Math.PI)this.from.spin-=Math.PI*2;this.state=s;this.feet.l=this.feet.r=null}
  let goal=s==='run'?this.run(p,dt):s==='beam'?this.beam(p,dt):s==='idle'?this.idle(t):this[s](p)
  // On foot: braking, the brim of a roof and the give of the knees are laid over whatever the legs are doing.
  const W=this.w,near=(k,on,a,b)=>W[k]+=(on-W[k])*(1-Math.exp(-(on>W[k]?a:b)*dt)),foot=s==='run'||s==='idle',slow=dt>0&&foot&&this.footed>.12?(this.v0-p.speed)/dt:0;this.v0=p.speed;this.footed=foot?(this.footed??0)+dt:0
  near('stop',foot&&(p.skid>0||slow>14&&p.speed>2)?1:0,26,9);const rim=foot&&p.brink&&p.brink.gap<.4&&p.speed<1&&Math.sin(this.yaw)*p.brink.nx+Math.cos(this.yaw)*p.brink.nz>.3;this.edgeTime=rim?(this.edgeTime??0)+dt:0;near('edge',rim?1:0,9,8)
  const blend=(q,k)=>{if(k>.01){const g={...goal};for(const n in q)if(typeof q[n]==='number')g[n]=mix(goal[n]??0,q[n],k);goal=g}};if(foot){blend(this.stop(p),W.stop*.92);blend(this.brim(),W.edge)}
  if(p.landed>0&&(foot||s==='beam')){ // deeper falls bend the knees further, and from high up a hand goes to the ground
   if(!this.sank){this.sank=clamp(((p.impact||1)-.6)/5,.12,1)*(s==='beam'?.6:1)}const T0=p.impact>1.6?.32:.14,u=1-p.landed/T0,k=Math.sin(clamp(u*1.25+.12,0,1)*Math.PI)*this.sank;goal={...goal};goal.hy-=k*.4;goal.lean+=k*.5;goal.hz=(goal.hz??0)-k*.05;goal.head-=k*.35;if(this.sank>.62&&p.speed<4){goal.rhx=mix(goal.rhx,-.26,k);goal.rhy=mix(goal.rhy,.14,k);goal.rhz=mix(goal.rhz,.36,k);goal.fk=goal.fk*(1-k)}}else this.sank=0
  if(p.touch&&p.time-p.touch.at<.12&&s!=='beam'){const f=-(Math.sin(this.yaw)*p.touch.nx+Math.cos(this.yaw)*p.touch.nz);if(f>.5)for(const q of ['lfz','rfz','lhz','rhz'])goal[q]=Math.min(goal[q],.24)} // nothing goes through the wall in front
  this.blend=Math.min(1,this.blend+dt/this.length);if(this.blend<1){const e=ease(this.blend);for(const k in goal)if(typeof goal[k]==='number')goal[k]=mix(this.from[k]??goal[k],goal[k],e)}this.now={...goal};
  // Steps and snaps in the simulation are smoothed for the eye.
  if(this.smoothY===null||Math.abs(this.smoothY-p.pos.y)>1.2)this.smoothY=p.pos.y;this.smoothY+=(p.pos.y-this.smoothY)*(s==='air'||s==='zip'?1:Math.min(1,dt*(s==='run'||s==='idle'?16:40)))
  let d=p.yaw-this.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));this.yaw+=d*Math.min(1,dt*16);this.root.position.set(p.pos.x,this.smoothY,p.pos.z);this.root.rotation.y=this.yaw
  this.plant(goal,s,p);const spin=goal.spin??0;this.tumble.rotation.x=spin;this.tumble.position.set(0,.46-.46*Math.cos(spin),-.46*Math.sin(spin));this.apply(goal)
  // Rolling: whatever part is lowest touches the ground, so the figure neither floats nor sinks in.
  if(spin>.01&&spin<Math.PI*2-.01){this.root.updateMatrixWorld(true);let low=9;for(const n in this.bones)low=Math.min(low,this.bones[n].matrixWorld.elements[13]);const w=Math.min(1,Math.sin(spin/2)*2.5);this.tumble.position.y-=(low-this.root.position.y-.1)*w}
 }
 /** Called once per picture: puts the contact patches under hips and feet. */
 settle(){
  const d=this.shade.geometry.attributes.dark;this.root.updateMatrixWorld(true);TURN.setFromAxisAngle(SIZE.set(0,1,0),this.yaw);[['hips',.95,1.05,.40,.6],['footL',.20,.42,.72,.42],['footR',.20,.42,.72,.42]].forEach(([n,w,l,k,reach],i)=>{const e=this.bones[n].matrixWorld.elements,Y=this.root.position.y,y=this.floor(e[12],Y,e[14]),h=y===null?9:Math.max(0,i?e[13]-y-.09:Y-y);const f=Math.max(0,1-h/reach);d.setX(i,this.root.visible?k*f*f:0);SPOT.set(e[12],(y??-99)+.012,e[14]);SIZE.set(w*(1+h*.6),1,l*(1+h*.6));this.shade.setMatrixAt(i,PATCH.compose(SPOT,TURN,SIZE))});d.needsUpdate=this.shade.instanceMatrix.needsUpdate=true
 }
 /** A foot that is down keeps its place in the world, whatever the body above it does, and stands at the height of the floor there. */
 plant(o,s,p){
  const c=Math.cos(this.yaw),n=Math.sin(this.yaw),walk=(s==='run'||s==='beam')&&this.w.stop<.3,X=this.root.position
  for(const k of ['l','r']){const x=o[k+'fx'],z=o[k+'fz'];let wx=X.x+x*c+z*n,wz=X.z-x*n+z*c;const down=walk&&o[k+'down'];let f=this.feet[k]
   if(down){if(!f)f=this.feet[k]={x:wx,z:wz};const e=Math.hypot(f.x-wx,f.z-wz);if(e<.26){wx=f.x;wz=f.z;const dx=wx-X.x,dz=wz-X.z;o[k+'fx']=dx*c-dz*n;o[k+'fz']=dx*n+dz*c}else this.feet[k]=null}else this.feet[k]=null
   if(s==='run'||s==='beam'||s==='idle'){const h=this.floor(wx,X.y,wz),want=h===null?0:clamp(h-X.y,-.3,.4);const e=this[k+'step']??0;this[k+'step']=e+(want-e)*.35;o[k+'fy']+=this[k+'step']}else this[k+'step']=0}
 }
 apply(o){
  const {rest:r,bones:b,len}=this,W={},P={};const H=euler(o.lean*.45,o.twist,o.roll),S=euler(o.lean*.8+o.chest*.5,o.twist*.4+o.ctwist*.5,o.roll*.5),C=euler(o.lean+o.chest,o.ctwist,0),N=euler(o.lean*.6+o.head*.5+o.chest*.5,o.ctwist*.3,0),D=euler(o.lean*.5+o.head+.08,0,0)
  const next=(a,q,c)=>r[c].p.clone().sub(r[a].p).applyQuaternion(q)
  P.hips=V(o.hx,o.hy-.95+r.hips.p.y,o.hz);W.hips=H;P.spine=P.hips.clone().add(next('hips',H,'spine'));W.spine=S;P.chest=P.spine.clone().add(next('spine',S,'chest'));W.chest=C;W.neck=N;W.head=D
  for(const [s,g] of [['L',1],['R',-1]]){
   const k=s.toLowerCase(),sh=P.chest.clone().add(next('chest',C,'upperarm'+s)),hand=V(o[k+'hx'],o[k+'hy'],o[k+'hz']),ap=V(g*o.out,-.55,o.pole);let [e,hd]=this.ik(sh,hand,len.arm,len.fore,ap)
   if(o.fk>0){ // swing given as angles: place elbow and hand directly, then mix with the reaching pose
    const t=o[k+'sw'],u=t+o[k+'el'],i=o[k+'in'],yaw=o.ctwist*.5,back=clamp(-t,0,1),turn=v=>v.applyAxisAngle(UP,yaw),fe=turn(V(g*(.17+.10*back),-Math.cos(t),Math.sin(t)).normalize()).multiplyScalar(len.arm).add(sh),fh=turn(V(-g*i,-Math.cos(u),Math.sin(u)).normalize()).multiplyScalar(len.fore).add(fe)
    e=e.lerp(fe,o.fk);hd=hd.lerp(fh,o.fk);ap.lerp(e.clone().sub(sh.clone().add(hd).multiplyScalar(.5)).normalize(),o.fk)}
   W['upperarm'+s]=between(this.dir['upperarm'+s],V(g*.2,0,-1),e.clone().sub(sh),ap);W['forearm'+s]=between(this.dir['forearm'+s],V(g*.2,0,-1),hd.clone().sub(e),ap);W['hand'+s]=W['forearm'+s]
   const hp=P.hips.clone().add(next('hips',H,'thigh'+s)),foot=V(o[k+'fx'],o[k+'fy'],o[k+'fz']),kp=V(g*o.knee,.1,1),[kn,an]=this.ik(hp,foot,len.thigh,len.shin,kp)
   W['thigh'+s]=between(this.dir['thigh'+s],V(0,0,1),kn.clone().sub(hp),kp);W['shin'+s]=between(this.dir['shin'+s],V(0,0,1),an.clone().sub(kn),kp);W['foot'+s]=euler(o[k+'fp'],g*.08,0)
  }
  const world={};for(const n of ['hips','spine','chest','neck','head','upperarmL','forearmL','handL','upperarmR','forearmR','handR','thighL','shinL','footL','thighR','shinR','footR']){const w=world[n]=W[n].clone().multiply(r[n].q),pa=b[n].parent;b[n].quaternion.copy(pa.isBone?world[pa.name].clone().invert().multiply(w):w)}
  b.hips.position.copy(P.hips)
 }
 ik(a,c,l1,l2,pole){const d=c.clone().sub(a),m=l1+l2-.002,l=clamp(d.length(),.08,m);d.normalize();const end=a.clone().addScaledVector(d,l),k=(l1*l1-l2*l2+l*l)/(2*l),h=Math.sqrt(Math.max(0,l1*l1-k*k)),n=pole.clone().addScaledVector(d,-pole.dot(d));if(n.lengthSq()<1e-6)n.set(0,0,1);n.normalize();return [a.clone().addScaledVector(d,k).addScaledVector(n,h),end]}
}
