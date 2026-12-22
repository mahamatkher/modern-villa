import {register} from 'module';register('./three-hook.mjs',import.meta.url);
const m=await import('../app/model.js');const t=Date.now();const r=m.build();console.log('ms',Date.now()-t,'quads',r.quads.length,'meshes',r.meshes.length,'tris',r.meshes.reduce((a,x)=>a+(x.geo.index?x.geo.index.count:x.geo.attributes.position.count)/3,0)|0,'lights',r.lights.length,'lm',r.lm,'texels',r.quads.reduce((a,q)=>a+(q.tw?q.tw*q.th:0),0));
const by={};for(const q of r.quads)by[q.mat]=(by[q.mat]||0)+1;console.log(by);
