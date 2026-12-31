// Painted course marks. Each meaning has its own colour and its own shape, so it does not rely on colour alone.
import * as T from 'three'
const KIND={up:0,grab:1,step:2,stop:3}
export function marks(list,tex,night){
 const P=[],N=[],U=[],I=[];for(const m of list){const a=new T.Vector3(...m.a),b=new T.Vector3(...m.b),n=new T.Vector3(...m.n),t=b.clone().sub(a),l=t.length(),s=t.clone().cross(n).normalize().multiplyScalar(m.w/2),o=P.length/3
  for(const [p,k,v] of [[a,-1,0],[a,1,0],[b,1,l],[b,-1,l]]){P.push(...p.clone().addScaledVector(s,k).toArray());N.push(...m.n);U.push(k*m.w/2,v,KIND[m.kind],l)}I.push(o,o+1,o+2,o,o+2,o+3)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('at',new T.Float32BufferAttribute(U,4));g.setIndex(I)
 const m=new T.MeshStandardMaterial({roughness:.55,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,alphaTest:.5})
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{scan:{value:tex.concrete_col},night});s.vertexShader='attribute vec4 at;varying vec4 vMark;varying vec3 vPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMark=at;vPos=position;')
  s.fragmentShader='uniform sampler2D scan;uniform float night;varying vec4 vMark;varying vec3 vPos;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   float kind=floor(vMark.z+.5),wear=dot(texture2D(scan,(vPos.xz+vPos.y)*.9).rgb,vec3(.33));vec3 ink;float on=1.;
   if(kind<.5){float v=(vMark.y/vMark.w)*3.-abs(vMark.x)*1.5,f=fract(v);on=step(.42,f)*step(0.,v)*step(v,3.);ink=vec3(.85,.16,.012);} // chevrons pointing at the climb
   else if(kind<1.5)ink=vec3(.92,.55,.02);
   else if(kind<2.5)ink=vec3(.72,.74,.72);
   else{float a=(vMark.x+vMark.y)*3.6,w=fwidth(a);ink=mix(vec3(.72,.7,.66),vec3(.55,.018,.012),smoothstep(.5-w,.5+w,abs(fract(a)-.5)*2.));}
   if(wear<.16)on=0.;diffuseColor=vec4(ink*(.6+.8*wear),on);`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*.3*night;').replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.a=.9;')}
 const o=new T.Mesh(g,m);o.receiveShadow=true;o.name='marks';return o
}
