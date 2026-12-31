// Facades and roof plant, taken over from tokyo-night-racing (same author) and extended with
// scanned concrete detail, rain-wet roofs and a reflectivity mask in the alpha channel.
import * as T from 'three'
export const LAYERS=16,CELLS=4
/** Draws every family into two texture arrays, 4 bays x 4 storeys each.
 * colour: rgb + how much of the building's own colour shows; relief: glass, normal x/y, depth. */
export function facadeLayers(size=512){
 const cell=size/CELLS,n=size*size,color=new Uint8Array(n*4*LAYERS),relief=new Uint8Array(n*4*LAYERS),depth=new Float32Array(n)
 let seed=9241,base=0;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
 // x and y in bays and storeys from the lower left; c: colour, t: tint, g: glass, d: depth (0 = wall face, 1 = deepest)
 const rect=(x,y,w,h,{c,t,g,d})=>{
  const x0=Math.round(x*cell),x1=Math.max(x0+1,Math.round((x+w)*cell)),y0=Math.round(y*cell),y1=Math.max(y0+1,Math.round((y+h)*cell))
  for(let q=y0;q<y1;q++)for(let p=x0;p<x1;p++){
   const k=((q+size)%size)*size+(p+size)%size,o=base+k*4
   if(c){color[o]=c[0];color[o+1]=c[1];color[o+2]=c[2]}if(t!==undefined)color[o+3]=t*255;if(g!==undefined)relief[o]=g*255;if(d!==undefined)depth[k]=d
  }
 }
 const wall=(v=215,t=1)=>({c:[v,v,v],t,g:0,d:.06}),solid=(v,d=.06)=>({c:v,t:0,g:0,d}),glassy=(v,d=.8)=>({c:v,t:0,g:1,d})
 const FRAME=[58,62,66],ALU=[156,160,162],DARK=[34,37,41]
 function window(x,y,w,h,{frame=ALU,panes=2,rail=0,sill=true,deep=.85,tone=0}={}){
  rect(x-.03,y-.03,w+.06,h+.06,wall(150));rect(x,y,w,h,solid(frame,deep*.75))
  const m=.018,k=(w-m*(panes+1))/panes,v=[48+tone,62+tone,72+tone],split=rail?h*rail:0
  for(let i=0;i<panes;i++){rect(x+m+i*(k+m),y+m,k,h-2*m,glassy(v,deep));if(split)rect(x+m+i*(k+m),y+split,k,m,solid(frame,deep*.75))}
  rect(x,y+h-.05,w,.032,solid(DARK,deep)) // shade under the head
  if(sill)rect(x-.03,y-.045,w+.06,.03,wall(238))
 }
 const pipe=(x,y)=>rect(x,y,.035,1,wall(188))
 const draw=[
  (i,j)=>{rect(i,j+.985,1,.015,wall(180));if((i+j*3)%4===1&&j%2)window(i+.38,j+.42,.2,.26,{panes:1});if(i===3)pipe(i+.8,j)},
  (i,j)=>{rect(i,j,.012,1,wall(188));rect(i,j,1,.012,wall(188));window(i+.17,j+.24,.66,.58,{frame:FRAME,rail:.3,deep:1})},
  (i,j)=>{rect(i,j+.28,1,.54,solid(FRAME,.7));for(const a of [0,.5])rect(i+a+.012,j+.295,.476,.51,glassy([44,58,68],.8));rect(i,j+.78,1,.04,solid(DARK,.8));rect(i,j+.26,1,.022,wall(240));rect(i+.995,j,.01,.28,wall(178));rect(i+.995,j+.82,.01,.18,wall(178))},
  (i,j)=>{rect(i,j,1,1,glassy([42,60,74],.3));rect(i,j,1,.24,{c:[66,82,94],t:.18,g:.72,d:.28});rect(i,j+.235,1,.014,solid(ALU,.05));rect(i,j,1,.016,solid(ALU,.05));rect(i,j,.035,1,solid([176,181,184],0));rect(i+.5,j,.012,1,solid(FRAME,.1))},
  (i,j)=>{// deep balcony: sliding doors, party screens, outdoor unit, parapet
   rect(i,j,1,1,wall(120));rect(i,j,1,.93,{c:[118,118,116],t:.75,g:0,d:1});window(i+.12,j+.04,.6,.68,{frame:[196,196,190],sill:false,deep:1});rect(i,j+.72,1,.2,{c:[58,60,62],t:.5,g:0,d:1})
   if(i%2===0)rect(i,j,.028,.9,solid([198,198,192],.3));rect(i+.76,j+.05,.17,.2,solid([184,186,180],.8));rect(i,j+.92,1,.08,wall(236));rect(i,j,1,.37,wall(218));rect(i,j+.35,1,.028,solid([150,152,152],0))},
  (i,j)=>{rect(i,j,1,.012,wall(182));if(i%2)window(i+.3,j+.36,.4,.4,{panes:2});else{window(i+.18,j+.46,.22,.3,{panes:1,tone:30});window(i+.6,j+.3,.24,.48,{panes:1})}if(i===2)pipe(i+.92,j)},
  (i,j)=>{for(let k=0;k<8;k++)rect(i,j+k/8,1,.012,wall(196));const v=(i*5+j*3)%4;if(v===0)window(i+.18,j+.3,.6,.42,{frame:[120,96,76]});else if(v===1)window(i+.34,j+.42,.28,.28,{panes:1});else if(v===2){window(i+.1,j+.12,.74,.62,{frame:FRAME});rect(i+.05,j+.05,.86,.05,solid([146,140,130],0))}else window(i+.26,j+.34,.44,.38)},
  (i,j)=>{rect(i,j,1,.17,wall(206));rect(i,j+.17,1,.7,solid(FRAME,.55));for(const a of [0,.5])rect(i+a+.014,j+.185,.472,.67,glassy([50,62,70],.65));if(i%4===0){rect(i,j,.09,1,wall(232))}rect(i,j+.86,1,.02,solid(DARK,.7))},
  (i,j)=>{rect(i,j,1,.02,wall(190));window(i+.3,j+.2,.4,.6,{frame:FRAME,panes:1,deep:.9});rect(i+.3,j+.09,.4,.09,solid([120,122,122],.3))},
  (i,j)=>{rect(i,j+.26,1,.58,solid([190,192,190],.6));for(let k=0;k<4;k++)rect(i+k/4+.012,j+.275,.226,.55,glassy([56,70,80],.7));rect(i,j+.62,1,.014,solid([190,192,190],.55));rect(i,j,.1,1,wall(232));rect(i,j+.86,1,.05,wall(240))},
  (i,j)=>{for(let k=0;k<16;k++)rect(i+k/16,j,.026,1,{c:[176,178,178],t:.9,g:0,d:.4});if(j%2)rect(i+.1,j+.55,.8,.22,glassy([66,78,84],.6));rect(i,j,1,.02,wall(160))},
  (i,j)=>{// shop front: glass, sill, blind fascia
   rect(i,j,1,1,wall(196));if((i+j)%4===3){for(let k=0;k<14;k++)rect(i+.05,j+.03+k*.05,.9,.045,solid(k%2?[152,154,152]:[134,137,137],.5))}
   else{rect(i+.03,j+.02,.94,.74,solid(DARK,.7));rect(i+.06,j+.1,.42,.63,glassy([92,96,94],.8));rect(i+.52,j+.04,.42,.69,glassy([84,88,88],.8));rect(i+.56,j+.3,.02,.18,solid(ALU,.4))}
   rect(i,j+.79,1,.17,{c:[212,212,208],t:.35,g:0,d:0})},
  (i,j)=>{rect(i,j,1,1,wall(205));rect(i+.07,j+.02,.86,.86,solid(FRAME,.8));for(const a of [0,.5])rect(i+.09+a*.84,j+.05,.4,.8,glassy([58,68,74],.95));rect(i+.07,j+.62,.86,.014,solid(FRAME,.7))},
  (i,j)=>{rect(i,j,1,.12,wall(176));const v=(i+j)%4;if(v===0){rect(i+.3,j+.02,.4,.7,solid([74,62,54],.8));rect(i+.34,j+.1,.08,.5,glassy([80,84,82],.85))}else if(v===2){for(let k=0;k<12;k++)rect(i+.08,j+.02+k*.055,.84,.048,solid(k%2?[170,170,164]:[148,149,146],.6))}else window(i+.34,j+.36,.34,.34,{panes:2})},
  (i,j)=>{// roof membrane: sheets, seams, stains
   const v=196+rnd()*26;rect(i,j,1,1,{c:[v,v,v],t:1,g:0,d:.1});rect(i,j,1,.02,wall(158));rect(i+(j%2?.5:0),j,.02,1,wall(166));if(rnd()<.4)rect(i+rnd()*.6,j+rnd()*.6,.2+rnd()*.2,.1+rnd()*.25,wall(176+rnd()*18))},
  (i,j)=>{for(let k=0;k<8;k++){rect(i,j+k/8,1,.03,{c:[128,128,130],t:.85,g:0,d:.9});rect(i,j+k/8+.03,1,.095,{c:[196+k%2*12,196+k%2*12,198],t:.85,g:0,d:.2})}for(let k=0;k<8;k++)rect(i+k/8,j,.014,1,{c:[150,150,152],t:.85,g:0,d:.6})},
 ]
 for(let l=0;l<LAYERS;l++){
  base=l*n*4;rect(0,0,CELLS,CELLS,wall());for(let j=0;j<CELLS;j++)for(let i=0;i<CELLS;i++)draw[l](i,j)
  for(let q=0;q<size;q++)for(let p=0;p<size;p++){
   const k=q*size+p,o=base+k*4,at=(a,b)=>depth[((q+b)&size-1)*size+((p+a)&size-1)]
   if(!relief[o]){const g=(rnd()-.5)*13;for(let c=0;c<3;c++)color[o+c]=Math.max(0,Math.min(255,color[o+c]+g))}
   relief[o+1]=128+Math.max(-1,Math.min(1,(at(1,0)-at(-1,0))*1.3))*110;relief[o+2]=128+Math.max(-1,Math.min(1,(at(0,1)-at(0,-1))*1.3))*110;relief[o+3]=depth[k]*255
  }
 }
 return {size,color,relief}
}
const varying='varying vec2 vCell;varying vec4 vTint;varying vec3 vFlat,vAlong,vUpward,vFacade;varying float vAbove;flat varying vec4 vInfo;\n'
/** One material for all walls and roofs. */
export function facadeMaterial(size,anisotropy,tex){
 const data=facadeLayers(size),night={value:1},textures=[data.color,data.relief].map((d,i)=>{
  const t=new T.DataArrayTexture(d,size,size,LAYERS);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=anisotropy
  if(!i)t.colorSpace=T.SRGBColorSpace;t.onUpdate=()=>{t.source.data.data=null;t.onUpdate=null};t.needsUpdate=true;return t})
 const m=new T.MeshStandardMaterial({roughness:.86,metalness:0,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{facadeColor:{value:textures[0]},facadeRelief:{value:textures[1]},night,scan:{value:tex.concrete_col},scanN:{value:tex.concrete_nor},rainGrain:{value:tex.grain}})
  if(size>512)s.defines={...s.defines,ROOMS:1}
  s.vertexShader='attribute vec4 _info,_tint;\n'+varying+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vec3 at=(modelMatrix*vec4(position,1.)).xyz;vInfo=_info;vTint=_tint;vFacade=mvPosition.xyz;vFlat=normalize(mat3(modelMatrix)*normal);vAbove=at.y;
   vec3 along,upward;vec2 cell;
   if(_info.y>254.5){
    float a=_info.w/255.*1.5707963;along=abs(normal.y)>.985?vec3(cos(a),0.,-sin(a)):normalize(cross(vec3(0.,1.,0.),normal));upward=normalize(cross(normal,along));
    cell=vec2(dot(at,along),dot(at,upward))*.5;
   }else{along=normalize(vec3(normal.z,0.,-normal.x));upward=vec3(0.,1.,0.);cell=uv*vec2(256.,128.);}
   vCell=cell;vAlong=(viewMatrix*vec4(along,0.)).xyz;vUpward=(viewMatrix*vec4(upward,0.)).xyz;`)
  s.vertexShader=s.vertexShader.replace('varying vec2 vCell','varying vec3 vAt;varying vec2 vCell').replace('vAbove=at.y;','vAbove=at.y;vAt=at;')
  s.fragmentShader='uniform sampler2DArray facadeColor,facadeRelief;uniform sampler2D scan,scanN,rainGrain;uniform float night;varying vec3 vAt;\n'+varying+`
   float h1(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
   vec4 relief;float windowOn,wet=0.,pool=0.,roofRough=.8;vec3 lamp,grit;
  `+s.fragmentShader.replace('#include <map_fragment>',`
   float packed=floor(vInfo.x+.5),layer=mod(packed,16.),footing=floor(packed/16.);bool roofed=vInfo.y>254.5;
   float level=floor(vCell.y),far=max(fwidth(vCell.x),fwidth(vCell.y));bool street=!roofed&&level<1.;
   if(street)layer=footing;
   vec2 cell=vCell+(roofed?vec2(0.):vec2(mod(vInfo.z,4.),street?mod(floor(vInfo.z/4.),4.):floor(vInfo.z/16.)));
   vec2 dx=dFdx(vCell)*.25,dy=dFdy(vCell)*.25,st=cell*.25;
   relief=textureGrad(facadeRelief,vec3(st,layer),dx,dy);
   if(far<.05&&!roofed){ // one parallax step: recessed glass moves behind its frame
    vec3 e=normalize(-vFacade);float facing=max(abs(dot(e,normalize(cross(vAlong,vUpward)))),.25);
    vec2 shift=vec2(dot(e,vAlong),dot(e,vUpward))/facing*relief.a*.075*(1.-far*20.);
    shift=clamp(shift,-.1,.1);st-=shift*.25;relief=textureGrad(facadeRelief,vec3(st,layer),dx,dy);
   }
   vec4 paint=textureGrad(facadeColor,vec3(st,layer),dx,dy);
   bool crown=!roofed&&!street&&level>=max(vInfo.y,1.); // strip above the last full storey
   if(crown){paint=vec4(vec3(.66),1.);relief=vec4(0.,.5,.5,0.);}
   vec3 own=pow(vTint.rgb,vec3(2.2));own=mix(vec3(dot(own,vec3(.3,.59,.11))),own,.5);float who=h1(vec3(vInfo.z,17.,3.)),who2=h1(vec3(vInfo.z,5.,11.));if(!roofed)own*=mix(.62,1.18,who)*mix(vec3(.94,.98,1.07),vec3(1.07,1.,.91),who2);
   diffuseColor.rgb*=mix(paint.rgb,paint.rgb*own*1.45,paint.a);
   // Rooms: seeded per building, storey and bay, so no two walls share a pattern.
   vec2 room=floor(st*4.);float kind=layer;vec3 key=vec3(floor(vCell.x),level,vInfo.z);
   float r=h1(key+.7),storeyOn=h1(vec3(level,vInfo.z,3.)),office=step(.5,kind)*step(kind,3.5)+step(8.5,kind)*step(kind,9.5);
   float busy=kind>10.5&&kind<11.5?.5:kind>11.5&&kind<12.5?.62:kind>6.5&&kind<7.5?.58:kind>7.5&&kind<8.5?.4:office>.5?(storeyOn>.62?.82:.09):kind>9.5&&kind<10.5?.1:.34;
   busy*=mix(.35,1.45,who2);float near=1.-smoothstep(.35,1.1,far);windowOn=mix(busy*.8,step(r,busy),near);
   float tone=h1(key+9.1);vec3 warm=vec3(1.,.66,.34),cool=vec3(.82,.93,1.),white=vec3(1.,.85,.64);
   lamp=office>.5?mix(cool,white,step(.66,h1(vec3(vInfo.z,level,7.)))):mix(warm,white,step(.55,tone));lamp=mix(lamp,mix(white,warm,.35),1.-near);
   lamp*=mix(.62,.12+.95*pow(h1(key+4.4),1.7),near);float inside=fract(vCell.y);lamp*=mix(1.,.55+.7*smoothstep(.2,.8,inside),near);
   #ifdef ROOMS
   if(near>.05&&relief.r>.5&&windowOn>.3&&!roofed&&vCell.y>0.){ // lit rooms have a ceiling lamp, walls and a floor behind the pane
    vec3 e=normalize(vFacade),fn=normalize(cross(vAlong,vUpward));vec3 d=vec3(dot(e,vAlong),dot(e,vUpward),max(.06,abs(dot(e,fn))));vec2 half2=vec2(1.6,1.5),p2=(fract(vCell)-.5)*2.*half2;
    float tx=(half2.x-sign(d.x)*p2.x)/(abs(d.x)+1e-4),ty=(half2.y-sign(d.y)*p2.y)/(abs(d.y)+1e-4),tz=3.2/d.z,t=min(min(tx,ty),tz);vec3 h=vec3(p2,0.)+d*t;
    float shade=t==ty?(d.y>0.?1.05+1.6*smoothstep(.36,.26,length(h.xz-vec2(0.,1.5))):.34):t==tz?.62-.3*step(h.y,-.35+1.2*h1(key+6.)):.8;shade*=1.35/(1.+.16*dot(h-vec3(0.,1.4,1.5),h-vec3(0.,1.4,1.5)));
    float drawn=step(h1(key+8.),.45);lamp*=mix(1.,mix(shade*1.15,.62+.12*sin(p2.x*30.),drawn),near);}
   #endif
   // Curtains and blinds by day; ground dirt and soft shade near the street.
   float blind=step(.6,h1(key+2.3))*relief.r*near;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.33,.3)*(.7+.5*tone),blind*.55*step(kind,9.5));
   if(!roofed)diffuseColor.rgb*=(.74+.26*smoothstep(0.,2.6,vCell.y))*(.95+.1*h1(vec3(floor(vCell*.5),vInfo.z)));
   else diffuseColor.rgb*=.9+.16*h1(vec3(floor(vCell*.22),vInfo.z));
   if(!roofed&&vCell.y<0.){relief=vec4(0.,.5,.5,0.);lamp=vec3(0.);diffuseColor.rgb=vec3(.27,.265,.25);} // concrete base below the ground floor
   vec2 plane=roofed?vAt.xz:vec2(dot(vAt.xz,normalize(vec2(vFlat.z,-vFlat.x)+1e-5)),vAt.y);
   vec3 s1=texture2D(scan,plane*.31).rgb,s2=texture2D(scan,plane*.083+.37).rgb;float tone2=dot(s1,vec3(.4))+dot(s2,vec3(.5));
   grit=texture2D(scanN,plane*.31).xyz*2.-1.;
   diffuseColor.rgb*=mix(vec3(1.),vec3(clamp(tone2*1.75,.35,1.7)),(1.-relief.r)*.9);
   if(!roofed){float streak=texture2D(rainGrain,vec2(plane.x*.021,plane.y*.0016+floor(vInfo.z)*.13)).r,thin=texture2D(rainGrain,vec2(plane.x*.13,plane.y*.010+floor(vInfo.z)*.31)).r*.6+tone2*.4*.55,fall=(max(vInfo.y,1.)+1.-vCell.y)*3.;diffuseColor.rgb*=1.-(.12*smoothstep(.42,.85,streak)+.36*exp(-max(fall,0.)*.45)*smoothstep(.36,.78,thin))*(1.-relief.r);wet=.16;}
   else{float g1=texture2D(rainGrain,vAt.xz*.0031).r,g2=texture2D(rainGrain,vAt.xz*.017).r;float level2=g1*.62+g2*.38+(1.-tone2)*.06;pool=smoothstep(.565,.60,level2);float soak=smoothstep(.50,.575,level2),ring=smoothstep(.535,.562,level2)*(1.-smoothstep(.565,.585,level2));
    vec2 rp=vCell*2.;float kind2=h1(vec3(vInfo.z,41.,7.)),g3=texture2D(rainGrain,vAt.xz*.071+.3).r,fine2=1.-smoothstep(.01,.06,length(fwidth(vAt.xz)));vec3 r0;float lap=0.,joint=0.;
    if(kind2<.34){ // brushed urethane, grey-green, thin where people walk
     r0=mix(vec3(.105,.135,.120),vec3(.135,.140,.138),step(.17,kind2))*(.80+.40*g3);r0=mix(r0,vec3(.155,.155,.145),smoothstep(.55,.95,g3+.25*(tone2-.5))*.45);roofRough=.55;}
    else if(kind2<.62){ // sheet, one metre wide, welded laps
     float v=rp.y/1.02,e=fract(v);lap=smoothstep(.055,.045,e)*fine2;float cross_=abs(fract((rp.x+floor(v)*3.7)/9.6)-.5)*9.6;lap=max(lap,smoothstep(.055,.045,cross_)*fine2);r0=mix(vec3(.150,.152,.155),vec3(.175,.165,.150),h1(vec3(floor(v),vInfo.z,2.)))*(.84+.30*g3);r0*=1.+.10*lap-.45*(smoothstep(.012,.0,abs(e-.052))+smoothstep(.012,.0,abs(cross_-.052)))*fine2;roofRough=.62;}
    else if(kind2<.86){ // concrete topping cut into fields, bitumen in the joints
     vec2 f3=abs(fract(rp/3.)-.5)*3.;float j=1.5-max(f3.x,f3.y);joint=smoothstep(.016,.010,j)*fine2;r0=vec3(.205,.200,.188)*(.86+.24*g3)*(.92+.14*h1(vec3(floor(rp/3.),vInfo.z)));r0=mix(r0,vec3(.022),joint*.9);r0=mix(r0,vec3(.045,.055,.028),smoothstep(.09,.0,j)*smoothstep(.55,.72,g3)*.7);roofRough=.88;}
    else{ // gravelled bitumen felt
     vec2 st2=vAt.xz*46.;float peb=h1(vec3(floor(st2),3.));r0=vec3(.085,.084,.082)*(.75+.5*g3)*mix(1.,.55+.9*peb,fine2);roofRough=.95;}
    vec2 pc=rp/vec2(5.3,4.1)+vec2(vInfo.z*.17,.0);float has=h1(vec3(floor(pc),vInfo.z+3.));vec2 pe=(abs(fract(pc)-vec2(.35+.3*has,.55))-vec2(.05+.10*fract(has*7.),.07+.08*fract(has*11.)))*vec2(5.3,4.1);float mend=step(.72,has)*smoothstep(.012,.0,max(pe.x,pe.y));r0=mix(r0,r0*(has>.88?.55:1.45),mend*.75);r0*=1.-.4*step(.72,has)*smoothstep(.03,.0,abs(max(pe.x,pe.y)))*fine2;
    vec3 scanned=vec3(clamp(tone2*1.5,.5,1.45));diffuseColor.rgb=r0*mix(vec3(1.),scanned,.8)*mix(vec3(1.),pow(vTint.rgb,vec3(2.2))*1.3+.35,.35);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.092,.062)*(.7+.6*g3),ring*.55); // silt where the water dried
    grit*=kind2>.86?1.4:kind2<.34?.35:.7;wet=.16+.16*soak+.66*pool;diffuseColor.rgb*=mix(mix(1.,.60,soak),.40,pool);roofRough=mix(roofRough,roofRough*.62,soak);}
  `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roofed?mix(roofRough,.05,pool):.84,.08,relief.r);')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor=relief.r*(layer>2.5&&layer<3.5?.62:.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.52,.58),relief.r*(layer>2.5&&layer<3.5?.42:.22));')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   {vec2 b=(relief.gb-.502)*(1.-smoothstep(.04,.3,far))*1.5;float tilt=(h1(key+5.5)-.5)*.035*relief.r;float rough=(1.-relief.r)*(1.-pool)*(1.-smoothstep(.02,.2,far*3.));normal=normalize(normal+normalize(vAlong)*(b.x+tilt+grit.x*rough*.75)+normalize(vUpward)*(b.y+tilt*.6+grit.y*rough*.75));}`)
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n if(!roofed)totalEmissiveRadiance+=lamp*(relief.r*windowOn*night*(kind>10.5&&kind<12.5?.72:.7));').replace('#include <opaque_fragment>','#include <opaque_fragment>\n gl_FragColor.a=1.-max(relief.r*.5,roofed?wet:0.);')
 }
 m.customProgramCacheKey=()=>'roof-facade'
 return {material:m,night,textures,dispose(){for(const t of textures)t.dispose();m.dispose()}}
}
/** Boxes of kit_<zone>.bin: parapets, machine rooms, outdoor units, balconies, signboards. */
export function plantMaterial(night,tex){
 const m=new T.MeshStandardMaterial({roughness:.8,metalness:0})
 m.onBeforeCompile=s=>{
  s.uniforms.night=night;s.uniforms.scan={value:tex.concrete_col};s.uniforms.rainGrain={value:tex.grain}
  s.vertexShader='attribute vec4 place,shade;attribute vec3 extent;varying vec3 vBox,vSize,vFace,vShade,vSpot;flat varying float vKind;\n'+s.vertexShader
   .replace('#include <beginnormal_vertex>','float ya=place.w;mat3 turn=mat3(cos(ya),0.,-sin(ya),0.,1.,0.,sin(ya),0.,cos(ya));vec3 objectNormal=turn*normal;')
   .replace('#include <begin_vertex>','vec3 size=extent;vBox=position*size;vSize=size;vFace=normal;vShade=shade.rgb;vKind=floor(shade.a*255.+.5);vec3 transformed=turn*vBox+place.xyz;vSpot=transformed;')
  s.fragmentShader='uniform float night;uniform sampler2D scan,rainGrain;varying vec3 vBox,vSize,vFace,vShade,vSpot;flat varying float vKind;float glow;vec3 signalLight;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec3 own=pow(vShade,vec3(2.2));vec2 f=abs(vFace.y)>.5?vBox.xz:abs(vFace.x)>.5?vBox.zy:vBox.xy,ext=abs(vFace.y)>.5?vSize.xz:abs(vFace.x)>.5?vSize.zy:vSize.xy;
   vec2 c=abs(vFace.y)>.5?f:f-vec2(0.,ext.y*.5);glow=0.;signalLight=vec3(0.);float px=max(fwidth(f.x),fwidth(f.y))+.002;
   if(vKind==1.){ // outdoor unit: fan ring on top, fins on the sides
    if(vFace.y>.5){float n=max(1.,floor(ext.x/1.6+.5));vec2 q=vec2((fract(f.x/ext.x+.5)*n-floor(fract(f.x/ext.x+.5)*n)-.5)*ext.x/n,f.y);float d=length(q),R=min(ext.x/n,ext.y)*.4;own*=mix(1.,.16,smoothstep(R+px,R-px,d));own+=.12*smoothstep(R*.24+px,R*.24-px,d);}
    else{float g=smoothstep(.5,.35,abs(c.x)/ext.x)*step(abs(c.y),ext.y*.36);own*=1.-g*.5*(px>.05?.6:.35+.65*step(.5,fract(f.y*16.)));}
   }else if(vKind==5.){vec2 q=abs(fract(c+.5)-.5);own*=1.-.35*smoothstep(.03+px,.03,min(q.x,q.y));}
   else if(vKind==3.){vec2 q=ext*.5-abs(c);own*=1.-.6*smoothstep(.05+px,.05,min(q.x,q.y));}
   else if(vKind==8.){ // vending machine: lit window over a coloured body
    if(abs(vFace.x)>.5){vec2 q=vec2(f.x,f.y-ext.y*.62);float w=step(abs(q.x),ext.x*.42)*step(abs(q.y),ext.y*.28);vec2 g=abs(fract(vec2(q.x*7.,q.y*3.6))-.5);glow=w*(.45+.55*step(max(g.x,g.y),.36));own=mix(own,vec3(.7),w);}
   }else if(vKind==7.){ // three-lamp signal head
    own=vec3(.035);if(abs(vFace.z)>.5){float n=floor((f.x/ext.x+.5)*3.),d=length(vec2((fract((f.x/ext.x+.5)*3.)-.5)*ext.x/3.,f.y-ext.y*.5));float on=smoothstep(.15+px,.15-px,d);vec3 lampColour=n<.5?vec3(.05,.9,.62):n<1.5?vec3(.9,.5,.04):vec3(.95,.08,.05);signalLight=lampColour*on*(n<.5?1.:.05);}
   }else if(vKind==0.){ // walls and parapets on the roofs: cast concrete with a folded metal cap
    vec2 g=abs(vFace.y)>.5?vSpot.xz:vec2(f.x+floor(vSize.y*91.),vSpot.y);float wear=dot(texture2D(scan,g*.31).rgb,vec3(.33))*1.6,run=texture2D(rainGrain,vec2(g.x*.09,g.y*.006)).r;own*=.45+wear;
    bool rim=min(vSize.x,vSize.z)<.35&&vSize.y>.3&&vSize.y<1.4;if(rim&&(vFace.y>.5||f.y>vSize.y-.07)){own=vec3(.23,.24,.245)*(.8+.4*wear);if(vFace.y>.5){float j=abs(fract(max(ext.x,ext.y)==ext.x?f.x/1.8:f.y/1.8)-.5);own*=1.-.5*smoothstep(.494,.498,j);}}
    else if(abs(vFace.y)<.5){own*=1.-.4*smoothstep(.45,.8,run)*smoothstep(-.2,ext.y,f.y);own*=1.-.45*smoothstep(.012,.003,abs(f.y-vSize.y+.075))*float(rim);}
   }else if(vKind==4.)own*=.8+.2*step(.04,abs(fract(f.x*.8)-.5));
   diffuseColor.rgb=own*(vFace.y>.5?1.05:.95);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=vFace.y>.5?.3:vKind==4.?.18:vKind==2.?.4:.7;')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=vKind==2.?.5:vKind==4.?.3:0.;')
   .replace('#include <emissivemap_fragment>','if(vKind==3.&&abs(vFace.x)>.5)totalEmissiveRadiance+=own*night*.85;if(vKind==6.&&vFace.y<.5)totalEmissiveRadiance+=own*night*3.2;totalEmissiveRadiance+=signalLight*2.4+vec3(.9,.96,1.)*glow*(.12+night*.95);')
 }
 m.customProgramCacheKey=()=>'c1-plant';return m
}
/** Parapets, machine rooms, outdoor units, balconies: one instanced box draw. */
export function plant(list,material,shape=null){
 const box=shape??new T.BoxGeometry(1,1,1).translate(0,.5,0),g=new T.InstancedBufferGeometry(),n=list.length,p=new Float32Array(n*4),e=new Float32Array(n*3),c=new Uint8Array(n*4)
 list.forEach((k,i)=>{p.set([k.x,k.y,k.z,k.yaw],i*4);e.set([k.l,k.h,k.d],i*3);c.set([k.r,k.g,k.b,k.kind],i*4)})
 g.setIndex(box.index);for(const a of ['position','normal','uv','leafy'])if(box.attributes[a])g.setAttribute(a,box.attributes[a])
 g.setAttribute('place',new T.InstancedBufferAttribute(p,4));g.setAttribute('extent',new T.InstancedBufferAttribute(e,3));g.setAttribute('shade',new T.InstancedBufferAttribute(c,4,true));g.instanceCount=n
 const m=new T.Mesh(g,material);m.frustumCulled=false;m.receiveShadow=true;m.castShadow=!shape;return m
}
