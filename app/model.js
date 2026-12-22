// The house, built from the project drawings. Units: metres.
// x: west to east, z: back of the plot (north) to the street (south), y: up. Street level is y = 0;
// the drawings put level 0.00 on the ground floor, 0.45 above it.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const F1=.45,F2=4.05,F3=7.55,TOP=11.05,C1=3.75,C2=7.25,PW=15.19,PD=30.2;
export function rng(s){return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}

// name keys are translated in i18n.js; r = rectangle on the plan; d = size as written on the plan; at = [x, z, look x, look z]
export const ROOMS=[
 {id:'salon',l:0,r:[1.115,14.85,9.02,20.86],d:[8,6],at:[7.9,20.1,2.2,16.2]},
 {id:'entree',l:0,r:[6.6,20.86,9.02,22.8],d:null,at:[7.9,21.9,6.2,16.5]},
 {id:'lavabo',l:0,r:[3.8,21.04,6.6,22.8],d:[2.6,1.74],at:[6.35,21.55,4.3,22.4]},
 {id:'bain-salon',l:0,r:[1.115,21.04,3.6,22.8],d:[2.5,1.74],at:[3.25,21.6,1.6,22.2]},
 {id:'hall',l:0,r:[1.115,10.2,7.79,14.66],d:[3.64,4.46],at:[7.1,12.9,2,11.9]},
 {id:'entree-familiale',l:0,r:[7.79,13.2,10.14,14.66],d:null,at:[9.6,13.95,5,12.6]},
 {id:'salon-femmes',l:0,r:[7.99,6.18,13.32,13],d:[5.5,7],at:[8.5,12.1,12.6,7.6]},
 {id:'chambre-1',l:0,r:[1.115,6.18,4.6,10],d:[3.5,3.8],at:[4.1,9.5,1.9,6.8]},
 {id:'bain-1',l:0,r:[4.8,6.18,6.39,8.18],d:[1.6,2],at:[5.9,7.85,5.2,6.3]},
 {id:'jardin',l:0,r:[9.8,15.24,13.5,22.25],d:[3.7,7],at:[10,22,12.6,16.2],out:1},
 {id:'cour-avant',l:0,r:[.2,23.75,15,30],d:[14.8,7],at:[11.4,28.7,7,23],out:1},
 {id:'cour-arriere',l:0,r:[7,.2,13.3,5.98],d:[6.4,5.8],at:[12.6,5.2,8.2,1.2],out:1},
 {id:'chambre-cour',l:0,r:[.2,.2,3.7,3.7],d:[3.5,3.5],at:[.85,3.2,3,1.2]},
 {id:'cuisine',l:0,r:[3.9,.2,6.7,2.69],d:[3,2.5],at:[4.6,2.3,6.1,.6]},
 {id:'sejour',l:1,r:[4.19,10.16,11.14,14.65],d:[6.95,4.66],at:[4.9,11.4,10.6,13.4]},
 {id:'suite',l:1,r:[2.81,14.83,8.53,20.85],d:[5.7,5.9],at:[7.9,15.5,3.4,18.4]},
 {id:'dressing',l:1,r:[1.115,14.83,2.81,20.55],d:[1.7,5.9],at:[2.35,19.9,1.7,15.6]},
 {id:'bain-suite',l:1,r:[1.115,20.76,6.44,22.8],d:[5.5,2.24],at:[2.1,21.2,5.6,22]},
 {id:'balcon',l:1,r:[8.72,14.83,10.16,20.84],d:[1.64,6],at:[9.4,20.3,10.6,15.6],out:1},
 {id:'chambre-2',l:1,r:[1.115,6.18,4.62,9.98],d:[3.7,4],at:[2.95,9.12,2.6,6.6]},
 {id:'bain-2',l:1,r:[4.8,6.18,6.44,8.2],d:[1.8,2.2],at:[5.7,7.9,5.3,6.3]},
 {id:'chambre-3',l:1,r:[8.03,6.18,13.32,9.98],d:[5.3,3.8],at:[8.8,9.4,12.4,7]},
 {id:'bain-3',l:1,r:[11.33,10.16,13.32,12.96],d:[2,2.8],at:[12.9,11.7,11.6,10.2]},
 {id:'terrasse',l:1,r:[3.93,2.86,7.83,5.98],d:[3.9,3.1],at:[7.2,5.5,4.6,3.4],out:1},
 {id:'cuisine-ouverte',l:1,r:[3.93,.2,6.73,2.66],d:[2.8,2.5],at:[5.9,2.45,4.9,.4]},
 {id:'chambre-terrasse',l:1,r:[.2,.2,3.73,3.67],d:[3.5,3.5],at:[2.9,3.2,1.2,1.2]},
 {id:'toit-sud',l:2,r:[1.1,14.9,8.6,22.8],d:null,at:[7.6,15.8,3,20.4],out:1},
 {id:'toit-est',l:2,r:[6.7,6.18,13.4,14.8],d:null,at:[7.4,13.6,11.6,7.6],out:1}];

