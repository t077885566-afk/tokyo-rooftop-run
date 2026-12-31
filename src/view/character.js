// Poses the skinned runner. Every pose is a handful of targets in the figure's own space
// (y up, z forward, +x its left); limbs follow by two-bone IK, state changes cross-fade.
import * as T from 'three'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),UP=new T.Vector3(0,1,0),Q=()=>new T.Quaternion(),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t)
const frame=(d,p)=>{const y=d.clone().normalize(),z=p.clone().addScaledVector(y,-p.dot(y));if(z.lengthSq()<1e-6)z.set(1,0,0).addScaledVector(y,-y.x);z.normalize();return new T.Matrix4().makeBasis(V().crossVectors(y,z),y,z)}
const between=(d0,p0,d1,p1)=>Q().setFromRotationMatrix(frame(d1,p1).multiply(frame(d0,p0).transpose()))
const euler=(x,y,z)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ'))
/** One foot through a full stride: phase, forward, up, toe angle. The other foot is half a cycle later. */
const STRETCH=.42,STRIDE=[[0,.44,.11,-.22],[.10,.14,.095,0],[.21,-.30,.10,.32],[.31,-.64,.21,.95],[STRETCH,-.80,.43,1.25],[.55,-.44,.63,1.3],[.69,.10,.53,.65],[.81,.50,.43,.1],[STRETCH+.5,.72,.31,-.28]]
/** Smooth closed curve through the keys. */
const track=(K,t)=>{const n=K.length;let i=n-1;for(let j=0;j<n;j++)if(t>=K[j][0])i=j;const at=j=>{const q=Math.floor(j/n),k=K[j-q*n];return [k[0]+q,...k.slice(1)]},[a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)],h=c[0]-b[0],u=(t-b[0])/h
 return [1,2,3].map(m=>{const s0=(c[m]-a[m])/(c[0]-a[0])*h,s1=(d[m]-b[m])/(d[0]-b[0])*h;return ((2*u-3)*u*u+1)*b[m]+(((u-2)*u)+1)*u*s0+(3-2*u)*u*u*c[m]+(u-1)*u*u*s1})}
