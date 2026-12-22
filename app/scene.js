// Renderer, materials, sky, light and planting.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {build,lmUV,rng,ROOMS,F1,F2,F3,C1,C2} from './model.js';

const clamp=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export const FRAMES={oak:{},white:{color:0xf3f0ea},dark:{color:0x3a3029}};

export async function createScene(host,onProgress,R=build()){
 const light=matchMedia('(pointer:coarse)').matches||innerWidth<760;
 const renderer=new THREE.WebGLRenderer({antialias:light,powerPreference:'high-performance'});renderer.debug.checkShaderErrors=/localhost/.test(location.host)&&location.search==='?debug';
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.localClippingEnabled=true;host.appendChild(renderer.domElement);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,1,.07,600);camera.rotation.order='YXZ';
 const cut=new THREE.Plane(new THREE.Vector3(0,-1,0),1e4),clip=[cut];

 /* ---------- downloads, with real progress ---------- */
 const TEX=['stucco','stucco_n','oak','oak_n','walnut','marblefloor','marblefloor_n','paving','paving_n','sand','sand_n','asphalt','lawn','linen','linen_n','bark','bark_n','deck','kilim','marble','rug','art1','art2','art3','light'];
 const GLB=['armchair','coffee','roundtable','side','console','pendant','plantpot','dining','vase','anthurium','fern','pachira'];
 let done=0;const total=TEX.length+GLB.length+2,step=()=>onProgress(++done/total*.86);
 const tl=new THREE.ImageBitmapLoader();tl.setOptions({imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'});
 const aniso=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const tex=n=>tl.loadAsync(`tex/${n}.webp`).then(b=>{const t=new THREE.CanvasTexture(b);t.flipY=false;if(n==='light'){t.generateMipmaps=false;t.minFilter=THREE.LinearFilter}else{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=aniso;if(!n.endsWith('_n'))t.colorSpace=THREE.SRGBColorSpace}step();return[n,t]});
 const gl=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 const[tx,gx,lj]=await Promise.all([Promise.all(TEX.map(tex)),fetch('props.json').then(r=>r.json()).then(j=>Promise.all(GLB.map(n=>gl.parseAsync(Uint8Array.from(atob(j[n]),c=>c.charCodeAt(0)).buffer,'').then(g=>{step();return[n,g.scene]})))),fetch('light.json').then(r=>r.json())]);step();
 const T=Object.fromEntries(tx),G3=Object.fromEntries(gx);await new Promise(r=>setTimeout(r));
 step();await new Promise(r=>setTimeout(r));

 /* ---------- light shared by every material ---------- */
 const U={uBake:{value:T.light},uSky:{value:new THREE.Color()},uSunB:{value:new THREE.Color()},uLamp:{value:new THREE.Color()},uSc:{value:new THREE.Vector3(...lj.scale)},uRoom:{value:null},uRoomOn:{value:0},uBoxA:{value:new THREE.Vector3()},uBoxB:{value:new THREE.Vector3()},uBoxP:{value:new THREE.Vector3()}};
 const dummy=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);dummy.needsUpdate=true;U.uRoom.value=dummy;
 function patch(m,probe){m.clippingPlanes=clip;const ub=probe?{value:probe}:null;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);if(ub)s.uniforms.uProbe=ub;
   s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nvarying vec3 vWp;varying vec3 vWn;${probe?'':'attribute vec2 lmuv;varying vec2 vLm;'}`).replace('#include <project_vertex>',`#include <project_vertex>\n{vec4 q=vec4(transformed,1.);vec3 qn=objectNormal;\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;qn=mat3(instanceMatrix)*qn;\n#endif\nvWp=(modelMatrix*q).xyz;vWn=mat3(modelMatrix)*qn;}${probe?'':'vLm=lmuv;'}`);
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vWp;varying vec3 vWn;uniform vec3 uSky,uSunB,uLamp,uSc,uBoxA,uBoxB,uBoxP;uniform float uRoomOn;uniform sampler2D uRoom;${probe?'uniform vec3 uProbe[6];':'uniform sampler2D uBake;varying vec2 vLm;float bk(float k){float v=texture2D(uBake,vec2(vLm.x,1.-(vLm.y+k)/3.)).r;return v*v;}'}`)
    .replace('#include <lights_fragment_maps>',`
#if defined( RE_IndirectDiffuse )
 ${probe?`vec3 pn=inverseTransformDirection(normal,viewMatrix),p2=pn*pn;vec3 b=p2.x*(pn.x>0.?uProbe[0]:uProbe[1])+p2.y*(pn.y>0.?uProbe[2]:uProbe[3])+p2.z*(pn.z>0.?uProbe[4]:uProbe[5]);`:'vec3 b=vec3(bk(0.),bk(1.),bk(2.))*uSc;'}
 irradiance+=PI*(b.x*uSky+b.y*uSunB+b.z*uLamp);
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
 {float oc=clamp(b.x*1.5-.12,0.,1.);vec3 refl=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*oc+irradiance*RECIPROCAL_PI*(1.-oc);
 #ifdef ROOMREFL
 if(uRoomOn>.5&&all(greaterThan(vWp,uBoxA-.3))&&all(lessThan(vWp,uBoxB+.3))){vec3 r=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix);vec3 t=max((uBoxA-vWp)/r,(uBoxB-vWp)/r);float k=min(min(t.x,t.y),t.z);r=vWp+r*k-uBoxP;refl=textureCubeUV(uRoom,normalize(r),material.roughness).rgb;}
 #endif
 radiance+=refl;}
