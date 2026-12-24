// Rain looks like water, not like white lines (owner messages 210, 156). The same frame is drawn with and without its drops, and the
// difference is what the drops add: without a light next to nothing, in a flashlight's beam a lot inside the beam and little beside it, through goggles
// faint grains, none under a roof, and never a big bright piece. Usage: node scripts/test-rain-look.mjs   (one browser, about two minutes)
import {boot} from './lib-gp.mjs';
let fails = 0;
const ok = (c, what, got) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (got !== undefined ? '   (' + got + ')' : '')); if (!c) fails++ };
const g = await boot({w: 420, h: 300, day: false, quality: 'low', seed: 5}), {E} = g;
await E(`WX.settle=1;$('hud').hidden=true;
/* an open field, looking level; every light out but the one asked for */
window.__sp=(()=>{const r=REGL.filter(r=>r.t=='field').sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z))[0];return[r.x,r.z]})();
window.__set=(l,w,o={})=>{const me=G.me;for(const e of G.ents)if(e!==me){e.ai=null;e.pos=[__sp[0]+300,0,__sp[1]+300]}
 let p=[__sp[0],0,__sp[1]];if(o.roof){const r=REGL.filter(r=>r.S&&r.t=='barn')[0];const[x,z]=toW(r,0,0);p=[x,r.h,z];IN.yaw=r.yaw}else{p[1]=terrainH(p[0],p[2]);IN.yaw=1}
 me.pos=p;me.vel=[0,0,0];me.yaw=me.look=IN.yaw;IN.pitch=0;S.fp=true;Object.assign(CAMV,{bp:null,y:null,h:null,ho:null,force:null});
 me.tool=null;me.nvg=l=='nv'?{up:0}:null;me.lt=l=='flash'||l=='torch'?{id:7,k:l,fuel:9999,lit:1}:null;refreshHold(me);
 G.t=300;WX.force=0;WXN.force={r:.64,w:.32,f:0,s:0,calm:0,wet:1,fl:0,fa:1,hush:0,...w};WXN.nowT=null;WXN.rt=-1;WXD.S=null;WXD.g=null;
 for(let i=0;i<3;i++){G.t=300;for(const e of G.ents)if(e!==me)e.ai=null;logic(1/30);draw(1/30)}};
/* the drawn picture's brightness, 0..255, with the drops or without */
window.__pic=on=>{const q=wxDraw;if(!on)wxDraw=()=>{};draw(0);wxDraw=q;const w=canvas.width,h=canvas.height,b=new Uint8Array(w*h*4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,b);const L=new Float32Array(w*h);for(let i=0;i<w*h;i++)L[i]=b[i*4]*.21+b[i*4+1]*.72+b[i*4+2]*.07;return{L,w,h}};
window.__dif=()=>{const a=__pic(1),b=__pic(0),{w,h}=a,D=a.L.map((v,i)=>max(0,v-b.L[i]));let n=0,hot=0,inn=0,out=0,ni=0,no=0,run=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const d=D[y*w+x];if(d>12)n++;if(d>70)hot++;const r=hypot(x-w*.5,y-h*.5)/h;if(r<.28){inn+=d;ni++}else if(r>.5){out+=d;no++}}
 /* the longest thing that stands out: how many rows one bright streak goes through */
 for(let x=2;x<w-2;x++){let k=0;for(let y=0;y<h;y++){let m=0;for(let e=-2;e<=2;e++)m=max(m,D[y*w+x+e]);k=m>25?k+1:0;run=max(run,k)}}
 return{lit:n/w/h*100,hot:hot/w/h*100,inn:inn/ni,out:out/no,run:run/h*100}};0`);
const look = async (l, w = {}, o = {}) => { await E(`__set('${l}',${JSON.stringify(w)},${JSON.stringify(o)});0`); return JSON.parse(await E(`JSON.stringify(__dif())`)) };
const f = o => Object.entries(o).map(([k, v]) => k + ' ' + v.toFixed(2)).join(', ');
const none = await look('none'); ok(none.lit < .25 && none.hot < .02, 'without a light the drops hardly show', f(none));
const flash = await look('flash'); ok(flash.lit > .1 && flash.hot < .05 && flash.inn > 2.5 * flash.out, 'in a flashlight\'s beam they glint, and only there', f(flash));
const torch = await look('torch'); ok(torch.lit > .1 && torch.lit < 3 && torch.run < 13, 'by a torch many short ones, none across the picture', f(torch));
const nv = await look('nv'); ok(nv.hot < .02 && nv.run < 6, 'through goggles faint grains, no bars', f(nv));
const st = await look('none', {r: 1, w: .95, s: 1}); ok(st.hot < .05 && st.lit < .3, 'a storm without a light: no white lines either', f(st));
const roof = await look('torch', {}, {roof: 1}); ok(roof.lit < .05, 'none under a roof', f(roof));
ok(await E(`(()=>{const c=WXC,cam=CAMV.pos;WXC.x=1e9;wxCrowns(cam);let m=0;for(let j=0;j<32;j+=3)for(let i=0;i<32;i+=3)m=max(m,abs(c.B[j*32+i]/255-canopyAt(c.o[0]-32+(i+.5)*2,c.o[1]-32+(j+.5)*2)));return m<.02})()`), 'the map of the tree tops says what canopyAt says');
ok(!g.errs.filter(e => !/ERR_/.test(e)).length, 'no errors', g.errs.slice(0, 2).join(' | '));
await g.close(); console.log(fails ? fails + ' FAILED' : 'rain look ok'); process.exit(fails ? 1 : 0);
