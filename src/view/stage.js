// Everything that is seen: city, street, course, sky, light and materials.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {facadeMaterial,plantMaterial,plant} from './facade.js'
import {groundMaterial,roadPart,street as surface,paintMaterial,treeMaterial,treeGeometry,grain} from './ground.js'
import {readBoxes,clearPlant} from '../world.js'
import {cells} from '../walls.js'
import {Walls} from './walls.js'
import {Props} from './props.js'
import {marks} from './marks.js'
import {insideMaterial} from './inside.js'
import {LightGrid,unpack} from './light.js'
import {workLights,houseLights,standAt} from '../lamps.js'
import {split,showNear,group,sphere} from './lod.js'
import plan from '../facades.json'
import green from '../green.json'
import equipment from '../props.json'
import trims from '../trims.json'
import signsOnCourse from '../marks.json'
const MOON=new T.Vector3(-.46,.62,-.5).normalize()
const SKY=`varying vec3 vDir;uniform sampler2D rainGrain;uniform vec3 moonDir;uniform float time;
 void main(){vec3 d=normalize(vDir);float h=max(d.y,0.);float az=atan(d.x,d.z),town=.62+.30*sin(az*1.+1.9)+.16*sin(az*3.+.6)+.08*sin(az*7.);vec3 c=mix(vec3(.118,.080,.066),vec3(.020,.026,.046),1.-exp(-h*4.6));c=mix(c,vec3(.0050,.0082,.0195),smoothstep(.10,.80,h));c+=vec3(.058,.036,.026)*town*exp(-h*11.)+vec3(.007,.006,.009)*town*exp(-h*3.);
  vec2 p=d.xz/(h+.16);float a=texture2D(rainGrain,p*.022+time*.00035).r*.55+texture2D(rainGrain,p*.061-time*.0005).r*.3+texture2D(rainGrain,p*.17).r*.15,cl=smoothstep(.44,.7,a)*smoothstep(.0,.16,h);
  float m=max(dot(d,moonDir),0.);vec3 lit=mix(vec3(.078,.054,.046)*(.6+.7*town),vec3(.026,.032,.047),smoothstep(.05,.6,h))+vec3(.22,.26,.34)*pow(m,18.)*.5;c=mix(c,lit,cl*.82);
  c+=vec3(.7,.82,1.)*(smoothstep(.99965,.99985,m)*5.+pow(m,900.)*.8+pow(m,60.)*.05)*(1.-cl*.8);
  vec3 s=floor(d*230.);float st=fract(sin(dot(s,vec3(12.9,78.2,37.7)))*43758.5);c+=step(.9986,st)*smoothstep(.25,.7,h)*(1.-cl)*.16;gl_FragColor=vec4(c,1.);}`