#endif`).replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor=clamp(gl_FragColor,0.,60.);')};m.customProgramCacheKey=()=>(probe?'p':'l')+(m.defines?.ROOMREFL||'');return m}

 /* ---------- materials ---------- */
 const rep=(n,s,rot)=>{const t=T[n].clone();t.repeat.set(1/s,1/s);if(rot)t.rotation=Math.PI/2;t.needsUpdate=true;return t};
 const S=(o,n)=>{const m=new THREE.MeshStandardMaterial(o);m.name=n;m.shadowSide=THREE.DoubleSide;return m},V2=k=>new THREE.Vector2(k,k);
 const plaster={map:rep('stucco',2.2),normalMap:rep('stucco_n',2.2),normalScale:V2(.35)};
 const DEF={
  wall:{...plaster,color:0xfbf8f2,roughness:.92},paint:{color:0xf4efe6,normalMap:rep('stucco_n',1.6),normalScale:V2(.12),roughness:.94},ceil:{color:0xf8f5ef,roughness:.96},
  tile:{map:rep('marble',3.6),roughness:.34},stone:{color:0xb9b2a7,map:rep('marble',2),roughness:.55},marbleW:{map:rep('marble',1.6),roughness:.18},
  marblefloor:{map:rep('marblefloor',2.4),color:new THREE.Color(1.0,1.06,1.16),normalMap:rep('marblefloor_n',2.4),roughness:.16},oakfloor:{map:rep('oak',2),normalMap:rep('oak_n',2),color:0xe8d8c4,roughness:.42},
  terrace:{map:rep('paving',2.4),normalMap:rep('paving_n',2.4),color:new THREE.Color(2.1,1.95,1.75),roughness:.8},paving:{map:rep('paving',3),normalMap:rep('paving_n',3),color:new THREE.Color(1.9,1.8,1.65),roughness:.85},
  frame:{map:rep('oak',2.2),normalMap:rep('oak_n',2.2),color:new THREE.Color(1.75,1.62,1.42),roughness:.6},oakfurn:{map:rep('oak',1.6),color:0xe6cfb0,roughness:.5},
  walnut:{map:rep('walnut',1.5),roughness:.45},walnutH:{map:rep('walnut',1.5,1),roughness:.45},
  sand:{map:rep('sand',5),normalMap:rep('sand_n',5),color:0xf0d2ac,roughness:1},asphalt:{map:rep('asphalt',5),color:0x8f8c88,roughness:.95},curb:{color:0xbfb8ac,roughness:.9},soil:{map:rep('sand',2),color:0xb08a62,roughness:1},
  earth:{...plaster,color:0xd9bb97,roughness:.97},dark:{color:0x1b1a19,roughness:.45,metalness:.6},alu:{color:0x25272a,roughness:.4,metalness:.7},brass:{color:0xb58d52,roughness:.3,metalness:1},
  screen:{color:0x141414,roughness:.5,metalness:.5},glassdark:{color:0x1c2a2c,roughness:.05,metalness:.6},screenoff:{color:0x08090a,roughness:.12},mirror:{color:0xe8ecec,roughness:.04,metalness:1},ceramic:{color:0xf7f6f2,roughness:.14},
  rug:{map:rep('rug',1.3),color:0xe0cdb2,roughness:1},rugplain:{map:rep('rug',1.1),roughness:1},kilim:{map:rep('kilim',1.1),roughness:1},
  art1:{map:rep('art1',1)},art2:{map:rep('art2',1)},art3:{map:rep('art3',1)},
  led:{color:0xfff1dc,emissive:0xffc98c,emissiveIntensity:0,roughness:.6},lamp:{color:0xfffaf0,emissive:0xffdcae,emissiveIntensity:0,roughness:.6}};
 const fab=c=>({color:c,map:rep('linen',.7),normalMap:rep('linen_n',.7),normalScale:V2(.7),roughness:1});
 Object.assign(DEF,{linen:fab(0xe3d8c8),linenW:fab(0xfaf6ee),linenG:fab(0x8c8a80),linenD:fab(0xb79f80),linenR:fab(0x8d4633),drape:{...fab(0xeae0d0),side:THREE.DoubleSide}});
 const glass=new THREE.MeshPhysicalMaterial({color:0xbfd0d0,roughness:.02,metalness:0,transparent:true,opacity:.16,depthWrite:false,envMapIntensity:1.6,specularIntensity:1});glass.clippingPlanes=clip;glass.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor=clamp(gl_FragColor,0.,60.);')};
 const roomy=new Set(['marblefloor','oakfloor','marbleW','mirror','ceramic']);const M={},allM=new Set([glass]);
 const mk=(k,probe)=>{const m=S(DEF[k]||{},k);if(roomy.has(k)&&!probe)m.defines={...m.defines,ROOMREFL:1};patch(m,probe);allM.add(m);return m};
 const mat=k=>M[k]||=(k==='glass'?glass:mk(k));

 /* ---------- the building: quads merged by material and part ---------- */
 const parts={},group=n=>parts[n]||=scene.add(new THREE.Group()).children.at(-1);const[LW,LH]=R.lm,buckets=new Map();
 for(const q of R.quads){if(q.proxy)continue;const k=q.mat+'|'+q.grp+'|'+q.cast;(buckets.get(k)||buckets.set(k,[]).get(k)).push(q)}
 const e1=new THREE.Vector3(),e2=new THREE.Vector3(),nn=new THREE.Vector3();
 for(const[k,l]of buckets){const[mk2,grp,cast]=k.split('|'),n=l.length,pos=new Float32Array(n*12),nor=new Float32Array(n*12),uv=new Float32Array(n*8),lm=new Float32Array(n*8),ix=new Uint32Array(n*6);const isArt=mk2.startsWith('art');
  l.forEach((q,i)=>{e1.subVectors(q.p[1],q.p[0]);e2.subVectors(q.p[2],q.p[0]);nn.crossVectors(e1,e2).normalize();const a=Math.abs(nn.x),b=Math.abs(nn.y),c=Math.abs(nn.z);
   for(let j=0;j<4;j++){const p=q.p[j],o=i*4+j;pos.set([p.x,p.y,p.z],o*3);nor.set([nn.x,nn.y,nn.z],o*3);uv.set(isArt?[[0,0],[1,0],[1,1],[0,1]][j]:a>.75?[p.z,p.y]:b>.6?[p.x,p.z]:c>.5?[p.x,p.y]:[p.z,p.y],o*2);const s=q.nolm?[1.5/LW,1.5/LH]:lmUV(q,j,LW,LH);lm.set(s,o*2)}
   ix.set([i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3],i*6)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('lmuv',new THREE.BufferAttribute(lm,2));g.setIndex(new THREE.BufferAttribute(ix,1));
  const m=new THREE.Mesh(g,mat(mk2));m.castShadow=cast==='true'&&!/^(paving|sand|asphalt|curb)$/.test(mk2);m.receiveShadow=mk2!=='glass';if(mk2==='glass')m.renderOrder=5;group(grp).add(m)}
 step();await new Promise(r=>setTimeout(r));

 /* ---------- furniture and planting ---------- */
 let pi=0;const probe=()=>{const p=lj.probes[pi++],r=[];for(let i=0;i<6;i++)r.push(new THREE.Vector3(p[i*3],p[i*3+1],p[i*3+2]));return r};
 for(const m of R.meshes){const o=new THREE.Mesh(m.geo,mk(m.mat,probe()));if(m.m)o.applyMatrix4(m.m);o.castShadow=o.receiveShadow=true;group(m.grp).add(o)}
 const lampMats=[],hung=[];
 for(const p of R.props){const pr=probe(),src=G3[p.name];if(!src)continue;const o=src.clone();const c=new Map();o.traverse(q=>{if(!q.isMesh)return;let m=c.get(q.material);if(!m){m=q.material.clone();m.envMapIntensity=1;if(m.alphaTest>0||m.transparent||p.plant&&!/pot|bark/i.test(m.name)){m.transparent=false;m.alphaTest=.45;m.side=THREE.DoubleSide;m.roughness=Math.max(.65,m.roughness)}
    if(p.name==='pendant'&&/glass|bulb|globe|lamp/i.test(m.name+q.name)){}patch(m,pr);allM.add(m);c.set(q.material,m)}q.material=m;q.castShadow=q.receiveShadow=true});
  if(p.name==='pendant'){// opal globe: light it
   let big=null,sz=0;o.traverse(q=>{if(q.isMesh){q.geometry.computeBoundingBox();const b=new THREE.Box3().setFromObject(q),v=(b.max.x-b.min.x)*(b.max.y-b.min.y);if(b.max.y<.8&&v>sz){sz=v;big=q}}});if(big){big.material.emissive=new THREE.Color(0xffd9a8);big.material.emissiveMap=null;big.castShadow=false;lampMats.push(big.material)}hung.push(o);o.position.set(p.x,p.y-1.17*p.s,p.z)}else o.position.set(p.x,p.y,p.z);
  if(p.name==='plantpot'){const d=new THREE.Mesh(new THREE.CircleGeometry(.2,20),mk('soil',pr));d.rotation.x=-Math.PI/2;d.position.y=.31;o.add(d)}
  o.rotation.y=p.ry;o.scale.setScalar(p.s);group(p.grp).add(o)}
 // palms: tapered trunk, fronds made of separate leaflets
 const frond=(L,droop,seed)=>{const r=rng(seed),a=[],n=44;const pt=t=>new THREE.Vector3(0,L*(.42*t-droop*t*t),L*t*(1-.16*t));const w=.035;for(let i=0;i<10;i++){const p=pt(i/10),q=pt((i+1)/10),k=w*(1-i/11);a.push([-k,p.y,p.z],[k,p.y,p.z],[k*.9,q.y,q.z],[-k,p.y,p.z],[k*.9,q.y,q.z],[-k*.9,q.y,q.z])}
  for(let i=0;i<n;i++){const t=.14+.86*i/n,p=pt(t),l=.62*Math.sin(Math.PI*(.14+.8*t))*(.85+r()*.3)*L/2.6,h=.026;for(const s of[-1,1]){const lift=.3+r()*.25-t*.25,ex=[s*l*.82,p.y+l*lift-.02,p.z+l*(.5+t*.35)],mid=[s*l*.42,p.y+l*lift*.75+.02,p.z+l*(.2+t*.15)];a.push([0,p.y,p.z-h],mid.map((v,k)=>k===2?v-h:v),mid.map((v,k)=>k===2?v+h:v),[0,p.y,p.z-h],mid.map((v,k)=>k===2?v+h:v),[0,p.y,p.z+h],mid.map((v,k)=>k===2?v-h:v),ex,mid.map((v,k)=>k===2?v+h:v))}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a.flat(),3));g.computeVertexNormals();const N=g.attributes.normal;for(let i=0;i<N.count;i++){nn.fromBufferAttribute(N,i);if(nn.y<0)nn.negate();nn.y+=.35;nn.normalize();N.setXYZ(i,nn.x,nn.y,nn.z)}return g};
 const fr=[frond(2.7,.5,1),frond(2.9,.85,2),frond(2.5,.2,3)],mt=new THREE.Matrix4(),qt=new THREE.Quaternion(),eu=new THREE.Euler(),one=new THREE.Vector3(1,1,1),col=new THREE.Color();
 for(const[x,y,z,h,lean,seed]of R.palms){const pr=probe(),r=rng(seed*31),ang=r()*6.28,curve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(x,y,z),new THREE.Vector3(x,y+h*.5,z),new THREE.Vector3(x+Math.cos(ang)*lean,y+h,z+Math.sin(ang)*lean));
  const tr=new THREE.TubeGeometry(curve,14,.15,10),p=tr.attributes.position,uv=tr.attributes.uv,c=new THREE.Vector3();for(let i=0;i<p.count;i++){const t=Math.floor(i/11)/14;curve.getPoint(t,c);const k=1.25-.45*t+.35*Math.exp(-t*14)+(t>.93?.28:0);p.setXYZ(i,c.x+(p.getX(i)-c.x)*k,p.getY(i),c.z+(p.getZ(i)-c.z)*k);uv.setXY(i,uv.getY(i)*1,t*h/1.1)}tr.computeVertexNormals();
  const g=group(z>30||x<0||x>15.2||z<5||z>25?'site':'L1');const bm=S({map:T.bark,normalMap:T.bark_n,color:0xd8c6ad,roughness:1},'bark');patch(bm,pr);const tm=new THREE.Mesh(tr,bm);tm.castShadow=tm.receiveShadow=true;g.add(tm);curve.getPoint(1,c);
  const lm=S({color:0xffffff,roughness:.6,side:THREE.DoubleSide},'frond');patch(lm,pr);allM.add(lm);const N=30;fr.forEach((f,k)=>{const im=new THREE.InstancedMesh(f,lm,N/3);for(let i=0;i<N/3;i++){const j=i*3+k,up=j/N;eu.set(-(.95-up*1.75),j*2.39996+r()*.3,(r()-.5)*.3,'YXZ');qt.setFromEuler(eu);const s=(.82+r()*.25)*(h>7?1.15:.95);mt.compose(c,qt,one.clone().multiplyScalar(s));im.setMatrixAt(i,mt);im.setColorAt(i,up<.12?col.setRGB(.24,.17,.08):col.setRGB(.055+r()*.035,.1+r()*.05+up*.02,.02+r()*.015))}im.castShadow=im.receiveShadow=true;im.frustumCulled=false;g.add(im)})}
 // bougainvillea over the side walls
 {const leaf=new THREE.BufferGeometry();leaf.setAttribute('position',new THREE.Float32BufferAttribute([0,-.5,0,.32,0,.12,0,.5,0,0,-.5,0,0,.5,0,-.32,0,.12],3));leaf.computeVertexNormals();
  for(const[x,z,y,seed]of R.climbers){const r=rng(seed*91),pr=probe(),m=patch(S({color:0xffffff,roughness:.8,side:THREE.DoubleSide},'leaf'),pr),n=1500,im=new THREE.InstancedMesh(leaf,m,n),sd=x<2?1:-1;for(let i=0;i<n;i++){const a=r()*6.283,k=Math.sqrt(r()),dz=Math.cos(a)*k*1.25,lob=.75+.25*Math.sin(dz*5+seed);let dy=Math.sin(a)*k*.55*lob;if(dy<0)dy*=1.9*(.6+.4*Math.sin(dz*7+seed*2));const dx=(.05+.36*Math.sqrt(Math.max(0,1-k*k))*(.6+.4*r()))*sd;const fl=r()<.46*(.6+.5*Math.sin(dz*4+dy*6+seed));eu.set(r()*6.3,r()*6.3,r()*6.3);qt.setFromEuler(eu);const s=(fl?.075:.1)*(.7+r()*.6);mt.compose(new THREE.Vector3(x+dx,y+.45+dy,z+dz),qt,one.clone().multiplyScalar(s));im.setMatrixAt(i,mt);im.setColorAt(i,fl?col.setRGB(.55+r()*.25,.03+r()*.05,.2+r()*.14):col.setRGB(.07+r()*.07,.15+r()*.11,.035+r()*.03))}im.castShadow=im.receiveShadow=true;group('site').add(im)}}
 // lawn
 {const g=new THREE.PlaneGeometry(.012,.09,1,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=p.getY(i)/.09+.5;p.setXYZ(i,p.getX(i)*(1-t*.8),t*.09,t*t*.03);g.attributes.normal.setXYZ(i,0,1,.15)}const r=rng(5),[x0,z0,x1,z1,y]=R.lawn[0],n=light?16000:42000,m=patch(S({color:0xffffff,roughness:.9,side:THREE.DoubleSide},'grass'),[0,0,1,0,0,0].map((v,i)=>new THREE.Vector3(i===2?.62:.5,.1,.06))),im=new THREE.InstancedMesh(g,m,n);
  for(let i=0;i<n;i++){eu.set((r()-.5)*.6,r()*6.3,(r()-.5)*.6);qt.setFromEuler(eu);mt.compose(new THREE.Vector3(x0+r()*(x1-x0),y-.01,z0+r()*(z1-z0)),qt,new THREE.Vector3(1.4,.6+r()*.8,1));im.setMatrixAt(i,mt);im.setColorAt(i,col.setRGB(.13+r()*.08,.24+r()*.1,.05+r()*.03))}im.receiveShadow=true;im.frustumCulled=false;group('L1').add(im)}

 /* ---------- black walls where the house is cut open ---------- */
 const cutGroup=new THREE.Group();cutGroup.visible=false;scene.add(cutGroup);const CUT=[F1+2.35,F2+2.35,1e4];
 [0,1].forEach(l=>{const a=[];for(const[k,x0,z0,x1,z1]of R.wallRects)if(k===l)a.push(x0,0,z1,x1,0,z1,x1,0,z0,x0,0,z1,x1,0,z0,x0,0,z0);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x161413}));m.position.y=CUT[l]+.002;m.userData.l=l;cutGroup.add(m)});
 function showLevel(l){// 0, 1: cut open at that floor; 2: whole house
  cut.constant=CUT[l];cutGroup.visible=l<2;for(const o of hung)o.visible=l>1;cutGroup.children.forEach(m=>m.visible=m.userData.l===l);renderer.shadowMap.needsUpdate=true;for(const m of allM)m.clipShadows=l<2}

 /* ---------- sky and sun ---------- */
 const skyU={zen:{value:new THREE.Color()},hor:{value:new THREE.Color()},gnd:{value:new THREE.Color()},sunC:{value:new THREE.Color()},sunD:{value:new THREE.Vector3(0,1,0)},st:{value:0}};
 const skyM=new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=vec4(p.xy,p.w*.999999,p.w);}',
  fragmentShader:`varying vec3 d;uniform vec3 zen,hor,gnd,sunC,sunD;uniform float st;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){vec3 v=normalize(d);float y=v.y;vec3 c=mix(hor,zen,pow(clamp(y,0.,1.),.52));float s=max(dot(v,sunD),0.);c+=sunC*(pow(s,6.)*.10+pow(s,60.)*.35+smoothstep(.99985,.99994,s)*30.);
  if(y>0.){vec2 p=v.xz/(y+.18)*1.6;float f=n(p*vec2(.7,1.9))*.5+n(p*vec2(1.6,4.1)+3.)*.3+n(p*vec2(4.,9.)+9.)*.2;float k=smoothstep(.52,.86,f)*smoothstep(.02,.3,y)*.36;c=mix(c,hor*1.12+sunC*.12,k);
   vec3 q=v*330.;vec3 g=floor(q);float r=h(g.xy+g.z*7.3);c+=st*step(.9972,r)*smoothstep(.45,.1,length(fract(q)-.5))*vec3(.9,.95,1.)*(.3+r*r)*smoothstep(0.,.25,y);}
  else c=mix(hor,gnd,smoothstep(-.05,-.7,y));gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`});
 const dome=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),skyM);dome.frustumCulled=false;dome.renderOrder=-10;scene.add(dome);
 const envS=new THREE.Scene(),skyE=skyM.clone();skyE.uniforms=skyU;skyE.toneMapped=false;envS.add(new THREE.Mesh(dome.geometry,skyE));const pm=new THREE.PMREMGenerator(renderer);let envRT=null;
 const sun=new THREE.DirectionalLight(0xffffff,1);sun.castShadow=true;sun.shadow.mapSize.setScalar(light?2048:4096);Object.assign(sun.shadow.camera,{left:-21,right:21,top:21,bottom:-21,near:20,far:140});sun.shadow.bias=-.0002;sun.shadow.normalBias=.03;sun.shadow.radius=2.2;sun.target.position.set(7.6,2,16.5);scene.add(sun,sun.target);
 // elevation, zenith, horizon, sun colour, sun strength
 const K=[[-14,[.012,.02,.055],[.04,.05,.095],[1,.4,.2],0],[-5,[.02,.035,.1],[.2,.12,.13],[1,.42,.2],0],[0,[.08,.14,.32],[.86,.42,.22],[1,.42,.16],.35],[7,[.15,.27,.55],[.98,.72,.48],[1,.62,.34],2],[22,[.11,.29,.74],[.72,.78,.84],[1,.83,.64],3.6],[65,[.1,.28,.78],[.64,.77,.94],[1,.94,.86],4.4]];
 const st={hour:16.5,day:1,lamps:0,exposure:1,target:1};let envDirty=true,lampsOn=null;
 function setTime(h){st.hour=h;const H=(h-12)*.2618,la=.211,de=-.262,al=Math.asin(Math.sin(la)*Math.sin(de)+Math.cos(la)*Math.cos(de)*Math.cos(H)),el=al*57.2958;const D=skyU.sunD.value.set(-Math.cos(de)*Math.sin(H),Math.sin(al),-(Math.sin(de)*Math.cos(la)-Math.cos(de)*Math.sin(la)*Math.cos(H))).normalize();
  let i=0;while(i<K.length-2&&el>K[i+1][0])i++;const a=K[i],b=K[i+1],t=clamp((el-a[0])/(b[0]-a[0]),0,1),L=(c,k)=>c.setRGB(...a[k].map((v,j)=>v+(b[k][j]-v)*t));L(skyU.zen.value,1);L(skyU.hor.value,2);L(skyU.sunC.value,3);const I=a[4]+(b[4]-a[4])*t;
  sun.color.copy(skyU.sunC.value);sun.intensity=I;skyU.sunC.value.multiplyScalar(Math.min(1,I));sun.position.copy(sun.target.position).addScaledVector(D,80);st.day=sm(-6,6,el);skyU.st.value=1-sm(-10,-4,el);
  U.uSky.value.copy(skyU.zen.value).lerp(skyU.hor.value,.42).multiplyScalar(1.12);skyU.gnd.value.setRGB(.46,.36,.25).multiply(U.uSky.value.clone().multiplyScalar(1).add(new THREE.Color().copy(sun.color).multiplyScalar(I*.16*Math.max(0,D.y))));
  U.uSunB.value.copy(sun.color).multiplyScalar(I/1);st.auto=.3+.7*(1-sm(1,9,el));applyLamps();scene.fog=new THREE.Fog(skyU.hor.value.clone().lerp(skyU.zen.value,.12),60,330);envDirty=true;renderer.shadowMap.needsUpdate=true;roomKey=null}
 function applyLamps(){const n=st.lamps=lampsOn===null?st.auto:lampsOn?1:0;const day=st.day;U.uLamp.value.setRGB(1,.8,.58).multiplyScalar(n*(1.15+.35*day));const e=n*(1.5+1.5*day);M.led&&(M.led.emissiveIntensity=e);M.lamp&&(M.lamp.emissiveIntensity=e*1.4);for(const m of lampMats)m.emissiveIntensity=n*(1+day);roomKey=null}
 function setLamps(v){lampsOn=v;applyLamps()}
 function refreshEnv(){envRT?.dispose();envRT=pm.fromScene(envS,0,.1,10);scene.environment=envRT.texture;envDirty=false}

 /* ---------- reflections of the room you are standing in ---------- */
 let roomKey=null,roomRT=null;const cubeRT=new THREE.WebGLCubeRenderTarget(256,{type:THREE.HalfFloatType}),cubeCam=new THREE.CubeCamera(.1,120,cubeRT);scene.add(cubeCam);
 const RC=[C1,C2];function roomAt(p,l){for(const r of ROOMS)if(r.l===l&&p.x>=r.r[0]&&p.x<=r.r[2]&&p.z>=r.r[1]&&p.z<=r.r[3])return r;return null}
 function reflectRoom(p,l){const r=l<2?roomAt(p,l):null,key=r&&!r.out?r.id+st.hour+st.lamps:null;if(key===roomKey)return;roomKey=key;if(!key){U.uRoomOn.value=0;return}
  const y0=[F1,F2][l],a=r.r;U.uRoomOn.value=0;U.uBoxA.value.set(a[0],y0,a[1]);U.uBoxB.value.set(a[2],RC[l],a[3]);U.uBoxP.value.set((a[0]+a[2])/2,y0+1.5,(a[1]+a[3])/2);cubeCam.position.copy(U.uBoxP.value);const tm=renderer.toneMapping;renderer.toneMapping=THREE.NoToneMapping;cubeCam.update(renderer,scene);renderer.toneMapping=tm;
  roomRT?.dispose();roomRT=pm.fromCubemap(cubeRT.texture);U.uRoom.value=roomRT.texture;U.uRoomOn.value=1}

 /* ---------- finishes ---------- */
 const oakMap=mat('frame').map,oakN=mat('frame').normalMap,oakC=mat('frame').color.clone();
 function setFrame(k){const m=mat('frame');if(k==='oak'){m.map=oakMap;m.normalMap=oakN;m.color.copy(oakC);m.normalScale.setScalar(1)}else{m.map=DEF.wall.map;m.normalMap=DEF.wall.normalMap;m.normalScale.setScalar(.35);m.color.set(FRAMES[k].color)}roomKey=null}

 /* ---------- exposure: mean light of each room, from the baked probes ---------- */
 const DARK={cuisine:.95,'cuisine-ouverte':.85,dressing:1.1,'chambre-cour':.7,lavabo:.58};
 const mean={},spots=[...R.meshes.map(m=>m.at),...R.props.map(p=>[p.x,p.y+.3,p.z])];for(const r of ROOMS){const c=[0,0,0];let n=0;spots.forEach((p,i)=>{const l=p[1]<C1+.1?0:p[1]<C2+.1?1:2;if(l!==r.l||p[0]<r.r[0]||p[0]>r.r[2]||p[2]<r.r[1]||p[2]>r.r[3])return;n++;const q=lj.probes[i];for(let k=0;k<18;k++)c[k%3]+=q[k]/6});mean[r.id]=n?c.map(v=>v/n):[.1,.04,.25]}
 const lum=c=>c.r*.3+c.g*.59+c.b*.11,expo=r=>{const m=mean[r.id];return clamp((DARK[r.id]||.5)/(m[0]*lum(U.uSky.value)+m[1]*lum(U.uSunB.value)+m[2]*lum(U.uLamp.value)+.02),.9,9)};
 /* ---------- output ---------- */
 let composer=null,bloom=null;if(!light){composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4}));composer.addPass(new RenderPass(scene,camera));bloom=new UnrealBloomPass(new THREE.Vector2(4,4),.2,.5,1);composer.addPass(bloom);composer.addPass(new OutputPass())}
 let ratio=Math.min(devicePixelRatio,light?1.6:1.75);
 function resize(){const w=host.clientWidth||1,h=host.clientHeight||1;renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);if(composer){composer.setPixelRatio(ratio);composer.setSize(w,h)}camera.aspect=w/h;camera.updateProjectionMatrix()}
 function setRatio(r){ratio=r;resize()}
 function render(dt,inside){if(envDirty)refreshEnv();st.target=inside&&!inside.out?expo(inside):THREE.MathUtils.lerp(2.1,.84,st.day)*(cutGroup.visible?1.55:1);st.exposure+=(st.target-st.exposure)*Math.min(1,dt*2.5);renderer.toneMappingExposure=st.exposure;
  if(composer){bloom.strength=.05+.2*(1-st.day);composer.render()}else renderer.render(scene,camera)}
 showLevel(2);setTime(16.5);refreshEnv();onProgress(.9);
 // build all shaders side by side instead of one after the other
 if(composer)renderer.setRenderTarget(composer.renderTarget1);await new Promise(r=>setTimeout(r));
 // (one clipped triangle first: compile() reuses the clipping count of the last draw)
 {const q=new THREE.Scene(),m=new THREE.Mesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial({clippingPlanes:[cut]}));m.frustumCulled=false;q.add(m);renderer.render(q,camera)}
 const ready=renderer.compileAsync(scene,camera);renderer.setRenderTarget(null);await ready;onProgress(1);
 return{THREE,R,scene,camera,renderer,render,resize,setTime,setLamps,setFrame,showLevel,setRatio,reflectRoom,roomAt,state:st,light,parts,get lampsOn(){return st.lamps>.5}}}
