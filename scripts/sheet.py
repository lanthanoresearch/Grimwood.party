# Contact sheet of PNGs: python3 scripts/sheet.py dir out.png [cols] [scale]
import sys,glob,os
from PIL import Image,ImageDraw
d=sys.argv[1];out=sys.argv[2];cols=int(sys.argv[3]) if len(sys.argv)>3 else 4;sc=float(sys.argv[4]) if len(sys.argv)>4 else .5
fs=sorted([f for f in glob.glob(d+'/*.png') if 'sheet' not in f],key=lambda f:(os.path.basename(f)[0],float(''.join(c for c in os.path.basename(f)[1:-4] if c in '0123456789.') or 0)))
ims=[Image.open(f) for f in fs];w,h=int(ims[0].size[0]*sc),int(ims[0].size[1]*sc)
W=Image.new('RGB',(w*cols,h*((len(ims)+cols-1)//cols)))
for i,(f,im) in enumerate(zip(fs,ims)):
  x,y=(i%cols)*w,(i//cols)*h;W.paste(im.resize((w,h)),(x,y));ImageDraw.Draw(W).text((x+4,y+4),os.path.basename(f)[:-4],fill=(255,255,0))
W.save(out)
