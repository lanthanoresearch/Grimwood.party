/* Characters: sculpted from distance fields, skinned, then driven by foot-planting IK (no canned walk cycle) */
const BN=18,MK=1.42;/* monster is sculpted at 2.45 m and lives at 1.42x: about twice a person */
const HJ={pel:[0,.96,0],spi:[0,1.08,-.005],che:[0,1.28,-.01],nec:[0,1.5,-.02],hea:[0,1.585,0],shL:[.185,1.44,-.015],elL:[.335,1.19,-.025],wrL:[.45,.965,.015],haL:[.488,.89,.028],hiL:[.095,.93,0],knL:[.105,.505,.02],anL:[.112,.095,-.02],baL:[.12,.028,.115]};
const HUG=.6;const MJ={pel:[0,1.08,0],spi:[0,1.26,-.02],che:[0,1.58,-.04],nec:[0,1.93,.03],hea:[0,2.02,.16],shL:[.43,1.82,-.03],elL:[.68,1.23,-.09],wrL:[.83,.60,.02],haL:[.88,.43,.05],hiL:[.185,1.05,0],knL:[.25,.60,.14],anL:[.25,.23,-.10],baL:[.26,.05,.10]};
for(const J of[HJ,MJ])for(const k of Object.keys(J))if(k.endsWith('L'))J[k.slice(0,-1)+'R']=[-J[k][0],J[k][1],J[k][2]];
/* bones: 0 pel 1 spi 2 che 3 nec 4 hea | 5 uaL 6 faL 7 haL | 8 9 10 R | 11 thL 12 shL 13 ftL | 14 15 16 R | 17 jaw */
function prims(){const p=[],c=(a,b,ra,rb,bone,mat,k=.03,o={})=>{p.push({a,b,ra,rb,bone,mat,k,...o})},m=(a,b,ra,rb,bone,mat,k,o)=>{c(a,b,ra,rb,bone,mat,k,o);const f=v=>[-v[0],v[1],v[2]];c(f(a),f(b),ra,rb,bone>=11&&bone<17||bone>=5&&bone<11?bone+3:bone,mat,k,o)};return{p,c,m}}
/* mats: 0 skin 1 jacket 2 pants 3 boots 4 glove 5 hat 6 hair 7 shirt 8 eye 9 belt 10 lips 11 tooth/claw 12 dark flesh */
function humanBody(){const{p,c,m}=prims(),J=HJ;const z7=[1,1,.72];
 c([0,.94,0],[0,1.0,0],.15,.15,0,2,.04,{s:[1,1,.74]});m(J.hiL,J.knL,.089,.062,11,2,.035);m(J.knL,[.112,.16,-.018],.06,.052,12,2,.02);m([.108,.33,-.025],[.11,.42,-.02],.045,.052,12,2,.03);m([.112,.19,-.018],[.112,.17,-.018],.062,.064,12,2,.015);
 m([.112,.2,-.02],[.112,.07,-.022],.049,.049,13,3,.004);m([.112,.05,-.045],[.118,.045,.1],.044,.043,13,3,.03,{s:[1,.95,1]});m([.12,.04,.1],[.122,.034,.165],.045,.034,13,3,.03);m([.112,.012,-.055],[.122,.012,.17],.044,.042,13,9,.004,{s:[1.04,.45,1]});
 c([0,.99,0],[0,1.02,0],.157,.157,0,9,.006,{s:[1,1,.76]});
 c([0,1.0,0],[0,1.2,0],.168,.158,1,1,.01,{s:z7});c([0,1.18,-.005],[0,1.4,-.01],.162,.178,2,1,.05,{s:[1,1,.7]});m([.06,1.36,.045],[.1,1.33,.04],.07,.06,2,1,.05);m([.08,1.38,-.07],[.1,1.3,-.06],.06,.06,2,1,.05);
 c([0,1.0,0],[0,.955,0],.176,.184,0,1,.02,{s:z7});m([.04,1.475,-.02],J.shL,.058,.07,2,1,.06);m(J.shL,J.elL,.075,.059,5,1,.035);m(J.elL,[.437,.99,.01],.059,.047,6,1,.025);m([.43,1.005,.007],[.443,.98,.013],.046,.047,6,1,.008);
 c([0,1.455,-.03],[0,1.52,-.018],.085,.072,2,1,.02,{s:[1,1,.95]});c([0,1.49,-.01],[0,1.6,.0],.052,.05,3,0,.008);m([.045,1.5,.048],[.03,1.43,.095],.016,.014,2,7,.012);c([0,1.46,.085],[0,1.0,.118],.006,.006,2,9,.008);
 m([.07,1.12,.105],[.11,1.12,.09],.03,.03,1,1,.012,{s:[1,1.3,.6]});
 /* fist around Z axis */const h=J.haL;m(J.wrL,[.474,.918,.02],.031,.034,7,4,.015);m([.478,.91,-.012],[.482,.903,.05],.026,.024,7,4,.02);
 for(let i=0;i<4;i++){const z=-.02+i*.0215;m([.503,.893,z],[.517,.866,z],.0125,.012,7,4,.006);m([.517,.866,z],[.497,.852,z],.012,.0115,7,4,.004);m([.497,.852,z],[.478,.866,z],.0112,.011,7,4,.004)}
 m([.468,.905,.052],[.468,.872,.062],.0145,.013,7,4,.01);m([.468,.872,.062],[.49,.853,.055],.013,.0115,7,4,.005);return p}
