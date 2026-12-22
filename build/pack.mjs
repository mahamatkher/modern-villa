// furniture (build/props/*.glb) -> app/props.json, one base64 text per model
import fs from 'fs';const o={};for(const f of fs.readdirSync('props'))o[f.slice(0,-4)]=fs.readFileSync('props/'+f).toString('base64');fs.writeFileSync('../app/props.json','{\n'+Object.entries(o).map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n')+'\n}');