export function build(){
const quads=[],meshes=[],props=[],solids=[],floors=[],lights=[],wallRects=[],doorsPlan=[],glassPlan=[];
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
function Q(a,b,c,d,mat,grp,o={}){quads.push({p:[a,b,c,d],mat,grp,den:o.den??8,nolm:o.nolm,cast:o.cast!==false,skip:o.skip})}
function B(x0,y0,z0,x1,y1,z1,mat,grp='L1',o={}){
 if(x1<x0)[x0,x1]=[x1,x0];if(y1<y0)[y0,y1]=[y1,y0];if(z1<z0)[z0,z1]=[z1,z0];
 if(x1-x0<1e-4||y1-y0<1e-4||z1-z0<1e-4)return;const s=o.no||'';
 if(!s.includes('e'))Q(V(x1,y0,z1),V(x1,y0,z0),V(x1,y1,z0),V(x1,y1,z1),mat,grp,o);
 if(!s.includes('w'))Q(V(x0,y0,z0),V(x0,y0,z1),V(x0,y1,z1),V(x0,y1,z0),mat,grp,o);
 if(!s.includes('s'))Q(V(x0,y0,z1),V(x1,y0,z1),V(x1,y1,z1),V(x0,y1,z1),mat,grp,o);
 if(!s.includes('n'))Q(V(x1,y0,z0),V(x0,y0,z0),V(x0,y1,z0),V(x1,y1,z0),mat,grp,o);
 if(!s.includes('t'))Q(V(x0,y1,z1),V(x1,y1,z1),V(x1,y1,z0),V(x0,y1,z0),mat,grp,o);
 if(!s.includes('b'))Q(V(x0,y0,z0),V(x1,y0,z0),V(x1,y0,z1),V(x0,y0,z1),mat,grp,o);
 if(o.solid)solids.push({x0,x1,y0,y1,z0,z1});if(o.floor)floors.push({x0,x1,z0,z1,y:y1})}
const M=(geo,mat,grp,o={})=>meshes.push({geo,mat,grp,...o});
const P=(name,x,y,z,ry=0,s=1,grp='L1',o={})=>props.push({name,x,y,z,ry,s,grp,...o});
const S=(x0,y0,z0,x1,y1,z1)=>solids.push({x0,x1,y0,y1,z0,z1});

/* ---------- walls with openings ----------
 op: {a,b from..to, s sill, h head (from y0), k: w window, d door, o opening, g glazing that can be walked through, n: panes, side: which way a door swings, hinge: 0|1, lv: plan level} */
function wall(ax,c,a0,a1,y0,y1,t,ops=[],mat='wall',grp='L1',lv=grp==='L2'?1:grp==='roof'?2:0){
 const R=(a,b,ya,yb,m=mat,o={solid:true})=>ax==='x'?B(a,ya,c-t/2,b,yb,c+t/2,m,grp,o):B(c-t/2,ya,a,c+t/2,yb,b,m,grp,o);
 const pl=(a,b)=>wallRects.push(ax==='x'?[lv,a,c-t/2,b,c+t/2]:[lv,c-t/2,a,c+t/2,b]);
 let cur=a0;for(const o of [...ops].sort((p,q)=>p.a-q.a)){R(cur,o.a,y0,y1);if(o.a>cur)pl(cur,o.a);const s=y0+(o.s||0),h=y0+o.h;
  if(o.s>0)R(o.a,o.b,y0,s);if(h<y1)R(o.a,o.b,h,y1);cur=o.b;
  if(o.k==='w'){glazing(ax,c,o.a,o.b,s,h,grp,o);glassPlan.push(ax==='x'?[lv,o.a,c,o.b,c]:[lv,c,o.a,c,o.b])}
  if(o.k==='d'){door(ax,c,o,s,h,t,grp);doorsPlan.push([lv,ax,c,o.a,o.b,o.side??1,o.hinge??0])}}
 R(cur,a1,y0,y1);if(a1>cur)pl(cur,a1)}
function glazing(ax,c,a,b,s,h,grp,o={}){const f=.055,d=.07,R=(p,q,ya,yb,m='alu',oo={den:4})=>ax==='x'?B(p,ya,c-d/2,q,yb,c+d/2,m,grp,oo):B(c-d/2,ya,p,c+d/2,yb,q,m,grp,oo);
 R(a,a+f,s,h);R(b-f,b,s,h);R(a+f,b-f,h-f,h);R(a+f,b-f,s,s+f);const n=o.n??Math.max(1,Math.round((b-a)/1.05));
 for(let i=1;i<n;i++){const m=a+(b-a)*i/n;R(m-f/2,m+f/2,s+f,h-f)}
 if(o.tr!==0&&h-s>2){const y=h-.42;R(a+f,b-f,y-f/2,y+f/2)}
 const g=.006;if(ax==='x')B(a+f,s+f,c-g,b-f,h-f,c+g,'glass',grp,{cast:false,nolm:1});else B(c-g,s+f,a+f,c+g,h-f,b-f,'glass',grp,{cast:false,nolm:1});
 if(ax==='x')S(a,s,c-.04,b,h,c+.04);else S(c-.04,s,a,c+.04,h,b)}
function door(ax,c,o,s,h,t,grp){const f=.05,e=t/2+.012,mat=o.mat||'walnut',R=(p,q,ya,yb)=>ax==='x'?B(p,ya,c-e,q,yb,c+e,mat,grp,{den:5}):B(c-e,ya,p,c+e,yb,q,mat,grp,{den:5});
 R(o.a,o.a+f,s,h);R(o.b-f,o.b,s,h);R(o.a+f,o.b-f,h-f,h);
 const leaf=(hx,w,dir)=>{const sd=o.side??1,th=.045,x0=dir>0?hx:hx-th,u0=c+sd*t/2,u1=u0+sd*w;if(ax==='x')B(x0,s+.01,u0,x0+th,h-f,u1,mat,grp,{den:6});else B(u0,s+.01,x0,u1,h-f,x0+th,mat,grp,{den:6});
  const k=u0+sd*(w-.07),ky=s+1;for(const q of[-.045,th+.02]){if(ax==='x')B(x0+q,ky,k-.055,x0+q+.02,ky+.025,k+.055,'brass',grp,{den:2});else B(k-.055,ky,x0+q,k+.055,ky+.025,x0+q+.02,'brass',grp,{den:2})}};
 const w=o.b-o.a-2*f;if(o.leaf===2){leaf(o.a+f,w*.32,1);leaf(o.b-f,w*.68,-1)}else if(o.hinge)leaf(o.b-f,w,-1);else leaf(o.a+f,w,1)}

/* ---------- ground, street, plot walls ---------- */
const site='site',far={nolm:1,floor:true};
B(-160,-.4,-120,170,-.03,-.3,'sand',site,far);B(-160,-.4,-.3,-.02,-.03,30.2,'sand',site,far);B(PW+.02,-.4,-.3,170,-.03,30.2,'sand',site,far);
B(-160,-.4,30.2,170,-.005,32.2,'paving',site,{floor:true,den:.6});B(-160,-.4,32.2,170,.02,32.42,'curb',site,{floor:true,den:.6});
B(-160,-.4,32.42,170,-.12,40,'asphalt',site,{floor:true,den:.6});B(-160,-.4,40,170,-.03,160,'sand',site,far);
B(0,-.4,0,PW,0,PD,'paving',site,{floor:true,den:6});
const pw=(ax,c,a,b,ops)=>wall(ax,c,a,b,0,2.75,.2,ops,'wall',site,0);
pw('z',.1,0,PD);pw('z',PW-.1,0,PD);pw('x',.1,.2,PW-.2);
pw('x',30.1,.2,8.25);
// street wall: gate portal
for(const[a,b]of[[8.25,9.2],[12.15,13],[14,PW]]){B(a,0,29.85,b,3.35,30.35,'wall',site,{solid:true});wallRects.push([0,a,29.85,b,30.35])}
B(8.25,3.35,29.3,PW,3.7,30.9,'wall',site);B(8.3,3.335,30.86,PW,3.35,30.885,'led',site,{cast:false,nolm:1});
for(let i=0;i<2;i++){const a=9.2+i*1.475;B(a+.02,.05,30.02,a+1.455,3.3,30.1,'walnut',site,{solid:true});for(let k=1;k<9;k++)B(a+.02+k*.16,.05,30.1,a+.03+k*.16,3.3,30.106,'dark',site,{den:1})}
for(const x of[10.5,10.78])B(x,1,30.1,x+.035,2.1,30.16,'brass',site,{den:3});
B(13.02,.02,28.9,13.07,2.55,29.88,'walnut',site);B(13,2.6,29.95,14,3.35,30.25,'wall',site);
B(.2,2.7,.2,.215,2.73,29.9,'led',site,{cast:false,nolm:1});B(PW-.215,2.7,.2,PW-.2,2.73,29.9,'led',site,{cast:false,nolm:1});
// planted bed along the street wall, stepping slabs
B(.2,0,27.6,6.6,.45,27.75,'wall',site,{solid:true});B(6.45,0,27.75,6.6,.45,30,'wall',site,{solid:true});B(.2,0,27.75,6.45,.4,30,'soil',site,{floor:true});S(.2,0,27.6,6.6,1.2,30);
for(let i=0;i<9;i++)B(7.05,0,24.35+i*.6,8.65,.03,24.8+i*.6,'stone',site,{den:4});

/* ---------- ground floor ---------- */
const E1=(ax,c,a,b,ops,m)=>wall(ax,c,a,b,F1,F2,.2,ops,m||'wall','L1');
const I1=(ax,c,a,b,ops,t=.2)=>wall(ax,c,a,b,F1,C1,t,ops,'paint','L1');
// plinth
B(.915,0,5.98,9.22,F1-.02,23,'stone','L1');B(9.22,0,5.98,13.52,F1-.02,14.85,'stone','L1');
const fl=(x0,z0,x1,z1,y,m,g)=>B(x0,y-.02,z0,x1,y,z1,m,g,{floor:true,den:8,no:'b'});
fl(1,6.05,9.15,22.95,F1,'marblefloor','L1');fl(9.15,6.05,13.45,14.8,F1,'marblefloor','L1');
E1('z',1.015,5.98,10.05,[{a:7.25,b:9.22,s:.49,h:3.18,k:'w'}]);
E1('z',1.015,14.8,23,[{a:15.9,b:17.66,s:.3,h:3.1,k:'w'},{a:18.6,b:20.35,s:.3,h:3.1,k:'w'}]);
E1('x',6.08,1.115,6.59,[{a:5.25,b:5.95,s:1.9,h:2.6,k:'w',n:1}]);E1('x',6.08,7.79,13.32);
E1('z',13.42,5.98,13.2,[{a:6.86,b:8.85,s:.3,h:3.1,k:'w'},{a:10.3,b:12.3,s:.3,h:3.1,k:'w'}]);
E1('x',13.1,10.14,13.32,[{a:11.35,b:13.05,s:.3,h:3.1,k:'w'}]);
E1('z',9.12,14.85,23,[{a:15.87,b:20.33,s:.3,h:3.1,k:'w',n:3}]);
E1('x',22.9,1.115,9.02,[{a:7.01,b:8.71,s:0,h:3.4,k:'d',side:-1,leaf:2}]);
E1('z',10.24,13.2,14.66,[{a:13.3,b:14.6,s:0,h:2.6,k:'d',side:-1,hinge:1}]);
wall('x',14.755,9.22,11.33,F1,F2,.19,[],'wall','L1');
wall('x',7.2,6.59,7.79,F1,C1,.2,[{a:6.7,b:7.65,s:0,h:2.4,k:'d',side:-1}],'wall','L1');
I1('z',4.7,6.18,10);I1('x',8.28,4.8,6.39,[{a:5.41,b:6.2,s:0,h:2.2,k:'d',side:-1,hinge:1}]);
I1('z',6.49,5.98,8.65);I1('x',10.1,1.115,7.6,[{a:3.35,b:4.34,s:0,h:2.2,k:'d',side:-1,hinge:1}]);
I1('z',7.89,5.98,8.31);I1('z',7.89,11.74,13.2);I1('x',13.1,7.79,8.1);
I1('x',14.755,1.115,9.22,[{a:7.86,b:8.86,s:0,h:2.4,k:'d',side:1,hinge:1}],.19);
I1('x',20.95,1.115,6.6,[],.18);I1('z',3.7,21.04,22.8,[{a:21.17,b:21.97,s:0,h:2.2,k:'d',side:-1}]);I1('z',6.5,22.15,22.8);
// outside steps
B(6.4,0,23,9.22,.45,23.95,'stone','L1',{floor:true});B(6.4,0,23.95,9.22,.3,24.27,'stone','L1',{floor:true});B(6.4,0,24.27,9.22,.15,24.59,'stone','L1',{floor:true});
B(1.85,0,23,6.4,.42,23.73,'stone','L1',{floor:true});
B(10.14,0,13.2,11.3,.45,14.66,'stone','L1',{floor:true});B(11.3,0,13.2,11.6,.3,14.66,'stone','L1',{floor:true});B(11.6,0,13.2,11.9,.15,14.66,'stone','L1',{floor:true});
B(6.59,0,5.98,7.79,.45,7.3,'stone','L1',{floor:true});B(6.5,0,5.68,7.88,.3,5.98,'stone','L1',{floor:true});B(6.5,0,5.38,7.88,.15,5.68,'stone','L1',{floor:true});
// garden
B(9.8,0,15.24,13.5,.07,22.25,'soil','L1',{floor:true});B(9.72,0,15.16,9.8,.12,22.33,'stone','L1');B(13.5,0,15.16,13.58,.12,22.33,'stone','L1');B(9.8,0,15.16,13.5,.12,15.24,'stone','L1');B(9.8,0,22.25,13.5,.12,22.33,'stone','L1');

/* ---------- stairs: 22 risers, as drawn (7 + corner + 9 + landing + 3) ---------- */
function stairs(ya,yb,grp){const r=(yb-ya)/22,X0=1.115,X1=2.13,Z0=10.2,Z1=11.1,Z2=13.65,Z3=14.66,th=.16,m='walnutH';
 const tread=(x0,z0,x1,z1,i)=>{const y=ya+r*i;B(x0,y-.04,z0,x1,y,z1,m,grp,{floor:true,den:10});B(x0+.015,y-th-r*.4,z0+.015,x1-.015,y-.04,z1-.015,'paint',grp,{den:6})};
 for(let i=1;i<=7;i++)tread(4.16-.2886*i,Z2,4.16-.2886*(i-1)+.02,Z3,i);
 for(const[i,t]of[[8,0],[9,1]]){const y=ya+r*i,yl=y-.2,a=V(X1,0,Z2),b=V(X0,0,Z3),c=t?V(X0,0,Z2):V(X1,0,Z3);const at=(v,h)=>V(v.x,h,v.z);
  const tri=t?[c,b,a]:[a,b,c];// counter-clockwise from above
  Q(at(tri[0],y),at(tri[1],y),at(tri[2],y),at(tri[2],y),m,grp,{den:10});Q(at(tri[2],yl),at(tri[1],yl),at(tri[0],yl),at(tri[0],yl),'paint',grp);
  if(!t)Q(at(tri[1],yl),at(tri[0],yl),at(tri[0],y),at(tri[1],y),m,grp);else Q(at(a,yl),at(b,yl),at(b,y),at(a,y),m,grp,{den:6});if(t)Q(at(a,yl),at(b,yl),at(b,y),at(a,y),m,grp,{den:6});
  floors.push({x0:X0,x1:X1,z0:Z2,z1:Z3,y,tri:t?k=>k>0:k=>k<=0})}
 for(let i=1;i<=9;i++)tread(X0,Z2-.2833*i,X1,Z2-.2833*(i-1)+.02,9+i);
 tread(X0,Z0,X1,Z1+.02,19);for(let i=1;i<=3;i++)tread(X1+.277*(i-1)-.02,Z0,X1+.277*i,Z1,19+i);
 // balustrade: thin steel bars and a timber rail on the inner edge
 const bar=(x,z,y,h=.92)=>B(x-.007,y,z-.007,x+.007,y+h,z+.007,'dark',grp,{den:1});
 const rail=(a,b)=>{const w=.022,h=.045,ax=Math.abs(b.x-a.x)>Math.abs(b.z-a.z),o=ax?V(0,0,w):V(w,0,0),u=V(0,h,0);const f=(p,s,t)=>p.clone().addScaledVector(o,s).addScaledVector(u,t);
  const g=[[f(a,-1,0),f(b,-1,0),f(b,-1,1),f(a,-1,1)],[f(b,1,0),f(a,1,0),f(a,1,1),f(b,1,1)],[f(a,-1,1),f(b,-1,1),f(b,1,1),f(a,1,1)],[f(a,1,0),f(b,1,0),f(b,-1,0),f(a,-1,0)]];for(const q of g)Q(...q,'walnutH',grp,{den:4,two:1})};
 for(let i=1;i<=7;i++){const y=ya+r*i;for(const k of[.07,.21])bar(4.16-.2886*(i-1)-k,Z2+.03,y);S(4.16-.2886*i,y,Z2-.02,4.16-.2886*(i-1),y+1,Z2+.05)}
 for(let i=1;i<=9;i++){const y=ya+r*(9+i);for(const k of[.07,.21])bar(X1-.03,Z2-.2833*(i-1)-k,y);S(X1-.05,y,Z2-.2833*i,X1+.02,y+1,Z2-.2833*(i-1))}
 for(let i=1;i<=3;i++){const y=ya+r*(19+i);for(const k of[.07,.2])bar(X1+.277*(i-1)+k,Z1-.03,y);S(X1+.277*(i-1),y,Z1-.05,X1+.277*i,y+1,Z1+.02)}
 rail(V(4.16,ya+r*.6+.92,Z2+.03),V(X1,ya+r*7.6+.92,Z2+.03));rail(V(X1-.03,ya+r*9.6+.92,Z2),V(X1-.03,ya+r*18.6+.92,Z1));rail(V(X1,ya+r*19.6+.92,Z1-.03),V(2.96,yb+.92,Z1-.03));
 // guard round the well on the upper floor
 for(let x=3.06;x<4.2;x+=.12)bar(x,Z1-.03,yb);for(let z=Z1;z<Z2+.02;z+=.12)bar(4.22,z,yb);rail(V(2.96,yb+.92,Z1-.03),V(4.24,yb+.92,Z1-.03));rail(V(4.22,yb+.92,Z1-.05),V(4.22,yb+.92,Z2+.03));
 S(2.96,yb,Z1-.05,4.24,yb+1,Z1+.02);S(4.19,yb,Z1-.05,4.25,yb+1,Z2+.05);
 if(yb>F2+1){// last floor: close the first flight's well too
  for(let z=Z2;z<Z3;z+=.12)bar(4.22,z,yb);rail(V(4.22,yb+.92,Z2),V(4.22,yb+.92,Z3));S(4.19,yb,Z2,4.25,yb+1,Z3)}}
stairs(F1,F2,'L1');stairs(F2,F3,'L2');

/* ---------- slabs ---------- */
function slab(x0,z0,x1,z1,yb,yt,top,grp,under='ceil',walk=true){Q(V(x0,yb,z0),V(x1,yb,z0),V(x1,yb,z1),V(x0,yb,z1),under,grp);
 Q(V(x0,yt,z1),V(x1,yt,z1),V(x1,yt,z0),V(x0,yt,z0),top,grp);const e='paint';
 Q(V(x0,yb,z1),V(x1,yb,z1),V(x1,yt,z1),V(x0,yt,z1),e,grp,{den:4});Q(V(x1,yb,z0),V(x0,yb,z0),V(x0,yt,z0),V(x1,yt,z0),e,grp,{den:4});
 Q(V(x1,yb,z1),V(x1,yb,z0),V(x1,yt,z0),V(x1,yt,z1),e,grp,{den:4});Q(V(x0,yb,z0),V(x0,yb,z1),V(x0,yt,z1),V(x0,yt,z0),e,grp,{den:4});
 if(walk)floors.push({x0,x1,z0,z1,y:yt})}
const wood='oakfloor';
{const s=(a,b,c,d,m='marblefloor')=>slab(a,b,c,d,C1,F2,m,'L2');
 s(1.115,6.08,4.7,10.07,wood);s(4.7,6.08,7.93,10.16);s(7.93,6.08,13.4,10.07,wood);s(2.96,10.16,4.19,11.1);s(4.19,10.16,11.23,14.74);s(7.93,10.07,11.23,10.16);s(11.23,10.07,13.4,13.1);
 s(1.115,14.74,8.62,20.65,wood);s(6.54,20.65,8.62,20.94,wood);s(1.115,20.65,6.54,22.8)}
B(8.62,C1,20.94,9.02,F2,22.8,'paint','L2');
/* ---------- first floor ---------- */
const E2=(ax,c,a,b,ops,y1=F3+1)=>wall(ax,c,a,b,F2,y1,.2,ops,'wall','L2');
const I2=(ax,c,a,b,ops,t=.18)=>wall(ax,c,a,b,F2,C2,t,ops,'paint','L2');
E2('z',1.015,5.98,10.05,[{a:7.25,b:9.22,s:.49,h:2.96,k:'w'}]);E2('z',1.015,14.8,23);
E2('x',6.08,1.115,6.64,[{a:5.3,b:6,s:1.8,h:2.5,k:'w',n:1}]);E2('x',6.08,6.64,7.83,[{a:6.66,b:7.81,s:0,h:2.6,k:'o'}]);
E2('x',6.08,7.83,13.32,[{a:9.8,b:12.29,s:.3,h:3.1,k:'w',n:2}]);
E2('z',13.42,5.98,13.16,[{a:6.86,b:8.85,s:.3,h:3.1,k:'w'},{a:11.66,b:12.3,s:.7,h:2.7,k:'w',n:1}]);
E2('x',13.06,11.33,13.32);
E2('z',11.23,12.96,14.85,[{a:13.3,b:14.55,s:.5,h:3,k:'w',n:1}]);I2('z',11.23,10.16,12.96);
E2('x',14.755,8.72,11.13,[{a:9.35,b:10.25,s:0,h:3,k:'o'}]);
B(9.3,F2,14.72,9.35,F2+3.05,14.79,'alu','L2');B(10.25,F2,14.72,10.3,F2+3.05,14.79,'alu','L2');B(9.35,F2+3,14.72,10.25,F2+3.05,14.79,'alu','L2');
E2('z',8.62,14.85,20.84,[{a:15.87,b:20.33,s:0,h:3,k:'w',n:4,open:1}]);
{const i=solids.findIndex(s=>s.y0===F2&&Math.abs(s.x0-8.58)<.001&&s.z0===15.87);solids.splice(i,1);S(8.58,F2,15.87,8.66,F2+3,19.2);// last pane slides open
 const g=quads.filter(q=>q.mat==='glass'&&q.grp==='L2'&&q.p.every(p=>Math.abs(p.x-8.62)<.01));for(const q of g)for(const p of q.p)if(p.z>19.2)p.z=19.2}
E2('x',20.94,6.54,9.04);E2('z',9.12,20.84,23);
B(9.22,F2-.65,20.84,10.36,F2+.21,21.03,'wall','L2',{solid:true});
E2('x',22.9,1.115,9.02,[{a:7.01,b:8.71,s:-.4+.0,h:2.9,k:'w',n:2,tr:0}]);
I2('z',4.71,6.18,9.98,[{a:8.79,b:9.79,s:0,h:2.2,k:'d',side:-1,hinge:1}]);I2('x',8.3,4.8,6.44,[{a:5.17,b:6.17,s:0,h:2.2,k:'d',side:-1,hinge:1}]);
I2('z',6.54,6.18,8.63);I2('x',10.07,1.115,6.54);I2('z',7.93,6.18,11.11);
I2('x',10.07,8.03,13.32,[{a:8.27,b:9.27,s:0,h:2.2,k:'d',side:-1},{a:11.52,b:12.52,s:0,h:2.2,k:'d',side:1}]);
I2('x',14.74,1.115,8.62,[{a:7.05,b:8.33,s:0,h:2.4,k:'d',side:1,leaf:2}]);
I2('x',20.65,1.115,6.54,[{a:1.58,b:2.59,s:0,h:2.2,k:'d',side:1}]);I2('z',6.54,20.74,22.8);
wallRects.push([1,10.16,14.83,10.36,21.03],[1,9.22,20.84,10.36,21.03]);
// balcony: slab, planter parapet and the five fins of the east elevation
slab(8.72,14.85,10.36,21.03,C1,F2,'stone','L2');slab(9.3,14.74,10.3,14.85,C1,F2,'stone','L2');slab(8.62,15.87,8.72,20.33,C1,F2,'stone','L2');B(10.16,F2-.65,14.85,10.36,F2+.21,21.03,'wall','L2',{solid:true});B(10.18,F2+.21,14.9,10.34,F2+.35,20.98,'alu','L2');
S(10.16,F2,14.85,10.36,F2+1.2,21.03);S(9.22,F2,20.84,10.36,F2+1.2,21.03);
for(let i=0;i<5;i++)B(10.16,F2+.35,16.8+i*.54,10.36,F3+.2,17.05+i*.54,'wall','L2',{solid:true});
B(10.3,F2+.92,14.95,10.335,F2+.95,16.8,'dark','L2');B(10.3,F2+.92,19.2,10.335,F2+.95,21,'dark','L2');
B(9.22,F3-.55,14.86,10.68,F3-.02,15.1,'wall','L2');B(10.68,0,14.66,11.34,F3+.3,14.95,'wall','L2',{solid:true});

/* ---------- roof ---------- */
{const s=(a,b,c,d,o='ceil')=>slab(a,b,c,d,C2,F3,'terrace','roof',o);
 s(1.115,6.18,13.32,10.16);s(2.96,10.16,4.19,11.1);s(4.19,10.16,11.13,14.66);s(11.13,10.16,13.32,12.96);s(1.115,14.66,8.52,20.84);s(1.115,20.84,9.02,22.8)}
const cop=(x0,z0,x1,z1)=>B(x0-.03,F3+1,z0-.03,x1+.03,F3+1.04,z1+.03,'stone','roof',{den:4});
cop(.915,5.98,1.115,10);cop(.915,14.85,1.115,23);cop(1.115,5.98,13.52,6.18);cop(13.32,6.18,13.52,13.16);cop(11.33,12.96,13.32,13.16);cop(11.13,12.96,11.33,14.85);cop(8.52,14.66,11.13,14.85);cop(8.52,14.85,8.72,20.84);cop(8.72,20.84,9.22,21);cop(9.02,21,9.22,23);cop(1.115,22.8,9.02,23);
for(const r of[[.915,5.98,1.115,10],[.915,14.85,1.115,23],[1.115,5.98,13.52,6.18],[13.32,6.18,13.52,13.16],[11.33,12.96,13.32,13.16],[11.13,12.96,11.33,14.85],[8.52,14.66,11.13,14.85],[8.52,14.85,8.72,20.84],[8.52,20.84,9.22,21],[9.02,21,9.22,23],[1.115,22.8,9.02,23]])wallRects.push([2,...r]);
// opening in the north parapet does not exist on the drawings: the wall over the corridor closes it
// stairhead
const SH=(ax,c,a,b,ops)=>wall(ax,c,a,b,F3,TOP,.2,ops,'wall','roof');
SH('x',10.1,1.115,6.6);SH('x',14.755,1.115,6.6);SH('z',6.5,10.2,14.66,[{a:10.4,b:11.4,s:0,h:2.4,k:'d',side:1}]);
slab(1.115,10,6.6,14.85,TOP-.02,TOP,'terrace','roof','ceil',false);
B(.9,TOP,8.68,7.98,TOP+.63,15.44,'wall','roof');B(.9,F3,14.86,1.25,TOP,15.44,'wall','roof');
B(1,TOP-.012,15.38,7.9,TOP,15.4,'led','roof',{cast:false,nolm:1});
/* ---------- west stair tower: timber panel between two glazed strips ---------- */
const tw='tower';
for(const[a,b,m]of[[10,10.33,'wall'],[11.13,13.73,'wall'],[14.53,14.85,'wall']])B(.915,0,a,1.115,TOP,b,m,tw,{solid:true});
for(const[a,b]of[[10.33,11.13],[13.73,14.53]]){B(.915,0,a,1.115,.94,b,'wall',tw,{solid:true});B(.915,10.4,a,1.115,TOP,b,'wall',tw);const n=4;for(let i=0;i<n;i++)glazing('z',1.015,a,b,.94+i*(9.46/n),.94+(i+1)*(9.46/n),tw,{n:1,tr:0});
 for(const l of[0,1,2])glassPlan.push([l,1.015,a,1.015,b])}
for(const l of[0,1,2])wallRects.push([l,.915,10,1.115,10.33],[l,.915,11.13,1.115,13.73],[l,.915,14.53,1.115,14.85]);
B(.83,.25,11.18,.915,TOP,13.68,'frame',tw);

/* ---------- facade ---------- */
const fc='facade';
B(1.85,.05,23,1.96,F3+1,23.07,'tile',fc);B(1.96,.05,23,2.61,.72,23.07,'tile',fc);B(2.61,.05,23,7,F3+.05,23.07,'tile',fc);B(8.72,.05,23,9.24,F3+.05,23.07,'tile',fc);B(7,F1+3.4,23,8.72,F1+3.6,23.07,'tile',fc);B(7,F1+6.95,23,8.72,F3+.05,23.07,'tile',fc);
B(1.96,F3+.72,23,9.24,F3+1,23.07,'tile',fc);B(9.24,F1,20.9,9.29,F3+1,23.07,'tile',fc);
// L-shaped glazing
B(1.98,.74,23.0,2.59,8.65,23.03,'glassdark',fc,{nolm:1});B(2.59,F3+.07,23.0,9.22,F3+.7,23.03,'glassdark',fc,{nolm:1});
{const m=(x0,y0,x1,y1)=>B(x0,y0,23,x1,y1,23.09,'alu',fc,{den:3});m(1.94,.7,1.99,8.67);m(2.58,.7,2.63,F3+.07);m(1.94,.7,2.63,.75);m(1.94,8.22,9.24,8.27);m(2.58,F3+.04,9.24,F3+.09);for(const y of[2.72,3.95,5.4,7.1])m(1.98,y,2.6,y+.05);for(const x of[2.6,4.04,5.48,6.92,8.36])m(x,F3+.05,x+.05,8.25)}
// splayed portal frame: 0.35 edge, 0.60 reveal
const zf=23.75,zb=23,xl=.9,xr=13.57,yt=9.85,e=.35,s=.95,fr='frame';
Q(V(xl,0,zf),V(xl+e,0,zf),V(xl+e,yt-e,zf),V(xl,yt,zf),fr,fc);Q(V(xr-e,0,zf),V(xr,0,zf),V(xr,yt,zf),V(xr-e,yt-e,zf),fr,fc);Q(V(xl,yt,zf),V(xl+e,yt-e,zf),V(xr-e,yt-e,zf),V(xr,yt,zf),fr,fc);
Q(V(xl+e,0,zf),V(xl+s,0,zb),V(xl+s,yt-s,zb),V(xl+e,yt-e,zf),fr,fc);Q(V(xr-s,0,zb),V(xr-e,0,zf),V(xr-e,yt-e,zf),V(xr-s,yt-s,zb),fr,fc);Q(V(xl+s,yt-s,zb),V(xr-s,yt-s,zb),V(xr-e,yt-e,zf),V(xl+e,yt-e,zf),fr,fc);
Q(V(xl,0,zb),V(xl,0,zf),V(xl,yt,zf),V(xl,yt,zb),fr,fc);Q(V(xr,0,zf),V(xr,0,zb-.35),V(xr,yt,zb-.35),V(xr,yt,zf),fr,fc);Q(V(xl,yt,zf),V(xr,yt,zf),V(xr,yt,zb),V(xl,yt,zb),fr,fc);
Q(V(xl+s,yt-s,zb),V(xl,yt-s,zb),V(xl,yt,zb),V(xl+s,yt,zb),fr,fc);Q(V(xr-.35,yt-s,zb),V(xl+s,yt-s,zb),V(xl+s,yt,zb),V(xr-.35,yt,zb),fr,fc);Q(V(xl+s,0,zb),V(xl,0,zb),V(xl,yt-s,zb),V(xl+s,yt-s,zb),fr,fc);
Q(V(xr,0,zb-.35),V(xr-.35,0,zb-.35),V(xr-.35,yt-s,zb-.35),V(xr,yt-s,zb-.35),fr,fc);Q(V(xr-.35,0,zb),V(xr-s,0,zb),V(xr-s,yt-s,zb),V(xr-.35,yt-s,zb),fr,fc);Q(V(xr-.35,0,zb-.35),V(xr-.35,0,zb),V(xr-.35,yt-s,zb),V(xr-.35,yt-s,zb-.35),fr,fc);
S(xl,0,zb,xl+s,9,zf);S(xr-s,0,zb-.35,xr,9,zf);
// return along the garden, second leg, hexagon screen
B(xr-.35,yt-s,13,xr,yt,zb-.35,fr,fc,{no:'s'});B(xr-.35,0,13.18,xr,yt-s,13.88,fr,fc,{solid:true});
M(hexScreen(9.1,3.14,23,6),'screen',fc,{m:new THREE.Matrix4().makeRotationY(Math.PI/2).setPosition(xr-.2,yt-s-1.57,18.44),at:[xr-.2,7,18.4]});
M(hexScreen(1.7,3.3,7,12),'screen',fc,{m:new THREE.Matrix4().makeTranslation(7.86,F1+3.62+1.66,23.1),at:[7.86,5.6,23.3]});
quads.push({p:[V(xr-.2,yt-s-3.14,22.99),V(xr-.2,yt-s-3.14,13.89),V(xr-.2,yt-s,13.89),V(xr-.2,yt-s,22.99)],mat:'_hexproxy',grp:fc,den:0,proxy:.45});
// pergola beams over the garden
for(let i=0;i<8;i++)B(9.22,F3+.55,18.2+i*.46,xr-.35,F3+.75,18.38+i*.46,'walnutH',fc);
// LED lines on the inner edge of the portal
{const o={cast:false,nolm:1};B(xl+s,.5,zb+.075,xl+s+.02,yt-s,zb+.09,'led',fc,o);B(xl+s,yt-s-.02,zb+.075,9.24,yt-s,zb+.09,'led',fc,o);B(xr-s-.02,.2,zb+.02,xr-s,yt-s,zb+.04,'led',fc,o);B(9.24,yt-s-.02,zb+.02,xr-s,yt-s,zb+.04,'led',fc,o)}
// wall lamps
for(const[x,y]of[[3.7,2.9],[5.4,2.9],[3.7,6],[5.4,6]]){B(x-.045,y-.13,23.07,x+.045,y+.13,23.17,'dark',fc,{den:3});lights.push({p:[x,y+.16,23.2],n:[0,1,-.12],i:3.2,c:.75},{p:[x,y-.16,23.2],n:[0,-1,-.12],i:3.2,c:.75})}
for(const x of[8.7,12.6])lights.push({p:[x,3.3,30.6],n:[0,-1,0],i:5,c:.3});
// east wing: cornice, L-shaped surround, floor bands
B(7.7,F3+.66,5.55,13.68,F3+1.22,5.98,'wall',fc);B(13.52,F3+.66,5.55,13.68,F3+1.22,13,'wall',fc);
B(13.52,F3+.1,5.86,13.6,F3+.66,13,'wall',fc);B(13.52,0,5.86,13.6,F3+.1,6.7,'wall',fc);B(12.6,0,5.86,13.52,F3+.66,5.98,'wall',fc);B(8,F3+.1,5.86,12.6,F3+.66,5.98,'wall',fc);
for(const[x0,z0,x1,z1]of[[.9,5.98,.915,10],[.9,14.85,.915,23],[13.52,6.7,13.535,13.15],[7.83,5.965,12.6,5.98]])B(x0,F2-.65+.0,z0,x1,F2-.45,z1,'alu',fc,{den:2});
B(13.53,F3+.64,5.7,13.66,F3+.655,12.95,'led',fc,{cast:false,nolm:1});

/* ---------- rear annex: room and kitchen on both floors ---------- */
fl(.2,.2,6.8,3.8,F1,'marblefloor','L1');B(.02,0,0,6.9,F1-.02,2.9,'stone','L1');B(.02,0,2.9,3.9,F1-.02,3.9,'stone','L1');
E1('x',3.8,.2,3.7,[{a:.37,b:1.33,s:0,h:2.2,k:'d',side:-1}]);E1('x',2.8,3.9,6.7,[{a:4.18,b:5.18,s:0,h:2.2,k:'d',side:-1}]);E1('z',3.8,.2,3.9);E1('z',6.8,.2,2.9,[{a:.9,b:2,s:1.1,h:2.3,k:'w',n:1}]);
E1('z',.1,0,3.9,[{a:1.3,b:2.5,s:1.1,h:2.4,k:'w',n:1}]);E1('x',.1,0,6.9);
B(.3,0,3.9,1.45,.3,4.2,'stone','L1',{floor:true});B(.3,0,4.2,1.45,.15,4.5,'stone','L1',{floor:true});B(4.1,0,2.9,5.3,.3,3.2,'stone','L1',{floor:true});B(4.1,0,3.2,5.3,.15,3.5,'stone','L1',{floor:true});
slab(.2,.2,3.8,3.8,C1,F2,wood,'L2');slab(3.8,.2,6.8,2.8,C1,F2,'marblefloor','L2');
slab(.915,3.9,3.9,5.98,C1,F2,'stone','L2');slab(3.9,2.8,7.83,5.98,C1,F2,'stone','L2');slab(6.64,5.98,7.83,6.08,C1,F2,'stone','L2');slab(6.8,0,6.9,2.8,C1,F2,'paint','L2');
E2('x',3.78,.2,3.73,[{a:2.4,b:3.39,s:0,h:2.2,k:'d',side:-1,hinge:1}]);E2('x',2.76,3.93,6.73,[{a:4.5,b:6.4,s:0,h:2.7,k:'o'}]);E2('z',3.83,.2,3.88);E2('z',6.83,0,2.86);
E2('z',.1,0,3.88,[{a:1.3,b:2.5,s:1,h:2.4,k:'w',n:1}]);E2('x',.1,.2,6.73);
slab(.2,.2,3.73,3.68,C2,F3,'terrace','roof','ceil',false);slab(3.93,.2,6.73,2.66,C2,F3,'terrace','roof','ceil',false);
// terrace edge and its timber portal
B(.915,F2-.3,3.9,1.015,F2+1,5.98,'wall','L2',{solid:true});B(7.73,F2-.65,2.86,7.83,F2+.2,5.98,'wall','L2',{solid:true});S(7.7,F2,2.86,7.83,F2+1.1,5.98);S(6.9,F2,2.76,7.83,F2+1.1,2.86);S(.9,F2,3.9,1.015,F2+1.2,5.98);
B(6.9,F2-.65,2.78,7.83,F2+.2,2.86,'wall','L2',{solid:true});B(7.765,F2+.2,2.86,7.775,F2+.98,5.98,'glass','L2',{cast:false,nolm:1});B(6.93,F2+.2,2.815,7.77,F2+.98,2.825,'glass','L2',{cast:false,nolm:1});B(7.75,F2+.98,2.8,7.79,F2+1.01,5.98,'dark','L2');B(6.93,F2+.98,2.8,7.79,F2+1.01,2.84,'dark','L2');
wallRects.push([1,.915,3.9,1.015,5.98],[1,7.73,2.86,7.83,5.98],[1,6.9,2.78,7.83,2.86]);
B(6.93,8.41,1.24,7.18,9.21,5.98,'frame',fc);B(6.93,0,1.24,7.18,8.41,2.25,'frame',fc,{solid:true});
// courtyard wc
pw('z',13.4,.2,2.01);E1('x',1.95,13.3,15,[{a:13.75,b:14.65,s:0,h:2,k:'d',side:-1,hinge:1}]);B(13.3,0,.2,15,F1,2.05,'stone','L1',{floor:true});B(13.3,2.75,.2,15,2.87,2.05,'wall','L1');pw('x',3.3,13.5,15);B(13.7,0,2.05,14.7,.25,2.35,'stone','L1',{floor:true});

/* ---------- ceilings: cove light and downlights ---------- */
function cove(x0,z0,x1,z1,C,grp,w=.5){const y=C-.24,o={den:7};B(x0,y,z0,x1,C,z0+w,'ceil',grp,o);B(x0,y,z1-w,x1,C,z1,'ceil',grp,o);B(x0,y,z0+w,x0+w,C,z1-w,'ceil',grp,o);B(x1-w,y,z0+w,x1,C,z1-w,'ceil',grp,o);
 const a=.012,g={cast:false,nolm:1},yl=C-.09;B(x0+w,yl,z0+w,x1-w,yl+.02,z0+w+a,'led',grp,g);B(x0+w,yl,z1-w-a,x1-w,yl+.02,z1-w,'led',grp,g);B(x0+w,yl,z0+w,x0+w+a,yl+.02,z1-w,'led',grp,g);B(x1-w-a,yl,z0+w,x1-w,yl+.02,z1-w,'led',grp,g);
 const L=(p,n)=>lights.push({p,n,i:.42,c:0});for(let x=x0+w+.3;x<x1-w;x+=.6){L([x,yl,z0+w+.06],[0,.75,.65]);L([x,yl,z1-w-.06],[0,.75,-.65])}for(let z=z0+w+.3;z<z1-w;z+=.6){L([x0+w+.06,yl,z],[.65,.75,0]);L([x1-w-.06,yl,z],[-.65,.75,0])}
 const h=w/2;for(let x=x0+.9;x<x1-.5;x+=1.5){spot(x,y,z0+h,grp);spot(x,y,z1-h,grp)}for(let z=z0+1.7;z<z1-1.2;z+=1.5){spot(x0+h,y,z,grp);spot(x1-h,y,z,grp)}}
function spot(x,y,z,grp,i=1.5){B(x-.045,y-.008,z-.045,x+.045,y+.002,z+.045,'lamp',grp,{cast:false,nolm:1});lights.push({p:[x,y-.03,z],n:[0,-1,0],i,c:.45})}
cove(1.115,14.85,9.02,20.86,C1,'L1');cove(7.99,6.18,13.32,13,C1,'L1');cove(4.7,10.16,11.13,14.65,C2,'roof',.4);cove(2.81,14.83,8.52,20.55,C2,'roof',.4);
for(const[x,z]of[[7.3,21.5],[8.4,21.5]])spot(x,C1,z,'L2',0);for(const[x,z]of[[7.2,22],[8.4,22]])spot(x,C2,z,'roof',4);
for(const[x,z]of[[2,7.3],[3.7,7.3],[2,8.9],[3.7,8.9],[5.6,7.2],[5.6,9.2],[7.2,8.6],[7.2,10.8],[5.2,11.6],[6.8,11.6],[5.2,13.4],[6.8,13.4],[8.8,13.9],[2.3,21.9],[4.6,21.8],[5.8,21.8],[2,2],[5.3,1.5],[14.2,1.1]])spot(x,C1,z,'L2');
for(const[x,z]of[[2,7.3],[3.7,7.3],[2,8.9],[3.7,8.9],[5.6,7.2],[5.6,9.2],[7.2,7.4],[7.2,9.2],[9.2,7.2],[11,7.2],[12.6,7.2],[9.2,9],[11,9],[12.6,9],[12.3,11.6],[2,16.2],[2,17.8],[2,19.4],[2.6,21.7],[4.2,21.7],[5.8,21.7],[2,2],[4.7,1.4],[6,1.4]])spot(x,C2,z,'roof');
for(const z of[11,12.4,13.8])spot(3.2,TOP-.02,z,'roof',3);
for(const[x,z]of[[9.5,16],[9.5,18],[9.5,20]])lights.push({p:[x,F2-.35,z],n:[0,-1,0],i:1.2,c:.3});
B(10.05,C1-.012,15,10.07,C1,20.8,'led','L2',{cast:false,nolm:1});for(let z=15.4;z<20.8;z+=.9)lights.push({p:[10.2,C1-.03,z],n:[.3,-1,0],i:.7,c:0});

/* ---------- furniture ---------- */
const ni=g=>g.index?g.toNonIndexed():g;
const box=(w,h,d,x,y,z,r=.04,seg=2)=>{const g=new RoundedBoxGeometry(w,h,d,seg,Math.min(r,w/2.01,h/2.01,d/2.01));g.translate(x,y+h/2,z);return g};
const puff=(w,h,d,x,y,z,amt=.05)=>{const g=new RoundedBoxGeometry(w,h,d,3,Math.min(h/2.02,.07));const p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)/(w/2),v=p.getZ(i)/(d/2);p.setY(i,p.getY(i)+(p.getY(i)>0?1:0)*amt*(1-u*u)*(1-v*v))}g.computeVertexNormals();g.translate(x,y+h/2,z);return g};
const pillow=(w,h,t)=>{const n=12,a=[],idx=[];for(const sd of[1,-1])for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const u=i/n*2-1,v=j/n*2-1,k=Math.pow((1-u**4)*(1-v**4),.55),pin=1-.06*(1-Math.abs(u*v));a.push(u*w/2*pin,v*h/2*pin,sd*k*t/2)}
 const N=(n+1)*(n+1);for(let s2=0;s2<2;s2++)for(let j=0;j<n;j++)for(let i=0;i<n;i++){const q=s2*N+j*(n+1)+i,b=q+1,c=q+n+1,d=c+1;s2?idx.push(q,c,b,b,c,d):idx.push(q,b,c,b,d,c)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(a.length/3*2),2));g.setIndex(idx);g.computeVertexNormals();return g};
