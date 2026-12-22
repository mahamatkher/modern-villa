// every room must be standable and reachable on foot from the street
import {register} from 'module';register('./three-hook.mjs',import.meta.url);const m=await import('../app/model.js');const{createNav}=await import('../app/nav.js');const R=m.build(),n=createNav(R),F=[m.F1,m.F2,m.F3];const s={x:13.5,z:33.4,y:0};s.y=n.ground(s.x,s.z,.2);let bad=0,t0=Date.now();
for(const r of m.ROOMS){const[x,z]=r.at,y=n.ground(x,z,(r.out&&!r.l?.1:F[r.l])+.1),b=n.blocked(x,z,y),t=Date.now(),p=b?null:n.route(s,{x,z,y});if(!p)bad++;console.log(p?'ok ':'BAD',r.id,'y='+y.toFixed(2),b?'BLOCKED':'',p?p.length+' pts':'',Date.now()-t+'ms')}
console.log(bad?bad+' unreachable':'all reachable',Date.now()-t0+'ms');
