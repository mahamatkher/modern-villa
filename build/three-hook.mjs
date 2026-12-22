// lets app/model.js resolve "three" from build/node_modules when run in Node
import path from 'path';import {pathToFileURL} from 'url';const base=path.resolve('node_modules/three');
export async function resolve(s,c,n){if(s==='three')return{url:pathToFileURL(base+'/build/three.module.js').href,shortCircuit:true};if(s.startsWith('three/addons/'))return{url:pathToFileURL(base+'/examples/jsm/'+s.slice(13)).href,shortCircuit:true};
 if(s.endsWith('/app/model.js'))return{url:new URL(s,c.parentURL).href,format:'module',shortCircuit:true};return n(s,c)}