const wuv=g=>{g=g.index?g.toNonIndexed():g;const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i+=3){const a=Math.abs(n.getX(i)+n.getX(i+1)+n.getX(i+2)),b=Math.abs(n.getY(i)+n.getY(i+1)+n.getY(i+2)),c=Math.abs(n.getZ(i)+n.getZ(i+1)+n.getZ(i+2));
 for(let k=i;k<i+3;k++){const x=p.getX(k),y=p.getY(k),z=p.getZ(k);if(a>b&&a>c)uv[k*2]=z,uv[k*2+1]=y;else if(b>c)uv[k*2]=x,uv[k*2+1]=z;else uv[k*2]=x,uv[k*2+1]=y}}g.setAttribute('uv',new THREE.BufferAttribute(uv,2));return g};
// put a set of {mat: [geometries]} at x,y,z turned by quarter turns r (front faces +z when r = 0, then east, north, west)
function put(parts,x,y,z,r,grp,solid){const m=new THREE.Matrix4().makeRotationY(r*Math.PI/2).setPosition(x,y,z);let top=.5;for(const k in parts)M(wuv(mergeGeometries(parts[k].map(ni))),k,grp,{m,at:[x+Math.sin(r*Math.PI/2)*.3,y+.6,z+Math.cos(r*Math.PI/2)*.3],furn:1});
 if(solid){const[w,d,h=.8]=solid,odd=r&1;const a=(odd?d:w)/2,b=(odd?w:d)/2;S(x-a,y,z-b,x+a,y+h,z+b)}}