/** Surfaces of the Blender models: name -> scan, tint, tiling (per metre) and response. */
const M={
 Steel:['metal',0xb8bcc0,1,{metalness:.95,roughness:.42}],SteelDark:['metal',0x2c2e31,1,{metalness:.75,roughness:.5}],Galv:['concrete',0xc4c9cc,.8,{metalness:.85,roughness:.46}],Alu:['metal',0xd2d5d7,2,{metalness:.9,roughness:.34}],
 Tread:['metal',0x707478,3,{metalness:.85,roughness:.5}],Orange:['concrete',0xf0560c,.6,{metalness:.15,roughness:.42}],Concrete:['concrete',0xb5b2aa,.4,{roughness:.8,wet:.35}],Panel:['concrete',0x9a9c9a,.7,{roughness:.8}],PanelB:['concrete',0x7c8082,.7,{roughness:.8}],
 Wood:['wood',0xffffff,.8,{roughness:.7}],DarkWood:['darkwood',0xa27a62,.9,{roughness:.55}],White:['concrete',0xf4f3ee,.35,{roughness:.42}],Red:['concrete',0xb4231a,.5,{roughness:.45}],Blue:['concrete',0x1b62a8,.5,{roughness:.42}],Plum:['concrete',0x5b2a86,.5,{roughness:.4}],Lemon:['concrete',0xf2c21e,.5,{roughness:.45}],
 Black:['concrete',0x17181a,1,{roughness:.5}],Rubber:['concrete',0x141516,2,{roughness:.85}],Clay:['clay',0xc98a62,2,{roughness:.8}],Tile:['tile',0x8a867e,1,{roughness:.35,wet:.5}],Brick:['brick',0xa08478,1.7,{roughness:.85}],RoofTile:['concrete',0x3c4247,1.2,{roughness:.4,metalness:.1}],
 HoldA:['concrete',0xe2402a,3,{roughness:.62}],HoldB:['concrete',0x22a3c9,3,{roughness:.62}],HoldC:['concrete',0xf6b21a,3,{roughness:.62}],Leaf:[null,0x2c4a22,1,{roughness:.55,side:T.DoubleSide}],Bottle:[null,0x3a1c08,1,{roughness:.08}],Cable:[null,0x0c0d0e,1,{roughness:.6}],
 Sheet:['fabric',0xe9e6dd,3,{roughness:.9,side:T.DoubleSide}],SheetB:['fabric',0x5c7fa6,3,{roughness:.9,side:T.DoubleSide}],SheetC:['fabric',0xc98a8a,3,{roughness:.9,side:T.DoubleSide}],Cell:[null,0x070d1c,1,{roughness:.08,metalness:.5}],
 Jacket:['fabric',0x566673,5,{roughness:1,matte:1}],Trousers:['fabric',0x857d6a,5,{roughness:1,matte:1}],Pack:['fabric',0x9a4a1e,7,{roughness:.95,matte:1}],Strap:['fabric',0x1c1e20,12,{roughness:.95,matte:1}],Glove:['fabric',0x222427,12,{roughness:.95,matte:1}],Mask:['fabric',0x1c1f23,12,{roughness:1,matte:1}],Skin:[null,0xb07a5c,1,{roughness:.55}],Shoe:['fabric',0xd8d5cc,16,{roughness:.6}],Sole:[null,0xf0560c,1,{roughness:.6}]
}
export class Stage{
 constructor(renderer,level){
  this.r=renderer;this.level=level;this.scene=new T.Scene();this.mats=new Map();this.time={value:0}
  this.sun=new T.DirectionalLight(0xa4bcff,1.35);this.sun.castShadow=true;const n=[1024,2048,3072][level];this.sun.shadow.mapSize.set(n,n);const c=this.sun.shadow.camera;Object.assign(c,{left:-34,right:34,top:34,bottom:-34,near:1,far:170});this.sun.shadow.bias=-.0004;this.sun.shadow.normalBias=.03;this.sun.shadow.radius=2.5
  this.scene.add(this.sun,this.sun.target,new T.HemisphereLight(0x5d6d92,0x43352c,[2.3,1.25,1.25][level]));this.scene.environmentIntensity=1.45;if(!level)surface.wetDark.value=.95; // without reflections a dark wet street would just be black
  this.moon=MOON
 }
 async load(base,course,street,roofs,progress){
  const files={'district.glb':3.38,'ground.webp':.8,'road.glb':1.1,'street.glb':.98,'course.glb':.79,'equipment.glb':.3,'runner.glb':.59,'walls.glb':.05,'signs.webp':.29,'kit.bin':.12,'light.bin':.7,'trees.bin':.02,tex:1.65},total=Object.values(files).reduce((a,b)=>a+b);let got=0;const tick=(k,f=1)=>{got+=files[k]*f;progress(got/total)}
  const get=async n=>{const r=await fetch(base+n);if(!r.ok)throw Error('下載失敗：'+n);const b=await r.arrayBuffer();tick(n);return b}
  const image=async(n,color,opt={})=>{const b=new Blob([await (await fetch(base+n)).arrayBuffer()]),i=await createImageBitmap(b,{imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none'}),t=new T.Texture(i);t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=[2,8,12][this.level];Object.assign(t,opt);t.needsUpdate=true;return t}
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),model=async n=>(await loader.parseAsync(await get(n),'')).scene
  const tex=this.tex={grain:grain()},sets=['concrete','brick','darkwood','tile','clay','metal','wood','asphalt']
  const jobs=[model('district.glb'),model('street.glb'),model('course.glb'),model('runner.glb'),model('equipment.glb'),model('road.glb'),model('walls.glb'),get('kit.bin'),get('light.bin').then(unpack),get('trees.bin'),image('ground.webp',false,{wrapS:T.ClampToEdgeWrapping,wrapT:T.ClampToEdgeWrapping}).then(t=>(tick('ground.webp'),t)),image('signs.webp',true,{anisotropy:16}).then(t=>(tick('signs.webp'),t)),
   Promise.all([...sets.flatMap(s=>[['col',1],['nor',0],['orm',0]].map(async([k,c])=>{tex[s+'_'+k]=await image(`tex/${s}_${k}.webp`,!!c)})),image('tex/fabric_nor.webp',false).then(t=>{tex.fabric_nor=t}),image('tex/asphalt_wear.webp',false).then(t=>{tex.asphalt_wear=t}),image('tex/marks.webp',false).then(t=>{tex.marks=t}),image('tex/goods.webp',true).then(t=>{tex.goods=t}),...['col','nor','orm','mask'].map(async k=>{tex['runner_'+k]=await image(`tex/runner_${k}${this.level||k==='mask'?'':'_s'}.webp`,k==='col')})]).then(()=>tick('tex'))]
  const [city,shops,kit,runner,tops,roadway,modules,plantBin,lightBin,treeBin,field,signs]=await Promise.all(jobs);tex.signs=signs;tex.road=field;this.runner=runner;const S=this.scene
  this.night={value:1};this.facade=facadeMaterial(this.level?1024:512,[2,6,10][this.level],tex);const wall=this.facade.material,box=plantMaterial(this.night,tex),paint=paintMaterial(this.night),leaves=treeMaterial(this.night)
  const near=[];city.updateMatrixWorld(true);city.traverse(o=>{if(!o.isMesh)return;const g=o.name;if(g==='shell')o.visible=false;else if(g==='near'||g==='far'||g==='upper'){o.material=wall;o.receiveShadow=o.castShadow=g!=='far'}else if(/^(ground|fill|skirt)$/.test(g)){o.material=this.land??=groundMaterial(this.night,tex);o.receiveShadow=true}else{o.material=paint;o.receiveShadow=true}if(/^(near|shell|ground|fill|skirt)$/.test(g))near.push(o)})
  S.add(city);this.solids=near.map(o=>{const s=o.geometry,g=new T.BufferGeometry(),p=s.attributes.position,a=new Float32Array(p.count*3),v=new T.Vector3();for(let i=0;i<p.count;i++)v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).toArray(a,i*3);g.setAttribute('position',new T.BufferAttribute(a,3));g.setIndex(s.index.clone());return g})
  this.boxes=clearPlant(readBoxes(plantBin),course);const poles=street.solids.filter(s=>s.size[0]===.4&&s.size[2]===.4).map(s=>s.pos)
  this.boxes=this.boxes.filter(k=>!poles.some(p=>Math.hypot(k.x-p[0],k.z-p[2])<1.7&&k.h<10&&Math.min(k.l,k.d)<.7&&k.l<3)&&!(k.kind===0&&k.h<.06&&k.x>27&&k.z>-52&&k.z<-34))
  this.boxes=this.boxes.filter(k=>!roofs.some(r=>Math.hypot(k.x-r.pos[0],k.z-r.pos[2])<1.8&&Math.min(k.l,k.d)>.35))
  this.boxes.push(...plan.steps);this.wallCells=cells(plan.walls);this.walls=new Walls(this.wallCells,modules,tex,this.night,this.level);S.add(this.walls.group)
  // outdoor units near the route get a real model; the box stays for collision
  const unit=k=>k.kind===1&&k.h>1.4&&k.h<1.7&&k.l<1.1&&k.d<1.1,units=this.boxes.filter(unit).map(k=>({type:'vrf',pos:[k.x,k.y,k.z],base:k.y,yaw:k.yaw+(k.l<k.d?Math.PI/2:0)}))
  this.props=new Props([...roofs,...equipment.props,...trims,...units],tops,tex,this.night,this.level,equipment.wires);S.add(this.props.group,marks(signsOnCourse,tex,this.night))
  for(const cell of group(this.boxes.filter(k=>!unit(k)),110)){const m=plant(cell,box);m.geometry.boundingSphere=sphere(cell,14);m.frustumCulled=true;S.add(m)}
  S.add(plant([...readBoxes(treeBin),...green],leaves,treeGeometry([14,22,28][this.level])))
  const dress=root=>{root.traverse(o=>{if(o.isMesh){o.material=this.material(o.material.name);o.castShadow=!(this.level?/Lamp|Sign|Glass|Cable|Inside|Goods|Sheet/:/Lamp|Sign|Glass|Cable|Inside|Goods|Sheet|Bottle|Rubber|Steel$|Black|Leaf|Hold|Tread|Alu|Lemon|Iron/).test(o.material.name);o.receiveShadow=true}});S.add(root)};dress(shops);dress(kit);dress(roadway);roadway.traverse(o=>{if(o.isMesh)o.castShadow=/Kerb/.test(o.material.name)})
  city.traverse(o=>{if(o.name==='far')this.farCity=o});for(const o of split(this.farCity,550))o.renderOrder=3
  const big=[];roadway.traverse(o=>{if(o.isMesh&&o.geometry.index.count>9000)big.push(o)});this.cells=big.flatMap(o=>split(o,70,/Iron|Tactile/.test(o.material.name)?45:110))
  const sky=this.sky=new T.Mesh(new T.SphereGeometry(1500,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{rainGrain:{value:tex.grain},moonDir:{value:MOON},time:this.time},vertexShader:'varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position.z=gl_Position.w*.999999;}',fragmentShader:SKY}));sky.frustumCulled=false;sky.renderOrder=5;S.add(sky)
  this.beacons(course);this.grid=new LightGrid(lightBin,this.level);this.lamps=[...street.lights,...workLights(course),...houseLights(this.wallCells,equipment.props)].map(l=>({...l,p:new T.Vector3(...l.pos),c:new T.Color(...l.color)}));this.arrows(course)
 }
 /** Textures handed to shaders directly, which the materials do not list. */
 get shared(){return [...Object.values(this.tex),...this.facade.textures,...this.grid.textures]}
 material(name){
  name=name.split('.')[0];if(this.mats.has(name))return this.mats.get(name);const t=this.tex;let m
  if(name==='Runner')m=this.figure();else
  if(/^(Road(Paint|Mark)|Patch(Old)?|Seal|Gutter|Kerb|Base|Apron|Iron|IronB|Tactile)$/.test(name))m=roadPart(name,this.night,t)
  else if(/^Lamp/.test(name))m=new T.MeshBasicMaterial({color:new T.Color(...{LampWarm:[7,3.9,1.7],LampCool:[6,7,7.6],LampStreet:[17,12.5,7.5],LampRed:[14,.9,.4]}[name])})
  else if(/^Inside/.test(name))m=insideMaterial({InsideShop:'shop',InsideDrug:'drug',InsideBar:'bar',InsideNoodle:'noodle'}[name],t,this.night)
  else if(name==='Goods')m=new T.MeshStandardMaterial({map:t.goods,emissive:0xffffff,emissiveMap:t.goods,emissiveIntensity:.16,roughness:.5,side:T.DoubleSide})
  else if(name==='SheetPaper')m=new T.MeshStandardMaterial({color:0xd8c496,emissive:0x6b5530,emissiveIntensity:.35,roughness:.9})
  else if(name==='Sign')m=new T.MeshStandardMaterial({color:0x222222,map:t.signs,emissive:0xffffff,emissiveMap:t.signs,emissiveIntensity:1.3,roughness:.35})
  else if(name==='SignSoft')m=new T.MeshStandardMaterial({map:t.signs,emissive:0xffffff,emissiveMap:t.signs,emissiveIntensity:.16,roughness:.6})
  else if(name==='Cloth')m=new T.MeshStandardMaterial({map:t.signs,emissive:0xffb070,emissiveMap:t.signs,emissiveIntensity:.3,roughness:.9,side:T.DoubleSide,normalMap:t.fabric_nor,normalScale:new T.Vector2(.4,.4)})
  else if(name==='Glass')m=new T.MeshStandardMaterial({color:0x2c3436,transparent:true,opacity:.13,roughness:.05,metalness:0,depthWrite:false,side:T.DoubleSide,envMapIntensity:1.5})
  else if(name==='Reflect')m=new T.MeshStandardMaterial({color:0xf0f2ee,emissive:0xbfd0d8,emissiveIntensity:.22,roughness:.5,metalness:0})
  else if(name==='Hazard'){m=new T.MeshStandardMaterial({color:0xffffff,roughness:.5});m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvP=(modelMatrix*vec4(transformed,1.)).xyz;');s.fragmentShader='varying vec3 vP;\n'+s.fragmentShader.replace('#include <map_fragment>','float q=(vP.x+vP.y+vP.z)*5.;float w=fwidth(q);float k=smoothstep(.5-w,.5+w,abs(fract(q)-.5)*2.);diffuseColor.rgb=mix(vec3(.95,.62,.02),vec3(.018),k);')}}
  else{
   const [set,color,tile,o]=M[name]??['concrete',0x888888,1,{}],{wet=0,matte=0,...rest}=o;m=matte?new T.MeshPhysicalMaterial({color,...rest,specularIntensity:.3}):new T.MeshStandardMaterial({color,...rest})
   if(set){const rep=x=>{if(!x)return null;const k=x.uuid+tile;this.reps??=new Map();if(!this.reps.has(k)){const c=x.clone();c.repeat.set(tile,tile);c.needsUpdate=true;this.reps.set(k,c)}return this.reps.get(k)}
    m.normalMap=rep(t[set+'_nor']);m.normalScale.setScalar(set==='fabric'?1.1:.8);if(matte)this.cloth(m);if(t[set+'_col']&&set!=='metal'){m.map=rep(t[set+'_col']);if(set==='concrete')this.neutral(m)}if(t[set+'_orm'])m.roughnessMap=rep(t[set+'_orm']);if(m.roughnessMap)m.roughness=Math.min(1,m.roughness*1.25)}
   if(wet)this.masked(m,wet)
  }
  m.name=name;this.mats.set(name,m);return m
 }
 /** The runner: baked colour, relief and response; the weave of the cloth is laid over it close up. */
 figure(){const t=this.tex,m=new T.MeshPhysicalMaterial({map:t.runner_col,normalMap:t.runner_nor,roughnessMap:t.runner_orm,aoMap:t.runner_orm,roughness:1,metalness:0,specularIntensity:.55});m.normalScale.setScalar(1.15)
  m.onBeforeCompile=s=>{s.uniforms.kinds={value:t.runner_mask};s.uniforms.weave={value:t.fabric_nor};s.uniforms.night=this.night
   s.fragmentShader='uniform sampler2D kinds,weave;uniform float night;vec3 kind;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n kind=texture2D(kinds,vMapUv).rgb;{vec3 w=texture2D(weave,vMapUv*46.).xyz;float n=1.-smoothstep(.0006,.0030,length(fwidth(vMapUv)));diffuseColor.rgb*=1.+(w.x+w.y-1.)*.9*kind.r*n;}')
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>').replace('#include <metalnessmap_fragment>','float metalnessFactor=kind.g;')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{vec2 w=texture2D(weave,vMapUv*46.).xy*2.-1.;normal=normalize(normal+(normalize(dFdx(vViewPosition))*w.x+normalize(dFdy(vViewPosition))*w.y)*.10*kind.r);}')
    // a little sky catches the nap of the cloth, tape throws the street light back
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(.040,.052,.075)*pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.5)*(1.-kind.b)*(.4+.6*kind.r)+vec3(.30,.33,.35)*kind.b*night;')};m.customProgramCacheKey=()=>'runner-baked';return m}
 /** The concrete scan used as wear on painted parts: brightness only, centred on one. */
 neutral(m){const old=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{old?.call(m,s,r);s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','float wear=texture2D(map,vMapUv).g;diffuseColor.rgb*=clamp(mix(1.,wear*2.35,.62),.3,1.35);')};m.customProgramCacheKey=()=>'neutral'+(m.userData.wet??'')}
 /** Weave and wear in the colour itself, so cloth does not read as a smooth shell. */
 cloth(m){m.onBeforeCompile=s=>{s.uniforms.grain={value:this.tex.grain};s.fragmentShader='uniform sampler2D grain;\n'+s.fragmentShader.replace('#include <map_fragment>','vec2 cu=vNormalMapUv;diffuseColor.rgb*=.62+.5*texture2D(grain,cu*.11).r+.36*texture2D(grain,cu*.9).r;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(.045,.06,.085)*pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);')};m.customProgramCacheKey=()=>'cloth'}
 masked(m,w){const old=m.onBeforeCompile;m.userData.wet=w;m.onBeforeCompile=(s,r)=>{old?.call(m,s,r);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.a=1.-'+w.toFixed(2)+';')};const k=m.customProgramCacheKey;m.customProgramCacheKey=()=>'wet'+w+(k?.call(m)??'')}
 /** Flood lamps on stands beside the roof checkpoints. */
 beacons(c){const pole=new T.CylinderGeometry(.022,.026,2.5,8).translate(0,1.25,0),foot=new T.CylinderGeometry(.22,.26,.06,16).translate(0,.03,0),head=new T.BoxGeometry(.4,.22,.08),glow=new T.PlaneGeometry(.35,.17)
  c.checkpoints.forEach((p,i)=>{if(!i||i===6||i===7)return;const [x,z]=standAt(p),o=new T.Group(),steel=this.material('SteelDark'),add=(g,m,y=0,q=0)=>{const e=new T.Mesh(g,m);e.position.set(0,y,q);e.castShadow=m===steel;o.add(e)};add(pole,steel);add(foot,steel);add(head,steel,2.5);add(glow,this.material('LampWarm'),2.5,.045);o.position.set(x,p.pos[1],z);o.rotation.y=Math.atan2(p.pos[0]-x,p.pos[2]-z);this.scene.add(o)})}
 /** Sprayed arrows where the way is not obvious. */
 arrows(c){const s=new T.Shape([[-.13,-.75],[.13,-.75],[.13,.1],[.42,.1],[0,.75],[-.42,.1],[-.13,.1]].map(p=>new T.Vector2(...p))),g=new T.ShapeGeometry(s).rotateX(-Math.PI/2).rotateY(Math.PI),m=new T.MeshStandardMaterial({color:0xff6a10,emissive:0xff5a08,emissiveIntensity:.55,roughness:.5,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,transparent:true,opacity:.86});this.arrowMesh=[];const P=c.path
  for(let i=1;i<P.length-1;i++){if(!P[i].to||!P[i-1].to)continue;const [ax,az]=P[i-1].to,[bx,bz]=P[i].to,d=Math.hypot(bx-ax,bz-az);if(d<2.4)continue;const n=i<3?3:d>7?2:1;for(let k=1;k<=n;k++){const t=k/(n+1),a=new T.Mesh(g,m);a.position.set(ax+(bx-ax)*t,(P[i].y??0)+3,az+(bz-az)*t);a.rotation.y=Math.atan2(bx-ax,bz-az);a.receiveShadow=true;this.arrowMesh.push(a)}}}
 ground(world,course){for(const a of this.arrowMesh){const y=a.position.y>4?a.position.y:9;const h=world.down(a.position.x,y,a.position.z,30);if(!h||h.normal.y<.95)continue;const e=[-.38,.38].map(o=>world.down(a.position.x+Math.cos(a.rotation.y)*o,y,a.position.z-Math.sin(a.rotation.y)*o,30));if(e.some(q=>!q||Math.abs(q.point.y-h.point.y)>.05))continue;const f=world.down(a.position.x+Math.sin(a.rotation.y)*.7,y,a.position.z+Math.cos(a.rotation.y)*.7,30),b=world.down(a.position.x-Math.sin(a.rotation.y)*.7,y,a.position.z-Math.cos(a.rotation.y)*.7,30);if(!f||!b||Math.abs(f.point.y-h.point.y)>.05||Math.abs(b.point.y-h.point.y)>.05)continue;a.position.y=h.point.y+.02;this.scene.add(a)}}
 /** The lantern to collect: same paper as the ones at the tavern. */
 lantern(rect){const g=new T.Group(),pts=Array.from({length:13},(_,t)=>new T.Vector2(Math.sin(t/12*Math.PI)**.55*.13+.055,-Math.cos(t/12*Math.PI)*.2)),q=new T.LatheGeometry(pts,24),u=q.attributes.uv,[x,y,w,h]=rect;for(let i=0;i<u.count;i++)u.setXY(i,x+w*u.getX(i),y+h*(1-u.getY(i)));const body=new T.Mesh(q,this.material('Sign')),cap=new T.CylinderGeometry(.075,.075,.04,18);g.add(body);for(const k of [-.215,.215]){const c=new T.Mesh(cap,this.material('Black'));c.position.y=k;g.add(c)}return g}
 /** Lights near the player share a small pool; the night air gets its glow from the same list. */
 light(p,dt,post){
  this.walls.update(p);this.props.update(p);showNear(this.cells,p)
  const near=this.lamps.filter(l=>l.air!==false).map(l=>({l,d:l.p.distanceTo(p)/(l.r*.12+.9)})).sort((a,b)=>a.d-b.d),max=post.count
  post.lamps=near.slice(0,max).map(({l},i)=>{const k=l.power*.085*(1-Math.max(0,i-max*.6)/(max*.4));return {x:l.p.x,y:l.p.y,z:l.p.z,r:l.c.r*k,g:l.c.g*k,b:l.c.b*k}})
  this.sun.target.position.copy(p);this.sun.position.copy(p).addScaledVector(MOON,80);const s=68/this.sun.shadow.mapSize.x,q=this.sun.target.position;q.set(Math.round(q.x/s)*s,Math.round(q.y/s)*s,Math.round(q.z/s)*s);this.sun.position.copy(q).addScaledVector(MOON,80)
 }
 /** Image-based light: the city itself, photographed from where the runner stands.
  * One of the six directions per frame, because all at once is a visible hitch on a phone. */
 probe(p,hide,now=false){
  if(!this.eye){this.cube=new T.WebGLCubeRenderTarget([128,192,256][this.level],{type:T.HalfFloatType,generateMipmaps:false});this.eye=new T.CubeCamera(.3,1600,this.cube);this.eye.coordinateSystem=this.r.coordinateSystem;this.eye.updateCoordinateSystem();this.pmrem=new T.PMREMGenerator(this.r)}
  this.job={p:p.clone(),face:0,hide:[...hide,...this.walls.near.map(n=>n.o),...this.props.near.map(n=>n.o)]};if(now)while(this.job)this.probeStep()
 }
 probeStep(){
  const j=this.job,r=this.r;if(!j)return
  if(j.face===6){const t=this.pmrem.fromCubemap(this.cube.texture,this.env??null);this.scene.environment=t.texture;this.env=t;this.job=null;return}
  const seen=j.hide.map(o=>o.visible);for(const o of j.hide)o.visible=false;this.eye.position.copy(j.p);this.eye.updateMatrixWorld(true);const {autoUpdate,needsUpdate}=r.shadowMap,old=r.getRenderTarget();r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=false
  r.setRenderTarget(this.cube,j.face);r.render(this.scene,this.eye.children[j.face]);r.setRenderTarget(old);r.shadowMap.autoUpdate=autoUpdate;r.shadowMap.needsUpdate=needsUpdate;j.hide.forEach((o,i)=>{o.visible=seen[i]});j.face++
 }
}
