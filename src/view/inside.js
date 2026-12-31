// What stands behind the glass of the shops: one flat pane per shop whose shader looks a few metres further in.
// Shelves, counter, guests and lamps are planes at different depths, so everything shifts as the runner passes.
import * as T from 'three'
/** Shelf goods from the atlas: eight rows of 32 cm, 2.56 m long. Shared with the shop fronts of the houses. */
export const GOODS=`uniform sampler2D goods;
 vec3 shelf(vec2 h,float set,float seed,float px){ // set: 0 convenience store, 1 bottles, 2 chemist
  float r=floor(h.y/.32),f=fract(h.y/.32),q=fract(sin(r*37.7+seed*91.3)*4375.85);float row=set<.5?floor(q*5.99):set<1.5?6.:q<.7?7.:3.;
  vec3 c=textureLod(goods,vec2(h.x/2.56+q*7.,(row+1.-clamp(f*1.06-.02,0.02,.98))/8.),max(0.,log2(px*400.))).rgb;c*=c;c*=1.15;
  float tag=step(f,.075);c=mix(c,mix(vec3(.62,.61,.57),vec3(.5,.09,.05),step(.72,fract(h.x*3.1+q))*step(.25,fract(h.x*6.2+q*3.))),tag*smoothstep(.02,.008,px));return c*mix(1.,.55,smoothstep(.72,1.,f));}
`
const BODY={
 shop:SET=>`float H=2.5,D=5.4;
  // two rows of low racks with aisles between them, chiller cabinets along the back
  for(int i=0;i<2;i++){float z=i==0?1.25:3.1,top=i==0?1.30:1.62,l=i==0?2.7:3.3;t=z/d.z;h=p+d*t;float s=h.x+float(i)*1.4+9.,cell=floor(s/l);if(h.y<top&&h.y>.05&&fract(s/l)<.74){c=shelf(h.xy-vec2(0.,.06),${SET}.,cell+float(i)*5.,px*(1.+t*.25));c*=i==0?.80:.68;c*=.55+.45*smoothstep(0.,1.2,h.y);found=true;break;}}
  if(!found){float ty=d.y>0.?(H-p.y)/d.y:(.02-p.y)/d.y,tz=D/d.z;if(abs(d.y)>.001&&ty<tz){h=p+d*ty;
    if(d.y>0.){vec2 g=vec2(fract(h.x/1.9)-.5,fract(h.z/1.25)-.5);float on=smoothstep(.40,.38,abs(g.x))*smoothstep(.10,.085,abs(g.y));vec2 tile=abs(fract(h.xz/.6)-.5);c=vec3(.40,.41,.40)*(1.-.3*smoothstep(.485,.495,max(tile.x,tile.y)));c=mix(c,vec3(2.3,2.45,2.5),on);}
    else{vec2 tile=abs(fract(h.xz/.45)-.5);c=vec3(.42,.42,.40)*(1.-.22*smoothstep(.48,.495,max(tile.x,tile.y)));float refl=exp(-pow((fract(h.z/1.25)-.5)*4.,2.))*smoothstep(.45,.3,abs(fract(h.x/1.9)-.5));c+=vec3(.34)*refl;c*=.75;}}
   else{h=p+d*tz;float door=fract(h.x/.72),y=h.y;vec3 cold=shelf(h.xy-vec2(0.,.22),0.,2.,px*2.4)*1.25+vec3(.055,.07,.075);float frame=step(.045,min(door,1.-door))*step(.22,y)*step(y,1.98);c=mix(vec3(.30,.31,.31),cold,frame);c=mix(c,vec3(.42,.43,.40),step(2.05,y));c=mix(c,vec3(1.5,1.65,1.7),smoothstep(.02,.012,abs(door-.09))*frame);}}
  c*=1./(1.+.035*t*t);light=vec3(.86,.94,1.);`,
 bar:warm=>`float H=2.42,D=3.3,seat=floor(h.x);
  // guests on stools, counter, cook, bottle shelves with paper menus above
  for(int i=0;i<4&&!found;i++){float z=i==0?.55:i==1?1.0:i==2?1.75:.95;t=z/d.z;h=p+d*t;
   if(i==1){if(h.y<1.02){float b=fract(h.x/.14);c=vec3(.16,.075,.032)*(.7+.5*fract(sin(floor(h.x/.14)*57.3)*431.))*(1.-.5*smoothstep(.06,.0,min(b,1.-b)))*(.35+.65*smoothstep(.1,1.,h.y));c=mix(c,vec3(.42,.24,.11),smoothstep(.955,.965,h.y));found=true;}
    else if(h.y<1.24){float k=floor(h.x/.27),q=fract(sin(k*12.98)*43758.5),e=abs(fract(h.x/.27)-.5)*.27;float w=q<.35?.034:q<.6?.05:0.,hh=q<.35?.13:.045;if(e<w&&h.y<1.02+hh){c=q<.35?mix(vec3(.75,.42,.06),vec3(.9,.86,.75),smoothstep(1.12,1.13,h.y)):vec3(.55,.52,.46);c*=.7+.4*(1.-e/w);found=true;}}}
   else if(i==0||i==2){float step_=i==0?.74:1.9,k=floor(h.x/step_),q=fract(sin(k*78.2+float(i)*9.)*43758.5);if(q<(i==0?.62:.75)){float hx=(fract(h.x/step_)-.5)*step_+(q-.4)*.12,base=i==0?1.27+q*.06:1.60;vec2 e=vec2(hx,h.y-base);
     float head=length(e*vec2(1.,.86))-.092,neck=max(abs(e.x)-.045,abs(e.y+.12)-.06),body=length(vec2(max(abs(e.x)-.10,0.),max(abs(e.y+.42)-.17,0.)))-.095,arm=i==0?length(vec2(max(abs(e.x)-.17,0.),max(abs(e.y+.36)-.05,0.)))-.05:1.;
     if(min(min(head,neck),min(body,arm))<0.&&(i==0||h.y>1.02)){vec3 wear=q<.2?vec3(.05,.055,.07):q<.4?vec3(.16,.15,.14):q<.55?vec3(.03,.035,.03):vec3(.11,.045,.035);bool up=head<0.;c=up?(i==0?vec3(.022,.017,.014):e.y>.02?vec3(.42,.40,.36):vec3(.30,.17,.10)):i==0?wear*.55:vec3(.09,.10,.14);c*=.45+.85*smoothstep(-.5,.05,e.y)+.25*smoothstep(-.02,.0,min(head,body));found=true;}}}
   else{float k=floor(h.x/1.15);vec2 e=vec2((fract(h.x/1.15)-.5)*1.15,h.y-1.92);float shade=abs(e.x)-.05-.10*smoothstep(.12,-.02,e.y);if(e.y>-.02&&e.y<.12&&shade<0.){c=vec3(.10,.03,.015)*(1.+1.5*smoothstep(-.03,0.,shade));found=true;}else if(length(e+vec2(0.,.035))<.036){c=vec3(7.,4.2,1.9);found=true;}else if(abs(e.x)<.004&&e.y>.1){c=vec3(.01);found=true;}}}
  if(!found){float ty=d.y>0.?(H-p.y)/d.y:(.02-p.y)/d.y,tz=D/d.z;if(abs(d.y)>.001&&ty<tz){h=p+d*ty;t=ty;c=d.y>0.?vec3(.15,.075,.035)*(.6+.4*step(.05,fract(h.x/.3))):vec3(.07,.06,.055);}
   else{h=p+d*tz;t=tz;float y=h.y;if(y>1.98){float k=floor(h.x/.21),e=abs(fract(h.x/.21)-.5)*.21;vec3 paper=vec3(.74,.66,.48)*(.8+.3*fract(sin(k*41.)*97.));float ink=step(e,.026)*step(.35,fract(sin(dot(floor(vec2(h.x*60.,y*52.)),vec2(12.9,78.2)))*437.5))*step(2.04,y)*step(y,2.33);c=e<.068?mix(paper,k-6.*floor(k/6.)<1.?vec3(.45,.05,.03):vec3(.05,.03,.02),ink):vec3(.13,.065,.03);}
    else if(y>1.02){c=shelf(vec2(h.x,y-1.02+.64),1.,3.,px*1.9)*1.25+vec3(.02,.011,.005);}else c=vec3(.10,.055,.03);}}
  {float k=(fract(h.x/1.15)-.5)*1.15,z=h.z-.95,y=h.y-1.88;c*=.42+1.25/(1.+3.2*(k*k+z*z+y*y));}light=${warm};`
}
/** @param kind shop | drug | bar | noodle */
export function insideMaterial(kind,tex,night){
 const m=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}),bar=kind==='bar'||kind==='noodle'
 m.onBeforeCompile=s=>{s.uniforms.goods={value:tex.goods};s.uniforms.night=night
  s.vertexShader='attribute vec2 uv1x;varying vec3 vAt,vN;varying vec2 vP;\n'.replace('attribute vec2 uv1x;','')+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vAt=(modelMatrix*vec4(position,1.)).xyz;vN=mat3(modelMatrix)*normal;vP=vec2(uv.x,1.-uv.y);')
  s.fragmentShader='uniform float night;varying vec3 vAt,vN;varying vec2 vP;\n'+GOODS+s.fragmentShader.replace('#include <map_fragment>',`{
   vec3 V=normalize(vAt-cameraPosition),n=normalize(vec3(vN.x,0.,vN.z));if(dot(V,n)>0.)n=-n;vec3 side=vec3(n.z,0.,-n.x),d=vec3(dot(V,side),V.y,max(.04,-dot(V,n))),p=vec3(vP,0.),h=p,c=vec3(0.),light=vec3(1.);float t=0.,px=length(fwidth(vP))*.7;bool found=false;
   ${bar?BODY.bar(kind==='bar'?'vec3(1.,.70,.42)*1.25':'vec3(1.,.82,.60)*1.15'):BODY.shop(kind==='drug'?2:0)}
   diffuseColor.rgb=c*light*${bar?'1.5':'.92'};}`)}
 m.customProgramCacheKey=()=>'inside-'+kind;return m
}
