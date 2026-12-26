"""Rebuild the four neighbourhood extracts used by the Jakarta sequence.
Overpass data © OpenStreetMap contributors, ODbL 1.0. Coordinates are local
metres east and south. New snapshots may look different as the map changes.
"""
import base64,gzip,math, pathlib, json, time, urllib.request, urllib.parse, subprocess
base = pathlib.Path(__file__).resolve().parents[1]
path = base/'data/raw'
path.mkdir(exist_ok=True)
areas = dict(hi=(-6.195,106.823,1280), melawai=(-6.2452,106.7991,825),
             scbd=(-6.2244,106.81,1000), kota=(-6.1352,106.8133,555), east=(-6.195,106.8468,1330), west=(-6.195,106.7992,1330), north=(-6.171,106.823,1340))
cities = {}
for name,(lat,lon,r) in areas.items():
    sx,sy = 111320*math.cos(math.radians(lat)),110574
    bb = f"{lat-r/sy:.6f},{lon-r/sx:.6f},{lat+r/sy:.6f},{lon+r/sx:.6f}"
    q = f'[out:json][timeout:65];(way["building"]({bb});way["highway"~"^(primary|secondary|residential|trunk|tertiary|unclassified|service|primary_link|secondary_link|living_street)$"]({bb}););out tags geom;'
    file = path/f'jakarta_{name}.json'
    if not file.exists():
        for api in ('overpass-api.de','overpass.kumi.systems','overpass.private.coffee'):
            result = subprocess.run(['curl','--compressed','--max-time','70','-fsSG','-A','SevenWondersIndonesia/2.1','--data-urlencode','data='+q,'https://'+api+'/api/interpreter'],stdout=subprocess.PIPE)
            if result.returncode==0 and b'"elements"' in result.stdout:
                file.write_bytes(result.stdout)
                break
            time.sleep(3)
        time.sleep(3)
    buildings=[];roads=[]
    for way in json.loads(file.read_bytes())['elements']:
        pts = [[round((v['lon']-lon)*sx,1),round((lat-v['lat'])*sy,1)] for v in way['geometry']]
        tag=way.get('tags',{})
        if 'building' in tag and len(pts)>3 and pts[0]==pts[-1]:
            try: h=round(float(tag.get('height','').strip(' m')))
            except ValueError:
                try: h=round(float(tag.get('building:levels',''))*3.65)
                except ValueError:h=0
            buildings.append([h,pts[:-1]])
        elif 'highway' in tag:
            roads.append([{'primary':20,'trunk':24,'secondary':14,'tertiary':10,'service':4}.get(tag['highway'],6),pts])
    print(name,len(buildings),len(roads),flush=True)
    cities[name]=dict(origin=[lat,lon],buildings=buildings,roads=roads)

# Retain the closest surrounding footprints, drawing them as distant blocks.
total=sum(len(cities[k]['buildings']) for k in ['hi','melawai','scbd','kota'])
outer=[]
for name in ['east','west','north']:
    obj=cities.pop(name)
    lat,lon=obj['origin']
    for h,pts in obj['buildings']:
        x,y=zip(*pts)
        w,l=max(x)-min(x),max(y)-min(y)
        X=round(sum(x)/len(x)+(lon-106.823)*110674)
        Z=round(sum(y)/len(y)-(lat+6.195)*110574)
        if max(abs(X),abs(Z))<1290:continue
        outer.append([X,Z,max(3,round(w)),max(3,round(l)),h])
outer.sort(key=lambda p:p[0]**2+p[1]**2)
cities['outer']=outer[:48378-total]
cities['count']=total+len(cities['outer'])
out=base/'planning/flight/blocks.js'
code=base64.b64encode(gzip.compress(json.dumps(cities,separators=(',',':')).encode(),compresslevel=6,mtime=0)).decode()
out.write_text('// OpenStreetMap contributors, ODbL. Rebuild with data/city.py.\nexport default "'+code+'";\n',encoding='ascii')
