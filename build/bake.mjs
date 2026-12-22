// Precomputes indirect light. Channels: sky, sun bounce, lamps. Usage: node bake.mjs [samples]
import {register} from 'module';register('./three-hook.mjs',import.meta.url);
import fs from 'fs';import {execFileSync} from 'child_process';
const THREE=await import('three');const {build}=await import('../app/model.js');
const R=build(),[W,H]=R.lm;const ALB={wall:.8,paint:.82,ceil:.85,tile:.78,stone:.45,paving:.42,sand:.45,asphalt:.12,soil:.25,marblefloor:.62,oakfloor:.42,oakfurn:.4,walnut:.2,walnutH:.2,frame:.45,terrace:.55,earth:.5,curb:.5,dark:.05,alu:.06,rug:.3,rugplain:.55,kilim:.22,marbleW:.75,screenoff:.03,mirror:.5,brass:.4,linen:.6,linenW:.75,linenG:.4,linenD:.5,linenR:.3,ceramic:.8,drape:.6,screen:.04};
const TINT={marblefloor:1,oakfloor:1};
function scene(props){const pos=[],alb=[],kind=[];const tri=(a,b,c,al,k)=>{pos.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);alb.push(al);kind.push(k)};
 for(const q of R.quads){if(/glass|led|lamp/.test(q.mat))continue;const k=q.proxy?2:q.two?1:0,a=q.proxy?.04:ALB[q.mat]??.5;tri(q.p[0],q.p[1],q.p[2],a,k);tri(q.p[0],q.p[2],q.p[3],a,k)}
 if(props)for(const m of R.meshes){if(m.mat==='screen')continue;const g=m.geo.index?m.geo.toNonIndexed():m.geo,p=g.attributes.position,v=[0,1,2].map(()=>new THREE.Vector3());for(let i=0;i<p.count;i+=3){for(let k=0;k<3;k++){v[k].fromBufferAttribute(p,i+k);if(m.m)v[k].applyMatrix4(m.m)}tri(v[0],v[1],v[2],ALB[m.mat]??.5,m.thin?3:1)}}
 if(props)for(const p of R.props)if(p.solid){const[a,b,h]=p.solid,g=new THREE.BoxGeometry(a*1.6,h*.22,b*1.6).toNonIndexed();g.translate(0,h*.8,0);g.rotateY(p.ry);g.translate(p.x,p.y,p.z);const q=g.attributes.position,v=[0,1,2].map(()=>new THREE.Vector3());for(let i=0;i<q.count;i+=3){for(let k=0;k<3;k++)v[k].fromBufferAttribute(q,i+k);tri(v[0],v[1],v[2],.35,1)}}
 return{pos,alb,kind}}
const spp=+(process.argv[2]||32);console.time('bake');const pack=(S,p)=>{for(let i=0;i<S.alb.length;i++){for(let k=0;k<9;k++)p.push(S.pos[i*9+k]);p.push(S.alb[i],S.kind[i])}return S.alb.length};
const fl=[],n0=pack(scene(true),fl),n1=pack(scene(false),fl);for(const l of R.lights)fl.push(...l.p,...(l.n?new THREE.Vector3(...l.n).normalize().toArray():[0,0,0]),l.i,l.c);
const items=R.quads.filter(q=>q.tw);for(const q of items){for(const p of q.p)fl.push(p.x,p.y,p.z);fl.push(q.tw,q.th,q.den)}
const pts=[...R.meshes.map(m=>m.at),...R.props.map(p=>[p.x,p.y+(p.hang?-.7:.6),p.z]),...R.palms.map(p=>[p[0],p[1]+p[3]*.8,p[2]]),...R.climbers.map(p=>[p[0]+(p[0]<2?.3:-.3),p[2],p[1]])];for(const p of pts)fl.push(...p);
fs.writeFileSync('cache/scene.bin',Buffer.concat([Buffer.from(new Int32Array([n0,n1,R.lights.length,items.length,pts.length,0]).buffer),Buffer.from(new Float32Array(fl).buffer)]));
const dir=process.cwd().replace(/\\/g,'/').replace(/^([A-Z]):/,(m,d)=>'/mnt/'+d.toLowerCase());
const run=c=>execFileSync('wsl',['-e','sh','-c',`cd "${dir}" && ${c}`],{stdio:'inherit'});
run('{ [ cache/trace -nt trace.cpp ] || g++ -O3 -march=native -ffast-math -pthread trace.cpp -o cache/trace; } && ./cache/trace '+spp);
const raw=fs.readFileSync('cache/light.bin'),fb=new Float32Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length));let off=0;const img=new Float32Array(W*H*3);
for(const q of items){const n=q.tw*q.th*3;blit(q,fb.subarray(off,off+n));off+=n}const probes=pts.map((_,i)=>[...fb.subarray(off+i*18,off+i*18+18)]);
function blit(q,d){const w=q.tw,h=q.th;for(let y=-1;y<=h;y++)for(let x=-1;x<=w;x++){const cx=Math.min(w-1,Math.max(0,x)),cy=Math.min(h-1,Math.max(0,y)),s=(cy*w+cx)*3;const px=q.lx+(q.rot?y:x),py=q.ly+(q.rot?x:y);if(px<0||py<0||px>=W||py>=H)continue;const t=(py*W+px)*3;img[t]=d[s];img[t+1]=d[s+1];img[t+2]=d[s+2]}}
 for(let y=0;y<4;y++)for(let x=0;x<4;x++){const t=(y*W+x)*3;img[t]=1;img[t+1]=.12;img[t+2]=0}
 const SC=[1.1,.5,2.2],sharp=(await import('sharp')).default;const buf=Buffer.alloc(W*H*3);for(let c=0;c<3;c++)for(let i=0;i<W*H;i++)buf[c*W*H+i]=Math.min(255,Math.round(Math.sqrt(Math.max(0,img[i*3+c])/SC[c])*255));
 await sharp(buf,{raw:{width:W,height:H*3,channels:1}}).webp({quality:90}).toFile('../app/tex/light.webp');
 fs.writeFileSync('../app/light.json',JSON.stringify({scale:SC,probes:probes.map(p=>p.map(v=>+v.toFixed(3)))}));console.timeEnd('bake');console.log('light.webp',fs.statSync('../app/tex/light.webp').size/1024|0,'KB');

