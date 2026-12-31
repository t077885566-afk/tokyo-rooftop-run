// How feet travel, as plain numbers. A foot on the ground stays where it is: in the figure's own space it moves back
// exactly as fast as the body moves on. Pace, step length and time on the ground therefore always belong together.
const mix=(a,b,t)=>a+(b-a)*t,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),ease=t=>t*t*(3-2*t)
const table=(K,v)=>{for(let i=1;i<K.length;i++)if(v<=K[i][0]){const [a,b]=[K[i-1],K[i]];return mix(a[1],b[1],(v-a[0])/(b[0]-a[0]))}return K.at(-1)[1]}
/** cycles per second and metres covered while one foot is down */
const RATE=[[0,.75],[1.5,1.2],[3,1.62],[7,1.78],[11,2.1]],REACH=[[0,.3],[1.5,.7],[3,.94],[7,1.04],[11,1.16]]
export const gait=v=>{const rate=table(RATE,v),reach=Math.min(table(REACH,v),v*.62/rate);return {rate,reach,down:v>.05?reach*rate/v:.62,run:ease(clamp((v-3.4)/2.6,0,1)),front:mix(.5,.38,ease(clamp((v-3)/6,0,1)))}}
/** Moment of the widest reach, both legs in the air at once when running. */
export const stretch=g=>g.down+.15*(1-g.down)
/** Smooth curve through keys [u, forward, up, toe angle]; the ends keep the pace of the foot on the ground. */
function track(K,u,s0){let i=0;while(i<K.length-2&&u>K[i+1][0])i++;const b=K[i],c=K[i+1],h=c[0]-b[0],t=(u-b[0])/h
 return [1,2,3].map(m=>{const d=j=>{if(j<=0||j>=K.length-1)return m===1?s0:0;return (K[j+1][m]-K[j-1][m])/(K[j+1][0]-K[j-1][0])},p=d(i)*h,q=d(i+1)*h;return ((2*t-3)*t*t+1)*b[m]+((t-2)*t+1)*t*p+(3-2*t)*t*t*c[m]+(t-1)*t*t*q})}
/** One foot at a phase of the stride: [forward, height of the ankle, toe angle, is it down]. */
export function foot(g,ph){
 const a=g.reach*g.front,b=g.reach-a,d=g.down;if(ph<d){const t=ph/d,heel=clamp((t-.6)/.4,0,1);return [a-g.reach*t,.095+heel*heel*mix(.05,.1,g.run),mix(-.28,0,Math.min(1,t*5))+heel*mix(.5,.8,g.run),true]}
 const u=(ph-d)/(1-d),back=-g.reach/d*(1-d)*.35,wide=Math.min(.86,.15+.5/(1-d)),k=mix(.72,1,clamp((g.reach-1)/.16,0,1))
 const W=[[0,-b,.15,.5],[.3,-b*.45,.23,.6],[.62,a*.35,.15,.1],[.86,a*1.06,.14,-.3],[1,a,.095,-.28]]
 const R=[[0,-b,.195,.8],[.15,-.82*k,.42*k,1.2],[.36,-.42*k,.62*k,1.25],[.55,.12,.53*k,.6],[wide,.73*k,.33*k,-.25],[1,a,.095,-.28]]
 const w=g.run<1?track(W,u,back):null,r=g.run>0?track(R,u,back):null;return [...[0,1,2].map(i=>w&&r?mix(w[i],r[i],g.run):(w??r)[i]),false]
}
