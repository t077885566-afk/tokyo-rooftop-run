// Draws the modular facades: a light version of every cell in one mesh, and the detailed one around the camera.
// Rooms behind the glass are computed in the shader (no geometry), seeded per window.
import * as T from 'three'
import {MODULES} from '../walls.js'
import {group,sphere} from './lod.js'
import {open} from '../lamps.js'
import {GOODS} from './inside.js'
const HEAD=`attribute vec3 _cell;attribute vec4 place,extent,shade;attribute vec2 facing;varying vec3 vAt,vHere,vTone,vSide,vFace;varying vec2 vLocal;flat varying vec4 vCellInfo;flat varying float vPart;flat varying vec2 vSize;
`,PLACE=`vec3 side=vec3(facing.y,0.,-facing.x),front=vec3(facing.x,0.,facing.y);vec2 lp=position.xy+_cell.xy*(extent.xy*.5-1.5);
`
const vertex=(hide,shadow)=>s=>{
 s.vertexShader=(hide?'uniform vec4 focus;\n':'')+(shadow?'attribute vec3 _cell;attribute vec4 place,extent;attribute vec2 facing;\n':HEAD)+s.vertexShader
  .replace('#include <beginnormal_vertex>',PLACE+'vec3 objectNormal=side*normal.x+vec3(0.,normal.y,0.)+front*normal.z;')
  .replace('#include <begin_vertex>',(shadow?PLACE:'')+`vec3 transformed=place.xyz+side*lp.x+vec3(0.,lp.y,0.)+front*position.z;${hide?'if(distance(place.xyz,focus.xyz)<focus.w)transformed=vec3(0.,-900.,0.);':''}${shadow?'':'vAt=transformed;vHere=front;vSide=side;vFace=normal;vLocal=lp;vSize=extent.xy;vCellInfo=vec4(extent.zw,place.w,shade.a*255.);vPart=_cell.z;vTone=shade.rgb;'}`)
}
const FRAGMENT=`uniform sampler2D scan,scanN,brick,brickN,rainGrain;uniform float night,detail;varying vec3 vAt,vHere,vTone,vSide,vFace;varying vec2 vLocal;flat varying vec4 vCellInfo;flat varying float vPart;flat varying vec2 vSize;
 float h1(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
 float gloss,metal,mirror;vec3 bump,shine;
 // A room of the size of the cell behind the pane: walls, floor, ceiling, a curtain and some furniture.
 vec3 room(vec3 eye,vec2 p,vec2 size,float key,float shop,out float drawn){
  float deep=shop>.5?4.:3.1;vec3 d=eye;d.xy/=1.;vec2 half_=size*.5;vec3 inv=1./(abs(d)+1e-4);vec3 q=vec3(p,0.);
  float tx=shop>.5?1e3:(half_.x-sign(d.x)*q.x)*inv.x,ty=(half_.y-sign(d.y)*q.y)*inv.y,tz=deep*inv.z,t=min(min(tx,ty),tz);vec3 h=q+d*t;
  vec3 paint=mix(vec3(.62,.55,.45),vec3(.66,.66,.62),h1(vec3(key,3.,1.)));vec3 c=paint;
  if(t==ty)c=d.y>0.?vec3(.8):vec3(.30,.2,.12);else if(t==tz){vec2 w=h.xy/half_;float cab=step(w.y,-.05+.5*h1(vec3(floor(w.x*2.+key),key,2.)))*step(.35,h1(vec3(floor(w.x*2.+key),key,5.)));c=mix(c,mix(vec3(.16,.1,.06),vec3(.4,.4,.38),h1(vec3(floor(w.x*2.+key),key,9.))),cab);}
  if(shop>.5&&t==tz){c=shelf(vec2(h.x,h.y+half_.y),step(.6,h1(vec3(key,1.,6.)))*2.,key,length(fwidth(vAt))*2.)*1.5;c=mix(c,vec3(.2,.17,.14),step(1.95,h.y+half_.y));}
  vec3 lampAt=vec3(0.,half_.y-.12,-deep*.45);float fall=1./(1.+dot(h-lampAt,h-lampAt)*.33);c*=fall*1.5;
  if(t==ty&&d.y>0.)c+=smoothstep(.34,.26,length(h.xz-lampAt.xz))*2.2;
  // curtains hang 12 cm behind the pane and are drawn to a different width in every window
  float tc=.12*inv.z;vec2 k=p+d.xy*tc;float open=h1(vec3(key,7.,2.));drawn=shop>.5?0.:open<.42?1.:step(half_.x*(open*1.3-.35),abs(k.x));
  float fold=.72+.28*sin(k.x*46.+sin(k.x*13.+key)*1.6);vec3 cloth=mix(vec3(.62,.52,.36),mix(vec3(.5,.55,.55),vec3(.6,.38,.3),h1(vec3(key,11.,4.))),step(.5,h1(vec3(key,12.,4.))));
  float way=h1(vec3(key,21.,3.)),wide=k.x/half_.x,high=k.y/half_.y;
  if(shop<.5&&way>.80){float s=fract(k.y/.05);drawn=step(-1.+1.5*h1(vec3(key,5.,9.)),high);cloth=vec3(.60,.59,.55)*(.45+.6*s);fold=1.;} // venetian blind, pulled down to some height
  else if(shop<.5&&way>.66){drawn=1.;vec2 g=abs(fract(k/vec2(.30,.24))-.5);cloth=mix(vec3(.80,.74,.60),vec3(.16,.09,.05),step(.46,max(g.x,g.y)));fold=1.15;} // paper screens
  else if(shop<.5&&way>.40){float net=.55+.12*sin(k.x*90.)+.10*fold;c=mix(c,vec3(.78,.77,.72)*net,.62);drawn=max(drawn*step(.55,abs(wide)),0.);} // net curtain with the heavy one tied back
  return mix(c,cloth*fold*.42,drawn);}
`
const SURFACE=`
 float part=floor(vPart+.5),seed=vCellInfo.x,finish=floor(vCellInfo.y+.5),key=vCellInfo.z,row=vCellInfo.w-1.,far=length(fwidth(vAt));
 vec2 q=vec2(dot(vAt.xz,vSide.xz),vAt.y);if(abs(vFace.x)>.5)q.x=dot(vAt.xz,vHere.xz);if(abs(vFace.y)>.5)q=vec2(q.x,dot(vAt.xz,vHere.xz));
 vec3 own=pow(vTone,vec3(2.2));own=mix(vec3(dot(own,vec3(.3,.59,.11))),own,.55);gloss=.86;metal=0.;mirror=.14;bump=vec3(0.);shine=vec3(0.);
 vec3 s1=texture2D(scan,q*.31).rgb,s2=texture2D(scan,q*.083+.37).rgb,g1=texture2D(scanN,q*.31).xyz*2.-1.;float wear=clamp((dot(s1,vec3(.4))+dot(s2,vec3(.5)))*1.75,.35,1.6),base=h1(vec3(seed,2.,8.));vec3 col=own;
 float fine=1.-smoothstep(.006,.03,far),mid=1.-smoothstep(.03,.12,far);
 float streak=texture2D(rainGrain,vec2(q.x*.021,q.y*.0016+seed*.13)).r,drip=texture2D(rainGrain,vec2(q.x*.09,q.y*.004+seed*.31)).r;
 if(part<.5||part==4.||part==12.){ // the wall itself
  float f=part==4.?4.:part==12.?0.:finish;if(part==12.)col=mix(own,vec3(.55),.4)*.8;
  float mode=h1(vec3(seed,31.,4.)),dirt=texture2D(rainGrain,q*.043+seed*.3).r,blot=texture2D(rainGrain,q*.17+seed*.7).r;
  if(f<.5){ // sprayed render: fine grain, hairline cracks, repainted patches, day joints
   vec3 n3=texture2D(scanN,q*1.7).xyz*2.-1.;bump.xy=(g1.xy*.5+n3.xy*.9)*mid;col*=mix(1.,wear,.62);col*=.90+.2*dirt;
   vec2 cell=q/vec2(2.7,3.1)+vec2(seed*.37,0.);float has=h1(vec3(floor(cell),seed+2.));vec2 pc=abs(fract(cell)-vec2(.3+.4*has,.5));if(has>.82)col*=1.+.13*step(pc.x,.17)*step(pc.y,.12);
   float path=q.x+.10*sin(q.y*3.1+seed)+.035*sin(q.y*11.+seed*2.)+.012*sin(q.y*37.),crack=abs(fract(path/4.3+seed*.13)-.5)*4.3;float live=smoothstep(.45,.62,texture2D(rainGrain,vec2(q.y*.05,seed*.2+floor(path/4.3+seed*.13)*.17)).r);col*=1.-.55*smoothstep(.0035,.0008,crack)*live*fine;gloss=.92;}
  else if(f<1.5){float hgt=mode<.45?.19:mode<.75?.303:.455,v=q.y/hgt,e=fract(v),n=floor(v);float seam=step(abs(fract((q.x+n*1.13)/3.03)-.5),.0016)*mid;col*=(.91+.14*h1(vec3(n,seed,1.)))*mix(1.,wear,.5)*(.93+.14*dirt);col*=1.-.55*smoothstep(.019/hgt,.0,e)*mid-.4*seam;bump.y=mix(0.,(e<.022/hgt?-1.1:.16),mid);
   if(mode>.45){vec2 b=q/vec2(mode<.75?.303:.152,hgt/(mode<.75?3.:6.)),be=min(fract(b),1.-fract(b))*vec2(mode<.75?.303:.152,hgt/(mode<.75?3.:6.));float g=smoothstep(.006,.001,min(be.x,be.y))*fine;col*=(.93+.16*h1(vec3(floor(b),seed)))*(1.-.35*g);bump.xy+=(vec2(h1(vec3(floor(b),3.)),h1(vec3(floor(b),5.)))-.5)*.10*fine;}gloss=.74;}
  else if(f<2.5){ // tiles in the sizes the trade uses, laid straight or in bond, three firings mixed
   vec2 size=mode<.42?vec2(.100,.050):mode<.62?vec2(.232,.065):mode<.80?vec2(.050,.050):vec2(.300,.150);float bond=mode>.42&&mode<.62?.5:0.;vec2 t=q/size;t.x+=bond*mod(floor(t.y),2.);vec2 e=fract(t),n=floor(t),w=min(e,1.-e)*size;float jw=mode>.8?.0030:.0042;float line=smoothstep(jw,jw*.35,min(w.x,w.y))*fine;
   float id=h1(vec3(n,seed)),tone=id<.12?.72:id>.9?1.22:.90+.2*fract(id*7.);col=mix(col,col*vec3(1.08,.97,.90),step(.6,fract(id*13.))*.7);col*=mix(1.,tone,(.30+.70*fine)*(mode>.8?.55:1.))*mix(1.,wear,.30)*(.90+.2*dirt);
   vec3 grout=mode<.3?vec3(.33,.32,.30):mode<.7?vec3(.21,.205,.195):vec3(.12,.118,.112);grout*=.75+.5*blot;col=mix(col,grout,line);col*=1.-.06*(1.-fine);
   vec2 band=abs(fract(q/vec2(4.2,3.4)+vec2(seed*.19,.03))-.5)*vec2(4.2,3.4);float move=smoothstep(.008,.004,min(band.x,band.y))*mid;col=mix(col,vec3(.17,.165,.155),move*.85); // sealed movement joints
   float salt=smoothstep(.62,.80,texture2D(rainGrain,vec2(q.x*.23,q.y*.03+seed)).r)*smoothstep(.45,.7,blot);col=mix(col,vec3(.52,.51,.48),salt*(.05+.45*line)*fine);
   bump.xy=(sign(e-.5)*smoothstep(.007,.0,w))*.55*fine*(1.-line)+(vec2(h1(vec3(n,1.)),h1(vec3(n,2.)))-.5)*.075*fine;gloss=mix(.24+.26*mode+.18*fract(id*5.),.9,line);gloss=mix(gloss,.8,move);mirror=mix(.26,.08,line);}
  else if(f<3.5){vec3 b=texture2D(brick,q*.62).rgb;col=mix(b*1.5,b*own*4.,.35)*(.82+.36*dirt);bump.xy=(texture2D(brickN,q*.62).xy*2.-1.)*.9*mid;}
  else if(f<4.5){vec2 t=q/vec2(1.8,.9),e=fract(t);vec2 w=min(e,1.-e)*vec2(1.8,.9);float line=smoothstep(.012,.004,min(w.x,w.y))*mid;vec2 c=abs(e-.5);float tie=smoothstep(.022,.014,length((c-vec2(.25,.0))*vec2(1.8,.9)))*fine;col=(part==4.||row<0.?vec3(.235,.23,.215):mix(own,vec3(.32),.6))*wear*(.94+.1*h1(vec3(floor(t),seed)));col*=1.-.42*line-.6*tie;bump.xy=g1.xy*.8*mid;}
  else if(f<5.5){float a=q.x*6.2832/.09;col*=mix(1.,.82+.18*cos(a),mid)*mix(1.,wear,.4);bump.x=sin(a)*.75*mid;gloss=.45;metal=.35;}
  else{col=vec3(.12);gloss=.4;}
  if(part<.5&&row>=0.){ // joints between storeys, dirt under sills, splash at the foot
   float y=vLocal.y+vSize.y*.5,edge=min(abs(y),abs(vSize.y-y));if(f<3.5&&f!=1.)col*=1.-.32*smoothstep(.012,.004,edge)*mid;
   float fall=vSize.y-y,thin=texture2D(rainGrain,vec2(q.x*.21+.02*sin(q.y*1.7+seed),q.y*.012+seed*.31)).r,run=texture2D(rainGrain,vec2(q.x*.83,q.y*.03+seed*.17)).r;
   float crown=vUse.w*exp(-fall*(.5+2.6*texture2D(rainGrain,vec2(q.x*.031,seed*.21)).r)),under=(1.-vUse.w)*.45*exp(-fall*1.8);
   col*=1.-(.50*crown+.24*under)*smoothstep(.34,.86,thin)*(.35+1.1*run)-.10*smoothstep(.46,.85,streak);col*=1.-.30*vUse.w*smoothstep(.10,.0,fall);
   if(row<.5){float splash=1.-smoothstep(-.05,.85,y+(blot-.5)*.28+(s1.r-.45)*.9+(run-.5)*.35);col*=1.-.40*splash;col=mix(col,vec3(.040,.047,.026),smoothstep(.45,.95,blot*.6+s2.r*.7)*(1.-smoothstep(.0,.42,y+(s1.r-.45)*.5))*.5);gloss=mix(gloss,.6,splash*.4);}}
  if(row>=0.&&part<.5){ // outer corners are never razor sharp: turned over 3 cm, rubbed and a little dirty
   float side=vLocal.x>0.?1.:-1.,e=vSize.x*.5-abs(vLocal.x),flag=side>0.?step(1.5,vUse.z):mod(vUse.z,2.),k=flag*smoothstep(.032,.0,e);bump.x+=side*k*1.1*mid;col*=1.+.16*flag*smoothstep(.02,.004,e)*step(.5,blot)*fine-.16*flag*smoothstep(.10,.03,e)*smoothstep(.035,.05,e)*mid;}
  if(row<0.){float y=vSize.y*.5-vLocal.y;col*=.7+.3*smoothstep(0.,.5,vLocal.y+vSize.y*.5);col*=1.-.25*smoothstep(.45,.75,drip)*smoothstep(1.4,.0,y);}
 }else if(part==1.){col=base<.35?vec3(.028,.024,.022):base<.6?vec3(.05,.036,.026):base<.82?vec3(.36,.37,.37):vec3(.5,.49,.46);metal=base<.82?.55:.1;gloss=.42;col*=.8+.3*wear*.6;}
 else if(part==2.||part==8.){
  vec3 V=normalize(vAt-cameraPosition),d=vec3(dot(V,vSide),V.y,dot(V,vHere));d.z=min(d.z,-.05);
  bool curtainWall=finish==6.;float shopOn=step(1.5,shade_shop)*step(row,.5),r=h1(vec3(key,seed,.7)),storey=h1(vec3(row,seed,3.));float busy=shade_office>.5?(storey>.66?.8:.07):.20+.18*h1(vec3(seed,8.,1.)),on=row<.5&&shade_shop>.5?shopOn:step(r,busy);
  vec3 warm=mix(vec3(1.,.62,.3),vec3(1.,.83,.6),step(.6,h1(vec3(key,9.,1.)))),cool=vec3(.8,.92,1.);vec3 light=shade_office>.5?mix(cool,warm,step(.7,h1(vec3(seed,row,7.)))):warm;light*=.22+.62*pow(h1(vec3(key,4.4,1.)),1.6);
  col=vec3(.012,.016,.018);gloss=.045;metal=0.;mirror=.55;float tilt=(h1(vec3(key,5.5,floor(vLocal.x*.99)))-.5)*.02;bump.xy=vec2(tilt,tilt*.7);
  if(part==8.&&!curtainWall){col=vec3(.2,.21,.2);gloss=.4;mirror=.25;bump.xy=vec2(sin(q.x*190.),sin(q.y*190.))*.12*fine;shine=light*on*.2*(.7+.5*sin(vLocal.y*2.+1.));}
  else if(part==8.){col=vec3(.03,.045,.055);gloss=.16;}
  else{float drawn;vec3 inside=room(d,vLocal,vSize,key,shade_shop*step(row,.5),drawn);float glance=1.-pow(1.-clamp(-d.z,0.,1.),4.);shine=inside*light*on*glance*mix(.62,.9,drawn);
   col=mix(col,inside*.3,.55*glance);} // unlit rooms still show their curtains
 }else if(part==3.){col=base<.5?vec3(.3,.31,.31):vec3(.06,.055,.05);metal=.7;gloss=.42;}
 else if(part==5.){float v=(vAt.y)/.082,e=fract(v);float t=h1(vec3(seed,key,6.));col=t<.4?vec3(.36,.365,.35):t<.65?vec3(.42,.39,.32):t<.85?vec3(.17,.21,.21):vec3(.11,.17,.15);col*=mix(1.,.55+.45*smoothstep(.0,.28,e),mid)*(.75+.3*wear);bump.y=(e<.22?-.9:.18)*mid;float rust=smoothstep(.55,.82,drip)*smoothstep(.2,-.9,vLocal.y);col=mix(col,vec3(.12,.05,.022),rust*.55);gloss=.5+.3*rust;metal=.35;}
 else if(part==6.){float t=h1(vec3(seed,3.,6.));col=t<.4?vec3(.075,.036,.018):t<.7?vec3(.03,.034,.036):vec3(.14,.09,.05);float g=abs(fract(q.x/.11)-.5);col*=(1.-.5*smoothstep(.46,.5,g)*fine)*(.75+.4*texture2D(rainGrain,vec2(q.x*.5,q.y*.02)).r);gloss=.38;}
 else if(part==7.){col=mix(own,base<.5?vec3(.5,.48,.43):vec3(.1,.07,.05),.6)*(.75+.3*wear);gloss=.45;}
 else if(part==9.){col=vec3(.46,.455,.42)*(.62+.42*wear)*(1.-.3*smoothstep(.5,.8,drip));gloss=.55;}
 else if(part==10.){col=vec3(.012);gloss=.6;}
 else if(part==11.){col=vec3(.6);shine=vec3(1.,.72,.42)*2.2;}
 else if(part==13.){float t=h1(vec3(seed,key,2.));vec3 a=t<.35?vec3(.16,.03,.025):t<.6?vec3(.03,.07,.05):t<.8?vec3(.03,.045,.09):vec3(.2,.13,.06);col=mix(a,vec3(.42,.4,.35),step(.5,fract(q.x/.36))*step(.45,h1(vec3(seed,key,4.))))*(.6+.5*wear);gloss=.9;}
 diffuseColor.rgb=col;
`
/** Phones: the same picture from fewer texture reads; stains reuse the noise that is already there. */
const lean=s=>{for(const [a,b] of [['texture2D(rainGrain,q*.043+seed*.3).r','s2.g*1.25'],['blot=texture2D(rainGrain,q*.17+seed*.7).r','blot=drip'],['run=texture2D(rainGrain,vec2(q.x*.83,q.y*.03+seed*.17)).r','run=drip'],['vec3 n3=texture2D(scanN,q*1.7).xyz*2.-1.;','vec3 n3=g1;'],['smoothstep(.62,.80,texture2D(rainGrain,vec2(q.x*.23,q.y*.03+seed)).r)','smoothstep(.62,.80,streak)'],['smoothstep(.45,.62,texture2D(rainGrain,vec2(q.y*.05,seed*.2+floor(path/4.3+seed*.13)*.17)).r)','step(.5,fract(seed*.37+floor(path/4.3)*.61))'],['2.6*texture2D(rainGrain,vec2(q.x*.031,seed*.21)).r','1.3']]){if(!s.includes(a))throw Error('walls: '+a);s=s.replace(a,b)}return s}
/** @param list cells from src/walls.js @param raw walls.glb scene */
export class Walls{
 constructor(list,raw,tex,night,level){
  this.list=list;this.radius=[17,25,34][level];this.focus=new T.Vector4(0,-999,0,0);this.at=new T.Vector3(1e6,0,0)
  const parts=new Map();raw.updateMatrixWorld(true);raw.traverse(o=>{if(o.isMesh)parts.set(o.name,o.geometry)});for(const g of parts.values())if(!g.index)throw Error('walls.glb needs indices')
  const surface=hide=>{const m=new T.MeshStandardMaterial({roughness:1,metalness:0,shadowSide:T.DoubleSide}),place=vertex(hide,false);m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{goods:{value:tex.goods},scan:{value:tex.concrete_col},scanN:{value:tex.concrete_nor},brick:{value:tex.brick_col},brickN:{value:tex.brick_nor},rainGrain:{value:tex.grain},night,detail:{value:hide?0:1},focus:{value:this.focus}});place(s)
   s.vertexShader='flat varying vec4 vUse;attribute vec4 use;\n'+s.vertexShader.replace('vPart=_cell.z;','vPart=_cell.z;vUse=use;')
   s.fragmentShader='flat varying vec4 vUse;\n'+GOODS+FRAGMENT+s.fragmentShader.replace('#include <map_fragment>',(level?SURFACE:lean(SURFACE)).replaceAll('shade_office','vUse.x').replaceAll('shade_shop','vUse.y'))
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(gloss,.04,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=metal;')
    .replace('#include <normal_fragment_maps>','if(abs(vFace.z)>.5||abs(vFace.x)>.5)normal=normalize(normal+((viewMatrix*vec4(vSide,0.)).xyz*bump.x+(viewMatrix*vec4(0.,1.,0.,0.)).xyz*bump.y)*.8);')
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=shine*night;').replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.a=1.-mirror;')};m.customProgramCacheKey=()=>'walls'+hide;return m}
  // which cells belong to offices and which to shops decides how their windows are lit
  const office=c=>/strip|punch|curtain|lobby|factory/.test(MODULES[c.m])?1:0,shop=c=>MODULES[c.m]!=='shop'?0:open(c)?2:1
  const put=(c,i,a)=>{a.place.set([c.x,c.y,c.z,c.key%977],i*4);a.extent.set([c.w,c.h,c.seed,c.finish],i*4);a.shade.set([...c.tint.map(v=>v*255),Math.min(254,c.row+1)],i*4);a.facing.set(c.n,i*2);a.use.set([office(c),shop(c),c.edge??0,c.top??0],i*4)}
  const room=n=>({place:new Float32Array(n*4),extent:new Float32Array(n*4),shade:new Uint8Array(n*4),facing:new Float32Array(n*2),use:new Uint8Array(n*4)})
  // light version: everything in one mesh per ground cell, which also casts all the shadows
  this.group=new T.Group();this.group.name='walls';const light=surface(true),depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});depth.onBeforeCompile=vertex(false,true);depth.customProgramCacheKey=()=>'walls-depth'
  for(const list of group(this.list,80)){
  let nv=0,ni=0;const G=list.map(c=>parts.get(MODULES[c.m]+'_1'));for(const g of G){nv+=g.attributes.position.count;ni+=g.index.count}
  const a=room(nv),pos=new Float32Array(nv*3),nor=new Int8Array(nv*3),cell=new Int8Array(nv*3),ix=new Uint32Array(ni),one=room(1);let v=0,k=0
  list.forEach((c,j)=>{const g=G[j],n=g.attributes.position.count;put(c,0,one);for(let i=0;i<n;i++){const p=g.attributes.position,q=g.attributes.normal,e=g.attributes._cell;pos.set([p.getX(i),p.getY(i),p.getZ(i)],(v+i)*3);nor.set([q.getX(i)*127,q.getY(i)*127,q.getZ(i)*127],(v+i)*3);cell.set([Math.round(e.getX(i)*100),Math.round(e.getY(i)*100),Math.round(e.getZ(i))],(v+i)*3);for(const key in one)a[key].set(one[key],(v+i)*one[key].length)}for(let i=0;i<g.index.count;i++)ix[k++]=g.index.getX(i)+v;v+=n})
  const far=new T.BufferGeometry();far.setAttribute('position',new T.BufferAttribute(pos,3));far.setAttribute('normal',new T.BufferAttribute(nor,3,true));const fc=new Float32Array(nv*3);for(let i=0;i<nv*3;i++)fc[i]=i%3===2?cell[i]:cell[i]/100;far.setAttribute('_cell',new T.BufferAttribute(fc,3));far.setAttribute('place',new T.BufferAttribute(a.place,4));far.setAttribute('extent',new T.BufferAttribute(a.extent,4));far.setAttribute('shade',new T.BufferAttribute(a.shade,4,true));far.setAttribute('facing',new T.BufferAttribute(a.facing,2));far.setAttribute('use',new T.BufferAttribute(a.use,4));far.setIndex(new T.BufferAttribute(ix,1))
  far.boundingSphere=sphere(list,14);const mesh=new T.Mesh(far,light);mesh.castShadow=mesh.receiveShadow=true;mesh.customDepthMaterial=depth;this.group.add(mesh)}
  // detailed version: one instanced draw per module, refilled as the camera moves
  const near=surface(false);this.near=MODULES.map((n,m)=>{const mine=list.filter(c=>c.m===m);if(!mine.length)return null;const g=parts.get(n+'_0'),q=new T.InstancedBufferGeometry(),b=room(mine.length);q.setIndex(g.index);for(const k of ['position','normal','_cell'])q.setAttribute(k,g.attributes[k]);for(const [k,s] of [['place',4],['extent',4],['shade',4],['facing',2],['use',4]])q.setAttribute(k,new T.InstancedBufferAttribute(b[k],s,k==='shade').setUsage(T.DynamicDrawUsage));q.instanceCount=0
   const o=new T.Mesh(q,near);o.frustumCulled=false;o.receiveShadow=true;o.visible=false;this.group.add(o);return {mine,b,q,o}}).filter(Boolean);this.put=put
 }
 /** The detailed set follows the camera in steps of a few metres. */
 update(p){
  if(this.at.distanceTo(p)<3)return;this.at.copy(p);this.focus.set(p.x,p.y,p.z,this.radius)
  for(const s of this.near){let n=0;for(const c of s.mine)if(Math.hypot(Math.fround(c.x)-p.x,Math.fround(c.y)-p.y,Math.fround(c.z)-p.z)<this.radius)this.put(c,n++,s.b);s.q.instanceCount=n;s.o.visible=n>0;if(n)for(const k of ['place','extent','shade','facing','use'])s.q.attributes[k].needsUpdate=true}
 }
}
