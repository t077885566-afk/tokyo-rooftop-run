// Compresses the Blender exports into public/assets.
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';import {weld,quantize,reorder,prune} from '@gltf-transform/functions';import {MeshoptEncoder} from 'meshoptimizer';import fs from 'node:fs'
await MeshoptEncoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder})
for(const n of ['course','street','road','roofs','runner']){const d=await io.read(`work/${n}_raw.glb`);await d.transform(prune({keepAttributes:true}),weld(),reorder({encoder:MeshoptEncoder}),quantize({quantizePosition:16,quantizeNormal:10,quantizeTexcoord:14}))
 d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});await io.write(`public/assets/${n}.glb`,d);console.log(n,Math.round(fs.statSync(`public/assets/${n}.glb`).size/1024),'KB')}
