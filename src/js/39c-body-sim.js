/* ===== What a person's body and wits do in the woods (docs/work/body-build.md) =====
   The numbers live in 39-stats (BODY_K, FEAT_K); these are the small helpers the simulation, the AI, the camera and the
   aim dot share, so that a person's size and nerve mean the same thing everywhere.
   Size: sizeOf(e) is the true height (1 = 1.76 m). Anything measured on a standing person (eyes, chest, the top of the
   head, a step they can take) is that height times their size. */
const statOf=(e,k)=>e.mon?1:heroStatsOf(e)[k].total/100;
/* heads vary far less than heights do: a short grown-up's is large for the body, a tall one's small. Without this a very
   short person would look like a photograph of an average one held further away (11-rig scales the head bone) */
const headScale=e=>e.mon||!e.ap?1:clamp(pow(e.ap.h||1,-.4),.93,1.085);
/* where a person's eyes and gun are above their feet; the camera, the aim dot and the shot itself must agree */
const eyeY=(e,y=1.6)=>y*sizeOf(e);
/* how far their hands and what they hold get, compared with an average person */
const reachOf=e=>statOf(e,'reach');
/* walking, crouching and crawling follow running speed, but less */
const paceOf=e=>e.mon?1:1+(bodyMul(e.ap).speed*(1+featOf(e.ap,'sp')*FEAT_K.sp)-1)*.7;
/* the first steps: a feat in Speed starts quicker, a heavy build slower */
const startOf=e=>e.mon?1:(1-.06*bodyOf(e.ap).b)*(1+.05*featOf(e.ap,'sp'));
/* breath comes back in step with how much of it there is, so everyone is rested after the same time */
const restOf=e=>e.mon?1:statOf(e,'stamina');
/* tough people bleed out slower */
const bleedOf=e=>e.mon?1:1/(1+.06*featOf(e.ap,'tg'));
/* careful work (bandages, lighting a torch or a fire, repairs, loading a gun): how much faster than average the hands
   are. CAREFUL: the kinds of holding Use that count as such (sitting down or unslinging a gun does not) */
const CAREFUL=new Set(['treat','self','relight','lightit','kindle','mode','setup','mkfire']);
const handsOf=(e,k)=>e.mon||k&&!CAREFUL.has(k)?1:statOf(e,'hands');
/* how much of a fright sticks: the calm take less of it */
const scareK=e=>e.mon?1:1/statOf(e,'calm');
/* how scared a person is at this moment, 0 (not at all) to 1: the creature close by, being alone, being hurt; wits
   steady it. It is what makes hands shake: shots stray and the view trembles while aiming (40-sim fire, 85) */
function scaredOf(e){
 if(e.mon||!alive(e))return 0;
 let s=0;
 for(const m of monsters()){if(!alive(m)||!monShown(m))continue;const d=dist(m.pos,e.pos);if(d<30)s=max(s,smooth(30,5,d)*(m.state=='down'?.4:1))}
 if(!s)return 0;
 if(!hunters().some(o=>o!==e&&alive(o)&&dist2(o.pos,e.pos)<12))s*=1.25;
 s*=1+.4*clamp(1-e.life/max(1,maxLife(e)));
 return clamp(s*.6*scareK(e));
}
/* how far a scared person's shot can stray, on top of the gun's own (radians, half the spread) */
const shakeAim=e=>.028*scaredOf(e);