export class Character{
 constructor(gltf,materials){
  this.root=new T.Group();this.model=gltf;this.root.add(gltf);this.bones={};this.rest={};gltf.updateMatrixWorld(true)
  gltf.traverse(o=>{if(o.isBone){this.bones[o.name]=o;this.rest[o.name]={p:o.getWorldPosition(V()),q:o.getWorldQuaternion(Q())}}if(o.isMesh){o.material=materials(o.material.name);o.castShadow=o.receiveShadow=true;o.frustumCulled=false}})
  const r=this.rest,d=(a,b)=>r[b].p.clone().sub(r[a].p);this.len={arm:d('upperarmL','forearmL').length(),fore:d('forearmL','handL').length(),thigh:d('thighL','shinL').length(),shin:d('shinL','footL').length()}
  this.dir={};for(const s of ['L','R'])Object.assign(this.dir,{['upperarm'+s]:d('upperarm'+s,'forearm'+s),['forearm'+s]:d('forearm'+s,'hand'+s),['thigh'+s]:d('thigh'+s,'shin'+s),['shin'+s]:d('shin'+s,'foot'+s)})
  this.phase=0;this.now=this.idle(0);this.from=null;this.blend=1;this.state='';this.smoothY=null;this.yaw=0;this.roll=0
 }
 // numbers only, so poses can be mixed
 pose(o){return {hx:0,hy:.95,hz:0,lean:0,twist:0,roll:0,chest:0,ctwist:0,head:0,lhx:.27,lhy:.93,lhz:.06,rhx:-.27,rhy:.93,rhz:.06,lfx:.1,lfy:.095,lfz:.02,rfx:-.1,rfy:.095,rfz:-.02,lfp:0,rfp:0,pole:-1,out:.35,knee:.12,fk:0,lsw:-.05,lel:.4,lin:.1,rsw:-.05,rel:.4,rin:.1,...o}}
 idle(t){const b=Math.sin(t*1.7)*.006;return this.pose({hy:.935+b,lean:.03,chest:.03+b*2,head:-.02,lhx:.25,lhy:.86+b,lhz:.1,rhx:-.25,rhy:.86+b,rhz:.1,lfx:.13,rfx:-.12,lfz:.08,rfz:-.06})}
 /** Exaggerated on purpose: a copy of a real runner looks weak at the size it has on screen. Both legs and both
  * arms reach their widest at the same moment (STRETCH), in the air, with the chest pushed out. */
 run(p,dt){
  const v=p.speed,k=clamp(v/11,0,1),f=mix(1.1,1.95,k);this.phase=(this.phase+dt*f)%1;const w=this.phase*Math.PI*2,o={},far=mix(.34,1,k),high=mix(.28,1,k)
  for(const [s,sg,ph] of [['l',1,this.phase],['r',-1,(this.phase+.5)%1]]){const [z,y,pitch]=track(STRIDE,ph);o[s+'fx']=sg*mix(.1,.07,k);o[s+'fy']=.095+(y-.095)*high;o[s+'fz']=z*far;o[s+'fp']=pitch*mix(.4,1,k)}
  const wide=Math.cos(w-STRETCH*Math.PI*2),hold=wide*(1.18-.18*wide*wide),bounce=Math.cos(2*(w-STRETCH*Math.PI*2)),open=(bounce+1)/2
  // Straight down is 0, forward positive. Behind, the elbow is pulled up high; in front, the fist comes to the chin.
  for(const [s,c] of [['l',hold],['r',-hold]]){const e=(c+1)/2;o[s+'sw']=mix(-.08,-.26,k)+c*mix(.3,1.06,k);o[s+'el']=mix(mix(.5,1.12,k),mix(.75,1.72,k),e);o[s+'in']=mix(.02,.42,e)*mix(.6,1,k)}o.fk=1
  return this.pose({...o,hy:.915+(.058*bounce+.008)*k,hz:.03*k*open,hx:.012*Math.sin(w),lean:mix(.05,.40,k)-.04*k*open,twist:.21*hold*k,ctwist:-.30*hold*k,roll:.035*Math.sin(w)-p.lean*.12*k,chest:mix(.04,-.05,k)-.09*k*open,head:-mix(.05,.24,k)-.04*k*open,knee:.05,out:.45})
 }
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
 rise(p){const {to,from,length}=p.on,t=clamp(p.time/length,0,1),dy=to.y-p.pos.y,reach=Math.hypot(to.x-p.pos.x,to.z-p.pos.z),z=clamp(reach-.2,-.25,.42),o={};const h=clamp(dy+.03,.12,2.1),tuck=Math.sin(clamp(t*1.15,0,1)*Math.PI),l=this.lead?1:-1
  o.lhx=.23;o.rhx=-.23;o.lhy=h;o.rhy=h;o.lhz=o.rhz=z;if(t>.8){const e=(t-.8)/.2;o.lhy=mix(h,1,e);o.rhy=mix(h,1,e)}
  const a=l>0?'l':'r',b=l>0?'r':'l';o[a+'fx']=.12*l;o[b+'fx']=-.1*l;o[a+'fy']=.1+tuck*.5;o[a+'fz']=.05+tuck*.22;o[b+'fy']=.1+tuck*.22;o[b+'fz']=-.1*tuck;o[a+'fp']=0;o[b+'fp']=.5*tuck;return this.pose({...o,lean:.1+tuck*.5,chest:.1,hy:.95-tuck*.12,hz:-.05*tuck,head:-.25*tuck,out:.8,pole:-.8})}
 slide(){return this.pose({hy:.3,hz:-.12,lean:-.62,chest:.12,head:.5,twist:.2,lfx:.1,lfy:.13,lfz:.66,lfp:-.5,rfx:-.16,rfy:.14,rfz:.16,rfp:.2,lhx:.4,lhy:.95,lhz:.0,rhx:-.38,rhy:.12,rhz:-.42,out:.8,knee:.4})}
 update(p,dt,t){
  this.t=t;const s=p.state==='ground'?(p.speed>.6?'run':'idle'):p.state
  if(s!==this.state){if(s==='air'||s==='rise')this.lead=!this.lead;this.from={...this.now};this.blend=0;this.length=s==='run'&&this.state==='idle'?.16:s==='climb'||s==='bar'||s==='zip'?.2:.13;this.state=s}
  const goal=s==='run'?this.run(p,dt):s==='idle'?this.idle(t):this[s](p);if(p.landed>0&&(s==='run'||s==='idle')){const k=p.landed*(s==='idle'?1:.6);goal.hy-=k*.75;goal.lean+=k*.9;goal.head-=k*.6}
  this.blend=Math.min(1,this.blend+dt/this.length);if(this.blend<1){const e=ease(this.blend);for(const k in goal)goal[k]=mix(this.from[k],goal[k],e)}this.now=goal;this.apply(goal)
  // Steps and snaps in the simulation are smoothed for the eye.
  if(this.smoothY===null||Math.abs(this.smoothY-p.pos.y)>1.2)this.smoothY=p.pos.y;this.smoothY+=(p.pos.y-this.smoothY)*(s==='air'||s==='zip'?1:Math.min(1,dt*(s==='run'||s==='idle'?16:40)))
  let d=p.yaw-this.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));this.yaw+=d*Math.min(1,dt*16);this.root.position.set(p.pos.x,this.smoothY,p.pos.z);this.root.rotation.y=this.yaw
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