function humanHead(A){const{p,c,m}=prims(),H=4,v=-1,fc=A.f|0,ht=A.hat|0,hr=A.hair|0,bd=A.beard|0,cover=ht==3;
 c([0,1.5,-.014],[0,1.615,-.004],.051,.049,3,0,.02);
 /* skull, face wedge, jaw, chin */c([0,1.722,-.022],[0,1.716,-.028],.087,.085,H,0,.03,{s:[.85,1.03,1.06]});c([0,1.742,.012],[0,1.735,.02],.066,.064,H,0,.03,{s:[.94,.9,1]});c([0,1.668,.026],[0,1.645,.034],.057,.050,H,0,.035,{s:[.93,1,1.02]});m([.052,1.645,.0],[.018,1.612,.062],.017,.0155,H,0,.032);c([-.008,1.611,.073],[.008,1.611,.073],.0155,.0155,H,0,.022);
 /* cheekbones, brow, sockets */m([.043,1.677,.056],[.055,1.684,.024],.0165,.015,H,0,.028);m([.012,1.7165,.083],[.044,1.7205,.066],.0105,.0095,H,0,.02);m([.0325,1.7,.101],[.034,1.699,.099],.0185,.0185,H,0,.016,{sub:1});
 m([.0315,1.6985,.0665],[.0315,1.6985,.0665],.0135,.0135,H,0,.002);m([.0195,1.7068,.0765],[.0455,1.7045,.0675],.0038,.0034,H,0,.005);m([.0215,1.6905,.0765],[.0435,1.691,.0685],.0032,.003,H,0,.006);
 /* nose */c([0,1.711,.084],[0,1.6835,.1055],.0078,.0105,H,0,.012);c([0,1.6765,.1045],[0,1.6735,.1005],.0112,.0095,H,0,.007);m([.0115,1.6725,.0915],[.0115,1.6715,.089],.0082,.0078,H,0,.007);m([.006,1.6655,.0985],[.0068,1.667,.095],.0031,.003,H,12,.003,{sub:1});
 /* mouth */m([0,1.6495,.0915],[.0215,1.6455,.0785],.0056,.0032,H,0,.006);m([0,1.6375,.0905],[.0185,1.6405,.079],.0064,.0036,H,0,.006);m([0,1.6432,.0985],[.023,1.6428,.084],.0013,.0011,H,0,.003,{sub:1});c([0,1.659,.0985],[0,1.654,.0965],.003,.0025,H,0,.006,{sub:1});m([.02,1.6625,.089],[.032,1.645,.072],.0022,.002,H,0,.01,{sub:1});
 m([.0795,1.699,-.008],[.0805,1.6745,-.003],.0165,.0105,H,0,.006,{s:[.42,1,.82]});m([.087,1.694,.0],[.087,1.684,.0],.006,.005,H,0,.004,{sub:1});
 if(!A.scarfOff){c([0,1.515,-.022],[0,1.545,-.016],.079,.069,3,7,.004,{s:[1,1,1.02]});c([.03,1.535,.05],[.045,1.45,.098],.02,.026,3,7,.015,{s:[1,1,.6]})}
 /* hair */if(ht!=3&&fc!=4&&fc!=9){const cap=ht==1||ht==2||ht>=4;if(hr==1||hr==2||hr==5){c([0,1.69,-.06],[0,1.66,-.065],.062,.054,H,6,.015);m([.0745,1.7,-.022],[.0745,1.676,-.018],.013,.01,H,6,.01)}
  if(hr==1&&!cap)c([0,1.734,-.022],[0,1.728,-.03],.0905,.0885,H,6,.004,{s:[.88,1.02,1.05]});if(hr==2&&!cap){c([0,1.738,-.024],[0,1.732,-.032],.095,.093,H,6,.006,{s:[.9,1.04,1.04]});m([.0,1.797,.03],[.06,1.765,.045],.021,.016,H,6,.02);c([-.04,1.80,-.01],[.045,1.795,.0],.026,.02,H,6,.02)}
  if(hr==5&&!cap){c([0,1.74,-.026],[0,1.734,-.034],.097,.095,H,6,.006,{s:[.92,1.04,1.04]});for(let i=0;i<9;i++){const a=i*2.4,x=cos(a)*.055,z=sin(a)*.06-.02;c([x,1.79,z],[x*1.5+.01,1.815+.012*sin(i*3),z*1.3+.01],.02,.006,H,6,.012)}m([.02,1.785,.06],[.04,1.75,.083],.017,.007,H,6,.012)}
  if(hr==3||hr==4){if(!cap){c([0,1.74,-.028],[0,1.732,-.034],.0945,.094,H,6,.006,{s:[.91,1.02,1.03]});m([.0,1.795,.02],[.066,1.748,.03],.02,.018,H,6,.02)}m([.074,1.735,.01],[.077,hr==3?1.60:1.66,-.012],.0165,.018,H,6,.02);if(hr==3){m([.06,1.70,-.06],[.066,1.50,-.07],.032,.022,H,6,.03);c([0,1.70,-.095],[0,1.48,-.105],.045,.03,H,6,.03)}else{c([0,1.72,-.1],[0,1.64,-.108],.03,.026,H,6,.02);c([0,1.64,-.108],[.012,1.45,-.125],.024,.012,H,6,.02)}}}
 if(bd&&fc!=4&&fc!=9&&fc!=2&&fc!=3){if(bd==1){m([0,1.6575,.0955],[.021,1.6525,.084],.0052,.0045,H,6,.004)}else{m([.066,1.66,.012],[.028,1.617,.062],.0165,.0185,H,6,.012);c([0,1.606,.073],[0,1.622,.080],.021,.0155,H,6,.012);m([0,1.657,.0945],[.021,1.6525,.084],.0052,.0045,H,6,.004);m([.022,1.65,.084],[.028,1.625,.073],.007,.009,H,6,.008);if(bd==3)c([0,1.6,.066],[0,1.53,.06],.032,.012,H,6,.02)}}
 /* faces */
 const band=()=>{c([0,1.655,.036],[0,1.611,.036],.0655,.0605,H,7,.006,{s:[1,.55,1.12]});c([0,1.677,.082],[0,1.664,.087],.0225,.028,H,7,.014);c([0,1.618,.07],[0,1.548,.07],.034,.012,H,7,.02);m([.0,1.668,-.1],[.028,1.645,-.115],.013,.008,H,7,.006);m([.06,1.668,.03],[.02,1.668,-.098],.0165,.012,H,7,.006);m([.03,1.655,.092],[.052,1.625,.06],.0035,.003,H,7,.008)};
 if(fc==1||fc==8)band();
 if(fc==2){/* goalie mask: a hard shell with eye holes, straps */c([0,1.712,.028],[0,1.645,.034],.083,.062,H,13,.004,{s:[.93,1.06,1.06]});c([0,1.69,.103],[0,1.66,.108],.012,.013,H,13,.02);m([.0325,1.7,.125],[.0335,1.6985,.08],.0155,.0165,H,12,.003,{sub:1,s:[1.08,.8,1]});c([0,1.66,-.02],[0,1.74,-.02],.088,.09,H,14,.002,{s:[.91,.09,1.02]})}
 if(fc==3){/* gas mask */c([0,1.705,.03],[0,1.64,.04],.081,.066,H,14,.006,{s:[.93,1,1.02]});m([.0335,1.702,.098],[.0345,1.7015,.106],.0265,.0265,H,14,.004);m([.0335,1.702,.110],[.0335,1.702,.110],.0215,.0215,H,12,.001,{s:[1,1,.32]});c([0,1.645,.09],[0,1.628,.135],.032,.026,H,14,.014);m([.046,1.632,.085],[.092,1.612,.112],.026,.03,H,14,.01);m([.085,1.615,.109],[.105,1.606,.117],.0335,.0335,H,15,.002);c([0,1.70,-.02],[0,1.70,-.02],.0935,.0935,H,14,.002,{s:[.91,.12,1.05]})}
 if(fc==4){/* balaclava */const n4=p.length;c([0,1.724,-.016],[0,1.655,.006],.0935,.074,H,5,.01,{shell:1,s:[.885,1.03,1.05]});c([0,1.672,.07],[0,1.64,.068],.034,.034,H,5,.03,{shell:1});c([0,1.6,-.01],[0,1.53,-.015],.063,.072,H,5,.02);c([-.034,1.699,.094],[.034,1.699,.094],.0185,.0185,H,0,.004,{sub:1,open:1,s:[1,.78,1.5]});p.unshift(...p.splice(n4))}
 if(fc==5||fc==6||fc==8){const r=fc==5?.0215:.0235;m([.0335,1.6985,.0965],[.0335,1.6985,.0965],r,r,H,12,.001,{s:[1,.82,.16]});m([.0145,1.7155,.0965],[.053,1.7155,.093],.0026,.0026,H,11,.001);m([.056,1.706,.092],[.083,1.704,.002],.0026,.0026,H,11,.001);m([0,1.704,.101],[.014,1.706,.099],.0026,.0026,H,11,.001)}
 if(fc==7){/* goggles */m([.0335,1.701,.082],[.0345,1.7,.104],.0275,.0265,H,14,.004);m([.0335,1.701,.106],[.0335,1.701,.106],.0225,.0225,H,12,.001,{s:[1,1,.3]});c([0,1.703,-.018],[0,1.703,-.018],.0945,.0945,H,9,.002,{s:[.9,.12,1.06]})}
 if(fc==9){/* sack with eye holes, tied at the neck */c([0,1.735,-.014],[0,1.63,.004],.108,.094,H,14,.012,{s:[.95,1.05,1.06]});c([0,1.60,.0],[0,1.545,-.005],.085,.07,H,14,.02);c([.03,1.83,-.02],[.05,1.85,-.03],.025,.012,H,14,.02);m([.034,1.704,.13],[.034,1.702,.08],.0135,.0145,H,12,.002,{sub:1});c([0,1.555,-.006],[0,1.555,-.006],.0745,.0745,H,9,.002,{s:[1,.13,1]})}
 /* hats */const big=fc==9?1.12:1;
 if(ht==1){c([0,1.742,-.010],[0,1.770,-.022],.099*big,.088*big,H,5,.004,{s:[.9,1,1.04]});c([0,1.732,-.018],[0,1.744,-.012],.1045*big,.1045*big,H,5,.006,{s:[.9,.35,1.04]})}
 if(ht==2||ht==8){const back=ht==8?-1:1;c([0,1.748,-.010],[0,1.766,-.018],.098*big,.088*big,H,5,.004,{s:[.9,1,1.04]});c([0,1.748,back*.066-.01],[0,1.738,back*.142-.01],.061,.05,H,5,.01,{s:[1.05,.12,1]})}
 if(ht==4){c([0,1.765,-.014],[0,1.805,-.016],.094*big,.076*big,H,5,.006,{s:[.9,1,1.06]});c([0,1.752,-.012],[0,1.752,-.012],.165,.165,H,5,.012,{s:[.95,.075,1.06]});c([0,1.768,-.014],[0,1.768,-.014],.0985*big,.0985*big,H,9,.002,{s:[.9,.14,1.06]})}
 if(ht==5){c([0,1.748,-.012],[0,1.768,-.02],.103*big,.094*big,H,5,.006,{s:[.9,1,1.04]});c([-.03,1.752,.082],[.03,1.752,.082],.03,.03,H,6,.01,{s:[1.3,1,.6]});m([.083,1.735,-.004],[.088,1.635,.006],.03,.026,H,6,.02,{s:[.55,1,1]});c([0,1.71,-.095],[0,1.66,-.095],.045,.04,H,6,.02)}
 if(ht==6){c([0,1.765,-.012],[0,1.772,-.014],.107*big,.104*big,H,15,.004,{s:[.9,.92,1.1]});c([0,1.748,.0],[0,1.748,.0],.122,.122,H,15,.004,{s:[.9,.07,1.16]});c([0,1.85,-.07],[0,1.855,.05],.014,.014,H,15,.01);c([0,1.79,.098],[0,1.79,.122],.021,.024,H,11,.003)}
 if(ht==7){c([0,1.762,-.012],[0,1.79,-.014],.1*big,.088*big,H,5,.006,{s:[.9,.9,1.05]});c([0,1.755,-.01],[0,1.72,-.008],.108,.135,H,5,.006,{s:[.93,.4,1.04]})}
 if(ht==3){const n=p.length;c([0,1.72,-.03],[0,1.70,-.035],.113*big,.111*big,H,1,.004,{shell:1,s:[.93,1.06,1.06]});c([0,1.66,-.03],[0,1.54,-.03],.092,.11,H,1,.03,{shell:1});c([0,1.69,.115],[0,1.59,.115],fc==3||fc==9?.092:.078,.074,H,1,.012,{sub:1,open:1,s:[.97,fc==2||fc==9?.8:.66,1.5]});const hd=p.splice(n);p.unshift(...hd)}
 return p}
function monsterBody(){const{p,c,m}=prims(),J=MJ;
 c([0,1.06,0],[0,1.16,-.02],.19,.19,0,0,.08,{s:[1.2,1,.95]});c([0,1.2,.01],[0,1.42,.02],.205,.225,1,0,.09,{s:[1.1,1,.95]});c([0,1.5,-.02],[0,1.76,-.05],.27,.30,2,0,.1,{s:[1.2,1,.92]});
 for(let i=0;i<3;i++)m([.05,1.2+i*.1,.205+i*.012],[.11,1.21+i*.1,.19+i*.012],.05,.045,1,0,.02);
 m([.11,1.66,.21],[.31,1.76,.13],.125,.11,2,0,.04);m([.2,1.36,-.1],[.36,1.68,-.1],.10,.15,2,0,.08);m([.08,1.95,-.06],[.34,1.9,-.06],.14,.15,2,0,.08);m([.1,1.8,-.2],[.28,1.6,-.2],.1,.1,2,0,.07);
 for(let i=0;i<9;i++){const y=1.15+i*.095,z=-.19-.11*sin(min(1,i/6)*PI*.5)+(i>6?(i-6)*.05:0);c([0,y,z],[0,y+.01,z-.035],.04,.018,i<2?1:2,0,.03)}
 m(J.shL,[.46,1.80,-.03],.185,.18,5,0,.07);m([.45,1.78,-.03],[.60,1.42,-.06],.15,.135,5,0,.06);m([.52,1.62,.04],[.60,1.42,.0],.095,.09,5,0,.05);m([.53,1.62,-.12],[.63,1.36,-.15],.10,.08,5,0,.05);m([.60,1.42,-.06],J.elL,.125,.11,5,0,.05);m([.70,1.24,-.16],[.70,1.24,-.16],.05,.05,6,0,.04);
 m(J.elL,[.735,1.02,-.04],.125,.155,6,0,.05);m([.74,1.06,.04],[.78,.84,.03],.10,.08,6,0,.05);m([.735,1.02,-.04],J.wrL,.15,.088,6,0,.05);for(let i=0;i<3;i++)m([.70+i*.035,1.08,.07-i*.09],[.80,.68,.05-i*.045],.028,.018,6,0,.03);
 m(J.wrL,J.haL,.092,.10,7,0,.04,{});m([.87,.43,-.02],[.88,.41,.14],.06,.058,7,0,.03);for(let i=0;i<4;i++){const z=-.045+i*.066,f=i==0?.85:1,a=[.885,.41,z],b=[.925,.29*1,z+(i-1.5)*.012+.02],d=[.905,.19+(i==0?.03:0),z+(i-1.5)*.02+.05],e=[.875,.09+(i==0?.03:0),z+(i-1.5)*.022+.085];m(a,b,.039*f,.034*f,7,0,.015);m(b,d,.035*f,.028*f,7,0,.008);m(d,e,.026*f,.0016,7,11,.004)}m([.84,.50,.10],[.82,.37,.19],.042,.033,7,0,.02);m([.82,.37,.19],[.80,.26,.235],.028,.0016,7,11,.004);
 m(J.hiL,[.225,.82,.07],.165,.135,11,0,.08);m([.21,.9,-.08],[.23,.75,-.02],.10,.08,11,0,.06);m([.225,.82,.07],J.knL,.135,.085,11,0,.05);m([.25,.61,.2],[.25,.59,.2],.045,.045,11,0,.03);m(J.knL,[.255,.43,-.02],.085,.095,12,0,.03);m([.255,.43,-.02],J.anL,.09,.052,12,0,.04);
 m([.25,.24,-.15],[.25,.2,-.13],.05,.05,13,0,.03);m(J.anL,[.26,.08,.06],.055,.062,13,0,.03);for(let i=0;i<4;i++){const x=.2+i*.04,q=(i-1.5)*.024;m([x,.06,.08],[x+q,.04,.19],.036,.026,13,0,.018);m([x+q,.04,.19],[x+q*1.3,.012,.26],.021,.002,13,11,.004)}
 c([0,1.82,-.04],J.hea,.17,.125,2,0,.08);return p}
