"""Draw the app's simple genealogy symbol as portable PNG icons (stdlib only)."""
import math, struct, zlib
from pathlib import Path
root = Path(__file__).resolve().parents[1] / 'assets'
root.mkdir(exist_ok=True)
def segment(x,y,a,b):
    dx,dy=b[0]-a[0],b[1]-a[1]
    t=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)))
    return math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)
for size in [192,512]:
    rows=[]
    for py in range(size):
        row=bytearray([0])
        for px in range(size):
            x,y=px/size*100,py/size*100
            corner_x=min(83,max(17,x));corner_y=min(83,max(17,y))
            color=(24,40,74,255) if math.hypot(x-corner_x,y-corner_y)<=17 else (0,0,0,0)
            if color[3]:
                lines=[((24,32),(24,49)),((50,32),(50,69)),((76,32),(76,49)),((24,49),(76,49))]
                if any(segment(x,y,*line)<2 for line in lines):color=(204,216,245,255)
                for cx,cy,r,c in [(24,28,8,(119,180,255,255)),(50,28,8,(255,201,115,255)),(76,28,8,(252,143,158,255)),(50,73,12,(183,160,255,255))]:
                    if math.hypot(x-cx,y-cy)<=r:color=c
            row.extend(color)
        rows.append(row)
    def chunk(tag,data):return struct.pack('!I',len(data))+tag+data+struct.pack('!I',zlib.crc32(tag+data)&0xffffffff)
    png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('!2I5B',size,size,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(b''.join(rows),9))+chunk(b'IEND',b'')
    (root/f'icon-{size}.png').write_bytes(png)
print('Icônes 192 et 512 pixels préparées.')
