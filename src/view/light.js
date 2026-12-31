// Lamp light from the baked volume. It replaces the moving pool of point lights: every lamp counts everywhere,
// blocked by the walls in between, for two texture reads per pixel.
import * as T from 'three'
import {GRID} from '../lamps.js'
const v=a=>`vec3(${a.map(x=>Number(x).toFixed(4)).join()})`
let patched=false
/** Adds the volume to three's light code, only for materials that carry LIGHT_GRID. */
function patch(level){
 if(patched)return;patched=true;const C=T.ShaderChunk
 C.lights_pars_begin+=`
#ifdef LIGHT_GRID
 uniform sampler3D gridLight,gridWay;
#endif`
 // Phones: the captured surroundings only feed reflections; the open sky from the bake stands in for their diffuse part.
 if(!level)C.lights_fragment_maps=C.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );','iblIrradiance += vec3( .20, .19, .21 );')
 C.lights_fragment_maps+=`
#ifdef LIGHT_GRID
 {
  vec3 gn=geometryNormal*mat3(viewMatrix),gp=(-vViewPosition)*mat3(viewMatrix)+cameraPosition,gu=(gp+gn*vec3(.62,.8,.62)-${v(GRID.min)})/${v(GRID.size.map((n,i)=>n*GRID.cell[i]))};
  vec3 ge=smoothstep(vec3(0.),vec3(.04),gu)*smoothstep(vec3(0.),vec3(.04),1.-gu);float gk=ge.x*ge.y*ge.z;
  vec4 ga=texture(gridLight,gu),gb=texture(gridWay,gu);vec3 lampLight=ga.rgb*ga.rgb*(${GRID.range.toFixed(1)}*gk);float open=mix(1.,ga.a,gk);
  irradiance*=mix(.38,1.,open);iblIrradiance*=mix(.45,1.,open);
  irradiance+=lampLight*(1.-gb.a)*.55;
  IncidentLight fromLamps;fromLamps.visible=true;fromLamps.direction=normalize((viewMatrix*vec4(gb.rgb*2.-1.+vec3(0.,1e-4,0.),0.)).xyz);fromLamps.color=lampLight*gb.a;
  float sharp=material.roughness;material.roughness=max(sharp,.3); // the volume knows where the light comes from only roughly
  vec3 before=reflectedLight.directSpecular;RE_Direct(fromLamps,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);material.roughness=sharp;reflectedLight.directSpecular=mix(before,reflectedLight.directSpecular,.3);
 }
#endif`
 // Phones: only smooth surfaces look up the reflection; on rough ones it is an even sheen anyway.
 if(!level)C.lights_fragment_maps=C.lights_fragment_maps.replace(/radiance \+= getIBLRadiance\( geometryViewDir, geometryNormal, material\.roughness \);/,'if(material.roughness<.62)radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness);else radiance+=vec3(.05,.047,.055);')
 // Phones: four turned samples smoothed over time instead of sixteen reads per pixel.
 if(!level){const c=C.shadowmap_pars_fragment,a=c.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'),b=c.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'),k=c.indexOf('vec2 texelSize',b),e=c.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )');void a
  C.shadowmap_pars_fragment=c.slice(0,k)+`float sa=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;vec2 sr=vec2(cos(sa),sin(sa))*1.5/shadowMapSize;vec2 sp=vec2(-sr.y,sr.x);
  shadow=(texture2DCompare(shadowMap,shadowCoord.xy+sr,shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy-sr,shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy+sp*.55,shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy-sp*.55,shadowCoord.z))*.25;
  `+c.slice(e)}
}
/** light.bin holds the eight channels one after the other, gzipped. */
export const unpack=async b=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
export class LightGrid{
 constructor(raw,level){
  patch(level);const [X,Y,Z]=GRID.size,n=X*Y*Z,a=new Uint8Array(n*4),b=new Uint8Array(n*4);for(let i=0;i<n;i++)for(let k=0;k<4;k++){a[i*4+k]=raw[k*n+i];b[i*4+k]=raw[(4+k)*n+i]}
  this.textures=[a,b].map(d=>{const t=new T.Data3DTexture(d,X,Y,Z);t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=t.wrapR=T.ClampToEdgeWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t})
  this.uniforms={gridLight:{value:this.textures[0]},gridWay:{value:this.textures[1]}}
 }
 /** Switches the lamps on for everything below `root`. Safe to call again for things added later. */
 light(root){root.traverse(o=>{for(const m of o.isMesh?[o.material].flat():[])if(m.isMeshStandardMaterial&&!m.userData.grid){
  m.userData.grid=true;m.defines={...m.defines,LIGHT_GRID:1};const old=m.onBeforeCompile,own=Object.hasOwn(m,'customProgramCacheKey');if(!own){const k=old.toString();m.customProgramCacheKey=()=>k}
  m.onBeforeCompile=(s,r)=>{Object.assign(s.uniforms,this.uniforms);old.call(m,s,r)};m.needsUpdate=true}})}
}