function monsterHead(){const{p,c,m}=prims(),H=4,W=17;
 c([0,2.0,-.02],[0,2.17,.03],.11,.085,3,0,.04);m([.04,2.33,.05],[.09,2.28,.02],.03,.035,H,0,.04);
 c([0,2.29,.05],[0,2.27,.13],.098,.085,H,0,.05,{s:[.84,1,1.1]});c([0,2.235,.17],[0,2.2,.29],.062,.042,H,0,.05,{s:[.95,.9,1]});m([.03,2.292,.19],[.082,2.275,.12],.03,.028,H,0,.025);m([.062,2.22,.14],[.06,2.2,.07],.02,.024,H,0,.03);
 m([.045,2.252,.222],[.047,2.252,.215],.024,.026,H,12,.012,{sub:1});m([.044,2.251,.192],[.044,2.251,.192],.0145,.0145,H,8,.001);m([.012,2.222,.325],[.014,2.215,.315],.008,.009,H,12,.006,{sub:1});
 c([0,2.165,.19],[0,2.15,.27],.034,.028,H,12,.02,{sub:1});
 m([.05,2.175,.09],[.043,2.09,.15],.02,.018,W,0,.02);m([.043,2.09,.15],[.018,2.06,.285],.018,.014,W,0,.02);c([0,2.062,.285],[0,2.065,.28],.018,.018,W,0,.015);c([0,2.085,.15],[0,2.07,.25],.026,.018,W,12,.015);
 for(let i=0;i<7;i++){const t=i/6,x=.009+.038*t,z=.318-.15*t,l=(i%2?.032:.05)*(1-t*.45);m([x,2.178+.004*t,z],[x*.95,2.178-l,z+.004],.0052,.0007,H,11,.003);const z2=.288-.13*t,l2=(i%2?.04:.027)*(1-t*.4);m([.006+.034*t,2.075+.016*t,z2],[.006+.033*t,2.075+.016*t+l2,z2+.004],.0048,.0007,W,11,.003)}
 
 m([.08,2.27,.04],[.125,2.31,-.04],.018,.004,H,0,.01,{s:[.5,1,1]});const h=MJ.hea,f=1.24,t=v=>[(v[0])*f+h[0],(v[1]-2.2)*f+h[1],(v[2]-.09)*f+h[2]];const zz=v=>v[2]>.165?[v[0]*(1+min(.22,(v[2]-.165)*1.6)),v[1],.165+(v[2]-.165)*.6]:v;for(const q of p){q.a=zz(q.a);q.b=zz(q.b);if(q.mat==11)q.ra*=1.35;q.a=t(q.a);q.b=t(q.b);q.ra*=f;q.rb*=f;q.k*=f}return p}
function skinMesh(pr,res,split=0){let[v,ix]=nets(pr,res);const n=v.length,B=new ArrayBuffer(n*28),f=new Float32Array(B),i8=new Int8Array(B),u8=new Uint8Array(B);const op=pr.find(q=>q.open),add_=pr.filter(q=>!q.sub),w=new Float32Array(BN);
 for(let i=0;i<n;i++){const p=v[i],N=sdN(pr,p);let best=9,mat=0;w.fill(9);for(const q of add_){let d=sdPrim(q,p[0],p[1],p[2]);if(q.shell)d=sdPrim(op,p[0],p[1],p[2])<.004?9:abs(d);if(d<best){best=d;mat=q.mat}if(d<w[q.bone])w[q.bone]=d}
  for(const q of pr)if(q.sub&&q.mat==12&&sdPrim(q,p[0],p[1],p[2])<.004)mat=12;
  const s=[];for(let k=0;k<BN;k++)if(w[k]<9)s.push([exp(-(w[k]-best)/.016),k]);s.sort((a,b)=>b[0]-a[0]);let t=0;for(let k=0;k<4;k++)t+=s[k]?s[k][0]:0;
  /* cloth folds: long drags across the body, bunching at joints */if(mat==1||mat==2){const q=mat==1?1:.85;const F=(x,y,z)=>{const t=n3(x*7+3,y*13+z*5,z*9)*.6+n3(x*15,y*26+x*9,z*17+5)*.4;const j=exp(-(((abs(x)-.335)/.05)**2)-((y-1.19)/.07)**2)+exp(-(((y-.5)/.09)**2))*(mat==2?1:0)+exp(-(((y-.24)/.07)**2))*(mat==2?1:0)+.6*exp(-(((y-1.02)/.06)**2))*(mat==1?1:0);return(.0048*t+.0055*j*sin((y*1+abs(x)*.6)*150+n3(x*9,y*9,z*9)*5))*q};const d0=F(...p),e=.004,G_=[F(p[0]+e,p[1],p[2])-d0,F(p[0],p[1]+e,p[2])-d0,F(p[0],p[1],p[2]+e)-d0];const gn=dot(G_,N);const M_=norm([0,1,2].map(k=>N[k]-(G_[k]-gn*N[k])/e*.9));for(let k=0;k<3;k++){p[k]+=N[k]*d0;N[k]=M_[k]}}
  const ao=clamp(.35+.65*sdAll(pr,p[0]+N[0]*.045,p[1]+N[1]*.045,p[2]+N[2]*.045)/.045);
  f[i*7]=p[0];f[i*7+1]=p[1];f[i*7+2]=p[2];const o=i*28;for(let k=0;k<3;k++)i8[o+12+k]=N[k]*127;u8[o+15]=ao*255;u8[o+16]=mat;let sum=0;for(let k=0;k<4;k++){const q=s[k]?round(s[k][0]/t*255):0;u8[o+20+k]=q;sum+=q;u8[o+24+k]=s[k]?s[k][1]:0}u8[o+20]+=255-sum}
 const mk=B=>{const va=gl.createVertexArray();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,B,gl.STATIC_DRAW);const at=(l,s,t,nn,o)=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,t,nn,28,o)};at(0,3,gl.FLOAT,false,0);at(1,4,gl.BYTE,true,12);at(2,1,gl.UNSIGNED_BYTE,false,16);at(7,4,gl.UNSIGNED_BYTE,true,20);gl.enableVertexAttribArray(8);gl.vertexAttribIPointer(8,4,gl.UNSIGNED_BYTE,28,24);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(ix),gl.STATIC_DRAW);gl.bindVertexArray(null);return va};const va=mk(B);let cut=0;if(split){/* the same body in two halves that no longer share bones */const C=B.slice(0),c8=new Uint8Array(C);for(let i=0;i<n;i++)for(let k=0;k<4;k++){const o=i*28+24+k;if(v[i][1]<split){if(c8[o]==1||c8[o]==2)c8[o]=0}else if(c8[o]==0)c8[o]=1}const J_=[];for(let i=0;i<ix.length;i+=3){const g=[ix[i],ix[i+1],ix[i+2]],tr=g.map(j=>u8[j*28+24]<3?(v[j][1]<split?1:2):0);if(!(tr.includes(1)&&tr.includes(2)))J_.push(...g)}const full=ix;ix=J_;cut={va:mk(C),n:ix.length,t:gl.UNSIGNED_INT};ix=full}return{va,cut,n:ix.length,t:gl.UNSIGNED_INT,cpu:window.__T?{f,i8,u8,ix,n}:0}}
