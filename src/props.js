// Street and roof equipment: sizes for collision [x, height, z] and where each kind belongs.
export const SIZE={ac:[.95,1,.42],ac2:[.95,2,.42],tank:[1.9,2.5,1.9],antenna:[.3,3.2,.3],laundry:[2.6,1.7,.9],vent:[.5,.9,.5],hut:[2.4,2.5,2.2],mast:[.5,7,.5],dish:[.7,1.1,.7],solar:[3.3,1,1.7],crates:[1.1,.8,.8],plants:[2.2,.9,.6],
 vrf:[.98,1.55,.82],cubicle:[2,2.05,1.1],exhaust:[1,1.25,1.7],pipes:[3,.5,.6],doghouse:[1.1,.95,.8],hatch:[1.1,.55,1.1],shed:[1.8,1.9,.95],pump:[1.3,.95,.7],skylight:[1.3,.5,1.3],
 bike:[1.75,1.05,.5],scooter:[1.75,1.1,.6],pots:[1.7,.75,.4],bags:[1.5,.6,.75],beer:[.9,.95,.36],cone:[.38,.7,.38],postbox:[.42,1.35,.4],bin:[.6,1,.55],mirror:[.3,3.3,.3],barrier:[1.2,.85,.5],guard:[2,.8,.12],hydrant:[.3,2.6,.3],cabinet:[1.1,1.35,.45],pole:[.36,8.6,.36],gas:[.42,.75,.24],meter:[.5,.65,.2]}
/** Mounted on a wall: placed by its back, never in the way. */
export const HUNG=new Set(['gas','meter'])
export const solidProp=p=>!HUNG.has(p.type)&&p.type!=='cone'
