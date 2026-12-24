// For the tests of Objectives (test-missions, test-mode-rules, test-modes): one place from beginning to end, by hand: the
// work there if there is any, its sample case taken, carried to the drop zone and put down.
export const BRING = `globalThis.bring=(e,i)=>{const S=jobsOf(),x=S.T[i],at=p=>{e.state='ok';e.life=100;e.pos=[p[0],p[1]+.02,p[2]];e.vel=[0,0,0]};if(!smpOut(x,i)){at(x.p);jobDo(e,i)}at(smpPos(x,i));smpTake(e,i);const had=loadOf(e);at(S.Z);smpPut(e);smpStep(S);return had};0`;
