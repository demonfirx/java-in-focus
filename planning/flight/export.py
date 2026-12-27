"""Compact web preview of CPU scenes. Run from the project root after creating build/scenes."""
from pathlib import Path
import numpy as np
import sys, gzip, json, base64, math
ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).parent/'models'
# Per-object simplification cell in metres. Zero preserves unclustered edges.
lod = {
 'monas': {**dict.fromkeys(range(12),0),3:.17,4:.2,**dict.fromkeys(range(12,16),0),25:0},
 'borobudur':{0:0,1:.23,2:.18,3:.14,4:.14,5:.2,6:.13,7:.22,8:.19,9:10,10:540,11:0},
 'prambanan':{0:.25,1:.19,2:.24,3:.27,4:.28,5:.28,6:.28,7:.28,8:.28,13:0,14:10,15:500},
 'toraja':{0:.045,1:.045,2:.045,3:.07,4:5,5:100,6:.4,19:.1,20:.1},
 'padar':{0:40,1:18,2:60,3:510,4:9500},
 'toba':{0:440,1:65,2:65,3:2100,6:640,15:0},
 'kelimutu':{0:6,1:29,2:4,3:4,4:4,5:600},
}
trees={'monas':(16,23,650),'prambanan':(16,22,210),'borobudur':(12,18,170),'toraja':(8,14,110)}
def web(slug):
    f=ROOT/'build/scenes'/slug
    mem=np.memmap(f.with_suffix('.bin'), mode='r',dtype='u1')
    txt=f.with_suffix('.txt').read_text().splitlines()
    rows=lambda name:[line.split()[1:] for line in txt if line.startswith(name+' ')]
    mats=np.array([list(map(float,m)) for m in rows('mat')])
    obj=rows('obj')
    arrays={}
    for k,n,o,t in rows('inst'):
        arrays.setdefault(int(k),[]).append(np.ndarray((int(n),12),'<f4',mem,int(o)))
    inst={i:np.vstack(v) for i,v in arrays.items()}
    buf=bytearray()
    def write(a,ty):
        buf.extend(bytes(-len(buf)%4))
        off=len(buf);buf.extend(np.asarray(a,dtype=ty).tobytes())
        return off
    parts=[];tri=0
    for i,step in lod[slug].items():
        nv,nf,v,s,u,c,face,m=map(int,obj[i])
        verts=np.ndarray((nv,3),'<f4',mem,v)
        faces=np.ndarray((nf,3),'<u4',mem,face)
        mat=np.ndarray(nf,'u1',mem,m)
        # The two overlapping OSM envelopes for Gambir were extruded as
        # opaque city blocks in the distant CPU skyline. Replace them with
        # the open station, tracks and platform geometry in rail.js.
        if slug=='monas' and 5<=i<=8:
            x,y=verts[:,:2].T
            station=(x>339)&(x<427)&(y>-227)&(y< -51)
            keep=~station[faces].all(axis=1)
            faces,mat=faces[keep],mat[keep]
        X=inst[i]
        if slug=='monas' and 12<=i<=15: X=X[np.linalg.norm(X[:,9:11],axis=1)<2100]
        if not len(X):continue
        if step>0:
            xy=np.rint(verts[:,:2]/step).astype('i8')
            key=xy[:,0]+xy[:,1]*100000
            if mats[mat[0],0] not in [4,5]:
                key+=np.rint(verts[:,2]/step).astype('i8')*10000000000
            _,first,idx=np.unique(key,return_index=True,return_inverse=True)
            counts=np.bincount(idx)
            V=np.stack([np.bincount(idx,weights=vs)/counts for vs in verts.T],1)
            F=idx.astype(np.uint32)[faces]
            keep=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])
            F=F[keep];mat=mat[keep]
            if not len(F):continue
        else:
            V=verts;F=faces;first=np.arange(nv)
        lo=V.min(0);scale=np.maximum(V.max(0)-lo,1e-7)
        P=np.rint((V-lo)*65535/scale)
        col=np.zeros((len(V),4),dtype='u1')
        colors=np.column_stack([np.clip(mats[:,1:4]**(1/2.2)*255,0,255),mats[:,0]]).astype('u1')
        col[F.ravel()]=np.repeat(colors[mat],3,0)
        if c!=-1:
            C=np.ndarray((nv,4),'u1',mem,c)[first,:3]
            col[:,:3]=np.clip(col[:,:3]*((C/255)**.46),0,255)
        if slug=='monas' and i==3:col[:]=[255,187,69,15]
        if slug=='monas' and i==25:col[col[:,3]==1]=[255,184,100,15]
        if slug=='monas' and i==0: col[col[:,3]==9,3]=14
        parts.append([i,len(V),len(F),len(X),lo.tolist(),(scale/65535).tolist(),
                      write(P,'<u2'),write(col,'u1'),write(F,'<u4'),write(X,'<f4')])
        tri+=len(F)*len(X)
    extra={}
    if slug in trees:
        a,b,r=trees[slug]
        tr=np.vstack([x[:,9:] for k,x in inst.items() if a<=k<b])
        tr=tr[np.linalg.norm(tr[:,:2],axis=1)<r]
        extra['trees']=[write(tr,'<f4'),len(tr)]
    if slug=='monas':
        roads=[]
        src=json.loads((ROOT/'data/raw/osm_monas_park.json').read_text(encoding="utf8"))
        for o in src['elements']:
            t=o.get('tags',{}).get('highway')
            if not t or not 'geometry' in o:continue
            road=2 if t in ('primary','secondary','trunk','tertiary','busway') else 1 if t in ('residential','service','unclassified','primary_link','secondary_link') else 0
            roads.append([road,[[round((p['lon']-106.82715)*111320*math.cos(math.radians(6.17539)),1),round((p['lat']+6.17539)*110574,1)] for p in o['geometry']]])
        extra['roads']=roads
    packet=json.dumps(dict(parts=parts,tri=tri,**extra),separators=(',',':')).encode()
    binary=len(packet).to_bytes(4,'little')+packet+bytes(-len(packet)%4)+buf
    data=base64.b64encode(gzip.compress(binary,5,mtime=0)).decode()
    (OUT/(slug+'.js')).write_text('window.scenePacket("'+slug+'","'+data+'");\n',encoding='ascii')
    print(slug,'triangles',tri,'KB',len(data)//1024,flush=True)
if __name__=='__main__':
    OUT.mkdir(exist_ok=True)
    for slug in sys.argv[1:] or ('monas','borobudur'):web(slug)
