// Downloads CC0 assets from Poly Haven and compresses them for the web.
import fs from 'fs';import path from 'path';import sharp from 'sharp';
import {NodeIO,getBounds} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup,prune,weld,simplify,textureCompress,quantize,meshopt,flatten,join} from '@gltf-transform/functions';
import {MeshoptSimplifier,MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';
const H={headers:{'User-Agent':'asset-fetch/1.0'}},C='cache/',O='../app/';
const get=async(u,f)=>{f=C+f;if(!fs.existsSync(f)){fs.mkdirSync(path.dirname(f),{recursive:true});const r=await fetch(u,H);if(!r.ok)throw Error(u+' '+r.status);fs.writeFileSync(f,Buffer.from(await r.arrayBuffer()))}return f};
const files=async id=>JSON.parse(fs.readFileSync(await get('https://api.polyhaven.com/files/'+id,id+'.json')));
// name: [id, colour size, normal size, {options}]
const TEX={stucco:['white_stucco',512,512,{grey:.16}],oak:['laminate_floor_02',1024,512],walnut:['walnut_veneer',512,0],marblefloor:['marble_01',1024,512],paving:['concrete_tiles_02',1024,512],
 sand:['sandy_gravel',1024,512],asphalt:['asphalt_02',1024,0],lawn:['leafy_grass',512,0],linen:['rough_linen',512,512,{grey:.5}],bark:['palm_tree_bark',512,512],deck:['wood_floor',1024,512]};
const tex=async([k,[id,cs,ns,o={}]])=>{const f=await files(id);const D=f.Diffuse||f.diffuse||f['diff']||Object.entries(f).find(([k])=>/diff|col/i.test(k))[1];
 let s=sharp(await get(D['1k'].jpg.url,id+'_d.jpg')).resize(cs,cs);if(o.grey)s=sharp(await s.grayscale().normalise({lower:1,upper:99}).png().toBuffer()).linear(o.grey,250-o.grey*200);await s.webp({quality:80}).toFile(O+`tex/${k}.webp`);
 if(ns)await sharp(await get(f.nor_gl['1k'].jpg.url,id+'_n.jpg')).resize(ns,ns).webp({quality:82}).toFile(O+`tex/${k}_n.webp`)};
// name: [id, triangle ratio, texture size, error]
const MOD={armchair:['modern_arm_chair_01',.5,512],coffee:['modern_coffee_table_01',.6,512],roundtable:['coffee_table_round_01',.6,512],side:['side_table_01',.6,256],console:['modern_wooden_cabinet',.25,512],
 pillows:['throw_pillows_01',.5,512],pendant:['modern_ceiling_lamp_01',.6,256],plantpot:['potted_plant_02',.8,512,.01,/pot$|leaves/],dining:['round_wooden_table_01',.5,512],vase:['ceramic_vase_01',.6,256],
 anthurium:['anthurium_botany_01',.16,512,.03,/01_b/],fern:['fern_02',.95,512,.005,/02_b/],calathea:['calathea_orbifolia_01',.6,512,.01,/01_a/],pachira:['pachira_aquatica_01',.4,512,.02,/_d$/]};
await MeshoptSimplifier.ready;await MeshoptEncoder.ready;await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const mod=async([k,[id,ratio,ts,err=.005,pick]])=>{const g=(await files(id)).gltf['1k'].gltf,dir=id+'/';const f=await get(g.url,dir+'m.gltf');await Promise.all(Object.entries(g.include).map(([p,v])=>get(v.url,dir+p)));
 const d=await io.read(f);if(pick){for(const n of d.getRoot().listNodes())if(n.getMesh()&&!pick.test(n.getName()))n.dispose()}await d.transform(dedup(),flatten(),join(),weld(),simplify({simplifier:MeshoptSimplifier,ratio,error:err}),prune(),textureCompress({encoder:sharp,targetFormat:'webp',resize:[ts,ts],quality:78}));
 if(pick){let b;for(const n of d.getRoot().listNodes())if(n.getMesh()){const q=getBounds(n);b=b?{min:b.min.map((v,i)=>Math.min(v,q.min[i])),max:b.max.map((v,i)=>Math.max(v,q.max[i]))}:q}for(const n of d.getRoot().listNodes())if(n.getMesh()){const p=n.getTranslation();n.setTranslation([p[0]-(b.min[0]+b.max[0])/2,p[1]-b.min[1],p[2]-(b.min[2]+b.max[2])/2])}}let t=0;const names=[];for(const n of d.getRoot().listNodes()){const m=n.getMesh();if(m){let a=0;for(const p of m.listPrimitives())a+=p.getIndices().getCount()/3;t+=a;names.push(n.getName()+'@'+n.getTranslation().map(v=>v.toFixed(2))+':'+a)}}
 fs.writeFileSync(C+k+'.raw.glb',await io.writeBinary(d));
 await d.transform(meshopt({encoder:MeshoptEncoder,level:'medium'}));await io.write(O+`props/${k}.glb`,d);console.log(k,t,(fs.statSync(O+`props/${k}.glb`).size/1024|0)+'KB',names.join(' '))};
const run=async(l,f)=>{const q=[...l];await Promise.all([...Array(5)].map(async()=>{while(q.length){const e=q.shift();try{await f(e)}catch(x){console.log('FAIL',e[0],x.message)}}}))};
const only=process.argv[2]?.split(',');const F=o=>Object.entries(o).filter(([k])=>!only||only.includes(k));
await Promise.all([run(F(TEX),tex),run(F(MOD),mod)]);
for(const f of fs.readdirSync(O+'tex'))console.log(f,fs.statSync(O+'tex/'+f).size/1024|0);