function sofa(L,n,x,y,z,r,grp,mat='linen',cush='linenD'){const D=.92,g={},add=(m,o)=>(g[m]||=[]).push(o);add(mat,box(L,.24,D-.06,0,.13,0,.03));
 const a=.16;for(const q of[-1,1])add(mat,box(a,.46,D,q*(L/2-a/2),.13,0,.05));add(mat,box(L-2*a,.5,.18,0,.28,-D/2+.11,.06));
 const w=(L-2*a)/n;for(let i=0;i<n;i++){const cx=-L/2+a+w*(i+.5);add(mat,puff(w-.012,.17,D-.24,cx,.355,.1,.035));const b=puff(w-.02,.16,.42,0,0,0,.05);b.rotateX(Math.PI/2-.2);b.translate(cx,.72,-D/2+.3);add(mat,b)}
 for(const q of[-1,1]){const p=pillow(.46,.46,.17);p.rotateX(-.3);p.rotateY(q*-.35);p.translate(q*(L/2-a-.27),.75,-.02);add(cush,p)}
 for(const q of[-1,1])for(const k of[-1,1])add('dark',box(.04,.13,.04,q*(L/2-.1),0,k*(D/2-.1),.005,1));put(g,x,y,z,r,grp,[L,D])}
function bed(w,len,x,y,z,r,grp,tone='linenD',head=1.05){const g={},add=(m,o)=>(g[m]||=[]).push(o);add('oakfurn',box(w+.06,.2,len+.04,0,.1,0,.02));add('linenW',box(w,.24,len,0,.3,0,.07,4));add('linenG',box(w+.12,head,.09,0,.05,-len/2-.05,.04));
 const d=puff(w+.12,.13,len*.66,0,.46,len*.18,.05);{const p=d.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Z=p.getZ(i);p.setY(i,p.getY(i)+(.012*Math.sin(X*9+Z*4)+.008*Math.sin(Z*17-X*5)))}d.computeVertexNormals()}add('linenW',d);
 add(tone,puff(w+.14,.05,len*.2,0,.575,len*.33,.03));const n=w>1.3?2:1;for(let i=0;i<n;i++){const p=pillow(w/n-.12,.46,.19);p.rotateX(-Math.PI/2+.42);p.translate(n>1?(i-.5)*w/2:0,.66,-len/2+.27);add('linenW',p);if(n>1){const q=pillow(.42,.42,.16);q.rotateX(-.55);q.translate((i-.5)*w/2,.75,-len/2+.5);add(tone,q)}}
 put(g,x,y,z,r,grp,[w,len,.6])}
