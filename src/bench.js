// Frame statistics for one automatic lap, plus what the scene costs in memory.
export const summary=ms=>{const s=[...ms].sort((a,b)=>a-b),n=s.length,sum=s.reduce((a,b)=>a+b,0),worst=s.slice(Math.floor(n*.99)),avg=a=>a.reduce((x,y)=>x+y,0)/a.length;return {frames:n,seconds:+(sum/1000).toFixed(1),fps:+(1000*n/sum).toFixed(1),low1:+(1000/avg(worst)).toFixed(1),mean:+(sum/n).toFixed(2),p99:+s[Math.floor(n*.99)].toFixed(2),max:+s[n-1].toFixed(1)}}
/** Estimates only: WebGL does not report real GPU memory. */
export function footprint(scene,post,shared=[]){
 const tex=new Set(),geo=new Set(),seen=new Set();for(const t of shared)tex.add(t.source);let triangles=0,textures=0,buffers=0
 scene.traverse(o=>{if(!o.isMesh)return;const g=o.geometry;if(!geo.has(g)){geo.add(g);for(const a of [...Object.values(g.attributes),g.index]){const d=a&&(a.data?.array??a.array);if(d&&!seen.has(d)){seen.add(d);buffers+=d.byteLength}}}triangles+=(g.index?g.index.count:g.attributes.position.count)/3*(g.instanceCount<1e9?g.instanceCount:1)
  for(const m of [o.material].flat())for(const v of Object.values(m))if(v?.isTexture)tex.add(v.source)})
 const size=(w,h,b,mip=1)=>w*h*b*mip;for(const s of tex){const i=s.data;if(i)textures+=size(i.width,i.height,4,1.34)*(i.depth??1)}
 let targets=0;for(const t of [post.main,post.rtAO,post.rtSSR,post.rtMix,...post.past,...post.mips.flat()])targets+=size(t.width,t.height,t===post.main?12:8)
 const mb=v=>+(v/1048576).toFixed(1);return {triangles:Math.round(triangles),texturesMB:mb(textures),geometryMB:mb(buffers),targetsMB:mb(targets)}
}