/* what a person looks like. Every field is a small number so it travels well */
const SKINC=[[.46,.31,.23],[.42,.27,.19],[.36,.22,.145],[.30,.175,.11],[.22,.125,.075],[.155,.085,.05],[.10,.055,.034],[.065,.038,.025]];
const HAIRC=[[.012,.01,.009],[.045,.028,.018],[.09,.05,.026],[.2,.13,.06],[.12,.045,.018],[.16,.15,.145],[.36,.34,.32],[.03,.07,.09]];
const CLOTH=[[.17,.030,.022],[.026,.042,.028],[.030,.055,.11],[.022,.030,.048],[.035,.085,.055],[.042,.038,.040],[.12,.075,.03],[.10,.10,.10],[.30,.28,.24],[.13,.05,.02],[.07,.025,.07],[.02,.02,.022]];
const TROU=[[.035,.05,.085],[.06,.05,.038],[.03,.035,.045],[.055,.047,.036],[.03,.03,.035],[.05,.055,.03],[.10,.085,.06],[.015,.015,.017]];
/* feats: 12 points over six things, 0 to 5 in each. Every point is a small nudge, never a different class of person */
const FEAT=[['sp','Speed'],['str','Strength'],['ey','Eyesight'],['tg','Toughness'],['sta','Stamina'],['ft','Footing']],FPTS=12;
const AP0={sp:2,str:2,ey:2,tg:2,sta:2,ft:2,st:0,b:0,h:1,sk:1,hair:2,hc:1,beard:0,f:1,hat:1,tc:5,top:1,c1:0,pc:0,bc:0};
const APN={st:['A torch','Nothing (you run faster)','A stick','A rock'],hair:['Shaved','Buzz cut','Short','Long','Ponytail','Messy'],beard:['None','Moustache','Beard','Long beard'],f:['Bare','Bandana','Hockey mask','Gas mask','Balaclava','Glasses','Sunglasses','Goggles','Bandana and shades','Sack'],hat:['None','Beanie','Cap','Hood','Wide brim','Trapper hat','Hard hat','Bucket hat','Cap, backwards'],top:['Work jacket','Flannel','Sweater','Camouflage']};
const APM={sk:8,hc:8,tc:12,c1:12,pc:8,bc:12};
function cleanAp(a){const o={...AP0};if(a&&typeof a=='object')for(const k in AP0){const v=+a[k];if(!isFinite(v))continue;o[k]=k=='b'?clamp(v,-1,1):k=='h'?clamp(v,.92,1.08):FEAT.some(f=>f[0]==k)?clamp(round(v),0,5):clamp(floor(v),0,(APN[k]?APN[k].length:APM[k])-1)}let n=FEAT.reduce((s,f)=>s+o[f[0]],0);for(const f of FEAT)while(n>FPTS&&o[f[0]]>0){o[f[0]]--;n--}return o}
const feat=(e,k)=>((e.ap||AP0)[k]??2)-2;/* -2 .. +3 */
function randAp(r=random){const i=n=>floor(r()*n),pk=a=>a[i(a.length)];const F_=[0,0,0,0,0,0];for(let n=0;n<FPTS;){const j=i(6);if(F_[j]<5){F_[j]++;n++}}return cleanAp({sp:F_[0],str:F_[1],ey:F_[2],tg:F_[3],sta:F_[4],ft:F_[5],st:pk([0,0,0,0,2,1]),b:(r()+r()-1)*.9,h:.95+r()*.1,sk:i(8),hair:i(6),hc:i(7),beard:pk([0,0,1,2,2,3]),f:pk([1,1,2,3,4,5,6,7,8,1]),hat:pk([0,1,1,2,3,4,5,7,8]),tc:i(12),top:i(4),c1:i(12),pc:i(8),bc:i(12)})}
const palCache=new Map();function palOf(A){const k=JSON.stringify(A);let p=palCache.get(k);if(p)return p;const t=mul(CLOTH[A.tc],.8);p=new Float32Array([...SKINC[A.sk],...CLOTH[A.c1],...TROU[A.pc],.05,.033,.022,.04,.034,.028,...t,...HAIRC[A.hc],...CLOTH[A.bc].map(v=>v*.75),.6,.6,.6,.03,.024,.02,.30,.11,.09,.5,.45,.35,.02,.01,.01,.42,.40,.36,...(A.f==9?[.17,.13,.08]:[.024,.026,.023]),...(A.hat==6?[.42,.27,.03]:[.12,.125,.11])]);palCache.set(k,p);return p}
const headCache=new Map();function headOf(A){const k=[A.f,A.hat,A.hair,A.beard].join();let m=headCache.get(k);if(!m){m=skinMesh(humanHead(A),Q===QUAL.high?.0044:Q===QUAL.med?.0050:.0064);headCache.set(k,m);if(headCache.size>24){const[f]=headCache.keys();if(f!=k){const o=headCache.get(f);gl.deleteVertexArray(o.va);headCache.delete(f)}}}return m}
/* ---- rig ---- */
const LIMB={5:['shL','elL'],6:['elL','wrL'],7:['wrL','haL'],8:['shR','elR'],9:['elR','wrR'],10:['wrR','haR'],11:['hiL','knL'],12:['knL','anL'],13:['anL','baL'],14:['hiR','knR'],15:['knR','anR'],16:['anR','baR']};
function ik(a,t,l1,l2,pole){let d=sub(t,a),D=len(d);const m=(l1+l2)*.998;if(D>m){d=mul(d,m/D);D=m}D=max(D,abs(l1-l2)+.02);const u=norm(d),c=clamp((l1*l1+D*D-l2*l2)/(2*l1*D),-1,1);let p=sub(pole,mul(u,dot(pole,u)));p=norm(p);return[add(a,add(mul(u,l1*c),mul(p,l1*sqrt(max(0,1-c*c))))),add(a,mul(u,D))]}
class Rig{constructor(mon){this.mon=mon;this.J=mon?MJ:HJ;const J=this.J;this.B=new Float32Array(BN*16);this.ph=random();this.sp=0;this.st=0;this.first=1;this.lean=0;this.roll=0;this.hy=null;this.down=0;this.held=0;this.crouch=0;this.quad=0;this.clk=random()*50;this.P={};
  this.ft=[0,1].map(()=>({p:[0,0,0],f:[0,0,0],s:-1,pit:0,yaw:0,y0:0}));this.hd=[0,1].map(()=>({p:[0,0,0],f:[0,0,0],s:-1}));
  const l=(a,b)=>dist(J[a],J[b]);this.l=[l('shL','elL'),l('elL','wrL'),l('hiL','knL'),l('knL','anL')];this.rb={};
  for(const k in LIMB){const[a,b]=LIMB[k];this.rb[k]=m3t(basis(sub(J[b],J[a]),k>=13&&(k-11)%3==2?[0,1,0]:[0,0,1]))}
  this.hb=m3t(basis([0,0,1],sub(J.haL,J.wrL)));this.hbR=m3t(basis([0,0,1],sub(J.haR,J.wrR)));this.ah=sub(J.anL,J.baL);this.offU=[0,0,0];this.offL=[0,0,0]}
 set(i,R,j,p){const b=this.B,o=i*16;b[o]=R[0];b[o+1]=R[1];b[o+2]=R[2];b[o+3]=0;b[o+4]=R[3];b[o+5]=R[4];b[o+6]=R[5];b[o+7]=0;b[o+8]=R[6];b[o+9]=R[7];b[o+10]=R[8];b[o+11]=0;const t=m3v(R,j);b[o+12]=p[0]-t[0];b[o+13]=p[1]-t[1];b[o+14]=p[2]-t[2];b[o+15]=1}
 update(e,dt,G){const k=this.k=this.mon?MK:(e.ap&&e.ap.h)||1;if(k==1){this.pose(e,dt,G);this.W=this.P;return}const i=1/k;const v=Object.create(e);v.pos=mul(e.pos,i);v.vel=mul(e.vel,i);if(e.tr)v.tr=e.tr*i;if(e.kp)v.kp=mul(e.kp,i);if(e.an){v.an={};for(const q in e.an)v.an[q]=mul(e.an[q],i)}if(e.hd2)v.hd2=mul(e.hd2,i);if(e.useP)v.useP=mul(e.useP,i);
  this.pose(v,dt,(x,z,y)=>G(x*k,z*k,y*k)*i);const b=this.B;for(let q=0;q<BN*16;q++)if(q%16!=15)b[q]*=k;const P=this.P,W={};for(const q in P)W[q]=Array.isArray(P[q])&&P[q].length==3&&!/^(fw|lf|gr|up|fx)/.test(q)?mul(P[q],k):P[q];this.W=W}
 get w(){return this.W||this.P}
 /* ragdoll: joints are particles, bones are rods. Used for every fall and every death */
 ragStart(e){const P=this.P,J=this.J;if(!P.pel)return;const K=['pel','spi','che','nec','hea','shL','elL','wrL','haL','shR','elR','wrR','haR','hiL','knL','anL','baL','hiR','knR','anR','baR'];const r=this.rag={p:{},o:{},c:[],t:0,still:0,acc:0};const v=e.vel,kick=e.fallK||[0,0,0];
  for(const k of K){r.p[k]=[...P[k]];const h=clamp((P[k][1]-P.pel[1])*1.1+1,.3,1.9);r.o[k]=madd(r.p[k],[v[0]*h+kick[0]*h+(random()-.5)*.3,v[1]+kick[1],v[2]*h+kick[2]*h+(random()-.5)*.3],-1/90)}
  r.p.top=add(P.hea,m3v(P.Rh,[0,this.mon?.26:.2,0]));r.o.top=add(r.p.top,sub(r.o.hea,r.p.hea));const rl=(a,b)=>a=='top'||b=='top'?(this.mon?.26:.2):dist(J[a],J[b]);
  const c=(a,b,s=1,lo)=>r.c.push([a,b,rl(a,b),s,lo]);for(const q of['pel spi','spi che','che nec','nec hea','hea top','che shL','che shR','nec shL','nec shR','shL shR','pel hiL','pel hiR','hiL hiR','spi hiL','spi hiR','spi shL','spi shR','shL elL','elL wrL','wrL haL','shR elR','elR wrR','wrR haR','hiL knL','knL anL','anL baL','hiR knR','knR anR','anR baR','knL baL','knR baR'])c(...q.split(' '));
  c('shL','hiL',.35);c('shR','hiR',.35);c('shL','hiR',.2);c('shR','hiL',.2);c('che','top',.5,.82);c('shL','top',.4,.8);c('shR','top',.4,.8);c('spi','hea',.3,.8);c('hiL','anL',1,.46);c('hiR','anR',1,.46);c('shL','wrL',1,.35);c('shR','wrR',1,.35);c('knL','knR',.5,.55);c('pel','nec',.3,.72)}
 ragStep(e,dt,G){const r=this.rag,h=1/90,M=this.mon,rad={top:M?.12:.07,hea:M?.14:.075,nec:.07,che:M?.24:.12,spi:M?.18:.11,pel:M?.17:.11,shL:M?.14:.065,shR:M?.14:.065};r.acc=min(r.acc+dt,.06);r.t+=dt;const tw=e.state=='dead'?max(0,1.6-r.t)*(e.how=='bled'?.2:1):0;
  const low={pel:1,hiL:1,hiR:1,knL:1,knR:1,anL:1,anR:1,baL:1,baR:1};
  /* muscles: while there is life the body braces, tucks and pushes back; in death the tension drains out of it */
  const grab=e.state=='held'||e.state=='pinned',AN=grab?e.an:null,live=e.state=='down'||grab,P0=r.p,K_=M?1.25:1;let tone=live?(r.t<.7?.030:.018):(e.how=='bled'?.010:.020)*exp(-r.t*1.5)+(r.t<9?.0012:0);const air_=r.t<.55;
  const chF=()=>{const y=norm(sub(P0.nec,P0.che)),z=norm(cross(sub(P0.shL,P0.shR),y));return[cross(y,z),y,z]},peF=()=>{const y=norm(sub(P0.spi,P0.pel)),z=norm(cross(sub(P0.hiL,P0.hiR),y));return[cross(y,z),y,z]};
  const pull=(k,o,F,l,t)=>{const p=P0[k],g=[0,1,2].map(i=>o[i]+(F[0][i]*l[0]+F[1][i]*l[1]+F[2][i]*l[2])*K_);const b=o===P0.che||o===P0.shL||o===P0.shR?P0.che:P0.pel;for(let i=0;i<3;i++){const d=clamp(g[i]-p[i],-.25,.25)*t;p[i]+=d;b[i]-=d*.22}};
  if(AN&&!e.kst){/* kicking and pushing at the arms that hold them */const c=this.clk=(this.clk||0)+dt,th=.45+.75*(e.thr||0),C=chF();for(const[S,q]of[['L',1],['R',-1]]){const k=sin(c*(9+3*th)+q*1.7),k2=cos(c*(7.5+3*th)+q);const f=.010*th;for(let i=0;i<3;i++){P0['an'+S][i]+=f*(C[2][i]*k*.9+C[0][i]*q*k2*.3);P0['kn'+S][i]+=f*(C[2][i]*(.5+.6*k))}if(okL(e,q>0?0:1)){const g=e.sk>.3&&e.hd2?e.hd2:AN.che;for(let i=0;i<3;i++)P0['wr'+S][i]+=clamp(g[i]+(i==1?.12*k2:C[0][i]*q*.16)-P0['wr'+S][i],-.3,.3)*(e.sk>.3?.14:.035)}}tone*=.35}
  while(r.acc>=h){r.acc-=h;let mv=0;
   if(tone>.0008){const C=chF(),Q_=peF(),vd=e.vel,vl=hypot(vd[0],vd[2]),fd=C[2][1]<0||vl>1.5;for(const[S,q]of[['L',1],['R',-1]]){if(!e.cut||!e.cut[S=='L'?0:1]){if(live&&air_){/* hands shoot out toward the ground */const o=P0['sh'+S],to=[o[0]+vd[0]*.07+C[2][0]*.3+C[0][0]*q*.12,min(o[1]-.35,P0.che[1]-.3),o[2]+vd[2]*.07+C[2][2]*.3+C[0][2]*q*.12];for(const[k,t]of[['wr'+S,tone*1.7],['haR'.replace('R',S),tone*1.4]]){const p=P0[k];for(let i=0;i<3;i++)p[i]+=clamp(to[i]-p[i],-.3,.3)*t}}
      else if(live){pull('wr'+S,P0.che,C,[q*.27,.02+(r.t>1.2?-.05:0),.2],tone);pull('el'+S,P0.che,C,[q*.34,-.02,-.02],tone*.7)}else{pull('wr'+S,P0.che,C,[q*.16,-.08,.24],tone);pull('el'+S,P0.che,C,[q*.3,-.1,.05],tone*.6)}}
     const bend=live?(r.t>1.1?.30:.16):.12;pull('kn'+S,P0['hi'+S],Q_,[q*.05,-.34,bend],tone);pull('an'+S,P0['kn'+S],Q_,[0,-.34,-bend*.9],tone*.8)}
    pull('top',P0.hea,C,[0,.2,live?.05:.02],tone*1.6);if(live&&r.t>1.15&&!fd){}if(live&&r.t>1.15){/* gathers itself */const u=.0042*smooth(1.15,1.6,r.t);P0.che[1]+=u*.5;P0.nec[1]+=u*.6;P0.hea[1]+=u*.6}
    if(!live&&r.t<2.2&&random()<.012*(2.2-r.t)){const k=['wrL','wrR','knL','knR','anL','haR'][floor(random()*6)],p=P0[k];p[1]+=.02+random()*.02;p[0]+=(random()-.5)*.03}}
   for(const k in r.p){const p=r.p[k],o=r.o[k];for(let i=0;i<3;i++){const v=(p[i]-o[i])*.996;o[i]=p[i];p[i]+=v}p[1]-=9.8*h*h;}
   for(let it=0;it<7;it++){for(const[a,b,L_,s_,lo]of r.c){if(e.torn&&!!low[a]!=!!low[b])continue;const p=r.p[a],q=r.p[b],x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],d=sqrt(x*x+y*y+z*z)||1e-4;const tg=lo!=null?L_*lo:L_;if(lo!=null&&d>=tg)continue;const f=(d-tg)/d*.5*s_;p[0]+=x*f;p[1]+=y*f;p[2]+=z*f;q[0]-=x*f;q[1]-=y*f;q[2]-=z*f}
    if(AN){const gk=smooth(0,.45,r.t);for(const k in AN){const p=r.p[k],t=AN[k];if(p&&t)for(let i=0;i<3;i++)p[i]+=(t[i]-p[i])*(.10+.55*gk)}}
    if(e.state=='down'){const p=r.p.pel;const f=.012;const X=(e.pos[0]-p[0])*f,Z=(e.pos[2]-p[2])*f;for(const k of['pel','hiL','hiR','spi']){r.p[k][0]+=X;r.p[k][2]+=Z}}}
   for(const k in r.p){const p=r.p[k],o=r.o[k],g=G(p[0],p[2],p[1]+.35)+(rad[k]||(M?.08:.045));if(p[1]<g){const vy=p[1]-o[1];p[1]=g;o[1]=g+(vy<-.02?vy*.18:0);o[0]+=(p[0]-o[0])*.42;o[2]+=(p[2]-o[2])*.42}if(r.still<.4){const x0=p[0],z0=p[2];clearOf(p,rad[k]||(M?.08:.045),this.k);if(p[0]!=x0||p[2]!=z0){o[0]=p[0]-(p[0]-x0)*.1;o[2]=p[2]-(p[2]-z0)*.1}}mv=max(mv,abs(p[0]-o[0])+abs(p[1]-o[1])+abs(p[2]-o[2]))}
   r.still=mv<.0016?r.still+h:0}
  const p=r.p,P=this.P,J=this.J;for(const k in p)P[k]=[...p[k]];const F=(x,y)=>{const Y=norm(y),Z=norm(cross(x,Y)),X=cross(Y,Z);return[...X,...Y,...Z]};const Rc=F(sub(p.shL,p.shR),sub(p.nec,p.che)),Rp=F(sub(p.hiL,p.hiR),sub(e.torn?add(mix3(p.hiL,p.hiR,.5),mul(cross(sub(p.hiL,p.hiR),sub(p.knL,p.hiL)),0)):p.spi,p.pel)),Rs=F(add(sub(p.shL,p.shR),sub(p.hiL,p.hiR)),sub(p.che,p.spi));
  const Rpp=e.torn?F(sub(p.hiL,p.hiR),sub(mix3(p.hiL,p.hiR,.5),mix3(p.knL,p.knR,.5))):Rp;const Rh=F([Rc[0],Rc[1],Rc[2]],sub(p.top,p.hea)),Rn=F([Rc[0],Rc[1],Rc[2]],sub(p.hea,p.nec));P.Rc=Rc;P.Rh=Rh;P.fw=[Rc[6],Rc[7],Rc[8]];P.lf=[Rc[0],Rc[1],Rc[2]];
  this.set(0,Rpp,J.pel,p.pel);this.set(1,e.torn?Rc:Rs,J.spi,p.spi);this.set(2,Rc,J.che,p.che);this.set(3,Rn,J.nec,p.nec);this.set(4,Rh,J.hea,p.hea);const JP=[0,J.hea[1]-.025,J.hea[2]];this.set(17,m3m(Rh,rotYXZ(0,.28,0)),JP,add(p.hea,m3v(Rh,sub(JP,J.hea))));
  const up=[Rpp[6],Rpp[7],Rpp[8]],cf=[Rc[6],Rc[7],Rc[8]];for(const[q,S]of[[0,'L'],[3,'R']]){this.limb(5+q,p['sh'+S],p['el'+S],cf);this.limb(6+q,p['el'+S],p['wr'+S],cf);this.limb(7+q,p['wr'+S],p['ha'+S],cf);{const o=(7+q)*16,b=this.B;P['gr'+S]=[b[o+8],b[o+9],b[o+10]]}this.limb(11+q,p['hi'+S],p['kn'+S],up);this.limb(12+q,p['kn'+S],p['an'+S],up);this.limb(13+q,p['an'+S],p['ba'+S],norm(sub(p['kn'+S],p['an'+S])))}
  P.mv=0}
 pose(e,dt,G){const dnR=e.state=='dead'||e.state=='down'||e.state=='held'||e.state=='pinned';if(dnR&&!this.rag&&this.P.pel&&!this.first)this.ragStart(e);if(this.rag){if(dnR){this.ragStep(e,dt,G);return}/* back on their own muscles: blend out of the fall */this.rag=null;this.mixB=new Float32Array(this.B);this.mix=1;this.down=1;const c=this.P.Rc;e.deadDir=c&&c[7]>.25?-1:1;if(e.real)e.real.deadDir=e.deadDir;this.hy=null}
  this.pose2(e,dt,G);if(this.mix>0){this.mix-=dt/.6;const k=smooth(0,1,max(0,this.mix)),A=this.mixB,B=this.B;for(let i=0;i<BN*16;i++)B[i]=lerp(B[i],A[i],k)}}
 pose2(e,dt,G){
  const J=this.J,M=this.mon,P=this.P;this.clk+=dt;const c=this.clk;const[x,y,z]=e.pos;const tele=this.first||hypot(x-(this.lx??x),z-(this.lz??z))>6;this.lx=x;this.lz=z;
  const yaw=e.yaw,fw=[sin(yaw),0,cos(yaw)],lf=[cos(yaw),0,-sin(yaw)];const v=hypot(e.vel[0],e.vel[2]);this.sp=damp(this.sp,v,14,dt);const sp=this.sp;
  const air=!e.ground&&e.state!='tree',tree=e.state=='tree';this.air=damp(this.air||0,air?1:0,12,dt);
  const crawl=e.state=='crawl'||!!e.prone,dn=e.state=='down'||e.state=='dead'||crawl||e.state=='pinned';this.down=e.state=='dead'?min(1,this.down+dt*1.7):damp(this.down,dn?1:0,dn?5:2.6,dt);const dw=smooth(0,1,this.down);
  this.crouch=damp(this.crouch,e.crouch?1:0,9,dt);this.quad=damp(this.quad,M&&!air&&!tree&&!dn&&e.state!='kill'&&!(e.anim&&(e.anim.n=='claw'||e.anim.n=='throw'))&&!(e.roarT>0)&&!e.carryBig?1:0,e.anim?11:5,dt);const qd=this.quad,qr=M?smooth(2.4,5,v):0;
  if(this.hy==null||tele)this.hy=y;this.hy=air||tree?damp(this.hy,y,30,dt):damp(this.hy,y,11,dt);
  const held=e.state=='held';this.held=damp(this.held,held?1:0,10,dt);
  /* gait */
  const f=(M?.72*pow(max(sp,.5)/1.8,.5):1.07*pow(max(sp,.5)/1.4,.36)),duty=M?lerp(.6,.36,smooth(3,7,sp)):lerp(.63,.35,smooth(2.2,4.6,sp)),mv=v>.2&&!air&&!tree&&dw<.3&&!held;if(mv)this.ph=frac(this.ph+dt*f);const ph=this.ph;
  const side=(M?.25:.095)*(1-.45*smooth(1,5,sp));const gy=(a,b)=>G(a,b,y+.5);
  const lift=(M?.22:.075)+(M?.28:.2)*smooth(2,6,sp);let minHip=9;
  for(let i=0;i<2;i++){const F=this.ft[i],sg=i?-1:1,ph2=frac(ph+i*(M?lerp(.5,.14,qr):.5));const home=[x+lf[0]*side*sg+fw[0]*(M?.02:.03),0,z+lf[2]*side*sg+fw[2]*(M?.02:.03)];
   if(tele||air||tree||held||dw>.3){F.s=-1;F.p=[home[0],max(gy(home[0],home[2]),air||held?y-.05:-1e9),home[2]];F.pit=damp(F.pit,air?.7:0,8,dt);F.yaw=yaw;continue}
   if(mv){const sw=ph2>=duty,s=(ph2-duty)/(1-duty);if(sw){if(F.s<0){F.f=[...F.p];F.s=0;F.y0=F.yaw}F.s=max(F.s,s);const rem=(1-s)*(1-duty)/f+duty*.5/f;const tx=home[0]+e.vel[0]*rem,tz=home[2]+e.vel[2]*rem,q=smooth(0,1,s)*.6+.4*s;const X=lerp(F.f[0],tx,q),Z=lerp(F.f[2],tz,q),g=gy(X,Z);const a=sin(PI*pow(s,.8));F.p=[X,max(lerp(F.f[1],gy(tx,tz),q),g)+a*lift,Z];F.yaw=dampA(F.yaw,yaw,16,dt);
      const run=smooth(2.2,5,sp);F.pit=s<.35?lerp(.75,.95+run*.5,s/.35):lerp(.95+run*.5,-.28+run*.2,smooth(.35,.95,s))}
     else{if(F.s>=0){F.s=-1;F.p[1]=gy(F.p[0],F.p[2])}const t=ph2/duty;const run=smooth(2.2,5,sp);F.pit=t<.18?lerp(-.28+run*.2,0,t/.18):t>.55?lerp(0,.75,pow((t-.55)/.45,1.5)):0;
      if(dist2(F.p,[x,0,z])>(M?1.5:1.1)){F.p=[home[0],gy(home[0],home[2]),home[2]]}}}
   else{const O=this.ft[1-i];if(F.s>=0){F.s+=dt/(M?.34:.28);const s=min(1,F.s);const g=gy(home[0],home[2]);F.p=[lerp(F.f[0],home[0],s),lerp(F.f[1],g,s)+sin(s*PI)*(M?.13:.07),lerp(F.f[2],home[2],s)];F.yaw=dampA(F.yaw,yaw+sg*.16,14,dt);F.pit=sin(s*PI)*.35;if(s>=1){F.s=-1;F.p[1]=g}}
     else{F.pit=damp(F.pit,0,12,dt);F.p[1]=damp(F.p[1],gy(F.p[0],F.p[2]),20,dt);if(O.s<0&&(dist2(F.p,home)>(M?.26:.16)||abs(wrapA(F.yaw-yaw-sg*.16))>.6)){F.s=0;F.f=[...F.p]}}}}
  /* body */
  const w2=ph*TAU,run=smooth(2.2,5,sp),walk=smooth(.2,1.4,sp);
  const ax=(e.vel[0]-(this.vx||0))/max(dt,.004),az=(e.vel[2]-(this.vz||0))/max(dt,.004);this.vx=e.vel[0];this.vz=e.vel[2];const acF=clamp(ax*fw[0]+az*fw[2],-14,14),acS=clamp(ax*lf[0]+az*lf[2],-14,14);
  const fwd=e.vel[0]*fw[0]+e.vel[2]*fw[2];
  this.lean=damp(this.lean,(M?.3+.22*walk:.03)+clamp(fwd,-2,6)*(M?.02:.035)+acF*.012+this.crouch*.55,6,dt);this.roll=damp(this.roll,-acS*.016,5,dt);
  if(crawl)this.cw=(this.cw||0)+v*dt*5.5;const cw=this.cw||0;
  let pitch=lerp(this.lean,lerp(.74+.03*sin(w2*2),1.02+.17*sin(w2+1.2),qr),qd),hipH=J.pel[1]-(M?.06:.022)-this.crouch*(M?.2:.33)-run*(M?.1:.05);
  let bob=M?.03*walk*cos(w2*2):walk*(.0115*(1-run)*cos(w2*2)+.026*run*cos(w2*2+2.6))*(1-.35*this.crouch);if(M)bob=lerp(bob,lerp(.022*cos(w2*2)*walk,.12*sin(w2+.6),qr),qd);if(qd)hipH=lerp(hipH,lerp(.97,.93,qr)-this.crouch*.16,qd);
  const br=sin(c*(M?1.6:1.9)+(e.seed||0))*(M?.012:.006);let sway=-sin(w2+(M?0:.4))*.028*walk*(1-run*.6);
  if(v<.2)sway+=sin(c*.7)*.008;
  const stg=e.stag||0,hurt=M?0:clamp(1-e.life/62),tie=!M&&e.use&&e.use.k=='self'?1:0,kne=!M&&e.use&&e.use.k=='treat'?1:0;this.sit=damp(this.sit||0,tie,tie?4:3.4,dt);this.kn=damp(this.kn||0,kne||(e.act&&(e.act.k=='take'&&(e.act.y??.2)<.75||e.act.k=='snuff'&&e.act.t<.7))?1:0,e.act?9:6,dt);const sit=smooth(0,1,this.sit),kn=smooth(0,1,this.kn);this.hurt=damp(this.hurt||0,hurt,2,dt);const hu=this.hurt,fl=e.fl||0,ant=e.jp>0?smooth(.15,0,e.jp):0,bmp=M?0:smooth(0,.8,e.bmp||0),stu=M?0:e.stum||0,seat=!M&&e.seat?1:0,bms=e.bms||1;
  this.seatK=damp(this.seatK||0,seat,seat?5:6,dt);const sk=smooth(0,1,this.seatK);if(!M&&sk>0){hipH=lerp(hipH,.10+(e.seat?e.seat[1]-e.pos[1]:.44),sk);pitch=lerp(pitch,.10+.02*sin(c*.6),sk);bob*=1-sk;sway*=1-sk}
  if(!M&&stu>0){pitch+=.62*sin(PI*min(1,stu*1.1));hipH-=.10*stu;sway+=.07*sin(c*13)*stu}
  if(!M){pitch+=hu*.24+fl*-.35+ant*.35;hipH-=ant*.16+hu*.045+(e.land||0)*.2;hipH=lerp(hipH,.52,kn);pitch=lerp(pitch,.62,kn);hipH=lerp(hipH,.17,sit);pitch=lerp(pitch,e.use&&e.use.limb<2?.28:.62,sit);bob*=1-sit;sway=sway*(1-sit)+hu*.03*sin(w2);}
  /* the hips carry the weight of the body: they follow, they never jump */if(tele||this.hh==null)this.hh=hipH;this.hh=damp(this.hh,hipH,M?16:13,dt);hipH=this.hh;
  let pel=[x+lf[0]*sway,this.hy+hipH+bob,z+lf[2]*sway],cy=yaw,cp=pitch,pr=this.roll+sin(w2)*.035*walk+hu*(.05+.07*sin(w2)*walk)+fl*.2*sin(e.seed*9)+bmp*.30*bms;
  let hipY=yaw+sin(w2+.9)*.13*walk*(1-qd);let spin=0;
  const a=e.anim||{},at=a.t||0;
  if(M&&e.state=='kill'){const u=smooth(0,.5,at);cp=lerp(cp,e.kv==2?1.02:.16,u);if(e.kv==2){pel[1]-=.42*smooth(.1,.55,at);cp+=.10*smooth(1.2,1.6,at)+.07*sin(at*12)*smooth(1.5,1.9,at)*smooth(3.9,3.3,at)}else cp+=e.kv==0?.30*smooth(1.85,2.3,at)*smooth(2.95,2.55,at):-.16*smooth(2.0,2.4,at)*smooth(3.3,2.8,at);pr+=.05*sin(at*7)*u}
  if(M&&a.n=='claw'){/* weight goes back, then through the blow, then it has to catch itself */const w0=smooth(0,.22,at)*smooth(.34,.24,at),w1=smooth(.22,.40,at)*smooth(1.0,.52,at),sv=a.v==1?1:a.v==2?-1:0;cp+=(sv?.34:.46)*w1-.16*w0;const b=.34*w1-.16*w0;pel=add(pel,[fw[0]*b,-.16*w1-.05*w0,fw[2]*b]);cy+=sv*(-.62*w0+.78*w1);hipY+=sv*(-.22*w0+.34*w1);pr+=sv*(.10*w0-.14*w1)}
  if(stg>0){cp-=.35*stg;pr+=sin(c*23)*.1*stg}
  if(air&&M)cp=lerp(cp,e.vel[1]>0?.35:.75,this.air);
  if(tree){const n=e.tn||[1,0];cp=.12;pel=[x,y+J.pel[1]*.55,z];}
  if(held){pel=[x,y+J.pel[1],z];cp=-.25+.15*sin(c*17);pr=sin(c*14)*.16}
  if(dw>0){const g=gy(x,z),H=M?.2:.135;const by=e.deadDir??1;const ly=g+H;pel[1]=held?pel[1]:lerp(pel[1],ly,pow(dw,e.state=='dead'?1.6:1));const hg=gy(x+fw[0]*by*(M?.9:.55),z+fw[2]*by*(M?.9:.55));const sl=atan2(hg-g,M?.9:.55);cp=lerp(cp,by*PI/2-sl*by-(crawl?.22:0),dw);pr=pr*(1-dw)+(crawl?.16*sin(cw):0)}
  pel=add(pel,[0,br*(1-dw),0]);
  /* keep legs reachable: settle pelvis over planted feet on slopes */
  if(!air&&!tree&&dw<.5&&!held&&sit<.3&&sk<.2){let lim=1e9;for(let i=0;i<2;i++){const F=this.ft[i];if(F.s>=0&&mv)continue;const an=this.ankle(F,yaw,gy,0),hx=pel[0]-an[0]+lf[0]*(i?-.09:.09),hz=pel[2]-an[2]+lf[2]*(i?-.09:.09),R=(this.l[2]+this.l[3])*.985;lim=min(lim,an[1]+sqrt(max(.01,R*R-hx*hx-hz*hz))+(J.pel[1]-J.hiL[1]))}{const sl=abs(gy(x+fw[0]*.4,z+fw[2]*.4)-gy(x-fw[0]*.4,z-fw[2]*.4));const q=min(max(0,pel[1]-lim),mv&&!M?.065+sl*.6:9);/* knees stay a little bent through the whole stride instead of bobbing with every step */this.drop=damp(this.drop||0,q,q>(this.drop||0)?9:(M?3:.9),dt)}pel[1]-=this.drop}else this.drop=0;
  const Rp=rotYXZ(hipY,cp*(M?.55:.4)+(dw>0?cp*(M?.45:.6)*dw:0),pr),Rc=rotYXZ(cy-sin(w2+.9)*.16*walk*(1-qd)+(a.tw||0),cp+br*2,-pr*.6),Rs=rotYXZ((hipY+cy)/2,cp*lerp(.75,1,dw),pr*.3);
  const ly=clamp(wrapA((e.look??yaw)-yaw),-1.25,1.25)*(1-dw),lp=clamp(e.pitch||0,-.8,.9);let hp=-lp*.8+(M?.12:0);let hy=ly+sin(c*.9+(e.seed||0))*.05;if(sit>.02){hp=lerp(hp,.62,sit);hy=lerp(hy,e.use&&e.use.limb<2?(e.use.limb?-.75:.75):(e.use&&e.use.limb==3?-.2:.2),sit)}if(kn>.02)hp=lerp(hp,.45,kn);hp+=hu*.22;
  if(M&&e.state=='kill'){const bt=smooth(1.85,2.3,at)*smooth(3.1,2.7,at);hp=e.kv==2?lerp(.55,1.12,smooth(1.0,1.7,at))+.22*sin(at*14)*smooth(1.7,2.1,at):e.kv==0?.12+.45*bt:.05-.25*smooth(2,2.4,at);hy=e.kv==2?.25*sin(at*9)*smooth(1.7,2.1,at):e.kv==0?.35*sin(at*17)*smooth(2.3,2.45,at)*smooth(3,2.7,at):.15*sin(at*5)}
  if(stg>0)hp-=.6*stg;if(held){hp=-.5+.3*sin(c*19);hy=.5*sin(c*13)}
  if(dw>0){hp=lerp(hp,crawl||e.state=='down'?.35:cp*.9,dw);hy=lerp(hy,crawl||e.state=='down'?.2*sin(c*2.1):.75*(e.seed%2>1?1:-1),dw)}
  const Rh=rotYXZ(cy+hy*.9,hp,e.state=='dead'?.2:0),Rn=rotYXZ(cy+hy*.45,lerp(cp*.5,hp,.45),0);
  const rel=(o,R,j,k)=>add(o,m3v(R,sub(J[k],J[j])));
  P.pel=pel;P.spi=rel(pel,Rp,'pel','spi');P.che=rel(P.spi,Rs,'spi','che');P.nec=rel(P.che,Rc,'che','nec');P.hea=rel(P.nec,Rn,'nec','hea');P.Rc=Rc;P.Rh=Rh;P.fw=fw;P.lf=lf;
  this.set(0,Rp,J.pel,P.pel);this.set(1,Rs,J.spi,P.spi);this.set(2,Rc,J.che,P.che);this.set(3,Rn,J.nec,P.nec);this.set(4,Rh,J.hea,P.hea);
  const jaw=M?clamp((e.jaw||0)+(e.state=='kill'?(e.kv==2?.25+.3*smooth(1.2,1.6,at)+.3*sin(at*14)*smooth(1.7,2.1,at):e.kv==0?smooth(1.5,2.1,at)*(at<2.38?1.1:.1):.6*smooth(1.6,2.2,at)):0)+.1+.04*sin(c*1.6),0,1):0;const JP=[0,J.hea[1]-.025,J.hea[2]];this.set(17,m3m(Rh,rotYXZ(0,jaw*.75,0)),JP,add(P.hea,m3v(Rh,sub(JP,J.hea))));
  /* legs */
  for(let i=0;i<2;i++){const s=i?'R':'L',F=this.ft[i],sg=i?-1:1;const hip=rel(pel,Rp,'pel','hi'+s);P['hi'+s]=hip;let an,ba,up=[0,1,0],pole=norm(add(fw,mul(lf,sg*.12)));
   if(sk>.35){const q=add(hip,add(mul(fw,.44),mul(lf,sg*.05)));q[1]=gy(q[0],q[2])+.095;const A0=this.ankle(F,yaw,gy,1),k=smooth(.35,.9,sk);an=mix3(A0.an,q,k);ba=mix3(A0.ba,add(q,add(mul(fw,.13),[0,-.065,0])),k);pole=norm(add(mul(fw,1),[0,.35,0]))}
   else if(sit>.35){const L_=.62+(i?.06:0),q=add(hip,add(mul(fw,L_),mul(lf,sg*.12)));q[1]=gy(q[0],q[2])+.07;const A0=this.ankle(F,yaw,gy,1),k=smooth(.35,.9,sit);an=mix3(A0.an,q,k);ba=mix3(A0.ba,add(q,add(mul(fw,.08),[0,.11,0])),k);pole=norm(add([0,1,0],mul(fw,.3)))}
   else if(dw>.3||tree||held||air){const dwn=dw>.3;
    if(tree){const n=e.tn,r=e.tr;const t=[-n[1],0,n[0]];const c0=[x-n[0]*(r+HUG),0,z-n[1]*(r+HUG)];const A=1.05;const q=[n[0]*cos(A)+t[0]*sin(A)*-sg,n[1]*cos(A)+t[2]*sin(A)*-sg];ba=[c0[0]+q[0]*(r+.06),pel[1]-.62-(i?.16:0)+.12*sin(c*1.3)*0+(e.climb||0)*.18*sin(e.cp*6+i*PI),c0[2]+q[1]*(r+.06)];an=add(ba,[q[0]*.26,-.05,q[1]*.26]);pole=norm([q[0]*1.2,.9,q[1]*1.2]);up=[q[0],0,q[1]]}
    else if(held){const k=sin(c*15+i*2.4);an=add(hip,[fw[0]*k*.28+lf[0]*sg*.08,-.74+.12*abs(k),fw[2]*k*.28+lf[2]*sg*.08]);ba=add(an,add(mul(fw,.11),[0,-.08,0]))}
    else if(dwn){const by=e.deadDir??1;const L_=(this.l[2]+this.l[3])*(i?.93:.8);const d=add(mul(fw,-by),mul(lf,sg*(i?.2:.42)));const q=[hip[0]+d[0]*L_,0,hip[2]+d[2]*L_];q[1]=gy(q[0],q[2])+(M?.09:.07);if(crawl)q[1]+=0;const tw=crawl?0:e.state=='dead'?max(0,1.5-(e.deadT||0))*.12*sin(c*21+i):M?.08*sin(c*5+i):0;an=add(q,[0,tw*.3,0]);const bd=norm(add(mul(d,by>0?.35:.5),[lf[0]*sg*.5,by>0?-.4:.9,lf[2]*sg*.5]));ba=madd(an,bd,len(this.ah));ba[1]=max(ba[1],gy(ba[0],ba[2])+.03);pole=by>0?add(mul(lf,sg),[0,-.4,0]):add(mul(lf,sg*.7),[0,.9,0]);
      if(dw<1&&!air){const A0=this.ankle(F,yaw,gy,1);const k=smooth(.3,1,dw);an=mix3(A0.an,an,k);ba=mix3(A0.ba,ba,k)}}
    else{const k=e.vel[1]>0?0:.3;const tuck=M?.62:.16;an=add(hip,add(mul(fw,(M?-.12:-.12)+(i?.22:-.05)+k*.25),[0,-(this.l[2]+this.l[3])*(1-tuck*.5*(e.vel[1]>0?.3:1)),0]));ba=add(an,add(mul(fw,M?.12:.09),[0,M?-.27:-.1,0]));const A0=this.ankle(F,yaw,gy,1),kk=this.air;an=mix3(A0.an,an,kk);ba=mix3(A0.ba,ba,kk)}}
   else{const r=this.ankle(F,yaw,gy,1);an=r.an;ba=r.ba;up=r.up}
   const[kn,a2]=ik(hip,an,this.l[2],this.l[3],pole);if(dist(a2,an)>.01)ba=add(ba,sub(a2,an));P['kn'+s]=kn;P['an'+s]=a2;P['ba'+s]=ba;P['up'+s]=up;
   this.limb(i?14:11,hip,kn,pole);this.limb(i?15:12,kn,a2,pole);this.limb(i?16:13,a2,ba,up)}
  /* arms */
  const CR=(v)=>add(P.che,m3v(Rc,v));
  for(let i=1;i>=0;i--){const s=i?'R':'L',sg=i?-1:1;const sh=rel(P.che,Rc,'che','sh'+s);let t,pole=m3v(Rc,[sg*.55,-.3,-.9]),grip=null,hd=null,hdW=null;
   const sw=sin(w2+(i?0:PI))*walk;
   if(M){const reach=this.l[0]+this.l[1];t=CR([sg*(.62-.1*walk),-.74,.34+sw*.3]);hd=[0,-1,.1];
    if(e.carry&&i==1&&!e.carryBig){}else if(qd>.02){/* knuckles: the long arms carry half the weight */const H=this.hd[i],p2=frac(ph+lerp(.75-i*.5,.52+i*.16,qr)),d2=lerp(.62,.4,qr),lead=lerp(.16,.42,qr),WH=.17;const hm=[sh[0]+fw[0]*lead+lf[0]*sg*.05,0,sh[2]+fw[2]*lead+lf[2]*sg*.05];const ev=e.vel;
     if(!H.ok||dist2(H.p,hm)>2.2){H.ok=1;H.s=-1;H.p=[hm[0],gy(hm[0],hm[2])+WH,hm[2]]}
     if(mv){if(p2<d2){if(H.s>=0){H.s=-1;H.p[1]=gy(H.p[0],H.p[2])+WH}}else{if(H.s<0){H.s=0;H.f=[...H.p]}const q=(p2-d2)/(1-d2),rem=((1-q)*(1-d2)+d2*.5)/f,tx=hm[0]+ev[0]*rem,tz=hm[2]+ev[2]*rem,u=smooth(0,1,q);const X=lerp(H.f[0],tx,u),Z=lerp(H.f[2],tz,u);H.p=[X,max(lerp(H.f[1],gy(tx,tz)+WH,u),gy(X,Z)+WH)+sin(q*PI)*lerp(.2,.38,qr),Z]}}
     else if(H.s>=0){H.s=min(1,H.s+dt/.38);const u=smooth(0,1,H.s);H.p=[lerp(H.f[0],hm[0],u),lerp(H.f[1],gy(hm[0],hm[2])+WH,u)+sin(u*PI)*.14,lerp(H.f[2],hm[2],u)];if(H.s>=1)H.s=-1}else{H.p[1]=gy(H.p[0],H.p[2])+WH;if(dist2(H.p,hm)>.34&&this.hd[1-i].s<0){H.s=0;H.f=[...H.p]}}
     t=mix3(t,H.p,qd);pole=mix3(pole,add(mul(lf,sg*.9),mul(fw,-.7)),qd);if(qd>.5)hdW=norm([fw[0],H.s>=0&&mv?-.9:-.38,fw[2]])}
    if(a.n=='claw'){const k=smooth(0,.26,at),q=smooth(.26,.42,at),o=smooth(.5,.85,at);const lead=a.v?(a.v==1?i==0:i==1)==false:0;const fin=a.len-.02;const back=smooth(.50,fin,at);
     if(!a.v){/* both hands out to take hold, one a beat after the other */const l=i?.05:0,k1=smooth(l,.24+l,at),q1=smooth(.24+l*.6,.40+l*.5,at);const up=CR([sg*(.74-l),.30+l*2,.18]);const at_=e.atP&&dist(e.atP,sh)<reach*1.15?add(e.atP,add(mul(lf,sg*.19),[0,i?.10:-.04,0])):CR([sg*.20,-.34,1.10]);t=mix3(mix3(mix3(t,up,k1),at_,q1),t,back);hd=[sg*-.25,-.25,1]}
     else if(!lead){/* the swinging arm: up and behind the shoulder, across, and on past */const up=CR([sg*1.02,.46,-.34]),mid=e.atP&&dist(e.atP,sh)<reach*1.2?e.atP:CR([sg*.18,-.18,1.22]),th=CR([-sg*.62,-.52,.62]);const q1=smooth(.24,.38,at),q2=smooth(.37,.54,at);t=mix3(mix3(mix3(mix3(t,up,k),mid,q1),th,q2),t,smooth(.60,fin,at));hd=[-sg*.7,-.2,.8]}
     else{/* the other hand stays low and braces */t=mix3(t,CR([sg*.62,-.82,.48]),k*(1-back))}}
    if(air){const g=CR([sg*.5,.45,.95]);t=mix3(t,g,this.air);hd=[0,0,1]}
    if(tree){const n=e.tn,r=e.tr,tt=[-n[1],0,n[0]],c0=[x-n[0]*(r+HUG),0,z-n[1]*(r+HUG)],A=1.5,q=[n[0]*cos(A)-tt[0]*sin(A)*sg,n[1]*cos(A)-tt[2]*sin(A)*sg];t=[c0[0]+q[0]*(r+.1),sh[1]+.3+(i?.22:0)+(e.climb||0)*.2*sin(e.cp*6+i*PI+PI),c0[2]+q[1]*(r+.1)];pole=[q[0],-.5,q[1]];hd=null;grip=[0,1,0]}
    if(e.state=='kill'){const k=smooth(0,.35,at);let g;if(e.kv==0)g=CR([sg*(.22+.02*sin(at*21)),-.10+.10*smooth(.4,1.1,at),.98-.22*smooth(1.8,2.3,at)]);else if(e.kv==1){const r=smooth(2.0,2.42,at),j=.03*sin(at*24)*smooth(1.2,1.9,at)*(1-r);g=CR([sg*(.10+.62*r+j),(i?-.30:.20)+(i?-.12:.14)*r,.92-.1*r])}else g=i?[e.kp[0],e.kp[1]+.14,e.kp[2]]:[e.kp[0]+lf[0]*.55-fw[0]*.2,gy(e.kp[0]+lf[0]*.55,e.kp[2]+lf[2]*.55)+.17,e.kp[2]+lf[2]*.55-fw[2]*.2];t=mix3(t,g,k*(1-smooth(a.len-.5,a.len,at)));hd=[0,0,1]}
    if(e.carry){const big=e.carry=='boulder';if(big||i==1)t=mix3(t,CR([sg*(big?.22:.4),big?.3:-.1,.5]),1-qd*.0)}
    if(a.n=='throw'){const q0=smooth(0,.2,at)*(1-smooth(.22,.34,at)),q=smooth(.22,.34,at)*(1-smooth(.5,.85,at));if(e.carryBig||i==1)t=mix3(mix3(t,CR([sg*.3,.95,-.25]),q0),CR([sg*.16,.1,1.0]),q)}
    if(stg>0)t=mix3(t,CR([sg*.35,.3,.35]),stg);
    if(dw>0){const by=e.deadDir??1,g=[sh[0]+fw[0]*by*.45+lf[0]*sg*.5,0,sh[2]+fw[2]*by*.45+lf[2]*sg*.5];g[1]=gy(g[0],g[2])+.06+.05*max(0,sin(c*4+i*2))*(e.state=='dead'?0:1);t=mix3(t,g,dw)}
   }else{const H=(e.hold||[])[i],role=H&&H.r,k=H&&H.k,fpv=e.fpv?1:0;const atk=a.n=='stab',sl_=a.sl||1,at2=at/sl_;const lk=yaw+clamp(wrapA((e.look??yaw)-yaw),-1.2,1.2),pt_=e.pitch||0,D=norm([sin(lk)*cos(pt_),sin(pt_)+.04,cos(lk)*cos(pt_)]);
    if(role=='light'){const fl=k=='flash';t=fpv?CR([sg*(.36+.012*sin(c*1.3)),(fl?.1:-.02)+.008*sin(c*2.1),.5+sw*.035]):CR([sg*(.27+.03*(e.fat||0)+.02*sin(c*1.3)),fl?-.14:.04+.06*run+.012*sin(c*2.1),fl?.36:.4+sw*.05]);t[1]+=bob*.6;pole=m3v(Rc,[sg*.8,-.75,-.35]);grip=fl?D:norm(add([0,1,0],add(mul(fw,.28-run*.5),mul(lf,sg*.12))));
     if(atk&&a.w==i){const q=smooth(0,.16,at2)*smooth(.5,.28,at2);t=mix3(t,CR([sg*.05,.06,.62]),q);grip=norm(add(grip,mul(fw,q*1.6)))}}
    else if(role=='tool'){const big=k=='fork'||k=='axe'||k=='shotgun',gun=(k=='revolver'||k=='shotgun')&&e.aim;
     if(gun){t=k=='shotgun'?add(P.che,add(mul(D,.16),add(mul(lf,-.13),[0,.1,0]))):add(P.che,add(mul(D,.56),add(mul(lf,sg*.06),[0,.17,0])));const rc=a.n=='shot'?smooth(.25,0,at):0;t=add(t,mul(D,-.09*rc));grip=norm(add(D,[0,rc*.5,0]));pole=m3v(Rc,[sg*.8,-.7,-.3])}
     else{t=fpv?CR(big?[sg*.24,.0,.34+sw*.04]:[sg*.3,-.02,.42+sw*.05]):big?CR([sg*(.23+.04*(e.fat||0)),-.3+.02*run,.2+sw*.06]):k=='rock'?CR([sg*.3,-.18,.22+sw*.1]):CR([sg*.28,-.34,.16+sw*.14]);t[1]+=bob*.5;pole=m3v(Rc,[sg*.6,-.5,-.8]);grip=big?norm(add(mul(fw,1),add([0,k=='shotgun'?-.25:.42+.12*sin(w2*2)*run,0],mul(lf,-sg*.1)))):norm(add(mul(fw,.8),[0,.5,0]))}
     if(atk&&a.w==i){if(k=='fork'){const q0=smooth(0,.2,at2)*(1-smooth(.2,.3,at2)),q=smooth(.2,.32,at2)*(1-smooth(.42,.75,at2));t=mix3(mix3(t,CR([sg*.27,-.06,-.2]),q0),CR([sg*.06,-.02,.6]),q);grip=norm(mix3(grip,D,max(q0,q)))}
       else{const q0=smooth(0,.22,at2)*(1-smooth(.24,.36,at2)),q=smooth(.24,.38,at2)*(1-smooth(.46,.8,at2));t=mix3(mix3(t,CR([sg*.36,.3,-.14]),q0),CR([-sg*.16,-.1,.52]),q);grip=norm(add(mul(norm(grip),max(0,1-q0-q)),add(mul(add([0,1,0],mul(fw,-.5)),q0),mul(add(D,mul(lf,-sg*.5)),q))))}}}
    else t=CR([sg*.2,-.36+.14*run,.1+.12*run+sw*(.24+.16*run)]),grip=m3v(Rc,[0,-.2,1]),pole=m3v(Rc,[sg*.6,-.5,-.8]),t[1]+=bob*.5;
    if(role=='off'&&P.haR){const g=P.grR||fw;const sl=k=='shotgun'?.3:k=='fork'?.42:.34;t=madd(P.wrR,g,sl);grip=g;pole=m3v(Rc,[sg*.8,-.8,-.1])}
    if(a.n=='throw'){const q0=smooth(0,.18,at)*(1-smooth(.2,.3,at)),q=smooth(.2,.3,at)*(1-smooth(.4,.7,at));if(i==(a.w??1)){t=mix3(mix3(t,CR([sg*.34,.34,-.2]),q0),CR([sg*.02,.14,.62]),q)}}
    if(bmp>.02&&!(H&&H.r=='tool'&&(k=='fork'||k=='shotgun'))&&role!='off')t=mix3(t,CR([sg*.3+bms*-.12,.12,.44]),bmp*(role?.3:.75));
    if(stu>.02){const w=c*11+i*PI;t=mix3(t,CR([sg*(.42+.12*sin(w)),.18+.2*cos(w),.30+.15*sin(w)]),min(1,stu*1.3)*(role?.6:1))}
    if(sk>.1&&!role){t=mix3(t,add(P['kn'+s]||sh,[0,.07,0]),sk);grip=null}
    if(hu>.25&&!role&&e.limb&&e.limb[i])t=mix3(t,CR([sg*.04,-.2,.2]),smooth(.25,.6,hu)*.9);
    if(e.act){const A=e.act,q=smooth(0,.45,A.t/A.len)*smooth(1,.6,A.t/A.len);if(A.k=='take'&&i==(A.w??1)&&e.useP){t=mix3(t,e.useP,q);grip=null}if(A.k=='snuff'&&i==(A.w??0)){t=mix3(t,[sh[0]+fw[0]*.42,gy(sh[0]+fw[0]*.42,sh[2]+fw[2]*.42)+.42,sh[2]+fw[2]*.42],q);grip=norm(mix3(grip||[0,1,0],add([0,-1,0],mul(fw,.3)),q))}if(A.k=='drop'&&i==(A.w??1))t=mix3(t,CR([sg*.34,-.42,.34]),q)}
    if(e.use&&e.use.k!='self'){const g=e.useP||add(e.pos,add(mul(fw,.5),[0,1,0])),u=smooth(0,.35,e.use.t),wb=sin(c*5.2+i*2.4);const free=role!='light'||e.use.k=='relight'||e.use.k=='lightit';if(e.use.k=='branch'){t=mix3(t,add(g,add(mul(lf,sg*.12),[0,.06*i-.05*abs(sin(c*2.6)),0])),u);grip=null}else if(e.use.k=='relight'||e.use.k=='lightit'){if(role=='light')t=mix3(t,mix3(sh,g,min(1,.52/max(.1,dist(sh,g)))),u)}else if(free||i==1){t=mix3(t,add(g,add(mul(lf,sg*.06+.035*wb),[0,.05+.035*cos(c*5.2+i*2),0])),u);grip=null}}
    if(sit>.02&&e.use){/* hands work the belt round their own stump */const L4=e.use.limb??2;const tg=L4<2?mix3(P['shL'],P['elL'],0):null;let g;if(L4>=2){const S=L4==2?'L':'R';g=mix3(P['hi'+S],P['kn'+S],.5);g=add(g,[0,.05,0])}else{const S=L4==0?'L':'R',q=L4==0?1:-1;g=add(rel(P.che,Rc,'che','sh'+S),m3v(Rc,[q*.05,-.12,.06]))}if(L4!=i){const ph3=c*3.4,pl=max(0,sin(c*1.15));t=mix3(t,add(g,add(mul(lf,(sg*.05+.06*sin(ph3+i*PI))),add([0,.03+.05*cos(ph3+i*PI)+pl*.07,0],mul(fw,.03)))),sit);grip=null;pole=m3v(Rc,[sg*.9,-.2,-.2])}}
    if(air&&!held)t=mix3(t,CR([sg*.45,.12,.25]),this.air*.7);
    if(held){t=CR([sg*.35+.1*sin(c*18+i),.1+.25*sin(c*16+i*2),.42]);grip=norm([sin(c*9),1,cos(c*8)])}
    if(dw>0){const by=e.deadDir??1,k2=crawl||e.state=='down'?.3+.24*sin(cw+(i?0:PI)):i?.55:.1,g=[sh[0]+fw[0]*by*k2+lf[0]*sg*(crawl?.2:.36),0,sh[2]+fw[2]*by*k2+lf[2]*sg*(crawl?.2:.36)];g[1]=gy(g[0],g[2])+.05+(crawl?.1*max(0,cos(cw+(i?0:PI))):0);t=mix3(t,g,dw);pole=mix3(pole,[lf[0]*sg,.6,lf[2]*sg],dw);if(grip)grip=norm(mix3(grip,fw,dw))}}
   /* arms have mass: a change of mind never teleports a hand */{const o=sub(t,sh),l=[o[0]*lf[0]+o[2]*lf[2],o[1],o[0]*fw[0]+o[2]*fw[2]];const K=this.ha||(this.ha=[null,null]);const fr=M?1-qd:e.fpv?0:1;if(!K[i]||tele||fr<.02)K[i]=l;else{const r=M?24:a.n?30:17;K[i]=K[i].map((q,j)=>lerp(l[j],damp(q,l[j],r,dt),fr))}const h=K[i];t=add(sh,[lf[0]*h[0]+fw[0]*h[2],h[1],lf[2]*h[0]+fw[2]*h[2]])}
   if(!tree&&!(e.use||e.act)&&!e.fpv)t=clearOf([...t],M?.10:.05,this.k);
   let[el,wr]=ik(sh,t,this.l[0],this.l[1],pole);P['sh'+s]=sh;P['el'+s]=el;P['wr'+s]=wr;this.limb(i?8:5,sh,el,m3v(Rc,[0,0,1]));this.limb(i?9:6,el,wr,m3v(Rc,[0,0,1]));
   const fd=norm(sub(wr,el));const rh=sub(J['ha'+s],J['wr'+s]);
   if(grip){const R=m3m(basis(grip,fd),i?this.hbR:this.hb);this.set(i?10:7,R,J['wr'+s],wr);P['ha'+s]=add(wr,m3v(R,[rh[0],rh[1],rh[2]]));P['gr'+s]=grip;P['hR'+s]=R}
   else{const d=hdW?norm(mix3(fd,hdW,.82)):hd?norm(mix3(fd,norm(m3v(Rc,hd)),.45)):fd;const R=m3m(basis(d,m3v(Rc,[0,0,1])),this.rb[i?10:7]);this.set(i?10:7,R,J['wr'+s],wr);P['ha'+s]=add(wr,m3v(R,rh))}}
  if(e.torn&&!this.rag){/* split body: shift lower bones */const o=e.torn,b=this.B;for(const i of[0,11,12,13,14,15,16]){b[i*16+12]+=o[0];b[i*16+13]+=o[1];b[i*16+14]+=o[2]}}
  this.first=0;this.duty=duty;P.mv=mv}
 ankle(F,yaw,gy,full){const d=.12,p=F.p;const c=cos(F.yaw),s=sin(F.yaw);const sl=clamp((gy(p[0]+s*d,p[2]+c*d)-gy(p[0]-s*d,p[2]-c*d))/(2*d),-.7,.7)*(F.s>=0?.4:1);const a=this.ah,q=F.pit-atan2(sl,1);const y=a[1]*cos(q)-a[2]*sin(q),z=a[1]*sin(q)+a[2]*cos(q);const ba=[p[0],p[1]+this.J.baL[1]+(F.pit<0?-F.pit*.1:0),p[2]];const an=[ba[0]+s*z,ba[1]+y,ba[2]+c*z];if(!full)return an;return{an,ba,up:norm([s*sin(q),cos(q),c*sin(q)])}}
 limb(i,a,b,h){const R=m3m(basis(sub(b,a),h),this.rb[i]);this.set(i,R,this.J[LIMB[i][0]],a)}}