const rug=(x,y,z,w,d,grp,mat='rug')=>B(x-w/2,y,z-d/2,x+w/2,y+.012,z+d/2,mat,grp,{den:9,no:'b'});
function majlis(L,x,y,z,r,grp){const g={},add=(m,o)=>(g[m]||=[]).push(o),n=Math.round(L/.8),w=L/n;for(let i=0;i<n;i++){const c=-L/2+w*(i+.5);add('kilim',puff(w-.01,.2,.78,c,0,.06,.02));const p=puff(w-.03,.17,.42,0,0,0,.04);p.rotateX(Math.PI/2-.16);p.translate(c,.38,-.3);add('kilim',p)}put(g,x,y,z,r,grp,[L,.85,.6])}
function chairs(cx,y,cz,R,n,grp){for(let i=0;i<n;i++){const a=i/n*6.283,g={oakfurn:[],linen:[]};g.linen.push(puff(.46,.06,.44,0,.43,0,.015));const b=box(.44,.34,.035,0,.58,-.21,.015);b.rotateX(-.08);g.oakfurn.push(b);for(const p of[-1,1]){g.oakfurn.push(box(.035,.9,.035,p*.2,0,-.2,.008,1),box(.035,.43,.035,p*.2,0,.18,.008,1),box(.03,.05,.36,p*.2,.38,0,.008,1))}
 const m=new THREE.Matrix4().makeRotationY(a+Math.PI).setPosition(cx+Math.sin(a)*R,y,cz+Math.cos(a)*R);for(const k in g)M(wuv(mergeGeometries(g[k].map(ni))),k,grp,{m,at:[cx+Math.sin(a)*R,y+.6,cz+Math.cos(a)*R],furn:1})}S(cx-R,y,cz-R,cx+R,y+.75,cz+R)}
