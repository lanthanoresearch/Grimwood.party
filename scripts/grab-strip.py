import json,sys,os,math
from PIL import Image,ImageDraw
BONES=[('pel','che'),('che','hea'),('che','shL'),('che','shR'),('shL','elL'),('elL','haL'),('shR','elR'),('elR','haR'),('pel','hiL'),('pel','hiR'),('hiL','knL'),('knL','anL'),('anL','baL'),('hiR','knR'),('knR','anR'),('anR','baR')]
f=sys.argv[1]; every=int(sys.argv[2]) if len(sys.argv)>2 else 6; t0=float(sys.argv[3]) if len(sys.argv)>3 else 0; t1=float(sys.argv[4]) if len(sys.argv)>4 else 99
F=json.load(open(f)); name=os.path.basename(f)[:-5]
P0=F[0]['P0']
KB=sorted({x for bb in BONES for x in bb})
# per-frame max bone move and second difference
rows=[]
for i in range(2,len(F)):
  a,b,c=F[i]['B'],F[i-1]['B'],F[i-2]['B']; mv=0;mk='';jk=0;jkk=''
  for q in KB:
    if q in a and q in b and q in c:
      d=math.dist(a[q],b[q]);
      if d>mv: mv,mk=d,q
      j=math.dist([a[q][k]-2*b[q][k]+c[q][k] for k in range(3)],[0,0,0])
      if j>jk: jk,jkk=j,q
  rows.append((F[i]['t'],F[i]['st'],mv,mk,jk,jkk,a['pel'][1]-P0[1] if 'pel' in a else 0))
top=sorted(rows,key=lambda r:-r[4])[:8]
print(name,'worst 2nd-diff:',' '.join(f"{r[0]:.2f}s {r[1]} {r[5]} {r[4]*100:.1f}cm(mv {r[2]*100:.0f}cm {r[3]})" for r in top))
top=sorted(rows,key=lambda r:-r[2])[:5]
print(name,'worst move/frame:',' '.join(f"{r[0]:.2f}s {r[1]} {r[3]} {r[2]*100:.1f}cm" for r in top))
# side view x=z axis (monster at +z), y up, fixed origin
keys=[i for i in range(0,len(F),every) if t0<=F[i]['t']<=t1]
S=int(os.environ.get('S','40')); SL=2.6
allz=[F[i]['B'][q][2]-P0[2] for i in keys for q in KB if q in F[i]['B']]+[F[i]['MB'][q][2]-P0[2] for i in keys for q in ('haL','haR') if q in F[i]['MB']]
ally=[F[i]['B'][q][1]-P0[1] for i in keys for q in KB if q in F[i]['B']]+[F[i]['MB'][q][1]-P0[1] for i in keys for q in ('haL','haR') if q in F[i]['MB']]
z0,z1=min(allz)-.2,max(allz)+.2; y0,y1=min(ally)-.2,max(ally)+.2
W=int(len(keys)*(z1-z0)*S)+20; H=int((y1-y0)*S)+30
img=Image.new('RGB',(W,H),(18,18,22)); d=ImageDraw.Draw(img)
for k,i in enumerate(keys):
  a=F[i]; ox=10+k*(z1-z0)*S
  P=lambda q:(ox+(q[2]-P0[2]-z0)*S, H-30-(q[1]-P0[1]-y0)*S)
  gy=H-30-(0-y0)*S; d.line([(ox,gy),(ox+(z1-z0)*S-6,gy)],fill=(80,70,50))
  for b0,b1 in BONES:
    if b0 in a['B'] and b1 in a['B']:
      col=(90,170,255) if (b0.endswith('L') or b1.endswith('L')) else (255,150,80)
      if a['st']=='dead': col=tuple(int(c*.7) for c in col)
      d.line([P(a['B'][b0]),P(a['B'][b1])],fill=col,width=2)
  if 'hea' in a['B']:
    x,y=P(a['B']['hea']); d.ellipse([x-4,y-4,x+4,y+4],outline=(230,230,230))
  for q in ('haL','haR'):
    if q in a['MB']: x,y=P(a['MB'][q]); d.ellipse([x-3,y-3,x+3,y+3],fill=(200,60,200))
  d.text((ox+2,2),f"{a['t']:.2f} {a['st'][:4]}",fill=(170,170,170))
out=f[:-5]+f'-strip-{t0:g}-{t1:g}.png'; img.save(out); print(out,img.size)
