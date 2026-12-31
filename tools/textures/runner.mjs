// Packs the baked figure (work/runner_*.png from tools/blender/runner.py) for desktop and, smaller, for phones.
import sharp from 'sharp'
const out='public/assets/tex/runner_',f=k=>sharp(`work/runner_${k}.png`).removeAlpha()
for(const [s,n] of [['',2048],['_s',1024]]){await f('col').resize(n,n).webp({quality:84}).toFile(`${out}col${s}.webp`);await f('nor').resize(n,n).webp({quality:88}).toFile(`${out}nor${s}.webp`);await f('orm').resize(n/2,n/2).webp({quality:84}).toFile(`${out}orm${s}.webp`)}
await f('mask').resize(512,512).webp({quality:88}).toFile(`${out}mask.webp`)