const counter=(x0,z0,x1,z1,y,front,grp,h=.88)=>{const o={den:7};B(x0,y+.08,z0,x1,y+h-.04,z1,'oakfurn',grp,{...o,solid:true});B(x0-.01,y+h-.04,z0-.01,x1+.01,y+h,z1+.01,'marbleW',grp,o);const horiz=x1-x0>z1-z0,L=horiz?x1-x0:z1-z0,n=Math.max(1,Math.round(L/.6));for(let i=1;i<n;i++){const t=i/n;if(horiz){const z=front>0?z1:z0;B(x0+L*t-.003,y+.09,z-.003,x0+L*t+.003,y+h-.05,z+.003,'dark',grp,{den:1})}else{const x=front>0?x1:x0;B(x-.003,y+.09,z0+L*t-.003,x+.003,y+h-.05,z0+L*t+.003,'dark',grp,{den:1})}}};
const cabinet=(x0,z0,x1,z1,y,h,grp,mat='oakfurn')=>{B(x0,y,z0,x1,y+h,z1,mat,grp,{solid:true});const horiz=x1-x0>z1-z0,L=horiz?x1-x0:z1-z0,n=Math.round(L/.55);for(let i=1;i<n;i++){const t=i/n;for(const s2 of[0,1])if(horiz)B(x0+L*t-.004,y+.04,(s2?z1:z0)-.002,x0+L*t+.004,y+h-.04,(s2?z1:z0)+.002,'dark',grp,{den:1});else B((s2?x1:x0)-.002,y+.04,z0+L*t-.004,(s2?x1:x0)+.002,y+h-.04,z0+L*t+.004,'dark',grp,{den:1})}};
function wc(x,y,z,r,grp){const g={ceramic:[box(.37,.36,.5,0,.05,.06,.12,5),box(.38,.05,.5,0,.41,.06,.024,4),box(.4,.42,.18,0,.42,-.24,.03,3)]};put(g,x,y,z,r,grp,[.4,.65,.8])}
function basin(x0,z0,x1,z1,y,side,grp){// vanity against a wall; side n|s|e|w = the wall behind it
 counter(x0,z0,x1,z1,y,side==='n'||side==='w'?1:-1,grp,.84);const cx=(x0+x1)/2,cz=(z0+z1)/2;M(wuv(box(.46,.13,.34,cx,y+.84,cz,.06,4)),'ceramic',grp,{at:[cx,y+1.1,cz],furn:1});
 const w=Math.min(1.1,Math.max(x1-x0,z1-z0)-.1)/2;if(side==='n')B(cx-w,y+1.1,z0-.0,cx+w,y+2,z0+.02,'mirror',grp);if(side==='s')B(cx-w,y+1.1,z1-.02,cx+w,y+2,z1,'mirror',grp);if(side==='w')B(x0,y+1.1,cz-w,x0+.02,y+2,cz+w,'mirror',grp);if(side==='e')B(x1-.02,y+1.1,cz-w,x1,y+2,cz+w,'mirror',grp);
 B(cx-.012,y+.84,side==='n'?z0+.05:side==='s'?z1-.08:cz-.012,cx+.012,y+1.1,side==='n'?z0+.075:side==='s'?z1-.055:cz+.012,'brass',grp,{den:2})}
