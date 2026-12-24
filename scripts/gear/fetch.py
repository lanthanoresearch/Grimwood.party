import json,os,sys,urllib.request
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 asset-fetch'}),timeout=60).read()
out=sys.argv[1]
for i in sys.argv[2:]:
    f=json.loads(get('https://api.polyhaven.com/files/'+i)); g=f['gltf']['1k']['gltf']; d=os.path.join(out,i); os.makedirs(d,exist_ok=True)
    open(os.path.join(d,i+'.gltf'),'wb').write(get(g['url'])); n=0
    for k,v in g['include'].items():
        k=k.replace('..',''); p=os.path.join(d,k); os.makedirs(os.path.dirname(p),exist_ok=True); b=get(v['url']); n+=len(b); open(p,'wb').write(b)
    print(i,n//1024,'KB',list(g['include']))
