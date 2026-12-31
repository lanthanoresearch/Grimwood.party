// Creating a game keeps the name and the Public or code-only choice that were just picked (they were lost once: a wrapper
// round hostGame passed on only its first argument). Usage: node scripts/test-create-game.mjs [root]
import {createRequire} from 'node:module';import {resolve} from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright');
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:844,height:390}});p.setDefaultTimeout(90000);
await p.addInitScript(()=>{window.__T=1;window.__scr=1;window.__NOAUDIO=1;localStorage.setItem('gw_q','"low"');localStorage.setItem('gw_warn','1');localStorage.setItem('gw_news','1')});
await p.goto('file://'+resolve(process.argv[2]||'.','index.html'));await p.waitForFunction(()=>window.__E);await p.evaluate(()=>window.__ready);
const E=s=>p.evaluate(s=>window.__E(s),s);
let bad=0;
for(const [o,n] of [[false,'Maple night'],[true,'Open woods'],[false,'Again shut']]){
  const [name,open,cn,co]=JSON.parse(await E(`menuScene();createGame(${o},'${n}');JSON.stringify([SET.name,SET.open,lobCfg().name,!!lobCfg().open])`)),ok=name==n&&open===o&&cn==n&&co===o;
  console.log((ok?'ok   ':'FAIL ')+n+(o?', public':', code only')+(ok?'':' >> '+[name,open,cn,co]));if(!ok)bad++}
{const [open,solo]=JSON.parse(await E(`menuScene();hostGame(1);JSON.stringify([SET.open,LB.solo])`)),ok=solo===true;console.log((ok?'ok   ':'FAIL ')+'alone is alone');if(!ok)bad++}
await b.close();console.log(bad?bad+' FAILED':'ALL GOOD');process.exit(bad?1:0)
