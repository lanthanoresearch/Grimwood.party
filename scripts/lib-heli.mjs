// For tests that only need people out of the woods: the rescue helicopter (54h-heli) is put over flare place i and takes who (all, or 'me')
// one after another by its own rules, without the minutes of waiting for it. Runs in the game's scope (E, g.ev); gives the winner or ''.
export const heliTakes = (who = 'all', i = 0) => `(()=>{const S=heliStage();if(!S)return G.winner||'';const f=heliSite(S.T[${i}]).f,L=()=>hunters().filter(h=>alive(h)&&!h.kst&&('${who}'=='all'||h===G.me));
  for(let n=0;n<900&&!G.winner&&L().length;n++){const h=G.md.hl||(heliStep(.01),G.md.hl);if(h.k!='hover'||h.i!=${i}||h.r||!h.rs)Object.assign(h,{k:'hover',i:${i},i0:-1,t:G.t-12,T:0,rs:G.t-9,r:0,go:0,yb:0});if(h.ab.length>3)h.ab=[];
    L().forEach((e,j)=>{e.life=100;if(heliUp(e))return heliHurry(e);if(e.state!='ok'&&e.state!='crawl')setState(e,'ok');e.pos=[f[0]+cos(j*1.3)*1.5,f[1],f[2]+sin(j*1.3)*1.5];e.vel=[0,0,0]});T0+=.1;logic(.1)}
  for(let n=0;n<5&&!G.winner;n++){T0+=.1;logic(.1)}return G.winner||''})()`;