const shower=(x0,z0,x1,z1,y,grp,ax,c)=>{B(x0,y,z0,x1,y+.02,z1,'stone',grp);if(ax==='x')B(x0,y+.02,c-.005,x1,y+2.1,c+.005,'glass',grp,{cast:false,nolm:1});else B(c-.005,y+.02,z0,c+.005,y+2.1,z1,'glass',grp,{cast:false,nolm:1})};
function curtain(ax,c,a,b,y0,y1,grp){const H=y1-y0;for(const[m,w]of[[a+.02,.42],[b-.02,.42]]){const g=new THREE.PlaneGeometry(w,H,56,6),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),t=.5-p.getY(i)/H;p.setZ(i,Math.sin(x*48+Math.sin(x*13)*.8)*(.026+.012*t))}g.computeVertexNormals();if(ax==='z')g.rotateY(Math.PI/2);g.translate(ax==='x'?m:c,(y0+y1)/2,ax==='x'?c:m);M(wuv(g),'drape',grp,{at:[ax==='x'?m:c,(y0+y1)/2,ax==='x'?c:m],furn:1,thin:1})}
 if(ax==='x')B(a-.3,y1,c-.012,b+.3,y1+.024,c+.012,'dark',grp,{den:2});else B(c-.012,y1,a-.3,c+.012,y1+.024,b+.3,'dark',grp,{den:2})}
const pic=(ax,c,m,y,w,h,dir,grp,mat)=>{if(ax==='x'){B(m-w/2-.025,y-.025,c,m+w/2+.025,y+h+.025,c+dir*.03,'dark',grp,{den:5});B(m-w/2,y,c+dir*.03,m+w/2,y+h,c+dir*.033,mat,grp)}else{B(c,y-.025,m-w/2-.025,c+dir*.03,y+h+.025,m+w/2+.025,'dark',grp,{den:5});B(c+dir*.03,y,m-w/2,c+dir*.033,y+h,m+w/2,mat,grp)}};
const plant=(n,x,y,z,s,grp,ry=0)=>P(n,x,y,z,ry,s,grp,{plant:1});

// salon: three sofas on the north wall, two on the west wall
sofa(1.82,2,2.92,F1,15.36,0,'L1');sofa(1.82,2,4.76,F1,15.36,0,'L1');sofa(1.82,2,6.6,F1,15.36,0,'L1');sofa(1.8,2,1.64,F1,17.2,1,'L1');sofa(1.8,2,1.64,F1,19.04,1,'L1');
rug(4.7,F1,17.75,4.2,2.9,'L1');P('coffee',4.7,F1+.012,17.7,1.571,1.05,'L1',{solid:[.65,.35,.45]});P('armchair',6.7,F1+.012,18.5,-2.2,1,'L1',{solid:[.35,.35,.8]});P('armchair',5.6,F1+.012,19.1,-2.75,1,'L1',{solid:[.35,.35,.8]});
P('console',4,F1,20.62,Math.PI,1,'L1',{solid:[1.2,.24,.6]});B(3.1,F1+1.05,20.82,4.9,F1+2.07,20.86,'screenoff','L1');P('vase',4.9,F1+.68,20.62,0,.7,'L1');plant('plantpot',8.6,F1,20.45,1.35,'L1',1);P('side',1.55,F1,15.35,0,.9,'L1');
P('pendant',4.7,C1,17.7,0,1.5,'L2',{hang:1});P('pendant',5.5,C1,18.05,0,1.2,'L2',{hang:1});P('pendant',4,C1,17.35,0,1.2,'L2',{hang:1});
curtain('z',1.24,15.75,17.81,F1+.02,C1-.26,'L1');curtain('z',1.24,18.45,20.5,F1+.02,C1-.26,'L1');curtain('z',8.9,15.7,20.5,F1+.02,C1-.26,'L1');
// entrance, wash area
pic('z',9.02,21.9,F1+1.2,.8,1.1,-1,'L1','art1');B(3.82,F1+.01,21.06,6.3,F1+.02,21.08,'stone','L1');basin(3.85,22.3,6.35,22.8,F1,'s','L1');
wc(1.5,F1,22.35,1,'L1');basin(1.2,21.04,2.2,21.42,F1,'n','L1');shower(2.7,21.98,3.6,22.8,F1,'L1','x',21.98);
// women's salon: three on the east wall, one on the south wall
sofa(1.95,2,12.8,F1,7.32,3,'L1','linenG','linenW');sofa(1.95,2,12.8,F1,9.3,3,'L1','linenG','linenW');sofa(1.95,2,12.8,F1,11.28,3,'L1','linenG','linenW');sofa(1.95,2,10.9,F1,12.48,2,'L1','linenG','linenW');sofa(2.6,3,10.6,F1,6.7,0,'L1','linenG','linenW');
rug(10.7,F1,9.5,2.8,3.8,'L1');P('roundtable',10.7,F1+.012,9.5,0,1.1,'L1',{solid:[.5,.5,.45]});P('armchair',9,F1,8.6,1.35,1,'L1',{solid:[.35,.35,.8]});P('armchair',9,F1,10.2,1.75,1,'L1',{solid:[.35,.35,.8]});
curtain('z',13.2,6.72,8.98,F1+.02,C1-.26,'L1');curtain('z',13.2,10.15,12.45,F1+.02,C1-.26,'L1');curtain('x',12.88,11.2,13.15,F1+.02,C1-.26,'L1');P('pendant',10.7,C1,9.5,0,1.8,'L2',{hang:1});plant('plantpot',8.5,F1,6.65,1.4,'L1',2.4);pic('z',7.99,7.3,F1+1.3,1,1.3,1,'L1','art2');
// hall
cabinet(4.82,8.4,5.3,10,F1,2.5,'L1');P('side',7.55,F1,14.35,0,1,'L1');plant('plantpot',4.75,F1,14.2,1.2,'L1',.4);pic('x',10.2,5.9,F1+1.2,1.4,1,1,'L1','art3');
// ground floor bedroom
bed(.95,1.95,1.68,F1,7.28,0,'L1');bed(.95,1.95,3.95,F1,7.28,0,'L1');P('side',2.8,F1,6.5,0,.8,'L1');rug(2.82,F1,8.6,1.1,1.6,'L1','rugplain');curtain('z',1.23,7.1,9.37,F1+.02,C1-.15,'L1');cabinet(1.13,9.45,3,9.99,F1,2.4,'L1');
wc(5.15,F1,6.55,0,'L1');basin(5.6,6.18,6.35,6.58,F1,'n','L1');shower(4.8,7.3,5.35,8.18,F1,'L1','x',7.3);
// first floor living room
sofa(2.15,2,10.62,F2,12.06,3,'L2','linen','linenR');sofa(1.95,2,9.0,F2,14.14,2,'L2','linen','linenR');rug(8.6,F2,12.2,2.9,2.2,'L2');P('roundtable',8.9,F2+.012,12.15,0,.95,'L2',{solid:[.45,.45,.45]});P('armchair',7.35,F2,12.5,1.5,1,'L2',{solid:[.35,.35,.8]});
P('console',10,F2,10.42,0,.85,'L2',{solid:[1,.22,.6]});B(9.3,F2+1.05,10.16,10.7,F2+1.85,10.2,'screenoff','L2');plant('plantpot',4.65,F2,14.2,1.4,'L2',3);P('pendant',8.8,C2,12.2,0,1.6,'roof',{hang:1});pic('x',14.65,5.7,F2+1.2,1.5,1,-1,'L2','art1');
// master suite
bed(1.8,2.05,4.5,F2,15.96,0,'L2','linenR',1.2);P('side',3.25,F2,15.15,0,.9,'L2');P('side',5.75,F2,15.15,0,.9,'L2');rug(4.5,F2,16.6,3,2.1,'L2','rugplain');
sofa(1.8,2,7.35,F2,17.75,0,'L2','linenG','linenW');sofa(1.8,2,5.4,F2,19.45,1,'L2','linenG','linenW');P('roundtable',7.2,F2,19.4,0,.95,'L2',{solid:[.45,.45,.45]});
cabinet(2.76,14.83,2.86,19.3,F2,2.75,'L2');cabinet(1.125,15.4,1.7,20.1,F2,2.5,'L2');curtain('z',8.42,15.6,20.5,F2+.02,C2-.26,'L2');pic('z',2.86,17.9,F2+1.2,1.1,1.4,1,'L2','art2');P('pendant',4.5,C2,18.4,0,1.5,'roof',{hang:1});
wc(3.2,F2,22.4,2,'L2');basin(4,20.76,6,21.24,F2,'n','L2');M(wuv(box(1.7,.56,.76,5.5,F2,22.35,.16,6)),'ceramic','L2',{at:[5.5,F2+.8,22.2],furn:1});S(4.65,F2,21.97,6.35,F2+.6,22.75);shower(1.115,21.7,2.2,22.8,F2,'L2','x',21.7);
P('armchair',9.45,F2,15.7,.3,.9,'L2');
// bedrooms
bed(.95,1.95,1.72,F2,7.3,0,'L2');bed(.95,1.95,4.05,F2,7.3,0,'L2');P('side',2.88,F2,6.5,0,.8,'L2');rug(2.88,F2,8.6,1.1,1.6,'L2','rugplain');curtain('z',1.23,7.1,9.37,F2+.02,C2-.2,'L2');cabinet(1.13,9.42,3.4,9.97,F2,2.4,'L2');
wc(5.15,F2,6.55,0,'L2');basin(5.65,6.18,6.4,6.58,F2,'n','L2');
bed(1.05,2,9.12,F2,6.78,1,'L2','linenG');bed(1.05,2,12.65,F2,7.35,0,'L2','linenG');rug(10.9,F2,8.2,1.8,2.4,'L2','rugplain');P('side',11.7,F2,6.5,0,.8,'L2');curtain('x',6.3,9.7,11.3,F2+.02,C2-.2,'L2');curtain('z',13.2,8.5,9.1,F2+.02,C2-.2,'L2');cabinet(9.6,9.42,11.3,9.97,F2,2.4,'L2');
wc(12.95,F2,11.2,3,'L2');basin(11.33,10.9,11.75,12,F2,'w','L2');shower(11.33,12.15,13.32,12.96,F2,'L2','x',12.15);
// annex rooms
bed(.95,1.95,2.68,F1,.74,3,'L1');bed(.95,1.95,2.68,F1,3.14,3,'L1');bed(1.4,1.95,1.95,F2,1.25,0,'L2');P('side',.8,F2,.5,0,.8,'L2');
counter(3.92,.22,6.7,.8,F1,1,'L1');counter(6.12,.81,6.7,2.66,F1,-1,'L1');cabinet(3.92,.21,6.68,.55,F1+1.5,.75,'L1');counter(3.95,.22,6.72,.8,F2,1,'L2');counter(3.95,.81,4.5,2.6,F2,1,'L2');cabinet(3.95,.21,6.72,.55,F2+1.5,.75,'L2');
B(5.1,F1+.88,.3,5.7,F1+.885,.72,'screenoff','L1');B(5.1,F2+.88,.3,5.7,F2+.885,.72,'screenoff','L2');
P('dining',5.7,F2,4.6,0,.8,'L2');chairs(5.7,F2,4.6,.92,6,'L2');wc(14.55,F1,.6,0,'L1');
// roof: low seating on kilims, as in the client's pictures
majlis(5.6,4.2,F3,22.3,2,'roof');majlis(4,1.62,F3,19.8,1,'roof');rug(4.3,F3,20.3,3.6,2.6,'roof','kilim');P('coffee',4.3,F3+.012,20.2,1.571,1,'roof',{solid:[.65,.35,.45]});plant('plantpot',8.1,F3,22.3,1.6,'roof');plant('plantpot',1.6,F3,16.2,1.5,'roof',2);
majlis(4.8,10.3,F3,6.72,0,'roof');majlis(4,12.85,F3,9.6,3,'roof');rug(10.3,F3,9,3,2.6,'roof','kilim');P('coffee',10.3,F3+.012,8.9,1.571,1,'roof',{solid:[.65,.35,.45]});plant('plantpot',7.2,F3,6.8,1.6,'roof',1);
for(const[x,z]of[[4,19.5],[6.5,21],[10,9.5],[11.5,7.8]])lights.push({p:[x,F3+2.3,z],n:null,i:1.6,c:0});
majlis(4.8,10.2,0,.68,0,'L1');rug(10.2,0,2.3,3.4,2.2,'L1','kilim');P('coffee',10.2,.012,2.2,1.571,1,'L1',{solid:[.65,.35,.45]});lights.push({p:[10.2,2.4,2.4],n:null,i:2,c:0});
/* ---------- planting ---------- */
const palms=[[1.7,.38,28.7,6.4,.5,1],[5.2,.38,28.9,5.2,.35,2],[12.6,.06,21.2,5.2,.3,3],[-3.6,-.03,29.2,8,.5,4],[18.6,-.03,31.2,7.4,.4,5],[-11,-.03,41.6,8,.4,6],[24,-.03,42,7.6,.5,7],[10.6,0,4.3,5.4,.25,8]];
for(const[x,z,s,r]of[[10.3,15.9,1.1,0],[11.6,15.8,1.2,1],[13,16.1,1.1,2],[13.1,18.2,1,3],[10.1,21.8,1,1.4],[11.4,21.9,1.1,2.2]])plant('anthurium',x,.06,z,s*1.5,'L1',r);
for(const[x,z,s,r]of[[12.9,17.2,1,0],[10.2,17.3,.9,2],[13.1,19.6,1,4],[12.2,21.9,1,1],[10.1,19.8,.8,3]])plant('fern',x,.06,z,s*1.3,'L1',r);
for(const[x,z,s,r]of[[2.6,28.2,1,0],[3.6,29.3,1.2,1],[4.4,28.1,1,2],[.8,28,1,3],[6,28.3,.9,4],[.9,29.5,1.2,5]])plant(r%2?'pachira':'anthurium',x,.38,z,s*(r%2?1:1.7),site,r);
for(let z=15.1;z<20.9;z+=.62)plant('fern',10.27,F2+.3,z,.62,'L2',z*7);
for(const[x,z,r]of[[-2,31.4,1],[44,31.3,2],[29,31.3,5],[-14,31.2,0]])plant('pachira',x,-.03,z,1.9,site,r);
const climbers=[[.28,24.6,2.2,1],[.28,26.4,2.3,2],[14.92,24.8,2.3,3],[14.92,27.4,2.2,4],[14.92,16.5,2.2,5],[14.92,19.5,2.3,6]];
const lawn=[[9.85,15.3,13.45,22.2,.07]];

