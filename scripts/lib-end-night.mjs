// A night's end made to order, for test-end-night.mjs (Node) and shots-end-night.mjs (browser): people spread over the
// woods (in the open, in a barn, in a cabin, in a river, two close together), killed in every way that leaves a
// different body, the monster dead or alive, then the end of the night. Defines window.__end in the page.
export const END_SCENE = `(()=>{
  const spots=()=>{const L=[],near=(x,z)=>L.some(p=>hypot(p[0]-x,p[1]-z)<30);
    for(let i=0;i<4000&&L.length<26;i++){const a=random()*TAU,r=30+random()*260,x=cos(a)*r,z=sin(a)*r;if(rimDist(x,z)>-40||structAt(x,z)||waterAt(x,z)!=null||near(x,z))continue;let t=0;treesNear(x,z,q=>{if(hypot(q.x-x,q.z-z)<q.r+.8)t=1});if(!t)L.push([x,z])}
    return L};
  const river=()=>{const L=[];for(const R of RIVERS)for(let i=10;i<R.n-10;i+=7){const x=(R.X||R.x)[i],z=(R.Z||R.z)[i];const w=waterAt(x,z);if(w!=null&&w-terrainH(x,z)>.5&&hypot(x,z)<620&&rimDist(x,z)<-40)L.push([x,z])}
    if(!L.length)for(let i=0;i<30000&&L.length<4;i++){const a=random()*TAU,r=random()*600,x=cos(a)*r,z=sin(a)*r,w=waterAt(x,z);if(w!=null&&w-terrainH(x,z)>.5)L.push([x,z])}return L};
  const put=(e,x,z,yaw)=>{e.pos=[x,surf(x,z,terrainH(x,z)+1.2),z];e.yaw=e.look=yaw??random()*TAU;e.vel=[0,0,0];e.ground=true;e.state='ok';e.anim=null;e.ai=null;e.rig.rag=null;e.rig.first=1};
  window.__end={
    /* o: {dead: how many die (default all but two), over: which of them walks off the edge of the world, mdead: 1 the monsters die, trail: 1 give everyone a way through the woods} */
    make(o={}){
      const H=hunters(),M=monsters(),S=spots(),R=river(),B=REGL.filter(r=>HOUSE[r.t]&&hypot(r.x,r.z)<700).sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z)),dead=o.dead??H.length-2,W=[];
      H.forEach((h,i)=>{let p=S[i%S.length],w='woods';
        if(i==1&&B[0]){const b=B[0];p=toW(b,.4,-b.S?0:-1.2);w=b.t}else if(i==2&&R.length){p=R[floor(random()*R.length)];w='river'}else if(i==4&&B[1]){p=toW(B[1],-.6,.8);w=B[1].t}else if(i==5){const q=H[3].pos;p=[q[0]+1.3,q[2]+.5];w='beside'}else if(i==6&&R.length>1){p=R[floor(random()*R.length)];w='river'}
        put(h,p[0],p[1]);W.push(w)});
      M.forEach((m,i)=>{const h=H[(i*3)%H.length].pos;let x=h[0]+4,z=h[2]+3;const q=S[20+i]||[x,z];put(m,q[0],q[1])});
      for(const e of G.ents){const a=[-4+e.id%5,e.id%7],n=30,T=[];for(let i=0;i<=n;i++){const u=i/n;T.push([round(lerp(a[0],e.pos[0],u)+sin(u*9+e.id)*26*sin(PI*u)),round(lerp(a[1],e.pos[2],u)+cos(u*7+e.id*2)*26*sin(PI*u))])}e.trail=T;e.p0=T[0]}
      for(let i=0;i<20;i++){T0+=1/30;logic(1/30)}
      const m=M[0],K=['shot','torn','claw','head','arm','leg','fell','left'];
      H.slice(0,dead).forEach((h,i)=>{const k=o.how||K[i%K.length];h.killer=m.id;h.lastMon=m.id;h.dhow=k;
        if(o.over===i){const a=random()*TAU,c=cos(a),s=sin(a),q=rimBy(c*WORLD_R,s*WORLD_R),r=WORLD_R-q.j+2.2;h.dhow='over';h.pos=[c*r,rimBy(c*r,s*r).y-1,s*r];h.vel=[c*3,-4,s*3];h.ground=false;h.yaw=h.look=atan2(c,s);h.rig.first=1;const T=h.trail,L=T[T.length-1];for(let u=1;u<=8;u++)T.push([round(lerp(L[0],c*r,u/8)),round(lerp(L[1],s*r,u/8))]);for(let i=0;i<90&&h.state!='dead';i++){T0+=1/30;logic(1/30)}return}
        if(k=='shot')shotPerson(h,'torso',300,H[H.length-1]);
        else if(k=='torn'){h.torn=[0,-.02,0];killH(h,'half',-1);h.torn=[0,-.02,0];h.tornG=1;emit('blood',{p:h.pos,r:1})}
        else if(k=='claw'){h.fallK=[2.4,.3,1.2];h.vel=[3,1.4,1];blowTo(h,400,m,'claw')}
        else if(k=='head'){h.headless=1;emit('gib',{id:h.id,part:'head',p:[...h.pos],d:[1.4,2.5,-1]});killH(h,'head',-1);emit('blood',{p:h.pos,r:.9})}
        else if(k=='arm'){wound(h,i%2);killH(h,'bled')}
        else if(k=='leg'){wound(h,2+i%2);killH(h,'bled')}
        else if(k=='left')lvDropHum(h),h.left=1;
        else killH(h,'fell',1)});
      if(o.mdead)for(const x of M){x.life=0;setState(x,'dead');x.deadT=0;x.deadDir=1}
      /* (with every monster dead the game ends the night by itself: on a slow computer its 5.5 s of real time run out in here, and
         the sunrise would start before the test asks for it, with a result of its own) */
      for(let i=0;i<(o.wait??30);i++){T0+=1/30;if(G.winner)G.endAt=performance.now();logic(1/30)}
      return JSON.stringify(H.map((h,i)=>[h.name,W[i],h.dhow||'alive']))},
    over(w){endGame(w);for(let i=0;i<165;i++){T0+=1/30;G.endAt=performance.now();logic(1/30)}if(G.phase=='play'){G.shown=1;showEnd()}return G.phase},
    /* through the sunrise without drawing it */
    rise(n=500){for(let i=0;i<n&&G.phase=='rise';i++){T0+=1/30;logic(1/30);stageCam(1/30)}return G.phase},
    /* how everything lies: joints and bones in mm */
    /* (those still alive breathe by each page's own clock: compared with the breath let out) */
    lie(){for(const e of G.ents)if(e.kept&&e.brA)keptBreath(e,0);return JSON.stringify({E:G.ents.filter(e=>!e.out).map(e=>({i:e.id,s:e.state,p:e.pos.map(v=>round(v*1e3)),b:e.rig.rag&&e.state!='ok'?[0,2,4,6,7,9,10,12,13,15,16].flatMap(b=>[0,1,2,4,5,6,12,13,14].map(k=>round(e.rig.B[b*16+k]*1e3))):0})),P:G.gibs.map(g=>[g.only,...[KEPT_GIB[g.gib=='head'?'head':g.only][0]].flatMap(b=>[0,1,2,4,5,6,12,13,14].map(k=>round(g.rig.B[b*16+k]*1e3)))]),B:G.blood.map(b=>[...b.p,b.r].map(v=>round(v*100)))})}};
  return 0})()`;
