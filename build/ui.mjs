import {chromium} from 'playwright-core';const which=process.argv[2]||'desk',base=process.argv[3]||'http://localhost:5190/';
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});const M=which==='phone';
const c=await b.newContext(M?{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'ar'}:{viewport:{width:1366,height:768},locale:'fr-FR'});const p=await c.newPage();p.on('console',m=>/error|warn/.test(m.type())&&console.log(m.type(),m.text().slice(0,300)));p.on('pageerror',e=>console.log('PAGE',e.message));
const sh=n=>p.screenshot({path:`cache/shots/${which}-${n}.jpg`,type:'jpeg',quality:85});const st=()=>p.evaluate(()=>[villa.mode,villa.here,['x','y','z'].map(k=>+villa.pos[k].toFixed(2)).join()].join(' '));const ok=(n,v)=>console.log(v?'pass':'FAIL',n);
const t=Date.now();await p.goto(base);await p.waitForSelector('#load.off',{state:'attached',timeout:40000});console.log('ready ms',Date.now()-t);await p.waitForTimeout(1500);await sh('1');
ok('no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await p.click('[data-r=salon]',{force:true});await p.waitForTimeout(1800);await sh('2');ok('plan click -> salon',(await st()).startsWith('walk salon'));
if(!M){await p.click('[data-r=hall]',{force:true});await p.waitForTimeout(700);const mid=await st();await p.waitForTimeout(6500);console.log(mid,'->',await st());ok('walks to hall',(await st()).startsWith('walk hall'));
 const a=await st();await p.focus('#gl');await p.keyboard.down('ArrowUp');await p.waitForTimeout(900);await p.keyboard.up('ArrowUp');ok('keys move',a!==await st());
 const v=await p.locator('#gl').boundingBox();const s0=await st();await p.mouse.click(v.x+v.width*.5,v.y+v.height*.85);await p.waitForTimeout(1800);console.log(s0,'click floor',await st());
 await p.click('#b-measure');await p.mouse.click(v.x+v.width*.3,v.y+v.height*.5);await p.mouse.click(v.x+v.width*.7,v.y+v.height*.5);await p.waitForTimeout(400);ok('ruler '+await p.textContent('#ruler'),/\d,\d\d m/.test(await p.textContent('#ruler')));await sh('3');await p.click('#b-measure')}
await p.click('#levels [data-l="1"]');await p.waitForTimeout(900);await sh('4');ok('cut view',(await st()).startsWith('cut'));
await p.click('#b-draw');await p.waitForTimeout(700);await sh('5');await p.click('#b-see');await p.waitForTimeout(1200);await sh('6');
await p.evaluate(()=>{const h=document.querySelector('#hour');h.value=19.6;h.dispatchEvent(new Event('input'))});await p.click('[data-f=white]');await p.waitForTimeout(1500);await sh('7');
await p.click('#b-tour');await p.waitForTimeout(6000);await sh('8');console.log('tour',await st());
const f=await p.evaluate(()=>new Promise(r=>{let n=0,t=performance.now();const k=()=>{if(++n===90)r((90000/(performance.now()-t)).toFixed(0)+' fps, ratio '+villa.S.renderer.getPixelRatio());else requestAnimationFrame(k)};k()}));console.log(f);await b.close();