/* ---------- neighbours: plain massing only ---------- */
const nb=(x0,z0,x1,z1,h,m='earth')=>{B(x0,-.2,z0,x1,h,z1,m,'near',{den:.8});B(x0+.25,h,z0+.25,x1-.25,h+.01,z1-.25,'soil','near',{den:.5})};
const yard=(x0,z0,x1,z1,h=2.3)=>{for(const[a,b,c,d]of[[x0,z0,x1,z0+.2],[x0,z1-.2,x1,z1],[x0,z0,x0+.2,z1],[x1-.2,z0,x1,z1]])B(a,-.2,b,c,h,d,'earth','near',{den:.8})};
yard(-18,3,-1.2,29.8);nb(-16,7,-6,17,3.4);nb(-12,17,-6,22,2.9);yard(16.4,2,33,29.8);nb(22,6,31,18,3.6);nb(20,18,26,24,3.1);
yard(-40,1,-19,29.8);nb(-36,8,-24,20,3.3);yard(34,3,56,29.8);nb(38,8,50,20,6.2);yard(-3,-22,16,-1.2);nb(1,-16,11,-6,3.4);yard(17,-22,40,-1.2);nb(22,-17,34,-7,3.2);yard(-30,-22,-4,-1.2);nb(-24,-17,-12,-7,3.6);

/* ---------- lightmap layout: one rectangle per quad, packed in rows ---------- */
const W=2048,items=[];quads.forEach(q=>{if(q.nolm||q.proxy)return;const u=q.p[1].distanceTo(q.p[0]),w=Math.max(q.p[3].distanceTo(q.p[0]),q.p[2].distanceTo(q.p[1]));const lim=q.den<1?120:400;q.tw=Math.min(lim,Math.max(2,Math.ceil(u*q.den)+1));q.th=Math.min(lim,Math.max(2,Math.ceil(w*q.den)+1));q.rot=q.th>q.tw;items.push(q)});
items.sort((a,b)=>Math.min(b.tw,b.th)-Math.min(a.tw,a.th));let X=4,Y=0,rowH=4;for(const q of items){const w=Math.max(q.tw,q.th)+2,h=Math.min(q.tw,q.th)+2;if(X+w>W){X=0;Y+=rowH;rowH=0}rowH=Math.max(rowH,h);q.lx=X+1;q.ly=Y+1;X+=w}
const LH=Math.ceil((Y+rowH)/64)*64;
return{quads,meshes,props,solids,floors,lights,wallRects,doorsPlan,glassPlan,palms,climbers,lawn,lm:[W,LH]}}

function hexScreen(W,H,nx,ny){const w=W/nx,h=H/ny,r=Math.min(w/1.732,h/2)*.86,t=.05,s=new THREE.Shape();s.moveTo(-W/2,-H/2);s.lineTo(W/2,-H/2);s.lineTo(W/2,H/2);s.lineTo(-W/2,H/2);
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const p=new THREE.Path(),cx=-W/2+w*(i+.5),cy=-H/2+h*(j+.5);for(let k=0;k<6;k++){const a=Math.PI/6+k*Math.PI/3,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;k?p.lineTo(x,y):p.moveTo(x,y)}p.closePath();s.holes.push(p)}
 const g=new THREE.ExtrudeGeometry(s,{depth:t,bevelEnabled:false});g.translate(0,0,-t/2);return g}
// lightmap coordinates of corner k (0..3) of a quad
export function lmUV(q,k,W,H){const cu=[0,1,1,0][k],cv=[0,0,1,1][k];const a=q.rot?cv:cu,b=q.rot?cu:cv,w=Math.max(q.tw,q.th),h=Math.min(q.tw,q.th);return[(q.lx+.5+a*(w-1))/W,(q.ly+.5+b*(h-1))/H]}
