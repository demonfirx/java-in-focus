"""Bake a relief map for an original 3D camera flight over western Java.
Use the AWS terrain and EOX cache created by data/fetch_terrain.py java.
"""
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter, median_filter, distance_transform_edt, binary_fill_holes
from PIL import Image

root=Path(__file__).resolve().parents[2]
folder=root/'build/journey'
folder.mkdir(parents=True,exist_ok=True)
data=np.load(root/'data/raw/java.npz')
height=data['h'].astype('f')
rgb=data['rgb'].astype('f')
sm=median_filter(height,3)
height=np.where(abs(height-sm)>190,sm,height)
land=binary_fill_holes(sm>.1)
coast=distance_transform_edt(~land)
# Shaded ridges retain their real plan positions. Elevation is intentionally
# exaggerated by the camera renderer. A signed shoreline field softens the edge.
high=np.clip(height,0,3600)
elevation=np.sqrt(high/3600)
light=np.minimum(rgb[:,:,0],rgb[:,:,1])*.84+rgb[:,:,2]*.16
urban=np.clip((light-52)/49,0,1)*np.clip((950-high)/850,0,1)*land
urban=np.clip(urban*.65+gaussian_filter(urban,4)*.7,0,1)
ao=np.clip(.56+(high-gaussian_filter(high,5))/380,0,1)
img=np.stack([elevation,urban,ao,np.where(land,1,np.maximum(0,.5-.019*coast))],axis=-1)
# Packed bytes avoid premultiplied-alpha changes in browser image loaders.
(folder/'java.dat').write_bytes(np.round(img*255).astype('u1').tobytes())
print('Java',img.shape)
